# Codex brief: 3D step 3, the real run (40 to 45)

Status: **Approved and sent by Rami (Dec 14).** Codex built it on `codex/play-3d-run`. Paste copy: `/mnt/project-files/briefs/codex-play-3d-run-step3-PASTE.md`.

Next job: step 3 of the 3D plan, the real run from age 40 to 45. Rami played your campus and liked it. Thank you.

First: `git fetch`, then make a new branch `codex/play-3d-run` from `origin/main`. Read CLAUDE.md, `docs/plans/whole-game-3d.md` (step 3), and `docs/plans/villain-defeats-and-3d-cast.md` (Late Fee row).

**Heads-up: Antigravity is working on the campus art at the same time** (branch `gemini/office-campus-pass`). Its job is scale, stickers, clutter, fading tall shelves and the area banner. So in `dev/play-3d/`, **don't touch**: `campus.js`, `office.js`, `office-layout.js`, `tools/`, `models/campus-*`, Artie's size, the camera distance, or the `#area` banner. Put your new code in **new files** (for example `run.js` for the clock, waves and death screen), and keep your edits to `play.js`, `crowd.js` and `data.js` small and clearly marked so the two branches merge cleanly. Claude merges both.

## What Rami plays when it's done
A real early run: the age clock counts from 40 to 45, the waves build like the 2D game, unpaid Bills split into Late Fees, Artie can die, and dying shows a funny death screen. Reaching 45 ends the run for now (the first boss is step 6).

## 1. Age clock
- Starts at 40.0 and ticks at **45 seconds per year** (`src/data/modes.js`, `RUN_MODES.midlife.secondsPerYear`). 40 to 45 is 3 minutes 45 seconds.
- Show the age in the HUD, one decimal (40.0, 40.1...). Use the design tokens in `ms-tokens.css`; no new colors or sizes. Leave the top area and the bottom ticker as they are (Antigravity is moving the area banner there).
- Add `?age=44` (any age 40 to 45) to start partway, so Rami can test the end quickly.

## 2. The real wave list
- Copy the waves from `src/data/enemies.js` (`window.SPAWNING.waves`) into `data.js` with a source comment, same as the other numbers. The 40, 42 and 43.5 waves matter now; 45 is where the run ends.
- **Villains without a 3D model yet** (Spam Likely, Late-Night Donut, Calendar Invite) **spawn as Bills** in their slots, so the pressure curve matches the 2D game. Keep a clear table of "kind to 3D model" so step 5 can swap each one in.
- **Toughness grows with age** the way the 2D game does it: copy the HP, speed and damage ramp from `createEnemy` in `src/main.js` (around line 2362). Skip the 401(k), modifier and Workload parts for now.
- Bill numbers stay as they are (3 hits, 84 px/s). Keep the New Hire softening out for now (it needs saves).
- The crowd budget stays the same: up to 300 on screen at 60 fps. Spawn off screen and chase, as now.

## 3. Bills split into Late Fees
- A Bill left unpaid for **11 seconds** splits into **2 Late Fees** (`overdueAfterMs`). Before age 43 the wait is **14 seconds** (`overdueEarlyMs`, `overdueEarlyUntilAge`).
- **Late Fee** (`ENEMIES.lateFee`): 1 hit, 125 px/s, 1 damage, size 18 (Bill is 24, so 75% of Bill's height).
- **Look:** reuse Swarm Bill, smaller and russet (devlog palette). Draw it in the **same instanced mesh** as the Bills with a per-instance tint and scale, so it adds no draw calls. Give the split a quick beat Rami can read: the Bill shudders, then two Late Fees pop out sideways.
- **Defeat:** "spins like a pinwheel and pops into small russet scraps" (villain plan), using the existing defeat pools. No new draw calls.

## 4. Health and death
- Health already works from step 1 (12 HP, Hurt animation, mercy time). Show it clearly in the HUD and keep it there.
- **Death screen:** when HP hits 0, pause and show the age reached plus **one death joke** picked at random from `src/data/deaths.js` for what killed him (`bill` or `lateFee` lines; copy those lists into `data.js` with a source comment). One button: **Try again** (restarts at 40). Keep it simple, built from design-system parts (a Sheet with a Button); Claude does the full menus in step 7.
- **Reaching 45:** pause and show "You made it to 45" with the time and Bills paid, and a Try again button. One line under it can tease the boss ("The Annual Performance Review is next.").

## 5. Keep what's approved
- Don't change Artie's movement, Coffee Splash, gems, level-up cards, Bill's mix or the 200 ms payoff. Rami approved them.
- Keep `?diag=1` and `?spot=busy` working. In diag mode, run at a fixed age of 44 so the test includes Late Fees and the 43.5 wave. Don't change how slow frames are counted.

## The gate
Rami runs `dev/play-3d/?diag=1&spot=busy` on his iPhone at Phone quality. It passes when the Normal rows have no more slow frames (over 25 ms) than the Empty screen and lighter rows in the same run. Then he plays a full 40 to 45 run and tells us if it feels like the 2D game.

## When you're done
Commit and push `codex/play-3d-run`. Log it in `docs/handoffs/codex-changes.md` with:
- a phone-size screenshot at 40, 43 and 44.9, plus the death screen and the 45 screen
- draw calls and triangles in the busiest view at 16, 150 and 300 enemies, on Phone and High
- the kind-to-model table

End with "ready for Rami". Don't merge; Claude reviews and merges after Rami's OK.
