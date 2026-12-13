# Swarm Bill and walk/stomp handoff

Date: 2026-12-13

Prepared for Rami and Claude, lead developer of Midlife Survivors.

**Status: not approved yet.** This is a separate review package. The approved Bill v07 GLB is unchanged. No repository, playable demo or published site was edited.

## What is ready

`Bill-Swarm.glb` is a single, unrigged crowd mesh with vertex colours. The editable source is `Bill-Swarm.blend`. The package also includes an exported-model comparison sheet, a standalone instanced motion test, and proposed walking and stomping motions for both Swarm Bill and the existing v07 rig.

The Swarm asset passes every stated hard asset limit. It uses 1,074 triangles, 74 above the preferred 1,000, because rounding the feet preserved the v07 silhouette better than the earlier 954-triangle version. It remains 426 triangles below the hard limit of 1,500. Relative to the supplied 19,652-triangle v07, this is a 94.5% triangle reduction.

**300 Bills at 60 fps on an iPhone has not been demonstrated.** The included preview is configured as one `InstancedMesh` with one material. Actual GPU draw calls, shader compilation and phone frame time still need to be measured by Claude on the target device. The preview displays the renderer's counters when it runs.

## Final exported asset checks

The final bytes were reopened with the unmodified `three@0.128.0` `GLTFLoader`, using the bundled r128 core in Node. This was an actual loader parse, not only an inspection of Blender's scene. The raw GLB JSON was also checked.

| Property | Measured result | Requirement |
| --- | ---: | --- |
| Meshes | 1 | Exactly 1 |
| Primitives | 1 | Exactly 1 |
| Materials | 1 | Exactly 1 |
| Triangles | 1,074 | Never over 1,500 |
| Exported vertices | 682 | Reported, no requested limit |
| GLB size | 38,120 bytes, 38.12 KB | Under 150 KB |
| Skins / skeleton | 0 / none | None |
| Morph targets | 0 | None |
| Animation clips | 0 | None |
| Textures / images | 0 / 0 | Vertex colours preferred |
| Height | 0.449999988 m | 0.45 m, within float precision |
| Minimum Y | 0 m | Ground origin |
| Axes | +Y up, facing +Z | Match v07 |
| Origin | Ground centre between the feet | Match v07 |

The loaded bounds in metres are `[-0.200000003, 0, -0.027286978]` to `[0.200000003, 0.449999988, 0.051286977]`. The single node has an identity transform. The small fore/aft difference from v07 comes from the requested neutral mid-stride stance and the rounded feet; height, origin and axes match.

The final Swarm SHA-256 is `8d3cad2084217222a21182f6e2d4ff0c468f916735b252d6286f5c2240681fd2`.

The approved reference, `Bill-Expression-Rig.glb`, remains SHA-256 `c33f75223456b75d256054fa6e8a286a5b6d623338ca2d7cca44d12694c6905f`. That reference is not duplicated in this ZIP. The optional v07 motion proposal is a distinctly named derivative, described below.

Full machine-readable evidence is in `qa/bill-swarm-verification.json`. The archive manifest records the hash and size of every delivered file.

## Construction and identity

The model was rebuilt from v07's measured design landmarks using a coarse curved paper shell, a shallow folded top-right corner, simple rounded limbs and flat front details. All of those pieces are combined in one mesh, primitive and opaque material. A merged mesh does not require every part to be welded into one connected surface.

The face has angry navy brows, small navy eyes, coffee-orange cheeks and a closed navy frown. Invoice strokes and the total box follow the paper surface so they remain visible across its curvature. There are no eyelids, mouth cavity or teeth. Removing v07's tooth detail is an intentional change required by the crowd brief. The fists are simplified solid shapes, and the feet retain a rounded outline.

`COLOR_0` contains linear RGB values converted from the permitted sRGB palette. The allowed colours are cream `#F2D7A1`, paper white `#FFF0CF`, sage `#83A89A`, coffee orange `#EF9347`, russet `#874C3B` and navy `#171C35`. Not every allowed colour needs to be used. No texture is required. Lighting creates shaded pixel values in the proof images; that does not add colours to the model's base palette.

