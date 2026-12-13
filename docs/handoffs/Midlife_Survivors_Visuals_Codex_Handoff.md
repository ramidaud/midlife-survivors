# Midlife Survivors: Visual Direction Handoff for Codex

**Repo:** `ramidaud/midlife-survivors` (Phaser 3, 2D only; the 3D views stay parked).
**Source of truth for style:** `assets/art-direction/STYLE_GUIDE.md` and `assets/art-direction/office-key-art-v1.png`.
**Current art work:** `art-test.html` + `src/art-test.js`, `src/office-environment.js`, `src/character-animation.js`, assets in `assets/characters/`, `assets/desks/`, `assets/office-environment/`.

## Context

Rami approved the warm office key art direction (navy shadows, teal partitions, fluorescent cream, coffee-orange accent). The Corporate Campus preview, the three walking sheets (56x60) and the desk family (96x104) are good and on-brand. The game is in the middle of a difficulty pass (Tax Bracket, Comfort Zone Tax, scaling bosses), so visual changes must not hurt combat readability or change balance by accident.

The main risk is **readability and pathing when real swarms are on screen**, not the look itself.

## Goals, in priority order

Do these one at a time. Stop after each for Rami's feedback, and log each step in `docs/GAME_DESIGN.md` and `docs/PROGRESS_LOG.md` in the existing style.

### 1. Make the enemies look like the key art (highest payoff)

The key-art enemies (an angry paper Bill with arms and legs, a phone with legs, an evil donut) are funnier and clearer than the current procedural sprites in `src/sprites.js`.

- Produce enemy sprites in the key-art style for Bill, Late Fee, Spam Likely (the phone), Late-Night Donut and Reply-All Chain first. Follow the STYLE_GUIDE rules: 1px `#171C35` outline, upper-left light, hard pixel edges, flat `#FF00FF` background, even-grid sheets, nearest-neighbor scaling only.
- Give each enemy a face and an expression; that's where the humor is. Keep each one's silhouette distinct at 1x. The proposed Bill size of 32x36 is the target; scale the others relative to their threat (a Late Fee is smaller, Reply-All is bigger).
- Each enemy needs a 2–4 frame walk loop and a hit flash (keep the existing flash/squash code).
- Make enemies the most saturated things on screen after the player and the gems. A threat must be readable against both the carpet and the wood.
- Preview them first in `art-test.html` (add an "Enemies" comparison section like the walker gallery). Swap them into the main game only after Rami approves.

### 2. Swap in the hero walk cycles

- Use `assets/characters/*-walk-56x60.png` in the main game for all three characters (facing follows movement, steps advance with distance, as in `src/character-animation.js`).
- Keep the player the brightest, highest-contrast object. Add a subtle readability aid for crowds, such as a 1px warm-white or coffee-orange outline glow or a soft ground ring under the player. It must stay visible when the player is surrounded by 50+ enemies.
- Keep the HP bar under the player. Keep the existing rule that moves it above the head when the feet are covered.
- Don't change hitbox size. The visual frame grows to 56x60, but collision and hurt radius stay at the current gameplay values unless Rami asks otherwise.

### 3. Brighten the Campus environment so it matches the key art

The Campus preview (`assets/office-environment/preview-office.jpg`) is much darker than the key art. The navy floor and navy outlines blend together.

- Lighten the carpet base one or two steps toward Shadow slate `#303750` / Muted blue `#526078`. Keep the texture low contrast (STYLE_GUIDE rule).
- Add more fluorescent-cream (`#F2D7A1`) hard rectangular light pools across walkways and department floors, as in the key art.
- Keep props (printer, cabinet, plant, desks) a bit flatter and lower in contrast than characters. Reduce small interior detail where it competes with enemies at 1x.
- Check: take a 1x screenshot with 100+ enemies on screen. The player, enemies and gems must be identifiable within half a second. If they aren't, reduce prop and floor contrast further.

### 4. Make the exploration layout work with swarms before integrating it

Collision furniture plus a survivors-style swarm creates choke points (players pinned on a corner) and easy camping spots, which would undo the difficulty tuning.

- Add a **crowd pressure test** to the Campus preview: spawn main-game enemies with real movement against the desk colliders. No damage is needed, just spawning and pathing.
- Keep combat lanes wide (at least the current 192px central cross). Cluster desks into islands with clear paths around them instead of scattering them. Avoid dead-end pockets under ~3 player widths.
- Make sure enemies path around furniture smoothly and don't stack on the far side of a desk, which would create a free safe spot. If they do, either let enemies slide past furniture corners or give desk islands only shallow base footprints (keep the current "desks block only their shallow base" rule).
- Players should slide along corners and never snag. Keep the existing corner-slide behavior.
- Report back: places the player got pinned, places that were too safe to stand in, and the average enemy density in lanes compared with the current open floor.
- Don't integrate Campus into the main run until Rami has reviewed this test.

## Constraints

- Follow `assets/art-direction/STYLE_GUIDE.md` exactly: palette, 1px navy outline, upper-left light, whole-number nearest-neighbor scaling, no anti-aliasing or gradients in production sprites, magenta backgrounds on exports. The key art is a mood reference; its soft foreground isn't a sprite rule.
- Save native downloads and full generation prompts next to each new asset set, the same way `assets/desks/` and `assets/office-environment/` do (`generation-prompts.json`, README).
- Don't change gameplay numbers (HP, damage, speed, hitboxes, spawn rates) as part of this work.
- Keep 1x the gameplay test scale and 2x the inspection scale. Check at 1280x800.
- Bump the version and add a changelog entry per repo conventions when anything ships to the main game.

## Done when

- Rami approves the enemy sheets in the Art Test and they're swapped into the main game, with the threat readable at 1x in a dense swarm.
- The hero walk cycles are live for all three characters with a crowd-visible outline or ground ring.
- The Campus floor is brighter and passes the 100-enemy readability screenshot check.
- The crowd pressure test shows no snag points and no free camping spots. The findings are written up for Rami before any main-game Campus integration.
