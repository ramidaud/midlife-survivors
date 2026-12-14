// Bill's mix from dev/defeats. Keep four draws, size the rings for a single coffee stream.
window.createDefeats = function({scene, P, col}) {
  const T = THREE, BILL_H = OFFICE.body.bill, mix = OFFICE.mix;
  const uTime = {value:0};
  let now = 0;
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
      R = rotY(-0.785 + (seed - 0.5) * 0.6) * rotX(-1.5708);   // tilted a little, reads upright on screen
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
    if (ac) return;
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ac = new AC();
    noise = ac.createBuffer(1, ac.sampleRate * 0.4, ac.sampleRate);
    const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  function env(g, t, a, peak, dur) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); }
  function sfx(kind, count) {
    if (!ac || ac.state !== 'running') return;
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

    // the four pools
    const scrap = new T.PlaneGeometry(1, 0.72);
    const drop = new T.IcosahedronGeometry(1, 0);
    const pools = {
      paper: makePool(scrap, 256, 0),
      tears: makePool(drop, 192, 1),
      puff: makePool(new T.IcosahedronGeometry(1, 1), 64, 2),
      stamp: makePool(new T.PlaneGeometry(1.1, 0.55 * 2), 64, 3, { map: stampTexture() }),
    };
    pools.stamp.mesh.material.uniforms.uMap.value.needsUpdate = true;
  // ---------------------------------------------------------------- defeats
  const C = { paper: col(P.paper), cream: col(P.cream), sage: col(P.sage), slateLight: col(P.slateLight), russet: col(P.russet), water: col(P.water), stampInk: col(0xb0513c) };
  const rnd = (a, b) => a + Math.random() * (b - a);

  function defeat(b) {
    const style = Math.random() < mix.cry ? 'tears' : 'mixpaid';
    b.dying = true; b.style = style; b.t = 0;
    b.hold = style === 'mixpaid' ? mix.flatten : mix.tears;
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

    const crying = s === 'tears';
    burstPaper(b, crying ? 8 : 12);
    burstPuff(b, crying ? 8 : 6, .13, 1);
    sfx('poof');
    if (!crying) {
      emit(pools.stamp, b.x, 0, b.z, 0, 0, 0, now, 9, 1, Math.random(), C.stampInk);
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


  return {audioInit, defeat, finish, tick(dt) {
    uTime.value = now += dt;
    for (const k in pools) flush(pools[k]);
  }};
};
