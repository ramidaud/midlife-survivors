# Claude to Codex: 3D full game UI (step 7)

**Status:** DRAFT, waiting on Rami's "send" (Dec 14).

Next job: step 7, the full game UI in the 3D run. Rami: "can we get the playable version with the full ui baked in as well." Your full 40-to-65 run passed the iPhone gate with 0 slow frames on every row. Thank you.

First: `git fetch`, then make a new branch `codex/play-3d-ui` from `origin/main`. Read CLAUDE.md ("One look", Clean 3D rules, Quality levels), `docs/design/design-system-v1.md`, `docs/design/ui-3d-iphone.md` (the decided 3D iPhone UI), and the mockup `dev/ui-3d/` (`index.html`, `ui.css`, `ui.js`). Open the mockup at 390 x 844 and tap through every screen. It is the reference for look and behavior. Also look at how the 2D game does each screen (`src/`) so the words and order match.

Stay in `dev/play-3d/`. Copy what you need from `dev/ui-3d/` (fonts, tokens, CSS) into it, because dev pages are self-contained. Another thread is adding a lighting kit on `gemini/office-campus-lights` (`lightkit.js`, `office.js`, a diag row), so **don't change** `office.js`, `campus.js`, `office-layout.js`, `lightkit.js`, `models/` or `textures/`. Gameplay stays as it is: weapons, cards, waves, doors, enemies, payoffs. Keep edits to `play.js` small and marked, and put the UI in new files (for example `ui.js`, `ui.css`). Claude merges.

## What Rami sees when it's done
He opens midlifesurvivors.com/dev/play-3d/ on his iPhone and it feels like the real game: a title screen over the live 3D office, PUNCH IN, a clean HUD, the touch stick, level-ups, pause, settings, and a results screen with instant retry. He can add it to his Home Screen and it opens full screen.

## 1. Screens (HTML over the 3D view, design system v1 parts only)
- **Title:** the live office drifting slowly behind (camera move, no extra scene), logo, one orange PUNCH IN button in the thumb zone, the shift row and bottom bar like the 2D title. PUNCH IN starts the run with no reload.
- **HUD, corners only:** age and timer top left, score small under the clock (always on), XP line just under the Dynamic Island, owned weapon slots only, pause top right (44 px). Health is a small bar under Artie in the world, not in the HUD. Write to the page only when a number changes, and the clock at most twice a second.
- **Artie in a crowd:** an orange ring on the floor under him and an outline that shows through Bills (one extra draw at most).
- **Low health:** a russet glow at the screen edge and a heartbeat on the bar under Artie. No words.
- **Messages through the router:** alarms in the headline slot under the HUD (swarm events), story in the bottom ticker (doors, area names). One of each at most.
- **Level-up:** time ramps to a stop, the camera pushes in on Artie's Level-up move, three cards rise into the thumb zone, tap a card then PICK (two taps), a 0.45 s tap guard, SKIP heals. Keys 1 to 3, arrows and a controller still work.
- **Pause:** a sheet with resume, a short run summary, and settings rows. The game pauses itself when the app is hidden. While a sheet is open, 3D draws once and stops.
- **Settings sheet:** sound, haptics, stick (touch-zone or fixed), left-handed, Phone/High, tilt-shift on/off, reduce motion. Save them in localStorage.
- **Results (death and Retirement):** the camera pulls up from where Artie fell or retired. Score and age first, the death joke or the Retirement line, the pay stub, and RETRY as the one orange button under the thumb. Retry restarts with no reload.
- **Touch stick:** keep the current touch-zone stick and resting ring. The first-run hint shows only on the first run.

## 2. iPhone polish
- Safe areas: every edge element adds `env(safe-area-inset-*)`. Portrait first, plus the short flag for landscape.
- **Add to Home Screen:** a manifest (`name` "Midlife Survivors 3D", display standalone, portrait, navy background), the apple-mobile-web-app meta tags and a 180 px icon, as in `dev/ui-3d/`.
- Haptics: a light tick on taps only (the iOS 18 switch trick from the mockup), and `navigator.vibrate` on Android.
- Reduce motion: camera cuts instead of moves, fades instead of slides.
- Tokens only: no new hex values, pixel sizes or z-index numbers. Nothing you read under 14 px, nothing you tap under 44 px. No emoji in gameplay text.

## 3. Test controls
- Close/Wide, Phone/High buttons and "Try payoffs" move behind `?dev=1`. All the existing switches (`?diag=1`, `?age=`, `?speed=`, `?weapons=all`, `?tilt=`, `?lens=`, `?gates=open`, `?q=`) keep working. `?diag=1` skips the title and runs with the real HUD on.

## Budget and gate
- Under 1 ms of UI work per frame. Only `transform` and `opacity` animate. No blur on UI. Phone draw calls go up by at most 1 (the outline).
- Rami runs `dev/play-3d/?diag=1&spot=busy` on his iPhone with the HUD on. It passes when the Normal rows have no more slow frames than the Empty screen row. Then he plays a full run from the title screen.
- Check every screen at 390 x 844, 430 x 932, iPad both ways and 1366 x 768, with touch, keyboard and a controller.

## When you're done
Commit and push `codex/play-3d-ui`. Log it in `docs/handoffs/codex-changes.md` with phone-size shots of every screen (title, HUD in a swarm, low health, level-up, pause, settings, death, Retirement), the same at desktop size, the UI ms per frame, and Phone draw calls. End with "ready for Rami". Don't merge; Claude reviews and merges after Rami's OK.
