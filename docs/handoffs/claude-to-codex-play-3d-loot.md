# Claude to Codex: 3D power-ups, bonuses and gift cards (step 12)

**Status:** DRAFT, waiting on Rami's "send" (Dec 15). Gift cards come from bosses only (Rami's pick).

Rami (Dec 15): "Let's get our power-ups and bonuses back in the game. Instead of chests you should get generic satirical gift cards." This step brings the 2D game's pickups into `dev/play-3d/` and swaps the boss chest for a gift card. The look reference is `dev/gift-cards/` (live mockup, three tiers, scratch-off sheet).

First: `git fetch`, then make a new branch `codex/play-3d-loot` from `origin/main`. Read CLAUDE.md ("One look", Clean 3D rules, Quality levels, iPhone gate cadence, Blender Miniature Workshop) and the 2D source of truth: `src/data/pickups.js` (pizza, salad, 401(k) coin, boss chest tiers), `src/data/items.js` (`FIELD_ITEMS`, `ITEM_DROPS`), `src/data/healing.js` (birthday cake). Match their numbers unless this brief says otherwise. Put every number in `dev/play-3d/data.js` (a new `OFFICE.loot` block) so Rami can tweak them.

Stay in `dev/play-3d/`. Don't change `office.js`, `campus.js`, `office-layout.js`, `lightkit.js` or the 2D game. If you touch the crowd files `dev/characters/` also uses (`walk.js`, `*SwarmMotion.js`, `data.js`, `midlife.js`), keep their signatures. Keep the PR 79 control map on every new button. Claude merges.

## What Rami sees when it's done
He's 45 and the first boss goes down, leaving a small gift card spinning on a stand. He grabs it, the game pauses, a sheet slides up: "HOME & HARDWARE · $25 · For the Weekend Project". He scratches the foil and three upgrades and $10k of 401(k) roll out. A minute later a cold can of energy drink sits on the carpet. He grabs it, Artie's face goes wide-eyed and he sprints for 12 seconds, shielded while he keeps moving. Low on health, he finds a slice of leftover pizza by the breakroom.

## 1. Healing (from `pickups.js` and `healing.js`)
- **Leftover Pizza:** +2 HP. Drops from Bills at the 2D rate, lives 60 s, blinks its last 5 s.
- **Desk Salad:** heals 22% of max HP (at least 3). Drops from elite kills (Late Fee, Office Gossip). Wilts after 14 s (fades and sinks).
- **Birthday cake:** keep the 2D heal at 45, 50, 55, 60 and 65, delivered the 3D way (a cake on the nearest desk when the birthday story fires). Coordinate with `events.js` birthdays; don't add a second ticker line.
- Keep the existing "Desk Salad" level-up card in `cards.js` as is.

## 2. Field items (from `items.js`)
- **Fanny Pack:** pulls every gem and coin on the floor to Artie.
- **Energy Drink:** 12 s, speed x1.35, shield while moving (2D `shieldMinSpeed`). Artie plays the baked **Sprint** clip (listed in `ArtieCarry.js`) with the **Surprised** face (in `models/artie-game.glb`, not wired yet; see `docs/plans/artie-moves.md`). A thin teal trail behind his feet, no glow, no bloom. A hit doesn't end it (the shield eats it); jog rules stay as they are and resume after. The can is generic: plain can, teal band, the word "JOLT" or no word at all. **No real brands, logos or look-alike colors.**
- **PTO Day:** clears every enemy on screen (bosses stay when bosses arrive) with a quiet "OUT OF OFFICE" stamp, reusing the defeat stamps in `defeats.js`.
- Drops: 0.6% from enemies, at most 2 items on the floor, 30 s life, plant/prop drops wait for breakables (Part B, not this job).

## 3. Gift cards (replace the 2D boss chest)
Same payout as the 2D chest, new wrapper. Copy from the mockup:

| Tier | Card | Tagline | Pays |
|---|---|---|---|
| 1 | THANK YOU E-CARD · $5 (sage) | A Token of Our Appreciation | 1 upgrade + 401(k) coin x4 |
| 3 | HOME & HARDWARE · $25 (teal) | For the Weekend Project | 3 upgrades + coin x10 |
| 5 | PREPAID REWARDS · $50 (cream, russet band) | Accepted Almost Anywhere* | 5 upgrades + coin x18 |

- When every weapon and passive is maxed, each upgrade becomes a 2D seniority bonus instead.
- Fine print and the extra jokes (steakhouse "covers the bread", spa voucher "next opening in 2029", mega-store "shipping not included", Employee of the Month "parking spot sold separately") are in `dev/gift-cards/index.html`. Rotate one fine-print line per card.
- **In the world:** a chunky miniature card on a little stand, slowly turning, with a soft ring on the floor. It must read at phone size from the game camera.
- **Opening:** grabbing it pauses like a level-up and opens a design-system Sheet. Foil on top reads SCRATCH HERE; drag (or tap, or a controller button) to scratch, then the upgrades roll in one by one and the 401(k) total counts up. One primary button: CASH IT IN. Copy the mockup's layout and tokens.
- **Where they come from** (DECIDED Dec 15, Rami): **bosses only, like the 2D chests.** Each boss drops the tier the 2D chest table gives it. 3D has no bosses yet (step 6), so build the whole card system now, hook it to a `bossDefeated(tier)` call, and test it with `?gift=1|3|5`. No gift cards drop in normal play until bosses land.

## 4. Art and budget
- Models: pizza slice, salad bowl, cake, fanny pack, can, PTO calendar page, three gift cards (one mesh, three color sets). Make them in the Blender Workshop (`./workshop new <name>`), Phone under 600 tris each, High may add bevels. Desk-459 is the quality bar. Coffee orange stays with Artie.
- One InstancedMesh per pickup type, shared materials. **Phone total stays at or under 40 draw calls** (today 37), no new lights, no per-frame allocations.
- A short pop and soft sound on pickup, through the existing router and audio; nothing covers the floor around Artie.

## 5. Achievements and stats
- Wire the 2D achievements that need these pickups (for example `sugarSidestep`, pizza after a Donut slow, in `src/data/achievements.js`) into the step 10 list.
- Count pickups in the perf/telemetry summary only as a number; no new Supabase columns.

## 6. Dev switches and checks
- `?loot=all` drops one of each near Artie; `?gift=1|3|5` opens that card's sheet; `?drink=1` starts with the energy drink active.
- Add `tools/check-loot.cjs`: each pickup applies its effect, timers expire, floor caps hold, gift cards pay the right count and coins, maxed-out gives seniority, PTO Day spares bosses, pause stops loot timers, saves (step 11) keep active drink time if it has landed.
- Headless at 390 x 844 and 1440 x 900, Phone and High: draw calls, JS ms, no console errors. Keep every tool in `tools/` passing.

## When you're done
Commit and push `codex/play-3d-loot`. Log it in `docs/handoffs/codex-changes.md` with phone and desktop shots of each pickup on the floor, Artie sprinting, and each gift card sheet before and after the scratch. List the draw calls and tris per tier. End with "ready for Rami". Don't merge.

**Later (Part B, not this job):** breakable office props (the 2D `breakables.js` list) that drop this loot. Needs an art kit first.
