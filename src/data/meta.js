// Meta-progression & Full Save State System (`src/data/meta.js`):
// 1. Permanent Career Save (`midlife_survivors_save_v1`): 401(k) Coins, shop ranks, unlocked characters,
//    Career Best Age, and Unlocked Decade Checkpoints (40, 50, 60, 70, 80 Senior Mode!).
// 2. Live Mid-Run Save State (`midlife_survivors_active_run_v1`): Auto-saves your exact Age, Level, HP,
//    and upgrades so you can close the browser or take a break and Resume Run anytime!

// Permanent upgrades. Cost of the next rank = baseCost x (rank + 1), in thousands.
// Tuned (Oct 31) so a first run buys about one cheap rank and maxing everything takes many runs.
// A shop item with unlockAchievement stays locked until that achievement is earned.
window.shopItemLocked = (item, m) => { m = m || window.meta; return !!(item && item.unlockAchievement && !(m && m.achievements && m.achievements.unlocked && m.achievements.unlocked[item.unlockAchievement])); };
// Coin economy (Nov 5, Rami OK'd the four-part fix). Tune these from the dev end screen's "COINS BY SOURCE" line.
window.COIN_ECONOMY = {
  paycheckPerYear: 3,   // every run pays 3k per year survived when it ends, so even a quick death buys something
  taperStartAge: 55,    // from this age, coins that drop or come from chests/dividends shrink...
  taperPerYear: 0.05,   // ...by 5% a year...
  taperFloor: 0.3,      // ...but never below 30%. (Score still counts the full amount.)
  inflationPerRank: 0.08 // "lifestyle inflation": every rank you own makes the next purchase 8% pricier
};
// What a shop item's next rank costs right now.
window.shopPrice = (item, m) => {
  m = m || window.meta; const ranks = (m && m.ranks) || {}, r = ranks[item.id] || 0;
  const owned = Object.values(ranks).reduce((a, b) => a + (b || 0), 0);
  return Math.round(item.baseCost * (r + 1) * (1 + (COIN_ECONOMY.inflationPerRank || 0) * owned));
};
window.META_SHOP = [
  { id: "compoundInterest", name: "Employer Match",    icon: "🤝", desc: "+2 max HP at start of run",         baseCost: 8,  maxRank: 6 },
  { id: "espressoMachine",  name: "Home Espresso",     icon: "☕", desc: "+10% starting move & fire speed",   baseCost: 12, maxRank: 6 },
  { id: "taxWriteOff",      name: "CPA on Retainer",   icon: "🧮", desc: "+25% starting gem magnet range",    baseCost: 6,  maxRank: 5 },
  { id: "pensionPlan",      name: "Roth IRA & Pension", icon: "🏦", desc: "+1 starting damage to all weapons", baseCost: 25, maxRank: 4 },
  { id: "continuingEd",     name: "Continuing Ed",     icon: "🎓", desc: "+8% Wisdom (XP) from every gem",    baseCost: 10, maxRank: 5 },
  { id: "sideHustle",       name: "Side Hustle",       icon: "💼", desc: "+15% 401(k) coins earned",          baseCost: 10, maxRank: 5 },
  { id: "secondOpinion",    name: "Second Opinion",    icon: "🩺", desc: "Survive a fatal hit with half HP (once per rank, per run)", baseCost: 60, maxRank: 2 },
  { id: "delayedRetirement", name: "Delayed Retirement", icon: "⏳", desc: "Overtime: Midlife runs last 5 more years", baseCost: 40, maxRank: 3 },
  // Reroll (Nov 5, Rami: "something you could unlock after some effort"). Locked until Middle Management (reach 55).
  { id: "sleepOnIt",        name: "Sleep On It",       icon: "💤", desc: "+1 level-up reroll per run: swap all three cards for new ones", baseCost: 15, maxRank: 3,
    unlockAchievement: "middleManagement", lockedDesc: "Locked: reach age 55 in any run (Middle Management)." }
];

