# Look test notes (stage 2 of the art and design pass, Dec 12 2026)

Test page: `look-test.html` + `src/look-test.js`. Renders: `tools/look-test/blockout.py`.
Nothing in the game changed. index.html, src/main.js, src/view3d.js and ENABLE_3D_VIEWS are untouched.

## The room
- Accounts Payable from `src/data/office-layout.js`: 640 x 448, six desks, the copier, the cabinet, the plant, doorways east and west (where the y = -448 lane and the x = -1152 lane meet the room).
- Two small moves, both forced by the new walls:
  - The cabinet sits 35 px outside the room's west edge in the layout. It now stands against the inside of the west wall (x -1040 to -1003).
  - The copier's footprint ran 10 px into the north wall. Its back edge now stops at the wall.
- The layout has one filing cabinet near this room, not several.
- A (today) is captured from the office art test's renderer: the same desk, printer, cabinet and plant art and the same footprints the game uses. Two desks ask for `y2009` art that the art test doesn't load, so they show the tidy desk, which is also the game's own fallback.
- Today's live office is the start-area campus (`src/data/start-area.js`), not this layout. Its walls already show a front face with height, in the teal slices. So B is closer to today's start area than to this older campus room.

## Blockout
- Boxes with real height: walls 80 (the hero is 64), cubicle panels 56, desks 30, chairs 16 to 34, copier 46, cabinet 64, plant 58.
- One light from the top-left. Shadows fall away from it, softened, then stepped into three tones.
- Rendered at 4x and reduced by exactly 4. Every material maps to its own three palette tones (carpet, wall, wall top, wood desk, panel, paper, chair, metal, leaf, pot, hero, Bill). Nothing uses nearest-color matching except the D mock's final pass.
- Wall tops are sage, not cream, because a cream top means "breakable" in the world rules.
- B: screen = (x - 0.25 z, y - 0.75 z). The floor stays the same grid as today. Depth = the front edge of each floor footprint.
- C: screen = (x - y, (x + y) / 2 - 1.22 z), a true 2:1 diamond. Depth = front corner (x1 + y1).
- Walls are cut into 32 px pieces so every piece sorts on its own, then outlined as one run so there's no stripe at each joint.

## Measured: walls over the floor (question 9)
Numbers come from the renders (`measurements.json`; pictures in `tools/look-test/visible-floor-*.png`). World gap = what collision allows, and the camera doesn't change it. Seen = how much of that floor you can still see once walls and furniture are drawn over it. Each route is sampled every 4 px across the room, staying 48 px clear of the side walls.

| Route (world gap) | B full walls | B near wall cut | C full walls | C near walls cut |
|---|---|---|---|---|
| South lane, desks to south wall (126) | 65 seen | 113 seen | 0 worst, 27 typical | 105 seen |
| Aisle between desk rows (120) | 77 worst, 110 typical | same | 51 worst, 87 typical | 51 worst, 93 typical |
| North lane, wall to desks (58) | under 96 already | same | same | same |

- Rule: a wall face may cover walkable floor by at most (world gap - 96).
- In B, a face covers 0.75 px of floor per unit of height. A full 80 high south wall covers 60 px of floor behind it, so the floor behind a full-height near wall needs to be 156 px deep. This room's south lane (126) allows 30 px of cover, so the near wall can be at most 40 high. Cut away to 16, it covers 12. North and side walls cover nothing you walk on.
- In C, both near walls (south and east) cover floor. A full-height near wall hides about 100 px of floor behind it: lanes would need to be about 196 px, or the near walls get cut away (16 high: 105 of 126 seen).
- Furniture counts too. The 56 high cubicle panels hide up to 43 px of the aisle in B and up to 69 in C.
- The layout already breaks the 96 rule in two spots, whatever the camera: the north lane is only 58 px (wall to desk backs), and the gaps between desks in a row are 80 px.

## What the full game would need
**B, steeper 3/4** (code is small, art is the big job)
- Movement, collision, physics bodies, spawning, enemy AI, the minimap, the route arrows and the camera all stay as they are, because the floor grid doesn't change.
- Every solid object needs a foot point and a floor footprint. The world rules already ask for that, and the game already sorts by y (`setDepth(y)`).
- Wall pieces drawn at 32 px or one tile each, each with its own depth. The start area builds walls in 256 px pieces today (`src/start-area.js`).
- Near (south-facing) walls cut away to about 16 high, or faded while the hero is behind them, so lanes behind them stay readable.
- Redraw walls and props at the new angle: tops and sides. That is the real cost.

