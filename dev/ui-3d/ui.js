// 3D UI mockup (Dec 14). A tap-through picture of the iPhone UI, not the game.
// Flow: Title > PUNCH IN > run > level-up > swarm > results > RETRY. Pause and Settings open on top.
(() => {
  const $ = s => document.querySelector(s);
  const screen = $('#screen'), img = $('#worldimg');
  const layers = { title: ['title'], run: ['hud'], swarm: ['hud'], levelup: ['levelup'], pause: ['pause'], results: ['results'], settings: ['settings'] };
  const dims = { pause: 1, settings: 1 };
  const pics = { title: 'office', run: 'office', levelup: 'office', swarm: 'swarm', results: 'swarm' };
  let score = 0, current = 'title', before = 'title', t = 0, xp = 0, hp = 100, timer = 0, swarmDeath = 0;
  const S = { haptics: true, motion: false, lefty: false };

  const NOTES = {
    title: ['<b>The game is the background.</b> The live 3D office drifts behind the menu, so the first thing you see is the game, not a poster.',
      '<b>Read up top, tap down low.</b> Logo and memo sit high because you only read them. Everything you tap is in the thumb zone.',
      '<b>One orange button.</b> PUNCH IN is 56 px tall, right above the home bar.',
      '<b>Today\'s shift is one row:</b> stage, ages and employee. Tap it to change.',
      '<b>Same bottom bar as the 2D game</b> (step B5).',
      '<b>Add to Home Screen</b> (Rami: yes, Dec 14). In Safari tap Share, then Add to Home Screen: this mockup opens full screen with no Safari bars.'],
    run: ['<b>Corners only.</b> Age and timer top left (what you glance at), pause top right. The middle of the screen belongs to Artie.',
      '<b>XP is a thin line</b> just under the Dynamic Island.',
      '<b>Health lives under Artie</b> in the world, so your eyes never leave him.',
      '<b>Touch anywhere low, with either thumb.</b> The stick appears under your thumb. Direction is thumb vs. the stick, never vs. Artie or the middle of the screen.', '<b>The stick follows your thumb.</b> Slide past the rim and the base trails behind, so you never run out of stick.', '<b>A faint ring rests low in the middle</b> so you always know where to start. The words under it show in your first run only.',
      '<b>Ticker sits above the home bar,</b> never under the thumb for long.',
      '<b>One orange edge arrow</b> for anything off screen.',
      '<b>Score stays on the HUD</b> (Rami, Dec 14), small and quiet under the clock, so age is still the first thing you read.'],
    swarm: ['<b>Bills are cream paper, the same color as our text.</b> So every word sits on a navy plate, never straight on the floor.',
      '<b>Artie gets an orange ring</b> on the floor, plus an outline that shows through the crowd (one extra draw).',
      '<b>Alarms go in the headline slot</b> under the HUD, far from the hero.',
      '<b>Low health</b> is a red glow at the screen edge and a heartbeat on the bar. No words.'],
    levelup: ['<b>Time slows to a stop</b> over a third of a second, the camera pushes in, and Artie plays his Level-up move in a spotlight.',
      '<b>Cards rise into the thumb zone.</b> Taps are ignored until they land (about half a second), so a thumb lifting off the stick can\'t pick by accident.',
      '<b>Tap a card, then PICK,</b> same as the 2D game. Each tap gives a light haptic tick.',
      '<b>Reroll and Skip</b> stay quiet buttons. One orange button.'],
    pause: ['<b>Pauses itself</b> when you switch apps, take a call or pull down Control Center.',
      '<b>The 3D world stops drawing</b> while paused. Saves battery and heat.',
      '<b>RESUME is in the thumb zone.</b> End shift asks twice.',
      '<b>Age, Bills and coins</b> at a glance.'],
    results: ['<b>The camera pulls up and away</b> from where you fell. The death joke comes first, numbers second.',
      '<b>The pay stub</b> is a paper card (the Memo part).',
      '<b>RETRY is under your thumb.</b> No loading screen: the office is already loaded.',
      '<b>Share</b> would make a 4:5 card for Instagram (later).'],
    settings: ['<b>Haptics on iPhone web only work on taps.</b> Safari can\'t buzz on its own, so hits and level-ups can\'t buzz unless we ship a real app later. Turn this off and on: you should feel it.',
      '<b>Look:</b> Phone and High, the quality levels we already have.',
      '<b>Stick:</b> floating (default) or fixed in the corner.',
      '<b>Left-handed</b> mirrors the HUD corners.']
  };
  const LABEL = { title: 'TITLE', run: 'IN A RUN', swarm: 'SWARM', levelup: 'LEVEL-UP', pause: 'PAUSE', results: 'RESULTS', settings: 'SETTINGS' };

  // Haptics: Android has vibrate. iOS 18+ Safari ticks when a switch checkbox flips, but only inside a tap.
  const hapt = $('#hapt');
  function tick() { if (!S.haptics) return; if (navigator.vibrate) navigator.vibrate(8); else hapt.click(); }

  function go(name) {
    if (name === 'back') name = before;
    if (name === 'pause' || name === 'settings') { if (current !== 'pause' && current !== 'settings') before = current; }
    if (name === 'settings' && current === 'pause') before = 'pause';
    if (name === 'run' && (current === 'results' || current === 'title')) reset();
    current = name;
    screen.dataset.screen = name;
    const show = layers[name] || [];
    document.querySelectorAll('.layer').forEach(l => {
      const on = show.includes(l.id);
      if (on && !l.classList.contains('on')) { l.classList.add('on'); restart(l); }
      if (!on) l.classList.remove('on');
    });
    screen.classList.toggle('dim', !!dims[name]);
    screen.classList.toggle('inrun', ['run', 'swarm', 'levelup', 'pause'].includes(name) || (name === 'settings' && ['run', 'swarm', 'pause'].includes(before)));
    if (!screen.classList.contains('inrun')) screen.classList.remove('hurt');
    const pic = pics[name] || pics[before] || 'office';
    if (!img.src.endsWith(pic + '.jpg')) img.src = 'img/' + pic + '.jpg';
    if (name === 'levelup') armCards();
    if (name === 'swarm' && !swarmDeath) startSwarm();
    if (name === 'results') { $('#flash').classList.remove('go'); void $('#flash').offsetWidth; $('#flash').classList.add('go'); }
    document.querySelectorAll('#tabs button').forEach(b => b.toggleAttribute('aria-current', b.dataset.go === name));
    $('#notes-k').textContent = LABEL[name];
    $('#notes-list').innerHTML = NOTES[name].map(n => '<li>' + n + '</li>').join('');
  }
  function restart(el) { el.querySelectorAll('.sheet,.card,.lv-head,.res-top,.stub,.actions,.ticker,.headline,.title-top,.title-bottom').forEach(e => { e.style.animation = 'none'; void e.offsetWidth; e.style.animation = ''; }); }

  function reset() { t = 0; xp = 0; hp = 100; timer = 0; swarmDeath = 0; $('#age').textContent = '40'; $('#coins').textContent = '0'; score = 0; $('#score').textContent = '0'; $('#slot2').hidden = true; $('#headline').hidden = true; setHp(); setTicker('TIP', 'Coffee fires by itself. You just walk.'); }
  function setHp() { $('#herohp').style.setProperty('--hp', hp + '%'); $('#herohp').classList.toggle('low', hp < 35); screen.classList.toggle('hurt', hp < 35 && current !== 'results'); }
  function setTicker(tag, text) { const tk = $('#ticker'); tk.querySelector('.tag').textContent = tag; $('#tickertext').textContent = text; tk.style.animation = 'none'; void tk.offsetWidth; tk.style.animation = ''; }

  // Level-up: cards ignore taps until they have landed.
  let picked = null;
  function armCards() {
    const lv = $('#levelup'); lv.classList.remove('armed'); picked = null; $('#pick').disabled = true;
    document.querySelectorAll('.card').forEach(c => c.classList.remove('sel'));
    setTimeout(() => lv.classList.add('armed'), 450);
  }
  document.querySelectorAll('.card').forEach(c => c.addEventListener('click', () => {
    document.querySelectorAll('.card').forEach(x => x.classList.remove('sel'));
    c.classList.add('sel'); picked = c; $('#pick').disabled = false; tick();
  }));
  $('#pick').addEventListener('click', () => {
    if (!picked) return; tick();
    $('#slot2').hidden = false;
    go('swarm');
  });
  function startSwarm() {
    $('#headline').hidden = false; t = Math.max(t, 600); xp = 20;
    setTimeout(() => { $('#headline').hidden = true; if (current === 'swarm') setTicker('NEW', 'Sticky Notes. Bills that step on one get stuck.'); }, 3200);
  }

  // End shift asks twice.
  $('#endshift').addEventListener('click', e => {
    const r = e.currentTarget;
    if (r.classList.contains('armed')) { r.classList.remove('armed'); $('#endshift-help').textContent = 'Clock out now. Coins are kept.'; go('results'); return; }
    r.classList.add('armed'); $('#endshift-help').textContent = 'Tap again to clock out.'; tick();
    setTimeout(() => { r.classList.remove('armed'); $('#endshift-help').textContent = 'Clock out now. Coins are kept.'; }, 3000);
  });

  // Toggles
  document.querySelectorAll('[data-toggle]').forEach(b => b.addEventListener('click', () => {
    const k = b.dataset.toggle; S[k] = !S[k]; $('#sw-' + k).classList.toggle('on', S[k]); tick();
    document.body.classList.toggle('calm', S.motion); screen.classList.toggle('lefty', S.lefty);
  }));
  document.querySelectorAll('.seg').forEach(s => s.addEventListener('click', e => {
    if (e.target.tagName !== 'BUTTON') return; s.querySelectorAll('button').forEach(b => b.classList.toggle('on', b === e.target)); tick();
  }));
  document.addEventListener('click', e => {
    const g = e.target.closest('[data-go]'); if (!g) return;
    if (g.closest('#tabs')) { if (g.dataset.go === 'run' || g.dataset.go === 'title') reset(); go(g.dataset.go); return; }
    tick(); go(g.dataset.go);
  });
  $('#why').addEventListener('click', () => { document.body.classList.toggle('why'); tick(); });

  // Touch-zone stick (Dec 14, from Ben's playtest): touch anywhere in the lower 70%, either thumb.
  // Direction is always thumb vs. the stick's own base, never vs. Artie or the screen center.
  // If the thumb wanders past the rim, the base slides along behind it, so you never run out of stick.
  // At rest, a faint ring sits low in the middle so you always know where to put your thumb.
  const stick = $('#stick'), knob = stick.querySelector('i'), world = $('#world');
  let origin = null, pid = null;
  screen.addEventListener('pointerdown', e => {
    if (pid !== null || !['run', 'swarm'].includes(current) || e.target.closest('button,.ticker')) return;
    const r = screen.getBoundingClientRect(), y = e.clientY - r.top;
    if (y < r.height * 0.3) return;
    pid = e.pointerId; origin = { x: e.clientX - r.left, y };
    stick.style.left = origin.x + 'px'; stick.style.top = origin.y + 'px'; stick.hidden = false; knob.style.transform = '';
    screen.classList.add('steering'); screen.setPointerCapture(e.pointerId);
  });
  screen.addEventListener('pointermove', e => {
    if (e.pointerId !== pid) return;
    const r = screen.getBoundingClientRect(), tx = e.clientX - r.left, ty = e.clientY - r.top;
    let dx = tx - origin.x, dy = ty - origin.y; const d = Math.hypot(dx, dy), m = 40;
    if (d > m) { origin.x = tx - dx * m / d; origin.y = ty - dy * m / d; dx *= m / d; dy *= m / d; stick.style.left = origin.x + 'px'; stick.style.top = origin.y + 'px'; }
    knob.style.transform = `translate(${dx}px,${dy}px)`;
    world.style.transform = `translate(${-dx * 0.5}px,${-dy * 0.5}px)`;
  });
  const up = e => { if (e.pointerId !== pid) return; pid = null; origin = null; stick.hidden = true; world.style.transform = ''; screen.classList.remove('steering'); };
  screen.addEventListener('pointerup', up); screen.addEventListener('pointercancel', up);

  // Auto-pause when the app is hidden (call, app switch, Control Center).
  document.addEventListener('visibilitychange', () => { if (document.hidden && ['run', 'swarm'].includes(current)) go('pause'); });

  // A pretend clock: 45 s per year in the real game, sped up here.
  setInterval(() => {
    if (!['run', 'swarm'].includes(current)) return;
    t++; timer++;
    const m = String(Math.floor(timer / 60)).padStart(2, '0'), s = String(timer % 60).padStart(2, '0');
    $('#clock').textContent = m + ':' + s;
    const age = 40 + Math.floor(t / 90);
    if ($('#age').textContent !== String(age)) { $('#age').textContent = age; $('#p-age').textContent = age; const a = $('.age'); a.classList.remove('bump'); void a.offsetWidth; a.classList.add('bump'); }
    score += 40 + Math.floor(t / 2); $('#score').textContent = score.toLocaleString('en-US'); $('#r-score').textContent = score.toLocaleString('en-US');
    if (t % 3 === 0) { const c = $('#coins'); c.textContent = (parseInt(c.textContent) || 0) + 2 + 'K'; c.parentElement.classList.remove('pulse'); void c.offsetWidth; c.parentElement.classList.add('pulse'); }
    if (current === 'run') {
      xp = Math.min(100, xp + 18); $('#xpfill').style.width = xp + '%';
      if (xp >= 100) setTimeout(() => { if (current === 'run') go('levelup'); }, 250);
    } else {
      xp = Math.min(95, xp + 6); $('#xpfill').style.width = xp + '%';
      swarmDeath++; hp = Math.max(8, 100 - swarmDeath * 9); setHp();
      if (swarmDeath > 13) go('results');
    }
  }, 500);

  // On a laptop, shrink the phone frame to fit the window.
  const fit = () => { const ph = $('#phone'); ph.style.zoom = innerWidth > 760 ? Math.min(1, (innerHeight - 48) / 876).toFixed(3) : ''; };
  addEventListener('resize', fit); fit();
  go(new URLSearchParams(location.search).get('s') in layers ? new URLSearchParams(location.search).get('s') : 'title');
})();
