// Pause, Settings and Controls windows, moved out of src/ui.js (Dec 25) with no changes to how they work.
// Loaded just before ui.js. Everything here runs when a window opens, and shares ui.js's globals (uiScene, menuNav...).

// Render & show/hide the PAUSE & OPTIONS Modal (`Space` / `P` / `Esc` / `Start` / `⏸ PAUSE`)
function setPauseModalVisible(vis) {
  const el = document.getElementById("pause-modal");
  if (!el) return;
  el.classList.toggle("hidden", !vis);
  if (vis) {
    renderPauseModal(uiScene);
  }
}

// "Right now": everything temporarily changing the run, readable at your own pace while paused.
// (Playtest: the mid-run notices go by too fast to read.)
function activeEffectsHtml() {
  if (typeof runElapsedMs === "undefined") return "";
  const t = runElapsedMs, left = until => `${Math.max(1, Math.ceil((until - t) / 1000))}s left`;
  const rows = [];
  // Age 50+ "life happens" modifiers (Ghost Hour, Rent Hike...) with their plain-English line (Nov 6, Kevin asked)
  const md = window.Modifiers && Modifiers.active && Modifiers.active();
  if (md) {
    const yrs = Modifiers.endsAtAge && typeof currentAge !== "undefined" ? Math.max(0.1, Modifiers.endsAtAge() - currentAge) : 0;
    const name = md.title.toLowerCase().replace(/(^|[\s-])\S/g, c => c.toUpperCase()).replace(/\b(Am|Pm)\b/g, m => m.toUpperCase());
    rows.push([md.kind === "reward" ? "🎁" : "⚠️", name, md.sub, yrs ? `${yrs.toFixed(1)} yrs left` : "for now"]);
  }
  if (typeof dyn !== "undefined" && dyn.comfortUntil > t) rows.push(["😤", "Comfort Zone Tax", "More enemies, because you got comfortable", left(dyn.comfortUntil)]);
  if (typeof dyn !== "undefined" && dyn.mercyUntil > t) rows.push(["🫶", "Breather", "Fewer enemies while your HP is low", left(dyn.mercyUntil)]);
  if (typeof buffs !== "undefined" && buffs.speedUntil > t) rows.push(["🥤", "Faster feet", `${Math.round((buffs.speedMult - 1) * 100)}% faster`, left(buffs.speedUntil)]);
  if (typeof buffs !== "undefined" && buffs.drinkShieldUntil > t) rows.push(["🛡️", "Too wired to hit", "Shielded while you keep moving", left(buffs.drinkShieldUntil)]);
  if (typeof buffs !== "undefined" && buffs.xpUntil > t) rows.push(["🍰", "Office party", `${Math.round((buffs.xpMult - 1) * 100)}% more XP`, left(buffs.xpUntil)]);
  if (typeof shield !== "undefined" && shield.hits > 0 && shield.until > t) rows.push(["🛡️", "Intern shield", `blocks ${shield.hits} more hit${shield.hits === 1 ? "" : "s"}`, left(shield.until)]);
  if (typeof buffs !== "undefined" && buffs.damageUntil > t) rows.push(["💪", "Extra damage", `${Math.round((buffs.damageMult - 1) * 100)}% more damage`, left(buffs.damageUntil)]);
  if (typeof slowUntil !== "undefined" && slowUntil > t) rows.push(["🍩", "Sugar crash", "You're slower for a bit", left(slowUntil)]);
  const nm = window.NearMiss && window.NearMiss.hud();
  if (nm && nm.tier >= 0) rows.push(["⚡", "Close Call streak", nm.text, "dodge to keep it"]);
  const tb = typeof runTaxBracket !== "undefined" ? runTaxBracket : 0;
  if (window.isSprintRun && window.isSprintRun()) rows.push(["⚡", "Sprint", "Years pass 2x faster, everyone moves faster, +25% coins", "all run"]);
  if (tb > 0) rows.push(["📈", `Tax Bracket ${tb}`, ((window.TAX_BRACKET && TAX_BRACKET.labels && TAX_BRACKET.labels[tb]) || "") + ": tougher enemies, bigger rewards", "all run"]);
  const body = rows.length
    ? rows.map(([i, name, what, time]) => `<li><span class="ae-ico">${i}</span><span class="ae-txt"><b>${name}</b> ${what}</span><span class="ae-time">${time}</span></li>`).join("")
    : `<li class="ae-none">Nothing special. Just regular midlife.</li>`;
  return `<div class="active-effects"><div class="ae-head">RIGHT NOW</div><ul>${body}</ul></div>`;
}

