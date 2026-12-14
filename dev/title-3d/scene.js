// Title stage: Artie under a spotlight at 4:59, the office behind him, the swarm waiting in the dark.
// Mockup for the 3D title screen. Same Clean 3D look as play-3d: three toon steps, ink outlines, one sun.
window.createTitleStage = function (host) {
  const T = THREE;
  const P = { navy: 0x171c35, bg: 0x10142a, slate: 0x303750, slateLight: 0x526078, carpet: 0x456070, teal: 0x3e7775,
    sage: 0x83a89a, oak: 0xa88b70, cream: 0xf2d7a1, paper: 0xfff0cf, russet: 0x874c3b, accent: 0xef9347 };
  const col = h => new T.Color(h);
  const steps = (() => {
    const d = new Uint8Array([108, 108, 108, 255, 192, 192, 192, 255, 255, 255, 255, 255]);
    const t = new T.DataTexture(d, 3, 1, T.RGBAFormat);
    t.minFilter = t.magFilter = T.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true;
    return t;
  })();
  const toon = (o = {}) => new T.MeshToonMaterial(Object.assign({ gradientMap: steps }, o));
  // Ink shell for static props: a slightly larger back-face copy, same trick as the game's outlines.
  const inks = {};
  function outline(mesh, w = 0.012) {
    const key = w.toFixed(4);
    if (!inks[key]) {
      inks[key] = new T.MeshBasicMaterial({ color: P.navy, side: T.BackSide });
      inks[key].customProgramCacheKey = () => 'ink' + key;
      inks[key].onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed += normal * ' + key + ';'); };
    }
    const o = new T.Mesh(mesh.geometry, inks[key]);
    o.userData.ink = true;
    mesh.add(o);
  }

  const phone = Math.min(innerWidth, innerHeight) < 600;
  const renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, phone ? 2 : 1.5));
  renderer.outputEncoding = T.sRGBEncoding;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  host.appendChild(renderer.domElement);

  const scene = new T.Scene();
  scene.background = col(P.bg);
  scene.fog = new T.Fog(P.bg, 9, 19);
  const camera = new T.PerspectiveCamera(26, 1, 0.1, 60);

  // ---- light: two-tone fill, one warm sun, a spotlight on the hero, a cool rim from behind
  scene.add(new T.HemisphereLight(col(P.paper), col(P.slateLight), 0.42));
  scene.add(new T.AmbientLight(0xffffff, 0.1));
  const sun = new T.DirectionalLight(0xfff4e0, 0.35);
  sun.position.set(-4, 9, 5);
  scene.add(sun);
  const spot = new T.SpotLight(0xfff0cf, 1.0, 16, 0.36, 0.6, 1);
  spot.position.set(1.2, 7.5, 4.2);
  spot.castShadow = true;
  spot.shadow.mapSize.set(phone ? 1024 : 2048, phone ? 1024 : 2048);
  spot.shadow.bias = -0.0004; spot.shadow.normalBias = 0.02;
  spot.shadow.camera.near = 3; spot.shadow.camera.far = 14;
  scene.add(spot, spot.target);
  const rim = new T.DirectionalLight(col(P.sage), 0.55);
  rim.position.set(2, 3, -6);
  scene.add(rim);
  // Monitor glow at the 4:59 desk, the only other warm source in the room.
  const glow = new T.PointLight(col(P.accent), 0.9, 4, 2);
  glow.position.set(-1.9, 1.3, -1.45);
  scene.add(glow);

  // ---- room: carpet, a rug that is the stage, a partition wall with the clock
  const floor = new T.Mesh(new T.PlaneGeometry(40, 40), toon({ color: col(P.carpet) }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true;
  scene.add(floor);
  const rug = new T.Mesh(new T.CircleGeometry(1.35, 48), toon({ color: col(P.teal) }));
  rug.rotation.x = -Math.PI / 2; rug.position.y = 0.006; rug.receiveShadow = true;
  const rugEdge = new T.Mesh(new T.RingGeometry(1.35, 1.43, 48), toon({ color: col(P.cream) }));
  rugEdge.rotation.x = -Math.PI / 2; rugEdge.position.y = 0.007; rugEdge.receiveShadow = true;
  scene.add(rug, rugEdge);

  const wall = new T.Mesh(new T.BoxGeometry(9, 2.6, 0.22), toon({ color: col(P.slate) }));
  wall.position.set(0, 1.3, -3.6); wall.receiveShadow = true; outline(wall, 0.02);
  const trim = new T.Mesh(new T.BoxGeometry(9.04, 0.12, 0.26), toon({ color: col(P.slateLight) }));
  trim.position.set(0, 2.62, -3.6);
  scene.add(wall, trim);

  // The wall clock is stuck at 4:59. The minute hand twitches like it wants to go home.
  const clockC = document.createElement('canvas'); clockC.width = clockC.height = 256;
  const cg = clockC.getContext('2d');
  cg.fillStyle = '#171C35'; cg.beginPath(); cg.arc(128, 128, 126, 0, 7); cg.fill();
  cg.fillStyle = '#FFF0CF'; cg.beginPath(); cg.arc(128, 128, 112, 0, 7); cg.fill();
  cg.fillStyle = '#303750';
  for (let i = 0; i < 12; i++) { cg.save(); cg.translate(128, 128); cg.rotate(i * Math.PI / 6); cg.fillRect(-4, -104, 8, i % 3 ? 14 : 24); cg.restore(); }
  const clockTex = new T.CanvasTexture(clockC); clockTex.encoding = T.sRGBEncoding;
  const clock = new T.Mesh(new T.CircleGeometry(0.42, 40), toon({ map: clockTex }));
  clock.position.set(1.45, 1.72, -3.48);
  const hand = (len, w, c) => { const g = new T.BoxGeometry(w, len, 0.02); g.translate(0, len / 2, 0); const m = new T.Mesh(g, toon({ color: col(c) })); m.position.copy(clock.position).z += 0.02; scene.add(m); return m; };
  const hourHand = hand(0.22, 0.045, P.navy), minHand = hand(0.33, 0.03, P.navy);
  hourHand.rotation.z = -(4 + 59 / 60) / 12 * Math.PI * 2;
  minHand.rotation.z = -59 / 60 * Math.PI * 2;
  scene.add(clock);

  // A sign on the partition, painted like the campus signs.
  const signC = document.createElement('canvas'); signC.width = 512; signC.height = 128;
  const sg = signC.getContext('2d');
  sg.fillStyle = '#3E7775'; sg.fillRect(0, 0, 512, 128);
  sg.fillStyle = '#FFF0CF'; sg.font = '44px Silkscreen, monospace'; sg.textAlign = 'center'; sg.textBaseline = 'middle';
  sg.fillText('FLOOR 4 · OPS', 256, 66);
  const signTex = new T.CanvasTexture(signC); signTex.encoding = T.sRGBEncoding;
  const sign = new T.Mesh(new T.PlaneGeometry(1.6, 0.4), toon({ map: signTex }));
  sign.position.set(-1.5, 1.95, -3.48);
  scene.add(sign);

  // ---- loaders
  const loader = new T.GLTFLoader();
  const load = url => loader.loadAsync(url);
  function toonize(root, inked = true) {
    const list = [];
    root.traverse(o => { if (o.isMesh) list.push(o); });
    for (const m of list) {
      const s = m.material;
      m.material = toon({ color: s.color ? s.color.clone() : col(0xffffff), map: s.map || null, vertexColors: !!m.geometry.attributes.color, side: T.DoubleSide });
      m.castShadow = true; m.receiveShadow = true;
      if (inked) outline(m, 0.01);
    }
    return root;
  }
  const heightOf = o => { o.updateMatrixWorld(true); const b = new T.Box3().setFromObject(o); return b.max.y - b.min.y; };
  const fitHeight = (o, h) => { o.scale.multiplyScalar(h / heightOf(o)); const b = new T.Box3().setFromObject(o); o.position.y -= b.min.y; return o; };

  let artie = null, mixer = null, actions = {}, carry = null, current = '';
  const villains = [];
  let standee = null;

  async function build() {
    const [gA, gBill, gSpam, gDonut, gDesk, gProps] = await Promise.all([
      load('models/artie-game.glb'), load('models/bill-swarm.glb'), load('models/spam-likely.glb'),
      load('models/late-night-donut.glb'), load('models/desk-459-light.glb'), load('models/office-props.glb'),
      document.fonts.load('44px Silkscreen')]);
    // The sign was painted before the font arrived on a cold load; repaint it.
    sg.fillStyle = '#3E7775'; sg.fillRect(0, 0, 512, 128); sg.fillStyle = '#FFF0CF'; sg.fillText('FLOOR 4 · OPS', 256, 66); signTex.needsUpdate = true;

    // Artie, same look and rig as the game.
    artie = gA.scene;
    applyArtieLook(artie);
    const body = artie.getObjectByName('Artie') || artie;
    artie.updateMatrixWorld(true);
    const bb = new T.Box3().setFromObject(body);
    artie.scale.setScalar(1.75 / (bb.max.y - bb.min.y));
    artie.traverse(o => { if (o.isMesh) o.castShadow = true; });
    scene.add(artie);
    carry = createArtieCarry(artie);
    mixer = new T.AnimationMixer(artie);
    for (const c of gA.animations) actions[c.name] = mixer.clipAction(c);
    actions['Level-up'].setLoop(T.LoopOnce, 1);
    actions['Level-up'].clampWhenFinished = false;
    mixer.addEventListener('finished', () => play('Idle'));
    play('Idle');

    // The 4:59 desk, back left, monitor glowing.
    const desk = toonize(gDesk.scene);
    fitHeight(desk, heightOf(desk));
    desk.position.set(-1.95, 0, -2.05); desk.rotation.y = 0.5;
    scene.add(desk);

    // A few office props, each its own little story.
    const groups = {};
    gProps.scene.children.slice().forEach(m => {
      const key = m.name.replace(/_mat_.*$/, '');
      (groups[key] = groups[key] || new T.Group()).add(m);
    });
    const place = (key, x, z, ry) => { const g = groups[key]; if (!g) return; toonize(g); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g); };
    place('landmark_cooler', 2.15, -2.95, -0.4);
    place('prop_wilted_plant', 2.95, -2.7, 0.3);
    place('prop_coat_rack', -3.4, -1.4, 0.2);
    place('prop_boxes_tall', 3.7, -1.0, -0.6);
    place('prop_paper_pile', -1.1, -2.9, 0.1);

    // The swarm, waiting at the edge of the light. The first few spots fit a phone's narrow frame.
    const spots = [[-1.05, -1.25], [1.2, -1.5], [0.6, -2.8], [-0.55, -3.0], [-2.5, -0.3], [2.6, -0.1], [-2.1, 1.0], [2.3, 1.2],
      [-3.4, -1.5], [3.4, -1.7], [-4.1, 0.4], [4.2, 0.5], [1.9, -2.5], [-3.0, -2.8], [3.0, -2.9], [-1.6, 1.8], [1.7, 1.9], [-4.6, -0.9]];
    const kinds = [[gBill, 0.98], [gBill, 0.98], [gSpam, 0.62], [gDonut, 0.55]];
    const protos = kinds.map(([g, h]) => { const p = toonize(g.scene.clone(), true); return fitHeight(p, h); });
    spots.forEach(([x, z], n) => {
      const v = protos[n % 4].clone();
      const r = Math.hypot(x, z);
      v.userData = { dx: x / r, dz: z / r, r, phase: n * 1.7, kind: kinds[n % 4][1], baseY: v.position.y };
      scene.add(v);
      villains.push(v);
    });

    // Cardboard stand-in for the employees who aren't in 3D yet.
    standee = makeStandee();
    standee.visible = false;
    scene.add(standee);
    return true;
  }

  function makeStandee() {
    const c = document.createElement('canvas'); c.width = 256; c.height = 512;
    const g = c.getContext('2d');
    g.fillStyle = '#A88B70'; g.beginPath(); g.roundRect ? g.roundRect(8, 8, 240, 496, 18) : g.rect(8, 8, 240, 496); g.fill();
    g.fillStyle = '#303750';
    g.beginPath(); g.arc(128, 120, 54, 0, 7); g.fill();
    g.beginPath(); g.moveTo(50, 430); g.quadraticCurveTo(52, 200, 128, 196); g.quadraticCurveTo(204, 200, 206, 430); g.fill();
    g.fillStyle = '#F2D7A1'; g.fillRect(30, 446, 196, 44);
    g.fillStyle = '#171C35'; g.font = '26px Silkscreen, monospace'; g.textAlign = 'center'; g.fillText('STAND-IN', 128, 478);
    const tex = new T.CanvasTexture(c); tex.encoding = T.sRGBEncoding;
    const grp = new T.Group();
    const board = new T.Mesh(new T.BoxGeometry(0.9, 1.8, 0.03), [toon({ color: col(P.oak) }), toon({ color: col(P.oak) }), toon({ color: col(P.oak) }), toon({ color: col(P.oak) }), toon({ map: tex }), toon({ color: col(P.oak) })]);
    board.position.y = 0.92; board.castShadow = true; outline(board, 0.012);
    const leg = new T.Mesh(new T.BoxGeometry(0.06, 0.9, 0.5), toon({ color: col(P.oak) }));
    leg.position.set(0, 0.45, -0.25); leg.rotation.x = -0.35; leg.castShadow = true;
    grp.add(board, leg);
    grp.userData.redraw = (label) => {
      g.fillStyle = '#F2D7A1'; g.fillRect(30, 446, 196, 44);
      g.fillStyle = '#171C35'; g.font = '26px Silkscreen, monospace'; g.textAlign = 'center'; g.fillText(label, 128, 478);
      tex.needsUpdate = true;
    };
    return grp;
  }

  function play(name) {
    if (!mixer || name === current) return;
    carry && carry.restore();
    if (current) actions[current].fadeOut(0.18);
    actions[name].reset().fadeIn(0.18).play();
    current = name;
  }

  // ---- camera: a long-lens hero shot that breathes, and a swoop into the game's iso view
  const titleShot = { pos: new T.Vector3(), look: new T.Vector3() };
  const runShot = { pos: new T.Vector3(0, 11.5, 9.5), look: new T.Vector3(0, 0.4, 0) };
  let layout = 'phone', swoop = 0, swoopTo = 0, pointerX = 0, pointerY = 0, motion = true;
  function frame() {
    const w = host.clientWidth, h = host.clientHeight, aspect = w / h;
    renderer.setSize(w, h, false);
    camera.aspect = aspect;
    // Portrait phones: Artie sits in the band between the logo and the thumb zone (about 30% to 62% down).
    if (aspect < 0.8) { layout = 'phone'; camera.fov = 30; titleShot.pos.set(0, 1.55, 10.4); titleShot.look.set(0, 1.18, 0); }
    else if (aspect < 1.4) { layout = 'tablet'; camera.fov = 26; titleShot.pos.set(0, 1.5, 9.4); titleShot.look.set(0, 0.92, 0); }
    else { layout = 'wide'; camera.fov = 24; titleShot.pos.set(0, 1.45, 9.6); titleShot.look.set(0, 0.86, 0); }
    camera.updateProjectionMatrix();
  }
  addEventListener('resize', frame);
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { pointerX = e.clientX / innerWidth - 0.5; pointerY = e.clientY / innerHeight - 0.5; } });
  frame();

  const ease = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const tmp = new T.Vector3(), tmpL = new T.Vector3();
  const clockT = new T.Clock();
  let t = 0, pop = 1, frames = 0, ms = 0, worst = 0;
  function tick() {
    const dt = Math.min(clockT.getDelta(), 0.05);
    const t0 = performance.now();
    t += dt;
    // camera
    swoop += Math.sign(swoopTo - swoop) * Math.min(Math.abs(swoopTo - swoop), dt / 1.15);
    const k = ease(swoop);
    const drift = motion ? 1 - k : 0;
    const orbit = drift * (0.14 * Math.sin(t * 0.16) + pointerX * 0.22);
    const p = titleShot.pos;
    tmp.set(Math.sin(orbit) * p.z, p.y + drift * (0.08 * Math.sin(t * 0.23) - pointerY * 0.3), Math.cos(orbit) * p.z);
    tmp.lerp(runShot.pos, k);
    tmpL.copy(titleShot.look).lerp(runShot.look, k);
    camera.position.copy(tmp); camera.lookAt(tmpL);
    // Artie faces the camera on the title, turns toward the swarm as the shift starts.
    if (artie) {
      artie.rotation.y = 0.12 * Math.sin(t * 0.3) * (1 - k);
      artie.visible = !standee.visible;
      mixer.update(dt);
      carry.apply(current);
    }
    if (standee && standee.visible) {
      pop = Math.min(1, pop + dt * 5);
      const s = 1 + 0.18 * Math.sin(pop * Math.PI) * (1 - pop);
      standee.scale.set(s, pop < 1 ? 0.6 + 0.4 * ease(pop) : 1, s);
      standee.rotation.y = 0.12 * Math.sin(t * 0.5);
    }
    // the swarm: waddle at the edge, and pour in when you punch in
    for (const v of villains) {
      const u = v.userData;
      const r = Math.max(1.75, u.r + 0.18 * Math.sin(t * 0.45 + u.phase) - k * (u.r - 2.1));
      v.position.x = u.dx * r; v.position.z = u.dz * r;
      const hop = Math.abs(Math.sin(t * (u.kind > 0.9 ? 3.2 : 4.4) + u.phase));
      v.position.y = u.baseY + hop * (u.kind > 0.9 ? 0.05 : 0.09) * (1 + 2 * k);
      v.rotation.z = 0.08 * Math.sin(t * 3.2 + u.phase);
      // Face the camera, leaning a little toward Artie, so every silhouette reads.
      const toCam = Math.atan2(camera.position.x - v.position.x, camera.position.z - v.position.z);
      const toHero = Math.atan2(-v.position.x, -v.position.z);
      v.rotation.y = toCam + 0.35 * Math.atan2(Math.sin(toHero - toCam), Math.cos(toHero - toCam));
    }
    // the minute hand wants to go home
    minHand.rotation.z = -59 / 60 * Math.PI * 2 + (Math.sin(t * 9) > 0.96 ? -0.02 : 0) - k * 0.105;
    renderer.render(scene, camera);
    const used = performance.now() - t0; ms += used; frames++; worst = Math.max(worst, dt * 1000);
    requestAnimationFrame(tick);
  }

  return {
    ready: build(),
    start() { clockT.start(); requestAnimationFrame(tick); },
    setHero(i, label) {
      if (!standee) return;
      const stand = i > 0;
      if (stand) { standee.userData.redraw(label); pop = 0; }
      standee.visible = stand;
      if (!stand) play('Idle');
    },
    cheer() { if (artie && !standee.visible) { actions['Level-up'].reset(); current = ''; play('Level-up'); } },
    punch(on) { swoopTo = on ? 1 : 0; },
    setMotion(on) { motion = on; },
    layout: () => layout,
    stats() { const s = { calls: renderer.info.render.calls, tris: renderer.info.render.triangles, jsMs: frames ? +(ms / frames).toFixed(2) : 0, worstFrame: Math.round(worst) }; frames = 0; ms = 0; worst = 0; return s; },
    hitArtie(x, y) {
      // Rough tap test: the middle third of the stage band counts as "tapping Artie".
      const v = new T.Vector3(0, 1, 0).project(camera);
      const sx = (v.x + 1) / 2 * host.clientWidth, sy = (1 - v.y) / 2 * host.clientHeight;
      return Math.abs(x - sx) < host.clientWidth * 0.12 && Math.abs(y - sy) < host.clientHeight * 0.16;
    }
  };
};
