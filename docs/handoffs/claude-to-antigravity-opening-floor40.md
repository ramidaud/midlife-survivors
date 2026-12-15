# Claude to Antigravity: "Floor 40" title opening

**Status:** APPROVED, Rami said go (Dec 15). Paste file: `/mnt/project-files/briefs/antigravity-floor40-opening-PASTE.md` (same text as below).

---


Rami wants a **second cinematic opening** for the 3D title at `dev/play-3d/`. It rotates with Codex's desk film (`dev/play-3d/desk-codex/`), which is the current default and **stays exactly as it is**. The idea is storyboard 3, "Floor 40": `docs/design/openings/idea-3.png`. Tagline: "Your 40th floor. Your 40th year."

Build it the same way the desk film was built, because that's the version Rami picked: **a Blender-rendered short on Rami's Mac**, played as a muted inline video by the existing player (`dev/play-3d/opening-film.js`), which then hands off to the live three.js title without a visible cut.

## 0. Read first
- `CLAUDE.md`: Clean 3D rules, Quality levels, Blender Miniature Workshop (read its `GUIDE.md` too).
- `docs/handoffs/codex-changes.md`, the top entry ("Codex · End of shift", the desk film). It explains the lighting, rigs, lenses, the camera numbers you must land on, the game plates and the playback rules. Copy that approach.
- `dev/play-3d/opening-film.js` and `dev/play-3d/title-scene.js` (how the film plays and ends).
- Watch the desk film yourself: `dev/play-3d/?intro=desk-codex` (local server), or the MP4s in `dev/play-3d/desk-codex/`.

## 1. Branch and files
- `git fetch`, then a new branch **`gemini/opening-floor40`** from the **latest `origin/main`**.
- **Push it when each stage is done:** `git push -u origin gemini/opening-floor40`. Rami and Claude can only see work that is pushed. Don't merge; Claude reviews and merges after Rami's OK.
- New files only, except the small, marked edits listed in section 6:
  - videos and poster frames in **`dev/play-3d/floor40/`** (`portrait.mp4`, `portrait.webm`, `portrait.jpg`, `landscape.mp4`, `landscape.webm`, `landscape.jpg`)
  - review images in `dev/play-3d/review/floor40/`
  - the rotation list in a new `dev/play-3d/openings.js`
