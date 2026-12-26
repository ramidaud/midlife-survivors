// "Chameleon + Corporate Satire" HTML/CSS UI & Universal Menu Navigation Manager (`src/ui.js`).
// Supports full Keyboard Arrow/WASD + Space/Enter navigation, Game Controller D-Pad/Stick navigation,
// and Mobile Touch Controls (Floating Action Dock + On-Screen Virtual Touch Joystick).

const UPGRADE_META = {
  "Unlock: The TV Remote":         { icon: "📺", tag: "NEW WEAPON",      rarity: "unlock" },
  "Universal Remote":              { icon: "🔁", tag: "CHANNEL SURF",    rarity: "common" },
  "Unlock: Spreadsheet":           { icon: "📊", tag: "NEW WEAPON",      rarity: "unlock" },
  "More Columns":                  { icon: "➕", tag: "CELL FORMAT",     rarity: "common" },
  "Unlock: Podcast at 2x":         { icon: "🎧", tag: "NEW WEAPON",      rarity: "unlock" },
  "Playback Speed":                { icon: "⏩", tag: "SPEED LISTEN",    rarity: "common" },
  "EVOLVE: Smart TV":              { icon: "📡", tag: "✨ EVOLUTION",   rarity: "evo" },
  "EVOLVE: Pivot Table":           { icon: "🧮", tag: "✨ EVOLUTION",   rarity: "evo" },
  "EVOLVE: Binge Mode":            { icon: "🍿", tag: "✨ EVOLUTION",   rarity: "evo" },
  "Extra Shot":                    { icon: "☕", tag: "CAFFEINE PERK",   rarity: "common" },
  "Dark Roast":                    { icon: "🫘", tag: "ESPRESSO GRADE",  rarity: "common" },
  "Long Pour":                     { icon: "🥤", tag: "RANGE MEMO",      rarity: "common" },
  "Unlock: Dad Joke":              { icon: "😂", tag: "NEW WEAPON",      rarity: "unlock" },
  "Louder Groan":                  { icon: "📢", tag: "CRINGE AMP",      rarity: "common" },
  'Unlock: "No."':                 { icon: "🛑", tag: "NEW WEAPON",      rarity: "unlock" },
  "Firm Boundaries":               { icon: "🚧", tag: "HR POLICY",       rarity: "common" },
  "Comfortable Shoes":             { icon: "👟", tag: "ORTHOTIC PERK",   rarity: "passive" },
  "Good Night's Sleep":            { icon: "😴", tag: "RARE MIRACLE",    rarity: "passive" },
  "Annual Checkup":                { icon: "🩺", tag: "COPAY HEAL",      rarity: "passive" },
  "Reading Glasses":               { icon: "👓", tag: "2.0x MAGNIFIER",  rarity: "passive" },
  "Executive Delegation":          { icon: "📊", tag: "SENIOR TIER",     rarity: "unlock" },
  "Titanium Knees":                { icon: "🦿", tag: "BIONIC PERK",     rarity: "passive" },
  "EVOLVE: Cold Brew Concentrate": { icon: "⚡☕", tag: "✨ EVOLUTION",   rarity: "evo" },
  "EVOLVE: Unhinged Pun Storm":    { icon: "🌩️😂", tag: "✨ EVOLUTION",   rarity: "evo" },
  "EVOLVE: Healthy Boundaries":    { icon: "🛡️🛑", tag: "✨ EVOLUTION",   rarity: "evo" },
  "Leftover Friday Pizza":         { icon: "🍕", tag: "BOOST", rarity: "boost" },
  "PTO Day":                       { icon: "🌴", tag: "BOOST", rarity: "boost" },
  "Fanny Pack":                    { icon: "👝", tag: "BOOST", rarity: "boost" },
  "Standing Desk":                 { icon: "🧍", tag: "BOOST", rarity: "boost" },
  "Focus Block":                   { icon: "📅", tag: "BOOST", rarity: "boost" },
  "HR Appreciation Snacks":        { icon: "🥨", tag: "BOOST", rarity: "boost" }
};

if (window.LOADOUT_META) Object.assign(UPGRADE_META, window.LOADOUT_META); // the loadout-expansion cards (src/data/loadout.js)

// ---------- Loadout styles and slots (Nov 4) ----------
// A tiny pixel glyph for each play style: a plus (Healing), a shield (Shield), a lightning bolt (Offense), a brick wall (Defense).
const STYLE_GLYPHS = {
  healing: ["..##..", "..##..", "######", "######", "..##..", "..##.."],
  shield:  ["######", "#....#", "#.##.#", "#.##.#", ".#..#.", "..##.."],
  offense: ["...##.", "..##..", ".#####", "#####.", "..##..", ".##..."],
  defense: ["###.##", "......", "#.####", "......", "###.##", "......"]
};
function styleGlyph(cat, px) {
  const B = window.LOADOUT_ICONS && LOADOUT_ICONS.badges, bi = B && B.map[cat];
  if (window.USE_PIXEL_ICONS && bi !== undefined) { // ChatGPT's 12 px badges (Nov 4); px 2 = 12 px, the art's own size
    const s = 6 * (px || 2);
    return `<span class="style-glyph" style="display:inline-block;width:${s}px;height:${s}px;background:url(${B.image}?v=${window.BUILD || 1}) -${bi * s}px 0/${B.columns * s}px ${s}px;image-rendering:pixelated" aria-hidden="true"></span>`;
  }
  const g = STYLE_GLYPHS[cat]; if (!g) return "";
  const p = px || 2, rects = [];
  g.forEach((row, y) => [...row].forEach((ch, x) => { if (ch === "#") rects.push(`<rect x="${x}" y="${y}" width="1" height="1"/>`); }));
  return `<svg class="style-glyph" width="${6 * p}" height="${6 * p}" viewBox="0 0 6 6" shape-rendering="crispEdges" fill="currentColor" aria-hidden="true">${rects.join("")}</svg>`;
}
window.styleGlyph = styleGlyph;
function ensureLoadoutCss() {
  if (document.getElementById("loadout-css")) return;
  const st = document.createElement("style"); st.id = "loadout-css";
  st.textContent = `
.perk-card{position:relative}
.perk-card[data-style]::before{content:"";position:absolute;left:6px;right:6px;top:0;height:4px;border-radius:0 0 3px 3px;background:var(--sc)}
.perk-style{position:absolute;top:-10px;right:8px;display:inline-flex;align-items:center;gap:4px;padding:3px 6px 3px 5px;border-radius:3px;background:var(--sc);color:var(--sink);font:9px/1 Silkscreen,monospace;letter-spacing:.05em;box-shadow:2px 2px 0 rgba(0,0,0,.45);z-index:2}
.perk-card:hover .perk-style,.perk-card.selected .perk-style{transform:translateY(-2px) rotate(-2deg)}
.perk-style .style-glyph{display:block}
.lo-build{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:6px 14px;margin:0 0 14px}
.lo-row{display:flex;align-items:center;gap:4px}
.lo-row b{font:9px Silkscreen,monospace;color:var(--ms-muted,#B8C0D4);letter-spacing:.05em;margin-right:3px}
.lo-slot .px-icon{display:block}
.lo-slot{position:relative;width:26px;height:26px;display:inline-flex;align-items:center;justify-content:center;font-size:15px;line-height:1;background:rgba(23,28,53,.88);border:1px solid rgba(131,168,154,.35);border-radius:4px;box-shadow:inset 0 -3px 0 var(--sc,transparent)}
.lo-slot.empty{border-style:dashed;border-color:rgba(184,192,212,.28);background:rgba(23,28,53,.4)}
.lo-slot.evo{border-color:#EF9347;box-shadow:inset 0 -3px 0 var(--sc,transparent),0 0 6px rgba(239,147,71,.6)}
.lo-tally{display:flex;gap:6px}
.lo-tally span{display:inline-flex;align-items:center;gap:3px;font:9px Silkscreen,monospace;color:var(--sc)}
.vs-hud .vs-loadout{flex-direction:column;align-items:flex-start;gap:3px}
.vs-hud .vs-loadout .lo-row{gap:3px}
.vs-hud .vs-loadout .lo-slot{width:22px;height:22px;font-size:13px;padding:0}
.vs-hud .vs-loadout .lo-slot.empty{opacity:.55}
@media (max-width:760px){.vs-hud .vs-loadout .lo-slot{width:18px;height:18px;font-size:11px;border-radius:3px}.vs-hud .vs-loadout .lo-row{gap:2px}.perk-cards-grid{gap:14px!important}.perk-style{top:-8px;font-size:8px}.lo-slot{width:22px;height:22px;font-size:13px}.lo-build{gap:5px 10px;margin-bottom:12px}}`;
  document.head.appendChild(st);
}
// Your 6 weapon slots and 6 passive slots, filled or empty, each underlined in its style color.
function loadoutSlotsHtml(opts) {
  const L = window.LOADOUT; if (!L || !stats) return "";
  const h = L.held(stats), o = opts || {};
  const slotName = (it, evo) => { const n = ((SLOT_CARDS[it.id] || [])[evo ? 1 : 0] || "").replace(/^(Unlock|EVOLVE):\s*/, ""), w = heroWas(n); // Dec 11: floppy renames show the real name too
    return n ? ` · ${heroWord(n)}${w ? ` (${w})` : ""}` : ""; };
  const slot = (it, evo) => `<span class="lo-slot${evo ? " evo" : ""}" style="--sc:${L.cats[it.cat].color}" title="${L.cats[it.cat].label}${slotName(it, evo)}">${slotIcon(it, evo, o.labels ? 22 : 16)}</span>`;
  const empty = n => Array.from({ length: Math.max(0, n) }, () => `<span class="lo-slot empty"></span>`).join("");
  const wpn = h.weapons.map(w => slot(w, w.evo && w.evo(stats))).join("") + empty(L.weaponSlots - h.weapons.length);
  const pas = h.passives.map(p => slot(p, false)).join("") + empty(L.passiveSlots - h.passives.length);
  let tally = "";
  if (o.tally) {
    const n = {}; h.weapons.concat(h.passives).forEach(it => { n[it.cat] = (n[it.cat] || 0) + 1; });
    tally = `<div class="lo-tally">${Object.keys(L.cats).filter(c => n[c]).map(c => `<span style="--sc:${L.cats[c].color}">${styleGlyph(c, 2)}${n[c]}</span>`).join("")}</div>`;
  }
  return `<div class="lo-row">${o.labels ? "<b>WEAPONS</b>" : ""}${wpn}</div><div class="lo-row">${o.labels ? "<b>PASSIVES</b>" : ""}${pas}</div>${tally}`;
}
window.loadoutSlotsHtml = loadoutSlotsHtml;

