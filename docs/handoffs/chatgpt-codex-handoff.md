# Midlife Survivors: Codex continuation handoff

Date: 2026-12-13

Prepared by ChatGPT for Rami Daud and a local Codex session. Claude is the lead developer.

## Start here

Continue the existing art and animation work from the supplied files. The active deliverable is **Swarm Bill**, a lightweight version of the approved close-up Bill v07. A complete candidate and proposed improved walking/stomping for both versions have already been delivered. Begin with the unfinished local GPU verification, not a fresh character build.

Rami's repository is `https://github.com/ramidaud/midlife-survivors`. His standing instruction is that ChatGPT supplies art, design and test-scene handoffs, and Claude handles repository integration. This transfer does not authorize repository changes, commits, pushes or deployment. Keep the game repository read-only unless Rami later explicitly changes that scope. Work on isolated local review copies and hand results back to Rami for Claude.

The prior work ran in a hosted ChatGPT workspace. It did not write to Rami's Desktop or share Claude Desktop's local folder. Historical `/workspace/...` paths are not Mac paths. Discover the actual selected local folder and its applicable `AGENTS.md`; do not guess Rami's username, Desktop path, repository checkout or device address.

## What is in this transfer

The outer ZIP contains four files:

| File | Purpose |
| --- | --- |
| `chatgpt-codex-handoff.md` | This complete continuation note. Intended for `docs/handoffs/` when Claude files it. |
| `packages/chatgpt-bill-swarm-2026-12-13.zip` | The unchanged 28-file Swarm delivery, including the model, editable source, runtime, evidence and media. |
| `reference/v07/Bill-Expression-Rig.glb` | A byte-identical copy of approved original v07 for read-only comparisons and animation binding checks. |
| `codex-handoff-manifest.json` | Sizes and SHA-256 hashes of the other three files. |

The original Swarm ZIP did not contain approved v07. This outer transfer adds that reference alongside it without changing the original ZIP. The separately named `Bill-v07-motion-proposal.glb` inside the Swarm ZIP is an unapproved derivative, not the approved reference.

Verified source identities:

```text
Swarm delivery ZIP, 2,202,934 bytes:
226cd236d0a794aeb54081b214b10d0fc82fbb21b1a3f69000a8cd9ab2132289

Approved original Bill-Expression-Rig.glb, 932,220 bytes:
c33f75223456b75d256054fa6e8a286a5b6d623338ca2d7cca44d12694c6905f

Swarm candidate Bill-Swarm.glb, 38,120 bytes:
8d3cad2084217222a21182f6e2d4ff0c468f916735b252d6286f5c2240681fd2
```

Do not overwrite these supplied files. Create a separate candidate if a concrete defect requires a change. The nested ZIP's `MANIFEST.json` lists and hashes every original payload file.

## Current approval and evidence

| Item | Status |
| --- | --- |
| Close-up Bill v07 | Approved by Rami. Original file unchanged. |
| Swarm Bill candidate | Built and delivered, not approved yet. |
| Proposed v07 Walk and Stomp clips | Built and delivered separately, not approved yet. |
| Swarm shader Walk and Stomp | Authored with CPU motion evidence, not approved yet. |
| r128 GLTFLoader parse and hard asset checks | Passed on the delivered bytes in the prior workspace. |
| Exported-model comparison | Delivered at 36, 64 and 256 px reference heights. |
| Actual WebGL shader compilation and rendering | Not tested in the prior workspace. |
| Actual Bill GPU draw calls | Not measured. One shared instance batch is the intended structure. |
| 300 Bills at 60 fps on an iPhone | Not measured. This remains the target, not an achieved result. |
| Repository or playable-demo integration | Not performed. |

The immediate job is to establish actual browser rendering and performance on available hardware, then prepare a clear result for Rami and Claude. If an iPhone is not available, finish the local checks and report the specific device test as pending.

## Exact active brief

Swarm Bill is for crowds of up to 300. Keep the approved v07 as the close-up character. Rami also requested better walking and stomping for both versions.

Hard Swarm constraints:

