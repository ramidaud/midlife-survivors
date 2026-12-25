// In-game messages (lower third, headline router, pacing, tips, version pop-up), moved out of src/ui.js (Dec 25) with no changes.
// Loaded just before ui.js. Everything here runs when a message is asked for, and shares ui.js's globals (uiScene, getVersionInfo...).

// ============================================================================
// CONTEXTUAL STORYTELLING & IN-GAME HELP ENGINE (Broadcast Lower-Third)
// Reacts live to on-screen threats, loot, bosses, health, and life chapters!
// ============================================================================
let activeContextOverride = null; // { badge, story, help, mood, untilMs }

// ============================================================================
// LOWER THIRD (Oct 30): one message at a time, slides in, holds, slides out.
// Higher priority interrupts lower. Low-priority messages are dropped if busy.
// ============================================================================
const LT_PRIORITY = { alert: 5, win: 4, errand: 4, tip: 3, chapter: 2, promo: 3, reward: 1, lore: 1, joke: 0 };
const ltState = { current: null, queue: [], remaining: 0, gap: 0 };
window._ltState = ltState; // for tests

function ltMenuOpen() {
  return (typeof titleOpen !== "undefined" && titleOpen) || (typeof paused !== "undefined" && paused) ||
    (typeof levelUpOpen !== "undefined" && levelUpOpen) || (typeof gameOver !== "undefined" && gameOver) ||
    (typeof retire80Open !== "undefined" && retire80Open) || window.controlsModalOpen || window.loreModalOpen || window.changelogModalOpen;
}

function ltShowNow(msg) {
  const el = document.getElementById("lt-strip");
  if (!el) return;
  ltState.current = msg;
  ltState.remaining = msg.ms;
  el.dataset.kind = msg.kind;
  document.getElementById("lt-badge").textContent = msg.badge;
  document.getElementById("lt-text").textContent = msg.text;
  if (!ltMenuOpen()) el.classList.add("show");
}

function ltHide() {
  const el = document.getElementById("lt-strip");
  if (el) el.classList.remove("show");
  ltState.current = null;
  if (ltState.queue.length) ltState.gap = 450; // short gap so messages don't blur together
}

// One clock for the strip: counts down only while you're actually playing.
setInterval(() => {
  const el = document.getElementById("lt-strip");
  if (!el) return;
  if (ltMenuOpen()) { el.classList.remove("show"); return; }   // hold the message while a menu is up
  if (window.Spotlight && Spotlight.isShowing && Spotlight.isShowing()) { el.classList.remove("show"); return; } // A6: the band borrows the ticker's spot; the line waits
  if (ltState.current) {
    el.classList.add("show");
    ltState.remaining -= 100;
    if (ltState.remaining <= 0) ltHide();
  } else if (ltState.queue.length) {
    ltState.gap -= 100;
    if (ltState.gap <= 0) ltShowNow(ltState.queue.shift());
  }
}, 100);

// The headline plate (design system A3): short alarms right under the HUD, on a solid backing.
// (It used to sit in the middle of the floor; the full sentence still goes to the bottom bar.)
let cfTimer = null, cfShowing = false;
function flashBannerNow(title, sub, kind) {
  // a headline with a sentence stays up long enough to read it (about 60 ms a character, 2.4 to 4.5 s)
  const showMs = sub ? Math.min(4500, Math.max(2400, 1500 + sub.length * 60)) : 2400;
  const el = document.getElementById("center-flash");
  if (!el) return;
  el.querySelector(".cf-title").textContent = title;
  el.querySelector(".cf-sub").textContent = sub || "";
  el.dataset.kind = kind || "alert";
  el.classList.remove("hidden", "cf-go"); void el.offsetWidth; el.classList.add("cf-go");
  clearTimeout(cfTimer); cfShowing = true; document.documentElement.classList.add("ms-headline");
  cfTimer = setTimeout(() => { el.classList.add("hidden"); cfShowing = false; document.documentElement.classList.remove("ms-headline"); MsgRouter.headlineDone(); }, showMs);
}
function flashBannerCut() { // something bigger took the middle of the screen: end the flash now
  const el = document.getElementById("center-flash");
  clearTimeout(cfTimer); if (el) el.classList.add("hidden"); cfShowing = false; document.documentElement.classList.remove("ms-headline");
}

