# Brief: touch-zone stick for dev/play-3d (Dec 14)

From the UI thread to whoever owns `dev/play-3d/`. Status: **draft, waiting on Rami's OK.**

## Why
Ben (playtester, via Rami) on the live 3D office: when Artie walks away from the middle of the screen, the place you have to touch to steer stays in the middle. He pointed at Mr Autofire's controls as a model: you can put your thumb down near the drawn stick and still catch it, and the stick keeps working wherever your thumb drags.

What the code does today (`play.js`, the `stage.onpointerdown` block):
- Touches only count on the **left half** of the screen (`e.clientX > innerWidth/2` is ignored). A thumb near Artie on the right does nothing.
- Nothing is drawn until you touch, so players guess where to start (they aim at Artie or the middle).
- The base never moves. Drag far past the rim and the stick is pinned at full tilt in an old direction until you lift.

## The fix (same as the mockup at /dev/ui-3d/, "In a run")
1. **Catch zone: the lower 70% of the screen, both halves.** Ignore touches on buttons, the ticker and the top 30% (HUD). Either thumb can steer.
2. **The stick appears under the thumb.** Direction is always thumb vs. the stick's own base. Never vs. Artie, the camera or the screen center.
3. **The base follows the thumb.** Past the rim (about 40 px), slide the base along behind the thumb so it stays exactly one radius away. Turning around is instant, and the stick never "runs out".
4. **A resting ring** low in the middle (faint, `--ms-text` at about 35%, breathing slowly) so players always know where to start. "Drag anywhere to walk" under it in the first run only. Hide the ring while steering.
5. **One steering finger.** A second touch doesn't steal the stick (keep the `pointer !== null` check).
6. **Keep:** the dead zone and `view.stick` radius, keys, controller.
7. **Gotchas found in the mockup:** the 3D canvas and anything under the thumb need `touch-action: none`, and no `<img>` in the touch area (an image drag cancels the touch on some browsers).

## Done when
- On Rami's iPhone: touch near Artie anywhere low on the screen and he walks. Drag a big circle without lifting: he turns smoothly the whole way round.
- The hand-off hitch test (`?diag=1`) still passes. This is input code only, nothing new to draw except the ring.