// Coming soon in the 401(k) Shop: shown as greyed-out mystery tiles. Add real ones to META_SHOP when they ship.
window.SHOP_COMING_SOON = [
  { hint: "Pending HR approval." },
  { hint: "Legal is still reading it." },
  { hint: "Rumored to involve a standing desk." },
  { hint: "Marked CONFIDENTIAL in red pen." }
];

window.CHARACTERS = [
  {
    id: "officeWorker",
    name: "The 9-to-5er",
    tagline: "Balanced stats, +2 health. Starts with Coffee Splash.",
    cost: 0,
    apply: s => { s.maxHp += 2; } // +2 max HP: one more mistake allowed while learning (Grok final pass, Nov 4)
  },
  {
    id: "photographer", // internal id kept so existing saves and unlocks still work; shown as The Soccer Dad
    name: "The Soccer Dad",
    tagline: "Starts with Dad Joke. Breakaway: keep running one way to speed up, then bump small enemies aside.",
    cost: 10,
    apply: s => { s.dadJoke = true; s.jokeRadius = Math.round(s.jokeRadius * 1.25); s.speed = Math.round(s.speed * 1.12); s.breakaway = true; }
  },
  {
    id: "gradStudent",
    name: "The Grad Student at 45",
    tagline: 'Starts with "No." shockwave, a huge gem magnet, and slightly faster weapons.',
    cost: 15,
    apply: s => { s.wordNo = true; s.magnetRadius = Math.round(s.magnetRadius * 1.5); s.cooldownMult *= 0.9; }
  },
  {
    // Ben (Nov 3): Rami's friend since 2002, when they both worked IT for Kent State's journalism school.
    // Unlocked by the Required Reading achievement (finish 10 devlog memos). Art by ChatGPT.
    id: "coldWarCowboy",
    name: "The Coldwar Cowboy",
    tagline: 'IT since 2002. Starts with the Floppy Disk. Once a run: "Have you tried turning it off and on again?"',
    cost: 0,
    unlock: "requiredReading",
    lockedLabel: "READ 10 MEMOS",
    apply: s => { s.remote = true; s.floppy = true; s.maxHp += 2; s.reboot = true; }
  }
];

window.DECADE_CHECKPOINTS = [
  { age: 40, name: "Age 40: The Grind Begins",    bonusLevels: 0 },
  { age: 50, name: "Age 50: Silver Fox Era",      bonusLevels: 1 },
  { age: 60, name: "Age 60: Empty Nest Decade",   bonusLevels: 2 },
  { age: 70, name: "Age 70: HOA Battleground",    bonusLevels: 3 },
  { age: 80, name: "Age 80: The Bonus Years", bonusLevels: 4 }
];

// Default Cross-Device Input Configuration (Keyboard, Mouse, Touch & Game Controller)
window.DEFAULT_CONTROLS = {
  // 1. Keyboard bindings (Event.code strings)
  keyUp: "KeyW",
  keyDown: "KeyS",
  keyLeft: "KeyA",
  keyRight: "KeyD",
  keyPause: "Space",
  keyView: "KeyV",
  keyMute: "KeyM",
  arrowMove: true,            // Arrow keys also move player alongside custom keys

  // 2. Mouse controls
  mouseMoveMode: "holdFollow", // "holdFollow" | "cursorFollow" | "clickDrag" | "off"
  mouseRightClick: "pause",    // "pause" | "move" | "view"
  mouseWheelView: true,        // Mouse wheel cycles Visual Engine during gameplay

  // 3. Touch controls
  touchMode: "floating",       // "floating" | "fixedLeft" | "fixedRight" | "directTouch"
  touchSensitivity: "normal",  // "high" (5px) | "normal" (10px) | "low" (18px)

  // 4. Video Game Controller (HTML5 Gamepad API standard button indices)
  padConfirmBtn: 0,            // 0 = A / Cross
  padPauseBtn: 9,              // 9 = Start / Options
  padViewBtn: 3,               // 3 = Y / Triangle
  padMuteBtn: 2,               // 2 = X / Square
  padDeadzone: 0.22            // 0.15 | 0.22 | 0.35
};

