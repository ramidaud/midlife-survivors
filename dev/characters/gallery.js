// Cast comparison. One WebGL canvas split in two (left model, right model),
// one shared camera, plus the 2D sprite sheet beside it. Crowd models use the
// run's own motion code from ../play-3d, so what moves here moves in the game.
(async function () {
  'use strict';
  const T = THREE, $ = s => document.querySelector(s);
  const { pixels, body, mix, phoneMotion: PM, view: VIEW } = OFFICE;
  const params = new URLSearchParams(location.search);
  const status = $('#status');

  // ---------------------------------------------------------------- renderer
  const canvas = $('#three');
  const renderer = new T.WebGLRenderer({ canvas, antialias: true });
  renderer.outputEncoding = T.sRGBEncoding;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.autoClear = false;
  renderer.info.autoReset = false;
  const css = getComputedStyle(document.documentElement);
  const token = name => new T.Color(css.getPropertyValue(name).trim() || '#000').convertSRGBToLinear();
  const line = token('--ms-line'), paper = token('--ms-paper');
  // Clear colors skip output encoding, so pass the token unconverted.
  renderer.setClearColor(new T.Color(css.getPropertyValue('--ms-surface').trim()));
  // Three hard toon steps, the same ramp the office uses.
  const toonSteps = new T.DataTexture(new Uint8Array([108, 108, 108, 255, 192, 192, 192, 255, 255, 255, 255, 255]), 3, 1, T.RGBAFormat);
  toonSteps.minFilter = toonSteps.magFilter = T.NearestFilter;
  toonSteps.generateMipmaps = false;
  toonSteps.needsUpdate = true;

  function makeScene() {
    const scene = new T.Scene();
    // Office lighting: warm sun from above, cool bounce from the floor.
    scene.add(new T.AmbientLight(0xffffff, .145));
    scene.add(new T.HemisphereLight(paper, line, .37));
    const sun = new T.DirectionalLight(0xfff4e0, .72);
    sun.position.set(-3, 7, -4.2);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.bias = -.0005;
    sun.shadow.normalBias = .02;
    Object.assign(sun.shadow.camera, { left: -2, right: 2, top: 2, bottom: -2, near: 1, far: 20 });
    scene.add(sun);
    const shadow = new T.Mesh(new T.PlaneGeometry(12, 12), new T.ShadowMaterial({ opacity: .3 }));
    shadow.rotation.x = -Math.PI / 2;
    shadow.receiveShadow = true;
    const grid = new T.GridHelper(12, 24, line, line);
    grid.material.transparent = true;
    grid.material.opacity = .55;
    grid.position.y = .001;
    scene.add(shadow, grid);
    return { scene, grid, actor: null };
  }
  const sides = [makeScene(), makeScene()];
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, .1, 60);

  // ---------------------------------------------------------------- loading
  // Fetch first so the page can show each file's real size.
  const loader = new T.GLTFLoader();
  const files = new Map();
  function load(url) {
    if (!files.has(url)) files.set(url, fetch(url).then(r => {
      if (!r.ok) throw new Error(url + ' ' + r.status);
      return r.arrayBuffer();
    }).then(buf => new Promise((ok, fail) => loader.parse(buf.slice(0), url.replace(/[^/]*$/, ''), gltf => ok({ gltf, bytes: buf.byteLength }), fail))));
    return files.get(url);
  }
  const triangles = root => {
    let n = 0;
    root.traverse(o => { if (o.isMesh && !o.userData.ink) { const g = o.geometry; n += (g.index ? g.index.count : g.attributes.position.count) / 3; } });
    return Math.round(n);
  };
  const mb = bytes => bytes > 1e6 ? (bytes / 1048576).toFixed(1) + ' MB' : Math.round(bytes / 1024) + ' KB';
  const height = geometry => { geometry.computeBoundingBox(); return geometry.boundingBox.max.y - geometry.boundingBox.min.y; };
  const firstMesh = gltf => gltf.scene.getObjectByProperty('isMesh', true).geometry;

  // ---------------------------------------------------------------- crowd actors
  // A one-slot copy of crowd.js: same pose functions, same scale rules, same tints.
  async function crowdActor(entry, model, index) {
    const { gltf, bytes } = await load(model.url);
    const geo = firstMesh(gltf).clone();
    // Donuts and Bills share the Bill height rule (crowd.js swarmScale).
    const billUrl = index ? '../play-3d/models/bill-swarm-high.glb' : '../play-3d/models/bill-swarm.glb';
    const billGeo = entry.kind === 'bill' ? geo : firstMesh((await load(billUrl)).gltf);
    const swarmScale = body.bill / height(billGeo);
    const motion = entry.kind === 'spam' ? createSpamMotion(T, geo, 1) : entry.kind === 'donut' ? createDonutMotion(T, geo, 1) : createWalk(T, geo, 1);
    const mat = motion.material(new T.MeshToonMaterial({ vertexColors: true, side: T.DoubleSide, gradientMap: toonSteps }));
    const mesh = new T.InstancedMesh(geo, mat, 1);
    mesh.customDepthMaterial = motion.material(new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }));
    mesh.castShadow = true;
    mesh.frustumCulled = false;
    mesh.setColorAt(0, new T.Color(1, 1, 1));
    geo.computeBoundingBox();
    const phoneScale = body.bill / geo.boundingBox.max.y;
    const stats = OFFICE[entry.game];
    const size = stats.size / OFFICE.bill.size;
    const walk = BillSwarmMotion.settings.walk;
    const cycle = swarmScale * walk.stride / walk.duty;
    const tint = new T.Color(), white = new T.Color(1, 1, 1), hit = new T.Color(1, .55, .48);
    const own = entry.game === 'lateFee' || entry.game === 'calendarInvite' || entry.game === 'bill'
      ? new T.Color(stats.tint).convertSRGBToLinear() : white;
    const b = { phase: 0, face: 0, dying: false, t: 0, popAt: 0, ringing: false, charge: false, life: 0, lunge: 0, flash: 0, roll: 0 };
    const transform = new T.Matrix4();
    const phone = entry.kind === 'spam', snack = entry.kind === 'donut', fee = entry.game === 'lateFee';
    b.popAt = fee || snack ? .16 : mix.pop;
    let clock = 0, motionId = 'walk', hidden = false;
    function set(m) { motionId = m.id; clock = 0; b.phase = 0; Object.assign(b, { dying: false, t: 0, ringing: false, charge: false, life: 0, lunge: 0, flash: 0 }); }
    // Returns metres travelled this step, for the treadmill floor.
    function tick(dt, m) {
      clock += dt;
      hidden = false;
      let speed = stats.speed, period = phone ? phoneScale * PM.creepCycle : cycle;
      b.dying = false; b.ringing = false; b.charge = false;
      if (m.dash) b.charge = true;
      if (m.cycle) {
        // Creep, stop and ring, then dash. The run's own timings.
        const creep = stats.ringAfterMs / 1000, ring = stats.ringPauseMs / 1000, dash = 1.1;
        const t = clock % (creep + ring + dash);
        b.life = t * 1000;
        if (t >= creep && t < creep + ring) { b.ringing = true; speed = 0; }
        else if (t >= creep + ring) b.charge = true;
      }
      if (b.charge && phone) { speed = stats.dashSpeed; period = phoneScale * PM.dashCycle; }
      if (m.lunge) {
        // Wind up, spring, settle, repeat.
        const t = clock % 1.1;
        b.lunge = Math.min(.48, t);
        if (t > .7) b.lunge = 0;
      } else b.lunge = 0;
      if (m.flash && clock % 1 < dt) b.flash = mix.flash;
      if (m.defeat) {
        // Walk, pop, rest, repeat.
        const t = clock % 1.4;
        if (t > .7) {
          b.dying = true;
          b.t = Math.min(b.popAt, t - .7);
          hidden = t - .7 > b.popAt;
          speed = 0;
        }
      }
      const travel = dt * speed / pixels;
      if (!b.ringing && !b.dying) b.phase = (b.phase + travel / (period * size)) % 1;
      if (snack) motion.pose(0, b);
      else if (phone) motion.pose(0, b);
      else motion.pose(0, b.phase);
      tint.copy(b.flash > 0 ? hit : phone || snack ? white : own);
      let scale = (phone ? phoneScale : swarmScale) * size;
      if (b.dying && !fee && !snack) {
        const rise = T.MathUtils.clamp((b.t - mix.swell) / (mix.pop - mix.swell), 0, 1);
        scale *= 1 + .32 * rise;
        if (!phone) tint.setScalar(12);
      }
      const c = Math.cos(b.face) * scale, s = Math.sin(b.face) * scale;
      const roll = b.dying && fee ? 2 * Math.PI * b.t / b.popAt : 0;
      if (phone && b.dying) {
        const squash = 1 - .27 * Math.sin(Math.PI * b.t / b.popAt);
        transform.set(c, 0, s, 0, 0, scale * squash, 0, 0, -s, 0, c, 0, 0, 0, 0, 1);
      } else if (roll) {
        const x = Math.cos(roll), y = Math.sin(roll), h = body.bill * size / 2;
        transform.set(c * x, -c * y, s, c / scale * y * h, scale * y, scale * x, 0, h * (1 - x), -s * x, s * y, c, -s / scale * y * h, 0, 0, 0, 1);
      } else transform.set(c, 0, s, 0, 0, scale, 0, 0, -s, 0, c, 0, 0, 0, 0, 1);
      mesh.setMatrixAt(0, transform);
      mesh.setColorAt(0, tint);
      mesh.instanceMatrix.needsUpdate = true;
      mesh.instanceColor.needsUpdate = true;
      mesh.count = hidden ? 0 : 1;
      motion.upload(1);
      b.flash -= dt;
      return travel;
    }
    return {
      root: mesh, set, tick, height: body.bill * size, focus: .55,
      stats: `${triangles(mesh).toLocaleString()} triangles · ${mb(bytes)}`
    };
  }

  // ---------------------------------------------------------------- Artie
  async function artieActor(entry, model, index) {
    const { gltf, bytes } = await load(model.url);
    const root = gltf.scene;
    // The file is shared between loads, so copy what we change.
    const tris = triangles(root);
    applyArtieLook(root);
    root.traverse(o => { if (o.isMesh && o.material && o.material.side === T.BackSide) o.userData.ink = true; });
    root.updateMatrixWorld(true);
    const box = new T.Box3().setFromObject(root.getObjectByName('Artie') || root);
    const raw = box.max.y - box.min.y;
    if (raw > .1) root.scale.setScalar(body.hero / raw);
    const mixer = new T.AnimationMixer(root);
    const carry = model.carry ? createArtieCarry(root) : null;
    const faces = ['ArtieBody', 'ArtieSmile'].map(n => root.getObjectByName(n)).filter(m => m && m.morphTargetDictionary && 'Surprised' in m.morphTargetDictionary)
      .map(m => ({ w: m.morphTargetInfluences, i: m.morphTargetDictionary.Surprised }));
    let action = null, clipName = null, surprised = false;
    const speeds = { walk: 1, jog: 1.08, sprint: 1.5 };
    function set(m) {
      mixer.stopAllAction();
      if (carry) carry.restore();
      clipName = m.clips[index] || 'Idle';
      const clip = T.AnimationClip.findByName(gltf.animations, clipName);
      action = clip ? mixer.clipAction(clip).reset().play() : null;
      surprised = !!m.surprised;
      for (const f of faces) f.w[f.i] = surprised ? 1 : 0;
      result.note = m.clips[index] ? clipName : 'No ' + m.label + ' clip, showing Idle';
    }
    function tick(dt, m) {
      if (carry) carry.restore();
      mixer.update(dt);
      if (carry) carry.apply(clipName);
      return speeds[m.id] ? dt * speeds[m.id] * OFFICE.player.speed / pixels : 0;
    }
    const result = {
      root, set, tick, height: body.hero, focus: .52, note: '',
      stats: `${tris.toLocaleString()} triangles · ${mb(bytes)}`
    };
    return result;
  }

  // ---------------------------------------------------------------- 2D sprite
  const sprite = $('#sprite'), ctx = sprite.getContext('2d');
  const sheets = new Map();
  function sheetImage(url) {
    if (!sheets.has(url)) sheets.set(url, new Promise((ok, fail) => {
      const img = new Image();
      img.onload = () => {
        const c = document.createElement('canvas');
        c.width = img.width; c.height = img.height;
        const x = c.getContext('2d', { willReadFrequently: true });
        x.drawImage(img, 0, 0);
        const d = x.getImageData(0, 0, c.width, c.height);
        for (let i = 0; i < d.data.length; i += 4) if (d.data[i] === 255 && d.data[i + 1] === 0 && d.data[i + 2] === 255) d.data[i + 3] = 0;
        x.putImageData(d, 0, 0);
        ok(c);
      };
      img.onerror = () => fail(new Error('Missing ' + url));
      img.src = url;
    }));
    return sheets.get(url);
  }
  let sheet = null, sheetVersion = null, spriteClock = 0;
  function drawSprite(dt, entry, m) {
    const w = sprite.clientWidth, h = sprite.clientHeight;
    if (sprite.width !== w || sprite.height !== h) { sprite.width = w; sprite.height = h; }
    ctx.clearRect(0, 0, w, h);
    if (!sheet || !sheetVersion) return;
    const spec = entry.sheet, v = sheetVersion;
    const [fw, fh] = spec.size, frames = v.frames || spec.frames, ms = v.ms || spec.ms;
    spriteClock += dt * (m.sheetSpeed || 1);
    const frame = Math.floor(spriteClock * 1000 / ms) % frames;
    const row = spec.rows ? spec.rows[m.sheet || 'walk'] : 0;
    // Whole-number scale only, like the 2D game.
    const scale = Math.max(1, Math.min(Math.floor((h - 16) / fh), Math.floor((w - 16) / fw)));
    ctx.imageSmoothingEnabled = false;
    // Ground line to match the 3D floor.
    const y = Math.round((h + fh * scale) / 2);
    ctx.fillStyle = css.getPropertyValue('--ms-line');
    ctx.fillRect(0, y, w, 2);
    ctx.drawImage(sheet, frame * fw, row * fh, fw, fh, Math.round((w - fw * scale) / 2), y - fh * scale, fw * scale, fh * scale);
  }

  // ---------------------------------------------------------------- UI
  const views = {
    game: { label: 'Game', yaw: Math.PI / 4, el: VIEW.elevation, zoom: 1 },
    front: { label: 'Front', yaw: 0, el: 6, zoom: 1 },
    side: { label: 'Side', yaw: Math.PI / 2, el: 6, zoom: 1 },
    back: { label: 'Back', yaw: Math.PI, el: 12, zoom: 1 },
    close: { label: 'Close', yaw: Math.PI / 5, el: 14, zoom: 2.4 }
  };
  const speeds = [['¼×', .25], ['½×', .5], ['1×', 1]];
  let entry, motionDef, viewId = params.get('view') in views ? params.get('view') : 'game', yaw = views[viewId].yaw, rate = 1, running = true, loadId = 0;
  const pressed = (box, el) => { for (const b of box.children) if (b.tagName === 'BUTTON' && b.id !== 'pause') b.setAttribute('aria-pressed', b === el); };
  function button(parent, text, on, cls) {
    const b = document.createElement('button');
    b.textContent = text;
    if (cls) b.className = cls;
    b.setAttribute('aria-pressed', 'false');
    b.onclick = () => on(b);
    parent.appendChild(b);
    return b;
  }
  function remember() {
    const url = new URL(location.href);
    url.searchParams.set('c', entry.id);
    url.searchParams.set('m', motionDef.id);
    url.searchParams.set('view', viewId);
    history.replaceState(null, '', url);
  }
  for (const [id, v] of Object.entries(views)) {
    const b = button($('#views'), v.label, el => { viewId = id; yaw = v.yaw; pressed($('#views'), el); remember(); });
    if (id === viewId) b.setAttribute('aria-pressed', 'true');
  }
  for (const [label, value] of speeds) {
    const b = button($('#speeds'), label, el => { rate = value; pressed($('#speeds'), el); });
    if (value === 1) b.setAttribute('aria-pressed', 'true');
  }
  $('#speeds').appendChild($('#pause'));
  $('#pause').onclick = () => { running = !running; $('#pause').textContent = running ? 'Pause' : 'Play'; };

  function chooseMotion(m) {
    motionDef = m;
    spriteClock = 0;
    for (const s of sides) if (s.actor) s.actor.set(m);
    pressed($('#motions'), [...$('#motions').children].find(b => b.dataset.id === m.id));
    $('#sheet-note').textContent = sheetVersion ? sheetVersion.label + (sheetVersion.note ? ' · ' + sheetVersion.note : '') + (entry.sheet.rows ? '' : ' · walk loop') : '';
    updateStats();
    remember();
  }
  function updateStats() {
    sides.forEach((s, i) => {
      if (!s.actor) return;
      const note = s.actor.note ? ' · ' + s.actor.note : '';
      $('#stats-' + i).textContent = s.actor.stats + (s.draws ? ' · ' + s.draws + ' draw calls with floor' : '') + note;
    });
  }
  async function chooseVersion(v, el) {
    sheetVersion = v;
    pressed($('#versions'), el);
    sheet = null;
    try { sheet = await sheetImage(v.url); } catch (e) { status.textContent = e.message; }
    $('#sheet-note').textContent = v.label + (v.note ? ' · ' + v.note : '') + (entry.sheet.rows ? '' : ' · walk loop');
  }

  const built = new Map(); // one actor per character and side, reused when you come back
  async function choose(e, motionId) {
    const mine = ++loadId;
    entry = e;
    pressed($('#cast'), [...$('#cast').children].find(b => b.dataset.id === e.id));
    $('#name').textContent = e.name;
    $('#role').textContent = e.role;
    $('#about').textContent = e.status;
    $('#links').replaceChildren(...e.links.map(l => Object.assign(document.createElement('a'), { href: l.href, textContent: l.label + ' →' })));
    $('#motions').replaceChildren();
    for (const m of e.motions) button($('#motions'), m.label, () => { chooseMotion(m); }).dataset.id = m.id;
    $('#versions').replaceChildren();
    e.sheet.versions.forEach((v, i) => { const b = button($('#versions'), v.label, el => chooseVersion(v, el)); if (!i) chooseVersion(v, b); });
    e.models.forEach((m, i) => {
      $('#label-' + i).textContent = m.label;
      $('#stats-' + i).textContent = 'Loading…';
      if (sides[i].actor) sides[i].scene.remove(sides[i].actor.root);
      sides[i].actor = null;
    });
    status.textContent = 'Loading ' + e.name + '…';
    const make = e.kind === 'artie' ? artieActor : crowdActor;
    try {
      const actors = await Promise.all(e.models.map((m, i) => {
        const key = e.id + ':' + i;
        if (!built.has(key)) built.set(key, make(e, m, i));
        return built.get(key);
      }));
      if (mine !== loadId) return;
      actors.forEach((a, i) => { sides[i].actor = a; sides[i].scene.add(a.root); });
      chooseMotion(e.motions.find(m => m.id === motionId) || e.motions[0]);
      status.textContent = e.models.map(m => m.label + (m.note ? ': ' + m.note : '')).join(' · ');
    } catch (err) {
      if (mine === loadId) status.textContent = 'Could not load ' + e.name + '. ' + err.message;
      console.error(err);
    }
  }
  for (const e of CAST) button($('#cast'), e.name, () => choose(e), 'cast').dataset.id = e.id;

  // Drag to turn both models.
  let dragX = null;
  canvas.onpointerdown = e => { canvas.setPointerCapture(e.pointerId); dragX = e.clientX; };
  canvas.onpointermove = e => { if (dragX === null) return; yaw -= (e.clientX - dragX) * .012; dragX = e.clientX; };
  canvas.onpointerup = canvas.onpointercancel = () => { dragX = null; };

  // ---------------------------------------------------------------- loop
  const target = new T.Vector3();
  let last = performance.now(), statTimer = 0;
  window.galleryDiag = { frames: 0, draws: [0, 0] };
  function frame(now) {
    const dt = running ? Math.min(.05, (now - last) / 1000) * rate : 0;
    last = now;
    const w = Math.floor(canvas.clientWidth / 2), h = canvas.clientHeight;
    const ratio = Math.min(devicePixelRatio, 2);
    if (canvas.width !== Math.floor(w * 2 * ratio) || canvas.height !== Math.floor(h * ratio)) {
      renderer.setPixelRatio(ratio);
      renderer.setSize(w * 2, h, false);
    }
    if (entry && motionDef) drawSprite(dt, entry, motionDef);
    renderer.setScissorTest(false);
    renderer.clear();
    renderer.setScissorTest(true);
    const v = views[viewId];
    sides.forEach((s, i) => {
      const a = s.actor;
      if (!a || !w || !h) return;
      const travel = a.tick(dt, motionDef);
      // Treadmill: the floor slides back under a model walking in place (+Z).
      s.grid.position.z = ((s.grid.position.z - travel) % .5 + .5) % .5 - .5;
      const tall = Math.max(a.height * 1.45, 1.1) / v.zoom;
      const aspect = w / h;
      const half = Math.max(tall / 2, tall / 2 / aspect * .75);
      camera.top = half; camera.bottom = -half;
      camera.right = half * aspect; camera.left = -camera.right;
      target.set(0, v.zoom > 1 ? a.height * .78 : a.height * a.focus, 0);
      camera.position.setFromSphericalCoords(20, Math.PI / 2 - v.el * Math.PI / 180, yaw).add(target);
      camera.lookAt(target);
      camera.updateProjectionMatrix();
      renderer.setViewport(i * w, 0, w, h);
      renderer.setScissor(i * w, 0, w, h);
      renderer.info.reset();
      renderer.render(s.scene, camera);
      s.draws = renderer.info.render.calls;
      window.galleryDiag.draws[i] = s.draws;
    });
    window.galleryDiag.frames++;
    if (++statTimer % 30 === 1) updateStats();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  const start = CAST.find(e => e.id === params.get('c')) || CAST[0];
  choose(start, params.get('m'));
})().catch(error => { document.querySelector('#status').textContent = 'Gallery failed to load. ' + error.message; console.error(error); });