// Pixel icon from the ChatGPT atlases (src/data/ui-icons.js), or the emoji if there isn't one.
// size: displayed pixels (the atlases are 32px per icon; whole-number multiples stay crisp).
function atlasIcon(I, idx, size) {
  const s = size || 32, col = idx % I.columns, row = Math.floor(idx / I.columns);
  return `<span class="px-icon" style="width:${s}px;height:${s}px;background-image:url(${I.image}?v=${window.BUILD || 1});` +
    `background-size:${I.columns * s}px ${I.rows * s}px;background-position:-${col * s}px -${row * s}px" role="img" aria-label=""></span>`;
}
// Single-image icons (ChatGPT, Nov 5): Lounge weapons. Keyed by weapon id (HUD) and card name (level-up cards).
const SOLO_ICONS = { micDrop: "assets/weapons/icon-mic-drop-v1-alpha.png", sayCheese: "assets/weapons/icon-say-cheese-v1-alpha.png" };
const SOLO_CARDS = { "Unlock: Mic Drop": "micDrop", "Encore": "micDrop", "Unlock: Say Cheese": "sayCheese", "Burst Mode": "sayCheese" };
const soloIcon = (id, size) => { const s = size || 32; return `<img class="px-icon" src="${SOLO_ICONS[id]}?v=${window.BUILD || 1}" width="${s}" height="${s}" style="image-rendering:pixelated" alt="">`; };
function pixelIcon(kind, id, emoji, size) {
  if (kind === "card" && SOLO_CARDS[id] && window.USE_PIXEL_ICONS) return soloIcon(SOLO_CARDS[id], size);
  if (kind === "char" && id === "coldWarCowboy") { const s = size || 32; return `<img class="px-icon" src="assets/characters/cold-war-cowboy-badge-v3.png?v=${window.BUILD || 1}" width="${s}" height="${s}" style="image-rendering:pixelated" alt="">`; }
  const I = window.UI_ICONS, L = window.LOADOUT_ICONS;
  if (!window.USE_PIXEL_ICONS || !I) return emoji;
  if (kind !== "char" && I.cards[id] === undefined && L && L.cards[id] !== undefined) return atlasIcon(L, L.cards[id], size); // loadout expansion cards
  const idx = kind === "char" ? I.characters[id] : (I.cards[id] ?? (emoji ? undefined : I.fallback));
  if (idx === undefined) return emoji;
  return atlasIcon(I, idx, size);
}
// "Pairs with" notes on level-up cards (Gemini Argon review, Nov 4): which passive evolves which weapon.
// Matches the evolution rules in src/data/upgrades.js and src/data/loadout.js. Add a line here with each new evolution.
const EVO_PAIRS = [
  ["comfyShoes", "unlockRemote", "TV Remote"], ["comfyShoes", "unlockNo", '"No."'], ["comfyShoes", "unlockChair", "Office Chair"],
  ["readingGlasses", "unlockSheet", "Spreadsheet"], ["readingGlasses", "unlockJoke", "Dad Joke"],
  ["goodSleep", "unlockPodcast", "Podcast"], ["goodSleep", null, "Coffee Splash"],
  ["mealPrep", "unlockCasserole", "Mom's Spaghetti"], ["cardigan", "unlockPhones", "Headphones"], ["bifocals", "unlockReplyAll", "Reply-All"],
  ["lumbar", "unlockOoo", "Out-of-Office"], ["fitnessTracker", "unlockSticky", "Sticky Notes"], ["multivitamin", "unlockThermo", "Thermostat Wars"]
];
// Weapon upgrade cards get the hint too (Nov 4, Rami: Ben starts with the Floppy Disk, so he never saw its Unlock card).
const EVO_UPGRADE_PASSIVE = {
  extraShot: "goodSleep", darkRoast: "goodSleep", longPour: "goodSleep", louderGroan: "readingGlasses", firmBoundaries: "comfyShoes",
  universalRemote: "comfyShoes", moreColumns: "readingGlasses", playbackSpeed: "goodSleep", secondHelping: "mealPrep", activeNoise: "cardigan",
  wd40: "comfyShoes", ccEveryone: "bifocals", extendedLeave: "lumbar", bulkPack: "fitnessTracker", crankAc: "multivitamin"
};
function evoPairNote(up) {
  if (!up || up.isEvolution) return "";
  const passiveId = EVO_UPGRADE_PASSIVE[up.id];
  if (passiveId) {
    const pas = (window.UPGRADES || []).find(u => u.id === passiveId);
    const have = typeof stats !== "undefined" && stats && typeof getRank === "function" && getRank(stats, passiveId) > 0;
    return pas ? "Pairs with " + pas.name + (have ? " ✓" : "") : "";
  }
  const asPassive = EVO_PAIRS.filter(p => p[0] === up.id).map(p => p[2]);
  // Nov 4 (Rami): "Evolves Mom's Spaghetti" on Meal Prep read like the card WAS the spaghetti. Say "pairs with" instead.
  if (asPassive.length) return "Pairs with " + asPassive.join(", ");
  const asWeapon = EVO_PAIRS.find(p => p[1] === up.id);
  if (asWeapon) { const pas = (window.UPGRADES || []).find(u => u.id === asWeapon[0]); return pas ? "Pairs with " + pas.name : ""; }
  return "";
}

// "Evolves next" notes (Nov 8, Rami picked A): try the card on a copy of your stats and see whether it
// unlocks an evolution now, or would after one more pick of the same card. Teaches "level your weapons
// and evolve them" instead of filling all six slots with weak ones. Boosts and evolutions are skipped.
function evoNextNote(up) {
  try {
    if (!up || up.isEvolution || up.isConsumable || typeof stats === "undefined" || !stats || !up.apply) return "";
    const evos = (window.UPGRADES || []).filter(u => u.isEvolution && u.when);
    const ready = s => new Set(evos.filter(u => { try { return u.when(s); } catch (e) { return false; } }).map(u => u.id));
    const copy = s => { let c; try { c = structuredClone(s); } catch (e) { c = Object.assign({}, s); } c.perkRanks = Object.assign({}, s.perkRanks || {}); return c; };
    const before = ready(stats);
    const once = copy(stats); up.apply(once);
    const now = evos.find(u => ready(once).has(u.id) && !before.has(u.id));
    if (now) return { soon: false, name: now.name.replace(/^EVOLVE:\s*/, "") };
    if (up.when && !up.when(once)) return "";
    const twice = copy(once); up.apply(twice);
    const later = evos.find(u => ready(twice).has(u.id) && !before.has(u.id));
    return later ? { soon: true, name: later.name.replace(/^EVOLVE:\s*/, "") } : "";
  } catch (e) { return ""; }
}

// HUD and build-screen slot icons: which atlas card stands for each loadout item (and its evolution).
const SLOT_CARDS = {
  coffee: ["Extra Shot", "EVOLVE: Cold Brew Concentrate"], dadJoke: ["Unlock: Dad Joke", "EVOLVE: Unhinged Pun Storm"],
  wordNo: ['Unlock: "No."', "EVOLVE: Healthy Boundaries"], remote: ["Unlock: The TV Remote", "EVOLVE: Smart TV"],
  sheet: ["Unlock: Spreadsheet", "EVOLVE: Pivot Table"], podcast: ["Unlock: Podcast at 2x", "EVOLVE: Binge Mode"],
  casserole: [null, "EVOLVE: Potluck"], headphones: [null, "EVOLVE: Do Not Disturb"], officeChair: [null, "EVOLVE: Executive Swivel"],
  replyAll: [null, "EVOLVE: Company-Wide Memo"], outOfOffice: [null, "EVOLVE: Sabbatical"], stickyNotes: [null, "EVOLVE: Wall of Post-its"],
  thermostat: [null, "EVOLVE: Polar Vortex"],
  comfyShoes: ["Comfortable Shoes"], goodSleep: ["Good Night's Sleep"], readingGlasses: ["Reading Glasses"], titaniumKnees: ["Titanium Knees"],
  execDelegation: ["Executive Delegation"], multivitamin: ["Multivitamin"], mealPrep: ["Meal Prep Sunday"], cardigan: ["Cardigan"],
  lumbar: ["Lumbar Support"], fitnessTracker: ["Fitness Tracker"], bifocals: ["Bifocals"]
};
function slotIcon(it, evo, size) {
  const emoji = evo ? it.evoIcon : it.icon, L = window.LOADOUT_ICONS;
  if (!window.USE_PIXEL_ICONS) return emoji;
  if (SOLO_ICONS[it.id]) return soloIcon(it.id, size);
  if (!evo && L && L.hud[it.id] !== undefined) return atlasIcon(L, L.hud[it.id], size); // the new weapons' framed HUD tiles
  const name = (SLOT_CARDS[it.id] || [])[evo ? 1 : 0];
  return name ? pixelIcon("card", name, emoji, size) : emoji;
}
window.pixelIcon = pixelIcon;

// Ben's boomerang is a Floppy Disk, so the Remote's cards are renamed while you play him (Nov 3).
function heroWord(t) {
  if (!t || typeof stats === "undefined" || !stats || !stats.floppy) return t;
  return String(t).replace(/The TV Remote/g, "The Floppy Disk").replace(/TV Remote/g, "Floppy Disk").replace(/Smart TV/g, "Zip Drive")
    .replace(/Universal Remote/g, "Double Density").replace(/remotes/g, "disks").replace(/Remote/g, "Floppy").replace(/remote/g, "disk");
}
window.heroWord = heroWord;
// Dec 11 (Rami): under a floppy rename, show the card's real name too, so "Double Density" also reads "Universal Remote".
function heroWas(t) {
  if (!t || heroWord(t) === t) return "";
  return String(t).replace(/^(Unlock|EVOLVE):\s*/, "");
}
window.heroWas = heroWas;
const heroWasHtml = t => { const w = heroWas(t); return w ? `<span class="perk-was">${w}</span>` : ""; };

const CHAR_ICONS = {
  officeWorker: "☕",
  photographer: "⚽", // The Soccer Dad
  gradStudent: "🎓",
  coldWarCowboy: "🤠"
};

const THEME_LABELS = [
  "CORP-OS v1.98 // 16-BIT PIXEL",
  "SANCTUARY HR // DIABLO 3/4",
  "MIDLIFE ROYALE // AAA 3D"
];

const VIEW_SHORT_NAMES = [
  "👾 16-Bit Retro",
  "🕯️ Diablo 3/4 Indie",
  "🚀 Fortnite AAA 3D"
];

let uiScene = null;

window.rebindState = null;
window.controlsModalOpen = false;
window.changelogModalOpen = false;
window.loreModalOpen = false;
let currentLoreTab = "mythos";
let gamepadConnectedFlag = false;

function getVersionInfo() {
  return window.GAME_VERSION || {
    version: "1.8.20",
    displayVersion: "V. 1.8.20",
    lastUpdated: "Oct 30, 2026",
    codename: "Mythos & Lore Edition",
    build: 20,
    changelog: []
  };
}

