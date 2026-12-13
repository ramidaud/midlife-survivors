# ChatGPT: Character Prompt Kit (filed Dec 13, 2026)

Written by ChatGPT, dropped in by Rami on Dec 13. Kept below as received. **Read Claude's corrections first;** they win where the two disagree.

## Claude's corrections (Dec 13, Rami's OK to file)
- **Nothing here is decided yet.** The kit assumes a 3D runtime (three.js, Blender, Rapier). CLAUDE.md still says 2D only, and the art route (full 3D, 3D rooms with pixel characters, or rendered pixel art) is still open. The "one 3D master, 2D sprites rendered from it" idea holds up whichever route wins, so models made from this kit stay useful.
- **Triangle budgets for swarms are too high.** 5,000-15,000 per common enemy times 300 on screen is 1.5-4.5 million triangles. Use about 800-1,500 for swarm enemies, 3,000-5,000 for bruisers and elites, 5,000-10,000 for heroes and bosses, then profile on Rami's phone (the Dec 13 swarm test held 60 fps at 300 Bills with cheap Bills).
- **No Rapier.** Gameplay collision stays the game's simple flat collision whatever the art route. Secondary motion (bells, socks, paper) is visual only.
- **Scale the rig to the screen size.** Full facial channels, eyelids and mouth interiors for the hero and bosses only. A swarm enemy is about 36 px tall on screen: rigid parts plus two or three swapped faces is enough. Directions: 4 for swarm enemies, 8 for heroes and bosses.
- **Roster notes:** Late Fee already exists (second enemy in `src/data/enemies.js`); treat the kit's version as a redesign idea, not a new enemy. "The Meeting That Could Have Been an Email" overlaps Calendar Invite. Med Bill fits the planned hospital stage, Laundry Lump the home stage, and The Middle Manager the office (office bosses are office-only and the office needs new ones).
- **Jules, the Shutterbug: parked, not canon.** Rami doesn't know where Jules came from. A photographer hero with a camera clashes with Rami's own planned playable character (unlocked by finding his camera in the Maple Hollow house). Don't build Jules unless Rami says so.
- **"Artie"** is the hero's lore name (Arthur "Artie" Pendelton in `src/data/lore.js`), so scales relative to Artie are correct.
- **First test:** run the kit on Bill (already being made in Meshy for the route 1 test, see `docs/art/route1-meshy-brief.md`) before any new character. Then Deadline, Subscription Leech and Laundry Lump.

---

# Midlife Survivors — Character Prompt Kit

**Production brief v1 · 13 December 2026**

Use this with Claude to turn one character idea into a coordinated set of visual prompts and build specifications. The purpose is consistent, testable assets for the same game. A single brief can describe the whole package; images, meshes, rigs, sprites and runtime physics remain different deliverables.

## Characters to develop next

These are proposed original characters, not established game canon.

