# Claude to Codex: cinematic 3D title (step 8)

**Status:** DRAFT, waiting on Rami's "send" (Dec 14).

Next job: step 8, a cinematic title screen for the 3D game. Rami loved the title mockup at `dev/title-3d/` and wants it "even higher quality on the 3D renders... should almost look like a cut scene as it transitions into gameplay." Your step 7 UI is the base; this replaces its title.

First: `git fetch`, then make a new branch `codex/play-3d-title` from `origin/main`. Read CLAUDE.md (Clean 3D rules, Quality levels, iPhone gate cadence), `docs/design/ui-3d-iphone.md` section 4 (where every item from the 2D opener goes), and the mockup `dev/title-3d/` (`index.html`, `title.css`, `title.js`, `scene.js`). Open the mockup at 390 x 844 and at 1440 x 900 and try Punch In. It is the reference for layout, content and behavior. Its 3D is a quick sketch; yours should look like a cut scene.

Stay in `dev/play-3d/`. Put the title in new files (for example `title-scene.js`, `title.css`) and keep edits to `play.js` and `ui.js` small and marked. Other jobs are changing the office, so **don't change** `office.js`, `campus.js`, `office-layout.js`, `lightkit.js` or existing files in `models/` and `textures/` (new model files are fine). Gameplay stays as it is. Claude merges.

## What Rami sees when it's done
He opens dev/play-3d/ on his iPhone. The office at 4:59 fades up like the opening of a film: the wall clock, the 4:59 desk glowing, Artie under a light with his mug, the swarm shuffling in the dark. The menus rise in. He taps PUNCH IN, the clock ticks to 5:00, and in one unbroken camera move the shot becomes the game, with the stick live the moment it lands. No loading screen, no cut.

## 1. The set: the real office, not a separate room
- Stage the title **at the run's start spot in the real campus** (`OFFICE.start` in `data.js`), so the camera move lands exactly where the run begins. Light the spot like a stage: one warm key light on Artie and a cool rim from behind, using the LightKit pool as it is (no new shadow-casting lights).
- Title-only dressing goes in its own group that hides when the run starts: the 4:59 desk (`desk-459.glb` on High, `desk-459-light.glb` on Phone) with its monitor glow, a wall clock stuck at 4:59, and a rug or carpet tile under Artie. Use the painted office kit (`office-kit-1-*.glb`) and `office-props` for the background so the frame feels lived in.
- The swarm waits at the edge of the light: Bills, Spam Likely and Late-Night Donuts, the same instanced crowd meshes and motions as the run (High versions on High). They hop and edge closer; nobody attacks.

## 2. The shots (one timeline, both quality levels)
- **Cold open, about 6 s, first launch of the day only:** fade up on the 4:59 clock (minute hand twitching), slow dolly past the desk, settle on Artie. He looks up at the camera (a coffee sip if you can make one cleanly; Idle is fine). Logo, then the menus rise in. Any tap skips straight to the end of the shot. "Watch intro" in Extras replays it.
- **Title loop:** the camera breathes (small drift, a little mouse parallax on desktop), the swarm shuffles, a lamp flickers now and then. Tap Artie and he does his Level-up cheer. Swiping the stage changes employee; employees without a 3D model stand in as cardboard cutouts, as in the mockup.
- **Punch In, about 2 s:** a light tap of haptics, the timecard stamps "IN · 4:59", the minute hand ticks to 5:00, the warm key light cools to the run's light, and the camera cranes up and back into the game camera. Blend both position and lens: the title shot is a wide long-lens portrait, the game camera is the long lens in `look.js` (fov about 10), so ease the fov down while you pull back (a gentle dolly zoom). Tilt-shift eases in at the end. The HUD fades in during the last 300 ms and the run clock starts when the camera lands. The swarm surges in from the dark as the first wave.
- **Back to title** (from results): the reverse move, shorter.
- **Reduce motion:** cut between shots and fade; no camera moves.

## 3. Quality
- **High:** the close-up v07 Artie (`dev/stress-3d/models/artie.glb`, 51k triangles, 15 MB, eye aim, clips Idle/Walking/Running) for the cold open and title loop, if it holds the mug like the gameplay Artie. If it has no mug or can't do the Level-up cheer, use it only where it can and say so in your report; High villains, full `desk-459.glb`, `office-kit-1-high`, 2048 shadows at full resolution. At the moment in the crane-up where Artie is under about 200 px tall on screen, swap to `artie-game.glb` in the same pose and facing. Nobody should see the swap.
- **Phone:** `artie-game.glb` the whole way, Phone villains and kit, Phone shadows. Same set, same shots, same timing.
- Load the High extras after the first frame if they would slow the start; the title can open on Phone Artie and switch to v07 while the logo is up.
- Not used: Cinema IV Artie. Rami decided it's for social and devlog renders only (soft look, 27 MB, no mug).

## 4. Everything from the 2D opener
Keep every item from the mockup and section 4 of `ui-3d-iphone.md`: employee file chip and sheet (wide screens show it open on the left), 401(k) chip with the shop dot, NEW version chip, devlog memo (strip on phones, pinned paper on wide), employee picker, the timecard row (stage, shift, tax), CONTINUE beside PUNCH IN, and the Shop, Scores, File, Extras, Settings tabs (Discord, coffee, credits and achievements live in Extras). Read the real values from the save where the 3D game has them; leave clearly marked placeholders where it doesn't yet.

## Budget and gate
- Phone title frame: at most 60 draw calls and 2 ms of game JS. Only `transform` and `opacity` animate in the UI. No bloom, haze or golden tint (Clean 3D).
- Phone download for the title stays inside the Phone room budget; High may add the v07 Artie.
- Add a `?diag=1` row "Title" (the title loop on screen) and "Punch In" (the transition, repeated). Rami runs the iPhone diag once when this lands; it passes when the Title rows have no more slow frames than the Empty row.
- `?title=0` skips straight to the run; `?intro=1` always plays the cold open. Every existing switch keeps working.
- Check at 390 x 844, 430 x 932, iPad both ways, 1440 x 900 and 2560 x 1080, with touch, keyboard and a controller.

## When you're done
Commit and push `codex/play-3d-title`. Log it in `docs/handoffs/codex-changes.md` with a short screen recording or frame strip of the cold open and the Punch In move at phone size and desktop size, Phone and High draw calls, title JS ms, and download sizes. End with "ready for Rami". Don't merge; Claude reviews and merges after Rami's OK.