// A little 10-block volume meter, e.g. ■■■■■■■□□□ 70%
// The selected hero, idling on the pause screen (breathing, then a fidget): row 5 of the 8x5 hero sheet.
// On Break portraits (ChatGPT, Nov 3): 96x112 cells. Row 0 breathes (6 frames), row 1 is the hero's
// signature break, row 2 is a stretch. We breathe a few times, then play one of the other two, and repeat.
// Full file names (without .png). Ben uses his v3 art (Nov 3).
const BREAK_SHEETS = { officeWorker: "office-worker-on-break-v1", photographer: "soccer-dad-on-break-v1", gradStudent: "grad-student-on-break-v1", coldWarCowboy: "cold-war-cowboy-on-break-v3" };
function pauseHeroHtml() {
  const id = meta && meta.selectedChar, slug = BREAK_SHEETS[id];
  if (slug) {
    setTimeout(startBreakPortraits, 0);
    return `<canvas class="pause-hero break-portrait" width="96" height="112" data-sheet="assets/characters/portraits/${slug}.png" aria-hidden="true"></canvas>`;
  }
  try { // older fallback: the walk sheet's idle row
    const sc = window.game && game.scene.scenes[0], key = "walk2_" + id;
    window._heroSheetUrls = window._heroSheetUrls || {};
    if (!window._heroSheetUrls[id] && sc && sc.textures.exists(key)) window._heroSheetUrls[id] = sc.textures.get(key).getSourceImage().toDataURL("image/png");
    const url = window._heroSheetUrls[id];
    return url ? `<div class="pause-hero" style="background-image:url(${url})" aria-hidden="true"></div>` : "";
  } catch (e) { return ""; }
}
function startBreakPortraits() {
  document.querySelectorAll("canvas.break-portrait:not([data-on])").forEach(cv => {
    cv.dataset.on = "1";
    const img = new Image(), ctx = cv.getContext("2d");
    const still = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    const ROWS = [{ n: 6, ms: 220 }, { n: 8, ms: 140 }, { n: 8, ms: 150 }];
    let queue = [], next = 1;
    const plan = () => { queue = []; for (let b = 0; b < 3; b++) for (let f = 0; f < 6; f++) queue.push([0, f]);
      for (let f = 0; f < ROWS[next].n; f++) queue.push([next, f]); next = next === 1 ? 2 : 1; };
    const draw = (r, f) => { ctx.clearRect(0, 0, 96, 112); ctx.imageSmoothingEnabled = false; ctx.drawImage(img, f * 96, r * 112, 96, 112, 0, 0, 96, 112); };
    const tick = () => {
      if (!cv.isConnected) return;
      if (!queue.length) plan();
      const [r, f] = queue.shift(); draw(r, f);
      setTimeout(tick, ROWS[r].ms);
    };
    img.onload = () => { if (still) draw(0, 0); else tick(); };
    img.src = cv.dataset.sheet;
  });
}

