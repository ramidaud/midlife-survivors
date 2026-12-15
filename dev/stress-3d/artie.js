(async function () {
  const T = THREE, $ = selector => document.querySelector(selector);
  const canvas = $('canvas'), slider = $('#time');
  const renderer = new T.WebGLRenderer({ canvas, antialias: true });
  renderer.autoClear = false;
  renderer.shadowMap.enabled = true;
  renderer.setPixelRatio(devicePixelRatio);
  renderer.setClearColor(0x83a89a);
  const scene = new T.Scene(), camera = new T.OrthographicCamera(-1, 1, 1, -1, .1, 100);
  const sun = new T.DirectionalLight(0xfff0cf, .8);
  sun.position.set(-2.6, 5.2, -3);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -2, right: 2, top: 2, bottom: -2, far: 15 });
  sun.shadow.normalBias = .005;
  scene.add(sun, new T.AmbientLight(0xffffff, .35), new T.HemisphereLight(0xfff0cf, 0x303750, .45));
  const floor = new T.Mesh(new T.PlaneGeometry(80, 80), new T.ShadowMaterial({opacity: .24}));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);
  const loader = new T.GLTFLoader();
  const pair = await Promise.all(['artie','artie-game'].map(async name => {
    const {scene: root, animations} = await loader.loadAsync('models/' + name + '.glb' + (name === 'artie-game' ? '?moves=20' : ''));
    applyArtieLook(root);
    scene.add(root);
    return { root, animations, mixer: new T.AnimationMixer(root) };
  }));
  const carry = createArtieCarry(pair[1].root);
  const socket = pair[1].root.getObjectByName('MugSocket');
  const originalHand = pair[0].root.getObjectByName(socket.parent.name);
  let seconds = 0, duration, running = true, slow = false, close = false, yaw;
  function select(a, b, first) {
    $(a).setAttribute('aria-pressed', first);
    $(b).setAttribute('aria-pressed', !first);
  }
  const buttons = { Walking: '#walk', Jog: '#jog', Sprint: '#sprint', Blend: '#blend', Idle: '#idle', Hurt: '#hurt', 'Level-up': '#level',
    'Idle-Watch': '#watch', 'Idle-Sip': '#sip', 'Level-up-Pump': '#pump', 'Level-up-Toast': '#toast', Shuffle: '#shuffle',
    'Show-Flex': '#show-flex', 'Show-Aim': '#show-aim', 'Show-Blow': '#show-blow',
    'Show-Shuffle': '#show-shuffle', Shows: '#shows', Tasks: '#tasks' };
  const tasks = ['Task-Pound', 'Task-Printer', 'Task-Water', 'Task-Snack', 'Task-Whiteboard', 'Task-Cooler'];
  for (const task of tasks) buttons[task] = '#' + task.toLowerCase();
  const shows = Object.keys(buttons).filter(n => n.startsWith('Show-'));
  const [original, game] = pair;
  const clip = (model, name) => T.AnimationClip.findByName(model.animations, name);
  // Subtract the first pose once, on a copy. Only the upper body reacts.
  const flinch = clip(game, 'Hurt').clone();
  flinch.tracks = flinch.tracks.filter(track => !/Hips|Leg|Foot|Toe/.test(track.name));
  T.AnimationUtils.makeClipAdditive(flinch, 0);
  const surprise = $('#surprised');
  const features = ['ArtieBody', 'ArtieSmile'].map(name => {
    const mesh = game.root.getObjectByName(name);
    return { weights: mesh.morphTargetInfluences, index: mesh.morphTargetDictionary.Surprised };
  });
  const walk = clip(game, 'Walking'), jog = clip(game, 'Jog');
  const fade = .2;
  let move, gap, elapsed, stride;
  function start(model, animation) {
    const action = model.mixer.clipAction(animation).reset().setEffectiveWeight(1).play();
    action.paused = true;
    return action;
  }
  // In a shuffle both actions need equipped wrists before the mixer blends
  // them. Sample Carry into a temporary copy, leaving the source Idle intact.
  let equippedIdle;
  function idleClip(name) {
    if (name !== 'Idle') return clip(game, name);
    if (equippedIdle) return equippedIdle;
    const idle = clip(game, name);
    equippedIdle = idle.clone();
    const action = start(game, idle);
    const hand = socket.parent;
    const joints = [hand, hand.parent, hand.parent.parent];
    const tracks = joints.map(joint => equippedIdle.tracks.find(t => t.name === joint.name + '.quaternion'));
    // All three tracks share v07's 30 Hz sample times.
    tracks[0].times.forEach((time, i) => {
      carry.restore();
      action.time = time;
      game.mixer.update(0);
      carry.apply('Idle');
      joints.forEach((joint, j) => joint.quaternion.toArray(tracks[j].values, i * 4));
    });
    carry.restore();
    action.stop();
    return equippedIdle;
  }

  const idleFade = .15;
  let bag, nextIdle, nextAction, showingOff, lastShow, loopingTasks, taskIndex;
  function pickIdle(previous) {
    if (!bag.length) bag = ['Idle', 'Idle-Watch', 'Idle-Sip'];
    const choices = bag.filter(n => n !== previous);
    const name = choices[Math.floor(Math.random() * choices.length)];
    bag.splice(bag.indexOf(name), 1);
    return name;
  }
  function queueIdle() {
    if (loopingTasks) {
      nextIdle = move === 'Idle' ? tasks[taskIndex++ % tasks.length] : 'Idle';
    } else if (!showingOff) nextIdle = pickIdle(move);
    else if (move === 'Idle') {
      const choices = shows.filter(n => n !== lastShow);
      nextIdle = choices[Math.floor(Math.random() * choices.length)];
    } else {
      lastShow = move;
      nextIdle = 'Idle';
    }
    nextAction = start(game, idleClip(nextIdle)).setEffectiveWeight(0);
    // Four 0.625 s knocks fit one errand slot.
    duration = loopingTasks ? (move === 'Idle' ? .8 : 2.5) : game.action.getClip().duration;
    slider.max = Math.round(duration * 30);
    $('#variant').textContent = 'Game · ' + move;
  }
  function motion(name) {
    carry.restore();
    bag = [];
    nextAction = null;
    showingOff = name === 'Shows';
    loopingTasks = name === 'Tasks';
    taskIndex = 0;
    const shuffling = loopingTasks || showingOff || name === 'Shuffle';
    move = loopingTasks || showingOff ? 'Idle' : shuffling ? pickIdle() : name;
    const reaction = name === 'Hurt' || name.startsWith('Level-up');
    for (const [key, id] of Object.entries(buttons)) $(id).setAttribute('aria-pressed', key === name);
    $('#stride').hidden = name !== 'Hurt';
    surprise.checked = name === 'Sprint';
    const atRest = tasks.includes(move) || move.startsWith('Idle') || move.startsWith('Show-') || move.startsWith('Level-up-');
    const reference = name === 'Sprint' ? 'Running' : atRest ? 'Idle' : 'Walking';
    $('#reference').textContent = 'v07 · ' + reference;
    elapsed = seconds = 0;
    // Leave a beat between one-shots so a flinch never reads as a tremor.
    gap = name === 'Hurt' ? .85 : reaction ? .65 : 0;
    pair.forEach(model => model.mixer.stopAllAction());
    for (const { weights, index } of features) weights[index] = 0;
    original.action = start(original, clip(original, reference));
    const walkingHit = name === 'Hurt' && $('#moving').checked;
    stride = walkingHit || name === 'Blend' ? start(game, walk) : null;
    // Prepare the copy before any other gameplay action can influence it.
    if (shuffling) idleClip('Idle');
    const animation = shuffling ? idleClip(move) : name === 'Blend' ? jog : clip(game, name);
    game.action = start(game, walkingHit ? flinch : animation);
    duration = name === 'Blend' ? walk.duration + fade + 2 * jog.duration : animation.duration;
    slider.max = Math.round(duration * 30);
    if (shuffling) queueIdle();
    else $('#variant').textContent = socket.visible ? 'Gameplay · Carry' : 'Gameplay · No mug';
  }
  const heads = pair.map(({root}) => root.getObjectByName('mixamorigHead'));
  let grip = false, face = false;
  function view(near, hand = false, portrait = false) {
    face = portrait;
    grip = hand;
    close = near;
    yaw = face ? 0 : hand ? -1.49 : close ? -.96 : -Math.PI / 4;
    $('#iso').setAttribute('aria-pressed', !close && !hand && !face);
    $('#close').setAttribute('aria-pressed', close && !hand && !face);
    $('#face').setAttribute('aria-pressed', face);
    $('#hand').setAttribute('aria-pressed', hand);
  }
  function play(on) {
    running = on;
    $('#play').textContent = on ? 'Pause' : 'Play';
  }
  for (const [name, id] of Object.entries(buttons)) {
    $(id).onclick = () => { motion(name); play(true); };
  }
  $('#moving').onchange = () => { motion('Hurt'); play(true); };
  $('#iso').onclick = () => view(false);
  $('#close').onclick = () => view(true);
  $('#face').onclick = () => view(true, false, true);
  $('#hand').onclick = () => view(true, true);
  $('#play').onclick = () => play(!running);
  $('#slow').onclick = e => e.target.setAttribute('aria-pressed', slow = !slow);
  $('#mug').onchange = e => {
    socket.visible = e.target.checked;
    if (!nextAction) $('#variant').textContent = socket.visible ? 'Gameplay · Carry' : 'Gameplay · No mug';
  };
  slider.oninput = () => { play(false); elapsed = seconds = duration * slider.value / slider.max; };
  let x;
  canvas.onpointerdown = e => { canvas.setPointerCapture(e.pointerId); x = e.clientX; };
  canvas.onpointermove = e => {
    if (!canvas.hasPointerCapture(e.pointerId)) return;
    yaw -= (e.clientX - x) * .012;
    x = e.clientX;
  };
  let w, h;
  function resize() {
    w = Math.floor(canvas.clientWidth / 2);
    h = canvas.clientHeight;
    renderer.setSize(w * 2, h, false);
  }
  new ResizeObserver(resize).observe(canvas);
  resize();
  view(false);
  motion('Walking');
  $('p').textContent = 'Drag to rotate both models. Scrub to pause. Shuffles and tasks blend over 0.15 s. Walk to Jog blends over 0.2 s.';
  const target = new T.Vector3(), palm = new T.Vector3();
  let last = performance.now();
  function draw(now) {
    if (running) {
      const dt = Math.max(0, now - last) * (slow ? .0005 : .001);
      elapsed += dt;
      // Stay in Jog after the transition. Press Walk to Jog again to replay it.
      if (nextAction) {
        seconds += Math.min(.1, dt);
        if (seconds >= duration) {
          seconds += idleFade - duration;
          game.action.stop();
          game.action = nextAction.setEffectiveWeight(1);
          move = nextIdle;
          queueIdle();
        }
      } else if (move === 'Blend' && elapsed >= duration) {
        seconds = duration - 2 * jog.duration + (elapsed - duration) % (2 * jog.duration);
      } else {
        seconds = Math.min(duration, elapsed % (duration + gap));
      }
    }

    last = now;
    slider.value = Math.round(seconds * slider.max / duration);
    $('#frame').textContent = slider.value + ' / ' + slider.max;
    const el = close ? .09 : Math.PI / 6;
    const height = face ? Math.max(.65, .54 * h / w) : grip ? Math.max(.56, .56 * h / w) : Math.max(close ? 2.24 : Math.max(2.65, h * 1.9 / 181), 1.56 * h / w);
    camera.top = height / 2;
    camera.bottom = -camera.top;
    camera.right = camera.top * w / h;
    camera.left = -camera.right;
    target.set(0, .95, 0);
    carry.restore();
    // Sample paused actions directly. Background loops keep their own cadence.
    original.action.time = elapsed % original.action.getClip().duration;
    if (stride) stride.time = elapsed % stride.getClip().duration;
    game.action.time = loopingTasks ? seconds % game.action.getClip().duration : seconds;
    let weight = 0;
    if (move === 'Blend') {
      // Integrate cadence through the fade so both actions share foot phase.
      const t = Math.max(0, seconds - walk.duration);
      weight = Math.min(1, t / fade);
      const accelerated = t < fade ? t * weight / 2 : t - fade / 2;
      const phase = ((seconds - accelerated) / walk.duration + accelerated / jog.duration) % 1;
      stride.time = phase * walk.duration;
      game.action.time = phase * jog.duration;
      stride.setEffectiveWeight(1 - weight);
      game.action.setEffectiveWeight(weight);
    }
    if (nextAction) {
      nextAction.time = Math.max(0, seconds - duration + idleFade);
      const mix = Math.min(1, nextAction.time / idleFade);
      nextAction.setEffectiveWeight(mix);
      game.action.setEffectiveWeight(1 - mix);
    }
    original.mixer.update(0);
    game.mixer.update(0);
    for (const { weights, index } of features) weights[index] = Number(surprise.checked);
    // Both actions have equipped arms. Only correct the rim after blending.
    if (socket.visible && (showingOff || loopingTasks)) carry.apply(move === 'Idle' ? nextIdle : move);
    else if (socket.visible && !nextAction) carry.apply(weight === 1 ? 'Jog' : move, weight);
    camera.position.setFromSphericalCoords(10, Math.PI / 2 - el, yaw).add(target);
    camera.lookAt(target);
    camera.updateProjectionMatrix();
    renderer.clear();
    pair.forEach((_, i) => {
      pair.forEach(({root}, j) => root.visible = j === i);
      if (face) {
        heads[i].localToWorld(target.set(0, .16, .07));
        camera.position.setFromSphericalCoords(10, Math.PI / 2 - .06, yaw).add(target);
        camera.lookAt(target);
      } else if (grip) {
        if (i === 0) originalHand.getWorldPosition(target);
        else socket.getWorldPosition(target).lerp(socket.parent.getWorldPosition(palm), .5);
        camera.position.setFromSphericalCoords(10, Math.PI / 2 - .24, yaw).add(target);
        camera.lookAt(target);
      }
      renderer.setViewport(i * w, 0, w, h);
      renderer.render(scene, camera);
    });
    requestAnimationFrame(draw);
  }
  requestAnimationFrame(draw);
})().catch(error => { document.querySelector('p').textContent = 'Comparison failed to load. ' + error.message; });
