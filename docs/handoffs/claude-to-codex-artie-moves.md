# Codex prompt: gameplay Artie, Jog and Sprint (job 1 of 3)

**Paste this into Codex when you say go.** It runs on its own branch, so it doesn't collide with the office round 2 or title cut-scene jobs.

---

New job for gameplay Artie: a **Jog** and a **Sprint**, plus a **Surprised** face. This is job 1 of 3 from `docs/plans/artie-moves.md`. Jobs 2 (idle and level-up variety) and 3 (show-offs) wait until Rami approves this one.

1. Run `git pull` on `main`, then create the branch `codex/artie-moves`. Read `CLAUDE.md`, `AGENTS.md`, `docs/plans/artie-moves.md`, `docs/handoffs/claude-to-codex-game-artie.md` and your own last Artie entries in `docs/handoffs/codex-changes.md`.
2. Add two loops to `artie-game.glb`, named exactly **Jog** and **Sprint**.
   - **Jog:** Artie breaks into a light, happy jog after walking a while without getting hit. Shorter, bouncier stride than Walking, a little forward lean, free arm pumping. The **mug arm reaches further forward** than in Walking, rim level, so it reads as "coffee first". Loop length should let the game blend Walking into Jog with a 0.2 s crossfade without foot sliding (match foot contacts to Walking's phase).
   - **Sprint:** the energy drink. A full, slightly out-of-control run: big strides, body leaning in, mug held straight out in front like he's following it. Funny, not athletic.
3. Add a **Surprised** face to the face shape keys you made for the approved faces: eyebrows up, eyes wide, small "O" mouth. Sprint plays with Surprised on. Keep it a shape key the game can switch on and off with no extra draw calls.
4. Same hard rule as walk and idle: if v07 already has a run or jog action, bake it across. If not, animate it in Blender on the v07 working copy first, then bake. It must feel as solid as v07's walk, with no floaty or rubbery joints.
5. Keep the budget: 20 bones or fewer, under 5,000 triangles, under 1 MB. The mug stays on **MugSocket**. The game's Carry layer (`dev/play-3d/ArtieCarry.js`) re-aims the mug arm on Walking and Idle. For Jog and Sprint, bake the arm reach into the clip and add both names to the list Carry leaves alone (the way it treats Level-up: keep your wrist path, only level the rim). Tell me in the log if that's the wrong call.
6. **Phone and High:** export the same clip names to every Artie version that exists. If there is only `artie-game.glb` today, say so.
7. Add **Jog**, **Sprint** and a **Surprised** toggle to `dev/stress-3d/artie.html`, next to Walk, Idle, Hurt and Level-up, still side by side with v07 (show v07 walking where it has no match). Include a "Walk to Jog" button that crossfades the way the game will, so Rami can judge the switch.
8. Checks: headless at 390 x 844 and 1366 x 768, no console errors, draw calls and JS ms unchanged from Walking. Report file size, triangles, bones and checksums. Screenshots of each move at the game camera and close up.
9. Push `codex/artie-moves`, add your entry to `docs/handoffs/codex-changes.md` ending with **ready for Rami**, and stop. **Don't touch `dev/play-3d/`**: Claude wires the jog trigger and sprint into the game after Rami approves. No merging.