// ============================================================================
// UNIVERSAL MENU FOCUS & NAVIGATION MANAGER (`window.menuNav`)
// Lets players arrow through EVERY modal with Arrow Keys, WASD, Mouse, Touch, or Controller!
// ============================================================================
window.menuNav = {
  focusedEl: null,

  getActiveModal() {
    const order = ["comfort-modal", "account-modal", "lore-modal", "changelog-modal", "controls-modal", "settings-modal", "bonus-modal", "lounge-modal", "levelup-modal", "pause-modal", "retire80-modal", "gameover-modal", "title-modal"];
    for (const id of order) {
      const el = document.getElementById(id);
      if (el && !el.classList.contains("hidden")) return el;
    }
    return null;
  },

  getRows(modal) {
    if (!modal) return [];
    const items = Array.from(modal.querySelectorAll(".nav-item:not([disabled])"));
    // The title screen also reaches the site's top bar (Nov 5, Rami: "you can't fully navigate the title screen with a controller").
    if (modal.id === "title-modal") document.querySelectorAll(".ms-nav .nav-item:not([disabled])").forEach(el => { if (el.offsetParent !== null) items.push(el); });
    const rowMap = new Map();
    items.forEach(el => {
      const r = Number(el.dataset.navRow || 0);
      if (!rowMap.has(r)) rowMap.set(r, []);
      rowMap.get(r).push(el);
    });
    return Array.from(rowMap.keys()).sort((a, b) => a - b).map(k => rowMap.get(k));
  },

  focus(el, playSound = false, noScroll = false) {
    const modal = this.getActiveModal();
    if (!modal || !el) return;
    document.querySelectorAll(".nav-focused").forEach(n => n.classList.remove("nav-focused")); // clear stale highlights in closed menus too
    this.focusedEl = el;
    el.classList.add("nav-focused");
    if (el.classList.contains("perk-card")) {
      modal.querySelectorAll(".perk-card").forEach((c, idx) => {
        const isMatch = c === el;
        c.classList.toggle("selected", isMatch);
        if (isMatch && window.levelMenu) window.levelMenu.sel = idx;
        if (isMatch) { const pk = document.getElementById("lv-pick"), nm = c.querySelector(".perk-name"); // B1: PICK names the card you're on
          if (pk && nm && !pk.disabled) pk.querySelector(".ms-btn-sub").textContent = (nm.firstChild ? nm.firstChild.textContent : nm.textContent).replace(/^Unlock:\s*/, "").trim(); }
      });
    }
    if (!noScroll) try { el.scrollIntoView({ block: "nearest", inline: "nearest" }); } catch (e) {} // mouse hover never scrolls (Nov 4)
    if (playSound) sfx("move");
  },

  refresh(defaultSelector, noScroll) {
    const modal = this.getActiveModal();
    if (!modal) { this.focusedEl = null; return; }
    const all = Array.from(modal.querySelectorAll(".nav-item:not([disabled])"));
    if (!all.length) { this.focusedEl = null; return; }
    let target = null;
    if (defaultSelector) target = modal.querySelector(defaultSelector);
    if (!target || target.disabled) {
      target = modal.querySelector(".nav-default:not([disabled])") || all[0];
    }
    this.focus(target, false, noScroll);
  },

  // Spatial menu movement (Nov 5 controller pass; Rami on iPad + TV: the cursor "jumps around", PUNCH IN is hard to
  // reach, the shop only goes left/right and the Shift Ended screen won't scroll). A direction now moves to whatever is
  // visually that way on screen; if nothing is, the page scrolls instead. Left/Right on a setting row still cycles it.
  navItems(modal) {
    const items = Array.from(modal.querySelectorAll(".nav-item:not([disabled])"));
    if (modal.id === "title-modal") document.querySelectorAll(".ms-nav .nav-item:not([disabled])").forEach(el => items.push(el));
    return items.filter(el => { if (el.offsetParent === null || el.getAttribute("aria-current") === "page") return false; const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; });
  },
  scrollerFor(el, modal) {
    for (let n = el; n && n !== document.body; n = n.parentElement) {
      const cs = getComputedStyle(n);
      if (/(auto|scroll)/.test(cs.overflowY) && n.scrollHeight > n.clientHeight + 4) return n;
      if (n === modal) break;
    }
    return modal.scrollHeight > modal.clientHeight + 4 ? modal : null;
  },
  move(dir) {
    const modal = this.getActiveModal();
    if (!modal) return false;
    const items = this.navItems(modal);
    if (!items.length) return false;
    const cur = this.focusedEl && items.includes(this.focusedEl) ? this.focusedEl : null;
    if (!cur) { this.focus(modal.querySelector(".nav-default:not([disabled])") || items[0], true); return true; }

    if ((dir === "left" || dir === "right") && cur.dataset.optCycle) { this.activate(dir); return true; } // setting rows cycle

    const a = cur.getBoundingClientRect(), ax = a.left + a.width / 2, ay = a.top + a.height / 2;
    const horiz = dir === "left" || dir === "right", sign = (dir === "right" || dir === "down") ? 1 : -1;
    let best = null, bestScore = Infinity;
    for (const el of items) {
      if (el === cur) continue;
      const b = el.getBoundingClientRect(), bx = b.left + b.width / 2, by = b.top + b.height / 2;
      const main = horiz ? (bx - ax) * sign : (by - ay) * sign;          // how far in the pressed direction
      const edgeGap = horiz ? (sign > 0 ? b.left - a.right : a.left - b.right) : (sign > 0 ? b.top - a.bottom : a.top - b.bottom);
      if (main <= 4 || edgeGap < -Math.min(a.height, b.height) * 0.5) continue; // not actually that way
      if (horiz && Math.abs(by - ay) > Math.max(a.height, b.height) * 1.2) continue; // sideways means roughly the same line
      const side = horiz ? Math.abs(by - ay) : Math.abs(bx - ax);         // how far off to the side
      const overlap = horiz ? !(b.bottom < a.top || b.top > a.bottom) : !(b.right < a.left || b.left > a.right);
      const score = Math.max(0, edgeGap) + side * (overlap ? 0.3 : 2.2);
      if (score < bestScore) { bestScore = score; best = el; }
    }
    if (best) { this.focus(best, true); return true; }
    // Nothing that way: scroll the page/panel instead (reaches the art at the top of Shift Ended, long lists, etc.)
    if (!horiz) {
      const sc = this.scrollerFor(cur, modal);
      if (sc) sc.scrollBy({ top: sign * sc.clientHeight * 0.45, behavior: "smooth" });
    }
    return true;
  },

  activate(dirHint) {
    const modal = this.getActiveModal();
    if (!modal) return false;
    if (!this.focusedEl || (!modal.contains(this.focusedEl) && !(modal.id === "title-modal" && this.focusedEl.closest(".ms-nav")))) {
      this.refresh();
    }
    if (!this.focusedEl) return false;
    this.focusedEl.dataset.dirHint = dirHint || "";
    this.focusedEl.dispatchEvent(new Event("nav-activate", { bubbles: true }));
    return true;
  }
};

function bindNavItem(el, row, onActivate, isDefault = false) {
  if (!el) return;
  el.classList.add("nav-item");
  el.dataset.navRow = String(row);
  if (isDefault) el.classList.add("nav-default");
  el.addEventListener("pointermove", e => {
    if (e.pointerType === "mouse" && window.menuNav.focusedEl !== el) { window.menuNav.focus(el, false, true); try { sfx("uiHover"); } catch (err) {} }
  });
  // Mouse clicks act right away. Touch taps act when the finger LIFTS (pointerup), so a restart
  // never happens mid-touch (that broke touch steering after Retry) and a stray touch can slide off to cancel.
  el.addEventListener("pointerdown", e => {
    e.stopPropagation();
    unlockAudio();
    if (e.pointerType === "mouse") { window.menuNav.focus(el, false, true); onActivate(e); return; }
    el._pressId = e.pointerId;
    window.menuNav.focus(el, false);
  });
  el.addEventListener("pointerup", e => {
    if (e.pointerType === "mouse" || el._pressId !== e.pointerId) return;
    e.stopPropagation();
    el._pressId = null;
    onActivate(e);
  });
  el.addEventListener("pointercancel", () => { el._pressId = null; });
  el.addEventListener("pointerleave", e => { if (e.pointerType !== "mouse") el._pressId = null; });
  el.addEventListener("nav-activate", e => {
    unlockAudio();
    onActivate(e);
  });
}

