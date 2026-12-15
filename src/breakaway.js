// Breakaway: the Soccer Dad's signature habit (Dec 15). Numbers live in src/data/hero-styles.js.
//
// "Momentum" is just a timer: every frame Dale keeps running roughly the same way, it grows. Turn hard or stop, and
// it drains. The timer becomes a speed bonus, and when it's full he can bump small enemies aside.
// main.js calls Breakaway.reset() at run start, speedMult() each frame when it sets your velocity,
// and tryBump() when an enemy touches you.
window.Breakaway = (() => {
  const B = () => (window.HERO_STYLES && HERO_STYLES.breakaway) || {};
  let on = false, charge = 0, hx = 0, hy = 0, lastCallout = -1e9, trail = [], trailAt = 0;

  function reset(enabled) {
    on = !!enabled && !/[?&]breakaway=0/.test(location.search); // ?breakaway=0 turns it off for comparison
    charge = 0; hx = 0; hy = 0; lastCallout = -1e9;
    trail.forEach(t => t.destroy()); trail = []; trailAt = 0;
  }

  function full() { const b = B(); return on && charge >= (b.fullAtMs || 2000); }
  function level() { // 0 to 1: how much of the speed bonus is unlocked
    const b = B(), a = b.buildAfterMs || 500, f = b.fullAtMs || 2000;
    return on ? Math.max(0, Math.min(1, (charge - a) / Math.max(1, f - a))) : 0;
  }

  // x, y: this frame's move direction (already normalized, or 0, 0 when standing). dt in ms.
  function step(scene, player, x, y, dt, nowMs) {
    if (!on || !player) return 1;
    const b = B(), f = b.fullAtMs || 2000, wasFull = full();
    if (x || y) {
      const same = (hx || hy) ? (x * hx + y * hy) : 1; // 1 = same way, 0 = right angle, -1 = turned around
      if (same >= (b.turnTolerance ?? 0.6)) charge = Math.min(f, charge + dt);
      else charge = Math.max(0, charge - dt * (b.loseRateMult || 4) * 2); // a hard cut costs a lot
      // The heading follows you slowly, so a gentle curve still counts as "the same way".
      hx = hx * 0.85 + x * 0.15; hy = hy * 0.85 + y * 0.15;
      const l = Math.hypot(hx, hy) || 1; hx /= l; hy /= l;
    } else {
      charge = Math.max(0, charge - dt * (b.loseRateMult || 4));
    }
    if (full() && !wasFull && nowMs - lastCallout > (b.calloutGapMs || 9000)) {
      lastCallout = nowMs;
      pop(scene, player, Phaser.Utils.Array.GetRandom(b.lines || ["BREAKAWAY!"]));
      if (typeof sfx === "function") sfx("catch");
    }
    drawTrail(scene, player, nowMs);
    return 1 + (b.maxSpeedBonus || 0.15) * level();
  }

  // Speed lines: faint cream copies of Dale's feet left behind him while the run is building, solid at full speed.
  function drawTrail(scene, player, nowMs) {
    const lv = level();
    if (lv <= 0 || nowMs - trailAt < 70) return;
    trailAt = nowMs;
    const quiet = window.reduceFlashing && reduceFlashing();
    const dot = scene.add.ellipse(player.x - hx * 16, player.y + 22 - hy * 8, 24, 9, 0xFFF0CF, (quiet ? 0.3 : 0.6) * lv)
      .setStrokeStyle(2, 0x3E7775, (quiet ? 0.3 : 0.7) * lv).setDepth(player.depth - 0.2); // cream with a teal edge, so it reads on the beige office floor
    trail.push(dot);
    scene.tweens.add({ targets: dot, alpha: 0, scaleX: 0.4, duration: 360, onComplete: () => { dot.destroy(); trail = trail.filter(t => t !== dot); } });
  }

  function pop(scene, player, line) {
    const t = scene.add.text(player.x, player.y - 46, line, { fontFamily: "Silkscreen, monospace", fontSize: "14px", color: "#FFF0CF", stroke: "#171C35", strokeThickness: 3 }).setOrigin(0.5).setDepth(50002);
    (window.WorldText && WorldText.cap(t)), scene.tweens.add({ targets: t, y: t.y - 22, alpha: 0, duration: 760, onComplete: () => t.destroy() });
  }

  // Called from hurtPlayer. Returns true when Dale shoulders the enemy aside instead of taking the hit.
  function tryBump(scene, player, bill, nowMs) {
    if (!full() || !bill || bill.isBoss || bill.elite || typeof bill.setVelocity !== "function") return false;
    const b = B(), dx = bill.x - player.x, dy = bill.y - player.y, d = Math.hypot(dx, dy) || 1;
    bill.cringeUntil = nowMs + (b.bumpStaggerMs || 420);
    bill.setVelocity(dx / d * (b.bumpPush || 340), dy / d * (b.bumpPush || 340));
    if (Math.random() < 0.25) pop(scene, bill, Phaser.Utils.Array.GetRandom(b.bumpLines || ["WATCH IT!"]));
    return true;
  }

  return { reset, step, full, level, tryBump };
})();
