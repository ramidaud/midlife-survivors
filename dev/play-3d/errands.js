// Errands in 3D (Dec 15). Ported from the 2D game (src/errands.js, src/data/errands.js).
// A TO-DO shows up, a ring marks the spot, and Artie has to stand there and do the
// task. Rami's call (Dec 15): hold still for a few seconds while Bills can still hit
// you; moving cancels it. Finishing pays a reward plus the 2D payoff: a shockwave,
// bonus XP and 15 s of CHECKED OFF (+50% damage and XP).
// Edit freely: prop is the 3D prop the errand happens at, task names Artie's animation
// (Codex clips named Task-<task> replace the stand-in lean when they land).
// URL: ?errands=0 turns errands off, ?errand=<id> starts that errand a few seconds in.
window.OFFICE_ERRANDS = {
  on: true,
  perRun: 3,          // errands per run
  startAge: 41.5,     // the first one shows up about a minute in
  gap: 120,           // quiet seconds after one ends before the next
  time: 45,           // seconds to get there and finish
  minDistance: 13.75, // pick one at least this far away (1100 px in 2D), so it's a walk
  hold: 2.5,          // seconds Artie has to stand still doing it
  reach: .75,         // how close to the ring's centre counts as "on it"
  payoff: {radius: 4, xpLevelFrac: .5, seconds: 15, damage: 1.5, xp: 1.5},
  list: [
    {id: 'printing', prop: 'printer', area: 'bullpen', task: 'printer', reward: 'coins',
      place: 'the printer in the Bullpen', doing: 'Fixing the printer',
      text: 'Pick up your printing before someone reads it.', done: 'Got it. Nobody saw page 3.'},
    {id: 'snack', prop: 'kitchen_counter', area: 'bullpen', task: 'snack', reward: 'snack',
      place: 'the kitchen counter in the Bullpen', doing: 'Raiding the snack drawer',
      text: 'Grab a snack before the 2:00 meeting.', done: 'Fueled up. The meeting could have been an email.'},
    {id: 'roadmap', prop: 'roadmap_whiteboard', area: 'bullpen', task: 'whiteboard', reward: 'level',
      place: 'the roadmap whiteboard in the Bullpen', doing: 'Updating the roadmap',
      text: 'Update the roadmap whiteboard. Again.', done: 'Roadmap updated. Q3 is now Q4.'},
    {id: 'fruitTree', prop: 'fruit_tree', area: 'bullpen', task: 'water', reward: 'coins',
      place: 'the fruit tree in the Bullpen', doing: 'Watering the tree',
      text: 'Water the office fruit tree. Nobody else will.', done: 'Watered. It looks slightly less disappointed.'},
    {id: 'water', prop: 'water_cooler', area: 'lobby', task: 'cooler', reward: 'heal',
      place: 'the water cooler in the Lobby', doing: 'Refilling your bottle',
      text: 'Refill your water bottle. Hydration is a lifestyle.', done: 'Hydrated. Your doctor would be proud.'},
  ],
};