function initGameUI(scene) {
  uiScene = scene;
  const root = document.getElementById("ui-layer");
  if (!root) return;

  root.innerHTML = `
    <!-- TOP-CENTER OUTLOOK BOSS / CHAPTER CALENDAR ALERT TOAST (Only visible briefly on alerts) -->
    <div class="boss-toast hidden" id="boss-toast">
      <div class="toast-icon">📅</div>
      <div class="toast-body">
        <div class="toast-sub" id="boss-toast-sub">URGENT CALENDAR REMINDER // MANDATORY ATTENDANCE</div>
        <div class="toast-title" id="boss-toast-title">BOSS APPROACHING!</div>
      </div>
    </div>

    <!-- ON-SCREEN VIRTUAL TOUCH JOYSTICK (Floating or Fixed Above Lower-Third) -->
    <div class="touch-joystick hidden" id="touch-joystick">
      <div class="touch-knob" id="touch-knob"></div>
    </div>

    <!-- MOUSE / DIRECT-TOUCH STEERING TARGET RETICLE -->
    <div class="pointer-target hidden" id="pointer-target"></div>

    <!-- FLOATING MOBILE QUICK-ACTION DOCK (Top corner on mobile screens) -->
    <div class="mobile-dock" id="mobile-dock">
      <button class="mob-fab" id="mob-pause-btn" title="Pause & Options">⏸ PAUSE</button>
      <button class="mob-fab" id="mob-controls-btn" title="Input & Controls">🎮 INPUT</button>
      <button class="mob-fab" id="mob-view-btn" title="Switch 2D / Diablo / 3D">🎥 VIEW</button>
      <button class="mob-fab" id="mob-mute-btn" title="Toggle Sound">🔊</button>
    </div>

    <!-- LOWER THIRD: on-demand message strip (alerts, tips, chapter cards, rewards) -->
    <div class="lt-strip" id="lt-strip" role="status" aria-live="polite">
      <div class="lt-badge" id="lt-badge">TIP</div>
      <div class="lt-body"><div class="lt-text" id="lt-text"></div></div>
    </div>

    <!-- CLEAN SCREEN HUD (Objective 1): XP bar, age, coins, loadout, pause/mute -->
    <!-- Center flash: big, short notices for things that change the fight (boss, Comfort Zone Tax, buffs). -->
    <div class="center-flash hidden" id="center-flash" role="status" aria-live="polite"><div class="cf-text"><div class="cf-title"></div><div class="cf-sub"></div></div></div>
    <div class="vs-hud hidden" id="vs-hud">
      <div class="vs-xp ms-bar"><div class="vs-xp-fill ms-fill" id="vs-xp-fill"></div><span class="vs-lv" id="vs-lv">LV 1</span></div>
      <div class="vs-row">
        <div class="vs-left">
          <div class="vs-score" id="vs-score">SCORE 0</div>
          <div class="vs-coins" id="vs-coins">🪙 0k</div>
          <div class="vs-loadout" id="vs-loadout"></div>
        </div>
        <div class="vs-center">
          <div class="vs-age" id="vs-age">AGE 40</div>
          <div class="vs-timer" id="vs-timer">00:00</div>
          <div class="vs-year ms-bar year" title="Progress through this year"><div class="vs-year-fill ms-fill" id="vs-year-fill"></div></div>
          <div class="vs-combo hidden" id="vs-combo" aria-live="off"></div>
        </div>
        <div class="vs-right">
          <button class="vs-btn" id="vs-pause-btn" aria-label="Pause">⏸</button>
          <button class="vs-btn" id="vs-mute-btn" aria-label="Mute">🔊</button>
        </div>
      </div>
    </div>

    <!-- =======================================================================
         BROADCAST LOWER-THIRD HUD CONSOLE (Anchored at Bottom of Screen)
         1. Upper Lip: Live Contextual Story & In-Game Help Ticker
         2. Main Deck: Employee Vitals | Life Chapter & On-Screen Radar | 401(k) & Controls
         ======================================================================= -->
    <div class="hud-lower-third" id="hud-lower-third">
      <!-- Upper Lip: Contextual Story & In-Game Help Ticker -->
      <div class="context-ticker" id="hud-context-bar">
        <div class="ctx-left">
          <span class="ctx-badge" id="ctx-badge">📖 CHAPTER 1 // OFFICE</span>
          <span class="ctx-story" id="ctx-story">"40.0 and caffeinated: the fluorescent lights hum as the Q1 bills start drifting toward your desk."</span>
        </div>
        <div class="ctx-help" id="ctx-help">💡 TIP: Weapons fire automatically! Steer around furniture and crack open green Potted Plants for Pizza (+2 HP) & 401(k) Coins.</div>
      </div>

      <!-- Main Lower-Third 3-Module Console -->
      <div class="lower-third-deck">
        <!-- Module 1: Bottom-Left Employee ID, Vitals & Loadout -->
        <div class="hud-pod hud-left">
          <div class="id-header">
            <div class="id-avatar" id="hud-avatar">☕</div>
            <div class="id-titles">
              <div class="id-dept" id="hud-dept">CORP-OS v1.98</div>
              <div class="id-name" id="hud-charname">The 9-to-5er</div>
            </div>
            <div class="id-lv" id="hud-lv">LV 1</div>
          </div>
          <div class="bars-compact-grid">
            <div class="bar-row">
              <span class="bar-label">HP</span>
              <div class="bar-track hp-track">
                <div class="bar-fill hp-fill" id="hud-hp-fill" style="width:100%"></div>
                <span class="bar-text" id="hud-hp-text">12 / 12</span>
              </div>
            </div>
            <div class="bar-row">
              <span class="bar-label">XP</span>
              <div class="bar-track xp-track">
                <div class="bar-fill xp-fill" id="hud-xp-fill" style="width:0%"></div>
                <span class="bar-text" id="hud-xp-text">0 / 8</span>
              </div>
            </div>
          </div>
          <div class="loadout-row" id="hud-loadout"></div>
        </div>

        <!-- Module 2: Bottom-Center Life Chapter Timeline & On-Screen Situational Radar -->
        <div class="hud-pod hud-center">
          <div class="timeline-header">
            <span class="timeline-title" id="hud-timeline-title">CAREER TIMELINE (GOAL: AGE 80)</span>
            <span class="timeline-age" id="hud-age">AGE 40.0</span>
          </div>
          <div class="timeline-track" id="hud-timeline-track">
            <div class="timeline-fill" id="hud-age-fill" style="width:0%"></div>
            <div class="milestone" style="left:0%"><span>40</span></div>
            <div class="milestone boss-pip" style="left:25%" title="Age 50: Silver Fox Era"><span>50 🦊</span></div>
            <div class="milestone boss-pip" style="left:50%" title="Age 60: Midlife Crisis V8"><span>60 🏎️</span></div>
            <div class="milestone boss-pip" style="left:75%" title="Age 70: HOA President"><span>70 🏡</span></div>
            <div class="milestone win-pip" style="left:100%" title="Age 80: Retirement Goal (+Bonus 80-100!)"><span>80 🏆</span></div>
          </div>
          <div class="radar-row" id="hud-radar-row">
            <span id="hud-radar-threats">👀 ON SCREEN: 0 Threats</span>
            <span id="hud-radar-next">🎯 NEXT MILESTONE: Age 45.0 (Performance Review)</span>
          </div>
        </div>

        <!-- Module 3: Bottom-Right 401(k) Ticker, Visual Engine Switcher & Utility Controls -->
        <div class="hud-pod hud-right">
          <div class="coin-pill">
            <span class="save-dot" id="hud-pad-dot" style="display:none;color:#6fbf73;margin-right:4px;">🎮 PAD</span>
            <span class="save-dot" id="hud-save-dot" title="Progress Auto-Saved to Browser!">💾 SAVED</span>
            <span class="coin-icon">🪙</span>
            <span class="coin-label">401(k):</span>
            <span class="coin-val" id="hud-coins">0k</span>
            <span class="perk-badge" id="hud-yield-pill" title="Compound Interest Tier: the longer you survive, the more each 401(k) Coin is worth!" style="margin-left:3px;color:#8ff094;border-color:rgba(111,191,115,0.5);">📈 1x MATCH</span>
          </div>
          <div class="style-pill" id="hud-style-pill" title="Press V or tap to switch visual engine!">
            <span class="style-key" id="hud-view-key">[V]</span>
            <button class="style-opt" data-idx="0">16-BIT</button>
            <button class="style-opt" data-idx="1">DIABLO 3/4</button>
            <button class="style-opt" data-idx="2">AAA 3D</button>
          </div>
          <div class="util-btns">
            <button class="util-btn" id="hud-pause-btn" title="Pause / Options">⏸ PAUSE [Space]</button>
            <button class="util-btn" id="hud-controls-btn" title="Configure Keyboard, Mouse, Touch & Controller">🎮 INPUT</button>
            <button class="util-btn" id="hud-mute-btn" title="Mute Audio">🔊 [M]</button>
          </div>
        </div>
      </div>
    </div>

    <!-- MODAL 1: LEVEL-UP / HR PERK VOUCHER (3 Collectible Cards) -->
    <div class="ui-modal hidden" id="levelup-modal">
      <div class="modal-card levelup-box">
        <div class="modal-kicker" id="lv-kicker">HR BENEFITS DEPARTMENT // FORM W-40</div>
        <h2 class="modal-title" id="lv-title">LEVEL UP! SELECT ONE PERK VOUCHER</h2>
        <div class="modal-sub">Use <b>Arrow Keys / WASD</b> + <b>Space/Enter</b>, <b>Mouse Click</b>, <b>Controller D-Pad + A</b>, or <b>Tap</b>!</div>
        <div class="perk-cards-grid" id="lv-cards"></div>
      </div>
    </div>

    <!-- MODAL 2: PAUSE & OPTIONS OVERLAY (Spacebar / P / Esc / Start / Tap Pause) -->
    <div class="ui-modal hidden" id="pause-modal"></div>

    <!-- MODAL 2B: INPUT & CONTROLS CONFIGURATION OVERLAY (Keyboard, Mouse, Touch, Controller) -->
    <div class="ui-modal hidden ms-sheet-host" id="settings-modal"></div>
    <div class="ui-modal hidden" id="controls-modal"></div>

    <!-- MODAL 2C: VERSION HISTORY & RELEASE NOTES OVERLAY -->
    <div class="ui-modal hidden ms-sheet-host" id="changelog-modal"></div>

    <!-- MODAL 2D: MYTHOS, SUBJECTS & SCENARIOS LORE ARCHIVE OVERLAY -->
    <div class="ui-modal hidden ms-sheet-host" id="lore-modal"></div>

    <!-- MODAL 3: AGE 80 RETIREMENT MILESTONE (Retire or Enter 80-100 Senior Bonus Rounds!) -->
    <div class="ui-modal hidden ms-sheet-host" id="retire80-modal">
      <div class="modal-card ms-shell ms-moment">
        <div class="ms-sheet-strip">HR · RE: <b>Age 80. +15k bonus</b></div>
        <h2 class="modal-title">HAPPY 80TH</h2>
        <p class="gameover-cause">You survived 40 years of Bills, HR Reviews, Mortgages, and the HOA! Do you want to retire in peace, or push into the <b>20 Bonus Senior Life Rounds (Age 80 to 100)</b> against Early-Bird Buffets, Sciatica, and 6AM Pickleball Champions?</p>
        <div class="ms-shell-actions">
          <button type="button" class="ms-btn secondary" id="retire80-claim-btn"><span class="ms-btn-label">RETIRE</span><span class="ms-btn-sub">Claim the win at 80</span></button>
          <button type="button" class="ms-btn primary" id="retire80-senior-btn"><span class="ms-btn-label">KEEP GOING</span><span class="ms-btn-sub">20 bonus years, 80 to 100</span></button>
        </div>
      </div>
    </div>

    <!-- MODAL 4: TITLE SCREEN (Executive Dossier, Save/Resume & 401(k) Shop) -->
    <div class="ui-modal hidden" id="title-modal"></div>

    <!-- MODAL 5: GAME OVER / RETIREMENT VICTORY CERTIFICATE -->
    <div class="ui-modal hidden" id="gameover-modal"></div>
  `;

  root.querySelectorAll(".style-opt").forEach(btn => {
    btn.addEventListener("pointerdown", e => {
      e.stopPropagation();
      unlockAudio();
      window.viewModeIdx = Number(btn.dataset.idx);
      applyViewMode(uiScene);
      sfx("pick");
      if (titleOpen) renderTitleModal(uiScene);
      if (paused) renderPauseModal(uiScene);
    });
  });

  const doPauseToggle = e => {
    e.stopPropagation();
    unlockAudio();
    togglePause(uiScene);
  };
  const doControlsOpen = e => {
    e.stopPropagation();
    unlockAudio();
    sfx("pick");
    if (!paused && !titleOpen && !gameOver && !levelUpOpen && !retire80Open) {
      togglePause(uiScene);
    }
    openControlsModal(uiScene);
  };
  const doMuteToggle = e => {
    e.stopPropagation();
    unlockAudio();
    toggleMute();
    syncMuteButtons();
    if (paused) renderPauseModal(uiScene);
  };
  const doViewCycle = e => {
    e.stopPropagation();
    unlockAudio();
    cycleViewMode(uiScene);
    sfx("pick");
    if (titleOpen) renderTitleModal(uiScene);
    if (paused) renderPauseModal(uiScene);
  };

  document.getElementById("hud-pause-btn").addEventListener("pointerdown", doPauseToggle);
  document.getElementById("mob-pause-btn").addEventListener("pointerdown", doPauseToggle);
  document.getElementById("hud-controls-btn").addEventListener("pointerdown", doControlsOpen);
  document.getElementById("mob-controls-btn").addEventListener("pointerdown", doControlsOpen);
  document.getElementById("hud-mute-btn").addEventListener("pointerdown", doMuteToggle);
  document.getElementById("mob-mute-btn").addEventListener("pointerdown", doMuteToggle);
  document.getElementById("mob-view-btn").addEventListener("pointerdown", doViewCycle);
  document.getElementById("vs-pause-btn").addEventListener("pointerdown", doPauseToggle);
  document.getElementById("vs-mute-btn").addEventListener("pointerdown", doMuteToggle);

  window.syncUITheme();
  syncControlHUDHints();
}

