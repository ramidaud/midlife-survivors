# Claude to Codex: 3D run, indie diorama feel pass (step 5)

**Status:** DRAFT, waiting on Rami's tilt-shift choice and his "send" (Dec 14).

Next job: an "indie diorama" feel pass on the 3D run. Rami played a full run with your weapons: "I really like where we're heading." His note: "some of the animations for the interactions are a little cartoony. I feel like we should still be trying to stick to the diorama tilt shift effect in the game and kind of a more subtle indie video game dev aesthetic." Your weapons passed the iPhone gate cleanly (Normal 5 = Empty 5). Thank you.

First: `git fetch`, then make a new branch `codex/play-3d-diorama` from `origin/main`. Read CLAUDE.md (Clean 3D rules, Quality levels, Blender Miniature Workshop "Creative direction"), and look at `dev/office-sample/` (the finished 4:59 office) for the calm, handcrafted mood we want.

Stay in `dev/play-3d/`. Antigravity is rebuilding the office rooms and lighting right now on `gemini/office-real-rooms`, so **don't change** `campus.js`, `office.js`, `office-layout.js`, `tools/campus.py`, `models/`, `textures/`, the sun, the light colors or the exposure. Gameplay stays the same: damage, ranges, cooldowns, cards, waves, Artie's speed and size. Put new code in new files and keep edits to `play.js` small and marked. Claude merges.

## What Rami sees when it's done
The same run, but it feels like watching a handmade miniature office: effects are smaller, quicker and quieter, the camera feels like a long lens looking down at a model, and on High (desktop) the top and bottom of the screen go softly out of focus like a tilt-shift photo. On Phone everything stays sharp.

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

## C. Tilt-shift on High only
- A depth-based tilt-shift blur as one post pass in a new file (`look.js` or similar): a sharp band through Artie and the floor around him, soft toward the top and bottom of the screen. Subtle: Bills near Artie must stay crisp and readable.
- **High only.** It never runs on Phone, not even as an option. Switch: `?tilt=0/1` on High (default on, once Rami OKs), plus a strength value in `data.js` so Rami can tune it.
- No bloom, haze, grain or golden tint. Neutral white balance.
- Budget on High: no more than 2 ms extra GPU time at 1440p on the Mac, measured in the busiest view with `?weapons=all`.

## Budget and gate
- Phone draw calls must not go up. JS time per frame stays under 4 ms at 300 enemies with `?weapons=all`.
- Rami runs `dev/play-3d/?diag=1&spot=busy` on his iPhone. It passes when the Normal rows have no more slow frames (over 25 ms) than the Empty screen row in the same run.

## When you're done
Commit and push `codex/play-3d-diorama`. Log it in `docs/handoffs/codex-changes.md` with:
- before/after phone-size shots (or short clips) of each weapon hitting, same moment, side by side
- High screenshots at `?lens=now`, `long` and `longer`, with tilt on and off
- draw calls and JS ms at 16, 150 and 300 enemies with `?weapons=all`, Phone and High, and the tilt pass's GPU cost on High

End with "ready for Rami". Don't merge; Claude reviews and merges after Rami's OK.
