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
    const {scene: root, animations} = await loader.loadAsync('models/' + name + '.glb' + (name === 'artie-game' ? '?grip=5' : ''));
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
  function motion(walk) {
    carry.restore();
    select('#walk', '#idle', walk);
    seconds = 0;
    for (const model of pair) {
      const {mixer, animations} = model;
      mixer.stopAllAction();
      const clip = T.AnimationClip.findByName(animations, walk ? 'Walking' : 'Idle');
      duration = clip.duration;
      const action = model.action = mixer.clipAction(clip);
      action.clampWhenFinished = true;
      action.setLoop(T.LoopOnce, 1).reset().play();
    }
    slider.max = Math.round(duration * 30);
  }
  let grip = false;
  function view(near, hand = false) {
    grip = hand;
    close = near;
    yaw = hand ? -1.49 : close ? -.85 : -Math.PI / 4;
    $('#iso').setAttribute('aria-pressed', !close && !hand);
    $('#close').setAttribute('aria-pressed', close && !hand);
    $('#hand').setAttribute('aria-pressed', hand);
  }
  function play(on) {
    running = on;
    $('#play').textContent = on ? 'Pause' : 'Play';
  }
  $('#walk').onclick = () => motion(true);
  $('#idle').onclick = () => motion(false);
  $('#iso').onclick = () => view(false);
  $('#close').onclick = () => view(true);
  $('#hand').onclick = () => view(true, true);
  $('#play').onclick = () => play(!running);
  $('#slow').onclick = e => e.target.setAttribute('aria-pressed', slow = !slow);
  $('#mug').onchange = e => {
    socket.visible = e.target.checked;
    $('#variant').textContent = socket.visible ? 'Gameplay · Carry' : 'Gameplay · v07';
  };
  slider.oninput = () => { play(false); seconds = duration * slider.value / slider.max; };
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
  motion(true);
  $('p').textContent = 'Turn Carry off to compare the original arm swing. Drag to rotate both models or scrub to pause.';
  const target = new T.Vector3(), palm = new T.Vector3();
  let last = performance.now();
  function draw(now) {
    if (running) seconds = (seconds + (now - last) * (slow ? .0005 : .001)) % duration;
    last = now;
    slider.value = Math.round(seconds * slider.max / duration);
    $('#frame').textContent = slider.value + ' / ' + slider.max;
    const el = close ? .09 : Math.PI / 6;
    const height = grip ? Math.max(.56, .56 * h / w) : Math.max(close ? 2.24 : Math.max(2.65, h * 1.9 / 181), 1.56 * h / w);
    camera.top = height / 2;
    camera.bottom = -camera.top;
    camera.right = camera.top * w / h;
    camera.left = -camera.right;
    target.set(0, .95, 0);
    carry.restore();
    for (const {mixer, action} of pair) {
      // Allow backward scrubbing after the last sample.
      action.paused = false;
      mixer.setTime(seconds);
    }
    if (socket.visible) carry.apply();
    camera.position.setFromSphericalCoords(10, Math.PI / 2 - el, yaw).add(target);
    camera.lookAt(target);
    camera.updateProjectionMatrix();
    renderer.clear();
    pair.forEach((_, i) => {
      pair.forEach(({root}, j) => root.visible = j === i);
      if (grip) {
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