function getControlsConfig() {
  if (typeof meta !== "undefined" && meta && meta.controls) {
    return meta.controls;
  }
  return Object.assign({}, window.DEFAULT_CONTROLS || {});
}

function syncControlHUDHints() {
  const c = getControlsConfig();
  const fmt = window.formatKeyCode || (k => k);
  const pauseBtn = document.getElementById("hud-pause-btn");
  const viewKey = document.getElementById("hud-view-key");
  if (pauseBtn) pauseBtn.textContent = `⏸ PAUSE [${fmt(c.keyPause || "Space")}]`;
  if (viewKey) viewKey.textContent = `[${fmt(c.keyView || "KeyV")}]`;
  syncMuteButtons();
  const dock = document.getElementById("mobile-dock");
  if (dock) dock.classList.toggle("dock-left", c.touchMode === "fixedRight");
  if (window.updateTouchJoystickUI) window.updateTouchJoystickUI(typeof touch !== "undefined" ? touch : null);
}

function syncMuteButtons() {
  const muted = isMuted();
  const c = getControlsConfig();
  const fmt = window.formatKeyCode || (k => k);
  const mKey = fmt(c.keyMute || "KeyM");
  const hb = document.getElementById("hud-mute-btn");
  const mb = document.getElementById("mob-mute-btn");
  hudSetText("hud-mute-btn", muted ? `🔇 [${mKey}]` : `🔊 [${mKey}]`); // runs every frame with the HUD: only writes on change
  hudSetText("mob-mute-btn", muted ? "🔇" : "🔊");
  hudSetText("vs-mute-btn", muted ? "🔇" : "🔊");
}

window.setGamepadConnectedUI = function(connected) {
  const changed = gamepadConnectedFlag !== !!connected;
  if (!changed) return; // called every frame: only touch the page when it changes
  gamepadConnectedFlag = !!connected;
  const dot = document.getElementById("hud-pad-dot");
  if (dot) dot.style.display = connected ? "inline" : "none";
  if (changed && window.controlsModalOpen && uiScene) {
    renderControlsModal(uiScene);
  }
};

window.updatePointerTargetUI = function(pt) {
  const el = document.getElementById("pointer-target");
  if (!el) return;
  if (!pt || !pt.active) {
    el.classList.add("hidden");
    return;
  }
  el.classList.remove("hidden");
  el.style.left = `${pt.x}px`;
  el.style.top = `${pt.y}px`;
};

window.updateTouchJoystickUI = function(touch) {
  const joy = document.getElementById("touch-joystick");
  const knob = document.getElementById("touch-knob");
  if (!joy || !knob) return;
  const c = getControlsConfig();
  const isFixed = c.touchMode === "fixedLeft" || c.touchMode === "fixedRight";
  const inActivePlay = !(typeof gameOver !== "undefined" && (gameOver || levelUpOpen || paused || titleOpen || retire80Open || window.controlsModalOpen || window.changelogModalOpen || window.loreModalOpen));

  if (c.touchMode === "directTouch") {
    joy.classList.add("hidden");
    return;
  }

  if (isFixed && inActivePlay) {
    joy.classList.remove("hidden");
    joy.classList.add("fixed-pad");
    joy.style.top = "auto";
    const ltEl = document.getElementById("hud-lower-third");
    const ltH = (ltEl && ltEl.offsetHeight) ? ltEl.offsetHeight : 0;
    joy.style.bottom = `calc(${ltH + 28}px + env(safe-area-inset-bottom, 0px))`;
    if (c.touchMode === "fixedLeft") {
      joy.style.left = "16px";
      joy.style.right = "auto";
    } else {
      joy.style.right = "16px";
      joy.style.left = "auto";
    }
    const maxR = 32;
    const dx = (touch && touch.active) ? touch.dx : 0;
    const dy = (touch && touch.active) ? touch.dy : 0;
    const dist = Math.hypot(dx, dy);
    const clamp = dist > maxR ? maxR / dist : 1;
    knob.style.transform = `translate(${dx * clamp}px, ${dy * clamp}px)`;
    return;
  }

  joy.classList.remove("fixed-pad");
  joy.style.bottom = "auto";
  joy.style.right = "auto";
  if (!touch || !touch.active) {
    joy.classList.add("hidden");
    return;
  }
  joy.classList.remove("hidden");
  joy.style.left = `${touch.startX}px`;
  joy.style.top = `${touch.startY}px`;
  const maxR = 32;
  const dist = Math.hypot(touch.dx, touch.dy);
  const clamp = dist > maxR ? maxR / dist : 1;
  knob.style.transform = `translate(${touch.dx * clamp}px, ${touch.dy * clamp}px)`;
};

// Speed (Nov 2): updateHUD gets called for every gem, coin and hit, sometimes dozens of times a frame.
// Batch those into one page update per frame.
let hudQueued = false;
function updateHUD() {
  if (hudQueued) return;
  hudQueued = true;
  requestAnimationFrame(() => { hudQueued = false; updateHUDNow(); });
}
// The HUD refreshes every frame (timer, score, year bar), but most values don't change from one frame to the next.
// These only touch the page when the value is new, so a quiet frame writes nothing (Fable review #6).
function hudSetText(id, v) { const el = document.getElementById(id); if (el && el._hv !== v) { el.textContent = v; el._hv = v; } }
function hudSetWidth(id, v) {
  if (typeof v === "number") v = v + "%";
  v = v.replace(/^(-?\d+\.\d)\d*%$/, "$1%"); // a tenth of a percent is plenty
  const el = document.getElementById(id); if (el && el._hw !== v) { el.style.width = v; el._hw = v; }
}
function updateHUDNow() {
  const hpFill = document.getElementById("hud-hp-fill");
  if (!hpFill || !stats || !meta) return;

  const ch = CHARACTERS.find(c => c.id === meta.selectedChar) || CHARACTERS[0];
  const av = document.getElementById("hud-avatar");
  if (av && av._hv !== ch.id) { av.innerHTML = pixelIcon("char", ch.id, CHAR_ICONS[ch.id] || "☕", 24); av._hv = ch.id; } // only when the hero changes
  hudSetText("hud-charname", ch.name);
  hudSetText("hud-lv", `LV ${level}`);

  const hpPct = Math.max(0, Math.min(100, (hp / stats.maxHp) * 100));
  hudSetWidth("hud-hp-fill", `${hpPct}%`);
  hudSetText("hud-hp-text", `${Math.max(0, hp)} / ${stats.maxHp} HP`);

  const xpPct = Math.max(0, Math.min(100, (xp / xpNeeded) * 100));
  hudSetWidth("hud-xp-fill", `${xpPct}%`);
  hudSetText("hud-xp-text", `${xp} / ${xpNeeded} XP`);

  hudSetText("hud-age", `AGE ${currentAge.toFixed(1)}`);
  const tlTitle = document.getElementById("hud-timeline-title");
  const curStage = (typeof getActiveStage === "function") ? getActiveStage(currentAge, meta) : null;
  const stagePrefix = curStage ? `${curStage.name.toUpperCase()} // ` : "";
  if (currentAge < 80) {
    hudSetText("hud-timeline-title", `${stagePrefix}${curStage ? curStage.chapter : "GOAL: AGE 80"}`);
    const agePct = Math.max(0, Math.min(100, ((currentAge - 40) / 40) * 100));
    hudSetWidth("hud-age-fill", `${agePct}%`);
  } else {
    hudSetText("hud-timeline-title", `🌴 SUNSET PALMS // 🔥 SENIOR BONUS (80 -> 100!)`);
    const senPct = Math.max(0, Math.min(100, ((currentAge - 80) / 20) * 100));
    hudSetWidth("hud-age-fill", `${senPct}%`);
  }

  hudSetText("hud-coins", `${meta.coins}k`);
  const yieldEl = document.getElementById("hud-yield-pill");
  if (yieldEl && typeof window.getCoinYieldInfo === "function") {
    const yld = window.getCoinYieldInfo();
    hudSetText("hud-yield-pill", `📈 ${yld.label} (+${yld.value}k/🪙)`);
  }
  syncMuteButtons();

  const badges = [];
  badges.push(`<span class="perk-badge" title="Coffee Splash">${stats.coldBrew ? "⚡☕ Cold Brew" : "☕ Coffee"}</span>`);
  if (stats.dadJoke) badges.push(`<span class="perk-badge" title="Dad Joke">${stats.punStorm ? "🌩️😂 Pun Storm" : "😂 Dad Joke"}</span>`);
  if (stats.wordNo)  badges.push(`<span class="perk-badge" title="The Word No">${stats.healthyBoundaries ? "🛡️🛑 Boundaries" : '🛑 "No."'}</span>`);
  if (stats.hasShoes)   badges.push(`<span class="perk-badge passive">👟</span>`);
  if (stats.hasSleep)   badges.push(`<span class="perk-badge passive">😴</span>`);
  if (stats.hasGlasses) badges.push(`<span class="perk-badge passive">👓</span>`);
  const loadoutEl = document.getElementById("hud-loadout");
  const html = badges.join("");
  updateCleanHUD();
  if (loadoutEl.dataset.prev !== html) {
    loadoutEl.innerHTML = html;
    loadoutEl.dataset.prev = html;
  }

}

// Clean screen HUD: only the essentials, Vampire Survivors-style.
function updateCleanHUD() {
  const hudEl = document.getElementById("vs-hud");
  if (!hudEl || !stats || !meta) return;
  hudEl.classList.toggle("hidden", !!(titleOpen || gameOver));
  const xpPct = Math.max(0, Math.min(100, (xp / xpNeeded) * 100));
  hudSetWidth("vs-xp-fill", `${xpPct}%`);
  hudSetText("vs-lv", `LV ${level}`);
  hudSetText("vs-age", `AGE ${Math.floor(currentAge)}`);
  const yearPct = Math.max(0, Math.min(100, (currentAge - Math.floor(currentAge)) * 100));
  hudSetWidth("vs-year-fill", `${yearPct}%`);
  hudSetText("vs-coins", `🪙 ${meta.coins}k`);
  // Run timer (game time, so it stops while paused) and the live score.
  const mmss = ms => { const t = Math.max(0, Math.floor(ms / 1000)); return `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`; };
  const timerEl = document.getElementById("vs-timer");
  const endMs = window.getRunEndMs ? window.getRunEndMs() : 0;
  // Sprint (Nov 4, Rami: "it should feel like it"): the shift clock runs at the years' speed, 2x, and turns orange with a bolt.
  const sprinting = window.isSprintRun && isSprintRun() && window.SPRINT;
  hudSetText("vs-timer", (sprinting ? "⚡" : "") + mmss(runElapsedMs * (sprinting ? SPRINT.yearsMult : 1)));
  if (timerEl) timerEl.classList.toggle("vs-timer-sprint", !!sprinting);
  const ttl = endMs ? `${mmss(endMs - runElapsedMs)} until the end of this life` : "";
  if (timerEl.title !== ttl) timerEl.title = ttl;
  timerEl.classList.toggle("vs-timer-final", !!endMs && endMs - runElapsedMs < 60000);
  const comboEl = document.getElementById("vs-combo"); // Close Call streak meter
  if (comboEl && window.NearMiss) {
    const c = window.NearMiss.hud();
    comboEl.classList.toggle("hidden", !c);
    if (c) { hudSetText("vs-combo", c.text); if (comboEl.dataset.tier !== String(c.tier)) comboEl.dataset.tier = c.tier; }
  }
  const tbNow = window.getRunTaxBracket ? window.getRunTaxBracket() : 0;
  if (window.computeRunScore) hudSetText("vs-score", `SCORE ${window.computeRunScore(currentAge, runStartAge, runKills, runCoins, false).toLocaleString()}${tbNow ? ` · TAX×${tbNow}` : ""}`);
  // Loadout slots (Nov 4): 6 weapons and 6 passives, each underlined in its style color; empty slots are dashed.
  ensureLoadoutCss();
  const lo = document.getElementById("vs-loadout");
  let loHtml = loadoutSlotsHtml();
  if (stats.floppy) loHtml = loHtml.replace("📺", "💾").replace("📡", "💾");
  if (lo.dataset.prev !== loHtml) { lo.innerHTML = loHtml; lo.dataset.prev = loHtml; }
}
window.updateCleanHUD = updateCleanHUD;

