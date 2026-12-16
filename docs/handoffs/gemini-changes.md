# Gemini changes

Newest at the bottom. Rami pastes Gemini's change-log blocks here. Claude reads this at the start of each session and folds approved items into the game, then marks them **[done]**.

---

## 2026-11-01: District MEMO captions and overheard lines (Gemini)
- What: about 45 captions keyed to the stage brief (landmarks, promotion gates, remaining slang, posters), 36 extra district-flavor captions, and 20 ambient coworker lines (asleep under a desk, water cooler, on a call, microwaving fish).
- File: docs/handoffs/gemini-captions.md
- For the game: a caption library for ChatGPT's remaining Stage 2 props and Stage 3 coworkers. No game code touched.
- Claude review: approved with small edits (no brand names, apostrophes). Existing props keep their current captions.

## 2026-11-02: End-of-run achievement lines, prop smash lines, death lines [achievement lines in V. 1.34.0]
- 32 achievement lines mapped to the real list (coins only; Retirement Plan unlocks Full Life). Saved as window.ACH_END_LINES in src/data/achievements.js. Claude removed the "$" signs (coins show as "3k" in the game).
- 24 prop smash lines and 10 death lines in docs/handoffs/gemini-writing-2.md (printer line 1 now "PC Load Letter, my foot."). Smash lines wait for breakable props.

## 2026-11-03: Spotlight card copy (Bosses, New Hires, Promotions & First-Time Tips)
- **What:** Wrote 2 options each (34 cards total) for the mid-action Spotlight card system requested in `docs/handoffs/gemini-spotlight-copy.md`.
- **Files:**
  - `docs/handoffs/gemini-spotlight-copy.md` (fulfilled via Spotlight tables)
  - `docs/handoffs/gemini-changes.md` (updated)
- **For the game:**
  - **Bosses (3 x 2 options):** `Performance Review` (age 45, clipboard flash + line charge), `30-Year Mortgage` (age 52, shockwaves), `Midlife Crisis V8` (age 60, skid laps + skid marks).
  - **New Hires (3 x 2 options):** `The 9-to-5er`, `The Soccer Dad`, `The Grad Student`.
  - **Rooms Opening / Promotions (6 x 2 options):** Named coworkers (`Dave from IT`, `Pam from Payroll`, `Gary from Facilities`, `Linda from Ops`, `Arthur on Floor 4`, `Toby from HR`, etc.) announcing `Break Room`, `Parking Lot`, `Server Room`, `Conference Rooms`, `Executive Wing`, and `Wellness Corner`.
  - **Key First-Time Tips (4 x 2 options):** `First Elite` (red glow, hits harder, drops loot), `First Boss Chest` (`BONUS APPROVED`), `First Evolution`, and `Low Health`.
- **Sizes & Guardrails Verified:**
  - `Kicker`: 2 to 3 words, Silkscreen caps.
  - `Name`: Silkscreen caps, <= 20 characters.
  - `Line`: Spoken in character, <= 60 characters.
  - `Tip`: Plain and actionable, <= 55 characters.
  - Tone: Warm, recognizable midlife humor; never mean; zero brand names; zero em dashes.
- Saved as docs/handoffs/gemini-spotlight-cards.md. Build after healing, retirement and age 50+ modifiers (Rami, Nov 3).

## 2026-11-04: Final V2 copy audit
- Review: docs/handoffs/gemini-final-pass-review.md
- [done] Bugs + polish shipped in V. 1.77.0 (Nov 4). Skipped: Sam's card name length (fits as is), the decaf/password line moves, and the Grad Student Spotlight name (kept short to fit).


## Nov 4: new stage writing (hospital and home)
For the stage builds after the poll. Not in the game yet. Notes from Claude: the home boss reuses the HOA Board President (already a Full Life boss), so it needs its own twist or a new boss; the hospital unlock (Annual Checkup or Second Opinion 3 times) works with items that exist.

```json
{
  "hospital": {
    "blurb": "Fluorescent halls, mystery co-pays, and five-year-old waiting room magazines.",
    "enemies": [
      {
        "name": "Co-Pay",
        "line": "That will be forty dollars before we say hello."
      },
      {
        "name": "Out-of-Network Lab",
        "line": "The clinic is covered, but the microscope is freelance."
      },
      {
        "name": "Paper Gown",
        "line": "Ties in the back and respects zero personal boundaries."
      },
      {
        "name": "Triage Pager",
        "line": "Beeps three times right when you close your eyes."
      },
      {
        "name": "Cafeteria Gelatin",
        "line": "Wobbles menacingly and slows your shoes to a crawl."
      },
      {
        "name": "Blood Pressure Cuff",
        "line": "Squeezes your arm until your pulse hits high score."
      },
      {
        "name": "Clipboard Nurse",
        "line": "Needs your mother's maiden name and three more signatures."
      },
      {
        "name": "Mystery Deductible",
        "line": "Resets every January first just to keep things exciting."
      }
    ],
    "boss": {
      "name": "THE PRIOR AUTHORIZATION",
      "spotlight": "Your claim is pending review by a committee of fax machines.",
      "tip": "Step between the red stamp shockwaves when the gavel drops."
    },
    "gimmick": "Every two minutes, a freshly mopped tile strip appears across the corridor, making your turns slide wider while giving you a brief speed boost.",
    "tips": [
      "Please do not read the 2017 golf magazines. They only lower morale.",
      "The vending machine takes crisp dollar bills from before the millennium.",
      "Your doctor will be right with you. That was forty minutes ago.",
      "Remember to fast for twelve hours before fighting the cholesterol wave.",
      "Hospital coffee counts as both a beverage and a minor stress test.",
      "If the paper on the exam table crinkles, the enemies can hear you."
    ],
    "unlock": {
      "name": "Met Your Deductible",
      "desc": "Use Annual Checkup or Second Opinion 3 times across any runs."
    }
  },
  "home": {
    "blurb": "Cul-de-sac politics, barefoot plastic blocks, and tenth-grade fractions at 9 PM.",
    "enemies": [
      {
        "name": "Plastic Toy Brick",
        "line": "Waits in the shag carpet for an unshod heel."
      },
      {
        "name": "New Math Worksheet",
        "line": "Carry the one? We draw forty little boxes now."
      },
      {
        "name": "Check Engine Light",
        "line": "Glows amber the exact afternoon your warranty expires."
      },
      {
        "name": "Mystery Thermostat",
        "line": "Somebody touched the dial and now your dad senses tingle."
      },
      {
        "name": "Trash Can Rollout",
        "line": "It is 6 AM and the truck is already rumbling."
      },
      {
        "name": "Carpool Minivan",
        "line": "Double-booked for soccer and band on opposite sides of town."
      },
      {
        "name": "Water Heater Knock",
        "line": "Makes a rhythmic thumping noise that sounds like four hundred dollars."
      },
      {
        "name": "Leaf Blower Neighbor",
        "line": "Fires up the two-stroke engine at seven on Saturday."
      }
    ],
    "boss": {
      "name": "THE HOA BOARD PRESIDENT",
      "spotlight": "Your grass is two-tenths of an inch over code, neighbor.",
      "tip": "Sidestep the brass ruler sweep and stay off the cited lawn."
    },
    "gimmick": "Every ninety seconds, the automated lawn sprinklers pop up in alternating yard quadrants, washing away enemy projectiles while slowing anyone caught in the spray.",
    "tips": [
      "Who left the front door open? We are not air-conditioning the whole neighborhood.",
      "Look with your eyes, not with your hands. The garage shelves are fragile.",
      "The recycling goes in the blue bin, flattened, before Tuesday night.",
      "Do not touch the thermostat. Put on a cardigan if you are chilly.",
      "There is perfectly good food at home. Well, mostly condiments and tortillas.",
      "If you hear a strange rattle under the hood, just turn the radio up."
    ],
    "unlock": {
      "name": "Clear of Escrow",
      "desc": "Defeat the 30-Year Mortgage at Age 52 to get the keys to the house."
    }
  }
}
```

---

## 2026-12-14: Nano Banana 3 and Gemini 4 Neon ideas for Clean 3D (Antigravity)

**Context:** Answer to Rami's question before building `dev/office-sample/`. No code written yet. Every main idea below fits inside our current limits: **Clean 3D** (no blur, no soft clay), **three.js r128 from cdnjs with no build step**, **60 fps with 300 Swarm Bills on iPhone**, and the room budget (**30 draw calls, 150,000 triangles, 12 materials, 5 MB**). One sitting = 45 to 90 minutes.

### 1. Top 5 ideas, ranked