function renderPauseModal(scene, keepRowIdx) {
  const modal = document.getElementById("pause-modal");
  if (!modal) return;
  const vIdx = window.viewModeIdx || 0;
  const muted = isMuted();
  const voiced = typeof isVoiceEnabled === "function" ? isVoiceEnabled() : true;
  const verInfo = getVersionInfo();

  // Tiles layout (Nov 3): actions first, then This shift / Your loadout / Settings.
  const maxHp = stats ? stats.maxHp : 12, hpNow = Math.max(0, hp);
  const hpPct = Math.round(Math.min(1, hpNow / maxHp) * 100), xpPct = xpNeeded ? Math.round(Math.min(1, xp / xpNeeded) * 100) : 0;
  const mins = Math.floor((runElapsedMs || 0) / 60000), secs = Math.floor(((runElapsedMs || 0) % 60000) / 1000);
  const ranks = (stats && stats.perkRanks) || {};
  const loadout = Object.keys(ranks).map(id => {
    const u = (window.UPGRADES || []).find(x => x.id === id);
    if (!u || u.isConsumable) return "";
    const info = (typeof UPGRADE_META !== "undefined" && UPGRADE_META[u.name]) || { icon: "⭐" };
    const icon = window.pixelIcon ? pixelIcon("card", u.name, info.icon, 32) : info.icon;
    const max = u.maxRank && u.maxRank < 50 ? u.maxRank : 0;
    const evo = u.isEvolution || info.rarity === "evo";
    return `<li class="${evo ? "evo" : ""}"><span class="pl-ic">${icon}</span><span class="pl-nm">${u.name.replace(/^Unlock: /, "")}</span><span class="pl-rk">${evo ? "EVO" : max ? `${ranks[id]}/${max}` : `×${ranks[id]}`}</span></li>`;
  }).join("");
  modal.innerHTML = `
    <div class="modal-card pause-box pause-tiles">
      <div class="modal-kicker">SAVED · ${verInfo.displayVersion}</div>
      <h2 class="modal-title">ON BREAK</h2>
      <p class="modal-sub">The swarm will wait. It always does.</p>
      <div class="pause-actions ms-pause-actions">
        <button class="ms-btn primary pa-resume" id="pause-resume-btn"><span class="ms-btn-label">RESUME</span><span class="ms-btn-sub">Back to work</span></button>
        <button class="ms-btn secondary" id="pause-settings-btn"><span class="ms-btn-label">SETTINGS</span><span class="ms-btn-sub">Sound, tips, controls</span></button>
        <button class="ms-btn secondary" id="pause-savequit-btn"><span class="ms-btn-label">SAVE &amp; EXIT</span><span class="ms-btn-sub">Pick it up later</span></button>
        <button class="ms-btn secondary" id="pause-restart-btn"><span class="ms-btn-label">START OVER</span><span class="ms-btn-sub">Back to age ${typeof modeStartAge === "function" ? modeStartAge() : 40}</span></button>
      </div>
      <div class="pause-grid ${pauseHeroHtml() ? "with-hero" : ""}">
        ${pauseHeroHtml() ? `<section class="pause-tile pt-hero">
          <div class="pt-tag">ON BREAK</div>
          ${pauseHeroHtml()}
          <div><div class="pt-hero-name">${(CHARACTERS.find(c => c.id === meta.selectedChar) || CHARACTERS[0]).name}</div>
          <div class="pt-hero-note">Stretching. Checking the 401(k). Not checking email.</div></div>
        </section>` : ""}
        <section class="pause-tile pt-shift">
          <div class="pt-tag">THIS SHIFT</div>
          <div class="pt-big"><b>${currentAge.toFixed(1)}</b><span>years old · level ${level}</span></div>
          <div class="pt-bar-row"><span>Health</span><div class="ms-bar hp${hpPct <= 35 ? " low" : ""}"><div class="ms-fill" style="width:${hpPct}%"></div></div><b>${hpNow}/${maxHp}</b></div>
          <div class="pt-bar-row"><span>Next level</span><div class="ms-bar"><div class="ms-fill" style="width:${xpPct}%"></div></div><b>${xpPct}%</b></div>
          <div class="pt-stats">
            <div><b>${mins}:${String(secs).padStart(2, "0")}</b><span>on the clock</span></div>
            <div><b>${(typeof runKills !== "undefined" ? runKills : 0).toLocaleString("en-US")}</b><span>paid off</span></div>
            <div><b>${typeof runCoins !== "undefined" ? runCoins : 0}k</b><span>401(k) this run</span></div>
            <div><b>${meta ? meta.coins : 0}k</b><span>banked</span></div>
          </div>
          ${activeEffectsHtml()}
        </section>
        <section class="pause-tile pt-loadout">
          <div class="pt-tag">YOUR LOADOUT</div>
          ${loadout ? `<ul class="pause-loadout">${loadout}</ul>` : `<p class="pt-empty">Just you and your coffee so far. Level up to pick perks.</p>`}
        </section>
      </div>
      <div class="ms-legend"><span><kbd>Esc</kbd><kbd>B</kbd><kbd>Start</kbd>Resume</span></div>
    </div>
  `;

  bindNavItem(document.getElementById("pause-resume-btn"), 0, () => {
    sfx("pick");
    togglePause(scene);
  }, keepRowIdx === undefined || keepRowIdx === 0);

  bindNavItem(document.getElementById("pause-settings-btn"), 0, () => { sfx("pick"); openSettingsModal(scene); }, keepRowIdx === 1); // B2

  bindNavItem(document.getElementById("pause-savequit-btn"), 0, () => {
    sfx("pick");
    if (window.persistActiveRun) window.persistActiveRun();
    setPauseModalVisible(false);
    paused = false;
    titleSeen = false;
    scene.scene.restart();
  }, false);

  bindNavItem(document.getElementById("pause-restart-btn"), 0, () => {
    sfx("pick");
    clearRunState();
    setPauseModalVisible(false);
    paused = false;
    scene.scene.restart();
  }, false);

  window.menuNav.refresh();
}

