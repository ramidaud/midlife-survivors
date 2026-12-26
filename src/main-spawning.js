// Enemy spawning: waves, bills, elites, swarm events and bosses, moved out of src/main.js (Dec 26) with no changes to how they work.
// Loaded just before main.js. These are plain functions called while a run is going; they share main.js's globals (bills, player, stats...).

// Pick the active wave entry from SPAWNING.waves for your current age.
function currentWave() {
  let w = SPAWNING.waves[0];
  SPAWNING.waves.forEach(entry => { if (currentAge >= entry.minAge) w = entry; });
  return w;
}

// Create one enemy of the given kind at (x, y), scaling HP, speed, and Life Stage labels with your Age!
function createEnemy(scene, kind, x, y) {
  if (kind === "groupChat" && window.Telemetry && Telemetry.note) Telemetry.note("groupChat");
  if (window.NAV) { // never spawn inside a desk or somewhere that can't reach you (like behind a locked door)
    const spot = window.NAV.fixSpawn(x, y);
    if (!spot) return null;
    [x, y] = spot;
  }
  if (scene.worldArt && scene.worldArt.startArea) {
    const spot = scene.worldArt.startArea.resolveSpawn(x, y);
    if (!spot) return null;
    [x, y] = spot;
  }
  if (window.firstTimeTip && !(window.TIPS && TIPS[kind] && TIPS[kind].onSpawn === false)) window.firstTimeTip(kind);
  const E = ENEMIES[kind];
  const e = bills.create(x, y, E.tex || kind).setDepth(4).setScale(E.scale || 1); // hit box grows with the scale too
  scene.enemyArt.attach(e, kind);
  if (E.tint) e.setTint(E.tint);
  const yrs = Math.max(0, currentAge - 40);
  const perYear = (window.INTENSITY && window.INTENSITY.hpPerYear) || 0.09;
  const lvlScale = 1 + Math.max(0, level - 1) * ((window.INTENSITY && window.INTENSITY.hpPerLevel) || 0); // the stronger you get, the tougher they get
  const hpScale = (1 + yrs * perYear + (currentAge >= 80 ? (currentAge - 80) * 0.3 : 0)) * lvlScale; // smooth toughness ramp
  e.kind = kind;
  e.hp = Math.max(1, Math.round(E.hp * hpScale * (1 + tax("enemyHpMult") + (window.Workload ? Workload.fx("enemyHpMult") : 0))));
  e.speed = Math.round(E.speed * (1 + Math.min(0.8, yrs * 0.012)) * (runSprint && window.SPRINT ? SPRINT.enemySpeedMult : 1));
  if (window.modFx) { // age 50+ modifiers: Rent Hike (Bills), Reply-All Tax (Gossip)
    if (kind === "bill") e.hp = Math.ceil(e.hp * modFx("billHpMult", 1));
    if (kind === "bill" && window.newHireRun && ENEMIES.bill.newHire && currentAge < ENEMIES.bill.newHire.billHpUntilAge) e.hp = Math.min(e.hp, ENEMIES.bill.newHire.billHp); // New Hire Orientation
    if (kind === "officeGossip") e.hp = Math.ceil(e.hp * modFx("gossipHpMult", 1));
  }
  e.damage = E.damage + (kind === "officeGossip" && window.modFx ? modFx("gossipDamageAdd", 0) : 0); // age bonus comes only from INTENSITY.hitDamageByAge (in hurtPlayer), so it can't stack twice
  e.bornAt = runElapsedMs;
  const st = (typeof getActiveStage === "function") ? getActiveStage(currentAge, meta) : null;
  const lbl = (currentAge >= 80 && E.seniorLabel)
    ? E.seniorLabel
    : ((st && st.labels && st.labels[kind]) ? st.labels[kind] : E.label);
  e.tag = scene.add.text(x, y - E.size / 2 - 6, lbl, {
    fontFamily: "monospace", fontSize: "10px", color: currentAge >= 80 ? "#f5c542" : "#e8e9f3"
  }).setOrigin(0.5).setDepth(5);
  if (window.Lighting && (kind === "spamCall" || kind === "groupChat")) Lighting.follow(e, kind); // phone screens glow; the Group Chat lights up while typing
  const EL = window.INTENSITY && INTENSITY.elites;
  const duelE = window.GoldWatch ? GoldWatch.duel() : null;
  if (EL && EL.names[kind] && Math.random() < (ageCurve(EL.chanceByAge, currentAge) + (window.Workload ? Workload.fx("eliteChanceAdd") : 0)) * ((duelE && duelE.eliteChanceMult) || 1)) makeElite(e, E, EL);
  return e;
}

