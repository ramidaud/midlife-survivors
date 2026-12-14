# Claude to Codex: "Zoom Out" opening and the opening rotation (step 8b)

**Status:** APPROVED, Rami said go (Dec 14).

Next job, in two stages (test shot first, see section 0): a studio-quality cinematic opening for the 3D title, plus a small system so several openings can take turns. Rami looked at five storyboards and picked **idea 5, "Zoom Out"**: "I think idea 5 but I wouldn't object to creating all of them and having them rotate." Build Zoom Out to the full polish bar now and the rotation it plugs into. The other four come later as one job each, on the same bar.

First: `git fetch`, then make a new branch `codex/play-3d-zoom-out` from `origin/main`. Read CLAUDE.md (Clean 3D rules, Quality levels, iPhone gate cadence), your own step 8 notes in `docs/handoffs/codex-changes.md`, and the storyboards in `docs/design/openings/` (idea-1 to idea-5). Zoom Out is `idea-5.png`.

Stay in `dev/play-3d/`. Put the new work in new files (for example `openings.js`, `opening-zoom-out.js`, `city-set.js`), and keep edits to `title-scene.js`, `title-menu.js`, `play.js` and `ui.js` small and marked. Other jobs are changing the office, so **don't change** `office.js`, `campus.js`, `office-layout.js`, `lightkit.js` or existing files in `models/` and `textures/` (new files are fine). Keep PR 79's control map: any tap, click, key or controller button skips the opening. Claude merges.

## What Rami sees when it's done
On his first launch, the screen opens tight on Artie's glasses, with the 4:59 clock reflected in them. Without a single cut, the camera pulls back. First the desk, then the swarm creeping in from the dark edges. Then the whole office becomes a tiny lit floor in a tower at night, with the city around it. The logo appears in the sky. The camera dives back down to Artie, and the menus rise in. It feels like the opening of an animated short, not a game camera.

## 0. Do this first: a 5-second test shot, then stop
Rami asked: "Do you think we can produce something that feels high end enough with our models?" Answer it before building the rest. Make the **first 5 seconds of the take** (the glasses close-up pulling back past the desk until the swarm freezes) at full polish. Put it on `?intro=zoom-test` and then **stop and report**. Rami judges it on his iPhone. Build sections 1 to 3 only after his OK.

How to make it feel high end with the models we have:
- **No crowd budget in the opening.** The run isn't playing, so spend that budget on the shot. Use the High models wherever the quality level allows, plus extra lights for this shot only: a warm key, a cool rim and the monitor glow, each fading out when the opening ends.
- **Polish comes from timing, camera, light and sound,** not more triangles. Ease every move, hold poses, overshoot and settle, and time the cuts to the music and sound cues.
- **Stage around the weak spots.** Faces are our weakest part, so no long close-ups of a moving mouth. Read the glasses close-up through the reflection and a single blink. After that, use medium-wide shots and body acting: shoulders, mug, posture.
- Make **one Phone version and one High version** of the test, and report draw calls and JS ms for both.

**Full rigging (Rami: "Ask for full rigging").** Make the acting good enough to hold close-ups.
- **Artie close-up (High):** work on a working copy of v07 (`models/artie-closeup.glb`) and leave the masters untouched.
  - **Face:** blink and lids, brows (each side), eye look, cheeks, smile and frown, jaw, and the basic mouth shapes for talking. Shape keys or bones, whichever exports cleanly to three.js r128.
  - **Hands:** full finger controls, so the mug grip and gestures read.
  - **Secondary bones:** tie and hair, with a little follow-through.
  - The mug grip and the gameplay skeleton names stay compatible, so the swap to `artie-game.glb` in step 8 still works.
- **Villains (High):** give Bill a face rig (brows, eyes, mouth) and arm and leg bones, so the statue freeze and the creep can act. Spam Likely and Donut get at least eyes and a squash bone.
- **Phone** keeps the game rigs and the instanced swarm. Rigs are for the opening and title only, and never enter the run's crowd.
- In the test shot, use the rig for one blink, a glance toward the creeping Bills, and a small tired exhale with the shoulders.
- Report triangle counts, bone counts, shape-key counts and file sizes.