// Design system A2 (Nov 10): the message router. One HEADLINE at a time in the middle (center flash, Spotlight
// card, catch card), one TICKER at a time at the bottom (the lower third, which already queues itself).
// Anything that wants the headline asks here first. Rules (spec section 3.2):
//   - no cutting in: a new headline waits for the one on screen, it never replaces it
//   - 1.2 s gap between headlines; the same headline at most once a minute
//   - waiting has a shelf life: alarms 4 s, objectives 10 s, rewards 8 s, then they're dropped
//   - the clock only runs while you're playing (a level-up or pause holds the line)
window.MsgRouter = (() => {
  const TIER = { alert: 1, objective: 2, promo: 2, reward: 3 };          // lower number = more important
  const SHELF = { 1: 4000, 2: 10000, 3: 8000 };
  const GAP = 1200, REPEAT = 60000;
  let queue = [], lastEnd = -1e9, lastSaid = {}, activeMs = 0, lastTick = performance.now();
  const busy = except => (except !== "flash" && cfShowing) ||
    (except !== "spotlight" && !!(window.Spotlight && Spotlight.isShowing && Spotlight.isShowing())) ||
    (except !== "catch" && !!(window.CatchMoment && CatchMoment.isShowing && CatchMoment.isShowing()));
  // Returns what happened, so callers know if the headline took it: "shown", "queued" or "skipped".
  // opts.onDrop runs if a queued message goes stale before it gets the slot (the ticker can say it instead).
  function flash(title, sub, kind, opts) {
    // A6: rewards never take the headline; every reward already has its line in the bottom ticker
    if (kind === "reward" && (window.MSG_PACING || {}).rewardsInTickerOnly !== false) return "skipped";
    // A4: a boss's first-attack banner is skipped while its arrival card is up; the card already says how to dodge
    if (opts && opts.bossFirst && window.Spotlight && Spotlight.bossUp && Spotlight.bossUp()) return "skipped";
    const key = title + "|" + (sub || ""), t = TIER[kind] || 2;
    if (activeMs - (lastSaid[key] ?? -1e9) < REPEAT) return "skipped";  // said this a moment ago
    if (queue.some(m => m.key === key)) return "queued";
    if (!busy() && activeMs - lastEnd >= GAP && !ltMenuOpen()) { lastSaid[key] = activeMs; flashBannerNow(title, sub, kind); return "shown"; }
    queue.push({ key, title, sub, kind, t, at: activeMs, onDrop: opts && opts.onDrop });
    queue.sort((a, b) => a.t - b.t || a.at - b.at);
    if (queue.length > 4) queue.splice(4).forEach(m => m.onDrop && m.onDrop());
    return "queued";
  }
  setInterval(() => {
    const now = performance.now(), dt = now - lastTick; lastTick = now;
    if (ltMenuOpen()) return;                                           // a menu holds the line; nobody goes stale
    activeMs += dt;
    queue = queue.filter(m => { const ok = activeMs - m.at < SHELF[m.t]; if (!ok && m.onDrop) m.onDrop(); return ok; });
    if (!queue.length || busy() || activeMs - lastEnd < GAP) return;
    // a more important Spotlight card is waiting (a boss is tier 1): it goes first
    const cardTier = window.Spotlight && Spotlight.waitingTier ? Spotlight.waitingTier() : 9;
    if (cardTier < queue[0].t) return;
    const m = queue.shift(); lastSaid[m.key] = activeMs; flashBannerNow(m.title, m.sub, m.kind);
  }, 100);
  return {
    flash,
    busy,                                     // busy("spotlight") = is anything ELSE holding the headline?
    // Spotlight asks this too: keep the breather, and let alarms or objectives that were already waiting go first
    blocked(who, tier) { return busy(who) || activeMs - lastEnd < GAP || queue.some(m => m.t <= (tier || 2)); },
    headlineDone() { lastEnd = activeMs; },   // the Spotlight and catch card call this when they leave
    cutFlash() { if (cfShowing) { flashBannerCut(); lastEnd = activeMs - GAP; } },
    waiting: () => queue.map(m => m.title),
    reset() { queue = []; lastSaid = {}; lastEnd = -1e9; flashBannerCut(); }
  };
})();
window.flashBanner = function(title, sub, kind, opts) { return MsgRouter.flash(title, sub, kind, opts); };

