// Hits and weapons: damage numbers, damaging enemies and plants, the Dad Joke / Word No / Coffee attacks and speech bubble,
// moved out of src/main.js (Dec 27) with no changes to how they work. Loaded just before main.js; shares its globals (bills, player, stats...).

// Pop a floating damage number above an enemy that drifts up and fades out.
// Damage numbers (Nov 4, Fable review #2): one bitmap font in the game's pixel font (Silkscreen) and a pool of
// about 40 reusable numbers, instead of a brand-new text texture for every hit. At most 6 new numbers per frame.
const DMG = { pool: 40, perFrame: 6, font: "ms_dmgfont", chars: "-0123456789+" };
function dmgFontReady(sc) {
  if (sc.cache.bitmapFont.exists(DMG.font)) return true;
  if (!(document.fonts && document.fonts.check && document.fonts.check("16px Silkscreen"))) return false; // wait for the pixel font
  const cw = 15, ch = 20, key = DMG.font + "_tex";
  if (!sc.textures.exists(key)) {
    const t = sc.textures.createCanvas(key, cw * DMG.chars.length, ch), c = t.getContext();
    c.font = "16px Silkscreen"; c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round";
    [...DMG.chars].forEach((g, i) => { const x = i * cw + cw / 2, y = ch / 2 + 1;
      c.lineWidth = 4; c.strokeStyle = "#171C35"; c.strokeText(g, x, y); c.fillStyle = "#FFF0CF"; c.fillText(g, x, y); });
    t.refresh(); t.setFilter(Phaser.Textures.FilterMode.NEAREST);
  }
  sc.cache.bitmapFont.add(DMG.font, Phaser.GameObjects.RetroFont.Parse(sc, { image: key, width: cw, height: ch, chars: DMG.chars, charsPerRow: DMG.chars.length, "spacing.x": 0, "spacing.y": 0, "offset.x": 0, "offset.y": 0 }));
  return true;
}
function popDamageNumber(sc, x, y, amount, crit) {
  const big = amount >= 2;
  const pt = project3DToPhaserWorld(sc, x, 34, y);
  const frame = sc.game.loop.frame;
  if (sc._dmgFrame !== frame) { sc._dmgFrame = frame; sc._dmgCount = 0; }
  if (++sc._dmgCount > DMG.perFrame) return; // a huge swarm hit at once: skip the extras
  if (!dmgFontReady(sc)) { // fallback until the pixel font has loaded
    const txt = sc.add.text(pt.x + Phaser.Math.Between(-8, 8), pt.y - 14, `-${amount}`, { fontFamily: "monospace", fontSize: big ? "16px" : "13px", fontStyle: "bold", color: big ? "#EF9347" : "#FFF0CF", stroke: "#171C35", strokeThickness: 3 }).setOrigin(0.5).setDepth(49500);
    sc.tweens.add({ targets: txt, y: txt.y - 26, alpha: 0, duration: 460, ease: "Cubic.easeOut", onComplete: () => txt.destroy() });
    return;
  }
  const pool = sc._dmgPool || (sc._dmgPool = []);
  let t = pool.find(o => !o.visible);
  if (!t) {
    if (pool.length >= DMG.pool) return; // every number is still on screen: skip this one
    t = sc.add.bitmapText(0, 0, DMG.font, "", 20).setOrigin(0.5).setDepth(49500); // above the lighting so numbers stay readable
    pool.push(t);
  }
  sc.tweens.killTweensOf(t);
  t.setText(`-${amount}`).setPosition(pt.x + Phaser.Math.Between(-8, 8), pt.y - 14).setAlpha(1).setVisible(true)
    .setScale(crit ? 1.3 : big ? 1 : 0.8).setTint(crit ? 0xC45C4B : big ? 0xEF9347 : 0xffffff);
  sc.tweens.add({ targets: t, y: t.y - 26, alpha: 0, scale: crit ? 1.7 : big ? 1.25 : 0.8, duration: 460, ease: "Cubic.easeOut", onComplete: () => t.setVisible(false) });
}

