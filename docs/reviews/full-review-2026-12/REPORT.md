# Midlife Survivors 3D: Full Game Review and Accessibility Pass (Dec 15, 2026)

**Summary:** The 3D office runs at a rock-solid 60 fps on Phone and Desktop with zero console errors, and its design-system menus (Title, Shop, Settings, Pause, Level-Up, Results) already pass almost every contrast, type, and keyboard check. The biggest gaps for a real playtester's first run are early-game survival (3D is missing 2D's New Hire Orientation, so fresh runs get swarmed by Late Fees around Age 41 to 43), subtle damage and door-open feedback at phone size, and several unfinished rooms (empty floors, placeholder white cubes on the reception desk, clipping props). Turning `?look=grown` on by default and fixing the top 10 items below would immediately lift the whole 3D build close to the 4:59 desk bar.

---

## 1. Top 10 Fixes (Ranked for a Playtester's First Run)

### 1. Port 2D's "New Hire Orientation" (and softer early Late Fees) into 3D
- **What's wrong:** Every fresh-save 3D auto-player run died between Age 40.9 and Age 45.9, and 4 of 5 deaths were to fast Late Fees (125 px/s) splitting from unpaid 3-HP Bills before Artie could build a second weapon. In 2D, new players get softer 2-HP Bills until Age 43 and +2 max HP for their first 2 runs; 3D doesn't have that yet.
- **Evidence:** ![Age at death chart](charts/chart1_age_at_death.png)
- **Where:** All districts (start of run, Age 40 to 43), Phone and Desktop, Phone and High.
- **Suggested fix:** Give fresh saves 2-HP Bills until Age 43 and +2 starting HP for the first 2 runs (matching 2D), and add a slight early-wave bump after Age 43 so experienced players feel the pace pick up sooner.
- **Size:** S (under an hour) | **Best agent:** Claude (code)

### 2. Make taking damage unmistakable at Phone size (and for colorblind players)
- **What's wrong:** On a busy 390x844 phone screen, Artie can lose 3 to 12 HP in under 4 seconds with almost no visible warning. The red edge flash is too brief to catch between frames, there is no numeric HP counter on the HUD, and the thin sage-green HP bar under Artie's feet turns mid-grey in deuteranopia and protanopia simulations (blending into the blue-grey carpet).
- **Evidence:** ![Deuteranopia busy phone](shots/busy-phone-phone-deuteranopia.jpg) | [Taking damage clip (MP4)](clips/phone-busy-taking-damage.mp4)
- **Where:** HUD and world marker during combat, Phone 390x844 and older iPhone 414x896, Phone and High.
- **Suggested fix:** Add a compact HP heart/number readout inside the top-left HUD block, lengthen the hit vignette slightly (respecting Reduce Motion), and give the under-foot HP bar a bright cream-on-navy segmented fill or low-HP icon so it reads without color.
- **Size:** M (a sitting) | **Best agent:** Claude (code)

### 3. Fix the desktop movement hint overlapping the opening district ticker
- **What's wrong:** During the first 5 seconds of every desktop run, the "Move with WASD, arrows or a stick." pill sits directly on top of the second line of the bottom district ticker, cutting off the joke in every single district.
- **Evidence:** ![Lobby desktop ticker overlap](shots/lobby-desktop-high-overview.jpg)
- **Where:** All 8 districts at run start, Desktop 1440x900, Phone and High.
- **Suggested fix:** Route the movement hint through the message router (or offset it above the ticker and hide it while a ticker is visible) so two bottom boxes can never stack.
- **Size:** S (under an hour) | **Best agent:** Claude (code)

