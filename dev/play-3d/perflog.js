// Dev console recorder (Dec 14, Rami): every shift keeps a small performance log on this
// device, so a run that starts to lag later can be read back at perf.html.
// One sample every 5 s of active play. Nothing leaves the phone.
function createPerfLog({renderer,params,quality,getZoom}) {
  const KEY='midlife_survivors_3d_perf_v1', KEEP=12, EVERY=5, SLOW=25;
  const mode=params.get('diag')==='1'?'diag':params.get('meter')==='1'?'meter':
    params.get('dev')==='1'?'dev':params.get('fps')==='1'?'fps':'play';
  let gpu='not reported';
  try {
    const gl=renderer.getContext(), dbg=gl.getExtension('WEBGL_debug_renderer_info');
    if (dbg) gpu=String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL));
  } catch (e) {}
  let current=null, lastSeconds=Infinity, dirty=false, savedAt=0;
  // Rolling window for the current 5 s sample.
  let frames=0, slow=0, worst=0, js=0, wallStart=0;
  function read() {
    try { return JSON.parse(localStorage.getItem(KEY))||[]; } catch (e) { return []; }
  }
  function save() {
    if (!current || !dirty || mode==='diag') return;
    const runs=read().filter(r=>r.id!==current.id);
    runs.unshift(current);
    try { localStorage.setItem(KEY,JSON.stringify(runs.slice(0,KEEP))); } catch (e) {}
    dirty=false;
  }
  function begin(now) {
    save();
    current={id:Date.now().toString(36),date:new Date().toISOString(),mode,quality:quality(),
      zoom:getZoom(),screen:innerWidth+'x'+innerHeight,dpr:devicePixelRatio||1,gpu,
      ua:navigator.userAgent.slice(0,160),end:null,samples:[]};
    frames=slow=worst=js=0; wallStart=now; dirty=true;
  }
  // Called every frame of active play: ms = time since last frame, work = JS ms this frame.
  function frame(now,ms,work,state) {
    if (state.seconds<lastSeconds-1 || !current) begin(now);
    lastSeconds=state.seconds;
    frames++; js+=work; worst=Math.max(worst,ms); if (ms>SLOW) slow++;
    const wall=(now-wallStart)/1000;
    if (wall<EVERY) return null;
    const info=renderer.info.render;
    const s={t:Math.round(state.seconds),age:+state.age.toFixed(1),fps:Math.round(frames/wall),
      slow,worst:Math.round(worst),js:+(js/frames).toFixed(2),calls:info.calls,
      tris:Math.round(info.triangles/1000),bills:state.bills,lvl:state.level,q:quality()};
    current.samples.push(s); current.end={age:s.age,t:s.t}; dirty=true;
    frames=slow=worst=js=0; wallStart=now;
    if (now-savedAt>15000) { save(); savedAt=now; }
    return s;
  }
  // Time spent paused or on a sheet doesn't count toward a sample.
  function pause(now) { frames=slow=worst=js=0; wallStart=now; }
  addEventListener('pagehide',save);
  document.addEventListener('visibilitychange',()=>{ if (document.hidden) save(); });
  return {frame,pause,save,read,get current(){return current;}};
}