function showBossToastUI(bossName, customSub) {
  const toast = document.getElementById("boss-toast");
  const title = document.getElementById("boss-toast-title");
  const sub = document.getElementById("boss-toast-sub");
  if (!toast || !title) return;
  if (sub) sub.textContent = customSub || "URGENT CALENDAR REMINDER // MANDATORY ATTENDANCE";
  title.textContent = `${bossName.toUpperCase()}!`;
  toast.classList.remove("hidden");
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => toast.classList.add("hidden"), 3400);
}

function renderLevelUpModal(choices, customTitle, onPick, skip, reroll) {
  const modal = document.getElementById("levelup-modal");
  const title = document.getElementById("lv-title");
  const kicker = document.getElementById("lv-kicker");
  const grid = document.getElementById("lv-cards");
  if (!modal || !grid) return;

  // B1 (design system): the Sheet header is a memo strip, one naming pattern: DEPARTMENT · RE: Subject
  kicker.className = "modal-kicker ms-sheet-strip";
  kicker.innerHTML = customTitle ? "PAYROLL · RE: <b>Performance bonus</b>" : `HR · RE: <b>Promotion level ${level - pendingLevels + 1}</b>`;
  title.textContent = customTitle || "SELECT YOUR MIDLIFE PERK";
  grid.innerHTML = "";
  ensureLoadoutCss();
  let build = document.getElementById("lv-build");
  if (!build) { build = document.createElement("div"); build.id = "lv-build"; build.className = "lo-build"; grid.parentNode.insertBefore(build, grid); }
  build.innerHTML = loadoutSlotsHtml({ labels: true, tally: true });
  const openedAt = performance.now();
  const isTouchUI = window.matchMedia && window.matchMedia("(pointer: coarse)").matches;
  let armed = null;

  const cardEls = choices.map((up, i) => {
    const info = UPGRADE_META[up.name] || { icon: "⭐", tag: "PERK VOUCHER", rarity: "common" };
    const curRank = (stats && stats.perkRanks && up.id) ? (stats.perkRanks[up.id] || 0) : 0;
    // Plain labels a new player can read at a glance (from Rami's design doc).
    const plain = up.isEvolution || info.rarity === "evo" ? "EVOLUTION"
      : up.name.startsWith("Unlock:") ? "NEW WEAPON"
      : (up.isConsumable || up.name === "Annual Checkup") ? "BOOST"
      : info.rarity === "passive" ? "PASSIVE" : "UPGRADE";
    const LO = window.LOADOUT, cat = LO && LO.catOf(up), kind = LO && LO.kindOf(up), held = LO && stats ? LO.held(stats) : null;
    const newSlot = held && ((kind === "weapon" && plain === "NEW WEAPON") ? `SLOT ${held.weapons.length + 1} OF ${LO.weaponSlots}`
      : (kind === "passive" && curRank === 0) ? `SLOT ${held.passives.length + 1} OF ${LO.passiveSlots}` : "");
    const rankLabel = newSlot ? `${plain === "NEW WEAPON" ? plain : "NEW PASSIVE"} · ${newSlot}`
      : (!up.isConsumable && up.maxRank && up.maxRank > 1 && up.maxRank < 50)
      ? `${plain} · LEVEL ${curRank + 1} OF ${up.maxRank}`
      : plain;
    const evoNext = evoNextNote(up);
    // First picks (Nov 16): the one card a new player is nudged toward. Words: FIRST_MINUTE.firstPicks.
    const FPk = (window.FIRST_MINUTE || {}).firstPicks, firstPick = FPk && up.id && up.id === window.firstPickId
      ? `<span class="perk-evo perk-first">${FPk.tag}<b>${FPk.line}</b></span>` : "";
    const card = document.createElement("div");
    card.className = `perk-card rarity-${info.rarity}${evoNext && !evoNext.soon ? " evo-next" : ""}`;
    const sty = cat && LO.cats[cat];
    if (sty) { card.dataset.style = cat; card.style.setProperty("--sc", sty.color); card.style.setProperty("--sink", sty.ink); }
    card.innerHTML = `
      ${sty ? `<div class="perk-style">${styleGlyph(cat, 2)}${sty.label}</div>` : ""}
      <div class="perk-ribbon">${rankLabel}</div>
      <div class="perk-icon">${pixelIcon("card", up.name, info.icon, 64)}</div>
      <div class="perk-name">${heroWord(up.name)}${heroWasHtml(up.name)}</div>
      <div class="perk-desc">${firstPick}${evoNext ? `<span class="perk-evo${evoNext.soon ? " soon" : ""}">${evoNext.soon ? "1 MORE PICK TO EVOLVE" : "✨ UNLOCKS AN EVOLUTION"}<b>${heroWord(evoNext.name)}</b></span>` : ""}${heroWord(up.text)}${!evoNext && evoPairNote(up) ? `<span class="perk-pair">${heroWord(evoPairNote(up))}</span>` : ""}</div>
      <div class="perk-key">${isTouchUI ? "TAP TO SELECT" : `${i + 1}`}</div>
    `;
    bindNavItem(card, 0, e => {
      // Ignore taps in the first moment after the menu appears, so a finger that was steering doesn't grab a perk.
      if (performance.now() - openedAt < 450) return;
      // Touch: first tap selects, second tap on the same card confirms.
      const pt = e && e.pointerType;
      if (pt && pt !== "mouse" && armed !== card) {
        cardEls.forEach(c => { c.classList.remove("armed"); c.querySelector(".perk-key").textContent = "TAP TO SELECT"; });
        armed = card; card.classList.add("armed");
        card.querySelector(".perk-key").textContent = "TAP AGAIN OR PICK";
        window.menuNav.focus(card, false, true);
        if (pickEl) { pickEl.disabled = false; pickEl.classList.remove("disabled"); pickEl.querySelector(".ms-btn-sub").textContent = heroWord(up.name).replace(/<[^>]+>/g, "").replace(/^Unlock:\s*/, ""); }
        sfx("move");
        return;
      }
      modal.classList.add("hidden");
      onPick(up);
    }, i === 0);
    grid.appendChild(card);
    return card;
  });

  // Design system B1: the Sheet's action bar, pinned at the bottom. Secondaries on the left (SKIP, REROLL),
  // the one primary on the right (PICK = the selected card). Plain verbs; the joke goes in the line underneath.
  ["lv-actions", "lv-skip", "lv-reroll", "lv-legend"].forEach(id => { const o = document.getElementById(id); if (o) o.remove(); });
  const actions = document.createElement("div"); actions.id = "lv-actions"; actions.className = "ms-sheet-actions";
  actions.innerHTML = `<div class="ms-left"></div>`;
  grid.parentNode.insertBefore(actions, grid.nextSibling);
  const left = actions.querySelector(".ms-left");
  const btn = (id, cls, label, sub) => { const b = document.createElement("button"); b.type = "button"; b.id = id; b.className = "ms-btn " + cls;
    b.innerHTML = `<span class="ms-btn-label">${label}</span><span class="ms-btn-sub">${sub}</span>`; return b; };
  const done = () => { modal.classList.add("hidden"); actions.remove(); const lg = document.getElementById("lv-legend"); if (lg) lg.remove(); };
  // SKIP (only when a choice would add something new to your loadout)
  const anyNew = window.LOADOUT && choices.some(up => { const k = LOADOUT.kindOf(up); return (k === "weapon" && up.name.startsWith("Unlock:")) || (k === "passive" && !((stats.perkRanks || {})[up.id] > 0)); });
  let skipEl = null, rerollEl = null, pickEl = null;
  const doSkip = () => { if (!skipEl || performance.now() - openedAt < 450) return false; done(); onPick(skip); return true; };
  const doReroll = () => { if (!rerollEl || performance.now() - openedAt < 450) return false; actions.remove(); reroll.go(); return true; };
  if (skip && anyNew) {
    skipEl = btn("lv-skip", "secondary", "SKIP", "Keep my loadout. Heal 2 HP.");
    left.appendChild(skipEl); bindNavItem(skipEl, 1, doSkip);
  }
  // REROLL (Sleep On It, Nov 5): new cards. Charges come from the 401(k) shop, unlocked at age 55.
  if (reroll && reroll.left > 0) {
    rerollEl = btn("lv-reroll", "secondary", "REROLL", `Sleep on it. ${reroll.left} left.`);
    left.appendChild(rerollEl); bindNavItem(rerollEl, 1, doReroll);
  }
  // PICK: confirms the selected card. On touch it waits until you've tapped one.
  const selected = () => armed || cardEls.find(c => c.classList.contains("selected")) || (isTouchUI ? null : cardEls[0]);
  const doPick = () => { const c = selected(); if (!c || performance.now() - openedAt < 450) return false; done(); onPick(choices[cardEls.indexOf(c)]); return true; };
  pickEl = btn("lv-pick", "primary", "PICK", isTouchUI ? "Tap a card first" : "The selected card");
  if (isTouchUI) { pickEl.disabled = true; pickEl.classList.add("disabled"); }
  actions.appendChild(pickEl); bindNavItem(pickEl, 1, doPick);
  // Footer legend: only for a controller or a keyboard
  const padOn = !!(navigator.getGamepads && Array.from(navigator.getGamepads() || []).some(g => g && g.connected));
  if (padOn || !isTouchUI) {
    const lg = document.createElement("div"); lg.id = "lv-legend"; lg.className = "ms-legend";
    lg.innerHTML = padOn ? `<span><kbd>A</kbd>Pick</span>${rerollEl ? "<span><kbd>X</kbd>Reroll</span>" : ""}${skipEl ? "<span><kbd>Y</kbd>Skip</span>" : ""}`
      : `<span><kbd>1</kbd><kbd>2</kbd><kbd>3</kbd>Pick</span><span><kbd>Enter</kbd>Confirm</span>${rerollEl ? "<span><kbd>R</kbd>Reroll</span>" : ""}`;
    actions.parentNode.insertBefore(lg, actions.nextSibling);
  }

  function highlightCard(idx) {
    const target = cardEls[idx];
    if (target) window.menuNav.focus(target, false);
  }

  // Short, device-appropriate hint instead of listing every input method.
  const sub = modal.querySelector(".modal-sub");
  if (sub) sub.innerHTML = isTouchUI ? "Tap a card, then tap PICK." : "Choose one card."; // B1: the keys live in the legend
  modal.classList.remove("hidden");
  window.menuNav.refresh();

  return {
    highlight: highlightCard,
    close: () => modal.classList.add("hidden"),
    reroll: doReroll,   // controller X, keyboard R
    skip: doSkip        // controller Y
  };
}

