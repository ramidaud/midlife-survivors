# Claude to Codex: 3D office bosses (step 13)

**Status:** DRAFT. Rami pastes it after the new-heroes job (Coach, Grad, Ben) is finished, so the two don't fight over `artie.js`, `ui.js` and the title.

Rami (Dec 15): build the bosses next, so the gift cards from step 12 drop in real runs. This step ports the 2D office bosses into `dev/play-3d/` and hooks each defeat to the gift card trigger you already built (`loot.bossDefeated`, `b.isBoss`, the 2D tier table).

First: `git fetch`, then make a new branch `codex/play-3d-bosses` from `origin/main`. Read CLAUDE.md ("One look", Clean 3D rules, Quality levels, iPhone gate cadence) and the 2D source of truth:
- `src/data/modes.js` (`midlife.bosses`, `ages`), `src/data/enemies.js` (each boss's name, hp, speed, `spawnAge`), `src/data/bosses.js` (every attack's numbers, telegraphs and banners), `src/data/pacing.js` (swarms, errands and the Lounge wait while a boss is up).
- The 2D boss code in `src/` (search `bossAgeFor`, `BOSS_ATTACKS`, `src/gold-watch.js`) and the boss art in `assets/bosses/` (`boss-*.png` and their READMEs) for the look of each one.

Match their numbers, ages, attacks and jokes unless this brief says otherwise. Put the 3D tuning in `dev/play-3d/data.js` (an `OFFICE.bosses` block) so Rami can tweak it. Stay in `dev/play-3d/`. Don't change `office.js`, `campus.js`, `office-layout.js`, `lightkit.js` or the 2D game. Keep the PR 79 control map, the step 11 saves and the step 12 loot working. Claude merges.

## The office bosses

| Age | Boss | 2D hp | Gift card |
|---|---|---|---|
| 45 | The Performance Review | 36 | Tier 1 |
| 48 | Your New Boss (Age 26) | 64 | Tier 1 |
| 52 | The Holiday Party | 60 | Tier 3 |
| 56 | The Reorg | 65 | Tier 3 |
| 60 | The Quarterly All-Hands | 170 | Tier 5 |
| ~63.5 | The Gold Watch | 150 | Tier 5 |

Take the gift card tier from the 2D table that loot.js already uses, not from this table, if they differ. Scale boss hp the same way 2D does (check `src/main.js`).

## What Rami sees when it's done
He turns 45. The swarm thins, the headline slot says THE PERFORMANCE REVIEW, and a big clipboard-and-binder boss shuffles out of the meeting wing. A health bar appears under the HUD. It telegraphs its attacks on the floor the way 2D does, he dodges, and when it goes down it gets a proper defeat, the swarm comes back, and a gift card spins on its stand where it fell.

## Build it in three stages. Stop after Stage A.

### Stage A: the system and the first two bosses (stop for Rami)
- **Boss system** in a new `bosses.js`:
  - Spawn at the 2D age, from a door or spot near Artie but off screen, never inside a wall or on top of him.
  - While a boss is up, hold swarm events, errands and new waves the way `pacing.js` says (the regular crowd keeps a lower trickle, like 2D).
  - Boss health bar under the HUD, using the design-system Banner or Chip parts and tokens, with the name in Silkscreen. Intro line through the router's headline slot. Nothing covers the floor around Artie during a boss.
  - Attacks read from `OFFICE.bosses`: telegraph on the floor first (flat decal, no outline, no shadow, walk-through), then the hit. Telegraph times are at least the 2D ones.
  - Defeat: a bigger version of the step 12 defeat (stamp, short slow-mo of about 0.3 s, crumple), then `loot.bossDefeated(tier, position)`. A boss beaten in a saved shift stays beaten after resume (add it to the step 11 save record).
  - Weapons, perks, the Energy Drink shield and PTO Day treat bosses the way 2D does (PTO Day never clears a boss).
- **The Performance Review (45)** and **Your New Boss (48)**, with their 2D attacks.
- **Models:** each boss is its own close-up character, separate from the crowd models, at Phone and High. Phone under 6,000 triangles and one draw call per boss where you can; High may add detail. The 4:59 desk is the quality bar. Colors come from the devlog palette, and coffee orange stays with Artie.
- **Rig and animation:** walk, idle, telegraph wind-up, each attack, hurt flinch and defeat. Bake the clips into the GLB.
- **Trouble list (Rami's top concerns: check every clip against it before you report):**
  - **Arms:** no elbow or forearm passes through the body or head. Arms never cross through each other. Shoulders keep their volume, with no collapsing or candy-wrapper twist at the shoulder or wrist.
  - **Grip:** anything a boss holds (clipboard, coffee, phone, mic) stays in the hand every frame, with no gap and no sliding. Fingers wrap it. No mitten hands.
  - **Rigging:** no rubbery joints, no knee pops, feet plant when walking (no sliding), and no jitter at loop points. Keep it as solid as Artie's v07 walk.
  - Include one close-up screenshot per boss at its hardest frame (biggest wind-up or attack pose) so Rami can check the list himself.
- **Dev switches:** `?boss=performanceReview` (or any boss id) starts the run with that boss arriving in 3 s. `?boss=all` runs them back to back. Add both to the `dev/index.html` play-3d card.
- Stop here. Push, log it, and end with "Stage A ready for Rami".

### Stage B: The Holiday Party (52) and The Reorg (56)
After Rami OKs Stage A. Same rules. The Party brings its conga line (`partyGuest` in 2D). The Reorg moves the layout the 2D way. In 3D, close and open doors or slide partitions inside the existing campus collision, and keep two ways out of every room (World rules).

### Stage C: The Quarterly All-Hands (60) and The Gold Watch (~63.5)
After Rami OKs Stage B. The All-Hands chart attacks (bar, pie and line graph) and the Q&A spotlight. The Gold Watch duel uses `src/gold-watch.js` (phases, hands sweep, wind push, clock-out). This is the end-of-run fight before Retirement, so it gets the most care.

## Budget and checks
- **Phone stays at or under 40 draw calls** during any boss fight with the age-appropriate crowd (today about 27 in a normal run). No new lights. No per-frame allocations.
- Add `tools/check-bosses.cjs`. It checks spawn ages, hp scaling, attack timings against `bosses.js`, swarm holds, the gift card tier per boss, PTO Day sparing bosses, and save and resume during a boss.
- Headless at 390 x 844 and 1440 x 900, Phone and High, with `?boss=all`: draw calls, JS ms, no console errors. Keep every tool in `tools/` passing.
- No iPhone run per change. Rami runs the milestone diag after Stage C.

## When you're done with each stage
Commit and push `codex/play-3d-bosses`. Log the stage in `docs/handoffs/codex-changes.md` with:
- phone and desktop shots of each boss at the game camera;
- a telegraph and an attack for each boss;
- the defeat, plus the gift card it leaves;
- the trouble-list close-ups;
- triangles, file sizes and draw calls per boss.

End with "Stage X ready for Rami". Don't merge.
