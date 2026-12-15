// Real music player (Nov 5): plays Rami's Flow Music tracks through the music volume slider.
// Every quarter second it asks "what should be playing?" (title, office by age, boss, lounge, retirement)
// and changes songs on the next bar line when the answer changes (Dec 15: beat audio, see src/beat.js).
// Tracks loop on whole bars so the beat clock stays true. Tracks download only when first needed.
window.Music = (() => {
  const M = window.MUSIC || { tracks: {}, stings: {} };
  const buf = {}, loading = {}, failed = {};
  let master = null, cur = null, ending = null, duckUntil = 0, voiceFrom = 0, voiceUntil = 0;
  const lastSting = {};
  const ctx = () => (typeof audioCtx !== "undefined" && audioCtx && audioCtx.state === "running") ? audioCtx : null;
  function setup(c) {
    if (master) return;
    master = c.createGain(); master.gain.value = 1;
    master.connect((typeof musicBus !== "undefined" && musicBus) || c.destination);
  }
  function load(name, def) {
    if (!def || buf[name] || loading[name] || failed[name]) return;
    const c = ctx(); if (!c) return;
    loading[name] = fetch(def.file + "?v=" + (M.ver || 1))
      .then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
      .then(a => new Promise((res, rej) => c.decodeAudioData(a, res, rej)))
      .then(b => { buf[name] = b; })
      .catch(() => { failed[name] = true; })
      .finally(() => { delete loading[name]; });
  }
  // One play of a track, starting `offset` seconds into the file and fading in over `fade` seconds.
  function seg(c, name, when, fade, offset) {
    const s = c.createBufferSource(), g = c.createGain(), v = M.tracks[name].vol ?? 1;
    s.buffer = buf[name]; s.connect(g).connect(master);
    g.gain.setValueAtTime(0.0001, when); g.gain.exponentialRampToValueAtTime(v, when + Math.max(0.02, fade));
    s.start(when, offset || 0);
    return { s, g, start: when };
  }
  // Beat audio (Dec 15): a track loops on whole bars. It plays from its start, and when it reaches
  // beat0 + loopBars bars (before the fade-out) it jumps back to its first beat, so the beat never slips.
  const barLen = name => 240 / M.tracks[name].bpm;
  const loopEnd = name => { const t = M.tracks[name]; return t.bpm && t.loopBars ? t.beat0 + t.loopBars * barLen(name) : buf[name].duration; };
  // Start a play of `name` at `at`, `offset` seconds into the file, and tell the beat clock where its beats are.
  function play(c, name, at, fade, offset) {
    const t = M.tracks[name], sg = seg(c, name, at, fade, offset);
    if (t.bpm && window.Beat) Beat.set(at - offset + t.beat0, t.bpm, t.key);
    return { name, segs: [sg], nextAt: at + loopEnd(name) - offset };
  }
  function fadeOut(c, sg, at, fade) {
    try {
      sg.g.gain.cancelScheduledValues(at); sg.g.gain.setValueAtTime(Math.max(0.0001, sg.g.gain.value), at);
      sg.g.gain.exponentialRampToValueAtTime(0.0001, at + fade); sg.s.stop(at + fade + 0.1);
    } catch (e) {}
  }
  function desired() {
    if (ending) return ending;
    if (typeof titleOpen !== "undefined" && titleOpen) return "title";
    if (typeof gameOver !== "undefined" && gameOver) return null;
    const lg = document.getElementById("lounge-modal");
    if (lg && lg.offsetParent !== null) return "lounge";
    try { if (bills.getChildren().some(o => o.active && o.isBoss && !o.clockOut && !o.ghost)) return "boss"; } catch (e) {}
    const age = typeof currentAge === "number" ? currentAge : 40;
    return age >= M.office.chaosAt ? "chaos" : age >= M.office.busyAt ? "busy" : "calm";
  }
  function tick() {
    const c = ctx(); if (!c) return;
    setup(c);
    for (const k in M.stings) load("s_" + k, M.stings[k]);
    const want = (typeof getSoundStyle === "function" && getSoundStyle() === "classic") ? null : desired();
    if (want) load(want, M.tracks[want]);
    if (want === "calm") load("busy", M.tracks.busy); // get the next one ready early
    // overall level: muted, hidden tab, paused, or under a sting
    const off = typeof muted !== "undefined" && muted;
    const paused = typeof musicPlaying !== "undefined" && !musicPlaying && !ending && !(typeof titleOpen !== "undefined" && titleOpen);
    let level = off || document.hidden ? 0 : paused ? M.pauseLevel : 1;
    if (c.currentTime < duckUntil) level = Math.min(level, M.stingDuck);
    if (c.currentTime >= voiceFrom - 0.05 && c.currentTime < voiceUntil) level = Math.min(level, M.voiceDuck ?? 0.4);
    master.gain.setTargetAtTime(level, c.currentTime, 0.15);
    // switch tracks
    const now = c.currentTime;
    if ((cur ? cur.name : null) !== want) {
      if (want && !buf[want]) { if (!failed[want]) return; } // still downloading: keep what's playing
      // Change songs on the next bar line of the old one, with the new song's first beat right on it.
      const bar = cur && window.Beat && Beat.on ? Beat.next(now + 0.05, 1) : now + 0.05;
      if (cur) { cur.segs.forEach(sg => fadeOut(c, sg, bar, M.switchFade)); cur = null; }
      if (window.Beat) Beat.clear();
      if (want && buf[want]) {
        const t = M.tracks[want], onBeat = bar > now + 0.06 && t.bpm;   // switching mid-song: skip the intro so the beat lines up
        cur = play(c, want, bar, onBeat ? 0.15 : M.switchFade, onBeat ? t.beat0 : 0);
      }
      return;
    }
    // loop: right at the end of the last whole bar, jump back to the first beat with a tiny blend
    if (cur && now >= cur.nextAt - 0.4) {
      const at = Math.max(now + 0.05, cur.nextAt), old = cur.segs[cur.segs.length - 1], t = M.tracks[cur.name];
      const nx = play(c, cur.name, at, M.loopFade, t.bpm ? t.beat0 : 0);
      fadeOut(c, old, at, M.loopFade);
      cur = nx;
    }
  }
  setInterval(tick, 250);
  // A short one-shot (level-up, game over). Returns false if it isn't ready, so the old beep can play instead.
  function sting(name) {
    const c = ctx(), b = buf["s_" + name];
    if (typeof getSoundStyle === "function" && getSoundStyle() === "classic") return false;
    if (!c || !b || (typeof muted !== "undefined" && muted)) return false;
    const gap = M.stings[name].minGapMs || 0, nowMs = performance.now();
    if (gap && nowMs - (lastSting[name] || -1e9) < gap) return false;
    lastSting[name] = nowMs;
    setup(c);
    const s = c.createBufferSource(), g = c.createGain();
    s.buffer = b; g.gain.value = (M.stings[name].vol ?? 1);
    s.connect(g).connect((typeof musicBus !== "undefined" && musicBus) || c.destination);
    const at = window.Beat ? Beat.when("sting", c.currentTime + 0.01) ?? c.currentTime : c.currentTime;   // on the next beat
    s.start(at); duckUntil = at + b.duration;
    return true;
  }
  // A hero telling a Dad Joke out loud: the music dips under the voice from `from` to `until` (audio times).
  function duck(from, until) {
    const c = ctx(); if (!c || !master) return;
    voiceFrom = from; voiceUntil = until;
    if (until <= from) return;   // duck(0, 0): the voice stopped early
    master.gain.setTargetAtTime(Math.min(master.gain.value, M.voiceDuck ?? 0.4), from, 0.08);
  }
  return {
    sting, duck,
    end(win) { ending = win ? "retire" : null; if (!win) sting("gameOver"); },
    beat: () => window.Beat ? Beat.info() : null,   // for checks: the current tempo and first beat
    reset() { ending = null; },
    covering: () => !!(cur && buf[cur.name]), // a real track is playing, so the code-made groove stays quiet
    now: () => cur ? cur.name : null
  };
})();
