# Swarm Bill shader motion preview

Date: 2026-12-13

Status: test-scene proposal, not approved yet.

## Run locally

Keep `runtime/` and `model/` beside each other. Serve their parent folder with `python3 -m http.server 8768`, then open `http://127.0.0.1:8768/runtime/`. A local HTTP server is needed for the GLB request; opening the HTML as a `file:` URL is not the supported path.

The preview uses the bundled, unmodified Three.js 0.128.0 core and GLTFLoader. It makes no CDN requests. The model URL can be overridden with `?asset=../your-folder/Bill-Swarm.glb`.

Choose 1, 16, 50, 150 or 300 Bills, then Walk, Stomp or Rest pose. The number of Bill instances changes inside one `InstancedMesh`. One common material is used. There is no second floor mesh or shadow pass in this scene. The status line reads the renderer's actual call and triangle counters when it runs on your device.

## Recheck the files in the unpacked handoff

Keep `model/`, `runtime/`, `qa/` and `motion-v07/` as sibling folders. These commands run from their parent folder. The required Three.js files are already bundled; no npm installation is needed.

Check Swarm Bill using its portable default model and report paths:

```bash
node qa/check-r128.cjs
```

The same check with explicit paths is:

```bash
node qa/check-r128.cjs model/Bill-Swarm.glb qa/Bill-Swarm-r128-report.json
```

To check the proposed v07 clips, supply your unchanged original v07 GLB from the earlier production kit. The original reference kit is not included in this handoff:

```bash
node qa/check-v07-motion-r128.cjs "/absolute/path/to/Bill-Expression-Rig.glb"
```

The clip JSON defaults to `motion-v07/bill-v07-motion-clips-v1.json`, and the report defaults to `qa/v07-motion-r128-report.json`. Both can be overridden:

```bash
node qa/check-v07-motion-r128.cjs "/absolute/path/to/Bill-Expression-Rig.glb" motion-v07/bill-v07-motion-clips-v1.json qa/v07-motion-r128-report.json
```

The checks read the model files and write their JSON reports. They do not alter the models. Quote paths containing spaces.

## Movement

`bill-swarm-motion.js` adds the position and normal deformation to a copy of the loaded material through `onBeforeCompile`. It does not modify the GLB. Each instance has one static `aBillPhase` value; each frame updates only the shared time and motion uniforms. Instance transforms change only when the count/layout control changes.

`TEXCOORD_0.x` holds part IDs: 0 body and details, 1 left leg/foot, 2 right leg/foot, 3 left arm/fist, 4 right arm/fist. `TEXCOORD_0.y` is a limb influence from 0 at the root to 1 on the whole foot or fist. Anatomical left is +X. No texture uses these UV values.

The 0.96-second Walk and 1.20-second Stomp each contain two alternating steps. During stance, the foot stays flat at ground height and travels backward locally. Swing uses a continuous Hermite path; Stomp adds a higher lift, brief hold and quicker descent. Body crouch, rise, sideways weight shift and opposing arm swing distinguish the two motions. Feet cancel the body's vertical motion while planted.

The preview is an in-place motion test. To keep a planted foot fixed in world space, the game must move the actor forward at the corresponding rate: approximately 0.0840 m/s for this Walk and 0.0463 m/s for this Stomp. These are authored example speeds, not confirmed game values. Claude should connect gait phase to actual travel and adjust stride or cadence when the game's speeds are known.

The preview disables batch frustum culling so shader motion cannot vanish at an undeformed bound. It also enlarges the local bounding sphere by 0.09 m. A production implementation may use conservative spatial batch bounds and culling instead. The shader's deforming normals are an inexpensive blended rotation approximation.

## Verification boundary

The exported GLB was actually parsed with the unmodified r128 GLTFLoader in Node. The final file loaded as one mesh, one primitive and one material, with 682 vertices, 1,074 triangles and 38,120 bytes. It contains no skin, morph targets, animation clips or textures. The loaded height is 0.449999988 m and ground minimum is exactly 0.

The JavaScript syntax and the material shader injection were checked. A CPU evaluation of the same motion equations checked 241 samples per gait cycle: minimum height was 0 and planted sole height error was 0. Its cache is available for the offline motion proof. That proof is not a capture of GPU shader execution.

WebGL compilation, GPU draw calls and device frame rate were **not measured** here. The available Chromium wrapper had no browser binary, and the browser download was unavailable. There is no claim that 300 Bills reach 60 fps on an iPhone. Claude should run this preview or the game's route 1 test on the target phone and record frame time, draw calls and render resolution. The scene is configured for a single Bill draw call, which is a structural expectation until measured on a running renderer.

The v07 walk/stomp proposal is separate. The approved v07 asset remains unchanged. This preview does not load it or add a skeleton to Swarm Bill.

## Included code

- `index.html`, `preview.js`: the local test scene and controls.
- `bill-swarm-motion.js`: the shader and its matching CPU evaluator.
- `motion-settings.json`: timing, pivots, part-mask contract and proposed travel speeds.
- `vendor/three-r128.min.js`, `vendor/GLTFLoader-r128.js`, `vendor/THREE-LICENSE.txt`: pinned runtime files and upstream licence.
- `vendor/vendor-provenance.json`: source package and file hashes.

The Node QA scripts use the accompanying `vendor/three-r128.cjs`. This is the unmodified full r128 build from the same upstream package.
