/* Look test (art and design pass, stage 2, Dec 12 2026). Test page only; the game never loads this file.
   One room (Accounts Payable from src/data/office-layout.js), four cameras:
     A today's art, B steeper 3/4, C 2:1 isometric (both rendered by tools/look-test/blockout.py), D three.js mock.
   World coordinates are the game's: x right, y down, 32 px = one tile. Each camera only changes how the world is drawn. */
(() => {
  'use strict';
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const status = $('#status');
  if (!window.Phaser) { status.textContent = 'Phaser could not load. Connect to the internet and reload.'; return; }

  const HERO_SPEED = 230;  // src/data/player.js
  const BILL_SPEED = 84;   // src/data/enemies.js, bill
  const BILLS = 16;
  const ACC = OFFICE_LAYOUT.departments.find(d => d.id === 'accounts');
  const START = [-704, -480];   // the aisle between the two desk rows
  // Where the renders live: art/look-test/ on the branch, the page's own folder on midlifesurvivors.com/dev/
  const BASE = document.body.dataset.base || 'art/look-test/';
  // ?route2=1 is the "rendered from 3D into pixel art" example: view C's pre-made sprites with the game's real hero and Bills.
  // ?sprites=real uses the real hero and Bill art in B and C.
  const QS = new URLSearchParams(location.search), ROUTE2 = QS.get('route2') === '1', REAL = ROUTE2 || QS.get('sprites') === 'real';
  const state = { view: 'a', zoom: 2, frame: false, walls: 'full', frozen: false };
  let ROOM = null;

  // ---------------------------------------------------------------- cameras (world floor point -> screen)
  const CAM = {
    a: { p: (x, y) => [x, y], key: (fp) => fp[3] },
    b: { p: (x, y) => [x, y], key: (fp) => fp[3] },
    c: { p: (x, y) => [x - y, (x + y) / 2], key: (fp) => fp[1] + fp[3] }
  };
  // Today's footprints: OfficeEnvironment.props and the desk body in src/world-art.js
  const TODAY_FP = { desk: [80, 70, 2], env_printer: [48, 26, 4], env_cabinet: [38, 40, 4], env_plant: [24, 15, 3] };
  const fpAt = (x, y, [w, back, front]) => [x - w / 2, x + w / 2, y - back, y + front];

  function mulberry(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const hit = (a, b) => a[0] < b[1] && a[1] > b[0] && a[2] < b[3] && a[3] > b[2];
  const shift = (fp, x, y) => [fp[0] + x, fp[1] + x, fp[2] + y, fp[3] + y];

  // ---------------------------------------------------------------- input (shared by every view)
  const held = new Set(); let drag = null;
  addEventListener('keydown', e => { const k = e.key.toLowerCase(); if (['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].includes(k)) { held.add(k); if (document.activeElement === $('#arena')) e.preventDefault(); } });
  addEventListener('keyup', e => held.delete(e.key.toLowerCase()));
  addEventListener('blur', () => held.clear());
  const arenaEl = $('#arena');
  arenaEl.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, dx: 0, dy: 0 }; arenaEl.setPointerCapture(e.pointerId); arenaEl.focus(); });
  arenaEl.addEventListener('pointermove', e => { if (drag) { drag.dx = e.clientX - drag.x; drag.dy = e.clientY - drag.y; } });
  ['pointerup', 'pointercancel'].forEach(t => arenaEl.addEventListener(t, () => drag = null));
  function inputVector() {
    let x = 0, y = 0;
    if (held.has('a') || held.has('arrowleft')) x--; if (held.has('d') || held.has('arrowright')) x++;
    if (held.has('w') || held.has('arrowup')) y--; if (held.has('s') || held.has('arrowdown')) y++;
    if (drag && Math.hypot(drag.dx, drag.dy) > 12) { x = drag.dx; y = drag.dy; }
    const pad = navigator.getGamepads ? [...navigator.getGamepads()].find(g => g) : null;   // a controller's left stick or d-pad
    if (pad) { const ax = pad.axes[0] || 0, ay = pad.axes[1] || 0;
      if (Math.hypot(ax, ay) > .25) { x = ax; y = ay; }
      const b = i => pad.buttons[i] && pad.buttons[i].pressed;
      if (b(12) || b(13) || b(14) || b(15)) { x = (b(15) ? 1 : 0) - (b(14) ? 1 : 0); y = (b(13) ? 1 : 0) - (b(12) ? 1 : 0); } }
    const m = Math.hypot(x, y); return m ? [x / m, y / m] : [0, 0];
  }

  // ---------------------------------------------------------------- one Phaser scene per camera
  class View extends Phaser.Scene {
    constructor(mode) { super({ key: mode, active: true }); this.mode = mode; }
    preload() {
      if (this.mode === 'a') {
        const T = BASE + 'today/';
        this.load.image('a_floor', T + 'floor.png');
        for (const k of ['desk_tidy', 'desk_paperwork', 'desk_lunch', 'env_printer', 'env_cabinet', 'env_plant']) this.load.image('a_' + k, T + k + '.png');
        this.load.image('a_hero', T + 'hero.png'); this.load.image('a_bill', T + 'art_bill.png');
      } else {
        this.load.atlas(this.mode, `${BASE}${this.mode}-atlas.png`, `${BASE}${this.mode}-atlas.json`);
        if (REAL) { this.load.image('r_hero_' + this.mode, BASE + 'today/hero.png'); this.load.image('r_bill_' + this.mode, BASE + 'today/art_bill.png'); }   // the texture list is shared by all scenes, so each gets its own key
      }
    }
    create() {
      const m = this.mode, cam = CAM[m];
      this.blockers = []; this.statics = [];
      if (m === 'a') {
        // floor.png: captured from the office art test, camera centered on (-704, -448), 764 x 572 px
        this.add.image(-1086, -734, 'a_floor').setOrigin(0, 0).setDepth(-1e9);
        for (const [x, y, v] of ACC.desks) {
          const key = this.textures.exists('a_desk_' + v) ? 'a_desk_' + v : 'a_desk_tidy'; // the game's fallback (src/world-art.js)
          this.add.image(x, y, key).setOrigin(.5, 1).setDepth(y);
          this.blockers.push(fpAt(x, y, TODAY_FP.desk));
        }
        const props = [['env_printer', ...ACC.propAt], ...OFFICE_LAYOUT.environmentProps
          .filter(p => Math.abs(p.x - ACC.x) < ACC.width / 2 + 48 && Math.abs(p.y - ACC.y) < ACC.height / 2 + 48).map(p => ['env_' + p.id, p.x, p.y])];
        for (const [k, x, y] of props) { this.add.image(x, y, 'a_' + k).setOrigin(.5, 1).setDepth(y); this.blockers.push(fpAt(x, y, TODAY_FP[k])); }
        this.bounds = [-1060, -350, -712, -184];
        this.heroFp = [-20, 20, -8, 4]; this.billFp = [-12, 12, -6, 2];
        this.shadowG = this.add.graphics().setDepth(-1e9 + 2);
      } else {
        const S = ROOM.cams[m].sprites;
        this.floors = {};
        for (const v of ['full', 'cut']) if (S['floor_' + v]) this.floors[v] = this.add.image(S['floor_' + v].left, S['floor_' + v].top, m, 'floor_' + v).setOrigin(0, 0).setDepth(-1e9);
        for (const o of ROOM.objects) {
          const s = S[o.id]; if (!s) continue;
          const img = this.add.image(s.left, s.top, m, o.id).setOrigin(0, 0).setDepth(s.sort);
          img.meta = s; this.statics.push(img);
          if (!(o.kind === 'wall' && o.id.includes('_cut_'))) this.blockers.push(o.fp);
        }
        const r = ROOM.room, [x0, x1, y0, y1] = r.interior, T = r.wallT, [d0, d1] = r.door;
        // keep the hero in the room, the doorways and the two short corridors beyond them
        this.blockers.push([x0 - T - 200, x0 - T, y0 - 300, d0], [x0 - T - 200, x0 - T, d1, y1 + 300],
                           [x1 + T, x1 + T + 200, y0 - 300, d0], [x1 + T, x1 + T + 200, d1, y1 + 300]);
        this.bounds = [x0 - T - 96 + 24, x1 + T + 96 - 24, y0 - T, y1 + T];
        this.heroFp = ROOM.hero.fp; this.billFp = ROOM.bill.fp;
      }
      this.hero = { x: START[0], y: START[1] };
      this.heroImg = m === 'a' ? this.add.image(0, 0, 'a_hero').setOrigin(.5, 1) : REAL ? this.add.image(0, 0, 'r_hero_' + m).setOrigin(.5, 1) : this.add.image(0, 0, m, 'hero').setOrigin(0, 0);
      if (m !== 'a') this.heroShadow = this.add.image(0, 0, m, 'hero_shadow').setOrigin(0, 0).setDepth(-1e9 + 2);
      this.bills = [];
      this.resetBills();
      this.applyWalls();
      this.cameras.main.setRoundPixels(true).setBackgroundColor('#10142a');
      this.walked = 0;
      this.draw();
    }
    resetBills() {
      this.bills.forEach(b => { b.img.destroy(); if (b.sh) b.sh.destroy(); });
      this.bills = []; const rnd = mulberry(1240);
      let tries = 0;
      while (this.bills.length < BILLS && tries++ < 4000) {
        const x = -1000 + rnd() * 592, y = -660 + rnd() * 424;
        if (Math.hypot(x - this.hero.x, y - this.hero.y) < 170) continue;
        const fp = shift(this.billFp, x, y);
        if (this.blockers.some(b => hit(fp, b)) || this.bills.some(b => Math.hypot(b.x - x, b.y - y) < 30)) continue;
        const img = this.mode === 'a' ? this.add.image(0, 0, 'a_bill').setOrigin(.5, 1) : REAL ? this.add.image(0, 0, 'r_bill_' + this.mode).setOrigin(.5, 1) : this.add.image(0, 0, this.mode, 'bill').setOrigin(0, 0);
        const sh = this.mode === 'a' ? null : this.add.image(0, 0, this.mode, 'bill_shadow').setOrigin(0, 0).setDepth(-1e9 + 2);
        this.bills.push({ x, y, img, sh, phase: rnd() * 6 });
      }
    }
    applyWalls() {
      if (this.mode === 'a') return;
      for (const img of this.statics) {
        const w = img.meta.wall;
        img.setVisible(w === 'any' || w === state.walls || (this.mode === 'b' && img.meta.side === 'e'));
      }
      for (const [v, f] of Object.entries(this.floors)) f.setVisible(v === state.walls);
    }
    move(actor, fp, dx, dy) {
      const free = (x, y) => { const f = shift(fp, x, y); return !this.blockers.some(b => hit(f, b)); };
      if (dx && free(actor.x + dx, actor.y)) actor.x += dx;   // one axis at a time: brushing a corner slides along it
      if (dy && free(actor.x, actor.y + dy)) actor.y += dy;
      const [l, r, t, b] = this.bounds;
      actor.x = Math.max(l, Math.min(r, actor.x)); actor.y = Math.max(t, Math.min(b, actor.y));
    }
    advance(dt) {
      let [ix, iy] = inputVector();
      if (this.mode === 'c') [ix, iy] = [(ix + iy) / Math.SQRT2, (iy - ix) / Math.SQRT2]; // screen directions on the diamond grid
      if (ix || iy) { this.move(this.hero, this.heroFp, ix * HERO_SPEED * dt, iy * HERO_SPEED * dt); this.walked += dt; }
      for (const b of this.bills) {
        let dx = this.hero.x - b.x, dy = this.hero.y - b.y; const d = Math.hypot(dx, dy);
        if (d > 34) { dx /= d; dy /= d; } else { dx = dy = 0; }
        for (const o of this.bills) if (o !== b) {   // keep a little space between Bills
          const ex = b.x - o.x, ey = b.y - o.y, e = Math.hypot(ex, ey);
          if (e > 0 && e < 30) { dx += ex / e * .8; dy += ey / e * .8; }
        }
        const m = Math.hypot(dx, dy) || 1;
        this.move(b, this.billFp, dx / m * BILL_SPEED * dt, dy / m * BILL_SPEED * dt);
      }
    }
    update(time, delta) { if (!state.frozen) this.advance(Math.min(delta, 50) / 1000); this.draw(); }
    draw() {
      const m = this.mode, cam = CAM[m], S = m === 'a' ? null : ROOM.cams[m].sprites;
      const place = (img, sh, a, fp, name, bob) => {
        const [px, py] = cam.p(a.x, a.y);
        if (m === 'a') { img.setPosition(Math.round(px), Math.round(py - bob)).setDepth(a.y); return; }
        if (REAL) img.setPosition(Math.round(px), Math.round(py - bob)).setDepth(cam.key(shift(fp, a.x, a.y)));   // real sprites stand on their foot point
        else img.setPosition(Math.round(px + S[name].ox), Math.round(py + S[name].oy - bob)).setDepth(cam.key(shift(fp, a.x, a.y)));
        sh.setPosition(Math.round(px + S[name + '_shadow'].ox), Math.round(py + S[name + '_shadow'].oy));
      };
      const bob = this.walked && inputVector()[0] + inputVector()[1] !== 0 ? (Math.floor(this.walked * 8) % 2) : 0;
      place(this.heroImg, this.heroShadow, this.hero, this.heroFp, 'hero', bob);
      for (const b of this.bills) place(b.img, b.sh, b, this.billFp, 'bill', 0);
      if (m === 'a') {   // the game's two-tone foot shadow
        const g = this.shadowG; g.clear();
        for (const a of [this.hero, ...this.bills]) {
          const w = a === this.hero ? 30 : 22;
          g.fillStyle(0x171c35, .28); g.fillRect(Math.round(a.x - w / 2), Math.round(a.y - 4), w, 5);
          g.fillStyle(0x171c35, .45); g.fillRect(Math.round(a.x - w / 2 + 4), Math.round(a.y - 3), w - 8, 3);
        }
      }
      const [hx, hy] = cam.p(this.hero.x, this.hero.y);
      this.cameras.main.centerOn(Math.round(hx), Math.round(hy - 32));
    }
  }

  // ---------------------------------------------------------------- D: the same blockout in three.js r128
  // D has no world of its own: it draws scene B's hero and Bills (same floor grid, same collision), so it walks the same way.
  const D = { ready: false, loading: null, cost: null };
  function loadThree() {
    if (D.loading) return D.loading;
    D.heapBefore = performance.memory ? performance.memory.usedJSHeapSize : null;
    D.t0 = performance.now();
    D.loading = new Promise((ok, fail) => {
      const s = document.createElement('script');
      s.src = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
      s.onload = () => { try { buildD(); ok(); } catch (e) { fail(e); } };
      s.onerror = () => fail(new Error('three.js could not load'));
      document.head.appendChild(s);
    });
    return D.loading;
  }
  function buildD() {
    const T = window.THREE, canvas = $('#d-canvas');
    const renderer = new T.WebGLRenderer({ canvas, antialias: false });
    renderer.setPixelRatio(1); renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
    const scene = new T.Scene(); scene.background = new T.Color(ROOM.palette.void);
    const mats = {};
    const mat = (name, step) => {   // the middle tone of each material's ramp; light does the rest, then the palette pass snaps it
      const key = name + step; if (!mats[key]) mats[key] = new T.MeshLambertMaterial({ color: ROOM.palette[ROOM.ramps[name][step]] });
      return mats[key];
    };
    const addBox = ([x0, x1, y0, y1, z0, z1, mt, ms], ox = 0, oy = 0, parent = scene) => {
      const g = new T.BoxGeometry(x1 - x0, z1 - z0, y1 - y0);
      const side = mat(ms, 2), top = mat(mt, 2);
      const mesh = new T.Mesh(g, [side, side, top, side, side, side]);  // +x, -x, +y(top), -y, +z, -z
      mesh.position.set((x0 + x1) / 2 + ox, (z0 + z1) / 2, (y0 + y1) / 2 + oy);
      mesh.castShadow = mesh.receiveShadow = true; parent.add(mesh);
    };
    // movers: one group per actor, built around its foot point, moved every frame
    const actor = parts => { const g = new T.Group(); parts.forEach(q => addBox(q, 0, 0, g)); scene.add(g); return g; };
    const r = ROOM.room, [x0, x1, y0, y1] = r.interior;
    const floor = new T.Mesh(new T.PlaneGeometry(x1 - x0 + 2 * r.wallT, y1 - y0 + 2 * r.wallT), mat('carpet', 2));
    floor.rotation.x = -Math.PI / 2; floor.position.set((x0 + x1) / 2, 0, (y0 + y1) / 2); floor.receiveShadow = true; scene.add(floor);
    for (const [a, b, c, d] of r.corridors) {
      const p = new T.Mesh(new T.PlaneGeometry(b - a, d - c), mat('woodfloor', 1)); p.rotation.x = -Math.PI / 2;
      p.position.set((a + b) / 2, 0, (c + d) / 2); p.receiveShadow = true; scene.add(p);
    }
    // every object gets its own group, so walls can be cut away (near walls: south in the 3/4 view, south and east in iso)
    const objGroups = ROOM.objects.map(o => { const g = new T.Group(); o.parts.forEach(q => addBox(q, 0, 0, g)); scene.add(g); return { o, g }; });
    const heroMesh = actor(ROOM.hero.parts), billMeshes = [];
    scene.add(new T.AmbientLight(0xffffff, .6));
    const sun = new T.DirectionalLight(0xffffff, .7);   // one light from the top-left of the screen
    scene.add(sun.target);
    sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
    Object.assign(sun.shadow.camera, { left: -500, right: 500, top: 500, bottom: -500, near: 1, far: 2000 }); sun.shadow.radius = 3; scene.add(sun);
    // Camera at the 3/4 angle of B: looking straight north, down 53 degrees (heights 0.75 of depth, like B). It follows the hero.
    const camera = new T.OrthographicCamera(-1, 1, 1, -1, 1, 4000);
    const EL = 53 * Math.PI / 180;
    // E (iso): the camera sits south-east, turned 45 degrees and looking down 30 degrees, a true 2:1 diamond like C.
    const ISO_EL = 30 * Math.PI / 180;
    const follow = (x, y, iso) => {
      if (iso) camera.position.set(x + Math.cos(ISO_EL) * 1500 * Math.SQRT1_2, Math.sin(ISO_EL) * 1500, y + Math.cos(ISO_EL) * 1500 * Math.SQRT1_2);
      else camera.position.set(x, Math.sin(EL) * 1500, y + Math.cos(EL) * 1500);
      camera.lookAt(x, 0, y);
      sun.position.set(x - 260, 520, y - 300); sun.target.position.set(x, 0, y);   // the shadow map travels with the hero
    };
    follow(START[0], START[1]);
    // Palette pass: render small, snap every pixel to the devlog palette, enlarge with hard edges.
    const target = new T.WebGLRenderTarget(4, 4, { minFilter: T.NearestFilter, magFilter: T.NearestFilter });
    const pal = Object.values(ROOM.palette).map(h => new T.Color(h));
    const quad = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({
      uniforms: { tex: { value: target.texture }, pal: { value: pal.map(c => new T.Vector3(c.r, c.g, c.b)) } },
      vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: `uniform sampler2D tex; uniform vec3 pal[${pal.length}]; varying vec2 v;
        void main(){ vec3 c = texture2D(tex, v).rgb; vec3 best = pal[0]; float bd = 9.;
          for (int i = 0; i < ${pal.length}; i++) { vec3 d = c - pal[i]; float e = dot(d, d); if (e < bd) { bd = e; best = pal[i]; } }
          gl_FragColor = vec4(best, 1.); }` }));
    const post = new T.Scene(); post.add(quad); const postCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    Object.assign(D, { T, renderer, scene, camera, target, post, postCam, heroMesh, billMeshes, actor, follow, objGroups, ready: true });
    D.cost = {
      download: 'three.min.js r128: 603,445 bytes (149,206 gzipped), on top of Phaser',
      buildMs: Math.round(performance.now() - D.t0),
      heapMB: D.heapBefore != null && performance.memory ? ((performance.memory.usedJSHeapSize - D.heapBefore) / 1048576).toFixed(1) : null,
      shadowMB: (1024 * 1024 * 4 / 1048576).toFixed(1)
    };
  }
  // x, y, w, h are in arena pixels (1920 x 1080 when the 1080p frame is on); scale is the frame's on-screen shrink.
  function sizeD(x, y, w, h, scale) {
    const c = $('#d-canvas');
    if (!D.ready || w < 2 || h < 2) { c.style.display = 'none'; D.on = false; return; }
    const z = state.zoom, rw = Math.ceil(w / z), rh = Math.ceil(h / z);
    D.renderer.setSize(rw, rh, false); D.target.setSize(rw, rh);
    Object.assign(c.style, { display: 'block', left: Math.round(x * scale) + 'px', top: Math.round(y * scale) + 'px',
      width: rw * z * scale + 'px', height: rh * z * scale + 'px' });
    const u = isoD() ? Math.SQRT1_2 : 1;   // iso: one world px along x = one render px across, like C
    Object.assign(D.camera, { left: -rw / 2 * u, right: rw / 2 * u, top: rh / 2 * u, bottom: -rh / 2 * u }); D.camera.updateProjectionMatrix();
    applyDWalls();
    D.rw = rw; D.rh = rh; D.on = true;
    drawD(); showCost();
  }
  const isoD = () => state.view === 'e';
  function applyDWalls() {
    if (!D.ready) return;
    const iso = isoD(), w = state.walls;
    for (const { o, g } of D.objGroups) {
      let on = true;
      if (o.kind === 'wall' && o.side === 's') on = o.id.includes('wall_s_' + w);
      if (o.kind === 'wall' && o.side === 'e') on = o.id.includes('wall_e_' + (iso ? w : 'full'));
      g.visible = on;
    }
  }
  function drawD() {
    // D draws B's hero and Bills; E (iso) draws C's, so its controls turn with the diamond like C's
    const b = game && game.scene.getScene(isoD() ? 'c' : 'b'); if (!b || !b.hero) return;
    while (D.billMeshes.length < b.bills.length) D.billMeshes.push(D.actor(ROOM.bill.parts));
    D.billMeshes.forEach((m, i) => { const a = b.bills[i]; m.visible = !!a; if (a) m.position.set(a.x, 0, a.y); });
    D.heroMesh.position.set(b.hero.x, 0, b.hero.y);
    D.follow(b.hero.x, b.hero.y - 32, isoD());
    D.renderer.setRenderTarget(D.target); D.renderer.render(D.scene, D.camera);
    const info = D.renderer.info; D.cost.calls = info.render.calls; D.cost.geometries = info.memory.geometries;
    D.renderer.setRenderTarget(null); D.renderer.render(D.post, D.postCam);
    D.cost.gpu = `about ${(+D.cost.shadowMB + D.rw * D.rh * 12 / 1048576).toFixed(1)} MB of GPU buffers (1024² shadow map, palette target, canvas)`;
  }
  (function loop() { if (D.on && D.ready) drawD(); requestAnimationFrame(loop); })();
  function showCost() {
    if (!D.cost) return;
    const c = D.cost;
    $('#dcost').innerHTML = row('Extra download', c.download) + row('Build time', c.buildMs + ' ms on this device') +
      row('JS memory added', c.heapMB != null ? c.heapMB + ' MB measured' : 'not reported by this browser') +
      row('GPU memory', c.gpu || '') + row('Draw calls', (c.calls || 0) + ' per frame (shadow pass included), ' + (c.geometries || 0) + ' boxes') +
      `<p class="quiet" style="margin-top:8px">D walks on view B's collision and Bills. A real 3D game would also need 3D characters and animation, and a rebuild of every stage.</p>`;
  }

  // ---------------------------------------------------------------- layout, buttons, readouts
  let game = null;
  const VIEWS = ['a', 'b', 'c'];
  function arenaSize() { const a = $('#arena'); return [a.clientWidth, a.clientHeight]; }
  function layout() {
    if (!game) return;
    const wrap = $('#arena-wrap'), a = $('#arena');
    wrap.classList.toggle('frame1080', state.frame);
    const scale = state.frame ? Math.min(1, wrap.clientWidth / 1920) : 1;
    a.style.transform = state.frame ? `scale(${scale})` : '';
    const [W, H] = arenaSize();
    if (game.scale.width !== W || game.scale.height !== H) game.scale.resize(W, H);
    const quads = { a: [0, 0], b: [1, 0], c: [0, 1], d: [1, 1] };
    const hw = Math.floor(W / 2), hh = Math.floor(H / 2);
    for (const v of VIEWS) {
      const sc = game.scene.getScene(v); if (!sc || !sc.cameras) continue;
      const on = state.view === 'all' || state.view === v;
      sc.sys.setVisible(on); sc.sys.setActive(on || (v === 'b' && state.view === 'd') || (v === 'c' && state.view === 'e'));   // D draws B's world and E draws C's, so they keep running
      if (state.view === 'all') sc.cameras.main.setViewport(quads[v][0] * hw, quads[v][1] * hh, hw, hh);
      else sc.cameras.main.setViewport(0, 0, W, H);
      sc.cameras.main.setZoom(state.zoom); sc.applyWalls(); sc.draw();
    }
    $$('.quad-label').forEach(l => {
      const q = quads[l.dataset.q]; const show = state.view === 'all';
      l.style.display = show ? 'block' : 'none';
      l.style.left = (q[0] * hw * scale + 8) + 'px'; l.style.top = (q[1] * hh * scale + 8) + 'px';
    });
    const dOn = state.view === 'd' || state.view === 'e' || state.view === 'all';
    if (dOn) loadThree().then(() => layoutD()).catch(e => { status.textContent = e.message; });
    else $('#d-canvas').style.display = 'none';
    layoutD();
    readouts();
  }
  function layoutD() {
    const scale = state.frame ? Math.min(1, $('#arena-wrap').clientWidth / 1920) : 1;
    const [W, H] = arenaSize();
    if (state.view === 'd' || state.view === 'e') sizeD(0, 0, W, H, scale);
    else if (state.view === 'all') sizeD(Math.floor(W / 2), Math.floor(H / 2), Math.floor(W / 2), Math.floor(H / 2), scale);
    else { $('#d-canvas').style.display = 'none'; D.on = false; }
  }

  // How much floor each camera shows, from the hero outward. World px; 32 px = one tile.
  function sight(view, W, H, z) {
    const hw = W / 2 / z, hh = H / 2 / z;
    if (view === 'c' || view === 'e') return [hw / Math.SQRT2, hh * Math.SQRT2];
    if (view === 'd') return [hw, hh / Math.sin(53 * Math.PI / 180)];
    return [hw, hh];
  }
  // The room's size on screen at 1x, walls included
  function roomBox(view) {
    const r = ROOM ? ROOM.room : { interior: [-1024, -384, -672, -224], wallT: 16, wallH: 80 };
    const w = r.interior[1] - r.interior[0] + 2 * r.wallT, h = r.interior[3] - r.interior[2] + 2 * r.wallT;
    if (view === 'a') return [640, 448];
    if (view === 'b') return [w + .25 * r.wallH, h + .75 * r.wallH];
    if (view === 'c' || view === 'e') return [w + h, (w + h) / 2 + 1.22 * r.wallH];
    return [w + Math.cos(53 * Math.PI / 180) * 0, h * Math.sin(53 * Math.PI / 180) + r.wallH * Math.cos(53 * Math.PI / 180)];
  }
  function fitText(view, W, H, z) {
    const [bw, bh] = roomBox(view), vw = W / z, vh = H / z;
    if (bw <= vw && bh <= vh) return 'whole room fits';
    return `${Math.round(Math.min(1, vw / bw) * 100)}% of its width, ${Math.round(Math.min(1, vh / bh) * 100)}% of its height`;
  }
  const row = (k, v) => `<div class="row"><span>${k}</span><b>${v}</b></div>`;
  const tiles = px => (px / 32).toFixed(1).replace(/\.0$/, '');
  const NAMES = { a: 'A Today', b: 'B Steeper 3/4', c: 'C Isometric', d: 'D Real 3D', e: 'E Iso 3D' };
  function readouts() {
    const [W, H] = arenaSize(), z = state.zoom;
    const views = state.view === 'all' ? ['a', 'b', 'c', 'd'] : [state.view];
    const vw = state.view === 'all' ? Math.floor(W / 2) : W, vh = state.view === 'all' ? Math.floor(H / 2) : H;
    let html = `<p class="quiet">${state.frame ? '1080p frame' : 'This window'}: ${vw} × ${vh} px per view, zoom ${z}×.</p>`;
    for (const v of views) {
      const [sx, sy] = sight(v, vw, vh, z);
      html += row(NAMES[v] + ', room', fitText(v, vw, vh, z)) +
        row(NAMES[v] + ', sight', `${Math.round(sx)} px (${tiles(sx)} tiles) to the side, ${Math.round(sy)} px (${tiles(sy)}) up or down, ${(Math.min(sx, sy) / BILL_SPEED).toFixed(1)} s warning`);
    }
    $('#fit').innerHTML = html;
    const tb = $('#t1080 tbody'); tb.innerHTML = '';
    for (const v of ['a', 'b', 'c', 'd', 'e']) {
      const cell = z => { const [sx, sy] = sight(v, 1920, 1080, z); return `${fitText(v, 1920, 1080, z)}<br><span class="quiet">sight ${Math.round(sx)} × ${Math.round(sy)} px, ${(Math.min(sx, sy) / BILL_SPEED).toFixed(1)} s</span>`; };
      tb.insertAdjacentHTML('beforeend', `<tr><td>${NAMES[v]}</td><td>${cell(1)}</td><td>${cell(2)}</td></tr>`);
    }
    if (ROOM && !$('#gaps').dataset.done) {
      const M = ROOM.measurements; let g = '<p class="quiet">Measured on the renders: how much of each route stays visible once walls and furniture are drawn over it. Collision is unchanged; the 96 px rule is about what you can see to steer.</p>';
      for (const [k, label] of [['b_full', 'B, near walls full'], ['b_cut', 'B, near walls cut'], ['c_full', 'C, near walls full'], ['c_cut', 'C, near walls cut']]) {
        const r = M[k]; const lane = r['south lane (desks to south wall)'], aisle = r['aisle between desk rows'];
        g += row(label, `south lane ${Math.round(lane.visible_gap_min)} of ${Math.round(lane.world_gap)} px seen; aisle ${Math.round(aisle.visible_gap_min)} of ${aisle.world_gap}`);
      }
      $('#gaps').innerHTML = g; $('#gaps').dataset.done = '1';
    }
    status.textContent = `${state.view === 'all' ? 'Compare 2×2' : NAMES[state.view]} · ${z === 1 ? 'Wide 1×' : 'Close 2×'}${state.frame ? ' · 1080p frame' : ''}${state.view !== 'a' ? ' · near walls ' + (state.walls === 'full' ? 'full' : 'cut away') : ''}${state.view === 'd' ? ' · walks on B' : state.view === 'e' ? ' · walks on C' : ''}`;
  }
  const press = (sel, attr, val) => $$(sel).forEach(b => b.setAttribute('aria-pressed', String(b.dataset[attr] === String(val))));
  function set(opts) {
    Object.assign(state, opts);
    press('[data-view]', 'view', state.view); press('[data-zoom]', 'zoom', state.zoom); press('[data-walls]', 'walls', state.walls);
    $('#frame-btn').setAttribute('aria-pressed', String(state.frame));
    $$('[data-walls]').forEach(b => b.disabled = state.view === 'a');
    layout();
  }
  $$('[data-view]').forEach(b => b.onclick = () => set({ view: b.dataset.view }));
  $$('[data-zoom]').forEach(b => b.onclick = () => set({ zoom: +b.dataset.zoom }));
  $$('[data-walls]').forEach(b => b.onclick = () => set({ walls: b.dataset.walls }));
  $('#frame-btn').onclick = () => set({ frame: !state.frame });
  $('#reset-btn').onclick = () => VIEWS.forEach(v => { const s = game.scene.getScene(v); s.hero.x = START[0]; s.hero.y = START[1]; s.resetBills(); });
  new ResizeObserver(() => layout()).observe($('#arena-wrap'));

  // For screenshots and checks: LookTest.set({view:'b', zoom:1}); LookTest.simulate(3)
  window.LookTest = {
    set, state,
    simulate(seconds, input) {
      state.frozen = true;
      for (const v of VIEWS) { const s = game.scene.getScene(v); for (let t = 0; t < seconds; t += 1 / 60) s.advance(1 / 60); s.draw(); }
    },
    place(x, y) { VIEWS.forEach(v => { const s = game.scene.getScene(v); s.hero.x = x; s.hero.y = y; s.draw(); }); },
    reset() { $('#reset-btn').onclick(); },
    _hero(v) { const s = game.scene.getScene(v); return [Math.round(s.hero.x), Math.round(s.hero.y)]; },
    memory() {
      const tex = [];
      for (const v of VIEWS) { const s = game.scene.getScene(v); for (const k of s.textures.getTextureKeys()) { const src = s.textures.get(k).getSourceImage(); if (src && src.width) tex.push([k, src.width, src.height]); } }
      const uniq = Object.fromEntries(tex.map(t => [t[0], t]));
      return { textures: Object.values(uniq), heap: performance.memory ? performance.memory.usedJSHeapSize : null, d: D.cost };
    },
    get ready() { return !!game && VIEWS.every(v => { const s = game.scene.getScene(v); return s && s.hero; }); }
  };

  // ---------------------------------------------------------------- start
  fetch(BASE + 'room.json').then(r => r.json()).then(room => {
    ROOM = room;
    const [W, H] = arenaSize();
    game = new Phaser.Game({ type: Phaser.AUTO, parent: 'arena', backgroundColor: '#10142a', pixelArt: true, roundPixels: true,
      scale: { mode: Phaser.Scale.NONE, width: W, height: H }, scene: VIEWS.map(v => new View(v)), banner: false });
    const q = new URLSearchParams(location.search);
    if (q.get('shot')) document.body.classList.add('shot');
    if (ROUTE2) {   // the route 2 example: only view C, real sprites, near walls cut
      document.title = 'Midlife Survivors | Route 2 example';
      $('h1').textContent = 'Route 2: rendered pixel art';
      $('.eyebrow').textContent = 'DEV · ROUTES · 2 OF 3';
      $('main > p:not(.eyebrow)').textContent = 'The room is pictures made ahead of time and shown flat, like the art in the game today, laid out on the diamond grid. Your real hero and Bills walk among them. Lighting and shadows are baked in, so they never move, and the camera stays at this one angle. In the real thing the room art would be rendered from 3D at full quality; this blockout shows the idea.';
      $$('[data-view]').forEach(b => b.closest('.bar').hidden = true);
      $$('.card').forEach(c => { if (!/fit-h|t1080-h/.test(c.getAttribute('aria-labelledby'))) c.hidden = true; });
    }
    const wait = () => window.LookTest.ready ? set({ view: ROUTE2 ? 'c' : q.get('view') || 'a', zoom: +(q.get('zoom') || 2), frame: q.get('frame') === '1080', walls: ROUTE2 ? 'cut' : q.get('walls') || 'full' }) : setTimeout(wait, 50);
    wait();
  }).catch(e => { status.textContent = 'The room could not load: ' + e.message; });
})();