### 4. Wire up the 7 Accessibility settings from `DEFAULT_ACCESSIBILITY` in 3D Settings
- **What's wrong:** `window.DEFAULT_ACCESSIBILITY` defines 7 accessibility options (text scale, high contrast, colorblind mode, screen shake, game speed, auto-magnet, large captions), and `career.js` preserves them in the save file, but **none of them appear in the 3D Settings menu or do anything in the 3D game**.
- **Evidence:** ![Settings menu on phone](shots/settings-phone-phone-a11y.jpg)
- **Where:** Settings menu and 3D gameplay, all sizes, Phone and High.
- **Suggested fix:** Add an "Accessibility" subsection (or sheet) in 3D Settings and wire at least Text Scale, High Contrast, Colorblind Palette/Shapes, Game Speed, and Auto-Magnet into `play.js` and `ui.css`.
- **Size:** L (multi-step job) | **Best agent:** Claude (code)

### 5. Turn `?look=grown` on as the default look
- **What's wrong:** The current default lighting looks flat and washed out on large floors (Lobby terrazzo, Break Room tile, Bullpen carpet). `?look=grown` steps the floor back, deepens navy shadows, and adds crisp contact grounding around desks and sofas with zero extra draw calls.
- **Evidence:** ![Lobby default vs grown](shots/lobby-desktop-high-default-vs-grown.jpg)
- **Where:** All 8 districts, Phone and Desktop, Phone and High.
- **Suggested fix:** Flip `?look=grown` to default (keeping `?look=flat` as a fallback switch) and do a quick check in the dark Server Room so slate Spam Calls still pop.
- **Size:** S (under an hour) | **Best agent:** Antigravity (look)

### 6. Make age-gated door unlocks clearly announce "DOOR OPEN" and point the way
- **What's wrong:** When doors unlock at Age 45, 50, 55, or 60, the game only shows a quiet bottom ticker (e.g., `EXECUTIVE WING · Age 55. Your old desk plant made it up here first.`), which looks identical to entering a room and gives no clue which direction the newly opened door is.
- **Evidence:** ![Busy phone Age 55 door ticker](shots/busy-phone-phone-weaponsall.jpg) | [Age 45 door clip (MP4)](clips/phone-age45-door-and-event.mp4)
- **Where:** Bullpen / central hub at milestone ages (45, 50, 55, 60), Phone 390x844 and Desktop, Phone and High.
- **Suggested fix:** Prefix unlock messages with `DOOR OPEN ·`, show a brief edge arrow pointing toward the unlocked wing for 6 seconds, and play a distinct badge-reader chime.
- **Size:** M (a sitting) | **Best agent:** Claude (code)

### 7. Replace placeholder white cubes on the Lobby reception counter and fix prop clipping
- **What's wrong:** Two untextured plain white cubes sit on the Lobby reception counter, a copier clips straight into the side of a Server Room rack, and the Wellness quiet pod overlaps and buries a wall poster behind it.
- **Evidence:** ![Lobby placeholder cubes](shots/lobby-desktop-high-overview.jpg) | ![Wellness pod clipping poster](shots/wellness-desktop-high-overview.jpg)
- **Where:** Lobby, Server Room, and Wellness Corner, Phone and Desktop, Phone and High.
- **Suggested fix:** Swap the two white cubes for finished monitor/phone props from the Miniature Workshop, shift the Server Room copier out of the rack footprint, and nudge the Wellness wall poster clear of the quiet pod.
- **Size:** M (a sitting) | **Best agent:** Codex (art/3D)

### 8. Differentiate Spreadsheet orbiters from Bills and brighten Spam Likely on dark floors
- **What's wrong:** At phone size during a busy fight, Artie's orbiting Spreadsheet weapon (small white paper rectangles) looks very similar to incoming Bills, while dark-slate Spam Likely phones blend into the blue-grey Bullpen carpet and Server Room floor (especially in colorblind modes).
- **Evidence:** ![Busy phone weapons all](shots/busy-phone-phone-weaponsall.jpg)
- **Where:** Bullpen and Server Room during combat, Phone 390x844, Phone and High.
- **Suggested fix:** Give Spreadsheet orbiters a subtle coffee-orange border/tint (consistent with "coffee orange = Artie's weapons") and add a brighter cream bezel or glow ring around Spam Likely phones so they read on dark floors.
- **Size:** S (under an hour) | **Best agent:** Codex (art/3D) or Antigravity (look)