| Character | Visual identity | Gameplay role | Signature movement | Useful rig family |
|---|---|---|---|---|
| **Deadline** | Chunky navy alarm clock, cream face, rust hands, two brass-like bells, short cream legs | Charger; pauses before a sudden rush | Bell tremble, winding crouch, frantic feet, hard stop | Rigid prop with articulated limbs |
| **Subscription Leech** | A curled cream receipt ribbon with sage bands, tiny angry face and orange renewal tab | Persistent pursuer; briefly drains a resource on contact | Accordion crawl, coil, spring and recoil | Segmented ribbon |
| **Laundry Lump** | A squat sage laundry basket overflowing with a few large, distinct garments; two sock arms and broad feet | Slow bruiser; pushes through crowds | Uneven waddle, heavy slam, delayed sock flop | Body rig plus a few secondary joints |
| **Inbox Imp** | A thick cream envelope, navy face, orange notification seal and little folded paper wings | Fast swarmer | Flutter, dart, indignant recoil, paper collapse | Paper family related to Bill |
| **Late Fee** | A smaller crumpled Bill with a bold rust stamp-shaped marking | Fast elite Bill variant | Nervous shuffle, sudden leap, furious stamping | Reuse Bill's rig and alter proportions carefully |
| **Buffer, the Wi-Fi Gremlin** | A squat navy router with sage indicator dots, two cream antenna horns and short cable limbs | Support enemy with a clearly telegraphed slowing pulse | Antenna twitch, searching head tilt, pulse wind-up | Rigid body with flexible accessories |
| **Med Bill** | The supplied folded-paper head, pink/lavender medical outfit and clipboard | Support enemy or specialist encounter | Clipboard tap, brisk shuffle, fussy inspection | A separate compact humanoid; preserve the uploaded design |
| **The Middle Manager** | Four-head-tall office figure with a broad tie, angular shoulders, clipboard and painfully composed smile | Boss; summons lesser office enemies | Point, stamp, dismiss, lose composure | Artie's humanoid family with individually fitted face |
| **The Meeting That Could Have Been an Email** | Floating conference monitor with a readable face, small speaker feet and a thick cable tail | Arena boss; projects attack lanes | Slow swivel, screen-expression change, cable snap | Screen/prop rig; effects kept separate |
| **Jules, the Shutterbug** | Soft-bodied adult in a teal jacket, large rectangular camera and sensible shoes | Playable hero; flash stun and precision attacks | Camera raise, braced shutter press, hurried sidestep | Humanoid rig with a separate camera socket |
| **Sam, the Multitasker** | Adult in a sage hoodie, chunky sneakers and an asymmetric orange cross-body bag | Playable hero; utility and recovery | Bag rummage, snack toss, exhausted victory | Humanoid rig with bag attachment |

**Recommended next three:** Deadline, Subscription Leech and Laundry Lump. They test three different movement systems and give the enemy roster distinct silhouettes. Late Fee and Inbox Imp are economical additions once Bill's paper rig is established.

## Decide what “2D and 3D” means

For this project, the recommended default is **one approved 3D character, one working 3D rig, and 2D animation frames rendered from that same character**. This keeps the clothes, proportions, face, asymmetry and movement consistent across the two presentations.

Rendered sprites are baked animation, not an editable 2D skeleton. If an editable 2D rig is required, request it as an additional package: separated art layers, joint pivots, hidden overlap areas, draw order, constraints and an actual project in the selected 2D animation tool. Do not call a sprite atlas “rigged 2D.” Choose the target 2D tool before promising a native project file.

## Copy this production brief into Claude