window.formatKeyCode = function(code) {
  if (!code) return "NONE";
  if (code.startsWith("Key")) return code.slice(3).toUpperCase();
  if (code.startsWith("Digit")) return code.slice(5);
  if (code.startsWith("Numpad")) return "NUM " + code.slice(6).toUpperCase();
  const map = {
    Space: "SPACE",
    Escape: "ESC",
    Enter: "ENTER",
    Tab: "TAB",
    ShiftLeft: "L-SHIFT",
    ShiftRight: "R-SHIFT",
    ControlLeft: "L-CTRL",
    ControlRight: "R-CTRL",
    AltLeft: "L-ALT",
    AltRight: "R-ALT",
    ArrowUp: "▲ UP",
    ArrowDown: "▼ DOWN",
    ArrowLeft: "◀ LEFT",
    ArrowRight: "▶ RIGHT",
    Backspace: "BACKSPACE"
  };
  return map[code] || code.toUpperCase();
};

window.PAD_BUTTON_NAMES = {
  0: "A / Cross",
  1: "B / Circle",
  2: "X / Square",
  3: "Y / Triangle",
  4: "LB / L1",
  5: "RB / R1",
  6: "LT / L2",
  7: "RT / R2",
  8: "Select / Share",
  9: "Start / Options",
  10: "L3 Stick",
  11: "R3 Stick"
};

window.formatPadButton = function(idx) {
  return window.PAD_BUTTON_NAMES[idx] || `Button ${idx}`;
};

// Default Accessibility Configuration (Saved in localStorage)
window.DEFAULT_ACCESSIBILITY = {
  textScale: "normal",       // "normal" (100%) | "large" (115%) | "xl" (130%)
  highContrast: false,       // High-contrast solid dark panels + clean sans-serif display font
  colorblindMode: "none",    // "none" | "highVis" | "deuteranopia" | "tritanopia"
  screenShake: 1.0,          // 1.0 (100% Full) | 0.5 (50% Gentle) | 0.0 (OFF - No Shake/Flash)
  gameSpeed: 1.0,            // 1.0 (100% Normal) | 0.85 (85% Relaxed) | 0.7 (70% Story) | 0.5 (50% Slow-Mo)
  autoMagnet: "standard",    // "standard" | "wide" (2x Range) | "auto" (Full-Screen Auto-Collect)
  largeCaptions: false       // Enlarged Dad Joke speech bubbles + visual audio alerts
};

const SAVE_KEY = "midlife_survivors_save_v1";
const RUN_SAVE_KEY = "midlife_survivors_active_run_v1";

// Shared career (Dec 25, plan docs/plans/shared-career.md). Once a save has "mergedAt", the 3D game writes to
// this same file. So before every save we re-read the file and lay this tab's own changes on top of it
// (coins as a +/- change, ranks and records take the higher value). A stale tab can never overwrite 3D's coins.
const SHARED_FIELDS = ["coins", "ranks", "bestAge", "bestScore", "runsPlayed", "unlockedChars", "unlockedDecades", "fullLifeUnlocked", "achievements", "played", "walked3d"];
let walletBase = null;
function noteWalletBase(m) { walletBase = m && m.mergedAt ? { coins: m.coins | 0, ranks: Object.assign({}, m.ranks) } : null; }
function layerOnStored(meta) {
  if (!walletBase || !window.CareerMerge) return;
  let stored = null;
  try { stored = JSON.parse(localStorage.getItem(SAVE_KEY) || "null"); } catch (e) {}
  if (!stored || !stored.mergedAt) return;
  const mine = Object.assign({}, meta, { importedCoins2d: walletBase.coins });
  const myRanks = meta.ranks;
  const res = window.CareerMerge.mergeCareers(stored, mine, stored.mergedAt).save;
  for (const k of SHARED_FIELDS) if (k in res) meta[k] = res[k];
  for (const k of Object.keys(stored)) if (!(k in meta)) meta[k] = stored[k];
  // Ranks only merge up when another tab changed them. Otherwise this tab's own ranks stand (the Buyout lowers them on purpose).
  if (JSON.stringify(stored.ranks || {}) === JSON.stringify(walletBase.ranks)) meta.ranks = myRanks;
  if (stored.settings3d) meta.settings3d = stored.settings3d;
  meta.mergedAt = stored.mergedAt;
}

