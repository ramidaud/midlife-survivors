# Claude to Codex: 3D achievements (step 10)

**Status:** DRAFT, waiting on Rami's "send" (Dec 14).

Step 10 of the switch plan (`docs/plans/whole-game-3d.md`, "Switching to 3D"). Rami: 3D replaces 2D "once shop, achievements and saves match the 2D game." Your step 9 shop and career file are live (PR 85). Thank you.

First: `git fetch`, then make a new branch `codex/play-3d-achievements` from `origin/main`. Read CLAUDE.md ("One look", Quality levels, iPhone gate cadence), `docs/design/design-system-v1.md`, and the 2D source of truth: `src/data/achievements.js` (`ACHIEVEMENTS`, `ACH_END_LINES`, `EGG_BONUS`), `window.achEvent` in `src/main.js` (around line 1040) and every `achEvent(` call in `src/`. Copy the data into `dev/play-3d/` (dev pages are self-contained) and extend `tools/check-career.cjs` so the copy must equal the 2D list: same ids, names, lines, rewards, events and test code.

Stay in `dev/play-3d/`. Don't change `office.js`, `campus.js`, `office-layout.js`, `lightkit.js`, `models/` or `textures/`. If you touch the crowd files `dev/characters/` also uses (`walk.js`, `*SwarmMotion.js`, `data.js`, `midlife.js`), keep their signatures. Keep the PR 79 control map on every new button. Claude merges.

## What Rami sees when it's done
He pays off his 50th Bill and a small ACHIEVED toast slides in with "Per My Last Email +3k". At the results screen the new achievement's line tells him what it means for his next shift. EXTRAS then Achievements on the title shows the whole list: earned ones with the date, the rest locked, and ones the 3D game can't trigger yet marked "Coming to 3D". The coins land in his 401(k).

## 1. The engine (same rules as 2D `achEvent`)
- One function, for example `career.achieve(on, data)`, that does what 2D does: keeps the per-run counters (`bills`, `kinds`) and lifetime counters (`splits`, `plants`, `evos`), checks every achievement for that event, unlocks once forever (`achievements.unlocked[id] = Date.now()`), adds the reward to `coins` and saves. Required Reading also hires The Coldwar Cowboy (`unlockedChars`), as in 2D.
- It writes only the 3D career file. Unlocks already in the copied 2D save stay earned and never pay twice.
- No unlocks when `?diag=1`, `?meter=1`, `?save=fresh` with test flags, the payoff preview or `?dev=1` test buttons are driving the run (2D skips them when the dev console is on).
- The pay stub gets an "Achievements" row when rewards came in during the shift.

## 2. Wire every event the 3D office can produce
- **kill** with the enemy kind (all ten office kinds, including Calendar Invite, Reply-All `officeGossip`, Group Chat, 3 AM Thought, Math Homework).
- **split** when an overdue Bill splits into Late Fees.
- **death** with the killer kind. **age** at each new whole year (Middle Management at 55 now unlocks Sleep On It for real; Fully Vested at 80 needs Delayed Retirement). **clear** at Retirement with the mode and tax bracket 0.
- **swarmSurvived** when a swarm event ends with Artie alive, with the 2D event id.
- **shopMax** when a shop purchase maxes an item. **devices**: record finished shifts per device type and controller use in `played`, the same shape 2D uses, and fire it at the end of a shift.
- **devlog**: read `devlog-read` from localStorage at load (same origin as the devlog), like `src/main.js` line 367.
- Anything that needs content 3D doesn't have (named bosses, evolutions, pizza, plants, Maple Hollow, office eggs, characters, tax brackets, Full Life) stays unwired. Keep a short list in the code of which ids are wired, and show the rest as "Coming to 3D".

## 3. Screens (design system parts only)
- **Toast** on unlock: name, the one-line description and the reward, 4.5 s, one at a time and queued, through the existing message router so it never covers the floor around Artie during a busy swarm. The game doesn't pause. Light haptic tick if haptics are on.
- **Results:** for each achievement earned this shift, its `ACH_END_LINES` line under the pay stub (2D Game Over does this).
- **Achievements sheet** from the title (EXTRAS then Achievements, and the achievements count on the employee file): earned count and total, then each achievement as a Row with its name, line and reward. Earned shows the date, locked shows the requirement, unwired shows a "COMING TO 3D" Chip. Replace the step 8 "Coming soon" sheet. No emoji: leave the 2D icons out.
- The title's achievements counter and the shop's Sleep On It lock read the real unlocks.

## Budget and checks
- No new draw calls and no per-frame cost: counters are plain numbers, checks run only when an event fires, and the save writes only on an unlock or at the end of a shift.
- Headless at 390 x 844 and 1440 x 900: earn Per My Last Email in a seeded run (`?age=` and `?speed=` are fine), see the toast, the results line and the sheet, reload and confirm it stays earned and paid once. The 2D save stays byte-for-byte unchanged. No console errors. Keep every tool in `tools/` passing.
- No iPhone run per change; Rami runs the diag at the next milestone.

## When you're done
Commit and push `codex/play-3d-achievements`. Log it in `docs/handoffs/codex-changes.md` with phone and desktop shots of the toast, results lines and the sheet, the list of wired and "Coming to 3D" ids, and anything in 2D you couldn't match. End with "ready for Rami". Don't merge.