```text
Act as the character art director and technical animation lead for Midlife Survivors, an original comedy game about ordinary adult life becoming a survival game.

Turn the CHARACTER CARD below into a complete, coherent character production package. Use one approved design throughout. Make the character charming, expressive and readable during gameplay, with a polished stylized indie-game finish.

OUTPUT SCOPE
First provide the production brief and the separate prompts/specifications needed by the appropriate tools. If your current environment can create actual assets, create only files it can genuinely produce and validate them. State clearly which deliverables are specifications, which are generated images and which are working assets. Never label a render “rigged,” “physics-ready” or “game-ready” without the corresponding file and tests.

PROJECT DEFAULTS
- Runtime: the existing browser game/viewer using Three.js and GLB assets.
- Editable 3D source: Blender .blend, with packed or supplied textures.
- 2D default: transparent sprites rendered from the approved 3D master.
- Optional editable 2D rig: provide its specification; require an explicitly chosen native 2D tool before claiming a delivered skeleton/project.
- Runtime physics: a separately implemented and tested game-system configuration; use the project's selected physics engine. Rapier is a candidate for the browser build, not an installed dependency to assume silently.
- Units: metres; feet on the ground; a documented local forward axis, up axis and root origin. Human proportions approximately four heads tall; creature scale is specified relative to Artie.
- Anatomical left and right must be explicit. Describe any asymmetry both anatomically and as seen in the front view.

SHARED ART DIRECTION
Chunky, confident shapes; rounded bevels; controlled detail; warm human comedy; simple materials with soft neutral shading. Readable silhouette at the actual gameplay camera and at 64 pixels tall. Distinct face, hands/feet and primary prop. Keep micro-detail subordinate to silhouette and expression.

Palette: navy #171C35, slate #526078, teal #3E7775, sage #83A89A, cream #F2D7A1, paper white #FFF0CF, coffee orange #EF9347, russet #874C3B. Use the character's approved skin palette when relevant. Use a limited subset per character. No sepia filter, golden haze, film tint, plastic wetness or noisy photoreal texture. Neutral studio illumination for references.

If pixel-art output is requested, specify the pixel grid, sprite dimensions, palette treatment and filtering. Do not describe a smoothly shaded model as pixel art merely because it is low-poly.

IDENTITY LOCK
Record the character's role, height, body ratios, silhouette, face layout, material types, colour allocation, costume/markings, prop size, prop hand, asymmetric features and personality. Identify five features that may never drift between views or outputs. Do not add clothing, fingers, spikes, accessories, lettering or extra limbs that the card does not request.

PRODUCE THESE EIGHT SECTIONS

1. CHARACTER DESIGN
A concise design description and measurable proportion guide. Include the gameplay role, movement temperament, scale relative to Artie, a strong silhouette and one memorable comic behaviour. Separate required design features from optional variants.

2. IMAGE-GENERATION PROMPTS
Write a separate copy-ready prompt for each image:
A. Orthographic front model reference, full body, neutral rig-friendly pose, plain white background, no cast floor shadow, no captions.
B. Matching orthographic back view of exactly the same physical character and pose.
C. Matching orthographic side view showing thickness, projection of the face and accessory clearance.
D. One three-quarter beauty render for art review.
E. An expression sheet showing neutral/resting, alert, pleased or smug, skeptical, angry, frightened and hurt; adapt emotional labels to the character.

Request individual image files, not a collage, for modelling references. A separate combined concept sheet may be supplied for convenient review. Keep every view the same scale and baseline. A back view must depict the back of the same asymmetric model, not a mirrored front. Keep limbs separated from the body and props separate from hands when needed for rigging. Keep mouths closed in the neutral modelling reference unless the anatomy requires otherwise. Preserve the approved likeness in every expression.

3. 3D MODEL BUILD SPECIFICATION
Describe the mesh parts, topology needed at deformation zones, materials, textures, UVs and accessory attachment points. Keep props, eyeballs and rigid eyewear separate where useful. Specify eyelids that close over the eyes; a usable mouth cavity, lips and interior if the mouth opens; and geometry that can deform around the brows and cheeks. A painted expression is not a facial rig.

Give proposed budgets as project targets to be profiled, not universal standards. Starting targets: common enemy 5,000–15,000 triangles, hero 20,000–40,000, boss 25,000–60,000; usually 1–3 materials and 1K textures for small enemies, 2K for heroes. Explain any justified exception. Preserve a higher-detail source if needed. Request LODs only when the game needs and tests them; do not report an unbuilt LOD as delivered.

4. RIG AND EXPRESSIONS
Choose a rig that matches the anatomy. Use a humanoid skeleton for a human, paper bend joints for an invoice, segmented joints for a ribbon, and rigid mechanical pivots for a clock. Do not force every creature onto a human skeleton.

Specify named deform joints, root control, independent facial controls, prop sockets and any secondary-motion joints. Keep rigid accessories rigid. Limit skin influences sensibly for the chosen runtime and test weights around joints.

Use the project's shared canonical facial channels where the anatomy supports them: eyeBlinkLeft/Right, eyeWideLeft/Right, eyeSquintLeft/Right, browInnerUp, browOuterUpLeft/Right, browDownLeft/Right, mouthSmileLeft/Right, mouthFrownLeft/Right, jawOpen, mouthPucker. List supported channels and absent channels explicitly. Add actual eye aim only if there are separate movable eyes. Preserve anatomical left/right. Do not promise a complete ARKit face or speech lip-sync from this small subset.

Provide expression preset coefficients and valid ranges. A full blink must close completely while wide/squint controls are conditioned to avoid reopening it. Test neutral, each extreme, asymmetrical expressions and facial expressions layered over locomotion. If dialogue is required, request a separately designed and tested viseme set and audio-to-viseme playback; jaw opening alone is not lip-sync.

5. ANIMATION SPECIFICATION
For every clip, specify the name, duration, loop status, root-motion policy, start/end pose, anticipation, contact/impact moment and recovery. Use clear readable attack telegraphs. Required baseline: Idle, locomotion, Attack, Hit and Defeat. Heroes additionally need Run and an interaction; enemies may substitute Stomp, Hop, Crawl or Flutter as appropriate.

Use consistent naming. Deliver game locomotion in place unless the integration explicitly requires root motion; supply root-motion versions separately if useful. Define contact and attack-event timestamps in a sidecar file. Feet must plant during contact; loops must join cleanly; knees and elbows must bend correctly; props must remain attached. Give motion weight through timing, follow-through and poses rather than constant wobbling. Expressions must blend independently from the body clips.

6. RUNTIME PHYSICS CONTRACT
Separate three systems: gameplay collision/movement, secondary visual motion, and authored/baked animation.

Describe the collider shape and dimensions, root offset, collision groups, movement controller, gravity behaviour, ground snapping, knockback response and recovery. Use a simple capsule, cuboid or small compound collider where suitable. Decorative fingers, hair and invoice edges should not become unnecessarily detailed gameplay collision shapes.

For secondary motion, name the affected joints/objects and specify the intended damping, stiffness, angular limits and collision constraints as tuning parameters. Keep locomotion and attack readability stable. State whether paper flutter, cloth, a cable or a prop is simulated live, approximated with spring joints, or baked into animation. Never claim that a baked flutter is live paper physics.

Give a deterministic test scene with ground, wall, slope, steps when relevant, a knockback input and repeatable reset. Test consistent behaviour across frame rates using a defined simulation timestep. Record the engine and version used. If the environment cannot implement physics, deliver the configuration/specification and label it unimplemented.

7. 2D ASSET PACKAGE
Render the approved 3D design and motion to transparent PNGs with fixed camera, lighting, scale and a common foot pivot. Proposed master frame size: 256x256; test downscaled readability at 64 and 96 pixels. Use the project's real game camera angle. For directional characters, specify front/back/side and four diagonal directions as needed, and render asymmetry correctly instead of blindly mirroring frames.

Deliver frame sequences and an atlas plus metadata for frame rectangles, source size, trim offset, pivot, animation tags, direction, frame duration and attack/contact events. Use a documented alpha and filtering policy; prevent texture-edge bleeding. Label these as baked sprites.

If an editable 2D skeleton is explicitly requested, add named cutout layers, hidden overlap coverage, joint pivots, draw order, facial replacement parts/deformation controls, constraints and the native rig project. Verify that native project in its actual target tool. Do not substitute a PNG sheet for that rig.

8. DELIVERABLES AND ACCEPTANCE
List exact filenames for the concept references, editable model, GLB, textures, rig/face manifest, preset data, animation metadata, physics settings/code, sprite atlas/metadata and proof media. Mark every item delivered, specified, pending or unsupported. Provide a short reproduction README and measured asset counts.

Validate the exported files by reopening them in the target runtime. Check missing textures, neutral likeness, rear-view consistency, asymmetry, planted feet, loop seams, mesh clipping, correct joint bending, full eyelid closure, fixed glasses/props, mouth interior, correct gaze direction, and simultaneous body/face animation. Inspect at gameplay size as well as close-up. Compare performance on a target phone with a representative crowd. State what was actually tested and what was not.

Treat the brief as one source of truth across every stage. Fix defects that change the identity or break movement before adding decorative polish.

CHARACTER CARD:
[Paste one card here.]
```

