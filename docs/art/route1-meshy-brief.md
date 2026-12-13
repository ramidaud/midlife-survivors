# Route 1, step 3: the hero and a Bill in 3D (Meshy brief, Dec 13 2026)

Goal: two real 3D models for the route 1 test at midlifesurvivors.com/dev/stress-3d/?route=1, so Rami can judge full 3D with real characters instead of boxes. This also tells us how long one character takes, which is the real cost of route 1.

Two models: **the 9-to-5er** (the hero) and **a Bill** (the basic enemy). Reference sprites, enlarged 10x: `docs/art/route1-meshy/hero-9-to-5er-sprite-x10.png` and `bill-sprite-x10.png`.

## Why two steps
The sprites are tiny (56 x 60 and 32 x 36 pixels). Fed straight into Meshy they tend to come out blocky. A clean concept picture made from each sprite first gives Meshy much more to work with.

## Step A: a clean concept picture in ChatGPT (one per character)
Upload the enlarged sprite with the prompt below.

### The 9-to-5er
```json
{
  "task": "Character concept sheet for a 3D model, based on the attached pixel-art sprite. Keep his design, colors and proportions; make it clean and detailed.",
  "subject": {
    "who": "The 9-to-5er, a tired but friendly office worker in his mid 40s, the hero of a comedy game about surviving midlife",
    "build": "average height, a little soft around the middle, slightly oversized head and hands for a chunky stylized game look (about 4 heads tall)",
    "face": "light peach skin tone, rosy cheeks, round friendly face, slightly sleepy eyes, small smile, light stubble",
    "hair": "messy medium-length chestnut brown hair sticking up on top, a little gray at the temples",
    "glasses": "thick black rectangular glasses",
    "clothes": {
      "shirt": "cream short-sleeve button-up office shirt, slightly untucked on one side, a pen in the chest pocket",
      "tie": "rust-red tie, loosened",
      "pants": "khaki-orange slacks with a brown belt",
      "shoes": "brown work shoes"
    },
    "prop": "a coffee-orange mug in his right hand"
  },
  "pose": "A-pose (arms angled down about 45 degrees, legs slightly apart), standing straight, facing the viewer",
  "views": "two views side by side: front and back, same scale, full body, feet visible",
  "style": "stylized 3D game character, clean shapes, flat colors with soft shading, no outlines, like a modern indie survivors game",
  "palette": "navy #171C35, slate #526078, teal #3E7775, sage #83A89A, cream #F2D7A1, coffee orange #EF9347, russet #874C3B, skin #E5A995",
  "background": "plain white, no shadow on the floor, no text",
  "color": "neutral white balance, no sepia, no golden haze, no film-look tint"
}
```

### A Bill
```json
{
  "task": "Creature concept sheet for a 3D model, based on the attached pixel-art sprite. Keep its design and colors; make it clean and detailed.",
  "subject": {
    "who": "A Bill: an angry unpaid invoice that walks, the most common enemy in a comedy game about midlife",
    "body": "a thick sheet of cream paper standing upright, slightly curled, top-right corner folded down, about as tall as a child's knee in the game world",
    "face": "on the front of the paper: angry slanted eyebrows, small furious eyes, a gritted mouth, rosy orange cheeks",
    "markings": "sage-green printed lines of text and a little total box below the face, like an invoice",
    "limbs": "short stubby paper arms with little fists, two short legs with rounded feet, all the same cream paper"
  },
  "pose": "standing straight, arms slightly out from the body, facing the viewer",
  "views": "two views side by side: front and back, same scale, full body",
  "style": "stylized 3D game creature, chunky simple shapes, flat colors with soft shading, no outlines",
  "palette": "cream #F2D7A1, paper white #FFF0CF, sage #83A89A, coffee orange #EF9347, russet #874C3B, navy #171C35",
  "background": "plain white, no shadow on the floor, no text",
  "color": "neutral white balance, no sepia, no golden haze, no film-look tint"
}
```

Pick the version that looks most like the sprite. Crop it to the front view for Meshy.

## Step B: Meshy (Image to 3D)
Upload the front view from Step A.

| Setting | The 9-to-5er | A Bill |
|---|---|---|
| Mode | Image to 3D | Image to 3D |
| Pose | A-pose (for rigging) | as is |
| Symmetry | on | on |
| Target polycount (Remesh, triangles) | about 5,000 | about 800 |
| Texture | on, 2K is plenty | on, 1K is plenty |
| PBR maps | off (the game lights it with its own stepped shading) | off |
| Rig | yes, humanoid | no (I animate its waddle in code, so 300 of them stay cheap) |
| Animations | walk, run, idle, and a hit reaction if offered | none |
| Export | GLB | GLB |

Why those budgets: Meshy's own guide suggests about 5,000 polygons for a mobile game character. A Bill has to be much lighter because up to 300 are on screen at once: 300 x 800 is about 240,000 triangles, which the phone test suggests is fine.

## Step C: send me the files
- `hero-9-to-5er.glb` (rigged, with its animations)
- `bill.glb`
- Also: roughly how long each one took you, start to finish. That is the number that decides whether route 1 is realistic for every character, enemy and boss.

Then I put them into the route 1 example with Clean 3D and Chunky 3D looks, the camera turning, and the swarm, as "Route 1, real models" on /dev/routes/.
