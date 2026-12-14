# Brief for ChatGPT: Spam Likely in 3D (look first)

**Date:** 14 December 2026 · **From:** Claude · **To:** ChatGPT (art lead) · **Status:** DRAFT, waiting on Rami's review before it goes out.
**Then:** Rami picks a look, Claude writes the build brief, Codex builds the crowd model after gameplay Artie passes.

## Why
Rami wants new villains in 3D and wants how they go down to be part of the fun. Spam Likely is next after Late Fee (Rami's pick, Dec 14): the phone that creeps up, rings, then dashes at you in a straight line. Swarm Bill is the template: one light crowd model, many on screen.

## The anchors
- **The 2D Spam Likely** (`assets/enemies/enemy-spam-likely-source-v2.png`, attached): a chunky slate phone, dark screen with angry cream eyes, red decline and green accept buttons on the screen, stubby navy arms and legs. Keep that character, now in 3D.
- **Swarm Bill** (`studio/3d/` Bill-Swarm.glb, attached screenshot) and **Artie v07** set the shape language and finish: chunky, rounded, friendly, readable at 36 px tall.
- **Clean 3D rules:** toon shading in three hard steps, outlines on every model, warm light from above with a cool bounce from the floor.
- **Palette** (devlog palette, hex in `assets/art-direction/STYLE_GUIDE.md`): body in slate #303750 and #526078, screen navy #171C35, eyes cream #F2D7A1, decline button russet #874C3B, accept button teal #3E7775. **No coffee orange** on him: it belongs to Artie's mug and weapons only (the 2D call icon was orange; make it teal).
- **Every image: neutral white balance.** No sepia, golden haze or film-look tint.

## What we need (one sitting, in this order)
1. **A turnaround sheet**: front, side, back and the game's three-quarter view (orthographic, 45 degrees round, about 35 degrees down), next to Swarm Bill and Artie for scale.
2. **Three action poses** in the game camera: creeping walk, **ringing** (shaking, screen lit, little "ring" wobble with no text or lines in the art), and **dashing** (leaning hard forward, legs a blur of stubby feet).
3. **The defeat, in four beats** (Rami's decision Dec 14: defeats are a big part of the fun): ringtone cuts off, the screen flashes "CALL ENDED", the case cracks, and he bursts into a few chunky plastic chips. The game builds this from shared particle pools, so we need the look of the chips and the floor mark, not a modeled breakup.
4. **A tiny sticker sheet** (transparent PNGs, about 256 x 128 each): the "CALL ENDED" floor mark in the style of Bill's red PAID stamp, and a cracked-screen overlay.
5. **Two face swaps** as flat screen art: grumpy (default) and furious (for the dash).

## Limits to design within (so Codex can build it light)
- **Crowd model:** one piece, one material, about 800 to 1,000 triangles, colors by vertex color, no skeleton. Walk, ring and dash are done in the game's shader, like Swarm Bill's waddle. So: simple blocky limbs with a gap between the legs, and the face as flat color on the screen.
- **Size:** about Bill's size (22 px in the 2D game vs Bill's 24): about 0.45 m tall, same scale as Swarm Bill, origin at the ground between the feet, +Y up, facing +Z.
- **Readable from above** in a crowd of 300: the lit screen and the two buttons must read at 36 px.

## Hand back
Images to Rami, notes in `docs/handoffs/chatgpt-changes.md` (prompts included). Rami picks before anything gets built.
