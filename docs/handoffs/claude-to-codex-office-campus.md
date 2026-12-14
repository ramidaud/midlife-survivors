# Brief for Codex: the full 3D office campus (step 2 of moving the game to 3D)

**Status: approved by Rami (Dec 14), walled campus.** Codex can start. Plan: `docs/plans/whole-game-3d.md`.

## Goal
Grow the step 1 office (one 20 x 14 m room) into the **whole office level at the 2D game's scale**, with the same detail and quality as the full 4:59 desk. Gameplay stays exactly as Rami approved it in step 1. Rami walks the full campus on his iPhone and it feels like the real level.

## Where
- Same page, `dev/play-3d/`, on a new branch `codex/office-campus` from `main`. Still self-contained in its folder.
- Don't touch the 2D game, other dev pages or `main`.

## Scale: copy the 2D campus
- The layout is `src/data/office-layout.js` ("Corporate Campus", 3072 x 2048 px). Copy it into `dev/play-3d/` as data and convert with **80 px = 1 m**: about **38 x 26 m**, with 2.8 m main routes (224 px) and 2.4 m side halls.
- Seven areas, each with its own landmark, joke and desks from that file: **Central Atrium, Accounts Payable, The Quiet Zone, The Breakroom, Wellness Corner, Records Annex, Meeting Wing.** Use their names, desk spots and landmarks.
- Walls around the outside, with windows and the city skyline you already have. Every area has two ways out (world rules in `CLAUDE.md`). Gaps are 1.2 m or wider wherever Artie is meant to pass.
- One campus with walls for now. The 2D floor repeats forever; whether 3D repeats too is a later decision.

## Detail and quality
- **The reference is ChatGPT's full 4:59 desk** (`models/desk-459.glb`). Every new prop matches its chunkiness, colors, outlines and amount of small detail. Compare each one side by side with that desk at Close before you move on.
- Reuse `office-props.glb` and both desks. New props per area (model them in Blender in the same style): water cooler, fridge and pizza boxes (Breakroom), the emotional-support fern and yoga mats (Wellness), tall shelves and archive boxes (Records Annex), a long table, chairs and a screen (Meeting Wing), the loud printer (Quiet Zone), the welcome mat and big plant (Atrium).
- Follow the Clean 3D rules and the world rules: walls are tall with full outlines, breakables are hero-height with a cream top, walk-through things sit flat with no outline or shadow.
- **Phone and High:** High gets full-detail models. Phone gets lighter copies that keep the silhouette and colors. Same layout and collisions in both.

## Keep it fast on a phone
- Build the campus in chunks (one per area or so) so anything off screen isn't drawn. The budget is per screen: on Phone, about 30 draw calls for the room before characters, wherever Artie stands.
- The sun's shadow follows Artie and keeps its 2048 map, so shadows stay sharp across the bigger floor.
- Bills keep spawning just off screen around Artie and use the shared route map across the whole campus.

## Gameplay
Unchanged from step 1: movement, camera distance, Coffee Splash, the 200 ms payoff, XP and the three cards. The age clock and waves come in the next step.

## Done when
- Laptop and phone sizes: no console errors.
- **Hitch test (noise-aware gate, Rami's pick Dec 14):** run `?diag=1` on Rami's iPhone with Artie standing in the **busiest view on the campus** (add a `spot` setting for it). It passes at 60 fps when the Normal rows have no more slow frames (over 25 ms) than the phone's own noise in the same run.
- Rami walks the whole campus and says it feels like the office level.

## Hand back
Commit and push `codex/office-campus`. Log it in `docs/handoffs/codex-changes.md` with a top-down map screenshot, a side-by-side of a new prop next to the 4:59 desk, draw calls and triangles in the busiest view at 16, 150 and 300 Bills on Phone and High, and folder size. End with "ready for Rami". Don't merge.
