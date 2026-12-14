# Codex brief: 3D step 4, the first weapons

Status: **DRAFT** (Dec 14). Rami picked weapons as Codex's next job; waiting on his OK to send. Paste copy: `/mnt/project-files/briefs/codex-play-3d-weapons-step4-PASTE.md`.

Next job: step 4 of the 3D plan, the first weapons. Rami played your 40-to-45 run: "it does feel like the 2D game, feels challenging." Now he wants "more weapons to start playing with, with really polished firing/projectile effects and interactions." Thank you for step 3.

First: `git fetch`, then make a new branch `codex/play-3d-weapons` from `origin/main`. Read CLAUDE.md (Clean 3D rules, Quality levels, Design spirit), `docs/plans/whole-game-3d.md` (step 4), and the 2D sources: `src/data/weapons.js`, `src/data/upgrades.js` and how `src/main.js` fires each weapon.

Stay in `dev/play-3d/`. Don't change the campus files (`campus.js`, `office.js`, `office-layout.js`, `tools/campus.py`, `models/campus-*`), Artie's size, the camera, the age clock, the waves or Late Fees. Put new code in new files (for example `weapons.js` and `fx.js`) and keep edits to `play.js` small and marked. Claude merges.

## What Rami plays when it's done
The 40-to-45 run where level-ups offer real choices: new weapons, their upgrades and the passives, three cards at a time, just like the 2D game. Each weapon looks and feels great to fire and to hit with.

## 1. The weapons (the ones a new player meets before 45)
Use the 2D numbers from `weapons.js` (80 px = 1 m) and the 2D cards from `upgrades.js`:
- **Coffee Splash** (already in): `extraShot`, `darkRoast`, `longPour`
- **Dad Joke** (groan circle, flinch and stagger): `unlockJoke`, `louderGroan`
- **The Word "No."** (shockwave that shoves): `unlockNo`, `firmBoundaries`
- **The TV Remote** (boomerang, hits both ways): `unlockRemote`, `universalRemote`
- **Spreadsheet** (cells orbit Artie): `unlockSheet`, `moreColumns`
- **Podcast at 2x** (piercing wave the way Artie walks): `unlockPodcast`, `playbackSpeed`
- **Passives:** `comfyShoes`, `goodSleep`, `readingGlasses`

Evolutions, the seven loadout weapons and the lounge weapons wait for later. Replace step 1's three simple boost cards with the real card pool: rank caps, prerequisites, and three choices per level-up from what's still available. Keep the level-up sheet's look and controls (keys 1 to 3, arrows, touch, controller).

## 2. Polish: this is the point of the step
Rami judges these side by side with the 2D game, and they should feel better. For **every** weapon:
- **Firing:** a clear tell from Artie (a quick arm or mug motion, a flash at the hand), so you can see what fired.
- **In flight:** a readable shape with motion (spin, squash and stretch, a short trail). Coffee orange stays with Artie's mug and weapons.
- **On hit:** the hit Bill flashes and gets a small shove (see `play.js`, the hit shove added Dec 14), plus a burst that fits the weapon: coffee splatter, "HA!" letters from Dad Joke, a teal ring from "No.", spreadsheet cells shattering, podcast sound-wave rings. Bills must never stop dead (Rami: freezing "kind of hurts the immersion").
- **Big moments:** Dad Joke and "No." get a quick screen-space punch (a small camera kick or ring), with no full-screen flashes or blur.
- Clean 3D: toon shading, outlines on models, the devlog palette. Small models can come from a Blender script like `tools/campus.py`. Neutral white balance.
- Text bursts ("HA!", "NO.") are world-space sprites from one shared sheet, not DOM elements.

## 3. Budget
- All weapons together at max rank add **no more than 8 draw calls on Phone**. Use pooled, instanced meshes and the existing defeat pools wherever you can, and don't create anything per frame.
- No new per-frame garbage. Check the JS time per frame in the `?meter=1` readout stays under 4 ms at 300 enemies with every weapon on.

## 4. Test switches
- `?weapons=all` starts with every weapon at max rank, so Rami can see them all at once.
- `?give=dadJoke:2,remote:1` (any list) to try one weapon.
- In `?diag=1`, the Normal rows run with **every weapon at max rank**, so the gate covers the weapons. Don't change how slow frames are counted.

## The gate
Rami runs `dev/play-3d/?diag=1&spot=busy` on his iPhone at Phone quality. It passes when the Normal rows have no more slow frames (over 25 ms) than the Empty screen and lighter rows in the same run. Then he plays a run, picks weapons, and tells us how they feel.

## When you're done
Commit and push `codex/play-3d-weapons`. Log it in `docs/handoffs/codex-changes.md` with:
- a phone-size screenshot or short clip of each weapon firing and hitting
- draw calls, triangles and JS ms in the busiest view at 16, 150 and 300 enemies with `?weapons=all`, Phone and High
- the card pool table (card, rank cap, prerequisite)

End with "ready for Rami". Don't merge; Claude reviews and merges after Rami's OK.
