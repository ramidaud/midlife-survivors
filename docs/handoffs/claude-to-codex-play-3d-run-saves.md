# Claude to Codex: 3D run saves (step 11)

**Status:** Updated Dec 15 for step 12 (loot and gift cards). Waiting on Rami's "send".

Step 11, the last parity step before the switch (`docs/plans/whole-game-3d.md`, "Switching to 3D"). Rami: 3D replaces 2D "once shop, achievements and saves match the 2D game." Your step 9 shop and step 10 achievements are live (PRs 85, 88). Thank you.

First: `git fetch`, then make a new branch `codex/play-3d-run-saves` from `origin/main` (it now has your step 12 loot, hit reactions and calmer effects). Read CLAUDE.md ("One look", Quality levels, iPhone gate cadence) and the 2D source of truth: `saveRunState`, `loadRunState` and `clearRunState` in `src/data/meta.js`, `window.persistActiveRun` and the fields it saves (`src/main.js` around line 851), when 2D saves (every 3 s of active play, on pause, on Save & Quit, on WebGL context loss) and clears (a new run, death, retirement), and `resumeSavedRunFromTitle` (around line 1217). Match those rules.

Stay in `dev/play-3d/`. Don't change `office.js`, `campus.js`, `office-layout.js`, `lightkit.js`, `models/` or `textures/` (the art thread is merging Codex's office round 3 there). If you touch the crowd files `dev/characters/` also uses (`walk.js`, `*SwarmMotion.js`, `data.js`, `midlife.js`), keep their signatures. Keep the PR 79 control map on every new button. Claude merges.

## What Rami sees when it's done
He's at 53 with six weapons. He closes Safari, or taps Pause then SAVE & QUIT. Later he opens the page and the title's CONTINUE button shows "Age 53 · Level 18". He taps it and the camera swoops back in. Artie has the same age, health, level, weapons, perks, rerolls and Second Opinion charges, and the pay stub at the end still counts the coins from before he left.

## 1. What gets saved
- A separate key, `midlife_survivors_3d_active_run_v1`, next to the step 9 career file. Never read or write the 2D run key `midlife_survivors_active_run_v1`: a 2D run can't resume in 3D. Put the key beside `SAVE_SHARED` in `career.js`, and add a comment that the switch decides what happens to a 2D run in progress.
- Everything the shift needs to continue: start age, age, active seconds, end age (Delayed Retirement), HP and max HP, level, XP and next-level need, every weapon and passive with its rank, the card deck state, rerolls and revives left, payoffs, score parts, the coin ledger (every source plus the fractional bank and taper), the achievement shift counters (bills, kinds, `newly`) and unbanked steps, the swarm-event and door state, and the step 12 loot state (Energy Drink time left, an unopened gift card sheet so it reopens on resume, birthday cakes already eaten, pickup counters for achievements). Version the record (`v: 1`) and ignore one you can't read.
- Don't save enemies, gems, effects or pickups lying on the floor. Resume brings the crowd back the way the wave table would at that age, with a 2-second grace period before anything can touch Artie (say if 2D does it differently).

## 2. When it saves and clears
- Save every 3 s of active play, on pause, when the page is hidden or closed (`visibilitychange`, `pagehide`), and on WebGL context loss. Writing must stay under 1 ms and never during a frame that's already slow: reuse one object, and skip the write if nothing changed.
- Black models after resume (Rami's iPhone, Dec 14) are already fixed on main: GLTFLoader no longer uses ImageBitmap on Safari or iOS, and `PLAY.contextLosses` counts context losses. Don't undo that; hook your context-loss save to the same `webglcontextlost` event.
- SAVE & QUIT on the pause sheet saves and returns to the title (design system Button, secondary style; RESUME stays the one orange button).
- Clear on death, Retirement, END SHIFT, and when PUNCH IN starts a new shift. If a saved shift exists, PUNCH IN first asks on a Sheet: "Start over? Your shift at 53 will be lost." with KEEP IT (primary) and START OVER.
- No saving at all under `?diag=1`, `?meter=1`, `?dev=1`, payoff previews, `?save=fresh` or test flags (the same list as achievements, plus `?loot=all`, `?gift=` and `?drink=`).

## 3. Resume
- The title's CONTINUE button turns on when a save exists ("Age 53 · Level 18" in the small line). It replaces the step 8 "Coming soon" sheet. On first launch the cold open still plays, then CONTINUE is ready.
- Resuming plays the normal Punch In camera move into the saved age, then opens the doors that should be open at that age without their slide animation.
- The employee file shows the saved shift.

## Budget and checks
- No new draw calls and no measurable per-frame cost.
- Add `tools/check-saves.cjs`: save, reload, resume round trip for every field above, plus the clear rules and the test-flag exclusions.
- Headless at 390 x 844 and 1440 x 900: play to about 45 at `?speed=`, reload mid-shift, CONTINUE, confirm age, HP, weapons, coins and achievement counters match, then die and confirm the save is gone. The 2D save and 2D run key stay byte-for-byte unchanged. No console errors. Keep every tool in `tools/` passing.
- No iPhone run per change. After this step Rami runs the milestone iPhone diag plus a full shift with a mid-shift Safari close.

## When you're done
Commit and push `codex/play-3d-run-saves`. Log it in `docs/handoffs/codex-changes.md` with phone and desktop shots of the CONTINUE button, the Start over sheet and a resumed shift, the saved fields, and anything 2D saves that 3D can't yet (Lounge, key hunt, bosses, characters). End with "ready for Rami". Don't merge.
