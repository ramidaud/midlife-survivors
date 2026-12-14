# Antigravity brief: office campus fullness and scale pass

Status: **DRAFT** (Dec 14). Scale fix decided by Rami: both (Artie 1.75 m, furniture 1.2x, camera in ~10%). Waiting on his OK to send. Paste copy: `/mnt/project-files/briefs/antigravity-office-campus-pass-PASTE.md`.

Big job: make the 3D office campus feel as full and right-sized as the office sample room you finished. Codex built the campus layout (seven walled areas, 38 x 26 m). Rami likes the layout but says it feels empty and "there's no way he could fit in those chairs." You did the sample room's dressing, so this pass is yours.

First: `git fetch`, then make a new branch `gemini/office-campus-pass` from `origin/main`. Re-read CLAUDE.md (Clean 3D rules, Quality levels, World rules), `docs/handoffs/claude-to-codex-office-campus.md` (the campus brief), and your own `dev/office-sample/` (the bar for stickers and clutter). Open both pages side by side:
- the campus: `dev/play-3d/` (try `?spot=busy`, the Records Annex)
- the sample room: `dev/office-sample/`

Where things live in `dev/play-3d/`:
- `campus.js` places props per area; `office.js` builds the room, desks and Phone decals; `tools/campus.py` makes `models/campus-high.glb` and `campus-phone.glb`.
- `play.js` is the game. Touch it only for Part A (Artie's size and the camera) and Part D (the banner). Don't change movement, Bills, coffee, payoffs or the diagnostic.

Work in five parts (A to E). **Commit after each part** with its own message, so if the iPhone shows a problem we can find which part caused it.

## Part A: fix the scale (do this first)
Measured by Claude (see `/mnt/project-files/review/office-campus/scale-compare.png`, right panel is the target):
- **Artie loads 10% too tall.** `play-3d` uses `artie-game.glb` unscaled, so he is 1.92 m. The game rule and your sample room use **1.75 m** (`body.hero`). Scale him to 1.75 m the same way the sample room does (measure his box, set the scale).
- **Then bring the camera in about 10%** so Artie stays the same size on screen as now. Rami approved that camera distance; it should look unchanged around Artie.
- **Furniture gets "game scale": 1.2x.** The 4:59 desks and chairs are true real-world size (seat 0.45 m, desktop 0.75 m), which reads small next to Artie's chunky cartoon build. Scale desks, chairs, meeting table and chairs, and other sit-at furniture by 1.2. Leave walls, doors and tall wall pieces alone unless they look wrong next to the bigger desks.
- **Re-space the desk rows.** 1.2x desks no longer fit the 2 m desk pitch or the 1.22 m gaps between rows. Spread the banks so every gap Artie should pass stays **at least 1.2 m**, main lanes stay **about 3 m**, and every area keeps **two ways out**. Update the collision boxes to match, and run `tools/check-routes.cjs` after.
- Bills keep their size rule (Bill = 1.75 x 36/64 m), so they shrink with Artie automatically. Check they still read at Close on a phone.

## Part B: stickers like the sample room
- The campus has almost none of the sample room's stickers. Bring them over: the **4:59 wall clock** (hero sticker, readable in the wide view), mug signs, sticky notes, desk clocks, family photos, "please clean the microwave," wayfinding signs for each area.
- Same rules as before: readable at Close on a 440-px-wide phone, one sticker sheet, one material, lifted with polygon offset, neutral white balance (no sepia or golden haze).
- Each area gets a few jokes that match its name (the area list and jokes are in `dev/play-3d/office-layout.js`).

## Part C: clutter and fullness
- Match the sample room's density. Set a target number of objects per screen for each area, write it in your budget note, and compare each area side by side with the sample room.
- Bring over the sample room's clutter: archive boxes by walls, cable bundles under desks, paper piles, a dead plant, a coat rack by a door, a messy break counter (coffee maker, a tower of mugs), one or two empty desks with personality.
- **World rules:** taller than Artie blocks, with outline and shadow. Artie's height or shorter and breakable gets a cream highlight on top. Flat things (cables, papers, rugs) get no outline and no shadow.
- Reuse kit pieces with merged geometry, chunk by area as Codex did, so off-screen areas aren't drawn.

## Part D: nothing hides Artie, and the banner moves down
- **Tall things in front of Artie must not hide him.** In the Records Annex, the 2.2 m shelves cover him. When a tall piece sits between the camera and Artie, fade it (dither to about 30%) or drop its top half, and bring it back when he moves away. Same for any new tall clutter. A Bill hidden behind a shelf is fine; Artie never is.
- **Area banner to the bottom.** The department name and joke now pop up at the top (`#area`). Per the design system, story goes in the **ticker at the bottom**, one line, and the top stays clear under the HUD. Use the design tokens in `ms-tokens.css` (no new colors or sizes). Keep it off the floor around Artie.

## Part E: Phone stays inside budget
- Phone and High keep the same layout, collisions and gameplay; only looks differ. High may use heavier props and more stickers. Phone stays inside **about 30 draw calls for the room before characters**, wherever Artie stands.
- Report draw calls and triangles in the busiest view at 16, 150 and 300 Bills, on Phone and High, before and after.
- Rami's iPhone gate: he runs `dev/play-3d/?diag=1&spot=busy`. It passes at 60 fps when the Normal rows have no more slow frames (over 25 ms) than the Empty screen and lighter rows in the same run. Don't change the diagnostic.

## When you're done
Commit each part on `gemini/office-campus-pass`. Log it in `docs/handoffs/gemini-changes.md` with:
- the scale side by side (Artie next to a desk and chair, before and after)
- each area before and after, at Close on a phone size
- a top-down map with the new desk spacing
- the budget note (objects per screen, draw calls, triangles, folder size)

End with "ready for Rami". Don't merge; Claude reviews and merges with Rami's OK.
