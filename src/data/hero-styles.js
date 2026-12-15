// Hero play styles (Dec 15, Rami: "every character should play slightly differently", like Deep Rock Galactic: Survivor).
// Plan: docs/plans/hero-play-styles.md. Each hero gets a body, one signature habit and favorite weapons.
// Only Dale's habit is built so far. Change the numbers, reload, and feel the difference.
window.HERO_STYLES = {
  // Dale, The Soccer Dad: BREAKAWAY. Keep running the same general way and he picks up speed.
  // At top speed, small enemies he runs into get bumped aside instead of hurting him. Bosses and elites still hurt.
  breakaway: {
    buildAfterMs: 500,    // run this long before the speed starts climbing
    fullAtMs: 2000,       // ...and this long to reach top speed
    maxSpeedBonus: 0.15,  // top speed is 15% faster
    turnTolerance: 0.6,   // how sharp a turn keeps the run going (1 = dead straight only, 0 = up to a right angle)
    loseRateMult: 4,      // stopping drains the run 4x faster than it builds (a quick tap keeps a little)
    bumpPush: 340,        // how hard a bumped enemy gets shoved away
    bumpStaggerMs: 420,   // how long a bumped enemy stands there looking surprised
    calloutGapMs: 9000,   // the BREAKAWAY! cue shows at most this often
    lines: ["BREAKAWAY!", "ON YOUR LEFT!", "COACH IS RUNNING!", "HUSTLE!"],
    bumpLines: ["OUT OF BOUNDS!", "YELLOW CARD!", "SHOULDER CHECK!", "WATCH IT!"]
  }
};
