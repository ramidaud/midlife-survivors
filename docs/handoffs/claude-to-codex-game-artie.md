# Brief for Codex: gameplay Artie (light, for the 3D game)

**Date:** 14 December 2026 · **From:** Claude · **To:** Codex · **Approved by Rami:** yes (Dec 14), with one hard rule on animation below.
**Branch:** `codex/game-artie` · **Log:** `docs/handoffs/codex-changes.md` · **No merging.** Read `CLAUDE.md` ("Clean 3D rules", "3D engine") and `AGENTS.md` first.

## Why
Full Artie v07 (`studio/3d/Artie-Bill-Production-Kit/`) is 23 meshes, 51,079 triangles and 15 MB. That's fine for close-ups but too heavy for gameplay on a phone. Swarm Bill proved the light approach works (one piece, 60 fps with 300 Bills on Rami's iPhone). Artie is one character, so he can be heavier than Bill, but he still has to be light.

## Hard rule: the animation stays as good as v07 (Rami, Dec 14)
Rami: "it looks so good right now." The gameplay Artie must move like v07 does today.
- **Don't reanimate from scratch.** Retarget or bake v07's existing walk and idle onto the light rig.
- Keep v07's timing, weight shift, arm swing and head bob. Simplifying bones must not flatten the motion.
- **Pass test:** a side-by-side video (or dev page) of v07 and gameplay Artie walking and idling, at the game camera and close up. **Rami judges it.** The job only counts as passing when he says the motion holds up.

## Targets
| | Close-up Artie (v07) | Gameplay Artie (new) |
|---|---|---|
| Pieces | 23 | 1 body + the mug |
| Triangles | 51,079 | about 3,000 to 5,000 |
| File size | 15 MB | under 1 MB |
| Rig | full | light, about 15 to 20 bones |
| Moves (first job) | full set | walk, idle |
| Used for | menus, cutscenes, devlog | the game |

- **Mug is a separate piece** on a hand socket, so it can swap and glow with weapon upgrades.
- **Same face and silhouette as v07** from the game's iso camera.
- **Clean 3D look:** must read well with three-step toon shading and outlines (`dev/stress-3d/?route=1`, Look: Clean 3D).
- Colors stay with v07's textures; coffee orange stays with the mug.
- v07 stays untouched as the close-up model.

## First job only
1. Model, light rig, and walk + idle retargeted from v07.
2. Drop him into the route 1 swarm test with 300 Swarm Bills. Report fps and draw calls (Mac and iPhone numbers come from Rami).
3. The side-by-side animation check above, for Rami.

Hurt and level-up moves wait until this passes. Report file size, triangle count, bone count and checksums in your log entry.