// ============================================================================
// INPUT & CONTROLS CONFIGURATION MODAL (Keyboard, Mouse, Touch, Controller)
// ============================================================================
const MOUSE_MOVE_MODES = [
  { id: "holdFollow",   label: "Hold click to steer" },
  { id: "cursorFollow", label: "Follow the cursor" },
  { id: "clickDrag",    label: "Drag like a stick" },
  { id: "off",          label: "Menus only" }
];

const MOUSE_RCLICK_MODES = [
  { id: "pause", label: "Pause" },
  { id: "move",  label: "Hold to move" },
  { id: "view",  label: "Switch view" }
];

const TOUCH_MODES = [
  { id: "floating",    label: "Floating stick" },
  { id: "fixedLeft",   label: "Fixed, bottom left" },
  { id: "fixedRight",  label: "Fixed, bottom right" },
  { id: "directTouch", label: "Touch and hold" }
];

const TOUCH_SENS_MODES = [
  { id: "normal", label: "Normal" },
  { id: "high",   label: "Quick" },
  { id: "low",    label: "Relaxed" }
];

const PAD_DEADZONE_MODES = [
  { val: 0.22, label: "Standard" },
  { val: 0.15, label: "Sensitive" },
  { val: 0.35, label: "Stops stick drift" }
];