No furious or hurt variants are included. Those were optional. This delivery keeps one default grumpy crowd asset and one instancing contract.

## Comparison sheet

`media/Bill-Swarm-Compare.png` shows v07 and Swarm side by side in front and three-quarter views at nominal 36, 64 and 256 px reference heights. Both were imported from the actual exported GLBs into Blender 4.3.2 and rendered with Cycles CPU. No Blender viewport capture or generated concept image was substituted.

The v07 reference uses its annoyed facial preset: both brow-down channels at 0.35 and both mouth-frown channels at 0.2. The camera, orthographic scale and white lighting are identical for each pair. There is no independent enlargement of the Swarm model to disguise a silhouette difference.

The final sheet is 1,024 x 800 px, opaque white, one frame. It was composed at 2x, 2,048 x 1,600, then reduced once to 1x. Labels sit outside the character pictures. This is a review sheet, not a transparent sprite sheet or a new game texture.

Measured at a 50% alpha threshold before compositing, both front views are exactly 36, 64 and 256 px tall. The three-quarter views both measure 36 and 64 px at the smaller scales. At the largest three-quarter scale, v07 measures 256 px and Swarm 254 px under the same camera because their projected silhouettes differ slightly. The sheet therefore labels v07 reference heights. The retained fold, brows, cheeks and invoice layout can be judged directly at gameplay size; perceptual equivalence remains Rami's approval decision.

`Bill-Swarm-Compare-prompt.txt` supplies the exact rendering brief, source hashes and reproduction commands. There was no image-generation prompt because the required evidence was rendered geometry. The two comparison scripts are included in `source/`.

## Better walking and stomping

The shared motion direction is alternating planted feet, a visible swing phase, opposing arm movement, a small body weight shift, and stronger lift and landing in the stomp. Each gait is authored in place. The video shows three walk cycles followed by three stomp cycles on both characters.

| Motion | Cycle duration | Foot lift | Character |
| --- | ---: | ---: | --- |
| Walk | 0.96 s | About 0.014 m | Lighter alternating steps, modest roll and arm swing |
| Stomp | 1.20 s | About 0.030 m | Deeper crouch, higher lift, brief hang and faster descent |

### Swarm version

`runtime/bill-swarm-motion.js` applies position and normal changes in the vertex shader. The GLB stays unrigged and animation-free. There is one static phase attribute per instance and shared time/mode uniforms. No per-Bill skeleton, animation mixer or CPU vertex update is needed in the runtime preview.

The right half of the supplied video is a Blender render of a CPU evaluation of these same motion equations on the actual exported GLB's vertices and normals. It is visual evidence of the authored motion, **not a capture of WebGL execution or a mobile performance test**. Vertex ordering was checked against the rest-position accessor before rendering.

The CPU motion check sampled 241 times per gait cycle. The minimum vertex height and the planted-sole vertical error were both 0 m. This establishes vertical ground contact for the authored equations; it does not establish world-space foot locking while the game moves an enemy.

### Existing v07 version

`motion-v07/bill-v07-motion-clips-v1.json` is the preferred add-on for the existing rig. Parse each entry in its `clips` array with `THREE.AnimationClip.parse`, then bind it to the existing v07 scene and mixer. It contains `WalkProposal` and `StompProposal`, each with 18 tracks. The r128 binding check found no missing targets.

`motion-v07/Bill-v07-motion-proposal.glb` is a separate inspection copy with those two proposed clips appended. Its source geometry, materials, nodes, skin, original binary prefix and five existing clips were preserved. It is 1,015,980 bytes and still has v07's full rig. **The Swarm hard limits do not apply to this separately named close-up proof file.** Do not replace the approved asset with it automatically.

The exported v07 motion was checked at 521 poses, including samples between keys. Minimum foot clearance stayed above ground, about 0.080 mm in Walk and 0.094 mm in Stomp. Loop endpoint vertex differences were at numerical-zero scale. The intended tiny clearance avoids floor intersection; it is not a visible hovering gap at gameplay scale.