// Burst shredded paper / confetti scraps when an enemy is paid off or defeated!
function burstConfetti(sc, x, y, baseColor, count = 6) {
  const cols = [baseColor || 0x6fbf73, 0xffffff, 0xf5c542];
  for (let i = 0; i < count; i++) {
    const ang = (Math.PI * 2 * i) / count + Phaser.Math.FloatBetween(-0.3, 0.3);
    const dist = Phaser.Math.Between(18, 38);
    const scrap = sc.add.rectangle(x, y, 5, 3, cols[i % cols.length]).setDepth(14);
    sc.tweens.add({
      targets: scrap,
      x: x + Math.cos(ang) * dist,
      y: y + Math.sin(ang) * dist,
      angle: Phaser.Math.Between(-180, 180),
      alpha: 0,
      duration: 360,
      onComplete: () => scrap.destroy()
    });
  }
}

// Apply damage to one enemy (shared by all weapons so gems, chests, flashes and sounds always match).
// Knock a Group Chat ping out of the air. A little puff, and now and then a "LEFT ON READ" so you know it was you.
let lastPingPopTextAt = -1e9;
function popPing(ping) {
  if (!ping || !ping.active) return;
  const sc = ping.scene, x = ping.x, y = ping.y;
  ping.destroy();
  if (!sc || !sc.add) return;
  if (typeof burstConfetti === "function") burstConfetti(sc, x, y, 0x8ff0a8, 5);
  if (runElapsedMs - lastPingPopTextAt > 1800) {
    lastPingPopTextAt = runElapsedMs;
    const t = sc.add.text(x, y - 14, "LEFT ON READ", { fontFamily: "Silkscreen, monospace", fontSize: "10px", color: "#8ff0a8", stroke: "#171C35", strokeThickness: 3 }).setOrigin(0.5).setDepth(50002);
    (window.WorldText && WorldText.cap(t)), sc.tweens.add({ targets: t, y: t.y - 16, alpha: 0, duration: 700, onComplete: () => t.destroy() });
  }
  stats.pingsPopped = (stats.pingsPopped || 0) + 1;
}
// Pop every ping within r px of (x, y). Used by area weapons and by any hit on an enemy.
function popPingsNear(x, y, r) {
  if (!pings) return;
  const r2 = r * r;
  pings.getChildren().slice().forEach(pg => { if (pg.active && (pg.x - x) ** 2 + (pg.y - y) ** 2 <= r2) popPing(pg); });
}
window.popPingsNear = popPingsNear;

