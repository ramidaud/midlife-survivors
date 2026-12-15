// Beat lab (Dec 15, 2026): the game's sounds, snapped to the music's beat and tuned to its key.
// The idea in one line: keep a clock that knows where every beat of the song is, and when the
// game asks for a sound, play it on the next sixteenth note instead of right away.

// ---- Numbers to tweak ----
// Tempo and first-beat offset were measured from the files (Dec 15): every track holds a steady tempo.
// Key notes are an estimate (MIDI numbers: 60 = middle C). Swap in better ones by ear.
const A = '../../assets/audio/';
const TRACKS = {
  band:  { name: 'Office Band (made from game sounds)', bpm: 120, beat0: 0, scale: [57, 60, 62, 64, 67] },          // A minor pentatonic, like the 2D groove
  calm:  { name: 'Office, ages 40 to 49',  file: 'music/office-1-calm.mp3',  bpm: 125.99, beat0: 0.052, scale: [66, 68, 70, 73, 75] }, // F# major pentatonic
  busy:  { name: 'Office, ages 50 to 57',  file: 'music/office-2-busy.mp3',  bpm: 119.99, beat0: 0.014, scale: [60, 63, 65, 67, 70] }, // C minor pentatonic
  chaos: { name: 'Office, 58 and up',      file: 'music/office-3-chaos.mp3', bpm: 120.01, beat0: 0.081, scale: [61, 63, 68, 70, 73] },  // C# / G# safe notes
  boss:  { name: 'Birthday boss',          file: 'music/boss.mp3',           bpm: 102.52, beat0: 0.445, scale: [60, 63, 65, 67, 70] },
  title: { name: 'Title screen',           file: 'music/title.mp3',          bpm: 105.03, beat0: 0.027, scale: [62, 65, 67, 69, 72] }   // D minor pentatonic
};
const MUSIC_VOL = 0.32, SFX_VOL = 0.55;
const MAX_PER_STEP = 3;           // at most this many copies of one sound on the same sixteenth (40 hits become one clean hit)
const MAX_WAIT = 0.13;            // seconds a sound may wait for the grid
// Where each sound snaps: 16 = next sixteenth, 8 = eighth, 4 = beat, 1 = start of the next bar
const SNAP = { hit: 16, gem: 16, coin: 8, levelUp: 4, chest: 4, boss: 1, joke: 4, hurt: 0 };
const FILES = {
  hit: 'sfx/sfx-hit.mp3', gem: 'sfx/sfx-xp-gem-2.mp3', coin: 'sfx/sfx-coin.mp3', hurt: 'sfx/sfx-hurt.mp3',
  levelUp: 'sting/level-up.mp3', chest: 'sfx/sfx-chest-open.mp3', boss: 'sfx/sfx-boss-arrive-4.mp3',
  bonk: 'sfx/sfx-wall-bonk-3.mp3', rip: 'sfx/sfx-paper-rip.mp3', chime: 'sfx/sfx-phone-chime.mp3', buzz: 'sfx/sfx-phone-buzz.mp3',
  joke1: 'voice/artie/artie_A_general_01.mp3', joke2: 'voice/artie/artie_A_general_02.mp3', joke3: 'voice/artie/artie_A_general_03.mp3'
};
const ROOT = { gem: 81, chime: 69, coin: 83 };   // the note each file already plays (measured): A5, A4, B5
const COLOR = { hit: '--ms-paper', gem: '--ms-ok', coin: '--ms-accent', levelUp: '--ms-accent', chest: '--ms-accent', boss: '--ms-danger', hurt: '--ms-danger', joke: '--ms-text' };

// ---- Audio setup ----
let ctx, musicBus, sfxBus, buf = {}, playing = false, trackKey = 'band', src = null, t0 = 0, nextStep = 0, timer = null;
const $ = id => document.getElementById(id);
const status = t => { $('status').textContent = t; };

async function load(name, path) {
  if (buf[name]) return buf[name];
  const r = await fetch(A + path); if (!r.ok) throw new Error(path);
  buf[name] = await ctx.decodeAudioData(await r.arrayBuffer());
  return buf[name];
}
function init() {
  if (ctx) return;
  ctx = new (window.AudioContext || window.webkitAudioContext)();
  musicBus = ctx.createGain(); musicBus.gain.value = MUSIC_VOL; musicBus.connect(ctx.destination);
  sfxBus = ctx.createGain(); sfxBus.gain.value = SFX_VOL; sfxBus.connect(ctx.destination);
}
// Play one sample at an exact time, at a pitch (rate), volume, and optional cut length.
function hitAt(name, when, { rate = 1, vol = 1, len = 0, bus = sfxBus } = {}) {
  const b = buf[name]; if (!b) return;
  const s = ctx.createBufferSource(), g = ctx.createGain();
  s.buffer = b; s.playbackRate.value = rate; g.gain.value = vol;
  s.connect(g).connect(bus);
  if (len) { g.gain.setValueAtTime(vol, when + len * 0.7); g.gain.linearRampToValueAtTime(0.0001, when + len); s.start(when); s.stop(when + len + 0.02); }
  else s.start(when);
}
const rateFor = (from, to) => Math.pow(2, (to - from) / 12);

