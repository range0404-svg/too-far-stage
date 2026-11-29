// sw.js — installed-app shell cache (registered only off localhost; the PC local server never uses it)
//   app files (same origin): network first → cache fallback, so a GitHub push shows up on the next open
//   Google Fonts: cache first, refreshed in the background (Tailwind is a local file: css/tailwind.css)
//   /api/* and anything else: browser default (never cached)
//   Saved decks / pawns live in IndexedDB, not in this cache — bumping CACHE never deletes them.
const CACHE = 'toofar-v15';
const SHELL = [
  './', './index.html', './style.css', './css/tailwind.css', './manifest.json',
  './js/state_rigging.js', './js/optics_physics.js', './js/stage_renderer.js', './js/console_ui.js', './js/slides_input.js', './js/guide_helper.js',
  './js/vendor/three.min.js',
  './icons/icon.svg', './icons/icon-192.png', './icons/icon-512.png',
];
const CDN_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  if (url.origin === self.location.origin) {
    if (url.pathname.includes('/api/')) return;
    e.respondWith(
      // cache: 'no-cache' skips GitHub Pages' 10-minute HTTP cache (an unchanged file is a cheap 304)
      fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' })
        .then((res) => {
          if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
          return res;
        })
        .catch(() => caches.match(req, { ignoreSearch: true })
          .then((hit) => hit || (req.mode === 'navigate' ? caches.match('./index.html') : Response.error()))),
    );
    return;
  }

  if (CDN_HOSTS.includes(url.hostname)) {
    e.respondWith(
      caches.open(CACHE).then(async (c) => {
        const hit = await c.match(req);
        const net = fetch(req)
          .then((res) => { if (res.ok || res.type === 'opaque') c.put(req, res.clone()); return res; })
          .catch(() => hit || Response.error());
        return hit || net;
      }),
    );
  }
});