| Time | What happens |
|---|---|
| 0.0 to 1.6 s | Fade up on an extreme close-up of Artie's glasses. The 4:59 clock is reflected in the lenses (a small clock decal on each lens is fine). Artie blinks once. Hold so the image reads. |
| 1.6 to 4.2 s | Slow pull back on an ease-in curve: his face, the mug, the 4:59 desk with its monitor glow. Bills, Spam Likely and Donuts creep in from the dark edges and freeze when the camera passes them, like kids playing statues. |
| 4.2 to 6.8 s | Keep pulling and rising. The camera passes up through the ceiling plane. The real office campus becomes a lit floor of a tower: floors above and below are dark boxes with a few lit windows, and the night city sits behind (use `skyline-layers.png` and `exec-skyline-*.jpg`). |
| 6.8 to 7.6 s | Hold wide. The logo fades up in the sky above the tower. A beat of stillness. |
| 7.6 to 9.0 s | Dive back down to the title hero shot (where step 8's loop starts), with a little overshoot and settle. The menus rise in on the settle. |

- The whole take is **one camera path**: a spline through the keyframes, with eased speed and a slowly changing lens (long lens close, wider in the middle, long again for the city). No linear moves and no cuts.
- **Studio polish bar** (this is what Rami is judging):
  - Every move has anticipation (a slight pull the other way first) and settles with a small overshoot.
  - Poses hold long enough to read.
  - Secondary motion on Artie (tie, hair) and on the creeping swarm.
  - The swarm's statue freeze lands on a beat.
  - The lights inside the tower window flicker on as the camera leaves.
- **Sound cues:** the timeline fires named events (`tick` on each clock beat, `whoosh` on the ceiling pass, `sting` with the logo, `settle` on the landing) through the existing effects audio, if it has sounds that fit. Otherwise keep the hooks so we can add sounds later.
- **Reduce motion:** three slow cross-fades (glasses, desk, city) instead of the move, then the title.

## 2. The rotation
- An opening registry, for example `TITLE_OPENINGS = [{id, name, seconds, phoneOk, build, timeline, dispose}]`. Step 8's current cold open goes in as `id: 'clock'` ("4:59"). Zoom Out is `id: 'zoom'`. The four new storyboard ideas will be added later as entries.
- **Order:** the first launch ever plays Zoom Out. After that, one opening a day, at most, as now. It rotates through the registry in order and never plays the same one twice in a row. Remember what played in localStorage.
- `?intro=zoom`, `?intro=clock` and so on force one opening. `?intro=1` plays the next in the rotation, and `?intro=0` skips. "Watch intro" in Extras becomes a short list with one row per opening.
- Each opening builds its own extra set pieces on demand and disposes them when it ends, so nothing from an opening stays in the title loop or the run.

## 3. Quality
- **High:** the close-up v07 Artie (`models/artie-closeup.glb`) for the glasses shot, full desk, High villains, and the full tower and city.
- **Phone:** game Artie (the glasses close-up can start a little wider on Phone if the game model can't hold it), Phone villains, and a simpler tower: instanced window boxes and one skyline layer.
- Both levels use the same timing and the same path.

## Budget and gate
- **Phone during the opening:** at most 60 draw calls and 2 ms of game JS. The tower and city may add at most 10 draws, and only while they're on screen.
- After the opening ends, title-loop and run draw calls are unchanged from step 8 (title peak 48 Phone, run 29 to 32).
- **Clean 3D:** no bloom, haze or golden tint. The tilt-shift may ease in for the city shot (the miniature look), and it is off in the glasses close-up.
- Add a `?diag=1` row "Opening" that plays Zoom Out on a loop. Rami runs the iPhone diag once when this lands. It passes when the Opening row has no more slow frames than the Empty row.
- Check at 390 x 844, 430 x 932, iPad both ways, 1440 x 900 and 2560 x 1080, with touch, keyboard and a controller, plus reduce motion.

## When you're done
Commit and push `codex/play-3d-zoom-out`. Log it in `docs/handoffs/codex-changes.md` with:
- a frame strip (about 12 frames) of the whole take at phone size and at desktop High
- Phone and High draw calls and JS ms during the opening
- download sizes
- how to add the next opening to the registry

End with "ready for Rami". Don't merge; Claude reviews and merges after Rami's OK.
