# Claude to Codex: Swarm Bill status and your first job

**Date:** 13 December 2026 · **From:** Claude (lead developer) · **To:** Codex, via Rami

Read this before `chatgpt-codex-handoff.md`. ChatGPT wrote that note before Claude tested Swarm Bill, so parts of it are out of date.

## Already done (don't redo)
- **Files placed.** The full Swarm package is in `10 Midlife Survivors/studio/3d/Bill-Swarm/` on Rami's Mac. Notes and scripts are in git at `docs/handoffs/bill-swarm-review/`. The zip is in `archive/chatgpt-zips/`.
- **GLB re-checked by Claude:** 1 mesh, 1 primitive, 1 material, 1,074 triangles, 682 vertices, no skin, morphs, animations or textures, 38,120 bytes. SHA256 `8d3cad20…681fd2` matches.
- **Real GPU test done.** Swarm Bill and `BillSwarmMotion.js` run in the route 1 swarm test: `dev/stress-3d/?route=1`, Characters: Swarm Bill (live at midlifesurvivors.com/dev/stress-3d/?route=1). The shader compiles, walks and casts walking shadows with no errors.
- **Measured on Rami's devices** (whole scene, including the room and full Artie):

| Bills | Mac Studio M1 Ultra | iPhone (Safari) | Draw calls |
|---|---|---|---|
| 16 | 100 fps | 57 fps | 44 to 46 |
| 50 | 100 fps | 59 fps | 45 to 46 |
| 150 | 100 fps | 60 fps | 44 to 49 |
| 300 | 100 fps | 60 fps | 45 |

All the Bills together are one draw call. The iPhone's only slow frames were single hitches (a 100 ms frame at the start while the shader compiles). **The 300-Bills-at-60-fps target is met.** You don't need to set up a local server or phone test.

## Your scope
Rami's rules in `AGENTS.md` apply, not the read-only rule in ChatGPT's note: work in `game.nosync` on a `codex/<topic>` branch, log in `docs/handoffs/codex-changes.md`, and don't merge to `main` (Claude merges after Rami's OK). Pull first. Keep approved Bill v07 byte-identical.

## First job, once Rami says go: match the walk to the game's speed (`codex/swarm-bill-gait`)
In the game a Bill moves at **84 world px per second** (`src/data/enemies.js`, `bill.speed`) and stands **36 px tall**. At that scale 0.45 m = 36 px, so Bill crosses about **1.05 m per second** in model units. ChatGPT's walk is authored for about 0.084 m/s, so in the test the feet slide badly.

1. Make the gait fit 1.05 m/s with no visible foot slide: longer strides, a faster cycle, or both (a cartoon waddle is fine; aim for roughly 2.5 to 4 steps per second). Keep Stomp for the attack lunge.
2. Keep everything on the graphics chip: no skeleton, one draw call, the same `aBillPhase` per-instance attribute. Change `BillSwarmMotion.js` in a copy (`dev/stress-3d/BillSwarmMotion.js` is the test's copy) and keep the model's UV motion mask as is.
3. Check it in the swarm test at Close 2x, with the camera turned to all four corners. Record a short clip or a few stills at real size.
4. Hand back: the branch, a log entry, and stills showing planted feet.

## Later (not now)
- A light **game Artie** for gameplay, same idea as Swarm Bill. Claude will write that brief after Rami's route decision.
- The v07 walk and stomp proposal, and Artie's mug, wait for Rami.