The combined review video is `media/bill-walk-stomp-compare-v1.mp4`: 768 x 512 px, 25 fps, 162 frames, 6.48 seconds, H.264, no audio. Each character picture is an unchanged 384 x 480 render with a 32 px label strip above the pair. The background is opaque white.

## Shader data contract

Keep `COLOR_0`, `NORMAL` and `TEXCOORD_0` when optimizing or importing the GLB. These UV values are data for motion, not an image texture layout.

| `TEXCOORD_0.x` | Part |
| ---: | --- |
| 0 | Paper body, fold, face and invoice marks |
| 1 | Anatomical left leg and foot |
| 2 | Anatomical right leg and foot |
| 3 | Anatomical left arm and fist |
| 4 | Anatomical right arm and fist |

`TEXCOORD_0.y` is 0 at a limb root and 1 at its complete foot or fist. Anatomical left is +X. The legs use fore/aft rest offsets of +0.006 and -0.006 m. `model/shader-anchors.json` describes the model landmarks; `runtime/motion-settings.json` records the motion parameters and normalized runtime pivots. Use the supplied deformation code with those settings rather than swapping in a generic whole-body wobble.

For a planted foot to remain fixed in world space, connect gait phase to actual movement distance or match the actor's forward speed and animation cadence. At the authored 1x cadence, the example speeds are about 0.0840 m/s for Walk and 0.0463 m/s for Stomp. These are proposed motion values, not confirmed game speeds. Adjust stride or cadence after Claude supplies the real enemy speeds. The preview's locally backward foot travel during stance is intentional for an in-place gait.

The runtime uses a cheap blended-rotation approximation for normals. Its preview disables batch frustum culling and adds a conservative local motion allowance. Claude should use appropriate spatial bounds if production culling is added. Keep all Bill instances in a shared material batch if the one-draw-call goal is retained; extra shadow or effect passes must be counted separately.

## Run the review scene and checks

Unpack the ZIP and keep `model/`, `runtime/`, `qa/` and `motion-v07/` beside one another. From that folder:

```sh
python3 -m http.server 8768
```

Open `http://127.0.0.1:8768/runtime/`. The test scene includes 1, 16, 50, 150 and 300 instances, Walk, Stomp, Rest and Pause. All Three.js files are bundled, so it makes no CDN request. Use HTTP instead of opening the HTML directly as a local file.

For the actual r128 asset parse:

```sh
node qa/check-r128.cjs
```

For the v07 clip bindings, provide the original approved file that Claude already has:

```sh
node qa/check-v07-motion-r128.cjs /absolute/path/to/Bill-Expression-Rig.glb
```

The original v07 reference is intentionally not required to open the Swarm preview. The separate proposed v07 GLB can be inspected in an ordinary compatible model viewer. To rebuild Swarm from the included source with Blender:

```sh
blender -b --python source/build_swarm_bill.py -- --output rebuilt-model
```

The camera framing was checked analytically for all five instance counts at four portrait/landscape aspect ratios. All 20 cases fit, with a worst absolute horizontal/vertical NDC of 0.925926 and no near/far clipping. This is a projection check, not a substitute for rendering on a phone.

## Claude's remaining review

1. Review the 36 and 64 px likeness and the new motions with Rami before integrating.
2. Run the supplied shader in the game's actual r128 renderer and inspect material compilation, face details and motion. Confirm the renderer records one Bill batch draw call in the intended pass.
3. Test 300 instances on the actual iPhone at the game's render resolution and pixel ratio. Record frame time and total scene draw calls with normal gameplay effects enabled. The 60 fps target is still open.
4. Connect phase to the real movement speed and check sliding, turns and transitions. Fade or stop competing v07 locomotion actions before playing the proposed clips.
5. Confirm the repository's actual asset and test-scene paths. All paths below are suggested review staging, not claims about existing repo structure.

Claude's supplied Mac Studio baseline was 100 fps at 16 v07 Bills, 34 at 50, 17 at 150 and 10 at 300, with 7,850 draw calls at the largest count. Those are reported measurements from the brief. This package does not claim a newly measured improvement over them.

Place this complete note in `docs/handoffs/chatgpt-bill-swarm.md`. Until approved, the remaining package may be staged intact under `docs/handoffs/bill-swarm-review/` or another Claude-selected test folder. The models are candidates for a future enemy asset folder; nothing here automatically replaces close-up v07.