// ---- The beat clock ----
const T = () => TRACKS[trackKey];
const step16 = () => 60 / T().bpm / 4;                     // seconds per sixteenth note
const stepAt = time => (time - t0) / step16();             // which sixteenth a moment falls on (fraction)
const timeOf = n => t0 + n * step16();

async function start() {
  init(); await ctx.resume();
  status('Loading sounds...');
  await Promise.all(Object.entries(FILES).map(([k, p]) => load(k, p).catch(() => {})));
  if (T().file) await load(trackKey, T().file);
  status('');
  const now = ctx.currentTime + 0.1;
  if (T().file) {
    // Loop on whole bars so the beat never slips when the song repeats
    const b = buf[trackKey], bar = 60 / T().bpm * 4;
    src = ctx.createBufferSource(); src.buffer = b; src.loop = true;
    src.loopStart = T().beat0; src.loopEnd = T().beat0 + Math.floor((b.duration - T().beat0) / bar) * bar;
    src.connect(musicBus); src.start(now);
    t0 = now + T().beat0;
  } else t0 = now;
  nextStep = 0; playing = true;
  timer = setInterval(schedule, 25);
  $('go').textContent = 'STOP';
}
function stop() {
  playing = false; clearInterval(timer);
  try { src && src.stop(); } catch (e) {}
  src = null; $('go').textContent = 'PLAY';
}

// Every 25 ms: line up the next tenth of a second of band notes, fake fights and the strip lights.
function schedule() {
  const ahead = ctx.currentTime + 0.12;
  while (timeOf(nextStep) < ahead) {
    const n = nextStep, when = timeOf(n);
    if (trackKey === 'band') band(n, when);
    if ($('auto').checked) swarm(n, when);
    light(n, when);
    nextStep++;
  }
}

// ---- Office Band: a groove made only from game sounds, one layer more every few years ----
const BASS = [110, 110, 220, 110, 131, 131, 262, 131, 147, 147, 294, 147, 165, 147, 131, 98]; // the 2D game's old code-made bass line
function band(n, when) {
  const s = n % 16, bar = Math.floor(n / 16), age = +$('age').value;
  if (s === 0 || s === 8 || (s === 10 && bar % 2)) hitAt('bonk', when, { rate: 1.6, vol: 0.9, len: 0.22, bus: musicBus });
  if (s % 2 === 0) bassNote(BASS[(s + (bar % 2) * 8) % 16] / 2, when, step16() * 1.8);
  if (age >= 46 && (s === 4 || s === 12)) hitAt('rip', when, { rate: 1.3, vol: 0.7, len: 0.12, bus: musicBus });
  if (age >= 52 && s % 2 === 0) hitAt('gem', when, { rate: rateFor(81, 93), vol: s % 4 ? 0.16 : 0.24, len: 0.05, bus: musicBus });
  if (age >= 56 && (s === 7 || s === 15)) hitAt('buzz', when, { rate: 1.2, vol: 0.25, len: 0.07, bus: musicBus });
  if (age >= 60) { const mel = [0, -1, 2, -1, 3, -1, 4, 3, 2, -1, 1, -1, 0, -1, -1, -1]; const d = mel[s]; if (d >= 0) hitAt('chime', when, { rate: rateFor(69, T().scale[d] + 12), vol: 0.22, len: 0.3, bus: musicBus }); }
}
function bassNote(hz, when, len) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = 'triangle'; o.frequency.value = hz; o.connect(g).connect(musicBus);
  g.gain.setValueAtTime(0.0001, when); g.gain.exponentialRampToValueAtTime(0.5, when + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, when + len);
  o.start(when); o.stop(when + len + 0.02);
}

// ---- Fake swarm: random game events, busier with age ----
function swarm(n, when) {
  const age = +$('age').value, busy = (age - 40) / 25;      // 0 at 40, 1 at 65
  const perStep = 0.25 + busy * 2.2;                         // hits per sixteenth
  // Spread fake events across the step, like a real game would (they don't arrive on the beat)
  const fire = (ev, k) => { for (let i = 0; i < k; i++) setTimeout(() => trigger(ev), (when - ctx.currentTime + Math.random() * step16()) * 1000); };
  fire('hit', Math.floor(perStep + Math.random()));
  if (Math.random() < 0.08 + busy * 0.3) fire('gem', 1);
  if (Math.random() < 0.01 + busy * 0.03) fire('coin', 1);
  if (Math.random() < 0.004) fire('hurt', 1);
}

