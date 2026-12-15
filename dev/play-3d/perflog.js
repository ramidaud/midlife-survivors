// Dev console recorder (Dec 14, Rami): every shift keeps a small performance log on this
// device, so a run that starts to lag later can be read back at perf.html.
// One sample every 5 s of active play. When a shift ends (or the page closes), a short anonymous
// summary goes to the Supabase perf_3d table (Dec 14, Rami's OK): same random player ID as the
// 2D stats, no names. Insert only; nobody can read it from the game. ?nostats=1 sends nothing.
const PERF_DB={url:'https://pgxmvhabcgxvdnjtiect.supabase.co',key:'sb_publishable_zkBwMyrwywrriq0lJWTXTg_pIos5d5s'};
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
  const silent=window.TELEMETRY_OFF || params.get('nostats')==='1' || mode==='diag' || mode==='meter';
  function playerId() {
    try {
      let id=localStorage.getItem('ms-player-id');
      if (!id) { id=Math.random().toString(36).slice(2,10)+Date.now().toString(36); localStorage.setItem('ms-player-id',id); }
      return id;
    } catch (e) { return 'no-storage'; }
  }
  function device() {
    const ua=navigator.userAgent||'', touch=navigator.maxTouchPoints>1;
    const os=/iPhone|iPod/.test(ua)?'iOS':(/iPad/.test(ua)||(/Macintosh/.test(ua)&&touch))?'iPadOS':/Android/.test(ua)?'Android':
      /CrOS/.test(ua)?'ChromeOS':/Windows/.test(ua)?'Windows':/Macintosh/.test(ua)?'macOS':/Linux/.test(ua)?'Linux':'other';
    const browser=/Edg\//.test(ua)?'Edge':/SamsungBrowser/.test(ua)?'Samsung':/Firefox|FxiOS/.test(ua)?'Firefox':
      /CriOS|Chrome/.test(ua)?'Chrome':/Safari/.test(ua)?'Safari':'other';
    const short=Math.min(screen.width,screen.height);
    return {form:!touch?'desktop':short>=700?'tablet':'phone',os,browser,
      screen_size:Math.round(screen.width/100)*100+'x'+Math.round(screen.height/100)*100};
  }
  // One summary per shift, sent once, with keepalive so it survives the tab closing.
  function send(outcome) {
    const r=current;
    if (silent || !r || r.sent || r.samples.length<2) return;
    r.sent=true; r.outcome=r.outcome||outcome; dirty=true;
    const S=r.samples, half=Math.ceil(S.length/2), avg=(L,k)=>L.length?L.reduce((a,x)=>a+x[k],0)/L.length:0;
    const max=k=>Math.max(...S.map(x=>x[k]));
    const row=Object.assign({player_id:playerId(),version:'play-3d',mode:r.mode,quality:r.quality,zoom:r.zoom,
      outcome:String(r.outcome).slice(0,16),age_reached:r.end.age,duration_sec:r.end.t,
      avg_fps:Math.round(avg(S,'fps')),low_fps:Math.min(...S.map(x=>x.fps)),
      first_half_fps:Math.round(avg(S.slice(0,half),'fps')),second_half_fps:Math.round(avg(S.slice(half),'fps')),
      slow_frames:S.reduce((a,x)=>a+x.slow,0),worst_ms:max('worst'),js_ms:+avg(S,'js').toFixed(2),
      max_calls:max('calls'),max_tris_k:max('tris'),max_bills:max('bills'),level:max('lvl'),
      dpr:r.dpr,gpu:String(r.gpu).slice(0,120),
      // Compact timeline every 5 s, at most 240 points (20 min):
      // [age, fps, slow, js ms, Bills, draw calls, k triangles, 1 if High quality, cumulative pickups].
      samples:S.slice(-240).map(x=>[x.age,x.fps,x.slow,x.js,x.bills,x.calls,x.tris,x.q==='high'?1:0,x.pickups])},device());
    try {
      fetch(PERF_DB.url+'/rest/v1/perf_3d',{method:'POST',keepalive:true,
        headers:{apikey:PERF_DB.key,'Content-Type':'application/json',Prefer:'return=minimal'},
        body:JSON.stringify(row)}).catch(()=>{});
    } catch (e) {}
  }
  // The shift ended: died, retired or quit. Save the log and send the summary.
  function end(outcome) { if (!current) return; current.outcome=outcome; send(outcome); save(); }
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
    send('restarted'); save();
    current={id:Date.now().toString(36),date:new Date().toISOString(),mode,quality:quality(),
      zoom:getZoom(),screen:innerWidth+'x'+innerHeight,dpr:devicePixelRatio||1,gpu,
      ua:navigator.userAgent.slice(0,160),end:null,samples:[]};
    frames=slow=worst=js=0; wallStart=now; dirty=true;
  }
  // Called every frame of active play: ms = time since last frame, work = JS ms this frame.
  function frame(now,ms,work,state) {
    if (state.seconds<lastSeconds-1 || !current) begin(now);
    lastSeconds=state.seconds;current.pickups=state.pickups;
    frames++; js+=work; worst=Math.max(worst,ms); if (ms>SLOW) slow++;
    const wall=(now-wallStart)/1000;
    if (wall<EVERY) return null;
    const info=renderer.info.render;
    const s={t:Math.round(state.seconds),age:+state.age.toFixed(1),fps:Math.round(frames/wall),
      slow,worst:Math.round(worst),js:+(js/frames).toFixed(2),calls:info.calls,
      tris:Math.round(info.triangles/1000),bills:state.bills,pickups:state.pickups,lvl:state.level,q:quality()};
    current.samples.push(s); current.end={age:s.age,t:s.t}; dirty=true;
    frames=slow=worst=js=0; wallStart=now;
    if (now-savedAt>15000) { save(); savedAt=now; }
    return s;
  }
  // Time spent paused or on a sheet doesn't count toward a sample.
  function pause(now) { frames=slow=worst=js=0; wallStart=now; }
  addEventListener('pagehide',()=>{ send('closed'); save(); });
  document.addEventListener('visibilitychange',()=>{ if (document.hidden) save(); });
  return {frame,pause,save,read,end,get current(){return current;}};
}
