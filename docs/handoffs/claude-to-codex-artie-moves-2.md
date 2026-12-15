# Codex prompt: gameplay Artie, idle and level-up variety (job 2 of 3)

**Paste this into Codex.** It's on its own branch, so it won't collide with the office jobs.

---

Job 2 of 3 from `docs/plans/artie-moves.md`. Job 1 (Jog, Sprint, Surprised) is approved and live, thank you. This job gives Artie **more than one idle and more than one level-up**, so standing still and leveling up stop feeling like a loop.

1. `git fetch`, then create `codex/artie-moves-2` from `origin/main`. Read `CLAUDE.md`, `AGENTS.md`, `docs/plans/artie-moves.md`, `docs/handoffs/claude-to-codex-game-artie.md` and your job 1 entry in `docs/handoffs/codex-changes.md`.
2. **Tone (Rami, Dec 15):** animated whimsy with mild adult humor. Artie is a tired, likable guy in his 40s, not a cartoon mascot. The jokes come from small, recognizable midlife beats, timed well. No mugging at the camera, no rubbery squash.
3. Add four clips to `artie-game.glb`, named exactly:
   - **Idle-Watch** (about 3 s): he glances at his wrist watch, does a small "how is it only 4:59" double take and settles back.
   - **Idle-Sip** (about 3 s): he lifts the mug, takes a long sip, and lets out a sigh with his shoulders dropping. This is the only clip where the rim tilts toward his mouth; no spill.
   - **Level-up-Pump** (same length as Level-up, within 0.1 s): a small, slightly embarrassed fist pump with the free hand, then a glance around to check that nobody saw.
   - **Level-up-Toast** (same length as Level-up, within 0.1 s): he raises the mug to an invisible colleague, nods, and takes a tiny satisfied sip.
   The existing **Idle** and **Level-up** stay unchanged. All four new clips start and end on the existing Idle pose, so the game can switch between idles at the loop point without a pop. Use the approved face shape keys where they help (a sleepy blink on Watch, a content smile on Toast), without adding geometry.
4. Same hard rule as before: bake from v07 where it has something close. Otherwise animate on the v07 working copy in Blender, then bake. It has to feel as solid as v07's walk, with no floaty or rubbery joints.
5. Budget: 20 bones or fewer, under 5,000 triangles, under 1 MB. The mug stays on **MugSocket**. Bake the wrist path into all four clips and add their names to the list `ArtieCarry.js` leaves alone (as with Level-up and Jog: keep your wrist path, only level the rim, except during the Idle-Sip sip).
6. Phone and High share one `artie-game.glb`. Update every copy (`dev/stress-3d/models/`, `dev/title-3d/models/` and `dev/characters/`, which reads the stress copy), but **not `dev/play-3d/`**. Claude wires the game.
7. Add **Idle-Watch**, **Idle-Sip**, **Level-up-Pump** and **Level-up-Toast** buttons to `dev/stress-3d/artie.html`, next to the others, side by side with v07 idling. Add a **"Shuffle idles"** button that plays Idle, Idle-Watch and Idle-Sip in a random order with the same crossfade the game will use, so Rami can judge the switches. Add the four moves to the motion list in `dev/characters/cast.js` as well.
8. Checks: headless at 390 x 844 and 1366 x 768, no console errors, draw calls and JS ms unchanged. Report file size, triangles, bones and checksums, plus screenshots of each move at the game camera and close up.
9. Push `codex/artie-moves-2`, add your entry to `docs/handoffs/codex-changes.md` ending with **ready for Rami**, and stop. No merging.