// Design system A6: holds. Errands, the Lounge and swarm events ask here before they start.
window.Pacing = {
  P: () => window.MSG_PACING || {},
  bossUp: () => typeof bills !== "undefined" && !!bills && bills.getChildren().some(b => b.active && b.isBoss),
  nearMilestone() { const P = this.P(); if (typeof currentAge === "undefined") return false;
    return (P.milestoneAges || []).some(m => Math.abs(currentAge - m) < (P.clearYears || 0)); },
  clearForErrand() { const P = this.P(); return !(P.holdErrandsForBoss && this.bossUp()) && !this.nearMilestone(); },
  clearForLounge() { const P = this.P(); return !(P.holdLoungeForBoss && this.bossUp()) && !this.nearMilestone(); },
  holdSwarm() { return !!(this.P().holdSwarmsForBoss && this.bossUp()); },
  // Flavor lines (tier 4): only after a stretch of quiet, never during a boss, dropped if late. Run clock, so menus don't count.
  flavor(badge, text, ms) {
    const P = this.P(), start = typeof runElapsedMs !== "undefined" ? runElapsedMs : 0;
    let quietSince = start;
    const iv = setInterval(() => {
      if (typeof runElapsedMs === "undefined" || (typeof gameOver !== "undefined" && gameOver) || runElapsedMs < start) return clearInterval(iv); // run ended or restarted
      const busy = (window._ltState && _ltState.current) || this.bossUp() || (window.MsgRouter && MsgRouter.busy());
      if (busy) quietSince = runElapsedMs;
      if (runElapsedMs - start > (P.flavorMaxWaitMs || 90000)) return clearInterval(iv);
      if (runElapsedMs - quietSince >= (P.flavorQuietMs || 20000)) { clearInterval(iv); window.showLowerThird("lore", badge, text, ms); }
    }, 500);
  }
};

// Title screen version line and the "what's new" bubble (Nov 3).
// The bubble shows the newest changelog entry's teaser (or its first highlight) once per version.
function seenVersion() { try { return localStorage.getItem("ms-seen-version") || ""; } catch (e) { return ""; } }
function markVersionSeen() { try { localStorage.setItem("ms-seen-version", (window.GAME_VERSION || {}).version || ""); } catch (e) {} }
function titleNewVisible() {
  if (window.titleNewOpen !== undefined) return !!window.titleNewOpen;
  // A brand-new player (no runs yet) has nothing to compare against, so they skip "What's new" and start
  // counting from this version (Fable review #10). The version chip still opens it on request.
  if (!(typeof meta !== "undefined" && meta && meta.runsPlayed > 0)) { if (!seenVersion()) markVersionSeen(); return false; }
  return seenVersion() !== ((window.GAME_VERSION || {}).version || "");
}
function titleVersionHtml(verInfo) {
  const V = window.GAME_VERSION || {}, latest = (V.changelog || [])[0] || {};
  const teaser = (latest.where ? latest.where + ": " : "") + (latest.teaser || (latest.highlights || [])[0] || ""); // where: 3D notes say so on the 2D title
  const open = titleNewVisible() && teaser;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  return `<div class="tp-ver">
      <button type="button" class="tp-ver-btn" id="title-ver-btn" aria-expanded="${open ? "true" : "false"}" aria-controls="tp-new-pop">You're playing <b>${esc(verInfo.displayVersion || V.displayVersion || "")}</b> <span class="tp-ver-new">✨ WHAT'S NEW</span></button>
    </div>`;
}

