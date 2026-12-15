# Codex brief: grown-up effects look slice (`?fx=grown`)

**Approved by Rami, Dec 15 ("go on those effects").** Direction: `/mnt/project-files/plans/art-direction-grown-up.md` (copied in the paste file).

## Goal
Restyle **three weapons, the pickups and the hits** so they look like real miniature office objects animated like stop-motion, not app icons and confetti. The old look stays one switch away so Rami can judge side by side:
- `?fx=grown`: new look (default **off** in this round)
- `?fx=old` or no flag: today's look, byte-for-byte the same behaviour

Rami compares at https://midlifesurvivors.com/dev/play-3d/?weapons=all&age=55&fx=grown against `&fx=old`.

## The one-line rule
**Everything is a real object from an office, animated on twos. The joke is in the words and the objects, never in cartoon symbols.** Mild adult humor, dry and specific, no emoji, nothing mean.

## In scope
1. **Coffee:** a real liquid arc. Drops are slightly stretched brown liquid with a cream highlight, not orange blobs. Each hit leaves a **coffee ring stain on the floor** that lasts a few seconds and fades (pooled, capped, flat on the floor, no outline). No bean sprites.
2. **Spreadsheet:** a fan of **printed pages** with tiny printed cells and a header row, flapping as they orbit. Hits show a **paper cut**: a thin ink slash plus a small torn paper corner. No teal UI tiles.
3. **"No":** a red **rubber stamp** slams down on the floor at Artie's feet. A red ink ring spreads out (the push radius, readable but not neon), and "NO." stays as an ink imprint that fades. No comic-book word balloon, no starburst.
4. **Pickups:**
   - XP (wisdom gem) becomes a **folded receipt or a yellow sticky note**. Try both and pick the one that reads best at phone size; say which in the report.
   - Coins become **real loose change** (a quarter-sized coin with a rim, tilted, catching light). Keep the glint on spawn.
   - Same pickup radius, pull speed, values and capacity. Only the look changes.
5. **Hits and defeat fragments from weapons:** **ink and paper bits** (paper scraps, ink specks, a torn corner) instead of the multicolor flecks. Bill's PAID stamp and tears stay exactly as they are; they already have the right voice.
6. **Stop-motion timing:** every effect in this slice animates **on twos (12 fps steps)** with a small squash on impact, while the game, camera and characters stay at full frame rate. One shared helper, e.g. `const stepT = t => Math.floor(t*12)/12`.

## Leave alone in this round
- Dad Joke, Remote, Podcast and Group Chat keep today's look under both flags (they move in round 2).
- Enemy colors, lighting, lens and tilt-shift (rounds 2 and 3).
- Gameplay: damage, timings, ranges, radii, hitboxes, pickup values. `?fx=grown` must not change any number in `weapons.js` logic or `play.js` pickups, only drawing.
- Office, LightKit, title, UI and crowd files.

## Files
- New: `dev/play-3d/fx-grown.js` holds the new look. Add it to `dev/play-3d/index.html` before `weapons.js`.
- `fx.js`: pick old or grown at creation (`createWeaponFX` returns the same `{fire,hit,tick,draw}` interface either way).
- `play.js` pickups and `defeats.js` `fragment()`: smallest possible switch on `PLAY.fx === 'grown'` (or similar), with the new look living in `fx-grown.js` where it can.
- **Branch from the latest `origin/main`** as `codex/play-3d-fx-grown`. Other threads touch `play.js` and `weapons.js` often, so keep edits there tiny and say exactly which lines you touched.

## Budget and checks (Phone is the gate)
- **No more draw calls than today's effects** on Phone at `?weapons=all&age=55&spot=busy`: one atlas, instanced batches, reuse the existing sprite batch where you can. Report Phone and High draw calls for `fx=old` vs `fx=grown`.
- No new textures over 1024 on Phone (canvas-drawn atlas is fine, as today). High may use a 2048 atlas.
- Pools stay fixed-size for the whole run (no allocation per shot or per hit). Coffee rings and ink marks are capped.
- `node dev/play-3d/tools/check-weapons.cjs` and `check-run.cjs` pass under both flags.
- No console errors at 390x844 and 1440x900.
- `?diag=1` still runs and is unchanged under `fx=old`.

## Colors
Use the devlog palette only (navy ink, slate, teal, sage, cream, coffee orange, russet). **Coffee orange stays with Artie's mug and the coffee weapon.** Stamp red is russet. Paper is cream with navy ink. Neutral white balance, no glow, no bloom, no golden tint.

## Deliver
- Commits on `codex/play-3d-fx-grown`, pushed.
- Side-by-side captures `fx=old` vs `fx=grown` (Phone 390x844 and High 1440x900, age 55, all weapons) in `docs/handoffs/codex-changes.md` or a review folder.
- A short report: draw calls old vs grown, which XP pickup you chose and why, anything you'd change in round 2.
- **Stop there.** Claude reviews, merges and publishes; Rami judges the look before round 2.