// Little bits that fly off a task: paper, water drops, crumbs, bubbles, dust, fruit.
// One instanced draw for everything, so a task never costs more than one call.
window.createTaskBits = function(room) {
  const T = THREE, P = room.P, cap = 64;
  const mesh = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1),
    new T.MeshToonMaterial({gradientMap: room.toonSteps}), cap);
  mesh.frustumCulled = false; mesh.count = 0;
  mesh.instanceColor = new T.InstancedBufferAttribute(new Float32Array(cap * 3), 3).setUsage(T.DynamicDrawUsage);
  room.scene.add(mesh);
  const bits = [], spare = Array.from({length: cap}, () => ({})), dummy = new T.Object3D(), tint = new T.Color();
  const looks = {
    ribbon: {color: 0xffbd63, size:[.16,.05,.075], gravity:12, drag:1.5, life:.42},
    spark:  {color: OFFICE.pack?.spark??P.water, size: [.085,.085,.085], gravity: 10, drag: 3, life: .24},
    paper:  {color: P.paper, size: [.22, .012, .3], gravity: 2.2, drag: 2.4, life: 1.6},
    drop:   {color: P.water, size: [.05, .07, .05], gravity: 9, drag: 0, life: .9},
    crumb:  {color: P.oak, size: [.045, .045, .045], gravity: 9, drag: 0, life: .8},
    bubble: {color: P.paper, size: [.06, .06, .06], gravity: -1.2, drag: 1, life: .9},
    dust:   {color: P.cream, size: [.09, .09, .09], gravity: -.4, drag: 4, life: .6},
    fruit:  {color: P.russet, size: [.13, .13, .13], gravity: 0, drag: 6, life: 5},
    leaf:   {color: P.sage, size: [.1, .02, .14], gravity: 1.6, drag: 2, life: 1.2},
    ink:    {color: P.navy, size: [.24, .035, .02], gravity: 0, drag: 0, life: 5},
    wave:   {color: P.sage, size: [.16, .05, .16], gravity: 0, drag: 2.2, life: .45},
  };
  function emit(kind, x, y, z, vx = 0, vy = 0, vz = 0, yaw = 0) {
    const b = spare.pop() || bits.shift();
    if (!b) return;
    const L = looks[kind];
    b.kind = kind; b.x = x; b.y = y; b.z = z; b.vx = vx; b.vy = vy; b.vz = vz;
    b.age = 0; b.life = L.life;
    // Cosmetic bursts must not change the next card deal.
    if(kind==='ribbon'){b.spin=8;b.yaw=yaw;}
    else {b.spin=(Math.random()-.5)*6;b.yaw=yaw||Math.random()*6.3;}
    bits.push(b);
  }
  function tick(dt) {
    for (let i = bits.length - 1; i >= 0; i--) {
      const b = bits[i], L = looks[b.kind];
      b.age += dt;
      if (b.age >= b.life) { spare.push(bits[i]); bits.splice(i, 1); continue; }
      const k = Math.exp(-L.drag * dt);
      b.vx *= k; b.vz *= k; b.vy = b.vy * (L.drag ? k : 1) - L.gravity * dt;
      b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
      if (b.y < .02 && L.gravity > 0) { b.y = .02; b.vx = b.vz = b.vy = 0; b.spin = 0; }
    }
  }
  function draw() {
    let n = 0;
    for (const b of bits) {
      const L = looks[b.kind], fade = Math.min(1, (b.life - b.age) / .25, b.age / .06 + .3);
      dummy.position.set(b.x, b.y, b.z);
      dummy.rotation.set(b.kind === 'paper' || b.kind === 'leaf' || b.kind === 'ribbon' ? b.age * b.spin * .3 : 0, b.yaw + b.age * b.spin, 0);
      dummy.scale.set(L.size[0] * fade, L.size[1] * fade, L.size[2] * fade);
      dummy.updateMatrix(); mesh.setMatrixAt(n, dummy.matrix);
      mesh.setColorAt(n++, tint.setHex(L.color));
    }
    mesh.count = n;
    mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor.needsUpdate = true;
  }
  function clear() { while (bits.length) spare.push(bits.pop()); mesh.count = 0; }
  return {emit, tick, draw, clear, mesh};
};

