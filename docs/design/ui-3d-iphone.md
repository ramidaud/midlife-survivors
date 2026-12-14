# The 3D game's UI on iPhone (draft direction, Dec 14)

Status: **draft for Rami.** A thinking pass, nothing built in the game. Mockup: midlifesurvivors.com/dev/ui-3d/ (tap through it on the iPhone; the WHY button shows the reasons on each screen).

**The short version**
- **Keep the design system v1.** Its eight parts, tokens, router and size classes already work. The 3D game reuses them; we don't start over.
- **What's new is the iPhone polish:** the 3D world behind every menu, real safe areas, a floating stick, a hero you can always find in a crowd, camera moves as motion, and a tight 60 fps budget for the UI.
- **Decided (Dec 14):** the 3D game's menus are plain HTML (the design system's CSS) on top of the 3D view.

---

## 1. What the 2D game already has (audit, V2.46.4)

| Screen | Today (2D) | Keep | Change for 3D |
|---|---|---|---|
| Title | Logo art, memo strip, PUNCH IN, shift row, employee cards, bottom bar (B5) | One orange button, shift row, bottom bar | Live 3D office drifting behind it instead of a painting. Employee pick moves into the shift row's sheet |
| HUD | Score, coins, AGE + timer, XP bar, weapon slots, pause, sound, minimap | Age first, 44 px buttons, owned slots only | Corners only. Score sits small under the clock (Rami). Health moves under Artie in the world. Minimap later (step 2 campus) |
| Messages | Router: headline under HUD, ticker at bottom, status chips (A1-A8) | All of it | Nothing. It already fits the iPhone |
| Level-up | Sheet + 3 cards, tap then PICK, SKIP heals (B1) | Two-tap pick, one orange button | Time ramps to a stop, camera pushes in on Artie's Level-up move, cards rise into the thumb zone, a 0.45 s tap guard |
| Pause | Sheet: resume, summary, three rows (B2) | Same shape | Auto-pause when the app is hidden. 3D stops drawing while paused |
| Results | Moment: score and age first, RETRY primary, pay stub (B6) | Same order | Camera pulls up from where you fell. Instant retry, no reload |
| Settings | One sheet: sound, game, controls (B2) | Same | Adds haptics, stick style, Phone/High, left-handed |
| Touch | Thumbstick on the left, ticker lifted 96 px | Lifted ticker | Floating stick anywhere in the lower part of the screen |

The 3D dev page (`dev/play-3d/`) today has a test HUD (HP, LV, Bills), Close/Wide and Phone/High buttons, and a plain level-up dialog. Those are test controls, not the game's UI.

## 2. The iPhone rules (proposed)

**Safe areas**
- Every edge part adds `env(safe-area-inset-*)`. The XP line sits just under the Dynamic Island; the ticker and sheet buttons sit above the home bar.
- Portrait first. Landscape uses the design system's short flag.
- Add to Home Screen runs the game full screen with no Safari bars (a web app manifest). Cheap, and it feels like an app.

