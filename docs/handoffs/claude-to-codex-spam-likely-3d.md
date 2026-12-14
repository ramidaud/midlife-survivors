# Claude to Codex: build Spam Likely in 3D (crowd model)

**Date:** 14 December 2026 · **From:** Claude (lead developer) · **To:** Codex, via Rami
**Status:** DRAFT, waiting on Rami's review. Rami approved ChatGPT's look on Dec 14.

## Why
Rami wants the other villains in 3D, and he wants how they go down to be a big part of the fun. On the 3D play page (`dev/play-3d/`) all ten enemy kinds are still tinted Swarm Bills. Spam Likely goes first (Rami's pick): the phone that creeps up, stops to ring, then dashes at you in a straight line.

## The look (approved)
On Rami's Mac in `studio/spam-likely-review/`:
- `turnaround.png`: front, side, back, game view, and a lineup with Swarm Bill and Artie.
- `poses.png`: creeping walk, ringing (jolted off the ground, screen lit teal), dashing (sprinter lean, blur of feet).
- ChatGPT's notes and prompts: `docs/handoffs/chatgpt-changes.md`, "Spam Likely look review".

Keep: chunky beveled slate case (#526078 bumper, #303750 sides), flat navy #171C35 screen, angry cream #F2D7A1 brows and eyes, **no mouth**, russet #874C3B decline button left and teal #3E7775 accept button right with cream handsets, navy mitten fists and two separate short legs with chunky shoes, a small camera on the back. **No coffee orange anywhere on him.** The extra shoes in the dash pose mean motion only; don't model them.

## Job 1: the crowd model (`codex/spam-likely-3d`)
Same contract as Swarm Bill (`docs/handoffs/Bill-Swarm-to-ChatGPT.md`):
- **One mesh, one primitive, one material.** Vertex colours only, no textures.
- **About 800 to 1,000 triangles, never over 1,500.** No skin, morphs or clips. GLB under 150 KB.
- **Height 22/24 of Swarm Bill:** about 0.41 m. Origin on the ground between the feet, +Y up, facing +Z.
- Face and buttons are flat colour on the screen, slightly raised so they don't flicker.
- **Motion mask in UV0, like Bill:** u = part id (0 body, 1 left leg, 2 right leg, 3 left arm, 4 right arm), v = weight. Add one more id, **5 = screen**, so the shader can light the screen when he rings.
- Build it in Blender on the Mac. Use the Workshop's checks and phone previews where they fit (`studio/3d/Workshop/GUIDE.md`), and keep the editable source in the Workshop.
- Hand back a comparison sheet from the exported GLB (front and game view at 36, 64 and 256 px, beside Swarm Bill) and the GLB check numbers.

## Job 2: his motion (`SpamSwarmMotion.js`)
Done in the vertex shader like `BillSwarmMotion.js`, with no skeleton, and all Spam Likelys in one draw call. The crowd is mixed, so the state is **per instance** (an instanced attribute), not one shared uniform:
- **Creep:** short tiptoe steps, slightly hunched, feet planted (step by distance travelled, like Bill's gait fix).
- **Ring:** stops, whole-body sideways rattle with little hops, fists up, **screen glows teal** (part 5). It lasts `ringPauseMs` (620 ms) after `ringAfterMs` (1,450 ms), the same timing as today (`dev/play-3d/midlife.js`).
- **Dash:** hard forward lean, very fast steps, fists pumping, at `dashSpeed` 275.
- A hit flash and the defeat squash still come from the crowd code, as they do for Bill.

## Job 3: put him in the 3D play page
- In `dev/play-3d/crowd.js`, draw `spamCall` with its own instanced mesh. Every other kind stays a tinted Bill for now. Budget: **at most 2 extra draw calls** (his mesh and its shadow).
- **His defeat (Rami's direction: splats, poofs, tears):** the ringtone cuts off mid-ring, the screen flashes, the case cracks, and he bursts into a few chunky slate plastic chips, with a **CALL ENDED** floor mark in the style of Bill's red PAID stamp. Use the existing pools in `dev/play-3d/defeats.js` (chips in the scrap pool, the mark in the stamp pool). Add no new pools and no new draw calls. Reference: `dev/defeats/` (Bill's mix, Rami's pick).
- Keep the data-driven style: his numbers stay in `midlife.js` and `data.js`.

## Gate (Phone quality)
- **300 enemies on screen with about half of them Spam Likely, at 60 fps on Rami's iPhone,** with no hitches after warm-up. Claude runs the iPhone check with Rami.
- Check at laptop and phone sizes. Turn the camera to all four corners, so the face reads from every side.

## Rules
- `AGENTS.md`: work on `codex/spam-likely-3d`, log in `docs/handoffs/codex-changes.md`, and don't merge to `main`. Claude merges after Rami's OK. Pull first.
- Don't touch the 2D game (`index.html`, `src/`) or Bill's files.
- A close-up Spam Likely (for menus and cutscenes) is **not** part of this job.

## Hand back
The branch, a log entry, the comparison sheet, and a short clip or stills of creep, ring, dash and the CALL ENDED defeat at real size.