- Exactly one mesh, one primitive and one material containing the paper, fold, face, cheeks, marks, limbs, fists and feet.
- No skeleton, skin, morph targets or animation clips in the Swarm GLB.
- No more than 1,500 triangles. Preferred range is about 800 to 1,000.
- GLB under 150 KB.
- Height 0.45 m, origin on the ground centred between the feet, +Y up and facing +Z, matching v07.
- Vertex colours preferred. If a texture were introduced, at most one and no larger than 256 x 256. The delivered asset uses no texture.
- Allowed base palette: cream `#F2D7A1`, paper white `#FFF0CF`, sage `#83A89A`, coffee orange `#EF9347`, russet `#874C3B`, navy `#171C35`.
- Preserve the top-right folded corner in front view, sage invoice lines and total box, angry navy brows, coffee-orange cheeks, cream limbs, fists and rounded feet.
- Flat front facial details. No eyelids, mouth cavity or teeth. Default expression is grumpy/annoyed.
- Neutral mid-stride stance with leg separation, suitable for vertex-shader movement.

The brief explicitly allows Bill's orange cheeks. Do not remove them by applying the broader hero-only orange preference over this specific character brief. Optional furious/hurt variants were not made and are not a prerequisite for this handoff.

## Delivered geometry and preserved data

The frozen candidate has **1 mesh, 1 primitive, 1 material, 1,074 triangles, 682 vertices and 38,120 bytes**. It has no skin, morph targets, animations, textures or images. Loaded height is 0.449999988 m, within float precision of 0.45 m, and the lowest vertex is exactly Y = 0.

The candidate is 74 triangles above the preferred 1,000 because extra foot geometry preserved a rounded silhouette. It remains below the hard 1,500 limit. Do not spend the first session rebuilding a passing asset just to reach the preferred count. Address a measured visual or performance issue if one appears.

Keep `COLOR_0`, `NORMAL` and `TEXCOORD_0`. The UV data is a motion mask, not an image layout:

| `TEXCOORD_0.x` | Part |
| ---: | --- |
| 0 | Body, fold, face and invoice marks |
| 1 | Anatomical left leg and foot |
| 2 | Anatomical right leg and foot |
| 3 | Anatomical left arm and fist |
| 4 | Anatomical right arm and fist |

`TEXCOORD_0.y` is the limb influence from 0 at the root to 1 at the whole foot or fist. Anatomical left is +X. Preserve these values through any optimization. The model landmarks are in `model/shader-anchors.json`; runtime pivots and motion parameters are in `runtime/motion-settings.json`.

## First local session

### 1. Establish the folder and read the evidence

Use a separate art-review folder outside the versioned game checkout. If Rami selected the checkout itself, do read-only discovery there and identify a suitable external review folder before writing. Do not move or reset unrelated work. Read applicable local instructions and report the actual working path.

Verify the outer manifest and the source identities above. Extract the nested ZIP into a fresh `swarm-review/` folder. Keep `model/`, `runtime/`, `qa/` and `motion-v07/` as siblings inside that folder.

Read these files before changing anything:

1. `swarm-review/docs/handoffs/chatgpt-bill-swarm.md`
2. `swarm-review/runtime/README.md`
3. `swarm-review/qa/bill-swarm-verification.json`
4. `swarm-review/runtime/preview.js` and `bill-swarm-motion.js`

### 2. Recheck the actual files locally

The following commands assume the current directory is the extracted outer handoff folder and that `swarm-review/` is a new extraction destination. Use the actual local paths if the layout differs. Reports go into `results/`, preserving the delivered evidence.

```sh
python3 -m zipfile -e packages/chatgpt-bill-swarm-2026-12-13.zip swarm-review
mkdir -p results
cd swarm-review
node qa/check-r128.cjs model/Bill-Swarm.glb ../results/swarm-r128-local.json
node qa/check-v07-motion-r128.cjs ../reference/v07/Bill-Expression-Rig.glb motion-v07/bill-v07-motion-clips-v1.json ../results/v07-r128-local.json
```

The Node checks need Node but no npm installation. The bundled r128 library and loader are present. They read the model files and write reports; they do not edit the models.

### 3. Run the actual shader

From `swarm-review/`:

```sh
python3 -m http.server 8768 --bind 127.0.0.1
```

Open `http://127.0.0.1:8768/runtime/` in an available local browser. This is a Swarm-only scene. The preview does not load v07.

Check Rest, Walk and Stomp at 1, 16, 50, 150 and 300 instances. Inspect browser errors, shader compilation, visible foot placement, face marks, folded corner, lighting and clipping. Record the actual renderer counters. The intended Bill pass is one draw call; establish that on the running renderer before claiming it.

The page displays calls, triangles, instance count and Three.js revision. **It has no FPS display.** Use an actual performance recording or add a small measurement to the isolated review copy. `window.billReview` exposes the renderer, scene, camera, crowd, geometry, `setCount`, `setMode`, `renderAt` and `pause` for inspection.