// Turn a fresh enemy into an elite: bigger, tougher (always several hits), slower, labeled in red.
function makeElite(e, E, EL) {
  e.elite = true;
  if (window.Lighting) Lighting.follow(e, "elite"); // red halo
  if (window.Spotlight) Spotlight.tip("elite"); // first elite ever
  e.eliteScale = EL.scale;
  e.setScale((E.scale || 1) * EL.scale);
  e.hp = Math.max(Math.round(e.hp * EL.hpMult * (window.modFx ? modFx("eliteHpMult", 1) : 1)), Math.ceil((stats.damage || 1) * EL.minHits));
  e.maxHp = e.hp;
  e.speed = Math.round(e.speed * EL.speedMult);
  e.damage = (e.damage || 1) + (EL.damageAdd || 0);
  if (e.tag) e.tag.setText(EL.names[e.kind]).setColor("#ff8a6b").setFontStyle("bold").setFontSize(11).setStroke("#2a0d0d", 3);
}

// Put one enemy just outside the visible screen, on a random edge, based on the current Age wave.
// Read a value off an age table like [[40, 1], [60, 3]], blending smoothly between rows.
function ageCurve(table, age) {
  if (!table || !table.length) return 0;
  if (age <= table[0][0]) return table[0][1];
  for (let i = 1; i < table.length; i++) {
    const [a1, v1] = table[i], [a0, v0] = table[i - 1];
    if (age <= a1) return v0 + (v1 - v0) * ((age - a0) / (a1 - a0));
  }
  return table[table.length - 1][1];
}

// Pick an enemy type from the current wave's raffle tickets.
function rollWaveKind() {
  if (window.OvertimeBeats && OvertimeBeats.spamSwap() && ENEMIES.spamCall) return "spamCall"; // Open Enrollment hold music
  const k0 = rollWaveKindOffice();
  // Maple Hollow (Nov 9): the neighborhood sends its own crowd some of the time (MAPLE_HOLLOW.enemySwap)
  if (window.STAGE_ID === "home" && window.MAPLE_HOLLOW && MAPLE_HOLLOW.enemySwap) { const sw = MAPLE_HOLLOW.enemySwap[k0]; if (sw && ENEMIES[sw[0]] && Math.random() < sw[1]) return sw[0]; }
  return k0;
}
function rollWaveKindOffice() {
  const wave = currentWave();
  // Age 50+ modifiers can tilt the everyday mix (src/modifiers.js), e.g. Ghost Hour adds more 3 AM Thoughts.
  const bias = window.modFx ? modFx("waveBias", null) : null;
  let mix = bias ? wave.mix.map(([k, w]) => [k, w + (bias[k] || 0)]).concat(Object.keys(bias).filter(k => !wave.mix.some(([m]) => m === k) && ENEMIES[k]).map(k => [k, bias[k]])) : wave.mix;
  const duelS = window.GoldWatch ? GoldWatch.duel() : null; // no Group Chats, Math Homework or Calendar Invites during the Gold Watch fight
  if (duelS && duelS.pauseKinds) { const kept = mix.filter(([k]) => !duelS.pauseKinds.includes(k)); if (kept.length) mix = kept; }
  const totalWeight = mix.reduce((sum, [, w]) => sum + w, 0);
  let roll = Math.random() * totalWeight, kind = mix[0][0];
  for (const [k, w] of mix) {
    if ((roll -= w) <= 0) { kind = k; break; }
  }
  return kind;
}