// ---- The heart of it: a sound asks to play, the clock decides when ----
const booked = {};             // "hit@37": how many hits already sit on sixteenth 37
let chain = 0, lastGem = 0;
function trigger(ev) {
  if (!playing) return;
  const now = ctx.currentTime + 0.005, snapOn = $('snap').checked, keyOn = $('key').checked;
  let when = now, n = Math.ceil(stepAt(now));
  const grid = SNAP[ev];
  if (snapOn && grid) {
    const every = 16 / grid;                                 // grid size in sixteenths
    n = Math.ceil(stepAt(now) / every) * every;
    when = timeOf(n);
    if (grid === 16 && when - now > MAX_WAIT) when = now;   // too long a wait: play now
    const k = ev + '@' + n; booked[k] = (booked[k] || 0) + 1;
    if (booked[k] > MAX_PER_STEP) return;                    // the crowd on this note is full
  }
  const sc = T().scale;
  switch (ev) {
    case 'hit': hitAt('hit', when, { vol: 0.5, rate: 0.95 + Math.random() * 0.1 }); break;
    case 'gem': {
      chain = now - lastGem < 1.2 ? chain + 1 : 0; lastGem = now;
      const note = sc[chain % 5] + 12 * Math.floor(chain / 5 % 2) + 12;
      hitAt('gem', when, { vol: 0.5, rate: keyOn ? rateFor(ROOT.gem, note) : 0.9 + Math.random() * 0.2 }); break;
    }
    case 'coin': hitAt('coin', when, { vol: 0.5, rate: keyOn ? rateFor(ROOT.coin, sc[0] + 24) : 1 }); break;
    case 'hurt': hitAt('hurt', when, { vol: 0.8 }); break;
    case 'levelUp': hitAt('levelUp', when, { vol: 0.8 }); break;
    case 'chest': hitAt('chest', when, { vol: 0.8 }); break;
    case 'boss': hitAt('boss', when, { vol: 0.8 }); break;
    case 'joke': {
      hitAt('joke' + (1 + Math.floor(Math.random() * 3)), when, { vol: 1 });
      // duck the music under the voice for two bars
      musicBus.gain.setTargetAtTime(MUSIC_VOL * 0.45, when, 0.05); musicBus.gain.setTargetAtTime(MUSIC_VOL, when + 32 * step16(), 0.3);
      break;
    }
  }
  mark(n, ev, when);
}

// ---- The strip: one bar, sixteen cells ----
const cells = [];
function buildStrip() { for (let i = 0; i < 16; i++) { const c = document.createElement('i'); $('strip').appendChild(c); cells.push(c); } }
function light(n, when) {
  setTimeout(() => { cells.forEach(c => c.classList.remove('now')); cells[n % 16].classList.add('now');
    if (n % 16 === 0) cells.forEach(c => { c.innerHTML = ''; }); }, Math.max(0, (when - ctx.currentTime) * 1000));
}
function mark(n, ev, when) {
  setTimeout(() => {
    const cell = cells[((n % 16) + 16) % 16]; if (!cell || cell.childElementCount > 5) return;
    const b = document.createElement('b'); b.style.background = `var(${COLOR[ev]})`; b.style.bottom = (cell.childElementCount * 7) + 'px';
    cell.appendChild(b);
  }, Math.max(0, (when - ctx.currentTime) * 1000));
}

// ---- Wiring ----
function showTrack() { const t = T(); $('trackinfo').textContent = `${Math.round(t.bpm)} beats a minute. A sixteenth note is ${Math.round(step16() * 1000)} ms.`; }
buildStrip();
for (const [k, t] of Object.entries(TRACKS)) { const o = document.createElement('option'); o.value = k; o.textContent = t.name; $('track').appendChild(o); }
$('track').onchange = async e => { const was = playing; stop(); trackKey = e.target.value; showTrack(); if (was) await start(); };
$('go').onclick = () => playing ? stop() : start().catch(err => status('Could not load: ' + err.message));
$('age').oninput = e => { $('agev').textContent = e.target.value; };
document.querySelectorAll('[data-ev]').forEach(b => b.addEventListener('pointerdown', async () => { if (!playing) await start(); trigger(b.dataset.ev); }));
showTrack();
// Test hook for headless checks: ?test=1 exposes the clock
if (new URLSearchParams(location.search).has('test')) window.BeatLab = { trigger, stepAt, timeOf, get ctx() { return ctx; }, start, stop, booked };