// End-of-run summary (Nov 2): what you earned this run, what it means for the next one, and what to chase next.
function runSummaryHtml() {
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const fresh = (window.getNewAchievements && window.getNewAchievements()) || [];
  const lines = window.ACH_END_LINES || {};
  const got = (meta && meta.achievements && meta.achievements.unlocked) || {};
  const next = (window.ACHIEVEMENTS || []).filter(a => !got[a.id]).slice(0, 2);
  const shop = (window.META_SHOP || []).map(it => { const r = (meta.ranks && meta.ranks[it.id]) || 0; return { it, r, cost: shopPrice(it, meta) }; })
    .filter(x => !(window.shopItemLocked && shopItemLocked(x.it, meta)) && x.r < x.it.maxRank && meta.coins >= x.cost).sort((a, b) => a.cost - b.cost)[0];
  if (!fresh.length && !next.length && !shop) return "";
  return `<div class="run-summary">
    ${window.lastPaycheck ? `<div class="rs-tip">💼 <b>Paycheck:</b> +${window.lastPaycheck}k in your 401(k) for the years you put in.${window.lastHustle && lastHustle.coins ? ` <b>Hustle Bonus:</b> +${lastHustle.coins}k (${lastHustle.areas} area${lastHustle.areas === 1 ? "" : "s"} explored, ${Math.round(lastHustle.dist / 1000)}k steps).` : ""}</div>` : ""}
    ${window.DEV && window.DEV.on && window.coinLedger ? `<div class="rs-next"><b>DEV · COINS BY SOURCE:</b> ${Object.entries(window.coinLedger).sort((x, y) => y[1] - x[1]).map(([k, v]) => `${esc(k)} ${Math.round(v)}k`).join(" · ") || "none"}</div>` : ""}
    ${fresh.length ? `<div class="rs-head">🏅 EARNED THIS RUN</div>${fresh.map(a => `
      <div class="rs-ach"><div class="rs-name">${a.icon} ${esc(a.name)} <span class="rs-coins">+${a.reward}k</span></div>
      <div class="rs-line">${esc(lines[a.id] || a.desc)}</div></div>`).join("")}` : ""}
    ${shop ? `<div class="rs-tip">🪙 You can afford <b>${esc(shop.it.name)}</b> (${shop.cost}k) in the 401(k) Shop: ${esc(shop.it.desc)}.</div>` : ""}
    ${next.length ? `<div class="rs-next"><b>NEXT GOALS:</b> ${next.map(a => `${a.icon} ${esc(a.desc)} <span class="rs-coins">+${a.reward}k</span>`).join(" · ")}</div>` : ""}
  </div>`;
}
// The retirement party (Nov 3): ChatGPT's art (assets/ui/bonus) across the top of the win screen.
function retirementPartyHtml(isCentennial) {
  const A = "assets/ui/bonus/";
  const bits = Array.from({ length: 18 }, (_, i) => `<i style="--x:${(i * 37) % 100}%;--d:${(i % 6) * 0.35}s;--c:${["#EF9347", "#F2D7A1", "#83A89A", "#BFA8CF", "#C45C4B"][i % 5]}"></i>`).join("");
  return `<div class="rt-party" aria-hidden="true">
      <div class="rt-streamer" style="background-image:url(${A}retirement-streamer-v1.png)"></div>
      <div class="rt-confetti">${bits}</div>
      <div class="rt-row">
        <img class="rt-cake" src="${A}retirement-cake-v1.png" alt="">
        <img class="rt-title" src="${A}retirement-title-v1.png" alt="">
        <img class="rt-watch" src="${A}retirement-watch-v1.png" alt="">
      </div>
    </div>
    <div class="rt-crowd" aria-hidden="true"></div>
    <p class="rt-gifts">${isCentennial
      ? "A hundred candles. The fire marshal has questions. The gold watch is now an heirloom."
      : "From everyone at the office: a sheet cake, a gold watch, and a card that Accounting signed twice."}</p>${goldWatchRetireHtml()}`;
}
// The Gold Watch at the party: the keepsake if you stopped it, a wry line if it was still ticking (Nov 3).
function goldWatchRetireHtml() {
  const V = (window.BOSS_ATTACKS && BOSS_ATTACKS.goldWatch && BOSS_ATTACKS.goldWatch.victory) || {};
  if (window.goldWatchBeat) return `<p class="rt-gifts" style="display:flex;align-items:center;gap:10px;justify-content:center"><img src="assets/ui/kill-screen/gold-watch-keepsake-v1.png" alt="" width="48" height="48" style="image-rendering:pixelated">${V.keepsake || ""}</p>`;
  if (window.goldWatchSeen && V.stillTicking) return `<p class="rt-gifts">${V.stillTicking}</p>`;
  return "";
}

// The HR Exit Interview scene (Nov 3, art by ChatGPT): your hero slumps in a chair on the left, whatever got you
// gloats on the right, over an empty HR office. Retry plays the hero's shake-off before the restart.
const KO_HERO = { officeWorker: "office-worker", photographer: "soccer-dad", gradStudent: "grad-student", coldWarCowboy: "cold-war-cowboy" };
const KO_MUG = { goldWatch: "gold-watch", bill: "bill", groupChat: "group-chat", groupChatPing: "group-chat", lateFee: "late-fee", spamCall: "spam-likely", snackAttack: "late-night-donut",
  threeAmThought: "3am-thought", officeGossip: "reply-all", calendarInvite: "calendar-invite", backTwinge: "back-twinge" };
function koSceneHtml(killer) {
  if (!document.getElementById("ko-css")) {
    const st = document.createElement("style"); st.id = "ko-css";
    st.textContent = `
      .ko-scene { position: relative; margin: -4px -4px 12px; height: clamp(200px, 26vw, 300px); border: 2px solid #171C35; border-radius: 6px; overflow: hidden;
        background: #303750 var(--ko-banner) center / cover no-repeat; image-rendering: pixelated; box-shadow: inset 0 -60px 60px -30px rgba(23,28,53,.85); }
      .ko-hero, .ko-mug { position: absolute; bottom: 30px; image-rendering: pixelated; background-repeat: no-repeat; }
      .ko-hero { left: 10%; width: calc(96px * var(--k)); height: calc(112px * var(--k)); background-size: calc(768px * var(--k)) calc(336px * var(--k));
        animation: koSlump .96s steps(7) forwards, koIdle 1.32s steps(6) 1.1s infinite; }
      .ko-hero.up { animation: koUp 1.12s steps(7) forwards; }
      .ko-mug { right: 10%; width: calc(96px * var(--k)); height: calc(96px * var(--k)); background-size: calc(384px * var(--k)) calc(96px * var(--k));
        animation: koIn .45s .5s cubic-bezier(.2,1.5,.4,1) both, koMug .8s steps(4) infinite; }
      .ko-mug.boss { width: calc(144px * var(--k) * .8); height: calc(152px * var(--k) * .8); background-size: calc(576px * var(--k) * .8) calc(456px * var(--k) * .8); animation: koIn .45s .5s cubic-bezier(.2,1.5,.4,1) both; }
      .ko-cap { position: absolute; left: 0; right: 0; bottom: 6px; text-align: center; font: 700 15px/1.2 "Atkinson Hyperlegible", system-ui, sans-serif; color: #FFF0CF; text-shadow: 0 2px 0 #171C35; }
      .ko-cap b { color: #EF9347; }
      @keyframes koSlump { from { background-position: 0 0; } to { background-position: calc(-672px * var(--k)) 0; } }
      @keyframes koIdle { from { background-position: 0 calc(-112px * var(--k)); } to { background-position: calc(-576px * var(--k)) calc(-112px * var(--k)); } }
      @keyframes koUp { from { background-position: 0 calc(-224px * var(--k)); } to { background-position: calc(-672px * var(--k)) calc(-224px * var(--k)); } }
      @keyframes koMug { from { background-position-x: 0; } to { background-position-x: calc(-384px * var(--k)); } }
      @keyframes koIn { from { opacity: 0; transform: translateY(20px) scale(.7); } to { opacity: 1; transform: none; } }
      @media (orientation: portrait), (max-width: 760px) { .ko-scene { height: 200px; } .ko-hero { left: 6%; } .ko-mug { right: 6%; } .ko-cap { font-size: 13px; } }
      @media (prefers-reduced-motion: reduce) { .ko-hero { animation: none; background-position: calc(-672px * var(--k)) 0; } .ko-mug { animation: none; } }`;
    document.head.appendChild(st);
  }
  const phone = matchMedia("(orientation: portrait), (max-width: 760px)").matches;
  const k = phone ? 1.35 : (innerWidth > 1100 ? 2 : 1.6);
  const hero = KO_HERO[meta.selectedChar] || "office-worker";
  const E = (typeof ENEMIES !== "undefined" && ENEMIES[killer]) || null;
  const who = E ? E.name : "the daily grind";
  const isBoss = !!(E && window.BossArt && ["performanceReview", "mortgageRefinance", "midlifeCrisis"].includes(killer));
  const mug = KO_MUG[killer] ? `<div class="ko-mug" style="background-image:url(assets/enemies/mugshots/${KO_MUG[killer]}-mugshot-v1.png)"></div>`
    : isBoss ? `<div class="ko-mug boss" style="background-image:url(${window.Spotlight && Spotlight.texUrl ? Spotlight.texUrl("bossart_" + killer, "") : ""})"></div>` : "";
  const banner = `assets/ui/kill-screen/exit-interview-banner-${phone ? "phone" : "desktop"}-v1.jpg`;
  return `<div class="ko-scene" style="--k:${k};--ko-banner:url(${banner})" aria-hidden="true">
      <div class="ko-hero" id="ko-hero" style="background-image:url(assets/characters/portraits/${hero}-defeated-v1.png)"></div>
      ${mug}
      <div class="ko-cap">Taken out by <b>${who}</b> at ${currentAge.toFixed(1)}</div>
    </div>`;
}