// The everyday drip: a small PACK of enemies just outside the screen. Packs get bigger each decade.
function spawnBill(scene) {
  const I = window.INTENSITY || {};
  const duelS = window.GoldWatch ? GoldWatch.duel() : null;
  const cap = Math.round((ageCurve(I.maxOnScreenByAge, currentAge) || SPAWNING.maxOnScreen) * ((duelS && duelS.maxOnScreenMult) || 1) * (1 + (window.Workload ? Workload.fx("maxOnScreenMult") : 0)));
  if (bills.countActive() >= cap) return;
  const T = window.teach, FM = window.FIRST_MINUTE || {};
  if (T && T.on && runElapsedMs < (FM.gentleMs || 20000)) { // teacher Bills: one at a time, walking in from where you're headed
    if (bills.getChildren().filter(b => b.active && !b.isBoss).length >= (FM.gentleMax || 2)) return;
    const v = player.body ? player.body.velocity : { x: 1, y: 0 }, a = (Math.abs(v.x) + Math.abs(v.y) > 5) ? Math.atan2(v.y, v.x) : 0;
    const r = Math.max(scene.cameras.main.worldView.width, scene.cameras.main.worldView.height) * 0.55;
    createEnemy(scene, "bill", player.x + Math.cos(a) * r, player.y + Math.sin(a) * r);
    return;
  }
  const view = scene.cameras.main.worldView; // the rectangle of the world you can currently see
  const m = window.viewModeIdx === 1 ? 220 : SPAWNING.offscreenMargin;
  let x, y;
  const forcedSide = window.Reorg ? Reorg.spawnSide() : null; // Nov 9: The Reorg's New Org Chart sends everyone from one side
  switch (forcedSide != null ? forcedSide : Phaser.Math.Between(0, 3)) {
    case 0: x = Phaser.Math.Between(view.left, view.right); y = view.top - m; break;    // above
    case 1: x = Phaser.Math.Between(view.left, view.right); y = view.bottom + m; break; // below
    case 2: x = view.left - m; y = Phaser.Math.Between(view.top, view.bottom); break;   // left
    default: x = view.right + m; y = Phaser.Math.Between(view.top, view.bottom);        // right
  }
  const pack = Math.max(1, Math.round(ageCurve(I.packSizeByAge, currentAge) || 1)) + Math.floor(Math.max(0, level - 1) * (I.packPerLevel || 0)) + (window.Workload ? Workload.fx("packAdd") : 0) + Math.floor(tax("packAdd")) + dynPackAdd() + (window.modFx ? modFx("packAdd", 0) : 0); // stronger you = bigger crowds
  const packN = duelS ? Math.max(1, Math.round(pack * (duelS.packSizeMult || 1))) : pack;
  for (let i = 0; i < packN && bills.countActive() < cap; i++) {
    createEnemy(scene, rollWaveKind(), x + Phaser.Math.Between(-50, 50), y + Phaser.Math.Between(-50, 50));
  }
}

// Swarm events: set-piece formations (ring, wall, pack), announced in the lower third.
function spawnSwarm(scene, ev) {
  const view = scene.cameras.main.worldView;
  const m = SPAWNING.offscreenMargin + 20;
  const kindFor = () => ev.kind === "mixed" ? rollWaveKind() : ev.kind;
  const growth = (window.INTENSITY && window.INTENSITY.swarmGrowthPerYear) || 0;
  ev = Object.assign({}, ev, { count: Math.round(ev.count * (1 + Math.max(0, currentAge - ev.minAge) * growth)) });
  const spots = [];
  if (ev.pattern === "ring") {
    const r = Math.hypot(view.width, view.height) / 2 + m;
    for (let i = 0; i < ev.count; i++) {
      const a = (i / ev.count) * Math.PI * 2;
      spots.push([player.x + Math.cos(a) * r, player.y + Math.sin(a) * r]);
    }
  } else if (ev.pattern === "wall") {
    const side = Phaser.Math.Between(0, 3);
    for (let i = 0; i < ev.count; i++) {
      const t = (i + 0.5) / ev.count;
      if (side === 0) spots.push([view.left + t * view.width, view.top - m]);
      else if (side === 1) spots.push([view.left + t * view.width, view.bottom + m]);
      else if (side === 2) spots.push([view.left - m, view.top + t * view.height]);
      else spots.push([view.right + m, view.top + t * view.height]);
    }
  } else { // pack
    const a = Math.random() * Math.PI * 2, r = Math.hypot(view.width, view.height) / 2 + m;
    const cx = player.x + Math.cos(a) * r, cy = player.y + Math.sin(a) * r;
    for (let i = 0; i < ev.count; i++) spots.push([cx + Phaser.Math.Between(-80, 80), cy + Phaser.Math.Between(-80, 80)]);
  }
  spots.forEach(([sx, sy]) => createEnemy(scene, kindFor(), sx, sy));
  if (window.showLowerThird) window.showLowerThird("alert", ev.badge, ev.text, 4500);
  sfx("bossSpawn");
  scene.time.delayedCall(20000, () => { if (!gameOver && hp > 0) window.achEvent("swarmSurvived", { id: ev.id }); }); // survived it
}

