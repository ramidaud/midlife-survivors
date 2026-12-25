// Patch notes and Lore archive windows, moved out of src/ui.js (Dec 25) with no changes to how they work.
// Loaded just before ui.js. Everything here runs only when a window opens, and shares ui.js's globals (uiScene, menuNav...).

// ============================================================================
// VERSION TRACKING & PATCH NOTES MODAL (`#changelog-modal`)
// ============================================================================
function openChangelogModal(scene) {
  window.changelogModalOpen = true;
  if (changelogArchiveState === "failed") changelogArchiveState = "idle"; // try again on a fresh open
  const modal = document.getElementById("changelog-modal");
  if (!modal) return;
  modal.classList.remove("hidden");
  renderChangelogModal(scene || uiScene);
}

function closeChangelogModal(scene) {
  window.changelogModalOpen = false;
  const modal = document.getElementById("changelog-modal");
  if (modal) modal.classList.add("hidden");
  const sc = scene || uiScene;
  if (titleOpen) {
    renderTitleModal(sc, "#title-changelog-btn");
  } else if (paused) {
    renderPauseModal(sc, 6);
  } else {
    window.menuNav.refresh();
  }
}

// ============================================================================
// MYTHOS, SUBJECT DOSSIERS & SCENARIO LORE ARCHIVE MODAL (`#lore-modal`)
// ============================================================================
function openLoreModal(scene, tab) {
  window.loreModalOpen = true;
  if (tab) currentLoreTab = tab;
  const modal = document.getElementById("lore-modal");
  if (!modal) return;
  modal.classList.remove("hidden");
  renderLoreModal(scene || uiScene, currentLoreTab);
}

function closeLoreModal(scene) {
  window.loreModalOpen = false;
  const modal = document.getElementById("lore-modal");
  if (modal) modal.classList.add("hidden");
  const sc = scene || uiScene;
  if (titleOpen) {
    renderTitleModal(sc, "#title-lore-btn");
  } else if (paused) {
    renderPauseModal(sc, 5);
  } else {
    window.menuNav.refresh();
  }
}

function renderLoreModal(scene, tab, keepSelector) {
  const modal = document.getElementById("lore-modal");
  if (!modal) return;
  currentLoreTab = tab || currentLoreTab || "mythos";
  const lore = window.GAME_LORE || {};
  let contentHtml = "";

  if (currentLoreTab === "mythos") {
    const wm = lore.worldMythos || { title: "THE GREAT COMPOUNDING", subtitle: "", chapters: [] };
    contentHtml = (wm.chapters || []).map(ch => `
      <div class="lore-card">
        <div class="lore-card-head">
          <span class="lore-card-code">FORM W-40 · MYTHOS</span>
        </div>
        <div class="lore-card-title">${ch.heading}</div>
        <div class="lore-card-body">${ch.body}</div>
      </div>
    `).join("");
  } else if (currentLoreTab === "subjects") {
    const subjMap = lore.subjects || {};
    contentHtml = Object.keys(subjMap).map(k => {
      const s = subjMap[k];
      return `
        <div class="lore-card">
          <div class="lore-card-head">
            <span class="lore-card-code">${s.code}</span>
            <span class="changelog-date">${s.realName}</span>
          </div>
          <div class="lore-card-title">${s.icon} ${s.name} (${s.archetype})</div>
          <div class="lore-card-body">${s.backstory}</div>
          <div class="lore-card-meta"><b>Signature relic:</b> ${s.relic}</div>
          <div class="lore-card-meta"><b>Edge:</b> ${s.edge}</div>
          <div class="lore-card-quote">${s.quote}</div>
        </div>
      `;
    }).join("");
  } else if (currentLoreTab === "scenarios") {
    const scList = lore.scenarios || [];
    contentHtml = scList.map(sc => {
      const mList = (sc.manifestations || []).map(m => `<li>${m}</li>`).join("");
      return `
        <div class="lore-card">
          <div class="lore-card-head">
            <span class="lore-card-code">${sc.code}</span>
            <span class="changelog-date">${sc.subtitle}</span>
          </div>
          <div class="lore-card-title">${sc.name}</div>
          <div class="lore-card-body">${sc.lore}</div>
          <ul class="changelog-notes">${mList}</ul>
          <div class="lore-card-meta"><b>Survival note:</b> ${sc.survivalTip}</div>
        </div>
      `;
    }).join("");
  } else if (currentLoreTab === "bosses") {
    const bList = lore.bosses || [];
    contentHtml = bList.map(b => `
      <div class="lore-card">
        <div class="lore-card-head">
          <span class="lore-card-code">MILESTONE · AGE ${b.age}</span>
          <span class="changelog-date">${b.stage}</span>
        </div>
        <div class="lore-card-title">${b.name}</div>
        <div class="lore-card-body">${b.lore}</div>
      </div>
    `).join("");
  }

  modal.innerHTML = `
    <div class="modal-card lore-box ms-sheet ms-b8">
      <div class="ms-sheet-strip">RECORDS · RE: <b>Office history</b></div>
      <h2 class="ms-sheet-title">LORE</h2>
      <p class="ms-sheet-help">How the Great Compounding started, who you play, and who's waiting at each age.</p>
      <div class="lore-tabs" role="tablist">
        ${[["mythos", "MYTHOS"], ["subjects", "PEOPLE"], ["scenarios", "LIFE STAGES"], ["bosses", "BOSSES"]]
          .map(([k, l]) => `<button class="lore-tab-btn ${currentLoreTab === k ? "active" : ""}" data-ltab="${k}" role="tab" aria-selected="${currentLoreTab === k}">${l}</button>`).join("")}
      </div>
      <div class="lore-content">${contentHtml}</div>
      <div class="ms-sheet-actions"><button class="ms-btn primary" id="lore-close-btn"><span class="ms-btn-label">BACK</span></button></div>
      <div class="ms-legend"><span><kbd>◀▶</kbd>tabs</span><span><kbd>Esc</kbd>back</span></div>
    </div>
  `;

  modal.querySelectorAll("[data-ltab]").forEach(btn => {
    const t = btn.dataset.ltab;
    bindNavItem(btn, 0, () => {
      sfx("pick");
      renderLoreModal(scene, t, `[data-ltab="${t}"]`);
    });
  });

  bindNavItem(document.getElementById("lore-close-btn"), 1, () => {
    sfx("pick");
    closeLoreModal(scene);
  }, !keepSelector);

  window.menuNav.refresh(keepSelector || "#lore-close-btn");
}