- **Don't touch** (other work is in flight on these):
  - anything in `dev/play-3d/desk-codex/` (Codex's film)
  - `opening-zoom-out.js`, `opening-rigs.js`
  - `fx.js`, `fx-grown.js`, `play.js`, `index.html` (grown-up effects job)
  - `office.js`, `campus.js`, `office-layout.js`, `lightkit.js` (office performance work)
  - `run.js`, `crowd.js`, `weapons.js`, `ui.js`, `diag.js`
  - existing files in `models/` and `textures/`
- **Blender sources stay out of Git.** Work in `~/Desktop/10 Midlife Survivors/studio/3d/Workshop/floor40-film/`. Open Codex's `Workshop/desk-film/Studio-L.blend` / `Studio-P.blend` and `studio/3d/Artie-Cinema-05/` **only to copy from**. Never save over them or the Artie masters. Work on copies.

## 2. The shot (8 to 10 seconds, then the live title)
| Time | What happens |
|---|---|
| 0 to 3 s | Inside a small office elevator. Close on Artie, mug in his right hand. The floor display above the doors counts **38, 39, 40** (the age joke: keep it readable). With his free **left** hand he straightens his tie, then cups it to check his breath. A tiny "here we go" exhale. Ding. |
| 3 to 5 s | The doors slide open on a **dark office**. Nothing visible except pairs of eyes glowing in the dark (Bills, Spam Likely, Donuts, Late Fees), a few blinks. A single spotlight clicks on over Artie. |
| 5 to 8 s | The ceiling lights snap on **row by row**, running away from the elevator. Each row reveals more of the swarm, frozen mid-step everywhere. A wall sign reads **FLOOR 40 · OPS** (the storyboard says "Floor 4"; it should be 40). Artie steps out, walks to his mark, and turns to camera. Unbothered, he takes a sip. |
| last 1 to 2 s | The camera rises and settles into the **live title camera**, with Artie on the title mark and the villains on the title's own spots. The film then dissolves into the live game, and the menus rise in. |

- **No logo in the film.** The live title already shows it after the handoff.
- **The elevator is off frame by the end.** The live title has no elevator, so anything in the film's last frames that the live scene doesn't have will visibly pop. Stage it to the side of or behind the final camera.
- Staging, lens and timing are yours to improve. Keep the beats: elevator count, tie and breath, doors, eyes in the dark, lights row by row, step out, sip, land on the title camera.

## 3. Watch these closely: what has gone wrong before (Rami asked for this)
Rami's exact ask: watch the arms, the grip, the coffee cup and the rigging. **These are the exact things that sank earlier attempts.** Claude's desk film lost the bake-off because **the arms looked wrong**. The mug grip took many rounds to get right. Check each item frame by frame in every shot, at full size, not only in the strip.

**Arms and shoulders**
- Use **non-stretching IK** (`ik_stretch` 0, no Stretch To). Arms must never lengthen, and elbows never pop, flip or bend backwards.
- No **candy-wrapper twist** in the forearm or wrist when the hand rotates. Spread the twist along the forearm.
- Shoulders stay attached and natural when the arm lifts (the tie fix and the sip). No collapsing or spiky shoulder tops.
- Sleeves and forearms never pass through the torso, the tie or each other. Sample the forearm and hand against the body in every pose, the way Codex did.
- Every move is **led by the shoulder** with eased arcs. No robotic straight-line reaches.

**Grip (this pose is approved, so don't redesign it)**
- **Index, middle and ring fingers through the handle. The little finger under the handle, supporting it. The thumb on the top curve. A relaxed wrist.**
- The little finger has overlapped the other fingers and the handle before. Check it from every camera angle.
- No fingertips inside the ceramic, and no gaps of air either. The mug is **fixed to the hand**: it never slides in the grip (Codex held the middle fingertip within 0.001 mm of the mug).
- Hand surface: no faceted patches on the back of the hand, no dark crease across it, an even knuckle row, and **no light seam where the wrist meets the arm**. The live-remeshed wrist in the Cinema 05 file can glitch on single frames, so scrub every frame of every hand close-up.
- Use the Cinema 05 finger rig (15 right-hand joints, plus the Open, Relaxed and Coffee grip poses). The left hand does the tie and breath, so give it its own poses, and keep its fingers out of the tie and the collar.

**Coffee cup**
- It's the same mug as the game: **coffee orange with a cream rim**, a small nick and a dried drip, and a lazy wisp of steam. **Coffee orange belongs to Artie's mug and weapons only**, so nothing else in the elevator or office is that color.
- The rim stays level whenever he isn't drinking. The sip is a real arc to the mouth, with head and cup meeting. The cup never passes through his lips, glasses or nose.
- Handle length and size match the desk film.

**Rigging, face and deformation**
- Start from a **working copy of Artie Cinema 05** (36-bone body, the same skeleton as the game, with articulated fingers). Use the lighting, the lens setup and the materials Codex used in the desk film, so both openings look like one product.
- **No Subdivision on the face skin.** It cracks the seams.
- Check where the **glasses arm meets the hair**: an earlier render had a grey patch there. Also check eyelid-to-glasses clipping on every blink.
- **Faces are our weakest part.** Avoid long held close-ups of a moving mouth. Sell the acting with the body, the tie, the breath check and the shoulders.
- **Trouser color must match the game.** Cinema 05 trousers render khaki, but the live title Artie wears orange slacks, so the colors jump at the dissolve. Match the game Artie's slacks and shirt in the final second.
- Feet plant with **no sliding**, especially on the step out of the elevator and the turn to camera. Tie and hair get a little follow-through.

**Set edges**
- In an earlier landscape render the camera saw past the edge of the office set. Check every frame of **both** formats (portrait and landscape) for the edge of the world, missing walls or empty void.

## 4. Look
- **Match the desk film.** Use Codex's Double Take lighting from Cinema IV (four area lights, world color, AgX Medium High Contrast, −0.34 EV), with Clean 3D rules: neutral white balance, no golden haze, no bloom.
- **The dark office is navy and slate, not black.** The glowing eyes are small emissive dots with no glow halo.
- The ceiling light rows **snap** on (a hard on, maybe one flicker on a single row), not a slow fade.
- **The elevator:** a brushed-steel miniature with a little personality (a scuffed handrail, an inspection certificate that's "expired 2019", a floor display in a pixel font). Silhouettes are chunky, and nothing is photoreal.
- **Depth of field** is allowed in the elevator close-ups, and it's gone by the handoff.

## 5. Ending on the live title (it must be invisible)
- **Both videos end exactly on the live title camera.** The numbers are in the desk film entry of `codex-changes.md`:
  - 390 x 844: position (0, 1.487608, 5.673575), target (0, 0.783269, −3.7), **33.928273°** vertical FOV
  - 1440 x 900: position (0, 1.341839, 5.673575), target (0, 0.637500, −3.7), **28.359144°** vertical FOV

  Re-measure in Chrome before you render, in case anything moved.
- `opening-film.js` eases the film onto the live framing using the rug center and a point 1.75 m above it (its `ANCHOR` values), so **put the rug and Artie in the same pixel spots as the desk film's last frame**. Then the player needs no change.
- In the last second, use Codex's trick: a brief focus pull onto **overscanned plates of the live title**, captured at those cameras. Swarm positions, Artie's pose, the office and the lighting should all match what the live title draws underneath.

## 6. Wire it in and rotate
- **New `dev/play-3d/openings.js`** holds a list: `[{id:'desk-codex', name:'4:59'}, {id:'floor40', name:'Floor 40'}]`. The video folder name is the id.
- **Rotation rules:**
  - The very first launch still plays `desk-codex`.
  - After that, at most one opening a day (the existing `midlife.3d.intro` day stamp), taking turns through the list and never the same one twice in a row. Remember the last one in `localStorage` (`midlife.3d.intro.last`).
- **URLs:**
  - `?intro=floor40` and `?intro=desk-codex` force one opening.
  - `?intro=1` plays the next in the rotation.
  - `?intro=0` skips.
  - `?diag=1` never plays an opening.
- **Extras:** "Watch intro" becomes one row per opening.
- **Allowed edits**, each small and marked with a `// Floor 40 rotation` comment:
  - the `reel` / day-stamp lines in `title-scene.js` `load()` and `open()`
  - the `replay` row in `title-menu.js`
  - `opening-film.js` only if you truly must. If so, add a per-film setting and keep desk-codex's values byte-identical.
- **Everything else stays as the desk film has it:**
  - muted, `playsinline`, autoplays on iPhone
  - any tap, click, key or controller button skips (PR 79's control map)
  - reduce motion shows the last-frame JPEG, then the title
  - the decoder is released on exit

## 7. Quality levels and budget
- **One film serves Phone and High.** The video picks portrait or landscape by screen shape. The live title underneath keeps following the quality level, as now.
- **Files:**
  - 1080 x 1920 portrait and 1920 x 1080 landscape, each framed on purpose (not one crop of the other)
  - 30 fps, H.264 MP4 plus VP9 WebM
  - **under 4.5 MB each**
- **No new WebGL cost.**
  - The film is a video layer. While it's opaque, the live scene keeps skipping redundant draws, as now.
  - After the handoff, title and run draw calls must be **unchanged from `main`** (measure both at 390 x 844 and 1440 x 900, Phone and High, and report the before/after).
  - Phone stays the shipping gate.
- No new runtime GLBs are needed. If you add any, they go in new files and get reported.

## 8. Two stages: stop after Stage 1
**Stage 1: animatic and hands check, then stop and push.**
- A low-res playblast of the whole take in both formats (MP4 plus a 12-frame strip each), with timing and camera final.
- A **hands and arms sheet**: about 8 full-size High stills of the tie fix, the breath check, the grip in the elevator, the step out and the sip, each from the shot camera **and** a second angle, so arm, grip and mug problems can't hide.
- Push, write the report, and end with "Stage 1 ready for Rami". Rami approves the motion before you spend the render time.

**Stage 2 (after Rami's OK): final render and wiring.**
- Final renders on the Mac (Cycles Metal is fine, like the desk film).
- Wire it up (section 6) and test at 390 x 844, 430 x 932, iPad both ways, 1440 x 900 and 2560 x 1080, with touch, keyboard and a controller, plus reduce motion. Check for no console errors.

## 9. Report back (append to `docs/handoffs/gemini-changes.md`, then push)
- Links to the four videos and two posters, with byte sizes.
- A 12-frame strip of each format, plus full-size stills: elevator close-up, eyes in the dark, lights halfway, the sip, and the last frame next to the live title at the same size.
- The hands and arms sheet (Stage 1, plus updated if anything changed).
- A rig summary (bones, finger joints, shape keys used), the triangle count of the set, and the render time.
- Draw calls before and after, from section 7.
- Anything you staged around, and any known intersections, **honestly listed**.

End Stage 2 with "ready for Rami". Don't merge.