### 9. Dress the emptiest floors (Break Room, Lobby, Server Room, Conference corridor)
- **What's wrong:** Compared with the richly detailed 4:59 Bullpen desks, the Break Room, Lobby, Server Room aisle, and Conference corridor have huge bare floor stretches filled only with repeating coffee-ring stains and tiny loose paper decals.
- **Evidence:** ![Breakroom empty floor](shots/breakroom-desktop-high-overview.jpg)
- **Where:** Break Room, Lobby, Server Room, Conference corridor, Desktop 1440x900 and Phone 390x844, Phone and High.
- **Suggested fix:** Add 2 to 3 medium "someone was just here" hero props per room (a breakroom table cluster with chairs and pizza box, lobby stanchions/planter, server crash cart, conference coffee station) and tone down the repeating floor coffee-ring pattern.
- **Size:** L (multi-step job) | **Best agent:** Codex (art/3D)

### 10. Increase the touch target height of the "Clock in from your home screen" link
- **What's wrong:** `button.link` ("Clock in from your home screen") inside the Employee File panel measures `195 x 19 px` on Phone and `244 x 24 px` on Desktop, failing the 44 px minimum touch target rule (the only touch-target failure in the entire 3D UI).
- **Evidence:** ![Title desktop link](shots/title-desktop-high-screen.jpg)
- **Where:** Title screen (Desktop Employee File panel) and Employee File sheet (Phone 390x844, iPhone 414x896, iPad).
- **Suggested fix:** Give `button.link` at least `min-height: 44px` and vertical padding so thumbs can tap it reliably.
- **Size:** S (under an hour) | **Best agent:** Claude (code)

---

## 2. Full Findings by Area

### Group 1: Look and Quality (Part A1)

#### Visual bugs found (outside "Already being fixed")
- **[High] Desktop `#hint` overlaps `#area` ticker:** In all 8 districts on Desktop 1440x900, the movement hint covers the second line of the opening district ticker (`lobby-desktop-high-overview.jpg`, `breakroom-desktop-high-overview.jpg`).
- **[High] Placeholder white cubes on Lobby reception counter:** Two untextured white rectangular boxes sit on top of the reception desk (`lobby-desktop-high-overview.jpg`, `lobby-phone-phone-overview.jpg`).
- **[High] Prop-on-prop and prop-on-poster clipping:**
  - Server Room: a copier clips into the right-most server rack (`server-desktop-high-overview.jpg`).
  - Wellness Corner: the "SHHH IN A CALL" quiet pod blocks and clips into a white wall poster directly behind it (`wellness-desktop-high-overview.jpg`).
  - Wellness Corner: the center yoga mat lies across the `"WELLNESS"` floor stencil and clips a paper decal (`wellness-desktop-high-overview.jpg`).
  - Bullpen: `"BULLPEN"` and `"HR"` floor text runs underneath the edge of the lower desk pod (`bullpen-desktop-high-overview.jpg`).
  - Conference Rooms: the `"IN USE / BOOKED UNTIL RETIREMENT"` glass-wall sign partially blocks `"9 HOUR BANDWIDTH"` on the floor (`conference-desktop-high-overview.jpg`).