// "What's new" pop-up (Nov 3, Rami): same family as the poll pop-up. Corner card on wide screens,
// a pill that opens into a bottom sheet on phones. Shows once per version; the version chip reopens it.
// Its few extra styles are injected here so they arrive with the code even if the page's CSS is cached.
function titleNewPop() {
  const V = window.GAME_VERSION || {}, latest = (V.changelog || [])[0] || {};
  const teaser = (latest.where ? latest.where + ": " : "") + (latest.teaser || (latest.highlights || [])[0] || ""); // where: 3D notes say so on the 2D title
  if (!teaser || !titleNewVisible()) return "";
  if (!document.getElementById("tp-new-css")) {
    const css = document.createElement("style"); css.id = "tp-new-css";
    css.textContent = `
      .tp-new-pop { border-color: var(--ms-teal, #3E7775) !important; }
      .tp-new-pop { animation-delay: .35s !important; }
      .tp-new-pop.shown:not(.open) { animation: none !important; }
      .tp-new-pop.shown.open { animation-delay: 0s !important; animation-duration: .25s !important; }
      .tp-new-pop .tp-new-head { font: 11px Silkscreen, monospace; letter-spacing: .06em; color: #171C35; background: #F2D7A1; display: inline-block; padding: 3px 8px; border-radius: 3px; margin: 0 26px 8px 0; }
      .tp-new-pop .tp-new-body { font: 600 14px/1.4 "Atkinson Hyperlegible", system-ui, sans-serif; color: #FFF0CF; margin: 0 0 10px; }
      .tp-new-pop .tp-new-all { font: 12px Silkscreen, monospace; background: transparent; color: #83A89A; border: 2px solid #3E7775; border-radius: 4px; padding: 6px 10px; min-height: 36px; cursor: pointer; }
      .tp-new-pop .tp-new-all:hover { border-color: #F2D7A1; color: #F2D7A1; }
      @media (orientation: portrait), (max-width: 760px) { .tp-new-pop:not(.open) { background: #3E7775 !important; } .tp-new-pop:not(.open) .tp-poll-pill { color: #FFF0CF !important; } }
      #ui-layer .tp-ver-btn { font-family: Silkscreen, monospace; font-size: 12px; letter-spacing: .04em; color: #F2D7A1; background: rgba(23,28,53,0.88); border: 2px solid #3E7775; border-radius: 4px; padding: 6px 10px; min-height: 36px; cursor: pointer; }
      #ui-layer .tp-ver-btn b { color: #EF9347; }
      #ui-layer .tp-ver-btn .tp-ver-new { color: #83A89A; margin-left: 4px; }`;
    document.head.appendChild(css);
  }
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  // It used to wait 1.2 s before sliding in, and every title redraw (like tapping the version chip) restarted that wait.
  // Now: a short wait the first time, and no replay after that (Rami, Nov 3: "very slow to pop up").
  const popAnim = window._newPopShown ? " shown" : "";
  window._newPopShown = true;
  return `<aside class="tp-poll-pop tp-new-pop${window.titleNewOpen === true ? " open" : ""}${popAnim}" id="tp-new-pop" aria-label="What's new">
    <button type="button" class="tp-poll-x" id="tp-new-x" aria-label="Close what's new">×</button>
    <button type="button" class="tp-poll-pill">✨ New in ${esc(V.displayVersion || "")}</button>
    <div class="tp-new-head">NEW IN ${esc(V.displayVersion || "")}</div>
    <p class="tp-new-body">${esc(teaser)}</p>
    <button type="button" class="tp-new-all" id="tp-new-all">SEE ALL CHANGES</button>
  </aside>`;
}

