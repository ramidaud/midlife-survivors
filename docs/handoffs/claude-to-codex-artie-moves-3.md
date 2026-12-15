# Claude to Codex: Artie show-off moves (job 3 of 3)

Paste copy: `/mnt/project-files/briefs/codex-artie-showoffs-PASTE.md`. Rami said go on Dec 15.


This is job 3 of 3 from `docs/plans/artie-moves.md`. Job 2 (Idle-Watch, Idle-Sip, Level-up-Pump, Level-up-Toast) is approved and live in the game. Thank you, it reads really well. This job adds **show-off moves**: short, silly victory beats that Artie does when he's on fire.

**When they play (Rami approved this Dec 15, and Claude wires it into the game, not you):** the player has stood still for 3 s, hasn't been hit for 6 s, and has made 5 or more kills in those 6 s. There are at least 10 s between show-offs. Moving or getting hit cuts the move off, and the game never plays the same move twice in a row.

1. Run `git fetch`, then create `codex/artie-moves-3` from `origin/main`. Read `CLAUDE.md`, `AGENTS.md`, `docs/plans/artie-moves.md`, `docs/handoffs/claude-to-codex-game-artie.md`, and your job 1 and job 2 entries in `docs/handoffs/codex-changes.md`.
2. **Tone (Rami, Dec 15):** animated whimsy with mild adult humor. Artie is a tired, likable guy in his 40s, not a cartoon mascot, and the design should feel a bit more grown up. He's showing off a little, a little self-aware, and a little proud of himself. No mugging at the camera and no rubbery squash.
3. Add four clips to `artie-game.glb`, named exactly as below. Each one is **2 to 3 s** long:
   - **Show-Flex:** he sets his feet, does a modest one-arm bicep flex with the free arm, and checks it like "still got it." A small nod, then back to idle.
   - **Show-Aim:** he levels the mug like a sidearm at an imaginary Bill and gives a squint and a tiny "pew" recoil from the wrist. The rim stays level the whole time.
   - **Show-Blow:** he raises the mug and blows the steam off the rim like a smoking barrel, then lowers it with a small smug look. The rim may tip slightly toward his mouth, but nothing spills.
   - **Show-Shuffle:** a brief, stiff dad-dance two-step with a little shoulder shimmy. He's slightly embarrassed and stops abruptly.

   All four start and end on the existing Idle pose, so the game can cut in and out without a pop. Use the approved face shape keys where they help (a squint on Aim, a smug smile on Blow, a sheepish smile on Shuffle) without adding geometry. The existing clips stay unchanged.
4. **Trouble list (Rami's top concerns: check every clip against it before you report):**
   - **Arms:** no elbow or forearm passes through the ribcage, belly or head. The flex arm and the mug arm never cross through each other. The shoulders keep their volume, with no collapsing or candy-wrapper twist at the shoulder or wrist.
   - **Grip:** the fingers stay wrapped on the handle every frame, with no gap and no sliding along it. The free hand makes a real fist on the Flex and doesn't turn into a mitten.
   - **Mug:** the mug stays on **MugSocket** every frame and never drifts off the hand. The rim stays level except for the small, intentional tilt in Show-Blow. No visible spill, and the mug never clips into his body or face.
   - **Rigging:** no rubbery joints, no knee pops or foot sliding on Shuffle (the feet plant), and no jitter at the start and end loop points. Keep it as solid as v07's walk.

   Include one close-up screenshot per clip at its hardest frame (Flex peak, Aim recoil, Blow at mouth, Shuffle mid-step) so Rami can check the list himself.
5. The same hard rule applies as before: bake from v07 where it has something close. Otherwise animate on the v07 working copy in Blender, then bake.
6. Budget: 20 bones or fewer, under 5,000 triangles, and under 1 MB. Bake the wrist path into all four clips and add their names to the `baked` list in `dev/stress-3d/ArtieCarry.js` (Claude copies it to play-3d). Keep your wrist path there and only level the rim, as with the job 2 clips.
7. Phone and High share one `artie-game.glb`. Update every model copy (`dev/stress-3d/models/` and `dev/title-3d/models/`; `dev/characters/` reads the stress copy), but **not the model in `dev/play-3d/`**. Claude wires the game.
8. Add **Show-Flex**, **Show-Aim**, **Show-Blow** and **Show-Shuffle** buttons to `dev/stress-3d/artie.html`, next to the others and beside v07 idling. Also add a **"Shuffle show-offs"** button that loops through Idle, a random show-off, Idle, another one and so on, never the same show-off twice in a row, with the crossfade the game will use (0.15 s). Add the four moves to the motion list in `dev/characters/cast.js` too.
9. Checks: run headless at 390 x 844 and 1366 x 768 with no console errors, and draw calls and JS ms unchanged. Report file size, triangles, bones and checksums, plus screenshots of each move at the game camera and close up (including the trouble-list frames from step 4).
10. Push `codex/artie-moves-3`, add your entry to `docs/handoffs/codex-changes.md` ending with **ready for Rami**, and stop. Don't merge.