function maybeRunSwarmEvent(scene) {
  const I = window.INTENSITY || {};
  const gap = ageCurve(I.eventEveryMsByAge, currentAge) || 60000;
  if (nextSwarmAt === null) nextSwarmAt = runElapsedMs + gap;
  if (runElapsedMs < nextSwarmAt) return;
  if (window.OvertimeBeats && OvertimeBeats.holdEvents()) { nextSwarmAt = runElapsedMs + 5000; return; } // not during an Overtime event
  if (window.Pacing && Pacing.holdSwarm()) { nextSwarmAt = runElapsedMs + ((window.MSG_PACING || {}).swarmRetryMs || 5000); return; } // A6: not during a boss
  nextSwarmAt = runElapsedMs + gap;
  const pool = (window.SWARM_EVENTS || []).filter(ev => currentAge >= ev.minAge && ENEMIES[ev.kind] || (ev.kind === "mixed" && currentAge >= ev.minAge));
  if (!pool.length) return;
  { const duelS = window.GoldWatch ? GoldWatch.duel() : null; if (duelS && duelS.pauseEvents) return; } // no set pieces during the Gold Watch fight
  const total = pool.reduce((s, ev) => s + ev.weight, 0);
  let roll = Math.random() * total, pick = pool[0];
  for (const ev of pool) { if ((roll -= ev.weight) <= 0) { pick = ev; break; } }
  spawnSwarm(scene, pick);
}

