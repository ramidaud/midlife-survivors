// Flight recorder (Claude, Dec 20). iPhone Safari can kill the page without any error, so this writes a
// short log to this device every few seconds and reads it back on the next visit. Nothing is sent anywhere.
// Open ?log=1 once in a browser to get the Log button. Loads first so it sees every texture and sound.
(function () {
  'use strict';
  const KEY = 'ms3d-flight', SHOW = 'ms3d-log', EVERY = 5000, KEEP = 6;
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch { /* A full or private store must not stop play. */ } },
  };

  // Estimated bytes held by the graphics card and by decoded sound. Safari has no memory meter.
  // Diagnostic accounting must not keep a WebGL resource alive. Subtract
  // explicit deletions and forget estimates when the context is discarded.
  function counter(){
    let sizes=new WeakMap(),total=0;
    return {
      set(key,size){total+=size-(sizes.get(key)||0);sizes.set(key,size);},
      delete(key){total-=sizes.get(key)||0;sizes.delete(key);},
      clear(){sizes=new WeakMap();total=0;},
      get bytes(){return total;}
    };
  }
  const gpu = { texture: counter(), buffer: counter(), target: counter() };
  let sounds = 0;
  const sum = map => map.bytes;
  const mb = n => Math.round(n / 1048576);

  function watchGraphics(proto) {
    let bound = {};
    document.addEventListener('webglcontextlost',()=>{
      bound={};
      for(const tally of Object.values(gpu))tally.clear();
    },true);
    const wrap = (name, after) => {
      const real = proto[name];
      if (!real) return;
      proto[name] = function (...args) {
        const out = real.apply(this, args);
        try { after.call(this, args); } catch { /* Counting never breaks drawing. */ }
        return out;
      };
    };
    const face = target => (target >= 0x8515 && target <= 0x851A ? 0x8513 : target); // cube faces
    const levels = new WeakMap();
    function image(ctx, target, level, bytes) {
      const tex = bound['t' + face(target)];
      if (!tex) return;
      let mine = levels.get(tex);
      if (!mine) levels.set(tex, mine = {});
      mine[target + ':' + level] = bytes;
      gpu.texture.set(tex, Object.values(mine).reduce((a, b) => a + b, 0));
    }
    const texel = type => (type === 0x1406 ? 16 : type === 0x8D61 || type === 0x140B ? 8 : 4);
    wrap('bindTexture', ([target, tex]) => { bound['t' + target] = tex; });
    wrap('texImage2D', a => {
      const source = a.length === 6 ? a[5] : null;
      const w = source ? source.videoWidth || source.width : a[3], h = source ? source.videoHeight || source.height : a[4];
      image(this, a[0], a[1], w * h * texel(source ? a[4] : a[7]));
    });
    wrap('texStorage2D', ([target, count, , w, h]) => {
      const tex = bound['t' + target];
      if (tex) gpu.texture.set(tex, w * h * 4 * (count > 1 ? 4 / 3 : 1) * (target === 0x8513 ? 6 : 1));
    });
    wrap('generateMipmap', ([target]) => {
      const tex = bound['t' + target], mine = tex && levels.get(tex);
      if (mine) gpu.texture.set(tex, Object.values(mine).reduce((a, b) => a + b, 0) * 4 / 3);
    });
    wrap('deleteTexture', ([tex]) => { gpu.texture.delete(tex); });
    wrap('bindBuffer', ([target, buffer]) => { bound['b' + target] = buffer; });
    wrap('bufferData', ([target, data]) => {
      const buffer = bound['b' + target];
      if (buffer) gpu.buffer.set(buffer, typeof data === 'number' ? data : data?.byteLength || 0);
    });
    wrap('deleteBuffer', ([buffer]) => { gpu.buffer.delete(buffer); });
    wrap('bindRenderbuffer', ([, rb]) => { bound.r = rb; });
    wrap('renderbufferStorage', ([, , w, h]) => { if (bound.r) gpu.target.set(bound.r, w * h * 4); });
    wrap('renderbufferStorageMultisample', ([, samples, , w, h]) => {
      if (bound.r) gpu.target.set(bound.r, w * h * 4 * Math.max(1, samples));
    });
    wrap('deleteRenderbuffer', ([rb]) => { gpu.target.delete(rb); });
  }
  if (window.WebGLRenderingContext) watchGraphics(WebGLRenderingContext.prototype);
  if (window.WebGL2RenderingContext) watchGraphics(WebGL2RenderingContext.prototype);

  const Audio = window.BaseAudioContext || window.AudioContext || window.webkitAudioContext;
  if (Audio) {
    const count = buffer => { if (buffer) sounds += buffer.length * buffer.numberOfChannels * 4; };
    const decode = Audio.prototype.decodeAudioData, create = Audio.prototype.createBuffer;
    if (decode) Audio.prototype.decodeAudioData = function (data, ok, fail) {
      if (!ok) return decode.call(this, data).then(b => { count(b); return b; });
      return decode.call(this, data, b => { count(b); ok(b); }, fail);
    };
    if (create) Audio.prototype.createBuffer = function (...args) {
      const b = create.apply(this, args); count(b); return b;
    };
  }

  let history = [];
  try { history = JSON.parse(store.get(KEY)) || []; } catch { history = []; }
  if (!Array.isArray(history)) history = [];
  // A visit that never said goodbye was killed. Whether it was on screen at the time matters:
  // iOS quietly drops background tabs, and that is ordinary.
  const last = history[history.length - 1];
  const crashed = !!last && last.end === null && !last.hidden;

  const visit = {
    at: new Date().toISOString(), end: null, hidden: document.hidden, secs: 0,
    app: matchMedia('(display-mode: standalone)').matches || navigator.standalone === true,
    screen: innerWidth + 'x' + innerHeight + '@' + devicePixelRatio,
    ios: (navigator.userAgent.match(/OS (\d+[_\d]*) like/) || [])[1] || '',
    now: null, peak: { gpu: 0, sound: 0 }, events: [],
  };
  history.push(visit);
  history = history.slice(-KEEP);
  const began = Date.now();
  const save = () => store.set(KEY, JSON.stringify(history));

  function sample() {
    visit.secs = Math.round((Date.now() - began) / 1000);
    const P = window.PLAY, info = P?.renderer?.info;
    const now = {
      textureMB: mb(sum(gpu.texture)), meshMB: mb(sum(gpu.buffer)), targetMB: mb(sum(gpu.target)),
      soundMB: mb(sounds),
    };
    if (info) Object.assign(now, { textures: info.memory.textures, shapes: info.memory.geometries, shaders: info.programs?.length });
    if (P) Object.assign(now, {
      pixels: P.renderer.domElement.width*P.renderer.domElement.height, detail: P.room.particleTier,
      compact: !!P.room.lightPhone, quality: P.quality(), age: Math.round(P.age), shiftSecs: Math.round(P.seconds), bills: P.bills, lost: P.contextLosses,
    });
    visit.now = now;
    visit.peak.gpu = Math.max(visit.peak.gpu, now.textureMB + now.meshMB + now.targetMB);
    visit.peak.sound = Math.max(visit.peak.sound, now.soundMB);
    save();
  }
  function note(what) {
    visit.events.push(Math.round((Date.now() - began) / 1000) + 's ' + String(what).slice(0, 160));
    if (visit.events.length > 25) visit.events.shift();
    sample();
  }
  addEventListener('error', e => note('error: ' + (e.message || 'file failed') + ' ' + (e.filename || e.target?.src || '').split('/').pop()), true);
  addEventListener('unhandledrejection', e => note('rejected: ' + (e.reason?.message || e.reason)));
  document.addEventListener('webglcontextlost', () => note('graphics lost'), true);
  document.addEventListener('webglcontextrestored', () => note('graphics back'), true);
  document.addEventListener('visibilitychange', () => {
    visit.hidden = document.hidden; note(document.hidden ? 'background' : 'foreground');
  });
  addEventListener('pagehide', () => { visit.end = 'left'; note('page closed'); });
  addEventListener('pageshow', e => { if (e.persisted) { visit.end = null; note('page restored'); } });
  setInterval(() => { if (!document.hidden) sample(); }, EVERY);

  function report() {
    sample();
    return history.map((v, i) => {
      const state = i === history.length - 1 ? 'this visit' : v.end ? 'closed normally'
        : v.hidden ? 'dropped in the background' : 'ENDED UNEXPECTEDLY';
      return [v.at + '  ' + state + '  after ' + v.secs + 's' + (v.app ? '  (home screen app)' : '  (browser)'),
        '  iOS ' + (v.ios || '?') + '  ' + v.screen + '  peak graphics ' + v.peak.gpu + ' MB, sound ' + v.peak.sound + ' MB',
        '  ' + JSON.stringify(v.now), ...v.events.map(e => '    ' + e)].join('\n');
    }).reverse().join('\n\n');
  }

  function showButton() {
    const button = document.createElement('button'), panel = document.createElement('div');
    button.id = 'flight-button'; button.type = 'button'; button.textContent = 'Log';
    panel.id = 'flight-panel'; panel.hidden = true;
    const text = document.createElement('textarea'), copy = document.createElement('button'), close = document.createElement('button');
    text.readOnly = true; text.setAttribute('aria-label', 'Device log');
    copy.type = close.type = 'button'; copy.textContent = 'Copy'; close.textContent = 'Close';
    button.onclick = () => { text.value = report(); panel.hidden = false; };
    close.onclick = () => { panel.hidden = true; };
    copy.onclick = () => {
      const picked = () => { text.select(); copy.textContent = 'Select all and copy'; };
      if (!navigator.clipboard) return picked();
      navigator.clipboard.writeText(text.value).then(() => { copy.textContent = 'Copied'; }, picked);
    };
    panel.append(text, copy, close);
    const style = document.createElement('style');
    style.textContent = `
      #flight-button,#flight-panel{position:fixed;z-index:var(--ms-z-dev);font:var(--ms-body-s) var(--ms-font-read)}
      #flight-button{left:var(--ms-space-2);bottom:calc(env(safe-area-inset-bottom) + var(--ms-space-2));min-width:var(--ms-touch);min-height:var(--ms-touch)}
      #flight-panel{inset:0;display:flex;flex-wrap:wrap;gap:var(--ms-space-2);padding:calc(env(safe-area-inset-top) + var(--ms-space-3)) var(--ms-space-3) calc(env(safe-area-inset-bottom) + var(--ms-space-3));background:var(--ms-bg)}
      #flight-panel[hidden]{display:none}
      #flight-panel textarea{width:100%;flex:1 1 100%;min-height:0;background:var(--ms-surface);color:var(--ms-text);font:var(--ms-body-s) monospace}
      #flight-panel button{flex:1;min-height:var(--ms-touch-primary)}
      #flight-button,#flight-panel button{background:var(--ms-raised);color:var(--ms-text);border:var(--ms-border-w) solid var(--ms-line);border-radius:var(--ms-radius-m)}`;
    document.head.append(style);
    document.body.append(button, panel);
  }

  if (new URLSearchParams(location.search).get('log') === '1') store.set(SHOW, '1');
  if (new URLSearchParams(location.search).get('log') === '0') store.set(SHOW, '0');
  addEventListener('DOMContentLoaded', () => {
    // A home screen app has its own storage and no address bar, so offer the log there after a crash.
    const wanted = store.get(SHOW);
    if (wanted === '1' || (crashed && visit.app && wanted !== '0')) showButton();
  });
  if (crashed) visit.events.push('0s the visit before this one ended unexpectedly');
  save();

  window.FLIGHT = { report, note, get latest(){return visit.now;}, interruptedPlay: crashed && last.now?.quality==='phone' && last.now.shiftSecs>=5, sample: () => { sample(); return visit.now; }, crashed };
})();
