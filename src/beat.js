// Beat clock (Dec 15, 2026). Rami: "keep the beat lab the foundation for all the sounds in the game."
// Plan: docs/plans/beat-audio.md. Reference page: dev/beat-lab/.
// The music player tells this clock when a song started and how fast it goes. Any sound can then ask
// "when should I play?" and get the next sixteenth note, beat or bar instead of "right now".
// It knows nothing about the game, so the 2D game and the 3D game can both use it.
window.Beat = (() => {
  const M = () => window.MUSIC || {};
  let clock = null;                 // { t0: audio time of a bar line, step: seconds per sixteenth, bpm, key }
  const booked = new Map();         // "hit@123" -> how many hits already sit on sixteenth 123

  // The music player calls this whenever a song starts or loops. t0 = the moment of its first beat.
  function set(t0, bpm, key) { clock = { t0, bpm, step: 60 / bpm / 4, key: key || null }; booked.clear(); }
  function clear() { clock = null; booked.clear(); }
  const stepAt = t => clock ? (t - clock.t0) / clock.step : 0;   // which sixteenth a moment falls on (with a fraction)
  const timeOf = n => clock.t0 + n * clock.step;

  // The next grid line at or after time t. grid: 16 = sixteenth, 8 = eighth, 4 = beat, 1 = bar.
  function next(t, grid) {
    if (!clock || !grid) return t;
    const every = 16 / grid;
    return timeOf(Math.ceil(stepAt(t) / every - 1e-6) * every);
  }

  // When should this sound play? Its line in MUSIC.snap decides. Returns an audio time,
  // or null when that note already has enough copies of the sound (the crowd is full).
  function when(name, now) {
    const grid = (M().snap || {})[name];
    if (!clock || !grid) return now;
    let t = next(now, grid);
    const cap = (M().waits || {})[name] ?? (grid === 16 ? (M().maxWait ?? 0.13) : Infinity);
    if (t - now > cap) return now;   // too long a wait: play now
    const k = name + "@" + Math.round(stepAt(t));
    const n = (booked.get(k) || 0) + 1;
    if (booked.size > 400) booked.clear();
    booked.set(k, n);
    return n > (M().maxPerStep ?? 3) ? null : t;
  }

  // A note from the song's key: i = 0 is the home note, 1 to 4 climb the scale, 5 and up go an octave higher.
  function note(i) {
    const k = (clock && clock.key) || [57, 60, 62, 64, 67];
    const j = Math.max(0, Math.floor(i));
    return k[j % k.length] + 12 * Math.floor(j / k.length);
  }

  return {
    set, clear, next, when, note, stepAt, timeOf,
    get on() { return !!clock; },
    info: () => clock ? { bpm: clock.bpm, t0: clock.t0, step: clock.step } : null
  };
})();
