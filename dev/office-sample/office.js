/* Office sample room, Step 1 (dev page, Dec 14 2026).
   Plain Clean 3D look from dev/stress-3d/?route=1: full screen sharpness, three hard toon steps,
   navy line outlines, warm sun from above and cool floor bounce, one 2048 shadow map, zero blur.
   Units are metres: three.js X right, Z forward toward camera near-right, Y up. */
(() => {
  'use strict';
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const meter = $('#meter'), stage = $('#stage'), budgetNote = $('#budget-note');
  if (!window.THREE) { meter.textContent = 'three.js could not load. Check the connection and reload.'; return; }
  const T = THREE;

  // Devlog palette (same hex values as assets/art-direction/STYLE_GUIDE.md; coffee orange stays with Artie's mug only)
  const P = {
    navy: 0x171c35,
    slate: 0x303750,
    slateLight: 0x526078,
    teal: 0x3e7775,
    sage: 0x83a89a,
    oak: 0xa88b70,
    cream: 0xf2d7a1,
    paper: 0xfff0cf,
    russet: 0x874c3b,
    crt: 0x6fa87a,
    water: 0x5a9db8,
  };

  // Scale from game rules: Artie 1.75 m tall (64 px), Bill 0.984 m tall (36 px)
  const ARTIE_H = 1.75, BILL_H = ARTIE_H * 36 / 64, PX = ARTIE_H / 64;
  const HERO_SPEED = 230 * PX, BILL_SPEED = 84 * PX;
  const ROOM = { x0: -10, x1: 10, z0: -7, z1: 7 }; // 20 x 14 m office
  const CORRIDOR = 2.6;                            // corridor behind the far-right wall
  const DOORS = [[-4.5, -2.5], [2.5, 4.5]];        // two 2.0 m doorways for a clean loop

  const state = { n: 50, zoom: 'close', shade: 'soft' };
  let yaw = -45, yawGoal = -45; // camera at near-left (-x, +z): windows far left, door wall far right

  // ---------------------------------------------------------------- input
  const held = new Set();
  let drag = null;
  addEventListener('keydown', e => {
    const k = e.key.toLowerCase();
    if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
      held.add(k);
      if (document.activeElement === stage) e.preventDefault();
    }
  });
  addEventListener('keyup', e => held.delete(e.key.toLowerCase()));
  addEventListener('blur', () => held.clear());
  stage.addEventListener('pointerdown', e => {
    drag = { x: e.clientX, y: e.clientY, dx: 0, dy: 0 };
    stage.setPointerCapture(e.pointerId);
    stage.focus();
  });
  stage.addEventListener('pointermove', e => {
    if (drag) { drag.dx = e.clientX - drag.x; drag.dy = e.clientY - drag.y; }
  });
  ['pointerup', 'pointercancel'].forEach(t => stage.addEventListener(t, () => drag = null));

  function input() {
    let x = 0, y = 0;
    if (held.has('a') || held.has('arrowleft')) x--;
    if (held.has('d') || held.has('arrowright')) x++;
    if (held.has('w') || held.has('arrowup')) y--;
    if (held.has('s') || held.has('arrowdown')) y++;
    if (drag && Math.hypot(drag.dx, drag.dy) > 12) { x = drag.dx; y = drag.dy; }
    const pad = navigator.getGamepads ? [...navigator.getGamepads()].find(g => g) : null;
    if (pad && Math.hypot(pad.axes[0] || 0, pad.axes[1] || 0) > 0.25) { x = pad.axes[0]; y = pad.axes[1]; }
    const m = Math.hypot(x, y);
    if (!m) return [0, 0];
    x /= m; y /= m;
    const t = yaw * Math.PI / 180;
    return [x * Math.cos(t) + y * Math.sin(t), -x * Math.sin(t) + y * Math.cos(t)];
  }

  // ---------------------------------------------------------------- collision layout (wide lanes >= 3m, min gap >= 1.5m)
  const blockers = []; // [x0, x1, z0, z1]
  function block(x0, x1, z0, z1) { blockers.push([x0, x1, z0, z1]); }
  const free = (x, z, r) => !blockers.some(b => x + r > b[0] && x - r < b[1] && z + r > b[2] && z - r < b[3]);
  const bounds = { x0: ROOM.x0 + 0.4, x1: ROOM.x1 + CORRIDOR - 0.4, z0: ROOM.z0 + 0.4, z1: ROOM.z1 - 0.4 };

  function move(a, r, dx, dz) {
    if (dx && free(a.x + dx, a.z, r)) a.x += dx;
    if (dz && free(a.x, a.z + dz, r)) a.z += dz;
    a.x = Math.max(bounds.x0, Math.min(bounds.x1, a.x));
    a.z = Math.max(bounds.z0, Math.min(bounds.z1, a.z));
  }

  // Desk placements: [x, z, rotY]
  // Local desk: +Z is front (chair side, z in [-0.42, +0.92]), -Z is divider back, X in [-0.90, +0.90]
  const DESKS = [
    // 1. Hero 4:59 workstation at front-left (chair faces near-right +Z, divider on -Z)
    { x: -4.4, z: 4.5, ry: 0, hero: true },
    // 2. Mid-left two-desk island (back-to-back dividers meet cleanly at z = -0.8)
    { x: -5.0, z: -0.38, ry: 0 },
    { x: -5.0, z: -1.22, ry: Math.PI },
    // 3. Back-left window-side desk (tucked against the window sill, facing +Z into room)
    { x: -1.6, z: -6.15, ry: 0 },
    // 4. Center-right two-desk island (back-to-back dividers meet at z = -0.6)
    { x: 1.6, z: -0.18, ry: 0 },
    { x: 1.6, z: -1.02, ry: Math.PI },
    // 5. Far-right desk (open lanes to both doorways and center island)
    { x: 6.4, z: 0.2, ry: 0 },
  ];

  // ---------------------------------------------------------------- three.js Clean 3D setup (matching dev/stress-3d/?route=1)
  let renderer, scene, camera, sun, hemi, ambient;
  const roomMetrics = { calls: 0, tris: 0, materials: 0 };

  // Three hard toon steps (exact Clean 3D gradient texture)
  const toonSteps = (() => {
    const d = new Uint8Array([108, 108, 108, 255, 192, 192, 192, 255, 255, 255, 255, 255]);
    const t = new T.DataTexture(d, 3, 1, T.RGBAFormat);
    t.minFilter = t.magFilter = T.NearestFilter;
    t.generateMipmaps = false;
    t.needsUpdate = true;
    return t;
  })();

  // Palette hex values are sRGB screen colors; convert to linear for Three.js with sRGBEncoding output
  const col = n => new T.Color(n).convertSRGBToLinear();

  // Shared Clean 3D material library (11 materials total, within the 12-material budget)
  const MAT_DEF = {
    mat_oak:         { color: P.oak },
    mat_sage:        { color: P.sage },
    mat_teal:        { color: P.teal },
    mat_navy:        { color: P.navy },
    mat_slate:       { color: P.slate },
    mat_slate_light: { color: P.slateLight },
    mat_cream:       { color: P.cream },
    mat_paper:       { color: P.paper },
    mat_russet:      { color: P.russet },
    mat_crt:         { color: P.crt },
    mat_water:       { color: P.water, transparent: true, opacity: 0.55 },
  };
  const MATS = {};
  for (const [k, def] of Object.entries(MAT_DEF)) {
    MATS[k] = new T.MeshToonMaterial({
      color: col(def.color),
      gradientMap: toonSteps,
      transparent: !!def.transparent,
      opacity: def.opacity ?? 1,
    });
  }
  const edgeMat = new T.LineBasicMaterial({ color: col(P.navy) });

  function checkerTexture(a, b) {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d');
    g.fillStyle = a; g.fillRect(0, 0, 64, 64);
    g.fillStyle = b; g.fillRect(0, 0, 32, 32); g.fillRect(32, 32, 32, 32);
    const t = new T.CanvasTexture(c);
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.magFilter = T.NearestFilter;
    t.minFilter = T.LinearMipMapLinearFilter;
    t.encoding = T.sRGBEncoding;
    t.anisotropy = 4;
    return t;
  }

  // Geometry accumulator: merges all static room, desk and landmark meshes by material into 1 draw call each,
  // plus 1 single merged LineSegments draw call for all Clean 3D navy edge outlines.
  function makeMerger() {
    const buckets = {}; // matKey -> { p: [], n: [] }
    const edgePos = []; // flat xyz pairs for LineSegments
    const v = new T.Vector3(), n = new T.Vector3(), nm = new T.Matrix3();

    function addGeo(geo, matKey, matrix, opts = {}) {
      const b = buckets[matKey] || (buckets[matKey] = { p: [], n: [], cast: opts.cast !== false });
      if (opts.cast === false) b.cast = false;
      const pos = geo.attributes.position;
      const nor = geo.attributes.normal;
      const idx = geo.index;
      nm.getNormalMatrix(matrix);

      const pushVert = i => {
        v.fromBufferAttribute(pos, i).applyMatrix4(matrix);
        b.p.push(v.x, v.y, v.z);
        n.fromBufferAttribute(nor, i).applyMatrix3(nm).normalize();
        b.n.push(n.x, n.y, n.z);
      };
      if (idx) {
        for (let k = 0; k < idx.count; k++) pushVert(idx.getX(k));
      } else {
        for (let i = 0; i < pos.count; i++) pushVert(i);
      }

      if (opts.outline !== false) {
        const eg = new T.EdgesGeometry(geo, opts.edgeAngle ?? 34);
        const ep = eg.attributes.position;
        for (let i = 0; i < ep.count; i++) {
          v.fromBufferAttribute(ep, i).applyMatrix4(matrix);
          edgePos.push(v.x, v.y, v.z);
        }
        eg.dispose();
      }
    }

    function addBox(w, h, d, x, y, z, matKey, opts = {}) {
      const g = new T.BoxGeometry(w, h, d);
      const m = new T.Matrix4().makeTranslation(x, y + h / 2, z);
      addGeo(g, matKey, m, opts);
      g.dispose();
    }

    function addObject(root, placeMatrix, opts = {}) {
      root.updateMatrixWorld(true);
      const m = new T.Matrix4();
      root.traverse(o => {
        if (!o.isMesh) return;
        const mname = (o.material && o.material.name && MATS[o.material.name]) ? o.material.name : 'mat_cream';
        m.multiplyMatrices(placeMatrix, o.matrixWorld);
        addGeo(o.geometry, mname, m, {
          cast: mname !== 'mat_water' && opts.cast !== false,
          outline: opts.outline !== false,
          edgeAngle: opts.edgeAngle ?? 34,
        });
      });
    }

    function finalize() {
      const group = new T.Group();
      let calls = 0, tris = 0, matsUsed = 0;
      for (const [k, b] of Object.entries(buckets)) {
        const geo = new T.BufferGeometry();
        geo.setAttribute('position', new T.Float32BufferAttribute(b.p, 3));
        geo.setAttribute('normal', new T.Float32BufferAttribute(b.n, 3));
        const mesh = new T.Mesh(geo, MATS[k]);
        mesh.castShadow = b.cast;
        mesh.receiveShadow = true;
        group.add(mesh);
        calls++;
        matsUsed++;
        tris += b.p.length / 9;
      }
      if (edgePos.length) {
        const eGeo = new T.BufferGeometry();
        eGeo.setAttribute('position', new T.Float32BufferAttribute(edgePos, 3));
        const lines = new T.LineSegments(eGeo, edgeMat);
        lines.castShadow = false;
        lines.receiveShadow = false;
        group.add(lines);
        calls++;
      }
      return { group, calls, tris: Math.round(tris), matsUsed };
    }

    return { addGeo, addBox, addObject, finalize };
  }

  function buildBaseScene() {
    renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(1);
    renderer.outputEncoding = T.sRGBEncoding;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    stage.appendChild(renderer.domElement);

    scene = new T.Scene();
    scene.background = new T.Color(P.navy);

    // Tight near/far around camera distance (60 m) gives maximum depth precision on iPhone GPUs
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 15, 130);

    // Clean 3D lights: warm from above, cool bounce from the floor, one sun with 2048 shadow map
    ambient = new T.AmbientLight(0xffffff, 0.22);
    scene.add(ambient);
    hemi = new T.HemisphereLight(col(P.paper), col(P.slateLight), 0.52);
    scene.add(hemi);

    const midX = (ROOM.x0 + ROOM.x1 + CORRIDOR) / 2;
    sun = new T.DirectionalLight(0xfff4e0, 0.85);
    sun.position.set(midX - 10, 24, -14);
    sun.target.position.set(midX, 0, 0);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.03;
    Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 15, bottom: -15, near: 6, far: 58 });
    scene.add(sun);
    scene.add(sun.target);

    // Floors sit cleanly side by side (zero overlap, so no depth fighting on iPhone)
    const W = ROOM.x1 - ROOM.x0, D = ROOM.z1 - ROOM.z0;
    const floorGeo = new T.PlaneGeometry(W, D);
    floorGeo.rotateX(-Math.PI / 2);
    const floor = new T.Mesh(floorGeo, MATS.mat_slate);
    floor.receiveShadow = true;
    floor.castShadow = false;
    scene.add(floor);

    const corGeo = new T.PlaneGeometry(CORRIDOR, D);
    corGeo.rotateX(-Math.PI / 2);
    corGeo.translate(ROOM.x1 + CORRIDOR / 2, 0, 0);
    const chk = checkerTexture('#83a89a', '#fff0cf');
    chk.repeat.set(CORRIDOR / 0.65, D / 0.65);
    const corMat = new T.MeshToonMaterial({ map: chk, gradientMap: toonSteps });
    const cor = new T.Mesh(corGeo, corMat);
    cor.receiveShadow = true;
    cor.castShadow = false;
    scene.add(cor);

    // Subtle walk-through floor paper scraps near the jammed copier (no outline, no shadow, polygon offset, 1 merged mesh)
    const scrapMat = new T.MeshToonMaterial({
      color: col(P.paper),
      gradientMap: toonSteps,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    const scraps = [
      [2.2, 5.5, 0.22, 0.16, 0.4],
      [3.9, 5.9, 0.18, 0.14, -0.6],
      [2.6, 6.2, 0.20, 0.15, 0.9],
      [-5.6, 5.4, 0.16, 0.16, 0.3],
    ];
    const sp = [], sn = [], sv = new T.Vector3();
    const smat = new T.Matrix4();
    for (const [sx, sz, sw, sd, rot] of scraps) {
      const sg = new T.PlaneGeometry(sw, sd);
      sg.rotateX(-Math.PI / 2);
      smat.makeRotationY(rot).setPosition(sx, 0.008, sz);
      const pos = sg.attributes.position, idx = sg.index;
      for (let k = 0; k < idx.count; k++) {
        sv.fromBufferAttribute(pos, idx.getX(k)).applyMatrix4(smat);
        sp.push(sv.x, sv.y, sv.z);
        sn.push(0, 1, 0);
      }
      sg.dispose();
    }
    const scrapGeo = new T.BufferGeometry();
    scrapGeo.setAttribute('position', new T.Float32BufferAttribute(sp, 3));
    scrapGeo.setAttribute('normal', new T.Float32BufferAttribute(sn, 3));
    const scrapMesh = new T.Mesh(scrapGeo, scrapMat);
    scrapMesh.receiveShadow = true;
    scrapMesh.castShadow = false;
    scene.add(scrapMesh);
  }

  function buildRoomShellAndProps(deskScene, propsScene) {
    const merger = makeMerger();
    const W = ROOM.x1 - ROOM.x0, D = ROOM.z1 - ROOM.z0;
    const wallT = 0.24, wallH = 2.65;

    // 1. Far-left wall (z = -7): low sill, window bank with mullions, blinds, header beam
    merger.addBox(W + wallT, 0.88, wallT, 0, 0, ROOM.z0 - wallT / 2, 'mat_slate_light');
    merger.addBox(W + wallT, 0.06, wallT + 0.08, 0, 0.88, ROOM.z0 - wallT / 2, 'mat_oak'); // pine sill ledge
    merger.addBox(W + wallT, wallH - 2.25, wallT, 0, 2.25, ROOM.z0 - wallT / 2, 'mat_slate_light');
    // Window posts every 2.5 m
    for (let x = ROOM.x0; x <= ROOM.x1 + 0.01; x += 2.5) {
      merger.addBox(0.14, 1.37, wallT + 0.02, x, 0.88, ROOM.z0 - wallT / 2, 'mat_slate_light');
    }
    // Tilted venetian blinds along top half of window bay
    for (let y = 1.62; y < 2.22; y += 0.15) {
      merger.addBox(W - 0.16, 0.025, 0.05, 0, y, ROOM.z0 + 0.01, 'mat_cream', { outline: false, cast: false });
    }
    // Window glass pane (translucent, no shadow cast, no outline)
    merger.addBox(W - 0.1, 1.32, 0.04, 0, 0.92, ROOM.z0 - wallT / 2, 'mat_water', { outline: false, cast: false });
    block(ROOM.x0 - 1, ROOM.x1 + CORRIDOR + 1, ROOM.z0 - 1, ROOM.z0);

    // 2. Far-right wall (x = +10): teal wainscot below, chair rail, cream plaster above, 2 doorways
    const segs = [[ROOM.z0, DOORS[0][0]], [DOORS[0][1], DOORS[1][0]], [DOORS[1][1], ROOM.z1]];
    for (const [a, b] of segs) {
      const len = b - a, mid = (a + b) / 2;
      merger.addBox(wallT, 1.02, len, ROOM.x1 + wallT / 2, 0, mid, 'mat_teal');
      merger.addBox(wallT + 0.04, 0.06, len, ROOM.x1 + wallT / 2, 1.02, mid, 'mat_slate_light');
      merger.addBox(wallT, wallH - 1.08, len, ROOM.x1 + wallT / 2, 1.08, mid, 'mat_cream');
      block(ROOM.x1, ROOM.x1 + wallT, a, b);
    }
    // Doorway lintels and dark navy door jambs
    for (const [a, b] of DOORS) {
      const len = b - a, mid = (a + b) / 2;
      merger.addBox(wallT + 0.02, wallH - 2.18, len, ROOM.x1 + wallT / 2, 2.18, mid, 'mat_cream');
      merger.addBox(wallT + 0.06, 0.07, len + 0.14, ROOM.x1 + wallT / 2, 2.14, mid, 'mat_slate');
      merger.addBox(wallT + 0.06, 2.18, 0.07, ROOM.x1 + wallT / 2, 0, a + 0.035, 'mat_slate');
      merger.addBox(wallT + 0.06, 2.18, 0.07, ROOM.x1 + wallT / 2, 0, b - 0.035, 'mat_slate');
    }

    // 3. Corridor back & end walls (x = +12.6, z = -7, z = +7)
    merger.addBox(wallT, 1.02, D + wallT * 2, ROOM.x1 + CORRIDOR + wallT / 2, 0, 0, 'mat_teal');
    merger.addBox(wallT + 0.04, 0.06, D + wallT * 2, ROOM.x1 + CORRIDOR + wallT / 2, 1.02, 0, 'mat_slate_light');
    merger.addBox(wallT, wallH - 1.08, D + wallT * 2, ROOM.x1 + CORRIDOR + wallT / 2, 1.08, 0, 'mat_cream');
    // Corridor far-left closing wall (at z = -7)
    merger.addBox(CORRIDOR + wallT, 1.02, wallT, ROOM.x1 + CORRIDOR / 2, 0, ROOM.z0 - wallT / 2, 'mat_teal');
    merger.addBox(CORRIDOR + wallT, wallH - 1.02, wallT, ROOM.x1 + CORRIDOR / 2, 1.02, ROOM.z0 - wallT / 2, 'mat_cream');
    // Low cut-away curb along near edges (never blocks Artie or swarm, frames room like v3 paintings)
    const curbH = 0.22;
    merger.addBox(W + CORRIDOR + wallT * 2, curbH, wallT, CORRIDOR / 2, 0, ROOM.z1 + wallT / 2, 'mat_slate_light');
    merger.addBox(wallT, curbH, D + wallT * 2, ROOM.x0 - wallT / 2, 0, 0, 'mat_slate_light');
    block(ROOM.x1 + CORRIDOR, ROOM.x1 + CORRIDOR + 1, ROOM.z0 - 1, ROOM.z1 + 1);

    // 4. Place all 7 light 4:59 desks
    const mat4 = new T.Matrix4();
    const q = new T.Quaternion();
    const sc = new T.Vector3(1, 1, 1);
    for (const d of DESKS) {
      q.setFromAxisAngle(new T.Vector3(0, 1, 0), d.ry);
      mat4.compose(new T.Vector3(d.x, 0, d.z), q, sc);
      merger.addObject(deskScene, mat4, { edgeAngle: 35 });
      // Footprint box covering desktop + tucked chair
      if (Math.abs(d.ry) < 0.1) {
        block(d.x - 0.92, d.x + 0.92, d.z - 0.44, d.z + 0.88);
      } else {
        block(d.x - 0.92, d.x + 0.92, d.z - 0.88, d.z + 0.44);
      }
    }

    // 5. Extract named landmark/prop sub-groups from office-props.glb
    const propGroups = {};
    propsScene.traverse(o => {
      if (!o.isMesh) return;
      for (const key of ['landmark_copier', 'landmark_mailsorter', 'landmark_cooler', 'prop_plant', 'prop_boxes', 'prop_wilted_plant']) {
        if (o.name.startsWith(key)) {
          if (!propGroups[key]) propGroups[key] = new T.Group();
          propGroups[key].add(o.clone());
          break;
        }
      }
    });

    function placeProp(key, x, y, z, ry, fp) {
      const grp = propGroups[key];
      if (!grp) return;
      q.setFromAxisAngle(new T.Vector3(0, 1, 0), ry);
      mat4.compose(new T.Vector3(x, y, z), q, sc);
      merger.addObject(grp, mat4, { edgeAngle: 35 });
      if (fp) block(x - fp[0], x + fp[0], z - fp[1], z + fp[1]);
    }

    // Hero wilted plant on front-left 4:59 desk (top-left corner of desk)
    placeProp('prop_wilted_plant', -4.4 - 0.72, 0.76, 4.5 + 0.14, 0.3, null);

    // Landmark 1: Jammed copier with zigzag paper spill (front-right, facing +Z / near-left)
    placeProp('landmark_copier', 3.2, 0, 4.4, 0, [0.46, 0.42]);

    // Landmark 2: Tall mail sorter with cubbies & envelope crest (far-left by windows, facing +Z into room like v3)
    placeProp('landmark_mailsorter', -8.35, 0, -6.35, 0, [0.88, 0.36]);

    // Landmark 3: Water cooler + spare jug (between the two corridor doors, facing -X into room)
    placeProp('landmark_cooler', 9.55, 0, 0.0, -Math.PI / 2, [0.30, 0.56]);

    // Breakable potted plants & archive box stacks (hero height or lower, cream rim highlight on top)
    placeProp('prop_boxes', 4.35, 0, 4.35, -0.15, [0.28, 0.25]);
    placeProp('prop_boxes', 4.6, 0, -6.35, 0.1, [0.28, 0.25]);
    placeProp('prop_plant', 9.35, 0, 5.85, 0.4, [0.26, 0.26]);
    placeProp('prop_plant', 11.4, 0, -5.85, 0.2, [0.26, 0.26]);
    placeProp('prop_plant', 11.4, 0, 5.85, 1.1, [0.26, 0.26]);

    const built = merger.finalize();
    scene.add(built.group);

    // +2 floor meshes (room carpet + corridor checker) + 1 merged paper-scraps mesh
    roomMetrics.calls = built.calls + 3;
    roomMetrics.tris = built.tris + 12;
    roomMetrics.materials = built.matsUsed + 1; // +1 for corridor checker material
    budgetNote.innerHTML =
      `<b>Room budget check:</b> ${roomMetrics.calls} draw calls (limit 30) · ` +
      `${roomMetrics.tris.toLocaleString()} triangles (limit 150,000) · ` +
      `${roomMetrics.materials} materials (limit 12) · 0.51 MB models (limit 5 MB).`;
  }

  // ---------------------------------------------------------------- characters (Artie v07 + Swarm Bill)
  const M = { artie: null, mixer: null, acts: {}, act: null, swarm: null, swarmTime: { value: 0 }, swarmMode: { value: 1 }, swarmScale: 1 };
  const hero = { x: -1.4, z: 1.2, face: 0.4 };
  let bills = [];
  const dummy = new T.Object3D();

  function toonOf(m, extra = {}) {
    return new T.MeshToonMaterial(Object.assign({
      color: m.color ? m.color.clone() : new T.Color(1, 1, 1),
      map: m.map || null,
      gradientMap: toonSteps,
      vertexColors: !!m.vertexColors,
      side: m.side,
      transparent: !!m.transparent,
      opacity: m.opacity ?? 1,
    }, extra));
  }

  function placeArtie(gltf) {
    const a = gltf.scene;
    const box = new T.Box3().setFromObject(a);
    a.scale.setScalar(ARTIE_H / (box.max.y - box.min.y));
    a.traverse(o => {
      if (!o.isMesh) return;
      o.castShadow = true;
      o.receiveShadow = false;
      o.frustumCulled = false;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      mats.forEach(m => { if (m.map) m.map.encoding = T.sRGBEncoding; });
      const toon = mats.map(m => toonOf(m, { skinning: !!o.isSkinnedMesh }));
      o.material = Array.isArray(o.material) ? toon : toon[0];
    });
    scene.add(a);
    M.artie = a;
    M.mixer = new T.AnimationMixer(a);
    for (const c of gltf.animations) M.acts[c.name] = M.mixer.clipAction(c);
  }

  function makeSwarm(src) {
    let mesh = null;
    src.traverse(o => { if (o.isMesh && !mesh) mesh = o; });
    const geo = mesh.geometry.clone();
    const phase = new Float32Array(300);
    for (let i = 0; i < 300; i++) phase[i] = Math.random();
    geo.setAttribute('aBillPhase', new T.InstancedBufferAttribute(phase, 1));
    const u = { time: M.swarmTime, mode: M.swarmMode };
    const mat = BillSwarmMotion.makeMaterial(T, new T.MeshToonMaterial({
      vertexColors: true,
      side: T.DoubleSide,
      gradientMap: toonSteps,
    }), u);
    const im = new T.InstancedMesh(geo, mat, 300);
    im.customDepthMaterial = BillSwarmMotion.makeMaterial(T, new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }), u);
    const box = new T.Box3().setFromBufferAttribute(geo.attributes.position);
    M.swarmScale = BILL_H / (box.max.y - box.min.y);
    im.count = 0;
    im.castShadow = true;
    im.receiveShadow = false;
    im.frustumCulled = false;
    scene.add(im);
    M.swarm = im;
  }

  function loadModels() {
    const loader = new T.GLTFLoader();
    const got = {};
    const total = 231800 + 304000 + 15310492 + 38120;
    const note = () => {
      const mb = Object.values(got).reduce((a, b) => a + b, 0) / 1048576;
      meter.textContent = `Loading office kit and characters... ${mb.toFixed(1)} of ${(total / 1048576).toFixed(1)} MB`;
    };
    const load = (url, key) => new Promise((ok, fail) => loader.load(url, ok, e => { got[key] = e.loaded; note(); }, fail));
    return Promise.all([
      load('models/desk-459-light.glb', 'desk'),
      load('models/office-props.glb', 'props'),
      load('../stress-3d/models/artie.glb', 'artie'),
      load('../stress-3d/models/bill-swarm.glb', 'bill'),
    ]).then(([desk, props, artie, bill]) => {
      buildRoomShellAndProps(desk.scene, props.scene);
      placeArtie(artie);
      makeSwarm(bill.scene);
      applyShade();
    });
  }

  // ---------------------------------------------------------------- swarm simulation
  function mulberry(seed) {
    return () => {
      seed |= 0; seed = seed + 0x6D2B79F5 | 0;
      let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  const BILL_R = 0.22, HERO_R = 0.30;

  function spawn(n) {
    const rnd = mulberry(459);
    bills = [];
    let tries = 0;
    while (bills.length < n && tries++ < 30000) {
      const x = bounds.x0 + rnd() * (bounds.x1 - bounds.x0);
      const z = bounds.z0 + rnd() * (bounds.z1 - bounds.z0);
      if (Math.hypot(x - hero.x, z - hero.z) < 3.6 || !free(x, z, BILL_R)) continue;
      if (bills.some(b => Math.abs(b.x - x) < 0.44 && Math.abs(b.z - z) < 0.44) && tries < 25000) continue;
      bills.push({ x, z });
    }
    if (M.swarm) M.swarm.count = bills.length;
  }

  function step(dt) {
    const [ix, iz] = input();
    if (ix || iz) {
      move(hero, HERO_R, ix * HERO_SPEED * dt, iz * HERO_SPEED * dt);
      hero.face = Math.atan2(ix, iz);
    }
    const cells = new Map();
    const key = (x, z) => Math.floor(x / 0.5) + ',' + Math.floor(z / 0.5);
    for (const b of bills) {
      const k = key(b.x, b.z);
      if (!cells.has(k)) cells.set(k, []);
      cells.get(k).push(b);
    }
    for (const b of bills) {
      let dx = hero.x - b.x, dz = hero.z - b.z;
      const d = Math.hypot(dx, dz);
      if (d > 0.65) { dx /= d; dz /= d; } else { dx = dz = 0; }
      const cx = Math.floor(b.x / 0.5), cz = Math.floor(b.z / 0.5);
      for (let i = -1; i <= 1; i++) {
        for (let j = -1; j <= 1; j++) {
          for (const o of cells.get((cx + i) + ',' + (cz + j)) || []) {
            if (o === b) continue;
            const ex = b.x - o.x, ez = b.z - o.z, e = Math.hypot(ex, ez);
            if (e > 0 && e < 0.45) { dx += ex / e * 0.8; dz += ez / e * 0.8; }
          }
        }
      }
      const m = Math.hypot(dx, dz) || 1;
      move(b, BILL_R, dx / m * BILL_SPEED * dt, dz / m * BILL_SPEED * dt);
    }
  }

  // ---------------------------------------------------------------- camera and render loop
  const EL = 35 * Math.PI / 180;
  function aim() {
    const wide = state.zoom === 'wide';
    const cx = wide ? (ROOM.x0 + ROOM.x1 + CORRIDOR) / 2 - 0.2 : hero.x;
    const cz = wide ? -0.45 : hero.z;
    const t = yaw * Math.PI / 180;
    camera.position.set(
      cx + Math.cos(EL) * 60 * Math.sin(t),
      Math.sin(EL) * 60,
      cz + Math.cos(EL) * 60 * Math.cos(t)
    );
    camera.lookAt(cx, 0, cz);
  }

  function resize() {
    const w = stage.clientWidth, h = stage.clientHeight;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    renderer.setSize(Math.ceil(w * dpr), Math.ceil(h * dpr), false);
    renderer.domElement.style.width = w + 'px';
    renderer.domElement.style.height = h + 'px';
    const span = state.zoom === 'wide' ? 26.5 : 11;
    const k = Math.min(w, h * 1.5);
    const halfW = span * w / k / 2;
    const halfH = span * h / k / 2;
    Object.assign(camera, { left: -halfW, right: halfW, top: halfH, bottom: -halfH });
    camera.updateProjectionMatrix();
  }

  function draw() {
    aim();
    if (M.artie) {
      M.artie.position.set(hero.x, 0, hero.z);
      M.artie.rotation.y = hero.face;
    }
    if (M.swarm) {
      for (let i = 0; i < bills.length; i++) {
        const b = bills[i];
        dummy.position.set(b.x, 0, b.z);
        dummy.rotation.set(0, Math.atan2(hero.x - b.x, hero.z - b.z), 0);
        dummy.scale.setScalar(M.swarmScale);
        dummy.updateMatrix();
        M.swarm.setMatrixAt(i, dummy.matrix);
      }
      M.swarm.instanceMatrix.needsUpdate = true;
    }
    renderer.render(scene, camera);
    stats.calls = renderer.info.render.calls;
    stats.tris = renderer.info.render.triangles;
  }

  function animate(dt) {
    if (!M.mixer) return;
    const [ix, iz] = input();
    const want = (ix || iz) ? (M.acts.Walking ? 'Walking' : 'Running') : 'Idle';
    if (M.act !== want && M.acts[want]) {
      const next = M.acts[want].reset().play();
      if (M.act) M.acts[M.act].crossFadeTo(next, 0.2, false);
      M.act = want;
    }
    M.mixer.update(dt);
    M.swarmTime.value += dt;
  }

  // ---------------------------------------------------------------- frame meter
  const stats = { frames: [], calls: 0, tris: 0 };
  let ready = false;
  function meterText() {
    if (!ready) return;
    const now = performance.now(), recent = stats.frames.filter(f => now - f.t < 2000);
    if (recent.length < 2) return;
    const fps = 1000 / (recent.reduce((s, f) => s + f.dt, 0) / recent.length);
    const worst = Math.max(...recent.map(f => f.dt));
    const cls = fps >= 55 ? 'ok' : fps >= 45 ? 'warn' : 'bad';
    meter.innerHTML =
      `<b class="${cls}">${Math.round(fps)} fps</b> · Clean 3D<br>` +
      `worst frame ${Math.round(worst)} ms<br>` +
      `${bills.length} Bills · ${stats.calls} draw calls (${roomMetrics.calls} room)<br>` +
      `${Math.round(stats.tris / 1000)}k tris (${Math.round(roomMetrics.tris / 1000)}k room)`;
  }

  let last = performance.now(), meterAt = 0;
  function frame(now) {
    const dt = Math.min(now - last, 100);
    last = now;
    stats.frames.push({ t: now, dt });
    if (stats.frames.length > 400) stats.frames.splice(0, 100);
    if (yaw !== yawGoal) {
      const d = yawGoal - yaw;
      yaw = Math.abs(d) < 1 ? yawGoal : yaw + d * Math.min(1, dt / 120);
    }
    step(dt / 1000);
    animate(dt / 1000);
    draw();
    if (now - meterAt > 250) { meterText(); meterAt = now; }
    requestAnimationFrame(frame);
  }

  // ---------------------------------------------------------------- buttons
  const press = (sel, attr, val) => $$(sel).forEach(b => b.setAttribute('aria-pressed', String(b.dataset[attr] === String(val))));
  // Shading compare (Claude, Dec 14): 'soft' = this page's own setup (accurate screen color, warm sun),
  // 'punchy' = the Route 1 swarm test's setup (no screen-color step, white sun, more flat fill), same models.
  const shadeOrig = new Map();
  function applyShade() {
    if (!scene) return;
    const punchy = state.shade === 'punchy';
    scene.traverse(o => {
      const list = o.isLight ? [o] : o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
      for (const m of list) {
        if (!shadeOrig.has(m)) shadeOrig.set(m, { c: m.color && m.color.clone(), g: m.groundColor && m.groundColor.clone(), i: m.intensity });
        const o0 = shadeOrig.get(m);
        if (o0.c) { m.color.copy(o0.c); if (punchy && !m.isLight) m.color.convertLinearToSRGB(); }
        if (o0.g) { m.groundColor.copy(o0.g); if (punchy) m.groundColor.convertLinearToSRGB(); }
        if (!m.isLight) m.needsUpdate = true;
      }
    });
    if (punchy) {
      ambient.intensity = 0.35; hemi.intensity = 0.45;
      sun.color.set(0xffffff); sun.intensity = 0.8;
      hemi.color.copy(shadeOrig.get(hemi).c).convertLinearToSRGB();
    } else {
      for (const l of [ambient, hemi, sun]) l.intensity = shadeOrig.get(l).i;
    }
    renderer.outputEncoding = punchy ? T.LinearEncoding : T.sRGBEncoding;
  }

  function set(opts) {
    Object.assign(state, opts);
    press('[data-n]', 'n', state.n);
    press('[data-zoom]', 'zoom', state.zoom);
    press('[data-shade]', 'shade', state.shade);
    if (opts.shade !== undefined) applyShade();
    if (opts.n !== undefined && ready) spawn(state.n);
    resize();
  }
  $$('[data-n]').forEach(b => b.onclick = () => set({ n: +b.dataset.n }));
  $$('[data-zoom]').forEach(b => b.onclick = () => set({ zoom: b.dataset.zoom }));
  $$('[data-shade]').forEach(b => b.onclick = () => set({ shade: b.dataset.shade }));
  $('#turn-l').onclick = () => { yawGoal -= 45; };
  $('#turn-r').onclick = () => { yawGoal += 45; };
  new ResizeObserver(() => renderer && resize()).observe(stage);

  $('#run-btn').onclick = async () => {
    const btn = $('#run-btn'), before = { ...state }, tb = $('#res tbody');
    btn.disabled = true;
    tb.innerHTML = '';
    const wait = ms => new Promise(r => setTimeout(r, ms));
    for (const n of [16, 50, 150, 300]) {
      btn.textContent = `Testing ${n} Bills...`;
      hero.x = -1.4; hero.z = 1.2;
      set({ n, zoom: 'close' });
      await wait(1500);
      stats.frames = [];
      await wait(5500);
      const fr = stats.frames;
      const avg = 1000 / (fr.reduce((s, f) => s + f.dt, 0) / fr.length);
      const sorted = fr.map(f => f.dt).sort((a, b) => a - b);
      const p99 = sorted[Math.floor(sorted.length * 0.99)] || 0;
      tb.insertAdjacentHTML(
        'beforeend',
        `<tr><td>${n}</td><td>${Math.round(avg)} fps</td><td>${Math.round(Math.max(...sorted))} ms (99% under ${Math.round(p99)} ms)</td><td>${stats.calls}</td><td>${Math.round(stats.tris / 1000)}k</td></tr>`
      );
    }
    set(before);
    btn.textContent = 'Run test again';
    btn.disabled = false;
    const gl = renderer.getContext(), dbg = gl.getExtension('WEBGL_debug_renderer_info');
    $('#device').textContent =
      `Device: ${dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : 'graphics chip not reported'} · ` +
      `screen ${screen.width}x${screen.height} · ${navigator.userAgent.includes('iPhone') ? 'iPhone' : navigator.platform}`;
  };

  // ---------------------------------------------------------------- start
  buildBaseScene();
  set({});
  requestAnimationFrame(frame);
  loadModels().then(() => {
    ready = true;
    spawn(state.n);
    resize();
  }).catch(e => {
    meter.textContent = 'The models could not load: ' + e.message;
    console.error(e);
  });

  window.OfficeSample = { set, state, stats, roomMetrics, hero, get bills() { return bills; }, get renderer() { return renderer; } };
})();
