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
  const isHero = entry => entry.kind === 'artie' || entry.kind === 'employee';

  async function artieActor(entry, model, index) {
    const { gltf, bytes } = await load(model.url);
    const root = gltf.scene;
    // The file is shared between loads, so copy what we change.
    const tris = triangles(root);
    applyArtieLook(root);
    if (entry.kind === 'employee') applyEmployeeInk(root, entry.id);
    root.traverse(o => { if (o.isMesh && o.material && o.material.side === T.BackSide) o.userData.ink = true; });
    root.updateMatrixWorld(true);
    const box = new T.Box3().setFromObject(root.getObjectByName('Artie') || root);
    const raw = box.max.y - box.min.y;
    if (entry.kind === 'artie' && raw > .1) root.scale.setScalar(body.hero / raw);
    const mixer = new T.AnimationMixer(root);
    const carry = model.carry ? createArtieCarry(root) : null;
    // Every mesh with face shapes, outlines included (they share the weights array).
    const faces = [];
    root.traverse(o => { if (o.isMesh && o.morphTargetDictionary && !o.userData.ink) faces.push({ w: o.morphTargetInfluences, d: o.morphTargetDictionary }); });
    const head = root.getObjectByName('mixamorigHead');
    let action = null, clipName = null, surprised = false;
    const speeds = { walk: 1, jog: 1.08, sprint: 1.5 };
    function set(m) {
      mixer.stopAllAction();
      if (carry) carry.restore();
      clipName = m.clips[index] || 'Idle';
      const clip = T.AnimationClip.findByName(gltf.animations, clipName);
      action = clip ? mixer.clipAction(clip).reset().play() : null;
      surprised = !!m.surprised;
      result.note = !gltf.animations.length ? 'Static pose' : m.clips[index] ? clipName : 'No ' + m.label + ' clip, showing Idle';
    }
    // Clips key some face shapes (Hurt, Level-up, Sprint). Start each frame at
    // zero, let the clip write its shapes, then layer the chosen face on top.
    function shape(name, value) {
      for (const f of faces) if (name in f.d) f.w[f.d[name]] = Math.max(f.w[f.d[name]], value);
    }
    function tick(dt, m) {
      if (carry) carry.restore();
      for (const f of faces) f.w.fill(0);
      mixer.update(dt);
      if (carry) carry.apply(clipName);
      if (surprised) shape('Surprised', 1);
      for (const [name, value] of Object.entries(face.w)) shape(name, value * face.amount);
      if (face.blink && face.closed) for (const [name, value] of Object.entries(entry.blink || {})) shape(name, value * face.closed);
      return speeds[m.id] ? dt * speeds[m.id] * OFFICE.player.speed / pixels : 0;
    }
    const result = {
      root, set, tick, height: body.hero, focus: .52, note: '', head,
      stats: `${tris.toLocaleString()} triangles · ${mb(bytes)}`
    };
    return result;
  }

  // Shared face state for every Artie on screen.
  const face = { w: {}, amount: 1, blink: true, closed: 0 };
  let nextBlink = 2, blinkAt = -1;
  function blinkTick(t) {
    if (t > nextBlink) { blinkAt = t; nextBlink = t + 2.4 + Math.random() * 3; }
    const k = (t - blinkAt) / .16;
    face.closed = k >= 0 && k < 1 ? Math.sin(Math.PI * k) : 0;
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
    close: { label: 'Close', yaw: Math.PI / 5, el: 14, zoom: 2.4 },
    face: { label: 'Face', yaw: 0, el: 4, zoom: 5.5 }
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
    url.searchParams.set('c', lineup.on ? 'all' : entry.id);
    if (lineup.on) { url.searchParams.set('q', lineup.q); url.searchParams.delete('m'); }
    else { url.searchParams.set('m', motionDef.id); url.searchParams.delete('q'); }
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
    lineup.on = false;
    document.body.classList.remove('lineup');
    $('#tags').replaceChildren();
    setupFaces(e);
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
      sides[i].draws = 0;
    });
    status.textContent = 'Loading ' + e.name + '…';
    const make = isHero(e) ? artieActor : crowdActor;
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
  button($('#cast'), 'Full cast', () => showLineup(lineup.q), 'cast').dataset.id = 'all';

  // ---------------------------------------------------------------- expressions
  let faceShown = false;
  function setupFaces(e) {
    $('#face-set').hidden = !e.expressions;
    $('#faces').replaceChildren();
    face.w = {};
    $('#face-line').textContent = '';
    if (!e.expressions) return;
    for (const x of e.expressions) {
      const b = button($('#faces'), x.label, el => {
        face.w = x.w;
        $('#face-line').textContent = x.line;
        pressed($('#faces'), el);
        // First pick jumps to the Face camera so the change is visible.
        if (!faceShown && viewId !== 'face' && viewId !== 'close') {
          viewId = 'face'; yaw = views.face.yaw;
          pressed($('#views'), [...$('#views').children].find(v => v.textContent === 'Face'));
          remember();
        }
        faceShown = true;
      });
      if (x.id === 'neutral') { b.setAttribute('aria-pressed', 'true'); $('#face-line').textContent = x.line; }
    }
  }
  $('#amount').oninput = () => { face.amount = $('#amount').value / 100; $('#amount-out').textContent = $('#amount').value + '%'; };
  $('#blink').onchange = () => { face.blink = $('#blink').checked; };

  // ---------------------------------------------------------------- full cast
  // Everyone in one row at game size, Phone or High, walking in place.
  const lineup = { on: false, q: params.get('q') === 'high' ? 'high' : 'phone', ...makeScene(), actors: [], tris: 0, id: 0 };
  for (const q of ['phone', 'high']) {
    const b = button($('#lineup-q'), q === 'phone' ? 'Phone' : 'High', () => showLineup(q));
    b.dataset.q = q;
  }
  async function showLineup(q) {
    const mine = ++loadId;
    lineup.on = true;
    lineup.q = q;
    face.w = {};
    document.body.classList.add('lineup');
    // A straight-on row reads best. Turn the camera there once.
    if (viewId === 'game') {
      viewId = 'front'; yaw = views.front.yaw;
      pressed($('#views'), [...$('#views').children].find(v => v.textContent === 'Front'));
    }
    $('#face-set').hidden = true;
    pressed($('#cast'), [...$('#cast').children].find(b => b.dataset.id === 'all'));
    pressed($('#lineup-q'), [...$('#lineup-q').children].find(b => b.dataset.q === q));
    $('#label-0').textContent = 'Full cast · ' + (q === 'phone' ? 'Phone' : 'High');
    $('#stats-0').textContent = 'Loading…';
    $('#name').textContent = 'Full cast';
    $('#role').textContent = CAST.length + ' characters';
    $('#about').textContent = 'Everyone at game size. The three new heroes are in static poses. Artie uses his gameplay rig on both Phone and High, like the run does. The 2D sprites below share one scale.';
    $('#links').replaceChildren();
    status.textContent = 'Loading the cast…';
    remember();
    try {
      const actors = await Promise.all(CAST.map(e => {
        const hero = isHero(e);
        const index = e.kind === 'artie' || q === 'phone' ? 0 : 1;
        const key = 'line:' + e.id + ':' + index;
        if (!built.has(key)) {
          // Each hero needs a separate scene, so fetch it under its own address.
          const m = e.models[index], model = hero ? { ...m, url: m.url + (m.url.includes('?') ? '&' : '?') + 'lineup=1' } : m;
          built.set(key, (hero ? artieActor : crowdActor)(e, model, index).then(a => { a.set(e.motions[0]); return a; }));
        }
        return built.get(key);
      }));
      Promise.all(CAST.map(e => sheetImage(e.sheet.versions[0].url))).then(list => { lineup.sheets = list; }).catch(() => {});
      if (mine !== loadId) return;
      for (const a of lineup.actors) lineup.scene.remove(a.root);
      lineup.actors = actors;
      const gap = 1.05;
      actors.forEach((a, i) => { a.root.position.x = (i - (actors.length - 1) / 2) * gap; lineup.scene.add(a.root); });
      lineup.width = actors.length * gap;
      lineup.tris = actors.reduce((n, a) => n + parseInt(a.stats.replace(/,/g, ''), 10), 0);
      $('#tags').replaceChildren(...CAST.map(e => {
        const tag = Object.assign(document.createElement('span'), { textContent: e.name });
        tag.dataset.short = e.short || e.name;
        return tag;
      }));
      status.textContent = 'Drag to turn the whole row. Camera buttons work here too.';
    } catch (err) {
      if (mine === loadId) status.textContent = 'Could not load the cast. ' + err.message;
      console.error(err);
    }
  }
  const tagPoint = new T.Vector3();
  function drawLineup(dt, w2, h) {
    const v = views[viewId], aspect = w2 / h;
    let travelled = 0;
    for (const a of lineup.actors) travelled = a.tick(dt, { id: 'walk' }) || travelled;
    const wide = (lineup.width || 6) * 1.05, tall = 2.6;
    const half = Math.max(tall / 2, wide / 2 / aspect);
    camera.top = half; camera.bottom = -half; camera.right = half * aspect; camera.left = -camera.right;
    const el = viewId === 'face' || viewId === 'close' ? 10 : v.el;
    target.set(0, .8, 0);
    camera.position.setFromSphericalCoords(20, Math.PI / 2 - el * Math.PI / 180, yaw).add(target);
    camera.lookAt(target);
    camera.updateProjectionMatrix();
    renderer.setViewport(0, 0, w2, h);
    renderer.setScissor(0, 0, w2, h);
    renderer.info.reset();
    renderer.render(lineup.scene, camera);
    lineup.draws = renderer.info.render.calls;
    // Name tags under each pair of feet.
    const tags = $('#tags').children;
    lineup.actors.forEach((a, i) => {
      if (!tags[i]) return;
      tagPoint.set(a.root.position.x, -.12, 0).project(camera);
      tags[i].style.left = ((tagPoint.x + 1) / 2 * 100) + '%';
      tags[i].style.top = ((1 - tagPoint.y) / 2 * 100) + '%';
      // Short names when the row is too tight for full ones.
      const text = w2 / lineup.actors.length < 150 ? tags[i].dataset.short : CAST[i].name;
      if (tags[i].textContent !== text) tags[i].textContent = text;
    });
  }
  let lineClock = 0;
  function drawSpriteLineup(dt) {
    const w = sprite.clientWidth, h = sprite.clientHeight;
    if (sprite.width !== w || sprite.height !== h) { sprite.width = w; sprite.height = h; }
    ctx.clearRect(0, 0, w, h);
    if (!lineup.sheets) return;
    lineClock += dt;
    const specs = CAST.map(e => e.sheet), gap = 8;
    const total = specs.reduce((n, sp) => n + sp.size[0], 0) + gap * (specs.length - 1);
    const tallest = Math.max(...specs.map(sp => sp.size[1]));
    const fit = Math.min((w - 16) / total, (h - 16) / tallest);
    const scale = fit < 1 ? fit : Math.floor(fit);
    const y = Math.round((h + tallest * scale) / 2);
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = css.getPropertyValue('--ms-line');
    ctx.fillRect(0, y, w, 2);
    let x = Math.round((w - total * scale) / 2);
    specs.forEach((sp, i) => {
      const v = sp.versions[0], [fw, fh] = sp.size, frames = v.frames || sp.frames, ms = v.ms || sp.ms;
      const f = Math.floor(lineClock * 1000 / ms) % frames, row = sp.rows ? sp.rows[CAST[i].kind === 'employee' ? 'idle' : 'walk'] : 0;
      ctx.drawImage(lineup.sheets[i], f * fw, row * fh, fw, fh, x, y - fh * scale, fw * scale, fh * scale);
      x += (fw + gap) * scale;
    });
  }

  // Drag to turn both models.
  let dragX = null;
  canvas.onpointerdown = e => { canvas.setPointerCapture(e.pointerId); dragX = e.clientX; };
  canvas.onpointermove = e => { if (dragX === null) return; yaw -= (e.clientX - dragX) * .012; dragX = e.clientX; };
  canvas.onpointerup = canvas.onpointercancel = () => { dragX = null; };

  // ---------------------------------------------------------------- loop
  const target = new T.Vector3(), headLift = new T.Vector3(0, .07, 0);
  let last = performance.now(), statTimer = 0, blinkClock = 0;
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
    renderer.setScissorTest(false);
    renderer.clear();
    renderer.setScissorTest(true);
    blinkClock += dt;
    blinkTick(blinkClock);
    if (lineup.on) {
      drawSpriteLineup(dt);
      if (w && h) drawLineup(dt, w * 2, h);
      window.galleryDiag.draws = [lineup.draws || 0, lineup.draws || 0];
      window.galleryDiag.frames++;
      if (++statTimer % 30 === 1 && lineup.actors.length) $('#stats-0').textContent = lineup.tris.toLocaleString() + ' triangles in all · ' + (lineup.draws || 0) + ' draw calls with floor';
      requestAnimationFrame(frame);
      return;
    }
    if (entry && motionDef) drawSprite(dt, entry, motionDef);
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
      if (viewId === 'face' && a.head) a.head.localToWorld(target.set(0, 0, 0)).add(headLift);
      else target.set(0, v.zoom > 1 ? a.height * (viewId === 'face' ? .82 : .78) : a.height * a.focus, 0);
      camera.position.setFromSphericalCoords(20, Math.PI / 2 - v.el * Math.PI / 180, yaw).add(target);
      camera.lookAt(target);
      camera.updateProjectionMatrix();
      renderer.setViewport(i * w, 0, w, h);
      renderer.setScissor(i * w, 0, w, h);
      renderer.info.reset();
      renderer.render(s.scene, camera);
      if (!s.draws) statTimer = 0;
      s.draws = renderer.info.render.calls;
      window.galleryDiag.draws[i] = s.draws;
    });
    window.galleryDiag.frames++;
    if (++statTimer % 30 === 1) updateStats();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  if (params.get('c') === 'all') showLineup(lineup.q);
  else choose(CAST.find(e => e.id === params.get('c')) || CAST[0], params.get('m'));
})().catch(error => { document.querySelector('#status').textContent = 'Gallery failed to load. ' + error.message; console.error(error); });

