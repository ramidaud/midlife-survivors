# Brief for Codex: the three new heroes in 3D

**Date:** 15 December 2026 · **From:** Claude · **To:** Codex · **Asked for by Rami:** yes (Dec 15). Paste copy: `/mnt/project-files/briefs/codex-new-heroes-PASTE.md`.


This is a big one, and Rami wants it right: **"With an eye for detail and polish, these characters should really come to life in this pass. Get it right."**

You're running on **GPT 6.3 Astra**, and Rami asked that you take full advantage of it. Spend real thinking on each decision: proportions, weight painting, timing, and the acting in every clip. Use your image understanding to compare your renders with the 2D references and with Artie at every step. Check your own work frame by frame before you show it, and iterate as many times as it takes. Don't stop at "it works". Slow and excellent beats fast and fine.

We're building the three playable employees who sit next to Artie in the new start page lineup. Each one gets a **fuller rig with facial animation** and the **full motion set** (walks, idles, level-ups, show-offs), in both **Phone** and **High** quality.

The work comes in **three stops**. At each stop, push, log it, and **wait for Rami's OK** before you start the next one. Don't bundle stops together.

## 0. Setup
1. Run `git fetch`, then create `codex/new-heroes` from `origin/main`.
2. Read `CLAUDE.md` (especially "Clean 3D rules", "3D engine" and "Quality levels") and `AGENTS.md`.
3. Read `docs/handoffs/claude-to-codex-game-artie.md` and the three Artie moves briefs (`docs/handoffs/claude-to-codex-artie-moves*.md`), plus their entries in `docs/handoffs/codex-changes.md`. Everything you learned on Artie (grip, sockets, baked wrist paths, the trouble list) applies here.
4. Open `dev/characters/` (the cast page) and study Artie there. His gameplay rig is `dev/stress-3d/models/artie-game.glb`: 20 bones, 14 clips, and face shapes Squeeze, Wince, Squint, Grin, Surprised and Fist, plus a Smile mesh with Open and Surprised. His close-up v07 is `dev/play-3d/models/artie-closeup.glb`, with ARKit-style face shapes. **The v07 close-up is the quality bar for High. Artie's gameplay rig is the bar for Phone.**
5. Character sources stay in the character workflow on Rami's Mac, beside Artie's production kit (`studio/3d/`), **not** in the repo. No `.blend` files or private photos go into Git. Only the approved GLBs come into the repo.

## The three heroes (build from the 2D sprites, then lift them to 3D)
The 2D sprites in the game now are the design source. Match their wardrobe, colors and personality, then give them the depth and craft of v07 Artie. Use the walk sheets (row 4 is the idle) and the idle studies:
- `assets/characters/soccer-dad-walk-56x60-v5.png` and `soccer-dad-idle-study-v2.png`
- `assets/characters/grad-student-walk-56x60-v5.png` and `grad-student-idle-study-v2.png`
- `assets/characters/cold-war-cowboy-walk-56x60-v6.png`, `cold-war-cowboy-badge-v3.png` and `assets/characters/portraits/cold-war-cowboy-on-break-v2.png`
- Lore and voice: `src/data/lore.js` (characters) and their death lines in `src/data/deaths.js`.

**1. The Soccer Dad: Dale "Coach" Mercer, 43** (id `coach`). He's stocky, with a navy ball cap, a salt-and-pepper beard, a teal polo, a whistle on a lanyard, khaki cargo shorts, white crew socks and sneakers. He holds a coffee-orange travel mug in his right hand and a soccer ball under his left arm. He's a sideline veteran: eager, a little stiff, a pun always loaded. Nine years of Saturdays live in his knees.

**2. The Grad Student at 45** (id `grad`, they/them). They're a bit shorter, with brown hair in a messy top bun, glasses, a lavender top, dark trousers and cream sneakers. They hold a coffee-orange mug in the right hand and a stack of papers against their chest with the left. They work full time and study at night: exhausted, sharp, and done with pointless meetings. Their power is the word "No."

**3. The Coldwar Cowboy: Ben** (id `ben`). He's lanky, with a worn tan cowboy hat, brown hair to the collar, stubble, a navy denim jacket, a lanyard ID badge, brown pants and boots, and a pager on his belt. His weapon is a floppy disk in his right hand: a slate body with a **coffee-orange label**. He's worked IT since 2002: laconic and unhurried, and he has seen every outage. Build him from the 2D design only, not as a likeness of any real person.

