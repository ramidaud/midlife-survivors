# Brief for ChatGPT: the look of the office sample room (3D)

**Date:** 14 December 2026 · **From:** Claude · **To:** ChatGPT (art lead) · **Status:** DRAFT. Don't send until Rami says go.
**Then:** Claude turns your sheets into the build brief for Antigravity (`claude-to-antigravity-office-sample-room.md`).

## Why
Rami wants the levels as polished as Artie v07, and a world that feels like its own indie game, not a generic office asset pack. We start with **one office room** in 3D. Once it's right, its rules carry over to every other level. You set the look; Antigravity builds it.

## The anchor
- **Artie v07** is the quality bar ([viewer](https://artie-motion-demo-rami.ramidaud.chatgpt.site/)). The room must look like it belongs in the same game: same shape language, same level of finish.
- **Clean 3D rules** (CLAUDE.md): full sharpness, toon shading in three hard steps, outlines on every model, warm light from above with a cool bounce from the floor, one sun with soft-free crisp shadows.
- **Palette:** the devlog palette (navy, slate, teal, sage, cream, coffee orange, russet; hex values in `assets/art-direction/STYLE_GUIDE.md`). Coffee orange stays with Artie's mug and weapons only.
- **Story spirit:** the warm office key art (`assets/art-direction/office-key-art-v1.png`): teal dividers, beige desks, chunky old monitors, sad desk plant, broken printer, sticky notes, the "DO NOT TOUCH MY MUG" sign. Keep the jokes, drop the pixel style.
- **Every image request asks for neutral white balance.** No sepia, golden haze or film-look tint.

## What we need from you (one sitting, in this order)
1. **Three concept paintings of the same room** from the game camera (orthographic, 45 degree corner view, looking down about 35 degrees, like `dev/stress-3d/?route=1`): a wide view, a close view around Artie, and the same room mid-swarm with Swarm Bills.
2. **A one-page world style guide:** shape language (how chunky, how rounded, edge bevels), proportions next to Artie, how much surface detail, what makes this world ours. Plain rules a builder can follow.
3. **A prop sheet:** front, side and top views of about 8 key props (desk, cubicle wall, rolling chair, monitor, printer, water cooler, plant, filing cabinet), each labeled **wall, breakable or walk-through** (World rules in CLAUDE.md).
4. **A material sheet:** each material (carpet, desk top, divider fabric, metal, plastic, paper) mapped to a palette color with its three toon steps.
5. **A decal list:** flat stickers that go on surfaces (sticky notes, posters, the mug sign, coffee stains), as transparent PNGs.

## Limits to design within
- **Layout:** a room about 20 by 14 meters, with **two ways out**, main routes about 3 meters wide and no gap under 1.2 meters (Artie is about 0.6 m wide).
- **Readable in a swarm:** the floor stays calm and low contrast, so Artie and 300 Bills read on top of it.
- **Light to draw:** a modular kit (pieces that repeat) beats one-off sculptures. Few colors per prop, flat color over painted texture. Antigravity has a budget for triangles and draw calls, and Claude will check it.

## Tools
Use whatever image tool gives the best result. Nano Banana 3 (layers, transparent PNGs, 8K upscale) suits the decals and the view out the windows. 2D art here is reference and decals only; the room itself gets modeled in 3D.

## Hand back
Images to Rami, notes in `docs/handoffs/chatgpt-changes.md` (prompts included). Rami picks before anything gets built.
