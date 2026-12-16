// Dec 16: the four approved Meshy heroes (Codex V5, Rami's OK Dec 15) join the 3D game.
// The title lineup swaps the run's rig in place, so weapons, saves and the HUD stay as they are.
// Models: models/heroes/<phone|high>/<slug>.glb. Clips: Idle, Walking, Running, Hurt,
// Celebrate / Level-up (same clip, with face tracks), Expressions and Gaze (face demos).
window.HEROES_3D = [
  // id matches the 2D CHARACTERS list (src/data/meta.js). slug null = the classic gameplay Artie rig.
  {id:'officeWorker', slug:null, label:''},
  {id:'photographer', slug:'coach', label:'COACH'},
  {id:'gradStudent', slug:'grad-student', label:'AT 45'},
  {id:'coldWarCowboy', slug:'ben', label:'BEN'}
];
// ?hero=artie tries the Meshy Artie as The 9-to-5er (Rami picks which Artie stays).
window.heroSlug3D = function(entry, params) {
  return entry.id === 'officeWorker' && params.get('hero') === 'artie' ? 'artie' : entry.slug;
};

// Dec 16: the Soccer Dad is the new one-piece Coach, built from a high-detail master (Rami). High (desktop)
// loads the detailed master, Phone the light build made from it. ?coach=old brings back the first approved model, to compare.
window.heroModel3D = function(slug, quality, params) {
  const master = slug === 'coach' && params.get('coach') !== 'old';
  return 'models/heroes/' + (master ? quality + '/coach-master' : quality + '/' + slug) + '.glb';
};

// Raises the right arm (upper arm, then forearm) straight up, whatever pose the clip left it in.
// Bone names are matched loosely: three.js drops the colon from "mixamorig:RightArm".
window.fistPump = function(root) {
  const T = THREE, find = re => { let f; root.traverse(o => { if (!f && re.test(o.name)) f = o; }); return f; };
  const arm = find(/RightArm$/), fore = find(/RightForeArm$/), hand = find(/RightHand$/), left = find(/LeftArm$/);
  if (!arm || !fore || !hand || !left) return () => {};
  const a = new T.Vector3(), b = new T.Vector3(), cur = new T.Vector3(), out = new T.Vector3(), dir = new T.Vector3(),
    q = new T.Quaternion(), wq = new T.Quaternion(), pq = new T.Quaternion(), id = new T.Quaternion();
  function aim(bone, child, target, w) {
    bone.updateWorldMatrix(true, false); child.updateWorldMatrix(true, false);
    bone.getWorldPosition(a); child.getWorldPosition(b);
    cur.subVectors(b, a).normalize();
    q.setFromUnitVectors(cur, target); id.set(0, 0, 0, 1); id.slerp(q, w);
    bone.getWorldQuaternion(wq); wq.premultiply(id);
    bone.parent.getWorldQuaternion(pq);
    bone.quaternion.copy(pq.invert().multiply(wq));
    bone.updateMatrixWorld(true);
  }
  return w => {
    if (w <= .001) return;
    arm.getWorldPosition(a); left.getWorldPosition(b);
    out.subVectors(a, b); out.y = 0; out.normalize(); // the hero's right-hand side
    aim(arm, fore, dir.set(0, 1, 0).multiplyScalar(.93).addScaledVector(out, .3).normalize(), w);
    aim(fore, hand, dir.set(0, 1, 0).multiplyScalar(.97).addScaledVector(out, .1).normalize(), w);
  };
};

// One stable rig object for the whole session. use() swaps the model behind it.
window.createHeroRig = function(scene) {
  let inner = null, slug = null;
  const swaps = [], fits = new WeakMap();
  // PTO Day (Dec 16, Rami): the hero hops with a fist pumped high. powerups.js writes jump (metres) and
  // pump (0..1) in real seconds; every rig is raised the same way, so no hero needs its own clip.
  const fist = {jump: 0, pump: 0};
  return {
    fist,
    get root() { return inner.root; },
    get duration() { return inner.duration; },
    get pose() { return inner.pose; },
    get classic() { return !slug; },        // the classic rig has the mug IK, show-offs and task clips
    get fullClock() { return !!inner.fullClock; },
    get slug() { return slug; },
    play(name) { return inner.play(name); },
    tick(hero, dt, celebrating) {
      const out = inner.tick(hero, dt, celebrating);
      if (fist.jump > 0 || fist.pump > 0) {
        if (!fits.has(inner.root)) fits.set(inner.root, fistPump(inner.root));
        inner.root.position.y += fist.jump;
        fits.get(inner.root)(fist.pump);
        inner.after?.(hero); // the mug follows the raised hand
      }
      return out;
    },
    use(next, nextSlug) {
      if (next === inner) return;
      const old = inner;
      inner = next; slug = nextSlug || null;
      if (old) {
        next.root.visible = old.root.visible;
        scene.remove(old.root);
      }
      if (!next.root.parent) scene.add(next.root);
      for (const f of swaps) f(old, next);
    },
    onSwap(f) { swaps.push(f); }
  };
};