// Spawn a milestone Boss (Ages 45, 52, 60, 70, 80, 90, 100).
function spawnBoss(scene, bossKind) {
  bossesSpawned[bossKind] = true;
  sfx("bossSpawn");
  scene.cameras.main.shake(180, 0.01); // rumble the screen when a Decade Boss arrives!
  const P = ENEMIES[bossKind], view = scene.cameras.main.worldView;
  let x = view.right + SPAWNING.offscreenMargin, y = player.y;
  if (window.NAV) { const spot = window.NAV.fixSpawn(x, y); if (spot) [x, y] = spot; } // bosses still always arrive
  if (scene.worldArt && scene.worldArt.startArea) {
    const spot = scene.worldArt.startArea.resolveSpawn(x, y);
    if (spot) [x, y] = spot;
  }
  { const g = window.Garage && Garage.bossSpot(bossKind); if (g) [x, y] = g; } // Maple Hollow: the V8 comes out of your garage
  { const g = window.STAGE_ID === "home" && window.MapleHollowBossSpot && MapleHollowBossSpot(bossKind); if (g) [x, y] = g; } // Nov 13: a boss comes out of its own area (Math Homework from the school)
  const boss = bills.create(x, y, P.tex || bossKind).setDepth(4).setScale(P.scale || 1);
  { // big to look at, smaller to bump into (so a huge boss can still get between desks)
    const hb = (window.ENEMY_SCALE && ENEMY_SCALE.bossHitbox) || 1, fw = boss.frame.width, fh = boss.frame.height;
    boss.body.setSize(fw * hb, fh * hb, true);
  }
  const isEnd = bossKind === "theReaper", m = modeCfg();
  const label = (isEnd && m.endBossLabel) || P.label, bossName = (isEnd && m.endBossName) || P.name;
  if (P.tint) boss.setTint(P.tint);
  boss.isBoss = true; boss.spawnedMs = runElapsedMs; // for the quick-kill score bonus
  boss.kind = bossKind;
  if (bossKind === "goldWatch") window.goldWatchSeen = true;
  if (window.Lighting) Lighting.follow(boss, bossKind === "goldWatch" ? "goldWatch" : bossKind === "midlifeCrisis" ? "headlights" : "boss");
  const lvlMult = 1 + Math.max(0, level - 1) * ((window.INTENSITY && window.INTENSITY.bossHpPerLevel) || 0);
  const ageMult = 1 + Math.max(0, currentAge - 40) * ((window.INTENSITY && window.INTENSITY.bossHpPerYear) || 0.10);
  boss.hp = isEnd ? P.hp : Math.round(P.hp * lvlMult * ageMult * (1 + tax("enemyHpMult"))); // bosses scale with your level AND your age
  { const HM = window.STAGE_ID === "home" && window.MAPLE_HOLLOW && MAPLE_HOLLOW.bosses && MAPLE_HOLLOW.bosses.hpMult; if (HM && HM[bossKind] && !isEnd) boss.hp = Math.max(1, Math.round(boss.hp * HM[bossKind])); } // Maple Hollow's earlier HOA
  boss.hpMax = boss.hp; // phases (Gold Watch) read health as a fraction
  if (window.Garage) Garage.onBossSpawn(scene, boss); // the garage door goes up (src/garage.js)
  boss.speed = P.speed * (runSprint && window.SPRINT ? SPRINT.enemySpeedMult : 1);
  boss.damage = P.damage;
  if (isEnd) { // the finish waits near you instead of chasing you: the punch clock at 65, Father Time at 100 (ChatGPT art, Nov 4)
    boss.clockOut = true; boss.speed = 0; boss.body.setImmovable(true); boss.body.pushable = false;
    const a0 = Math.random() * Math.PI * 2;
    for (let i = 0; i < 8; i++) { // a clear, reachable spot about 200 px away, so it's on screen
      const a = a0 + i * Math.PI / 4;
      let sx = player.x + Math.cos(a) * 200, sy = player.y + Math.sin(a) * 160;
      if (window.NAV) { const s2 = window.NAV.fixSpawn(sx, sy); if (!s2) continue; [sx, sy] = s2; }
      if (scene.worldArt && scene.worldArt.startArea && !scene.worldArt.startArea.contains(sx, sy)) continue;
      x = sx; y = sy; break;
    }
    boss.body.reset(x, y);
  }
  // The end of the run (retirement at 65, Father Time at 100) is a goal, not an enemy: a friendly label and no HP number (Fable review).
  boss.tag = isEnd
    ? scene.add.text(x, boss.clockOut ? y - 100 : y - P.size / 2 - 10, m.endBossLabel ? "CLOCK OUT HERE ▼" : "SHAKE HIS HAND ▼", {
        fontFamily: "Silkscreen, monospace", fontSize: "13px", color: "#171C35", backgroundColor: "#F2D7A1", padding: { x: 6, y: 3 }
      }).setOrigin(0.5).setDepth(5)
    : scene.add.text(x, y - P.size / 2 - 8, bossKind === "goldWatch" ? label : `${label}:${boss.hp}`, { // show the scaled HP, not the base
        fontFamily: "monospace", fontSize: "14px", color: "#f5c542", backgroundColor: "#12152acc", padding: { x: 4, y: 2 }
      }).setOrigin(0.5).setDepth(5);
  if (isEnd && !(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches))
    scene.tweens.add({ targets: boss.tag, scale: 1.08, duration: 520, yoyo: true, repeat: -1, ease: "Sine.easeInOut" }); // a gentle pulse says "come here"

  const spot = !isEnd && window.Spotlight && Spotlight.boss(bossKind); // big Spotlight card replaces the toast + lower third
  if (!spot && !isEnd) showBossToastUI(bossName); // the ending has its own card and lower third, so no red "calendar reminder" on top
  if (window.pushContextEvent && !spot) {
    if (isEnd && m.endBossLabel) window.showLowerThird("win", `AGE ${Math.round(modeEndAge())}`, m.endText, 7000);
    else if (isEnd) window.showLowerThird("win", "AGE 100", "Father Time is here. Walk up and shake his hand.", 7000);
    else window.showLowerThird("alert", "BOSS", `${P.name} just walked in. Keep moving in wide circles.`, 5500, P.name.toUpperCase());
  }
}

