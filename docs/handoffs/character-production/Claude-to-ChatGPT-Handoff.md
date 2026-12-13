# Use the character kit with ChatGPT and Claude

**You can use the [main character prompt kit](Midlife-Survivors-Character-Prompt-Kit.md) directly with ChatGPT.** Claude is optional: it can help refine the design, act as a creative director, and return a clear build specification. Bring that specification and its actual reference files back here for implementation.

## The practical handoff

1. Choose one character card and attach the main kit plus approved references. Include the real source model if one exists.
2. Ask Claude to refine the brief using the instruction below. Its output is a specification unless it also supplies working files and evidence.
3. Paste or attach Claude's returned Markdown packet here, together with any images/models it references. Chats do not automatically share files or memory.
4. Here, the available Blender/Python workflow can inspect source geometry, build or fit meshes and rigs, export `.blend`/GLB files, render proofs, and check the actual exported animation, eyelids, attachments, seams, and clip timing. Runtime and device tests are reported separately; a specification does not guarantee a finished asset in one attempt.

### Copy to Claude

> Read the attached Midlife Survivors prompt kit and approved references. Act as the creative director and specification writer for **[character/task]**. Preserve the identity lock and make the brief executable by ChatGPT's build workflow. Return one Markdown packet in the structure below, with copy-ready visual prompts where requested. Distinguish proposed work from actual supplied files and tests. Do not claim a working rig, physics, or game-ready result from a description or render. Record material assumptions; preserve any explicit review gate.

```markdown
# Handoff : [character or task]
## Identity lock
Role, scale, silhouette, palette, anatomy, asymmetry, props; five fixed features.
## References and visual prompts
Actual filenames/attachments; front, back, side and expression prompts as needed.
## Requested build
Mesh parts, rig family, face controls/presets, formats and target runtime.
## Motion and interaction
Clip names, durations, loops, root motion, contacts/events; physics scope.
## Deliverable status
| File/item | specified / built / tested / pending | Supplied file or test evidence |
|---|---|---|
## Acceptance and next action
Checks, assumptions, unresolved blockers, explicit approval gates and first task.
```

**Specified** means planned. **Built** means a real file exists; it is delivered only when the file is supplied and accessible. **Tested** names a check that actually ran and its result. **Pending** identifies unfinished or unverified work.

### Paste here with the returned packet

> Use this packet and the attached source/reference files to carry out the requested build. Preserve its identity lock, scope and explicit review gates. Inspect the actual inputs, produce reviewable files, and report what is built, delivered, tested, and still pending.

## Keep these distinctions clear

- Transparent frames and sprite atlases are **baked 2D sprites**. A native editable 2D rig additionally needs layers, pivots, controls, and a project verified in the chosen 2D tool.
- Authored or baked motion is animation. **Live physics** requires implemented runtime behaviour and a tested scene; settings in a brief are a specification.
- A shared folder or Git repository can hold the packets and files **once both environments have access**. The shared repository `ramidaud/midlife-survivors` has been identified; handoff-branch publication is pending in this snapshot. This session has no direct bridge to Claude's local disk or chat. The repository hub at `docs/handoffs/character-production/` provides manual handoffs and ownership records, not automatic agent messaging or a filesystem lock.

**Current Artie prop gate:** the orange-mug task starts with an empty-handed default, separate mug, fitted hand/handle sockets, and a natural grip. Two-angle close-ups require your grip approval **before pickup/held-motion/set-down animation begins**. Work stays in an isolated test scene.
