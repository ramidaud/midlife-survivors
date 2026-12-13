# Handoff: claude.ai chat to Claude Code

**Date:** 13 December 2026, evening · **From:** Claude (claude.ai chat, project "Midlife Survivors") · **To:** Claude Code on Rami's Mac

Rami is moving the work from the claude.ai chat to Claude Code, so that Claude, Codex and Rami all work in one folder. Read `CLAUDE.md` first (it is still the rulebook), then this note, then the last entries of `docs/PROGRESS_LOG.md`.

## Where things live
- **Repo:** github.com/ramidaud/midlife-survivors. GitHub is the source of truth. **Run `git pull` first**: the Mac copy was behind when this was written.
- **Local folder:** `~/Desktop/10 Midlife Survivors/`. Read its `START HERE.md`. The game is `game.nosync/`, and the 3D source files are in `studio/3d/` (outside git): `Artie-Bill-Production-Kit/` (ChatGPT's approved Artie and Bill v07) and `Bill-Swarm/` (the Swarm Bill package). Old zips are in `archive/chatgpt-zips/`.
- **Old Extreme Pro copies** (`/Volumes/Extreme Pro/Projects/Midlife Survivors*`) are retired. Don't work there.
- **Live site:** midlifesurvivors.com. Dev pages are at midlifesurvivors.com/dev/ (rules in CLAUDE.md, "Dev pages").

## What happened today (Dec 12 to 13)
1. **Look test** (`dev/look-test/`, branch `look-test`): one office room shown five ways (A today, B steeper 3/4, C 2:1 iso, D three.js, E iso 3D). Measured findings are in `art/look-test/NOTES.md` on that branch and in PROGRESS_LOG.
2. **Three routes** (`dev/routes/`): route 1 full 3D, route 2 steeper pixel, route 3 pixel sprites in a 3D room.
3. **Swarm stress test** (`dev/stress-3d/`, `?route=1` for full 3D): three.js r128, merged room, and a Characters row (Boxes, Real animated, Real frozen, Swarm Bill). A Run test button gives fps and draw calls at 16, 50, 150 and 300 Bills.
4. **ChatGPT's real Artie and Bill v07** were too heavy for a crowd (iPhone: 10 fps at 300 Bills, about 7,850 draw calls).
5. **Swarm Bill** (ChatGPT): one piece, 1,074 triangles, 38 KB, walk done in the vertex shader (`dev/stress-3d/BillSwarmMotion.js`). **iPhone: 60 fps at 300 Bills, 45 draw calls for the whole scene.** Mac Studio: 100 fps (the screen's limit).
6. **Rami chose route 1, full 3D** (logged in GAME_DESIGN and PROGRESS_LOG). The 2D game is untouched.

## Waiting on Rami, one decision at a time (he asked for that pace)
1. **Instruction check (open):** route 1 means three CLAUDE.md edits. The wording proposed to him:
   - Locked decisions: replace "2D only (3D parked)" with "**Full 3D (route 1, decided Dec 13):** real 3D characters and rooms with an iso camera that can turn. The 2D game stays as it is until the 3D version is planned and approved."
   - Tech decisions: replace the "2D only for now" bullet with "**3D engine:** three.js (pinned version from cdnjs), tested in `dev/` pages first. Crowd enemies are one piece and one material and are drawn together (like Swarm Bill). Close-up models are kept separate from gameplay models."
   - Pixel rules for the world: keep for the current 2D game, marked as being replaced by 3D rules once the look is chosen. "One look" (menus) doesn't change.
   He hasn't answered yet: yes, yes with changes, or wait. Don't edit CLAUDE.md before he says yes.
2. **The look:** Clean 3D, Chunky 3D or Pixel filter (buttons in the route 1 test).
3. **Game Artie brief for Codex:** a light gameplay Artie like Swarm Bill (full Artie is 23 meshes, 51,079 triangles, 15 MB). Rough target: a few pieces, about 3,000 to 5,000 triangles, a light rig, close-up Artie kept separate.
4. **Artie's mug grip v17** (`docs/handoffs/chatgpt-artie-mug-grip.md`): approve or send back. Claude's notes: blotchy facets on the back of the hand and wrist, lumpy knuckles.
5. **ChatGPT's branch** `characters/production-handoffs-20261213`: merge its handoff files into `main`, keeping Claude's corrected copy of the Character Prompt Kit (`docs/handoffs/chatgpt-character-prompt-kit.md`).

Also open: the plan for moving the game itself to 3D (a big rewrite, so ask first and propose it in small, playable steps); the route 1 look decides the art rules; and the 1080p default zoom question from the look test only matters for the 2D game now.

## Codex
- Codex now takes the art and 3D jobs ChatGPT used to do, working in the same folder. Its rules are in `AGENTS.md`: a `codex/<topic>` branch, a log in `docs/handoffs/codex-changes.md`, no merging.
- Its current brief is `docs/handoffs/claude-to-codex-bill-swarm.md`. It says the GPU and iPhone tests are done and gives a first job **once Rami says go**: match Swarm Bill's walk to the game speed (84 px/s at 36 px tall, about 1.05 m/s in model units, against the 0.084 m/s the walk was made for). Ignore the read-only rule and the test plan in `chatgpt-codex-handoff.md`; they're out of date.
- Rescue branches from the old drive (listed in `START HERE.md`) still need a review: merge or delete.

## Things the chat could do that Claude Code may not
- **The roadmap page** (claude.ai artifact https://claude.ai/artifact/1dsfUZjtALvBnEkd1Nh3pf, source `docs/roadmap.html`) and **the claude.ai Project docs** can only be updated from a claude.ai chat. If you can't reach them, keep `docs/roadmap.html` and the docs current and tell Rami they need a sync from a chat. The Project's copy of PROGRESS_LOG was already behind (a sync was blocked on Dec 13).
- **Rami's Project instructions** on claude.ai still lack the "Dev pages" section of CLAUDE.md. He has a reminder to paste it.

## Working notes
- Test at phone and laptop sizes with a headless browser before pushing. cdnjs may be blocked in some sandboxes; the r128 build is also in `studio/3d/Bill-Swarm/runtime/vendor/three-r128.min.js`.
- Dev pages go straight to `main` (CLAUDE.md "Dev pages"). Game changes wait on a branch for Rami's OK.
- Rami has ADHD: short summary first, short paragraphs, bold key points, clear next steps, no em dashes. Teach one concept at a time. Keep steps small (45 to 90 minutes, ending with something he can try).