// Dec 16: every hero gets Artie's coffee mug (the game's one coffee-orange prop) on their MugSocket,
// the right-hand socket Codex left in each Meshy model. Same size in the world as Artie's.
window.attachMug = function(root, source) {
  const T = THREE, socket = root.getObjectByName('MugSocket'), src = source.scene;
  const mug = src.getObjectByName('Mug');
  if (!socket || !mug || socket.getObjectByName('Mug')) return;
  // Artie's mug height in metres, with Artie scaled to the 1.75 m game rule.
  src.updateMatrixWorld(true);
  const body = new T.Box3().setFromObject(src.getObjectByName('Artie') || src);
  const artieScale = OFFICE.body.hero / Math.max(.01, body.max.y - body.min.y);
  const want = new T.Box3().setFromObject(mug).getSize(new T.Vector3()).multiplyScalar(artieScale);
  const cup = new T.Mesh(mug.geometry.clone(), mug.material.clone());
  cup.name = 'Mug';
  cup.geometry.computeBoundingBox();
  cup.geometry.translate(...cup.geometry.boundingBox.getCenter(new T.Vector3()).negate().toArray()); // sit on the socket
  applyArtieLook(cup); // toon steps and the ink outline, like Artie's
  socket.add(cup);
  root.updateMatrixWorld(true);
  const got = new T.Box3().setFromObject(cup).getSize(new T.Vector3());
  cup.scale.multiplyScalar(Math.max(want.x, want.y, want.z) / Math.max(.001, got.x, got.y, got.z));
};

// The Meshy clips weren't made with a mug, so the hand turns every which way. Each frame the cup
// is set upright in the world (rim level, like Artie's), held by its handle, with the handle toward the body.
// Artie's mug: height on its Y axis, handle on its -Z side, about 11 cm from the middle of the cup.
window.carryMug = function(root) {
  const T = THREE, socket = root.getObjectByName('MugSocket'), cup = socket && socket.getObjectByName('Mug');
  if (!cup) return () => {};
  const qs = new T.Quaternion(), want = new T.Quaternion(), ps = new T.Vector3(), dir = new T.Vector3(), up = new T.Vector3(0, 1, 0);
  return hero => {
    socket.updateWorldMatrix(true, false);
    socket.getWorldQuaternion(qs); socket.getWorldPosition(ps);
    let ox = ps.x - root.position.x, oz = ps.z - root.position.z;
    const l = Math.hypot(ox, oz);
    if (l < 1e-4) { ox = Math.sin(hero.face); oz = Math.cos(hero.face); } else { ox /= l; oz /= l; }
    want.setFromAxisAngle(up, Math.atan2(ox, oz)); // handle (-Z) points back toward the body
    qs.invert();
    cup.quaternion.copy(qs).multiply(want);
    dir.set(ox, 0, oz).applyQuaternion(qs);
    cup.position.copy(dir).multiplyScalar(.11 * cup.scale.x); // the hand holds the handle, the cup sits outside it
  };
};

