/* Look test: diorama or Clean 3D (dev page, Dec 14 2026). ChatGPT's 4:59 desk, Artie v07 and Swarm Bills in a blockout office
   at the game camera (orthographic, 45 degrees round, 35 degrees down), drawn two ways:
   'diorama' = the miniature stop-motion look of ChatGPT's office paintings: real materials, soft shadows, filmic light,
               a navy model base and tilt-shift blur at the top and bottom of the screen
   'clean'   = the Clean 3D rule in CLAUDE.md: three hard toon steps, navy outlines, warm sky and cool floor light, crisp shadows
   Units are metres: three.js X right, Z toward the camera's left-down, Y up. */
(() => {
  'use strict';
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const meter = $('#meter'), stage = $('#stage');
  if (!window.THREE) { meter.textContent = 'three.js could not load. Check the connection and reload.'; return; }
  const T = THREE;
  // the devlog palette (same values as dev/look-test/room.json)
  const P = { navy: 0x171c35, slate: 0x303750, slate2: 0x526078, teal: 0x3e7775, sage: 0x83a89a, wood: 0xa88b70, sand: 0xd3b78d,
    cream: 0xf2d7a1, paper: 0xfff0cf, russet: 0x874c3b, coffee: 0xef9347 };
  // sizes from the game: Artie 64 px and Bill 36 px tall; Artie is 1.75 m here, so the game's px speeds become metres
  const ARTIE_H = 1.75, BILL_H = ARTIE_H * 36 / 64, PX = ARTIE_H / 64;
  const HERO_SPEED = 230 * PX, BILL_SPEED = 84 * PX;
  const ROOM = { x0: -10, x1: 10, z0: -7, z1: 7 };   // 20 x 14 m, the brief's room
  const state = { look: 'warm', n: 50, zoom: 'close' };
  const NAMES = { diorama: 'Diorama', clean: 'Clean 3D', warm: 'Warm Clean' };
  let yaw = -45, yawGoal = -45;   // camera at the near-left corner: windows far left, the door wall far right, like the paintings

  // ---------------------------------------------------------------- input (screen directions turned onto the floor)
  const held = new Set(); let drag = null;
  addEventListener('keydown', e => { const k = e.key.toLowerCase(); if (['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].includes(k)) { held.add(k); if (document.activeElement === stage) e.preventDefault(); } });
  addEventListener('keyup', e => held.delete(e.key.toLowerCase()));
  addEventListener('blur', () => held.clear());
  stage.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, dx: 0, dy: 0 }; stage.setPointerCapture(e.pointerId); stage.focus(); });
  stage.addEventListener('pointermove', e => { if (drag) { drag.dx = e.clientX - drag.x; drag.dy = e.clientY - drag.y; } });
  ['pointerup', 'pointercancel'].forEach(t => stage.addEventListener(t, () => drag = null));
  function input() {
    let x = 0, y = 0;
    if (held.has('a') || held.has('arrowleft')) x--; if (held.has('d') || held.has('arrowright')) x++;
    if (held.has('w') || held.has('arrowup')) y--; if (held.has('s') || held.has('arrowdown')) y++;
    if (drag && Math.hypot(drag.dx, drag.dy) > 12) { x = drag.dx; y = drag.dy; }
    const pad = navigator.getGamepads ? [...navigator.getGamepads()].find(g => g) : null;
    if (pad && Math.hypot(pad.axes[0] || 0, pad.axes[1] || 0) > .25) { x = pad.axes[0]; y = pad.axes[1]; }
    const m = Math.hypot(x, y); if (!m) return [0, 0];
    x /= m; y /= m;
    const t = yaw * Math.PI / 180;
    return [x * Math.cos(t) + y * Math.sin(t), -x * Math.sin(t) + y * Math.cos(t)];
  }

  // ---------------------------------------------------------------- layout: walls on the two far sides, desk islands, open lanes
  // Far-left wall (z0) has windows; far-right wall (x1) is solid with two doorways into a corridor behind it (camera at -x, +z).
  const DOORS = [[-4.5, -2.7], [2.7, 4.5]];          // z ranges of the two doorways in the x1 wall
  const CORRIDOR = 2.4;                               // corridor width behind the x1 wall
  // desk islands: two desks back to back, rotated so they face each other; lanes between islands stay about 3 m
  const ISLANDS = [[-5.5, -2.5, 0], [0.5, -3, 0], [-3, 3, 0], [4.5, 2.5, 0]];
  const DESK = { w: 1.79, d: 1.38 };
  const blockers = [];   // [x0, x1, z0, z1]
  function block(x0, x1, z0, z1) { blockers.push([x0, x1, z0, z1]); }
  const free = (x, z, r) => !blockers.some(b => x + r > b[0] && x - r < b[1] && z + r > b[2] && z - r < b[3]);
  const bounds = { x0: ROOM.x0 + .4, x1: ROOM.x1 + CORRIDOR - .4, z0: ROOM.z0 + .4, z1: ROOM.z1 - .4 };
  function move(a, r, dx, dz) {
    if (dx && free(a.x + dx, a.z, r)) a.x += dx;
    if (dz && free(a.x, a.z + dz, r)) a.z += dz;
    a.x = Math.max(bounds.x0, Math.min(bounds.x1, a.x)); a.z = Math.max(bounds.z0, Math.min(bounds.z1, a.z));
  }

  // ---------------------------------------------------------------- scene
  let renderer, scene, camera, sun, hemi, amb, target, post, postCam, tiltMat, blobs;
  const looks = [];          // { mesh, diorama, clean } material pairs, swapped by the Look buttons
  const outlines = [];       // outline meshes, shown in Clean 3D only
  const dioramaOnly = [];    // model base and stripe
  const steps = (() => {     // three hard toon steps
    const d = new Uint8Array([90, 90, 90, 255, 175, 175, 175, 255, 255, 255, 255, 255]);
    const t = new T.DataTexture(d, 3, 1, T.RGBAFormat); t.minFilter = t.magFilter = T.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true; return t;
  })();
  function toonOf(m, extra = {}) {
    return new T.MeshToonMaterial(Object.assign({ color: m.color ? m.color.clone() : new T.Color(1, 1, 1), map: m.map || null,
      gradientMap: steps, vertexColors: !!m.vertexColors, side: m.side, transparent: !!m.transparent, opacity: m.opacity ?? 1 }, extra));
  }
  // outline: a copy of the mesh, inside out, pushed out along its normals by a fixed thickness in metres
  function outlineMat(thickness, extraVertex) {
    const m = new T.MeshBasicMaterial({ color: col(P.navy), side: T.BackSide });
    m.onBeforeCompile = sh => {
      sh.uniforms.uOutline = { value: thickness };
      sh.vertexShader = 'uniform float uOutline;\n' + sh.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\n' + (extraVertex || '') + '\ntransformed += normalize(normal) * uOutline;');
    };
    return m;
  }
  function addOutline(mesh, worldThickness) {
    mesh.updateMatrixWorld(true);
    const s = new T.Vector3(); mesh.matrixWorld.decompose(new T.Vector3(), new T.Quaternion(), s);
    const mat = outlineMat(worldThickness / s.x); mat.skinning = !!mesh.isSkinnedMesh;
    let o;
    if (mesh.isSkinnedMesh) { o = new T.SkinnedMesh(mesh.geometry, mat); o.bind(mesh.skeleton, mesh.bindMatrix); }
    else o = new T.Mesh(mesh.geometry, mat);
    o.position.copy(mesh.position); o.quaternion.copy(mesh.quaternion); o.scale.copy(mesh.scale);
    o.frustumCulled = false; o.visible = false;
    mesh.parent.add(o); outlines.push(o); return o;
  }
  function paired(mesh, dMat, cMat, outline = .02) {
    mesh.material = dMat; looks.push({ mesh, diorama: dMat, clean: cMat });
    mesh.castShadow = true; mesh.receiveShadow = true;
    if (outline) addOutline(mesh, outline);
  }
  // simple blockout pieces, each with a diorama material (soft, slightly rough) and a Clean 3D toon material
  function box(w, h, d, x, y, z, color, opts = {}) {
    const g = new T.BoxGeometry(w, h, d); g.translate(x, y + h / 2, z);
    const dm = new T.MeshStandardMaterial({ color: col(color), roughness: opts.rough ?? .85, metalness: 0, transparent: !!opts.glass, opacity: opts.glass ? .35 : 1 });
    const cm = new T.MeshToonMaterial({ color: col(color), gradientMap: steps, transparent: !!opts.glass, opacity: opts.glass ? .35 : 1 });
    const m = new T.Mesh(g, dm); scene.add(m); paired(m, dm, cm, opts.outline ?? .02);
    if (opts.glass) { m.castShadow = false; }
    return m;
  }
  // a quiet felt texture for the carpet, made here so the page needs no image files
  function feltTexture(base, speck) {
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
    g.fillStyle = base; g.fillRect(0, 0, 256, 256);
    // soft blotches rather than single-pixel specks, which crawl and shimmer as the camera follows Artie
    for (let i = 0; i < 700; i++) { g.fillStyle = Math.random() < .5 ? speck : 'rgba(0,0,0,.5)'; g.globalAlpha = .07; g.beginPath(); g.arc(Math.random() * 256, Math.random() * 256, 3 + Math.random() * 6, 0, 7); g.fill(); }
    const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(5, 3.5); t.encoding = T.sRGBEncoding; t.anisotropy = 8; return t;
  }
  function checkerTexture(a, b) {
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
    g.fillStyle = a; g.fillRect(0, 0, 64, 64); g.fillStyle = b; g.fillRect(0, 0, 32, 32); g.fillRect(32, 32, 32, 32);
    const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.NearestFilter; t.encoding = T.sRGBEncoding; return t;
  }
  const hex = n => '#' + n.toString(16).padStart(6, '0');
  // palette hex values are screen (sRGB) colours; the renderer works in linear light, so convert them first
  const col = n => new T.Color(n).convertSRGBToLinear();

  function build() {
    renderer = new T.WebGLRenderer({ antialias: true });
    renderer.outputEncoding = T.sRGBEncoding;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFShadowMap;
    stage.appendChild(renderer.domElement);
    scene = new T.Scene(); scene.background = new T.Color(P.navy);
    camera = new T.OrthographicCamera(-1, 1, 1, -1, .1, 200);

    // floor: room carpet, corridor checker, model base below (diorama only)
    const W = ROOM.x1 - ROOM.x0, D = ROOM.z1 - ROOM.z0;
    const carpetMap = feltTexture(hex(P.slate), hex(P.slate2));
    const floorGeo = new T.PlaneGeometry(W, D); floorGeo.rotateX(-Math.PI / 2);
    const floor = new T.Mesh(floorGeo); scene.add(floor);
    paired(floor, new T.MeshStandardMaterial({ map: carpetMap, roughness: 1 }), new T.MeshToonMaterial({ color: col(P.slate), gradientMap: steps }), 0);
    floor.receiveShadow = true;
    floor.castShadow = false;
    const corGeo = new T.PlaneGeometry(CORRIDOR, D); corGeo.rotateX(-Math.PI / 2); corGeo.translate(ROOM.x1 + CORRIDOR / 2, .001, 0);
    const chk = checkerTexture(hex(P.sage), hex(P.paper)); chk.repeat.set(CORRIDOR / .6, D / .6);
    const cor = new T.Mesh(corGeo); scene.add(cor);
    paired(cor, new T.MeshStandardMaterial({ map: chk, roughness: .6 }), new T.MeshToonMaterial({ map: chk, gradientMap: steps }), 0);
    cor.castShadow = false;
    // model base: a thick navy slab with a plywood stripe, like the paintings (diorama only)
    const baseW = W + CORRIDOR + .8, baseD = D + .8;
    for (const [h, y, color] of [[.5, -.52, P.navy], [.06, -.12, P.wood], [.08, -.06, P.navy]]) {
      const g = new T.BoxGeometry(baseW, h, baseD); g.translate(ROOM.x0 + baseW / 2 - .4, y + h / 2 - .02, 0);
      const m = new T.Mesh(g, new T.MeshStandardMaterial({ color: col(color), roughness: .7 })); m.receiveShadow = true; scene.add(m); dioramaOnly.push(m);
    }

    // far-left wall (z0): low sill, window bank with blinds, frame on top
    const wallT = .2, wallH = 2.6;
    box(W, .9, wallT, 0, 0, ROOM.z0 - wallT / 2, P.slate2);
    box(W, wallH - 2.2, wallT, 0, 2.2, ROOM.z0 - wallT / 2, P.slate2);
    box(W, 1.3, .05, 0, .9, ROOM.z0 - wallT / 2, P.sage, { glass: true, outline: 0 });
    for (let x = ROOM.x0 + .1; x < ROOM.x1; x += 2) box(.12, 1.3, wallT + .02, x, .9, ROOM.z0 - wallT / 2, P.slate2);   // window posts
    for (let y = 1.1; y < 2.2; y += .22) box(W, .03, .04, 0, y, ROOM.z0 + .03, P.cream, { outline: 0 });              // blinds, half up
    block(ROOM.x0 - 1, ROOM.x1 + CORRIDOR + 1, ROOM.z0 - 1, ROOM.z0);
    // far-right wall (x1): teal wainscot below, cream plaster above, two doorways into the corridor
    const segs = [[ROOM.z0, DOORS[0][0]], [DOORS[0][1], DOORS[1][0]], [DOORS[1][1], ROOM.z1]];
    for (const [a, b] of segs) {
      box(wallT, 1, b - a, ROOM.x1 + wallT / 2, 0, (a + b) / 2, P.teal);
      box(wallT, wallH - 1, b - a, ROOM.x1 + wallT / 2, 1, (a + b) / 2, P.cream);
      block(ROOM.x1, ROOM.x1 + wallT, a, b);
    }
    for (const [a, b] of DOORS) box(wallT + .04, wallH - 2.15, b - a, ROOM.x1 + wallT / 2, 2.15, (a + b) / 2, P.cream);   // lintels
    // corridor back wall, with a teal stripe
    box(wallT, wallH, D, ROOM.x1 + CORRIDOR + wallT / 2, 0, 0, P.cream);
    box(wallT + .04, .25, D, ROOM.x1 + CORRIDOR + wallT / 2, 1, 0, P.teal, { outline: 0 });
    block(ROOM.x1 + CORRIDOR, ROOM.x1 + CORRIDOR + 1, ROOM.z0, ROOM.z1);

    // light: warm from above (sun from the screen's upper left), cool bounce from the floor
    amb = new T.AmbientLight(0xffffff, .25); scene.add(amb);
    hemi = new T.HemisphereLight(col(P.paper), col(P.slate2), .6); scene.add(hemi);
    sun = new T.DirectionalLight(0xfff4e0, 1.1); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.bias = -.0015; sun.shadow.normalBias = .06;
    Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: .5, far: 60 });
    // The sun's shadows cover the whole room and are drawn once, not every frame: furniture doesn't move, so its shadows
    // can't flicker or crawl, and the phone skips a whole extra pass. Moving characters get soft blob shadows instead.
    const mid = new T.Vector3((ROOM.x0 + ROOM.x1 + CORRIDOR) / 2, 0, 0);
    sun.position.copy(mid).add(new T.Vector3(3, 22, -14)); sun.target.position.copy(mid);
    renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = true;
    scene.add(sun); scene.add(sun.target);
    // blob shadows: one soft dark disc under every character, all drawn at once
    const bc = document.createElement('canvas'); bc.width = bc.height = 64; const bg = bc.getContext('2d');
    const grad = bg.createRadialGradient(32, 32, 0, 32, 32, 32); grad.addColorStop(0, 'rgba(0,0,0,1)'); grad.addColorStop(.6, 'rgba(0,0,0,.6)'); grad.addColorStop(1, 'rgba(0,0,0,0)');
    bg.fillStyle = grad; bg.fillRect(0, 0, 64, 64);
    const blobGeo = new T.PlaneGeometry(1, 1); blobGeo.rotateX(-Math.PI / 2);
    blobs = new T.InstancedMesh(blobGeo, new T.MeshBasicMaterial({ map: new T.CanvasTexture(bc), color: col(P.navy), transparent: true, opacity: .55, depthWrite: false }), 301);
    blobs.count = 0; blobs.frustumCulled = false; blobs.renderOrder = 1; scene.add(blobs);

    // tilt-shift pass (diorama only): blur grows toward the top and bottom of the screen, the middle stays sharp
    // smoothed edges in the diorama pass too: without this, rendering to a texture loses antialiasing and edges crawl
    target = renderer.capabilities.isWebGL2 && T.WebGLMultisampleRenderTarget
      ? Object.assign(new T.WebGLMultisampleRenderTarget(4, 4, { encoding: T.sRGBEncoding }), { samples: 4 })
      : new T.WebGLRenderTarget(4, 4, { encoding: T.sRGBEncoding });
    tiltMat = new T.ShaderMaterial({
      uniforms: { tex: { value: target.texture }, px: { value: new T.Vector2(1, 1) } },
      vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }',
      // cheap blur: the sharp middle band is copied straight through; the edges take 12 taps on a small disc
      fragmentShader: `uniform sampler2D tex; uniform vec2 px; varying vec2 v;
        void main(){
          float a = smoothstep(.3, .5, abs(v.y - .5)) * 4.;
          vec4 c = texture2D(tex, v);
          if (a < .05) { gl_FragColor = c; return; }
          vec2 r = px * a;
          c += texture2D(tex, v + r * vec2( 1.,  0.)) + texture2D(tex, v + r * vec2(-1.,  0.))
             + texture2D(tex, v + r * vec2( 0.,  1.)) + texture2D(tex, v + r * vec2( 0., -1.))
             + texture2D(tex, v + r * vec2( .7,  .7)) + texture2D(tex, v + r * vec2(-.7,  .7))
             + texture2D(tex, v + r * vec2( .7, -.7)) + texture2D(tex, v + r * vec2(-.7, -.7))
             + texture2D(tex, v + r * vec2( 0.,  2.)) + texture2D(tex, v + r * vec2( 0., -2.))
             + texture2D(tex, v + r * vec2( 2.,  0.)) + texture2D(tex, v + r * vec2(-2.,  0.));
          gl_FragColor = c / 13.; }` });
    post = new T.Scene(); post.add(new T.Mesh(new T.PlaneGeometry(2, 2), tiltMat)); postCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  }

  // ---------------------------------------------------------------- models
  const M = { desk: null, artie: null, mixer: null, acts: {}, act: null, swarm: null, swarmOutline: null, swarmTime: { value: 0 }, swarmMode: { value: 1 }, swarmScale: 1 };
  const hero = { x: -1.5, z: .2, face: 0 }; let bills = [];
  const dummy = new T.Object3D();
  function loadModels() {
    const loader = new T.GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
    const got = {}, total = 15310492 + 520476 + 38120;
    const note = () => { meter.textContent = `Loading Artie and the desk… ${(Object.values(got).reduce((a, b) => a + b, 0) / 1048576).toFixed(1)} of ${(total / 1048576).toFixed(1)} MB`; };
    const load = (url, key) => new Promise((ok, fail) => loader.load(url, ok, e => { got[key] = e.loaded; note(); }, fail));
    return MeshoptDecoder.ready.then(() => Promise.all([load('models/desk-459.glb', 'desk'), load('../stress-3d/models/artie.glb', 'artie'), load('../stress-3d/models/bill-swarm.glb', 'bill')]))
      .then(([desk, artie, bill]) => { placeDesks(desk.scene); placeArtie(artie); makeSwarm(bill.scene); });
  }
  function placeDesks(src) {
    // each island: two desks back to back, the far one turned around
    for (const [cx, cz] of ISLANDS) for (const flip of [0, 1]) {
      const d = src.clone(true);
      d.rotation.y = flip ? Math.PI : 0;
      d.position.set(cx, 0, cz + (flip ? -DESK.d / 2 : DESK.d / 2));
      scene.add(d); d.updateMatrixWorld(true);
      d.traverse(o => { if (o.isMesh) { const dm = o.material; dm.map && (dm.map.encoding = T.sRGBEncoding); paired(o, dm, toonOf(dm), .015); } });
    }
    for (const [cx, cz] of ISLANDS) block(cx - DESK.w / 2, cx + DESK.w / 2, cz - DESK.d, cz + DESK.d);
  }
  function placeArtie(gltf) {
    const a = gltf.scene, box = new T.Box3().setFromObject(a); a.scale.setScalar(ARTIE_H / (box.max.y - box.min.y));
    scene.add(a); a.updateMatrixWorld(true);
    const meshes = []; a.traverse(o => { if (o.isMesh) meshes.push(o); });
    for (const o of meshes) {
      o.frustumCulled = false;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      mats.forEach(m => m.map && (m.map.encoding = T.sRGBEncoding));
      const clean = mats.map(m => toonOf(m, { skinning: !!o.isSkinnedMesh }));
      paired(o, o.material, Array.isArray(o.material) ? clean : clean[0], .012);
    }
    a.traverse(o => { o.castShadow = false; });
    M.artie = a; M.mixer = new T.AnimationMixer(a);
    for (const c of gltf.animations) M.acts[c.name] = M.mixer.clipAction(c);
  }
  // Swarm Bill: one shape, every Bill in one draw (two in Clean 3D, for the outline); the waddle runs on the graphics chip
  function makeSwarm(src) {
    let mesh = null; src.traverse(o => { if (o.isMesh && !mesh) mesh = o; });
    const geo = mesh.geometry.clone();
    const phase = new Float32Array(300); for (let i = 0; i < 300; i++) phase[i] = Math.random();
    geo.setAttribute('aBillPhase', new T.InstancedBufferAttribute(phase, 1));
    const u = { time: M.swarmTime, mode: M.swarmMode };
    const dMat = BillSwarmMotion.makeMaterial(T, new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: .8 }), u);
    const cMat = BillSwarmMotion.makeMaterial(T, new T.MeshToonMaterial({ vertexColors: true, side: T.DoubleSide, gradientMap: steps }), u);
    const im = new T.InstancedMesh(geo, dMat, 300);
    im.customDepthMaterial = BillSwarmMotion.makeMaterial(T, new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }), u);
    const box = new T.Box3().setFromBufferAttribute(geo.attributes.position); M.swarmScale = BILL_H / (box.max.y - box.min.y);
    im.count = 0; im.castShadow = false; im.receiveShadow = true; im.frustumCulled = false; scene.add(im);
    looks.push({ mesh: im, diorama: dMat, clean: cMat });
    // outline copy: the same walk, then pushed out along the normal
    const oMat = BillSwarmMotion.makeMaterial(T, new T.MeshBasicMaterial({ color: col(P.navy), side: T.BackSide }), u);
    const walk = oMat.onBeforeCompile;
    oMat.onBeforeCompile = sh => { walk(sh); sh.uniforms.uOutline = { value: .012 / M.swarmScale };
      sh.vertexShader = 'uniform float uOutline;\n' + sh.vertexShader.replace('transformed=billDeform(transformed,uv,false);',
        'transformed=billDeform(transformed,uv,false);\ntransformed += normalize(normal) * uOutline;'); };
    oMat.customProgramCacheKey = () => 'bill-swarm-outline-r128-v1';
    const om = new T.InstancedMesh(geo, oMat, 300); om.instanceMatrix = im.instanceMatrix; om.count = 0; om.frustumCulled = false; om.visible = false;
    scene.add(om); outlines.push(om);
    M.swarm = im; M.swarmOutline = om;
  }

  // ---------------------------------------------------------------- swarm
  function mulberry(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const BILL_R = .22, HERO_R = .3;
  function spawn(n) {
    const rnd = mulberry(459); bills = []; let tries = 0;
    while (bills.length < n && tries++ < 30000) {
      const x = bounds.x0 + rnd() * (bounds.x1 - bounds.x0), z = bounds.z0 + rnd() * (bounds.z1 - bounds.z0);
      if (Math.hypot(x - hero.x, z - hero.z) < 4 || !free(x, z, BILL_R)) continue;
      if (bills.some(b => Math.abs(b.x - x) < .45 && Math.abs(b.z - z) < .45) && tries < 25000) continue;
      bills.push({ x, z });
    }
    if (M.swarm) M.swarm.count = M.swarmOutline.count = bills.length;
  }
  function step(dt) {
    const [ix, iz] = input();
    if (ix || iz) { move(hero, HERO_R, ix * HERO_SPEED * dt, iz * HERO_SPEED * dt); hero.face = Math.atan2(ix, iz); }
    const cells = new Map(), key = (x, z) => Math.floor(x / .5) + ',' + Math.floor(z / .5);
    for (const b of bills) { const k = key(b.x, b.z); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(b); }
    for (const b of bills) {
      let dx = hero.x - b.x, dz = hero.z - b.z; const d = Math.hypot(dx, dz);
      if (d > .6) { dx /= d; dz /= d; } else { dx = dz = 0; }
      const cx = Math.floor(b.x / .5), cz = Math.floor(b.z / .5);
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const o of cells.get((cx + i) + ',' + (cz + j)) || []) {
        if (o === b) continue; const ex = b.x - o.x, ez = b.z - o.z, e = Math.hypot(ex, ez);
        if (e > 0 && e < .45) { dx += ex / e * .8; dz += ez / e * .8; }
      }
      const m = Math.hypot(dx, dz) || 1;
      move(b, BILL_R, dx / m * BILL_SPEED * dt, dz / m * BILL_SPEED * dt);
    }
  }

  // ---------------------------------------------------------------- camera and drawing
  const EL = 35 * Math.PI / 180;
  function aim() {
    const wide = state.zoom === 'wide';
    const cx = wide ? (ROOM.x0 + ROOM.x1 + CORRIDOR) / 2 : hero.x, cz = wide ? 0 : hero.z;
    const t = yaw * Math.PI / 180;
    camera.position.set(cx + Math.cos(EL) * 60 * Math.sin(t), Math.sin(EL) * 60, cz + Math.cos(EL) * 60 * Math.cos(t));
    camera.lookAt(cx, 0, cz);

  }
  function resize() {
    const w = stage.clientWidth, h = stage.clientHeight, dpr = Math.min(devicePixelRatio || 1, 2);
    renderer.setPixelRatio(dpr); renderer.setSize(w, h, false);
    renderer.domElement.style.width = w + 'px'; renderer.domElement.style.height = h + 'px';
    target.setSize(Math.floor(w * dpr), Math.floor(h * dpr)); tiltMat.uniforms.px.value.set(1 / (w * dpr), 1 / (h * dpr));
    // Close shows about 11 m of floor across the shorter side; Whole room fits the room and corridor
    const span = state.zoom === 'wide' ? 26 : 11, k = Math.min(w, h * 1.5);
    const halfW = span * w / k / 2, halfH = span * h / k / 2;
    Object.assign(camera, { left: -halfW, right: halfW, top: halfH, bottom: -halfH }); camera.updateProjectionMatrix();
  }
  function applyLook() {
    // 'warm' = Clean 3D's toon steps and outlines, with the diorama's model base, warmer sun and softer shadow edge, no blur
    const d = state.look === 'diorama', warm = state.look === 'warm';
    looks.forEach(l => l.mesh.material = d ? l.diorama : l.clean);
    outlines.forEach(o => o.visible = !d);
    dioramaOnly.forEach(o => o.visible = d || warm);
    renderer.toneMapping = d ? T.ACESFilmicToneMapping : T.NoToneMapping; renderer.toneMappingExposure = d ? 1.25 : 1;
    // one shadow type for both looks (switching it rebuilds every shader); the diorama only widens the soft edge
    sun.shadow.radius = d ? 3 : warm ? 2 : 1;
    renderer.shadowMap.needsUpdate = true;
    sun.color.set(warm ? 0xffe6c4 : 0xfff4e0);
    amb.intensity = d ? .1 : .15; hemi.intensity = d ? .5 : warm ? .45 : .4; sun.intensity = d ? 1.2 : warm ? .85 : .75;
    scene.traverse(o => { if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => m.needsUpdate = true); });
  }
  function draw() {
    aim();
    if (M.artie) { M.artie.position.set(hero.x, 0, hero.z); M.artie.rotation.y = hero.face; }
    bills.forEach((b, i) => { dummy.position.set(b.x, .01, b.z); dummy.rotation.set(0, 0, 0); dummy.scale.set(.75, 1, .5); dummy.updateMatrix(); blobs.setMatrixAt(i, dummy.matrix); });
    dummy.position.set(hero.x, .01, hero.z); dummy.scale.set(.9, 1, .7); dummy.updateMatrix(); blobs.setMatrixAt(bills.length, dummy.matrix);
    blobs.count = bills.length + 1; blobs.instanceMatrix.needsUpdate = true;
    if (M.swarm) {
      bills.forEach((b, i) => {
        dummy.position.set(b.x, 0, b.z); dummy.rotation.set(0, Math.atan2(hero.x - b.x, hero.z - b.z), 0); dummy.scale.setScalar(M.swarmScale); dummy.updateMatrix();
        M.swarm.setMatrixAt(i, dummy.matrix);
      });
      M.swarm.instanceMatrix.needsUpdate = true;
    }
    if (state.look === 'diorama') {
      renderer.setRenderTarget(target); renderer.render(scene, camera);
      stats.calls = renderer.info.render.calls; stats.tris = renderer.info.render.triangles;
      renderer.setRenderTarget(null); renderer.render(post, postCam);
    } else {
      renderer.setRenderTarget(null); renderer.render(scene, camera);
      stats.calls = renderer.info.render.calls; stats.tris = renderer.info.render.triangles;
    }
  }
  function animate(dt) {
    if (!M.mixer) return;
    const [ix, iz] = input(), want = (ix || iz) ? (M.acts.Walking ? 'Walking' : 'Running') : 'Idle';
    if (M.act !== want && M.acts[want]) {
      const next = M.acts[want].reset().play();
      if (M.act) M.acts[M.act].crossFadeTo(next, .2, false);
      M.act = want;
    }
    M.mixer.update(dt); M.swarmTime.value += dt;
  }

  // ---------------------------------------------------------------- frame meter
  const stats = { frames: [], calls: 0, tris: 0 };
  let ready = false;
  function meterText() {
    if (!ready) return;
    const now = performance.now(), recent = stats.frames.filter(f => now - f.t < 2000);
    if (recent.length < 2) return;
    const fps = 1000 / (recent.reduce((s, f) => s + f.dt, 0) / recent.length), worst = Math.max(...recent.map(f => f.dt));
    const cls = fps >= 55 ? 'ok' : fps >= 45 ? 'warn' : 'bad';
    meter.innerHTML = `<b class="${cls}">${Math.round(fps)} fps</b> · ${NAMES[state.look]}<br>worst frame ${Math.round(worst)} ms<br>${bills.length} Bills · ${stats.calls} draw calls<br>${Math.round(stats.tris / 1000)}k triangles`;
  }
  let last = performance.now(), meterAt = 0;
  function frame(now) {
    const dt = Math.min(now - last, 100); last = now;
    stats.frames.push({ t: now, dt }); if (stats.frames.length > 400) stats.frames.splice(0, 100);
    if (yaw !== yawGoal) { const d = yawGoal - yaw; yaw = Math.abs(d) < 1 ? yawGoal : yaw + d * Math.min(1, dt / 120); }
    step(dt / 1000); animate(dt / 1000); draw();
    if (now - meterAt > 250) { meterText(); meterAt = now; }
    requestAnimationFrame(frame);
  }

  // ---------------------------------------------------------------- buttons
  const press = (sel, attr, val) => $$(sel).forEach(b => b.setAttribute('aria-pressed', String(b.dataset[attr] === String(val))));
  function set(opts) {
    const lookChanged = opts.look && opts.look !== state.look;
    Object.assign(state, opts);
    press('[data-look]', 'look', state.look); press('[data-n]', 'n', state.n); press('[data-zoom]', 'zoom', state.zoom);
    if (opts.n !== undefined) spawn(state.n);
    if (lookChanged || opts.init) applyLook();
    resize();
  }
  $$('[data-look]').forEach(b => b.onclick = () => set({ look: b.dataset.look }));
  $$('[data-n]').forEach(b => b.onclick = () => set({ n: +b.dataset.n }));
  $$('[data-zoom]').forEach(b => b.onclick = () => set({ zoom: b.dataset.zoom }));
  $('#turn-l').onclick = () => { yawGoal -= 45; };
  $('#turn-r').onclick = () => { yawGoal += 45; };
  new ResizeObserver(() => renderer && resize()).observe(stage);

  $('#run-btn').onclick = async () => {
    const btn = $('#run-btn'), before = { ...state }, tb = $('#res tbody');
    btn.disabled = true; tb.innerHTML = '';
    const wait = ms => new Promise(r => setTimeout(r, ms));
    for (const look of ['diorama', 'clean', 'warm']) {
      btn.textContent = `Testing ${NAMES[look]}…`;
      hero.x = -1.5; hero.z = .2;
      set({ look, n: 300, zoom: 'close' });
      await wait(1500); stats.frames = [];
      await wait(5500);
      const fr = stats.frames, avg = 1000 / (fr.reduce((s, f) => s + f.dt, 0) / fr.length);
      const sorted = fr.map(f => f.dt).sort((a, b) => a - b), p99 = sorted[Math.floor(sorted.length * .99)] || 0;
      tb.insertAdjacentHTML('beforeend', `<tr><td>${NAMES[look]}</td><td>${Math.round(avg)} fps</td><td>${Math.round(Math.max(...sorted))} ms (99% under ${Math.round(p99)} ms)</td><td>${stats.calls}</td><td>${Math.round(stats.tris / 1000)}k</td></tr>`);
    }
    set(before); btn.textContent = 'Run test again'; btn.disabled = false;
    const gl = renderer.getContext(), dbg = gl.getExtension('WEBGL_debug_renderer_info');
    $('#device').textContent = `Device: ${dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : 'graphics chip not reported'} · screen ${screen.width}×${screen.height} · ${navigator.userAgent.includes('iPhone') ? 'iPhone' : navigator.platform}`;
  };

  // ---------------------------------------------------------------- start
  build(); set({ init: true });
  requestAnimationFrame(frame);
  loadModels().then(() => { ready = true; spawn(state.n); applyLook(); })
    .catch(e => { meter.textContent = 'The models could not load: ' + e.message; console.error(e); });
  window.Look = { set, state, stats, hero, get bills() { return bills; }, get renderer() { return renderer; }, get sun() { return sun; } };
})();
