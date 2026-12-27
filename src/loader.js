// Loads the game's code files in order, all tagged with the same BUILD number.
// index.html fetches this file fresh on every visit, so the browser can't mix an old page with new code
// (that mismatch broke controls until a second reload). Bump BUILD after every change; it replaces the old ?v= tags.
window.BUILD = 522;
// GitHub Pages lets browsers and its CDN keep index.html for up to 10 minutes, but this file always arrives fresh.
// If the page is older than this file, reload once with ?b=BUILD: a brand-new address, so nothing cached can answer it.
(function () {
  if (!window.PAGE_BUILD || window.PAGE_BUILD >= window.BUILD) return;
  var q = new URLSearchParams(location.search);
  if (q.get("b") === String(window.BUILD)) return; // already tried once; don't loop
  q.set("b", window.BUILD);
  location.replace(location.pathname + "?" + q.toString() + location.hash);
  window.STALE_PAGE_RELOADING = true;
})();
window.GAME_FILES = [
  "src/data/version.js",
  "src/comfort.js",
  "src/data/lore.js",
  "src/data/player.js",
  "src/data/modes.js",
  "src/data/stages.js",
  "src/data/enemies.js",
  "src/data/bosses.js",
  "src/data/breakables.js",
  "src/data/weapons.js",
  "src/data/deaths.js",
  "src/data/tips.js",
  "src/data/credits.js",
  "src/data/swarms.js",
  "src/data/leaderboard.js",
  "src/data/name-filter.js",
  "src/data/account.js",
  "src/data/pickups.js",
  "src/data/healing.js",
  "src/data/interns.js",
  "src/data/items.js",
  "src/data/achievements.js",
  "src/data/heat.js",
  "src/data/nearMiss.js",
  "src/data/modifiers.js",
  "src/data/spotlight.js",
  "src/data/upgrades.js",
  "src/data/loadout.js",
  "src/data/career-merge.js",
  "src/data/meta.js",
  "src/data/hero-styles.js",
  "src/data/sounds.js",
  "src/data/music.js",
  "src/data/sfx-files.js",
  "src/data/first-minute.js",
  "src/data/hustle.js",
  "src/sfx.js",
  "src/voice-lines.js",
  "src/beat.js",
  "src/music.js",
  "src/first-minute.js",
  "src/hustle.js",
  "src/buyout.js",
  "src/sprites.js",
  "src/pickup-art.js",
  "src/enemy-art.js",
  "assets/characters/character-data.js",
  "assets/desks/desk-native-data.js",
  "assets/office-environment/environment-data.js",
  "src/character-animation.js",
  "src/data/office-layout.js",
  "src/data/stage-props.js",
  "src/office-environment.js",
  "src/data/start-area.js",
  "assets/stage/start-area/art-data.js",
  "src/wall-dresser.js",
  "src/lounge-room.js",
  "src/start-area.js",
  "src/world-art.js",
  "src/navigation.js",
  "src/near-miss.js",
  "src/breakaway.js",
  "src/modifiers.js",
  "src/spotlight.js",
  "src/catch-moment.js",
  "src/art-sheets.js",
  "src/juice.js",
  "src/remains.js",
  "src/breakables.js",
  "src/boss-art.js",
  "src/boss-down.js",
  "src/promotions.js",
  "src/minimap.js",
  "src/data/pacing.js",
  "src/data/errands.js",
  "src/errands.js",
  "src/data/overtime.js",
  "src/workload.js",
  "src/perf-bonus.js",
  "src/screenshot.js",
  "src/data/house-v2.js",
  "src/data/house-v4.js",   // Nov 13: ground floor v4 (real walls + the approved repaint); patches HOUSE_V2
  "src/data/maple-hollow.js",
  "src/data/maple-yards.js",
  "src/maple-hollow.js",
  "src/key-hunt.js",
  "src/garage.js",
  "src/home-hazards.js",
  "src/overtime-beats.js",
  "src/status-row.js",
  "src/world-text.js",
  "src/interns.js",
  "src/pointers.js",   // Nov 14: edge arrows for bosses and newly opened areas
  "src/area-push.js",  // Nov 14: push waves toward a newly opened area
  "src/lounge.js",
  "src/gold-watch.js",
  "src/boss-attacks.js",
  "src/holiday-party.js",
  "src/reorg.js",
  "src/math-homework.js",
  "src/all-hands.js",
  "src/telemetry.js",
  "src/weapons_extra.js",
  "src/weapons_more.js",
  "src/view3d.js",
  "src/leaderboard.js",
  "src/data/ui-icons.js",
  "src/data/title-art.js",
  "src/data/title-copy.js",
  "src/data/lighting.js",
  "src/lighting.js",
  "src/yellow-note.js",
  "src/butterscotch.js",
  "src/supply-closet.js",
  "assets/ui/ms-poll.js",
  "src/account.js",
  "src/moved-note.js",
  "src/live-scene.js",
  "src/ui-notes-lore.js",
  "src/ui-messages.js",
  "src/ui-pause-settings.js",
  "src/ui-title.js",
  "src/ui.js",
  "src/bonus-chest.js",
  "src/dev-console.js",
  "src/main-spawning.js",
  "src/main-combat.js",
  "src/main.js"
];
(function () {
  if (window.STALE_PAGE_RELOADING) return; // the fresh page is on its way
  window.GAME_FILES.forEach(function (f) {
    var s = document.createElement("script");
    s.src = f + "?v=" + window.BUILD;
    s.async = false; // keep the order: data first, main.js last
    document.body.appendChild(s);
  });
})();
// Start-up report (Dec 24 speed pass). Open the game with ?startup=1 and a COPY REPORT button appears once the title is
// ready. It lists when the title and PUNCH IN showed up, how heavy the page was, the slowest files, the longest
// stalls and the connection type, so a slow first load can be diagnosed on a real device. Off unless asked for.
(function () {
  if (!/[?&]startup=1/.test(location.search) || window.STALE_PAGE_RELOADING) return;
  var longs = [], seen = {}, now = function () { return Math.round(performance.now()); };
  try { new PerformanceObserver(function (l) { l.getEntries().forEach(function (e) { longs.push([Math.round(e.startTime), Math.round(e.duration)]); }); }).observe({ entryTypes: ["longtask"] }); } catch (e) {}
  function report() {
    var nav = (performance.getEntriesByType("navigation") || [])[0] || {};
    var res = performance.getEntriesByType("resource"), bytes = 0, cached = 0, byType = {};
    res.forEach(function (r) { bytes += r.transferSize || 0; if (!r.transferSize) cached++; byType[r.initiatorType] = (byType[r.initiatorType] || 0) + (r.transferSize || 0); });
    var slow = res.slice().sort(function (a, b) { return b.duration - a.duration; }).slice(0, 6).map(function (r) { return r.name.split("?")[0].split("/").slice(-2).join("/") + " " + Math.round(r.duration) + "ms"; });
    var c = navigator.connection || {}, stall = longs.reduce(function (s, x) { return s + x[1]; }, 0);
    return JSON.stringify({
      what: "start-up report", build: window.BUILD, when: new Date().toISOString(), ua: navigator.userAgent,
      reloadedForNewBuild: /[?&]b=\d+/.test(location.search),
      ms: { pageHtmlDone: Math.round(nav.responseEnd || 0), domReady: Math.round(nav.domContentLoadedEventEnd || 0), canvas: seen.canvas || null, punchInShowing: seen.clockin || null, loadEvent: seen.load || null },
      files: res.length, transferredMB: +(bytes / 1048576).toFixed(1), fromCache: cached,
      transferredMBByType: Object.keys(byType).reduce(function (o, k) { o[k] = +(byType[k] / 1048576).toFixed(2); return o; }, {}),
      slowestFiles: slow, longTasks: { count: longs.length, totalMs: stall, worstMs: longs.reduce(function (m, x) { return Math.max(m, x[1]); }, 0), first: longs.slice(0, 8) },
      connection: { type: c.effectiveType || null, downlinkMbps: c.downlink || null, rttMs: c.rtt || null, saveData: !!c.saveData },
      cores: navigator.hardwareConcurrency || null, memoryGB: navigator.deviceMemory || null, screen: innerWidth + "x" + innerHeight + " @" + devicePixelRatio
    });
  }
  function show() {
    var b = document.createElement("button");
    b.type = "button"; b.textContent = "COPY START-UP REPORT";
    b.style.cssText = "position:fixed;left:8px;bottom:8px;z-index:99999;min-height:44px;padding:8px 14px;font:700 14px system-ui;background:#171c35;color:#fff0cf;border:2px solid #ef9347;border-radius:8px";
    b.onclick = function () {
      var text = report();
      (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(function () { b.textContent = "COPIED"; }, function () {
        var t = document.createElement("textarea"); t.value = text; document.body.appendChild(t); t.select();
        try { document.execCommand("copy"); b.textContent = "COPIED"; } catch (e) { b.textContent = "COPY FAILED"; } t.remove();
      });
    };
    document.body.appendChild(b);
  }
  var iv = setInterval(function () {
    var btn = document.getElementById("title-clockin-btn");
    if (!seen.canvas && document.querySelector("canvas")) seen.canvas = now();
    if (!seen.clockin && btn && btn.offsetParent) seen.clockin = now();
    if (!seen.load && document.readyState === "complete") seen.load = now();
    if (seen.clockin && seen.load) { clearInterval(iv); show(); }
  }, 100);
  window.START_REPORT = report;
})();
