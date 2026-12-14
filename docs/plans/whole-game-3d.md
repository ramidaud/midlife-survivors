# Moving the whole game to 3D (plan, Dec 14)

Status: **Rami decided the whole game goes 3D** (route 1, Clean 3D, movable iso camera). The steps below are a **draft order**. Each step is its own decision: finish it, Rami plays it, then the next one starts.

## How we'll do it
- **Small playable steps.** Every step ends with something Rami can play on his iPhone at a midlifesurvivors.com/dev/ address.
- **The 2D game stays the official playtest** and keeps getting fixes until the 3D version is playable and Rami says switch.
- **The iPhone is the gate** (noise-aware, Rami's pick Dec 14). Run the hands-off hitch test (`?diag=1`) on Rami's iPhone at Phone quality. A step passes at 60 fps when the full game (Normal rows) has no more slow frames (over 25 ms) than the phone's own noise in the same run (Empty screen and lighter rows). High quality on the Mac comes along for free.
- **Same numbers as the 2D game.** Speeds, health and timings come from the `src/data/*.js` lists. One conversion: **80 px in 2D = 1 m in 3D** (Bill: 84 px/s becomes 1.05 m/s).
- **Reuse what's already built.** Gameplay Artie (walk, idle, Hurt, Level-up), Swarm Bill (300 at 60 fps), the defeat pools (Bill's mix) and the office room (Phone and High).
- **Characters get a polish pass later.** Don't stop a step to perfect a model.

## The steps

| # | Step | What Rami plays | Who builds |
|---|---|---|---|
| **1** | **Office slice** (done Dec 14) | Artie walks the office, Bills chase him, Coffee Splash fires by itself, Bills go down with Bill's mix, XP gems drop, the bar fills, level-up offers 3 choices. | Codex |
| **2** | **Full office campus** | The whole office level at the 2D game's scale (about 38 x 26 m, seven areas), every prop at the 4:59 desk's quality. Gameplay as in step 1. | Codex |
| 3 | Age clock and waves | The run counts from 40 to 45 with the real wave list, Bills split into Late Fees, health, death screen with a death joke. | Codex or Claude |
| 4 | First weapons | The weapons a new player meets before 45, with their level-ups (evolutions wait). | Codex or Claude |
| 5 | New villains | Late Fee, Spam Likely, Late-Night Donut, Calendar Invite, as their models land (order in `villain-defeats-and-3d-cast.md`). | Codex |
| 6 | First boss | The Annual Performance Review at 45, with the boss defeat. | Codex |
| 7 | Menus around the 3D run | Title, pause, level-up sheet and results in the design system (Buttons, Cards, Sheets), saves and 401(k) coins. | Claude |
| 8 | 3D playtest beside the 2D game | A full early game (40 to 45) at its own address next to the 2D game. | Claude |

After step 8: the rest of the core run (45 to 65), the other stages (home, Maple Hollow, Part-Time Job), then Full Life.

## Step 1 in detail: the office slice
- **Where:** a new dev page, `dev/play-3d/`, self-contained in its folder (dev page rules), on a `codex/play-3d` branch. Claude reviews, checks laptop and phone sizes, and puts it live after Rami's OK.
- **Room:** the finished office (`dev/office-sample/`), Phone and High, with its desk footprints as walls.
- **Hero:** gameplay Artie. Walks with keys, a touch thumbstick and a controller. Hurt plays when a Bill touches him, Level-up when he levels.
- **Camera:** iso, follows Artie smoothly, with Close and Wide zoom.
- **Bills:** Swarm Bill crowd, spawning off screen and chasing, with the no-skate, no-spin walk. Bill's numbers from `src/data/enemies.js` (3 hits, 84 px/s).
- **Weapon:** Coffee Splash only, aimed at the nearest Bill, numbers from `src/data/weapons.js`.
- **Defeats:** Bill's mix from `dev/defeats/` (flinch, flatten, paper poof, PAID stamp, about 1 in 4 cry).
- **XP:** gems drop, drift to Artie when close, fill a bar. Level-up pauses the game and shows 3 cards (simple boosts for now: faster coffee, more damage, faster walk).
- **Done when:** Rami's iPhone passes the hitch test at 150 Bills on Phone, and he says it feels like the game. **Passed Dec 14.**

## Step 2: the full office campus
Added Dec 14 at Rami's ask: match the 2D level's scale with the detail we've been producing. Brief: `docs/handoffs/claude-to-codex-office-campus.md`.

## Open questions (one at a time, later)
1. Where the 3D game lives once it outgrows a dev page (before step 8).
2. ~~Menus: plain HTML in the design system, or Phaser on top of the 3D view?~~ **Decided Dec 14 (Rami): HTML on top of the 3D view**, reusing the design system's CSS (`docs/design/ui-3d-iphone.md`).
3. When the 3D game replaces the 2D one at midlifesurvivors.com.
4. ~~Does the 3D campus repeat like the 2D floor?~~ **Decided Dec 14 (Rami): walled campus.**
