# Brief for Antigravity: build the office sample room (3D dev page)

**Date:** 14 December 2026 · **From:** Claude · **To:** Antigravity · **Status:** DRAFT. Waits for ChatGPT's look sheets and Rami's go.
**Branch:** `gemini/office-sample` · **Log:** a tagged entry in `docs/PROGRESS_LOG.md` · **No merging.** Read `CLAUDE.md` ("Clean 3D rules", "3D engine", "World rules", "Dev pages") and `AGENTS.md` first.

## Goal
One office room, built in real 3D to the look ChatGPT set (`claude-to-chatgpt-office-sample-look.md` and the sheets Rami picked), as polished as Artie v07. It's a dev page, not the game: `dev/office-sample/`, self-contained, `noindex`, listed in `dev/index.html`. The game (`index.html`, `src/`) doesn't change.

## Build
- **three.js r128** (same as `dev/stress-3d/`), same camera and Clean 3D look as `?route=1`. Reuse its toon shading, outlines and light setup rather than inventing new ones.
- **Models as GLB**, made in Blender (scripted is fine) as a modular kit. Code boxes only as placeholders.
- **World rules visible in 3D:** walls are tall with dark outlines and heavy shadows; breakables are hero height or lower with a cream top highlight; walk-through things are flat with no outline or shadow.
- Layout as in the look brief: about 20 by 14 m, two ways out, main routes about 3 m, no gap under 1.2 m.
- Swarm Bill and Artie (gameplay Artie when Codex delivers it, boxes until then) walk the room.

## Budget (the room alone, so 300 Swarm Bills still hit 60 fps on Rami's iPhone)
| | Limit |
|---|---|
| Draw calls for the room | 30 or fewer (merge by material) |
| Triangles for the room | 150,000 or fewer |
| Materials | 12 or fewer |
| Download (models + textures) | 5 MB or less |
| Shadows | one sun, 2048 map, no striping |

## Done when
1. The page runs with 300 Swarm Bills and a Run test button reporting fps and draw calls (like `dev/stress-3d/`).
2. A side-by-side of the room against ChatGPT's picked concept painting at the same camera angle. **Rami judges it.**
3. Log entry with triangle count, draw calls, file sizes, and what you'd change next.
