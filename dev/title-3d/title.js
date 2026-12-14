// Title screen mockup: everything the 2D opener carried, in the 3D game's language.
// Numbers are Rami's from the 2D title (Dec 14). ?new=1 shows a first-time player.
(() => {
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const app = $('#app');
  const q = new URLSearchParams(location.search);
  const fresh = q.has('new');
  const fmt = n => n.toLocaleString('en-US');

  const me = fresh
    ? { hello: 'Welcome, new hire.', sub: 'Your first shift starts at 8:59.', oldest: 40, best: 0, coins: 0, ach: [0, 56], shifts: 0, saved: null }
    : { hello: 'Welcome back, Rami.', sub: '63 shifts · best 1,676,400', oldest: 104, best: 1676400, coins: 432278, ach: [55, 56], shifts: 63, saved: { age: 52, level: 14 } };

  const crew = [
    { name: 'THE 9-TO-5ER', line: 'Starts with Coffee Splash.', who: 'Artie Pendelton, 40. Senior Spreadsheet Wrangler.' },
    { name: 'THE SOCCER DAD', line: 'Starts with Dad Joke Aura.', who: 'Dale "Coach" Mercer, 43. Brought a whistle nobody asked for.', stand: 'COACH' },
    { name: 'THE GRAD STUDENT', line: 'Starts with the word "No."', who: 'Full-time job, night school, zero patience.', stand: 'AT 45', lock: fresh && 'Reach 50 once to hire' },
    { name: 'THE COLDWAR COWBOY', line: 'Starts with Floppy Disk.', who: 'IT since 2002. Turns it off and on again.', stand: 'BEN', lock: fresh && 'Read 10 devlog memos to hire' },
  ];

  // ---- the file (top chip on phones, an open folder on wide screens)
  const feed = fresh
    ? [['TO-DO', 'Survive your first <b>Performance Review</b> at 45.'], ['NEWS', '<b>V2.46.5:</b> Clock in from your home screen.']]
    : [['STATUS', 'Last shift (2 h ago): reached 61 before <b>Reply-All</b> got you.'],
       ['NEWS', '<b>V2.46.5:</b> Clock in from your home screen.', 'news', 'What\'s new'],
       ['TO-DO', '<b>55 of 56</b> achievements earned.', 'ach', 'See them all'],
       ['STATUS', 'You can afford <b>Second Opinion</b> rank 2.', 'shop', 'Open the shop']];
  const stats = () => `<div class="stats">
      <div><b>${me.oldest}</b><span>oldest age</span></div>
      <div><b>${me.best ? fmt(me.best) : '–'}</b><span>best score</span></div>
      <div><b>${fmt(me.coins)}k</b><span>401(k)</span></div>
      <button data-sheet="ach"><b>${me.ach[0]}/${me.ach[1]}</b><span>achievements</span></button>
    </div>`;
  const feedHtml = () => `<ul class="feed">${feed.map(([t, h, go, cta]) => `<li class="${t.toLowerCase().replace('-', '')}"><span class="ft">${t}</span><span>${h}${go ? ` <button class="link" data-sheet="${go}">${cta}</button>` : ''}</span></li>`).join('')}</ul>`;
  const clockIn = `<button class="row" data-sheet="cloud"><span class="r-ico cloud"></span><span class="r-text"><b>${fresh ? 'CLOCK IN' : 'CLOCKED IN'}</b><small>${fresh ? 'Save your file to the cloud.' : 'Saved to the cloud 2 h ago.'}</small></span><span class="chev"></span></button>`;
  const fileBody = () => `<p class="hello">${me.hello}</p>${feedHtml()}${stats()}${me.shifts ? `<p class="foot">${me.shifts} shifts worked</p>` : ''}${clockIn}`;

  $('#f-hello').textContent = me.hello;
  $('#f-sub').textContent = me.sub;
  $('#f-badge').textContent = me.oldest;
  $('#f-coins').textContent = fmt(me.coins) + 'k';
  $('#shop-dot').hidden = fresh;
  $('#file-panel .file-body').innerHTML = fileBody();
  if (!me.saved) $('#continue').hidden = true;
  else $('#continue small').textContent = `Age ${me.saved.age} · level ${me.saved.level}`;

  // ---- sheets: one part (Sheet) for every secondary screen
  const row = (ico, b, s, extra = '') => `<button class="row"${extra}><span class="r-ico ${ico}"></span><span class="r-text"><b>${b}</b><small>${s}</small></span><span class="chev"></span></button>`;
  const sheets = {
    file: ['HR', 'Your employee file', fileBody],
    shop: ['BENEFITS', 'Your 401(k)', () => `<p class="lead">${fmt(me.coins)}k to spend. Upgrades stay for every future run.</p>
      ${row('coin', 'Employer Match', '+2 max HP at start of run.')}${row('coin', 'Home Espresso', '+10% starting move and fire speed.')}${row('coin', 'Sleep On It', 'Swap all three level-up cards, once a run.')}<p class="small">Sample rows. The real shop reads your save.</p>`],
    scores: ['HR', 'Leaderboard', () => `<p class="lead">Everyone's best run, on two boards.</p>
      <ol class="board"><li><b>1</b><span>Sample player</span><em>2,110,950</em></li><li class="you"><b>2</b><span>Rami (you)</span><em>1,676,400</em></li><li><b>3</b><span>Sample player</span><em>1,204,300</em></li></ol><p class="small">Sample board. The real one is live in the 2D game.</p>`],
    extras: ['HR', 'Extras', () => `${row('star', 'Achievements', `${me.ach[0]} of ${me.ach[1]} earned.`, ' data-sheet="ach"')}${row('memo', 'Devlog', 'Every memo, newest first.', ' data-sheet="memo"')}
      ${row('chat', 'Discord', 'Talk to the dev and other survivors.')}${row('mug', 'Buy the dev a coffee', 'The game is free. Coffee keeps it that way.')}${row('star', 'Credits', 'The people behind the game.')}`],
    settings: ['SYSTEM', 'Settings', () => `${row('gear', 'Sound and music', 'Music 70% · effects 80%')}${row('gear', 'Quality', 'Phone · auto')}${row('gear', 'Motion', 'Full · reduce on this device', ' id="motion-row"')}${row('gear', 'Haptics', 'On (taps only on iPhone)')}`],
    shift: ['TODAY\'S SHIFT', 'Pick your shift', () => `<p class="label">STAGE</p>${row('desk', 'The Office', 'Floor 4. Open plan. Thermostat locked at 63.')}
      <p class="label">SHIFT</p>${row('clock', 'Midlife · 40 to 65', 'About 19 minutes.', ' data-mode="Midlife 40-65"')}${row('clock', 'Full Life · 40 to 100', fresh ? 'Reach 65 once to unlock.' : 'About an hour. Death is patient.', ' data-mode="Full Life 40-100"')}
      <p class="label">TAX BRACKET</p><div class="tax">${[0, 1, 2, 3, 4, 5].map(n => `<button class="${n === 0 ? 'on' : ''}" data-tax="${n}">${n}</button>`).join('')}</div><p class="small">Higher tax, meaner swarms, bigger payout.</p>`],
    memo: ['DEVLOG', 'Memo 14', () => `<p class="kicker">RE: ACHIEVEMENT UNLOCKED: GAUSSIAN SPLATTING</p><p class="lead">212 photos, a 3D scene I can fly a camera through, and a prompt so you can try it.</p><a class="btn primary wide" href="/devlog/?post=14-achievement-unlocked-gaussian-splatting" target="_blank" rel="noopener">READ IT</a>`],
    news: ['WHAT\'S NEW', 'V2.46.5', () => `<p class="lead">Clock in from your home screen.</p><p>On a phone, Share then Add to Home Screen now opens the game full screen, with no browser bars in the way.</p>`],
    ach: ['HR', 'Performance record', () => `<p class="lead">${me.ach[0]} of ${me.ach[1]} earned. Each one pays into your 401(k).</p>${row('star', 'Orange Slice Logistics', 'Reach 50 as The Soccer Dad.')}${row('star', 'Required Reading', 'Read 10 devlog memos.')}`],
    cloud: ['ACCOUNT', 'Clock in', () => `<p class="lead">Keep your file safe across devices. Your runs, 401(k) and achievements come with you.</p>`],
  };
  const sheet = $('#sheet'), scrim = $('#scrim');
  let opener = null;
  function open(id, from) {
    const s = sheets[id]; if (!s) return;
    opener = from || opener;
    $('#sheet-tag').textContent = s[0]; $('#sheet-h').textContent = s[1]; $('#sheet-body').innerHTML = s[2]();
    sheet.hidden = scrim.hidden = false; sheet.className = 'up ' + id;
    app.classList.add('sheeted');
    $('#sheet-close').focus({ preventScroll: true });
    tap();
  }
  function close() {
    sheet.hidden = scrim.hidden = true; app.classList.remove('sheeted');
    if (opener) opener.focus({ preventScroll: true });
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-sheet]');
    if (b) { e.preventDefault(); open(b.dataset.sheet, b.closest('#sheet') ? opener : b); return; }
    const m = e.target.closest('[data-mode]');
    if (m) { $('#tc-mode').textContent = m.dataset.mode; tap(); close(); return; }
    const x = e.target.closest('[data-tax]');
    if (x) { $$('.tax button').forEach(b => b.classList.toggle('on', b === x)); $('#tc-tax').textContent = x.dataset.tax; tap(); }
    if (e.target.closest('#motion-row')) { motion = !motion; stage.setMotion(motion); e.target.closest('#motion-row').querySelector('small').textContent = motion ? 'Full · reduce on this device' : 'Reduced · camera holds still'; tap(); }
  });
  $('#sheet-close').onclick = close; scrim.onclick = close;
  addEventListener('keydown', e => {
    if (e.key === 'Escape') { if (!sheet.hidden) close(); else if (!$('#run').hidden) back(); }
    if (!sheet.hidden || !$('#run').hidden) return;
    if (e.key === 'ArrowLeft') pick(hero - 1);
    if (e.key === 'ArrowRight') pick(hero + 1);
  });

  // ---- haptics: iOS web only allows a tap-time switch flip
  const hapt = $('#hapt input');
  function tap() { try { hapt.click(); } catch (e) {} if (navigator.vibrate) navigator.vibrate(8); }

  // ---- stage
  const stage = createTitleStage($('#stage'));
  let motion = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  stage.setMotion(motion);
  let hero = 0;
  function pick(i) {
    hero = (i + crew.length) % crew.length;
    const c = crew[hero];
    $('#h-code').textContent = c.lock ? 'NOT ON PAYROLL YET' : `EMPLOYEE ${hero + 1} OF ${crew.length}`;
    $('#h-name').textContent = c.name;
    $('#h-line').textContent = c.lock || c.line;
    $('#picker').classList.toggle('locked', !!c.lock);
    $$('#picker .dots i').forEach((d, k) => d.classList.toggle('on', k === hero));
    $('#punch .punch-label').textContent = c.lock ? 'HOW TO HIRE' : 'PUNCH IN';
    stage.setHero(hero, c.stand || '');
    tap();
  }
  $('#picker .prev').onclick = () => pick(hero - 1);
  $('#picker .next').onclick = () => pick(hero + 1);

  // swipe anywhere on the open stage band to change employee; tap Artie to make him cheer
  let sx = null, sy = null;
  const band = $('#stage');
  app.addEventListener('pointerdown', e => { if (e.target === band || e.target.closest('#stage') || e.target.id === 'vignette') { sx = e.clientX; sy = e.clientY; } });
  app.addEventListener('pointerup', e => {
    if (sx === null) return;
    const dx = e.clientX - sx, dy = e.clientY - sy; sx = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) pick(hero + (dx < 0 ? 1 : -1));
    else if (Math.abs(dx) < 8 && Math.abs(dy) < 8 && stage.hitArtie(e.clientX, e.clientY)) { stage.cheer(); tap(); }
  });

  // ---- punch in: stamp, swoop, the swarm pours in. One shot, no loading screen.
  const punch = $('#punch');
  punch.onclick = () => {
    const c = crew[hero];
    if (c.lock) { open('ach', punch); return; }
    tap();
    app.classList.add('stamping');
    setTimeout(() => { app.classList.add('punching'); stage.punch(true); }, 700);
    setTimeout(() => { $('#run').hidden = false; $('#back').focus({ preventScroll: true }); }, 1950);
  };
  $('#continue').onclick = () => punch.onclick();
  function back() {
    $('#run').hidden = true; app.classList.remove('punching', 'stamping'); stage.punch(false); punch.focus({ preventScroll: true });
  }
  $('#back').onclick = back;

  // ---- go
  stage.ready.then(() => {
    stage.start();
    requestAnimationFrame(() => requestAnimationFrame(() => app.classList.remove('loading')));
  }).catch(err => { $('#loader .kicker').textContent = 'COULD NOT LOAD THE OFFICE'; console.error(err); });
  window.titleStats = () => stage.stats();
})();