window.createErrands = function({room, crowd, hero, run, bits, camera, params, off, reward, defeatNear, onDone}) {
  const T = THREE, E = OFFICE_ERRANDS, S = Math.SQRT1_2, r = OFFICE.body.heroRadius;
  const $ = s => document.querySelector(s);
  const chip = $('#todo'), arrow = $('#todo-arrow'), bar = $('#taskbar');
  const arrowTag = arrow.appendChild(document.createElement('em')); // direction arrows name where they lead (Dec 25)
  const forced = E.list.find(e => e.id === params.get('errand'));
  const disabled = off || params.get('errands') === '0' || !E.on;
  // Find each errand's prop once.
  const spots = new Map();
  for (const e of E.list) {
    for (const c of room.plan.chunks) {
      if (c.id !== e.area) continue;
      const p = c.props.find(p => p.key === e.prop);
      if (p) { spots.set(e.id, {x: p.x, z: p.z}); break; }
    }
  }
  // Floor ring + floating clipboard tag. Two small draws, only while an errand is up.
  const marker = new T.Group(); marker.visible = false; room.scene.add(marker);
  const ring = new T.Mesh(new T.RingGeometry(.55, .68, 40).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({color: room.P.cream, transparent: true, opacity: .9, depthWrite: false}));
  ring.position.y = .03; ring.renderOrder = 2; marker.add(ring);
  const fill = new T.Mesh(new T.CircleGeometry(.55, 40, 0, 0).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({color: room.P.sage, transparent: true, opacity: .55, depthWrite: false}));
  fill.position.y = .025; fill.renderOrder = 2; marker.add(fill);
  const tag = (() => {
    const c = document.createElement('canvas'); c.width = 256; c.height = 96;
    const g = c.getContext('2d');
    g.fillStyle = '#171c35'; g.fillRect(0, 0, 256, 96);
    g.fillStyle = '#f2d7a1'; g.fillRect(6, 6, 244, 84);
    g.fillStyle = '#171c35'; g.fillRect(22, 26, 40, 40); g.fillStyle = '#f2d7a1'; g.fillRect(28, 32, 28, 28);
    g.fillStyle = '#171c35'; g.font = '34px Silkscreen, monospace'; g.textBaseline = 'middle'; g.fillText('TO-DO', 78, 50);
    const tex = new T.CanvasTexture(c); tex.encoding = T.sRGBEncoding;
    const s = new T.Sprite(new T.SpriteMaterial({map: tex, depthWrite: false}));
    s.scale.set(1.1, .41, 1); s.renderOrder = 3;
    return s;
  })();
  marker.add(tag);

  let active = null, given = 0, nextAt = 0, used = [], doneUntil = 0, clock = 0;
  const point = new T.Vector3();
  // Stand beside the prop, not in front of it, so the camera sees Artie in profile.
  function standSpot(p) {
    let best = null, score = Infinity;
    for (const d of [.95, 1.15, 1.4, 1.7, 2.1]) for (let i = 0; i < 16; i++) {
      const a = i / 16 * Math.PI * 2, ux = Math.sin(a), uz = Math.cos(a);
      const x = p.x + ux * d, z = p.z + uz * d;
      const b = room.bounds;
      if (x < b.x0 || x > b.x1 || z < b.z0 || z > b.z1 || !room.free(x, z, r + .05)) continue;
      const s = d + .7 * Math.abs(-ux * S + uz * S);
      if (s < score) { score = s; best = {x, z}; }
    }
    return best;
  }
  function pick() {
    const fresh = E.list.filter(e => !used.includes(e.id) && spots.has(e.id));
    const ready = fresh.map(e => ({e, at: standSpot(spots.get(e.id))}))
      .filter(o => o.at && crowd.reachable(o.at, r));
    const far = ready.filter(o => Math.hypot(o.at.x - hero.x, o.at.z - hero.z) >= E.minDistance);
    const list = far.length ? far : ready;
    return list.length ? list[Math.floor(Math.random() * list.length)] : null;
  }
  function start(o) {
    used.push(o.e.id);
    const prop = spots.get(o.e.id);
    active = {e: o.e, at: o.at, prop, until: run.seconds + E.time, held: 0, beat: 0};
    marker.position.set(o.at.x, 0, o.at.z); marker.visible = true;
    chip.hidden = false; chip.classList.remove('done', 'low');
    chip.innerHTML = '<b>TO-DO</b><span></span><i></i>';
    chip.children[1].textContent = 'Go to ' + o.e.place + ' and stand on the ring.';
    run.router.story('TO-DO', o.e.text + ' Follow the arrow, then hold still on the ring for a bonus.', run.seconds);
  }
  function clear() {
    if (active) nextAt = run.seconds + E.gap;
    active = null; marker.visible = false; arrow.hidden = true; bar.hidden = true;
    if (hero.task && hero.task !== 'pound') hero.task = null;
    if (!chip.classList.contains('done')) chip.hidden = true;
  }
  function finish() {
    const e = active.e, prop = active.prop, P = E.payoff;
    burst(e.task, prop, 1);
    for (let i = 0; i < 18; i++) {
      const a = i / 18 * Math.PI * 2;
      bits.emit('wave', hero.x, .15, hero.z, Math.sin(a) * P.radius * 2.6, 0, Math.cos(a) * P.radius * 2.6);
    }
    defeatNear(hero.x, hero.z, P.radius);
    reward(e, prop, P);
    hero.checkedOff = P.seconds;
    run.router.story('DONE', e.done + ' CHECKED OFF: +50% damage and XP for ' + P.seconds + ' s.', run.seconds);
    chip.classList.add('done'); chip.innerHTML = '<b>DONE</b><span></span>';
    chip.children[1].textContent = e.done;
    doneUntil = run.seconds + 2.5;
    onDone?.(e);
    clear();
  }
  function miss() {
    run.router.story('TO-DO', "Missed it. It'll still be there tomorrow. Probably.", run.seconds);
    clear();
  }
  // What the task throws around while Artie works (k = 0 while working, 1 on finish).
  function burst(task, p, k) {
    const n = k ? 8 : 1, hx = hero.x, hz = hero.z, rnd = () => Math.random() - .5;
    const tx = p.x - hx, tz = p.z - hz, d = Math.hypot(tx, tz) || 1, ux = tx / d, uz = tz / d;
    for (let i = 0; i < n; i++) {
      if (task === 'printer') bits.emit('paper', p.x + rnd() * .3, 1.05, p.z + rnd() * .3, -ux * 1.2 + rnd() * 1.6, 1.8 + Math.random(), -uz * 1.2 + rnd() * 1.6);
      else if (task === 'water') {
        if (k) bits.emit(i % 2 ? 'fruit' : 'leaf', p.x + rnd() * 1.1, 1.6 + Math.random() * .9, p.z + rnd() * 1.1, rnd(), k && i % 2 ? .4 : 1, rnd());
        else for (let j = 0; j < 3; j++) bits.emit('drop', hx + ux * .45 + rnd() * .1, 1.15, hz + uz * .45 + rnd() * .1, ux * Math.max(.6,(d-.45)*2.7) + rnd() * .2, 1.4, uz * Math.max(.6,(d-.45)*2.7) + rnd() * .2);
      } else if (task === 'snack') bits.emit('crumb', p.x - ux * .5 + rnd() * .3, 1.0, p.z - uz * .5 + rnd() * .3, rnd() * 1.4, .8 + Math.random(), rnd() * 1.4);
      else if (task === 'whiteboard') {
        const sx = -uz, sz = ux; // along the board
        const beat = k ? i : Math.floor(active ? active.beat : 0), along = beat % 5 - 2;
        // A rising earnings graph with a spectacular dive at the end.
        const graph=[0,.14,.20,.38,-.08];
        bits.emit('ink', p.x - ux * .12 + sx * along * .14, 1.22 + graph[beat%5] + rnd() * .05, p.z - uz * .12 + sz * along * .14, 0, 0, 0, Math.atan2(sx, sz) + Math.PI / 2);
      } else if (task === 'cooler') bits.emit('bubble', p.x + rnd() * .18, .95 + Math.random() * .2, p.z + rnd() * .18, 0, .6 + Math.random() * .5, 0);
    }
  }
  function aimArrow() {
    point.set(active.at.x, .6, active.at.z).project(camera);
    const w = innerWidth, h = innerHeight;
    const sx = (point.x + 1) * w / 2, sy = (1 - point.y) * h / 2;
    const pad = 56, top = chip.hidden ? 150 : chip.getBoundingClientRect().bottom + 28, bottom = 120;
    if (sx > pad && sx < w - pad && sy > top && sy < h - bottom) { arrow.hidden = true; return; }
    const cx = w / 2, cy = h / 2, ang = Math.atan2(sy - cy, sx - cx);
    const hw = w / 2 - pad, hh = Math.min(cy - top, h - bottom - cy);
    const t = Math.min(Math.abs(hw / Math.cos(ang)), Math.abs(hh / Math.sin(ang)));
    arrow.hidden = false;
    arrow.style.transform = 'translate(' + Math.round(cx + Math.cos(ang) * t) + 'px,' + Math.round(cy + Math.sin(ang) * t) + 'px) rotate(' + (ang + Math.PI / 2) + 'rad)';
    arrowTag.textContent = 'TO-DO · ' + active.e.place.replace(/^the /, '').replace(/ in the .*/, '').toUpperCase();
    arrowTag.style.transform = 'rotate(' + -(ang + Math.PI / 2) + 'rad) translate(' + (Math.cos(ang) < 0 ? '.9rem' : '-.9rem') + ',0) translateX(' + (Math.cos(ang) < 0 ? '50%' : '-50%') + ')';
  }
  function tick(dt) {
    clock += dt;
    if (hero.checkedOff > 0) hero.checkedOff = Math.max(0, hero.checkedOff - dt);
    if (doneUntil && run.seconds >= doneUntil) { doneUntil = 0; if (chip.classList.contains('done')) chip.hidden = true; }
    if (disabled) return;
    if(room.director&&(room.director.warning||run.hold)){
      if(active){
        active.suspendedAt??=run.seconds;
        marker.visible=false;chip.hidden=true;hide();
        if(hero.task&&hero.task!=='pound')hero.task=null;
      }
      return;
    }
    if(active?.suspendedAt!=null){
      active.until+=run.seconds-active.suspendedAt;
      active.suspendedAt=null;marker.visible=true;chip.hidden=false;
    }
    if (!active) {
      if (forced && !used.length && run.seconds >= 3) { const at = standSpot(spots.get(forced.id)); if (at) start({e: forced, at}); given++; return; }
      if (forced || given >= E.perRun || run.age < E.startAge || run.seconds < nextAt) return;
      if (run.doors.speaking || run.hold) return; // step 13: no new errand while a boss is on the floor
      const o = pick();
      if (o) { start(o); given++; }
      else nextAt = run.seconds + 5;
      return;
    }
    const left = Math.max(0, active.until - run.seconds);
    chip.lastElementChild.textContent = Math.ceil(left) + 's';
    chip.classList.toggle('low', left < 10);
    // Bob the tag and pulse the ring.
    tag.position.set(0, 2.05 + .1 * Math.sin(clock * 4.8), 0);
    const on = Math.hypot(hero.x - active.at.x, hero.z - active.at.z) < E.reach && hero.task !== 'pound';
    if (on && !hero.walking) {
      if (!active.held) chip.children[1].textContent = active.e.doing + '. Hold still!';
      active.held += dt * (hero.errandSpeed || 1); // Clocked In: Artie works 40% faster
      hero.task = active.e.task;
      hero.face = Math.atan2(active.prop.x - hero.x, active.prop.z - hero.z);
      hero.showOff = false;
      if ((active.beat += dt * 4) >= 1 + Math.floor(active.beat - dt * 4)) burst(active.e.task, active.prop, 0);
      bar.hidden = false; bar.firstElementChild.style.transform = 'scaleX(' + Math.min(1, active.held / E.hold) + ')';
      fill.scale.setScalar(Math.max(.01, Math.min(1, active.held / E.hold)));
      if (active.held >= E.hold) return finish();
    } else {
      if (active.held) chip.children[1].textContent = 'Moved. Stand on the ring and hold still.';
      active.held = 0; active.beat = 0;
      if (hero.task && hero.task !== 'pound') hero.task = null;
      bar.hidden = true; fill.scale.setScalar(.01);
    }
    ring.material.opacity = .65 + .3 * Math.sin(clock * 5);
    if (left <= 0) return miss();
    aimArrow();
  }
  function reset() {
    active = null; given = 0; nextAt = 0; used = []; doneUntil = 0;
    marker.visible = false; chip.hidden = true; arrow.hidden = true; bar.hidden = true;
    hero.checkedOff = 0; bits.clear();
  }
  function hide() { arrow.hidden = true; bar.hidden = true; }
  return {tick, reset, hide, burst, get active() { return active; }, start(id) {
    const e = E.list.find(x => x.id === id); const at = e && standSpot(spots.get(e.id));
    if (at) { if (active) clear(); start({e, at}); }
    return !!at;
  }};
};