function damageBill(bill, amount) {
  if (!bill.active) return;
  if (bill.ghost) return; // faded 3 AM Thoughts ignore auras too
  const sc = bill.scene;
  if (runElapsedMs < buffs.damageUntil) amount = Math.ceil(amount * buffs.damageMult); // Focus Block
  if (stats.seniorityDmg > 1) amount = Math.ceil(amount * stats.seniorityDmg); // maxed-chest Seniority perks
  let crit = false;
  if (stats.crit && Math.random() < stats.crit) { amount *= 2; crit = true; } // Bifocals
  // The Gold Watch can't be beaten, only wound back: hits push it away and slow its hands (Rami, Nov 3).
  if (bill.kind === "goldWatch" && window.GoldWatch) { GoldWatch.wind(sc, bill, amount, player); if (window.Juice) Juice.hit(sc, bill, player, runElapsedMs); return; }
  if (bill.kind === "theReaper") return; // the finish line can't be hurt; walk into it
  if (bill.kind === "holidayParty" && window.HolidayParty) amount = HolidayParty.shieldDamage(sc, bill, amount); // Nov 9: the conga line protects her
  bill.hp -= amount;
  popDamageNumber(sc, bill.x, bill.y, amount, crit);
  if (bill.hp > 0) {
    sfx("hit");
    if (bill.isBoss) bill.tag.setText(`${ENEMIES[bill.kind].label}${bill._shielded ? " 🛡" : ""}:${bill.hp}`);
    if (!(window.reduceFlashing && reduceFlashing())) bill.setTintFill(0xffffff); // quick white flash so you can see the hit
    // Squash-and-stretch on the drawn sprite plus a small shove (src/juice.js). The hit box never changes size.
    if (window.Juice) Juice.hit(sc, bill, player, runElapsedMs);
    sc.time.delayedCall(60, () => { if (bill.active) bill.clearTint(); });
  } else {
    runKills += bill.isBoss ? 25 : 1; // bosses count extra toward your score
    if (window.teach && teach.on && !teach.killShown && !bill.isBoss && window.FirstMinute) { teach.killShown = true; FirstMinute.firstKill(sc, bill); }
    { // Score parts (src/data/leaderboard.js): kill points level off late in each year; bosses pay a bonus, more for a quick kill.
      const L = window.LEADERBOARD || {};
      if (bill.isBoss) {
        const secs = Math.max(0, (runElapsedMs - (bill.spawnedMs != null ? bill.spawnedMs : runElapsedMs)) / 1000);
        const fast = Math.max(0, Math.min(1, ((L.bossSlowSecs || 120) - secs) / ((L.bossSlowSecs || 120) - (L.bossFastSecs || 30))));
        const pts = Math.round((L.bossBonus || 5000) + (L.bossFastBonus || 5000) * fast);
        stats.bossPts = (stats.bossPts || 0) + pts; bill.scoreBonus = pts;
      } else {
        const yr = Math.floor(currentAge);
        if (stats.killYear !== yr) { stats.killYear = yr; stats.killYearN = 0; }
        stats.killYearN++;
        stats.killPts = (stats.killPts || 0) + (stats.killYearN <= (L.killPointsCapPerYear || 400) ? (L.pointsPerKill || 2) : (L.pointsPerKillOverCap ?? 0.25)) * (1 + (window.Workload ? Workload.fx("scoreMult") : 0)); // overtime pay
      }
    }
    window.achEvent(bill.isBoss ? "bossKill" : "kill", { kind: bill.kind });
    sfx(bill.isBoss ? "bossDefeat" : "billPaid");
    const E = ENEMIES[bill.kind] || ENEMIES.bill;
    if (bill.isBoss && window.BossDown) BossDown.play(sc, bill, E.color); // the big, slow-motion boss defeat (src/boss-down.js)
    else if (window.Juice) Juice.death(sc, bill); // flash, squash and pop
    if (window.Remains && !bill.clockOut) Remains.add(sc, bill.x, bill.y, E.color, bill.isBoss, bill.kind); // a little pile of scraps that fades (src/remains.js)
    burstConfetti(sc, bill.x, bill.y, E.color, bill.isBoss ? 16 : 8);
    { // Nov 12: Maple Hollow's snack drops (MAPLE_HOLLOW.snackDrop), since home has no interns, errands or office plants
      const SD = window.STAGE_ID === "home" && !bill.isBoss && window.MAPLE_HOLLOW && MAPLE_HOLLOW.snackDrop;
      if (SD && window.pizzas && runElapsedMs >= (window.homeSnackReadyAt || 0) && Math.random() < SD.chance) {
        window.homeSnackReadyAt = runElapsedMs + (SD.cooldownMs || 20000);
        const pz = window.pizzas.create(bill.x, bill.y - 6, "pizza").setDepth(3); pz.dieAt = runElapsedMs + (SD.lifeMs || 45000);
      }
    }
    if (bill.elite) { // the jackpot
      const EL = INTENSITY.elites;
      sc.cameras.main.shake(90, 0.004);
      burstConfetti(sc, bill.x, bill.y, 0xff7a5c, 14);
      for (let i = 0; i < EL.gems; i++) gems.create(bill.x + Phaser.Math.Between(-18, 18), bill.y + Phaser.Math.Between(-14, 14), "gem").setDepth(3);
      for (let i = 0; i < EL.coins; i++) spawnCoin(bill.x + (i - 0.5) * 14, bill.y + 12, 1);
      maybeDropSalad(sc, bill.x, bill.y - 10, EL);
    }
    if (bill.isBoss) {
      window.lastBossDownMs = runElapsedMs; // the next boss gives you a breather to open the chest (BOSS_QUEUE.breatherMs)
      sc.cameras.main.shake(220, 0.012);
      const ch = chests.create(bill.x, bill.y, "chest").setDepth(3);
      ch.bossKind = bill.kind; // decides how many rewards the chest pays (PICKUPS.bossChest.tiers)
      ch.readyAt = runElapsedMs + ((window.BOSS_DOWN && BOSS_DOWN.chestDelayMs) || 2000); // let the defeat animation play before the chest comes to you
      // Nov 8 (Rami: no chest after the first two bosses): the chest is set up before anything fancy can fail
      try { if (window.Lighting) Lighting.fx("lootDrop", bill.x, bill.y); } catch (e) { console.warn("[chest] light", e); }
      try { if (window.Spotlight) Spotlight.tip("chest"); } catch (e) { console.warn("[chest] tip", e); } // first boss chest ever
      ch.tag = sc.add.text(bill.x, bill.y, "BONUS", {
        fontFamily: "Silkscreen, monospace", fontSize: "11px", color: "#EF9347", stroke: "#171C35", strokeThickness: 3
      }).setOrigin(0.5, 1.6).setDepth(4);
      for (let i = -2; i <= 2; i++) spawnCoin(bill.x + i * 10, bill.y + 14, 2);
      { const drop = window.BOSS_ATTACKS && BOSS_ATTACKS[bill.kind] && BOSS_ATTACKS[bill.kind].drop; // Nov 9: some bosses leave a pickup (the New Boss: his spare can)
        if (drop) try { if (drop === "salad") maybeDropSalad(sc, bill.x + 34, bill.y + 6, { saladChance: 1 }); else spawnFieldItem(sc, bill.x + 34, bill.y + 6, drop); } catch (e) { console.warn("[boss drop]", e); } }
      // Nov 8: this line was behind a switch that never turned on, so nobody ever saw it
      if (window.showLowerThird) window.showLowerThird("win", "SURVIVED", `You outlasted ${E.name}. Your bonus chest is on its way.`, 5000);
    } else if (bill.kind === "officeGossip") {
      // Elite Reply-All Chain drops 3 Wisdom gems, 2 401(k) Coins (one 2x value!), AND splits into 2 fast Late Fees!
      for (let i = -1; i <= 1; i++) gems.create(bill.x + i * 10, bill.y, "gem").setDepth(3);
      spawnCoin(bill.x - 8, bill.y + 10, 1);
      spawnCoin(bill.x + 8, bill.y + 10, 2);
      createEnemy(sc, "lateFee", bill.x - 16, bill.y - 10);
      createEnemy(sc, "lateFee", bill.x + 16, bill.y + 10);
    } else {
      gems.create(bill.x, bill.y, "gem").setDepth(3); // leave a Wisdom gem behind
      if (Math.random() < ITEM_DROPS.fromEnemy) spawnFieldItem(sc, bill.x, bill.y + 12); // rare item drop
      const yld = window.getCoinYieldInfo();
      if (Math.random() < yld.dropChance) {
        spawnCoin(bill.x + 10, bill.y, 1);
      }
    }
    bill.tag.destroy();
    bill.destroy(); // paid in full
  }
}