**Thumb zones**
- Read up top, tap down low. Logo, age and headlines live high. Every button you press in a menu lives in the bottom 40%.
- **Touch-zone stick** (Dec 14, after Ben's playtest): touch anywhere in the lower 70% with either thumb and the stick appears under it. Direction is thumb vs. the stick, never vs. Artie or the screen center. Past the rim the base follows the thumb, so the stick never runs out. A faint ring rests low in the middle; the words under it show in the first run only. Brief for play-3d: `docs/handoffs/claude-to-play-3d-touch-stick.md`. Fixed stick and left-handed are settings.
- Pause stays top right: rare, so a stretch is fine, and the app also pauses itself.

**Haptics**
- iPhone Safari has no vibration API. Since iOS 18 a switch control gives a light tick, but only inside a tap. So: ticks on card picks, buttons and switches. No buzz on hits or level-ups unless we ship a real App Store app later (then full haptics).
- Android gets `navigator.vibrate` for the same moments.

**Motion**
- Same tokens: 120 / 200 / 320 / 600 ms, the reward overshoot for cards and the pay stub.
- New in 3D: **the camera is the motion.** Level-up pushes in, results pull out, the title drifts. Menus slide less because the world already moves.
- Reduce motion: camera cuts instead of moves, fades instead of slides.

**Legibility over swarms**
- Bills are cream paper, the same color as our text. Every word sits on a navy plate. Nothing is written straight on the floor.
- Artie always shows: an orange ring on the floor and an outline that draws through the crowd (one extra draw call).
- Low health is a russet glow at the screen edge and a heartbeat on the bar under Artie. No words.
- Damage numbers stay in the 3D view (see the budget), capped as in the 2D game.

**The 60 fps budget for UI**
- UI is HTML over the 3D canvas. Only `transform` and `opacity` animate. No blur (already a rule).
- The HUD writes to the page only when a number changes, and the clock at most twice a second.
- Anything that appears in large numbers (damage numbers, gems, rings) is drawn in 3D, not as page elements.
- While a sheet is open the 3D view draws once and stops. Saves battery and heat on long pauses.
- Target: under 1 ms of UI work per frame. The existing `?diag=1` hitch test is the gate, with the HUD on.

## 3. Decisions (one at a time)
1. **Menus: HTML or Phaser?** **Decided Dec 14 (Rami): HTML on top of the 3D view.** The 3D page doesn't load Phaser; adding it means a second engine and a second drawing surface. HTML text stays sharp (Clean 3D rule), VoiceOver can read it, and the design system is already CSS.
2. ~~Score off the HUD?~~ **Decided Dec 14 (Rami): score always stays on the HUD**, small under the clock.
3. ~~Floating stick as the default?~~ **Decided Dec 14 (Rami): the touch-zone stick**, brief handed to the 3D thread.
4. ~~Add to Home Screen?~~ **Decided Dec 14 (Rami): yes, now.** The mockup installs today; the 3D play pages get the same manifest when they're touched next.

## 4. The title screen (Dec 14, Rami: "with all our 3d assets we should be able to do something cool")
Mockup: `dev/title-3d/` (real three.js, the game's own models). `?new=1` shows a first-time player.

**The idea: a stage, not a menu.** Artie stands on a spotlit rug in the office at 4:59 (the wall clock is stuck there). The 4:59 desk glows behind him, and Bills, Spam Likely phones and Late-Night Donuts wait at the edge of the light, hopping in place. The camera drifts slowly; on a laptop it follows the mouse a little. Tap Artie and he does his level-up cheer.

**Punch In is one shot.** The button stamps "IN · 4:59", the menus slide away, the camera swoops up to the game's view and the swarm closes in. No loading screen between title and run.

**Where the old opener's things went**
| 2D opener | 3D title (phone) | 3D title (wide) |
|---|---|---|
| Logo, tagline | Top, over the dark wall | Same |
| What's new toast, version | "NEW" chip under the tagline, opens a sheet | Same |
| Employee file: welcome, feed, stats, achievements, clock in | Chip top left (oldest age, shifts, best), opens a File sheet; also a FILE tab | Open on the left, always visible |
| 401(k) | Coin chip top right, dot when you can afford something; opens the shop | Same |
| Today's shift (4 employees) | On the stage: arrows or swipe; others are cardboard stand-ins until their 3D models exist | Same |
| Stage, mode, tax | One "timecard" row above Punch In, opens a sheet | Same |
| Continue saved run | Second button beside Punch In | Same |
| Devlog memo | Paper strip under the logo | Pinned paper on the right |
| Shop, Scores, Extras, Settings | Tab bar at the bottom | Same |
| Discord, buy the dev a coffee, credits, achievements | Inside Extras | Same |

**Budget:** about 37 to 60 draw calls on a phone frame, one shadow from the spotlight. Checked headless at phone, iPad, laptop, ultrawide and sideways.