// Static look review only. The body and props share local coordinates, so
// draw one inverted hull while keeping the color meshes independently selectable.
function applyEmployeeInk(root, id) {
  const eyeLine = { coach: 1.50, grad: 1.42, ben: 1.56 }[id];
  const oldInk = [], positions = [], indices = [];
  root.traverse(mesh => {
    if (!mesh.isMesh) return;
    if (mesh.material.side === THREE.BackSide) {
      oldInk.push(mesh);
      return;
    }
    const { position, normal } = mesh.geometry.attributes;
    const base = positions.length / 3;
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i), y = position.getY(i), z = position.getZ(i);
      // A full stroke would cover the lids and fine stubble.
      const face = y > eyeLine - .22 && y < eyeLine + .085 && z > .09 && Math.abs(x) < .16;
      const width = face ? .0004 : y > eyeLine ? .0048 : .004;
      positions.push(x + normal.getX(i) * width, y + normal.getY(i) * width, z + normal.getZ(i) * width);
    }
    for (const i of mesh.geometry.index.array) indices.push(base + i);
  });
  for (const mesh of oldInk) {
    mesh.parent.remove(mesh);
    mesh.material.dispose();
  }
  const hull = new THREE.BufferGeometry();
  hull.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  hull.setIndex(indices);
  root.add(new THREE.Mesh(hull, new THREE.MeshBasicMaterial({ color: 0x171c35, side: THREE.BackSide })));
}