The supplied preview uses antialiasing, `preserveDrawingBuffer: true` and a device-pixel-ratio cap of 2. Record those settings. If a comparison with capture disabled is useful, label that as a separate local test configuration. Neither result automatically represents the game's production renderer.

If the local tools cannot drive or inspect a browser, finish file checks and provide the local URL and exact remaining observation needed from Rami. Do not report an unobserved browser test as passed.

### 4. Check movement rather than only pose

Walk is 0.96 seconds per two-step cycle with about 0.014 m foot lift. Stomp is 1.20 seconds with about 0.030 m lift, a deeper crouch and a brief hang before the faster descent. Both are authored in place.

The backward local foot travel during stance is intentional. World-space planting needs matching forward movement or gait phase driven by distance. Example authored speeds are about 0.0840 m/s for Walk and 0.0463 m/s for Stomp. These are not confirmed game speeds. Obtain actual enemy speed and movement rules from Claude or read permitted local project data before making a game-specific claim.

Check turning, state transitions and sliding in an isolated moving test if needed. Preserve the current artwork and do not add a skeleton to Swarm to solve a shader problem.

For v07, load `motion-v07/bill-v07-motion-clips-v1.json`, parse each `clips` entry using `THREE.AnimationClip.parse`, and bind the proposed clips to the original v07 rig. Stop or fade competing locomotion actions. `WalkProposal` and `StompProposal` each have 18 tracks. Use a separate viewer or isolated test scene; do not overwrite the approved GLB.

### 5. Establish the phone result honestly

The target is 300 Bills at 60 fps on an iPhone. Identify the actual phone and browser. Record the render size, pixel ratio, instance count, draw calls, measurement duration and frame times. A phone-sized desktop viewport is not an iPhone performance result.

For a physical phone test, serve only the review folder over the local network using the Mac's actual reachable address. `127.0.0.1` on the phone points to the phone, not the Mac. Discover the correct address; do not invent one or publish a public site for this local review.

A standalone crowd result and a full-game result are different measurements. The full game includes other scene passes and gameplay effects, which Claude will need to test during authorized integration. Do not edit the game repository to produce that result under the current scope.

## What the existing evidence proves

The comparison PNG was rendered from the exported GLBs, with paired cameras and neutral white lighting. It is 1024 x 800 px, assembled at 2x and reduced to 1x. Both assets measure 36, 64 and 256 px in the front views. In the largest three-quarter comparison, v07 is 256 px and Swarm 254 px under the same camera. That difference is disclosed rather than hidden by independent resizing.

The video is 768 x 512 px, 25 fps, 162 frames and 6.48 seconds. It shows three Walk cycles followed by three Stomp cycles. Left is the v07 proposal; right is a CPU evaluation of the shader equations rendered on the actual Swarm mesh. **The Swarm half is not GPU footage.**

The CPU Swarm check sampled 241 poses per gait cycle and found no vertical ground penetration or planted-sole height error. The v07 export check sampled 521 poses including between-key intervals, found feet above the floor and loop endpoint differences at numerical-zero scale. These results do not establish game-speed coupling, turns, blending or browser performance.

The prior camera projection check covered 20 count/aspect combinations without clipping. It is analytical evidence; inspect the rendered scene locally too.

Claude's reported Mac Studio M1 Ultra baseline for full v07 was 100 fps at 16 Bills, 34 at 50, 17 at 150 and 10 at 300, with 7,850 draw calls at the largest count. Those measurements came from the brief. Do not describe them as new measurements by Codex or compare them to an unmeasured Swarm estimate.

## Portability notes

- Historical absolute paths in JSON reports identify the prior hosted workspace. They are not missing Mac folders to recreate.
- `motion-v07/build_motion_proposal.py` has an old default reference path. If rebuilding is necessary, pass both `--source` with the supplied approved GLB and `--output-dir` with a fresh output folder. It requires NumPy and SciPy and checks the approved source hash.
- Blender source scripts need Blender's Python environment. The recorded rendering version is 4.3.2. The existing comparison and video are already delivered; there is no need to rerender them merely to continue.
- `source/assemble_compare.py` uses a Linux DejaVu font path. If reproducing the sheet on macOS, adapt a local review copy to an available font and record that change. Pillow is also required.
- Raw `.f32` motion caches are not included. `qa/export-motion-proof.cjs` can recreate them under `qa/motion-proof/` if motion debugging needs them. The historical check results are already in the verification JSON.
- The source Swarm builder accepts `--output` for a new folder. Preserve the delivered asset instead of overwriting it during experiments.

## Output expected from the next session