// A splash landed on a Bill: the splash is used up (unless evolved to Cold Brew, which pierces!), the Bill loses health.
function hitBill(splash, bill) {
  if (!splash.active || !bill.active) return; // already gone this frame
  if (bill.ghost) return; // splashes pass right through a faded 3 AM Thought
  if (window.Lighting) Lighting.fx("coffeeHit", bill.x, bill.y); // a warm splash of light where it lands
  if (splash.pierce) {
    if (splash.hitSet.has(bill)) return; // already pierced this enemy
    splash.hitSet.add(bill);
    splash.pierce--;
    if (splash.pierce <= 0) splash.destroy();
  } else {
    splash.destroy();
  }
  damageBill(bill, stats.damage);
}

const PLANT_REGROW_MS = 75000; // a smashed plant grows back after 75 seconds
// Smashable Potted Office Plants ("prop_plant")! Crack them open for Leftover Pizza (+2 HP), 401(k) Coins, or Bonus Gems!
function damagePlant(prop, amount) {
  if (prop && prop.brk && window.Breakables) { Breakables.damage(prop.scene, prop, amount, runElapsedMs); return; } // printers, cabinets... (src/breakables.js)
  if (!prop || !prop.visible || prop.propKind !== "prop_plant") return;
  const sc = prop.scene;
  prop.hp = (prop.hp || 2) - amount;
  if (prop.hp > 0) {
    sfx("hit");
    if (!(window.reduceFlashing && reduceFlashing())) prop.setTintFill(0xffffff);
    sc.tweens.add({ targets: prop, scaleX: 1.18, scaleY: 0.85, duration: 55, yoyo: true });
    sc.time.delayedCall(60, () => { if (prop.active) prop.clearTint(); });
  } else {
    sfx("billPaid");
    burstConfetti(sc, prop.x, prop.y, 0x52bf6a, 10);
    if (prop.cellKey) window.smashedPlants.add(prop.cellKey);
    window.achEvent("plant");
    prop.setVisible(false);
    if (prop.body) prop.body.enable = false;
    // Plants grow back after a while, so a long run never runs out of pizza (Rami, Nov 2).
    const baseSX = prop.scaleX, baseSY = prop.scaleY;
    const regrow = () => {
      if (!prop.active || prop.visible || gameOver) return;
      if (Phaser.Math.Distance.Between(prop.x, prop.y, player.x, player.y) < 90) { sc.time.delayedCall(3000, regrow); return; } // not on top of you
      prop.hp = 2; prop.setVisible(true).setScale(baseSX * 0.2, baseSY * 0.2); prop.clearTint();
      if (prop.body) { prop.body.enable = true; prop.body.updateFromGameObject && prop.body.updateFromGameObject(); }
      if (prop.cellKey) window.smashedPlants.delete(prop.cellKey);
      sc.tweens.add({ targets: prop, scaleX: baseSX, scaleY: baseSY, duration: 420, ease: "Back.Out" });
    };
    sc.time.delayedCall(PLANT_REGROW_MS, regrow);

    if (Math.random() < ITEM_DROPS.fromPlant * (window.modFx ? modFx("plantItemMult", 1) : 1)) spawnFieldItem(sc, prop.x, prop.y + 14);
    // Roll plant loot reward: 45% Leftover Pizza (+2 HP) + 1 Coin, 35% 2x 401(k) Coins, 20% 3x Coins + 1 Gem Jackpot!
    const roll = Math.random();
    let popupTxt = "🪙 +401(k)!";
    if (roll < 0.45) {
      { const pz = window.pizzas.create(prop.x - 6, prop.y, "pizza").setDepth(3); pz.dieAt = runElapsedMs + ((window.FLOOR_LIMITS && FLOOR_LIMITS.pizzaLifeMs) || 60000); }
      spawnCoin(prop.x + 10, prop.y, 1);
      popupTxt = "🍕 PIZZA + 🪙!";
      if (window.pushContextEvent) {
        /* plant loot: floating popup only (lower third stays quiet) */
      }
    } else if (roll < 0.80) {
      spawnCoin(prop.x - 6, prop.y, 1);
      spawnCoin(prop.x + 6, prop.y, 1);
      popupTxt = "🪙 2x 401(k)!";
      if (window.pushContextEvent) {
        /* plant loot: floating popup only (lower third stays quiet) */
      }
    } else {
      spawnCoin(prop.x - 10, prop.y, 1);
      spawnCoin(prop.x, prop.y + 4, 2);
      spawnCoin(prop.x + 10, prop.y, 1);
      gems.create(prop.x, prop.y - 8, "gem").setDepth(3);
      popupTxt = "🎰 401(k) JACKPOT!";
      if (window.pushContextEvent) {
        /* plant loot: floating popup only (lower third stays quiet) */
      }
    }
    const pt = project3DToPhaserWorld(sc, prop.x, 32, prop.y);
    const msg = sc.add.text(pt.x, pt.y - 12, popupTxt, {
      fontFamily: "monospace", fontSize: "12px", fontStyle: "bold", color: "#ffe042", stroke: "#12152a", strokeThickness: 3
    }).setOrigin(0.5).setDepth(16);
    (window.WorldText && WorldText.cap(msg)), sc.tweens.add({ targets: msg, y: msg.y - 22, alpha: 0, duration: 650, onComplete: () => msg.destroy() });
  }
}

