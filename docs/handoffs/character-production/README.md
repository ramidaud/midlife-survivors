# Character production handoff hub

This folder coordinates work between ChatGPT, Claude, and a human reviewer through Markdown handoffs and a manual ownership record.

**The shared repository has been identified:** [ramidaud/midlife-survivors](https://github.com/ramidaud/midlife-survivors). This hub lives on branch `characters/production-handoffs-20261213` at `docs/handoffs/character-production/`. This session still has **no direct bridge to Claude's local disk or chat**. Git access does not automatically share chat memory, notify another agent, or execute its tasks.

## Working together

1. Read the repository-root `AGENTS.md` and `CLAUDE.md`, then [PROJECT-RULES.md](PROJECT-RULES.md) and [WORK-STATUS.md](WORK-STATUS.md). Existing root instructions remain authoritative.
2. Pull/check out the published branch in the environment doing the next task, or manually attach the relevant handoff and actual source files when that environment cannot access Git.
3. Claim a narrowly defined task and its editable files in WORK-STATUS before editing. This is a human coordination convention, **not an enforced filesystem lock**.
4. Return [a handoff](handoffs/HANDOFF-TEMPLATE.md) with artifact identity and real test evidence. ChatGPT's repository change notes belong in `docs/handoffs/*-changes.md`; this publication uses `docs/handoffs/chatgpt-character-production-changes.md`.
5. Update the status, release the claimed files, and explicitly tell the next owner which commit/handoff to read. A Markdown edit alone does not notify another chat.

For concurrent implementation, use separate branches/worktrees and review changes before merging. Do not overwrite another owner's files or assume that two copies of a repository are synchronized. This initial publication changes handoff documentation only; root instructions and game code remain untouched.

## Current handoffs

- [Artie → Claude](handoffs/Artie-to-Claude.md): approved character and expression system; optional creative review.
- [Bill → Claude](handoffs/Bill-to-Claude.md): approved invoice enemy, paper animation and release checks.
- [Artie mug handling → ChatGPT](handoffs/Artie-Props-to-ChatGPT.md): current authorized static grip task, with the required approval gate before animation.
- [Next character → ChatGPT](handoffs/Next-Character-to-ChatGPT.md): fill-in specification for a future build.

Start with [the character prompt kit](Midlife-Survivors-Character-Prompt-Kit.md) and [the one-page Claude-to-ChatGPT handoff](Claude-to-ChatGPT-Handoff.md), both included here.

## Assets and status

This hub contains no model binaries. Character records link the public animation Site's staged download paths and give verified candidate hashes. Those new downloads remain **pending deployment** in this snapshot; verify availability and hash before use. Blender/source-kit bundle links must be supplied by the release owner rather than invented.

| Tag | Meaning |
|---|---|
| `[specified]` | A requirement, design, or proposed implementation. |
| `[built]` | A real artifact exists; record its path and, for approved models, hash. |
| `[tested]` | A named check actually ran against an identified artifact, with results. |
| `[pending]` | Work, verification, delivery, or access remains unfinished. |

A built file is delivered only when the recipient can access it. A render does not establish a rig, settings do not establish live physics, and a sprite atlas does not establish an editable 2D skeleton.
