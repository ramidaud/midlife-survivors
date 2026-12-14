# Artie: orange mug grip review

Date: 2026-12-13

Status: **approved (Rami, Dec 14).** v17 went back for smoothing; Codex rebuilt the hand (continuous sculpt, blended wrist, individually posed fingers, shorter handle) on `codex/game-artie`, and Rami approved that revised grip. Pickup, carry and set-down animation can start; gameplay motion approval is still separate.

## Purpose

This handoff records the first approval stage of Artie's reusable prop system: a convincing static grip on his separate orange coffee mug. Rami requested two close-up angles before pickup and carry animation. That approval gate remains in place.

Claude is the lead developer. ChatGPT supplies art and design work through Rami. This handoff does not authorize changes to the playable demo or repository.

## Design and repair

Artie is empty-handed by default. The mug is its own asset. The intended hold places three curled fingers through the handle opening, the little finger beneath it, and the thumb on the upper curve. The wrist stays relaxed.

The original hand drove the long fingers together and its inner webbing folded during a convincing curl. The repair gives the long fingers separate controls and clean surfaces, with a local corrective for this grip. The original Artie source remains preserved. His existing body, clothes, textures and facial design are the reference, rather than a new character redesign.

The mug uses coffee orange, cream and russet from the supplied palette. Artie's existing skin and texture colours follow Rami's specific instruction to keep his appearance. A strict palette reduction of those existing textures would need separate direction.

## What the review images prove

The images are rendered from the exported 3D assets posed in Blender. They show the actual hand and handle surfaces from opposite sides. They contain no image-generation reconstruction or paint-over of the grip.

The close-ups let Rami inspect finger placement, thumb contact, wrist shape, handle clearance and visible surface defects. They do not establish how the mug behaves during a pickup or run. Those tests follow approval of the static pose.

The matching prompt text files state that no text-to-image generator was used. They record the render brief, exact command, camera transforms, source hashes, lighting, renderer and colour settings. These are review renders with opaque white backgrounds, rather than transparent game sprites.

## Technical status

The separate mug and named hand/handle attachment points have been built. The static pose has also been reconstructed in a Three.js loader check. The checked revision matched 233 independently evaluated hand vertices to within approximately 0.0013 mm, and the two attachment points aligned. That result verifies the static reconstruction; it is not a test of live physics or a completed pickup animation.

The selected v17 revision corrects invalid texture coordinates on repaired inner-hand faces. An exact comparison of all 884 exported data accessors confirmed that only one UV accessor changed from the checked v16 asset. Geometry, skin weights, facial data, joint motion, sockets and the grip pose remain identical, so the static reconstruction result carries over. The two final colour renders were then checked separately for visible artifacts.

The local item interface specifies one owner of an item's pose at a time: physics while loose and the hand while held. Its generic attachment, release and effect markers remain separate from final animation timings. The current game camera, scale and phone target still need confirmation from Claude before a true game-scale motion proof.

## Approval and next stage

Rami should judge whether the handle looks held, whether the fingers and thumb are convincing, and whether the wrist feels natural. User approval remains distinct from internal technical checks.

After grip approval, the authorized next stage is an isolated pickup, held idle, walk/run and set-down sequence. It must show the same sequence close up and at the confirmed isometric game scale in a phone-sized frame. The mug should use simple loose-object physics and hand-driven movement while held.

Coffee Splash stays automatic and separate from the mug attachment. No new attack button or fluid simulation is requested. The motion test needs Rami's review before any playable-demo integration.

## Delivery and transfer

Rami passes the review packet to Claude manually. The assistants are not working in the same local folder. The complete character transfer should include the current Artie and Bill assets, their editable sources and previews, the selected mug/hand revision, reusable item templates, verified decisions and a file manifest. Older failed grip experiments should be labelled as superseded rather than mixed into the active assets.

A project handoff can preserve the available files and decisions. A literal transcript requires Rami to supply an exported or copied conversation. Proposed asset destinations and historical camera values should be confirmed by Claude.

This Markdown file is intended for `docs/handoffs/`. Review images and their matching render records are intended for the proposed folder `docs/handoffs/artie-mug-grip/`.

## Selected proof files

| File | Purpose |
| --- | --- |
| `artie-mug-grip/artie-mug-grip-opening-v17.png` | Actual model close-up |
| `artie-mug-grip/artie-mug-grip-opening-v17-prompt.txt` | Exact render brief and provenance |
| `artie-mug-grip/artie-mug-grip-thumb-v17.png` | Actual model close-up |
| `artie-mug-grip/artie-mug-grip-thumb-v17-prompt.txt` | Exact render brief and provenance |

Each PNG is 1024 x 1024 pixels, one still frame, rendered at 2x the intended 512 x 512 review display. The background is opaque white. This is review scale, not confirmed game scale.

## Source identities for these renders

- Derived Artie hand asset: `/workspace/scratch/9b52a4a24409/artie-props/review-v17/Artie-Grippable-Hand.glb`; SHA-256 `191521ed13e7f2865f4bc223f161c882cbe896d40c8cc6b25796bfc108bc1077`.
- Separate mug asset: `/workspace/scratch/9b52a4a24409/artie-props/mug/v03-palette/Orange-Coffee-Mug.glb`; SHA-256 `ecfa77ed2b20e20b8a46ed24326665be8d9424b366c3e314cfc8b5b97a05267a`.

These source paths identify the hosted build that produced the proofs. The review ZIP contains images and documentation; the models, editable scenes and reusable item files belong in the larger asset transfer.