// Anything you can smash: potted plants, plus printers, cabinets, vending machines... once their art has loaded.
const isSmashable = p => window.Breakables ? Breakables.isSmashable(p) : !!(p && p.visible && p.propKind === "prop_plant");
function smashTargets() {
  const list = stageProps ? stageProps.slice() : [];
  if (window.propGroup) window.propGroup.getChildren().forEach(p => { if (p.brk && !list.includes(p)) list.push(p); });
  return list;
}
function hitProp(splash, prop) {
  if (!splash.active || !isSmashable(prop)) return;
  splash.destroy();
  damagePlant(prop, stats.damage);
}

// Weapon 2: Dad Joke. A yellow ring ripples out, your character speaks a Dad Joke out loud,
// and a comic speech bubble follows above your head for ~2.8 seconds so you can read it easily!
let playerSpeech = null, lastJokeToldAt = 0;
function showPlayerSpeechBubble(scene, text, color = "#ffe042", holdMs = 2300) {
  if (playerSpeech && playerSpeech.active) playerSpeech.destroy();
  const pt = project3DToPhaserWorld(scene, player.x, (player.elev || 0) + 68, player.y);
  // design system A7: the one speech-bubble style (cream paper, navy reading text), no emoji
  playerSpeech = scene.add.text(pt.x, pt.y - 52, `"${text}"`, window.WorldText ? WorldText.bubbleStyle({ wordWrap: { width: Math.min(260, scene.scale.width - 40), useAdvancedWrap: true } })
    : { fontFamily: "'Atkinson Hyperlegible', sans-serif", fontSize: "14px", fontStyle: "bold", color: "#171C35", backgroundColor: "#F2D7A1", padding: { x: 8, y: 5 } }).setOrigin(0.5, 1).setDepth(50002); // above furniture, like the other bubbles
  playerSpeech.holdUntil = runElapsedMs + holdMs;
  playerSpeech.fadeEnd = runElapsedMs + holdMs + 550;
  scene.tweens.add({ targets: playerSpeech, scaleX: { from: 0.85, to: 1 }, scaleY: { from: 0.85, to: 1 }, duration: 140, ease: "Back.easeOut" });
}

