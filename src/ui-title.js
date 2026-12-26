// The title screen (main menu, shop, scores, extras, memo, slides), moved out of src/ui.js (Dec 26) with no changes to how it works.
// Loaded just before ui.js. Everything here runs when the title is drawn or used, and shares ui.js's globals (meta, uiScene, menuNav...).

// Shop button badge (Nov 5, Rami): "NEW" when an item unlocked since you last opened the shop,
// otherwise how many upgrades you can afford right now. Nothing when there's nothing to do.
function shopBadgeInfo(m) {
  const open = (window.META_SHOP || []).filter(it => !(window.shopItemLocked && shopItemLocked(it, m)));
  const seen = (m && m.shopSeen) || [];
  const fresh = open.filter(it => it.unlockAchievement && !seen.includes(it.id));
  const afford = open.filter(it => { const r = (m.ranks && m.ranks[it.id]) || 0; return r < it.maxRank && (m.coins || 0) >= shopPrice(it, m); });
  return { fresh, afford };
}
function shopBadgeHtml(m) {
  if (!m) return "";
  const { fresh, afford } = shopBadgeInfo(m);
  if (fresh.length) return ` <span class="shop-badge new" title="${fresh.map(f => f.name).join(", ")} unlocked">NEW</span>`;
  if (afford.length) return ` <span class="shop-badge" title="You can afford ${afford.length} upgrade${afford.length > 1 ? "s" : ""}">${afford.length}</span>`;
  return "";
}
function markShopSeen(m) {
  const { fresh } = shopBadgeInfo(m);
  if (!fresh.length) return;
  m.shopSeen = ((m.shopSeen) || []).concat(fresh.map(f => f.id));
  if (typeof saveMeta === "function") saveMeta(m);
}