- **[Medium] Dark navy void triangles visible in camera corners:** In Break Room (top-center), Executive Wing (bottom-right), Wellness Corner (top-left), and Server Room (bottom-right), the camera peeks past exterior walls into empty navy void (`wellness-desktop-high-overview.jpg`, `breakroom-desktop-high-overview.jpg`).
- **[Medium] Parking Lot car scale and roof art:** Parked cars are smaller than a single Bullpen desk pod (Artie stands nearly roof-high next to them), and their roofs look like striped cardboard boxes with upside-down `"LATE"` stamps (`parking-desktop-high-overview.jpg`).
- **[Medium] Out-of-place props in Executive Wing:** A turquoise vending machine sits inside the Executive glass hallway, and a tiny standalone webcam/camera sits on the open floor near the executive desk (`executive-desktop-high-overview.jpg`).
- **[Medium] Floating red faceted orb in Lobby corner + dithering halo on elevator doors:** Visible in the background of `levelup-phone-phone-cards.jpg` near the north Lobby wall.
- **[Low] Pale floor stencil contrast in Lobby:** `"LOBBY"` and `"WELCOME"` cream stencils sit on pale cream terrazzo and nearly vanish (`lobby-desktop-high-overview.jpg`).
- **[Low] Opening video has no visible skip hint:** On a fresh load, the 4:59 opening video plays fullscreen at `z-index: 1000` with no "Tap to skip" cue.

#### Top 10 weakest-looking spots (ranked vs. the full 4:59 desk bar)
1. **Break Room center floor (`breakroom-desktop-high-overview.jpg`):** Giant empty checkerboard expanse with one lonely round table and a taped-off blank rectangle.
2. **Lobby reception counter and surrounding floor (`lobby-desktop-high-overview.jpg`):** Two untextured white placeholder boxes on the desk and huge bare terrazzo dotted with repeating coffee rings.
3. **Server Room main aisle (`server-desktop-high-overview.jpg`):** Wide empty grid floor flanked by copy-pasted identical server racks (even the same "DO NOT UNPLUG" note on every top) and a clipping copier.
4. **Parking Lot asphalt and cars (`parking-desktop-high-overview.jpg`):** Repeating mechanical oil-stain grid pattern and toy-sized cars with cardboard-like striped roofs.
5. **Conference Rooms exterior corridor (`conference-desktop-high-overview.jpg`):** Big empty purple-grey carpet hallway filled only with scattered loose paper decals.
6. **Wellness Corner back wall and void edge (`wellness-desktop-high-overview.jpg`):** Quiet pod clipping a wall poster, yoga mat covering floor text, and a dark navy void triangle at top-left.
7. **Executive Wing hallway (`executive-desktop-high-overview.jpg`):** Random vending machine in a wood-paneled executive corridor and a tiny stray stand prop on the floor.
8. **Bullpen right-hand open aisle (`bullpen-desktop-high-overview.jpg`):** The desk pods themselves hit the 4:59 bar, which makes the wide empty blue carpet strip beside them look noticeably bare by contrast.
9. **Lobby elevator wall (`lobby-desktop-high-overview.jpg`):** Flat slate-blue panels with minimal trim or floor-indicator storytelling compared with the rich desks.
10. **Server Room south boundary (`server-desktop-high-overview.jpg`):** Cutaway wall exposes a sliver of a neighboring room's poster across a dark void strip.

#### Readability guardrails
- **Artie, mug, and ring:** Clear and punchy on cool floors (Bullpen, Server, Conference, Lobby navy rug). On warm floors (Executive terracotta rug, Wellness cork), Artie's orange pants and ring lose a bit of pop and rely on his dark outline.
- **Enemies on every floor:** Cream Bills read sharply on every floor. Dark-slate Spam Likely phones lose silhouette contrast on the slate-blue Bullpen carpet and dark Server Room floor.
- **Receipts, coins, and loot:** Birthday cake pops well; loose XP gems and coins are tiny on Phone 390x844 (the gems/pickups look is already being updated in another PR).
- **Coffee orange rule:** Held cleanly across the world; Artie's slacks, mug, and ground ring carry coffee orange, and no room props steal it.

