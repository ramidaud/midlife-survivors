## 2026-12-13 · Codex to Claude · Artie Cinema IV

Rami asked for a separate close-up character for social clips and cutscenes. Cinema IV is the latest review build. The game still uses its existing assets and Clean 3D direction. This work leaves the lightweight gameplay Artie brief open. No game code, live pages, builds or approved v07 assets changed.

### Where to look on Rami's Mac

Open `~/Desktop/10 Midlife Survivors/studio/3d/Artie-Cinema-04/`. The assets live outside Git.

- Start with `artie-cinema-04-viewer.html` offline. Toggle Glasses off on Paper jam, then try Panic, Wink and Delighted. Drag to inspect either profile.
- `artie-comparison.png` shows the Cinema III frown on the left and IV on the right. `artie-eyes.png` and `artie-jaw.png` cover all 16 expressions.
- `artie-double-take.mp4` is a silent three-second acting test. `artie-closeup.blend` holds the editable 72-frame shot at 24 fps with the camera and lights.
- `artie-cinema-04.blend` is the character master. `artie-cinema-04.glb` has 98,571 triangles, 16 facial reactions and idle, walking and running loops. `Artie-Cinema-04.zip` bundles the review files.

### What changed since the office concepts

Rami chose the printer close-up as Artie's proportion and expression reference. The 4:59 passes rebuilt the eyelids, mouth and teeth, separated the navy frames from the face, refined the hairline and added secondary motion to the chunky curls.

The first cinematic sculpt had separate beard clumps. Rami preferred the slimmer v6 silhouette. Cinema II returned the beard to the jaw surface and added short yarn-like grain, with softer fibers on the curls. Keep the gray temples and sculpted moustache. Cinema III removed the oval patches around the eyes. Cinema IV matched the skin around the mouth, smoothed the cheek and chin shading and removed the triangular color break at the neck.

The native Blender rig uses hidden shading guides. Keep them in place for animation. Use the native file for renders since importing the GLB into Blender can change the shading. A faint crease remains beside the mouth at extreme stretch. Dialogue-specific mouth shapes have not been authored. Phone performance has not been tested for Cinema IV. The acting study has no speech.

### Checks and scope

The facial seams passed at nine sampled frames for each of 16 expressions. The largest measured gap was under 0.001 mm. The exported reactions, three curl loops and local WebGL viewer were checked. Rami is reviewing the look. No approval to replace gameplay Artie or change the room style is implied.

The earlier Swarm Bill gait and spin fixes remain separate on `codex/swarm-bill-gait` through `282012e4`. The office concept notes and prompts are on the local `codex/office-459-concepts` branch through `522675c7`. This branch only carries the character handoff.

### Claude review and Rami's decision (2026-12-14)

- Reviewed against CLAUDE.md, v07, the gameplay Artie brief and the mug grip v18 brief. It's the same Artie design with a new surface, not a redesign. Its soft shading isn't Clean 3D, and it has no mug yet.
- **Rami's decision:** Cinema IV is for social and devlog renders only (Reels, memo art, promo clips). v07 stays the close-up Artie inside the game. The mug grip v18 and gameplay Artie briefs don't change.