// ============================================================================
// SETTINGS (design system B2, Nov 10): one sheet with Sound, Game and Controls, opened from Pause and from the title.
// ============================================================================
function openSettingsModal(scene) {
  window.settingsModalOpen = true;
  const m = document.getElementById("settings-modal"); if (!m) return;
  m.classList.remove("hidden");
  renderSettingsModal(scene || uiScene);
}
function closeSettingsModal(scene) {
  window.settingsModalOpen = false;
  const m = document.getElementById("settings-modal"); if (m) { m.classList.add("hidden"); m.innerHTML = ""; }
  const sc = scene || uiScene;
  if (titleOpen) renderTitleModal(sc, "#title-controls-btn");
  else if (paused) renderPauseModal(sc, 1);
  else window.menuNav.refresh();
}
function renderSettingsModal(scene, keepId) {
  const m = document.getElementById("settings-modal"); if (!m) return;
  const muted = isMuted(), voiced = typeof isVoiceEnabled === "function" ? isVoiceEnabled() : true;
  const meter = v => `<span class="ms-meter" aria-hidden="true">${Array.from({ length: 10 }, (_, i) => `<i class="${i < Math.round(v * 10) ? "on" : ""}"></i>`).join("")}</span>`;
  const row = (id, title, sub, val, cls, cycle) => `<button type="button" class="ms-row" id="${id}"${cycle ? ' data-opt-cycle="1"' : ""}>
      <span><span class="ms-row-title">${title}</span>${sub ? `<span class="ms-row-sub">${sub}</span>` : ""}</span><span class="ms-row-val ${cls || ""}">${val}</span></button>`;
  const pct = v => Math.round(v * 100) + "%";
  const session = typeof hasAudioSession === "function" && hasAudioSession();
  // Camera (Nov 11): only shown where the two choices differ (a 1080p monitor, mostly)
  const camChoice = (() => { try { const c = window.viewZoomChoices(scene.scale.width, scene.scale.height); return c.close !== c.wide; } catch (e) { return false; } })();
  m.innerHTML = `
    <div class="modal-card ms-sheet settings-sheet" role="dialog" aria-label="Settings">
      <div class="ms-sheet-strip">HR · RE: <b>Settings</b></div>
      <h2 class="ms-sheet-title">SETTINGS</h2>
      <p class="ms-sheet-help">Saved on this device.</p>
      <div class="ms-section-head">Sound</div>
      <div class="ms-rows">
        ${row("set-sound", "Sound", "Everything at once", muted ? "OFF" : "ON", muted ? "off" : "on", true)}
        ${row("set-music", "Music", "◀ ▶ to change", pct(getVolume("music")) + meter(getVolume("music")), "", true)}
        ${row("set-sfx", "Effects", "◀ ▶ to change", pct(getVolume("sfx")) + meter(getVolume("sfx")), "", true)}
        ${row("set-style", "Sound style", "How the game's noises sound", typeof getSoundStyle === "function" && getSoundStyle() === "classic" ? "CLASSIC BEEPS" : "STUDIO", "", true)}
        ${session ? row("set-mix", "Your music", "Keep a podcast or playlist going", getAudioMix() === "mix" ? "KEEP PLAYING" : "GAME ONLY", "", true) : ""}
        ${row("set-voice", "Dad Joke voice", "Read the jokes out loud", voiced ? "SPOKEN" : "TEXT ONLY", "", true)}
      </div>
      <div class="ms-section-head">Game</div>
      <div class="ms-rows">
        ${row("set-tips", "Game tips", "First-time hints during a run", window.tipsEnabled() ? "ON" : "OFF", window.tipsEnabled() ? "on" : "off", true)}
        ${row("set-flash", "Reduce flashing", "No screen flashes, softer hits and shakes", window.reduceFlashing() ? "ON" : "OFF", window.reduceFlashing() ? "on" : "off", true)}
        ${camChoice ? row("set-camera", "Camera", meta.cameraWide ? "See more of the floor" : "Bigger art, less floor", meta.cameraWide ? "WIDE" : "CLOSE", "", true) : ""}
      </div>
      <div class="ms-section-head">Controls</div>
      <div class="ms-rows">
        ${row("set-controls", "Controls", "Keyboard, touch and controller", "›", "")}
      </div>
      <div class="ms-sheet-actions"><div class="ms-left"></div>
        <button type="button" class="ms-btn primary" id="set-done"><span class="ms-btn-label">DONE</span></button></div>
      <div class="ms-legend"><span><kbd>◀</kbd><kbd>▶</kbd>Change</span><span><kbd>Esc</kbd><kbd>B</kbd>Back</span></div>
    </div>`;
  const again = id => renderSettingsModal(scene, id);
  const bind = (id, rowN, fn) => { const el = document.getElementById(id); if (el) bindNavItem(el, rowN, () => fn(el), keepId ? keepId === id : rowN === 0); };
  bind("set-sound", 0, () => { toggleMute(); if (typeof syncMuteButtons === "function") syncMuteButtons(); sfx("pick"); again("set-sound"); });
  [["set-music", "music", 1], ["set-sfx", "sfx", 2]].forEach(([id, which, n]) => bind(id, n, el => {
    const dir = el.dataset.dirHint, cur = getVolume(which);
    let v = Math.round((dir === "left" ? cur - 0.1 : cur + 0.1) * 10) / 10;
    if (!dir && cur >= 0.999) v = 0; // a tap past full wraps to off
    setVolume(which, Math.max(0, Math.min(1, v)));
    if (which === "sfx") sfx("billPaid", 0); else sfx("pick");
    again(id);
  }));
  bind("set-style", 3, () => { toggleSoundStyle(); sfx("billPaid", 0); again("set-style"); });
  bind("set-mix", 4, () => { toggleAudioMix(); sfx("pick"); again("set-mix"); });
  bind("set-voice", 5, () => { if (typeof toggleVoice === "function") toggleVoice(); sfx("pick"); again("set-voice"); });
  bind("set-tips", 6, () => { window.setTipsEnabled(!window.tipsEnabled()); sfx("pick"); again("set-tips"); });
  bind("set-flash", 7, () => { window.setReduceFlashing(!window.reduceFlashing()); sfx("pick"); again("set-flash"); });
  bind("set-camera", 8, () => { meta.cameraWide = !meta.cameraWide; saveMeta(meta); if (window.refitCamera) window.refitCamera(); sfx("pick"); again("set-camera"); });
  bind("set-controls", 9, () => { sfx("pick"); openControlsModal(scene); });
  bind("set-done", 10, () => { sfx("pick"); closeSettingsModal(scene); });
  window.menuNav.refresh();
}
window.openSettingsModal = openSettingsModal; window.closeSettingsModal = closeSettingsModal;

function openControlsModal(scene) {
  window.rebindState = null;
  window.controlsModalOpen = true;
  const modal = document.getElementById("controls-modal");
  if (!modal) return;
  modal.classList.remove("hidden");
  renderControlsModal(scene || uiScene);
}

function closeControlsModal(scene) {
  window.rebindState = null;
  window.controlsModalOpen = false;
  const modal = document.getElementById("controls-modal");
  if (modal) modal.classList.add("hidden");
  syncControlHUDHints();
  const sc = scene || uiScene;
  if (window.settingsModalOpen) {
    renderSettingsModal(sc, "set-controls");   // B2: Controls lives inside Settings now
  } else if (titleOpen) {
    renderTitleModal(sc, "#title-controls-btn");
  } else if (paused) {
    renderPauseModal(sc, 1);
  } else {
    window.menuNav.refresh();
  }
}

