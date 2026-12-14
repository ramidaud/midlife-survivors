# Brief for ChatGPT: Late-Night Donut in 3D (look first)

**Date:** 14 December 2026 · **From:** Claude · **To:** ChatGPT (art lead) · **Status:** Approved by Rami (picked Donut as the next 3D villain, Dec 14).
**Then:** Rami picks a look, Claude writes the build brief, Codex builds the crowd model in the Blender Workshop (same path as Spam Likely).

## Why
Rami wants new villains in 3D and wants how they go down to be part of the fun. Swarm Bill and Spam Likely are done. The Late-Night Donut shows up at age 42 and slows Artie with sticky glaze when it touches him. Its defeat should be the best splat in the game.

## The anchors
- **The 2D Donut** (`assets/enemies/enemy-late-night-donut-source-v2.png`, attached): a chunky ring donut with pink icing, a few teal and cream sprinkles, angry eyes below the hole, stubby navy hands and feet. It rolls and bounces. Keep that character, now in 3D.
- **Swarm Bill and Spam Likely** (attached: Spam Likely's approved turnaround and a 300-enemy crowd shot) set the shape language and finish: chunky, rounded, friendly, readable at 36 px tall.
- **Clean 3D rules:** toon shading in three hard steps, outlines on every model, warm light from above with a cool bounce from the floor.
- **Palette** (hex in `assets/art-direction/STYLE_GUIDE.md`): dough in khaki #D3B78D with warm brown #A88B70 for the darker baked side, icing in donut pink #F1B5BF with warm skin #E5A995 for its shaded drips, sprinkles teal #3E7775 and cream #F2D7A1, eyes cream on navy #171C35, hands and feet navy #171C35 or slate #303750. **No coffee orange:** it belongs to Artie's mug and weapons only, so the 2D orange dough becomes khaki and brown.
- **Every image: neutral white balance.** No sepia, golden haze or film-look tint.

## What we need (one sitting, in this order)
1. **A turnaround sheet:** front, side, back and the game's three-quarter view (orthographic, 45 degrees round, about 35 degrees down), next to Swarm Bill, Spam Likely and Artie for scale. The back must read as the back at a glance (plain dough, icing drips over the top edge), so a donut walking away from the camera never looks like a blank face.
2. **Three action poses** in the game camera: rolling walk (upright ring, small bounce), **lunge** (squashed down, about to spring), and **hit** (squashed sideways, icing wobbling).
3. **The defeat, in four beats:** squish down, a big pink frosting SPLAT on the carpet, a burst of sprinkles and crumbs, and a sticky glaze puddle left on the floor that fades. The game builds this from shared particle pools, so we need the look of the splat decal, sprinkles and crumbs, not a modeled breakup.
4. **A small sticker sheet** (transparent PNGs, about 256 x 256 each): the frosting splat floor mark (in the style of Bill's red PAID stamp, a chunky toon shape, not a realistic liquid), a smaller glaze puddle, and a bite mark.
5. **Two face swaps** as flat art below the hole: grumpy (default) and smug (for the lunge).
6. **Phone and High side by side** (Rami, Dec 14: every character gets both): one three-quarter view of each, at game size and zoomed in. Same silhouette, colors and size. Phone is the simple crowd version. High adds what a desktop can afford: rounder bevels, glossy icing drips running down the sides, more and chunkier sprinkles, a baked crust ring, small crumbs on the feet.

## Limits to design within (so Codex can build it light)
- **Two versions, one design** (the game's Phone and High quality levels): Phone is the default on phones and the shipping gate; High is the default on desktops. They share size, footprint and motion, only detail differs.
- **Phone crowd model:** one piece, one material, about 800 to 1,000 triangles, colors by vertex color, no skeleton. Roll, bounce and lunge are done in the game's shader, like Swarm Bill's waddle. So: a real hole through the ring (it should read from above), blocky hands and feet with a gap between the feet, and the face as flat color on the dough.
- **High crowd model:** still one piece, one material, vertex colors and the same shader motion, up to about 4,000 triangles (hundreds are on screen at once, so not a close-up model).
- **Size:** the same height as Swarm Bill (both are 24 px in the 2D game), origin at the ground between the feet, +Y up, facing +Z.
- **Readable from above** in a crowd of 300 Bills and phones: the pink icing ring and the hole must read at 36 px, and the dough must stand out from the slate-teal office carpet (#456070).

## Hand back
Images to Rami, notes in `docs/handoffs/chatgpt-changes.md` (prompts included). Rami picks before anything gets built.
