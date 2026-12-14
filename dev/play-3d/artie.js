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
  const level = actions['Level-up'].setLoop(T.LoopOnce, 1);
  actions.Hurt.setLoop(T.LoopOnce, 1);
  let current;
  // Walk and Jog swap at the same foot phase, and warp their cadence through
  // the 0.2 s fade so the planted foot doesn't skate (Codex job 1 notes).
  const strides = {Walking: 1, Jog: 1};
  function play(name) {
    carry.restore();
    if (name === 'Hurt') return actions.Hurt.reset().play();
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
    if (name === 'Level-up' || current === 'Level-up') mixer.stopAllAction();
    else if (current) actions[current].fadeOut(.15);
    actions[name].reset().play();
    if (current && current !== 'Level-up' && name !== 'Level-up') actions[name].fadeIn(.15);
    current = name;
  }
  function tick(hero, dt, celebrating) {
    play(celebrating && level.isRunning() ? 'Level-up' : hero.walking && !celebrating ?
      (hero.jogging ? 'Jog' : 'Walking') : 'Idle');
    root.position.set(hero.x,0,hero.z);
    root.rotation.y = hero.face;
    mixer.update(dt);
    // Jog keeps its baked mug reach. While it fades in or out, ease the Carry IK.
    const jog = current === 'Level-up' ? 0 : actions.Jog.isRunning() ? actions.Jog.getEffectiveWeight() : 0;
    if (jog >= .999) carry.apply('Jog');
    else if (jog > 0) carry.apply('Blend', jog);
    else carry.apply(current);
  }
  return {play, tick, root, duration:level.getClip().duration};
};
