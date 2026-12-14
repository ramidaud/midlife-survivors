# Brief for Antigravity: build the office sample room (3D dev page)

**Date:** 14 December 2026 · **From:** Claude · **To:** Antigravity · **Status:** DRAFT for Rami's review. Don't start until he says go.
**Branch:** `gemini/office-sample` · **Log:** a tagged entry in `docs/PROGRESS_LOG.md` · **No merging.** Read `CLAUDE.md` ("Clean 3D rules", "3D engine", "World rules", "Dev pages") and `AGENTS.md` first.

## Goal
One office room in real 3D, as polished as Artie v07, in the **Clean 3D look exactly as CLAUDE.md describes it** (Rami's call, Dec 14). It's a dev page, not the game: `dev/office-sample/`, self-contained, `noindex`, listed in `dev/index.html`. The game (`index.html`, `src/`) doesn't change.

## What the paintings decide, and what they don't
ChatGPT's "Office at 4:59" paintings (on Rami's Mac in `studio/3d/office-concepts/`, use the v3 wide, close and swarm images) set the **layout, props and humor**. They do **not** set the shading: their soft clay look and tilt-shift blur were tested on Rami's iPhone and glitched (see `dev/look-diorama/`), so we're not copying them.

From the paintings, keep:
- **Windows along the far-left wall** (blinds, a small city outside), and a **solid far-right wall** (teal wainscot, cream plaster) with **two doorways into a corridor** behind it, so the room has a loop and two ways out.
- **Three landmarks** with big, readable silhouettes: the **jammed copier** with its zigzag paper spill (front right), the **mail sorter** with cubbies and the big envelope (left, by the windows), the **water cooler** with a spare jug (between the doors).
- **The 4:59 desk** at the front left: wilted plant, digital clock reading 4:59, the "DO NOT TOUCH MY MUG" sign, green CRT, sage lamp, burgundy chair.
- Oak desks with sage drawer pedestals, teal dividers, burgundy chairs, navy binders, archive boxes, sticky notes. Orange belongs only to Artie's mug.

Change from the paintings:
- **Fewer desk islands, wider lanes.** The paintings' aisles are about one desk wide. 300 Bills need main lanes of about 3 m and no gap under 1.2 m.
- **Room about 20 by 14 m**, the camera from `dev/stress-3d/?route=1` (orthographic, iso corner).

## Build
- **three.js r128** with the Clean 3D look from `?route=1`: three hard toon steps, navy outlines, warm light from above and a cool floor bounce, one sun with a 2048 shadow map. Reuse that page's setup rather than inventing a new one.
- **Models as GLB**, made in Blender (scripted is fine) as a modular kit. Code boxes are only for placeholders.
- **The desk:** ChatGPT's 4:59 workstation (`studio/3d/office-concepts/desk-ref/`) is the reference, but it's 28,000 triangles. Make a game version of **about 3,000 to 5,000 triangles** that keeps its silhouette, then reuse it for every desk.
- **World rules visible in 3D:** walls are tall with dark outlines and heavy shadows; breakables are hero height or lower with a cream highlight on top; walk-through things are flat, with no outline and no shadow.
- **Swarm Bill and Artie walk the room** (gameplay Artie when Codex delivers him, v07 until then).

## Budget (the room alone, so 300 Swarm Bills still run at 60 fps on Rami's iPhone)
| | Limit |
|---|---|
| Draw calls for the room | 30 or fewer (merge by material) |
| Triangles for the room | 150,000 or fewer |
| Materials | 12 or fewer |
| Download (models + textures) | 5 MB or less |
| Shadows | one sun, 2048 map, no striping |

## Steadiness check (new, from the Dec 14 test)
Rami saw flicker, stutter and blocky smears on the floor in the diorama test, and they didn't fully go away even in a Clean 3D variant. We haven't found the cause yet. So before anything else counts as done:
- Rami opens the page on his iPhone, next to `dev/stress-3d/?route=1`, and walks around. **No flicker, shimmer or smears** that the route 1 page doesn't also show.
- If you see them, try these one at a time and log which one fixed it: turn off shadows for moving characters (use a soft blob under each one), draw the furniture's shadows once instead of every frame, and swap the desk for a plain box.

## Done when
1. The page runs with 300 Swarm Bills and a Run test button reporting fps and draw calls (like `dev/stress-3d/`).
2. It passes the steadiness check on Rami's iPhone.
3. A side-by-side of the room and ChatGPT's v3 wide painting at the same camera angle. **Rami judges it.**
4. A log entry with triangle count, draw calls, file sizes, and what you'd change next.
