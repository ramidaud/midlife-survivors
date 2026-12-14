/* 3D swarm stress test (dev page, Dec 13 2026). View E from the look test: three.js r128, iso camera (45 degrees round,
   30 degrees down), the look-test blockout, and the game's real pixel hero and Bills standing in it as flat sprites.
   World coordinates are the game's (x right, y down, px). three.js: X = x, Z = y, Y = height. */
(() => {
  'use strict';
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const meter = $('#meter'), stage = $('#stage');
  if (!window.THREE) { meter.textContent = 'three.js could not load. Check the connection and reload.'; return; }
  const T = THREE;
  const HERO_SPEED = 230, BILL_SPEED = 84;          // src/data/player.js, src/data/enemies.js (bill)
  const START = [-704, -480];
  const ROOM_STEP = [768, 576];                     // spacing of the copies in "9 rooms"
  // ?route=1 is the "full 3D" example: the hero and Bills become 3D models too, and the camera can turn.
  const ROUTE1 = new URLSearchParams(location.search).get('route') === '1';
  // look: 'pixel' = palette filter at game pixels (route 3), 'clean' = full-resolution 3D with stepped shading and outlines,
  // 'chunky' = the same 3D drawn at a third of the resolution and enlarged with hard edges
  // chars (route 1): 'boxes' = blockout boxes, 'animated' = ChatGPT's real Artie and Bill, each Bill its own animated copy,
  // 'frozen' = real Bill merged into one still shape and drawn all at once (shows the triangle cost without the animation cost)
  // 'swarm' = ChatGPT's Swarm Bill (one piece, 1,074 triangles), every Bill in one draw, the waddle done on the graphics chip
  const GAME_ARTIE = ROUTE1 && new URLSearchParams(location.search).get('artie') === 'game';
  const state = { chars: GAME_ARTIE ? 'swarm' : 'boxes', n: GAME_ARTIE ? 300 : ROUTE1 ? 50 : 150, zoom: 2, cut: true, rooms: false, merged: true, look: ROUTE1 ? 'clean' : 'pixel' };
  let yaw = 45, yawGoal = 45;   // camera turn in degrees; 45 is the iso corner view

  // ---------------------------------------------------------------- input: screen directions, turned onto the diamond like view C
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
    const t = yaw * Math.PI / 180;   // screen directions follow the camera's turn (45 degrees = the diamond, like view C)
    return [x * Math.cos(t) + y * Math.sin(t), -x * Math.sin(t) + y * Math.cos(t)];
  }

  // ---------------------------------------------------------------- collision (the look test's footprints)
  const hit = (a, b) => a[0] < b[1] && a[1] > b[0] && a[2] < b[3] && a[3] > b[2];
  const shift = (fp, x, y) => [fp[0] + x, fp[1] + x, fp[2] + y, fp[3] + y];
  let ROOM, blockers = [], bounds, heroFp, billFp;
  // A coarse grid of blockers so 300 Bills can check collisions cheaply
  const CELL = 64; let grid = new Map();
  function indexBlockers() {
    grid = new Map();
    blockers.forEach((b, i) => {
      for (let gx = Math.floor(b[0] / CELL); gx <= Math.floor(b[1] / CELL); gx++)
        for (let gy = Math.floor(b[2] / CELL); gy <= Math.floor(b[3] / CELL); gy++) {
          const k = gx + ',' + gy; if (!grid.has(k)) grid.set(k, []); grid.get(k).push(i);
        }
    });
  }
  function free(fp) {
    const seen = new Set();
    for (let gx = Math.floor(fp[0] / CELL); gx <= Math.floor(fp[1] / CELL); gx++)
      for (let gy = Math.floor(fp[2] / CELL); gy <= Math.floor(fp[3] / CELL); gy++)
        for (const i of grid.get(gx + ',' + gy) || []) { if (seen.has(i)) continue; seen.add(i); if (hit(fp, blockers[i])) return false; }
    return true;
  }
  function move(a, fp, dx, dy) {
    if (dx && free(shift(fp, a.x + dx, a.y))) a.x += dx;
    if (dy && free(shift(fp, a.x, a.y + dy))) a.y += dy;
    a.x = Math.max(bounds[0], Math.min(bounds[1], a.x)); a.y = Math.max(bounds[2], Math.min(bounds[3], a.y));
  }

  // ---------------------------------------------------------------- three.js scene
  let hero3d = null, bill3d = null, edgeMat, swapMats, hemi, ambient;
  let renderer, scene, camera, sun, target, post, postCam, heroMesh, billMesh, shadowMesh, roomSets = {};
  const hero = { x: START[0], y: START[1] }; let bills = [];
  const dummy = new T.Object3D();

  function mulberry(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  function build() {
    renderer = new T.WebGLRenderer({ antialias: ROUTE1, powerPreference: 'high-performance' });
    renderer.setPixelRatio(1); renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
    stage.appendChild(renderer.domElement);
    scene = new T.Scene(); scene.background = new T.Color(ROOM.palette.void);
    // Two material sets per color: plain (for the palette filter) and toon (three hard shading steps, for the 3D looks)
    const steps = new Uint8Array([110, 110, 110, 255, 190, 190, 190, 255, 255, 255, 255, 255]);
    const gradient = new T.DataTexture(steps, 3, 1, T.RGBAFormat); gradient.minFilter = gradient.magFilter = T.NearestFilter; gradient.needsUpdate = true;
    const mats = {};
    const mat = name => {
      if (!mats[name]) {
        const color = ROOM.palette[ROOM.ramps[name][2]], mid = ROOM.palette[ROOM.ramps[name][1]];   // toon uses the middle tone: the light adds the highlight
        mats[name] = { plain: new T.MeshLambertMaterial({ color }), toon: new T.MeshToonMaterial({ color: mid, gradientMap: gradient }) };
        mats[name].plain.userData.pair = mats[name].toon.userData.pair = mats[name];
      }
      return mats[name].plain;
    };
    edgeMat = new T.LineBasicMaterial({ color: ROOM.palette.navy });
    swapMats = toon => scene.traverse(o => {
      if (!o.isMesh || !o.material) return;
      const pick = m => (m && m.userData && m.userData.pair) ? (toon ? m.userData.pair.toon : m.userData.pair.plain) : m;
      o.material = Array.isArray(o.material) ? o.material.map(pick) : pick(o.material);
    });
    // Boxes, either merged into one geometry per material (few draw calls) or one mesh per box (the look test's way)
    const offsets = [];
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) offsets.push([i * ROOM_STEP[0], j * ROOM_STEP[1], i === 0 && j === 0]);
    const near = o => o.kind === 'wall' && (o.side === 's' || o.side === 'e');
    const sets = { base: [], full: [], cut: [] };
    for (const o of ROOM.objects) {
      const set = !near(o) ? 'base' : o.id.includes('_cut_') ? 'cut' : 'full';
      if (o.kind === 'wall' && !near(o) && o.id.includes('_cut_')) continue;
      for (const q of o.parts) sets[set].push(q);
    }
    const boxGeo = ([x0, x1, y0, y1, z0, z1], ox, oy) => {
      const g = new T.BoxGeometry(x1 - x0, z1 - z0, y1 - y0);
      g.translate((x0 + x1) / 2 + ox, (z0 + z1) / 2, (y0 + y1) / 2 + oy); return g;
    };
    function merged(parts, center) {
      // one BufferGeometry per material: walk each box's 6 faces (+x,-x,+y top,-y,+z,-z) into the material's arrays
      const acc = {};
      const addFace = (name, g, grp) => {
        const a = acc[name] || (acc[name] = { p: [], n: [] });
        const pos = g.attributes.position.array, nor = g.attributes.normal.array, idx = g.index.array;
        for (let k = grp.start; k < grp.start + grp.count; k++) { const v = idx[k] * 3; a.p.push(pos[v], pos[v + 1], pos[v + 2]); a.n.push(nor[v], nor[v + 1], nor[v + 2]); }
      };
      for (const [ox, oy, isCenter] of offsets) {
        if (center !== undefined && center !== isCenter) continue;
        for (const q of parts) {
          const g = boxGeo(q, ox, oy), [, , , , , , mt, ms] = q;
          g.groups.forEach((grp, gi) => addFace(gi === 2 ? mt : ms, g, grp)); g.dispose();
        }
      }
      const group = new T.Group();
      for (const [name, a] of Object.entries(acc)) {
        const geo = new T.BufferGeometry();
        geo.setAttribute('position', new T.Float32BufferAttribute(a.p, 3)); geo.setAttribute('normal', new T.Float32BufferAttribute(a.n, 3));
        const m = new T.Mesh(geo, mat(name)); m.castShadow = m.receiveShadow = true; group.add(m);
        if (ROUTE1) { const e = new T.LineSegments(new T.EdgesGeometry(geo, 30), edgeMat); e.userData.edge = true; group.add(e); }   // outlines on every box edge
      }
      return group;
    }
    function separate(parts, center) {
      const group = new T.Group();
      for (const [ox, oy, isCenter] of offsets) {
        if (center !== undefined && center !== isCenter) continue;
        for (const q of parts) {
          const m = new T.Mesh(boxGeo(q, ox, oy), [mat(q[7]), mat(q[7]), mat(q[6]), mat(q[7]), mat(q[7]), mat(q[7])]);
          m.castShadow = m.receiveShadow = true; group.add(m);
        }
      }
      return group;
    }
    // every combination built once, shown or hidden by the buttons
    for (const kind of ['merged', 'separate']) for (const which of ['center', 'around']) for (const set of ['base', 'full', 'cut']) {
      const g = (kind === 'merged' ? merged : separate)(sets[set], which === 'center');
      roomSets[[kind, which, set].join('/')] = g; scene.add(g);
    }
    // floors
    const r = ROOM.room, [x0, x1, y0, y1] = r.interior;
    const floors = new T.Group(); scene.add(floors);
    for (const [ox, oy, isCenter] of offsets) {
      const f = new T.Mesh(new T.PlaneGeometry(x1 - x0 + 2 * r.wallT, y1 - y0 + 2 * r.wallT), mat('carpet'));
      f.rotation.x = -Math.PI / 2; f.position.set((x0 + x1) / 2 + ox, 0, (y0 + y1) / 2 + oy); f.receiveShadow = true; f.userData.center = isCenter; floors.add(f);
      for (const [a, b, c, d] of r.corridors) {
        const p = new T.Mesh(new T.PlaneGeometry(b - a, d - c), mat('woodfloor')); p.rotation.x = -Math.PI / 2;
        p.position.set((a + b) / 2 + ox, 0, (c + d) / 2 + oy); p.receiveShadow = true; p.userData.center = isCenter; floors.add(p);
      }
    }
    roomSets.floors = floors;
    // light from the top-left of the screen; the shadow map follows the hero
    ambient = new T.AmbientLight(0xffffff, .6); scene.add(ambient);
    hemi = new T.HemisphereLight(ROOM.palette.paper, ROOM.palette.slate, 0); scene.add(hemi);   // warm from above, cool from the floor
    sun = new T.DirectionalLight(0xffffff, .7); scene.add(sun.target);
    sun.castShadow = true; sun.shadow.mapSize.set(ROUTE1 ? 2048 : 1024, ROUTE1 ? 2048 : 1024); sun.shadow.radius = 3;
    sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.6;   // stops the striped self-shadow ("shadow acne") on flat faces
    Object.assign(sun.shadow.camera, { left: -500, right: 500, top: 500, bottom: -500, near: 1, far: 2000 }); scene.add(sun);
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 1, 4000);
    // sprites: flat pictures turned to face the camera, standing on their foot point
    const loader = new T.TextureLoader();
    const tex = src => { const t = loader.load(src); t.magFilter = T.NearestFilter; t.minFilter = T.NearestFilter; t.generateMipmaps = false; return t; };
    // one world px reads as sqrt(2) screen px across in this camera, so a w px picture is w / sqrt(2) world units wide
    const spriteGeo = (w, h) => { const g = new T.PlaneGeometry(w / Math.SQRT2, h / Math.SQRT2); g.translate(0, h / Math.SQRT2 / 2, 0); return g; };
    const spriteMat = t => new T.MeshBasicMaterial({ map: t, alphaTest: .5, side: T.DoubleSide });
    heroMesh = new T.Mesh(spriteGeo(56, 60), spriteMat(tex('../look-test/today/hero.png'))); scene.add(heroMesh);
    billMesh = new T.InstancedMesh(spriteGeo(32, 36), spriteMat(tex('../look-test/today/art_bill.png')), 300); billMesh.count = 0; scene.add(billMesh);
    if (ROUTE1) {
      // full 3D: the hero is a group of boxes; each Bill part is one instanced mesh, so 300 Bills still cost a few draw calls
      heroMesh.visible = billMesh.visible = false;
      hero3d = new T.Group();
      for (const [x0, x1, y0, y1, z0, z1, mt, ms] of ROOM.hero.parts) {
        const g = new T.BoxGeometry(x1 - x0, z1 - z0, y1 - y0); g.translate((x0 + x1) / 2, (z0 + z1) / 2, (y0 + y1) / 2);
        const m = new T.Mesh(g, [mat(ms), mat(ms), mat(mt), mat(ms), mat(ms), mat(ms)]); m.castShadow = true; hero3d.add(m);
        const e = new T.LineSegments(new T.EdgesGeometry(g), edgeMat); e.userData.edge = true; hero3d.add(e);
      }
      scene.add(hero3d);
      bill3d = ROOM.bill.parts.map(([x0, x1, y0, y1, z0, z1, mt]) => {
        const g = new T.BoxGeometry(x1 - x0, z1 - z0, y1 - y0); g.translate((x0 + x1) / 2, (z0 + z1) / 2, (y0 + y1) / 2);
        const im = new T.InstancedMesh(g, mat(mt), 300); im.count = 0; im.castShadow = true; scene.add(im); return im;
      });
    }
    const blob = new T.CircleGeometry(1, 12); blob.rotateX(-Math.PI / 2);
    shadowMesh = new T.InstancedMesh(blob, new T.MeshBasicMaterial({ color: ROOM.palette.navy, transparent: true, opacity: .45, depthWrite: false }), 301);
    shadowMesh.count = 0; shadowMesh.renderOrder = 1; scene.add(shadowMesh);
    // palette pass: render small, snap to the devlog palette, enlarge with hard edges
    target = new T.WebGLRenderTarget(4, 4, { minFilter: T.NearestFilter, magFilter: T.NearestFilter });
    const pal = Object.values(ROOM.palette).map(h => new T.Color(h));
    const quad = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({
      uniforms: { tex: { value: target.texture }, pal: { value: pal.map(c => new T.Vector3(c.r, c.g, c.b)) } },
      vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: `uniform sampler2D tex; uniform vec3 pal[${pal.length}]; varying vec2 v;
        void main(){ vec3 c = texture2D(tex, v).rgb; vec3 best = pal[0]; float bd = 9.;
          for (int i = 0; i < ${pal.length}; i++) { vec3 d = c - pal[i]; float e = dot(d, d); if (e < bd) { bd = e; best = pal[i]; } }
          gl_FragColor = vec4(best, 1.); }` }));
    post = new T.Scene(); post.add(quad); postCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  }

  function applyRoom() {
    for (const [k, g] of Object.entries(roomSets)) {
      if (k === 'floors') { g.children.forEach(f => f.visible = f.userData.center || state.rooms); continue; }
      const [kind, which, set] = k.split('/');
      g.visible = kind === (state.merged ? 'merged' : 'separate') && (which === 'center' || state.rooms) &&
        (set === 'base' || set === (state.cut ? 'cut' : 'full'));
    }
  }
  function resize() {
    const w = stage.clientWidth, h = stage.clientHeight, z = state.zoom;
    // how many drawn pixels per screen point: game pixels for the filter, a third for chunky, the screen's own for clean
    const k = state.look === 'pixel' ? 1 / z : state.look === 'chunky' ? 1 / 3 : Math.min(devicePixelRatio || 1, 2);
    const bw = Math.ceil(w * k), bh = Math.ceil(h * k);
    renderer.setSize(bw, bh, false); target.setSize(bw, bh);
    Object.assign(renderer.domElement.style, { width: w + 'px', height: h + 'px', imageRendering: state.look === 'clean' ? 'auto' : 'pixelated' });
    const u = Math.SQRT1_2, ww = w / z, wh = h / z;   // the world shown stays the same in every look: zoom decides it
    Object.assign(camera, { left: -ww / 2 * u, right: ww / 2 * u, top: wh / 2 * u, bottom: -wh / 2 * u }); camera.updateProjectionMatrix();
    const pixel = state.look === 'pixel';
    swapMats(!pixel);
    scene.traverse(o => { if (o.userData.edge) o.visible = !pixel; });
    ambient.intensity = pixel ? .6 : .35; hemi.intensity = pixel ? 0 : .45; sun.intensity = pixel ? .7 : .8;
  }
  const EL = 30 * Math.PI / 180, YAW_Q = new T.Quaternion();
  function aim(x, y) {
    const t = yaw * Math.PI / 180;
    camera.position.set(x + Math.cos(EL) * 1500 * Math.sin(t), Math.sin(EL) * 1500, y + Math.cos(EL) * 1500 * Math.cos(t));
    camera.lookAt(x, 0, y);
    sun.position.set(x - 260, 520, y - 300); sun.target.position.set(x, 0, y);
    YAW_Q.copy(camera.quaternion);
  }

  // ---------------------------------------------------------------- swarm
  function spawn(n) {
    const rnd = mulberry(1240), [x0, x1, y0, y1] = ROOM.room.interior;
    bills = []; let tries = 0;
    const gap = n > 150 ? 18 : 28;
    while (bills.length < n && tries++ < 20000) {
      const x = x0 + 16 + rnd() * (x1 - x0 - 32), y = y0 + 16 + rnd() * (y1 - y0 - 32);
      if (Math.hypot(x - hero.x, y - hero.y) < 140) continue;
      if (!free(shift(billFp, x, y)) || bills.some(b => Math.abs(b.x - x) < gap && Math.abs(b.y - y) < gap)) continue;
      bills.push({ x, y });
    }
    while (bills.length < n) bills.push({ x: x0 + 20 + rnd() * 600, y: y1 - 20 });   // packed room: the rest wait by the south wall
    billMesh.count = bills.length; shadowMesh.count = ROUTE1 ? 0 : bills.length + 1;
    if (bill3d) bill3d.forEach(im => im.count = bills.length);
  }
  function step(dt) {
    const [ix, iy] = input();
    if (ix || iy) move(hero, heroFp, ix * HERO_SPEED * dt, iy * HERO_SPEED * dt);
    // separation through a small grid, so 300 Bills stay cheap
    const sep = state.n > 150 ? 18 : 28, cells = new Map(), key = (x, y) => Math.floor(x / 32) + ',' + Math.floor(y / 32);
    for (const b of bills) { const k = key(b.x, b.y); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(b); }
    for (const b of bills) {
      let dx = hero.x - b.x, dy = hero.y - b.y; const d = Math.hypot(dx, dy);
      if (d > 34) { dx /= d; dy /= d; } else { dx = dy = 0; }
      const cx = Math.floor(b.x / 32), cy = Math.floor(b.y / 32);
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const o of cells.get((cx + i) + ',' + (cy + j)) || []) {
        if (o === b) continue; const ex = b.x - o.x, ey = b.y - o.y, e = Math.hypot(ex, ey);
        if (e > 0 && e < sep) { dx += ex / e * .8; dy += ey / e * .8; }
      }
      const m = Math.hypot(dx, dy) || 1;
      const oldX = b.x, oldY = b.y;
      move(b, billFp, dx / m * BILL_SPEED * dt, dy / m * BILL_SPEED * dt);
      if (state.chars === 'swarm' && REAL.swarm) updateSwarmPose(b, oldX, oldY, dt);
      else b.pose = null;
    }
  }

  // Separation can reverse direction every frame. Filter just the displayed
  // position, leaving collision and chase coordinates alone.
  function updateSwarmPose(b, x, y, dt) {
    const pose = b.pose || (b.pose = { x, y, heading: Math.atan2(hero.x - x, hero.y - y), travel: 0 });
    const blend = 1 - Math.exp(-dt / .045);
    const dx = (b.x - pose.x) * blend, dy = (b.y - pose.y) * blend;
    pose.x += dx; pose.y += dy;

    // Look at Artie, never at a neighbour's shove. Hold direction at overlap
    // and limit turns when Artie walks straight through a packed crowd.
    const hx = hero.x - pose.x, hy = hero.y - pose.y;
    if (hx * hx + hy * hy > 6 * 6) {
      const diff = Math.atan2(hx, hy) - pose.heading;
      const turn = Math.atan2(Math.sin(diff), Math.cos(diff));
      const limit = 2 * Math.PI * dt;
      pose.heading += Math.max(-limit, Math.min(limit, turn * blend));
    }
    if (REAL.swarmMode.value === 1) {
      const forward = dx * Math.sin(pose.heading) + dy * Math.cos(pose.heading);
      pose.travel = (pose.travel + forward) % REAL.cyclePx;
    }
  }
  function draw() {
    aim(hero.x, hero.y - 32);
    heroMesh.position.set(hero.x, 0, hero.y); heroMesh.quaternion.copy(YAW_Q);
    bills.forEach((b, i) => {
      dummy.position.set(b.x, 0, b.y); dummy.quaternion.copy(YAW_Q); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); billMesh.setMatrixAt(i, dummy.matrix);
      dummy.position.set(b.x, .5, b.y); dummy.quaternion.identity(); dummy.scale.set(12, 1, 6); dummy.updateMatrix(); shadowMesh.setMatrixAt(i, dummy.matrix);
    });
    dummy.position.set(hero.x, .5, hero.y); dummy.quaternion.identity(); dummy.scale.set(18, 1, 8); dummy.updateMatrix(); shadowMesh.setMatrixAt(bills.length, dummy.matrix);
    billMesh.instanceMatrix.needsUpdate = true; shadowMesh.instanceMatrix.needsUpdate = true;
    if (ROUTE1) {   // 3D models turn to face where they're going: Bills face the hero, the hero faces his walk
      hero3d.position.set(hero.x, 0, hero.y);
      const [ix, iy] = input(); if (ix || iy) hero3d.rotation.y = Math.atan2(ix, iy);
      bills.forEach((b, i) => {
        dummy.position.set(b.x, 0, b.y); dummy.quaternion.identity(); dummy.scale.set(1, 1, 1);
        dummy.rotation.set(0, Math.atan2(hero.x - b.x, hero.y - b.y), 0); dummy.updateMatrix();
        bill3d.forEach(im => im.setMatrixAt(i, dummy.matrix));
      });
      bill3d.forEach(im => im.instanceMatrix.needsUpdate = true);
      shadowMesh.count = 0;
      placeReal();
    }
    if (state.look === 'pixel') {
      renderer.setRenderTarget(target); renderer.render(scene, camera);
      stats.calls = renderer.info.render.calls; stats.tris = renderer.info.render.triangles;
      renderer.setRenderTarget(null); renderer.render(post, postCam);
    } else {
      renderer.setRenderTarget(null); renderer.render(scene, camera);
      stats.calls = renderer.info.render.calls; stats.tris = renderer.info.render.triangles;
    }
  }

  // ---------------------------------------------------------------- real models (route 1): ChatGPT's Artie and Bill GLBs
  // Sizes follow the game, not the models' own metres: Artie 64 world px tall, Bill 36 (Bill is 0.6 of Artie in the game).
  const REAL = { loading: null, artie: null, artieMixer: null, artieActs: {}, artieAct: null, bill: null, billClip: null, clones: [], frozen: null, swarm: null, swarmTime: { value: 0 }, swarmMode: { value: 1 } };
  function loadReal() {
    if (REAL.loading) return REAL.loading;
    const loader = new THREE.GLTFLoader(), got = {};
    const note = () => { const mb = Object.values(got).reduce((a, b) => a + b, 0) / 1048576; meter.textContent = `Loading Artie and Bill… ${mb.toFixed(1)} MB`; };
    const load = (url, key) => new Promise((ok, fail) => loader.load(url, ok, e => { got[key] = e.loaded; note(); }, fail));
    REAL.loading = Promise.all([load(GAME_ARTIE ? 'models/artie-game.glb?grip=6' : 'models/artie.glb', 'artie'), load('models/bill.glb', 'bill'), load('models/bill-swarm.glb', 'swarm')]).then(([a, b, sw]) => {
      const fit = (root, h) => { const box = new T.Box3().setFromObject(root); root.scale.setScalar(h / (box.max.y - box.min.y)); };
      REAL.artie = a.scene; fit(REAL.artie, 64);
      if (GAME_ARTIE) {
        applyArtieLook(REAL.artie);
        REAL.carry = createArtieCarry(REAL.artie);
      }
      REAL.artie.traverse(o => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; } });
      scene.add(REAL.artie);
      REAL.artieMixer = new T.AnimationMixer(REAL.artie);
      for (const c of a.animations) REAL.artieActs[c.name] = REAL.artieMixer.clipAction(c);
      REAL.bill = b.scene; fit(REAL.bill, 36); REAL.billScale = REAL.bill.scale.x;
      REAL.billClip = b.animations.find(c => c.name === 'Stomp') || b.animations[0];
      REAL.frozen = frozenBill(b.scene);
      scene.add(REAL.frozen);
      REAL.swarm = swarmBill(sw.scene);
      scene.add(REAL.swarm);
      applyChars();
    });
    return REAL.loading;
  }
  // One still Bill: every part baked into one shape, each material's colour stored on its corners, drawn for all Bills at once
  function frozenBill(src) {
    src.updateMatrixWorld(true);
    const P = [], N = [], C = [], I = []; let base = 0;
    const inv = new T.Matrix4().copy(src.matrixWorld).invert();
    src.traverse(o => {
      if (!o.isMesh) return;
      const g = o.geometry, pos = g.attributes.position, nor = g.attributes.normal;
      const m = new T.Matrix4().multiplyMatrices(inv, o.matrixWorld), nm = new T.Matrix3().getNormalMatrix(m);
      const v = new T.Vector3(), n = new T.Vector3();
      const groups = g.groups.length ? g.groups : [{ start: 0, count: g.index ? g.index.count : pos.count, materialIndex: 0 }];
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      const colorOf = new Array(pos.count).fill(null);
      for (const gr of groups) {
        const c = (mats[gr.materialIndex] || mats[0]).color || new T.Color(1, 1, 1);
        for (let k = gr.start; k < gr.start + gr.count; k++) colorOf[g.index ? g.index.getX(k) : k] = c;
      }
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i).applyMatrix4(m); P.push(v.x, v.y, v.z);
        n.fromBufferAttribute(nor, i).applyMatrix3(nm).normalize(); N.push(n.x, n.y, n.z);
        const c = colorOf[i] || mats[0].color; C.push(c.r, c.g, c.b);
      }
      if (g.index) for (let k = 0; k < g.index.count; k++) I.push(base + g.index.getX(k)); else for (let k = 0; k < pos.count; k++) I.push(base + k);
      base += pos.count;
    });
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(P, 3)); geo.setAttribute('normal', new T.Float32BufferAttribute(N, 3));
    geo.setAttribute('color', new T.Float32BufferAttribute(C, 3)); geo.setIndex(I);
    const im = new T.InstancedMesh(geo, new T.MeshLambertMaterial({ vertexColors: true }), 300);
    im.count = 0; im.castShadow = true; im.frustumCulled = false; im.visible = false;
    return im;
  }
  // Swarm Bill: one shape, one material, 300 copies in one draw. BillSwarmMotion (ChatGPT's) bends the legs and arms in the
  // vertex shader, so there is no skeleton to update; each copy only needs its own step timing (aBillPhase).
  function swarmBill(src) {
    let mesh = null; src.traverse(o => { if (o.isMesh && !mesh) mesh = o; });
    const geo = mesh.geometry.clone();
    const phase = new Float32Array(300);
    geo.setAttribute('aBillPhase', new T.InstancedBufferAttribute(phase, 1).setUsage(T.DynamicDrawUsage));
    const uniforms = { time: REAL.swarmTime, mode: REAL.swarmMode };
    const material = BillSwarmMotion.makeMaterial(T, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), uniforms);
    const im = new T.InstancedMesh(geo, material, 300);
    im.customDepthMaterial = BillSwarmMotion.makeMaterial(T, new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }), uniforms);
    const box = new T.Box3().setFromBufferAttribute(geo.attributes.position); REAL.swarmScale = 36 / (box.max.y - box.min.y);
    const walk = BillSwarmMotion.settings.walk;
    REAL.cyclePx = REAL.swarmScale * walk.stride / walk.duty;
    im.count = 0; im.castShadow = true; im.frustumCulled = false; im.visible = false;
    return im;
  }
  function ensureClones(n) {
    while (REAL.clones.length < n) {
      const root = THREE.SkeletonUtils.clone(REAL.bill);
      root.scale.setScalar(REAL.billScale);
      root.traverse(o => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; } });
      const mixer = new T.AnimationMixer(root), act = mixer.clipAction(REAL.billClip);
      act.play(); act.time = Math.random() * REAL.billClip.duration;
      scene.add(root); REAL.clones.push({ root, mixer });
    }
  }
  function applyChars() {
    const real = state.chars !== 'boxes', ready = !!REAL.artie;
    if (real && !ready) { loadReal(); }
    hero3d.visible = !(real && ready);
    bill3d.forEach(im => im.visible = !(real && ready));
    if (!ready) return;
    REAL.artie.visible = real;
    if (state.chars === 'animated') ensureClones(bills.length);
    REAL.clones.forEach((c, i) => c.root.visible = state.chars === 'animated' && i < bills.length);
    REAL.frozen.visible = state.chars === 'frozen'; REAL.frozen.count = bills.length;
    REAL.swarm.visible = state.chars === 'swarm'; REAL.swarm.count = bills.length;
  }
  function animateReal(dt) {
    if (!REAL.artie || state.chars === 'boxes') return;
    if (REAL.carry) REAL.carry.restore();
    const [ix, iy] = input(), want = (ix || iy) ? (REAL.artieActs.Walking ? 'Walking' : 'Running') : 'Idle';
    if (REAL.artieAct !== want && REAL.artieActs[want]) {
      const next = REAL.artieActs[want].reset().play();
      if (REAL.artieAct) REAL.artieActs[REAL.artieAct].crossFadeTo(next, .2, false);
      REAL.artieAct = want;
    }

    REAL.artieMixer.update(dt);
    if (REAL.carry) REAL.carry.apply();
    // Walk uses distance alone. Preserve the time-driven Stomp for lunges.
    REAL.swarmTime.value = REAL.swarmMode.value === 2 ? REAL.swarmTime.value + dt : 0;
    if (state.chars === 'animated') for (let i = 0; i < bills.length && i < REAL.clones.length; i++) REAL.clones[i].mixer.update(dt);
  }
  function placeReal() {
    if (!REAL.artie || state.chars === 'boxes') return;
    REAL.artie.position.set(hero.x, 0, hero.y); REAL.artie.rotation.y = hero3d.rotation.y;
    const face = b => Math.atan2(hero.x - b.x, hero.y - b.y);
    if (state.chars === 'animated') bills.forEach((b, i) => { const c = REAL.clones[i]; if (c) { c.root.position.set(b.x, 0, b.y); c.root.rotation.y = face(b); } });
    else {
      const im = state.chars === 'swarm' ? REAL.swarm : REAL.frozen, sc = state.chars === 'swarm' ? REAL.swarmScale : REAL.billScale;
      const phase = im.geometry.attributes.aBillPhase;
      const walking = phase && REAL.swarmMode.value === 1;
      bills.forEach((b, i) => {
        // Keep the same stagger across respawns and share it with the depth pass.
        const pose = phase && b.pose;
        if (phase) phase.setX(i, (i * .61803398875) % 1 + (walking && pose ? pose.travel / REAL.cyclePx : 0));
        const pos = pose || b;
        dummy.position.set(pos.x, 0, pos.y); dummy.rotation.set(0, pose ? pose.heading : face(b), 0); dummy.scale.setScalar(sc); dummy.updateMatrix();
        im.setMatrixAt(i, dummy.matrix);
      });
      if (phase) phase.needsUpdate = true;
      im.instanceMatrix.needsUpdate = true;
    }
  }

  // ---------------------------------------------------------------- frame meter
  const stats = { frames: [], calls: 0, tris: 0 };
  function meterText() {
    if (REAL.loading && !REAL.artie) return;
    const now = performance.now(), recent = stats.frames.filter(f => now - f.t < 2000);
    if (recent.length < 2) return;
    const avgMs = recent.reduce((s, f) => s + f.dt, 0) / recent.length, fps = 1000 / avgMs, worst = Math.max(...recent.map(f => f.dt));
    const cls = fps >= 55 ? 'ok' : fps >= 45 ? 'warn' : 'bad';
    meter.innerHTML = `<b class="${cls}">${Math.round(fps)} fps</b><br>worst frame ${Math.round(worst)} ms<br>${state.n} Bills · ${stats.calls} draw calls<br>${Math.round(stats.tris / 1000)}k triangles`;
    return { fps, worst };
  }
  let last = performance.now(), meterAt = 0;
  function frame(now) {
    const dt = Math.min(now - last, 100); last = now;
    stats.frames.push({ t: now, dt }); if (stats.frames.length > 400) stats.frames.splice(0, 100);
    if (yaw !== yawGoal) { const d = yawGoal - yaw; yaw = Math.abs(d) < 1 ? yawGoal : yaw + d * Math.min(1, dt / 120); }
    step(dt / 1000); if (ROUTE1) animateReal(dt / 1000); draw();
    if (now - meterAt > 250) { meterText(); meterAt = now; }
    requestAnimationFrame(frame);
  }

  // ---------------------------------------------------------------- buttons
  const press = (sel, attr, val) => $$(sel).forEach(b => b.setAttribute('aria-pressed', String(b.dataset[attr] === String(val))));
  function set(opts) {
    Object.assign(state, opts);
    press('[data-n]', 'n', state.n); press('[data-zoom]', 'zoom', state.zoom); press('[data-look]', 'look', state.look);
    $('#walls-btn').setAttribute('aria-pressed', String(state.cut)); $('#walls-btn').textContent = state.cut ? 'Near walls cut' : 'Near walls full';
    $('#rooms-btn').setAttribute('aria-pressed', String(state.rooms));
    $('#merge-btn').setAttribute('aria-pressed', String(state.merged)); $('#merge-btn').textContent = state.merged ? 'Room merged' : 'One mesh per box';
    if (opts.n !== undefined) spawn(state.n);
    if (ROUTE1 && hero3d) applyChars();
    press('[data-chars]', 'chars', state.chars);
    applyRoom(); resize();
  }
  $$('[data-n]').forEach(b => b.onclick = () => set({ n: +b.dataset.n }));
  $$('[data-zoom]').forEach(b => b.onclick = () => set({ zoom: +b.dataset.zoom }));
  $('#walls-btn').onclick = () => set({ cut: !state.cut });
  $('#rooms-btn').onclick = () => set({ rooms: !state.rooms });
  $('#merge-btn').onclick = () => set({ merged: !state.merged });
  new ResizeObserver(() => renderer && resize()).observe(stage);
  if (ROUTE1) {
    document.title = 'Midlife Survivors | Route 1 example';
    $('.eyebrow').textContent = 'DEV · ROUTES · 1 OF 3';
    $('h1').textContent = 'Route 1: full 3D';
    $('main > p:not(.eyebrow)').textContent = 'Everything is a 3D model, the hero and Bills too. Characters: Boxes are the blockout; Real are ChatGPT\'s actual Artie and Bill (a 15 MB download), animated one by one, or Bills frozen into one still shape to show the triangle cost on its own. Swarm Bill is ChatGPT\'s light crowd Bill: one piece, all Bills in one draw, walking on the graphics chip. Lighting and shadows are live, and the camera can turn. Try the three looks: Clean 3D (full screen sharpness, stepped shading and outlines, the Deep Rock Survivor direction), Chunky 3D (the same at a third of the resolution) and Pixel filter (the game\'s palette at game pixels).';
    if (GAME_ARTIE) {
      $('h1').textContent = 'Route 1 · Gameplay Artie';
      $('main > p:not(.eyebrow)').textContent = 'Gameplay Artie with 300 Swarm Bills. Move to switch from idle to the v07 walk.';
    }
    $('h1').insertAdjacentHTML('afterend', '<nav><a href="artie.html">Compare motion</a> · <a href="?route=1&artie=game">Gameplay Artie</a> · <a href="?route=1">Original Route 1</a></nav>');
    const bar = document.createElement('div'); bar.className = 'bar'; bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', 'Camera turn');
    bar.innerHTML = '<span class="label">CAMERA</span><button id="turn-l">Turn left</button><button id="turn-r">Turn right</button>';
    $('#run-btn').closest('.bar').before(bar);
    const looks = document.createElement('div'); looks.className = 'bar'; looks.setAttribute('role', 'group'); looks.setAttribute('aria-label', 'Look');
    looks.innerHTML = '<span class="label">LOOK</span><button data-look="clean">Clean 3D</button><button data-look="chunky">Chunky 3D</button><button data-look="pixel">Pixel filter</button>';
    bar.before(looks);
    const chars = document.createElement('div'); chars.className = 'bar'; chars.setAttribute('role', 'group'); chars.setAttribute('aria-label', 'Characters');
    chars.innerHTML = '<span class="label">CHARACTERS</span><button data-chars="boxes">Boxes</button><button data-chars="animated">Real, animated</button><button data-chars="frozen">Real, frozen</button><button data-chars="swarm">Swarm Bill</button>';
    looks.before(chars);
    $$('[data-chars]').forEach(b => b.onclick = () => set({ chars: b.dataset.chars }));
    $$('[data-look]').forEach(b => b.onclick = () => set({ look: b.dataset.look }));
    $('#turn-l').onclick = () => { yawGoal -= 45; };
    $('#turn-r').onclick = () => { yawGoal += 45; };
    $$('[data-n]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.n === '50')));
  }

  // Run test: 16, 50, 150, 300 Bills for about 7 s each at Close 2x, merged, near walls cut, one room
  $('#run-btn').onclick = async () => {
    const btn = $('#run-btn'), before = { ...state }, tb = $('#res tbody');
    btn.disabled = true; tb.innerHTML = '';
    const wait = ms => new Promise(r => setTimeout(r, ms));
    for (const n of [16, 50, 150, 300]) {
      btn.textContent = `Testing ${n} Bills…`;
      set({ n, zoom: 2, merged: true, cut: true, rooms: false, look: state.look, chars: state.chars });
      hero.x = START[0]; hero.y = START[1];
      await wait(1500); stats.frames = [];
      await wait(5500);
      const fr = stats.frames, avg = 1000 / (fr.reduce((s, f) => s + f.dt, 0) / fr.length);
      const sorted = fr.map(f => f.dt).sort((a, b) => a - b), p99 = sorted[Math.floor(sorted.length * .99)] || 0;
      tb.insertAdjacentHTML('beforeend', `<tr><td>${n}</td><td>${Math.round(avg)} fps</td><td>${Math.round(Math.max(...sorted))} ms (99% under ${Math.round(p99)} ms)</td><td>${stats.calls}</td></tr>`);
    }
    set(before); btn.textContent = 'Run test again'; btn.disabled = false;
    const gl = renderer.getContext(), dbg = gl.getExtension('WEBGL_debug_renderer_info');
    $('#device').textContent = `Device: ${dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : 'graphics chip not reported'} · screen ${screen.width}×${screen.height} · ${navigator.userAgent.includes('iPhone') ? 'iPhone' : navigator.platform}`;
  };

  // ---------------------------------------------------------------- start
  fetch('../look-test/room.json').then(r => r.json()).then(room => {
    ROOM = room;
    heroFp = room.hero.fp; billFp = room.bill.fp;
    const r = room.room, [x0, x1, y0, y1] = r.interior, Tw = r.wallT, [d0, d1] = r.door;
    blockers = room.objects.filter(o => !(o.kind === 'wall' && o.id.includes('_cut_'))).map(o => o.fp);
    blockers.push([x0 - Tw - 200, x0 - Tw, y0 - 300, d0], [x0 - Tw - 200, x0 - Tw, d1, y1 + 300],
                  [x1 + Tw, x1 + Tw + 200, y0 - 300, d0], [x1 + Tw, x1 + Tw + 200, d1, y1 + 300]);
    bounds = [x0 - Tw - 96 + 24, x1 + Tw + 96 - 24, y0 - Tw, y1 + Tw];
    indexBlockers();
    build(); set({ n: state.n });
    requestAnimationFrame(frame);
    window.Stress = { set, state, stats, meterText, hero, get bills() { return bills; } };
  }).catch(e => { meter.textContent = 'The room could not load: ' + e.message; });
})();