## Ready-to-paste character cards

### Deadline

**Name/role:** Deadline, a common charging enemy made from an impatient alarm clock. **Size:** 0.55 m tall, roughly one third of Artie's height. **Silhouette:** broad round clock body, two large bells, short stocky legs and little mitten arms. **Palette:** navy shell, cream dial, russet hands and brows, coffee-orange cheeks, small sage accents. **Face:** sleepy irritation at rest, fiercely focused before charging; the clock hands are decorative and must not obscure the expressive eyes/mouth. **Identity locks:** two bells, one orange winding key on its anatomical right side, navy body, cream face, no readable brand or numbers. **Motion:** wind-up crouch, trembling bells, rapid rush, comic braking skid. **Rig:** rigid clock housing, independent arms/legs/bells/key, separate facial layer. **Physics intent:** simple body collider; bell sway is secondary visual motion, not a colliding appendage. **Attack:** visibly wind up before rushing in a straight line; recover after a miss. **Personality:** offended that anyone has free time.

### Subscription Leech

**Name/role:** Subscription Leech, a small persistent resource-draining pursuer. **Size:** approximately 0.4 m long at rest. **Silhouette:** one thick curled receipt ribbon with a large forward loop and a tapered trailing end; no human torso or extra arms. **Palette:** paper white and cream, sage print-like bands, navy angry eyes, russet mouth, one coffee-orange renewal tab. **Identity locks:** continuous receipt body, orange tab at the tail, sage bands, face on the leading loop, no readable text. **Motion:** accordion crawl, tightly coiled anticipation, short springing lunge, elastic recoil. **Rig:** a modest segmented chain with facial features bound to the leading segment; retain smooth thickness while bending. **Physics intent:** a simple leading-body collider and controlled locomotion, with limited spring-like trailing motion; do not simulate every paper vertex. **Attack:** briefly attaches on contact, then releases predictably. **Personality:** relentlessly cheerful about renewing itself.