## Complete package inventory

Archive paths are listed below. Keep the review package intact; Claude should confirm actual game destinations before integration.

- `MANIFEST.json`
- `docs/handoffs/chatgpt-bill-swarm.md`
- `media/Bill-Swarm-Compare-prompt.txt`
- `media/Bill-Swarm-Compare.png`
- `media/bill-walk-stomp-compare-v1.mp4`
- `model/Bill-Swarm.blend`
- `model/Bill-Swarm.glb`
- `model/shader-anchors.json`
- `motion-v07/Bill-v07-motion-proposal.glb`
- `motion-v07/bill-v07-motion-clips-v1.json`
- `motion-v07/build_motion_proposal.py`
- `qa/bill-swarm-verification.json`
- `qa/check-r128.cjs`
- `qa/check-v07-motion-r128.cjs`
- `qa/export-motion-proof.cjs`
- `runtime/README.md`
- `runtime/bill-swarm-motion.js`
- `runtime/index.html`
- `runtime/motion-settings.json`
- `runtime/preview.js`
- `runtime/vendor/GLTFLoader-r128.js`
- `runtime/vendor/THREE-LICENSE.txt`
- `runtime/vendor/three-r128.cjs`
- `runtime/vendor/three-r128.min.js`
- `runtime/vendor/vendor-provenance.json`
- `source/assemble_compare.py`
- `source/build_swarm_bill.py`
- `source/render_compare.py`

## 2026-12-13: Swarm Bill and motion review (ChatGPT)
- What: Built a separate lightweight Bill with editable source, exported-model comparisons, a shader test scene and proposed improved walk/stomp motions for Swarm and v07. The approved v07 asset was preserved.
- Files: `chatgpt-bill-swarm-2026-12-13.zip`, for transfer to Rami; `MANIFEST.json`; `docs/handoffs/chatgpt-bill-swarm.md`; `media/Bill-Swarm-Compare-prompt.txt`; `media/Bill-Swarm-Compare.png`; `media/bill-walk-stomp-compare-v1.mp4`; `model/Bill-Swarm.blend`; `model/Bill-Swarm.glb`; `model/shader-anchors.json`; `motion-v07/Bill-v07-motion-proposal.glb`; `motion-v07/bill-v07-motion-clips-v1.json`; `motion-v07/build_motion_proposal.py`; `qa/bill-swarm-verification.json`; `qa/check-r128.cjs`; `qa/check-v07-motion-r128.cjs`; `qa/export-motion-proof.cjs`; `runtime/README.md`; `runtime/bill-swarm-motion.js`; `runtime/index.html`; `runtime/motion-settings.json`; `runtime/preview.js`; `runtime/vendor/GLTFLoader-r128.js`; `runtime/vendor/THREE-LICENSE.txt`; `runtime/vendor/three-r128.cjs`; `runtime/vendor/three-r128.min.js`; `runtime/vendor/vendor-provenance.json`; `source/assemble_compare.py`; `source/build_swarm_bill.py`; `source/render_compare.py`. Put the note in `docs/handoffs/` and stage the other archive paths intact under the proposed `docs/handoffs/bill-swarm-review/` folder until Claude chooses game paths.
- For the game: Crowd Bill candidate and separate locomotion proposals, not approved yet. Nothing replaces approved close-up v07 and no repository or playable demo was edited.
- Sizes: Swarm GLB 38,120 bytes, 1,074 triangles, 682 vertices, 0.45 m tall, metres at 1x scale, no textures or animation frames. Comparison PNG 1024 x 800, one frame, 2x composition reduced to 1x, opaque white. Motion MP4 768 x 512, 162 frames at 25 fps, 6.48 seconds, 1x, opaque white. Text and source files have no canvas or background.
- Notes for Claude or Rami: All hard Swarm asset limits pass the actual r128 loader check. The 74 triangles over the preferred 1,000 preserve rounded feet. Shader GPU execution, actual draw calls, world-speed coupling and 300-Bill iPhone performance remain to be checked. Optional furious/hurt files are not included.