// Meshy hero rig, from Codex's V5 playtest (studio/heroes-v5-playtest/dev/play-3d/v5.js).
// Jog and Sprint reuse Running, the show-off is the Celebrate clip, tasks use the lean fallback.
window.createMeshyHero = function(game, mugSource) {
  const T = THREE, root = game.scene;
  applyArtieLook(root);
  // Same 1.75 m game rule as Artie, measured on the whole model in its rest pose.
  root.updateMatrixWorld(true);
  const box = new T.Box3().setFromObject(root);
  const rawH = box.max.y - box.min.y;
  if (rawH > 0.1) root.scale.setScalar(OFFICE.body.hero / rawH); // the rig adds it to the scene on use()
  if (mugSource) attachMug(root, mugSource);
  const carry = carryMug(root);
  const mixer = new T.AnimationMixer(root);
  const clip = name => T.AnimationClip.findByName(game.animations, name);
  // Upper body only, as an overlay on the current stride.
  const flinch = clip('Hurt').clone();
  flinch.tracks = flinch.tracks.filter(track => !/Hips|Leg|Foot|Toe/.test(track.name));
  T.AnimationUtils.makeClipAdditive(flinch, 0);
  const actions = {
    Idle: mixer.clipAction(clip('Idle')),
    Walking: mixer.clipAction(clip('Walking')),
    Hurt: mixer.clipAction(flinch),
    // Celebrate and Level-up are the same reaction with face tracks. Use one only.
    'Level-up': mixer.clipAction(clip('Level-up') || clip('Celebrate'))
  };
  actions.Hurt.setLoop(T.LoopOnce, 1);
  actions['Level-up'].setLoop(T.LoopOnce, 1);
  for (const [name, speed] of [['Jog', 1], ['Sprint', 1.22]]) {
    const c = clip('Running').clone(); c.name = name;
    actions[name] = mixer.clipAction(c); actions[name].timeScale = speed;
  }
  const cheer = clip('Celebrate').clone(); cheer.name = 'Show-Cheer';
  actions.Show = mixer.clipAction(cheer);
  actions.Show.setLoop(T.LoopOnce, 1); actions.Show.clampWhenFinished = true;
  const level = actions['Level-up'], show = actions.Show;
  const strides = {Walking: 1, Jog: 1, Sprint: 1};
  let current, taskTime = 0, tilt = 0;
  root.rotation.order = 'YXZ'; // lean in the hero's own frame, then turn
  function play(name) {
    if (name === 'Hurt') {
      if (current === 'Show') play('Idle'); // a hit breaks the show-off
      return actions.Hurt.reset().play();
    }
    if (name === current) return;
    if (strides[name] && strides[current]) {
      // Keep the foot phase through the swap so the planted foot doesn't skate.
      const from = actions[current], to = actions[name];
      const phase = from.time / from.getClip().duration % 1;
      to.reset().play();
      to.time = phase * to.getClip().duration;
      to.crossFadeFrom(from, .2, true);
      current = name;
      return;
    }
    if (name === 'Level-up' || current === 'Level-up') mixer.stopAllAction();
    else if (current) actions[current].fadeOut(.15);
    actions[name].reset().play();
    if (current && current !== 'Level-up' && name !== 'Level-up') actions[name].fadeIn(.15);
    current = name;
  }
  function tick(hero, dt, celebrating) {
    const showing = current === 'Show' && show.time < show.getClip().duration - .15;
    const wantShow = hero.showOff && current === 'Idle';
    if (hero.showOff && (wantShow || hero.walking || celebrating)) hero.showOff = false;
    play(celebrating && level.isRunning() ? 'Level-up' : hero.walking && !celebrating ?
      (hero.drink > 0 ? 'Sprint' : hero.jogging ? 'Jog' : 'Walking') : showing || wantShow ? 'Show' : 'Idle');
    root.position.set(hero.x, 0, hero.z);
    root.rotation.y = hero.face;
    // Errands and wall pounding: lean into the work on a beat until hero task clips exist.
    taskTime = hero.task ? taskTime + dt : 0;
    const lean = !hero.task || hero.walking ? 0 : hero.task === 'pound' ?
      .06 + .2 * Math.max(0, Math.sin(taskTime * 3.2 * 2 * Math.PI)) ** 2 :
      .1 + .05 * Math.sin(taskTime * 1.6 * 2 * Math.PI);
    tilt += (lean - tilt) * Math.min(1, dt * 18);
    root.rotation.x = tilt;
    root.position.x += Math.sin(hero.face) * tilt * .35;
    root.position.z += Math.cos(hero.face) * tilt * .35;
    mixer.update(dt);
    carry(hero);
  }
  return {play, tick, root, fullClock: true, after: hero => carry(hero), get duration() { return level.getClip().duration; },
    get pose() { return current === 'Show' ? 'Show-Cheer' : current; }};
};