function renderGameOverModal(scene, cause, isWin, killer) {
  const modal = document.getElementById("gameover-modal");
  if (!modal) return;
  modal.classList.remove("hidden");

  const mode = window.getRunMode ? window.getRunMode() : "midlife";
  const isCentennial = isWin && currentAge >= 99.5;
  const runScore = window.computeRunScore ? window.computeRunScore(currentAge, runStartAge, runKills, runCoins, isWin) : 0;
  const headline = isCentennial
    ? "👑 CENTENNIAL LEGEND! YOU REACHED AGE 100!"
    : (isWin ? (mode === "midlife" ? `🏆 RETIRED AT ${Math.round(currentAge)}!${window.justUnlockedFull ? " FULL LIFE UNLOCKED" : ""}` : "🏆 YOU SURVIVED TO RETIREMENT!") : "📋 BURNOUT! SHIFT ENDED");

  // Design system B6 (Nov 10): game over and retirement are Moments. Order: a short picture, the headline,
  // SCORE and AGE big, then RETRY (the one orange button) with Shop and Title, then posting your score.
  // The pay stub (paycheck, goals, the stat pills, the score breakdown) folds into a drawer.
  const touchUI = window.matchMedia && matchMedia("(pointer: coarse)").matches;
  const plainHead = isCentennial ? "AGE 100. A LEGEND." : isWin ? (mode === "midlife" ? `RETIRED AT ${Math.round(currentAge)}` : "YOU MADE IT TO RETIREMENT") : "SHIFT ENDED";
  const strip = isWin ? `HR · RE: <b>Your retirement</b>` : `HR · RE: <b>Exit interview</b>`;
  modal.innerHTML = `
    <div class="modal-card gameover-box mo-box ${isWin ? "win-box" : "loss-box"}">
      <div class="mo-art">${isWin ? retirementPartyHtml(isCentennial) : koSceneHtml(killer)}</div>
      <div class="ms-sheet-strip mo-strip">${strip}</div>
      <h2 class="mo-title">${plainHead}</h2>
      ${isWin && window.justUnlockedFull ? `<div class="mo-unlock">Full Life unlocked</div>` : ""}
      <p class="mo-cause">${cause}</p>
      <div class="mo-numbers">
        <div class="mo-num mo-score"><span>SCORE</span><b>${runScore.toLocaleString()}</b></div>
        <div class="mo-num mo-age"><span>AGE</span><b>${currentAge.toFixed(1)}</b><small>Best ${(meta.bestAge || currentAge).toFixed(1)}</small></div>
      </div>
      <div class="ms-sheet-actions mo-actions gameover-actions">
        <div class="ms-left">
          <button type="button" class="ms-btn secondary" id="go-shop-btn"><span class="ms-btn-label">SHOP</span><span class="ms-btn-sub">${meta.coins}k to spend</span></button>
          <button type="button" class="ms-btn secondary go-title-btn" id="go-title-btn"><span class="ms-btn-label">TITLE</span><span class="ms-btn-sub">Change your shift</span></button>
        </div>
        <button type="button" class="ms-btn primary" id="go-retry-btn"><span class="ms-btn-label">RETRY</span><span class="ms-btn-sub">${isWin ? "Do it all again" : "Back on the clock"}</span></button>
      </div>
      ${touchUI ? "" : `<div class="ms-legend"><span><kbd>Space</kbd><kbd>Enter</kbd><kbd>A</kbd>Retry</span></div>`}
      <div class="mo-post score-panel">
        <form class="score-form" id="score-form" autocomplete="off">
          <input id="score-name" maxlength="16" placeholder="Your name" value="${(window.lbSavedName ? window.lbSavedName() : "").replace(/"/g, "")}" aria-label="Your name for the leaderboard">
          <button type="submit" class="ms-btn secondary score-post-btn" id="score-post-btn"><span class="ms-btn-label">POST SCORE</span></button>
        </form>
        <div class="score-names hidden" id="score-names" aria-label="Pick a name"></div>
        <div class="score-msg" id="score-msg"></div>
      </div>
      <details class="mo-stub">
        <summary><span class="ms-row-title">Pay stub</span><span class="ms-row-sub">+${runCoins}k saved · level ${level} · ${runKills} beaten</span></summary>
        <div class="mo-stub-body">
          <div class="gameover-stats">
            <div class="stat-pill"><span>REACHED AGE</span><b>${currentAge.toFixed(1)} (Best: ${(meta.bestAge || currentAge).toFixed(1)})</b></div>
            <div class="stat-pill"><span>SENIORITY</span><b>Level ${level}</b></div>
            <div class="stat-pill"><span>401(k) SAVED</span><b>+${runCoins}k (Bank: ${meta.coins}k)</b></div>
          </div>
          ${runSummaryHtml()}
          <div class="score-break">${Math.max(0, currentAge - runStartAge).toFixed(1)} years · ${runKills} beaten · ${runCoins}k saved${window.getRunTaxBracket && window.getRunTaxBracket() ? ` · Tax Bracket ${window.getRunTaxBracket()}` : ""}</div>
        </div>
      </details>
      <div class="score-panel go-board"><div id="go-leaderboard"></div></div>
      <div class="go-coffee">Midlife Survivors is free. If it made you laugh, <a href="https://ko-fi.com/ramidaud" target="_blank" rel="noopener">buy the developer a coffee</a>.</div>
    </div>
  `;

  // Leaderboard: type a name, post once per run. Typing must not trigger game shortcuts (WASD, M, Space).
  const nameInput = document.getElementById("score-name");
  const scoreForm = document.getElementById("score-form");
  const scoreMsg = document.getElementById("score-msg");
  ["keydown", "keyup", "keypress"].forEach(t => nameInput.addEventListener(t, e => e.stopPropagation()));
  nameInput.addEventListener("pointerdown", e => e.stopPropagation());
  let posted = false;
  scoreForm.addEventListener("submit", async e => {
    e.preventDefault();
    if (posted) return;
    const name = window.lbCleanName(nameInput.value);
    if (!name) { scoreMsg.textContent = "Type a name first."; nameInput.focus(); return; }
    if (window.lbNameOk && !window.lbNameOk(name)) { scoreMsg.textContent = "HR flagged that name. Try another one."; nameInput.select(); return; }
    posted = true;
    window.lbSaveName(name);
    nameInput.blur();
    document.getElementById("score-post-btn").disabled = true;
    scoreMsg.textContent = "Posting…";
    const entry = { name, score: runScore, age: +currentAge.toFixed(2), startAge: runStartAge, character: meta.selectedChar, version: (getVersionInfo().version || "") + (window.SEASONS && meta.boughtOut === SEASONS.current().id ? " B" : "") + (window.isSprintRun && window.isSprintRun() ? " S" : "") + (window.getRunTaxBracket && window.getRunTaxBracket() ? ` T${window.getRunTaxBracket()}` : "") }; // " S" = Sprint (shown as ⚡ on the board)
    const res = await window.lbSubmit(entry);
    // An HTTP 400 means the board answered but turned the score down (Nov 4: Derek's 579,444 hit an old 500,000 cap), so don't call that "couldn't reach".
    scoreMsg.textContent = res.reason === "dev" ? "Dev mode is on, so this score wasn't posted." : res.online ? "Posted to the online leaderboard!"
      : /^HTTP 4/.test(res.reason || "") ? "The online board couldn't accept this score yet. It's saved on this device, and Rami's been told."
      : (window.lbConfigured() ? "Couldn't reach the online board. Saved on this device." : "Saved on this device.");
    sfx("levelUp");
    window.lbRenderInto(document.getElementById("go-leaderboard"), entry);
  });
  document.getElementById("score-post-btn").addEventListener("pointerdown", e => e.stopPropagation());
  window.lbRenderInto(document.getElementById("go-leaderboard"), null);

  // Controllers can't type, so Post Score is part of the D-pad menu (Nov 3, Rami). With no name saved,
  // it offers office-name badges to pick from. Keyboard players can still type their own.
  const postBtn = document.getElementById("score-post-btn"), namesEl = document.getElementById("score-names");
  const submitScore = () => { if (scoreForm.requestSubmit) scoreForm.requestSubmit(); else scoreForm.dispatchEvent(new Event("submit", { cancelable: true })); };
  bindNavItem(postBtn, -1, e => {
    if (e && e.pointerType === "mouse") return; // a mouse click submits the form by itself
    if (posted) return;
    if (window.lbCleanName(nameInput.value)) { submitScore(); return; }
    const pool = ["Dave from IT", "Deb in HR", "Regional Mgr", "Coffee Ninja", "Gary 2.0", "Night Shift", "Reply All", "PTO Pat", "Spreadsheet Sue", "Cubicle King"];
    const pick = Phaser.Utils.Array.Shuffle(pool.slice()).slice(0, 4).map(n => `${n} ${Phaser.Math.Between(10, 99)}`);
    namesEl.innerHTML = `<div class="score-names-head">Pick a name badge (or type one with a keyboard):</div>` +
      pick.map(n => `<button type="button" class="t-style-btn score-name-chip" data-name="${n}">🪪 ${n}</button>`).join("");
    namesEl.classList.remove("hidden");
    namesEl.querySelectorAll(".score-name-chip").forEach((chip, i) => bindNavItem(chip, -2, () => {
      nameInput.value = chip.dataset.name; namesEl.classList.add("hidden"); sfx("pick"); submitScore();
      window.menuNav.refresh("#go-retry-btn");
    }, i === 0));
    sfx("move");
    window.menuNav.refresh(".score-name-chip");
  }, false);

  let retrying = false;
  bindNavItem(document.getElementById("go-retry-btn"), 0, () => {
    if (retrying) return;
    sfx("pick");
    // The hero gets back up and dusts off first (0.7 s), unless reduced motion is on.
    const hero = document.getElementById("ko-hero");
    const go = () => { modal.classList.add("hidden"); scene.scene.restart(); };
    if (hero && !(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches)) { retrying = true; hero.classList.add("up"); setTimeout(go, 700); }
    else go();
  }, true);

  bindNavItem(document.getElementById("go-shop-btn"), 0, () => {
    sfx("pick");
    modal.classList.add("hidden");
    titleSeen = false;
    window.titleViewNext = "shop"; // land on the Shop view, not the main title
    scene.scene.restart();
  }, false);

  // Back to the title screen (Nov 7, Rami): same as the Shop button, but lands on the main title.
  bindNavItem(document.getElementById("go-title-btn"), 1, () => {
    sfx("pick");
    modal.classList.add("hidden");
    titleSeen = false;
    window.titleViewNext = "main";
    scene.scene.restart();
  }, false);

  window.menuNav.refresh();
}

function hideAllModals() {
  window.rebindState = null;
  window.controlsModalOpen = false;
  window.changelogModalOpen = false;
  window.loreModalOpen = false;
  ["lore-modal", "changelog-modal", "controls-modal", "levelup-modal", "pause-modal", "retire80-modal", "title-modal", "gameover-modal"].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.classList.add("hidden");
  });
}

// Polls draw their buttons after a moment (assets/ui/ms-poll.js); hook them into controller navigation when they appear (Nov 5).
document.addEventListener("ms-poll-rendered", e => {
  const el = e.detail && e.detail.el; if (!el || !el.closest(".ui-modal, #title-modal")) return;
  el.querySelectorAll(".ms-poll-opt").forEach(b => { if (!b.classList.contains("nav-item")) bindNavItem(b, 0.5, ev => { if (ev && ev.type === "nav-activate") b.click(); }); });
  if (window.menuNav && window.menuNav.focusedEl && !document.contains(window.menuNav.focusedEl)) window.menuNav.refresh();
});
