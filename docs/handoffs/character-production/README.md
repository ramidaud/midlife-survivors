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

This hub contains no model binaries. The approved release is public: [Artie viewer](https://artie-motion-demo-rami.ramidaud.chatgpt.site/) and [Bill viewer](https://artie-motion-demo-rami.ramidaud.chatgpt.site/bill). Character records link the deployed GLBs and identify their hashes. Release commit `6cba787865ba3a0a2e8292fd3951fcb3ce2c6e00` was published on 13 December 2026; both public pages and native video playback were checked without sign-in. WebGL is unavailable in the review browser, so that session did not establish GPU rendering or phone performance.

The complete `Artie-Bill-Production-Kit.zip` (52,946,258 bytes, SHA256 `83d9fbedcda86c6cef1587e59585d10f6c8bd417b62517867f2a50784a3785ae`) and `Character-Production-Guide.md` have been delivered to Rami in ChatGPT. Ask him to place the downloaded source bundle in the local project asset folder if you need editable Blender files. The bundle is not committed to this repository and its ChatGPT download is not a public Site URL. Mug work is separate from this approved release.

| Tag | Meaning |
|---|---|
| `[specified]` | A requirement, design, or proposed implementation. |
| `[built]` | A real artifact exists; record its path and, for approved models, hash. |
| `[tested]` | A named check actually ran against an identified artifact, with results. |
| `[pending]` | Work, verification, delivery, or access remains unfinished. |

A built file is delivered only when the recipient can access it. A render does not establish a rig, settings do not establish live physics, and a sprite atlas does not establish an editable 2D skeleton.
