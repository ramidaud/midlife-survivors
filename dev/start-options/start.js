// Start page options: three ways into the same 3D room. One stage, three overlays, one Punch In.
(() => {
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const app = $('#app'), q = new URLSearchParams(location.search);
  const fresh = q.has('new');
  const fmt = n => n.toLocaleString('en-US');
  const me = fresh
    ? { hello: 'New hire', oldest: 40, best: 0, coins: 0, shifts: 0, saved: null }
    : { hello: 'Rami', oldest: 104, best: 1676400, coins: 432278, shifts: 63, saved: { age: 52, level: 14 } };
  $$('.js-coins').forEach(e => e.textContent = fmt(me.coins) + 'k');
  $$('.js-oldest').forEach(e => e.textContent = me.oldest);
  $$('.js-best').forEach(e => e.textContent = me.best ? fmt(me.best) : '–');
  $$('.js-shifts').forEach(e => e.textContent = me.shifts);
  $$('.js-hello').forEach(e => e.textContent = 'Passenger: ' + me.hello);
  if (!me.saved) { $$('.js-continue,[data-continue]').forEach(e => e.hidden = true); $('.cert-foot').textContent = 'First ride. Hold the handrail.'; }

  const crew = [
    { code: 'A-001', name: 'THE 9-TO-5ER', short: 'The 9-to-5er', line: 'Starts with Coffee Splash.', who: 'Artie Pendelton, 40. Senior Spreadsheet Wrangler.',
      log: [['61', 'Reply-All'], ['58', 'The Reorg'], ['65', 'Retired. Gold watch.']] },
    { code: 'D-043', name: 'THE SOCCER DAD', short: 'The Soccer Dad', line: 'Starts with Dad Joke Aura.', who: 'Dale "Coach" Mercer. Brought a whistle nobody asked for.',
      log: [['55', 'Group chat'], ['49', 'Your New Boss']] },
    { code: 'G-045', name: 'THE GRAD STUDENT', short: 'The Grad Student', line: 'Starts with the word "No."', who: 'Full-time job, night school, zero patience.',
      log: [['63', 'The Gold Watch']], lock: fresh && 'Reach 50 once to hire' },
    { code: 'C-002', name: 'THE COLDWAR COWBOY', short: 'The Coldwar Cowboy', line: 'Starts with Floppy Disk.', who: 'IT since 2002. Turns it off and on again.',
      log: [], lock: fresh && 'Read 10 devlog memos to hire' },
  ];
  if (fresh) crew.forEach(c => c.log = []);
  let hero = 0;

  // ---------- the 3D stage ----------
  const stage = window.createStartStage($('#stage'));
  if (q.get('motion') === '0') stage.setMotion(false);
  let v = 'a';

  // ---------- switching options ----------
  function show(next, first) {
    v = next; app.dataset.v = v;
    $$('#switch button').forEach(b => b.setAttribute('aria-current', b.dataset.go === v));
    history.replaceState(null, '', '?' + new URLSearchParams(Object.assign(Object.fromEntries(q), { v })).toString());
    stopDial(); stage.mix(null, 0); stage.lineup(v === 'a');
    if (v === 'a') { stage.go('heroLeft', first ? 0 : 1.2); setAge(40, true); startDial(); }
    if (v === 'b') { stage.go('door', first ? 0 : 1.2); stage.crowd(10); liftArrive(first ? 900 : 300); }
    if (v === 'c') { stage.go('low', first ? 0 : 1.2); stage.crowd(14); }
  }
  $$('#switch button').forEach(b => b.onclick = () => show(b.dataset.go));

  // =========================================================
  // A · LIFE DIAL
  // =========================================================
  const MIN = 40, MAX = 65;
  const beats = [
    [40, 'The Grind Begins.', 'A few emails. Manageable.'],
    [42, 'Bills arrive in pairs.', 'They always did. You just noticed.'],
    [45, 'BOSS: Performance Review.', 'Bar charts fall from the ceiling.', 'boss'],
    [47, 'Spam Likely has your number.', 'It has always had your number.'],
    [48, 'BOSS: Your New Boss (Age 26).', 'He brought an energy drink.', 'boss'],
    [50, 'Silver Fox Era.', 'One bonus level. You earned it.'],
    [52, 'Reading glasses.', 'On your head. The whole time.'],
    [54, 'The 2 a.m. donuts.', 'Nobody saw. Everybody knows.'],
    [56, 'BOSS: The Reorg.', 'Or the Holiday Party. Pray for the Reorg.', 'boss'],
    [60, 'Empty Nest Decade.', 'Two bonus levels and a quiet house.'],
    [63, 'BOSS: The Gold Watch.', 'He has been waiting for this.', 'boss'],
    [65, 'RETIRE.', 'Clock out for good. If you can get there.', 'end'],
  ];
  const pins = [[45, 'REVIEW', 'boss'], [48, 'NEW BOSS', 'boss hi'], [50, 'SILVER FOX', ''], [56, 'REORG', 'boss'], [60, 'EMPTY NEST', ''], [63, 'GOLD WATCH', 'boss hi'], [65, 'RETIRE', 'end']];
  const track = $('#dial-track');
  for (let a = MIN; a <= MAX; a++) {
    const x = (a - MIN) / (MAX - MIN) * 100;
    track.insertAdjacentHTML('beforeend', `<i class="tk${a % 5 ? '' : ' five'}" style="left:${x}%"></i>${a % 5 ? '' : `<span class="yr${a % 10 && a !== 65 ? '' : ' big'}" style="left:${x}%">${a}</span>`}`);
  }
  pins.forEach(([a, n, c]) => track.insertAdjacentHTML('beforeend', `<span class="ms ${c}" data-age="${a}" style="left:${(a - MIN) / (MAX - MIN) * 100}%"><span>${n}</span></span>`));
  let age = 40, lastBeat = -1, lastWhole = 40;
  function setAge(a, quiet) {
    age = Math.max(MIN, Math.min(MAX, a));
    const f = (age - MIN) / (MAX - MIN);
    $('#needle').style.left = f * 100 + '%'; $('#dial-fill').style.width = f * 100 + '%';
    const whole = Math.floor(age);
    $('#needle-tag').textContent = whole; $('#a-num').textContent = whole;
    $('#dial').setAttribute('aria-valuenow', whole);
    // The swarm builds slowly, then becomes absurd.
    const n = Math.round(6 + 42 * Math.pow(f, 1.35));
    stage.crowd(n); $('#a-crowd').textContent = n;
    stage.mix('aerial', Math.min(0.92, f * 1.05));
    let bi = 0; beats.forEach((b, i) => { if (whole >= b[0]) bi = i; });
    if (bi !== lastBeat) {
      lastBeat = bi; const b = beats[bi];
      $('#a-what').innerHTML = `<b>${b[1]}</b> ${b[2]}`;
      $('#a-num').classList.toggle('boss', b[3] === 'boss' && whole === b[0]);
      if (!quiet && b[3] === 'end') stage.cheer();
    }
    if (whole !== lastWhole) { const n2 = $('#a-num'); n2.classList.remove('bump'); void n2.offsetWidth; n2.classList.add('bump'); lastWhole = whole; }
    $$('.dial-track .ms').forEach(p => p.classList.toggle('passed', +p.dataset.age < whole));
  }
  // Idle demo: the dial plays your life slowly until you grab it.
  let auto = null, dir = 1, hold = 0, idleT = 0;
  function startDial() { stopDial(); let last = performance.now();
    auto = requestAnimationFrame(function run(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (idleT > 0) idleT -= dt;
      else if (hold > 0) hold -= dt;
      else { setAge(age + dir * dt * (dir > 0 ? 1.7 : 9)); if (age >= MAX) { dir = -1; hold = 2.6; } if (age <= MIN) { dir = 1; hold = 2; } }
      auto = requestAnimationFrame(run); }); }
  function stopDial() { if (auto) cancelAnimationFrame(auto); auto = null; }
  const dial = $('#dial');
  const ageAt = e => { const r = track.getBoundingClientRect(); return MIN + (e.clientX - r.left) / r.width * (MAX - MIN); };
  dial.addEventListener('pointerdown', e => { dial.setPointerCapture(e.pointerId); idleT = 6; setAge(ageAt(e)); });
  dial.addEventListener('pointermove', e => { if (dial.hasPointerCapture(e.pointerId)) { idleT = 6; setAge(ageAt(e)); } });
  dial.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, Home: -99, End: 99 }[e.key]; if (d) { e.preventDefault(); idleT = 8; setAge(Math.floor(age) + d); } });

  // =========================================================
  // B · ELEVATOR
  // =========================================================
  const ob = $('#opt-b');
  let liftTimer = null, liftAt = 1;
  function liftTravel(to, done) {
    cancelAnimationFrame(liftTimer); ob.classList.add('moving');
    const from = liftAt, dur = Math.min(1600, 300 + Math.abs(to - from) * 40), t0 = performance.now();
    const label = n => n === 0 ? 'G' : n < 0 ? 'B' : n;
    liftTimer = requestAnimationFrame(function step(now) {
      const k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 2);
      liftAt = Math.round(from + (to - from) * e); $('#b-floor').textContent = label(liftAt);
      if (k < 1) liftTimer = requestAnimationFrame(step); else { liftAt = to; ob.classList.remove('moving'); done && done(); }
    });
  }
  function liftArrive(delay) {
    ob.classList.remove('open'); $('.reno').hidden = true; liftAt = 1; $('#b-floor').textContent = 1;
    setTimeout(() => liftTravel(40, () => { ding(); setTimeout(() => ob.classList.add('open'), 250); }), delay);
  }
  const stages = { office: [40], house: [0, 'Maple Hollow', 'Under renovation. The 3D house is still in Blender.'], store: [-1, 'Part-Time Job', 'Opens later. You run the computer store.'] };
  $$('.key').forEach(k => k.onclick = () => {
    $$('.key').forEach(x => { x.classList.toggle('on', x === k); x.setAttribute('aria-checked', x === k); });
    const s = stages[k.dataset.stage];
    ob.classList.remove('open'); $('.reno').hidden = true;
    setTimeout(() => liftTravel(s[0], () => { ding();
      if (s[1]) { $('#reno-name').textContent = s[1]; $('#reno-line').textContent = s[2]; $('.reno').hidden = false; }
      else setTimeout(() => ob.classList.add('open'), 250); }), 700);
  });
  $$('.express button').forEach(b => b.onclick = () => $$('.express button').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-checked', x === b); }));
  function setHero(i) {
    hero = (i + crew.length) % crew.length;
    $$('.js-hero').forEach(e => e.textContent = crew[hero].name);
    $$('.js-hero-line').forEach(e => e.textContent = crew[hero].lock || crew[hero].line);
    $$('.js-punch-who').forEach(e => e.textContent = crew[hero].lock ? 'Not hired yet' : 'as ' + crew[hero].short);
    $$('.a-plate').forEach(e => { e.classList.toggle('locked', !!crew[hero].lock); e.classList.remove('swap'); void e.offsetWidth; e.classList.add('swap'); });
    stage.setHero(hero);
    $$('.card').forEach((c, n) => c.setAttribute('aria-checked', n === hero));
  }
  $$('.pass .prev,.a-hero .prev').forEach(b => b.onclick = () => setHero(hero - 1));
  $$('.pass .next,.a-hero .next').forEach(b => b.onclick = () => setHero(hero + 1));
  // Option A: tap someone in the lineup and they step forward onto the rug.
  let tap = null;
  $('#stage').addEventListener('pointerdown', e => { tap = v === 'a' && !app.classList.contains('running') ? { x: e.clientX, y: e.clientY } : null; });
  $('#stage').addEventListener('pointerup', e => { if (!tap || Math.hypot(e.clientX - tap.x, e.clientY - tap.y) > 12) return; tap = null;
    const i = stage.pick(e.clientX, e.clientY); if (i >= 0 && i !== hero) setHero(i); });
  // A soft elevator ding, only after the first tap (browsers block sound before that).
  let ac = null; addEventListener('pointerdown', () => { if (!ac) try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} }, { once: true });
  function ding() { if (!ac) return; const t = ac.currentTime; [[1318.5, 0], [1046.5, 0.18]].forEach(([f, d]) => {
    const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0, t + d); g.gain.linearRampToValueAtTime(0.08, t + d + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + d + 1.2); o.connect(g).connect(ac.destination); o.start(t + d); o.stop(t + d + 1.3); }); }

  // =========================================================
  // C · TIME CLOCK
  // =========================================================
  const ticks = $('#ticks');
  for (let i = 0; i < 60; i++) { const a = i / 60 * Math.PI * 2, big = i % 5 === 0, r1 = big ? 72 : 78;
    ticks.insertAdjacentHTML('beforeend', `<line class="${big ? 'big' : ''}" x1="${100 + Math.sin(a) * r1}" y1="${100 - Math.cos(a) * r1}" x2="${100 + Math.sin(a) * 84}" y2="${100 - Math.cos(a) * 84}"/>`); }
  // Time never reaches five. The second hand sweeps to 59 and the minute hand just... thinks about it.
  const t0 = performance.now();
  (function clockTick(now) {
    const s = ((now - t0) / 1000 + 12) % 60;
    const m = 59 + s / 60 * 0.6;
    const set = (id, deg) => $(id).setAttribute('transform', `rotate(${deg} 100 100)`);
    set('#h-s', s * 6); set('#h-m', m * 6); set('#h-h', (4 + m / 60) * 30);
    $('#c-time').textContent = `4:59:${String(Math.floor(s)).padStart(2, '0')}`;
    requestAnimationFrame(clockTick);
  })(t0);
  const pockets = $('#pockets');
  crew.forEach((c, i) => {
    const rows = c.log.length ? c.log.map(([a, why]) => `<tr><td>${a}</td><td>${why}</td></tr>`).join('') : `<tr><td>–</td><td>No shifts yet.</td></tr>`;
    pockets.insertAdjacentHTML('beforeend', `<div class="pocket"><button class="card${c.lock ? ' locked' : ''}" role="radio" aria-checked="${i === 0}" style="--tilt:${[-1.5, 1, -0.5, 2][i]}deg">
      <span class="card-top"><b>${c.name}</b><small>${c.code}</small></span>
      <span class="card-who" style="display:block">${c.who}</span>
      <table><thead><tr><th>OUT AT</th><th>CAUSE</th></tr></thead><tbody>${rows}</tbody></table>
      ${c.lock ? `<span class="lock">${c.lock}</span>` : ''}
      <span class="stamp">IN 4:59</span>${i === 0 ? '<span class="ring"></span>' : ''}</button></div>`);
  });
  $$('.card').forEach((c, i) => c.onclick = () => { setHero(i); if (matchMedia('(max-width:1023px)').matches) c.parentNode.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' }); });
  pockets.addEventListener('scroll', () => { if (!matchMedia('(max-width:1023px)').matches) return; clearTimeout(pockets._t); pockets._t = setTimeout(() => {
    const mid = pockets.getBoundingClientRect().left + pockets.clientWidth / 2; let best = 0, bd = 1e9;
    $$('.pocket').forEach((p, i) => { const r = p.getBoundingClientRect(); const d = Math.abs(r.left + r.width / 2 - mid); if (d < bd) { bd = d; best = i; } });
    if (best !== hero) setHero(best); }, 120); });

  // =========================================================
  // Punch In: each option has its own moment, then the same swoop into the run
  // =========================================================
  function punch() {
    if (app.classList.contains('running')) return;
    if (crew[hero].lock) { openSheet('HR', 'Not hired yet', `<p>${crew[hero].lock}. Until then, ${crew[0].short} has your shift.</p>`); return; }
    vibrate(); let delay = 0;
    if (v === 'a') { stopDial(); setAge(40, true); delay = 250; }
    if (v === 'b') { stage.go('doorIn', 0.9); delay = 650; }
    if (v === 'c') {
      const card = $$('.card')[hero], slot = $('.slot').getBoundingClientRect(), r = card.getBoundingClientRect();
      card.classList.add('fly'); card.style.transform = `translate(${slot.left + slot.width / 2 - (r.left + r.width / 2)}px,${slot.top - r.top}px) rotate(90deg) scale(.5)`;
      setTimeout(() => { $('#machine').classList.add('chunk'); stage.shake(1); card.style.opacity = 0; $('#flash').classList.add('go'); }, 520);
      delay = 950;
    }
    setTimeout(() => {
      app.classList.add('running'); stage.mix(null, 0); stage.lineup(false); stage.crowd(18); stage.go('run', 1.15);
      $('#run').hidden = false;
      let s = 0; clearInterval(punch._clk); punch._clk = setInterval(() => { s++; $('#run .clock').textContent = `00:${String(s % 60).padStart(2, '0')}`; }, 1000);
    }, delay);
  }
  $$('.js-punch').forEach(b => b.onclick = punch);
  $('#back').onclick = () => {
    clearInterval(punch._clk); $('#run').hidden = true; app.classList.remove('running'); $('#flash').classList.remove('go'); $('#machine').classList.remove('chunk');
    $$('.card').forEach(c => { c.classList.remove('fly'); c.style.transform = ''; c.style.opacity = ''; });
    show(v);
  };
  function vibrate() { try { navigator.vibrate && navigator.vibrate(18); } catch (e) {} }

  // ---------- sheets ----------
  const sheets = {
    shop: ['BENEFITS', 'Your 401(k)', `<p>${fmt(me.coins)}k to spend. Upgrades stay for every future run.</p><p>Mockup sheet. The real shop reads your save.</p>`],
    scores: ['HR', 'Leaderboard', `<p>Your best: ${me.best ? fmt(me.best) : 'none yet'}. Mockup sheet.</p>`],
    extras: ['HR', 'Extras', '<p>Achievements, the devlog, Discord, credits. Mockup sheet.</p>'],
    settings: ['SYSTEM', 'Settings', '<p>Sound, quality, motion, haptics. On the elevator this is the alarm button, which felt right.</p>'],
  };
  function openSheet(tag, h, body) { $('#sheet-tag').textContent = tag; $('#sheet-h').textContent = h; $('#sheet-body').innerHTML = body; $('#scrim').hidden = $('#sheet').hidden = false; $('#sheet-close').focus(); }
  const closeSheet = () => { $('#scrim').hidden = $('#sheet').hidden = true; };
  $$('[data-sheet]').forEach(b => b.addEventListener('click', () => openSheet(...sheets[b.dataset.sheet])));
  $$('.js-continue,[data-continue]').forEach(b => b.addEventListener('click', () => openSheet('HR', 'Continue your shift', `<p>Age ${me.saved.age}, level ${me.saved.level}. In the game this drops you back where you left off.</p>`)));
  $('#sheet-close').onclick = closeSheet; $('#scrim').onclick = closeSheet;
  addEventListener('keydown', e => { if (e.key === 'Escape') closeSheet(); });

  // ---------- boot ----------
  setHero(0);
  const start = ['a', 'b', 'c'].includes(q.get('v')) ? q.get('v') : 'a';
  stage.ready.then(() => { stage.start(); app.classList.remove('loading'); show(start, true); })
    .catch(e => { $('#loader .kicker').textContent = 'COULD NOT LOAD THE ROOM'; console.error(e); });
  window.__stage = stage;
})();
