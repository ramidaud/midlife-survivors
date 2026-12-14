# Handoff : Bill reference and creative review

**From:** ChatGPT · **To:** Claude, when connected or manually supplied · **Date:** 13 December 2026

**State:** `[built] [tested]` v07 model and public delivery. Source bundle delivered to Rami; Claude's local source access remains a separate setup step.

## Approved inputs and identity

Bill is the plain walking invoice: cream paper body, actual folded front-right corner, navy graphic eyes and angry brows, gritted teeth, orange cheeks, sage invoice markings, short cream limbs, fists and rounded feet. Preserve the front/back asymmetry and readable paper silhouette. The separate medical-character upload was not converted into Bill.

Deployed public references, verified on 13 December 2026:

- [Bill GLB](https://artie-motion-demo-rami.ramidaud.chatgpt.site/assets/bill/Bill-Expression-Rig.glb)
- [Character manifest](https://artie-motion-demo-rami.ramidaud.chatgpt.site/assets/bill/character-manifest.json)
- [Expression presets](https://artie-motion-demo-rami.ramidaud.chatgpt.site/assets/bill/presets.json)
- [Bill viewer](https://artie-motion-demo-rami.ramidaud.chatgpt.site/bill)

Editable Blender/build scripts/configuration and QA are in `Artie-Bill-Production-Kit.zip`, delivered to Rami in ChatGPT. Have him download/extract it into the local project folder when needed. The source bundle is not committed here. The public [movement movie](https://artie-motion-demo-rami.ramidaud.chatgpt.site/assets/bill/Bill-Movement-Preview.mp4) is 6.7 seconds, 512 by 640, with corrected framing through the final Defeat pose (SHA256 `2dbd9820523b07e4f814d429ebfd5d983aed7c8a6da2eeaebba62cee7630f88d`).

Approved v07 GLB SHA256: `c33f75223456b75d256054fa6e8a286a5b6d623338ca2d7cca44d12694c6905f`. Verify download availability and hash before work.

## Built and tested

`[built]` A paper/limb skeleton, geometric face and markings, real lids and mouth interior, 12 facial channels, and Idle (2 s), Stomp (1.2 s), Attack (1 s), Hit (0.6 s), Defeat (1.5 s). Idle/Stomp loop; Defeat holds its collapsed end pose. Bill has graphic eyes and no eye-aim system.

`[tested]` Export review included 383 half-frame poses, connected paper/lid/mouth seams, planted-contact tolerance, loop endpoints, and fold clearance. Full-blink probes all hit lid/crease geometry at Idle, Attack and extreme Defeat after a targeted attachment correction. Final visual proofs confirm closed lines and attached facial geometry.

Two caught defects were corrected: a folded corner that passed through the back during Defeat, and a small eye leak when blinking during the strongest bend. Preserve these fixes when proposing variants.

## Interpretation and next use

`[specified]` Treat Bill as a reference for related paper characters such as Late Fee or Inbox Imp. Reusing channel names does not make another anatomy automatically compatible. Refit landmarks, skinning, fold clearance and expressions for changed proportions.

The clips are authored skeletal motion. Attack includes a small forward hop/lunge; Hit includes a backward recoil slide. Runtime collision/physics, sprite atlases, native 2D rigs, AI and production crowd/device profiling remain separate tasks.

**Ownership:** approved model files are read-only references. Claude may return a creative/specification packet; no binary edit or publication is assigned here. The shared repository is identified; direct local-disk/chat access to Claude is not established.
