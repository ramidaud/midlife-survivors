# Antigravity brief: the real office rooms at 4:59 desk detail

Status: **DRAFT** (Dec 14), waiting on Rami's OK to send. Paste copy: `/mnt/project-files/briefs/antigravity-office-real-rooms-PASTE.md`.

Big job: build the real office in 3D, with every room from the 2D game, at the detail of the 4:59 desk. Your campus pass made it feel full and right-sized. Thank you. Rami's next notes:
- "What happened to the other rooms of the office, the server room, executive suite, etc."
- "We can get more detailed on the High setting, should feel more like that desk example across the board."
- "The graphics, signs etc. that Antigravity is producing are a little dull, I know it's capable of a lot more."
- The 3D office is "just a touch too bright."

**Why rooms are missing:** Claude's earlier brief pointed at the old layout, `src/data/office-layout.js` (38 x 26 m, 7 areas). The real 2D office is `src/data/start-area.js` (`START_AREA_LAYOUT`, `campus-age60-slice`), about **93 x 63 m** (80 px = 1 m). It has eight districts that open as Artie ages, plus a hidden Supply Closet.

First: `git fetch`, then make a new branch `gemini/office-real-rooms` from `origin/main`. Read CLAUDE.md, especially **Clean 3D rules**, **Quality levels**, **World rules** and the new **Blender Miniature Workshop** section, and the Workshop's own `GUIDE.md`. Then read the layout sources: `src/data/start-area.js` and `assets/stage/start-area/` (`layout.json` and the READMEs).

Stay in the art files of `dev/play-3d/`: `campus.js`, `office.js`, `office-layout.js` (or a new layout file), `tools/`, `models/`, `textures/`. **Don't edit the gameplay files** (`play.js`, `run.js`, `weapons.js`, `cards.js`, `fx.js`, `crowd.js`, `diag.js`, `artie.js`). If something there has to change, write it in your notes and Claude will do it. Commit after each part.

## Part A: the real floor plan
- Rebuild the campus from `START_AREA_LAYOUT`: the district polygons, walls, structures, placements, labels and floor decor, converted at 80 px = 1 m.
- The districts: **Lobby and Reception, The Bullpen, The Parking Lot, Break Room and Water Cooler, Server Room, Conference Rooms, Executive Wing, Wellness Corner**, plus the hidden **Supply Closet**.
- **Gates:** each gate in `gates` becomes a real closed door with its sign (`PARKING LOT` and so on), at its age: 45 Break Room and Parking, 50 Server Room and Conference, 55 Executive Wing, 60 Wellness. Closed doors block. Export a small list (gate id, age, position, the districts it joins) and a function to open a door with a short open animation. Claude will wire it to the age clock. Add `?gates=open` so Rami can walk everywhere now.
- Start Artie at the layout's spawn in the Lobby. Keep the World rules: gaps of at least 1.2 m, main lanes about 2.8 m, two ways out of every room, and the 1.75 m Artie and 1.2x furniture from your last pass.
- Make each room clearly itself: racks, cable trays and blinking LEDs in the Server Room; wood, leather, a credenza with butterscotch candies and a corner office view in the Executive Wing; glass walls and a projector screen in Conference; cars, painted lines and a ticket booth in Parking.

## Part B: High looks like the 4:59 desk everywhere
- Rami wants High "more like that desk example across the board." Use the **Blender Miniature Workshop** for every new or upgraded prop. The full 4:59 desk is the quality bar: chunky silhouettes, small bevels, tactile details, and a tiny story in each prop (someone was just here).
- High gets the bevels, small objects and personality. Phone stays under 2,000 triangles per ordinary prop, with the same footprints as High. Review each prop beside the full desk and at real phone size, as the Workshop does.

## Part C: bold, rich signs and graphics
- Rami says the signs and graphics are "a little dull" and knows you can do more. Push them much further: bold shapes, strong contrast, clear jokes you can read at a glance, layered detail on High.
- Use the best of **Nano Banana 3**: layered and transparent PNGs, and 8K upscales for signs, posters, decals, window views and the Server Room's screens. High gets full detail. Phone gets downscaled versions inside its budget.
- Devlog palette, neutral white balance (no sepia or golden haze), coffee orange only on Artie and his weapons. Signs are readable at Close on a 440-px-wide phone.

## Part D: a touch less bright
- Bring the whole office down a little: about 10% less exposure or sun, keeping the Soft shading and the two-tone light. Add `?light=old` so Rami can compare with the current look.

## Part E: budget and checks
- Phone stays inside **about 30 draw calls for the room before characters**, wherever Artie stands. Chunk by room so off-screen rooms aren't drawn.
- The map is much bigger, so measure the crowd: JS ms per frame in the `?meter=1` readout at 300 Bills, before and after. If the route map gets slow on the bigger floor, say so in your notes and don't change `crowd.js`.
- Run `tools/check-routes.cjs` and make sure `?diag=1&spot=busy` still works (pick a new busy spot if needed, and tell Claude which).

## When you're done
Commit each part on `gemini/office-real-rooms` and push it. Log it in `docs/handoffs/gemini-changes.md` with:
- a top-down map with the eight districts and the gates
- each room at Close on a phone size, Phone and High
- a High prop sheet beside the 4:59 desk, and the new signs at full size
- the budget note: draw calls, triangles, JS ms at 300 Bills, folder size

End with "ready for Rami". Don't merge; Claude reviews and merges with Rami's OK.
