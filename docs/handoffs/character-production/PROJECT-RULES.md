# Project rules

## Scope and source of truth

Read the repository-root AGENTS.md and CLAUDE.md first. Use the user's current instructions, the supplied Midlife-Survivors-Character-Prompt-Kit.md, the accepted character handoff, and actual approved assets. Preserve each character's silhouette, proportions, palette, anatomy, asymmetry, and named control contract. Record proposed changes before treating them as approved design.

Keep original uploads and approved releases intact. Develop changes in a named working copy. ChatGPT repository notes belong in docs/handoffs/*-changes.md. This hub supplements existing root instructions; it does not replace them or grant new access, publishing permissions, or tool capabilities. Existing user authorization carries forward; explicit user review gates remain binding.

## Manual ownership

Read and update [WORK-STATUS.md](WORK-STATUS.md) before editing. Claim the specific files and task, not the entire project without need. Do not edit a file claimed by another owner. Split independent tasks across files or use separate Git branches/worktrees when available. If ownership overlaps, stop edits to the affected files and resolve the overlap with the other owner or user. The table does not technically prevent races or enforce locks.

At handoff, record the output files, changes, test evidence, remaining work, and next owner; then release your claimed files. Do not assume another chat has seen the update. A human message or an explicitly configured integration must deliver the handoff.

## Evidence and terminology

Use `[specified]`, `[built]`, `[tested]`, and `[pending]` accurately. Record tool/version and artifact identity for material tests. Report failures and test limitations. Reopen the actual export; do not substitute a source viewport or a generated concept image for export validation.

Anatomical left/right means the character's own sides. Keep rigid accessories rigid. Test blinks and mouth movement with body animation, shared surface seams, contacts, loop endpoints, and extreme bends. A successful neutral pose alone does not establish that mixed animation works.

Sprites are baked frames/atlases. A native editable 2D rig requires its own working project, layers, pivots, and controls. Authored animation is distinct from live collision/cloth/rigid-body physics. Mobile and crowd performance require measurements on the target setup; do not infer them from polygon count alone.

## Current Artie prop task : explicit gate

The user has authorized static grip construction and two-angle proofs. The approved Artie release remains unchanged. The explicit new prop task permits this isolated 3D experiment despite the older game-project rule parking 3D work; it does not authorize changing the playable game. Work in an isolated test scene, with an empty-handed default and a separate orange mug. Fit a hand socket and a socket inside the mug handle; show fingers through the handle, thumb on top, and a relaxed wrist.

**Produce two-angle grip close-ups and obtain the user's grip approval before authoring pickup, held idle, walk/run, or set-down animation.** Do not treat internal QA as that user approval.

After approval, implement the reusable interaction: loose items use the selected physics system, held items follow the hand attachment, and pickup/set-down transitions are explicit. Include close-up and phone-scale isometric review. The item specification includes collider, grip, and effect-event data. Coffee Splash is an automatic, separate effect event; no attack button or fluid simulation is requested. Do not modify the playable demo for this task.