// The Dad Joke's punchline blast (Nov 2): a quick yellow flash, a thick shockwave, rays bursting out and a few
// "HA!"s flying off. All visual: damage is handled in fireDadJoke.
function punchlineBlast(scene, x, y, r, J) {
  const B = J.blast || {}, col = J.color, depth = (player.depth || 5) + 0.5;
  const flash = scene.add.circle(x, y, r * 0.35, 0xfff3b0, 0.55).setDepth(depth - 0.2);
  scene.tweens.add({ targets: flash, radius: r, alpha: 0, duration: 200, ease: "Quad.Out", onComplete: () => flash.destroy() });
  const ring = scene.add.circle(x, y, 14).setStrokeStyle(9, col, 1).setDepth(depth);
  scene.tweens.add({ targets: ring, radius: r, alpha: 0, duration: 420, ease: "Cubic.Out", onComplete: () => ring.destroy() });
  const rays = scene.add.graphics().setDepth(depth);
  const n = B.rays || 12, off = Math.random() * Math.PI;
  const prog = { t: 0 };
  scene.tweens.add({ targets: prog, t: 1, duration: 280, ease: "Quad.Out",
    onUpdate: () => {
      rays.clear().lineStyle(5, col, 1 - prog.t * 0.8);
      for (let i = 0; i < n; i++) {
        const a = off + i / n * Math.PI * 2, r0 = r * (0.25 + 0.6 * prog.t), r1 = r * (0.5 + 0.55 * prog.t);
        rays.lineBetween(x + Math.cos(a) * r0, y + Math.sin(a) * r0, x + Math.cos(a) * r1, y + Math.sin(a) * r1);
      }
    },
    onComplete: () => rays.destroy() });
  const words = B.words || ["HA!"];
  for (let i = 0; i < (B.has || 3); i++) {
    const a = Math.random() * Math.PI * 2, w = Phaser.Utils.Array.GetRandom(words);
    const t = scene.add.text(x, y - 10, w, { fontFamily: "monospace", fontSize: w.length > 4 ? "13px" : "18px", fontStyle: "bold",
      color: "#ffe042", stroke: "#3a2a00", strokeThickness: 4 }).setOrigin(0.5).setDepth(depth + 1).setAngle(Phaser.Math.Between(-18, 18));
    (window.WorldText && WorldText.cap(t)), scene.tweens.add({ targets: t, x: x + Math.cos(a) * r * 0.9, y: y + Math.sin(a) * r * 0.9 - 14, alpha: 0, scale: 1.25,
      duration: 650, ease: "Quad.Out", onComplete: () => t.destroy() });
  }
  if (B.shake) scene.cameras.main.shake(80, B.shake);
}

