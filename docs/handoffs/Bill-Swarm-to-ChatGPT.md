# Handoff: Swarm Bill (a lightweight crowd version of Bill v07)

**From:** Claude · **To:** ChatGPT (via Rami) · **Date:** 13 December 2026

**State:** `[specified]`. Nothing built yet. Bill v07 stays exactly as it is.

## Why
Bill v07 (SHA256 `c33f7522…905f`) is the approved close-up Bill. In the route 1 swarm test (midlifesurvivors.com/dev/stress-3d/?route=1, Characters: Real, animated) it ran on Rami's Mac Studio (Apple M1 Ultra) at:

| Bills | Average | Draw calls |
|---|---|---|
| 16 | 100 fps | 464 |
| 50 | 34 fps | 1,344 |
| 150 | 17 fps | 3,944 |
| 300 | 10 fps | 7,850 |

Each v07 Bill is 24 meshes (about 27 draw calls with the shadow pass), 19,652 triangles, 7 materials, 12 facial channels and a 17-bone skin. That's right for a close-up character and far too much for a crowd: the game needs up to 300 Bills on screen at 60 fps on an iPhone. For comparison, the blockout swarm held 60 fps at 300 on Rami's iPhone with 13 draw calls for the whole scene.

The game will keep **two Bills**: v07 for close-ups (menus, cutscenes, boss intros, the devlog) and a new **Swarm Bill** for gameplay. The swarm version is drawn with GPU instancing, one draw call for every Bill on screen, and its waddle is done in the game's vertex shader, so it needs no skeleton.

## Targets (hard limits in bold)
- **One mesh, one primitive, one material.** Everything merged: body, folded corner, face, cheeks, invoice marks, limbs, fists, feet.
- **No skeleton, no skin, no morph targets, no animation clips.**
- **About 800 to 1,000 triangles. Never over 1,500.**
- Colour by **vertex colours** (preferred) or a single texture of **256 x 256 or less**. Palette only: cream #F2D7A1, paper white #FFF0CF, sage #83A89A, coffee orange #EF9347, russet #874C3B, navy #171C35.
- Face, brows, cheeks and invoice marks become flat geometry or colour on the front surface (no eyelids, no mouth cavity, no teeth geometry). Default expression: v07's grumpy/annoyed face.
- **Same size, origin and axes as v07:** 0.45 m tall, origin at the centre between the feet on the ground, +Y up, facing +Z.
- Limbs posed in a neutral mid-stride stance with a little space between the legs, so a shader sway reads as walking.
- **GLB file under 150 KB.**

## Identity locks (must match v07 at gameplay size)
The folded top-right corner (front view), sage invoice lines and total box, angry navy brows, coffee-orange cheeks, stubby cream limbs with fists and rounded feet. At 36 and 64 px tall it should be hard to tell Swarm Bill from v07.

## Optional, if cheap
- Two more face variants as separate GLBs with identical geometry and only colours changed: **furious** (for the attack lunge) and **hurt** (for hits). Same triangle and file limits.
- A tiny "squash" companion is not needed: the game squashes in the shader.

## Deliverables
| File | What |
|---|---|
| `Bill-Swarm.glb` | the swarm model |
| `Bill-Swarm-furious.glb`, `Bill-Swarm-hurt.glb` | optional face variants |
| `Bill-Swarm.blend` | editable source |
| `Bill-Swarm-Compare.png` | v07 and Swarm Bill side by side at 36 px, 64 px and 256 px tall, front and three-quarter, same camera |
| `chatgpt-bill-swarm.md` | short note: triangle count, vertex count, materials, file size, how it was made, what was tested |

Hand the GLBs and PNG to Rami for `studio/3d/` and the note for `docs/handoffs/`. Claude places the GLB in the swarm test and profiles it on Rami's iPhone.

## Checks before handing over
- Reopen the exported GLB in three.js r128's GLTFLoader and report: number of meshes (must be 1), primitives (1), materials (1), triangles, file size.
- Confirm there is no skin, morph target or animation in the file.
- Make the comparison picture from the exported GLB, not the Blender viewport.
- Don't change Bill v07 or its release files.
