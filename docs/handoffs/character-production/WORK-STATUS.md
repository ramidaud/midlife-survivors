# Manual work ownership

Snapshot: **14 December 2026** (updated by Claude when the branch merged into `main`). Update this file when claiming, pausing, or handing over a task. This is a manual coordination record, not a filesystem lock. Read the current file again before editing; if another owner has claimed the same files, resolve that overlap first.

| Work item | Owner | State | Editable scope / next action |
|---|---|---|---|
| Approved Artie expression release | None | `[built] [tested]` frozen reference | Read-only approved GLB/Blender source. Development uses a copy. |
| Approved Bill v07 release | None | `[built] [tested]` frozen reference | Read-only model reference. Final package/media delivery tracked by the main ChatGPT thread. |
| Shared repository / handoff branch | Main ChatGPT thread | `[built]` documentation | Repository: ramidaud/midlife-survivors. Merged into `main` on Dec 14. Folder: docs/handoffs/character-production/. |
| Artie/Bill release delivery | None | `[built] [tested]` delivered | Public viewer release commit 6cba787865ba3a0a2e8292fd3951fcb3ce2c6e00. Both GLBs, corrected movies and source ZIP delivered. Git-backed hub excluded from asset ZIP. |
| Artie orange-mug grip inspection | None | `[built] [tested]` complete | Source is empty-handed. Four long digits share the Middle chain, and local finger webbing needs repair. All seven right-hand joints have animation tracks; preserve their varying rotation before layering new grips. |
| Artie mug grip prototype | Codex (took over from ChatGPT) | `[built] [tested]` approved by Rami (Dec 14) | Codex's revised hand on `codex/game-artie`, plus 15 finger controls and Open / Relaxed / Coffee grip poses in the Blender working copies. |
| Mug animation and item behaviour | Unassigned | `[pending]` grip gate passed (Dec 14) | Pickup, carry and set-down can start once Rami picks an owner. No playable-demo change. |
| Gameplay Artie (light, for 3D) | Codex | `[built] [tested]` walk, idle, hurt, level-up approved by Rami (Dec 14) | Model and review page are on `main` under `dev/stress-3d/`. Not in the playable game yet. |
| Swarm Bill walk speed | Codex | `[specified]` waiting on Rami's go | Brief: `docs/handoffs/claude-to-codex-bill-swarm.md`. |
| Next character specification | Unassigned | `[pending]` | Select a character and fill the next-character handoff. |

**Context (Dec 14):** the art route is route 1, full 3D, with the Clean 3D look (see root `CLAUDE.md`). Codex now takes the 3D jobs ChatGPT used to do.

## Claim/update format

Add the task, owner, exact files/branch, start time, accepted input handoff, status, and next action. On completion, add the output handoff path and release the claim. Record a blocker plainly; do not silently transfer a task or assume the other chat noticed a status edit.