function fireDadJoke(scene) {
  if (!stats.dadJoke) return;
  sfx("dadJoke");
  const J = WEAPONS.dadJoke, r = stats.jokeRadius * (window.modFx ? modFx("jokeRadiusMult", 1) : 1); // Reply-All Tax gives the groan more reach
  if (window.Lighting) Lighting.fx("dadJoke", player.x, player.y, { scale: r, follow: player });
  if (window.viewModeIdx > 0) {
    spawn3DRing(player.x, player.y, r, J.color);
  } else {
    punchlineBlast(scene, player.x, player.y, r, J);
  }
  // Prefer jokes for the stage you're in (office, hospital, home...), mixed with a few all-purpose ones.
  const stJ = (typeof getActiveStage === "function") ? getActiveStage(currentAge, meta) : null;
  const stagePool = (stJ && J.linesByStage && J.linesByStage[stJ.id]) || [];
  const base = (currentAge >= 80 && J.seniorLines) ? J.seniorLines.concat(J.lines) : J.lines;
  const heroPool = (J.linesByHero && meta && J.linesByHero[meta.selectedChar]) || [];
  const pool = heroPool.length && Math.random() < 0.5 ? heroPool : (stagePool.length && Math.random() < 0.75 ? stagePool : base);
  // The groan ring hits every time, but the joke itself is only told now and then:
  // right after you unlock or upgrade Dad Joke, plus an occasional bonus joke (WEAPONS.dadJoke.bonusEveryMs).
  const bonusDue = runElapsedMs - lastJokeToldAt >= (J.bonusEveryMs || 50000);
  if (stats.jokeAnnounce || bonusDue) {
    stats.jokeAnnounce = false;
    lastJokeToldAt = runElapsedMs;
    const line = Phaser.Utils.Array.GetRandom(pool);
    showPlayerSpeechBubble(scene, line, "#ffe042", 3400);
    // Dec 15: the hero's own recorded voice reads the joke; the robot voice only covers lines with no recording.
    const robot = () => { if (typeof speakDadJoke === "function") speakDadJoke(line, currentAge >= 80 ? 0.84 : 0.94, 1.05); };
    if (!(window.VoiceLines && VoiceLines.play(meta && meta.selectedChar, line, robot))) robot();
  }

  popPingsNear(player.x, player.y, r);
  bills.getChildren().slice().forEach(bill => {
    const d = Phaser.Math.Distance.Between(player.x, player.y, bill.x, bill.y);
    if (d <= r) {
      // The groan: everyone in range stops to cringe for a moment and staggers back (bosses just take the damage).
      if (!bill.isBoss && d > 0) {
        bill.cringeUntil = runElapsedMs + ((stats.punStorm && J.cringeMsEvo) || J.cringeMs || 0);
        const push = (J.pushSpeed || 0) * (window.modFx ? modFx("pushSpeedMult", 1) : 1);
        bill.setVelocity((bill.x - player.x) / d * push, (bill.y - player.y) / d * push);
      }
      damageBill(bill, stats.jokeDamage);
    }
  });
  if (stageProps || window.propGroup) {
    smashTargets().forEach(p => {
      if (isSmashable(p) && Phaser.Math.Distance.Between(player.x, player.y, p.x, p.y) <= r) {
        damagePlant(p, stats.jokeDamage);
      }
    });
  }
}

// Shove an enemy along (dx, dy) by up to `dist` px, in small steps, stopping before a wall, furniture or
// the edge of the floor. (Nov 2, Derek's bug: the "No." shove used to teleport Bills straight through thin
// walls into the dark unbuilt areas, where they lined up along the wall and couldn't reach you.)
function shoveEnemy(e, dx, dy, dist) {
  const sa = e.scene && e.scene.worldArt && e.scene.worldArt.startArea;
  let moved = 0;
  while (moved < dist) {
    const s = Math.min(8, dist - moved), nx = e.x + dx * s, ny = e.y + dy * s;
    if ((window.NAV && !NAV.isOpen(nx, ny)) || (sa && sa.contains && !sa.contains(nx, ny))) break;
    e.x = nx; e.y = ny; moved += s;
  }
  return moved;
}
window.shoveEnemy = shoveEnemy;