**C, true isometric** (touches nearly every system)
- Every world-to-screen spot changes: sprites, the camera, damage numbers and world text, the pointers and route arrows, the minimap, the lights, spotlights, area pushes and breakables.
- Input turns 45 degrees (screen up becomes world up-left). Touch and mouse aiming need the inverse.
- Arcade Physics moves the sprite with its body, so the bodies would have to live in world space with separate display sprites synced every frame. That means every enemy, pickup and weapon.
- Depth by x + y, with long objects split into tile pieces.
- Floors have to be diamond tiles. A baked floor for the start-area map (7456 x 5024) would be about 12480 x 6240 px, about 297 MB decoded.
- All art redrawn on the diamond. Sprites come out wider: the desk is 102 x 117 in B and 128 x 137 in C.

## Memory (measured in Chrome, phone-sized window)
- This one room: B atlas 1024 x 1569 (6.1 MB decoded; 4.2 MB of that is two baked floor layers, 1.3 MB is objects). C atlas 1280 x 1911 (9.3 MB; 6.4 MB floor, 1.95 MB objects).
- The page with A, B and C loaded: 12.6 MB JS heap on a phone-sized window, 17.3 MB of decoded textures.
- Phone concern: fine at this size. It only becomes a problem if floors are baked per room. Use tiles. Per object, iso art costs about 50% more memory than 3/4.
- D: three.js r128 adds 603,445 bytes (149,206 gzipped). Measured +3.3 MB JS heap on a phone-sized window, a 4 MB shadow map, about 6.2 MB of GPU buffers, and 517 draw calls a frame for 139 boxes (one material group per face). Since Dec 13 you can walk in D: it draws view B's hero and Bills (same collision), and the camera and shadow map follow the hero. A real 3D game would still need 3D characters and animation, and every stage rebuilt.

## 1080p (1920 x 1080), from the page
| View | Wide 1x | Close 2x |
|---|---|---|
| A Today | whole room; sight 960 x 540; 6.4 s | whole room; 480 x 270; 3.2 s |
| B Steeper 3/4 | whole room; 960 x 540; 6.4 s | whole room (just); 480 x 270; 3.2 s |
| C Isometric | whole room; 679 x 764; 8.1 s | 83% of width, 80% of height; 339 x 382; 4.0 s |
| D Real 3D | whole room; 960 x 676; 8.0 s | whole room; 480 x 338; 4.0 s |

Sight = how far from the hero an enemy appears, to the side x up or down, in world px. Seconds = the shorter of the two at a Bill's speed (84 px/s). Today the game picks Close (2x) at 1080p and offers Wide in Settings (`viewZoomChoices` in src/main.js).

## E, iso 3D (Dec 13)
- The same three.js blockout with the camera turned 45 degrees and looking down 30 degrees: a true 2:1 diamond, matched to C's scale (one world px along x = one render px across, heights 1.22).
- It walks on view C's hero, Bills and collision, so the controls turn with the diamond like C.
- Near walls (south and east) can be cut away like C. Screenshots: shots/e-*.png.

## Checks run
- All four versions at both zooms on a true 1920 x 1080 frame, the 2x2 compare at both zooms, B and C with near walls cut, and the B depth rule (behind the south wall's face, in front of the north wall's base). All in `shots/`.
- B and C at phone upright (390 x 844), phone sideways (844 x 390), iPad upright (820 x 1180), iPad sideways (1180 x 820) and desktop (1440 x 900). On each: a real touch drag (or the D key on desktop) moved the hero, nothing scrolled sideways, no button under 44 px, no console errors (`checks.json`).
- D (Dec 13): walking with the keyboard and a phone touch drag both moved the hero, the Bills moved, and the 1080p frame now renders D at a true 1920 x 1080 (960 x 540 render pixels at Close 2x).
- A controller's left stick and d-pad are read too. They were not tested with real hardware.
