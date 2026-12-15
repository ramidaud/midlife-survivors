# Artie's moves: jog, sprint and silly idles

**Date:** 14 December 2026 · **Asked by:** Rami · **Status:** job 1 done (Jog live in the 3D game, Dec 14); job 2 next after Rami plays it
**Where it lands:** the 3D game (`dev/play-3d/`) first. The 2D game keeps its sprites.

## What Rami asked for
- Walk for a while without getting hit, and Artie breaks into a **light jog**, mug arm stretched further out.
- The coffee drop **always comes from the cup**.
- When special items come back, the **energy drink** sends him **sprinting** with a surprised face.
- **More than one idle** and **more than one level-up**.
- **Firing on all cylinders:** standing still and not getting hit earns a random silly move (arm flex, aiming the cup, that kind of thing).

## The rules (numbers Rami can tweak later in `dev/play-3d/data.js`)
| State | How you get there | What breaks it | What you see |
|---|---|---|---|
| Walk | moving | | today's v07 walk |
| **Jog** | 4 s of moving with no hit (was 8, Rami Dec 14) | any hit, or stopping | lighter, bouncier stride, mug arm reaching forward, rim level |
| **Sprint** | energy drink (when items return) | the drink wears off | full run, mug held out front, Surprised face |
| Idle | standing still | moving | one of 3 idles, a new one every few loops |
| **Show-off** | standing still 3 s, no hit for 6 s, and at least 5 Bills defeated in those 6 s | moving or a hit | one random move from the set, never the same twice in a row |
| Level-up | level up | | one of 3, never the same twice in a row |

- **Jog is also 8% faster** (Rami, Dec 14). A hit takes the boost away along with the jog.
- Hurt still layers over everything, the same quick flinch as today.
- Show-offs stay at least 10 s apart, so they feel like a reward.

## Already done (this PR)
- **Coffee leaves the cup.** Drops now start at the mug's real position and height and settle into flight in 0.15 s. Before, they started at Artie's middle. This works for every future arm pose too (jog, sprint, aiming).

## The Codex jobs, one at a time
Each job ends with Rami judging it on `dev/stress-3d/artie.html` before the next one starts. Claude wires each approved job into the game.
1. **Jog and Sprint**, plus a **Surprised** face. Paste prompt: `briefs/codex-artie-jog-sprint-PASTE.md` in the project files.
2. **Idle and level-up variety:** two new idles (check the watch, sip and sigh) and two new level-ups (fist pump, mug toast). Prompt ready Dec 15: `briefs/codex-artie-idles-levelups-PASTE.md`.
3. **Show-offs:** flex, finger-gun aim with the mug, blow on the mug like a smoking barrel, a tiny dad dance. Prompt ready Dec 15 (`docs/handoffs/claude-to-codex-artie-moves-3.md`), with Rami's trouble list: arms, grip, mug, rigging. Approved and wired into play-3d Dec 15.

## Open questions for Rami (one at a time)
1. ~~Jog speed~~ Decided Dec 14: look plus 8% faster.
2. ~~Show-off triggers~~ Decided Dec 15: still for 3 s, no hit for 6 s, and 5 kills in those 6 s.
