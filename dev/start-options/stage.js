// Shared 3D stage for the start page options. Same Clean 3D look as dev/title-3d (three toon steps, ink outlines,
// one spotlight), with three things the options need: camera "shots" that blend, a crowd you can grow from 6 to 48,
// and the Punch In swoop into the game's iso view. Models and helpers are read from ../title-3d/.
window.createStartStage = function (host) {
  const T = THREE, LIB = '../title-3d/';
  const P = { navy: 0x171c35, bg: 0x10142a, slate: 0x303750, slateLight: 0x526078, carpet: 0x456070, teal: 0x3e7775,
    sage: 0x83a89a, oak: 0xa88b70, cream: 0xf2d7a1, paper: 0xfff0cf, accent: 0xef9347 };
  const col = h => new T.Color(h);
  const steps = (() => { const t = new T.DataTexture(new Uint8Array([108,108,108,255,192,192,192,255,255,255,255,255]), 3, 1, T.RGBAFormat);
    t.minFilter = t.magFilter = T.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true; return t; })();
  const toon = (o = {}) => new T.MeshToonMaterial(Object.assign({ gradientMap: steps }, o));
  const inks = {};
  function outline(mesh, w = 0.012) {
    const key = w.toFixed(4);
    if (!inks[key]) {
      inks[key] = new T.MeshBasicMaterial({ color: P.navy, side: T.BackSide });
      inks[key].customProgramCacheKey = () => 'ink' + key;
      inks[key].onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed += normal * ' + key + ';'); };
    }
    const o = new T.Mesh(mesh.geometry, inks[key]); o.userData.ink = true; mesh.add(o);
  }

  const phone = Math.min(innerWidth, innerHeight) < 600;
  const renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, phone ? 2 : 1.5));
  renderer.outputEncoding = T.sRGBEncoding;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
  host.appendChild(renderer.domElement);

  const scene = new T.Scene();
  scene.background = col(P.bg);
  scene.fog = new T.Fog(P.bg, 10, 24);
  const camera = new T.PerspectiveCamera(26, 1, 0.1, 80);

  scene.add(new T.HemisphereLight(col(P.paper), col(P.slateLight), 0.42));
  scene.add(new T.AmbientLight(0xffffff, 0.1));
  const sun = new T.DirectionalLight(0xfff4e0, 0.35); sun.position.set(-4, 9, 5); scene.add(sun);
  const spot = new T.SpotLight(0xfff0cf, 1.0, 18, 0.36, 0.6, 1);
  spot.position.set(1.2, 7.5, 4.2); spot.castShadow = true;
  spot.shadow.mapSize.set(phone ? 1024 : 2048, phone ? 1024 : 2048);
  spot.shadow.bias = -0.0004; spot.shadow.normalBias = 0.02; spot.shadow.camera.near = 3; spot.shadow.camera.far = 16;
  scene.add(spot, spot.target);
  const rim = new T.DirectionalLight(col(P.sage), 0.55); rim.position.set(2, 3, -6); scene.add(rim);
  const glow = new T.PointLight(col(P.accent), 0.9, 4, 2); glow.position.set(-1.9, 1.3, -1.45); scene.add(glow);

  const floor = new T.Mesh(new T.PlaneGeometry(60, 60), toon({ color: col(P.carpet) }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const rug = new T.Mesh(new T.CircleGeometry(1.35, 48), toon({ color: col(P.teal) }));
  rug.rotation.x = -Math.PI / 2; rug.position.y = 0.006; rug.receiveShadow = true;
  const rugEdge = new T.Mesh(new T.RingGeometry(1.35, 1.43, 48), toon({ color: col(P.cream) }));
  rugEdge.rotation.x = -Math.PI / 2; rugEdge.position.y = 0.007; scene.add(rug, rugEdge);
  const wall = new T.Mesh(new T.BoxGeometry(12, 2.6, 0.22), toon({ color: col(P.slate) }));
  wall.position.set(0, 1.3, -3.6); wall.receiveShadow = true; outline(wall, 0.02);
  const trim = new T.Mesh(new T.BoxGeometry(12.04, 0.12, 0.26), toon({ color: col(P.slateLight) })); trim.position.set(0, 2.62, -3.6);
  scene.add(wall, trim);

  // Clock at 4:59. The page can drive the hands (the Time Clock option ties them to the real minute hand).
  const clockC = document.createElement('canvas'); clockC.width = clockC.height = 256;
  const cg = clockC.getContext('2d');
  cg.fillStyle = '#171C35'; cg.beginPath(); cg.arc(128, 128, 126, 0, 7); cg.fill();
  cg.fillStyle = '#FFF0CF'; cg.beginPath(); cg.arc(128, 128, 112, 0, 7); cg.fill();
  cg.fillStyle = '#303750';
  for (let i = 0; i < 12; i++) { cg.save(); cg.translate(128, 128); cg.rotate(i * Math.PI / 6); cg.fillRect(-4, -104, 8, i % 3 ? 14 : 24); cg.restore(); }
  const clockTex = new T.CanvasTexture(clockC); clockTex.encoding = T.sRGBEncoding;
  const clock = new T.Mesh(new T.CircleGeometry(0.42, 40), toon({ map: clockTex })); clock.position.set(1.45, 1.72, -3.48);
  const hand = (len, w, c) => { const g = new T.BoxGeometry(w, len, 0.02); g.translate(0, len / 2, 0); const m = new T.Mesh(g, toon({ color: col(c) })); m.position.copy(clock.position).z += 0.02; scene.add(m); return m; };
  const hourHand = hand(0.22, 0.045, P.navy), minHand = hand(0.33, 0.03, P.navy);
  hourHand.rotation.z = -(4 + 59 / 60) / 12 * Math.PI * 2;
  scene.add(clock);

  const signC = document.createElement('canvas'); signC.width = 512; signC.height = 128;
  const sg = signC.getContext('2d');
  const paintSign = () => { sg.fillStyle = '#3E7775'; sg.fillRect(0, 0, 512, 128); sg.fillStyle = '#FFF0CF'; sg.font = '44px Silkscreen, monospace'; sg.textAlign = 'center'; sg.textBaseline = 'middle'; sg.fillText('FLOOR 4 · OPS', 256, 66); };
  paintSign();
  const signTex = new T.CanvasTexture(signC); signTex.encoding = T.sRGBEncoding;
  const sign = new T.Mesh(new T.PlaneGeometry(1.6, 0.4), toon({ map: signTex })); sign.position.set(-1.5, 1.95, -3.48); scene.add(sign);

  const loader = new T.GLTFLoader();
  const load = url => loader.loadAsync(LIB + url);
  function toonize(root, inked = true) {
    const list = []; root.traverse(o => { if (o.isMesh) list.push(o); });
    for (const m of list) {
      const s = m.material;
      m.material = toon({ color: s.color ? s.color.clone() : col(0xffffff), map: s.map || null, vertexColors: !!m.geometry.attributes.color, side: T.DoubleSide });
      m.castShadow = true; m.receiveShadow = true; if (inked) outline(m, 0.01);
    }
    return root;
  }
  const heightOf = o => { o.updateMatrixWorld(true); const b = new T.Box3().setFromObject(o); return b.max.y - b.min.y; };
  const fitHeight = (o, h) => { o.scale.multiplyScalar(h / heightOf(o)); const b = new T.Box3().setFromObject(o); o.position.y -= b.min.y; return o; };

  let artie = null, mixer = null, actions = {}, carry = null, current = '';
  // The cast: 0 is Artie (real model), the rest are cardboard stand-ins until their 3D models exist.
  // In lineup mode everyone waits in a row behind the rug and the picked one steps forward onto it.
  const cast = [];
  let picked = 0, lineupOn = false;
  const LINE = [[-1.35, -1.9], [-0.45, -2.0], [0.45, -2.0], [1.35, -1.9]];
  function makeStandee(label) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 512;
    const g = c.getContext('2d');
    const paint = () => {
      g.clearRect(0, 0, 256, 512);
      g.fillStyle = '#A88B70'; g.beginPath(); if (g.roundRect) g.roundRect(8, 8, 240, 496, 18); else g.rect(8, 8, 240, 496); g.fill();
      g.fillStyle = '#303750'; g.beginPath(); g.arc(128, 120, 54, 0, 7); g.fill();
      g.beginPath(); g.moveTo(50, 430); g.quadraticCurveTo(52, 200, 128, 196); g.quadraticCurveTo(204, 200, 206, 430); g.fill();
      g.fillStyle = '#F2D7A1'; g.fillRect(30, 446, 196, 44);
      g.fillStyle = '#171C35'; g.font = '30px Silkscreen, monospace'; g.textAlign = 'center'; g.fillText(label, 128, 480);
    };
    paint();
    const tex = new T.CanvasTexture(c); tex.encoding = T.sRGBEncoding;
    const oak = toon({ color: col(P.oak) });
    const grp = new T.Group();
    const board = new T.Mesh(new T.BoxGeometry(0.9, 1.8, 0.03), [oak, oak, oak, oak, toon({ map: tex }), oak]);
    board.position.y = 0.92; board.castShadow = true; outline(board, 0.012);
    const leg = new T.Mesh(new T.BoxGeometry(0.06, 0.9, 0.5), oak);
    leg.position.set(0, 0.45, -0.25); leg.rotation.x = 0.35; leg.castShadow = true;
    grp.add(board); // no easel leg: from the front it poked through the board
    grp.scale.setScalar(0.82);
    grp.userData.repaint = () => { paint(); tex.needsUpdate = true; };
    return grp;
  }
  const villains = [];

  // Crowd spots: the first 18 match the title mockup, then rings further out, so a bigger crowd reads as "later in life".
  const spots = [[-2.25, -1.05], [2.35, -1.15], [0.6, -2.8], [-0.55, -3.0], [-2.5, -0.3], [2.6, -0.1], [-2.1, 1.0], [2.3, 1.2],
    [-3.4, -1.5], [3.4, -1.7], [-4.1, 0.4], [4.2, 0.5], [1.9, -2.5], [-3.0, -2.8], [3.0, -2.9], [-1.6, 1.8], [1.7, 1.9], [-4.6, -0.9]];
  for (let ring = 0; ring < 2; ring++) {
    const n = 15, r = 5.1 + ring * 1.3;
    for (let i = 0; i < n; i++) { const a = (i + ring * 0.5) / n * Math.PI * 2 + 0.2; const z = Math.sin(a) * r * 0.62 - 0.6; if (z < -3.3) continue; spots.push([Math.cos(a) * r, z]); }
  }
  // fill any gap left by the wall cut with spots in front
  for (let i = 0; spots.length < 48; i++) spots.push([(i % 2 ? 1 : -1) * (2.8 + (i % 5) * 0.55), 2.3 + (i % 3) * 0.6]);

  async function build() {
    const [gA, gBill, gSpam, gDonut, gDesk, gProps] = await Promise.all([
      load('models/artie-game.glb'), load('models/bill-swarm.glb'), load('models/spam-likely.glb'),
      load('models/late-night-donut.glb'), load('models/desk-459-light.glb'), load('models/office-props.glb'),
      document.fonts.load('44px Silkscreen').catch(() => {})]);
    paintSign(); signTex.needsUpdate = true;
    cast.forEach(m => m.stand && m.stand.userData.repaint());

    artie = gA.scene; applyArtieLook(artie);
    const body = artie.getObjectByName('Artie') || artie;
    artie.updateMatrixWorld(true);
    const bb = new T.Box3().setFromObject(body);
    artie.scale.setScalar(1.75 / (bb.max.y - bb.min.y));
    artie.traverse(o => { if (o.isMesh) o.castShadow = true; });
    scene.add(artie);
    carry = createArtieCarry(artie);
    mixer = new T.AnimationMixer(artie);
    for (const c of gA.animations) actions[c.name] = mixer.clipAction(c);
    if (actions['Level-up']) { actions['Level-up'].setLoop(T.LoopOnce, 1); actions['Level-up'].clampWhenFinished = false; }
    mixer.addEventListener('finished', () => play('Idle'));
    play('Idle');
    cast.push({ obj: artie, x: 0, z: 0, hop: 0 });
    ['COACH', 'GRAD', 'BEN'].forEach(label => { const st = makeStandee(label); scene.add(st); cast.push({ obj: st, x: 0, z: 0, hop: 0, stand: st }); });
    placeCast(true);

    const desk = toonize(gDesk.scene); desk.position.set(-1.95, 0, -2.05); desk.rotation.y = 0.5; scene.add(desk);
    const groups = {};
    gProps.scene.children.slice().forEach(m => { const key = m.name.replace(/_mat_.*$/, ''); (groups[key] = groups[key] || new T.Group()).add(m); });
    const place = (key, x, z, ry) => { const g = groups[key]; if (!g) return; toonize(g); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g); };
    place('landmark_cooler', 2.15, -2.95, -0.4); place('prop_wilted_plant', 2.95, -2.7, 0.3); place('prop_coat_rack', -3.4, -1.4, 0.2);
    place('prop_boxes_tall', 3.7, -1.0, -0.6); place('prop_paper_pile', -1.1, -2.9, 0.1);

    const kinds = [[gBill, 0.98], [gBill, 0.98], [gSpam, 0.62], [gDonut, 0.55]];
    const protos = kinds.map(([g, h]) => fitHeight(toonize(g.scene.clone(), true), h));
    spots.forEach(([x, z], n) => {
      const v = protos[n % 4].clone();
      const r = Math.hypot(x, z);
      v.userData = { dx: x / r, dz: z / r, r, phase: n * 1.7, kind: kinds[n % 4][1], baseY: v.position.y, base: v.scale.x, show: 0 };
      v.visible = false; scene.add(v); villains.push(v);
    });
    return true;
  }

  // Where everyone should stand right now.
  function placeCast(snap) {
    cast.forEach((m, i) => {
      const on = i === picked;
      m.tx = on ? 0 : LINE[i][0]; m.tz = on ? 0 : LINE[i][1];
      m.show = on || lineupOn;
      if (snap) { m.x = m.tx; m.z = m.tz; }
      else if (Math.hypot(m.tx - m.x, m.tz - m.z) > 0.05) m.hop = 1;
    });
  }

  function play(name) {
    if (!mixer || !actions[name] || name === current) return;
    carry && carry.restore();
    if (current) actions[current].fadeOut(0.18);
    actions[name].reset().fadeIn(0.18).play();
    current = name;
  }

  // ---- camera shots. Each is [pos, look, fov] for wide, and a phone variant. The page blends between them.
  const V = (x, y, z) => new T.Vector3(x, y, z);
  const SHOTS = {
    hero:     { wide: [V(0, 1.45, 9.6), V(0, 0.86, 0), 24],  phone: [V(0, 1.55, 10.4), V(0, 1.18, 0), 30] },
    heroLeft: { wide: [V(0.7, 1.5, 9.8), V(1.25, 0.95, 0), 24], phone: [V(0, 1.45, 10.8), V(0, 0.95, 0), 30] },
    aerial:   { wide: [V(0, 9.5, 13.5), V(0, 0.2, -0.4), 30], phone: [V(0, 13.5, 15), V(0, 0.2, -0.2), 40] },
    door:     { wide: [V(0, 1.25, 7.6), V(0, 0.95, 0), 30],   phone: [V(0, 1.35, 8.8), V(0, 0.5, 0), 38] },
    doorIn:   { wide: [V(0, 1.2, 4.6), V(0, 1.0, 0), 34],    phone: [V(0, 1.3, 5.6), V(0, 0.8, 0), 42] },
    low:      { wide: [V(1.2, 0.55, 7.6), V(0.25, 1.1, 0), 30], phone: [V(0.6, 0.7, 8.8), V(0, 1.3, 0), 34] },
    run:      { wide: [V(0, 11.5, 9.5), V(0, 0.4, 0), 26],   phone: [V(0, 13, 10.5), V(0, 0.4, 0), 34] },
  };
  let portrait = false;
  const cam = { from: 'hero', to: 'hero', k: 1, dur: 1, mixTo: null, mix: 0 };
  const pos = V(), look = V(), tmpP = V(), tmpL = V();
  let fov = 26, pointerX = 0, pointerY = 0, motion = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  function shot(name) { const s = SHOTS[name] || SHOTS.hero; return portrait ? s.phone : s.wide; }
  function frame() {
    const w = host.clientWidth, h = host.clientHeight;
    renderer.setSize(w, h, false); camera.aspect = w / h; portrait = w / h < 0.8; camera.updateProjectionMatrix();
  }
  addEventListener('resize', frame);
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { pointerX = e.clientX / innerWidth - 0.5; pointerY = e.clientY / innerHeight - 0.5; } });
  frame();

  const ease = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const clockT = new T.Clock();
  let t = 0, crowd = 8, frames = 0, ms = 0, worst = 0, shake = 0, clockOverride = null;
  function tick() {
    const dt = Math.min(clockT.getDelta(), 0.05), t0 = performance.now();
    t += dt;
    cam.k = Math.min(1, cam.k + dt / cam.dur);
    const k = ease(cam.k);
    const a = shot(cam.from), b = shot(cam.to);
    pos.copy(a[0]).lerp(b[0], k); look.copy(a[1]).lerp(b[1], k); fov = a[2] + (b[2] - a[2]) * k;
    // optional continuous blend toward a second shot (the Life Dial pulls the camera back as the years pass)
    if (cam.mixTo && cam.mix > 0) { const c = shot(cam.mixTo); const m = ease(cam.mix); pos.lerp(c[0], m); look.lerp(c[1], m); fov += (c[2] - fov) * m; }
    const calm = cam.to === 'run' ? 0 : (motion ? 1 : 0);
    const orbit = calm * (0.12 * Math.sin(t * 0.16) + pointerX * 0.2);
    const r = Math.hypot(pos.x - look.x, pos.z - look.z), a0 = Math.atan2(pos.x - look.x, pos.z - look.z) + orbit;
    tmpP.set(look.x + Math.sin(a0) * r, pos.y + calm * (0.08 * Math.sin(t * 0.23) - pointerY * 0.3), look.z + Math.cos(a0) * r);
    if (shake > 0) { shake = Math.max(0, shake - dt * 3); tmpP.x += (Math.random() - 0.5) * shake * 0.12; tmpP.y += (Math.random() - 0.5) * shake * 0.12; }
    camera.position.copy(tmpP); camera.lookAt(look);
    if (Math.abs(camera.fov - fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix(); }

    const runK = cam.to === 'run' ? k : 0;
    cast.forEach((m, i) => {
      const k2 = Math.min(1, dt * 5.5);
      m.x += (m.tx - m.x) * k2; m.z += (m.tz - m.z) * k2;
      if (Math.hypot(m.tx - m.x, m.tz - m.z) < 0.02) m.hop = 0;
      const away = runK > 0.05 && i !== picked;
      m.obj.visible = m.show && !away;
      m.obj.position.x = m.x; m.obj.position.z = m.z;
      // a small hop while stepping, so it reads as "stepping forward", not sliding
      m.obj.position.y = m.hop ? Math.abs(Math.sin(t * 14)) * 0.06 : 0;
      if (m.stand) m.obj.rotation.y = 0.1 * Math.sin(t * 0.5 + i);
    });
    if (artie) { artie.rotation.y = 0.12 * Math.sin(t * 0.3) * (1 - runK); mixer.update(dt); carry.apply(current); }
    villains.forEach((v, i) => {
      const u = v.userData;
      const want = i < crowd ? 1 : 0;
      u.show += Math.sign(want - u.show) * Math.min(Math.abs(want - u.show), dt * 4);
      v.visible = u.show > 0.01;
      if (!v.visible) return;
      const pop = u.show < 1 ? Math.sin(u.show * Math.PI * 0.5) * (1 + 0.25 * Math.sin(u.show * Math.PI)) : 1;
      v.scale.setScalar(u.base * pop);
      const rr = Math.max(1.75, u.r + 0.18 * Math.sin(t * 0.45 + u.phase) - runK * (u.r - 2.1) * (u.r < 5 ? 1 : 0.5));
      v.position.x = u.dx * rr; v.position.z = u.dz * rr;
      const hop = Math.abs(Math.sin(t * (u.kind > 0.9 ? 3.2 : 4.4) + u.phase));
      v.position.y = u.baseY * pop + hop * (u.kind > 0.9 ? 0.05 : 0.09) * (1 + 2 * runK);
      v.rotation.z = 0.08 * Math.sin(t * 3.2 + u.phase);
      const toCam = Math.atan2(camera.position.x - v.position.x, camera.position.z - v.position.z);
      const toHero = Math.atan2(-v.position.x, -v.position.z);
      v.rotation.y = toCam + 0.35 * Math.atan2(Math.sin(toHero - toCam), Math.cos(toHero - toCam));
    });
    if (clockOverride) { hourHand.rotation.z = clockOverride.h; minHand.rotation.z = clockOverride.m; }
    else minHand.rotation.z = -59 / 60 * Math.PI * 2 + (Math.sin(t * 9) > 0.96 ? -0.02 : 0) - runK * 0.105;
    renderer.render(scene, camera);
    ms += performance.now() - t0; frames++; worst = Math.max(worst, dt * 1000);
    requestAnimationFrame(tick);
  }

  return {
    ready: build(),
    start() { clockT.start(); requestAnimationFrame(tick); },
    // Move the camera to a named shot. dur in seconds; 0 cuts.
    go(name, dur = 1.2) { const k = ease(cam.k); if (k < 1) { /* start from where we are now */ SHOTS._now = { wide: [camera.position.clone(), look.clone(), camera.fov], phone: [camera.position.clone(), look.clone(), camera.fov] }; cam.from = '_now'; } else cam.from = cam.to; cam.to = name; cam.k = dur ? 0 : 1; cam.dur = dur || 1; },
    mix(name, amount) { cam.mixTo = name; cam.mix = Math.max(0, Math.min(1, amount)); },
    // Pick who stands on the rug. Artie keeps idling in the line when he isn't picked.
    setHero(i) { if (!cast.length) { picked = i; return; } picked = i; placeCast(false); if (i === 0 && current !== 'Idle') { current = ''; play('Idle'); } },
    lineup(on) { lineupOn = on; if (cast.length) placeCast(false); },
    // Which cast member is under a screen point (tap to pick), or -1.
    pick(x, y) {
      const r = renderer.domElement.getBoundingClientRect(); let best = -1, bd = 1e9;
      cast.forEach((m, i) => { if (!m.obj.visible) return;
        const v = new T.Vector3(m.x, 0.95, m.z).project(camera);
        const sx = r.left + (v.x + 1) / 2 * r.width, sy = r.top + (1 - v.y) / 2 * r.height;
        const top = new T.Vector3(m.x, 1.8, m.z).project(camera), bot = new T.Vector3(m.x, 0, m.z).project(camera);
        const half = Math.abs(top.y - bot.y) / 2 * r.height / 2;
        const d = Math.hypot((x - sx) * 1.6, y - sy);
        if (Math.abs(y - sy) < half * 1.1 && Math.abs(x - sx) < half * 0.55 && d < bd) { bd = d; best = i; } });
      return best;
    },
    crowd(n) { crowd = Math.max(0, Math.min(villains.length || 48, Math.round(n))); },
    cheer() { if (picked !== 0) return; if (actions['Level-up']) { actions['Level-up'].reset(); current = ''; play('Level-up'); } },
    shake(a = 1) { if (motion) shake = a; },
    setClock(h, m) { clockOverride = { h: -(h % 12 + m / 60) / 12 * Math.PI * 2, m: -m / 60 * Math.PI * 2 }; },
    setMotion(on) { motion = on; },
    stats() { const s = { calls: renderer.info.render.calls, tris: renderer.info.render.triangles, jsMs: frames ? +(ms / frames).toFixed(2) : 0, worstFrame: Math.round(worst) }; frames = 0; ms = 0; worst = 0; return s; },
    canvas: renderer.domElement
  };
};