function renderControlsModal(scene, keepSelector) {
  const modal = document.getElementById("controls-modal");
  if (!modal) return;
  if (meta && !meta.controls) {
    meta.controls = Object.assign({}, window.DEFAULT_CONTROLS);
  }
  const c = getControlsConfig();
  const fmtKey = window.formatKeyCode || (k => k);
  const fmtPad = window.formatPadButton || (b => `Button ${b}`);
  const reb = window.rebindState;

  const keyBtnLabel = (field, fallback) => {
    if (reb && reb.type === "key" && reb.field === field) {
      return "Press a key now";
    }
    return fmtKey(c[field] || fallback);
  };

  const padBtnLabel = (field, fallback) => {
    if (reb && reb.type === "pad" && reb.field === field) {
      return "Press a button now";
    }
    return `◀ ${fmtPad(c[field] !== undefined ? c[field] : fallback)} ▶`;
  };

  const mMode = MOUSE_MOVE_MODES.find(m => m.id === c.mouseMoveMode) || MOUSE_MOVE_MODES[0];
  const rMode = MOUSE_RCLICK_MODES.find(m => m.id === c.mouseRightClick) || MOUSE_RCLICK_MODES[0];
  const tMode = TOUCH_MODES.find(m => m.id === c.touchMode) || TOUCH_MODES[0];
  const tSens = TOUCH_SENS_MODES.find(m => m.id === c.touchSensitivity) || TOUCH_SENS_MODES[0];
  const pDead = PAD_DEADZONE_MODES.find(m => Math.abs(m.val - Number(c.padDeadzone || 0.22)) < 0.03) || PAD_DEADZONE_MODES[0];

  modal.innerHTML = `
    <div class="modal-card controls-box">
      <div class="ms-sheet-strip">IT · RE: <b>Your controls</b></div>
      <h2 class="modal-title">CONTROLS</h2>
      <p class="modal-sub ctrl-help">Pick a row, then press the new key or button. Changes save on this device.</p>
      <div class="device-status-bar">
        <span class="device-pill ready">KEYBOARD</span>
        <span class="device-pill ready">MOUSE</span>
        <span class="device-pill ready">TOUCH</span>
        <span class="device-pill ${gamepadConnectedFlag ? "ready" : ""}">${gamepadConnectedFlag ? "CONTROLLER" : "NO CONTROLLER YET"}</span>
      </div>

      <div class="controls-grid">
        <!-- SECTION 1: KEYBOARD MAPPING -->
        <div class="ctrl-section">
          <div class="ctrl-sec-title">KEYBOARD</div>
          <div class="ctrl-rows">
            <button class="ctrl-btn ${reb && reb.field === "keyUp" ? "listening" : ""}" id="ctrl-keyUp">
              <span>Move up</span><span class="ctrl-val">${keyBtnLabel("keyUp", "KeyW")}</span>
            </button>
            <button class="ctrl-btn ${reb && reb.field === "keyDown" ? "listening" : ""}" id="ctrl-keyDown">
              <span>Move down</span><span class="ctrl-val">${keyBtnLabel("keyDown", "KeyS")}</span>
            </button>
            <button class="ctrl-btn ${reb && reb.field === "keyLeft" ? "listening" : ""}" id="ctrl-keyLeft">
              <span>Move left</span><span class="ctrl-val">${keyBtnLabel("keyLeft", "KeyA")}</span>
            </button>
            <button class="ctrl-btn ${reb && reb.field === "keyRight" ? "listening" : ""}" id="ctrl-keyRight">
              <span>Move right</span><span class="ctrl-val">${keyBtnLabel("keyRight", "KeyD")}</span>
            </button>
            <button class="ctrl-btn" id="ctrl-arrowMove" data-opt-cycle="1">
              <span>Arrow keys move too</span><span class="ctrl-val">◀ ${c.arrowMove !== false ? "ON" : "OFF"} ▶</span>
            </button>
            <button class="ctrl-btn ${reb && reb.field === "keyPause" ? "listening" : ""}" id="ctrl-keyPause">
              <span>Pause</span><span class="ctrl-val">${keyBtnLabel("keyPause", "Space")}</span>
            </button>
            <button class="ctrl-btn ${reb && reb.field === "keyView" ? "listening" : ""}" id="ctrl-keyView">
              <span>${window.ENABLE_3D_VIEWS ? "Switch View (2D/3D)" : "Screenshot"}</span><span class="ctrl-val">${keyBtnLabel("keyView", "KeyV")}</span>
            </button>
            <button class="ctrl-btn ${reb && reb.field === "keyMute" ? "listening" : ""}" id="ctrl-keyMute">
              <span>Mute</span><span class="ctrl-val">${keyBtnLabel("keyMute", "KeyM")}</span>
            </button>
          </div>
        </div>

        <!-- SECTION 2: GAME CONTROLLER + MOUSE + TOUCH -->
        <div style="display:flex;flex-direction:column;gap:10px;">
          <div class="ctrl-section">
            <div class="ctrl-sec-title">CONTROLLER</div>
            <div class="ctrl-rows">
              <button class="ctrl-btn ${reb && reb.field === "padConfirmBtn" ? "listening" : ""}" id="ctrl-padConfirmBtn" data-opt-cycle="1">
                <span>Confirm</span><span class="ctrl-val">${padBtnLabel("padConfirmBtn", 0)}</span>
              </button>
              <button class="ctrl-btn ${reb && reb.field === "padPauseBtn" ? "listening" : ""}" id="ctrl-padPauseBtn" data-opt-cycle="1">
                <span>Pause</span><span class="ctrl-val">${padBtnLabel("padPauseBtn", 9)}</span>
              </button>
              <button class="ctrl-btn ${reb && reb.field === "padViewBtn" ? "listening" : ""}" id="ctrl-padViewBtn" data-opt-cycle="1">
                <span>${window.ENABLE_3D_VIEWS ? "Switch 2D/3D View" : "Screenshot"}</span><span class="ctrl-val">${padBtnLabel("padViewBtn", 3)}</span>
              </button><!-- 3D is parked, so its bindings stay hidden (Fable review) -->
              <button class="ctrl-btn ${reb && reb.field === "padMuteBtn" ? "listening" : ""}" id="ctrl-padMuteBtn" data-opt-cycle="1">
                <span>Mute</span><span class="ctrl-val">${padBtnLabel("padMuteBtn", 2)}</span>
              </button>
              <button class="ctrl-btn" id="ctrl-padDeadzone" data-opt-cycle="1">
                <span>Stick dead zone</span><span class="ctrl-val">◀ ${pDead.label} ▶</span>
              </button>
            </div>
          </div>

          <div class="ctrl-section">
            <div class="ctrl-sec-title" id="ctrl-touch-title">MOUSE AND TOUCH</div>
            <div class="ctrl-rows">
              <button class="ctrl-btn" id="ctrl-mouseMoveMode" data-opt-cycle="1">
                <span>Mouse movement</span><span class="ctrl-val">◀ ${mMode.label} ▶</span>
              </button>
              <button class="ctrl-btn" id="ctrl-mouseRightClick" data-opt-cycle="1">
                <span>Right-click</span><span class="ctrl-val">◀ ${rMode.label} ▶</span>
              </button>
${window.ENABLE_3D_VIEWS ? `
              <button class="ctrl-btn" id="ctrl-mouseWheelView" data-opt-cycle="1">
                <span>Mouse Wheel View</span><span class="ctrl-val">◀ ${c.mouseWheelView !== false ? "ON (Cycles 2D/3D)" : "OFF"} ▶</span>
              </button>
` : ""}<!-- 3D is parked, so its bindings stay hidden (Fable review) -->
              <button class="ctrl-btn" id="ctrl-touchMode" data-opt-cycle="1">
                <span>Touch stick</span><span class="ctrl-val">◀ ${tMode.label} ▶</span>
              </button>
              <button class="ctrl-btn" id="ctrl-touchSensitivity" data-opt-cycle="1">
                <span>Touch sensitivity</span><span class="ctrl-val">◀ ${tSens.label} ▶</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <div class="controls-actions">
        <button class="cta-btn" id="ctrl-done-btn">DONE</button>
        <button class="cta-btn secondary-btn" id="ctrl-reset-btn">RESET ALL</button>
      </div>
      <div class="nav-hint-bar">
        <span><b>Arrows / D-pad</b> move</span>
        <span><b>Enter / A</b> change</span>
        <span><b>Esc / B</b> done</span>
      </div>
    </div>
  `;

  const bindKeyRebind = (field, rowIdx) => {
    const el = document.getElementById(`ctrl-${field}`);
    bindNavItem(el, rowIdx, () => {
      sfx("pick");
      if (window.rebindState && window.rebindState.field === field) {
        window.rebindState = null;
      } else {
        window.rebindState = { type: "key", field, selector: `#ctrl-${field}` };
      }
      renderControlsModal(scene, `#ctrl-${field}`);
    });
  };

  bindKeyRebind("keyUp", 0);
  bindKeyRebind("keyDown", 1);
  bindKeyRebind("keyLeft", 2);
  bindKeyRebind("keyRight", 3);

  bindNavItem(document.getElementById("ctrl-arrowMove"), 4, () => {
    window.rebindState = null;
    c.arrowMove = c.arrowMove === false ? true : false;
    saveMeta(meta);
    sfx("pick");
    renderControlsModal(scene, "#ctrl-arrowMove");
  });

  bindKeyRebind("keyPause", 5);
  bindKeyRebind("keyView", 6);
  bindKeyRebind("keyMute", 7);

  const bindPadRebindOrCycle = (field, fallback, rowIdx) => {
    const el = document.getElementById(`ctrl-${field}`);
    bindNavItem(el, rowIdx, () => {
      const dir = el.dataset.dirHint;
      sfx("pick");
      if (dir === "left" || dir === "right") {
        window.rebindState = null;
        const cur = c[field] !== undefined ? Number(c[field]) : fallback;
        const step = dir === "left" ? -1 : 1;
        c[field] = (cur + step + 12) % 12;
        saveMeta(meta);
        renderControlsModal(scene, `#ctrl-${field}`);
        return;
      }
      if (window.rebindState && window.rebindState.field === field) {
        // Clicking/activating a second time cycles to the next button if you don't have a pad plugged in
        window.rebindState = null;
        const cur = c[field] !== undefined ? Number(c[field]) : fallback;
        c[field] = (cur + 1) % 12;
        saveMeta(meta);
      } else {
        window.rebindState = { type: "pad", field, selector: `#ctrl-${field}` };
      }
      renderControlsModal(scene, `#ctrl-${field}`);
    });
  };

  bindPadRebindOrCycle("padConfirmBtn", 0, 8);
  bindPadRebindOrCycle("padPauseBtn", 9, 9);
  bindPadRebindOrCycle("padViewBtn", 3, 10);
  bindPadRebindOrCycle("padMuteBtn", 2, 11);

  bindNavItem(document.getElementById("ctrl-padDeadzone"), 12, () => {
    window.rebindState = null;
    const dir = document.getElementById("ctrl-padDeadzone").dataset.dirHint;
    const step = dir === "left" ? -1 : 1;
    const idx = PAD_DEADZONE_MODES.findIndex(m => Math.abs(m.val - Number(c.padDeadzone || 0.22)) < 0.03);
    const next = (Math.max(0, idx) + step + PAD_DEADZONE_MODES.length) % PAD_DEADZONE_MODES.length;
    c.padDeadzone = PAD_DEADZONE_MODES[next].val;
    saveMeta(meta);
    sfx("pick");
    renderControlsModal(scene, "#ctrl-padDeadzone");
  });

  const bindListCycle = (id, list, field, rowIdx) => {
    const el = document.getElementById(id);
    bindNavItem(el, rowIdx, () => {
      window.rebindState = null;
      const dir = el.dataset.dirHint;
      const step = dir === "left" ? -1 : 1;
      const idx = list.findIndex(m => m.id === c[field]);
      const next = (Math.max(0, idx) + step + list.length) % list.length;
      c[field] = list[next].id;
      saveMeta(meta);
      syncControlHUDHints();
      sfx("pick");
      renderControlsModal(scene, `#${id}`);
    });
  };

  bindListCycle("ctrl-mouseMoveMode", MOUSE_MOVE_MODES, "mouseMoveMode", 13);
  bindListCycle("ctrl-mouseRightClick", MOUSE_RCLICK_MODES, "mouseRightClick", 14);

  bindNavItem(document.getElementById("ctrl-mouseWheelView"), 15, () => {
    window.rebindState = null;
    c.mouseWheelView = c.mouseWheelView === false ? true : false;
    saveMeta(meta);
    sfx("pick");
    renderControlsModal(scene, "#ctrl-mouseWheelView");
  });

  bindListCycle("ctrl-touchMode", TOUCH_MODES, "touchMode", 16);
  bindListCycle("ctrl-touchSensitivity", TOUCH_SENS_MODES, "touchSensitivity", 17);

  bindNavItem(document.getElementById("ctrl-done-btn"), 18, () => {
    sfx("pick");
    closeControlsModal(scene);
  }, !keepSelector);

  bindNavItem(document.getElementById("ctrl-reset-btn"), 18, () => {
    window.rebindState = null;
    meta.controls = Object.assign({}, window.DEFAULT_CONTROLS);
    saveMeta(meta);
    syncControlHUDHints();
    sfx("levelUp");
    renderControlsModal(scene, "#ctrl-reset-btn");
  }, false);

  window.menuNav.refresh(keepSelector || "#ctrl-done-btn");
}