function loadMeta() {
  const loaded = loadMetaFile();
  noteWalletBase(loaded);
  return loaded;
}

function loadMetaFile() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      // Start from everything that was saved, so newer fields (mapFound, sprint, keepsakes, shopSeen...) survive a reload.
      // Nov 5: the old fixed list quietly dropped those. The lines below still clean up and default the core fields.
      return Object.assign({}, parsed, {
        coins: parsed.coins || 0,
        ranks: parsed.ranks || {},
        // Ben unlocks with Required Reading; players who already earned it get him on load (Nov 3).
        unlockedChars: Object.assign({}, parsed.unlockedChars || { officeWorker: true }, parsed.achievements && parsed.achievements.unlocked && parsed.achievements.unlocked.requiredReading ? { coldWarCowboy: true } : {}),
        selectedChar: parsed.selectedChar || "officeWorker",
        bestAge: parsed.bestAge || 40.0,
        unlockedDecades: parsed.unlockedDecades || [40],
        startDecade: parsed.startDecade || 40,
        selectedStage: parsed.selectedStage || "auto",
        tipsOff: !!parsed.tipsOff, // Game Tips switch in the Pause menu
        runMode: parsed.runMode || "midlife",      // "midlife" (40-65) or "full" (40-100)
        fullLifeUnlocked: !!parsed.fullLifeUnlocked,
        taxBracket: Math.max(0, Math.min(5, parsed.taxBracket | 0)), // opt-in difficulty (src/data/heat.js)
        achievements: Object.assign({ unlocked: {}, life: { splits: 0, plants: 0, evos: {} } }, parsed.achievements || {}),
        controls: Object.assign({}, window.DEFAULT_CONTROLS, parsed.controls || {}),
        accessibility: Object.assign({}, window.DEFAULT_ACCESSIBILITY, parsed.accessibility || {}),
        runsPlayed: parsed.runsPlayed || 0,   // for the title screen's welcome-back tile (Nov 3)
        bestScore: parsed.bestScore || 0,
        lastRun: parsed.lastRun || null,
        played: parsed.played || {}         // runs per device type + controller runs (Hybrid Schedule achievements)
      });
    }
  } catch (e) {}
  return {
    coins: 0,
    ranks: {},
    unlockedChars: { officeWorker: true },
    selectedChar: "officeWorker",
    bestAge: 40.0,
    unlockedDecades: [40],
    startDecade: 40,
    selectedStage: "auto",
    runMode: "midlife",
    fullLifeUnlocked: false,
    taxBracket: 0,
    achievements: { unlocked: {}, life: { splits: 0, plants: 0, evos: {} } },
    controls: Object.assign({}, window.DEFAULT_CONTROLS),
    accessibility: Object.assign({}, window.DEFAULT_ACCESSIBILITY)
  };
}

function saveMeta(meta) {
  try { layerOnStored(meta); } catch (e) {}
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(meta)); noteWalletBase(meta); } catch (e) {}
}

function saveRunState(runData) {
  try { localStorage.setItem(RUN_SAVE_KEY, JSON.stringify(runData)); } catch (e) {}
}

function loadRunState() {
  try {
    const raw = localStorage.getItem(RUN_SAVE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    return null;
  }
}

function clearRunState() {
  try { localStorage.removeItem(RUN_SAVE_KEY); } catch (e) {}
}
