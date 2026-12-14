# Midlife Survivors: Instructions for any AI agent

**Read `CLAUDE.md` first.** It is the single source of truth for this project: who Rami is, how sessions work, tech decisions, style rules (no em dashes), and the design spirit. Follow it as if it were written for you.

## Agent roster (set Dec 13, 2026)
Every agent works from this one repo clone: `~/Desktop/10 Midlife Survivors/game.nosync`. Raw source assets that are not in git live next to it in `~/Desktop/10 Midlife Survivors/studio/`. Ignore any other copy you find (an old one on the Extreme Pro drive was retired).

| Agent | Job | Reads first | Writes to | Edits code? |
|---|---|---|---|---|
| **Claude** | Lead developer. Folds handoffs into the game, keeps the docs current, publishes the playtest. | `CLAUDE.md`, `docs/ROADMAP.md`, last entries of `docs/PROGRESS_LOG.md`, new `docs/handoffs/*` | Code on any branch; the **only agent that merges to `main`**, and only after Rami's OK | Yes |
| **Codex** | Art batches and art integration. Blender modeling, procedural props, optimization, visual comparisons and runtime asset prep in the Miniature Workshop. | `CLAUDE.md`, this file, `assets/art-direction/STYLE_GUIDE.md`, `studio/3d/Workshop/GUIDE.md`, its brief in `docs/handoffs/` | A `codex/<topic>` branch, plus a log entry in `docs/handoffs/codex-changes.md`; editable 3D sources stay in `studio/3d/Workshop/` | On its branch only |
| **Gemini / Antigravity** | Code tasks Rami assigns. | `CLAUDE.md`, this file | A `gemini/<topic>` branch, plus a tagged entry in `docs/PROGRESS_LOG.md` | On its branch only |
| **ChatGPT** | Image generation and design notes. | Its brief in `docs/handoffs/` | Notes in `docs/handoffs/chatgpt-changes.md`; images handed to Rami, then Claude or Codex places them | No |
| **Grok** | Balance, specs and design reviews. | Its brief in `docs/handoffs/` | Notes in `docs/handoffs/grok-changes.md` (specs as `grok-<topic>.md`) | No |
| **Nano Banana 3** | Image generation tests (art direction trials). | `assets/art-direction/STYLE_GUIDE.md` and its brief | Notes in `docs/handoffs/nanobanana-changes.md`; images handed to Rami | No |
| **Muse** | Reviews Rami's Facebook and Instagram posts. | `docs/handoffs/muse-social-feedback.md` | Feedback only | No |

**Rules for everyone**
- `docs/handoffs/` is the only inbox. A note anywhere else (Desktop, Downloads, a chat) does not count until it lands here.
- One branch per task, named `<agent>/<topic>`. Never push to `main` unless you are Claude and Rami said yes.
- Agents that cannot edit this folder hand their files to Rami, who drops them into `docs/handoffs/` (notes) or `~/Desktop/10 Midlife Survivors/studio/` (raw assets).

## 3D environmental props: the Blender Miniature Workshop (Dec 14)
The standard workflow for every 3D environment prop (office, Maple Hollow, neighborhood, furniture, landmarks). Full rules and creative direction are in `CLAUDE.md` under "Blender Miniature Workshop".
- **Where:** `~/Desktop/10 Midlife Survivors/studio/3d/Workshop/` (outside the repo). Read its `GUIDE.md` first. Blender 5.3: `/Applications/Blender.app/Contents/MacOS/Blender`.
- **Commands:** `./workshop new|edit|build|review <name>`. A build writes Phone and High GLBs, a `report.json`, `review.png` beside the full 4:59 desk, and phone-size previews.
- **Bar:** the full 4:59 desk. Handcrafted miniature, chunky silhouette, one tiny story ("someone was just here"), Clean 3D look, no generic low-poly filler, no photorealism, haze, tilt-shift or depth of field. Coffee orange is Artie's only.
- **Limits:** Phone under 2,000 triangles per ordinary prop. High may add detail up to the desk's 28,402 ceiling, but most props use far less. Both tiers share footprint and placement.
- **Git:** `.blend` files and private photos never go in the repo. Only GLBs Rami approved come in, on a branch, and Claude integrates them and checks performance in the real game.
- Character rigs and animation are not part of this kit yet.

## Differences when you are not Claude (e.g. Antigravity / Gemini)
- **Skip** the steps that only Claude can do: publishing to claude.ai artifacts (the playtest and roadmap pages) and syncing the claude.ai Project. Don't edit `docs/roadmap.html` either; Claude republishes it.
- **Playtest locally instead:** open `index.html` in a browser. It runs straight from the folder with no server or build step.
- **Still keep the docs current** after every finished step: `docs/ROADMAP.md`, `docs/PROGRESS_LOG.md`, `docs/LEARNING_NOTES.md`, `docs/GAME_DESIGN.md`.
- **Bump the version after every finished step:** update `src/data/version.js` (`version`, `displayVersion`, `lastUpdated`, `build`, and prepend a new `changelog` entry) and increment `BUILD` in `src/loader.js`. New code files go in its `GAME_FILES` list (not as `<script>` tags in `index.html`).
- **Tag your log entries** with the tool name, e.g. `## 2026-11-03: Bills chase the player (Antigravity)`, so Claude can catch up, republish the playtest and sync the Project next time.
- **Don't change the rules** in `CLAUDE.md` or the tech decisions (Phaser 3 from cdnjs, no build step) without Rami's OK.
- **ChatGPT, Gemini and Grok** don't edit this folder. Their notes arrive in `docs/handoffs/<tool>-changes.md`.
- **Art preview:** `art-test.html` is shown inside the devlog's Art Room (`devlog/art/`, loaded with `?embed=1`, which hides its eyebrow and nav links). Keep working in `art-test.html`; the devlog page picks up changes automatically.
- **Play stats (V. 1.30.1):** the game sends one anonymous row per run to the Supabase `runs` table and counts visits with GoatCounter (`src/telemetry.js`). **Testing must never send real stats or scores:** open the game with `?nostats=1`, or block `supabase.co` and `goatcounter.com` / `gc.zgo.at` in your test harness. Never post test rows to the leaderboard either.