#### Default vs. `?look=grown` (honest verdict + 3 pairs)
`?look=grown` is a clear upgrade over the default lighting and **should become the default**. By stepping the floor brightness and saturation back slightly while deepening cool navy shadows and warm desk pools, it gives the office the handcrafted miniature depth Rami wants and makes Artie, Bills, and furniture pop immediately without adding a single draw call or hurting Phone frame rate. The only thing to watch after flipping it on is the already-dark Server Room so dark-slate Spam Likely phones stay readable.

| Bullpen (Desktop High) | Lobby (Desktop High) | Busy Age 55 (Phone) |
|---|---|---|
| ![Bullpen pair](shots/bullpen-desktop-high-default-vs-grown.jpg) | ![Lobby pair](shots/lobby-desktop-high-default-vs-grown.jpg) | ![Busy pair](shots/busy-phone-phone-default-vs-grown.jpg) |

#### Baseline draw calls and triangles (`?weapons=all&age=55&spot=busy`)

| Configuration | Draw Calls | Triangles | Bills Alive | FPS / JS ms |
|---|---:|---:|---:|---|
| **Phone 390x844 (`?q=phone`)** | **33** | **131,511** | 23 | 60 fps, 0.89 ms JS |
| Phone 390x844 (`?q=high`) | 42 | 413,013 | 28 | 60 fps, 0.89 ms JS |
| Desktop 1440x900 (`?q=phone`) | 33 | 132,909 | 26 | 60 fps, 1.01 ms JS |
| **Desktop 1440x900 (`?q=high`)** | **45** | **508,699** | 28 | 57 fps, 0.99 ms JS |

Per-district overview baselines (`?gates=open`, 0 console errors across all 25 captures):
- **Phone (`?q=phone`, 390x844):** 18 to 28 calls (34.6k to 81.1k tris); `busy` = 31 calls, 105.5k tris.
- **Desktop (`?q=high`, 1440x900):** 23 to 39 calls (91.1k to 390.5k tris); `busy` = 41 calls, 440.5k tris.

---

### Group 2: Difficulty, Pacing, and Feel (Part A2)

#### Methodology and 2D comparison
- **Auto-player (`tools/autoplayer.py`):** Press-only WASD movement (isometric-mapped) + level-up card clicks. Never mutates game state. Kites away from dense enemies, sweeps gems when safe, avoids walls/desks.
- **3D Runs (5 total, fresh save, no 401(k) upgrades):**
  - `3d_run1_real_first` (`?speed=1`, real speed, first pick): died **Age 40.9** (Level 2, 6 paid, 00:42, Late Fee).
  - `3d_run2_2x_first` (`?speed=2`, first pick): died **Age 45.9** (Level 4, 38 paid, 02:12, Late Fee, 3 level-ups).
  - `3d_run3_2x_random` (`?speed=2`, random pick): died **Age 42.0** (Level 2, 7 paid, 00:44, Bill).
  - `3d_run2_4x_first` (`?speed=4`, first pick): died **Age 43.6** (Level 1, 10 paid, 00:40, Bill).
  - `3d_run3_4x_random` (`?speed=4`, random pick): died **Age 43.2** (Level 1, 9 paid, 00:36, Bill).
