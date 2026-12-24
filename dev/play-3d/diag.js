// Hitch diagnostic (Claude, Dec 14). Open ?diag=1 on the phone and leave it alone for about 7 minutes.
// It runs the 150-Bill test in twelve conditions, three rounds each, in a rotating order, and records every
// frame. Nothing is hidden or dropped: every slow frame is counted in the row where it happened.
(function () {
  'use strict';
  const params = new URLSearchParams(location.search);
  if (params.get('diag') !== '1') return;
  // The diagnostic always uses the standard phone test: Phone quality, meter on, 150 Bills.
  if (params.get('q') !== 'phone' || params.get('meter') !== '1' || params.get('bills') !== '150') {
    params.set('q', 'phone'); params.set('meter', '1'); params.set('bills', '150');
    location.replace(location.pathname + '?' + params); return;
  }
  const quick = params.get('quick') === '1'; // short run for checking the page itself, not for results
  const SETTLE = quick ? 300 : 1500, MEASURE = quick ? 1500 : 10000, ROUNDS = 3, VSYNC = 1000 / 60, HITCH = 25;
  const hunt = params.get('hunt') === '1'; // short hitch hunt (about 2 min): normal vs coworkers off, with a breakdown of slow frames
  const ALL = [
    ['normal', 'Normal, meter hidden'],
    ['meter', 'Normal with fps meter on (like earlier tests)'],
    ['tilt', 'Tilt off'],
    ['shadows', 'Shadows frozen'],
    ['res', 'Lower resolution (1.5x)'],
    ['bills', 'Bills not drawn'],
    ['events', 'No weapons or payoffs'],
    ['lamps', 'Lamps off'],
    ['late', 'Age 58 crowd'],
    ['title', 'Title'],
    ['punch', 'Punch In'],
    ['blank', 'Empty screen'],
    ['cast', 'Coworkers off'],
  ];
  const CONDITIONS = hunt ? [['normal', 'Normal'], ['cast', 'Coworkers off'], ['blank', 'Empty screen']] : ALL.filter(c => c[0] !== 'cast');
  function apply(P, key) {
    P.testAge(key === 'late' ? 58 : 44);
    const r = P.renderer;
    document.querySelector('#meter').hidden = key !== 'meter';
    r.shadowMap.autoUpdate = key !== 'shadows';
    P.crowd.mesh.visible = key !== 'bills';
    if (P.crowd.villains) P.crowd.villains.visible = key !== 'bills';
    P.D.noEvents = key === 'events';
    if (P.room && P.room.setLampsEnabled) P.room.setLampsEnabled(key !== 'lamps');
    P.D.noTilt = key === 'tilt';
    P.D.noCast = key === 'cast';
    P.D.blank = key === 'blank';
    P.diagnoseTitle(key);
    const ratio = key === 'res' ? 1.5 : 0;
    if (P.D.ratio !== ratio) { P.D.ratio = ratio; P.resize(); }
  }
  const wait = ms => new Promise(r => setTimeout(r, ms));
  window.runDiagnostic = async function () {
    const P = window.PLAY, meter = document.querySelector('#meter');
    const panel = document.createElement('section');
    panel.id = 'diag';
    panel.innerHTML = '<h1>Hitch test</h1><p id="diag-status">Put the phone down and don\'t touch it. About ' + (hunt ? '2' : '7') + ' minutes.</p>';
    document.body.appendChild(panel);
    const status = panel.querySelector('#diag-status');
    document.body.classList.add('diag-running'); // no quality, zoom or mode buttons while testing
    let rec = null, hiddenAt = 0;
    document.addEventListener('visibilitychange', () => {
      if (!rec) return;
      if (document.hidden) hiddenAt = performance.now();
      else if (hiddenAt) { rec.away += performance.now() - hiddenAt; hiddenAt = 0; }
    });
    window.PLAY_FRAME = (now, ms, sim, draw, late) => {
      if (!rec) return;
      rec.push(now - rec.start, ms, sim, draw, late);
      const q = window.PLAY_PARTS || [0, 0, 0, 0]; rec.parts.push(q[0], q[1], q[2], q[3]);
    };
    const rows = [];
    const total = ROUNDS * CONDITIONS.length;
    for (let round = 0; round < ROUNDS; round++) {
      for (let i = 0; i < CONDITIONS.length; i++) {
        const [key, label] = CONDITIONS[(i + round * 2) % CONDITIONS.length];
        status.textContent = `Testing ${rows.length + 1} of ${total}: ${label}. Don't touch the phone.`;
        apply(P, key);
        await wait(SETTLE);
        const data = []; data.start = performance.now(); data.away = 0; data.parts = [];
        rec = data;
        await wait(MEASURE);
        if (hiddenAt) { data.away += performance.now() - hiddenAt; hiddenAt = performance.now(); }
        rec = null;
        rows.push({ key, round, seconds: (performance.now() - data.start - data.away) / 1000, away: data.away / 1000, data, bills: P.bills });
      }
    }
    apply(P, 'normal');
    window.PLAY_FRAME = null;
    document.body.classList.remove('diag-running');
    report(rows, panel, P);
  };
  function summarize(list) {
    let nSlow = 0; const slow = [0, 0, 0, 0], all = [0, 0, 0, 0]; let frames = 0, seconds = 0, hitches = 0, missed = 0, worst = 0, js = 0, jsWorst = 0, paused = 0, away = 0;
    const perRound = [], events = [];
    for (const row of list) {
      let h = 0; const d = row.data;
      seconds += row.seconds; away += row.away;
      for (let i = 0; i < d.length; i += 5) {
        const ms = d[i + 1], work = d[i + 2] + d[i + 3];
        if (d[i + 4] < 0) paused++; // game paused (loading or a sheet): the frame still counts
        for (let k = 0; k < 4; k++) all[k] += row.data.parts[i / 5 * 4 + k];
        frames++; js += work; jsWorst = Math.max(jsWorst, work); worst = Math.max(worst, ms);
        missed += Math.max(0, Math.round(ms / VSYNC) - 1);
        if (ms > HITCH) {
          h++;
          const prev = i >= 5 ? d[i - 3] + d[i - 2] : 0;
          // A frame's ms is the gap since the frame before it, so the work that caused a long gap belongs to the previous frame.
          const q = row.data.parts, j = i >= 5 ? (i / 5 - 1) * 4 : -1;
          if (j >= 0) {
            events.push([row.key, row.round + 1, +(d[i] / 1000).toFixed(3), +ms.toFixed(1), +prev.toFixed(1), +d[i + 4].toFixed(1), +q[j].toFixed(1), +q[j + 1].toFixed(1), +q[j + 2].toFixed(1), +q[j + 3].toFixed(1)]);
            for (let k = 0; k < 4; k++) slow[k] += q[j + k];
            nSlow++;
          }
        }
      }
      hitches += h; perRound.push(h);
    }
    const avg = (a, n) => a.map(v => +(v / Math.max(1, n)).toFixed(2));
    return { slowParts: avg(slow, nSlow), allParts: avg(all, frames), frames, seconds, fps: frames / seconds, hitches, missed, worst, jsAvg: js / frames, jsWorst, perRound, events, paused, away };
  }
  function report(rows, panel, P) {
    const gl = P.renderer.getContext(), dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const out = {
      parts: 'ms per frame: coworkers, rest of simulation, draw, HUD and saves', coworkersTag: (document.querySelector('script[src*="coworkers.js"]') || {}).src || 'none', hunt,
      tilt: P.D.tilt, lens: params.get("lens") || "now",
      spot: params.get("spot") || "busy", when: new Date().toISOString(), ua: navigator.userAgent,
      gpu: dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : 'not reported',
      screen: `${screen.width}x${screen.height} @${devicePixelRatio}`, settleMs: SETTLE, measureMs: MEASURE, rounds: ROUNDS,
      rows: {}, hitches: [],
    };
    let html = '<h1>Hitch test done</h1><table><thead><tr><th>Condition</th><th>fps</th><th>Over 25 ms<br>(each round)</th><th>Missed frames</th><th>Worst</th><th>Game work avg / worst</th></tr></thead><tbody>';
    for (const [key, label] of CONDITIONS) {
      const s = summarize(rows.filter(r => r.key === key));
      out.rows[key] = { label, fps: +s.fps.toFixed(2), hitches: s.hitches, perRound: s.perRound, missed: s.missed,
        slowParts: s.slowParts, allParts: s.allParts, worst: +s.worst.toFixed(1), jsAvg: +s.jsAvg.toFixed(2), jsWorst: +s.jsWorst.toFixed(1), seconds: +s.seconds.toFixed(1), frames: s.frames, pausedFrames: s.paused, awaySeconds: +s.away.toFixed(1) };
      out.hitches.push(...s.events);
      const note = s.away > 0.05 ? `<br><b>Interrupted: page hidden ${s.away.toFixed(1)} s</b>` : s.paused ? `<br><b>Interrupted: game paused ${s.paused} frames</b>` : '';
      if (note) out.interrupted = true;
      html += `<tr><td>${label}${note}</td><td>${s.fps.toFixed(1)}</td><td>${s.hitches} (${s.perRound.join(' · ')})</td><td>${s.missed}</td><td>${Math.round(s.worst)} ms</td><td>${s.jsAvg.toFixed(1)} / ${Math.round(s.jsWorst)} ms</td></tr>`;
    }
    html += '</tbody></table>' + (out.interrupted ? '<p><b>Some rows were interrupted (another tab, the lock screen or a button press). Run again and leave the phone alone.</b></p>' : '') + '<p>Tap Copy, then paste the results into the chat with Claude.</p><button id="diag-copy">Copy results</button> <button id="diag-again">Run again</button>';
    if (!out.tilt) html='<p><b>Tilt was off for every row. This run cannot verify tilt.</b></p>'+html;
    if (!hunt && out.tilt && !out.interrupted) {
      const {normal, meter, blank} = out.rows;
      const passed = normal.hitches <= blank.hitches && meter.hitches <= blank.hitches;
      out.tiltGate = quick ? 'quick test only' : passed ? 'pass' : 'fail';
      html = '<p><b>Tilt gate · ' + out.tiltGate + '</b><br>Normal ' + normal.hitches +
        ' · With meter ' + meter.hitches + ' · Empty ' + blank.hitches + ' over 25 ms</p>' + html;
    }
    if (!hunt && !out.interrupted) {
      const {title,punch,blank}=out.rows;
      out.titleGate=quick?'quick test only':title.hitches<=blank.hitches&&punch.hitches<=blank.hitches?'pass':'fail';
      html='<p><b>Title gate · '+out.titleGate+'</b></p>'+html;
    }
    panel.innerHTML = html;
    window.DIAG_RESULT = out;
    const text = JSON.stringify(out);
    panel.querySelector('#diag-copy').onclick = async e => {
      try { await navigator.clipboard.writeText(text); e.target.textContent = 'Copied'; }
      catch (_) {
        const ta = document.createElement('textarea'); ta.value = text; panel.appendChild(ta); ta.select();
        document.execCommand('copy'); e.target.textContent = 'Copied';
      }
    };
    panel.querySelector('#diag-again').onclick = () => location.reload();
  }
})();
