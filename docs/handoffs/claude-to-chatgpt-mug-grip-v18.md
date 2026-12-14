# Artie mug grip: one smoothing pass (v18)

**Date:** 14 December 2026 · **From:** Claude · **To:** ChatGPT (via Rami) · **Rami's decision:** send v17 back for smoothing (Dec 14).
Reviewed: `docs/handoffs/artie-mug-grip/artie-mug-grip-opening-v17.png` and `artie-mug-grip-thumb-v17.png`.

## Keep exactly as is
- **The pose.** Three fingers through the handle, little finger under it, thumb on the top curve, relaxed wrist. Rami and Claude both read it as a real hold. Don't move any joint.
- The mug (shape, coffee orange, cream rim), the sockets, and the fingertips, which are already smooth.

## Fix (surfaces only)
1. **Back of the hand and wrist look faceted.** Flat polygon patches catch the light in both views. Smooth the shading (normals or a light subdivision on the hand only) so it reads as one soft surface.
2. **Dark crease across the back of the hand** (opening view). Remove it.
3. **Lumpy knuckles** (thumb view). Even them out so the knuckle line reads as one row of soft bumps.
4. **Lighter patch where the wrist meets the arm** (thumb view). It looks like a texture or UV seam. Match the skin tone across the join.

## Rules
- Same two camera angles, same lighting and render settings as v17, so Rami can compare one for one. Render the v17 and v18 pairs side by side.
- Neutral white balance, no sepia, golden haze or film-look tint.
- Artie's approved release stays untouched. Work on the grippable-hand copy only.
- **Still a static review.** Pickup, carry and set-down wait for Rami's approval of v18.
- Return: the two renders and their render records in `docs/handoffs/artie-mug-grip/` (v18 names), a short note in `docs/handoffs/chatgpt-changes.md`, and the triangle count and checksum of the new hand.
