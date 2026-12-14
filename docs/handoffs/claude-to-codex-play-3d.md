# Brief for Codex: 3D office slice (step 1 of moving the game to 3D)

**Status: approved by Rami (Dec 14).** Codex can start. Plan: `docs/plans/whole-game-3d.md`.

## Goal
The first playable 3D Midlife Survivors: Artie walks the office, Bills chase him, Coffee Splash fires by itself, Bills go down with Bill's mix, XP gems drop, the bar fills, and level-up offers 3 choices. Rami plays it on his iPhone.

## Where
- New dev page `dev/play-3d/` on branch `codex/play-3d`. Self-contained in its folder (copy the models and helper files it needs; don't load from other `dev/` folders or from `src/`). Add `noindex` and a row in `dev/index.html`.
- three.js r128 from cdnjs, pinned, like the other 3D pages. No build step, no npm.
- Don't touch the 2D game (`index.html`, `src/`), the other dev pages or `main`.

## Start from what's built (reuse, don't rebuild)
| Piece | Take it from |
|---|---|
| Office room, Phone and High, warm-up, desk footprints | `dev/office-sample/` |
| **The desk Rami likes:** ChatGPT's full 4:59 desk (about 28k triangles) | `dev/look-diorama/models/desk-459.glb` (High uses it as is; `dev/office-sample/models/desk-459-light.glb` is the Phone copy) |
| Gameplay Artie (walk, idle, Hurt, Level-up, mug carry) | `dev/stress-3d/models/artie-game.glb`, `artie.js`, `ArtieCarry.js` |
| Swarm Bill crowd and walk (no skating, no spinning) | `dev/stress-3d/` route 1, `BillSwarmMotion.js`, `bill-swarm.glb` |
| Bill's mix defeat (flinch, flatten, paper poof, PAID stamp, 1 in 4 cry) and the 4 shared pools | `dev/defeats/` |

## What to build
1. **Moving:** keys (WASD and arrows), a touch thumbstick anywhere on the left half, and a controller's left stick. Artie walks and idles, collides with walls and desk footprints.
2. **Camera:** iso, follows Artie smoothly, never shows past the room. Close and Wide zoom buttons.
3. **Bills:** spawn just off screen, chase Artie, steer around desks, push apart a little. Up to 300.
4. **Coffee Splash:** fires by itself at the nearest Bill. Bill takes 3 hits. Bill touching Artie costs 1 health and plays Hurt (no health loss during the mercy window).
5. **Defeats:** Bill's mix, using the pools, so all defeats together stay at 4 draw calls.
6. **XP:** each defeated Bill drops a gem. Gems drift to Artie when he's close. A bar fills; on level-up the game pauses, Artie plays Level-up, and 3 cards appear: Faster coffee, Stronger coffee, Faster walk. Pick one with tap, click, keys or controller.
7. **Simple HUD:** health, XP bar, level, a Bill count and an fps meter (fps meter hidden unless `?meter=1`). Fonts and colors from `assets/ui/ms-tokens.css` (copy the file into the folder). Tap targets 44 px or bigger.
8. **Phone and High** quality, same as the office page (Phone default on phones).
9. **The desk is the reference.** Rami loves the detail on ChatGPT's full 4:59 desk. Use it on High, keep the light copy on Phone, and match the room's other props to the full desk's look (colors, chunkiness, outlines), not the other way round. If the Phone desk looks clearly poorer than the full one at game zoom, say so in your log.

## Numbers
- Put every number in one plain `data.js` list in the folder, copied from the 2D game with a note saying where each came from: Bill (`src/data/enemies.js`: speed 84, hp 3, damage 1), Coffee Splash (`src/data/weapons.js`: every 650 ms, speed 440, range 480, damage 1), player (`src/data/player.js`: speed 230, health 12, mercy 550 ms), first level XP (`LEVELING.firstLevelXp`).
- **80 px in 2D = 1 m in 3D.** So Bill walks 1.05 m/s and Artie 2.9 m/s. Spawning: one Bill every 1.4 s at first, ramping to a crowd of 150 in about 3 minutes, so the phone test is part of playing.

## Done when
- Laptop and phone sizes: no console errors.
- Rami's iPhone, Phone quality: 60 fps, 0 hitches over 25 ms after "Getting ready...", with 150 Bills on screen.
- Room stays inside its budget (Phone: about 30 draw calls before characters).

## Hand back
Commit and push `codex/play-3d`. Log it in `docs/handoffs/codex-changes.md` (what you built, draw calls and triangles at 16, 150 and 300 Bills, file sizes). End with "ready for Rami". Don't merge. Keep it plain and fun; characters get a polish pass later.