const ltFlashAt = {};
window.showLowerThird = function(kind, badge, text, ms = 4500, short, _waited, _waited_alert) {
  // While a Spotlight card is up, ordinary messages wait their turn instead of stacking under it (Nov 3, Rami:
  // "the cards still show up in pairs"). Alerts wait too now (Fable review: four messages stacked at 65);
  // only LOW HP goes out right away, because it can save the run. Gives up after ~15 s.
  if (badge !== "LOW HP" && badge !== "SECOND OPINION" && window.Spotlight && Spotlight.isShowing && Spotlight.isShowing() && (_waited || 0) < 15000) {
    setTimeout(() => window.showLowerThird(kind, badge, text, ms, short, (_waited || 0) + 500, _waited_alert), 500);
    return;
  }
  // Nov 9 (Rami's late-game screenshots: DESK SALAD over the middle of the screen the whole time): the big
  // center banner shows a reward at most once a minute. The lower third still says it every time.
  const flashKey = kind + ":" + badge, tNow = performance.now();
  // Nov 10 (audit round 2): an alert says its piece ONCE, in the headline under the HUD, title plus sentence.
  // It only falls back to the ticker if the headline can't take it (said a moment ago, or it waited too long).
  if (kind === "alert" && !_waited_alert && window.MsgRouter) {
    const line = text && text.length <= 80 ? text : (short || text);   // the full sentence when it fits
    const r = MsgRouter.flash(badge, line, "alert", { onDrop: () => window.showLowerThird(kind, badge, text, ms, short, _waited, true) });
    if (r === "shown" || r === "queued") return;
  }
  if (kind === "reward" && window.flashBanner && tNow - (ltFlashAt[flashKey] || -1e9) >= 60000) { ltFlashAt[flashKey] = tNow; window.flashBanner(badge, short, kind); }
  const msg = { kind, badge, text, ms, p: LT_PRIORITY[kind] ?? 1 };
  const cur = ltState.current;
  if (!cur) return ltShowNow(msg);
  if (msg.p > cur.p && kind === "alert") {          // only danger takes over (design system A6: no cutting in); the rest wait in line...
    if (cur.p >= 2 && !cur.requeued) {                // ...and put the interrupted message back in line (Nov 2: promotions got lost)
      ltState.queue.unshift(Object.assign({}, cur, { requeued: true, ms: Math.max(2500, ltState.remaining) }));
      ltState.queue.sort((a, b) => b.p - a.p);
      if (ltState.queue.length > 5) ltState.queue.length = 5;
    }
    return ltShowNow(msg);
  }
  if (msg.p <= 1) return;                              // rewards and lore: skip if busy
  ltState.queue.push(msg);
  ltState.queue.sort((a, b) => b.p - a.p);
  if (ltState.queue.length > 5) ltState.queue.length = 5; // room for a promotion + its LIFE line during busy moments
};

// First-time tips: shown once ever, remembered in this browser.
let tipsSeen = {};
try { tipsSeen = JSON.parse(localStorage.getItem("ms-tips-seen-v1") || "{}"); } catch (e) {}
// Game Tips switch (Pause menu): experienced players can turn first-time tips off.
// Alerts, chapter cards and rewards still show; only the TIP messages are affected.
window.tipsEnabled = function() {
  return !(typeof meta !== "undefined" && meta && meta.tipsOff);
};
window.setTipsEnabled = function(on) {
  if (typeof meta === "undefined" || !meta) return;
  meta.tipsOff = !on;
  if (typeof saveMeta === "function") saveMeta(meta);
};

window.firstTimeTip = function(key) {
  const t = window.TIPS && window.TIPS[key];
  if (!t || tipsSeen[key] || !window.tipsEnabled()) return;
  tipsSeen[key] = true;
  try { localStorage.setItem("ms-tips-seen-v1", JSON.stringify(tipsSeen)); } catch (e) {}
  if (t.skipWhileTeaching && window.teach && window.teach.on) return; // the teaching runs already said it another way (Nov 7)
  const touch = window.matchMedia && matchMedia("(pointer: coarse)").matches; // phones get the "how to move" version (Fable review)
  window.showLowerThird("tip", t.badge || "TIP", (touch && t.touchText) || t.text, 5000);
};
window.resetTips = function() {
  tipsSeen = {};
  try { localStorage.removeItem("ms-tips-seen-v1"); } catch (e) {}
};

// Older code still calls pushContextEvent(badge, text, help, mood, ms). Route it into the lower third.
window.pushContextEvent = function(badge, story, help, mood = "normal", durationMs = 4200) {
  const kind = mood === "urgent" ? "alert" : mood === "win" ? "win" : mood === "chapter" ? "chapter" : "reward";
  window.showLowerThird(kind, badge, String(story).replace(/^"|"$/g, ""), durationMs);
};

window.syncUITheme = function() {
  const root = document.getElementById("ui-layer");
  if (!root) return;
  const idx = window.viewModeIdx || 0;
  root.dataset.theme = String(idx);
  const dept = document.getElementById("hud-dept");
  const ver = getVersionInfo();
  if (dept) dept.textContent = `${THEME_LABELS[idx] || THEME_LABELS[0]} // ${ver.displayVersion}`;
  root.querySelectorAll(".style-opt").forEach(btn => {
    btn.classList.toggle("active", Number(btn.dataset.idx) === idx);
  });
};