// Only the newest 8 notes ship with version.js. The rest sit in changelog-archive.js, fetched the first time
// this window opens (Dec 24 speed pass). Offline or a failed load keeps the newest 8 and a short note.
let changelogArchiveState = "idle"; // idle | loading | ready | failed
function loadChangelogArchive(done) {
  if (changelogArchiveState === "ready" || changelogArchiveState === "loading") return;
  changelogArchiveState = "loading";
  const tag = document.createElement("script");
  tag.src = "src/data/changelog-archive.js?v=" + (window.BUILD || 0);
  tag.onload = () => {
    const more = window.GAME_CHANGELOG_ARCHIVE;
    if (Array.isArray(more) && window.GAME_VERSION && Array.isArray(GAME_VERSION.changelog)) {
      GAME_VERSION.changelog = GAME_VERSION.changelog.concat(more);
      changelogArchiveState = "ready";
    } else changelogArchiveState = "failed";
    done();
  };
  tag.onerror = () => { changelogArchiveState = "failed"; tag.remove(); done(); };
  document.head.appendChild(tag);
}

function renderChangelogModal(scene) {
  const modal = document.getElementById("changelog-modal");
  if (!modal) return;
  if (changelogArchiveState === "idle") {
    loadChangelogArchive(() => { if (window.changelogModalOpen) renderChangelogModal(scene); });
  }
  const verInfo = getVersionInfo();
  const olderNote = changelogArchiveState === "loading" ? "Loading older notes..."
    : changelogArchiveState === "failed" ? "Older notes need a connection. Showing the newest ones." : "";
  const entriesHtml = (verInfo.changelog || []).map((entry, idx) => {
    const notesHtml = (entry.where ? `<li><b>${entry.where}</b></li>` : "") + (entry.highlights || []).map(h => `<li>${h}</li>`).join("");
    return `
      <div class="changelog-entry ${idx === 0 ? "latest" : ""}">
        <div class="changelog-header">
          <span class="changelog-ver">${entry.ver}${idx === 0 ? " · YOU'RE HERE" : ""}</span>
          <span class="changelog-date">${entry.date}</span>
        </div>
        <div class="changelog-title">${entry.title}</div>
        <ul class="changelog-notes">${notesHtml}</ul>
      </div>
    `;
  }).join("");

  modal.innerHTML = `
    <div class="modal-card changelog-box ms-sheet ms-b8">
      <div class="ms-sheet-strip">IT · RE: <b>Patch notes</b></div>
      <h2 class="ms-sheet-title">PATCH NOTES</h2>
      <p class="ms-sheet-help">You're on ${verInfo.displayVersion}, updated ${verInfo.lastUpdated}. Newest first.</p>
      <div class="changelog-list">${entriesHtml}${olderNote ? `<p class="ms-sheet-help changelog-older">${olderNote}</p>` : ""}</div>
      <div class="ms-sheet-actions"><button class="ms-btn primary" id="changelog-close-btn"><span class="ms-btn-label">BACK</span></button></div>
      <div class="ms-legend"><span><kbd>Esc</kbd>back</span></div>
    </div>
  `;

  bindNavItem(document.getElementById("changelog-close-btn"), 0, () => {
    sfx("pick");
    closeChangelogModal(scene);
  }, true);

  window.menuNav.refresh("#changelog-close-btn");
}