#### 1) Custom Clean 3D "indie studio" lighting and baked crease shading
- **What the player notices:** Right now, stock three.js toon shading puts flat gray shadows on flat surfaces, which can feel a little bare next to Artie v07. With a custom Clean 3D finish, shadows tint into the devlog's **cool navy-slate** instead of gray, sunlit edges catch a **sharp warm highlight rim**, and tight corners (under desks, around drawer seams, where walls meet carpet) get **baked crease shading** (soft dark shading saved right into the 3D model's corners so the phone never has to calculate it live). Breakable props also get their CLAUDE.md **cream top-edge highlight** baked straight into the shader, so players can spot smashable loot in a 300-Bill swarm immediately. Everything stays razor sharp in three hard steps, with zero blur.
- **Tool / feature:** **Gemini 4 Neon** writes a small shader tweak (a few lines of graphics-chip code injected into three.js's `MeshToonMaterial` via `onBeforeCompile`) and adds an automatic crease-bake step to our Blender Python export script using **vertex colors** (color tint saved on each corner of the 3D mesh).
- **Cost to phone speed:** Nearly **zero**. Zero extra draw calls, zero extra render passes (no offscreen screen buffer, which avoids the iPhone glitches from the diorama test), and only a few kilobytes added to the GLB files. Locked 60 fps with 300 Bills.
- **Time:** **1 sitting** (45 to 90 minutes) to set up the shader and the Blender bake script.

#### 2) One shared "sticker and screen" decal sheet for the whole room
- **What the player notices:** ChatGPT's v3 paintings feel funny and lived-in because of the tiny readable details: the "DO NOT TOUCH MY MUG" sign, the 4:59 clock face, the green CRT screen, coffee rings on the oak desk, crooked sticky notes, crumpled memos, and the framed prints in the hallway. Putting all of those on flat stickers snapped onto desks, dividers, and walls makes the room feel hand-crafted without piling on 3D geometry.
- **Tool / feature:** **Nano Banana 3** creates crisp cutouts using **native transparent PNGs**, **exact HEX-code palette matching** (locked to the devlog colors), sharp **typography**, and **layered SVG with editable text** (so Rami can tweak a poster joke or sign without repainting the whole piece). **Gemini 4 Neon** cleans up stray invisible pixels to keep file sizes small, packs every sticker onto **one single texture atlas** (one image grid holding dozens of decals so the graphics chip draws them all together), and places them in the room.
- **Cost to phone speed:** **1 to 2 draw calls** for every sticker, screen, stain, and wall print in the entire office, under **300 triangles**, and about **150 to 300 KB** out of the 5 MB download budget.
- **Time:** **1 sitting** for the full office decal sheet, and the same setup carries straight over to future stages.

#### 3) Layered parallax skyline outside the left window wall
- **What the player notices:** In the v3 paintings, the window bank on the far-left wall looks out onto a late-afternoon city skyline, which makes the office feel like the 4th floor of a real world instead of a room floating in empty navy space. Instead of modeling dozens of 3D skyscrapers outside, we put 3 flat image layers behind the window blinds (sky, distant towers, near rooftops) spaced slightly apart. As Artie runs across the room or rotates the camera, closer buildings slide slightly faster than far ones (**parallax**, the classic animated-film depth trick).
- **Tool / feature:** **Nano Banana 3** paints the skyline at neutral white balance in the devlog palette and uses **native layer decomposition** (splitting one painting into 3 to 4 clean layers with smart backfill behind the front towers). **Gemini 4 Neon** scales and mounts those three flat planes behind the window frame.
- **Cost to phone speed:** **1 to 3 draw calls**, **6 triangles**, and roughly **200 to 400 KB** total. Zero hit to 60 fps.
- **Time:** **Half a sitting** (30 to 45 minutes) once the window wall is built.

#### 4) Graphics-chip "living office" loops and combat hit juice
- **What the player notices:** A still room reads like a showroom; tiny motion loops make it feel like a real indie game. The 4:59 desk clock colon blinks (forever stuck one minute before quitting time), the green CRT cursor pulses, the jammed copier's zigzag paper trail flutters gently, bubbles rise in the water cooler jug, and steam curls up from Artie's orange mug. Later in combat, hitting a Swarm Bill makes just that Bill flash cream-white and squash for a split second, and smashing a potted plant or archive box pops out crisp flying paper scraps.
- **Tool / feature:** **Gemini 4 Neon** uses the exact same **vertex-shader animation** trick that already lets 300 Swarm Bills waddle at 60 fps on iPhone (tiny looping math running on the graphics chip instead of the phone's main processor), plus a per-instance flash number on the 300-Bill `InstancedMesh` so hitting one Bill does not break batching.
- **Cost to phone speed:** **0 extra draw calls** for prop motion and Bill hit-flashes, and **1 to 3 draw calls** for all ambient steam, bubbles, and paper bursts combined. Stays at 60 fps on iPhone.
- **Time:** **1 sitting** for the quiet office loops, and **1 sitting** later when weapons and breakable props hook up.

#### 5) Repeatable "Artie-grade" modular prop factory with automated visual checks
- **What the player notices:** Keeping every piece of furniture in the office (and later the Hospital, Suburban Home, Social Courtyard, and Sunset Palms) at the exact same chunky, sculpted quality as Artie v07 is what separates a top-tier indie world from a mismatched asset pack. This turns our workflow into a clean assembly line where every landmark (light 3k to 5k triangle 4:59 desk, jammed copier, mail sorter, water cooler) shares the same beveled edge language, proportions, and palette.
- **Tool / feature:** **Nano Banana 3** generates multi-angle prop sheets locked to Artie's look (using up to **14 reference images** for consistency) and **object isolation** to tweak one prop without repainting the scene. **Gemini 4 Neon** writes clean, parametric Blender Python scripts from those sheets, exports merged GLBs under budget, opens the live three.js page in a headless browser, takes a screenshot from the exact v3 camera angle, and **visually compares its own screenshot against ChatGPT's v3 painting** while logging exact triangles, draw calls, and file sizes before Rami ever tests on his phone.
- **Cost to phone speed:** **Saves phone speed**, because every prop is built from scratch to strict triangle, material, and draw-call caps instead of shrinking down heavy 28k-triangle meshes.
- **Time:** **1 to 2 sittings** for the office sample kit (desk first, then the three landmarks), and **1 to 2 sittings per future stage** once the pattern is proven.

---

### 2. Right now vs. later

**Helps the office sample room right now:**
- **Start first (for the iPhone steadiness check):** Idea 5 (light 3k to 5k triangle 4:59 desk and clean room shell in plain Clean 3D, keeping `dev/stress-3d/?route=1` as the baseline).
- **Right after the room passes the iPhone steadiness check:**
  - **Idea 1** (custom Clean 3D navy shadows, warm rim, baked creases) to lift the room up to Artie v07's finish without adding blur or extra passes.
  - **Idea 2** (shared decal sheet for "DO NOT TOUCH MY MUG", 4:59 clock, CRT screen, sticky notes, coffee stain, hallway art).
  - **Idea 3** (3-layer parallax city skyline outside the windows).
  - **First half of Idea 4** (subtle ambient loops: blinking 4:59 colon, CRT cursor, copier paper flutter, water cooler bubbles).

**Belongs later (after the office sample room is approved and gameplay moves to 3D):**
- **Second half of Idea 4** (per-Bill combat hit-flashes, breakable prop smash bursts, 3D weapon effects).
- **Multi-stage scaling under Idea 5** (Hospital, Suburban Home, Social Courtyard, Sunset Palms modular kits).
- **Camera-aware wall cutaways** (hiding whichever walls sit between Artie and the camera when the player rotates the view, noted as an open item from the route 1 test).

---

### 3. Bigger change ideas (would need Claude and Rami's OK first)

- **Upgrading three.js past r128 (e.g., to a modern pinned release via an import map, still no build step):**
  - *What it unlocks:* `BatchedMesh` (draws different props like desks, chairs, copiers, and plants in **one single draw call** even though their shapes differ) and built-in GPU texture compression (KTX2), which shrinks texture downloads and iPhone graphics memory by 3x to 4x.
  - *Why it is a bigger change:* Requires updating `GLTFLoader`, `BillSwarmMotion.js`, and how dev pages load three.js. Not needed for the office sample room; worth considering before building all 5 full stages.
- **Live AI-written midlife jokes or personalized HR exit interviews at Game Over (calling Gemini 4 Neon during play):**
  - *What it unlocks:* Custom end-of-run roasts referencing the exact age you reached, which boss got you, and what weapons you carried.
  - *Cost and server warning:* **Calls an AI model while people play**, which **costs money per player** and **requires a backend server** (to hide the API key and cap spend if the game goes viral). A zero-cost alternative that gets almost the same laugh is having Gemini 4 Neon pre-write 100+ mix-and-match HR exit lines offline and store them in `src/data/` for zero dollars per player.

---

### 4. Sounds cool, but I would skip

- **Post-processing blur, bloom, or screen-space outlines:** Any full-screen effect forces the iPhone to render into an offscreen buffer first, which burns mobile GPU bandwidth and closely matches the flicker and floor-smear glitches Rami just hit in `dev/look-diorama/`. Clean 3D looks sharper and steadier without it.
- **8K Nano Banana 3 textures inside the live game:** An 8K PNG can be 15 to 30 MB on its own, immediately blowing the 5 MB budget and risking Safari memory crashes on iPhone. Save 4K and 8K outputs for devlog hero images, social Reels, and reference paintings, and downsample game decals to a tight 1024x1024 sheet.
- **Nano Banana 3 surface-normal (bump) maps on Clean 3D models:** Bump maps add nice micro-texture on soft clay renders, but under three hard toon steps they turn into jagged, shimmering shadow edges when the camera moves on a phone. Keep 3D surfaces smooth and clean, and put detail into beveled edges, baked creases, and flat decals.
- **Dropping raw AI image-to-3D meshes straight into the room:** Raw AI 3D exports usually have dense, messy triangle soup (like the 28,000-triangle desk reference), uneven normals that crack toon outlines, and too many materials. Use Nano Banana 3 for reference art and decals, and build clean low-triangle game meshes in Blender.
- **Live AI calls during active waves (live AI voice, dynamic AI-generated rooms):** Costs money per player, needs a server to protect the API key, adds noticeable wait times that hurt Vampire Survivors' instant pace, and risks off-tone jokes.
- **WebGPU right now:** Still uneven across older iPhones and Safari builds, and forces a full engine move off three.js r128. Standard WebGL already gives us 60 fps with 300 Swarm Bills on Rami's iPhone.



---

## 2026-12-14: 3D office campus pass on `dev/play-3d/` (Antigravity)

**Branch:** `gemini/office-campus-pass` (5 part commits A through E plus this review log, not merged to `main`).
**Summary:** Fixed Artie and furniture proportions (Artie scaled to 1.75 m, camera pulled in 10%, sit-at furniture scaled 1.2x, desk rows re-spaced with >= 1.36 m gaps), added a shared 2048x2048 sticker sheet with hero 4:59 wall clocks and area jokes, filled all seven areas with sample-room clutter, added zero-draw-call screen-door dither fade on tall blockers over Artie, and moved the area banner to a one-line bottom ticker. Phone stays under 30 room draw calls everywhere on campus (21 to 26 room calls across all seven areas, 22 room calls in the busiest view) with zero High assets downloaded on Phone.

### Commits on `gemini/office-campus-pass`
- **Part A (`5d9ea44d`):** Scaled Artie to 1.75 m via his mesh bounding box, brought Close/Wide camera in ~10% (`7.2` / `11.0`), scaled desks, chairs, and meeting furniture 1.2x, re-spaced desk banks to 2.40 m pitch and 1.36 m row gaps, and passed `tools/check-routes.cjs`.
- **Part B (`d9e232a0`):** Built one shared 2048x2048 transparent sticker atlas (`textures/decal-atlas.png`, 676 KB, neutral white balance, lifted with polygon offset) with hero 4:59 wall clocks, mug signs, family photos, desk clocks, microwave signs, and area wayfinding plaques and jokes.
- **Part C (`1bc55a2c`):** Added sample-room clutter across all seven areas (157 total placed objects vs ~58 before): archive box stacks by walls, cable bundles under every desk, dead plants, desktop wilted plants, paper piles, coat racks by doors, a messy break counter with mug tower and pizza, two empty desks with personality, and a fuller Records Annex archive vault. Passed `tools/check-routes.cjs` at 0.22 m, 0.30 m, and 0.60 m.
- **Part D (`c29b9460`):** Added a Bayer 4x4 screen-door dither fade (~28% opacity) directly inside `solidRoomMat` and `edgeMat` so tall pieces (Records Annex 2.2 m shelves, fridge, coat racks, tall archive stacks, mail sorter, coolers, presentation screen) never hide Artie (zero extra draw calls). Moved `#area` out of `<header>` to a one-line bottom story ticker styled strictly with `ms-tokens.css` tokens (`--ms-z-ticker`, `--ms-plate`, `--ms-border`, `--ms-paper`, `--ms-text`).
- **Part E (`ce2f5c78`):** Cache-busted `textures/decal-atlas.png?v=2`, aligned the vertical screen axis `U` in the tall-blocker dither shader so shelves fade straight over Artie's torso and legs, and refined floor plaque and desktop plant spacing.

### 1. Scale side by side (Artie next to desk and chair)
![Scale comparison in Accounts Payable before and after](office-campus-pass/scale-before-after.png)

- **Artie height:** 1.90 m raw GLB scaled cleanly to **1.75 m** (`body.hero`), matching `dev/office-sample/`.
- **Camera zoom:** Close `8.0 -> 7.2` (-10%), Wide `12.2 -> 11.0` (-10%), keeping Artie the same apparent size on screen.
- **Furniture:** Desks and chairs scaled **1.2x** (`2.16 x 1.44 m` footprint, `~0.87 to 0.91 m` desktop height on both Phone and High); Meeting table (`0.984`) and four chairs (`1.056`) scaled 1.2x to match.

### 2. All seven areas before and after (Phone 440x900 Close)
![Seven areas before and after part 1: Atrium, Accounts, Quiet, Breakroom](office-campus-pass/areas-before-after-1.png)

![Seven areas before and after part 2: Wellness, Archives, Meeting, plus Part D Shelf Fade and 300 Bills](office-campus-pass/areas-before-after-2.png)

### 3. Top-down map with new 1.2x desk spacing
![Top-down campus map with new 1.2x desk spacing and clutter](office-campus-pass/top-down-map.png)

- **Desk banks:** 2.40 m center-to-center pitch (0.24 m closed bridge between 2.16 m desks), 2.80 m row-to-row center spacing (**1.36 m clear gap** between rows).
- **Main corridors:** ~3.0 m N-S and E-W spines remain clear; every area keeps at least two exits.
- **Offline route check (`node dev/play-3d/tools/check-routes.cjs`):** Passed all three radii (`0.22 m`: 309,724 cells; `0.30 m`: 299,122 cells; `0.60 m` / full 1.2 m passage: 249,635 cells) and all seven exit checks with zero narrow gaps.

### 4. Budget note
All live frame, draw-call, and triangle readings below were measured on **Mac M1 Ultra Chrome** (desktop Chrome at 440x900 for Phone and 1280x900 for High, **not** an iPhone result; iPhone gate runs on Rami's iPhone via `dev/play-3d/?diag=1&spot=busy`).

#### Objects per screen by area (vs `dev/office-sample/` Phone baseline ~10 objects/screen)
Target was at least 12 to 30 objects per Close phone screen (~54 m^2 floor footprint) per area while keeping 3 m main lanes clear for 300 Bills:

| Area | Desks | Props | Desk accessories | Total placed | Est. objects/screen |
| --- | ---: | ---: | ---: | ---: | ---: |
| Central Atrium | 0 | 10 | 0 | 10 | ~13 |
| Accounts Payable | 6 | 12 | 12 | 30 | ~36 |
| The Quiet Zone | 6 | 10 | 12 | 28 | ~34 |
| The Breakroom | 4 | 15 | 8 | 27 | ~33 |
| Wellness Corner | 4 | 11 | 7 | 22 | ~27 |
| Records Annex | 0 | 17 | 0 | 17 | ~22 |
| Meeting Wing | 2 | 17 | 4 | 23 | ~30 |
| **Campus Total** | **22** | **82** | **43** | **157** | **~28 avg** |

#### Phone draw calls across all seven areas (`440x900`, `?q=phone&meter=1&bills=0`, Mac M1 Ultra Chrome)
Total `#meter` calls include ~6 character/FX calls (Artie 3 meshes, Bills instanced mesh, loot/shots), so room-before-characters stays inside **21 to 26 draw calls** everywhere on campus:

| Spot | Before total calls | After total calls | Est. room calls | After triangles |
| --- | ---: | ---: | ---: | ---: |
| `atrium` | 27 | 30 | ~24 | 79,262 |
| `accounts` | 26 | 28 | ~22 | 87,028 |
| `quiet` | 25 | 30 | ~24 | 70,358 |
| `breakroom` | 25 | 27 | ~21 | 49,162 |
| `wellness` | 26 | 32 | ~26 | 88,178 |
| `archives` | 26 | 31 | ~25 | 88,600 |
| `meeting` | 26 | 27 | ~21 | 57,052 |

#### Busiest view (`?spot=busy&meter=1`) before and after (Mac M1 Ultra Chrome)

| Tier & Bills | Before calls | Before tris | After calls | After tris | After FPS / worst (Mac) |
| --- | ---: | ---: | ---: | ---: | --- |
| Phone (`440x900`), 0 Bills | 26 | 53,296 | 28 (~22 room) | 64,400 | 60 fps / 18.5 ms |
| Phone (`440x900`), 16 Bills | 26 | 69,406 | 28 (~22 room) | 80,510 | 60 fps / 18.5 ms |
| Phone (`440x900`), 150 Bills | 26 | 213,322 | 28 (~22 room) | 224,426 | 60 fps / 18.3 ms |
| Phone (`440x900`), 300 Bills | 26 | 374,422 | 28 (~22 room) | 385,526 | 60 fps / 18.4 ms |
| High (`1280x900`), 0 Bills | 30 | 211,330 | 36 | 245,344 | 60 fps / 18.4 ms |
| High (`1280x900`), 16 Bills | 30 | 227,440 | 36 | 261,454 | 60 fps / 18.6 ms |
| High (`1280x900`), 150 Bills | 30 | 371,356 | 36 | 405,370 | 60 fps / 18.1 ms |
| High (`1280x900`), 300 Bills | 30 | 532,456 | 36 | 566,470 | 60 fps / 18.3 ms |

#### Folder size and tier downloads
- **Total `dev/play-3d/` folder size:** **5.4 MB** (`models/` 3.4 MB, `textures/` 1.7 MB).
- **Phone room assets downloaded:** **2.83 MB** (`office-props.glb` 631 KB, `campus-phone.glb` 326 KB, `desk-459-light.glb` 226 KB, `decal-atlas.png` 676 KB, `skyline-layers.png` 1,038 KB) plus 0.90 MB shared characters (`artie-game.glb`, `bill-swarm.glb`). Confirmed via Network panel that Phone never requests `campus-high.glb`, `desk-459.glb`, or `meshopt_decoder.js`.
- **High room assets downloaded:** **3.63 MB** (`office-props.glb`, `campus-high.glb` 845 KB, `desk-459.glb` 508 KB, `decal-atlas.png`, `skyline-layers.png`, `meshopt_decoder.js` 22 KB) plus 0.90 MB shared characters.
- **Diagnostics untouched:** `diag.js`, movement, Bills, coffee, and payoffs were not changed; zero console errors and zero failed network requests across all views.


---

## 2026-12-14: Real 93.2 x 62.8 m 3D office campus, Workshop High props, Nano Banana 3 signs, and -10% lighting (Antigravity)

**Branch:** `gemini/office-real-rooms` (committed part by part A through E plus this review log, not merged to `main`).
**Summary:** Rebuilt `dev/play-3d/` from the real 2D `START_AREA_LAYOUT` (`campus-age60-slice`, 93.2 x 62.8 m at 80 px = 1 m) with all eight age-gated districts, six animated security doors (`?gates=open` supported), and the hidden Supply Closet. Crafted 12 handcrafted miniature props through the Blender Miniature Workshop (`real-campus-phone.glb` 219 KB, `real-campus-high.glb` 1.93 MB), painted bold Nano Banana 3 posters, screens, enamel signs, and a panoramic Executive skyline window, and dialed down whole-office lighting ~10% with `?light=old` for side-by-side checks. Phone stays at **14 to 25 room draw calls** across all eight districts with zero High files downloaded on Phone, and zero gameplay files (`play.js`, `run.js`, `weapons.js`, `cards.js`, `fx.js`, `crowd.js`, `diag.js`, `artie.js`) were touched.

### Commits on `gemini/office-real-rooms`
- **Part A (`48fbeb5e`):** Built `tools/build-real-layout.cjs` to sync `src/data/start-area.js` into `dev/play-3d/office-layout.js`, rebuilt `campus.js` and `office.js` for all eight real districts (Lobby and Reception, The Bullpen, The Parking Lot, Break Room and Water Cooler, Server Room, Conference Rooms, Executive Wing, Wellness Corner) plus the Supply Closet, added six animated age-gated doors (ages 45, 45, 50, 50, 55, 60) with `?gates=open`, added spatial-hashed collision (`4 m` grid) and 9-chunk frustum culling, and updated `tools/check-routes.cjs`.
- **Part B (`4b3d01b9`):** Crafted 12 hero props in `studio/3d/Workshop/` using Blender 5.3 and `export.py` (every Phone mesh under 600 tris, High 872 to 4,052 beveled tris, footprints matched within 2 cm, devlog `mat_` palette): Server Rack, Executive Desk, Executive Credenza (with crystal butterscotch candy bowl and trophies), Compact Car, Ticket Booth, Vending Machine (with stuck snack), Conference Table, Reception Desk, Wellness Quiet Pod, Massage Chair, Zen Fountain, and Coffee Cart. Packed into `models/real-campus-phone.glb` and `models/real-campus-high.glb`.
- **Part C (`eb4d8ecf`):** Created bold Nano Banana 3 illustrated posters, screens, circular 4:59 industrial wall clock, riveted enamel signs, and panoramic Executive Corner Office skyline (`textures/rich-signs-{phone,high}.png`, `textures/exec-skyline-{phone,high}.jpg`; 4K/master copies kept in `studio/3d/office-real-rooms-art/`). Upgraded all six age-gated door headers to riveted metallic enamel security signs with caution trim.
- **Part D (`57d21907`):** Dialed default lighting down ~10% (`sun 0.76`, `hemi 0.46`, `ambient 0.195`) while keeping Soft Clean 3D three-step toon shading and two-tone light; `?light=old` restores `sun 0.85`, `hemi 0.52`, `ambient 0.22`.
- **Part E (`3fb8ad59` + partition width fix):** Stripped Blender `.001` material suffixes so all 12 Workshop props render in full devlog palette, fixed `p.w`/`p.h` partition dimensions for Lobby Elevators and Bullpen Manager glass walls, added `tools/prop-sheet.html`, and verified all eight rooms Phone vs High plus 300-Bills JS ms.

### Integration notes for Claude (gameplay files untouched)
- **Age-gated door API on `room`:**
  - `room.gates` exports `{ id, name, sign, age, x, z, w, d, fromDistrict, toDistrict, open }` for all six gates (`parking-access` 45, `break-access` 45, `server-return` 50, `conference-return` 50, `executive-return` 55, `wellness-conference` 60).
  - `room.openGate(id)` runs a 320 ms cubic-eased double-leaf slide animation, flips the overhead status bar from russet to sage, and releases collision on completion. `?gates=open` starts all six doors open for immediate exploration.
- **Important `crowd.js` note for the 93.2 x 62.8 m floor:**
  - `crowd.js` allocates `route = new Int16Array(w*h)` and `queue = new Int16Array(w*h)` (max signed value 32,767). At `OFFICE.navigation.cell = 0.25`, a 93.2 x 62.8 m grid has `373 x 252 = 93,996` cells, which overflows `Int16Array`.
  - Without touching `crowd.js`, `campus.js` currently guards this by raising `OFFICE.navigation.cell` to `0.45` (`208 x 140 = 29,120 < 32,767`), which keeps BFS fast (`0.78 to 0.93 ms JS` at 300 Bills on Mac M1 Ultra Chrome). If you want `0.25 m` nav cells later, switching `route`/`queue` in `crowd.js` to `Int32Array` plus exposing a small `crowd.refreshOpen()` hook when `room.openGate(id)` completes will let newly unlocked wings accept Bills immediately.
- **New `spot=busy` for `?diag=1&spot=busy`:** Moved `spot=busy` to Bullpen Accounting/HR/Commons hub `(2040, -192)` px = `(25.5, -2.4)` m, which is always unlocked at age 40 (even with closed gates) and frames dense 1.2x desks, props, and open 300-Bill lanes.

### 1. Top-down map with all eight districts and six age gates
![Real 93.2 x 62.8 m top-down campus map with 8 districts and 6 age gates](office-real-rooms/top-down-map.png)

### 2. All eight rooms at phone size (440x900 Close), Phone and High
![Eight real rooms Phone vs High part 1: Lobby, Bullpen, Parking, Break Room](office-real-rooms/rooms-phone-vs-high-1.png)

![Eight real rooms Phone vs High part 2: Server Room, Conference Rooms, Executive Wing, Wellness Corner](office-real-rooms/rooms-phone-vs-high-2.png)

### 3. High prop sheet beside the full 4:59 desk, and full-size Nano Banana 3 signs
![12 Blender Miniature Workshop High props rendered beside the full 4:59 desk in Clean 3D](office-real-rooms/high-prop-sheet-beside-desk.png)

![Full-size Nano Banana 3 office signs, posters, screens, badges, and panoramic Executive skyline](office-real-rooms/new-signs-fullsize.png)

![Part D lighting comparison ?light=old vs new -10% default and High 300 Bills busiest view](office-real-rooms/light-and-busy.png)

### 4. Budget note
All live FPS, draw-call, triangle, and JS ms readings below were measured on **Mac M1 Ultra Chrome** (440x900 for Phone checks and phone-size room shots, 1280x900 for High busiest view, **not** an iPhone result; iPhone gate runs on Rami's iPhone via `dev/play-3d/?diag=1&spot=busy`).

#### All eight rooms at Close (`440x900`, `?gates=open&meter=1&bills=0`, Mac M1 Ultra Chrome)
Total `#meter` calls include ~6 character/FX calls (Artie 3 meshes, Bills instanced mesh, loot/shots), so **Phone room calls stay at 15 to 25 everywhere on campus** (well under the ~30 room-call cap):

| District | Phone total calls | Est. Phone room calls | Phone tris | High total calls | High tris |
| --- | ---: | ---: | ---: | ---: | ---: |
| Lobby and Reception | 25 | ~19 | 42,782 | 25 | 145,150 |
| The Bullpen | 31 | ~25 | 141,180 | 40 | 367,916 |
| The Parking Lot | 25 | ~19 | 49,236 | 25 | 181,800 |
| Break Room and Water Cooler | 23 | ~17 | 43,444 | 23 | 112,684 |
| Server Room | 22 | ~16 | 46,152 | 24 | 161,456 |
| Conference Rooms | 21 | ~15 | 114,246 | 21 | 56,494 |
| Executive Wing | 27 | ~21 | 120,822 | 27 | 60,440 |
| Wellness Corner | 29 | ~23 | 131,766 | 29 | 86,772 |

#### Crowd JS ms at 300 Bills (`?spot=busy&meter=1&bills=300`, Mac M1 Ultra Chrome)

| Tier | Before calls / tris / JS ms (38x26 m) | After calls / tris / JS ms (93.2x62.8 m) | After FPS / worst (Mac) |
| --- | --- | --- | --- |
| Phone (`440x900`) | 29 calls / 385,540 tris / **0.73 ms JS** | 29 calls (~23 room) / 461,668 tris / **0.93 ms JS** | 60 fps / 17.7 ms / 0 hitches |
| High (`1280x900`) | 32 calls / 493,304 tris / **0.91 ms JS** | 32 calls / 620,230 tris / **0.78 ms JS** | 60 fps / 17.7 ms / 0 hitches |

#### Workshop prop triangle counts (verified by `studio/3d/Workshop/export.py`)
All 12 props passed `Z=0` feet, devlog `mat_` palette, `< 2,000` Phone tris, and Phone/High footprints matching within 2 cm:
- `server-rack`: 432 Phone / 4,020 High
- `exec-desk`: 236 Phone / 4,052 High
- `exec-credenza`: 456 Phone / 2,432 High
- `parking-car`: 376 Phone / 1,708 High
- `ticket-booth`: 204 Phone / 1,488 High
- `vending-machine`: 132 Phone / 3,432 High
- `conference-table`: 600 Phone / 3,084 High
- `reception-desk`: 180 Phone / 3,492 High
- `wellness-pod`: 96 Phone / 1,872 High
- `massage-chair`: 144 Phone / 1,632 High
- `zen-fountain`: 132 Phone / 872 High
- `coffee-cart`: 428 Phone / 1,880 High

#### Folder size, tier downloads, and route checks
- **Whole `dev/play-3d/` folder size:** **14 MB** (`models/` 5.5 MB, `textures/` 8.3 MB).
- **Phone room assets downloaded:** **3.46 MB** (`office-props.glb` 631 KB, `campus-phone.glb` 326 KB, `desk-459-light.glb` 226 KB, `real-campus-phone.glb` 219 KB, `decal-atlas.png` 676 KB, `rich-signs-phone.png` 1,346 KB, `exec-skyline-phone.jpg` 118 KB) plus 0.90 MB shared characters. Confirmed via isolated Network log that Phone never downloads any High GLB, High texture, or `meshopt_decoder.js`.
- **High room assets downloaded:** **9.67 MB** (including `real-campus-high.glb` 1,933 KB, `rich-signs-high.png` 4,874 KB, `exec-skyline-high.jpg` 408 KB, `desk-459.glb` 508 KB) plus 0.90 MB shared characters.
- **`node dev/play-3d/tools/check-routes.cjs`:** Passed closed-gate seal test (Lobby, Bullpen, and `spot=busy` open; all 6 age-gated wings sealed) and open-gate flood tests across all 8 districts at `0.22 m` (81,521 cells), `0.30 m` (80,002 cells), and `0.58 m` (70,036 cells).


## 2026-12-15 · Antigravity · "Floor 40" title opening (Stage 1 animatic & hands check)

Branch `gemini/opening-floor40` from `origin/main` (`63a89932`). Stage 1 only (no runtime wiring or game code edits yet; waiting for Rami's approval on motion, framing and hands before Stage 2 final render and rotation wiring).

### Stage 1 review files (`dev/play-3d/review/floor40/`)
- **Playblasts (9.50 s, 285 frames at 30 fps, H.264):**
  - [Landscape playblast (640×360, 1.1 MB)](../../dev/play-3d/review/floor40/playblast-landscape.mp4)
  - [Portrait playblast (360×640, 994 KB)](../../dev/play-3d/review/floor40/playblast-portrait.mp4)
- **12-frame contact strips:**
  - [Landscape strip](../../dev/play-3d/review/floor40/strip-landscape.jpg)
  - [Portrait strip](../../dev/play-3d/review/floor40/strip-portrait.jpg)
- **Dual-angle hands & arms sheet (5 key moments × shot camera + side/3/4 cutaway close-up, High 8-sample Cycles):**
  - [Hands and arms sheet](../../dev/play-3d/review/floor40/hands-arms-sheet.jpg)
- **Full-size High key stills (1920×1080, 8 samples, Double Take lighting):**
  - [Elevator close-up (f69, LED hits 40)](../../dev/play-3d/review/floor40/still-elevator.jpg)
  - [Dark office with glowing eyes & spotlight (f122)](../../dev/play-3d/review/floor40/still-dark-eyes.jpg)
  - [Ceiling lights snapping on halfway (f160)](../../dev/play-3d/review/floor40/still-lights-halfway.jpg)
  - [The sip (f240)](../../dev/play-3d/review/floor40/still-sip.jpg)
  - [Last frame vs live title plate (f280)](../../dev/play-3d/review/floor40/still-handoff-compare.jpg)

### Rig, set & render summary
- **Working Blender sources (out of Git):** `studio/3d/Workshop/floor40-film/Floor40-L.blend` and `Floor40-P.blend` (built from copies of Codex's `Studio-L.blend` / `Studio-P.blend` with Double Take lighting, AgX Medium High Contrast, −0.34 EV).
- **Rig:** Native Artie Cinema 05 (`SmartRigArmature.001`, 36 body bones, `ik_stretch = 0`, non-stretching 2-bone IK on both arms with downward elbow poles `-135°` R / `-45°` L). Both articulated hands (`Artie | Finger controls` and `Artie | Left finger controls`, 16 bones each) with live voxel-remeshed wrists. The orange mug (`World’s okayest employee` + steam) is parented to `Wrist` at the approved Cinema 05 grip transform (**0.000000 mm** middle-finger-to-mug drift across all 285 frames). Trousers are shader-matched to the live title Artie's orange slacks.
- **Set:** Brushed-steel miniature elevator (`(-4.05, -3.85, 0)`, rotated `135°` to face Northeast) with sliding doors, scuffed handrails, `EXPIRED 2019` inspection certificate, pixel LED floor counter (`38 → 39 → 40`), and `FLOOR 40 · OPS` back-wall sign. Elevator is **100% physically off-frame** at the final title camera in both Portrait and Landscape. Extended matte floor and perimeter walls eliminate all set-edge voids.
- **Geometry & Stage 1 render times (M1 Ultra, Blender 5.3 Cycles Metal):** 688,336 evaluated triangles at frame 240. High stills (15 frames, 1920×1080, 8 samples): 130.8 s. Landscape playblast (285 frames, 640×360, 2 samples): 405.2 s. Portrait playblast (285 frames, 360×640, 2 samples): 404.3 s (ran in parallel).

### Honest Stage 1 audit & Stage 2 polish items
- **Right hand & mug grip:** Clean from every angle (elevator hold, step out, and sip). Index/middle/ring through handle, pinky supporting underneath, thumb on top curve, level rim outside the sip, zero glasses/nose/lip clipping on the sip.
- **Left hand breath-check pose (`f52–78`):** In the side close-up (`hands-arms-sheet.jpg` row 3), the left wrist pitches downward (fingers pointing down instead of cupped upward toward his mouth), and the live voxel remesher shows a small ridge on the top of the left wrist during tie/breath flexion. Will fix wrist rotation and smooth the bend before Stage 2 final render.
- **Dark-office doorway framing (`f115–145`):** In `still-dark-eyes.jpg` (`f122`), the spotlight pool enters the lower-left edge while Artie is just off-left before stepping onto the rug (`f165–214`). In Stage 2 we can pan the `f115–145` camera slightly left so Artie in the lit elevator doorway and the glowing eyes in the dark office share the frame together.
- **Title handoff:** Stage 2 will composite the final frames onto overscanned live-title plates and wire `dev/play-3d/openings.js`, `title-scene.js`, and `title-menu.js` with full viewport/draw-call/input testing.

Stage 1 ready for Rami.


## 2026-12-15 · Antigravity · "Floor 40" title opening (Stage 1b motion & hands fixes)

Updated `gemini/opening-floor40` (still Stage 1 — no Stage 2 final render or runtime wiring yet). All 8 review items addressed and verified in `studio/3d/Workshop/floor40-film/Floor40-{L,P}.blend`.

### Stage 1b review files (`dev/play-3d/review/floor40/`)
- **Playblasts (9.50 s, 285 frames at 30 fps, H.264):**
  - [Landscape playblast (640×360, 1.0 MB)](../../dev/play-3d/review/floor40/playblast-landscape.mp4)
  - [Portrait playblast (360×640, 1.0 MB)](../../dev/play-3d/review/floor40/playblast-portrait.mp4)
- **12-frame contact strips:**
  - [Landscape strip](../../dev/play-3d/review/floor40/strip-landscape.jpg)
  - [Portrait strip](../../dev/play-3d/review/floor40/strip-portrait.jpg)
- **6-row dual-angle hands & arms sheet (includes 6.80 s walk carry):**
  - [Hands and arms sheet](../../dev/play-3d/review/floor40/hands-arms-sheet.jpg)
- **Before / After (Stage 1 vs Stage 1b) for Items 2, 3, and 4:**
  - [Before / After: Mug Grip, Walk Carry, and Sip](../../dev/play-3d/review/floor40/before-after-2-3-4.jpg)
- **Handoff 15-frame focus-pull + live-plate dissolve preview (f271–285):**
  - [15-frame handoff comparison](../../dev/play-3d/review/floor40/handoff-15f.jpg)
  - [Raw last frame vs live title plate](../../dev/play-3d/review/floor40/still-handoff-compare.jpg)
- **Updated High key stills:** [Elevator (f69)](../../dev/play-3d/review/floor40/still-elevator.jpg) · [Dark eyes (f134)](../../dev/play-3d/review/floor40/still-dark-eyes.jpg) · [Lights halfway (f160)](../../dev/play-3d/review/floor40/still-lights-halfway.jpg) · [Sip (f240)](../../dev/play-3d/review/floor40/still-sip.jpg)

### What changed in Stage 1b
1. **Tie fix & breath check:** Rotated `L | Wrist IK` so the left palm faces strictly inward (`rx = −82°/−84°`) instead of outward toward the camera. Thumb/index pinch toward the tie knot (`f14–48`) with a small tug; hand cups 4 cm in front of mouth/chin (`f48–86`, cleanly below glasses) with a head dip and subtle wince/nod.
2. **Approved mug grip:** Snapshotted the exact Cinema 05 `03 • Coffee grip` and mug transform from `Studio-L.blend` frame 192 and parented the mug directly to `Artie | Finger controls` (index/middle/ring through handle, pinky under handle, thumb on top curve, **0.000000 mm** drift).
3. **Close walk carry (no zombie arm):** Brought `R | Wrist IK` close to Artie's right ribs (`(−0.275, −0.185, 1.075)` local) with a ~90° bent elbow, level mug rim, shoulder twist, and free left-arm swing throughout the walk (`f146–216`) and final title pose (both Landscape and Portrait).
4. **Sip meets lower lip:** Moved sip wrist target to `(−0.175, −0.180, 1.375)` with a `+0.22 rad` head nod so the mug rim meets his lower lip for `0.43 s` (`f234–247`) with zero contact on glasses, nose, or moustache.
5. **True navy-black dark office:** Zeroed baked `Emission Strength` on enemy/office/skyline materials (`Bill-Swarm-Vertex-Palette`, `Sugar and slate`, `Slate and cream`, `Limestone`, `Dusk`, `Workstation`, `Material_0`) during `f1–145`, snapping back up row-by-row (`f146–177`). Villains now read only as pairs of bright glowing eyes in the dark; `Artie_Spot` aims directly at Artie in the elevator doorway at `f122`.
6. **Doors from the front:** Camera pulls straight back through the opening doorway (`f88–114`) so the brushed-steel doors slide open symmetrically with Artie centered under `40`.
7. **Temple hair:** Replaced the flat-grey `Smoke`/`Pewter` materials on `Temple fade`, `Temple ribbon`, and `Temples lower` with solid brown hair (`Floor40_HairBrown`). Note: Artie's canonical silver-grey temple streak painted on `Artie_RigidBody.001` remains intact above the glasses arm.
8. **Vibrant orange slacks:** Sampled live title Artie's slacks from `Lplate.png` (`sRGB 224, 116, 38`) and matched them across the entire film with cloth shading preserved.
9. **Handoff plan:** Demonstrated the last-15-frame focus pull + overscanned live-title plate dissolve in `handoff-15f.jpg` (ready to composite in Stage 2).

### Stage 1b render times (M1 Ultra, Blender 5.3 Cycles Metal)
- High hands sheet + key stills (17 × 1920×1080, 8 samples): 282.7 s
- Landscape playblast (285 × 640×360, 2 samples): 480.3 s
- Portrait playblast (285 × 360×640, 2 samples): 474.4 s (ran in parallel)

Stage 1b ready for Rami.


## 2026-12-15 · Antigravity · "Floor 40" title opening (Stage 2 final render & rotation wiring)

Completed Stage 2 on `gemini/opening-floor40` (branched from `origin/main` `63a89932`; not merged — ready for Claude review and merge after Rami's OK).

### Pre-render touches applied before final render
1. **Breath check (`f48–86`):** Centered the cupped left hand directly in front of Artie's mouth/chin below the glasses with the palm facing squarely toward his mouth (`ry = +6°`), adding a small chest/shoulder puff (`f58–66`), quick sniff (`f67–76`), and nod (`f76–88`).
2. **Salt-and-pepper grey temples restored:** Removed the Stage 1b `Floor40_HairBrown` override on `Temple fade` / `Temple ribbon` / `Temples lower` so Artie's native salt-and-pepper temples match the storyboard and Cinema 05 master cleanly where the glasses arm meets the hair.

### Final videos & posters (`dev/play-3d/floor40/`)
All four videos are 9.50 s (285 frames at 30 fps), muted, `yuv420p`, `faststart` (MP4), verified with `ffprobe`, and well under the 4.5 MB cap:

| File | Resolution | Codec | Size (bytes) | Size (MB) |
| --- | --- | --- | ---: | ---: |
| [landscape.mp4](../../dev/play-3d/floor40/landscape.mp4) | 1920×1080 | H.264 High | 3,085,301 | 2.94 MB |
| [landscape.webm](../../dev/play-3d/floor40/landscape.webm) | 1920×1080 | VP9 | 3,606,670 | 3.44 MB |
| [landscape.jpg](../../dev/play-3d/floor40/landscape.jpg) | 1920×1080 | JPEG poster | 327,604 | 0.31 MB |
| [portrait.mp4](../../dev/play-3d/floor40/portrait.mp4) | 1080×1920 | H.264 High | 3,643,465 | 3.47 MB |
| [portrait.webm](../../dev/play-3d/floor40/portrait.webm) | 1080×1920 | VP9 | 3,474,501 | 3.31 MB |
| [portrait.jpg](../../dev/play-3d/floor40/portrait.jpg) | 1080×1920 | JPEG poster | 257,139 | 0.25 MB |

### Final Stage 2 review images (`dev/play-3d/review/floor40/`)
- **12-frame strips (from final 1080p renders):** [Landscape strip](../../dev/play-3d/review/floor40/strip-landscape.jpg) · [Portrait strip](../../dev/play-3d/review/floor40/strip-portrait.jpg)
- **Full-size 1080p key stills:**
  - [Elevator close-up (f69 — palm-to-mouth breath check, restored grey temples, LED 40)](../../dev/play-3d/review/floor40/still-elevator.jpg)
  - [Eyes in the dark (f134)](../../dev/play-3d/review/floor40/still-dark-eyes.jpg)
  - [Ceiling lights halfway (f160)](../../dev/play-3d/review/floor40/still-lights-halfway.jpg)
  - [The sip (f240)](../../dev/play-3d/review/floor40/still-sip.jpg)
  - [Last frame vs live title plate (f285)](../../dev/play-3d/review/floor40/still-handoff-compare.jpg)
- **Hands & arms sheet (Stage 1b dual-angle reference):** [Hands and arms sheet](../../dev/play-3d/review/floor40/hands-arms-sheet.jpg) (note: breath-check palm rotation was updated after Stage 1b and is visible in final `still-elevator.jpg` and both 12-frame strips).

### Wiring & rotation (`dev/play-3d/`)
- **New `dev/play-3d/openings.js`:** Defines `OPENINGS = [{id:'desk-codex', name:'4:59'}, {id:'floor40', name:'Floor 40'}]` and daily rotation helpers. First launch always plays `desk-codex`; subsequent days alternate via `midlife.3d.intro` (day stamp) and `midlife.3d.intro.last`, never repeating the same opening twice in a row.
- **Marked edits (`// Floor 40 rotation`):**
  - `dev/play-3d/title-scene.js`: uses `pickOpening()` in `load()`/`open()`, accepts an optional opening `id` in `replay(id)`, and keeps `?intro=floor40`, `?intro=desk-codex`, `?intro=1`, `?intro=0`, and `?diag=1` working cleanly.
  - `dev/play-3d/title-menu.js`: Extras sheet renders one `Watch intro` row per opening (`Watch intro · 4:59` and `Watch intro · Floor 40`) via `data-replay="<id>"`.
  - `dev/play-3d/opening-film.js`: **untouched** (byte-identical to `origin/main`; `ANCHOR` values already align both openings cleanly).

### Rig, set & final render summary
- **Rig:** Native Artie Cinema 05 (`SmartRigArmature.001`, 36 body bones, `ik_stretch = 0`, non-stretching 2-bone IK on both arms), articulated hands (`Artie | Finger controls` + `Artie | Left finger controls`, 16 bones each / 15 finger joints + palm), no face Subdivision, zero shape keys added (blinks/expressions driven by Cinema 05 eye/brow/head rigs), **0.000000 mm** middle-finger-to-mug drift across all 285 frames.
- **Set triangle count:** **688,336** evaluated triangles at frame 240.
- **Final 1080p render times (M1 Ultra, Blender 5.3 Cycles Metal, 8 samples, 5 bounces, denoising, AgX Medium High Contrast, −0.34 EV):**
  - Landscape `1920×1080` (285 frames): ~16.1 min on Metal (`967.5 s` for frames 65–285 after resuming from initial CPU pass; ~3.5 s/frame on Metal)
  - Portrait `1080×1920` (285 frames): ~16.3 min on Metal (`979.1 s` for frames 58–285 after resuming from initial CPU pass; ~3.5 s/frame on Metal)
  - Last-15-frame focus-pull composite onto overscanned live title plates (`Lplate.png` / `Pplate.png`) + H.264/VP9 encoding: `30 s` total.

### Headless Chrome verification (Mac M1 Ultra Chrome, Metal ANGLE)
- **All 6 viewports (`?intro=floor40`):**
  - `390×844` (iPhone), `430×932` (iPhone Pro Max), `820×1180` (iPad Portrait): loaded `floor40/portrait` (`1080×1920`), `muted: true`, `playsInline: true`, playing (`readyState: 4`), **0 console errors**.
  - `1180×820` (iPad Landscape), `1440×900` (Desktop), `2560×1080` (Ultrawide): loaded `floor40/landscape` (`1920×1080`), `muted: true`, `playsInline: true`, playing (`readyState: 4`), **0 console errors**.
- **URL flags & rotation:**
  - Fresh `localStorage` `?intro=1` → `desk-codex` → next `?intro=1` → `floor40` → next `?intro=1` → `desk-codex`.
  - `?intro=floor40` forces `floor40`; `?intro=desk-codex` forces `desk-codex`; `?intro=0` skips; `?diag=1&quick=1` never plays an opening.
- **Skip inputs & decoder cleanup:** Click/tap, keyboard (`Space`), and simulated controller (Gamepad button 0 rising edge) all skipped immediately to the title menu and removed the `<video>` element.
- **Extras menu:** Confirmed both `Watch intro · 4:59` and `Watch intro · Floor 40` rows render and clicking `Floor 40` replays `floor40/landscape.mp4` cleanly.
- **`prefers-reduced-motion: reduce`:** Confirmed zero `<video>` elements created and `floor40/landscape.jpg` poster displayed directly.
- **Console errors across entire suite:** **0**.

### Draw calls before (`main` `63a89932`) vs after (`gemini/opening-floor40`)
Measured via `window.PLAY.renderer.info.render` at Title (`?intro=0`) and Run (after clicking `#punch`), **0 delta across every tier and viewport**:

| Viewport & Tier | Main Title (calls / tris) | Branch Title (calls / tris) | Main Run (calls / tris) | Branch Run (calls / tris) |
| --- | ---: | ---: | ---: | ---: |
| `390×844` Phone | 49 / 60,154 | 49 / 60,154 | 23 / 55,020 | 23 / 55,020 |
| `390×844` High | 68 / 287,274 | 68 / 287,274 | 23 / 180,880 | 23 / 180,880 |
| `1440×900` Phone | 51 / 61,426 | 51 / 61,426 | 24 / 55,042 | 24 / 55,042 |
| `1440×900` High | 70 / 288,546 | 70 / 288,546 | 24 / 180,902 | 24 / 180,902 |

### Honest notes & staged items
- **Handoff composite:** Just like `desk-codex`, frames `271–285` use a short 0.5 s focus pull + dissolve onto the overscanned live-title plates (`Lplate.png` / `Pplate.png`) so the white-tile Floor 40 set and `FLOOR 40 · OPS` sign transition seamlessly into the live terrazzo Lobby and `04 / OFFICE` sign with zero pop at the dissolve.
- **No known hand/mug/glasses intersections** in the final 1080p renders. The elevator is physically behind/beside the final camera and completely off-frame before the handoff.
- **No new GLBs, no new WebGL draw calls, and no touches to forbidden files.** Blender sources remain out of Git in `studio/3d/Workshop/floor40-film/`.

ready for Rami


---

## 2026-12-15: Light and lens look pass (`?look=grown`) (Antigravity / Gemini 4 Neon)

Implemented the light, floor step-back, tabletop lens, and light-grade pass for `dev/play-3d/` behind `?look=grown` on branch `gemini/play-3d-light-lens` (branched from `origin/main`; pushed, not merged). Without `?look=grown` (or with `?look=old`), the scene stays identical to `main`.

### Files touched (zero edits to `play.js` or Codex files)
- `dev/play-3d/data.js`: added the single `OFFICE.lookGrown` tunable table.
- `dev/play-3d/office.js`: lower ambient/hemisphere fill, stronger warm sun, deeper navy shadow tint, stronger LightKit pool scale, richer `bakeLight()` RGB pools and contact darkening, and floor-only albedo step-back (`id < 8`) keeping floor ink and walking lanes crisp.
- `dev/play-3d/lightkit.js`: optional `intensityScale` and `distanceScale` options (default `1`, pool sizes unchanged: Phone 3 / High 8).
- `dev/play-3d/look.js`: perspective tabletop lens (`distance = 63` by default under `?look=grown`, overridden by `?lens=long|longer`) and light grade (subtle S-curve, soft corner vignette, gentle navy black lift) inside the existing tilt-shift composite shader (no extra render pass; `?tilt=0` turns the whole post pass off).
- `dev/play-3d/title-scene.js`: light ratios only (`titleSunScale` / `titleHemiScale`) so the 4:59 spotlit Title and Punch In crane match the grown sun and hemi balance.
- `dev/play-3d/review/light-lens/`: 40 comparison captures (`old` vs `grown` for all 8 districts + `busy` + `title`, Phone `390x844` and High `1440x900`).

### Draw calls: `look=old` vs `look=grown`
Measured via `window.PLAY.renderer.info.render` in headless Chrome (Metal ANGLE), **0 console errors** across all 40 captures and all 11 compatibility switches:

| Scene | Phone `old` (calls / tris) | Phone `grown` (calls / tris) | High `old` (calls / tris) | High `grown` (calls / tris) |
| --- | ---: | ---: | ---: | ---: |
| `busy` (`?weapons=all&age=55&spot=busy`) | 34 / 122,705 | 30 / 120,897 | 42 / 451,731 | 42 / 451,731 |
| `title` (`?intro=0`) | 49 / 60,154 | 49 / 60,154 | 70 / 288,546 | 70 / 288,546 |
| `lobby` | 25 / 59,753 | 24 / 45,421 | 28 / 187,033 | 28 / 187,033 |
| `bullpen` | 28 / 76,997 | 29 / 90,015 | 39 / 387,137 | 37 / 394,511 |
| `parking` | 25 / 70,837 | 25 / 70,837 | 29 / 242,405 | 31 / 243,389 |
| `breakroom` | 24 / 53,543 | 24 / 53,543 | 24 / 146,675 | 25 / 168,435 |
| `server` | 23 / 37,151 | 22 / 37,131 | 24 / 139,515 | 24 / 139,515 |
| `conference` | 18 / 33,507 | 19 / 33,591 | 23 / 98,655 | 23 / 98,655 |
| `executive` | 23 / 80,023 | 23 / 80,023 | 25 / 87,781 | 25 / 87,781 |
| `wellness` | 25 / 57,103 | 26 / 104,805 | 38 / 119,807 | 34 / 149,729 |

All `busy` peaks stay at or below today's budget (Phone 30 <= 34, High 42 <= 46). No new textures over 1024 on Phone, no extra render pass, and LightKit pool stays 3 Phone / 8 High.

### Lens choice and measured floor area
- **Chosen preset:** `PerspectiveCamera` at `distance = 63` (between today's ortho at 60 and `?lens=long` at 64).
- **Phone (`390x844`, `Close` camera):**
  - Today (`look=old`, ortho 60): `4.89 m` wide x `16.48 m` deep = **`80.65 m²`**
  - Grown (`look=grown`, perspective 63): `4.53 m` near / `4.99 m` at Artie / `5.54 m` far x `16.96 m` deep = **`85.45 m²`** (**+5.96% more floor area**, and wider at Artie's feet)
- **Desktop (`1440x900`, `Wide` camera):**
  - Today (`look=old`, ortho 60): `13.91 m` wide x `13.53 m` deep = **`188.24 m²`**
  - Grown (`look=grown`, perspective 63): `13.10 m` near / `14.18 m` at Artie / `15.45 m` far x `13.88 m` deep = **`198.14 m²`** (**+5.26% more floor area**)

### Tunable table (`OFFICE.lookGrown` in `dev/play-3d/data.js`)
| Key | Grown value | Old baseline | Purpose |
| --- | --- | --- | --- |
| `ambient` | `0.085` | `0.145` | Lower flat fill so sun and lamps sculpt |
| `hemi` | `0.26` | `0.37` | Cool floor bounce stays readable |
| `hemiSky` / `hemiGround` | `0xf7edd8` / `0x3b536b` | `P.paper` / `P.slateLight` | Warm top fill, deeper navy-slate bounce |
| `sun` / `sunColor` | `0.96` / `0xfff3dc` | `0.72` / `0xfff4e0` | One sun does more of the shaping |
| `shadowNavy` / `shadowTintMix` | `[0.46, 0.57, 1.16]` / `0.86` | `[0.56, 0.66, 1.12]` / `0.78` | Deeper navy-tinted shadows, never black |
| `lampScale` / `lampRange` | `1.28` / `1.10` | `1.0` / `1.0` | LightKit pools read on the darker room |
| `bakedWarmSpill` / `bakedCoolSpill` | `[0.42,0.23,0.075]` / `[0.035,0.155,0.22]` | `[0.32,0.177,0.061]` / `[0.025,0.126,0.177]` | Stronger baked lamp, window, and screen pools |
| `contactDark` | `0.68` | `0.58` | Stronger contact darkening under desks and walls |
| `wallAO` / `propAOOuter` | `'#6e0000'` / `'#a40000'` | `'#540000'` / `'#860000'` | Grounded wall-base and desk aprons in `bakeLight()` |
| `lampPoolHalo` / `lampPoolCore` / `coolPool` / `windowBeam` | `'#00cc00'` / `'#009000'` / `'#0000aa'` / `'#00aad8'` | `'#00ac00'` / `'#006d00'` / `'#000083'` / `'#0091bb'` | Clearer baked light pools |
| `floorLuma` / `floorSat` / `floorInkBoost` | `0.86` / `0.80` / `1.06` | `1.0` / `1.0` / `1.0` | Floor steps back while district ink and lanes stay crisp |
| `lensDistance` | `63` | `60` (ortho) | Gentle tabletop perspective |
| `gradeLift` | `[0.012, 0.018, 0.040]` | `[0, 0, 0]` | Blacks lifted gently toward devlog navy |
| `gradeContrast` | `0.14` | `0` | Subtle S-curve inside tilt-shift composite |
| `vignetteStrength` / `Inner` / `Outer` | `0.12` / `0.42` / `1.04` | `0` | Soft corner framing, center untouched |
| `titleSunScale` / `titleHemiScale` | `0.22` / `0.76` | `0.29` / `0.60` | Keeps 4:59 spotlit Artie and Punch In balanced |

### Verification
- All 8 `node dev/play-3d/tools/check-*.cjs` scripts pass.
- All 11 compatibility switches verified under `?look=grown` on Phone (`light=old`, `mood=0`, `lights=off`, `lens=long`, `lens=longer`, `tilt=0`, `surfaces=0`, `decor=0`, `paint=0`, `fx=old`, `react=old`) with 0 console errors.
- `?diag=1&quick=1&spot=busy&look=grown` smoke-tested with `Lamps off` (`0` -> `3`) and `Tilt off` toggles working cleanly and 0 console errors.

### What to consider next
- **Per-district floor step-back:** Right now `floorLuma` (`0.86`) and `floorSat` (`0.80`) apply uniformly to all 8 floor tiles. After Rami reviews the captures, Lobby terrazzo (cream) could easily take a slightly deeper step-back (`~0.83`) while Server Room (already dark slate-teal) could stay closer to `0.90` if he wants even tighter consistency across rooms.
- **iPhone milestone diag:** Run `?diag=1&spot=busy&look=grown` on the iPhone at the next milestone batch to verify Normal rows match Empty screen under the noise-aware rule before making `?look=grown` the default.

## 2026-12-15: Maple Hollow house signs, art, framed photos and decals (Antigravity)
- **Branch:** `gemini/house-art` (from latest `origin/main`). Includes `?art=old` switch to compare against previous graphics.
- **Look:** "Grown-up miniature" painted toon style (paper grain, slight wear, real frame moulding, neutral daylight white balance, devlog palette, no sepia or haze, invented people only). Raw Nano Banana masters stay outside Git in `~/Desktop/10 Midlife Survivors/studio/maple-hollow-concepts/house-art/`.
- **Art pieces (31 new pieces + floor bricks/scuffs, 40 placements across the house):**
  - **Fireplace mantel row (West wall):** Wedding photo, School picture day (bowl cut), 40th birthday sad cake, Fishing trip tiny fish, Scruffy family dog (slightly crooked).
  - **NW hallway / living gallery wall (West wall):** Artie at 25, Artie at 32, Artie at 38 (slightly crooked), "World's Okayest Dad" certificate, Kid's crayon art in real oak frame, "Hang In There" office cat poster, Light switch with dino sticker, Wall outlet plate.
  - **North wall (Back door, Home Office, Dining, Entry):** Door-frame growth chart ("4, 6, 8, 10"), Packed "OCTOBER" family calendar, "Live Laugh Lawn" framed print (store-bought faded look), "Call the roofer" sticky note, "Keys Go Here (They Don't)" empty key rack, "Bless This Mess" wood plaque (front entry), Light switches & backsplash/entry outlets.
  - **Kitchen fridge front:** Taped/magneted kids' drawings, Chore chart with half the star stickers, School lunch menu, "Noodle Hut" folded takeout menu, "Call the roofer" sticky note.
  - **Desk, island, doors & floor:** "Oats-O-Plenty" owl cereal box (island), "Bills OVERDUE" stack (desk + entry floor), Unopened 401(k) statement (desk), "HOA Notice: Grass 3.2 Inches" (island), Clipped 50c grocery coupons (island), "Toys (Mostly Socks)" toy-box plaque (SW corner), "Wipe Your Paws" coir doormats (front + back doors), Doorway scuffs, Stray LEGO bricks.
  - **Window view (High):** Calm neutral-daylight Maple Hollow panorama (neighbor houses, parked white-and-teal mail truck, kid's teal bike on lawn, muted autumn maples).
  - **High-tier 3D frames:** Extruded 3D frame moulding backs + subtle diagonal glass highlights on all framed prints (2 merged draw calls).
- **Budgets (Before `?art=old` -> After new art):**
  - **Phone (390x844, `?q=phone`):** Room calls `13 -> 13` (37 total with 50 Bills, **+0 calls**), Room tris `18,400 -> 18,454`, Materials `9 -> 9`, Download `4.21 MB -> 4.61 MB` (limit 5.0 MB), Console errors: **0**.
  - **High (1440x900, `?q=high`):** Room calls `24 -> 21` (46 -> 45 total, **-3 room calls**), Room tris `99,734 -> 99,934`, Materials `18 -> 17`, Download `20.71 MB -> 20.84 MB` (limit 25.0 MB), Console errors: **0**.
- **Review captures:** `dev/house-sample/review/house-art/` (before/after pairs for living room, kitchen, entry/hallway, and window wall at Phone 390x844 and High 1440x900, plus `framed-photos-phone-closeup.jpg`).
- **What I'd do next:** Add a small interactive photo-inspection zoom or subtle hover tooltip on the framed photos for desktop visitors, and bring the same "grown-up miniature" paper/frame pass to the office story props once Rami approves this look.

## 2026-12-16: Maple Hollow house art review fixes (Antigravity)
- **Branch:** `gemini/house-art` (5 review fixes from Claude/Rami, `dev/house-sample/` only; `?art=old` preserved).
- **Fix 1 (Readability at Phone Close view):** Scaled all key text signs 1.6x to 2x (`Live Laugh Lawn`, `Bless This Mess`, `Keys Go Here`, `World's Okayest Dad`, `Hang In There`, `OCTOBER` calendar, `Wipe Your Paws`), grouped the mantel family photos into a denser 2-row salon cluster, and switched the fridge to fewer, larger overlapping papers (`fridge-drawings`, `chore-chart`, `lunch-menu`, `sticky-roofer`).
- **Fix 2 (Restored floor clutter):** Expanded the atlas to 8x5 (40 slots) and restored all original floor clutter (`bricks`, `toy-car-ball`, `homework`, `drawing`, `teal-brick`, `red-brick`, `drawing-alt`, plus mail and doorway scuffs) so the house feels more lived-in than `?art=old`.
- **Fix 3 (Matched Artie portraits):** Regenerated Artie at 25, 32, 38, and his 40th birthday from the in-game Artie reference (curly auburn hair, thick black glasses, short beard, white short-sleeve shirt, red tie, coffee-orange mug, greying temples by 38 and 40). Master saved outside Git at `~/Desktop/10 Midlife Survivors/studio/maple-hollow-concepts/house-art/07_artie_portraits_matched.png`.
- **Fix 4 (Neutral daylight + 3-layer window parallax):** Removed `window-view.jpg`, keyed the warm sky out of our painted neighborhood view into `textures/high/window-street.png` with cool-neutral daylight balance, and restored true 3-layer parallax (`far-trees-sky.png` -> `window-street.png` -> `near-yard.png`).
- **Fix 5 (Cleanups):** Replaced the dark scuff blob with faint low-contrast shoe-scuff streaks, stripped the stray pixel sliver right of the 401(k) envelope, and trimmed `textures/phone/decals.png` to `896x560` (648 KB, full RGBA, zero dithering artifacts).
- **Verified budgets (0 console errors at 390x844 and 1440x900):**
  - **Phone (`?q=phone`, 390x844 Close):** `13` room calls (**+0 calls**), `18,464` room tris, `9` materials, `4.56 MB` download (limit 5 MB), 60 fps, 0 hitches > 25 ms.
  - **High (`?q=high`, 1440x900 Close):** `25` room calls (limit 60), `99,962` room tris (limit 600k), `19` materials, `22.62 MB` download (limit 25 MB).
- **Updated captures:** `dev/house-sample/review/house-art/` (Phone Close and High Close before/after pairs + `framed-photos-phone-closeup.jpg`).
