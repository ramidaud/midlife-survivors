# 3D office slice: review and hitch investigation (Claude, Dec 14)

Branch `codex/play-3d` (Codex). Diagnostic added on `claude/project-thread-4pwqz6`.

## Review in short
- The slice matches the brief and keeps Rami's approved movement, camera distance and 200 ms payoff. No console errors at 390 x 844 and 1366 x 768.
- Game work per frame is small (about 2 ms in software rendering, 2 to 7 ms on the iPhone before a hitch). So **the slow frames are not the game's code running long.**
- What's left is work JavaScript can't see: the graphics chip, the browser drawing the page, or the phone itself.

## Why the earlier gates passed and this one doesn't
| | office-sample / stress-3d | play-3d (Codex's iPhone tests) |
|---|---|---|
| Measuring window at 150 Bills | 5.5 s | 30 s |
| fps meter text while measuring | paused (office-sample) | updating every second |
| Coffee, payoffs, gems, sounds | none | constant (a Bill paid off about every 2 s) |

- With 1 to 4 slow frames per 30 s, a 5.5 s window shows zero most of the time. **The old passes and the new misses aren't the same test.**
- Two of the latest hitches were exactly 2.000 s apart (1.796 and 3.796 s), close to the payoff rhythm. The 13-hitch run came in one 3-second burst, then nothing, which looks like an episode (heat, background work, or the browser) more than a steady cost.

## The diagnostic (`dev/play-3d/?diag=1`)
Hands-off, about 5 minutes. Same 150-Bill phone test, seven conditions, three rounds each in a rotating order, 1.5 s settle, 10 s measured. Every frame is kept.

| Condition | If it fixes the hitches, the cause is |
|---|---|
| Normal, meter hidden | (baseline) |
| Normal with fps meter on | page text updates (if this one is worse) |
| Shadows frozen | the shadow pass |
| Lower resolution (1.5x) | how many pixels the graphics chip fills |
| Bills not drawn | drawing the crowd |
| No coffee or payoffs | payoff effects, sounds, gems, HUD updates |
| Empty screen | (noise floor: the phone and Safari with almost no drawing) |

## Is "zero frames over 25 ms in 30 s" a reliable gate on iPhone Safari?
Not proven yet. If the Empty screen row also shows slow frames, the phone produces some on its own, and no game can promise zero every run. The diagnostic gives that noise floor. **The gate stays as it is** until Rami sees the numbers and decides.

## Rami's iPhone result (Dec 14, 6:25 AM UTC, iOS 18.7, Phone quality, 150 Bills)
| Condition | fps | Over 25 ms (rounds) | Worst |
|---|---|---|---|
| Normal, meter hidden | 60.0 | 0 (0 · 0 · 0) | 18 ms |
| Normal with fps meter on | 60.0 | 0 (0 · 0 · 0) | 18 ms |
| Shadows frozen | 60.0 | 1 (0 · 1 · 0) | 33 ms |
| Lower resolution (1.5x) | 60.0 | 0 | 19 ms |
| Bills not drawn | 60.0 | 0 | 22 ms |
| No coffee or payoffs | 60.0 | 2 (2 · 0 · 0) | 39 ms |
| Empty screen | 60.0 | 0 | 18 ms |

- **The full game held 60 fps with zero slow frames for 60 s** (both Normal rows, 3 rounds each).
- The only 3 slow frames came in rows that do *less* work, 2 to 3 s after a switch, with 1 to 2 ms of game work before them. Less work can't cause more hitches, so these are the phone's own background noise, about one every 70 s.
- No cause in the game showed up: not shadows, pixels, the crowd, payoffs or the meter. **No game fix is needed right now.**

## What this means for the gate
- At one random slow frame every ~70 s, a strict "zero in 30 s" test still fails about 1 run in 3 with nothing wrong in the game. Codex's earlier misses fit that pattern (1 to 4 per run, scattered or in one burst).
- **Decided Dec 14 (Rami): noise-aware gate.** A step passes when the hitch test shows 60 fps and the Normal rows have no more slow frames than the phone's own noise (the Empty screen row and the other rows in the same run). The target itself (60 fps, nothing over 25 ms from the game) stays. Step 1 passed.