Return a concrete local review result: the working folder, local preview URL when available, observed browser errors or passes, measured calls and timing where obtainable, and the exact remaining device check. Give Rami screenshots or a short browser capture only when actually captured. Use accurate labels for CPU proofs and GPU captures.

Fix reproducible defects in isolated candidate copies within the existing art/test scope. Keep the approved v07 and original delivery byte-identical. Do not rebuild passing assets or start optional face variants just to expand the task.

Create a complete `chatgpt-bill-swarm-local-review.md` for Rami to pass to Claude. Include changed files, tests, limitations and a concise integration recommendation. Anything changed is not approved yet until Rami explicitly accepts it. Finish all unblocked review work before asking for a missing device, file or permission.

## Earlier Artie work is a separate pending task

The earlier chat also requested a reusable Artie item system, starting with his orange mug. This transfer is focused on the current Bill work and does not include a verified latest Artie rig. Do not infer that the mug grip was approved or that it was integrated into the playable demo.

If Rami returns to Artie, preserve that brief: empty-handed by default; separate mug; named hand and handle attachment points; fingers through the handle, thumb on top and relaxed wrist; repair the hand rig if necessary; two close-up grip views before animation; pickup, idle, walk/run and set-down; physics while loose and hand-driven movement while held; close-up and phone-sized isometric proofs; reusable item template; Coffee Splash automatic and separate from the mug; no new attack button or fluid simulation; test scene only until approved. Request the actual latest rig or a Claude handoff before modifying an Artie asset.

## Rami's delivery rules to retain

Claude is the lead developer. Hand art and design work to Rami for integration. Do not invent current game numbers, asset names, sizes or folder locations. Ask Rami for Claude's current information when needed after completing unblocked work.

Use plain words and no em dashes. Address Rami as sir. Keep progress updates concise. A plan, spec or review longer than a log entry also needs one complete `chatgpt-<topic>.md`, beginning with a title and date, intended for `docs/handoffs/`.

For new images use PNG, lowercase hyphenated versioned names, and a matching `-prompt.txt` containing the exact prompt or truthful render provenance. The existing `Bill-Swarm-Compare.png` is an explicit filename from Claude's brief. Preserve it in this unchanged transfer. Neutral white balance, no sepia, golden haze or film tint. Game sprites/world art need transparent backgrounds, hard edges and a declared whole-number production scale. Do not substitute generated imagery for required exported-model evidence.

Package multiple delivered files in one `chatgpt-<topic>-YYYY-MM-DD.zip`. End work-bearing replies with this block, using the current local date and real delivered filenames:

```text
## YYYY-MM-DD: Short title (ChatGPT)
- What: one or two sentences on what was made and why.
- Files: every delivered filename and its intended folder.
- For the game: destination and replacement, if any. Say "not approved yet" unless Rami approved it.
- Sizes: canvas, frame size and count, scale, transparent or opaque background; use not applicable for text.
- Notes for Claude or Rami: uncertainties, open questions and required checks.
```

## Sources in the supplied package

This note is based on Rami's instructions in the chat, the unchanged Swarm delivery's complete handoff, its runtime README, its manifest and its verification report. Those files carry the measurements and provenance. It is a continuation summary, not a verbatim export of the entire conversation.

## 2026-12-13: Codex continuation handoff (ChatGPT)

- What: Prepared a complete continuation note for local Codex, with the unchanged Swarm delivery and approved v07 reference so work can continue at GPU and motion verification.
- Files: `chatgpt-codex-handoff.md`, intended for `docs/handoffs/`; `packages/chatgpt-bill-swarm-2026-12-13.zip`, unchanged review package; `reference/v07/Bill-Expression-Rig.glb`, read-only baseline; `codex-handoff-manifest.json`, transfer integrity record. All are included in `chatgpt-codex-handoff-2026-12-13.zip` for Rami's chosen local art-review folder. The nested package retains its full existing file inventory.
- For the game: Continuation and review only, not approved yet. No game files were edited and nothing replaces approved v07. Claude retains repository integration.
- Sizes: New handoff and manifest are text, with no canvas, frames, scale or background. Reused Swarm is 0.45 m at 1x, 1,074 triangles and 38,120 bytes. Reused comparison is 1024 x 800, one frame, 2x to 1x, opaque white. Reused video is 768 x 512, 162 frames at 25 fps, 6.48 seconds, 1x, opaque white. Approved v07 reference is 932,220 bytes and unchanged.
- Notes for Claude or Rami: Actual local folder and target iPhone remain to be established. GPU execution, measured draw calls, movement-speed coupling and iPhone performance are still open. Moving to Codex does not itself authorize repository edits.
