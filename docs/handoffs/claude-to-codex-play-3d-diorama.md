# Claude to Codex: 3D run, indie diorama feel pass (step 5)

**Status:** DRAFT, Rami chose tilt-shift on Phone too; waiting on his "send" (Dec 14).

Next job: an "indie diorama" feel pass on the 3D run. Rami played a full run with your weapons: "I really like where we're heading." His note: "some of the animations for the interactions are a little cartoony. I feel like we should still be trying to stick to the diorama tilt shift effect in the game and kind of a more subtle indie video game dev aesthetic." Your weapons passed the iPhone gate cleanly (Normal 5 = Empty 5). Thank you.

First: `git fetch`, then make a new branch `codex/play-3d-diorama` from `origin/main`. Read CLAUDE.md (Clean 3D rules, Quality levels, Blender Miniature Workshop "Creative direction"), and look at `dev/office-sample/` (the finished 4:59 office) for the calm, handcrafted mood we want.

Stay in `dev/play-3d/`. Antigravity is rebuilding the office rooms and lighting right now on `gemini/office-real-rooms`, so **don't change** `campus.js`, `office.js`, `office-layout.js`, `tools/campus.py`, `models/`, `textures/`, the sun, the light colors or the exposure. Gameplay stays the same: damage, ranges, cooldowns, cards, waves, Artie's speed and size. Put new code in new files and keep edits to `play.js` small and marked. Claude merges.

## What Rami sees when it's done
The same run, but it feels like watching a handmade miniature office: effects are smaller, quicker and quieter, the camera feels like a long lens looking down at a model, and the top and bottom of the screen go softly out of focus like a tilt-shift photo, on Phone and High.

## A. Calmer effects (Phone and High)
Rami's word is "cartoony". Turn it down, don't remove it. Every hit should still read clearly in a swarm of 300.
- **Words:** "HA!" and "NO." become small, rare accents: about half their current size, no wobble or bounce, a short rise and fade. At most one word on screen per weapon at a time.
- **Bursts and stars:** fewer pieces, smaller, shorter lives (about 60% of now). Drop the star sprites from ordinary hits; keep them only for Dad Joke and "No." big moments.
- **Squash and stretch:** cut it by about half on projectiles and the muzzle flash. Keep the spin and short trails.
- **Camera kicks:** half the strength, or none on Phone.
- **Physical, not stickers:** prefer things that feel like tiny real objects (coffee droplets, paper scraps, cells as little tiles that fall and lie on the floor for a beat) over flat icon sprites. Reuse the defeat pools in `defeats.js` where you can.
- **Defeats:** keep Bill's mix and its timeline (`OFFICE.mix`); only make the pieces a little smaller and less bouncy. Bills still never stop dead.
- Colors: the devlog palette, slightly less saturated for effects. Coffee orange stays with Artie's mug and weapons.

## B. Long-lens camera (Phone and High)
A miniature reads as a miniature when the camera is far away with a narrow lens, looking down.
- Add `?lens=` presets: `now` (today's camera), `long` (narrower field of view, camera pulled back so Artie stays the same size on screen) and `longer`. Keep the same elevation, follow and the close/wide zoom feel. Default stays `now` until Rami picks.
- Make sure the shadow box, fading tall blockers and culling still work at each preset.

## C. Tilt-shift on Phone and High
Rami wants the diorama blur on the phone too. It glitched on his iPhone twice before (`dev/look-diorama/`, the Diorama and Warm Clean looks), so build it to be safe there and prove it in the diag.
- One post pass in a new file (`look.js` or similar): a sharp band through Artie and the floor around him, soft toward the top and bottom of the screen. Subtle: Bills near Artie stay crisp and readable.
- **Phone:** a cheap version. Blur by screen height (not depth), at half resolution, 8-bit render targets only (no float or half-float targets, no depth texture), one small blur, then one composite. Read `dev/look-diorama/` and its notes first so you don't repeat what glitched.
- **High:** may use depth for a truer miniature focus and a nicer blur.
- Switches: `?tilt=0/1` on both, and a strength value in `data.js` so Rami can tune it. Add a diag row "Tilt off" so the gate shows its cost.
- If Phone can't pass the gate with tilt on, ship it on High and tell us what failed on Phone.
- No bloom, haze, grain or golden tint. Neutral white balance.
- Budget on High: no more than 2 ms extra GPU time at 1440p on the Mac.

## Budget and gate
- Phone draw calls go up by at most 2 (the post pass). JS time per frame stays under 4 ms at 300 enemies with `?weapons=all`.
- Rami runs `dev/play-3d/?diag=1&spot=busy` on his iPhone. It passes when the Normal rows have no more slow frames (over 25 ms) than the Empty screen row in the same run.

## When you're done
Commit and push `codex/play-3d-diorama`. Log it in `docs/handoffs/codex-changes.md` with:
- before/after phone-size shots (or short clips) of each weapon hitting, same moment, side by side
- High screenshots at `?lens=now`, `long` and `longer`, with tilt on and off, and the same on Phone
- draw calls and JS ms at 16, 150 and 300 enemies with `?weapons=all`, Phone and High, and the tilt pass's cost on Phone and High

End with "ready for Rami". Don't merge; Claude reviews and merges after Rami's OK.
