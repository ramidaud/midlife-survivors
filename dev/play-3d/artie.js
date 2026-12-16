// Gameplay rig from the artie.js comparison. Hurt overlays the current stride.
window.createArtie = function({scene}, game) {
  const T = THREE, root = game.scene;
  applyArtieLook(root);
  // Scale Artie to the game rule (1.75 m, matching office-sample) using his body mesh box.
  root.updateMatrixWorld(true);
  const bodyMesh = root.getObjectByName('Artie') || root;
  const box = new T.Box3().setFromObject(bodyMesh);
  const rawH = box.max.y - box.min.y;
  if (rawH > 0.1) root.scale.setScalar(OFFICE.body.hero / rawH);
  scene.add(root);
  const carry = createArtieCarry(root), mixer = new T.AnimationMixer(root);
  // Subtract the first pose once, on a copy. Only the upper body reacts.
  const flinch = T.AnimationClip.findByName(game.animations, 'Hurt').clone();
  flinch.tracks = flinch.tracks.filter(track => !/Hips|Leg|Foot|Toe/.test(track.name));
  T.AnimationUtils.makeClipAdditive(flinch, 0);

  const actions = {};
  for (const c of game.animations) actions[c.name] = mixer.clipAction(c.name === 'Hurt' ? flinch : c);
  actions.Hurt.setLoop(T.LoopOnce, 1);
  // Artie moves job 2: three level-ups and three idles, never the same twice in a row.
  const cheers = ['Level-up', 'Level-up-Pump', 'Level-up-Toast'].filter(n => actions[n]);
  for (const n of cheers) actions[n].setLoop(T.LoopOnce, 1);
  let level = actions['Level-up'];
  // Bake the Carry pose into a copy of Idle (as the review page does), so every
  // idle is a baked clip and they can crossfade without the mug arm popping.
  const hand = root.getObjectByName('MugSocket').parent, joints = [hand, hand.parent, hand.parent.parent];
  const equipped = T.AnimationClip.findByName(game.animations, 'Idle').clone();
  {
    const probe = mixer.clipAction(T.AnimationClip.findByName(game.animations, 'Idle')).play();
    const tracks = joints.map(j => equipped.tracks.find(t => t.name === j.name + '.quaternion'));
    if (tracks.every(Boolean)) tracks[0].times.forEach((time, i) => {
      carry.restore(); probe.time = time; mixer.update(0); carry.apply('Idle');
      joints.forEach((j, k) => j.quaternion.toArray(tracks[k].values, i * 4));
    });
    carry.restore(); probe.stop();
  }
  equipped.name = 'Idle (equipped)';
  const idles = {Idle: mixer.clipAction(equipped)};
  for (const n of ['Idle-Watch', 'Idle-Sip']) if (actions[n]) idles[n] = actions[n];
  // Artie moves job 3: show-offs play once, then hand back to Idle.
  const shows = ['Show-Flex', 'Show-Aim', 'Show-Blow', 'Show-Shuffle'].filter(n => actions[n]);
  for (const n of shows) { actions[n].setLoop(T.LoopOnce, 1); actions[n].clampWhenFinished = true; }
  let show = actions[shows[0]], lastShow;
  // Task clips (Codex, Task-Pound / Task-Printer / ...): loop while the task runs.
  const tasks = {};
  for (const c of game.animations) if (c.name.startsWith('Task-')) tasks[c.name.slice(5).toLowerCase()] = actions[c.name];
  let task = null;
  const baked = new Set([...Object.values(idles), actions.Jog, actions.Sprint, ...shows.map(n => actions[n]), ...Object.values(tasks)]);
  let bag = [], idle = 'Idle';
  function pick(list, previous) {
    if (!bag.length) bag = list.slice();
    const choices = bag.filter(n => n !== previous);
    const name = choices.length ? choices[Math.floor(Math.random() * choices.length)] : bag[0];
    bag.splice(bag.indexOf(name), 1);
    return name;
  }
  function act(name) {
    return name === 'Idle' ? idles[idle] : name === 'Level-up' ? level : name === 'Show' ? show : name === 'Task' ? task : actions[name];
  }
  let current, lastCheer, taskTime = 0, tilt = 0, poundIn = 0, poundStep = 0;
  root.rotation.order = 'YXZ'; // lean in Artie's own frame, then turn
  // Walk and Jog swap at the same foot phase, and warp their cadence through
  // the 0.2 s fade so the planted foot doesn't skate (Codex job 1 notes).
  const strides = {Walking: 1, Jog: 1, Sprint: 1};
  const surprised=[];
  root.traverse(mesh=>{
    const index=mesh.morphTargetDictionary?.Surprised;
    if(index!==undefined)surprised.push({weights:mesh.morphTargetInfluences,index});
  });
  function play(name) {
    carry.restore();
    if (name === 'Hurt') {
      if (current === 'Show') play('Idle'); // a hit breaks the show-off
      return actions.Hurt.reset().play();
    }
    if (name === current) return;
    if (strides[name] && strides[current]) {
      const from = actions[current], to = actions[name];
      const phase = from.time / from.getClip().duration % 1;
      to.reset().play();
      to.time = phase * to.getClip().duration;
      to.crossFadeFrom(from, .2, true);
      current = name;
      return;
    }
    if (name === 'Level-up') {
      lastCheer = pick(cheers, lastCheer);
      level = actions[lastCheer];
    }
    if (name === 'Show') {
      const choices = shows.filter(n => n !== lastShow);
      lastShow = choices[Math.floor(Math.random() * choices.length)];
      show = actions[lastShow];
    }
    if (name === 'Idle') idle = 'Idle';
    if (name === 'Level-up' || current === 'Level-up') mixer.stopAllAction();
    else if (current) act(current).fadeOut(.15);
    act(name).reset().play();
    if (current && current !== 'Level-up' && name !== 'Level-up') act(name).fadeIn(.15);
    current = name;
  }
  // Near the end of each idle loop, crossfade into another idle.
  let queued = false;
  function shuffle() {
    const from = idles[idle];
    const left = from.getClip().duration - from.time % from.getClip().duration;
    if (left > .16) { queued = false; return; }
    if (queued) return;
    queued = true;
    const next = pickIdle(idle);
    if (next === idle) return;
    idle = next;
    idles[next].reset().play().crossFadeFrom(from, .15, false);
  }
  let idleBag = [];
  function pickIdle(previous) {
    if (!idleBag.length) idleBag = Object.keys(idles);
    const choices = idleBag.filter(n => n !== previous);
    const name = choices.length ? choices[Math.floor(Math.random() * choices.length)] : previous;
    if (idleBag.includes(name)) idleBag.splice(idleBag.indexOf(name), 1);
    return name;
  }
  function tick(hero, dt, celebrating) {
    // A show-off holds until 0.15 s before its end, then fades back to Idle.
    const showing = current === 'Show' && show.time < show.getClip().duration - .15;
    const wantShow = shows.length && hero.showOff && current === 'Idle';
    if (hero.showOff && (wantShow || hero.walking || celebrating)) hero.showOff = false;
    const wantTask = hero.task && tasks[hero.task] && !hero.walking && !celebrating;
    if (wantTask && current === 'Task' && task !== tasks[hero.task]) play('Idle');
    if (wantTask) task = tasks[hero.task];
    play(wantTask ? 'Task' : celebrating && level.isRunning() ? 'Level-up' : hero.walking && !celebrating ?
      (hero.drink>0 ? 'Sprint' : hero.jogging ? 'Jog' : 'Walking') : showing || wantShow ? 'Show' : 'Idle');
    if (current === 'Idle') shuffle();
    root.position.set(hero.x,0,hero.z);
    root.rotation.y = hero.face;
    // Tasks (errands, pounding a wall). Codex's Task-<name> clips replace this stand-in:
    // until then Artie leans into the work on a beat over his idle.
    taskTime = hero.task ? taskTime + dt : 0;
    const lean = !hero.task || hero.walking || tasks[hero.task] ? 0 : hero.task === 'pound' ?
      .06 + .2 * Math.max(0, Math.sin(taskTime * 3.2 * 2 * Math.PI)) ** 2 :
      .1 + .05 * Math.sin(taskTime * 1.6 * 2 * Math.PI);
    tilt += (lean - tilt) * Math.min(1, dt * 18);
    root.rotation.x = tilt;
    // Task-Pound (round 2) swings overhead and keeps the mug tucked, so he squares up to the wall and
    // steps in until his fist meets the panel (0.30 m from the face). The step eases in over the
    // clip's crossfade, so the Walk/Idle mug never pokes into the drywall on the way.
    const pound = hero.task === 'pound' && tasks.pound && !hero.walking;
    poundIn = pound ? Math.min(1, poundIn + dt * 4) : Math.max(0, poundIn - dt * 6);
    if (pound) poundStep = Math.max(-.2, Math.min(.2, (hero.poundGap ?? .30) - .30));
    if (poundIn > 0) { // eases back out too, so letting go doesn't pop him 13 cm backwards
      const shift = poundStep * poundIn * poundIn;
      root.position.x += Math.sin(hero.face) * shift; root.position.z += Math.cos(hero.face) * shift;
    }
    root.position.x += Math.sin(hero.face) * tilt * .35;
    root.position.z += Math.cos(hero.face) * tilt * .35;
    mixer.update(dt);
    for(let i=0;i<surprised.length;i++){
      const face=surprised[i];
      face.weights[face.index]=hero.drink>0?1:0;
    }
    if (current === 'Level-up') return carry.apply('Level-up');
    // Baked clips keep their own mug arm. While one fades in or out, ease the Carry IK.
    let w = 0, top, best = 0;
    for (const a of baked) if (a && a.isRunning()) {
      const e = a.getEffectiveWeight(); w += e;
      if (e > best) { best = e; top = a.getClip().name; }
    }
    if (top === 'Idle (equipped)') top = 'Idle-Watch';
    if (w >= .999) carry.apply(top);
    else if (w > 0) carry.apply('Blend', Math.min(1, w));
    else carry.apply(current);
  }
  // pose names the clip on screen now (handy for the review page and show-offs).
  return {actions,play, tick, root, get duration() { return level.getClip().duration; },
    get pose() {
      return current === 'Idle' ? idle : current === 'Level-up' ? lastCheer : current === 'Show' ? lastShow : current;
    }};
};
