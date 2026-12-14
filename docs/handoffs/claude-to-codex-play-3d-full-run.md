# Claude to Codex: 3D full 40-to-65 run (step 6)

**Status:** DRAFT, waiting on Rami's "send" (Dec 14).

Next job: step 6, the full 40-to-65 run in 3D. Rami has played the 40-to-45 slice with your weapons and the diorama pass, and Antigravity just built the real 93 x 63 m office from the 2D game, with six age-gated doors (45, 45, 50, 50, 55, 60). Right now the run ends at 45, so those doors never open in normal play. Rami wants the run to keep going so the whole office opens up as Artie ages. Thank you for the diorama pass.

First: `git fetch`, then make a new branch `codex/play-3d-full-run` from `origin/main`. Read CLAUDE.md (Design spirit, Quality levels, Clean 3D rules), `docs/plans/whole-game-3d.md`, and the 2D sources: `src/data/modes.js` (`RUN_MODES.midlife`), `src/data/enemies.js` (ENEMIES and SPAWNING.waves), `src/data/swarms.js`, `src/data/deaths.js`, and how `src/main.js` runs the clock, waves and swarm events.

Stay in `dev/play-3d/`. Antigravity owns the office art, so **don't change** `campus.js`, `office.js`, `office-layout.js`, `tools/campus.py`, `tools/build-real-layout.cjs`, `models/` or `textures/`, the lights or `look.js`. Gameplay you already built (weapons, cards, payoffs, the touch stick, the calmer effects) keeps working as it is. Keep edits to `play.js` small and marked. Claude merges.

## What Rami plays when it's done
A full Midlife run, ages 40 to 65 at 45 seconds a year (about 19 minutes), on the real office. Every few years a door slides open with a short ticker line, Bills pour into the new wing, and the crowd changes as he ages, like the 2D game. Reaching 65 shows a Retirement screen. Dying shows the funny death screen at any age.

## 1. Clock and doors
- The run goes to **65** (`RUN_MODES.midlife.endAge`). `?age=` accepts 40 to 65 for testing.
- The doors are already wired: `play.js` calls `room.openGate(id)` when `run.age` reaches each gate's age, then `crowd.refresh()` re-routes Bills. Keep that, and make sure it runs before the run can end on the same frame.
- When a door opens, one story line goes to the bottom ticker (for example "THE PARKING LOT · Age 45. Your badge works here now."). Write one warm line per door in the game's voice. No pop-ups and no pause.
- New Bills only spawn where Artie can reach (`crowd.reachable` already does this). Check that nothing spawns stuck behind a closed door.

## 2. Waves and the crowd after 45
- Use the 2D waves from `enemies.js` for 45, 50 and 60 (they're already copied into `data.js`), with the same timings and mixes.
- Enemies without a 3D model yet (Spam Likely, Snack Attack, Calendar Invite, Back Twinge, Office Gossip, 3 AM Thought, Group Chat, Math Worksheet) appear as **Swarm Bills with a tint and their 2D stats** (speed, HP, damage and any simple move such as a pause-and-dash). Use the palette, and keep coffee orange off enemies. They must stay in the **one crowd draw** (per-instance color, like Late Fees), not a draw call each.
- The 2D swarm events from `swarms.js` up to 65 (Tax Season ring, Robocalls wall, Donut Drop pack, Past Due rush, Reply All ring and so on), with their badge in the alarm slot under the HUD and the 2D counts.
- HP and speed scaling by age and level stay the same formulas you use now.
- Bosses wait for a later step. Where a 2D boss would arrive, skip it for now and leave a marked TODO with its age.

## 3. Level-ups past 45
- Keep the current card pool. When everything is maxed, offer the 2D fallback cards (heal or score) so a level-up never shows an empty sheet.

## 4. End of the run
- At 65, a Retirement screen in the same style as the current 45 screen: age, time, Bills paid, level, the weapons taken, and Play again.
- Deaths use the death lines from `deaths.js` for the enemy that landed the last hit.

## Budget
- The crowd cap stays 300. Phone draw calls must not go up. JS time per frame stays under 4 ms at 300 enemies with `?weapons=all` on the real office. Report the route flood time when a door opens (it should stay under one frame).
- No new per-frame garbage.

## Test switches
- `?age=` from 40 to 65. `?speed=` multiplies the clock (for example `?speed=10` plays 40 to 65 in about 2 minutes) so we can watch every door open.
- In `?diag=1`, keep the rows as they are (age held at 44, 150 Bills). Add one row "Age 58 crowd" with the age-58 mix, so the gate covers the new enemies.

## The gate
Rami runs `dev/play-3d/?diag=1&spot=busy` on his iPhone. It passes when the Normal rows have no more slow frames (over 25 ms) than the Empty screen row in the same run. Then he plays a full run to 65.

## When you're done
Commit and push `codex/play-3d-full-run`. Log it in `docs/handoffs/codex-changes.md` with:
- phone-size shots of each door opening, the tinted crowd at 50 and 60, one swarm event, and the Retirement screen
- draw calls and JS ms at 16, 150 and 300 enemies at ages 44, 52 and 62, Phone and High, plus the route flood time
- a short table of every enemy kind: its tint, 2D stats used, and anything simplified

End with "ready for Rami". Don't merge; Claude reviews and merges after Rami's OK.