**Shared look rules:** Clean 3D (three hard toon steps, ink outlines, neutral white balance, no golden tint), with colors from the devlog palette. **Coffee orange goes only on each hero's mug or weapon.** Silhouettes must read instantly from the game's iso camera at phone size: cap, bun and cowboy hat. Use Artie's proportions as the family resemblance, with each hero's own body type. Heights next to Artie (1.75): Coach about 1.76 and broad, Grad about 1.66, Ben about 1.82 before the hat. Tone: grown-up animated whimsy with mild adult humor. These are likable people in their 40s, not cartoon mascots.

## STOP 1: the look (no rigging yet)
Model all three heroes in High, plus their Phone versions, then render:
- A **turnaround** of each hero (front, three-quarter, side, back) in the Clean 3D look.
- A **lineup render**: Artie (gameplay and v07), Coach, Grad and Ben standing side by side at the same scale, at a close shot and at the game's iso camera.
- A **phone-size render**: each hero at real size in the 390 x 844 game view, Phone next to High.
- One **side-by-side of each hero with their 2D sprite**, scaled up.

Report triangles and file size for each version. Push, add your entry to `docs/handoffs/codex-changes.md` ending with **"STOP 1: ready for Rami"**, and stop. Rami picks fixes, if any, before you rig.

## STOP 2: the rig and the face
**The skeleton (one per hero, shared by Phone and High, with identical names):**
- Start from Artie's gameplay bone names for root, hips, spine, neck, head, arms, hands and legs, so the game's carry and look code works unchanged. Read the names from `artie-game.glb`.
- Make it **fuller than Artie's**: three spine segments, clavicles, upper-arm and forearm **twist bones** (no candy-wrapper wrists or shoulders), toes, and fingers (thumb 2 joints, index 2 joints, and the other three fingers as one 2-joint group). Add **two eye bones** for gaze, and one or two bones for secondary motion: Coach's whistle lanyard, Grad's bun, Ben's jacket hem or badge.
- Budget: **40 bones or fewer.**
- **Sockets:** the right-hand prop sits on **`MugSocket`** for all three (yes, even Ben's floppy), so the game's carry code works as-is. The left-hand prop (Coach's ball, Grad's papers) sits on **`OffhandSocket`**. Props are separate meshes, so they can swap and glow with upgrades.

**The face (Phone and High both get every shape, with exactly these names):**
- Gameplay set, the same as Artie's: `Squeeze`, `Wince`, `Squint`, `Grin`, `Surprised`, `Open`, `Fist`.
- ARKit set, the same as v07's: `eyeBlinkLeft/Right`, `eyeWideLeft/Right`, `eyeSquintLeft/Right`, `browInnerUp`, `browOuterUpLeft/Right`, `browDownLeft/Right`, `mouthSmileLeft/Right`, `mouthFrownLeft/Right`, `jawOpen`, `mouthPucker`.
- With these names, the cast page's expression presets and auto-blink work on them right away.

**Skinning standard:** the bar is v07. Shoulders keep their volume at full raise, elbows and knees fold without collapsing, and hips don't tear on a high knee. Fingers wrap a handle with no mitten look. Glasses, hat and cap stay locked to the head. The bun, lanyard and hat brim never intersect the body.

At this stop, render:
- A **range-of-motion clip** for each hero (`ROM`, review only, not shipped): every joint to its limit, plus a deep squat, arms overhead, a hard twist and a fist.
- An **expression sheet** for each hero: all 8 cast-page presets (Neutral, Tired, Amused, Skeptical, Annoyed, Alarmed, Hurt, Relieved), Phone and High, close up.
- A **blink and gaze strip**: eyes look left, right and up, then blink, with no lid poking through the eyeball.

Push, log it ending with **"STOP 2: ready for Rami"**, and stop.

## STOP 3: the full motion set
Every hero gets the **same slots**, so the game drives all four heroes with one piece of code. The game picks variety by prefix (`Idle-`, `Level-up-`, `Show-`), so name each clip freely after its prefix. Animate in place (no root motion). Each clip uses the face shapes to act, not just the body.

**Core clips (exact names, the same as Artie's):**
- `Idle`: a loop, 4 to 6 s.
- `Walking`, `Jog` and `Sprint`: seamless loops. Report **meters per cycle** for each, so Claude can sync the ground speed and the feet never slide.
- `Hurt`: about 0.5 s.
- `Level-up`: 1.5 to 2 s.

**Variety clips:** each hero gets two idles, two extra level-ups and four show-offs, all **2 to 3 s**, starting and ending on the Idle pose. These are suggestions. If something funnier comes from the character, pitch it in your report.
- **Coach.** Idles: `Idle-Whistle` (a short blow and a point down the field), `Idle-Juggle` (one knee touch, catches the ball, checks whether anyone saw). Level-ups: `Level-up-Clap` (a big two-hand "let's GO" clap; the mug stays level), `Level-up-Header` (a little fake header). Show-offs: `Show-Juggle` (three touches), `Show-Pun` (delivers a joke, finger guns, waits for the laugh that doesn't come), `Show-Stretch` (a pregame hamstring stretch, with a wince), `Show-Knees` (starts a knee-slide celebration and thinks better of it).
- **Grad.** Idles: `Idle-Read` (reads a page and flips it), `Idle-Glasses` (pushes the glasses up and rubs their eyes). Level-ups: `Level-up-Submit` (mimes hitting Submit, relief), `Level-up-Cite` (one finger up: "actually"). Show-offs: `Show-No` (a firm palm out, "No.", their power), `Show-Decline` (swipes an invisible calendar invite away), `Show-Stack` (taps the papers square, deeply satisfied), `Show-Yawn` (an enormous stifled yawn that turns into a stretch).
- **Ben.** Idles: `Idle-Pager` (the pager buzzes, he checks it and ignores it), `Idle-Dust` (blows dust off the floppy, like his 2D idle). Level-ups: `Level-up-Tip` (a slow hat tip), `Level-up-Reboot` (mimes holding a power button for five seconds, then nods). Show-offs: `Show-Twirl` (spins the floppy on a finger like a six-shooter), `Show-Draw` (a quick-draw of the floppy at an imaginary Bill), `Show-Lean` (leans on an invisible doorframe, unbothered), `Show-Fixed` (taps something, "fixed", dusts off his hands).

**Start page clips (new, for the lineup Rami just picked):**
- `Lineup`: a subtle 4 to 6 s waiting loop for standing in the row (glances at the others, small weight shifts).
- `Picked`: about 1.2 s. The hero steps forward 0.8 m and gives a small signature greeting (Coach's whistle chirp, Grad's nod over the glasses, Ben's hat touch), ending in the Idle pose at the new spot. This one clip may move the root forward. Report the distance.
- **Add `Lineup` and `Picked` to Artie too** (on `artie-game.glb`), keeping all his existing clips untouched. His greeting is a small mug raise.

**Trouble list (check every clip before you report; Rami checks these first):**
- **Arms:** no elbow or forearm passes through the body or head. The arms never cross through each other. No collapsing shoulders and no wrist twist.
- **Grip:** the fingers stay wrapped on every prop every frame, with no gaps and no sliding. Free hands make real fists and open hands with spread fingers.
- **Props:** they stay on their sockets every frame. Mug rims stay level (except on an intentional sip). Nothing clips into the body or face. Coach's ball stays tucked.
- **Feet:** planted feet stay planted. No foot sliding, no knee pops, no jitter at loop points.
- **Face:** expressions read at phone size. No lid poke-through, and no mouth interior showing through the cheeks.
- **Secondary motion:** baked into the clips (the lanyard, bun and hem follow through). No runtime physics.

**Bake:** bake each hero's wrist path into every clip, like Artie's (`dev/stress-3d/ArtieCarry.js`, the `baked` list). Add each hero's clips to a list beside Artie's, and tell Claude where it lives.

## Files and budgets
| | Phone | High |
|---|---|---|
| File | `dev/stress-3d/models/<id>-phone.glb` | `dev/stress-3d/models/<id>-high.glb` |
| Triangles (body + props) | 6,000 or fewer | 30,000 or fewer |
| File size | 1.2 MB or less | 6 MB or less |
| Draw calls per hero | 4 or fewer | 6 or fewer |
| Skeleton, clips, face shape names | identical | identical |

- Phone and High must have **matching clip names and durations** and the **same footprint**: the game swaps one for the other with no other change.
- **Don't touch** `dev/play-3d/`, `dev/start-options/` or `dev/title-3d/`. Claude wires the game and the start page.
- **The review page:** add `coach`, `grad` and `ben` entries to `dev/characters/cast.js`, with Phone and High models, every motion, expressions and blink, and the 2D sheets. Include them in the Full cast lineup so Rami sees all four together. Update Artie's entry with `Lineup` and `Picked`.

## Checks at every stop
- Run headless at 390 x 844 and 1366 x 768 on the cast page, with no console errors.
- Report triangles, bones, file size, draw calls and checksums for every GLB.
- Screenshots: each hero at the game camera and close up. At Stop 3, include one frame per clip at its hardest moment (the peak of every show-off, the contact frame of every walk, the sip frames), so Rami can check the trouble list himself.
- Then push `codex/new-heroes`, add your log entry ending with **"STOP n: ready for Rami"**, and stop. **Don't merge.**
