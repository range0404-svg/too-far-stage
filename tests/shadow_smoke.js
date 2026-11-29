// Shadow regression smoke test (v14.3).
// Run in the app page's console (http://localhost:8765 or the GitHub Pages URL) after the deck has loaded.
// Uses the default 10-slide deck: slide 4 = overhead shutter cut, slide 5 = eye-level side light, slide 7 = practicals.
// Returns { pass, checks } and puts the first slide back on screen.
(() => {
  const show = (i, mutate) => {
    goToSlide(i, false); cueFadeState = null;
    stageState = JSON.parse(JSON.stringify(slides[i].state));
    if (mutate) mutate(stageState);
    renderDioramaStage();
    return document.getElementById('layer-directional-shadows');
  };
  const matrices = (layer) => [...layer.querySelectorAll('g[transform^="matrix"]')]
    .map(g => g.getAttribute('transform').match(/-?[\d.]+(e-?\d+)?/g).map(Number));
  // silhouette base (0,0) and head (0,-146) mapped to screen
  const ends = ([a, b, c, d, e, f]) => ({ base: [e, f], head: [c * -146 + e, d * -146 + f] });
  const len = (p) => Math.hypot(p.head[0] - p.base[0], p.head[1] - p.base[1]);
  const checks = {};

  // 1) practical lights (stand lamp + lantern) cast shadows, and those stay inside their glow
  const prac = matrices(show(6, s => { s.lights.forEach(l => { l.on = false; }); })).map(ends);
  checks.practicalShadowCount = prac.length;
  checks.practicalReachPx = prac.map(p => Math.round(len(p)));
  checks.practicalOk = prac.length >= 2 && prac.every(p => len(p) < 260);

  // 2) eye-level side light: the shadow ends near the stage edge, not ~13 m away
  const side = matrices(show(4)).map(ends);
  checks.sideHeadX = side.map(p => Math.round(p.head[0]));
  checks.sideOk = side.length > 0 && side.every(p => p.head[0] > -300 && p.head[0] < 1900);

  // 3) normal overhead light keeps its short shadow (guard)
  const top = matrices(show(3)).map(ends);
  checks.overheadLenPx = top.map(p => Math.round(len(p)));
  checks.overheadOk = top.length === 1 && len(top[0]) > 20 && len(top[0]) < 200;

  // 4) white (work-light) mode draws no shadows
  show(6, s => { s.ambient = 100; });
  checks.whiteModeShadows = matrices(document.getElementById('layer-directional-shadows')).length;
  checks.whiteOk = checks.whiteModeShadows === 0;

  show(0);
  return { pass: checks.practicalOk && checks.sideOk && checks.overheadOk && checks.whiteOk, checks };
})()
