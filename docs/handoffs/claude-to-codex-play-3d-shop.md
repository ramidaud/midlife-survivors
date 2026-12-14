# Claude to Codex: 3D career save + 401(k) shop (step 9)

**Status:** DRAFT, waiting on Rami's "send" (Dec 14). The save mode below follows Claude's recommendation (a copy until the switch); Rami's answer may change section 1.

Rami decided the 3D game replaces the 2D one only "once shop, achievements and saves match the 2D game" (`docs/plans/whole-game-3d.md`, "Switching to 3D"). This is the first of those three steps.

First: `git fetch`, then make a new branch `codex/play-3d-shop` from `origin/main`. Read CLAUDE.md ("One look", Quality levels, iPhone gate cadence), `docs/design/design-system-v1.md`, and the 2D source of truth: `src/data/meta.js` (save format, `META_SHOP`, `COIN_ECONOMY`, `shopPrice`, `shopItemLocked`), the shop screen in `src/ui.js`, and how `src/main.js` applies ranks at run start (around line 900), extends the run (line 251) and pays coins at the end (around line 1809). Match the 2D numbers and words exactly; copy the data lists into `dev/play-3d/` (dev pages are self-contained) and add a check in `tools/` that they still equal `src/data/meta.js`, like `check-run.cjs` does for enemies.

Stay in `dev/play-3d/`. Don't change `office.js`, `campus.js`, `office-layout.js`, `lightkit.js`, `models/` or `textures/`. Keep the control map from PR 79 (keyboard, mouse, controller on every new button). Claude merges.

## What Rami sees when it's done
He finishes a shift, the results pay stub shows the paycheck and the coins he picked up, he taps SHOP on the title, buys Employer Match, and the next shift starts with more health. Prices climb like the 2D game. Closing the page and coming back keeps everything.

## 1. Career save (a copy until the switch)
- Save to `midlife_survivors_3d_save_v1`, in the same shape as the 2D save (`loadMeta` fields). On the very first load, if that key is empty and the 2D key `midlife_survivors_save_v1` exists, start from a copy of it. **Never write the 2D key** in this step.
- One switch for the future: a single constant (for example `SAVE_SHARED=false`) that, when flipped, reads and writes the 2D key instead. Off for now.
- Write safely: read the latest file, merge your changes, keep every field you don't use (Object.assign, like `loadMeta`). A broken or missing file starts fresh without an error.
- Move the step 7 settings, best score and runs played into this file. `?save=fresh` starts from an empty file for testing (in memory only, nothing written).

## 2. Coins during and after a run
- Every source the 2D office has: the per-year paycheck, coin drops and any chest or dividend payouts the 3D run already has an equivalent for, with the 55+ taper, `sideHustle` and the score rules from `COIN_ECONOMY`. If a 2D source has no 3D equivalent yet, list it in your report instead of inventing one.
- The HUD shows nothing new. The results pay stub shows coins by source and the new total.

## 3. The Shop sheet
- SHOP on the title opens a Sheet built from design system parts (Rows, Buttons, Chips). Each `META_SHOP` item shows its name, line, rank pips, next price via `shopPrice`, and BUY (disabled when you can't afford it or it's maxed). Locked items show their `lockedDesc`. The four `SHOP_COMING_SOON` tiles appear greyed out, as in 2D.
- Use the 2D shop's words. No emoji in the 3D UI: replace the icons with Silkscreen labels or leave them out.
- Buying saves immediately.

## 4. Ranks change the run
Apply every rank at the start of a shift exactly like `src/main.js`: Employer Match (max HP), Home Espresso (move and fire speed), CPA on Retainer (magnet), Roth IRA (damage), Continuing Ed (XP), Side Hustle (coins), Second Opinion (survive a fatal hit at half HP, once per rank), Delayed Retirement (+5 years past 65 per rank, using the 2D wave and event lists for those ages), Sleep On It (a REROLL button on the level-up sheet, locked until the Middle Management achievement; until step 10 adds achievements, read it from the copied save).

## Budget and checks
- No new draw calls in a run, and no measurable JS cost per frame (the save writes only at the end of a shift, on a buy, or when settings change).
- Headless at 390 x 844 and 1440 x 900: title, shop, buy, a shift with a rank applied, results pay stub, reload keeps the file. No console errors. Keep `tools/check-run.cjs` passing.
- No iPhone run per change; Rami runs the diag at the next milestone.

## When you're done
Commit and push `codex/play-3d-shop`. Log it in `docs/handoffs/codex-changes.md` with phone and desktop shots of the shop, a pay stub, and a run with ranks applied, plus any 2D coin source you couldn't match. End with "ready for Rami". Don't merge.
