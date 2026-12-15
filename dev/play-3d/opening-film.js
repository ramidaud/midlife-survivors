// Desk film. Keep the title's input handlers, focus and single clock intact.
// Only the forced URL loads this module. No decoder on reduced motion.
// Codex's desk film won the bake-off (Dec 15) and is the default opening.
export function deskFilm(app, prefs, name = 'desk-codex') {
  const still = prefs.motion || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const format = innerHeight > innerWidth ? 'portrait' : 'landscape';
  const base = new URL('./' + name + '/' + format, import.meta.url);
  const layer = document.createElement(still ? 'img' : 'video');
  layer.setAttribute('aria-hidden', 'true');
  layer.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover;' +
    'pointer-events:none;z-index:1000;background:#171c35';
  let done = false, lastTime = 0, changed = performance.now(), shown, fit = null;
  // Handoff (Dec 15). Both films end on the measured title cameras (phone
  // 390x844, desk 1440x900). The live title frames differently on other
  // screens, so the film eases onto the live framing before it dissolves.
  // Anchors: the rug centre and 1.75 m above it, in film pixels. t0 is where
  // the title's slow camera sway starts (the film ends with it at rest).
  const ANCHOR = format === 'portrait' ? { W: 1080, H: 1920, a: [540, 1220], b: [540, 635] }
    : { W: 1920, H: 1080, a: [960, 684], b: [960, 285] };
  const FADE = .5, EASE = 1.1;
  const cam = { t0: 0 };
  layer.style.transformOrigin = '0 0';
  const finish = () => { done = true; };
  layer.onerror = finish;
  app.append(layer);
  if (still) {
    layer.alt = '';
    layer.onload = () => { shown = performance.now(); };
    layer.src = base + '.jpg';
  } else {
    layer.defaultMuted = layer.muted = layer.autoplay = layer.playsInline = true;
    layer.disablePictureInPicture = true;
    layer.onended = finish;
    layer.src = base + (layer.canPlayType('video/mp4; codecs="avc1.640028"') ? '.mp4' : '.webm');
    layer.play().catch(finish);
  }
  function resume() {
    changed = performance.now();
    if (!document.hidden && !still && layer.paused && !layer.ended) layer.play().catch(finish);
  }
  document.addEventListener('visibilitychange', resume);
  function align(project) {
    // project([x,y,z] metres from the rug) -> live screen pixels
    const vw = layer.clientWidth, vh = layer.clientHeight;
    if (!vw || !vh) return;
    const c = Math.max(vw / ANCHOR.W, vh / ANCHOR.H);
    const ox = (vw - ANCHOR.W * c) / 2, oy = (vh - ANCHOR.H * c) / 2;
    const fa = [ox + ANCHOR.a[0] * c, oy + ANCHOR.a[1] * c], fb = [ox + ANCHOR.b[0] * c, oy + ANCHOR.b[1] * c];
    const la = project([0, 0, 0]), lb = project([0, 1.75, 0]);
    const s = Math.hypot(lb[0] - la[0], lb[1] - la[1]) / Math.hypot(fb[0] - fa[0], fb[1] - fa[1]);
    if (!Number.isFinite(s) || s <= 0) return;
    fit = { s, x: la[0] - s * fa[0], y: la[1] - s * fa[1] };
  }
  return {
    align,
    cam,
    get fit() { return fit; },
    // A stall or rejected autoplay returns to a usable menu. Use media time
    // so slow downloads never truncate an otherwise healthy performance.
    get opaque() { return !still && layer.currentTime < layer.duration - .6; },
    finished(now) {
      if (still) return done || now - (shown ?? changed) > (shown ? 480 : 4000);
      const t = layer.currentTime;
      if (t !== lastTime) { changed = now; lastTime = t; }
      if (Number.isFinite(layer.duration)) {
        const left = layer.duration - t;
        layer.style.opacity = Math.min(1, Math.max(0, left / FADE));
        if (fit) {
          // Settle onto the live framing during the last beat, then hold.
          const u = Math.min(1, Math.max(0, (FADE + EASE - left) / EASE)), e = u * u * (3 - 2 * u);
          const s = 1 + (fit.s - 1) * e;
          layer.style.transform = `translate(${fit.x * e}px,${fit.y * e}px) scale(${s})`;
        }
      }
      return done || now - changed > 8000;
    },
    dispose() {
      document.removeEventListener('visibilitychange', resume);
      layer.remove();
      if (!still) {
        layer.pause();
        layer.removeAttribute('src');
        layer.load();
      }
    }
  };
}