// Render the Title Screen ("Executive Dossier, Save/Resume & 401(k) Portal")
function renderTitleModal(scene, preserveFocusSelector) {
  const modal = document.getElementById("title-modal");
  if (!modal) return;
  modal.classList.remove("hidden");

  const savedRun = loadRunState();

  const charCardsHtml = CHARACTERS.map(ch => {
    const owned = !!meta.unlockedChars[ch.id];
    const sel = meta.selectedChar === ch.id;
    const status = sel ? "✓ ACTIVE" : (owned ? "SELECT" : ch.unlock ? `🔒 ${ch.lockedLabel || "LOCKED"}` : `🔒 ${ch.cost}k`);
    return `
      <div class="dossier-char ${sel ? "selected" : ""} ${owned ? "owned" : "locked"}" data-char="${ch.id}">
        <div class="char-emoji">${pixelIcon("char", ch.id, CHAR_ICONS[ch.id] || "☕", 64)}</div>
        <div class="char-title">${ch.name}</div>
        <div class="char-desc">${ch.tagline}</div>
        <div class="char-badge">${status}</div>
      </div>
    `;
  }).join("");

  const unlockedDecs = meta.unlockedDecades || [40];
  const decadeBtnsHtml = DECADE_CHECKPOINTS.map(dc => {
    const isUnlocked = unlockedDecs.includes(dc.age);
    const isSel = (meta.startDecade || 40) === dc.age;
    return `
      <button class="t-style-btn ${isSel ? "active" : ""}" data-dec="${dc.age}" ${isUnlocked ? "" : "disabled style='opacity:0.4;cursor:not-allowed'"} title="${dc.name}">
        ${isUnlocked ? "🔓" : "🔒"} Age ${dc.age} ${dc.bonusLevels ? `(+${dc.bonusLevels} Perks)` : ""}
      </button>
    `;
  }).join("");

  const bestAge = meta.bestAge || 40;
  const selStage = meta.selectedStage || "auto";
  const stageBtnsHtml = `<button class="t-style-btn ${selStage === "auto" ? "active" : ""}" data-stage="auto" title="Automatically transitions through Office -> Hospital -> Home -> Social Courtyard -> Senior Resort as you age!">🔄 Auto-Progress</button>` +
    (window.STAGES || []).map(st => {
      const isUnlocked = bestAge >= st.unlockAge || unlockedDecs.includes(st.unlockAge);
      const isSel = selStage === st.id;
      return `
        <button class="t-style-btn ${isSel ? "active" : ""}" data-stage="${st.id}" ${isUnlocked ? "" : "disabled style='opacity:0.4;cursor:not-allowed'"} title="${st.tagline}">
          ${isUnlocked ? st.name : `🔒 ${st.name} (Age ${st.unlockAge}+)`}
        </button>
      `;
    }).join("");

  // Coins spent so far in the 401(k) Shop (rank r of an item cost baseCost x (1 + 2 + ... + r)).
  // Plus the extra paid to "lifestyle inflation" since Nov 5 (meta.shopInflationPaid), so a refund gives back everything.
  const shopSpent = META_SHOP.reduce((sum, item) => { const r = meta.ranks[item.id] || 0; return sum + item.baseCost * r * (r + 1) / 2; }, 0) + (meta.shopInflationPaid || 0);
  const shopRowsHtml = META_SHOP.map(item => {
    const rank = meta.ranks[item.id] || 0;
    const locked = window.shopItemLocked && shopItemLocked(item, meta);
    const maxed = rank >= item.maxRank;
    const cost = shopPrice(item, meta);
    const canBuy = !locked && !maxed && meta.coins >= cost;
    // Design system B4: one Row per upgrade. The whole row buys; the tag on the right says the price, MAXED or why it's locked.
    const state = locked ? "locked" : maxed ? "done" : canBuy ? "" : "short";
    return `
      <button type="button" class="ms-row shop-r ${state}" data-shop="${item.id}" ${locked || maxed ? 'aria-disabled="true"' : ""}>
        <span class="shop-r-ic" aria-hidden="true">${locked ? "" : (item.icon || "🪙")}</span>
        <span><span class="ms-row-title">${item.name}</span>
          <span class="shop-r-pips" aria-label="Level ${rank} of ${item.maxRank}">${Array.from({ length: item.maxRank }, (_, i) => `<i class="${i < rank ? "on" : ""}"></i>`).join("")}</span>
          <span class="ms-row-sub">${locked ? (item.lockedDesc || "Locked.") : item.desc}</span></span>
        <span class="shop-r-tag">${locked ? "LOCKED" : maxed ? "MAXED" : `${cost}k`}</span>
      </button>
    `;
  }).join("");

  // Start is the big button. A saved run is a smaller "continue" link under it, so new players aren't confused.
  const resumeBannerHtml = savedRun ? `
    <button class="t-style-btn resume-saved-btn" id="title-resume-btn" style="width:100%;margin-top:6px;">
      ↩ Continue saved run (age ${Math.floor(Number(savedRun.currentAge))}, level ${savedRun.level})
    </button>
  ` : "";

  const verInfo = getVersionInfo();
  const activeSubj = (window.GAME_LORE && window.GAME_LORE.subjects && window.GAME_LORE.subjects[meta.selectedChar])
    || (window.GAME_LORE && window.GAME_LORE.subjects && window.GAME_LORE.subjects.officeWorker)
    || null;
  const subjectBioHtml = activeSubj ? `
    <div class="subject-bio-strip" id="title-subject-bio">
      <div class="subject-bio-head">
        <span class="subject-bio-code">${activeSubj.code} // ${activeSubj.archetype.toUpperCase()}</span>
        <span class="subject-bio-real">${activeSubj.icon} ${activeSubj.realName}</span>
      </div>
      <div>${activeSubj.backstory}</div>
      <div class="subject-bio-quote">${activeSubj.quote}</div>
    </div>
  ` : "";

  // Title screen views (Oct 30): "main" = pick a character + start; "shop" and "extras" sit behind buttons.
  if (window.titleViewNext) { window.titleView = window.titleViewNext; window.titleViewNext = null; }
  const view = window.titleView || "main";
  const fullOk = window.isFullLifeUnlocked && isFullLifeUnlocked(meta);
  const curMode = (meta.runMode === "full" && fullOk) ? "full" : "midlife";
  const startAge = curMode === "full" ? (meta.startDecade || 40) : 40; // START AT only applies to Full Life
  const TB = window.TAX_BRACKET, tb = meta.taxBracket || 0;
  const sprintOk = !!(window.SPRINT && window.isSprintUnlocked && isSprintUnlocked(meta)), sprintOn = sprintOk && !!meta.sprint;
  const firstShift = !(meta.runsPlayed > 0); // Gemini Argon (Nov 4): a brand-new player sees just PUNCH IN; Mode and Tax show after the first run
  // Nov 9: LOCATION picker. The Office, or Maple Hollow once your best age reaches 55. Picking rebuilds the world behind the title.
  const homeOk = !!(window.homeUnlocked && homeUnlocked(meta)), here = window.STAGE_ID || "office";
  const locationRowHtml = window.MAPLE_HOLLOW ? `
      <div class="title-style-switcher title-location-row"><span>LOCATION:</span>
        <button class="t-style-btn ${here === "office" ? "active" : ""}" data-loc="office" title="The office. Where it all started.">🏢 THE OFFICE</button>
        <button class="t-style-btn ${here === "home" ? "active" : ""}" data-loc="home" ${homeOk ? "" : "disabled style='opacity:0.45;cursor:not-allowed'"} title="${MAPLE_HOLLOW.tagline}">${homeOk ? "🍁 MAPLE HOLLOW" : `🔒 MAPLE HOLLOW (AGE ${MAPLE_HOLLOW.unlockAge})`}</button>
      </div>
      <div class="title-mode-blurb">${here === "home" ? MAPLE_HOLLOW.tagline + " Early build: the neighborhood is here; its own enemies, the shop and your house come next." : homeOk ? "New: Maple Hollow, the neighborhood stage." : `Reach age ${MAPLE_HOLLOW.unlockAge} in a run to unlock Maple Hollow.`}</div>` : "";
  const modeRowHtml = locationRowHtml + `
      <div class="title-style-switcher title-mode-row"><span>MODE:</span>
        <button class="t-style-btn ${curMode === "midlife" ? "active" : ""}" data-mode="midlife" title="${RUN_MODES.midlife.blurb}">🗂️ MIDLIFE · 40-65</button>
        <button class="t-style-btn ${curMode === "full" ? "active" : ""}" data-mode="full" ${fullOk ? "" : "disabled style='opacity:0.45;cursor:not-allowed'"} title="${fullOk ? RUN_MODES.full.blurb : RUN_MODES.full.unlockText}">${fullOk ? "🕰️" : "🔒"} FULL LIFE · 40-100</button>
      </div>
      <div class="title-mode-blurb">${curMode === "full" ? RUN_MODES.full.blurb : RUN_MODES.midlife.blurb}${sprintOn ? " Half that with Sprint." : ""}${fullOk ? "" : " Full Life unlocks with the Retirement Plan achievement."}</div>
      <div class="title-style-switcher title-sprint-row"><span>SPRINT:</span>
        <button class="t-style-btn ${sprintOn ? "active" : ""}" data-sprint="toggle" ${sprintOk ? "" : "disabled style='opacity:0.45;cursor:not-allowed'"} title="${sprintOk ? SPRINT.blurb : SPRINT.unlockText}" aria-pressed="${sprintOn}">${sprintOk ? (sprintOn ? "⚡ ON" : "OFF") : "🔒 LOCKED"}</button>
      </div>
      <div class="title-mode-blurb">${sprintOk ? SPRINT.blurb : SPRINT.unlockText}</div>
      <div class="title-style-switcher title-tax-row"><span>TAX BRACKET:</span>
        <button class="t-style-btn" data-tax="-1" ${tb <= 0 ? "disabled style='opacity:0.4'" : ""} aria-label="Lower tax bracket">−</button>
        <b class="tax-val ${tb > 0 ? "on" : ""}">${tb} · ${TB.labels[tb]}</b>
        <button class="t-style-btn" data-tax="1" ${tb >= TB.maxLevel ? "disabled style='opacity:0.4'" : ""} aria-label="Raise tax bracket">+</button>
      </div>
      <div class="title-mode-blurb">${tb > 0 ? `Enemies +${Math.round(tb * TB.perLevel.enemyHpMult * 100)}% HP, hit harder, heals weaker. Coins +${Math.round(tb * TB.perLevel.coinMult * 100)}%, XP +${Math.round(tb * TB.perLevel.xpMult * 100)}%, score +${Math.round(tb * TB.perLevel.scoreMult * 100)}%.` : "Optional: raise it for harder runs and bigger rewards."}</div>`;
  const backBtn = `<button class="t-style-btn title-back-btn" id="title-back-btn">◀ BACK</button>`;
  // The bottom tiles (your file, today's shift, devlog memo) show on every title view. In the shop, extras and
  // other panels they can fold away (auto-folded when the screen is short). The panel opens above them.
  const selChAll = CHARACTERS.find(c => c.id === meta.selectedChar) || CHARACTERS[0];
  if (window.titleBandFolded == null || window._titleBandView !== view) {
    window._titleBandView = view;
    window.titleBandFolded = view !== "main"; // panels get the room: the tiles fold into buttons (Rami, Nov 3)
  }
  const bandFold = view !== "main" && window.titleBandFolded;
  const bandHtml = `<div class="tp-band-wrap${bandFold ? " folded" : ""}">
      ${view !== "main" ? `<button class="t-style-btn tp-band-toggle" id="tp-band-toggle" aria-expanded="${!bandFold}">${bandFold ? "▴ SHOW YOUR TILES" : "▾ FOLD YOUR TILES"}</button>` : ""}
      <div class="tp-band">
        ${titleFileTile()}
        <section class="tp-tile tp-crew" aria-label="Today's shift: pick your employee and punch in">
          <div class="tp-tile-tag tp-shift-tag">TODAY'S SHIFT</div>
          <div class="tp-label">Today's employee <b>${selChAll.name}</b> <span>${selChAll.tagline}</span></div>
          <div class="dossier-chars-grid tp-badges">${charCardsHtml}</div>
          <div class="tp-punch-slot"></div>
        </section>
        <aside class="tp-memo" id="title-memo" aria-label="Latest from the devlog">
          <div class="tp-memo-tag">DEVLOG · NEW MEMO</div>
          <div class="tp-memo-body"><div class="tp-memo-title">Build notes from the dev.</div></div>
          <button class="t-style-btn tp-memo-btn" id="title-devlog-btn">📝 READ THE DEVLOG</button>
          <div class="tp-memo-foot" id="title-memo-foot">${verInfo.displayVersion}</div>
        </aside>
        <div class="title-secondary tp-links">
          <button class="t-style-btn" id="title-shop-btn">🪙 401(k) SHOP${shopBadgeHtml(meta)}</button>
          <button class="t-style-btn" id="title-controls-btn">⚙️ SETTINGS</button>
          <button class="t-style-btn" id="title-extras-btn">✨ EXTRAS</button>
          <button class="t-style-btn t-leaders-btn" id="title-leaders-btn">🏆 LEADERBOARD</button>
          <button class="t-style-btn t-coffee-btn" id="title-coffee-btn">☕ BUY THE DEV A COFFEE</button>
        </div>
      </div>
`;
  const bandTail = `</div>`;
  // Design system B5 (approved Nov 10): on phones a bottom bar replaces the site's top nav while you're on the title.
  const tabBar = `<nav class="tp-tabbar" id="tp-tabbar" aria-label="Title menu">
      ${[["shop", "title-shop-btn", "Shop", "🪙"], ["leaders", "title-leaders-btn", "Scores", "🏆"], ["extras", "title-extras-btn", "Extras", "✨"], ["settings", "title-controls-btn", "Settings", "⚙️"], ["devlog", "title-devlog-btn", "Devlog", "📝"]]
        .map(([v, target, label, ic]) => `<button type="button" class="tp-tab${view === v ? " on" : ""}" data-tab-target="${target}"><span class="tp-tab-ic" aria-hidden="true">${ic}</span><span class="tp-tab-l">${label}</span></button>`).join("")}
    </nav>`;
  let bodyHtml = "";
  if (view === "shop") {
    markShopSeen(meta); // opening the shop clears the NEW tag
    bodyHtml = `
      <div class="shop-head">
        <div class="shop-bal"><span>YOUR 401(K)</span><b>${meta.coins}k</b></div>
        <p class="ms-sheet-help">Permanent upgrades. They carry into every run. Tap one to buy it.</p>
      </div>
      <div class="ms-rows shop-rows">${shopRowsHtml}${(window.SHOP_COMING_SOON || []).map(c => `
        <div class="ms-row shop-r locked shop-mystery" aria-label="Coming soon">
          <span class="shop-r-ic" aria-hidden="true">?</span>
          <span><span class="ms-row-title">Classified benefit</span><span class="ms-row-sub">${c.hint}</span></span>
          <span class="shop-r-tag">SOON</span>
        </div>`).join("")}</div>
      ${shopSpent > 0 ? `<div class="shop-refund-note">Changed your mind? Get back every coin you've spent (${shopSpent}k) and buy different upgrades.</div>` : ""}
      <div class="title-secondary">${shopSpent > 0 ? `<button class="t-style-btn shop-refund-btn" id="shop-refund-btn">↺ REFUND ALL (${shopSpent}k)</button>` : ""}${backBtn}</div>`;
  } else if (view === "leaders") {
    bodyHtml = `
      <div id="title-leaderboard"></div>
      <div class="title-secondary">${backBtn}</div>`;
  } else if (view === "achievements") {
    const got = (meta.achievements && meta.achievements.unlocked) || {};
    const list = window.ACHIEVEMENTS || [];
    const n = list.filter(a => got[a.id]).length;
    bodyHtml = `
      <div class="ach-grid">${list.map(a => `
        <div class="ach-tile ${got[a.id] ? "got" : "locked"}">
          <div class="ach-icon">${got[a.id] ? a.icon : "🔒"}</div>
          <div class="ach-name">${a.name}</div>
          <div class="ach-desc">${a.desc}</div>
          <div class="ach-reward">${got[a.id] ? "EARNED" : `+${a.reward}k`}</div>
        </div>`).join("")}</div>
      <div class="title-secondary">${backBtn}</div>`;
  } else if (view === "credits") {
    const C = window.CREDITS || { title: "CREDITS", sections: [], closing: "" };
    const secs = C.sections.map(sec => `
      <div class="credit-sec">
        <div class="credit-role">${sec.role}</div>
        ${sec.names.map(n => `<div class="credit-name">${n}</div>`).join("")}
      </div>`).join("");
    bodyHtml = `
      <div class="credits-list">${secs}</div>
      <div class="credit-closing">${C.closing}</div>
      <div class="title-secondary">${backBtn}</div>`;
  } else if (view === "extras") {
    bodyHtml = `
      <div class="title-poll-tile" data-ms-poll="stage-first-v1"></div>
      <div class="title-style-switcher"><span>START AT (FULL LIFE):</span>${decadeBtnsHtml}</div>
      ${window.SHOW_STAGE_PICKER ? `<div class="title-style-switcher" style="margin-top:6px;"><span>LOCATION:</span>${stageBtnsHtml}</div>` : ""}<!-- hidden until a second stage exists (Fable review) -->
      <div class="ms-rows extras-rows">
        ${[["title-ach-btn", "Achievements", (() => { const g = (meta.achievements && meta.achievements.unlocked) || {}, L = window.ACHIEVEMENTS || []; return `${L.filter(a => g[a.id]).length} of ${L.length} earned`; })()],
           ["title-lore-btn", "Lore", "Four folders of office history"],
           ["title-changelog-btn", "Patch notes", "What changed, version by version"],
           ["title-credits-btn", "Credits", "The people behind the game"],
           ["title-art-test-btn", "Art Room", "Sprites, sketches and art in progress"],
           ["title-discord-btn", "Discord", "Talk to other survivors"],
           ["title-reset-btn", "Reset progress", "Start over from zero. Asks twice.", " danger"]]
          .map(([id, t, sub, cls]) => `<button type="button" class="ms-row${cls || ""}" id="${id}"><span><span class="ms-row-title">${t}</span><span class="ms-row-sub">${sub}</span></span><span class="ms-row-val" aria-hidden="true">›</span></button>`).join("")}
      </div>
      <div class="title-secondary">${backBtn}</div>`;
  } else {
    // Poster title (Nov 3): the key art is the hero. Punch In sits by the time clock, the swarm stays visible,
    // the character pick is a row of ID badges, and a pinned memo makes this the front door to the devlog.
    const selCh = CHARACTERS.find(c => c.id === meta.selectedChar) || CHARACTERS[0];
    const settingsOpen = !!window.titleSettingsOpen;
    bodyHtml = `
      <div class="tp-brand">
        <div class="memo-strip"><span class="re">INTERNAL MEMO · RE:</span><strong>${curMode === "full" ? "Surviving 40 to 100" : "Surviving 40 to 65"}</strong></div>
        <h1 class="game-logo tp-logo"><span>MIDLIFE</span><span>SURVIVORS</span></h1>
        <p class="game-tagline">${curMode === "full" ? "Survive from 40 to 100. Death is patient." : "Survive from 40 to 65. Retirement is waiting."}</p>
        ${titleVersionHtml(verInfo)}
      </div>
      <div class="tp-punch">
        <button class="cta-btn clock-in-btn" id="title-clockin-btn"><span class="tp-punch-ico" aria-hidden="true">⏱</span> PUNCH IN${startAge !== 40 ? ` AT ${startAge}` : ""}</button>
        ${resumeBannerHtml}
        <div class="tp3d">
          <img class="tp3d-peek" src="assets/branding/clock-64-v1.png" alt="" width="28" height="28" decoding="async">
          <a class="tp3d-link nav-item" id="title-3d-link" href="/3d/" data-nav-row="9.5"><span class="tp3d-label">TRY THE 3D PREVIEW</span><span class="tp3d-new" aria-hidden="true">NEW</span></a>
          <p class="tp3d-help">Same midlife crisis. One extra dimension.</p>
        </div>
${firstShift ? "" : `<button class="t-style-btn tp-settings-chip ${settingsOpen ? "active" : ""}" id="title-settings-btn" aria-expanded="${settingsOpen}"><span class="tp-chip-k">SHIFT</span> <b>${here === "home" ? "Maple Hollow" : "The Office"}</b> · ${curMode === "full" ? "Full Life 40-100" : "Midlife 40-65"}${sprintOn ? " · Sprint" : ""} · Tax ${tb} ${settingsOpen ? "▴" : "▾"}</button>`}
        ${settingsOpen && !firstShift ? `<div class="tp-settings">${modeRowHtml}</div>` : ""}
      </div>
      ${bandHtml}${bandTail}`;
  }

  modal.dataset.view = view;
  document.documentElement.classList.add("ms-title"); window._msTitle = true; // B5 (the game loop clears it when a run starts)
  modal.innerHTML = view === "main" ? `
    <div class="title-poster" data-view="main">${bodyHtml}${titleNewPop() || titlePollPop()}</div>${tabBar}
  ` : `
    <div class="title-poster sub-view" data-view="${view}">
    <div class="modal-card title-box title-clean tp-panel" data-view="${view}">
      ${(() => { // B8: every sub-screen opens the same way (strip, title, one help line); the logo lives on the title only
        const H = { shop: ["BENEFITS", "Your 401(k)", "401(K) SHOP", ""], extras: ["HR", "Extras", "EXTRAS", "Odds and ends from the file room."],
          achievements: ["HR", "Performance record", "ACHIEVEMENTS", (() => { const g = (meta.achievements && meta.achievements.unlocked) || {}, L = window.ACHIEVEMENTS || []; return `${L.filter(a => g[a.id]).length} of ${L.length} earned. Each one pays into your 401(k).`; })()],
          leaders: ["HR", "Leaderboard", "LEADERBOARD", "Everyone's best run, on two boards."], credits: ["HR", "Credits", "CREDITS", "The people behind the game."] }[view] || ["HR", "Memo", "", ""];
        return `<div class="ms-sheet-strip">${H[0]} · RE: <b>${H[1]}</b></div>${H[2] ? `<h2 class="ms-sheet-title tp-sub-title">${H[2]}</h2>` : ""}${H[3] ? `<p class="ms-sheet-help tp-sub-help">${H[3]}</p>` : ""}`; })()}
      ${bodyHtml}
      <div class="title-version">${verInfo.displayVersion}</div>
    </div>
    ${bandHtml}${bandTail}
    </div>${tabBar}
  `;
  fillTitleMemo();
  // B5: the phone tab bar presses the same buttons the tiles have (one action, two doors)
  modal.querySelectorAll(".tp-tab").forEach(t => t.addEventListener("click", e => { e.stopPropagation(); const el = document.getElementById(t.dataset.tabTarget);
    if (el) { sfx("pick"); el.dispatchEvent(new Event("nav-activate", { bubbles: true })); } }));
  if (window.MSPoll) MSPoll.mountAll(modal);
  if (view === "main") placeTitlePunch();
  if (window.TitleSlides) TitleSlides.start(); // the art keeps playing behind every title panel
  const bandToggle = document.getElementById("tp-band-toggle");
  if (bandToggle) bindNavItem(bandToggle, 98, () => { window.titleBandFolded = !window.titleBandFolded; sfx("pick"); renderTitleModal(scene, "#tp-band-toggle"); });
  requestAnimationFrame(() => { const bw = modal.querySelector(".tp-band-wrap"); document.documentElement.style.setProperty("--tp-band-h", (bw ? bw.offsetHeight : 0) + "px"); });
  // Version line + "what's new" bubble (Nov 3, Rami): shows once per version, tap the line to see it again.
  const verBtn = document.getElementById("title-ver-btn");
  if (verBtn) bindNavItem(verBtn, 7, () => { window.titleNewOpen = !titleNewVisible(); if (!window.titleNewOpen) markVersionSeen(); sfx("pick"); renderTitleModal(scene, "#title-ver-btn"); });
  const newPop = document.getElementById("tp-new-pop");
  if (newPop) {
    newPop.querySelector(".tp-poll-pill").addEventListener("click", () => newPop.classList.add("open"));
    document.getElementById("tp-new-x").addEventListener("click", e => { e.stopPropagation(); window.titleNewOpen = false; markVersionSeen(); sfx("pick"); renderTitleModal(scene); });
    document.getElementById("tp-new-all").addEventListener("click", e => { e.stopPropagation(); window.titleNewOpen = false; markVersionSeen(); sfx("pick"); renderTitleModal(scene); openChangelogModal(scene); });
  }
  const settingsBtn = document.getElementById("title-settings-btn");
  if (settingsBtn) bindNavItem(settingsBtn, 9.5, () => { window.titleSettingsOpen = !window.titleSettingsOpen; sfx("pick"); renderTitleModal(scene, "#title-settings-btn"); });

  const goView = v => { window.titleView = v; sfx("pick"); renderTitleModal(scene); };
  const shopBtn = document.getElementById("title-shop-btn");
  if (shopBtn) bindNavItem(shopBtn, 10, () => goView("shop"));
  const extrasBtn = document.getElementById("title-extras-btn");
  if (extrasBtn) bindNavItem(extrasBtn, 10, () => goView("extras"));
  const leadersBtn = document.getElementById("title-leaders-btn");
  if (leadersBtn) bindNavItem(leadersBtn, 10, () => { window.lbBoardMode = "midlife"; goView("leaders"); }); // Dec 25: open on the busy Midlife board, tabs still switch
  if (view === "leaders" && window.lbRenderInto) window.lbRenderInto(document.getElementById("title-leaderboard"), null);
  const creditsBtn = document.getElementById("title-credits-btn");
  if (creditsBtn) bindNavItem(creditsBtn, 10, () => goView("credits"));
  const achBtn = document.getElementById("title-ach-btn");
  if (achBtn) bindNavItem(achBtn, 10, () => { window.titleBackTo = "extras"; goView("achievements"); });
  // Employee file: the achievements stat and the feed's buttons (Nov 4). Back from achievements returns to the title.
  const acctBtn = document.getElementById("title-acct");
  if (acctBtn) bindNavItem(acctBtn, 8.7, () => { sfx("pick"); Account.open(); });
  if (window.Account) Account.onTitle();
  const fileAch = document.getElementById("title-file-ach");
  if (fileAch) bindNavItem(fileAch, 8.5, () => { window.titleBackTo = "main"; goView("achievements"); });
  document.querySelectorAll("[data-file-go]").forEach(b => bindNavItem(b, 8.4, () => {
    const g = b.dataset.fileGo;
    if (g === "whatsnew") { window.titleNewOpen = true; sfx("pick"); renderTitleModal(scene); return; }
    if (g === "achievements") window.titleBackTo = "main";
    goView(g);
  }));
  const fmore = document.getElementById("tp-fmore");
  if (fmore) bindNavItem(fmore, 8.6, () => {
    const ul = document.querySelector(".tp-feed"); if (!ul) return;
    const n = +ul.dataset.pages, pg = (+ul.dataset.page + 1) % n; ul.dataset.page = pg;
    ul.querySelectorAll(".tp-fi").forEach(li => { li.hidden = +li.dataset.pg !== pg; });
    fmore.querySelector("span").textContent = `${pg + 1}/${n}`; sfx("pick");
  });
  // Ko-fi tip jar: opens in a new tab so the game stays put
  const coffeeBtn = document.getElementById("title-coffee-btn");
  if (coffeeBtn) bindNavItem(coffeeBtn, 10, () => { window.open("https://ko-fi.com/ramidaud", "_blank", "noopener"); });
  // Discord community: new tab, same as the coffee button
  const discordBtn = document.getElementById("title-discord-btn");
  if (discordBtn) bindNavItem(discordBtn, 10, () => { window.open("https://discord.gg/E6N9j5tZe", "_blank", "noopener"); });
  // Reset Progress: tap twice (no pop-up dialogs). Clears coins, shop, unlocks and achievements; keeps your leaderboard name.
  const resetBtn = document.getElementById("title-reset-btn");
  if (resetBtn) bindNavItem(resetBtn, 10, () => {
    if (!resetBtn.dataset.armed) { resetBtn.dataset.armed = "1"; const t = resetBtn.querySelector(".ms-row-title"); if (t) { t.textContent = "Tap again to erase everything"; resetBtn.querySelector(".ms-row-sub").textContent = "This can't be undone."; } else resetBtn.textContent = "TAP AGAIN TO ERASE EVERYTHING"; sfx("move"); return; }
    try { localStorage.removeItem("midlife_survivors_save_v1"); localStorage.removeItem("midlife_survivors_active_run_v1"); } catch (e) {}
    location.reload();
  });
  const devlogBtn = document.getElementById("title-devlog-btn");
  if (devlogBtn) bindNavItem(devlogBtn, 12, () => { window.location.href = devlogBtn.onclickTarget || "devlog/"; }); // same tab: the devlog's Play button brings you right back
  const artTestBtn = document.getElementById("title-art-test-btn");
  if (artTestBtn) bindNavItem(artTestBtn, 10, () => { window.location.href = "devlog/art/"; });
  const refundBtn = document.getElementById("shop-refund-btn");
  if (refundBtn) bindNavItem(refundBtn, 98, () => {
    if (!refundBtn.dataset.armed) { refundBtn.dataset.armed = "1"; refundBtn.textContent = `TAP AGAIN TO REFUND ${shopSpent}k`; sfx("move"); return; }
    meta.coins += shopSpent;
    META_SHOP.forEach(item => { meta.ranks[item.id] = 0; }); meta.shopInflationPaid = 0;
    saveMeta(meta); sfx("billPaid");
    renderTitleModal(scene, ".shop-r"); updateHUD();
  });
  const backEl = document.getElementById("title-back-btn");
  // Top bar links (Devlog, Art Room, Discord...) sit above everything as row -1. Bound once; the bar outlives re-renders.
  document.querySelectorAll(".ms-nav a, .ms-nav button").forEach(el => { if (!el.classList.contains("nav-item") && el.getAttribute("aria-current") !== "page") bindNavItem(el, -1, e => { if (e && e.type === "nav-activate") el.click(); }); }); // mouse and touch keep their normal click
  if (backEl) bindNavItem(backEl, 99, () => goView(view === "credits" ? "extras" : view === "achievements" ? (window.titleBackTo || "extras") : "main"), view !== "main" && view !== "shop"); // the Shop starts on its first item

  // Row 0: Character Cards
  modal.querySelectorAll(".dossier-char").forEach(el => {
    const chId = el.dataset.char;
    bindNavItem(el, 11, () => {
      const ch = CHARACTERS.find(c => c.id === chId);
      if (!ch) return;
      if (meta.unlockedChars[ch.id]) {
        meta.selectedChar = ch.id; saveMeta(meta); sfx("pick");
        renderTitleModal(scene, `[data-char="${chId}"]`); updateHUD();
        { const sr = loadRunState(); if (sr && sr.char && sr.char !== ch.id && window.showLowerThird) { const o = CHARACTERS.find(c => c.id === sr.char);
          window.showLowerThird("tip", "SAVED RUN", `${ch.name} is ready for your next new run. Your saved run stays with ${o ? o.name : "its hero"}.`, 4500); } }
      } else if (ch.unlock) {
        sfx("hurt"); // achievement unlock only (Ben: finish 10 devlog memos)
        if (window.showLowerThird) window.showLowerThird("tip", "LOCKED", "Finish 10 devlog memos to unlock The Coldwar Cowboy.", 3500);
      } else if (meta.coins >= ch.cost) {
        meta.coins -= ch.cost; meta.unlockedChars[ch.id] = true; meta.selectedChar = ch.id;
        saveMeta(meta); sfx("levelUp");
        renderTitleModal(scene, `[data-char="${chId}"]`); updateHUD();
      } else {
        sfx("hurt");
      }
    });
  });

  // Sprint on/off (unlocked by beating the Midlife Crisis V8)
  modal.querySelectorAll("[data-sprint]").forEach(btn => {
    if (btn.disabled) return;
    bindNavItem(btn, 9.6, () => { meta.sprint = !meta.sprint; saveMeta(meta); sfx("pick"); renderTitleModal(scene, "[data-sprint]"); });
  });

  // Row 7: Tax Bracket − / +
  modal.querySelectorAll("[data-tax]").forEach(btn => {
    if (btn.disabled) return;
    bindNavItem(btn, 9.7, () => {
      meta.taxBracket = Math.max(0, Math.min(TAX_BRACKET.maxLevel, (meta.taxBracket || 0) + Number(btn.dataset.tax)));
      saveMeta(meta); sfx("pick");
      renderTitleModal(scene, `[data-tax="${btn.dataset.tax}"]`);
    });
  });

  // Row 6: Mode picker (Midlife or Full Life)
  modal.querySelectorAll("[data-loc]").forEach(btn => {
    if (btn.disabled) return;
    bindNavItem(btn, 9.5, () => {
      const loc = btn.dataset.loc;
      sfx("pick");
      if (loc === (window.STAGE_ID || "office")) return;
      meta.stage = loc; saveMeta(meta);
      hideTitleModal(); scene.scene.restart(); // rebuild the world; the title comes back on top of the new place
    });
  });
  modal.querySelectorAll("[data-mode]").forEach(btn => {
    if (btn.disabled) return;
    bindNavItem(btn, 9.6, () => {
      meta.runMode = btn.dataset.mode;
      saveMeta(meta);
      if (window.refreshRunMode) window.refreshRunMode();
      sfx("pick");
      renderTitleModal(scene, `[data-mode="${btn.dataset.mode}"]`);
    });
  });

  // Row 1: Decade Checkpoints
  modal.querySelectorAll("[data-dec]").forEach(btn => {
    if (btn.disabled) return;
    const d = Number(btn.dataset.dec);
    bindNavItem(btn, 1, () => {
      if ((meta.unlockedDecades || [40]).includes(d)) {
        meta.startDecade = d;
        saveMeta(meta);
        sfx("pick");
        renderTitleModal(scene, `[data-dec="${d}"]`);
      }
    });
  });

  // Row 2: Life Stage / Environment Selector
  modal.querySelectorAll("[data-stage]").forEach(btn => {
    if (btn.disabled) return;
    const stId = btn.dataset.stage;
    bindNavItem(btn, 2, () => {
      meta.selectedStage = stId;
      saveMeta(meta);
      sfx("pick");
      renderTitleModal(scene, `[data-stage="${stId}"]`);
      updateHUD();
    });
  });

  // Rows 3..6: 401(k) Shop Upgrades
  const shopCols = matchMedia("(min-width:1024px)").matches ? 3 : matchMedia("(min-width:600px)").matches ? 2 : 1;
  modal.querySelectorAll(".shop-r:not(.shop-mystery)").forEach((el, idx) => {
    const shopId = el.dataset.shop;
    if (idx === 0 && view === "shop") el.classList.add("nav-default");
    bindNavItem(el, 3 + Math.floor(idx / shopCols), () => {
      const item = META_SHOP.find(it => it.id === shopId);
      if (!item) return;
      const rank = meta.ranks[item.id] || 0;
      const cost = shopPrice(item, meta);
      if (!(window.shopItemLocked && shopItemLocked(item, meta)) && rank < item.maxRank && meta.coins >= cost) {
        meta.coins -= cost; meta.shopInflationPaid = (meta.shopInflationPaid || 0) + Math.max(0, cost - item.baseCost * (rank + 1)); meta.ranks[item.id] = rank + 1;
        if (rank + 1 >= item.maxRank && window.achEvent) window.achEvent("shopMax", { id: item.id });
        saveMeta(meta); sfx("billPaid");
        renderTitleModal(scene, `[data-shop="${shopId}"]`); updateHUD();
      } else {
        sfx("hurt");
      }
    });
  });

  // Row 7: Visual Style Switcher + Input & Controls Config Button
  modal.querySelectorAll("[data-v]").forEach(btn => {
    const v = Number(btn.dataset.v);
    bindNavItem(btn, 7, () => {
      window.viewModeIdx = v;
      applyViewMode(scene);
      sfx("pick");
      renderTitleModal(scene, `[data-v="${v}"]`);
    });
  });

  const titleCtrlBtn = document.getElementById("title-controls-btn");
  if (titleCtrlBtn) {
    bindNavItem(titleCtrlBtn, 10, () => {
      sfx("pick");
      openSettingsModal(scene); // B2: one Settings sheet (Controls is a row inside it)
    });
  }

  const titleLoreBtn = document.getElementById("title-lore-btn");
  if (titleLoreBtn) {
    bindNavItem(titleLoreBtn, 7, () => {
      sfx("pick");
      openLoreModal(scene, "mythos");
    });
  }

  const titleChangelogBtn = document.getElementById("title-changelog-btn");
  if (titleChangelogBtn) {
    bindNavItem(titleChangelogBtn, 7, () => {
      sfx("pick");
      openChangelogModal(scene);
    });
  }
  // A link ending in #changelog (the devlog's "full list") opens the patch notes once, right on the title screen.
  if (location.hash === "#changelog" && !window.__changelogLinked) { window.__changelogLinked = true; setTimeout(() => openChangelogModal(scene), 250); }

  // Row 8: Resume Saved Run (if present)
  const resumeBtn = document.getElementById("title-resume-btn");
  if (resumeBtn) {
    bindNavItem(resumeBtn, 9, () => { // row 9: sits under Start
      if (window.resumeSavedRunFromTitle) window.resumeSavedRunFromTitle();
    }, false);
  }

  // The 3D preview is a real same-tab link (/3d/). Enter and Space on it must not reach the global menu handler,
  // which would press the focused PUNCH IN instead. Arrow keys and a controller still reach it through menuNav.
  const link3d = document.getElementById("title-3d-link");
  if (link3d) {
    link3d.addEventListener("keydown", e => {
      if (e.code !== "Enter" && e.code !== "NumpadEnter" && e.code !== "Space") return;
      e.stopPropagation();
      if (e.code === "Space") { e.preventDefault(); link3d.click(); }
    });
    link3d.addEventListener("nav-activate", () => { try { sfx("pick"); } catch (err) {} location.assign(link3d.href); });
  }

  // Row 9: Clock In / Start New Run (Default focus if no saved run)
  const clockBtn = document.getElementById("title-clockin-btn");
  bindNavItem(clockBtn, 8, () => {
    if (startFromTitle) startFromTitle();
  }, view === "main");

  window.menuNav.refresh(preserveFocusSelector, !preserveFocusSelector); // a fresh title render keeps your scroll spot (Nov 4: it jumped to Punch In)
}

// A nudge that fits YOUR history: try another device, plug in a controller, read the devlog, join the Discord.
// Picks one at random from the ones that apply, so it changes from visit to visit.
function titleNudge(returning) {
  if (!returning) return [];
  const P = meta.played || {}, got = (meta.achievements && meta.achievements.unlocked) || {};
  const touchDev = navigator.maxTouchPoints > 1, shortSide = Math.min(screen.width, screen.height);
  const here = !touchDev ? "desktop" : shortSide >= 700 ? "tablet" : "phone";
  const forms = ["phone", "tablet", "desktop"].filter(k => P[k]);
  const name = { phone: "your phone", tablet: "a tablet", desktop: "a laptop or desktop" };
  let read = 0; try { read = JSON.parse(localStorage.getItem("devlog-read") || "[]").length; } catch (e) {}
  const out = [];
  if (!got.hybridSchedule && forms.length === 1) {
    const D = (window.TITLE_COPY && TITLE_COPY.device) || {}, pk = a => a && a.length ? a[Math.floor(Math.random() * a.length)] : "";
    out.push(forms[0] === "desktop" ? `📱 ${pk(D.tryPhone) || "Take the office with you. Finish a run on your phone."} <b>Hybrid Schedule</b> (+5k).`
      : `🖥 ${pk(D.tryBigScreen) || "Big screen, bigger swarms. Play a run on a computer."} <b>Hybrid Schedule</b> (+5k).`);
  }
  if (!got.remoteWorker && forms.length === 2) {
    const missing = ["phone", "tablet", "desktop"].find(k => !P[k]);
    out.push(`🌐 <b>Remote Worker:</b> one more to go. Finish a run on ${name[missing]} (+10k).`);
  }
  if (!got.pluggedIn && here !== "phone") { const D = (window.TITLE_COPY && TITLE_COPY.device) || {}; const l = (D.tryController || [])[Math.floor(Math.random() * ((D.tryController || []).length || 1))];
    out.push(`🎮 ${l || "Got a controller? Xbox, PlayStation and Switch pads all work."} One run unlocks <b>Plugged In</b> (+5k).`); }
  if (read < 10) out.push(`📚 <b>${read} of 10</b> devlog memos read toward <b>Required Reading</b>. <a href="devlog/" class="tp-nudge-link">Open the devlog</a>`);
  if ((meta.bestAge || 40) >= 50) out.push(`🏆 <b>Age ${Math.floor(meta.bestAge)} is worth bragging about.</b> Post it in the <a href="https://discord.gg/E6N9j5tZe" target="_blank" rel="noopener" class="tp-nudge-link">Discord</a> and see who beats it.`);
  else out.push(`💬 <b>Stuck before 50?</b> The <a href="https://discord.gg/E6N9j5tZe" target="_blank" rel="noopener" class="tp-nudge-link">Discord</a> has tips from people who made it.`);
  // The accounts poll is retired now that accounts are live (Nov 4). Signed-out players get a nudge instead.
  if (window.Account && Account.status() && !Account.signedIn()) out.push(`☁ <b>Play on more than one device?</b> Clock in (bottom of your file) and your progress follows you.`);
  const DC = (window.TITLE_COPY && TITLE_COPY.discord) || [];
  if (DC.length) out.push(`💬 ${DC[Math.floor(Math.random() * DC.length)]} <a href="https://discord.gg/E6N9j5tZe" target="_blank" rel="noopener" class="tp-nudge-link">Join the Discord</a>`);
  return out; // to-dos for the employee file feed (titleFileTile)
}

// On wide screens, Punch In lives in the "Today's shift" tile, front and center. On phones it floats over the art.
function placeTitlePunch() {
  const punch = document.querySelector(".tp-punch"), slot = document.querySelector(".tp-punch-slot"), poster = document.querySelector(".title-poster");
  if (!punch || !slot || !poster) return;
  const wide = window.matchMedia && matchMedia("(orientation: landscape) and (min-width: 761px)").matches;
  if (wide && punch.parentElement !== slot) slot.appendChild(punch);
  else if (!wide && punch.parentElement === slot) poster.insertBefore(punch, poster.querySelector(".tp-band"));
  poster.classList.toggle("punch-in-tile", wide);
}
window.addEventListener("resize", () => { if (document.querySelector(".tp-punch")) placeTitlePunch(); });

// The quick poll as a small pop-up on the main title, until you vote or close it for this visit.
function titlePollPop() {
  let voted = null, closed = null;
  try { voted = localStorage.getItem("ms-poll-accounts-v1"); closed = sessionStorage.getItem("ms-poll-pop-closed"); } catch (e) {}
  // The poll waits until after a first run, so a new player's first title screen is just the game (Fable review #10).
  return ""; // retired Nov 4: accounts are live, and the Clock in prompt (src/account.js) replaced the poll
  if (voted || closed || !window.MSPoll || !(typeof meta !== "undefined" && meta && meta.runsPlayed > 0)) return "";
  return `<aside class="tp-poll-pop" id="tp-poll-pop" aria-label="Quick poll">
    <button type="button" class="tp-poll-x" aria-label="Close the poll" onclick="try{sessionStorage.setItem('ms-poll-pop-closed','1')}catch(e){};this.parentElement.remove()">×</button>
    <button type="button" class="tp-poll-pill" onclick="this.parentElement.classList.add('open')">📊 One quick question</button>
    <div data-ms-poll="accounts-v1"></div></aside>`;
}

// "Your file" tile on the title screen: welcome (back) message + your numbers.
function titleFileTile() {
  const esc = t => String(t == null ? "" : t).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  let name = ""; try { name = localStorage.getItem("ms-player-name") || ""; } catch (e) {}
  const runs = meta.runsPlayed || 0, last = meta.lastRun;
  const returning = runs > 0 || (meta.bestAge || 40) > 40.5 || meta.coins > 0;
  let localBest = 0; try { localBest = Math.max(0, ...JSON.parse(localStorage.getItem("ms-local-scores-v1") || "[]").map(r => r.score || 0)); } catch (e) {}
  const best = Math.max(meta.bestScore || 0, localBest);
  const got = Object.keys((meta.achievements && meta.achievements.unlocked) || {}).length, all = (window.ACHIEVEMENTS || []).length;
  const ago = last && last.at ? (() => { const m = Math.round((Date.now() - last.at) / 60000); return m < 60 ? `${Math.max(1, m)} min ago` : m < 2880 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} days ago`; })() : "";
  const head = returning ? `Welcome back${name ? `, ${esc(name)}` : ""}.` : "Welcome, new hire.";
  const C = window.TITLE_COPY || {}, pick = a => a && a.length ? a[Math.floor(Math.random() * a.length)] : "";
  const line = !returning ? (window.STAGE_ID === "home" ? "You're home. You only move. Everything else is automatic." : "Your first shift starts at 8:59. You only move. Everything else is automatic.")
    : (pick(C.welcomeBack) || "Good to see you again. The Bills missed you.");
  const lastLine = returning && last ? (last.win ? `Last shift (${ago}): retired at ${last.age}. Show-off.` : `Last shift (${ago}): reached ${last.age} before ${esc(last.killer || "life")} got you.`) : "";
  // The feed (Nov 4, Rami: "to-dos mixed with news and status things"): status first, then news, then to-dos.
  const feed = [];
  if (lastLine) feed.push({ t: "status", h: lastLine });
  const cheap = (window.META_SHOP || []).map(it => { const r = (meta.ranks && meta.ranks[it.id]) || 0; return { it, r, cost: shopPrice(it, meta) }; })
    .filter(x => !(window.shopItemLocked && shopItemLocked(x.it, meta)) && x.r < x.it.maxRank && x.cost <= (meta.coins || 0)).sort((a, b) => a.cost - b.cost)[0];
  if (returning && cheap) feed.push({ t: "status", h: `💰 You can afford <b>${esc(cheap.it.name)}</b>${cheap.r ? ` rank ${cheap.r + 1}` : ""} (${cheap.cost}k).`, go: "shop", cta: "Open the shop" });
  const V = window.GAME_VERSION || {}, latest = (V.changelog || [])[0] || {};
  if (returning && latest.teaser) feed.push({ t: "news", h: `<b>${esc(latest.ver || V.displayVersion || "")}:</b> ${esc((latest.where ? latest.where + ": " : "") + latest.teaser)}`, go: "whatsnew", cta: "What's new" });
  if (returning && got < all) feed.push({ t: "todo", h: `🏅 <b>${got} of ${all}</b> achievements earned.`, go: "achievements", cta: "See them all" });
  titleNudge(returning).forEach(h => feed.push({ t: "todo", h }));
  // Nov 10 (Rami's OK): the first to-do follows the stage. At home the 45 boss is the Math Homework, and the V8 waits in the garage.
  const atHome = window.STAGE_ID === "home", gotA = (meta.achievements && meta.achievements.unlocked) || {};
  if (atHome) feed.push({ t: "todo", h: !gotA.carryTheOne ? "✏️ Finish the <b>Fifth-Grade Math Homework</b> at 45. Show your work." : "🚗 Something in your garage turns over at <b>60</b>. Be ready." });
  else if (!returning) feed.push({ t: "todo", h: "📋 Survive your first <b>Performance Review</b> at 45." });
  // Mix them so every page has a bit of each: status, news, to-do, status, news, to-do...
  { const by = { status: [], news: [], todo: [] }; feed.forEach(f => by[f.t].push(f)); feed.length = 0;
    while (by.status.length || by.news.length || by.todo.length) ["status", "news", "todo"].forEach(k => { if (by[k].length) feed.push(by[k].shift()); }); }
  const acct = window.Account ? Account.status() : null; // optional cloud save (src/account.js)
  const TAG = { todo: "TO-DO", news: "NEWS", status: "STATUS" };
  const per = 3, pages = Math.max(1, Math.ceil(feed.length / per));
  const feedHtml = feed.length ? `<ul class="tp-feed" data-page="0" data-pages="${pages}">${feed.map((f, i) => `<li class="tp-fi ${f.t}" data-pg="${Math.floor(i / per)}"${i >= per ? " hidden" : ""}><span class="tp-ft">${TAG[f.t]}</span><span class="tp-fx">${f.h}${f.go ? ` <button type="button" class="tp-fgo" data-file-go="${f.go}">${f.cta} ▸</button>` : ""}</span></li>`).join("")}</ul>
          ${pages > 1 ? `<button type="button" class="tp-fmore" id="tp-fmore">MORE ▸ <span>1/${pages}</span></button>` : ""}` : "";
  return `
        <section class="tp-tile tp-file" aria-label="Your employee file">
          <div class="tp-tile-tag">YOUR EMPLOYEE FILE</div>
          <div class="tp-welcome">${head}</div>
          <p class="tp-welcome-sub">${esc(line)}</p>
          ${feedHtml}
          <div class="tp-stats">
            <div><b>${Math.floor(meta.bestAge || 40)}</b><span>oldest age</span></div>
            <div><b>${best ? best.toLocaleString("en-US") : "–"}</b><span>best score</span></div>
            <div><b>${(meta.coins || 0).toLocaleString("en-US")}k</b><span>401(k)</span></div>
            <button type="button" class="tp-stat-btn" id="title-file-ach" aria-label="Achievements: ${got} of ${all}. Open the list"><b>${got}/${all}</b><span>achievements ▸</span></button>
          </div>
          ${runs ? `<div class="tp-file-foot">${runs} shift${runs === 1 ? "" : "s"} worked</div>` : ""}
          ${acct ? `<button type="button" class="tp-acct${acct.in ? " in" : ""}" id="title-acct"><span class="tp-acct-ic">☁</span><span><b>${acct.in ? "CLOCKED IN" : "CLOCK IN"}</b> ${esc(acct.text)}</span><span class="tp-acct-go">▸</span></button>` : ""}
        </section>`;
}