// Weapon 3: The Word "No." A teal shockwave shoves nearby Bills away and damages them (and smashes plants!).
function fireWordNo(scene) {
  if (!stats.wordNo) return;
  sfx("wordNo");
  const N = WEAPONS.wordNo, r = stats.noRadius;
  if (window.Lighting) Lighting.fx("wordNo", player.x, player.y, { scale: r, follow: player }); // a bright ring pushes the dark back
  if (window.viewModeIdx > 0) {
    spawn3DRing(player.x, player.y, r, N.color);
  } else {
    const wave = scene.add.circle(player.x, player.y, 16, N.color, 0.18).setStrokeStyle(4, N.color);
    scene.tweens.add({ targets: wave, radius: r, alpha: 0, duration: 320, onComplete: () => wave.destroy() });
  }
  const pt = project3DToPhaserWorld(scene, player.x, 54, player.y);
  // Healthy Boundaries heals on every OTHER pulse now (was every pulse).
  if (stats.healthyBoundaries) stats.boundariesPulse = (stats.boundariesPulse || 0) + 1;
  const healPulse = stats.healthyBoundaries && stats.boundariesPulse % (N.healthyHealEvery || 2) === 0 && hp < stats.maxHp;
  const shout = scene.add.text(pt.x, pt.y - 28, healPulse ? "NO! (+1 HP)" : (stats.healthyBoundaries ? "NO!" : "NO."), {
    fontFamily: "monospace", fontSize: "16px", color: "#6fd9c4"
  }).setOrigin(0.5).setDepth(16);
  (window.WorldText && WorldText.cap(shout)), scene.tweens.add({ targets: shout, y: shout.y - 20, alpha: 0, duration: 500, onComplete: () => shout.destroy() });
  if (healPulse) { hp = Math.min(stats.maxHp, hp + healAmt(N.healthyHealAmt || 1)); drawHpBar(); }
  popPingsNear(player.x, player.y, r);

  bills.getChildren().slice().forEach(bill => {
    const d = Phaser.Math.Distance.Between(player.x, player.y, bill.x, bill.y);
    if (d <= r && d > 0) {
      const dx = (bill.x - player.x) / d, dy = (bill.y - player.y) / d; // direction away from you
      shoveEnemy(bill, dx, dy, Math.min(stats.noPush, N.noPushCap || Infinity) * (bill.isBoss ? (N.bossPushMult ?? 0.12) : 1)); // bosses barely budge
      const sz = (ENEMIES[bill.kind] && ENEMIES[bill.kind].size) || 24;
      bill.tag.setPosition(bill.x, bill.y - sz / 2 - 6);
      damageBill(bill, stats.noDamage);
    }
  });
  if (stageProps || window.propGroup) {
    smashTargets().forEach(p => {
      if (isSmashable(p) && Phaser.Math.Distance.Between(player.x, player.y, p.x, p.y) <= r) {
        damagePlant(p, stats.noDamage);
      }
    });
  }
}

// Find the Bill closest to the player (or a nearby Potted Plant if no Bill is close!).
function nearestBill() {
  let best = null, bestDist = Infinity;
  bills.getChildren().forEach(bill => {
    const d = Phaser.Math.Distance.Between(player.x, player.y, bill.x, bill.y);
    if (d < bestDist) { best = bill; bestDist = d; }
  });
  if (best && bestDist <= 250) return best;
  if (stageProps || window.propGroup) {
    let bestPlant = null, plantDist = 210;
    smashTargets().forEach(p => {
      if (isSmashable(p)) {
        const d = Phaser.Math.Distance.Between(player.x, player.y, p.x, p.y);
        if (d < plantDist) { bestPlant = p; plantDist = d; }
      }
    });
    if (bestPlant) return bestPlant;
  }
  return best;
}

// Throw one splash of coffee at the nearest Bill (or a 3-shot piercing spread once evolved to Cold Brew!).
function fireCoffee(scene) {
  const target = nearestBill();
  if (!target) return; // nothing to aim at, save the coffee
  const C = WEAPONS.coffeeSplash;
  const baseAng = Phaser.Math.Angle.Between(player.x, player.y, target.x, target.y);
  const angles = stats.coldBrew ? [baseAng - 0.22, baseAng, baseAng + 0.22] : [baseAng];
  angles.forEach(ang => {
    const s = splashes.create(player.x, player.y, "splash").setDepth(4);
    s.startX = player.x; s.startY = player.y; // remember where it started, to measure range
    if (stats.coldBrew) { s.pierce = 3; s.hitSet = new Set(); s.setTint(0xf0a24f); }
    s.setVelocity(Math.cos(ang) * C.speed, Math.sin(ang) * C.speed);
  });
  sfx("shoot");
}

