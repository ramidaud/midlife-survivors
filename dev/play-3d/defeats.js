// Original four-pool effects for the classic look, combat fragments and boss stamps.
window.createDefeats = function(room,prefs) {
  const {scene, P, col}=room;
  // Grown look is the default (Dec 15, Rami). ?react=old shows the previous look.
  const reactions=room.reactions=new URLSearchParams(location.search).get('react')!=='old'
    ? createGrownReactions(room,prefs) : null;
  const T = THREE, BILL_H = OFFICE.body.bill, mix = OFFICE.mix;
  const uTime = {value:0};
  let now = 0;
  // ---------------------------------------------------------------- particle pools
  // One shader for all four pools; MODE picks how a piece moves. Colors come in linear and leave as sRGB.
  const POOL_VS = `
    attribute vec3 aOrigin; attribute vec3 aVel; attribute vec4 aTime; attribute vec3 aColor;
    uniform float uTime;
    varying vec3 vColor; varying float vShade; varying vec2 vUv; varying float vAlpha; varying float vGlaze;
    const vec3 LIGHT = normalize(vec3(-0.45, 1.0, -0.6));
    mat3 rotX(float a){float c=cos(a),s=sin(a);return mat3(1.,0.,0., 0.,c,s, 0.,-s,c);}
    mat3 rotY(float a){float c=cos(a),s=sin(a);return mat3(c,0.,-s, 0.,1.,0., s,0.,c);}
    mat3 rotZ(float a){float c=cos(a),s=sin(a);return mat3(c,s,0., -s,c,0., 0.,0.,1.);}
    void main(){
      float start = aTime.x, life = aTime.y, size = aTime.z, seed = aTime.w;
      float t = uTime - start;
      // Negative seeds mark weapon fragments. Run their arcs faster, then
      // let the tiles rest briefly. Positive seeds retain Bill's timeline.
      // Values in [1,2) select a phone chip or the upper-right stamp cell.
      // 2 selects frosting or sprinkles, 3 selects baked crumbs.
      bool leave = MODE == 3 && seed >= 4.0;
      bool donut = seed >= 2.0 && !leave;
      bool crumb = seed >= 3.0;
      bool phone = seed >= 1.0 && !donut;
      if (seed >= 1.0) seed = fract(seed);
      vGlaze = -1.0;
      bool impact = seed < 0.0;
      seed = abs(seed);
      if (!impact && MODE != 3) size *= 0.87;
      vUv = uv; vColor = aColor; vAlpha = 1.0;
      if (t < 0.0 || t > life) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }   // asleep: pushed off screen
      vec3 p = aOrigin; vec3 sc = vec3(size); mat3 R = mat3(1.0); float u = t / life;
    #if MODE == 0
      if (phone || donut) {
        if (donut) sc*=crumb?vec3(.64,.84,1.6):vec3(1.,.42,.92);
        float flight=(aVel.y+sqrt(aVel.y*aVel.y+19.6*aOrigin.y))/9.8;
        float t1=min(t,flight);
        p+=aVel*t1;
        p.y=max(.035,p.y-4.9*t1*t1);
        R=rotY(seed*6.28+t1*9.)*rotX(t<flight?t*14.:-1.5708);
        sc*=1.-smoothstep(.7,1.,u);
      } else {
      // Only the front face of the shared box is paper.
      if(normal.z<.5){gl_Position=vec4(2.,2.,2.,1.);return;}
      sc.z=0.;
      // paper scrap: flung out, air drag, drifts down at a slow top speed while fluttering, then lies flat and shrinks away
      if (impact) t *= 3.0;
      float k = 7.0, e = (1.0 - exp(-k * t)) / k;
      float floorY = 0.012 + seed * 0.01;
      float y = aOrigin.y + aVel.y * e - 1.55 * (t - e);
      p.xz += aVel.xz * e + vec2(sin(t * 9.0 + seed * 6.3), cos(t * 7.0 + seed * 4.1)) * 0.07 * smoothstep(0.0, 0.25, t);
      p.y = max(y, floorY);
      if (y > floorY) R = rotY(seed * 6.3 + t * 2.0) * rotX(t * (6.0 + seed * 8.0)) * rotZ(t * 5.0 * (seed - 0.5));
      else R = rotY(seed * 6.3) * rotX(-1.5708);
      sc *= smoothstep(-0.02, 0.015, t) * (1.0 - smoothstep(0.75, 1.0, u));
      }
    #elif MODE == 1
      // tear drop: a little arc, then a flat puddle that dries up
      if (impact) { t *= 2.8; life *= 2.8; }
      float tl = aVel.y / 4.9 * 0.5 + sqrt(max(0.0, aVel.y * aVel.y / 96.04 + aOrigin.y / 4.9));   // time to hit the floor
      if (t < tl) { p += vec3(aVel.x, 0.0, aVel.z) * t; p.y = aOrigin.y + aVel.y * t - 4.9 * t * t; sc *= vec3(0.8, 1.25, 0.8); }
      else { p += vec3(aVel.x, 0.0, aVel.z) * tl; p.y = 0.01 + seed * 0.004; float d = (t - tl) / max(0.01, life - tl);
        sc *= vec3(2.2, 0.15, 2.2) * (1.0 - d * d); }
    #elif MODE == 2
      // dust puff: bursts out, slows down, rises a little, swells then shrinks
      float k = 7.0, e = (1.0 - exp(-k * t)) / k;
      p += aVel * e + vec3(0.0, 0.35 * t, 0.0);
      sc *= pow(sin(3.14159 * min(u * 1.1, 1.0)), 0.6) * (0.7 + 0.6 * u);

    #else
      vUv=vec2((uv.x+(phone?1.:0.))*.5,.75+uv.y*.25);
      if(leave) vUv.y-=.75;
      // PAID stamp: slams down big, settles, sits on the carpet, fades at the end
      R = rotY(-0.785 + (seed - 0.5) * 0.6) * rotX(-1.5708);   // tilted a little, reads upright on screen
      p.y = 0.016 + seed * 0.008;
      sc *= vec3(1.0 + 0.36 * (1.0 - smoothstep(0.0, 0.075, t)), 1.0 + 0.36 * (1.0 - smoothstep(0.0, 0.075, t)), 1.0) * vec3(1.0, 0.5, 1.0);
      vAlpha = smoothstep(0.0, 0.012, t) * (1.0 - smoothstep(life - .55, life, t));
      if (donut) {
        // One slot per defeat. Crossfade the two lower atlas cells in place.
        vGlaze=smoothstep(.26,.52,t);
        vUv=.5*uv+vec2(0.,.25);
        sc=vec3(size*(.7+.58*smoothstep(0.,.055,t)-.28*smoothstep(.055,.2,t)));
        vAlpha=1.-smoothstep(.72,1.,u);
      }
    #endif
      vec3 n = normalize(R * normal);
      vShade = abs(dot(n, LIGHT));
      gl_Position = projectionMatrix * viewMatrix * vec4(p + R * (position * sc), 1.0);
    }`;
  const POOL_FS = `
    uniform sampler2D uMap;
    varying vec3 vColor; varying float vShade; varying vec2 vUv; varying float vAlpha; varying float vGlaze;
    void main(){
    #if MODE == 3
      vec4 tx = texture2D(uMap, vUv);
      if (vGlaze>=0.) {
        vec4 puddle=texture2D(uMap,vUv+vec2(.5,0.));
        tx=mix(tx,puddle,vGlaze);
      }
      if (tx.a * vAlpha < 0.02) discard;
      gl_FragColor = vec4(tx.rgb*pow(vColor, vec3(1.0 / 2.2)), tx.a * vAlpha * 0.9);
    #else
      float s = vShade > 0.6 ? 1.0 : (vShade > 0.25 ? 0.75 : 0.42);     // the same three toon steps as everything else
      gl_FragColor = vec4(pow(vColor * (0.45 + 0.55 * s), vec3(1.0 / 2.2)), 1.0);
    #endif
    }`;

  function makePool(geo, size, mode, opts) {
    const g = new T.InstancedBufferGeometry();
    g.index = geo.index; g.setAttribute('position', geo.attributes.position); g.setAttribute('normal', geo.attributes.normal); g.setAttribute('uv', geo.attributes.uv);
    const a = {
      aOrigin: new T.InstancedBufferAttribute(new Float32Array(size * 3), 3),
      aVel: new T.InstancedBufferAttribute(new Float32Array(size * 3), 3),
      aTime: new T.InstancedBufferAttribute(new Float32Array(size * 4).fill(-99), 4),
      aColor: new T.InstancedBufferAttribute(new Float32Array(size * 3), 3),
    };
    for (const k in a) { a[k].setUsage(T.DynamicDrawUsage); g.setAttribute(k, a[k]); }
    g.instanceCount = size;
    const mat = new T.ShaderMaterial({ vertexShader: POOL_VS, fragmentShader: POOL_FS, defines: { MODE: mode },
      uniforms: { uTime, uMap: { value: opts && opts.map || null } }, side: T.DoubleSide,
      transparent: mode === 3, depthWrite: mode !== 3 });
    if (mode === 3) { mat.polygonOffset = true; mat.polygonOffsetFactor = -2; }
    const mesh = new T.Mesh(g, mat); mesh.frustumCulled = false; mesh.renderOrder = mode === 3 ? 1 : 2;
    scene.add(mesh);
    const pool = { mesh, a, size, head: 0, lo: Infinity, hi: -1, wrapped: false, maxLife: 0 };
    return pool;
  }
  // write one piece into the next slot (oldest gets recycled)
  function emit(pool, x, y, z, vx, vy, vz, start, life, size, seed, c) {
    // Discard only the drawing. Keep the random sequence for tears and loot.
    if (reactions && seed>=0 && (pool===pools.paper || pool===pools.puff || pool===pools.tears ||
        (pool===pools.stamp && (seed>=1 || size<2)))) return;
    if (reactions) pool.visibleUntil=Math.max(pool.visibleUntil||0,start+life);
    const i = pool.head; pool.head = (i + 1) % pool.size; if (pool.head === 0) pool.wrapped = true;
    pool.a.aOrigin.setXYZ(i, x, y, z); pool.a.aVel.setXYZ(i, vx, vy, vz);
    pool.a.aTime.setXYZW(i, start, life, size, seed); pool.a.aColor.setXYZ(i, c.r, c.g, c.b);
    pool.maxLife=Math.max(pool.maxLife,start+life);
    if (i < pool.lo) pool.lo = i; if (i > pool.hi) pool.hi = i;
  }
  // upload only the slots written this frame
  function flush(pool) {
    pool.mesh.visible=now<pool.maxLife;
    if (pool.hi < 0) return;
    const lo = pool.wrapped ? 0 : pool.lo, hi = pool.wrapped ? pool.size - 1 : pool.hi;
    for (const k in pool.a) { const at = pool.a[k]; at.updateRange.offset = lo * at.itemSize; at.updateRange.count = (hi - lo + 1) * at.itemSize; at.needsUpdate = true; }
    pool.lo = Infinity; pool.hi = -1; pool.wrapped = false;
  }
  // Rounded lobes with an offset shadow, a thick lip and a few wet highlights.
  function paintGlaze(g,x,y,puddle) {
    g.save();
    g.translate(x,y);
    const path=new Path2D();
    const radii=puddle?[90,82,86,69,89,76,83,66,87,75,90,67]:
      [117,58,94,69,119,55,87,57,125,66,98,55,118,71,102,54,119,58,98,57,121,68,95,54];
    const points=radii.map((r,i)=>{
      const a=i*Math.PI*2/radii.length+.08;
      return [r*Math.cos(a),r*Math.sin(a)*(puddle ? .82 : 1)];
    });
    points.forEach(([x,y],i)=>{
      const [a,b]=points[(i+1)%points.length];
      if (!i) path.moveTo((x+a)/2,(y+b)/2);
      else path.quadraticCurveTo(x,y,(x+a)/2,(y+b)/2);
    });
    path.quadraticCurveTo(...points[0],(points[0][0]+points[1][0])/2,(points[0][1]+points[1][1])/2);
    path.closePath();
    function dot(x,y,r,c) {
      g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();
    }
    g.globalAlpha=puddle ? .67 : 1;
    g.lineWidth=8;g.strokeStyle='#171C35';g.stroke(path);
    g.fillStyle='#D78195';g.fill(path);
    g.save();g.clip(path);g.translate(0,-9);
    g.fillStyle='#F1B5BF';g.fill(path);g.restore();
    for (const [x,y,r] of [[-95,-60,10],[84,-76,7],[52,95,9],[-70,78,6]]) {
      dot(x,y,r+3,'#171C35');dot(x,y,r,'#F1B5BF');dot(x-2,y-3,r*.38,'#FFF0CF');
    }
    g.lineCap='round';g.lineWidth=7;g.strokeStyle='#FFF0CF';
    g.beginPath();g.moveTo(-48,-21);g.quadraticCurveTo(-44,-38,-25,-41);g.stroke();
    dot(-12,-43,4,'#FFF0CF');
    if (!puddle) {
      for (const [x,y,a,c] of [[-32,29,.6,'#3E7775'],[25,-27,-.8,'#3E7775'],[37,16,1.2,'#F2D7A1'],[-12,-7,-.45,'#FFF0CF']]) {
        g.strokeStyle=c;g.beginPath();g.moveTo(x,y);g.lineTo(x+17*Math.cos(a),y+17*Math.sin(a));g.stroke();
      }
    }
    g.restore();
  }
  // ---------------------------------------------------------------- PAID stamp texture
  function stampTexture() {
    const c = document.createElement('canvas'); c.width = 512; c.height = 512;
    const g = c.getContext('2d');
    g.strokeStyle = g.fillStyle = '#fff'; g.lineWidth = 10;
    g.strokeRect(12, 12, 232, 104);
    g.font = '64px Silkscreen, monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('PAID', 128, 68);
    // Dec 25: phone defeats stamp a lost-signal symbol (bars and a slash) with no box around it.
    for (let i=0;i<4;i++) g.fillRect(322+i*30,98-(i+1)*17,20,(i+1)*17);
    g.lineCap='round';
    g.globalCompositeOperation='destination-out';g.lineWidth=30; // cut a gap so the slash stays readable
    g.beginPath();g.moveTo(308,100);g.lineTo(460,24);g.stroke();
    g.globalCompositeOperation='source-over';g.lineWidth=12;
    g.beginPath();g.moveTo(308,100);g.lineTo(460,24);g.stroke();
    g.lineWidth=10;
    g.strokeRect(12,396,232,104);
    g.fillText('OUT OF',128,428);
    g.fillText('OFFICE',128,472);
    // rub out a few specks so it reads as ink, not a sticker
    g.globalCompositeOperation = 'destination-out';
    let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 180; i++) { g.beginPath(); g.arc(r() * 512, r() * 128, 1 + r() * 3.5, 0, 6.3); g.fill(); }
    g.globalCompositeOperation='source-over';
    paintGlaze(g,128,256,false);
    paintGlaze(g,384,256,true);
    const t = new T.CanvasTexture(c); t.anisotropy = 4; return t;
  }

  // ---------------------------------------------------------------- sound and combat mixer
  // Group simultaneous hits into one chord and one short rising run.
  // Keep the voice count bounded even when 50 gems reach Artie together.
  let ac, noise, lastPop=-10, lastGem=-10, streak=0, note=0;
  // Step 7. Muting the bus also silences already scheduled rings.
  let muted=false,bus,combat;
  function sound(on) {
    muted=!on;
    if (!on) {hush();combat?.reset();}
    if (on) audioInit();
    if (bus) bus.gain.value=on?1:0;
  }
  function audioInit() {
    if (muted) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!ac) {
      ac = new AC();
      bus=ac.createGain(); bus.connect(ac.destination);
      combat=createCombatAudio(ac,bus,prefs);
      noise = ac.createBuffer(1, Math.ceil(ac.sampleRate*.09), ac.sampleRate);
      const d=noise.getChannelData(0);
      for(let i=0;i<d.length;i++) d[i]=Math.random()*2-1;
    }
    if (ac.state==='suspended'||ac.state==='interrupted') ac.resume().catch(()=>{});
  }
  function voice(node,t,peak,duration) {
    const gain=ac.createGain();
    gain.gain.setValueAtTime(0,t);
    gain.gain.linearRampToValueAtTime(peak,t+.003);
    gain.gain.exponentialRampToValueAtTime(.0001,t+duration);
    node.connect(gain).connect(combat.room);
    node.start(t);node.stop(t+duration);
  }
  function tone(t,from,to,volume,duration,type='sine') {
    const osc=ac.createOscillator();
    osc.type=type;
    osc.frequency.setValueAtTime(from,t);
    osc.frequency.exponentialRampToValueAtTime(to,t+duration*.65);
    voice(osc,t,volume,duration);
  }
  // Spam Likely warns immediately. One clear double ring per group, with
  // quieter taps for the other phones so a wall never becomes a steady trill.
  let lastRing=-Infinity;
  const calls=new Map();
  function ring(b,on) {
    if (!ac) return;
    const previous=calls.get(b), t=ac.currentTime;
    if (previous) {
      previous.stop(t);
      calls.delete(b);
    }
    if (!on || calls.size>=OFFICE.phoneMotion.ringVoices) return;
    const osc=ac.createOscillator(), gain=ac.createGain();
    osc.type='triangle';
    const lead=t-lastRing>=.82;
    if(lead)lastRing=t;
    const duration=lead?.24:.09;
    for(let i=0;i<(lead?2:1);i++){
      const at=t+i*.125;
      const midi=Beat.note(i?0:3)+12;
      osc.frequency.setValueAtTime(440*2**((midi-69)/12),at);
      gain.gain.setValueAtTime(0,at);
      gain.gain.linearRampToValueAtTime(lead?(i?.032:.047):.011,at+.005);
      gain.gain.exponentialRampToValueAtTime(.0001,at+.089);
    }
    gain.gain.setValueAtTime(0,t+duration);
    // The phone has already locked its attack toward the player. Its
    // ringtone comes from the opposite end of that exact vector.
    const side=lead&&prefs.combat&&Number.isFinite(b.angle)&&ac.createStereoPanner?ac.createStereoPanner():null;
    osc.connect(gain);
    if(side){
      side.pan.value=-.82*Math.SQRT1_2*(Math.cos(b.angle)+Math.sin(b.angle));
      gain.connect(side).connect(bus);
    }else gain.connect(bus);
    calls.set(b,osc);
    osc.onended=()=>{if(calls.get(b)===osc)calls.delete(b);gain.disconnect();side?.disconnect();};
    osc.start(t);osc.stop(t+duration);
  }
  // Beat audio step 4 (Dec 15): sounds ask the shared beat clock (../../src/beat.js) when to play.
  // Pops and gems wait for the music's next sixteenth note (never more than ~130 ms); no music, no wait.
  const onBeat=(name,t)=>window.Beat?Beat.when(name,t):t;
  function pop(count) {
    if (!ac || combat.tear(count)) return;
    const now0=ac.currentTime, t=onBeat('pop',now0);
    if (t==null) return; // that note already has enough pops on it
    streak=now0-lastPop<mix.streak ? Math.min(6,streak+1) : 0;
    lastPop=now0;
    const layers=count>=50 ? 6 : count>=10 ? 4 : 1;
    for(let i=0;i<layers;i++) {
      const pitch=2**((i*2+streak)/12);
      tone(t+i*.016,680*pitch,95*pitch,.24/Math.sqrt(layers),.084);
    }
    const paper=ac.createBufferSource();
    paper.buffer=noise;
    voice(paper,t,.09,.08);
    const stamp=t+mix.stamp-mix.pop;
    tone(stamp,225,54,.25,.125,'triangle');
    tone(stamp+.019,980,320,.065,.045,'triangle');
  }
  // Paper slide, date stamp and till bell. Reuse the existing short noise
  // buffer and effects bus, even if the player opens menus in quick succession.
  let lastMenu=-1;
  function menuCue(kind){
    if(muted||!ac||ac.state!=='running'||document.hidden)return;
    const t=ac.currentTime;
    if(t-lastMenu<.065)return;
    lastMenu=t;
    if(kind==='buy'){
      tone(t,880,880,.098,.16);
      tone(t+.07,1320,1320,.071,.25);
    }else if(kind==='stamp'){
      tone(t,184,55,.22,.145,'triangle');
      tone(t+.032,560,260,.095,.085,'triangle');
    }else if(kind==='pin'){
      tone(t,680,380,.105,.072,'triangle');
    }else{
      const fold=ac.createBufferSource();
      fold.buffer=noise;
      fold.playbackRate.value=kind==='close'?1.45:.86;
      voice(fold,t,.054,.067);
      tone(t+.024,kind==='close'?480:260,kind==='close'?230:520,.085,.095,'triangle');
    }
  }
  // Short, dry room signatures. No loops, new decoded samples or timers.
  // A dodge cuts through briefly, then leaves room for the band to answer.
  let lastAccent=-1,lastRelay=-1;
  function officeCue(id,n=0){
    if(!prefs.sound||!prefs.combat||muted||!ac||ac.state!=='running'||document.hidden)return;
    const now=ac.currentTime;
    const relay=id==='kindle'||id==='gush';
    if(relay){
      if(now-lastRelay<.15)return;
      lastRelay=now;
    }else if(now-lastAccent<.15&&id!=='slip'&&id!=='seal')return;
    const t=onBeat(id==='elite'?'officeElite':relay?'officeRelay':id==='slip'?'officeSlip':id==='seal'||id==='snap'?'officeFinish':'officeRoom',now);
    if(t==null)return;
    lastAccent=now;
    function air(delay,rate,level){
      const src=ac.createBufferSource();src.buffer=noise;src.playbackRate.value=rate;
      voice(src,t+delay,level,Math.min(.24,.089/rate));
    }
    // Scale degrees are relative to the playing arrangement. Keep the
    // original register across keys so the office bells sit above the bass.
    const bell=(time,degree,level=.046)=>{
      const midi=Beat.note(degree)+(Beat.note(0)>=64?-12:0);
      const hz=440*2**((midi-69)/12);
      tone(t+time,hz,hz*.998,level,.28);
    };
    switch(id){
      case 'elite':
        if(n===0){tone(t,136,66,.14,.2,'triangle');bell(.105,0,.083);}
        else if(n===1){air(0,1.2,.12);air(.08,1.6,.1);air(.16,2,.084);}
        else if(n===2){bell(0,11,.078);bell(.115,7,.068);}
        else {bell(0,6,.065);bell(.083,5,.06);bell(.166,3,.071);}
        break;
      case 'kindle':
        air(0,.44,.15);air(.085,1.48,.09);tone(t,470,64,.14,.19,'triangle');bell(.044,12,.075);break;
      case 'gush':
        air(.018,.39,.13);tone(t,116,45,.24,.24,'triangle');
        bell(.03,4,.11);bell(.09,7,.1);bell(.15,10,.08);break;
      case 'slip':
        air(0,.52,.09);tone(t,820,1960,.055,.16);
        bell(.085,n<.1?15:13,.042);break;
      case 'seal':
        air(.012,.61,.095);tone(t,245,58,.23,.19,'triangle');bell(.09,10,.068);break;
      case 'snap':
        air(0,1.26,.058);tone(t,n?340:420,110,.085,.082,'triangle');break;
      case 'server':
        tone(t,118,112,.046,.62,'triangle');bell(.04,n%2?13:11);bell(.135,14,.024);break;
      case 'bullpen':
        for(const a of [0,.073,.19]){air(a,1.6,.051);tone(t+a,465+a*670,163,.079,.061,'triangle');}
        if(n%2===0)bell(.25,12);break;
      case 'conference':
        bell(0,9);bell(.14,8);air(.24,.77,.026);break;
      case 'executive':
        tone(t,220,98,.116,.15,'triangle');bell(.07,4,.057);bell(.11,7);break;
      case 'parking':
        air(0,.36,.04);tone(t,123,81,.059,.56,'triangle');break;
      case 'breakroom':
        air(0,.37,.064);air(.12,.48,.041);bell(.22,11);break;
      case 'wellness':
        tone(t,760,1020,.035,.24);bell(.17,13,.023);break;
      case 'lobby':
        bell(0,8);bell(.16,6);break;
    }
  }
  function ding() {
    if (!ac) return;
    const now0=ac.currentTime;
    if(now0-lastGem<.042) return;
    const t=onBeat('ding',now0);
    if (t==null) return;
    note=now0-lastGem<mix.streak ? Math.min(7,note+1) : 0;
    lastGem=now0;
    let f=659.25*2**([0,2,4,7,9,12,14,16][note]/12);
    if (window.Beat&&Beat.on) { // in key: the chain climbs the playing song's own scale, starting near the old E
      let base=Beat.note(0); while(base<72)base+=12; while(base>83)base-=12;
      f=440*2**((Beat.note(note)-Beat.note(0)+base-69)/12);
    }
    tone(t,f,f,.085,.18);
    tone(t,2*f,2*f,.024,.09);
  }

    // the four pools
    const scrap = new T.BoxGeometry(1, 0.72, .34);
    const drop = new T.IcosahedronGeometry(1, 0);
    const pools = {
      paper: makePool(scrap, 512, 0),
      tears: makePool(drop, 192, 1),
      puff: makePool(new T.IcosahedronGeometry(1, 0), 192, 2),
      stamp: makePool(new T.PlaneGeometry(1.1, 0.55 * 2), 64, 3, { map: stampTexture() }),
    };
    pools.stamp.mesh.material.uniforms.uMap.value.needsUpdate = true;
  // ---------------------------------------------------------------- defeats
  const C = { paper: col(P.paper), cream: col(P.cream), sage: col(P.sage), slateLight: col(P.slateLight), russet: col(P.russet), water: col(P.water), stampInk: col(0xe56a53) };
  const rnd = (a, b) => a + Math.random() * (b - a);

  const sugar={white:col(0xffffff),teal:col(0x3e7775),dough:col(0xd3b78d),crust:col(0xa88b70)};
  function defeat(b,kind) {
    if(b.isBoss||b.lead||b.elite)room.inkHit?.();
    b.finisher=kind||null;
    if (b.kind==='spamCall') ring(b,false);
    b.dying=true; b.t=0;
    b.x=b.px; b.z=b.pz;
  }
  function finish(b,count) {
    reactions?.finish(b,count);
    if (b.kind==='snackAttack') {
      const pieces=count>10?8:16;
      emit(pools.stamp,b.x,0,b.z,0,0,0,now,1.6,1.54,2+Math.random(),sugar.white);
      for (let i=0;i<pieces;i++) {
        const a=(i+Math.random()*.6)*2*Math.PI/pieces, speed=rnd(1.15,2.85);
        const crumb=i%3===2;
        emit(pools.paper,b.x,.14,b.z,Math.cos(a)*speed,rnd(1.4,3.2),Math.sin(a)*speed,
          now+.035,rnd(.68,.94),crumb ? .133 : .175,(crumb?3:2)+Math.random(),
          crumb ? (i%2?sugar.dough:sugar.crust) : (i%2?sugar.teal:C.cream));
      }
      return;
    }
    if (b.kind==='spamCall') {
      const M=OFFICE.phoneMotion;
      for (let i=0;i<M.chips;i++) {
        const a=(i+Math.random()*.5)*2*Math.PI/M.chips, speed=rnd(1.1,2.5);
        emit(pools.paper,b.x,.48,b.z,Math.cos(a)*speed,rnd(1,2.4),Math.sin(a)*speed,
          now,rnd(.73,.95),M.chipSize*rnd(.8,1.25),1+Math.random(),i%3?C.slateLight:C.sage);
      }
      burstPuff(b,3,.13,.8);
      emit(pools.stamp,b.x,0,b.z,0,0,0,now+mix.stamp-mix.pop,mix.ink,
        M.mark,1+Math.random(),C.stampInk);
      return;
    }
    // Step 3. Pinwheel scraps reuse both existing paper and puff pools.
    if (b.fee) {
      burstPaper(b,8,.7);
      burstPuff(b,3,.1,.7);
      return;
    }
    if (Math.random()<mix.cry) {
      const fx = Math.sin(b.face), fz = Math.cos(b.face), sx = fz, sz = -fx, eyeY = BILL_H * 0.72;
      for (let side = -1; side <= 1; side += 2) for (let k = 0; k < 4; k++) {
        const v = rnd(1.0, 1.7);
        emit(pools.tears, b.x + sx * side * 0.12 + fx * 0.14, eyeY, b.z + sz * side * 0.12 + fz * 0.14,
          sx * side * v + fx * 0.3, rnd(1.1, 1.8), sz * side * v + fz * 0.3, now + k * .012, .78, rnd(.045,.068), Math.random(), C.water);
      }
    }
    burstPaper(b,count>10 ? 7 : 12);
    burstPuff(b,count>10 ? 3 : 6,.15,1);
    emit(pools.stamp,b.x,0,b.z,0,0,0,now+mix.stamp-mix.pop,mix.ink,
      count>10 ? .72 : 1,Math.random(),C.stampInk);
  }
  // Step 13: a boss defeat is the Bill payoff, bigger: a wide paper burst and a big PAID stamp.
  function bossBurst(x,z,second) {
    const b={x,z,fee:false,size:3,face:0};
    burstPaper(b,second?14:26,second?.9:1.3);
    burstPuff(b,second?5:10,.24,1.4);
    if (!second) emit(pools.stamp,x,0,z,0,0,0,now+mix.stamp,mix.ink*1.6,2.1,Math.random(),C.stampInk);
    pop(second?2:4);
  }
  function burstPaper(b, n, power) {
    power = power || 1;
    for (let k = 0; k < n; k++) {
      const a = Math.random() * 6.283, sp = rnd(2.8, 6.4) * power;
      emit(pools.paper, b.x, rnd(0.25, 0.6), b.z, Math.cos(a) * sp, rnd(2.1, 4.5) * power, Math.sin(a) * sp, now, rnd(.62, .98), rnd(.13, .22)*power, Math.random(),
        b.fee ? C.russet : Math.random() < 0.8 ? C.paper : C.cream);
    }
  }
  function burstPuff(b, n, size, power) {
    for (let k = 0; k < n; k++) {
      const a = k / n * 6.283 + Math.random() * 0.5, sp = rnd(1.1, 1.8) * power;
      emit(pools.puff, b.x, rnd(0.15, 0.45), b.z, Math.cos(a) * sp, rnd(0.2, 0.8), Math.sin(a) * sp, now, rnd(.13,.21), size * rnd(0.8, 1.3), Math.random(),
        Math.random() < 0.8 ? C.paper : C.cream);
    }
  }


  const coffeeInk=col(0xe48d50), cellInk=col(0x83b69e);
  function fragment(kind,x,z,vx,vz,seed) {
    if (room.grownFX) return room.grownFX.fragment(kind,x,z,vx,vz,seed);
    const coffee=kind==='coffee', tile=kind==='cell';
    emit(coffee?pools.tears:pools.paper,x,.72,z,vx,coffee?1.3:.8,vz,now,
      coffee?.21:tile?.32:.19,coffee?.063:tile?.18:.14,-(.01+.98*seed),
      coffee?coffeeInk:tile?cellInk:C.cream);
  }

  function leave(b){
    if(b.ringing)ring(b,false);
    emit(pools.stamp,b.px,0,b.pz,0,0,0,now,mix.ink,1,4+Math.random(),C.sage);
  }
  // PTO Day: a soft low whoomp as time slows, with a little air on top.
  function whoomp(){
    if(!ac)return;
    const t=onBeat('whoomp',ac.currentTime);   // beat audio step 5: time slows on the beat
    if(t==null)return;
    tone(t,300,62,.2,.6);
    tone(t+.04,1500,520,.026,.4,'triangle');
  }
  // A promotion (level up) when the recorded sting is resting: three quick notes up the song's chord, on the beat.
  function promote(){
    if(!ac)return;
    const t=onBeat('levelUp',ac.currentTime);
    if(t==null)return;
    const step=window.Beat&&Beat.on?Beat.info().step:.12;
    let base=69,notes=[0,2,4];
    if(window.Beat&&Beat.on){base=Beat.note(0);while(base<69)base+=12;while(base>80)base-=12;}
    notes.forEach((n,i)=>{
      const m=window.Beat&&Beat.on?Beat.note(n)-Beat.note(0)+base:base+[0,4,7][i];
      const f=440*2**((m-69)/12);
      tone(t+i*step,f,f,.07,.2);
      tone(t+i*step,2*f,2*f,.018,.1);
    });
  }
  function pickup(kind){
    if(!ac)return;
    const t=onBeat('pickup',ac.currentTime);
    if(t==null)return;
    if(kind==='jolt'){tone(t,260,1240,.10,.18);tone(t,520,2480,.035,.16);}
    else if(kind==='pack'){tone(t,390,780,.085,.15);tone(t,585,1170,.055,.19);}
    else tone(t,540,820,.095,.07);
  }
  // Dec 15: recorded voice clips (Dad Jokes). One at a time, through the same muted bus.
  // A pause or mute cancels a clip that is still loading or playing.
  const clips={};
  let clipSrc=null, clipGen=0, clipFrom=0, clipUntil=0;
  function hush(){
    clipGen++;clipFrom=clipUntil=0;
    try{if(clipSrc)clipSrc.stop();}catch(e){}
    clipSrc=null;
  }
  function clip(url){
    if(muted||!ac||ac.state!=='running'||clipSrc)return false;
    const gen=++clipGen;
    const go=buf=>{
      if(gen!==clipGen||muted)return;
      const src=ac.createBufferSource(), g=ac.createGain();
      src.buffer=buf; g.gain.value=.95;
      src.connect(g).connect(bus);
      src.onended=()=>{if(clipSrc===src)clipSrc=null;};
      // Beat audio step 5: the joke starts on the next beat; music.js dips the music while it plays.
      const t=onBeat('voice',ac.currentTime+.01)??ac.currentTime;
      clipFrom=t;clipUntil=t+buf.duration+.2;
      if(api.onVoice)api.onVoice();
      clipSrc=src; src.start(t);
    };
    if(clips[url]){go(clips[url]);return true;}
    fetch(url).then(r=>r.ok?r.arrayBuffer():Promise.reject(r.status))
      .then(a=>new Promise((res,rej)=>ac.decodeAudioData(a,res,rej)))
      .then(b=>{clips[url]=b;go(b);}).catch(()=>{});
    return true;
  }
  const api={get combat(){return combat;},get ac(){return ac;},get bus(){return bus;},get muted(){return muted;}, // Step 3 of beat audio: music.js plays through this context
    get voice(){return {from:clipFrom,until:clipUntil};},   // step 5: when a Dad Joke is being spoken, so the music can dip
    leave,pickup,promote,sound,ring, fragment, bossBurst, audioInit, pop, ding, menuCue, officeCue, defeat, finish, clip, hush, whoomp, tick(dt) {
    uTime.value = now += dt;
    if (reactions) {
      reactions.tick(dt);
      for (const k in pools) pools[k].mesh.visible=pools[k].visibleUntil>now;
    }
    for (const k in pools) flush(pools[k]);
  }};
  return api;
};
