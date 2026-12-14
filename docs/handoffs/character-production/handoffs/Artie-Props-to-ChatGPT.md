# Handoff : reusable Artie prop handling, starting with the orange mug

**From:** User brief via ChatGPT · **To:** ChatGPT implementation · **Date:** 13 December 2026

**State:** `[specified] [pending]`; static grip construction and two-angle proofs are authorized. Source/hand inspection is complete; a separate mug v01 exists and the derivative hand work is underway. No approved grip or prop interaction animation exists yet.

## Goal and constraints

Build a reusable item-handling system in an **isolated test scene**. Start with Artie's orange mug. Keep the approved [Artie GLB](https://artie-motion-demo-rami.ramidaud.chatgpt.site/assets/Artie-Expression-Rig.glb) and editable Blender release unchanged. The public GLB is deployed. Editable source files are in the source bundle delivered to Rami; obtain/extract that bundle before treating it as a local project source. Do not change the playable demo.

## Gate 1 : fit and approve the grip

- Empty-handed default; mug is a separate item asset.
- A hand socket and a grip socket located inside the mug handle.
- Fingers visibly through the handle, thumb resting on top, and a relaxed wrist.
- Two close-up views that clearly show the grip and contact surfaces.
- **Obtain the user's grip approval before authoring pickup, held idle, walk/run, or set-down animation.** Internal checks do not replace this approval.

Inspection is complete: the approved source is already empty-handed. Four long fingers share the three-joint Middle chain, and parts of the finger mesh remain joined too far below the webbing. The derivative needs local webbing repair and independent digit controls. Preserve the palm/wrist/thumb and recognizable shape. Retain the original joints/actions and map their time-varying skin transforms to the new bind frames before layering a grip. The original Hand/Middle/Thumb joints all have TRS tracks, with real rotation changes across Idle, Walking and Running. A fixed rest curl would lose existing motion. All construction stays in the separate working copy.

## After the grip is approved

`[specified]` Build pickup → held idle → walk/run → set-down. Loose items use the selected live physics system; held items are driven by the hand attachment. Make the handover between these authorities explicit. Verify a close-up view and the current game camera reference: 45° yaw, 30° elevation, 2× scale, Artie height 64 world pixels, and a 440×956 phone reference. This camera context was read from the current repository and is recorded in the isolated workspace's game-camera-reference.json; actual phone testing is separate.

`[specified]` Define an item template with model/pivot, collider, grip socket/pose, attachment hand, pickup/release events, and effect-event data. Separate reusable item behaviour from the mug-specific mesh and fitted grip.

`[specified]` Coffee Splash is an automatic, separate effect event. No attack button and no fluid simulation are requested. Do not describe authored splash motion as simulated fluid.

## Pending outputs and evidence

| Item | Status | Acceptance |
|---|---|---|
| Hand/source inspection | `[built] [tested]` complete | Topology and all original right-hand animation tracks inspected; derivative repair requirements recorded above. |
| Grip prototype and two views | `[built] [pending]` construction | Separate hollow orange mug v01 with joined handle and sockets exists. Hand repair/fitted grip and two actual-export close-ups are still pending. |
| Item configuration and state transitions | `[pending]` | Clear loose/held authority, collider and grip/effect definitions. |
| Interaction clips/test scene | `[pending]` | Build only after the grip gate; show contacts and attachment through all requested motions. |
| Phone-scale isometric review | `[pending]` | Readability and behaviour in the specified view; device testing reported separately. |

**Next owner:** claim a scoped working-copy path in WORK-STATUS. The user has authorized static grip construction and two-angle proofs. Read-only inspection is complete and was not a user approval gate. The user gate applies before pickup/carry/set-down animation. No approved-release edits or playable-demo modifications.
