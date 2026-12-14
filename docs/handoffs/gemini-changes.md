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

