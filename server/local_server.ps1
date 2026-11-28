# ============================================================================
# 너무도 먼 연출 — local file-system server (Windows PowerShell 5.1, no install needed)
#   Static files + local API on http://localhost:<Port>/ (localhost only)
#   Folders (created on start): assets/pawns, assets/backdrops, assets/props, projects, exports
#
#   GET  /api/health                       → { ok: true, mode: "local-fs" }
#   GET  /api/assets                       → { pawns: [...], backdrops: [...], props: [...] }
#                                            (.json metadata entries + loose images dropped in by hand)
#   POST /api/assets/save                  { category, id, meta, files: { main, raw, mask, autoBack, views } }
#   POST /api/assets/delete                { category, id, looseFile? }
#   GET  /api/projects                     → [{ name, size, modified }]
#   GET  /api/projects/load?name=...       → project JSON
#   POST /api/projects/save?name=...       body = project JSON (no name → _autosave.json)
#   POST /api/export/png                   { folderName, fileName, dataUrl } → { ok, path, absPath }
# ============================================================================
param([string]$Root = (Split-Path -Parent $PSScriptRoot), [int]$Port = 8765)

$ErrorActionPreference = 'Stop'
$Root = [IO.Path]::GetFullPath($Root.TrimEnd('\', '/', '.') + '\').TrimEnd('\')
Add-Type -AssemblyName System.Web.Extensions
$json = New-Object System.Web.Script.Serialization.JavaScriptSerializer
$json.MaxJsonLength = [int]::MaxValue
$json.RecursionLimit = 256
$utf8 = New-Object System.Text.UTF8Encoding($false)

$Categories = @('pawns', 'backdrops', 'props')
foreach ($d in @('assets\pawns', 'assets\backdrops', 'assets\props', 'projects', 'exports')) {
  [void][IO.Directory]::CreateDirectory((Join-Path $Root $d))
}

$Mime = @{
  '.html' = 'text/html; charset=utf-8'; '.htm' = 'text/html; charset=utf-8'; '.css' = 'text/css; charset=utf-8'
  '.js' = 'application/javascript; charset=utf-8'; '.json' = 'application/json; charset=utf-8'; '.md' = 'text/plain; charset=utf-8'
  '.png' = 'image/png'; '.jpg' = 'image/jpeg'; '.jpeg' = 'image/jpeg'; '.webp' = 'image/webp'; '.gif' = 'image/gif'
  '.svg' = 'image/svg+xml'; '.ico' = 'image/x-icon'; '.glb' = 'model/gltf-binary'; '.gltf' = 'model/gltf+json'
  '.woff2' = 'font/woff2'; '.woff' = 'font/woff'; '.ttf' = 'font/ttf'
}
$MaxBodyBytes = 64MB
$AllowedOrigins = @("http://localhost:$Port", "http://127.0.0.1:$Port")
$ImgExt = @('.png', '.jpg', '.jpeg', '.webp')
$ExtByMime = @{ 'image/png' = '.png'; 'image/jpeg' = '.jpg'; 'image/jpg' = '.jpg'; 'image/webp' = '.webp'; 'image/gif' = '.gif' }

# ---- helpers ---------------------------------------------------------------
function Test-SafeName([string]$s) {
  # letters / digits / Korean / space / - _ . — never a path separator or '..'
  return ($s -and $s.Length -le 120 -and $s -notmatch '\.\.' -and $s -match '^[\w\-\. 가-힣ㄱ-ㆎ]+$')
}
function Assert-SafeName([string]$s, [string]$what) {
  if (-not (Test-SafeName $s)) { throw "invalid $what" }
}
function Get-InsideRoot([string]$rel) {
  $full = [IO.Path]::GetFullPath((Join-Path $Root $rel))
  if (-not $full.StartsWith($Root + '\', [StringComparison]::OrdinalIgnoreCase) -and $full -ne $Root) { throw 'path outside root' }
  return $full
}
function Send-Bytes($ctx, [byte[]]$bytes, [string]$type, [int]$status = 200) {
  $res = $ctx.Response
  $res.StatusCode = $status
  $res.ContentType = $type
  $res.Headers['Cache-Control'] = 'no-cache'
  $res.ContentLength64 = $bytes.Length
  $res.OutputStream.Write($bytes, 0, $bytes.Length)
}
function Send-Json($ctx, $obj, [int]$status = 200) {
  $text = if ($obj -is [string]) { $obj } else { $json.Serialize($obj) }
  Send-Bytes $ctx ($utf8.GetBytes($text)) 'application/json; charset=utf-8' $status
}
function Read-Body($ctx) {
  $reader = New-Object IO.StreamReader($ctx.Request.InputStream, $utf8)
  try { return $reader.ReadToEnd() } finally { $reader.Dispose() }
}
function Get-DictValue($d, [string]$k) {
  if ($null -ne $d -and $d -is [System.Collections.IDictionary] -and $d.ContainsKey($k)) { return $d[$k] }
  return $null
}
# Query string decoded as UTF-8 (HttpListener's own QueryString uses the ANSI codepage → broken Korean)
function Get-Query($req) {
  $out = @{}
  $raw = $req.Url.Query
  if ($raw.StartsWith('?')) { $raw = $raw.Substring(1) }
  foreach ($pair in ($raw -split '&')) {
    if (-not $pair) { continue }
    $i = $pair.IndexOf('=')
    $k = if ($i -ge 0) { $pair.Substring(0, $i) } else { $pair }
    $v = if ($i -ge 0) { $pair.Substring($i + 1) } else { '' }
    $out[[Uri]::UnescapeDataString($k.Replace('+', ' '))] = [Uri]::UnescapeDataString($v.Replace('+', ' '))
  }
  return $out
}
# data:image/png;base64,....  →  file on disk; returns the served path (/assets/...)
function Save-DataUrl([string]$dataUrl, [string]$dirRel, [string]$baseName) {
  if (-not $dataUrl -or $dataUrl -notmatch '^data:(image/[a-zA-Z0-9.+-]+);base64,') { return $null }
  $mime = $Matches[1].ToLower()
  $ext = $ExtByMime[$mime]
  if (-not $ext) { $ext = '.png' }
  $bytes = [Convert]::FromBase64String($dataUrl.Substring($dataUrl.IndexOf(',') + 1))
  $file = Get-InsideRoot (Join-Path $dirRel ($baseName + $ext))
  [IO.File]::WriteAllBytes($file, $bytes)
  return '/' + (($dirRel + '/' + $baseName + $ext) -replace '\\', '/')
}
# every file that belongs to asset <id>: <id>.json, <id>.<img>, <id>_<suffix>.<img>
function Get-AssetFiles([string]$dir, [string]$id) {
  if (-not (Test-Path $dir)) { return @() }
  return @(Get-ChildItem -LiteralPath $dir -File | Where-Object {
    $b = [IO.Path]::GetFileNameWithoutExtension($_.Name)
    ($b -eq $id) -or ($b.StartsWith($id + '_') -and $b.Substring($id.Length + 1) -match '^(raw|mask|autoback|view_[A-Za-z]+(_mask)?)$')
  })
}

# ---- API handlers ------------------------------------------------------------
function Get-AssetList {
  $parts = @()
  foreach ($cat in $Categories) {
    $dir = Join-Path $Root "assets\$cat"
    $items = New-Object System.Collections.Generic.List[string]
    $owned = @{}
    $metaFiles = @(Get-ChildItem -LiteralPath $dir -File -Filter '*.json' -ErrorAction SilentlyContinue)
    foreach ($m in $metaFiles) {
      $id = [IO.Path]::GetFileNameWithoutExtension($m.Name)
      foreach ($f in (Get-AssetFiles $dir $id)) { $owned[$f.Name.ToLower()] = $true }
      $txt = [IO.File]::ReadAllText($m.FullName, $utf8).Trim()
      if ($txt.StartsWith('{')) { $items.Add($txt) }
    }
    # loose images dropped into the folder by hand (no metadata yet)
    foreach ($img in @(Get-ChildItem -LiteralPath $dir -File -ErrorAction SilentlyContinue)) {
      if ($owned.ContainsKey($img.Name.ToLower())) { continue }
      if ($ImgExt -notcontains $img.Extension.ToLower()) { continue }
      $base = [IO.Path]::GetFileNameWithoutExtension($img.Name)
      $loose = @{ id = ('fs-' + ($base -replace '[^\w\-가-힣]', '_')); name = $base; loose = $true; looseFile = $img.Name
                  files = @{ main = "/assets/$cat/" + $img.Name } }
      $items.Add($json.Serialize($loose))
    }
    $parts += ('"' + $cat + '":[' + ($items -join ',') + ']')
  }
  return '{' + ($parts -join ',') + '}'
}

function Save-Asset($body) {
  $req = $json.DeserializeObject($body)
  $cat = [string](Get-DictValue $req 'category')
  if ($Categories -notcontains $cat) { throw 'invalid category' }
  $id = [string](Get-DictValue $req 'id'); Assert-SafeName $id 'id'
  $meta = Get-DictValue $req 'meta'
  if ($null -eq $meta -or -not ($meta -is [System.Collections.IDictionary])) { $meta = @{} }
  $files = Get-DictValue $req 'files'
  $dirRel = "assets\$cat"
  $dir = Join-Path $Root $dirRel
  # replace: drop the old image set of this id first (extension may have changed)
  foreach ($f in (Get-AssetFiles $dir $id)) { if ($f.Extension -ne '.json') { Remove-Item -LiteralPath $f.FullName -Force } }
  $paths = @{}
  foreach ($pair in @(@('main', ''), @('raw', '_raw'), @('mask', '_mask'), @('autoBack', '_autoback'))) {
    $p = Save-DataUrl ([string](Get-DictValue $files $pair[0])) $dirRel ($id + $pair[1])
    if ($p) { $paths[$pair[0]] = $p }
  }
  $views = Get-DictValue $files 'views'
  if ($views -is [System.Collections.IDictionary]) {
    $vp = @{}
    foreach ($k in @($views.Keys)) {
      if ($k -notmatch '^[A-Za-z]+$') { continue }
      $v = $views[$k]
      $one = @{}
      $p1 = Save-DataUrl ([string](Get-DictValue $v 'dataUrl')) $dirRel ($id + '_view_' + $k)
      if ($p1) { $one['dataUrl'] = $p1 }
      $p2 = Save-DataUrl ([string](Get-DictValue $v 'maskDataUrl')) $dirRel ($id + '_view_' + $k + '_mask')
      if ($p2) { $one['maskDataUrl'] = $p2 }
      if ($one.Count) { $vp[$k] = $one }
    }
    if ($vp.Count) { $paths['views'] = $vp }
  }
  $meta['id'] = $id
  $meta['category'] = $cat
  $meta['files'] = $paths
  $meta['savedAt'] = (Get-Date).ToString('o')
  [IO.File]::WriteAllText((Get-InsideRoot (Join-Path $dirRel "$id.json")), $json.Serialize($meta), $utf8)
  return @{ ok = $true; id = $id; files = $paths }
}

function Remove-Asset($body) {
  $req = $json.DeserializeObject($body)
  $cat = [string](Get-DictValue $req 'category')
  if ($Categories -notcontains $cat) { throw 'invalid category' }
  $id = [string](Get-DictValue $req 'id'); Assert-SafeName $id 'id'
  $dir = Join-Path $Root "assets\$cat"
  $n = 0
  foreach ($f in (Get-AssetFiles $dir $id)) { Remove-Item -LiteralPath $f.FullName -Force; $n++ }
  $loose = [string](Get-DictValue $req 'looseFile')
  if ($loose -and (Test-SafeName $loose) -and ($ImgExt -contains [IO.Path]::GetExtension($loose).ToLower())) {
    $lf = Get-InsideRoot (Join-Path "assets\$cat" $loose)
    if (Test-Path -LiteralPath $lf) { Remove-Item -LiteralPath $lf -Force; $n++ }
  }
  return @{ ok = $true; removed = $n }
}

function Get-ProjectName([string]$name) {
  if (-not $name) { return '_autosave' }
  $name = $name.Trim()
  if ($name.ToLower().EndsWith('.json')) { $name = $name.Substring(0, $name.Length - 5) }
  Assert-SafeName $name 'project name'
  return $name
}

function Save-ExportPng($body) {
  $req = $json.DeserializeObject($body)
  $folder = [string](Get-DictValue $req 'folderName'); Assert-SafeName $folder 'folderName'
  $file = [string](Get-DictValue $req 'fileName')
  if ($file.ToLower().EndsWith('.png')) { $file = $file.Substring(0, $file.Length - 4) }
  Assert-SafeName $file 'fileName'
  $dataUrl = [string](Get-DictValue $req 'dataUrl')
  if ($dataUrl -notmatch '^data:image/[a-zA-Z0-9.+-]+;base64,') { throw 'dataUrl must be a base64 image' }
  $dirRel = "exports\$folder"
  [void][IO.Directory]::CreateDirectory((Get-InsideRoot $dirRel))
  $bytes = [Convert]::FromBase64String($dataUrl.Substring($dataUrl.IndexOf(',') + 1))
  $abs = Get-InsideRoot (Join-Path $dirRel "$file.png")
  [IO.File]::WriteAllBytes($abs, $bytes)
  return @{ ok = $true; path = "/exports/$folder/$file.png"; absPath = $abs }
}

function Send-Static($ctx, [string]$rel) {
  if ($rel -eq '') { $rel = 'index.html' }
  $full = Get-InsideRoot $rel
  if (Test-Path -LiteralPath $full -PathType Container) { $full = Join-Path $full 'index.html' }
  if (-not (Test-Path -LiteralPath $full -PathType Leaf)) { Send-Json $ctx @{ ok = $false; error = 'not found' } 404; return }
  $ext = [IO.Path]::GetExtension($full).ToLower()
  $type = if ($Mime.ContainsKey($ext)) { $Mime[$ext] } else { 'application/octet-stream' }
  Send-Bytes $ctx ([IO.File]::ReadAllBytes($full)) $type
}

# ---- main loop -------------------------------------------------------------
$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add("http://localhost:$Port/")
try { $listener.Start() } catch {
  Write-Host "Port $Port is already in use (or blocked). Is the server already running?" -ForegroundColor Yellow
  exit 1
}
Write-Host "너무도 먼 연출 local server: http://localhost:$Port/  (root: $Root)"
Write-Host 'Close this window to stop the server.'

while ($listener.IsListening) {
  $ctx = $null
  try {
    $ctx = $listener.GetContext()
    $req = $ctx.Request
    $path = [Uri]::UnescapeDataString($req.Url.AbsolutePath)
    $method = $req.HttpMethod.ToUpper()
    $q = Get-Query $req
    if ($path.StartsWith('/api/') -and $method -ne 'GET') {
      # another website open in the same browser must not be able to write or delete here (CSRF)
      $origin = $req.Headers['Origin']
      if (($origin -and $AllowedOrigins -notcontains $origin) -or $req.Headers['Sec-Fetch-Site'] -eq 'cross-site') {
        Send-Json $ctx @{ ok = $false; error = 'cross-origin request blocked' } 403; continue
      }
      if ($req.ContentLength64 -gt $MaxBodyBytes) { Send-Json $ctx @{ ok = $false; error = 'request too large' } 413; continue }
    }
    switch -Regex ($path) {
      '^/api/health/?$' { Send-Json $ctx @{ ok = $true; mode = 'local-fs'; root = $Root; port = $Port }; break }
      '^/api/assets/?$' { Send-Json $ctx (Get-AssetList); break }
      '^/api/assets/save/?$' { if ($method -ne 'POST') { throw 'POST only' }; Send-Json $ctx (Save-Asset (Read-Body $ctx)); break }
      '^/api/assets/delete/?$' { if ($method -ne 'POST') { throw 'POST only' }; Send-Json $ctx (Remove-Asset (Read-Body $ctx)); break }
      '^/api/projects/?$' {
        $list = @(Get-ChildItem -LiteralPath (Join-Path $Root 'projects') -File -Filter '*.json' | Sort-Object LastWriteTime -Descending | ForEach-Object {
          @{ name = [IO.Path]::GetFileNameWithoutExtension($_.Name); size = $_.Length; modified = $_.LastWriteTime.ToString('o') } })
        Send-Json $ctx ($json.Serialize($list)); break
      }
      '^/api/projects/load/?$' {
        $name = Get-ProjectName $q['name']
        $file = Get-InsideRoot "projects\$name.json"
        if (-not (Test-Path -LiteralPath $file)) { Send-Json $ctx @{ ok = $false; error = 'no such project' } 404; break }
        Send-Bytes $ctx ([IO.File]::ReadAllBytes($file)) 'application/json; charset=utf-8'; break
      }
      '^/api/projects/save/?$' {
        if ($method -ne 'POST') { throw 'POST only' }
        $name = Get-ProjectName $q['name']
        $body = Read-Body $ctx
        if (-not $body.TrimStart().StartsWith('{')) { throw 'project body must be a JSON object' }
        $file = Get-InsideRoot "projects\$name.json"
        $tmp = "$file.tmp"
        [IO.File]::WriteAllText($tmp, $body, $utf8)
        # swap in one step so a crash never leaves the project missing
        if (Test-Path -LiteralPath $file) { [IO.File]::Replace($tmp, $file, [NullString]::Value) } else { [IO.File]::Move($tmp, $file) }
        Send-Json $ctx @{ ok = $true; name = $name; path = "/projects/$name.json" }; break
      }
      '^/api/export/png/?$' { if ($method -ne 'POST') { throw 'POST only' }; Send-Json $ctx (Save-ExportPng (Read-Body $ctx)); break }
      '^/api/' { Send-Json $ctx @{ ok = $false; error = 'unknown api' } 404; break }
      default { Send-Static $ctx $path.TrimStart('/') }
    }
  } catch {
    if ($ctx) { try { Send-Json $ctx @{ ok = $false; error = $_.Exception.Message } 500 } catch {} }
    Write-Host ('[error] ' + $_.Exception.Message) -ForegroundColor Red
  } finally {
    if ($ctx) { try { $ctx.Response.Close() } catch {} }
  }
}
