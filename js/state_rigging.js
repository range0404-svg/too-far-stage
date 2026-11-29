    // ============================================================================
    // 1. TRUE 360° 3D SPATIAL PROJECTION (DYNAMIC STAGE WIDTH × DEPTH) & AUDIO
    // ============================================================================
    const DEFAULT_STAGE_W = 10.8;
    const DEFAULT_STAGE_D = 6.6;

    function getStageHalfDims(s = stageState) {
      const w = Math.max(6.0, Math.min(18.0, Number(s?.stageWidth) || DEFAULT_STAGE_W));
      const d = Math.max(4.0, Math.min(14.0, Number(s?.stageDepth) || DEFAULT_STAGE_D));
      return { halfW: w / 2, halfD: d / 2, width: w, depth: d };
    }

    // 24 theatrical emotions (4 rows × 6 columns in the '♟️ 2. 나무 말' tab)
    const EMOTION_LABELS = {
      neutral: '무표정', joy: '기쁨', ecstatic: '황홀', smirk: '비웃음', scheming: '음모', determined: '결의',
      pleading: '애원', sad: '슬픔', sobbing: '오열', anxious: '불안', frightened: '공포', flushed: '당황',
      doubt: '의심', arrogant: '오만', angry: '분노', furious: '격노', shock: '충격', dazed: '혼절',
      madness: '광기', cold: '냉소', disgust: '경멸', exhausted: '허탈', silent: '침묵', despair: '절망'
    };

    const EMOTION_ICONS = {
      neutral: '😐', joy: '😊', ecstatic: '🤩', smirk: '😏', scheming: '😈', determined: '😤',
      pleading: '🥺', sad: '😢', sobbing: '😭', anxious: '😰', frightened: '😨', flushed: '😳',
      doubt: '🤨', arrogant: '🙄', angry: '😠', furious: '🤬', shock: '😱', dazed: '😵',
      madness: '🤪', cold: '😒', disgust: '🤢', exhausted: '😩', silent: '🤐', despair: '😞'
    };

    // Legacy emotion keys (v11 6-emotion set) → current keys
    const EMOTION_ALIASES = { uneasy: 'anxious', suspicion: 'doubt', anger: 'angry' };

    function normalizeEmotionKey(emo) {
      const k = EMOTION_ALIASES[emo] || emo;
      return EMOTION_LABELS[k] ? k : 'neutral';
    }

    const FX_LABELS = {
      none: '고정 (정지)',
      pump: '💓 펌핑(디머)',
      color_pump: '🎨 색교차 펌핑',
      strobe: '⚡ 스트로보',
      spin: '🌀 패턴 회전',
      sweep: '🔦 좌우 스윕',
      wave: '🌊 틸트 웨이브'
    };

    const CHASE_LABELS = {
      none: '⏹️ 체이스 정지',
      seq: '🌊 파도타기(L→R)',
      center: '💥 중앙확산(In↔Out)',
      oddeven: '⚡ 홀짝교차(Odd/Even)',
      random: '✨ 랜덤반짝임'
    };

    const MOVING_TYPES = ['moving_spot', 'moving_wash', 'moving_beam'];
    function isMovingFixture(fix) {
      return MOVING_TYPES.includes(fix?.type);
    }

    let viewCam = { yaw: 0, pitch: 24, zoom: 1.0, panX: 0, panY: 0 };
    let viewportDisplayMode = '3d'; // '3d' | 'plot2d' | 'heatmap'

    // Editor-only interaction state (never written into slides / project JSON)
    //   camPanX / camPanY : screen-space pan offset in SVG px (−450 … +450), added on top of the camera frame
    //   selectedActorId   : 'pawnA' | 'pawnB' | extra pawn id ('xp-…') | prop id ('table', 'chairA', …); null = camera mode
    //   gridSnap          : 0.25 m magnetic grid for drag / arrow-key moves ([G])
    //   showGhostTrail    : previous-slide blocking trail
    const CAM_PAN_LIMIT = 450;
    const CAM_PITCH_MIN = 4;
    const CAM_PITCH_MAX = 68;
    const CAM_ZOOM_MIN = 0.65;
    const CAM_ZOOM_MAX = 2.1;
    const GRID_SNAP_STEP = 0.25;
    let editorState = {
      camPanX: 0,
      camPanY: 0,
      selectedActorId: null,
      gridSnap: false,
      showGhostTrail: false
    };

    function setCamPan(x, y) {
      editorState.camPanX = Math.max(-CAM_PAN_LIMIT, Math.min(CAM_PAN_LIMIT, Number(x) || 0));
      editorState.camPanY = Math.max(-CAM_PAN_LIMIT, Math.min(CAM_PAN_LIMIT, Number(y) || 0));
    }

    function resetCamPan() {
      editorState.camPanX = 0;
      editorState.camPanY = 0;
    }

    // ---- v1.0 step 3: shooting / clean-view settings (UI prefs — never written into slides) ----
    //   showGuide16x9      16:9 YouTube frame guide over the stage
    //   includeNameplates  keep the pawn name tags in the clean view [H] and in PNG cuts
    //   cleanViewMode      [H] shooting view: panels + every editor helper graphic hidden
    //   exportFolderName   exports/<folder>/cut_001.png …
    //   recentEmotions     last 6 picked expressions (quick buttons in the selection HUD)
    const CAPTURE_SETTINGS_KEY = 'tooFarStage_capture_v1';
    const DEFAULT_RECENT_EMOTIONS = ['neutral', 'joy', 'angry', 'sad', 'shock', 'smirk'];
    window.captureSettings = {
      showGuide16x9: true,
      includeNameplates: true,
      cleanViewMode: false,
      exportFolderName: 'ep01',
      recentEmotions: [...DEFAULT_RECENT_EMOTIONS]
    };
    window.isExporting = false;     // true only while a PNG cut is being rendered

    function sanitizeExportFolderName(raw) {
      const v = String(raw ?? '').trim().replace(/[\\/:*?"<>|]+/g, '_').replace(/\.\.+/g, '_').slice(0, 60);
      return /^[\w\-. 가-힣ㄱ-ㆎ]+$/.test(v) ? v : '';
    }

    (function loadCaptureSettings() {
      try {
        const v = JSON.parse(localStorage.getItem(CAPTURE_SETTINGS_KEY) || 'null');
        if (!v || typeof v !== 'object') return;
        if (typeof v.showGuide16x9 === 'boolean') captureSettings.showGuide16x9 = v.showGuide16x9;
        if (typeof v.includeNameplates === 'boolean') captureSettings.includeNameplates = v.includeNameplates;
        const folder = sanitizeExportFolderName(v.exportFolderName);
        if (folder) captureSettings.exportFolderName = folder;
        if (Array.isArray(v.recentEmotions)) {
          const list = [...new Set(v.recentEmotions.map(normalizeEmotionKey))].slice(0, 6);
          DEFAULT_RECENT_EMOTIONS.forEach(e => { if (list.length < 6 && !list.includes(e)) list.push(e); });
          captureSettings.recentEmotions = list;
        }
      } catch (e) {}
    })();

    function saveCaptureSettings() {
      try {
        const { cleanViewMode, ...rest } = captureSettings;      // the clean view always starts off
        localStorage.setItem(CAPTURE_SETTINGS_KEY, JSON.stringify(rest));
      } catch (e) {}
    }

    // Every expression pick goes to the front of the 6-slot recent list
    function noteRecentEmotion(emo) {
      const k = normalizeEmotionKey(emo);
      captureSettings.recentEmotions = [k, ...captureSettings.recentEmotions.filter(e => e !== k)].slice(0, 6);
      saveCaptureSettings();
    }

    // Shooting view: [H] clean view or a PNG cut in progress → no editor helper graphics on the stage
    function isCaptureCleanView() {
      return !!(window.isExporting || captureSettings.cleanViewMode);
    }

    // ---- Selectable stage objects (keyboard nudge, selection ring, ghost trail) -----------
    const SELECTABLE_PROP_IDS = ['table', 'chairA', 'chairB', 'door', 'wall', 'practicalLamp', 'practicalLantern', 'practicalNeon'];

    // Active actors in cycling order: A → B → extra pawns → custom sticker props
    function listSelectableActors(s = stageState) {
      return ['pawnA', 'pawnB', ...((s?.extraPawns) || []).map(p => p.id), ...((s?.customProps) || []).map(p => p.id)];
    }

    function isSelectableIdPresent(s, id) {
      if (!id) return false;
      if (id === 'pawnA' || id === 'pawnB') return true;
      if (String(id).startsWith('xp-')) return !!findExtraPawn(s, id);
      if (isCustomPropId(id)) return !!findCustomProp(s, id);
      const onKey = { table: 'tableOn', chairA: 'chairAOn', chairB: 'chairBOn', door: 'doorOn', wall: 'wallOn', practicalLamp: 'practicalLampOn', practicalLantern: 'practicalLanternOn', practicalNeon: 'practicalNeonOn' }[id];
      return !!(onKey && s?.[onKey]);
    }

    // Stage position { x (m), z (normalised −1…1) } of a selectable object
    function getSelectableActorPos(s, id) {
      if (!s || !id) return null;
      if (id === 'pawnA') return { x: s.ax, z: s.az };
      if (id === 'pawnB') return { x: s.bx, z: s.bz };
      if (String(id).startsWith('xp-')) { const p = findExtraPawn(s, id); return p ? { x: p.x, z: p.z } : null; }
      if (isCustomPropId(id)) { const p = findCustomProp(s, id); return p ? { x: p.x, z: p.z } : null; }
      if (id === 'table') return { x: s.tableX ?? 0, z: s.tableZ ?? 0.32 };
      if (id === 'chairA') return { x: s.chairAX ?? -1.1, z: s.chairAZ ?? 0.22 };
      if (id === 'chairB') return { x: s.chairBX ?? 1.8, z: s.chairBZ ?? 0.22 };
      if (id === 'door') return { x: s.doorX ?? 0, z: s.doorZ ?? -0.68 };
      if (id === 'wall') return { x: s.wallX ?? 0, z: s.wallZ ?? 0.25 };
      if (id === 'practicalLamp') return { x: s.lampX ?? -2.2, z: s.lampZ ?? -0.15 };
      if (id === 'practicalLantern') return { x: s.lanternX ?? (s.ax + 0.35), z: s.lanternZ ?? (s.az + 0.05) };
      if (id === 'practicalNeon') return { x: s.neonX ?? 0, z: -0.92 };
      return null;
    }

    // Same couplings as mouse dragging (seated pawn ↔ its chair)
    function setSelectableActorPos(s, id, x, z) {
      if (!s || !id) return;
      if (id === 'pawnA') { s.ax = x; s.az = z; if (s.aSit && s.chairAOn) { s.chairAX = x; s.chairAZ = z - 0.02; } }
      else if (id === 'pawnB') { s.bx = x; s.bz = z; if (s.bSit && s.chairBOn) { s.chairBX = x; s.chairBZ = z - 0.02; } }
      else if (String(id).startsWith('xp-')) { const p = findExtraPawn(s, id); if (p) { p.x = x; p.z = z; } }
      else if (isCustomPropId(id)) { const p = findCustomProp(s, id); if (p) { p.x = x; p.z = z; } }
      else if (id === 'table') { s.tableX = x; s.tableZ = z; }
      else if (id === 'chairA') { s.chairAX = x; s.chairAZ = z; if (s.aSit) { s.ax = x; s.az = z + 0.02; } }
      else if (id === 'chairB') { s.chairBX = x; s.chairBZ = z; if (s.bSit) { s.bx = x; s.bz = z + 0.02; } }
      else if (id === 'door') { s.doorX = x; s.doorZ = z; }
      else if (id === 'wall') { s.wallX = x; s.wallZ = z; }
      else if (id === 'practicalLamp') { s.lampX = x; s.lampZ = z; }
      else if (id === 'practicalLantern') { s.lanternX = x; s.lanternZ = z; }
      else if (id === 'practicalNeon') { s.neonX = x; }
    }

    // ---- Phase 7-2: watercolor backdrop & sticker props ----------------------------------
    // Permanent backdrop / prop library (own key, survives slides & new projects)
    //   { [id]: { id, name, kind: 'backdrop' | 'prop', dataUrl, rawDataUrl, bakedStickerUrl, aspect, tintColor } }
    //   dataUrl = clean cut-out (transparent PNG) · bakedStickerUrl = the same with the cream die-cut rim baked in
    const PROP_LIBRARY_KEY = 'tooFarStage_propLib_v1';
    let globalPropLibrary = {};
    const FLOOR_THEMES = ['wood', 'watercolor', 'blackbox'];
    const CUSTOM_PROP_MODES = ['panel', 'billboard'];
    const CUSTOM_PROP_STYLES = ['sticker', 'clean', 'standee'];
    const CUSTOM_PROP_BACKSIDES = ['plywood', 'double'];

    function isCustomPropId(id) {
      return typeof id === 'string' && id.startsWith('cp-');
    }

    function findCustomProp(s, id) {
      return (s?.customProps || []).find(p => p.id === id) || null;
    }

    function normalizePropLibraryEntry(a, idHint) {
      if (!a || typeof a !== 'object') return null;
      const id = a.id || idHint;
      if (!id || !isImgDataUrl(a.dataUrl)) return null;
      const aspect = Number(a.aspect);
      return {
        id: String(id),
        name: (typeof a.name === 'string' && a.name.trim()) ? a.name.trim().slice(0, 24) : (a.kind === 'backdrop' ? '배경막' : '소품'),
        kind: a.kind === 'backdrop' ? 'backdrop' : 'prop',
        dataUrl: a.dataUrl,
        rawDataUrl: isImgDataUrl(a.rawDataUrl) ? a.rawDataUrl : a.dataUrl,
        bakedStickerUrl: a.kind !== 'backdrop' && isImgDataUrl(a.bakedStickerUrl) ? a.bakedStickerUrl : null,
        shadowSilhouetteUrl: a.kind !== 'backdrop' && isImgDataUrl(a.shadowSilhouetteUrl) ? a.shadowSilhouetteUrl : null,
        aspect: Number.isFinite(aspect) && aspect > 0.05 ? Math.min(20, aspect) : 1,
        tintColor: typeof a.tintColor === 'string' && /^(rgb\(|#)/.test(a.tintColor) ? a.tintColor : null
      };
    }

    function mergeIntoPropLibrary(incoming) {
      if (!incoming || typeof incoming !== 'object') return 0;
      if (!Array.isArray(incoming) && incoming.globalPropLibrary) return mergeIntoPropLibrary(incoming.globalPropLibrary);
      const list = Array.isArray(incoming) ? incoming : Object.entries(incoming).map(([k, v]) => (v && typeof v === 'object' && !v.id) ? { ...v, id: k } : v);
      let n = 0;
      list.forEach(raw => {
        const e = normalizePropLibraryEntry(raw);
        if (e) { globalPropLibrary[e.id] = e; n++; }
      });
      return n;
    }

    function loadPropLibrary() {
      if (window.USE_LOCAL_FS) return;      // the library comes from assets/backdrops + assets/props
      try { mergeIntoPropLibrary(JSON.parse(bigStoreGet(PROP_LIBRARY_KEY) || '{}')); } catch (e) {}
    }

    let propLibQuotaWarned = false;
    function savePropLibraryNow() {
      if (window.USE_LOCAL_FS) { scheduleLocalFsSync(); return true; }
      try {
        bigStoreSet(PROP_LIBRARY_KEY, JSON.stringify(globalPropLibrary));
        propLibQuotaWarned = false;
        return true;
      } catch (e) {
        if (!propLibQuotaWarned) {
          propLibQuotaWarned = true;
          showToast('⚠️ 브라우저 저장 용량이 가득 차 소품·배경 보관함을 저장하지 못했습니다. 📦 소품·배경팩으로 내보낸 뒤 안 쓰는 자산을 삭제해 주세요.');
        }
        return false;
      }
    }

    function getDefaultBackdropState() {
      return { assetId: null, opacity: 1.0, lightReact: 0.85, sideWallTint: true, floorTheme: 'wood' };
    }

    function normalizeCustomProp(p, idx = 0) {
      if (!p || typeof p !== 'object') return null;
      const num = (v, d) => (Number.isFinite(Number(v)) ? Number(v) : d);
      return {
        id: isCustomPropId(p.id) && /^[\w-]+$/.test(p.id) ? p.id : ('cp-' + Date.now().toString(36) + idx + Math.random().toString(36).slice(2, 5)),
        assetId: typeof p.assetId === 'string' ? p.assetId : null,
        name: (typeof p.name === 'string' && p.name.trim()) ? p.name.trim().slice(0, 16) : '소품',
        x: num(p.x, 0),
        z: Math.max(-0.94, Math.min(0.94, num(p.z, 0))),
        yOffset: Math.max(0, Math.min(2.5, num(p.yOffset, 0))),
        scale: Math.max(0.3, Math.min(2.5, num(p.scale, 1))),
        flip: !!p.flip,
        mode: CUSTOM_PROP_MODES.includes(p.mode) ? p.mode : 'panel',          // new props stand as 3D panels
        yaw: ((Math.round(num(p.yaw, 0)) % 360) + 360) % 360,
        style: CUSTOM_PROP_STYLES.includes(p.style) ? p.style : 'sticker',
        backside: CUSTOM_PROP_BACKSIDES.includes(p.backside) ? p.backside : 'plywood',
        showStrut: p.showStrut !== false,
        castShadow: p.castShadow !== false          // 🌑 stage lights throw its prop-shaped floor shadow
      };
    }

    // Missing on older slides → defaults (backdrop object, empty customProps)
    function ensureStageDecor(s) {
      if (!s) return;
      const b = (s.backdrop && typeof s.backdrop === 'object') ? s.backdrop : {};
      const d = getDefaultBackdropState();
      const num01 = (v, dv) => (Number.isFinite(Number(v)) ? Math.max(0, Math.min(1, Number(v))) : dv);
      s.backdrop = {
        assetId: typeof b.assetId === 'string' ? b.assetId : null,
        opacity: Math.max(0.2, num01(b.opacity, d.opacity)),
        lightReact: num01(b.lightReact, d.lightReact),
        sideWallTint: b.sideWallTint !== false,
        floorTheme: FLOOR_THEMES.includes(b.floorTheme) ? b.floorTheme : 'wood'
      };
      s.customProps = (Array.isArray(s.customProps) ? s.customProps : []).map(normalizeCustomProp).filter(Boolean);
    }

    // Keep inside the stage (same limits as screenToStage)
    function clampStagePos(x, z, s = stageState) {
      const { halfW } = getStageHalfDims(s);
      const maxX = halfW - 0.35;
      return {
        x: Number(Math.max(-maxX, Math.min(maxX, x)).toFixed(3)),
        z: Number(Math.max(-0.94, Math.min(0.94, z)).toFixed(4))
      };
    }

    // 0.25 m magnetic grid (z is normalised, so snap its metric value)
    function snapStagePos(x, z, s = stageState, step = GRID_SNAP_STEP) {
      const { halfD } = getStageHalfDims(s);
      const sx = Math.round(x / step) * step;
      const szM = Math.round((z * halfD) / step) * step;
      return clampStagePos(sx, szM / halfD, s);
    }

    function getSelectableActorLabel(s, id) {
      if (id === 'pawnA') return s.aName || '말 A';
      if (id === 'pawnB') return s.bName || '말 B';
      if (String(id).startsWith('xp-')) return findExtraPawn(s, id)?.name || '인물';
      if (isCustomPropId(id)) return findCustomProp(s, id)?.name || '소품';
      return { table: '테이블', chairA: '의자 A', chairB: '의자 B', door: '문', wall: '벽', practicalLamp: '스탠드 램프', practicalLantern: '랜턴', practicalNeon: '네온' }[id] || id;
    }

    function project3D(wx, wy, wz) {
      const dims = getStageHalfDims();
      const fitScale = Math.min(1.18, Math.max(0.68, 10.8 / Math.max(dims.width, dims.depth * 1.52)));

      const yawRad = ((viewCam.yaw || 0) * Math.PI) / 180;
      const pitchRad = ((viewCam.pitch ?? 24) * Math.PI) / 180;
      const cosY = Math.cos(yawRad);
      const sinY = Math.sin(yawRad);
      const cosP = Math.cos(pitchRad);
      const sinP = Math.sin(pitchRad);

      const dx = wx;
      const dy = wy - 0.85;
      const dz = wz;

      const rx = dx * cosY - dz * sinY;
      const depthZ = dx * sinY + dz * cosY;

      const camZ = depthZ * cosP + dy * sinP;
      const ry = dy * cosP - depthZ * sinP;

      const camDist = 14.5;
      const denom = Math.max(2.8, camDist - camZ);
      const perspScale = (camDist / denom) * (viewCam.zoom || 1.0) * fitScale;
      const pxPerMeter = 126;

      // Camera-frame pan (preset framing) + free editor pan (camPanX / camPanY)
      const screenX = 800 + (viewCam.panX || 0) + editorState.camPanX + rx * pxPerMeter * perspScale;
      const screenY = 505 + (viewCam.panY || 0) + editorState.camPanY - ry * pxPerMeter * perspScale;
      const depthT = Math.max(0, Math.min(1, (camZ + dims.halfD) / Math.max(2.0, dims.depth)));

      return { screenX, screenY, scale: perspScale, camZ, depthT };
    }

    function stageToScreen(x, z, y = 0) {
      const { halfD } = getStageHalfDims();
      return project3D(x, y, z * halfD);
    }

    function screenToStage(sx, sy) {
      const dims = getStageHalfDims();
      const fitScale = Math.min(1.18, Math.max(0.68, 10.8 / Math.max(dims.width, dims.depth * 1.52)));

      const yawRad = ((viewCam.yaw || 0) * Math.PI) / 180;
      const pitchRad = ((viewCam.pitch ?? 24) * Math.PI) / 180;
      const cosY = Math.cos(yawRad);
      const sinY = Math.sin(yawRad);
      const cosP = Math.cos(pitchRad);
      const sinP = Math.sin(pitchRad);
      const zoom = (viewCam.zoom || 1.0) * fitScale;

      // Inverse of project3D: remove both pans before un-projecting (drags stay exact while panned)
      const u = (sx - 800 - (viewCam.panX || 0) - editorState.camPanX) / (126 * zoom);
      const v = (505 + (viewCam.panY || 0) + editorState.camPanY - sy) / (126 * zoom);

      const camDist = 14.5;
      const dy = -0.85;
      const denomD = camDist * sinP - v * cosP;
      let depthZ = 0;
      if (Math.abs(denomD) > 0.04) {
        depthZ = (camDist * dy * cosP - v * (camDist - dy * sinP)) / denomD;
      }
      depthZ = Math.max(-(dims.halfD + 1.5), Math.min(dims.halfD + 1.5, depthZ));
      const camZ = depthZ * cosP + dy * sinP;
      const rx = (u * (camDist - camZ)) / camDist;

      const wx = rx * cosY + depthZ * sinY;
      const wz = -rx * sinY + depthZ * cosY;

      const maxX = dims.halfW - 0.35;
      const x = Math.max(-maxX, Math.min(maxX, wx));
      const z = Math.max(-0.94, Math.min(0.94, wz / dims.halfD));
      return { x: Number(x.toFixed(2)), z: Number(z.toFixed(2)) };
    }

    let audioCtx = null;
    function playTriggerSound(type = 'click') {
      if (!document.getElementById('toggle-sound')?.checked) return;
      try {
        if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        if (audioCtx.state === 'suspended') audioCtx.resume();
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = type === 'blackout' ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(type === 'blackout' ? 240 : 680, audioCtx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(type === 'blackout' ? 95 : 190, audioCtx.currentTime + 0.045);
        gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.05);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.055);
      } catch (e) {}
    }

    let toastTimer = null;
    function showToast(msg) {
      const box = document.getElementById('toast-msg');
      const txt = document.getElementById('toast-text');
      if (!box || !txt) return;
      txt.textContent = msg;
      box.classList.remove('opacity-0');
      box.classList.add('opacity-100');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => {
        box.classList.remove('opacity-100');
        box.classList.add('opacity-0');
      }, 2200);
    }

    // Text the user typed or a loaded project carried (names, titles) → safe inside HTML / SVG markup and attributes
    function escHtml(value) {
      return String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    }

    function formatHighlightedScript(text, style = 'yellow') {
      const safe = (text || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
      const cls = style === 'crimson' ? 'hl-mark-crimson' : 'hl-mark-yellow';
      return safe.replace(/\*([^*]+)\*/g, `<span class="${cls}">$1</span>`);
    }

    // ============================================================================
    // 2. STATE STORE, UNDO/REDO STACK, QUICK LOOKS & 3×3 / 4×3 AREA ENGINE
    // ============================================================================
    const STORAGE_KEY = 'neomudo_meon_25d_stage_v110';
    const QUICK_LOOKS_KEY = 'neomudo_quick_looks_v110';

    let slides = [];
    let currentSlideIdx = 0;
    let selectedLightIdx = 0;
    let activeGroupId = 'G1';
    let collapsedGroupIds = {};
    let soloLightId = null;
    let soloAreaCode = null;
    let stageState = {};

    // Undo / Redo History Stack (v11.0 Phase 2)
    let undoStack = [];
    let redoStack = [];
    let lastCommittedJson = '';

    // Auto-Cue Play Timer (v11.0 Phase 3)
    let isAutoCuePlaying = false;
    let autoCueTimer = null;

    // Console Manager UI State
    let lightSubTab = 'manager'; // 'manager' | 'inspector' | 'advanced'
    let channelViewMode = 'list';
    let channelSearchQuery = '';
    let channelFilterType = 'all';
    let selectedFixtureIds = new Set();
    let lastCheckedFixIdx = null;
    let copiedLookProps = null;
    let isStageEnvCollapsed = false;
    let isAutoAreaCollapsed = false;
    let isAreaPickMode = false;
    let pickedAreaZones = new Set();

    // Permanent Custom Pawn Library (own localStorage key, survives slides & new projects)
    // { [id]: { id, name, dataUrl, rawDataUrl, faceMaskUrl, scale, imgFlip, hairMask, faceX, faceY, faceScale,
    //          faceStyle, eyeSpread, mouthGap, headTurn, strokeWeight, carveRim, woodInkBlend,
    //          mouthFollow, sphereWrap, toleranceFactor, faceSchema } }
    const PAWN_LIBRARY_KEY = 'tooFarStage_pawnLib_v1';
    let globalPawnLibrary = {};
    const PAWN_KEYS = ['a', 'b'];               // fixed main pawns; extra pawns live in stageState.extraPawns
    const PAWN_DEFAULT_NAMES = { a: '말 A', b: '말 B' };
    // Front-symmetric reference (no per-character offset baked into the defaults).
    // Sized for the small wooden head bead of a full-body pawn: higher (-104) and smaller (78 %) so the
    // mouth stays inside the chin instead of sliding onto the jaw line / collar.
    const PAWN_FACE_X_DEFAULT = 0;
    const PAWN_FACE_Y_DEFAULT = -104;
    const PAWN_FACE_SCALE_DEFAULT = 0.78;
    const PAWN_FACE_X_MIN = -62;
    const PAWN_FACE_X_MAX = 62;
    const PAWN_FACE_Y_MIN = -140;
    const PAWN_FACE_Y_MAX = 0;
    const PAWN_FACE_SCALE_MIN = 0.5;
    const PAWN_FACE_SCALE_MAX = 2.0;
    const PAWN_IMG_SCALE_MIN = 0.6;
    const PAWN_IMG_SCALE_MAX = 1.6;
    // 4 = anchor (6, -96, 95%) era · 5 = front-symmetric defaults (0, -96, 92%, headTurn 0, mouthGap 0.82)
    // (defaults later tightened to (0, -104, 78%), mouthGap 0.74, eyeSpread 0.84; stored values are kept)
    const PAWN_FACE_SCHEMA = 5;
    const PAWN_FACE_ANCHOR_SCHEMA = 4;
    const EXTRA_PAWN_COATS = ['#eab308', '#9333ea', '#16a34a', '#ea580c', '#0d9488', '#db2777', '#4f46e5', '#65a30d'];

    // ---- Face rig ('나무말 얼굴 & 마스킹 정밀 조율 실험실 v2.4' golden ratio) ----------------
    const PAWN_FACE_STYLES = ['monoline', 'woodcut'];
    const PAWN_RIG_DEFAULTS = {
      faceStyle: 'monoline',
      eyeSpread: 0.84,
      mouthGap: 0.74,               // open / wide mouths stay above the jaw line
      headTurn: 0.0,                // static head yaw (− = turned left, + = turned right); 0 = perfectly frontal
      strokeWeight: 2.6,
      carveRim: 0.55,
      woodInkBlend: 0.88,
      mouthFollow: 0.60,
      sphereWrap: 0.35,
      toleranceFactor: 1.00
    };
    const PAWN_RIG_RANGES = {
      eyeSpread: [0.6, 1.4],
      mouthGap: [0.6, 1.5],
      headTurn: [-0.6, 0.6],
      strokeWeight: [1.2, 5.0],
      carveRim: [0, 1],
      woodInkBlend: [0.3, 1],
      mouthFollow: [0, 1],
      sphereWrap: [0, 0.8],
      toleranceFactor: [0.6, 1.6]
    };
    const PAWN_RIG_KEYS = Object.keys(PAWN_RIG_DEFAULTS);

    function clampPawnRigValue(key, v) {
      if (key === 'faceStyle') return PAWN_FACE_STYLES.includes(v) ? v : PAWN_RIG_DEFAULTS.faceStyle;
      const n = Number(v);
      const [lo, hi] = PAWN_RIG_RANGES[key] || [-Infinity, Infinity];
      if (v === null || v === undefined || v === '' || !Number.isFinite(n)) return PAWN_RIG_DEFAULTS[key];
      return Math.max(lo, Math.min(hi, Math.round(n * 1000) / 1000));
    }

    // Pick every rig key from src (missing / invalid → golden default)
    function normalizePawnRig(src) {
      const out = {};
      PAWN_RIG_KEYS.forEach(k => { out[k] = clampPawnRigValue(k, src ? src[k] : undefined); });
      return out;
    }

    // Rig written before schema 5 that still holds the old asymmetric defaults → front-symmetric values
    function normalizePawnRigForSchema(src, schema) {
      const rig = normalizePawnRig(src);
      if ((schema || 1) < PAWN_FACE_SCHEMA) {
        if (rig.headTurn === 0.15) rig.headTurn = 0;
        if (rig.mouthGap === 0.9) rig.mouthGap = PAWN_RIG_DEFAULTS.mouthGap;
      }
      return rig;
    }

    function clampPawnFaceX(v) {
      const n = Number(v);
      return Number.isFinite(n) ? Math.max(PAWN_FACE_X_MIN, Math.min(PAWN_FACE_X_MAX, Math.round(n))) : PAWN_FACE_X_DEFAULT;
    }

    function clampPawnFaceY(v) {
      const n = Number(v);
      return Number.isFinite(n) ? Math.max(PAWN_FACE_Y_MIN, Math.min(PAWN_FACE_Y_MAX, Math.round(n))) : PAWN_FACE_Y_DEFAULT;
    }

    function clampPawnFaceScale(v) {
      const n = Number(v);
      return Number.isFinite(n) && n > 0 ? Math.max(PAWN_FACE_SCALE_MIN, Math.min(PAWN_FACE_SCALE_MAX, Math.round(n * 100) / 100)) : PAWN_FACE_SCALE_DEFAULT;
    }

    function clampPawnScale(v) {
      const n = Number(v);
      return Number.isFinite(n) && n > 0 ? Math.max(PAWN_IMG_SCALE_MIN, Math.min(PAWN_IMG_SCALE_MAX, n)) : 1.0;
    }

    // Face-preset migration. Data written before schema 4 that still holds an old *default* anchor
    // (Y -118 / -88 / -106 with X 0 and size 100%) moves to the new default (6, -96, 95%).
    // Hand-tuned values are kept as they were (missing X → 0, missing size → 100% = old appearance).
    function migrateLegacyFacePreset(fx, fy, fs, schema) {
      const has = (v) => v !== undefined && v !== null && Number.isFinite(Number(v));
      if ((schema || 1) >= PAWN_FACE_ANCHOR_SCHEMA) {
        // Schema 4 stored the old asymmetric golden anchor (6, -96, 95%) → front-symmetric (0, -96, 92%)
        if ((schema || 1) < PAWN_FACE_SCHEMA && Number(fx) === 6 && Number(fy) === -96 && Number(fs) === 0.95) {
          return { faceX: PAWN_FACE_X_DEFAULT, faceY: PAWN_FACE_Y_DEFAULT, faceScale: PAWN_FACE_SCALE_DEFAULT };
        }
        return {
          faceX: clampPawnFaceX(has(fx) ? fx : PAWN_FACE_X_DEFAULT),
          faceY: clampPawnFaceY(has(fy) ? fy : PAWN_FACE_Y_DEFAULT),
          faceScale: clampPawnFaceScale(has(fs) ? fs : PAWN_FACE_SCALE_DEFAULT)
        };
      }
      const y = Number(fy);
      const isOldDefault = !has(fy) || ([-118, -88, -106].includes(y) && (!has(fx) || Number(fx) === 0) && (!has(fs) || Number(fs) === 1));
      if (isOldDefault) {
        return { faceX: PAWN_FACE_X_DEFAULT, faceY: PAWN_FACE_Y_DEFAULT, faceScale: PAWN_FACE_SCALE_DEFAULT };
      }
      return {
        faceX: clampPawnFaceX(has(fx) ? fx : 0),
        faceY: clampPawnFaceY(y),
        faceScale: clampPawnFaceScale(has(fs) ? fs : 1.0)
      };
    }

    // ---- Body facing & 4-view turnaround ------------------------------------------------
    // bodyFacing (deg): 0 = audience (front), 90 = stage right (screen right from [V]), 180 = upstage, 270 = left
    function normalizeBodyFacing(v) {
      const n = Number(v);
      if (!Number.isFinite(n)) return 0;
      return ((Math.round(n) % 360) + 360) % 360;
    }

    const isImgDataUrl = (u) => typeof u === 'string' && u.startsWith('data:image/');

    // ---- Phase 6.5: 8-view turnaround (keys = the direction the character looks on screen) ----
    //   front 0° · frontRight +45° · right +90° · backRight +135° · back 180°
    //   backLeft −135° · left −90° · frontLeft −45°
    const PAWN_VIEW_KEYS_8 = ['front', 'frontRight', 'right', 'backRight', 'back', 'backLeft', 'left', 'frontLeft'];
    const PAWN_STORED_VIEW_KEYS = PAWN_VIEW_KEYS_8.filter(k => k !== 'front');   // front = top-level fields
    const PAWN_BACK_VIEW_KINDS = ['back', 'backLeft', 'backRight'];               // no expression on these
    const PAWN_DIAGONAL_VIEW_KINDS = ['frontRight', 'backRight', 'backLeft', 'frontLeft'];
    const PAWN_MIRROR_VIEW = { frontLeft: 'frontRight', frontRight: 'frontLeft', left: 'right', right: 'left', backLeft: 'backRight', backRight: 'backLeft', front: 'front', back: 'back' };

    // 1 = single image (+ auto wooden backplate) · 4 = front/back/left/right · 8 = full turnaround
    function detectPawnTurnaroundMode(asset) {
      const v = asset?.views;
      if (!v) return 1;
      if (PAWN_DIAGONAL_VIEW_KINDS.some(k => v[k]?.dataUrl)) return 8;
      return (v.back?.dataUrl || v.left?.dataUrl || v.right?.dataUrl) ? 4 : 1;
    }

    // ViewData { dataUrl, faceMaskUrl, faceX, faceY, faceScale, headTurn }; back kinds keep only { dataUrl }
    function normalizePawnViewData(v, kind) {
      if (!v || typeof v !== 'object' || !isImgDataUrl(v.dataUrl)) return null;
      if (PAWN_BACK_VIEW_KINDS.includes(kind)) return { dataUrl: v.dataUrl };
      const defTurn = kind === 'right' ? 0.26 : kind === 'left' ? -0.26 : kind === 'frontRight' ? 0.18 : kind === 'frontLeft' ? -0.18 : 0;
      return {
        dataUrl: v.dataUrl,
        faceMaskUrl: isImgDataUrl(v.faceMaskUrl) ? v.faceMaskUrl : null,
        faceX: clampPawnFaceX(v.faceX ?? PAWN_FACE_X_DEFAULT),
        faceY: clampPawnFaceY(v.faceY ?? PAWN_FACE_Y_DEFAULT),
        faceScale: clampPawnFaceScale(v.faceScale ?? PAWN_FACE_SCALE_DEFAULT),
        headTurn: clampPawnRigValue('headTurn', v.headTurn ?? defTurn)
      };
    }

    // views.front is never stored twice: the top-level fields ARE the front view (old 1-image entries stay valid)
    function normalizePawnViews(views) {
      if (!views || typeof views !== 'object') return null;
      const out = { front: null };
      PAWN_STORED_VIEW_KEYS.forEach(k => { out[k] = normalizePawnViewData(views[k], k); });
      return PAWN_STORED_VIEW_KEYS.some(k => out[k]) ? out : null;
    }

    // Resolved view for rendering: 'front' | 'back' | 'left' | 'right'
    function getPawnAssetView(asset, kind) {
      if (!asset) return null;
      if (kind === 'front') {
        return { dataUrl: asset.dataUrl, faceMaskUrl: asset.faceMaskUrl, faceX: asset.faceX, faceY: asset.faceY, faceScale: asset.faceScale, headTurn: asset.headTurn };
      }
      return asset.views?.[kind] || null;
    }

    // Library entry = image + saved role name + full face rig
    // (lab format: { id, name, dataUrl, rawDataUrl, faceMaskUrl, scale, imgFlip, faceStyle, faceX, faceY,
    //   faceScale, eyeSpread, mouthGap, headTurn, strokeWeight, woodInkBlend, carveRim, mouthFollow,
    //   sphereWrap, hairMask, toleranceFactor })
    function normalizePawnLibraryEntry(a, idHint) {
      if (!a || typeof a !== 'object') return null;
      // Packs that only carry views.front: promote it to the top-level (front) fields
      if (!isImgDataUrl(a.dataUrl) && isImgDataUrl(a.views?.front?.dataUrl)) {
        const f = a.views.front;
        a = { ...a, dataUrl: f.dataUrl, faceMaskUrl: a.faceMaskUrl ?? f.faceMaskUrl, faceX: a.faceX ?? f.faceX, faceY: a.faceY ?? f.faceY, faceScale: a.faceScale ?? f.faceScale, headTurn: a.headTurn ?? f.headTurn };
      }
      const id = a.id || idHint;
      if (!id || typeof a.dataUrl !== 'string' || !a.dataUrl.startsWith('data:image/')) return null;
      // Lab packs always carry the current face anchor (schema >= 4 semantics)
      const schema = a.faceSchema || (a.faceStyle || a.eyeSpread !== undefined ? PAWN_FACE_SCHEMA : undefined);
      const face = migrateLegacyFacePreset(a.faceX, a.faceY, a.faceScale, schema);
      const views = normalizePawnViews(a.views);
      // turnaroundMode: stored value when consistent with the views, otherwise detected (old entries → 4 / 1)
      const detectedMode = detectPawnTurnaroundMode({ views });
      const storedMode = Number(a.turnaroundMode);
      const turnaroundMode = ([1, 4, 8].includes(storedMode) && (storedMode === 1 ? !views : !!views)) ? Math.max(storedMode, detectedMode) : detectedMode;
      return {
        id: String(id),
        name: (typeof a.name === 'string' && a.name.trim()) ? a.name.trim().slice(0, 24) : '외형',
        isTurnaroundSheet: !!a.isTurnaroundSheet && !!views,
        turnaroundMode,
        views,
        autoBackDataUrl: isImgDataUrl(a.autoBackDataUrl) ? a.autoBackDataUrl : null,
        dataUrl: a.dataUrl,
        // 8-view assets keep no raw copy (localStorage budget); everything else falls back to dataUrl as before
        rawDataUrl: isImgDataUrl(a.rawDataUrl) ? a.rawDataUrl : (turnaroundMode === 8 ? null : a.dataUrl),
        faceX: face.faceX,
        faceY: face.faceY,
        faceScale: face.faceScale,
        scale: clampPawnScale(a.scale ?? a.imgScale ?? 1.0),
        imgFlip: !!a.imgFlip,
        hairMask: a.hairMask !== false,
        ...normalizePawnRigForSchema(a, schema),
        faceMaskUrl: (typeof a.faceMaskUrl === 'string' && a.faceMaskUrl.startsWith('data:image/')) ? a.faceMaskUrl : null,
        faceSchema: PAWN_FACE_SCHEMA
      };
    }

    // Merge entries (object map, array, or a wrapped pack) into the library. Returns number merged.
    function mergeIntoPawnLibrary(incoming) {
      if (!incoming || typeof incoming !== 'object') return 0;
      if (!Array.isArray(incoming)) {
        if (incoming.globalPawnLibrary && typeof incoming.globalPawnLibrary === 'object') return mergeIntoPawnLibrary(incoming.globalPawnLibrary);
        if (Array.isArray(incoming.pawns)) return mergeIntoPawnLibrary(incoming.pawns);
        if (typeof incoming.dataUrl === 'string') return mergeIntoPawnLibrary([incoming]);
      }
      const list = Array.isArray(incoming) ? incoming : Object.entries(incoming).map(([k, v]) => (v && typeof v === 'object' && !v.id) ? { ...v, id: k } : v);
      let n = 0;
      list.forEach(raw => {
        const entry = normalizePawnLibraryEntry(raw);
        if (entry) { globalPawnLibrary[entry.id] = entry; n++; }
      });
      return n;
    }

    function loadPawnLibrary() {
      if (window.USE_LOCAL_FS) return;      // the library comes from assets/pawns (see initLocalFsBackend)
      try {
        const parsed = JSON.parse(bigStoreGet(PAWN_LIBRARY_KEY) || '{}');
        mergeIntoPawnLibrary(parsed);
      } catch (e) {}
    }

    let pawnLibSaveTimer = null;
    let pawnLibQuotaWarned = false;
    function savePawnLibraryNow() {
      clearTimeout(pawnLibSaveTimer);
      pawnLibSaveTimer = null;
      if (window.USE_LOCAL_FS) { scheduleLocalFsSync(); return true; }
      try {
        bigStoreSet(PAWN_LIBRARY_KEY, JSON.stringify(globalPawnLibrary));
        pawnLibQuotaWarned = false;
        return true;
      } catch (e) {
        if (!pawnLibQuotaWarned) {
          pawnLibQuotaWarned = true;
          showToast('⚠️ 브라우저 저장 공간이 부족합니다. [📦 캐릭터팩 저장]으로 백업 후 안 쓰는 말을 정리해 주세요.');
        }
        return false;
      }
    }

    // Debounced save (slider drags fire many times per second)
    function savePawnLibrary() {
      clearTimeout(pawnLibSaveTimer);
      pawnLibSaveTimer = setTimeout(savePawnLibraryNow, 400);
    }

    // ============================================================================
    // LOCAL FOLDER BACKEND (v1.0 step 1) — server/local_server.ps1 on http://localhost:8765
    //   assets/pawns · assets/backdrops · assets/props  (image files + <id>.json metadata)
    //   projects/_autosave.json (deck, debounced 1.2 s) · projects/<name>.json · exports/
    //   In memory nothing changes: library entries keep their data: URLs exactly as before, so every
    //   renderer / mask / face tool works unchanged. Only persistence moves to the PC folders.
    //   No server (index.html opened directly, or the server window closed) → localStorage as before.
    // ============================================================================
    window.USE_LOCAL_FS = false;
    const LOCAL_FS_CATS = ['pawns', 'backdrops', 'props'];
    const DECK_SAVED_AT_KEY = 'tooFarStage_deckSavedAt_v1';
    const LOCAL_FS = {
      known: { pawns: {}, backdrops: {}, props: {} },   // id → { fp, looseFile } as last written to / read from disk
      syncTimer: null, syncing: false, again: false, failWarned: false,
      bootDeck: null, deckTimer: null, deckPending: null, projectName: ''
    };

    async function fsFetchJson(url, opts = {}, timeoutMs = 20000) {
      const ctl = typeof AbortController === 'function' ? new AbortController() : null;
      const t = ctl ? setTimeout(() => ctl.abort(), timeoutMs) : null;
      try {
        const res = await fetch(url, { cache: 'no-store', ...opts, signal: ctl?.signal });
        if (!res.ok) return null;
        return await res.json();
      } catch (e) {
        return null;
      } finally {
        if (t) clearTimeout(t);
      }
    }
    const fsPostJson = (url, body, timeoutMs = 60000) =>
      fsFetchJson(url, { method: 'POST', headers: { 'Content-Type': 'application/json; charset=utf-8' }, body: JSON.stringify(body) }, timeoutMs);

    // Cheap change fingerprint: images by length + tail, everything else by value (key order fixed)
    function fsFingerprint(v) {
      if (typeof v === 'string') return v.startsWith('data:') ? `D${v.length}:${v.slice(-48)}` : JSON.stringify(v);
      if (Array.isArray(v)) return `[${v.map(fsFingerprint).join(',')}]`;
      if (v && typeof v === 'object') return `{${Object.keys(v).sort().map(k => `${k}:${fsFingerprint(v[k])}`).join(',')}}`;
      return JSON.stringify(v ?? null);
    }

    function fsBlobToDataUrl(blob) {
      return new Promise((resolve, reject) => {
        const r = new FileReader();
        r.onload = () => resolve(r.result);
        r.onerror = reject;
        r.readAsDataURL(blob);
      });
    }
    async function fsUrlToDataUrl(url) {
      if (!url) return null;
      try {
        const res = await fetch(url, { cache: 'no-store' });
        if (!res.ok) return null;
        return await fsBlobToDataUrl(await res.blob());
      } catch (e) { return null; }
    }
    function fsImageAspect(dataUrl) {
      return new Promise(resolve => {
        const img = new Image();
        img.onload = () => resolve(img.naturalHeight ? img.naturalWidth / img.naturalHeight : 1);
        img.onerror = () => resolve(1);
        img.src = dataUrl;
      });
    }

    function fsCategoryOfProp(e) { return e.kind === 'backdrop' ? 'backdrops' : 'props'; }

    // Library entry → { meta (no images), files (data: URLs the server turns into image files) }
    function splitPawnEntryForDisk(e) {
      const meta = {};
      Object.entries(e).forEach(([k, v]) => {
        if (!['dataUrl', 'rawDataUrl', 'faceMaskUrl', 'autoBackDataUrl', 'views'].includes(k)) meta[k] = v;
      });
      const files = { main: e.dataUrl };
      meta.rawSame = e.rawDataUrl === e.dataUrl;
      if (isImgDataUrl(e.rawDataUrl) && !meta.rawSame) files.raw = e.rawDataUrl;
      if (isImgDataUrl(e.faceMaskUrl)) files.mask = e.faceMaskUrl;
      if (isImgDataUrl(e.autoBackDataUrl)) files.autoBack = e.autoBackDataUrl;
      if (e.views) {
        meta.viewMeta = {};
        files.views = {};
        Object.entries(e.views).forEach(([k, v]) => {
          if (!v || !isImgDataUrl(v.dataUrl)) return;
          const { dataUrl, faceMaskUrl, ...rest } = v;
          meta.viewMeta[k] = rest;
          files.views[k] = isImgDataUrl(faceMaskUrl) ? { dataUrl, maskDataUrl: faceMaskUrl } : { dataUrl };
        });
      }
      return { meta, files };
    }

    // The baked sticker travels in the server's generic view slot → assets/props/<id>_view_baked.<ext>
    function splitPropEntryForDisk(e) {
      const meta = { name: e.name, kind: e.kind, aspect: e.aspect, tintColor: e.tintColor, rawSame: e.rawDataUrl === e.dataUrl };
      const files = { main: e.dataUrl };
      if (isImgDataUrl(e.rawDataUrl) && !meta.rawSame) files.raw = e.rawDataUrl;
      if (isImgDataUrl(e.bakedStickerUrl)) files.views = { baked: { dataUrl: e.bakedStickerUrl } };
      if (isImgDataUrl(e.shadowSilhouetteUrl)) files.views = { ...(files.views || {}), shadow: { dataUrl: e.shadowSilhouetteUrl } };
      return { meta, files };
    }

    // Asset that came from an image dropped into assets/ by hand (no metadata / processing yet)
    function isLooseDiskAsset(id) {
      return LOCAL_FS_CATS.some(c => !!LOCAL_FS.known[c]?.[id]?.looseFile);
    }

    // Disk metadata (+ image paths) → raw library entry with data: URLs (normalised by the merge functions)
    async function rebuildEntryFromDisk(cat, m) {
      const f = m.files || {};
      const main = await fsUrlToDataUrl(f.main);
      if (!main) return null;
      if (m.loose) {
        const name = String(m.name || '').slice(0, 24);
        if (cat === 'pawns') return { id: m.id, name, dataUrl: main };
        return { id: m.id, name, kind: cat === 'backdrops' ? 'backdrop' : 'prop', dataUrl: main, aspect: await fsImageAspect(main) };
      }
      const { files, category, savedAt, viewMeta, rawSame, loose, looseFile, ...rest } = m;
      const e = { ...rest, dataUrl: main };
      e.rawDataUrl = f.raw ? await fsUrlToDataUrl(f.raw) : (rawSame ? main : null);
      if (cat !== 'pawns' && f.views?.baked?.dataUrl) e.bakedStickerUrl = await fsUrlToDataUrl(f.views.baked.dataUrl);
      if (cat !== 'pawns' && f.views?.shadow?.dataUrl) e.shadowSilhouetteUrl = await fsUrlToDataUrl(f.views.shadow.dataUrl);
      if (cat === 'pawns') {
        e.faceMaskUrl = f.mask ? await fsUrlToDataUrl(f.mask) : null;
        e.autoBackDataUrl = f.autoBack ? await fsUrlToDataUrl(f.autoBack) : null;
        const keys = new Set([...Object.keys(viewMeta || {}), ...Object.keys(f.views || {})]);
        if (keys.size) {
          e.views = {};
          for (const k of keys) {
            const vf = (f.views || {})[k] || {};
            const dataUrl = await fsUrlToDataUrl(vf.dataUrl);
            if (!dataUrl) continue;
            e.views[k] = { ...((viewMeta || {})[k] || {}), dataUrl, faceMaskUrl: vf.maskDataUrl ? await fsUrlToDataUrl(vf.maskDataUrl) : null };
          }
        }
      }
      return e;
    }

    // Replace the in-memory libraries with what is in assets/ (records what is on disk in LOCAL_FS.known)
    async function loadLibrariesFromDisk() {
      const list = await fsFetchJson('/api/assets', {}, 30000);
      if (!list) return false;
      const pawns = {}, propLib = {};
      const known = { pawns: {}, backdrops: {}, props: {} };
      for (const cat of LOCAL_FS_CATS) {
        const items = Array.isArray(list[cat]) ? list[cat] : [];
        // metadata entries win over a hand-dropped loose file that got the same id
        items.sort((a, b) => (a.loose ? 1 : 0) - (b.loose ? 1 : 0));
        for (const m of items) {
          if (!m || !m.id) continue;
          if (known[cat][m.id]) {
            // the original hand-dropped file of an asset that has been processed since: delete it along with the asset
            if (m.loose && m.looseFile) known[cat][m.id].extraFile = m.looseFile;
            continue;
          }
          const raw = await rebuildEntryFromDisk(cat, m);
          if (!raw) continue;
          const entry = cat === 'pawns' ? normalizePawnLibraryEntry(raw) : normalizePropLibraryEntry(raw);
          if (!entry) continue;
          if (cat === 'pawns') pawns[entry.id] = entry; else propLib[entry.id] = entry;
          known[cat][entry.id] = { fp: fsFingerprint(entry), looseFile: m.loose ? m.looseFile : null };
        }
      }
      Object.keys(globalPawnLibrary).forEach(k => delete globalPawnLibrary[k]);
      Object.assign(globalPawnLibrary, pawns);
      globalPropLibrary = propLib;
      LOCAL_FS.known = known;
      return true;
    }

    // Write what changed since the last sync (new / edited entries saved, removed entries deleted)
    async function syncLibrariesToDisk() {
      if (!window.USE_LOCAL_FS) return true;
      if (LOCAL_FS.syncing) { LOCAL_FS.again = true; return false; }
      LOCAL_FS.syncing = true;
      let ok = true;
      try {
        const want = { pawns: {}, backdrops: {}, props: {} };
        Object.values(globalPawnLibrary).forEach(e => { if (e?.id) want.pawns[e.id] = e; });
        Object.values(globalPropLibrary).forEach(e => { if (e?.id) want[fsCategoryOfProp(e)][e.id] = e; });
        for (const cat of LOCAL_FS_CATS) {
          for (const [id, e] of Object.entries(want[cat])) {
            const fp = fsFingerprint(e);
            const k = LOCAL_FS.known[cat][id];
            if (k && k.fp === fp) continue;
            const split = cat === 'pawns' ? splitPawnEntryForDisk(e) : splitPropEntryForDisk(e);
            const r = await fsPostJson('/api/assets/save', { category: cat, id, ...split });
            if (r && r.ok) LOCAL_FS.known[cat][id] = { fp, looseFile: k?.looseFile || null, extraFile: k?.extraFile || null };
            else ok = false;
          }
          for (const [id, k] of Object.entries(LOCAL_FS.known[cat])) {
            if (want[cat][id]) continue;
            const r = await fsPostJson('/api/assets/delete', { category: cat, id, looseFile: k.looseFile || k.extraFile || undefined });
            if (r && r.ok) delete LOCAL_FS.known[cat][id];
            else ok = false;
          }
        }
      } catch (e) {
        ok = false;
      } finally {
        LOCAL_FS.syncing = false;
      }
      if (!ok && !LOCAL_FS.failWarned) {
        LOCAL_FS.failWarned = true;
        showToast('⚠️ 내 PC 폴더(assets/)에 저장하지 못했습니다. 너먼연 서버 창이 켜져 있는지 확인해 주세요.');
      }
      if (ok) LOCAL_FS.failWarned = false;
      if (LOCAL_FS.again) { LOCAL_FS.again = false; scheduleLocalFsSync(200); }
      return ok;
    }

    function scheduleLocalFsSync(delay = 500) {
      if (!window.USE_LOCAL_FS) return;
      clearTimeout(LOCAL_FS.syncTimer);
      LOCAL_FS.syncTimer = setTimeout(syncLibrariesToDisk, delay);
    }

    function fsReadLocalStorageJson(key) {
      try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch (e) { return null; }
    }

    // ---- Browser-only mode (no local server, e.g. a phone): deck + pawn / prop libraries live in IndexedDB
    //   (hundreds of MB) instead of localStorage (~5 MB). Reads stay synchronous through an in-memory copy
    //   loaded once at boot; writes update that copy and go to IndexedDB in the background.
    //   If IndexedDB cannot open, everything stays on localStorage exactly as before.
    const BIG_STORE_KEYS = [STORAGE_KEY, PAWN_LIBRARY_KEY, PROP_LIBRARY_KEY];
    const BIG_STORE = { db: null, cache: new Map(), ready: false, quotaWarned: false };

    function idbOpenBigStore() {
      return new Promise((resolve) => {
        try {
          const req = indexedDB.open('tooFarStage', 1);
          req.onupgradeneeded = () => req.result.createObjectStore('kv');
          req.onsuccess = () => resolve(req.result);
          req.onerror = () => resolve(null);
          req.onblocked = () => resolve(null);
        } catch (e) { resolve(null); }
      });
    }

    function idbBigStoreRequest(mode, fn) {
      return new Promise((resolve, reject) => {
        const tx = BIG_STORE.db.transaction('kv', mode);
        const req = fn(tx.objectStore('kv'));
        tx.oncomplete = () => resolve(req.result);
        tx.onerror = tx.onabort = () => reject(tx.error);
      });
    }

    // Boot: load the big keys into memory; the first run copies them out of localStorage
    async function initBigStore() {
      if (window.USE_LOCAL_FS || typeof indexedDB === 'undefined') return;
      BIG_STORE.db = await idbOpenBigStore();
      if (!BIG_STORE.db) return;
      try {
        const moved = [];
        for (const key of BIG_STORE_KEYS) {
          let v = await idbBigStoreRequest('readonly', s => s.get(key));
          if (v === undefined) {
            const ls = localStorage.getItem(key);
            if (ls !== null) { await idbBigStoreRequest('readwrite', s => s.put(ls, key)); v = ls; moved.push(key); }
          }
          if (v !== undefined) BIG_STORE.cache.set(key, v);
        }
        BIG_STORE.ready = true;
        moved.forEach(key => { try { localStorage.removeItem(key); } catch (e) {} });   // only after every key is safe
        navigator.storage?.persist?.().catch(() => {});
      } catch (e) {
        BIG_STORE.ready = false;
        BIG_STORE.cache.clear();
      }
    }

    function bigStoreGet(key) {
      if (!BIG_STORE.ready) return localStorage.getItem(key);
      return BIG_STORE.cache.has(key) ? BIG_STORE.cache.get(key) : null;
    }

    // Throws only on the localStorage fallback (callers already catch quota errors there)
    function bigStoreSet(key, value) {
      if (!BIG_STORE.ready) { localStorage.setItem(key, value); return; }
      BIG_STORE.cache.set(key, value);
      idbBigStoreRequest('readwrite', s => s.put(value, key))
        .then(() => { BIG_STORE.quotaWarned = false; })
        .catch(() => {
          if (BIG_STORE.quotaWarned) return;
          BIG_STORE.quotaWarned = true;
          showToast('⚠️ 기기 저장 공간이 부족해 저장하지 못했습니다. 안 쓰는 나무말·소품을 지우거나 JSON으로 내보내 주세요.');
        });
    }

    // Entries of a stored library map / list whose id is not in `lib` yet
    function fsMissingEntries(stored, lib) {
      if (!stored || typeof stored !== 'object') return [];
      const list = Array.isArray(stored) ? stored : Object.entries(stored).map(([k, v]) => (v && typeof v === 'object' && !v.id) ? { ...v, id: k } : v);
      return list.filter(v => v && v.id && !lib[v.id]);
    }

    function deckPayload(extra = {}) {
      return { app: 'tooFarStage', format: 1, savedAt: new Date().toISOString(), slides, currentSlideIdx, ...extra };
    }

    async function saveProjectFileToDisk(name, payload) {
      const q = name ? `?name=${encodeURIComponent(name)}` : '';
      return fsFetchJson(`/api/projects/save${q}`, { method: 'POST', headers: { 'Content-Type': 'application/json; charset=utf-8' }, body: JSON.stringify(payload) }, 30000);
    }

    // Deck autosave → projects/_autosave.json, debounced 1.2 s (localStorage keeps a small mirror)
    function scheduleDeckAutosaveToDisk() {
      if (!window.USE_LOCAL_FS) return;
      clearTimeout(LOCAL_FS.deckTimer);
      LOCAL_FS.deckPending = true;
      LOCAL_FS.deckTimer = setTimeout(async () => {
        LOCAL_FS.deckPending = false;
        const r = await saveProjectFileToDisk('', deckPayload());
        if (!r && !LOCAL_FS.failWarned) {
          LOCAL_FS.failWarned = true;
          showToast('⚠️ projects/_autosave.json 자동저장에 실패했습니다. 너먼연 서버 창이 켜져 있는지 확인해 주세요.');
        }
      }, 1200);
    }

    // Closing the window inside the 1.2 s debounce: send the deck right away (small decks fit a beacon;
    // bigger ones are still in the localStorage mirror, which wins at the next start because it is newer)
    window.addEventListener('pagehide', () => {
      if (!window.USE_LOCAL_FS || !LOCAL_FS.deckPending) return;
      try {
        const body = JSON.stringify(deckPayload());
        if (body.length < 60000 && navigator.sendBeacon) navigator.sendBeacon('/api/projects/save', new Blob([body], { type: 'application/json' }));
      } catch (e) {}
    });

    // App start: detect the server, load assets/ + projects/_autosave.json, migrate the browser storage once
    async function initLocalFsBackend() {
      if (location.protocol === 'file:') return false;
      // the local server only listens on localhost — anywhere else (static host, phone) skip the probe
      if (!['localhost', '127.0.0.1'].includes(location.hostname)) return false;
      const health = await fsFetchJson('/api/health', {}, 1500);
      if (!health || !health.ok || health.mode !== 'local-fs') return false;
      if (!(await loadLibrariesFromDisk())) return false;
      window.USE_LOCAL_FS = true;

      // ---- one-time migration: anything still in the browser that is not in assets/ yet ----
      const lsPawn = fsReadLocalStorageJson(PAWN_LIBRARY_KEY);
      const lsProp = fsReadLocalStorageJson(PROP_LIBRARY_KEY);
      const missingPawns = fsMissingEntries(lsPawn, globalPawnLibrary);
      const missingProps = fsMissingEntries(lsProp, globalPropLibrary);
      let migratedAssets = 0;
      if (missingPawns.length) migratedAssets += mergeIntoPawnLibrary(missingPawns);
      if (missingProps.length) migratedAssets += mergeIntoPropLibrary(missingProps);
      let assetsSafe = true;
      if (migratedAssets) assetsSafe = await syncLibrariesToDisk();
      if ((lsPawn || lsProp) && assetsSafe) {
        // the heavy browser copies are cleared only once every entry is confirmed in assets/
        const onDisk = await fsFetchJson('/api/assets', {}, 30000);
        const ids = new Set(LOCAL_FS_CATS.flatMap(c => (onDisk?.[c] || []).map(m => m.id)));
        const allIds = [...fsMissingEntries(lsPawn, {}), ...fsMissingEntries(lsProp, {})].map(v => v.id);
        if (onDisk && allIds.every(id => ids.has(id))) {
          localStorage.removeItem(PAWN_LIBRARY_KEY);
          localStorage.removeItem(PROP_LIBRARY_KEY);
        }
      }

      // ---- deck: projects/_autosave.json (or the browser mirror when that is newer) ----
      const diskDeck = await fsFetchJson('/api/projects/load?name=_autosave', {}, 15000);
      const lsDeck = fsReadLocalStorageJson(STORAGE_KEY);
      const lsSavedAt = Number(localStorage.getItem(DECK_SAVED_AT_KEY)) || 0;
      const hasSlides = (d) => d && Array.isArray(d.slides) && d.slides.length > 0;
      let migratedDeck = false;
      if (hasSlides(diskDeck)) {
        LOCAL_FS.bootDeck = (hasSlides(lsDeck) && lsSavedAt > (Date.parse(diskDeck.savedAt) || 0)) ? lsDeck : diskDeck;
      } else if (hasSlides(lsDeck)) {
        const payload = { app: 'tooFarStage', format: 1, savedAt: new Date().toISOString(), slides: lsDeck.slides, currentSlideIdx: lsDeck.currentSlideIdx || 0 };
        const a = await saveProjectFileToDisk('', payload);
        await saveProjectFileToDisk('브라우저에서_이관한_장표', payload);
        migratedDeck = !!a;
        LOCAL_FS.bootDeck = lsDeck;
      }

      if (migratedAssets || migratedDeck) showToast('✅ 기존 캐릭터·장표를 내 PC 폴더(assets/, projects/)로 안전하게 이관했습니다.');
      return true;
    }

    // [🔄 폴더 새로고침] — pick up images dropped into assets/ with the file explorer (and removals)
    async function refreshAssetFoldersFromDisk() {
      if (!window.USE_LOCAL_FS) {
        showToast('🔌 로컬 서버가 꺼져 있습니다. 너먼연_실행.bat으로 열면 assets/ 폴더와 바로 연결됩니다.');
        return;
      }
      clearTimeout(LOCAL_FS.syncTimer);
      await syncLibrariesToDisk();                       // unsaved edits first, so nothing is lost
      const beforeP = Object.keys(globalPawnLibrary).length, beforeQ = Object.keys(globalPropLibrary).length;
      if (!(await loadLibrariesFromDisk())) { showToast('⚠️ assets/ 폴더를 읽지 못했습니다.'); return; }
      // images dropped in by hand: cut-out + sticker rim (props) / wall tint (backdrops), then saved back
      if (typeof bakeMissingPropStickers === 'function') await bakeMissingPropStickers(true);
      if (typeof renderPawnAssetBars === 'function') renderPawnAssetBars();
      if (typeof renderDecorPanel === 'function') renderDecorPanel(true);
      if (typeof syncUIFromState === 'function') syncUIFromState();
      renderDioramaStage();
      const dp = Object.keys(globalPawnLibrary).length - beforeP, dq = Object.keys(globalPropLibrary).length - beforeQ;
      const fmt = (n) => (n > 0 ? `+${n}` : `${n}`);
      showToast(`🔄 폴더 새로고침 완료 · 캐릭터 ${Object.keys(globalPawnLibrary).length}명(${fmt(dp)}) · 소품·배경 ${Object.keys(globalPropLibrary).length}개(${fmt(dq)})`);
    }

    function getDefaultPawnAssetProps() {
      const out = {};
      PAWN_KEYS.forEach(k => {
        out[`${k}AssetId`] = null;
        out[`${k}BgRemove`] = true;
        out[`${k}OverlayFace`] = true;
        out[`${k}FaceX`] = PAWN_FACE_X_DEFAULT;
        out[`${k}FaceY`] = PAWN_FACE_Y_DEFAULT;
        out[`${k}FaceScale`] = PAWN_FACE_SCALE_DEFAULT;
        out[`${k}HairMask`] = true;
        out[`${k}ImgFlip`] = false;
        out[`${k}ImgScale`] = 1.0;
        out[`${k}Name`] = PAWN_DEFAULT_NAMES[k];
        PAWN_RIG_KEYS.forEach(rk => { out[`${k}${pawnRigSuffix(rk)}`] = PAWN_RIG_DEFAULTS[rk]; });
        out[`${k}BodyFacing`] = 0;
        out[`${k}ShowSideFace`] = true;
      });
      out.pawnFaceSchema = PAWN_FACE_SCHEMA;
      return out;
    }

    // 'eyeSpread' → 'EyeSpread' (main pawn state suffix: aEyeSpread, bEyeSpread)
    function pawnRigSuffix(key) {
      return key.charAt(0).toUpperCase() + key.slice(1);
    }

    // ---- Extra (unlimited) stage pawns -------------------------------------------------
    function normalizeExtraPawn(p, idx, schema) {
      if (!p || typeof p !== 'object') return null;
      const face = migrateLegacyFacePreset(p.faceX, p.faceY, p.faceScale, schema);
      const out = {
        id: (typeof p.id === 'string' && /^[\w-]+$/.test(p.id)) ? p.id : ('xp-' + Date.now().toString(36) + idx + Math.random().toString(36).slice(2, 5)),
        name: (typeof p.name === 'string' && p.name.trim()) ? p.name.trim().slice(0, 16) : `말 ${String.fromCharCode(67 + (idx % 24))}`,
        x: Number.isFinite(Number(p.x)) ? Number(p.x) : 0,
        z: Number.isFinite(Number(p.z)) ? Math.max(-0.94, Math.min(0.94, Number(p.z))) : 0,
        emo: normalizeEmotionKey(p.emo || 'neutral'),
        // Old "등 돌리기" without a body facing becomes body 180° + gaze front (gaze is body-relative now)
        gaze: (p.bodyFacing === undefined && p.gaze === 'back') ? 'front' : (['front', 'left', 'right', 'up', 'down', 'back'].includes(p.gaze) ? p.gaze : 'front'),
        sit: !!p.sit,
        riser: Math.max(0, Math.min(2, Number(p.riser) || 0)),
        inv: !!p.inv,
        coat: (typeof p.coat === 'string' && /^#[0-9a-f]{6}$/i.test(p.coat)) ? p.coat : EXTRA_PAWN_COATS[idx % EXTRA_PAWN_COATS.length],
        assetId: (typeof p.assetId === 'string' && p.assetId) ? p.assetId : null,
        bgRemove: p.bgRemove !== false,
        overlayFace: p.overlayFace !== false,
        faceX: face.faceX,
        faceY: face.faceY,
        faceScale: face.faceScale,
        hairMask: p.hairMask !== false,
        imgFlip: !!p.imgFlip,
        imgScale: clampPawnScale(p.imgScale ?? 1.0),
        // Older data without a body facing: a pawn that had turned its back starts facing upstage
        bodyFacing: normalizeBodyFacing(p.bodyFacing ?? (p.gaze === 'back' ? 180 : 0)),
        showSideFace: p.showSideFace !== false,
        ...normalizePawnRigForSchema(p, schema)
      };
      return out;
    }

    // Migrate fixed '말 C' / '말 D' (cOn / dOn) into extraPawns and normalize the list
    function ensureExtraPawns(s) {
      if (!s) return [];
      const schema = s.pawnFaceSchema || 1;
      if (!Array.isArray(s.extraPawns)) {
        s.extraPawns = [];
        const legacy = [
          { on: s.cOn, k: 'c', name: '말 C', x: s.cx ?? -2.8, z: s.cz ?? -0.35, coat: '#eab308', gaze: 'right' },
          { on: s.dOn, k: 'd', name: '말 D', x: s.dx ?? 2.8, z: s.dz ?? -0.35, coat: '#9333ea', gaze: 'left' }
        ];
        legacy.forEach(L => {
          if (!L.on) return;
          s.extraPawns.push({
            id: `xp-legacy-${L.k}`,
            name: s[`${L.k}Name`] || L.name,
            x: L.x, z: L.z, emo: 'neutral', gaze: L.gaze, sit: false, riser: 0, inv: false, coat: L.coat,
            assetId: s[`${L.k}AssetId`] || null,
            bgRemove: s[`${L.k}BgRemove`] !== false,
            overlayFace: s[`${L.k}OverlayFace`] !== false,
            faceX: 0,
            faceY: s[`${L.k}FaceY`],
            faceScale: 1.0,
            hairMask: true,
            imgFlip: !!s[`${L.k}ImgFlip`],
            imgScale: s[`${L.k}ImgScale`] ?? 1.0
          });
        });
      }
      // Fixed C/D slots are retired (the optics engine would otherwise draw them twice)
      s.cOn = false;
      s.dOn = false;
      ['c', 'd'].forEach(k => ['AssetId', 'BgRemove', 'OverlayFace', 'FaceY', 'ImgFlip', 'ImgScale', 'Name'].forEach(p => { delete s[`${k}${p}`]; }));
      s.extraPawns = s.extraPawns.map((p, i) => normalizeExtraPawn(p, i, schema)).filter(Boolean);
      return s.extraPawns;
    }

    function getNextExtraPawnName(s) {
      const used = new Set([s.aName, s.bName, ...(s.extraPawns || []).map(p => p.name)]);
      for (let c = 67; c <= 90; c++) {           // C .. Z
        const nm = `말 ${String.fromCharCode(c)}`;
        if (!used.has(nm)) return nm;
      }
      let n = 27;
      while (used.has(`말 ${n}`)) n++;
      return `말 ${n}`;
    }

    // Pick the free stage spot that is farthest from every existing actor
    function findFreeStageSpotForPawn(s) {
      const { halfW, halfD } = getStageHalfDims(s);
      const actors = [{ x: s.ax, z: s.az }, { x: s.bx, z: s.bz }, ...(s.extraPawns || []).map(p => ({ x: p.x, z: p.z }))];
      if (s.tableOn) actors.push({ x: s.tableX ?? 0, z: s.tableZ ?? 0.32 });
      let best = { x: 0, z: 0, score: -1 };
      for (let x = -(halfW - 0.9); x <= halfW - 0.9 + 1e-6; x += 0.45) {
        for (let z = -0.75; z <= 0.7 + 1e-6; z += 0.15) {
          let minD = Infinity;
          actors.forEach(a => {
            const d = Math.hypot(x - (a.x ?? 0), (z - (a.z ?? 0)) * halfD);
            if (d < minD) minD = d;
          });
          // gentle preference for mid-stage over the extreme edges
          const score = Math.min(minD, 2.6) - Math.abs(x) * 0.02 - Math.abs(z) * 0.1;
          if (score > best.score) best = { x: Number(x.toFixed(2)), z: Number(z.toFixed(2)), score };
        }
      }
      return { x: best.x, z: best.z };
    }

    function createExtraPawn(s) {
      const spot = findFreeStageSpotForPawn(s);
      const idx = (s.extraPawns || []).length;
      return normalizeExtraPawn({
        id: 'xp-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
        name: getNextExtraPawnName(s),
        x: spot.x, z: spot.z,
        gaze: spot.x < 0 ? 'right' : 'left',
        coat: EXTRA_PAWN_COATS[idx % EXTRA_PAWN_COATS.length]
      }, idx, PAWN_FACE_SCHEMA);
    }

    function ensurePawnAssetProps(s) {
      if (!s) return;
      const schema = s.pawnFaceSchema || 1;
      PAWN_KEYS.forEach(k => {
        if (s[`${k}AssetId`] === undefined) s[`${k}AssetId`] = null;
        if (typeof s[`${k}BgRemove`] !== 'boolean') s[`${k}BgRemove`] = true;
        if (typeof s[`${k}OverlayFace`] !== 'boolean') s[`${k}OverlayFace`] = true;
        if (typeof s[`${k}ImgFlip`] !== 'boolean') s[`${k}ImgFlip`] = false;
        const face = migrateLegacyFacePreset(s[`${k}FaceX`], s[`${k}FaceY`], s[`${k}FaceScale`], schema);
        s[`${k}FaceX`] = face.faceX;
        s[`${k}FaceY`] = face.faceY;
        s[`${k}FaceScale`] = face.faceScale;
        if (typeof s[`${k}HairMask`] !== 'boolean') s[`${k}HairMask`] = true;
        s[`${k}ImgScale`] = clampPawnScale(s[`${k}ImgScale`] ?? 1.0);
        s[`${k}Emo`] = normalizeEmotionKey(s[`${k}Emo`] || 'neutral');
        const rigSrc = {};
        PAWN_RIG_KEYS.forEach(rk => { rigSrc[rk] = s[`${k}${pawnRigSuffix(rk)}`]; });
        const rig = normalizePawnRigForSchema(rigSrc, schema);
        PAWN_RIG_KEYS.forEach(rk => { s[`${k}${pawnRigSuffix(rk)}`] = rig[rk]; });
        // Gaze is now relative to the body. Old "등 돌리기" (gaze back, no facing yet) → body 180° + gaze front
        if (s[`${k}BodyFacing`] === undefined && s[`${k}Gaze`] === 'back') {
          s[`${k}BodyFacing`] = 180;
          s[`${k}Gaze`] = 'front';
        }
        s[`${k}BodyFacing`] = normalizeBodyFacing(s[`${k}BodyFacing`] ?? 0);
        if (typeof s[`${k}ShowSideFace`] !== 'boolean') s[`${k}ShowSideFace`] = true;
        if (typeof s[`${k}Name`] !== 'string' || !s[`${k}Name`].trim()) s[`${k}Name`] = PAWN_DEFAULT_NAMES[k];
      });
      ensureExtraPawns(s);
      s.pawnFaceSchema = PAWN_FACE_SCHEMA;
    }

    // ---- Generic pawn accessor: who = 'A' | 'B' | extra pawn id -----------------------
    const MAIN_PAWN_PROP_SUFFIX = {
      name: 'Name', emo: 'Emo', gaze: 'Gaze', sit: 'Sit', inv: 'Inv', coat: 'Coat',
      assetId: 'AssetId', bgRemove: 'BgRemove', overlayFace: 'OverlayFace',
      faceX: 'FaceX', faceY: 'FaceY', faceScale: 'FaceScale', hairMask: 'HairMask', imgFlip: 'ImgFlip', imgScale: 'ImgScale',
      faceStyle: 'FaceStyle', eyeSpread: 'EyeSpread', mouthGap: 'MouthGap', headTurn: 'HeadTurn', strokeWeight: 'StrokeWeight',
      carveRim: 'CarveRim', woodInkBlend: 'WoodInkBlend', mouthFollow: 'MouthFollow', sphereWrap: 'SphereWrap', toleranceFactor: 'ToleranceFactor',
      bodyFacing: 'BodyFacing', showSideFace: 'ShowSideFace'
    };

    // Map the arrow-key selection id to a pawn 'who' ('A' | 'B' | xp id) — props return null
    function selectedActorToWho(id) {
      if (id === 'pawnA') return 'A';
      if (id === 'pawnB') return 'B';
      if (id && String(id).startsWith('xp-')) return id;
      return null;
    }

    // Camera-relative body angle (−180…180): 0 = faces the camera, ±180 = shows its back,
    // +90 = faces screen right, −90 = faces screen left (viewCam.yaw: [V] 0 · [R] 180 · [T] −78)
    function getPawnRelativeBodyAngle(bodyFacing, camYawDeg = viewCam.yaw) {
      return ((normalizeBodyFacing(bodyFacing) - (camYawDeg || 0)) % 360 + 540) % 360 - 180;
    }

    // Full face rig of a pawn (who = 'A' | 'B' | extra pawn id)
    function getPawnRig(s, who) {
      const src = {};
      PAWN_RIG_KEYS.forEach(k => { src[k] = pawnGet(s, who, k); });
      return normalizePawnRig(src);
    }

    function isMainPawnWho(who) {
      return ['A', 'B', 'a', 'b'].includes(String(who));
    }

    function findExtraPawn(s, id) {
      return (s?.extraPawns || []).find(p => p.id === id) || null;
    }

    function pawnGet(s, who, prop) {
      if (isMainPawnWho(who)) {
        const k = String(who).toLowerCase();
        if (prop === 'riser') return s[k === 'a' ? 'riserA' : 'riserB'] || 0;
        if (prop === 'x') return s[`${k}x`];
        if (prop === 'z') return s[`${k}z`];
        return s[`${k}${MAIN_PAWN_PROP_SUFFIX[prop] || prop}`];
      }
      const p = findExtraPawn(s, who);
      return p ? p[prop] : undefined;
    }

    function pawnSet(s, who, prop, value) {
      if (isMainPawnWho(who)) {
        const k = String(who).toLowerCase();
        if (prop === 'riser') { s[k === 'a' ? 'riserA' : 'riserB'] = value; return; }
        s[`${k}${MAIN_PAWN_PROP_SUFFIX[prop] || prop}`] = value;
        return;
      }
      const p = findExtraPawn(s, who);
      if (p) p[prop] = value;
    }

    function getPawnAssetFor(s, who) {
      const id = pawnGet(s, who, 'assetId');
      return id && globalPawnLibrary[id] ? globalPawnLibrary[id] : null;
    }

    function getPawnAsset(s, key) {
      return getPawnAssetFor(s, key);
    }

    const BUILTIN_QUICK_LOOKS = [
      {
        id: 'ql-moonlight',
        name: '🌌 새벽 달빛',
        builtin: true,
        ambient: 12,
        haze: 40,
        cycOn: true,
        cycTopColor: '#090d16',
        cycBotColor: '#1d4ed8',
        cycIntensity: 80,
        lights: [
          { id: 'QL1', name: 'Ch.1 달빛 역광', groupId: 'G3', coord: 'B5-C', on: true, muted: false, type: 'fresnel', target: 'center', spread: 3.4, color: '#bae6fd', gelLabel: 'L201 풀CTB (7500K)', intensity: 82 }
        ]
      },
      {
        id: 'ql-clash',
        name: '🔥 붉은 대립',
        builtin: true,
        ambient: 10,
        haze: 45,
        cycOn: false,
        lights: [
          { id: 'QL1', name: 'Ch.1 말A 레드키', groupId: 'G1', coord: 'FOH1-L2', on: true, muted: false, type: 'ellipsoidal', target: 'A', spread: 2.0, color: '#fb7185', gelLabel: 'R26 라이트레드', intensity: 95 },
          { id: 'QL2', name: 'Ch.2 말B 블루키', groupId: 'G2', coord: 'FOH1-R2', on: true, muted: false, type: 'ellipsoidal', target: 'B', spread: 2.0, color: '#3b82f6', gelLabel: 'L119 다크블루', intensity: 95 }
        ]
      },
      {
        id: 'ql-monologue',
        name: '🔦 핀스팟 독백',
        builtin: true,
        ambient: 8,
        haze: 35,
        cycOn: false,
        lights: [
          { id: 'QL1', name: 'Ch.1 주인공 핀컷', groupId: 'G1', coord: 'B1-L1', on: true, muted: false, type: 'ellipsoidal', target: 'A', spread: 1.5, color: '#fde68a', gelLabel: 'R02 앰버 (3200K)', intensity: 100 }
        ]
      },
      {
        id: 'ql-rehearsal',
        name: '☀️ 리허설 바탕',
        builtin: true,
        ambient: 100,
        haze: 20,
        cycOn: false,
        lights: null
      }
    ];

    function getCustomQuickLooks() {
      try {
        const raw = localStorage.getItem(QUICK_LOOKS_KEY);
        const parsed = JSON.parse(raw || '[]');
        return Array.isArray(parsed) ? parsed : [];
      } catch (e) {
        return [];
      }
    }

    function saveCustomQuickLooks(list) {
      try {
        localStorage.setItem(QUICK_LOOKS_KEY, JSON.stringify(list));
      } catch (e) {}
    }

    function renderQuickLooksStrip() {
      const container = document.getElementById('quick-looks-container');
      if (!container) return;
      const customLooks = getCustomQuickLooks();
      const allLooks = [...BUILTIN_QUICK_LOOKS, ...customLooks];
      container.innerHTML = allLooks.map(lk => {
        if (lk.builtin) {
          return `<button onclick="applyQuickLook('${lk.id}')" class="paper-btn px-2 py-0.5 rounded-lg bg-white font-black">${escHtml(lk.name)}</button>`;
        }
        return `
          <span class="inline-flex items-center rounded-lg border-2 border-stone-800 bg-purple-100 overflow-hidden shadow-[1.5px_1.5px_0px_#231f20]">
            <button onclick="applyQuickLook('${lk.id}')" class="px-2 py-0.5 font-black text-purple-950 hover:bg-purple-200">${escHtml(lk.name)}</button>
            <button onclick="deleteCustomQuickLook('${lk.id}')" class="px-1 py-0.5 text-rose-700 font-black hover:bg-rose-200" title="저장된 룩 삭제">✕</button>
          </span>
        `;
      }).join('');
    }

    function saveCurrentAsQuickLook() {
      playTriggerSound('click');
      const customLooks = getCustomQuickLooks();
      const nextNum = customLooks.length + 1;
      const lookObj = {
        id: 'cql-' + Date.now(),
        name: `⭐ 저장룩 #${nextNum}`,
        builtin: false,
        ambient: stageState.ambient ?? 14,
        haze: stageState.haze ?? 35,
        cycOn: !!stageState.cycOn,
        cycTopColor: stageState.cycTopColor || '#1e1b4b',
        cycBotColor: stageState.cycBotColor || '#f43f5e',
        cycIntensity: stageState.cycIntensity ?? 85,
        lights: JSON.parse(JSON.stringify(stageState.lights || []))
      };
      customLooks.push(lookObj);
      saveCustomQuickLooks(customLooks);
      renderQuickLooksStrip();
      showToast(`⭐ 현재 조명 세팅이 [${lookObj.name}]에 저장되었습니다.`);
    }

    function deleteCustomQuickLook(id) {
      const customLooks = getCustomQuickLooks().filter(l => l.id !== id);
      saveCustomQuickLooks(customLooks);
      renderQuickLooksStrip();
    }

    function applyQuickLook(id) {
      const allLooks = [...BUILTIN_QUICK_LOOKS, ...getCustomQuickLooks()];
      const lk = allLooks.find(l => l.id === id);
      if (!lk) return;
      playTriggerSound('click');
      stageState.ambient = lk.ambient;
      stageState.haze = lk.haze;
      stageState.cycOn = !!lk.cycOn;
      if (lk.cycTopColor) stageState.cycTopColor = lk.cycTopColor;
      if (lk.cycBotColor) stageState.cycBotColor = lk.cycBotColor;
      if (lk.cycIntensity !== undefined) stageState.cycIntensity = lk.cycIntensity;
      if (Array.isArray(lk.lights)) {
        stageState.lights = JSON.parse(JSON.stringify(lk.lights));
        ensureLightsArray(stageState);
        selectedLightIdx = 0;
      }
      soloLightId = null;
      soloAreaCode = null;
      commitStageChanges();
      showToast(`🎨 [${lk.name}] 조명 룩을 적용했습니다.`);
    }

    function resetUndoHistory() {
      undoStack = [];
      redoStack = [];
      lastCommittedJson = JSON.stringify(stageState);
      updateUndoRedoButtons();
    }

    function updateUndoRedoButtons() {
      const uBtn = document.getElementById('btn-top-undo');
      const rBtn = document.getElementById('btn-top-redo');
      if (uBtn) uBtn.classList.toggle('opacity-45', undoStack.length === 0);
      if (rBtn) rBtn.classList.toggle('opacity-45', redoStack.length === 0);
    }

    function performUndo() {
      if (undoStack.length === 0) return;
      playTriggerSound('click');
      redoStack.push(JSON.stringify(stageState));
      const prevJson = undoStack.pop();
      stageState = JSON.parse(prevJson);
      ensureLightsArray(stageState);
      lastCommittedJson = prevJson;
      soloLightId = null;
      soloAreaCode = null;
      selectedFixtureIds.clear();
      syncUIFromState();
      renderDioramaStage();
      syncCurrentSlideState();
      updateUndoRedoButtons();
      showToast('↩️ 실행 취소 (Undo)');
    }

    function performRedo() {
      if (redoStack.length === 0) return;
      playTriggerSound('click');
      undoStack.push(JSON.stringify(stageState));
      const nextJson = redoStack.pop();
      stageState = JSON.parse(nextJson);
      ensureLightsArray(stageState);
      lastCommittedJson = nextJson;
      soloLightId = null;
      soloAreaCode = null;
      selectedFixtureIds.clear();
      syncUIFromState();
      renderDioramaStage();
      syncCurrentSlideState();
      updateUndoRedoButtons();
      showToast('↪️ 다시 실행 (Redo)');
    }

    function toggleAutoCuePlay() {
      playTriggerSound('click');
      if (isAutoCuePlaying) {
        stopAutoCuePlay();
        showToast('⏸ 큐 자동 재생을 일시정지했습니다.');
        return;
      }
      isAutoCuePlaying = true;
      updateAutoCueButtonUI();
      showToast('▶ 발표용 스톱모션 큐 자동 재생 시작');
      scheduleNextAutoCue();
    }

    function stopAutoCuePlay() {
      isAutoCuePlaying = false;
      clearTimeout(autoCueTimer);
      autoCueTimer = null;
      updateAutoCueButtonUI();
    }

    function updateAutoCueButtonUI() {
      const btn = document.getElementById('btn-auto-cue-play');
      if (!btn) return;
      btn.textContent = isAutoCuePlaying ? '⏸ 일시정지' : '▶ 자동재생';
      btn.classList.toggle('bg-amber-300', isAutoCuePlaying);
      btn.classList.toggle('bg-emerald-200', !isAutoCuePlaying);
    }

    function scheduleNextAutoCue() {
      clearTimeout(autoCueTimer);
      if (!isAutoCuePlaying) return;
      const curFade = Number(slides[currentSlideIdx]?.fadeTime) || 0;
      const waitMs = Math.max(2800, (curFade + 2.4) * 1000);
      autoCueTimer = setTimeout(() => {
        if (!isAutoCuePlaying) return;
        stepSlide(1, true);
        scheduleNextAutoCue();
      }, waitMs);
    }

    const AREA_ZONES_3X3 = [
      { code: 'UL', label: '뒤좌(UL)', colNorm: -1 / 3, zNorm: -0.667, cols: 3 },
      { code: 'UC', label: '뒤중(UC)', colNorm: 0, zNorm: -0.667, cols: 3 },
      { code: 'UR', label: '뒤우(UR)', colNorm: 1 / 3, zNorm: -0.667, cols: 3 },
      { code: 'CL', label: '중좌(CL)', colNorm: -1 / 3, zNorm: 0.0, cols: 3 },
      { code: 'CC', label: '중중(CC)', colNorm: 0, zNorm: 0.0, cols: 3 },
      { code: 'CR', label: '중우(CR)', colNorm: 1 / 3, zNorm: 0.0, cols: 3 },
      { code: 'DL', label: '앞좌(DL)', colNorm: -1 / 3, zNorm: 0.667, cols: 3 },
      { code: 'DC', label: '앞중(DC)', colNorm: 0, zNorm: 0.667, cols: 3 },
      { code: 'DR', label: '앞우(DR)', colNorm: 1 / 3, zNorm: 0.667, cols: 3 }
    ];

    const AREA_ZONES_4X3 = [
      { code: 'UL2', label: '뒤좌외', colNorm: -0.375, zNorm: -0.667, cols: 4 },
      { code: 'UL1', label: '뒤좌중', colNorm: -0.125, zNorm: -0.667, cols: 4 },
      { code: 'UR1', label: '뒤우중', colNorm: 0.125, zNorm: -0.667, cols: 4 },
      { code: 'UR2', label: '뒤우외', colNorm: 0.375, zNorm: -0.667, cols: 4 },
      { code: 'CL2', label: '중좌외', colNorm: -0.375, zNorm: 0.0, cols: 4 },
      { code: 'CL1', label: '중좌중', colNorm: -0.125, zNorm: 0.0, cols: 4 },
      { code: 'CR1', label: '중우중', colNorm: 0.125, zNorm: 0.0, cols: 4 },
      { code: 'CR2', label: '중우외', colNorm: 0.375, zNorm: 0.0, cols: 4 },
      { code: 'DL2', label: '앞좌외', colNorm: -0.375, zNorm: 0.667, cols: 4 },
      { code: 'DL1', label: '앞좌중', colNorm: -0.125, zNorm: 0.667, cols: 4 },
      { code: 'DR1', label: '앞우중', colNorm: 0.125, zNorm: 0.667, cols: 4 },
      { code: 'DR2', label: '앞우외', colNorm: 0.375, zNorm: 0.667, cols: 4 }
    ];

    function getActiveAreaGridMode(s = stageState) {
      if (s?.areaGridMode === '3x3' || s?.areaGridMode === '4x3') return s.areaGridMode;
      const dims = getStageHalfDims(s);
      return dims.width >= 9.6 ? '4x3' : '3x3';
    }

    function getAreaZoneDefs(s = stageState) {
      return getActiveAreaGridMode(s) === '4x3' ? AREA_ZONES_4X3 : AREA_ZONES_3X3;
    }

    function findAreaZoneByCode(code) {
      return AREA_ZONES_4X3.find(z => z.code === code) || AREA_ZONES_3X3.find(z => z.code === code) || null;
    }

    function getAreaZoneWorldCenter(zone, s = stageState) {
      const dims = getStageHalfDims(s);
      const numCols = zone.cols || (getActiveAreaGridMode(s) === '4x3' ? 4 : 3);
      const cellW = dims.width / numCols;
      const cellD = dims.depth / 3;
      return {
        fx: Number((zone.colNorm * dims.width).toFixed(2)),
        fz: zone.zNorm,
        cellW: Number(cellW.toFixed(2)),
        cellD: Number(cellD.toFixed(2)),
        numCols
      };
    }

    function buildDefaultColsForWidth(width) {
      const halfSpan = (width / 2) * 0.87;
      const keys = ['L4', 'L3', 'L2', 'L1', 'C', 'R1', 'R2', 'R3', 'R4'];
      return keys.map((key, idx) => ({
        key,
        x: Number((((idx - 4) / 4) * halfSpan).toFixed(2))
      }));
    }

    function getDefaultRigging(width = DEFAULT_STAGE_W) {
      return {
        battenRows: [
          { key: 'B6', label: 'B6 최후', z: -0.86, y: 3.55 },
          { key: 'B5', label: 'B5 뒤', z: -0.62, y: 3.55 },
          { key: 'B4', label: 'B4 중뒤', z: -0.38, y: 3.55 },
          { key: 'B3', label: 'B3 중앙', z: -0.14, y: 3.55 },
          { key: 'B2', label: 'B2 중앞', z: 0.12, y: 3.55 },
          { key: 'B1', label: 'B1 앞', z: 0.38, y: 3.55 },
          { key: 'FOH1', label: 'FOH1 객1', z: 0.72, y: 3.75 },
          { key: 'FOH2', label: 'FOH2 객2', z: 1.05, y: 3.95 },
          { key: 'FL', label: 'FL 바닥', z: 0.90, y: 0.14 }
        ],
        battenCols: buildDefaultColsForWidth(width),
        sideWings: [
          { key: '1', label: '앞(1)', z: 0.72 },
          { key: '2', label: '중앞(2)', z: 0.24 },
          { key: '3', label: '중뒤(3)', z: -0.24 },
          { key: '4', label: '뒤(4)', z: -0.72 }
        ],
        sideHeights: [
          { key: '상', label: '상', y: 2.85 },
          { key: '중', label: '중', y: 1.75 },
          { key: '하', label: '하', y: 1.05 },
          { key: '신', label: '신', y: 0.38 }
        ]
      };
    }

    function ensureRigging(s) {
      if (!s) return getDefaultRigging();
      if (!s.stageWidth) s.stageWidth = DEFAULT_STAGE_W;
      if (!s.stageDepth) s.stageDepth = DEFAULT_STAGE_D;
      if (!s.areaGridMode) s.areaGridMode = s.stageWidth >= 9.6 ? '4x3' : '3x3';
      if (!s.rigging || !Array.isArray(s.rigging.battenRows)) {
        s.rigging = getDefaultRigging(s.stageWidth);
      }
      if (!Array.isArray(s.rigging.battenCols)) s.rigging.battenCols = buildDefaultColsForWidth(s.stageWidth);
      if (!Array.isArray(s.rigging.sideWings)) s.rigging.sideWings = getDefaultRigging(s.stageWidth).sideWings;
      if (!Array.isArray(s.rigging.sideHeights)) s.rigging.sideHeights = getDefaultRigging(s.stageWidth).sideHeights;
      return s.rigging;
    }

    function ensureConsoleGroups(s) {
      if (!s) return [];
      if (!Array.isArray(s.consoleGroups) || s.consoleGroups.length === 0) {
        s.consoleGroups = [
          { id: 'G1', name: 'G1. 웜 키 (Front Warm)', master: 100, chaseMode: 'none', chaseSpeed: 1.2 },
          { id: 'G2', name: 'G2. 쿨 필 (Front Cool)', master: 100, chaseMode: 'none', chaseSpeed: 1.2 },
          { id: 'G3', name: 'G3. 백·무빙 (Back/FX)', master: 100, chaseMode: 'none', chaseSpeed: 1.2 }
        ];
      }
      s.consoleGroups.forEach(g => {
        if (!g.chaseMode) g.chaseMode = 'none';
        if (!g.chaseSpeed) g.chaseSpeed = 1.2;
      });
      if (!s.consoleGroups.some(g => g.id === activeGroupId)) {
        activeGroupId = s.consoleGroups[0].id;
      }
      return s.consoleGroups;
    }

    function ensureSubmasters(s) {
      if (!s) return [];
      if (!Array.isArray(s.submasters) || s.submasters.length !== 4) {
        s.submasters = [
          { id: 'SUB1', name: 'Sub 1', level: 0, flash: false, levels: {} },
          { id: 'SUB2', name: 'Sub 2', level: 0, flash: false, levels: {} },
          { id: 'SUB3', name: 'Sub 3', level: 0, flash: false, levels: {} },
          { id: 'SUB4', name: 'Sub 4', level: 0, flash: false, levels: {} }
        ];
      }
      return s.submasters;
    }

    function getSideBoomX(sideKey, state) {
      const { halfW } = getStageHalfDims(state);
      const isInner = state?.sideBoomInner === true;
      const dist = isInner ? Math.max(2.6, halfW - 0.65) : halfW;
      return sideKey === 'SL' ? -dist : dist;
    }

    function parseBattenCoord(coordStr, state = stageState) {
      if (!coordStr || typeof coordStr !== 'string') return null;
      const rig = ensureRigging(state);

      const sideMatch = coordStr.match(/^(SL|SR)([^-]+)-(상|중|하|신)$/);
      if (sideMatch) {
        const [, sideKey, wingKey, heightKey] = sideMatch;
        const wingObj = rig.sideWings.find(w => w.key === wingKey);
        const heightObj = rig.sideHeights.find(h => h.key === heightKey);
        if (!wingObj || !heightObj) return null;
        return {
          isSide: true,
          sideKey,
          wingKey,
          heightKey,
          x: getSideBoomX(sideKey, state),
          y: heightObj.y,
          z: wingObj.z,
          code: coordStr
        };
      }

      const dashIdx = coordStr.indexOf('-');
      if (dashIdx === -1) return null;
      const rKey = coordStr.slice(0, dashIdx);
      const cKey = coordStr.slice(dashIdx + 1);
      const row = rig.battenRows.find(r => r.key === rKey);
      const col = rig.battenCols.find(c => c.key === cKey);
      if (!row || !col) return null;
      return { isSide: false, row, col, x: col.x, y: row.y, z: row.z, code: `${row.key}-${col.key}` };
    }

    function sanitizeFixtureProperties(fix) {
      if (!fix) return;
      if (!isMovingFixture(fix)) {
        if (['spin', 'sweep', 'wave'].includes(fix.fxType)) fix.fxType = 'none';
        if (fix.type !== 'moving_spot') fix.prism = 1;
      }
      const supportsBlades = ['ellipsoidal', 'moving_spot', 'fresnel', 'par'].includes(fix.type);
      if (!supportsBlades) {
        fix.shutter = { top: 0, bottom: 0, left: 0, right: 0 };
        fix.shutterRot = 0;
      }
      if (!['ellipsoidal', 'moving_spot', 'moving_beam', 'follow_spot'].includes(fix.type)) {
        fix.frost = false;
      }
      if (fix.type !== 'ellipsoidal' && fix.type !== 'moving_spot' && fix.type !== 'moving_beam') {
        fix.gobo = 'none';
      }
    }

    function createDefaultSingleFixture(idxNum = 1) {
      return {
        id: 'L' + Date.now() + '_' + idxNum,
        name: `Ch.${idxNum} 주조명`,
        groupId: 'G1',
        coord: 'B1-L2',
        on: true,
        muted: false,
        type: 'fresnel',
        target: 'A',
        spread: 2.35,
        azimuth: -45,
        elevation: 'std45',
        color: '#fde68a',
        gelLabel: 'R02 앰버 (3200K)',
        color2: '#38bdf8',
        colorPumpMode: 'bump',
        intensity: 95,
        gobo: 'none',
        focus: 85,
        prism: 1,
        iris: 65,
        frost: false,
        ledCellMode: 'all',
        parRot: 0,
        shutterRot: 0,
        fxType: 'none',
        fxSpeed: 1.0,
        fxAmp: 70,
        fxPhase: 0,
        shutter: { top: 0, bottom: 0, left: 0, right: 0 }
      };
    }

    function ensureLightsArray(s) {
      if (!s) return;
      ensureRigging(s);
      ensureConsoleGroups(s);
      ensureSubmasters(s);
      ensurePawnAssetProps(s);
      ensureStageDecor(s);
      if (!Array.isArray(s.lights) || s.lights.length === 0) {
        s.lights = [createDefaultSingleFixture(1)];
      }
      s.lights.forEach(sanitizeFixtureProperties);
      if (selectedLightIdx < 0 || selectedLightIdx >= s.lights.length) selectedLightIdx = 0;
    }