### Laundry Lump

**Name/role:** Laundry Lump, a slow bruiser. **Size:** approximately 0.85 m tall. **Silhouette:** squat sage basket, wide feet, an asymmetric mound of three or four large garments, and two long sock arms. **Palette:** sage basket, cream sheets, teal shirt, orange sock accent, navy face details. **Face:** eyes and brows sit on a cream folded garment near the front; keep the face unobstructed by other clothes. **Identity locks:** one orange sock draped on its anatomical left side, broad basket base, two sock arms, large cream feet, no tiny garment clutter. **Motion:** uneven waddle, squash before a heavy slam, delayed fabric follow-through, exhausted settling. **Rig:** body/root, simple limb chains, a few secondary garment joints; no expensive full-garment simulation for the common-enemy version. **Physics intent:** compact body collider, stable ground movement, controlled knockback resistance; fabric wobble remains visual. **Personality:** has been waiting to be folded since Tuesday.

## What “polished” must mean in review

| Requirement | Evidence to request |
|---|---|
| Recognisable character | Matching front/back/side views and a 64-pixel silhouette comparison |
| Working 3D rig | Actual skeleton and weights in .blend/GLB, with the export reopened |
| Working expressions | Visible full blink, asymmetric brow, smile/frown and open mouth on the real model |
| Working motion | Continuous playback, planted contacts, clean loops and correctly attached props |
| Working physics | A runtime test scene demonstrating collisions/response; settings alone are a specification |
| 2D sprites | Transparent frames and atlas metadata, consistent scale/pivot/direction |
| Editable 2D rig | Native project, layers, pivots and actual deformation/animation playback |
| Mobile suitability | Measurements in a representative game scene on a named device |

## Technical basis and practical limits

- Core glTF supports skinning, transform animation and morph weights. Its keyframe data does not decide gameplay playback, looping or state logic. See the [Khronos glTF 2.0 specification](https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html).
- Blender's glTF exporter documents support for object/bone transforms and shape-key animation. Engine-specific physics behaviour must be handled separately or converted to supported animation data. See the [Blender glTF manual](https://docs.blender.org/manual/en/latest/addons/scene_gltf2.html).
- Meshy's documentation recommends clear A/T poses and says custom facial bones or tail physics require a separate DCC workflow. See [Meshy rigging](https://docs.meshy.ai/en/webapp/guides/3d-model/rigging).
- Rapier provides runtime colliders and a kinematic character controller. Its documentation notes that character behaviour often needs game-specific tuning. See [Rapier controllers](https://rapier.rs/docs/user_guides/javascript/character_controller/) and [colliders](https://rapier.rs/docs/user_guides/javascript/colliders/).

The budgets, roster, motion ideas and acceptance criteria above are proposed project decisions. They are not claims that any generation service will produce a complete production asset in one attempt.