// The pinned devlog memo on the title screen: latest post + build clock, read from the devlog's own files.
function fillTitleMemo() {
  const draw = () => {
    const el = document.getElementById("title-memo");
    const posts = (window.DEVLOG_POSTS || []).filter(p => !p.draft);
    if (!el || !posts.length) return;
    const p = posts[0];
    const esc = t => String(t || "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
    const no = (/^(\d+)/.exec(p.slug) || [])[1] || posts.length;
    const body = el.querySelector(".tp-memo-body");
    if (body) body.innerHTML = `
      ${p.cover ? `<img class="tp-memo-cover" src="devlog/${esc(p.cover)}" alt="">` : ""}
      <div class="tp-memo-no">MEMO ${String(no).padStart(2, "0")} · ${esc(p.version || "")}</div>
      <div class="tp-memo-title">${esc(p.title)}</div>
      ${(p.blurb || p.teaser) ? `<p class="tp-memo-sum">${esc(p.blurb || p.teaser)}</p>` : ""}`;
    // A short summary under the title fills the note (Rami, Nov 3). Styled here so it arrives even if index.html is cached.
    if (!document.getElementById("tp-memo-css")) {
      const st = document.createElement("style"); st.id = "tp-memo-css";
      st.textContent = `.tp-memo-title{margin-bottom:6px!important}.tp-memo-sum{margin:0 0 12px;font:500 13.5px/1.45 "Atkinson Hyperlegible",system-ui,sans-serif;color:#303750}
        .tp-memo{display:flex;flex-direction:column}.tp-memo-body{flex:1}`;
      document.head.appendChild(st);
    }
    const btn = document.getElementById("title-devlog-btn");
    if (btn) btn.onclickTarget = `devlog/?post=${p.slug}`;
  };
  if (window.DEVLOG_POSTS) draw();
  else if (!window._devlogPostsLoading) {
    window._devlogPostsLoading = true;
    const sc = document.createElement("script");
    sc.src = "devlog/posts.js?t=" + Date.now();
    sc.onload = draw;
    document.head.appendChild(sc);
  }
  // Build clock: how many playable builds, and how fresh the latest is.
  if (!window._devlogStats) {
    fetch("devlog/data/stats.json?t=" + Date.now(), { cache: "no-store" }).then(r => r.ok ? r.json() : null).then(d => { window._devlogStats = d; footer(); }).catch(() => {});
  } else footer();
  function footer() {
    const f = document.getElementById("title-memo-foot"), d = window._devlogStats;
    if (!f || !d || !d.builds || !d.builds.length) return;
    const last = new Date(d.builds[d.builds.length - 1].at), mins = Math.max(1, Math.round((Date.now() - last) / 60000));
    const ago = mins < 60 ? `${mins} min ago` : mins < 2880 ? `${Math.round(mins / 60)} h ago` : `${Math.round(mins / 1440)} days ago`;
    f.innerHTML = `${getVersionInfo().displayVersion} · <b>${d.builds.length}</b> builds · updated ${ago}`;
  }
}

// Title slideshow (src/data/title-art.js): crossfading key art with a slow push-in, behind the poster title.
// It sits outside the title menu so re-rendering the menu (picking a hero, opening settings) never restarts it.
window.TitleSlides = (() => {
  let root = null, idx = 0, timer = null, running = false;
  const phone = () => window.matchMedia && matchMedia("(orientation: portrait), (max-width: 760px)").matches;
  const still = () => window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  function build() {
    const A = window.TITLE_ART; if (!A || !A.slides.length) return null;
    if (phone() && A.slides.some(sl => sl.wideOnly)) A.slides = A.slides.filter(sl => !sl.wideOnly); // wide-only art stays off tall screens
    const host = document.getElementById("title-modal"); if (!host || !host.parentNode) return null;
    root = document.createElement("div");
    root.id = "title-slides"; root.setAttribute("aria-hidden", "true");
    root.style.setProperty("--ts-fade", A.fadeMs + "ms");
    root.style.setProperty("--ts-run", (A.holdMs + A.fadeMs * 2) + "ms");
    root.style.setProperty("--ts-zoom", A.zoom);
    root.innerHTML = A.slides.map((sl, i) => `<div class="ts-slide" data-i="${i}" data-move="${sl.move || "push"}"><div class="ts-img"></div></div>`).join("");
    host.parentNode.insertBefore(root, host);
    return root;
  }
  function paint(i) {
    const A = window.TITLE_ART, sl = A.slides[i], el = root.children[i], img = el.firstElementChild;
    // Phones and portrait tablets get the tall version of the scene when there is one (key art v2).
    const tall = phone() && sl.srcPortrait, src = tall ? sl.srcPortrait : sl.src;
    if (el.dataset.src !== src) { el.dataset.src = src; el.style.setProperty("--ts-src", `url("${src}")`); img.style.backgroundImage = `url("${src}")`; }
    const tablet = tall && window.innerWidth >= 700;
    const focus = (tablet && sl.focusTablet) || (tall && sl.focusPortrait) || sl.focus || "50% 50%";
    // Screens wider than the art show the whole picture, with a soft blurred copy filling the sides.
    const ultra = window.innerWidth / window.innerHeight > 1.9;
    el.classList.toggle("ultra", ultra);
    img.style.backgroundPosition = ultra ? "50% 50%" : focus;  // keep the subject in the crop on every screen
    if (sl.live && window.LiveScene) { // live scene: a canvas over the still picture, cropped the same way
      let cv = img.querySelector("canvas.ts-live");
      if (!cv) { cv = document.createElement("canvas"); cv.className = "ts-live"; img.appendChild(cv); }
      cv.style.objectPosition = ultra ? "50% 50%" : focus;
    }
    img.style.transformOrigin = focus;                          // and grow the motion out of that same point
    // Punch In only points at the time clock when the time clock is in the picture.
    const modal = document.getElementById("title-modal");
    if (modal) modal.dataset.pointer = sl.pointer ? "1" : "0";
    return el;
  }
  // Live scenes start when their slide shows and pause once it has faded out.
  const lives = {};
  function liveOn(i) {
    const sl = window.TITLE_ART.slides[i], el = root.children[i], cv = el.querySelector("canvas.ts-live");
    if (!sl.live || !cv || !window.LiveScene) return;
    if (!lives[i]) lives[i] = LiveScene.create(cv, sl.live, { still: still() }).catch(e => { console.warn("Live title scene skipped: " + e.message); return null; });
    else lives[i].then(s => s && !still() && s.play());
  }
  function liveOff(i, delay) {
    if (!lives[i]) return;
    setTimeout(() => { if (!root.children[i].classList.contains("on")) lives[i].then(s => s && s.pause()); }, delay || 0);
  }
  function show(i) {
    // The slide on its way out keeps its current framing while it fades, so nothing snaps.
    [...root.children].forEach(c => {
      if (!c.classList.contains("on")) return;
      const im = c.firstElementChild;
      im.style.transform = getComputedStyle(im).transform;
      c.classList.remove("on"); c.classList.add("leaving");
      liveOff([...root.children].indexOf(c), (window.TITLE_ART.fadeMs || 1800) + 100);
      setTimeout(() => { c.classList.remove("leaving"); im.style.transform = ""; }, (window.TITLE_ART.fadeMs || 1800) + 80);
    });
    const el = paint(i);
    el.classList.remove("leaving"); el.firstElementChild.style.transform = "";
    void el.offsetWidth; el.classList.add("on");
    liveOn(i);
    // warm up the next picture so the fade never shows a blank
    const n = (i + 1) % root.children.length, nx = window.TITLE_ART.slides[n];
    if (!root.children[n].dataset.src) { const im = new Image(); im.src = (phone() && nx.srcPortrait) || nx.src; }
  }
  let first = true, lastStage = "office";
  const homeLead = () => window.STAGE_ID === "home" || (typeof meta !== "undefined" && meta.stage === "home" && typeof homeUnlocked === "function" && homeUnlocked(meta));
  const homeIdx = () => window.TITLE_ART.slides.map((s, i) => s.stage === "home" ? i : -1).filter(i => i >= 0);
  function dropPre() { const pre = document.getElementById("title-slides-pre"); if (pre) pre.remove(); }
  function start() {
    if (!root && !build()) { dropPre(); return; }
    root.hidden = false;
    if (running) return;
    running = true;
    if (first) {
      // The very first slide appears with no fade, on top of the static copy index.html already painted (Fable review #4).
      first = false;
      const h = homeLead() ? homeIdx() : [];
      if (h.length) { // Nov 10: Maple Hollow players open on their town. The office pre-paint stays up until it has loaded.
        idx = h[Math.floor(Math.random() * h.length)];
        const sl = window.TITLE_ART.slides[idx], im = new Image(); let done = false;
        const go = () => { if (done) return; done = true; const el = root.children[idx]; el.classList.add("instant"); show(idx); requestAnimationFrame(() => requestAnimationFrame(() => { el.classList.remove("instant"); dropPre(); })); };
        im.onload = im.onerror = go; setTimeout(go, 1500); im.src = (phone() && sl.srcPortrait) || sl.src;
      } else {
        const el = root.children[idx]; el.classList.add("instant");
        show(idx);
        requestAnimationFrame(() => requestAnimationFrame(() => { el.classList.remove("instant"); dropPre(); }));
      }
    } else {
      // Nov 10: just switched to Maple Hollow? Open on one of its slides.
      if (homeLead() && lastStage !== "home") { const h = homeIdx(); if (h.length) idx = h[Math.floor(Math.random() * h.length)]; }
      show(idx);
    }
    lastStage = homeLead() ? "home" : "office";
    const A = window.TITLE_ART;
    // Random order (Nov 8, Rami): the first slide stays put (index.html pre-paints it so the screen is never blank),
    // then the rest play shuffled, reshuffled every time through, never the same slide twice in a row.
    const shuffled = except => { const o = A.slides.map((_, i) => i).filter(i => i !== except); for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } return o; };
    let order = A.shuffle === false ? null : shuffled(idx);
    if (order && homeLead()) order = homeIdx().filter(i => i !== idx).concat(order.filter(i => !homeIdx().includes(i))); // Maple Hollow art leads
    if (A.slides.length > 1) timer = setInterval(() => {
      if (!order) idx = (idx + 1) % A.slides.length;
      else { if (!order.length) { order = shuffled(idx); order.push(idx); } idx = order.shift(); }
      show(idx);
    }, A.holdMs + A.fadeMs);
  }
  function stop() {
    dropPre();
    Object.keys(lives).forEach(k => lives[k].then(sc => sc && sc.pause()));
    if (timer) clearInterval(timer); timer = null; running = false;
    if (root) root.hidden = true;
  }
  return { start, stop, still };
})();

function hideTitleModal() {
  if (window.TitleSlides) TitleSlides.stop();
  window.titleView = "main";
  const modal = document.getElementById("title-modal");
  if (modal) modal.classList.add("hidden");
}