- **2D Comparison:** The 2D game (`index.html?nostats=1`) has **no `?speed=` switch** (and opens a first-run Comfort modal + Shift Briefing before play). Comparing `src/data/enemies.js`, `src/data/pickups.js`, and `src/data/modes.js` directly against `dev/play-3d/data.js` explains the exact pacing gap:
  - Base wave cadence (`45s/year`, `1400ms` at 40 -> `820ms` at 42 -> `700ms` at 43.5 -> `520ms` at 45 -> `380ms` at 50) and XP curve (`8 -> 15 -> 24 -> 36`) are **identical** in 2D and 3D.
  - **What 2D has that 3D is missing:** (1) **New Hire Orientation** (`billHp: 2` until Age 43 and `+2 maxHp` for a player's first 2 runs), (2) **Bosses** (Performance Review at 45, New Boss at 48, Holiday Party at 52, Reorg at 56, All-Hands, Gold Watch at 63.5), and (3) **Comfort Zone Tax** (dynamic intensity boost when the player is cruising).

#### Pacing charts and logs
- ![Age at death](charts/chart1_age_at_death.png)
- ![Enemies over age](charts/chart2_enemies_over_age.png)
- ![HP over age](charts/chart3_hp_over_age.png)
- ![Level-up intervals and 2D vs 3D](charts/chart4_levelup_and_2d_vs_3d.png)
- Raw CSV logs: `logs/3d_run1_real_first.csv`, `logs/3d_run2_2x_first.csv`, `logs/3d_run3_2x_random.csv`, `logs/3d_run2_4x_first.csv`, `logs/3d_run3_4x_random.csv`.

#### Dead stretches and damage spikes
- **[High] Opening dead stretch (Age 40.0 to 41.8, Bullpen/Lobby):** In `3d_run2_2x_first`, it took **82.7 game seconds** to reach Level 2 because 3-HP Bills take 1.95s each to kill with Level 1 Coffee Splash, and kiting keeps you off dropped gems.
- **[High] Mid-early XP drought (Age 42.6 to 45.9, Bullpen/Corridors):** After Level 4 (116s), `3d_run2_2x_first` went **149 game seconds** without another level-up while enemy count climbed from 33 to **127** (pushing Artie away from the XP pile).
- **[High] Damage Spike #1 (Age 41.81 to 41.92, Bullpen/Corridors):** Lost **5 HP in 4.7 game seconds** (12 -> 7 HP, 33 enemies alive) when unpaid Bills split into Late Fees.
- **[High] Damage Spike #2 (Age 45.61 to 45.63, Bullpen/Corridors):** Lost **4 HP in 1.0 game second** (5 -> 1 HP, 127 enemies alive), followed by a fatal Late Fee hit.
- **[Medium] `?speed=4` skews balance:** `?speed=4` accelerates the age clock 4x without scaling weapon fire rate, so testing at `?speed=4` hits Age 42 waves after only 22 real seconds of firing (good to keep in mind for dev testing).

#### Playtester verdict (checking Rami's note)
- **Checking Rami's note ("feels like 2D, challenging, a hair too slow"):** The data backs him up! Because 3D uses 2D's exact `1400ms` opening wave and `45s/year` clock, the first 30 seconds feel a hair slow to an experienced player (waiting for Bills to walk in and taking 3 coffee hits per Bill). At the same time, without 2D's New Hire Orientation, a brand-new player who doesn't focus-fire Bills gets ambushed by fast Late Fees around Age 41 to 43.
- **Too easy?** No. Fresh saves without 401(k) upgrades are actually *harder* than 2D's first two runs because of 3-HP Bills and Late Fee splits.
- **Too slow?** Slightly in Age 40 to 42 (low enemy density + slow 1-damage Coffee Splash) and between Age 45 and 60 because 3D doesn't have the milestone Boss fights yet to punctuate the waves.
- **Where did it get fun?** The moment Artie hits Level 2 to 4 and stacks Dad Joke + Dark Roast + The Word "No." (around Age 41.8 to 43 in Run 2), carving through 60 to 100+ Bills feels great.
- **Where did it get boring?** The opening 20 to 30 seconds waiting for the first 8 gems, and long stretches without a boss objective.
- **Did any death feel unfair?** Yes: dying to a sudden Late Fee pack at Age 40.9 (`00:42`) or losing 4 HP in 1.0 second at Age 45.6 with almost no visual hit feedback felt harsh.

---

### Group 3: Player Feedback Clarity at Phone Size (Part A3, 390x844)

| Event | Clear in 0.5s on busy phone? | What's present now | What's missing | Severity |
|---|---|---|---|---|
| **Weapon hit** | **Partly** | Subtle projectile contact, quiet sound, enemy flinch | At phone size, Coffee Splash drops are tiny and quiet; hits blend into dense crowds | Medium |
| **Enemy dies** | **Yes** | Pop animation, red "PAID" stamp on floor, audio pop, gem drop | Works well! The "PAID" stamp is a great signature payoff | Low |
| **Pick something up** | **Partly** | Gem magnets in, XP bar at top fills subtly, quiet chime | XP bar is a thin hairline at the very top edge; no subtle pulse or "+XP / +HP" pop | Medium |
| **Take damage** | **No** | Brief edge flash (missed in 0/36 frames during a 3-HP drop in Clip 1), thin HP bar under feet | **Needs HUD HP counter, stronger/longer hit telegraph, and colorblind-safe HP bar** | **High** |
| **Level up** | **Yes** | Game pauses, clean bottom sheet with 3 large cards, clear focus ring | Reads immediately and comfortably with thumbs | Low |
| **Door opens** | **No** | Bottom `#area` ticker only (`EXECUTIVE WING · Age 55...`) | Looks identical to room entry; **no "DOOR OPEN" badge, no directional arrow, no chime** | **High** |
| **Boss / Swarm event** | **Partly** | Swarm events use top `#alarm` headline slot under HUD cleanly | **Boss fights are not in 3D yet**; no boss health bar or spotlight band yet | Medium |

#### Message router compliance
- **Alarms (`#alarm`) and Story (`#area`):** Properly separated in `events.js` with cooldown gaps (1.2s headlines, 0.8s tickers, 60s repeat suppression). Nothing covers the floor around Artie.
- **Two violations found:**
  1. **[High]** `#hint` (movement hint) bypasses the router and overlaps `#area` on Desktop.
  2. **[Medium]** `#reward` (achievement toast) can display at the same time as `#area` during a run (two bottom bars at once).

#### Screen recordings (3 weakest moments, Phone 390x844, all under 5 MB)
1. [Busy hits, deaths, and pickups (1.48 MB MP4)](clips/phone-busy-hits-deaths-pickups.mp4): Artie takes 3 hits (12 -> 9 HP) with zero captured hurt-flash frames; Spreadsheet orbiters visually blend with Bills.
2. [Taking damage to death (0.49 MB MP4)](clips/phone-busy-taking-damage.mp4): HP drops 12 -> 0 in under 4.5 seconds with minimal visual warning beyond the tiny under-foot bar.
3. [Age 45 door unlocks (1.61 MB MP4)](clips/phone-age45-door-and-event.mp4): Break Room and Parking Lot doors unlock via quiet bottom story tickers with no directional indicator.

---

### Group 4: Accessibility Pass (Part B)

#### Contrast, text size, Silkscreen, and touch targets (390x844, 414x896, 820x1180, 1180x820, 1440x900)
- **Contrast (WCAG 2.2 AA + house rules):** **Pass across all audited menus** (Title, Shop, Settings, Pause, Level-Up, Results, HUD). Warm white `#FFF0CF` on navy `#171C35` measures ~14.8:1, cream pay stub `#F2D7A1` with navy text measures ~12.4:1, and **zero russet or teal small text** violations were found.
- **Text size and Silkscreen rule:** **Pass across all 5 viewports.** No readable body text under 14 px on Phone; Silkscreen is kept to short uppercase labels of 4 words or fewer.
- **Touch targets (44 px minimum):**
  - **[Medium] 1 failure found:** `button.link` ("Clock in from your home screen" inside Employee File) is `195 x 19 px` on Phone and `244 x 24 px` on Desktop.
  - All other buttons (Pause `44+ px`, Level-Up cards, Shop rows, Settings toggles/segments, Title bottom tabs, touch stick zone) pass at 390x844, 414x896, iPad portrait/landscape, and Desktop.

#### Motion and `window.DEFAULT_ACCESSIBILITY` status
- **`prefers-reduced-motion: reduce`:** **Works** for CSS transitions (`--ms-slow` drops to `120ms`), `body.calm` class, Settings Reduce Motion switch auto-enabling, and skipping the opening 4:59 film.
- **Motion sickness check:** Tilt-shift has a live toggle in Settings (`?tilt=0` also works); camera follow is smooth and gentle. However, the fullscreen opening zoom-out video plays automatically when Reduce Motion is off, with no skip button shown.
- **`window.DEFAULT_ACCESSIBILITY` in 3D:**

| Setting | Status in 3D | Notes |
|---|---|---|
| `textScale` | **Does nothing** | Stored in save only; not wired to `--ms-scale` or shown in Settings |
| `highContrast` | **Does nothing** | Stored in save only; no high-contrast CSS mode in `dev/play-3d/` |
| `colorblindMode` | **Does nothing** | Stored in save only; no colorblind palette/shape adjustments |
| `screenShake` | **Does nothing** | Stored in save only (3D uses separate `Reduce motion` toggle) |
| `gameSpeed` | **Does nothing** | Stored in save only; no relaxed/story speed slider in 3D Settings |
| `autoMagnet` | **Does nothing** | Stored in save only; gem magnet radius is fixed at `110 px` |
| `largeCaptions` | **Does nothing** | Stored in save only; tickers/captions stay default size |

#### Colorblind simulations (Phone 390x844, `?spot=busy&age=55&weapons=all`)
- **[High] Artie's HP bar** (`#83A89A` sage) turns flat mid-grey in both **deuteranopia** and **protanopia**, nearly blending into the Bullpen carpet.
- **[Medium] Dark-slate Spam Likely phones** lose contrast on blue-grey carpet across all three simulations, relying on their white keypad dots.
- **What works well:** Artie's silhouette and cream Bills stay distinct in all three simulations.

| Deuteranopia | Protanopia | Tritanopia |
|---|---|---|
| ![Deuteranopia](shots/busy-phone-phone-deuteranopia.jpg) | ![Protanopia](shots/busy-phone-phone-protanopia.jpg) | ![Tritanopia](shots/busy-phone-phone-tritanopia.jpg) |

#### Keyboard, controller, screen-reader, and audio
- **Keyboard and controller navigation:** **Strong pass.** Initial focus lands on `PUNCH IN`, Tab moves cleanly with a visible `3px` cream focus ring + `2px` navy gap, `Esc` cleanly closes Shop, Settings, Title Sheets, and toggles Pause/Resume without trapping focus.
- **Screen-reader labels:** **Pass.** Zero unlabeled HTML menu buttons found; weapon slots carry `role="img"` and `aria-label`, and modals use `role="dialog"` + `aria-modal="true"`.
- **Audio-only info:** **[Low]** Weapon hits, gem pickups, and door unlocks lean subtly on audio chimes; adding a brief HUD pulse (XP/HP) and a `DOOR OPEN` edge arrow ensures muted/deaf players miss nothing.

---

## 3. Already Being Fixed (Not Ranked)

These known in-flight items were observed during capture and are logged here once for reference only:
- **Flickering wall corners (z-fighting):** Visible as vertical striping on wall corner joints in Parking Lot (`shots/parking-desktop-high-overview.jpg`, right wall) and Break Room (`shots/breakroom-desktop-high-overview.jpg`, top-left wall).
- **Donut's pink:** Late-Night Donut frosting currently renders muted beige/tan instead of pink (`shots/title-desktop-high-screen.jpg`, right foreground).
- **Gems/pickups look:** XP gems and coins are small octahedrons/discs (`shots/busy-phone-phone-default-vs-grown.jpg`, upper left).
- **Lighting retune:** Covered by the in-flight lighting work and `?look=grown` comparison above (`shots/bullpen-desktop-high-default-vs-grown.jpg`).
