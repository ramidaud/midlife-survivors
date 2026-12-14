/* Defeat effects for Swarm Bill (dev page, Dec 14 2026). three.js r128, plain Clean 3D (Soft).
   The idea: every flying piece (paper scrap, tear, dust puff, PAID stamp) sits in a fixed pool of slots. A pool is one
   geometry drawn once per frame for all its slots. When a Bill goes down we only write where and when each piece starts;
   the vertex shader works out where it is now from the time, so nothing is updated per piece per frame. */
(function () {
  'use strict';
  const $ = s => document.querySelector(s);
  const stage = $('#stage'), meter = $('#meter');
  if (!window.THREE) { meter.textContent = 'three.js could not load. Check the connection and reload.'; return; }
  const T = THREE;

  // Devlog palette (same values as the office sample). Coffee orange is only the hero's mug and the coffee splash.
  const P = { navy: 0x171c35, slate: 0x303750, slateLight: 0x526078, carpet: 0x456070, slabEdge: 0x6f8d96, teal: 0x3e7775,
    sage: 0x83a89a, cream: 0xf2d7a1, paper: 0xfff0cf, russet: 0x874c3b, coffee: 0xef9347, water: 0x5a9db8 };
  const col = n => new T.Color(n).convertSRGBToLinear();

  // Game scale: hero 1.75 m (64 px), Bill 36 px tall, Bill walks 84 px/s
  const HERO_H = 1.75, PX = HERO_H / 64, BILL_H = 36 * PX, BILL_SPEED = 84 * PX, HERO_SPEED = 200 * PX;
  const ARENA = 16, MAX_BILLS = 300, SPLASH_R = 2.3, SPLASH_EVERY = 1.0;

  const state = { style: 'mix', target: 150, sound: true, running: false, slow: false };
  const bills = [];
  const hero = { x: 0, z: 0, face: 0, lastInput: -10, wander: 0 };
  let renderer, scene, camera, sun, billMesh, blobMesh, heroGroup, ringMesh, swarmScale = 1;
  const swarmTime = { value: 0 }, swarmMode = { value: 1 };
  const uTime = { value: 0 };
  let now = 0, splashClock = 0, ringAge = 9, shake = 0, defeats = 0;

  // ---------------------------------------------------------------- toon steps (exact Clean 3D gradient)
  const toonSteps = (() => {
    const t = new T.DataTexture(new Uint8Array([108, 108, 108, 255, 192, 192, 192, 255, 255, 255, 255, 255]), 3, 1, T.RGBAFormat);
    t.minFilter = t.magFilter = T.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true; return t;
  })();
  const toon = (c, extra) => new T.MeshToonMaterial(Object.assign({ color: col(c), gradientMap: toonSteps }, extra || {}));

  // ---------------------------------------------------------------- particle pools
  // One shader for all four pools; MODE picks how a piece moves. Colors come in linear and leave as sRGB.
  const POOL_VS = `
    attribute vec3 aOrigin; attribute vec3 aVel; attribute vec4 aTime; attribute vec3 aColor;
    uniform float uTime;
    varying vec3 vColor; varying float vShade; varying vec2 vUv; varying float vAlpha;
    const vec3 LIGHT = normalize(vec3(-0.45, 1.0, -0.6));
    mat3 rotX(float a){float c=cos(a),s=sin(a);return mat3(1.,0.,0., 0.,c,s, 0.,-s,c);}
    mat3 rotY(float a){float c=cos(a),s=sin(a);return mat3(c,0.,-s, 0.,1.,0., s,0.,c);}
    mat3 rotZ(float a){float c=cos(a),s=sin(a);return mat3(c,s,0., -s,c,0., 0.,0.,1.);}
    void main(){
      float start = aTime.x, life = aTime.y, size = aTime.z, seed = aTime.w;
      float t = uTime - start;
      vUv = uv; vColor = aColor; vAlpha = 1.0;
      if (t < 0.0 || t > life) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }   // asleep: pushed off screen
      vec3 p = aOrigin; vec3 sc = vec3(size); mat3 R = mat3(1.0); float u = t / life;
    #if MODE == 0
      // paper scrap: flung out, air drag, drifts down at a slow top speed while fluttering, then lies flat and shrinks away
      float k = 4.0, e = (1.0 - exp(-k * t)) / k;
      float floorY = 0.012 + seed * 0.01;
      float y = aOrigin.y + aVel.y * e - 0.55 * (t - e);
      p.xz += aVel.xz * e + vec2(sin(t * 9.0 + seed * 6.3), cos(t * 7.0 + seed * 4.1)) * 0.07 * smoothstep(0.0, 0.25, t);
      p.y = max(y, floorY);
      if (y > floorY) R = rotY(seed * 6.3 + t * 2.0) * rotX(t * (6.0 + seed * 8.0)) * rotZ(t * 5.0 * (seed - 0.5));
      else R = rotY(seed * 6.3) * rotX(-1.5708);
      sc *= smoothstep(0.0, 0.06, t) * (1.0 - smoothstep(0.75, 1.0, u));
    #elif MODE == 1
      // tear drop: a little arc, then a flat puddle that dries up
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
      // PAID stamp: slams down big, settles, sits on the carpet, fades at the end
      R = rotY(0.785 + (seed - 0.5) * 0.6) * rotX(-1.5708);   // tilted a little, reads upright on screen
      p.y = 0.006 + seed * 0.004;
      sc *= vec3(1.0 + 0.6 * (1.0 - smoothstep(0.0, 0.12, t)), 1.0 + 0.6 * (1.0 - smoothstep(0.0, 0.12, t)), 1.0) * vec3(1.0, 0.5, 1.0);
      vAlpha = smoothstep(0.0, 0.04, t) * (1.0 - smoothstep(life - 1.5, life, t));
    #endif
      vec3 n = normalize(R * normal);
      vShade = abs(dot(n, LIGHT));
      gl_Position = projectionMatrix * viewMatrix * vec4(p + R * (position * sc), 1.0);
    }`;
  const POOL_FS = `
    uniform sampler2D uMap;
    varying vec3 vColor; varying float vShade; varying vec2 vUv; varying float vAlpha;
    void main(){
    #if MODE == 3
      vec4 tx = texture2D(uMap, vUv);
      if (tx.a * vAlpha < 0.02) discard;
      gl_FragColor = vec4(pow(vColor, vec3(1.0 / 2.2)), tx.a * vAlpha * 0.9);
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
    const pool = { mesh, a, size, head: 0, lo: Infinity, hi: -1, wrapped: false, maxLife: 0, ends: new Float32Array(size) };
    return pool;
  }
  // write one piece into the next slot (oldest gets recycled)
  function emit(pool, x, y, z, vx, vy, vz, start, life, size, seed, c) {
    const i = pool.head; pool.head = (i + 1) % pool.size; if (pool.head === 0) pool.wrapped = true;
    pool.a.aOrigin.setXYZ(i, x, y, z); pool.a.aVel.setXYZ(i, vx, vy, vz);
    pool.a.aTime.setXYZW(i, start, life, size, seed); pool.a.aColor.setXYZ(i, c.r, c.g, c.b);
    pool.ends[i] = start + life;
    if (i < pool.lo) pool.lo = i; if (i > pool.hi) pool.hi = i;
  }
  // upload only the slots written this frame
  function flush(pool) {
    if (pool.hi < 0) return;
    const lo = pool.wrapped ? 0 : pool.lo, hi = pool.wrapped ? pool.size - 1 : pool.hi;
    for (const k in pool.a) { const at = pool.a[k]; at.updateRange.offset = lo * at.itemSize; at.updateRange.count = (hi - lo + 1) * at.itemSize; at.needsUpdate = true; }
    pool.lo = Infinity; pool.hi = -1; pool.wrapped = false;
  }
  function live(pool) { let n = 0; for (let i = 0; i < pool.size; i++) if (pool.ends[i] > now) n++; return n; }

  // ---------------------------------------------------------------- PAID stamp texture
  function stampTexture() {
    const c = document.createElement('canvas'); c.width = 256; c.height = 128;
    const g = c.getContext('2d');
    g.strokeStyle = g.fillStyle = '#fff'; g.lineWidth = 10;
    g.strokeRect(12, 12, 232, 104);
    g.font = '64px Silkscreen, monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('PAID', 128, 68);
    // rub out a few specks so it reads as ink, not a sticker
    g.globalCompositeOperation = 'destination-out';
    let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 90; i++) { g.beginPath(); g.arc(r() * 256, r() * 128, 1 + r() * 3.5, 0, 6.3); g.fill(); }
    const t = new T.CanvasTexture(c); t.anisotropy = 4; return t;
  }

  // ---------------------------------------------------------------- sound (made on the fly, no files)
  let ac = null, noise = null, lastPoof = 0, lastSob = 0, lastStamp = 0;
  function audioInit() {
    if (ac || !state.sound) return;
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ac = new AC();
    noise = ac.createBuffer(1, ac.sampleRate * 0.4, ac.sampleRate);
    const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  function env(g, t, a, peak, dur) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); }
  function sfx(kind, count) {
    if (!ac || !state.sound || ac.state !== 'running') return;
    const t = ac.currentTime, vol = Math.min(0.5, 0.18 + 0.03 * (count || 1));
    if (kind === 'poof' && t - lastPoof > 0.07) {          // paper burst: a short bright noise "fwump"
      lastPoof = t;
      const s = ac.createBufferSource(); s.buffer = noise; s.playbackRate.value = 0.8 + Math.random() * 0.4;
      const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.setValueAtTime(2600, t); f.frequency.exponentialRampToValueAtTime(700, t + 0.16); f.Q.value = 0.9;
      const g = ac.createGain(); env(g, t, 0.005, vol, 0.2);
      s.connect(f).connect(g).connect(ac.destination); s.start(t); s.stop(t + 0.22);
    }
    if (kind === 'squish' && t - lastStamp > 0.08) {       // stamp: a low thunk
      lastStamp = t;
      const o = ac.createOscillator(); o.type = 'square'; o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(55, t + 0.09);
      const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 600;
      const g = ac.createGain(); env(g, t, 0.004, vol * 0.8, 0.12);
      o.connect(f).connect(g).connect(ac.destination); o.start(t); o.stop(t + 0.14);
    }
    if (kind === 'sob' && t - lastSob > 0.25) {            // tears: a sad little falling "waah"
      lastSob = t;
      const o = ac.createOscillator(); o.type = 'triangle';
      const base = 520 + Math.random() * 120;
      o.frequency.setValueAtTime(base, t); o.frequency.linearRampToValueAtTime(base * 1.08, t + 0.08); o.frequency.exponentialRampToValueAtTime(base * 0.55, t + 0.42);
      const lfo = ac.createOscillator(), lg = ac.createGain(); lfo.frequency.value = 11; lg.gain.value = 18; lfo.connect(lg).connect(o.frequency);
      const g = ac.createGain(); env(g, t, 0.03, vol * 0.5, 0.45);
      o.connect(g).connect(ac.destination); o.start(t); lfo.start(t); o.stop(t + 0.47); lfo.stop(t + 0.47);
    }
  }

  // ---------------------------------------------------------------- scene
  let pools;
  function build(billSrc) {
    renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.outputEncoding = T.sRGBEncoding;
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
    stage.appendChild(renderer.domElement);
    scene = new T.Scene(); scene.background = new T.Color(P.navy);
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 1, 80);

    // Soft Clean 3D light: warm sun from above, cool bounce from the floor, one 2048 shadow map
    scene.add(new T.AmbientLight(0xffffff, 0.22));
    scene.add(new T.HemisphereLight(col(P.paper), col(P.slateLight), 0.52));
    sun = new T.DirectionalLight(0xfff4e0, 0.85);
    sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03;
    Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 50 });
    scene.add(sun, sun.target);

    // floor: carpet tiles with faint seams so you can feel movement, on a slab with a lighter lip
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d'); g.fillStyle = '#' + P.carpet.toString(16).padStart(6, '0'); g.fillRect(0, 0, 128, 128);
    g.fillStyle = 'rgba(255,240,207,0.07)'; g.fillRect(0, 0, 128, 3); g.fillRect(0, 0, 3, 128);
    const tex = new T.CanvasTexture(c); tex.encoding = T.sRGBEncoding; tex.wrapS = tex.wrapT = T.RepeatWrapping; tex.repeat.set(ARENA, ARENA); tex.anisotropy = 4;
    const floor = new T.Mesh(new T.PlaneGeometry(ARENA * 2, ARENA * 2).rotateX(-Math.PI / 2), new T.MeshToonMaterial({ map: tex, gradientMap: toonSteps }));
    floor.receiveShadow = true; scene.add(floor);
    const slab = new T.Mesh(new T.BoxGeometry(ARENA * 2 + 0.3, 0.4, ARENA * 2 + 0.3), toon(P.slabEdge)); slab.position.y = -0.201; scene.add(slab);

    // stand-in hero: slate body, cream head, coffee-orange mug, with inverted-hull outlines
    heroGroup = new T.Group();
    const outline = new T.MeshBasicMaterial({ color: col(P.navy), side: T.BackSide });
    const part = (geo, c, x, y, z) => {
      const m = new T.Mesh(geo, toon(c)); m.position.set(x, y, z); m.castShadow = true; heroGroup.add(m);
      const o = new T.Mesh(geo, outline); o.position.copy(m.position); o.scale.setScalar(1.08); heroGroup.add(o); return m;
    };
    part(new T.CylinderGeometry(0.28, 0.32, 1.05, 12), P.teal, 0, 0.55, 0);
    part(new T.SphereGeometry(0.27, 14, 10), P.cream, 0, 1.38, 0);
    part(new T.CylinderGeometry(0.11, 0.1, 0.22, 10), P.coffee, 0.36, 0.86, 0.12);
    scene.add(heroGroup);

    // coffee splash ring on the floor
    ringMesh = new T.Mesh(new T.RingGeometry(0.86, 1, 48).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: col(P.coffee), transparent: true, opacity: 0, depthWrite: false }));
    ringMesh.position.y = 0.02; scene.add(ringMesh);

    // Swarm Bill: one shape, all Bills in one draw, walk done in the vertex shader (ChatGPT's BillSwarmMotion)
    let mesh = null; billSrc.traverse(o => { if (o.isMesh && !mesh) mesh = o; });
    const geo = mesh.geometry.clone();
    const phase = new Float32Array(MAX_BILLS); for (let i = 0; i < MAX_BILLS; i++) phase[i] = Math.random();
    geo.setAttribute('aBillPhase', new T.InstancedBufferAttribute(phase, 1));
    const u = { time: swarmTime, mode: swarmMode };
    billMesh = new T.InstancedMesh(geo, BillSwarmMotion.makeMaterial(T, new T.MeshToonMaterial({ vertexColors: true, side: T.DoubleSide, gradientMap: toonSteps }), u), MAX_BILLS);
    billMesh.customDepthMaterial = BillSwarmMotion.makeMaterial(T, new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }), u);
    const white = new T.Color(1, 1, 1); for (let i = 0; i < MAX_BILLS; i++) billMesh.setColorAt(i, white);
    billMesh.instanceColor.setUsage(T.DynamicDrawUsage);
    const box = new T.Box3().setFromBufferAttribute(geo.attributes.position); swarmScale = BILL_H / (box.max.y - box.min.y);
    billMesh.castShadow = true; billMesh.frustumCulled = false; billMesh.count = 0; scene.add(billMesh);

    // soft blob under each Bill so the crowd sits on the carpet
    blobMesh = new T.InstancedMesh(new T.CircleGeometry(0.3, 16).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: col(P.navy), transparent: true, opacity: 0.35, depthWrite: false }), MAX_BILLS);
    blobMesh.frustumCulled = false; blobMesh.count = 0; blobMesh.renderOrder = 0; scene.add(blobMesh);

    // the four pools
    const scrap = new T.PlaneGeometry(1, 0.72);
    const drop = new T.IcosahedronGeometry(1, 0);
    pools = {
      paper: makePool(scrap, 4096, 0),
      tears: makePool(drop, 2048, 1),
      puff: makePool(new T.IcosahedronGeometry(1, 1), 2048, 2),
      stamp: makePool(new T.PlaneGeometry(1.1, 0.55 * 2), 512, 3, { map: stampTexture() }),
    };
    pools.stamp.mesh.material.uniforms.uMap.value.needsUpdate = true;
  }

  // ---------------------------------------------------------------- defeats
  const C = { paper: col(P.paper), cream: col(P.cream), sage: col(P.sage), slateLight: col(P.slateLight), russet: col(P.russet), water: col(P.water), stampInk: col(0xb0513c) };
  const rnd = (a, b) => a + Math.random() * (b - a);
  // how long each style keeps the Bill on screen before he's gone (flinch + flatten, or the cry)
  const HOLD = { pop: 0, poof: 0.14, splat: 0.16, tears: 0.6 };

  function defeat(b, style) {
    if (b.dying) return;
    defeats++;
    if (style === 'mix') style = Math.random() < 0.25 ? 'tears' : 'mixpaid';
    b.dying = true; b.style = style; b.t = 0;
    b.hold = style === 'mixpaid' ? 0.16 : HOLD[style];
    if (style === 'tears') {
      // two streams from the eyes, scheduled into the future (the shader wakes each drop at its start time)
      const fx = Math.sin(b.face), fz = Math.cos(b.face), sx = fz, sz = -fx, eyeY = BILL_H * 0.72;
      for (let side = -1; side <= 1; side += 2) for (let k = 0; k < 7; k++) {
        const v = rnd(1.0, 1.7);
        emit(pools.tears, b.x + sx * side * 0.12 + fx * 0.14, eyeY, b.z + sz * side * 0.12 + fz * 0.14,
          sx * side * v + fx * 0.3, rnd(1.4, 2.2), sz * side * v + fz * 0.3, now + k * 0.07, 1.3, rnd(0.028, 0.04), Math.random(), C.water);
      }
      sfx('sob');
    }
  }
  function finish(b) {
    const s = b.style;
    if (s === 'pop') { burstPuff(b, 4, 0.12, 0.6); return; }
    if (s === 'poof' || s === 'mixpaid' || s === 'tears') { burstPaper(b, s === 'tears' ? 8 : 12); burstPuff(b, s === 'tears' ? 8 : 6, 0.13, 1.0); sfx('poof'); }
    if (s === 'splat' || s === 'mixpaid') {
      emit(pools.stamp, b.x, 0, b.z, 0, 0, 0, now, 9, 1, Math.random(), C.stampInk);
      if (s === 'splat') burstPaper(b, 5, 0.5);
      sfx('squish');
    }
  }
  function burstPaper(b, n, power) {
    power = power || 1;
    for (let k = 0; k < n; k++) {
      const a = Math.random() * 6.283, sp = rnd(1.2, 3.4) * power;
      emit(pools.paper, b.x, rnd(0.25, 0.6), b.z, Math.cos(a) * sp, rnd(1.5, 3.2) * power, Math.sin(a) * sp, now, rnd(1.6, 2.4), rnd(0.09, 0.15), Math.random(),
        Math.random() < 0.8 ? C.paper : C.cream);
    }
  }
  function burstPuff(b, n, size, power) {
    for (let k = 0; k < n; k++) {
      const a = k / n * 6.283 + Math.random() * 0.5, sp = rnd(1.4, 2.2) * power;
      emit(pools.puff, b.x, rnd(0.15, 0.45), b.z, Math.cos(a) * sp, rnd(0.2, 0.8), Math.sin(a) * sp, now, rnd(0.35, 0.5), size * rnd(0.8, 1.3), Math.random(),
        Math.random() < 0.8 ? C.paper : C.cream);
    }
  }

  // ---------------------------------------------------------------- swarm sim
  function spawnOne() {
    // just off screen around the hero, inside the arena
    const a = Math.random() * 6.283, r = rnd(12, 14);
    let x = hero.x + Math.cos(a) * r, z = hero.z + Math.sin(a) * r;
    x = Math.max(-ARENA + 0.4, Math.min(ARENA - 0.4, x)); z = Math.max(-ARENA + 0.4, Math.min(ARENA - 0.4, z));
    bills.push({ x, z, kx: 0, kz: 0, face: 0, dying: false, t: 0, hold: 0, style: '' });
  }
  const GRID = 0.7, grid = new Map();
  function step(dt) {
    // hero: keys or drag, else a slow figure eight so the swarm trails behind him
    const [ix, iz] = input();
    if (ix || iz) { hero.lastInput = now; const l = Math.hypot(ix, iz); hero.x += ix / l * HERO_SPEED * dt; hero.z += iz / l * HERO_SPEED * dt; hero.face = Math.atan2(ix, iz); }
    else if (now - hero.lastInput > 2.5) {
      hero.wander += dt * 0.32;
      const tx = Math.sin(hero.wander) * 5.5, tz = Math.sin(hero.wander * 2) * 3.2, dx = tx - hero.x, dz = tz - hero.z, l = Math.hypot(dx, dz);
      if (l > 0.05) { const sp = Math.min(HERO_SPEED * 0.55, l * 3); hero.x += dx / l * sp * dt; hero.z += dz / l * sp * dt; hero.face = Math.atan2(dx, dz); }
    }
    hero.x = Math.max(-ARENA + 1, Math.min(ARENA - 1, hero.x)); hero.z = Math.max(-ARENA + 1, Math.min(ARENA - 1, hero.z));

    // keep the crowd at the chosen size
    let alive = 0; for (const b of bills) if (!b.dying) alive++;
    for (let k = 0; alive < state.target && k < 12; k++, alive++) spawnOne();
    while (alive > state.target) { const i = bills.findIndex(b => !b.dying); bills.splice(i, 1); alive--; }

    // neighbours push apart (grid so it stays cheap at 300)
    grid.clear();
    for (const b of bills) { if (b.dying) continue; const k = Math.floor(b.x / GRID) * 1000 + Math.floor(b.z / GRID); (grid.get(k) || grid.set(k, []).get(k)).push(b); }
    for (let i = bills.length - 1; i >= 0; i--) {
      const b = bills[i];
      if (b.dying) { b.t += dt; if (b.t >= b.hold) { finish(b); bills[i] = bills[bills.length - 1]; bills.pop(); } continue; }
      let dx = hero.x - b.x, dz = hero.z - b.z; const d = Math.hypot(dx, dz) || 1;
      let mx = d > 0.55 ? dx / d * BILL_SPEED : 0, mz = d > 0.55 ? dz / d * BILL_SPEED : 0;
      const gx = Math.floor(b.x / GRID), gz = Math.floor(b.z / GRID);
      for (let ox = -1; ox <= 1; ox++) for (let oz = -1; oz <= 1; oz++) {
        const cell = grid.get((gx + ox) * 1000 + gz + oz); if (!cell) continue;
        for (const o of cell) { if (o === b) continue; const ex = b.x - o.x, ez = b.z - o.z, e2 = ex * ex + ez * ez; if (e2 < 0.36 && e2 > 1e-6) { const e = Math.sqrt(e2), f = (0.6 - e) * 3; mx += ex / e * f; mz += ez / e * f; } }
      }
      b.x += (mx + b.kx) * dt; b.z += (mz + b.kz) * dt;
      b.kx *= Math.exp(-6 * dt); b.kz *= Math.exp(-6 * dt);
      // turn toward the hero, with a turn limit so packed Bills don't spin
      const want = Math.atan2(dx, dz); let df = want - b.face; df = Math.atan2(Math.sin(df), Math.cos(df));
      b.face += Math.max(-6 * dt, Math.min(6 * dt, df));
    }

    // coffee splash: every second, everything close goes down, the next ring gets shoved back
    splashClock += dt;
    if (splashClock >= SPLASH_EVERY) { splashClock = 0; splash(SPLASH_R); }
  }
  function splash(r, all) {
    ringAge = 0; ringMesh.userData.r = r;
    let n = 0;
    for (const b of bills) {
      if (b.dying) continue;
      const dx = b.x - hero.x, dz = b.z - hero.z, d = Math.hypot(dx, dz) || 1;
      if (all || d < r) { defeat(b, state.style); n++; }
      else if (d < r + 1.6) { b.kx += dx / d * 4; b.kz += dz / d * 4; }
    }
    return n;
  }
  function shred() {
    shake = 0.25;
    // everything on screen goes, with a tiny ripple outward so it reads as a wave
    for (const b of bills) {
      if (b.dying) continue;
      const d = Math.hypot(b.x - hero.x, b.z - hero.z);
      if (d < 9) { defeat(b, state.style); b.hold += d * 0.03; }
    }
    ringAge = 0; ringMesh.userData.r = 9;
  }

  // ---------------------------------------------------------------- drawing
  const dummy = new T.Object3D(), tint = new T.Color(), white = new T.Color(1, 1, 1), hit = new T.Color(1, 0.55, 0.48);
  function draw(dt) {
    heroGroup.position.set(hero.x, 0, hero.z); heroGroup.rotation.y = hero.face;
    for (let i = 0; i < bills.length; i++) {
      const b = bills[i];
      let sx = 1, sy = 1, wob = 0;
      tint.copy(white);
      if (b.dying) {
        const t = b.t, s = b.style;
        tint.copy(hit);
        if (s === 'tears') { wob = Math.sin(t * 40) * 0.08; sy = 1 - 0.25 * Math.min(1, t / b.hold); sx = 1 + 0.08 * Math.sin(t * 25); if (t > b.hold - 0.12) { const q = (t - (b.hold - 0.12)) / 0.12; sy *= 1 - q * 0.85; sx *= 1 + q * 0.5; } }
        else if (s !== 'pop') {
          // flinch up for a beat, then pancake
          const q = Math.min(1, t / Math.max(0.01, b.hold));
          if (q < 0.35) { sy = 1 + 0.25 * (q / 0.35); sx = 1 - 0.1 * (q / 0.35); }
          else { const k = (q - 0.35) / 0.65; sy = 1.25 - 1.12 * k; sx = 0.9 + 0.75 * k; }
        }
      }
      dummy.position.set(b.x, 0, b.z); dummy.rotation.set(0, b.face + wob, 0);
      dummy.scale.set(swarmScale * sx, swarmScale * sy, swarmScale * sx); dummy.updateMatrix();
      billMesh.setMatrixAt(i, dummy.matrix); billMesh.setColorAt(i, tint);
      dummy.rotation.set(0, 0, 0); dummy.position.y = 0.008; dummy.scale.set(sx, 1, sx); dummy.updateMatrix(); blobMesh.setMatrixAt(i, dummy.matrix);
    }
    billMesh.count = blobMesh.count = bills.length;
    billMesh.instanceMatrix.needsUpdate = true; billMesh.instanceColor.needsUpdate = true; blobMesh.instanceMatrix.needsUpdate = true;

    // splash ring grows and fades over 0.3 s
    ringAge += dt;
    const rq = Math.min(1, ringAge / 0.3), rr = (ringMesh.userData.r || SPLASH_R) * (0.3 + 0.7 * Math.sqrt(rq));
    ringMesh.position.set(hero.x, 0.02, hero.z); ringMesh.scale.set(rr, 1, rr); ringMesh.material.opacity = 0.85 * (1 - rq);
    ringMesh.visible = rq < 1;

    for (const k in pools) flush(pools[k]);
    aim(dt);
    renderer.render(scene, camera);
  }
  // iso camera: 45 degrees round, 35 down, follows the hero, small shake on Shred
  const cam = { x: 0, z: 0 };
  function aim(dt) {
    cam.x += (hero.x - cam.x) * Math.min(1, dt * 4); cam.z += (hero.z - cam.z) * Math.min(1, dt * 4);
    shake = Math.max(0, shake - dt);
    const j = shake > 0 ? shake * 0.5 : 0, jx = (Math.random() - 0.5) * j, jz = (Math.random() - 0.5) * j;
    const el = 35 * Math.PI / 180, yaw = Math.PI / 4, D = 30;
    camera.position.set(cam.x + jx + D * Math.cos(el) * Math.sin(yaw), D * Math.sin(el), cam.z + jz + D * Math.cos(el) * Math.cos(yaw));
    camera.lookAt(cam.x + jx, 0, cam.z + jz);
    sun.position.set(cam.x - 8, 20, cam.z - 11); sun.target.position.set(cam.x, 0, cam.z);
  }
  let lastW = 0, lastH = 0;
  function resize() {
    const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    if (w * dpr !== lastW || h * dpr !== lastH) { lastW = w * dpr; lastH = h * dpr; renderer.setPixelRatio(dpr); renderer.setSize(w, h); }
    // show about 15 m across on a laptop, about 8 m on a phone held upright
    const across = w < 600 ? 8.5 : 15, half = across / 2, halfH = half * h / w;
    Object.assign(camera, { left: -half, right: half, top: halfH, bottom: -halfH }); camera.updateProjectionMatrix();
  }

  // ---------------------------------------------------------------- input
  const keys = new Set(); let drag = null;
  addEventListener('keydown', e => { if (/^(Arrow|Key[WASD])/.test(e.code) && document.activeElement === stage) { keys.add(e.code); e.preventDefault(); } audioInit(); });
  addEventListener('keyup', e => keys.delete(e.code));
  stage.addEventListener('pointerdown', e => { audioInit(); drag = { x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY }; stage.setPointerCapture(e.pointerId); stage.focus(); });
  stage.addEventListener('pointermove', e => { if (drag) { drag.x = e.clientX; drag.y = e.clientY; } });
  const endDrag = () => { drag = null; }; stage.addEventListener('pointerup', endDrag); stage.addEventListener('pointercancel', endDrag);
  function input() {
    let sx = 0, sy = 0;
    if (keys.has('ArrowLeft') || keys.has('KeyA')) sx -= 1; if (keys.has('ArrowRight') || keys.has('KeyD')) sx += 1;
    if (keys.has('ArrowUp') || keys.has('KeyW')) sy -= 1; if (keys.has('ArrowDown') || keys.has('KeyS')) sy += 1;
    if (drag) { const dx = drag.x - drag.x0, dy = drag.y - drag.y0; if (Math.hypot(dx, dy) > 12) { sx = dx; sy = dy; } }
    if (!sx && !sy) return [0, 0];
    // screen directions to the iso floor (camera turned 45 degrees)
    const c = Math.SQRT1_2; return [(sx + sy) * c, (sy - sx) * c];
  }
  // mouse users can tap the floor too; buttons wake the audio on phones
  document.querySelectorAll('button').forEach(b => b.addEventListener('click', audioInit));

  // ---------------------------------------------------------------- controls
  function pressed(sel, attr, val) { document.querySelectorAll(sel).forEach(b => b.setAttribute('aria-pressed', String(b.dataset[attr] === String(val)))); }
  document.querySelectorAll('[data-style]').forEach(b => b.addEventListener('click', () => { state.style = b.dataset.style; pressed('[data-style]', 'style', state.style); }));
  document.querySelectorAll('[data-n]').forEach(b => b.addEventListener('click', () => { state.target = +b.dataset.n; pressed('[data-n]', 'n', state.target); }));
  $('#shred-btn').addEventListener('click', () => shred());
  function syncSlow() { const b = $('#slow-btn'); b.setAttribute('aria-pressed', String(state.slow)); }
  $('#slow-btn').addEventListener('click', () => { state.slow = !state.slow; syncSlow(); });
  $('#sound-btn').addEventListener('click', e => {
    state.sound = !state.sound; e.currentTarget.setAttribute('aria-pressed', String(state.sound)); e.currentTarget.textContent = state.sound ? 'Sound on' : 'Sound off';
    if (state.sound) { audioInit(); if (ac && ac.state !== 'running') ac.resume(); }
  });

  // ---------------------------------------------------------------- meter + run test
  const frames = [];
  let liveCount = 0, liveClock = 0;
  function meterText() {
    const recent = frames.filter(f => f.t > wall - 2);
    if (!recent.length) return;
    const avg = recent.reduce((a, f) => a + f.dt, 0) / recent.length, fps = 1 / avg, worst = Math.max(...recent.map(f => f.dt)) * 1000;
    const cls = fps >= 55 ? 'ok' : fps >= 45 ? 'warn' : 'bad', wcls = worst <= 25 ? 'ok' : worst <= 33 ? 'warn' : 'bad';
    meter.innerHTML = `<b class="${cls}">${fps.toFixed(0)} fps</b> · worst <span class="${wcls}">${worst.toFixed(0)} ms</span><br>` +
      `${bills.length} Bills · ${liveCount} pieces flying<br>${renderer.info.render.calls} draw calls · ${defeats} defeats`;
  }
  $('#run-btn').addEventListener('click', async () => {
    if (state.running) return;
    state.running = true; const btn = $('#run-btn'); btn.disabled = true;
    const keep = { style: state.style, target: state.target };
    state.slow = false; syncSlow();
    state.style = 'mix'; state.target = 300; pressed('[data-style]', 'style', 'mix'); pressed('[data-n]', 'n', 300);
    await new Promise(r => setTimeout(r, 2500));           // let the crowd fill in first
    const t0 = wall, d0 = defeats, log = []; let calls = 0, nextShred = wall + 5;
    await new Promise(r => {
      const tick = () => {
        if (wall - t0 >= 20) return r();
        btn.textContent = `Testing… ${Math.ceil(20 - (wall - t0))} s`;
        if (wall >= nextShred) { shred(); nextShred += 5; }
        calls = Math.max(calls, renderer.info.render.calls);
        requestAnimationFrame(tick);
      };
      tick();
    });
    const run = frames.filter(f => f.t >= t0);
    for (const f of run) log.push(f.dt);
    const avg = log.reduce((a, b) => a + b, 0) / log.length, worst = Math.max(...log) * 1000, hitches = log.filter(x => x > 0.025).length;
    $('#res tbody').innerHTML = `<tr><td>${(1 / avg).toFixed(0)} fps</td><td>${worst.toFixed(0)} ms</td><td>${hitches}</td><td>${defeats - d0}</td><td>${calls}</td></tr>`;
    $('#device').textContent = `${navigator.userAgent.replace(/\s*\(KHTML.*$/, '')} · screen ${screen.width}×${screen.height} @${devicePixelRatio}x`;
    state.style = keep.style; state.target = keep.target; pressed('[data-style]', 'style', keep.style); pressed('[data-n]', 'n', keep.target);
    btn.textContent = 'Run test'; btn.disabled = false; state.running = false;
  });

  // ---------------------------------------------------------------- start
  let last = 0, wall = 0;
  function frame(ms) {
    const t = ms / 1000, dt = last ? Math.min(0.1, t - last) : 1 / 60; last = t;
    // the meter measures real frames; Slow motion only slows the game clock
    const g = Math.min(dt, 0.05) * (state.slow ? 0.25 : 1);
    wall += dt; now += g; uTime.value = now; swarmTime.value += g;
    frames.push({ t: wall, dt }); while (frames.length && frames[0].t < wall - 30) frames.shift();
    step(g); draw(g);
    liveClock += dt; if (liveClock > 0.25) { liveClock = 0; liveCount = live(pools.paper) + live(pools.tears) + live(pools.puff) + live(pools.stamp); meterText(); }
    requestAnimationFrame(frame);
  }
  meter.textContent = 'Loading Swarm Bill…';
  const fontReady = document.fonts && document.fonts.load ? document.fonts.load('64px Silkscreen').catch(() => {}) : Promise.resolve();
  Promise.all([new Promise((ok, fail) => new T.GLTFLoader().load('../stress-3d/models/bill-swarm.glb', ok, undefined, fail)), fontReady]).then(([gltf]) => {
    build(gltf.scene);
    resize(); addEventListener('resize', resize);
    // warm up: draw one frame with every pool awake so no shader compiles mid-play
    for (let i = 0; i < 40; i++) spawnOne();
    bills.slice(0, 4).forEach((b, i) => defeat(b, ['poof', 'splat', 'tears', 'pop'][i]));
    renderer.compile(scene, camera); draw(0);
    requestAnimationFrame(frame);
  }).catch(e => { meter.textContent = 'Could not load Swarm Bill: ' + e.message; console.error(e); });
})();
