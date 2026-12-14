// Self-contained copies checked by tools/check-career.cjs.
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

window.DEFAULT_ACCESSIBILITY = {
  textScale: "normal",       // "normal" (100%) | "large" (115%) | "xl" (130%)
  highContrast: false,       // High-contrast solid dark panels + clean sans-serif display font
  colorblindMode: "none",    // "none" | "highVis" | "deuteranopia" | "tritanopia"
  screenShake: 1.0,          // 1.0 (100% Full) | 0.5 (50% Gentle) | 0.0 (OFF - No Shake/Flash)
  gameSpeed: 1.0,            // 1.0 (100% Normal) | 0.85 (85% Relaxed) | 0.7 (70% Story) | 0.5 (50% Slow-Mo)
  autoMagnet: "standard",    // "standard" | "wide" (2x Range) | "auto" (Full-Screen Auto-Collect)
  largeCaptions: false       // Enlarged Dad Joke speech bubbles + visual audio alerts
};

OFFICE.coin={
    name: "401(k) Coin",
    value: 1,
    bankMult: 0.5,           // half of each coin's value reaches your bank (Oct 31: runs were paying far too much)
    dropChance: 0.06,        // 6% of regular enemies drop a coin (was 55%, then 30%: strong runs paid millions)
    size: 16,
    color: 0xf5c542,
    // Compound Interest Tiers: the longer you survive in a run, the more each 401(k) Coin is worth!
    compoundTiers: [         // coin value by age (kept small: coins now pay roughly by time survived, not by kill count)
      { minSeconds: 0, minAge: 40, value: 1, label: "1x MATCH" },
      { minSeconds: 0, minAge: 55, value: 2, label: "2x VESTED" },
      { minSeconds: 0, minAge: 75, value: 3, label: "3x GOLDEN" }
    ],
    // Every 5 years of Age survived in a run awards a scaling Compound Dividend bonus!
    dividendEveryYears: 5,
    dividendBase: 3          // +3k at Age 45, +5k at 50, +7k at 55, +9k at 60, +11k at 65...
  };
OFFICE.coinLife=60;
OFFICE.hustle={bonusUntilAge:55,pxPerCoin:6000,perNewArea:4,bonusCap:60};
OFFICE.lateSecondsPerYear=25;
OFFICE.overtimeYearsPerRank=5;
