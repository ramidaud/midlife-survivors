// Desk film. Keep the title's input handlers, focus and single clock intact.
// Only the forced URL loads this module. No decoder on reduced motion.
// name is the film folder: desk-codex or desk-claude (bake-off, Dec 15).
export function deskFilm(app, prefs, name = 'desk-codex') {
  const still = prefs.motion || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const format = innerHeight > innerWidth ? 'portrait' : 'landscape';
  const base = new URL('./' + name + '/' + format, import.meta.url);
  const layer = document.createElement(still ? 'img' : 'video');
  layer.setAttribute('aria-hidden', 'true');
  layer.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover;' +
    'pointer-events:none;z-index:1000;background:#171c35';
  let done = false, lastTime = 0, changed = performance.now(), shown;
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
  return {
    // A stall or rejected autoplay returns to a usable menu. Use media time
    // so slow downloads never truncate an otherwise healthy performance.
    get opaque() { return !still && layer.currentTime < layer.duration - .6; },
    finished(now) {
      if (still) return done || now - (shown ?? changed) > (shown ? 480 : 4000);
      const t = layer.currentTime;
      if (t !== lastTime) { changed = now; lastTime = t; }
      if (Number.isFinite(layer.duration)) {
        layer.style.opacity = Math.min(1, Math.max(0, (layer.duration - t) / .3));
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
