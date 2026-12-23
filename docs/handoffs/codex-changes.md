## 2026-12-18 · Local Office cast cleanup · 2.55.21 (Codex)

Local follow-up to the five review commits. Promotion now shows the Studio drink after Level-up selects the pose. The three old hero stand-ins are retired from the extras list. Keep TJ and Derek on their separate intern paths. See studio/office20 for comparisons and the proposed cast, boss entrances and opening. No new animation or model changes.

## 2026-12-18 · Office review · 2.55.20 (Codex)

Review the five commits independently. Phone and High comparisons are under dev/play-3d/qa-review-quick-wins. The pay stub item adds regression checks only. Keep the Late Fee exclusion. No rig, art or animation edits. Physical Phone sign-off remains open.

## 2026-12-18 · Four heroes and two interns · 2.55.16 (Codex)

This replaces the #190 roster. TJ and Derek are NPCs. The four playable slots retain their previous order. The main Office uses the Studio 15 models for a solo runner and a single cashier. The separate cart lab keeps its original exercise. Try `?title=0&intern=1&lounge=1&nostats=1&save=fresh` to bring both roles into a test run quickly. The 3D shop omits Mic Drop, Say Cheese, Quiet Hour and Polygon Upgrade. Compare the title screenshots and QA logs locally under studio/office16.

## 2026-12-18 · Six playable employees · 2.55.15 (Codex)

The 3D Office loads the Studio 15 Grad Student by default. TJ and Derek join the title picker as playable employees with the Office Worker habit. Their cart chase rigs stay separate. Original Artie, Coach, Grad and Ben save IDs still work. For the previous Grad use `?hero=grad-student&grad=master`. The first Grad is available with `&grad=old`.

Test with `?hero=tj&nostats=1&save=fresh&title=0`, or substitute `derek` or `grad-student`. Move and then stop for a little over five seconds. The drink should appear during the sip and disappear when walking. The High and Phone game files match the local Studio 15 exports. Source files and QA stay under studio/cast15 and studio/office15 on the Mac.

## 2026-12-18 · Codex · 3D Office cast defaults · 2.55.14

Rami approved a one-time release via a tested PR from `codex/cast-defaults`. Artie 10, Coach 08C and Ben 08C use 30 clips each on both detail levels. Grad Student keeps her existing master. Save IDs and character abilities stay the same. The working Blender files live locally under studio/artie-play10 and studio/cast-live11.

In /dev/play-3d/ use `?artie=classic&coach=master&ben=master` to compare with the previous defaults. `?artie=master` still selects the December 18 demo. Append `&nostats=1&save=fresh` for isolated play. Test walking away from the camera, changing speeds, stopping for a sip, taking a hit and switching heroes.

Local Chrome checks covered both graphics tiers, character swaps including Grad and back, moving knees, and drinks. The phone check uses a touch viewport. All 12 existing 3D checks passed, including saves.

## 2026-12-15 · Codex · Step 11 · Save and continue a 3D shift

`codex/play-3d-run-saves` starts from `b0e2785f` and includes the boss-only correction `c15f14cd` from `codex/play-3d-loot`. Claude handles merge. The new work stays in play-3d and this log.

| Screen | Phone 390 × 844 | High 1440 × 900 |
| --- | --- | --- |
| Continue | [Phone](../../dev/play-3d/review/saves/390-continue.jpg) | [Desktop](../../dev/play-3d/review/saves/1440-continue.jpg) |
| Start over? | [Phone](../../dev/play-3d/review/saves/390-restart.jpg) | [Desktop](../../dev/play-3d/review/saves/1440-restart.jpg) |
| Resumed shift | [Phone](../../dev/play-3d/review/saves/390-resumed.jpg) | [Desktop](../../dev/play-3d/review/saves/1440-resumed.jpg) |

**What survives a reload**

The version 1 checkpoint lives at `midlife_survivors_3d_active_run_v1`. It holds the start, current and retirement ages, position and facing, active and scaled clocks, HP and max HP, XP and fractional XP, level and next threshold, equipped weapons and stats, every rank, open perk choices, rerolls, revives, seniority, slow and jog progress, payoffs and score components. The ledger includes all coin sources, fractional carry, taper, dividend timing, hustle distance and visited areas. Shift counters keep Bills, other enemy kinds, splits, newly earned IDs and unbanked steps. Wave timing, pending swarm survival checks, gate IDs and queued stories, birthday progress, eaten cakes, pickup totals, drop cooldowns, drink time and an unopened gift tier survive too. Scratching saves the paid ranks and coins and clears the pending tier together.

The game checks for changes every three active seconds, deferring periodic writes on slow frames. Pause, Save & Quit, hidden pages, page exit and WebGL loss also checkpoint. A failed Save & Quit keeps the game paused. Starting over, dying, ending or retiring clears the shift. Preview and test flags leave the active slot alone. The 2D career remains a read-only seed and the 2D run key is untouched.

Continue opens earned gates without sliding, rolls a fresh wave pack and grants two seconds of protection. The 2D resume function has no explicit grace period. Enemies, floor loot, gems, projectiles and effects are transient. Lounge spending, key hunts, bosses, alternate characters, Maple Hollow, Close Calls, Full Life and tax brackets await their 3D systems.

**Checks**

All eight `tools/check-*.cjs` scripts passed. At both sizes, isolated headless Chrome sessions ran at `?speed=55&nostats=1` with a test loadout and level, paused at age 45 and reloaded at ordinary speed. HP, ranks, coins, step and kill counts matched. The first two gates were open. Save & Quit, a second Continue and death passed with both 2D strings byte-for-byte unchanged. Phone also passed pagehide, a synthetic context-loss event, an unopened gift reload, a single payout, Start Over and End Shift. A separate simulated controller run exercised the card preview, Save & Quit, Keep It, Continue and retirement at 65. Its longest checkpoint was 0.6 ms. No console errors.

| Headless run to 45 | Frames | Calls median / peak | Median JS | Longest checkpoint |
| --- | --- | --- | --- | --- |
| Phone | 246 | 30 / 36 | 0.8 ms | 0.4 ms |
| High | 247 | 33 / 38 | 0.9 ms | 0.3 ms |

Checkpoint timing includes serialization and storage on this Mac. Rami's milestone check is the iPhone busy diagnostic and a full shift with a mid-shift Safari close.

ready for Rami

## 2026-12-15 · Codex · Gift cards are boss-only

Follow-up on `codex/play-3d-loot`. No cards from elites or anniversaries. Birthday cake remains. `loot.bossDefeated(tier)` places a stand near Artie. Passing the boss as a second argument places it at the defeat. The flagged boss path uses `OFFICE.loot.giftSources.tiers` and default tier 3, checked against every 2D chest. Performance Review is tier 1 per the table. Until bosses arrive use the previews and screenshots below.

ready for Rami

## 2026-12-15 · Codex · Step 12 · Breakroom loot and scratch cards

Branch `codex/play-3d-loot` from `be50595c`. Claude handles merge. Try `dev/play-3d/?loot=all`, `?drink=1` or `?gift=1`, `?gift=3`, `?gift=5`. These previews use an in-memory career. The floor preview deliberately shows all three field items together. Live drops stop at two.

| Review | Phone 390 × 844 | High 1440 × 900 |
| --- | --- | --- |
| Pizza, salad, cake / pack, can, PTO / all three stands | [Floor](../../dev/play-3d/review/loot/390-floor.jpg) | [Floor](../../dev/play-3d/review/loot/1440-floor.jpg) |
| Sprint and Surprised | [Phone](../../dev/play-3d/review/loot/390-sprint.jpg) | [Desktop](../../dev/play-3d/review/loot/1440-sprint.jpg) |
| Thank You E-Card | [Foil](../../dev/play-3d/review/loot/390-1-before.jpg) · [Payout](../../dev/play-3d/review/loot/390-1-after.jpg) | [Foil](../../dev/play-3d/review/loot/1440-1-before.jpg) · [Payout](../../dev/play-3d/review/loot/1440-1-after.jpg) |
| Home & Hardware | [Foil](../../dev/play-3d/review/loot/390-3-before.jpg) · [Payout](../../dev/play-3d/review/loot/390-3-after.jpg) | [Foil](../../dev/play-3d/review/loot/1440-3-before.jpg) · [Payout](../../dev/play-3d/review/loot/1440-3-after.jpg) |
| Prepaid Rewards | [Foil](../../dev/play-3d/review/loot/390-5-before.jpg) · [Payout](../../dev/play-3d/review/loot/390-5-after.jpg) | [Foil](../../dev/play-3d/review/loot/1440-5-before.jpg) · [Payout](../../dev/play-3d/review/loot/1440-5-after.jpg) |

Headless Chrome, 60 active frames after five warm-up frames, `?loot=all&drink=1&nostats=1`. The busy check adds `&spot=busy&meter=1&bills=100&weapons=all&age=55`. The meter counts the full scene including outlines and tilt. No console errors. Physical iPhone timing stays with the milestone gate.

| Size and quality | Calls median / max | Triangles median / max | Median JS ms |
| --- | --- | --- | --- |
| 390 × 844 Phone | 27 / 27 | 64,675 / 65,003 | 0.9 |
| 390 × 844 High | 35 / 37 | 158,965 / 204,677 | 0.9 |
| 1440 × 900 Phone | 30 / 34 | 66,095 / 100,621 | 1.2 |
| 1440 × 900 High | 37 / 39 | 158,995 / 206,097 | 0.9 |
| 390 × 844 Phone busy | 38 / 40 | 213,933 / 214,665 | 1.2 |

Workshop sources live under `assets/loot-*` with recipes in `assets/shift-loot`. Export triangles before runtime outlines and floor rings follow.

| Model | Phone | High |
| --- | --- | --- |
| Pizza | 196 | 712 |
| Salad | 384 | 696 |
| Cake | 400 | 400 |
| Fanny Pack | 132 | 1,188 |
| Jolt | 364 | 460 |
| PTO | 96 | 864 |
| Gift stand, each palette | 180 | 1,620 |

Mixed Phone pickups share a reusable draw buffer. The three weapon outlines now share their solid draws and inactive defeat pools sleep. The existing perf sample array has a trailing cumulative pickup count. No database changes.

Tune `OFFICE.loot` and `giftSources` in data.js. The 2D office has no Bill pizza roll, so Bills use Maple Hollow's 2% enemy snack rate and 20 s cooldown. Cake uses the existing birthday clock once per age. The age 65 cake is collectible in overtime because a normal shift ends at 65. Boss drops and PTO exclusions recognize boss flags for future spawns. This base has no step 11 mid-run save path. Preserve `hero.drink` in seconds when that lands. Gift payouts follow 2D chest compound tiers and taper without the regular coin bank multiplier.

All seven check scripts passed. Headless touch, keyboard, drag and simulated controller checks covered scratch and cash-in. Phone and desktop runs checked that the run clock, loot clock and drink time held through every reveal.

ready for Rami

## 2026-12-15 · Codex · Grown-up weapon effects

[Phone and High comparisons](../../dev/play-3d/review/fx-grown/README.md) · Branch `codex/play-3d-fx-grown` from `eee90c4d`. Claude reviews before merge.

Use `dev/play-3d/?title=0&weapons=all&age=55&spot=busy&fx=grown`. Switch to `fx=old` or omit it for the original. The 12 fps poses share one 1024 × 1024 atlas and the existing sprite draw. Coffee rings, cuts and imprints share 48 slots. Ink and paper have 320 slots. Bill's PAID and tears keep their original path.

| Headless Chrome | Old calls, median / peak | Grown calls, median / peak | Median JS, old / grown |
| --- | --- | --- | --- |
| Phone 390 × 844 | 41 / 41 | 36 / 36 | 0.3 / 0.3 ms |
| High 1440 × 900 | 51 / 51 | 46 / 46 | 0.4 / 0.4 ms |

Measured total renderer calls over 249 frames per run at fixed 1/30 s intervals with a seeded random stream. Grown saved at least four calls every frame. One High run diverged in spawn counts, so I repeated it. The compared runs matched on age, enemy count and HP throughout. These are headless measurements, not iPhone timings.

- **XP**. I tried yellow stickies and folded receipts on Phone. The receipt's narrow shape and barcode separate it from the wider Spreadsheet fans. Coins have a raised rim, a 25 face and a moving glint.
- **Integration**. Only `play.js:253` changed in the pickup code. It forwards the existing list to the grown renderer and draws weapons. No edits to `weapons.js`, pickup rules or combat values.
- **Checks**. Both Node checks passed twice. They exercise logic without reading URL flags. Browser tests covered old, grown and unflagged on both tiers with no console errors. All eight sampled Phone frames matched byte for byte between old and unflagged. Smoke-tested the start of the old 150-Bill diagnostic.
- **Round 2**. Check the stamp against a full six-fan orbit. A passing page can briefly cover the last letter of the imprint. Try a little more separation before changing its size.

## 2026-12-14 · Codex · End of shift

Review `codex/opening-desk-film` from `eacfc61e` at `dev/play-3d/?intro=desk-codex`. Reload to repeat. Hold for Rami's choice and Claude's review. No merge.

[Landscape MP4](../../dev/play-3d/desk-codex/landscape.mp4) · [Portrait MP4](../../dev/play-3d/desk-codex/portrait.mp4) · [Landscape WebM](../../dev/play-3d/desk-codex/landscape.webm) · [Portrait WebM](../../dev/play-3d/desk-codex/portrait.webm)

### Double Take lighting

Both opening shots use the four area lights, world color, AgX Medium High Contrast and −0.34 EV exposure from Cinema IV’s Double Take. Cinema 05 supplies the original skin, clothing and hand materials. The final compositor leaves out the previous ink and saturation passes. The reflected clock has a local contrast adjustment. The office set, animated performance, lenses’ ray geometry, camera paths and title plates are unchanged.

### Cinema 05 revision

The earlier cut used the v07 High game model. Both cameras now use the native Artie Cinema 05 Blender asset throughout the character animation. Cinema 05 retains the Cinema IV face, eyelid and mouth shading guides, sculpted moustache, individual hair details and acetate glasses. The companion v07 grip file is a comparison rig. The live title still uses the game’s own assets.

Frames 147–234 retain the shoulder-led reach, non-stretching two-bone IK and adjusted camera arc. The wrist tracks its goal within 0.001 mm in both camera files. Cinema 05’s fingers close in sequence on the desk mug. From frames 192–291 the middle fingertip bone moves less than 0.001 mm relative to the mug. The ceramic contact is posed and small intersections can occur. The hidden forearm guides feed two live remeshed wrist surfaces.

[Compare the earlier and studio lighting on the same Cinema 05 grip at frame 192](../../dev/play-3d/review/desk-codex/reach.jpg). The title player and controls are unchanged.

### The take

Artie watches the last minute of his shift, plants his hands, stands and collects the mug. He gets one sip before the entire office catches up with him. The camera cranes over the swarm, then comes back down to the title angle. Read each strip across, starting in the top left.

![Desktop, twelve frames](../../dev/play-3d/review/desk-codex/landscape.jpg)

![Phone, twelve frames](../../dev/play-3d/review/desk-codex/portrait.jpg)

| Full-size frames | Glasses | Stand and grip | Wide swarm |
| --- | --- | --- | --- |
| Desktop | [0.00 s](../../dev/play-3d/review/desk-codex/landscape-glasses.jpg) | [6.37 s](../../dev/play-3d/review/desk-codex/landscape-grip.jpg) | [9.74 s](../../dev/play-3d/review/desk-codex/landscape-swarm.jpg) |
| Phone | [0.00 s](../../dev/play-3d/review/desk-codex/portrait-glasses.jpg) | [6.37 s](../../dev/play-3d/review/desk-codex/portrait-grip.jpg) | [9.74 s](../../dev/play-3d/review/desk-codex/portrait-swarm.jpg) |

The left image shows the previous Cinema 05 lighting and the right shows the Double Take treatment. Both show frame 1 with the same character, pose, camera and crop.

![Original and revised face](../../dev/play-3d/review/desk-codex/face.jpg)

### Workshop

Blender 5.3, Cycles Metal, M1 Ultra, eight samples, up to five light bounces and denoising. Editable sources live beside the checkout in `studio/3d/Workshop/desk-film/Studio-L.blend` and `Studio-P.blend`. The recipes, intermediates and comparison renders stay there. No new runtime models or changes to the masters.

- The Cinema body rig has 36 bones. Both hand rigs have one palm and three joints per digit. The left hand mirrors the supplied right hand with independent keyboard and resting poses. The shot keeps the desk mug with its nicked rim, coffee drip and steam.
- The character has 29 distinct non-basis shape names including 23 facial controls and six hair controls. The take keys the blink, widening, squint, brows, smile, pucker, jaw and hair motion. The head is scaled to 82% to preserve the approved framing. The new lenses follow the animated head.

- Two curved lens meshes reflect a virtual CRT. The shader reflects the view ray about the lens normal and intersects the monitor plane in world space. The clock changes at 2.30 s. The CRT artwork is pre-reversed for readable digits. The production cheat is a virtual screen with an adjusted position and brightness, independent of the desk's baked monitor texture. The reflection attenuates as Artie turns.
- The High Bills use seven shape controls for steps, claws, brow tension, blink and mouth. Late Fees wear red tabs. Spam Likely and Donut have added eyes, brows and squash and stretch. There are 27 staged enemies including the outer rush. The set and enemies retain their miniature materials.
- The set uses the decompressed 4:59 desk, office kit furniture and selected real-campus High pieces. The desk, cubicle walls and shelf move as stage flats to clear the crane. The chair uses the office kit mesh. The desk-side arm and knees are partly obscured during the rise. The animation uses keyed contacts and stylized hops. There can be intersections around fingers, props and overlapping enemies.

| Geometry | Triangles |
| --- | ---: |
| Cinema 05 file, visible base meshes including source cup | 103,395 |
| Desk source / staged | 28,402 / 22,835 |
| Bill / Spam Likely / Donut High sources | 3,326 / 2,806 / 3,106 |
| Two optical surfaces | 1,536 |
| Evaluated viewport geometry at frame 190, excluding render-hidden objects | 713,798 |

### Camera and playback

The waiting title uses a 9.4 m radius and 0.075 rad pitch. The later Punch In move uses the run camera. These measurements come from Chrome with title drift held at zero. Positions and targets are in three.js world metres.

| CSS viewport | Position | Target | Vertical FOV |
| --- | --- | --- | ---: |
| 390 × 844 | (0, 1.487608, 5.673575) | (0, 0.783269, −3.7) | 33.928273° |
| 1440 × 900 | (0, 1.341839, 5.673575) | (0, 0.637500, −3.7) | 28.359144° |

The cameras use separate close, reach and pullback framing. Portrait keeps a tighter view during the crane. A brief focus pull and composited transition bring the Blender render onto overscanned game plates at the measured angles. This is where the differences in shading, cast poses and set dressing are most apparent. The last nine frames dissolve into the actual live title under the video. The CSS cover fit preserves vertical framing at the two target sizes. Different aspect ratios, quality overrides and equipped characters can change the match.

The forced route dynamically loads `opening-film.js`. It uses muted inline playback, preserves the daily stamp, skips redundant WebGL draws under the opaque movie and releases the decoder on exit. Reduced motion requests only the final JPEG. PR 79 handles skip through the existing menu, keyboard and gamepad paths. Ordinary launches and the Zoom Out proof keep their own behavior.

### Render and checks

Both editions run 12.00 seconds at 30 fps, 360 frames each, with no audio. H.264 High and VP9 use 4:2:0.

| Edition | MP4 bytes | WebM bytes |
| --- | ---: | ---: |
| 1920 × 1080 | 4,411,157 | 4,075,870 |
| 1080 × 1920 | 4,457,738 | 4,071,043 |

The studio lighting pass took 1321 s for desktop and 1528 s for phone. The jobs overlapped. These timings exclude encoding.

Every completed Blender frame passed the missing-texture scan. FFprobe counted 360 frames in each of the four files. FFmpeg decoded all four without detecting a black frame or an unexpected freeze.

Headless Chrome on the Mac verified muted inline autoplay through the menu and Punch In at both target sizes. After playback, 45 menu frames measured 49 peak calls and 0.75 ms mean JS at 390 × 844 (2×), and 70 calls and 1.09 ms at 1440 × 900 (1×). Punch In returned to 30 and 32 calls respectively. Touch, mouse, unmapped Q and a simulated trigger all skipped. The 820 × 1180 and 1180 × 820 reduced-motion tests fetched only the matching still. A deliberately broken movie returned to the menu. The intro-off control requested no film module or media. No console errors in those checks. Physical iPhone and real controller playback remain untested.

The final-frame JPEGs were compared with the live WebGL canvas at the held camera, before menu overlays. Mean absolute RGB channel differences on a 0–255 scale were 4.08 at 390 × 844 and 3.40 at 1440 × 900. The images align closely, with small differences in animation and compression.

## 2026-12-14 · Codex · Painted campus round 3

Review `codex/office-surfaces` from `2636cefc`. Claude checks headless and merges. Rami runs the physical iPhone milestone.

The opaque chunk mesh now carries floors, walls and trim. The shader samples padded repeats with explicit mip gradients on WebGL 2. A separate canvas carries wear, labels and flat set dressing. Kit 3 adds 16 Blender pieces to the painted district batch through a third per-triangle atlas selector. A static RGB map projects contact shade and warm and cool pools using existing anchors. LightKit stays at 3 and 8. No navigation, UI or gameplay files changed.

Compare `dev/play-3d/?spot=busy&meter=1&bills=150&nostats=1` against the same URL with `&surfaces=0&decor=0&mood=0`. Each flag also works alone. Local Chrome samples with tilt on, DPR 1, 150 Bills, after 12 animation frames. Counts include live effects and may vary slightly.

| Tier | Before calls / triangles | Round 3 calls / triangles | Visible materials before / after |
| --- | ---: | ---: | ---: |
| Phone 390 × 844 | 32 / 251,079 | 31 / 256,535 | 21 / 20 |
| High 1280 × 800 | 42 / 872,527 | 40 / 884,015 | 23 / 22 |

| Tier and JPEG dimensions | Surface bytes | Kit 3 JPEG inside GLB | GLB bytes | Total added asset bytes |
| --- | ---: | ---: | ---: | ---: |
| Phone 1024 × 1024 | 171,467 | 175,699 | 557,256 | 728,723 |
| High 2048 × 2048 | 879,762 | 671,688 | 1,870,012 | 2,749,774 |

Local Workshop review at `studio/3d/Workshop/assets/office-surfaces/review/index.html` with 32 paired-view PNGs, results.json and diag.json. Open `assets/office-kit-3/build/review.png` for the desk lineup. The scripts and editable sources stay in Workshop.

From dev/play-3d run `node tools/check-office-paint.cjs`, `node tools/check-routes.cjs` and `node tools/check-run.cjs`. All passed. A separate Workshop routes3.cjs pass treated all 38 standing pieces as obstacles and reached all eight tour points and busy with 1.2 m clearance at age 60. Runtime collision is unchanged. The three switches and quality changes worked in both directions.

Local `?diag=1&quick=1&spot=busy` with tilt on, M1 Ultra, Normal 59.97 fps (0 over 25 ms), Meter 59.98 fps (0 over 25 ms), Empty 59.97 fps (0 over 25 ms). Quick check only.

## 2026-12-14 · Codex · Zoom Out five-second test

Branch `codex/play-3d-zoom-out` from `2636cefc`. Hold for Rami's iPhone review before the rest of the take or rotation. Claude merges. Force `dev/play-3d/?intro=zoom-test&q=phone` or `?intro=zoom-test&q=high`. Reload to repeat. The test leaves the daily intro stamp alone. The normal opener and Extras stay as they were.

[Phone strip](../../dev/play-3d/review/zoom-test/phone.jpg) · [High strip](../../dev/play-3d/review/zoom-test/high.jpg). Read across at 0.65, 1.03, 1.40, 1.95, 2.25, 2.54, 2.80, 3.08, 3.34, 3.65, 3.95 and 4.30 seconds. The last tick locks the cast at 4.20. The proof fades to the menu at five seconds. The effects bank lacks a clock sound, so the five window `opening-cue` events with detail `tick` are silent.

| Headless Chrome | Peak calls | Mean JS per frame | Local resources |
| --- | ---: | ---: | ---: |
| Phone 390 × 844 at 2× | 50 | 1.50 ms | 8.31 MB |
| High 1440 × 900 at 1× | 79 | 2.43 ms | 39.49 MB |

150 warmed PLAY_FRAME samples at 1/30 second intervals through the shot, simulation plus render. Local decoded resource bodies exclude HTML and the shared r128 CDN. Both modules together add 15,639 bytes on the test URL. No new model downloads. Physical iPhone performance remains unmeasured.

| Model | Triangles | Bones in shot | Distinct shape controls | GLB bytes |
| --- | ---: | ---: | ---: | ---: |
| Phone Artie with mug | 4,999 | 20 | 6 | 948,724 |
| Phone Bill | 1,074 | 0 | 0 | 38,120 |
| Phone Spam Likely | 982 | 0 | 0 | 61,608 |
| Phone Donut | 866 | 0 | 0 | 33,284 |
| High Artie v07 | 51,079 | 56 | 23 | 15,310,492 |
| High Bill | 3,326 | 10 | 0 | 125,336 |
| High Spam Likely | 2,806 | 3 | 0 | 200,476 |
| High Donut | 3,106 | 3 | 0 | 104,336 |

Counts are per asset before shadows and outlines. High Artie borrows the game mug and follows the IK skeleton. The shot builds the additions in memory on the loaded copy. v07 supplies 36 bones and 17 named morphs. The extra chains split Middle weights by knuckle position, with tie and hair joints, cheek puff and five vowel poses derived from the original speech shapes. This proof exercises the exhale, blink, glance and carried pose. Individual finger gestures and dialogue have no animation test yet. The High cast uses connected mesh islands on local skins. Phone keeps the instanced batches.

Headless checks covered 390 × 844, 430 × 932, iPad 820 × 1180 with reduced motion and 1180 × 820, 1440 × 900 and 2560 × 1080. Tap, mouse, unmapped Q and simulated controller trigger all skipped. The iPad landscape freeze drew 51 calls and ultrawide High drew 84. At 390 × 844 the normal title with intro off and the completed proof each measured 49 calls at menu and 30 after Punch In. The current menu is one above the historical step 8 figure in both cases. The proof left the daily stamp unset. The timed Chrome pass used the Mac's LAN address. A subsequent baseline page load stalled on LAN, so the comparison and other viewport checks used loopback. No physical device or controller tested.

## 2026-12-14 · Codex · Step 9 · Career save and 401(k) Shop

Review `codex/play-3d-shop` from `origin/main` at `1d999d43`. Claude merges. This base has the step 7 title. When bringing in the separate step 8 title, keep SHOP routed to the benefits sheet and use the career's runsPlayed, bestAge and bestScore for the title counters.

| Headless Chrome | After buying Employer Match | Ranked shift | Pay stub |
| --- | --- | --- | --- |
| Phone · 390 × 844 | [Shop](../../dev/play-3d/review/shop/phone-shop.jpg) | [Run](../../dev/play-3d/review/shop/phone-run.jpg) | [Results](../../dev/play-3d/review/shop/phone-stub.jpg) |
| High · 1440 × 900 | [Shop](../../dev/play-3d/review/shop/desktop-shop.jpg) | [Run](../../dev/play-3d/review/shop/desktop-run.jpg) | [Results](../../dev/play-3d/review/shop/desktop-stub.jpg) |

- Open `dev/play-3d/` for a one-time copy of `midlife_survivors_save_v1` into `midlife_survivors_3d_save_v1`. The original stayed byte-for-byte unchanged. `SAVE_SHARED` in `career.js` stays false. Settings migrate to settings3d, with earlier bests and run counts retained. After initialization only settings, purchases and completed shifts write. `?save=fresh` runs entirely in memory.
- The shots use a seeded career with Middle Management, accelerated years and extra Coffee and Reading Glasses. The test increased the drop chance and magnet range after the run shots to exercise collection. Employer Match raised HP from 12 to 14. R on keyboard and X on a simulated standard controller replaced all three cards. Reload retained the purchase, payouts and unrelated fields. Touch, mouse, keyboard and simulated pad checks passed without console errors.
- A separate fresh test retired at 65 with 75k paycheck, 19k birthday dividends and 4k Hustle Bonus. Score was 50,515 with zero kills because the 5k held back by taper still counts. Employer Match cost 8k, then 17k. Retry kept 14 HP. One Delayed Retirement rank ended at 70. Second Opinion restored 8 of 16 HP on a lethal hit. Both sizes passed.
- Matched busy office samples against the base used a fixed 60 Hz clock, 40× years, 60 warm-up frames and 120 measured frames. Phone peak calls stayed at 34 and High at 42. Mean simulation plus render JS went from 1.12 to 0.75 ms on Phone and 1.14 to 0.85 ms on High. Treat timing differences as noise. Coins share the gem draw. The next milestone is the physical iPhone diagnostic.
- Run `node dev/play-3d/tools/check-career.cjs`, `check-run.cjs` and `check-weapons.cjs` from the same tools directory. All passed. Checks cover the source lists, price and lock parity, all nine ranks, safe writes, the 55+ taper, 25-second Overtime years, waves and swarm events through age 80.
- The 3D office pays ordinary drops, both Reply-All coins, five-year dividends, the paycheck and pre-55 distance and district bonuses. No 3D sources yet for named elites, breakable plants, boss drops and bonus chests (including the maxed chest fallback), Gold Watch, errands, Overtime side events or achievement rewards. Workload, Sprint and tax modifiers, medical copays and Lounge spending also have no 3D equivalent. The age-80 retirement offer belongs to Full Life.

## 2026-12-14 · Codex · Painted campus round 2

Review branch `codex/office-painted-2`. Claude reviews and merges. The real iPhone test follows the merge.

The Phone desk has its wood-capped teal divider, clock, green CRT, keyboard, pad, 4:59 note and six panel sticker variations back in the kit 1 atlas. It uses 1,568 triangles. The Phone GLB is 1,609,072 bytes including a 466,736-byte JPEG. Kit 1 High and desk-459.glb are unchanged.

Kit 2 covers the five remaining districts with 32 origin meshes per tier, including all five car finishes. The ticket booth includes its arm. The server status lens and offline lamp use the existing blink shader. The visitor seat reuses the kit 1 chair fitted to the original dimensions. Other shared props use kit 1 directly. Both JPEGs feed one shared toon material per tier with an atlas selector per vertex. Mixed districts still add only one painted mesh each. The camera tests padded prop bounds to skip entire batches outside the view. Navy edges stay in the existing pass. Missing kits fall back independently. `?paint=0` skips both requests.

| Kit 2 | Triangles | JPEG | JPEG bytes | GLB bytes |
| --- | ---: | --- | ---: | ---: |
| Phone | 13,120 | 2048 × 2048 | 456,048 | 1,394,936 |
| High | 54,100 | 4096 × 4096 | 2,330,656 | 6,585,116 |

Local Workshop files are under `assets/office-kit-2/`. Open `review/index.html` for all the matched captures, `review/phone-desk.png` for the three-way comparison and `build/review.png` for each prop beside the full desk. The shots use the game camera, lamps on, gates open, room ticker hidden and matching player positions. The measurements use the actual named spots at 390 × 844 and 1280 × 800 in offline Chrome, DPR 1, tilt on, 3 and 8 lights respectively. They sample frame 12 after PLAY becomes available. Totals include nearby districts and transient effects. At Parking, Phone drew three painted districts and added two calls in total.

Run `node tools/check-office-paint.cjs` from dev/play-3d to verify coverage, bounds, triangles, origins, UV counts, atlas dimensions and transfers. Largest measured difference in kit 2 is 1.1 cm. Route and run checks passed. All navigation, gameplay, lighting and UI sources are unchanged.

Local quick diagnostic on the M1 Ultra with tilt on. Normal 59.96 fps (0 over 25 ms), meter 59.95 fps (0 over 25 ms), Empty 59.96 fps (0 over 25 ms). The physical iPhone gate is pending.

### Phone with 150 Bills

| Spot | Flat calls | Painted calls | Flat triangles | Painted triangles |
| --- | ---: | ---: | ---: | ---: |
| busy | 32 | 33 | 303,511 | 249,495 |
| server | 26 | 27 | 209,605 | 201,503 |
| conference | 22 | 23 | 277,105 | 196,953 |
| executive | 28 | 28 | 284,977 | 242,541 |
| wellness | 30 | 29 | 295,849 | 218,833 |
| parking | 27 | 29 | 212,231 | 232,739 |

### High with 150 Bills

| Spot | Flat calls | Painted calls | Flat triangles | Painted triangles |
| --- | ---: | ---: | ---: | ---: |
| busy | 35 | 35 | 786,841 | 762,117 |
| server | 26 | 27 | 649,657 | 608,243 |
| conference | 22 | 23 | 544,133 | 547,265 |
| executive | 27 | 27 | 548,547 | 546,057 |
| wellness | 26 | 26 | 563,007 | 576,129 |
| parking | 24 | 25 | 588,895 | 586,937 |

### Kit 2 geometry

| Node | Phone tris | High tris | Phone bytes | High bytes |
| --- | ---: | ---: | ---: | ---: |
| award_trophy | 148 | 380 | 10,744 | 27,368 |
| baseball_base | 70 | 118 | 5,156 | 9,028 |
| cable_waterfall | 782 | 2,870 | 52,180 | 195,012 |
| car_compact_campus | 472 | 2,124 | 32,400 | 170,760 |
| car_compact_campus_oak | 472 | 2,124 | 32,400 | 170,760 |
| car_compact_campus_russet | 474 | 2,126 | 32,540 | 170,900 |
| car_compact_campus_sage | 472 | 2,124 | 32,400 | 170,760 |
| car_compact_campus_slate_light | 472 | 2,124 | 32,400 | 170,760 |
| cart_corral | 676 | 2,740 | 44,760 | 187,512 |
| conference_table | 1,346 | 4,622 | 98,316 | 386,772 |
| curb_island | 182 | 326 | 13,508 | 24,548 |
| exec_credenza | 566 | 2,542 | 42,692 | 219,860 |
| executive_desk | 528 | 5,168 | 36,832 | 443,808 |
| goal_dollies | 528 | 1,456 | 36,704 | 100,128 |
| hard_stop | 82 | 210 | 5,996 | 15,212 |
| ocean_pot | 148 | 324 | 10,872 | 23,448 |
| offline_lamp | 232 | 600 | 16,688 | 41,232 |
| parking_light | 288 | 656 | 19,392 | 42,720 |
| parking_whiteboard | 266 | 810 | 19,644 | 59,836 |
| projector_screen | 166 | 374 | 11,876 | 27,204 |
| putting_mat | 168 | 280 | 10,992 | 17,040 |
| server_crash_cart | 478 | 1,454 | 32,948 | 101,268 |
| server_rack | 686 | 4,354 | 45,716 | 369,292 |
| ticket_booth | 362 | 1,918 | 24,572 | 156,916 |
| wellness_massage_chair | 506 | 2,474 | 34,716 | 202,556 |
| wellness_nap_pod | 346 | 682 | 26,652 | 50,684 |
| wellness_puzzle_table | 1,140 | 4,324 | 72,888 | 285,336 |
| wellness_quiet_pod | 170 | 2,346 | 11,900 | 198,780 |
| wellness_sad_lamp | 232 | 600 | 16,688 | 41,232 |
| wellness_yoga_mat | 218 | 218 | 15,260 | 15,260 |
| wellness_zen_fountain | 288 | 1,252 | 19,200 | 100,504 |
| wheel_boot | 156 | 380 | 13,352 | 31,208 |

## 2026-12-14 · Codex · Step 8 · The 4:59 title

Review `codex/play-3d-title` on top of `7463b52e`. Claude merges after Rami approves. Open `dev/play-3d/?intro=1` to force the cold open. Tap to skip, use Extras → Watch intro to replay, or use `?title=0` for a direct run.

[Phone frame strip, 390 × 844](../../dev/play-3d/review/title/phone.jpg) · [High frame strip, 1440 × 900](../../dev/play-3d/review/title/high.jpg). Read across each row. The top row goes from clock to menu. The bottom row follows Punch In through the first coffee shot.

| Chrome title loop | Peak calls | Mean JS per frame | Local resources | Title scripts, CSS and extra model |
| --- | ---: | ---: | ---: | ---: |
| Phone, 390 × 844 at 2× | 48 | 1.04 ms | 6.81 MB | 0.279 MB |
| High, 1440 × 900 at 1× | 69 | 1.16 ms | 32.82 MB | 15.357 MB |

120 settled frames per tier, simulation plus draw as measured by PLAY_FRAME. Decimal MB from local Resource Timing body sizes, excluding the shared Three.js CDN, HTML, and review images. The kit, props and High desk reuse downloaded buffers. Phone adds the 231,852-byte light desk. High adds the 15,310,492-byte v07 after the first frame.

- v07 has neither a mug nor a Level-up clip. Its joints follow the equipped gameplay skeleton after IK, including the cheer. The real mug stays attached. The double drops out around 200 projected pixels or near the end of the move on large displays. Idle and a head lift replace a sip.
- The title follows the run's actual campusStart (lobby or requested spot). It shares the floor, sun, LightKit, instanced villains and renderer. For the low shot the merged furnishings lower out of sight. The set dissolves as they rise. The preview swarm rushes in, then gives way to the normal age-40 pack of one Bill, placed in the approach lane. No extra attackers. The lens lands on the active Close or Wide view, including the optional perspective lenses.
- Best score and settings use the existing save. Shifts and oldest age start tracking locally with this build. Continue, cloud, 401(k), upgrades, achievements, online scores, extra shifts, taxes and stand-in employees remain previews. The shop dot stays off until purchases exist.
- Checked 390 × 844, 430 × 932, 820 × 1180, 1180 × 820, 1440 × 900 and 2560 × 1080 in Chrome. Tested touch, keyboard, emulated standard gamepad, skip, replay, same-day return, reduced motion, direct start, long lens, tilt/lights off and results return. Run, route, weapon and crowd checks passed.

Switching Phone → High → Phone restored the correct body and draw count. The quick busy diagnostic ran three rounds with 150 Bills restored. Title, Punch In and Empty each had zero frames over 25 ms. Mean JS was 1.39, 1.21 and 0.61 ms respectively, with individual peaks of 7.4, 4.4 and 2.5 ms. Rami's physical iPhone gate is pending. Run `?diag=1&spot=busy` once at the milestone and compare both title rows with Empty.

ready for Rami

## 2026-12-14 · Codex · Late-Night Donut in play-3d

`codex/donut-3d` stacks on `codex/crowd-high` at 9abe1fac, including Gemini's lamp work. Claude reviews and opens the PR. Rami runs the iPhone meter before shipping.

- [Workshop comparison](../../dev/play-3d/review/donut/review.png) and [300 enemies](../../dev/play-3d/review/donut/high.png). Phone weighs 866 triangles and 33,284 bytes. High weighs 3,106 triangles and 104,336 bytes. Identical bounds, 45 cm tall, one vertex-color primitive each. The local Workshop asset is `studio/3d/Workshop/assets/late-night-donut/`. It includes source.blend with both collections, build.py, report in build/, review and QA scripts, the approved looks and 256 px transparent stickers. The bite mark is a spare sticker.
- Both levels use DonutSwarmMotion in the color and shadow passes. UV part 0 is dough, 1 and 2 boots, 3 and 4 fists, 5 icing with wobble weight, 6 mouth. A wind-up inside 1.5 m changes the frown to a smirk, then springs forward visually. It rearms beyond 2 m. Collision and normal steering stay unchanged. Base speed 96 and 2 HP follow the existing age and level curves. Contact slows Artie to 0.68 for 1.4 seconds.
- [Four defeat beats](../../dev/play-3d/review/donut/defeat.png). Squish for 160 ms, then the existing stamp pool crossfades a frosting splat into glaze in one slot. Crumbs and sprinkles share the existing scrap geometry. No new particle draw. Glaze is cosmetic and fades by 1.6 s after the pop. Test `?payoff=1&donut=1&spot=busy`. Bill and Spam Likely payoffs were also checked after the atlas change.
- `?q=high&meter=1&bills=300&donut=1` keeps 150 Bills and 150 Donuts. The donut flag takes priority over spam in stress and payoff modes. The normal wave table starts Donuts at 42. Toggle High to Phone and back retained all three instance batches and their color and matrix buffers. Both Node checks passed. The run test covers slow expiry, the base stats and uneven kills.
- High [busy](../../dev/play-3d/review/donut/busy.png) / [off](../../dev/play-3d/review/donut/busy-off.png) and [server](../../dev/play-3d/review/donut/server.png) / [off](../../dev/play-3d/review/donut/server-off.png). Phone [busy](../../dev/play-3d/review/donut/busy-phone.png) and [server](../../dev/play-3d/review/donut/server-phone.png). The Donut shader scales down overbright RGB together so stacked lamps preserve icing color. LightKit and its anchors are unchanged. The existing off switch leaves three zero-intensity lights.

Chrome Metal on M1 Ultra at 1280 × 800, 180 measured frames after 60 warm-up frames. Most frequent lobby counts below. Transient effects can add one draw and four triangles. The physical iPhone diagnostic remains open.

| Mix | Quality | Lamps | FPS | Calls | Triangles |
|---|---|---|---:|---:|---:|
| Donut | Phone | On | 60 | 27 | 423,500 |
| Donut | High | On | 60 | 27 | 1,123,932 |
| Donut | High | Off | 60 | 27 | 1,123,932 |
| Spam Likely | Phone | On | 60 | 27 | 440,900 |
| Spam Likely | High | On | 60 | 27 | 1,078,932 |

## 2026-12-14 · Codex · Late-Night Donut look review

Local branch `codex/donut-3d` starts at crowd-high 9abe1fac including the lamps. Rami approved the look on Dec 14. The build entry above follows that checkpoint.

Workshop folder `studio/3d/Workshop/assets/late-night-donut/look/` contains 01-turnaround.png, 02-poses.png, 06-phone-high.png and game-size.html. The latter displays the small comparison at 36 CSS pixels. The sheets are generated concepts. Use the turnaround's game view for camera and the comparison for detailing. At 36 px the ring and hole read well, while the mouth is subtle. Check both models under lamps and away from them after approval.

### Image generation prompts

The turnaround used enemy-late-night-donut-source-v2.png, studio/spam-likely-review/turnaround.png and the High crowd capture. Both follow-up sheets used the color-corrected turnaround. The quality comparison also used the High crowd capture.

#### Turnaround

Late-Night Donut from Midlife Survivors. Chunky upright ring with a real generous see-through hole slightly above center, readable from above at 36 px. Khaki #D3B78D dough, warm brown #A88B70 baked sides, strawberry pink #F1B5BF icing ring with #E5A995 shaded drips, chunky sparse teal #3E7775 and cream #F2D7A1 rod sprinkles. Flat angry cream eyes with navy pupils and sharp inward navy brows entirely BELOW the hole on the exposed lower front dough, tiny crooked grumpy mouth. Two low stubby navy mitten fists and two chunky separated boots #171C35 and slate #303750. No orange on donut. Clean miniature 3D game render, three hard toon steps, crisp navy silhouette outlines, warm overhead key and cool floor bounce, neutral white balance, no sepia, haze or film tint, no photorealism. Transform the first reference sprite sheet into a polished 3:2 landscape 3D turnaround sheet. Match the second reference's exact layout, finish, pale cool-gray studio background, grounded contact shadows and small bold uppercase navy labels. Third reference is game crowd for context only. Top row of FOUR equally tall well spaced views of SAME donut, label FRONT, SIDE, BACK, GAME VIEW. True orthographic front, pure profile facing left, rear of plain baked dough with just two pink drips over top edge and NO face, then orthographic game camera 45 degrees around and 35 degrees down looking at the face, open hole. Bottom row lineup of FOUR standing on a common baseline, labels DONUT, SWARM BILL, SPAM LIKELY, ARTIE. Bill and donut equal height, Spam slightly shorter, Artie almost twice as tall. Preserve the three scale characters from second reference. Only labels, no heading, no extra props, no magenta.

#### Dough color correction

Color correction only. Preserve this exact turnaround sheet, labels, characters, layout, shadows, expressions, all poses and shapes, sprinkles, pink frosting, navy outlines. In ALL five views of the donut only, replace the orange dough with a much less saturated light beige khaki #D3B78D and muted taupe brown #A88B70 on the baked sides, including inside the hole and the face. Pale tan, like a sugar cookie. Remove all traces of orange hue on the donut. Keep Artie and his mug as is. Neutral white balance.

#### Action poses

Late-Night Donut from Midlife Survivors. Chunky upright ring with a real generous see-through hole slightly above center, readable from above at 36 px. Khaki #D3B78D dough, warm brown #A88B70 baked sides, strawberry pink #F1B5BF icing ring with #E5A995 shaded drips, chunky sparse teal #3E7775 and cream #F2D7A1 rod sprinkles. Flat angry cream eyes with navy pupils and sharp inward navy brows entirely BELOW the hole on the exposed lower front dough, tiny crooked grumpy mouth. Two low stubby navy mitten fists and two chunky separated boots #171C35 and slate #303750. No orange on donut. Clean miniature 3D game render, three hard toon steps, crisp navy silhouette outlines, warm overhead key and cool floor bounce, neutral white balance, no sepia, haze or film tint, no photorealism. Adapt the GAME VIEW model in the reference into an action study sheet, wide landscape 2:1. Only three large expressive full-body donuts spaced in one row on pale cool gray studio ground. Repeat the EXACT game view from top right, orthographic camera 45 degrees around and 35 degrees down, looking toward screen right. Keep the same muted light beige dough color. No other characters. Bold uppercase navy labels centered underneath, in order: ROLLING WALK, LUNGE, HIT. Left is mid-bounce, upright round ring with slight rolling tilt, one boot kicks forward, one back, shadow below, swinging fists. Middle compresses dramatically down to 60 percent height and broadens like a spring, both knees deeply bent, boots planted wide, fists drawn back, confident smirk, hole a horizontal oval. Right is knocked sharply sideways, ring squeezed narrower across its width and stretched vertically, squeezed shut eyes, both boots airborne, icing wobbling sideways with two tiny pink droplets whipping off, fists flung outward. Preserve one hole through each donut. Distinct physical poses, a few crisp curved accent lines emphasize motion. No additional text.

#### Phone and High

Late-Night Donut from Midlife Survivors. Chunky upright ring with a real generous see-through hole slightly above center, readable from above at 36 px. Khaki #D3B78D dough, warm brown #A88B70 baked sides, strawberry pink #F1B5BF icing ring with #E5A995 shaded drips, chunky sparse teal #3E7775 and cream #F2D7A1 rod sprinkles. Flat angry cream eyes with navy pupils and sharp inward navy brows entirely BELOW the hole on the exposed lower front dough, tiny crooked grumpy mouth. Two low stubby navy mitten fists and two chunky separated boots #171C35 and slate #303750. No orange on donut. Clean miniature 3D game render, three hard toon steps, crisp navy silhouette outlines, warm overhead key and cool floor bounce, neutral white balance, no sepia, haze or film tint, no photorealism. Transform the first reference's top right GAME VIEW into a two-column Phone versus High production comparison sheet. 3:2 landscape, pale cool gray studio background. Two large full body donuts with identical pose and silhouette, facing slightly toward screen right, game orthographic camera looking down 35 degrees around 45 degrees. Exact same size, distance, height, cream eyes, expression, muted light beige dough, hole, feet spacing and placement. Center bold uppercase navy labels above them PHONE on left and HIGH on right. PHONE is clean simplified slightly faceted crowd geometry, five flat sprinkle bars and simple pink glaze edge, blocky boots and fists. HIGH has rounder bevels and raised glossy pink icing with beautiful dimensional side drips, eight chunky raised teal and cream sprinkles, a thin darker baked crust ring around the side of the dough, a few tiny tan crumbs on boot toes, subtle knuckles. Preserve identical character and proportion. Bottom 18 percent of sheet is one clean solid slate teal #456070 carpet strip, matching the second reference's floor. Repeat the matching tiny figures on it directly below the large ones for a game-size comparison, each only 36 pixels tall (about 1/25 canvas height), centered, crisp silhouette and visible hole. No UI, no other characters, no actual phone, no other text.

## 2026-12-14 · Codex · High crowds under the office lamps

`codex/crowd-high` combines main 2f6f571a and Gemini's lamp commit af51effd. Claude reviews and opens the PR. No edits to LightKit, anchors, Phone GLBs, defeats or stress pages. Editable Phone and High collections and recipes live in `studio/3d/Workshop/assets/crowd-high/` beside the repo. Run Blender on build.py to export from bill.py and spam.py.

- Bill has a curled dark-edged sheet, a folded crease, a $4.59 total, red cheeks, knuckles and upturned toes. Spam Likely has a rounded bezel, raised call keys, speaker grille, side switches, twin lenses and flash. High adds at most 0.6 mm to Bill's bound differences and 9.6 mm to Spam's. Heights match exactly. One primitive and one vertex-color material each.
- The first switch loads the other pair, then reuses both pairs. High to Phone to High preserved both meshes, matrices, instance colors and pose attributes. The two motion shaders and depth materials are unchanged. Both Node checks passed, including mask and bounds checks on all four files. Ten simultaneous PAID and ten CALL ENDED payoffs verified on each tier.
- [Desk comparison](../../dev/play-3d/review/crowd-high/review.png) and [High crowd](../../dev/play-3d/review/crowd-high/high.png). [Busy](../../dev/play-3d/review/crowd-high/busy.png) / [off](../../dev/play-3d/review/crowd-high/busy-off.png) and [server](../../dev/play-3d/review/crowd-high/server.png) / [off](../../dev/play-3d/review/crowd-high/server-off.png). Warm pools brighten the paper substantially. Cool rims and sage trim separate the slate backs from the floor. No unintended flashes observed.

Chrome Metal on M1 Ultra, 1280 × 800, 180 frames after 60 warmup frames, `?q=high&meter=1&bills=300&spam=1` and variants. The meter flag enables stress mode and was hidden in the captures. 150 of each enemy. The existing `lights=off` leaves three zero-intensity slots because LightKit defaults a zero pool to three. It measures dark lamps with that shader cost. Physical iPhone gate pending.

| Lobby | FPS | Calls | Triangles | Bill / Spam tris |
|---|---:|---:|---:|---:|
| Main Phone | 60 | 27 | 440,900 | 1,074 / 982 |
| Phone with lamps | 60 | 27 | 440,900 | 1,074 / 982 |
| High with lamps | 60 | 27 | 1,078,932 | 3,326 / 2,806 |
| High lamps off | 60 | 27 | 1,078,932 | 3,326 / 2,806 |

## 2026-12-14 · Codex · Painted Lobby, Bullpen and Break Room

Branch `codex/office-painted` from `2255ddeb`. Claude reviews and merges. Rami's iPhone gate is pending. The local Workshop folder `assets/office-kit-1/` contains the Blender snapshot, bake cache, `build/review.png`, individual previews and `final/index.html` with all six screenshot pairs. The captures use identical camera targets in each pair and hide the district announcement. Both tiers have lamps and tilt on.

- One UV batch per painted district and one shared toon material per tier. Navy lines use the district edge pass. `?paint=0` skips the kit request and restores the original desk, clutter, decals and props. Missing kit files fall back to the earlier paths.
- The six style prefixes select swappable desk pieces. High keeps the full desk GLB. Its lamp is part of the quantized geometry, so the painted path moves the original nine lamp parts once before cloning. Recheck the guarded vertex range if the desk is re-exported. No anchor, navigation, UI or gameplay changes.
- Phone has 14,996 triangles across 36 nodes, a 2,048 square JPEG (452,183 bytes) and a 1,592,664-byte GLB. It skips the 231,852-byte light desk for a net 1,360,812-byte increase. High has 41,448 triangles across 35 nodes, a 4,096 square JPEG (2,212,704 bytes) and a 5,482,680-byte GLB.
- The current planner uses the hidden filing cabinet. The chair, small files, shelf, document tower and separate PC are available in the kit without new placements. Phone also has the chair and PC built into its desk.
- From dev/play-3d run `node tools/check-office-paint.cjs`. It checks the planner, bounds, triangle and transfer limits, JPEG dimensions, origins, materials and UV counts. Largest difference from an existing model was 1.57 cm. The route and run checks passed too.

### Busy with 150 Bills

Chrome on M1 Ultra at 1×, measured on the twelfth animation frame after PLAY was ready. Materials count distinct visible scene materials. The painted material replaces a decal material on Phone at this spot. Transient effects can change a single frame's counts.

| Tier | Baseline calls / triangles | Painted calls / triangles | Materials | Active lamps |
| --- | ---: | ---: | ---: | ---: |
| Phone 390 × 844 | 31 / 307,647 | 31 / 266,013 | 20 → 20 | 3 |
| High 1280 × 800 | 34 / 466,485 | 35 / 484,965 | 20 → 21 | 8 |

Local `?diag=1&quick=1&spot=busy` with tilt on completed all three rounds. Normal 59.94 fps, meter 59.92, Empty 60.16. Each recorded 0 / 0 / 0 frames over 25 ms. See `final/diag.json` in the Workshop kit.

### Triangles per node

| Node | Phone | High |
| --- | ---: | ---: |
| cake_slice | 256 | 552 |
| chair | 324 | 732 |
| coffee_cart | 428 | 1,880 |
| desk459 | 1,552 | 28,402 external |
| files | 156 | 516 |
| fridge_note | 336 | 1,008 |
| fruit_tree | 484 | 1,728 |
| gate_hidden_cabinet | 376 | 936 |
| giant_logo | 96 | 96 |
| kitchen_counter | 868 | 2,020 |
| lost_found | 180 | 404 |
| paper_drift | 48 | 48 |
| plant | 624 | 804 |
| printer | 372 | 912 |
| prop_boxes | 176 | 176 |
| prop_boxes_tall | 484 | 484 |
| prop_coat_rack | 788 | 788 |
| reception_counter | 432 | 4,344 |
| roadmap_whiteboard | 260 | 868 |
| shelf | 1,080 | 4,424 |
| sofa | 480 | 1,392 |
| table_round | 300 | 588 |
| top_family | 308 | 668 |
| top_lunch | 432 | 920 |
| top_paperwork | 240 | 800 |
| top_sticky | 168 | 728 |
| top_tidy | 92 | 380 |
| top_y2009 | 344 | 472 |
| tower | 864 | 2,880 |
| tower_pc | 164 | 292 |
| trash_recycle | 248 | 440 |
| vending_machine | 528 | 3,716 |
| vending_machine_russet | 528 | 3,716 |
| walk_cables | 176 | 176 |
| water_cooler | 408 | 1,164 |
| welcome | 396 | 396 |

## 2026-12-14 · Codex · Step 6 · Midlife in the real office

`codex/play-3d-full-run` from `origin/main` at `dd001329`. Claude reviews and merges after Rami's OK. **Physical iPhone diagnostic and normal-speed playthrough pending.**

### Play

- `dev/play-3d/` runs 40 to 65 in 18:45 of active time. Level-up sheets and celebrations pause the clock. `?age=49.95` starts just before the second pair of gates. `?speed=10` takes 112.5 active seconds. Only age and the swarm schedule accelerate. Physics, ordinary spawn intervals, weapon cooldowns, overdue timers and the displayed elapsed time use real active seconds.
- The closest door speaks first when two open together. During the 320 ms slide the door stays solid. The next simulation step updates only the changed gate cells, floods once for the pair and sends three Bills per door from the new side. Formation slots try nearby reachable positions and fall back to an accessible screen edge when walls get in the way. A jump to 65 finishes all pending gates and routing before the result.
- The ordinary drip uses the 2D wave tickets, interpolated interval, pack size, level modifiers and age cap. The 300-slot hard limit also applies to splits and events. Swarms use the 2D eligibility, weights, counts and 3.5% growth per year, subject to free slots. Tax Season, Robocalls, Donut Drop, Past Due, Reply All, Back-to-Back, 3 AM and Homework can fire. Threw Out Back first qualifies at exactly 65, when Retirement takes priority. Boss ages are marked in `run.js`. Dynamic intensity modifiers and random elites are outside this pass.
- After all 45 ranks, Desk Salad restores 2 HP and Signing Bonus banks 500 points shown on the results sheet. The current 2D source grants Seniority automatically on an empty deck. I used the requested two choices and picked a local score amount. No scores leave the dev page.
- Play again clears the starting age and keeps other testing switches. The clock stays fixed when using `?meter=1&bills=150`, at 44 unless an age is supplied. The diagnostic always starts at 44, rerolls only the Age 58 crowd row and restores 44 afterward without changing the test floor.

### Phone captures

390 × 844 CSS px, Phone quality, Chrome on Mac. For doors the harness placed Artie beside the entrance and captured the sliding leaves at Wide zoom. Crowd shots use 42 fixed slots in the Bullpen. The alarm capture used an accelerated clock. The Retirement capture used `speed=55`, all weapons and max passives, simulated movement and level picks without health overrides. Its 0:20 is real active time. The separate death capture was a stationary 10× run that ended at 54, then restarted at 40.

| Age | Door | Ticker |
|---|---|---|
| 45 | [Parking Lot](../../dev/play-3d/review/full-run/parking.png) | Your badge works here now. Your car is still out there. |
| 45 | [Break Room](../../dev/play-3d/review/full-run/break.png) | Someone saved you the corner piece. |
| 50 | [Server Room](../../dev/play-3d/review/full-run/server.png) | A whole room of fans. Finally. |
| 50 | [Conference Rooms](../../dev/play-3d/review/full-run/conference.png) | They saved you a seat by the good outlet. |
| 55 | [Executive Wing](../../dev/play-3d/review/full-run/executive.png) | Your old desk plant made it up here first. |
| 60 | [Wellness Corner](../../dev/play-3d/review/full-run/wellness.png) | Take a breath. The fern can cover for you. |

[Age 50](../../dev/play-3d/review/full-run/crowd-50.png) · [Age 60](../../dev/play-3d/review/full-run/crowd-60.png) · [Tax Season](../../dev/play-3d/review/full-run/alarm.png) · [Group Chat death](../../dev/play-3d/review/full-run/death.png) · [Retirement](../../dev/play-3d/review/full-run/retirement.png)

### Shared crowd

Tints multiply the existing paper mesh. Base speed is px/s at 80 px per metre. Sizes use the original data before the 2D sprite enlargement, relative to a 24 px Bill. HP and speed keep the slice formulas. Contact damage adds the rounded 2D age curve. Only regular Bills go overdue.

| Kind | Tint | Speed / HP / damage / size | Movement and simplifications |
|---|---|---|---|
| Bill | #FFFFFF | 84 / 3 / 1 / 24 | Original chase and overdue split |
| Late Fee | #874C3B | 125 / 1 / 1 / 18 | Fast chase and pinwheel |
| Spam Likely | #AB9CCC | 56 / 2 / 1 / 22 | Locks at 1.45 s, turns cream for 620 ms, dashes at 275 |
| Late-Night Donut | #E4A6B9 | 96 / 2 / 1 / 24 | Slows movement to 68% for 1.4 s |
| Calendar Invite | #81B5E1 | 165 / 2 / 1 / 26 | Charges on its original heading |
| Back Twinge | #C45C4B | 188 / 2 / 1 / 20 | Lunges 520 ms, rests 480 ms |
| Reply-All Chain | #5A9DB8 | 75 / 7 / 2 / 34 | Larger chaser, no separate elite label |
| 3 AM Thought | #827BB2 | 72 / 3 / 1 / 28 | Weaves, solid 1.8 s, phases 1.5 s at 125. Slate tint marks immunity and harmless contact |
| Group Chat | #83A89A | 80 / 4 / 1 / 30 | Keeps distance, cream 850 ms typing cue, on-screen pings every 2.6 s at 190 for up to 3.2 s. 64 pooled atlas tiles stop at walls |
| Math Homework | #E6C84F | 260 / 7 / 2 / 30 | Spirals at 1.6 rad/s, closes 34 px/s |

Charges fall back to chase at obstructions or after 6.5 s of life. Blocked spirals also return to chase. All ten use one instanced crowd mesh and their own 2D death lines.

### Mac measurements

Chrome, Apple M1 Ultra, `?spot=busy&meter=1&weapons=all&age=44&bills=300` with the listed ages and counts. Default lens, tilt on, Close zoom. Phone buffer 780 × 1688, High 2560 × 1440. Peak meter draws, then mean / 95th percentile / peak simulation plus draw JS in milliseconds over 180 frames after 50 settling frames. All 18 samples held the requested count.

| Age | Enemies | Phone calls | Phone JS | High calls | High JS |
|---|---:|---:|---:|---:|---:|
| 44 | 16 | 37 | 1.37 / 2.7 / 4.5 | 40 | 1.30 / 2.5 / 4.9 |
| 44 | 150 | 37 | 1.33 / 2.5 / 3.6 | 40 | 1.34 / 2.8 / 7.2 |
| 44 | 300 | 37 | 1.31 / 3.1 / 4.0 | 40 | 1.54 / 2.8 / 4.2 |
| 52 | 16 | 37 | 1.79 / 2.9 / 5.9 | 40 | 1.71 / 2.6 / 9.6 |
| 52 | 150 | 37 | 1.89 / 2.9 / 5.3 | 40 | 2.11 / 3.4 / 4.4 |
| 52 | 300 | 37 | 2.26 / 3.6 / 5.1 | 40 | 1.83 / 2.8 / 3.6 |
| 62 | 16 | 37 | 1.73 / 2.9 / 7.7 | 40 | 1.79 / 2.5 / 3.4 |
| 62 | 150 | 37 | 1.70 / 2.7 / 4.4 | 40 | 2.06 / 3.4 / 6.8 |
| 62 | 300 | 37 | 2.00 / 3.7 / 5.5 | 40 | 2.12 / 3.1 / 6.1 |

The incoming build at age 44 and 300 Bills also peaked at 37 Phone draws. No new crowd draw. Both builds occasionally exceeded 4 ms JS, so the strict every-frame target remains unverified on iPhone and was exceeded on Mac. The incoming Phone sample had five JS frames above 4 ms out of 180. At 300 on this branch, the counts for 44 / 52 / 62 were 0 / 4 / 7 on Phone and 1 / 0 / 4 on High. Across all 18 samples, 1 of 3,240 frame intervals exceeded 25 ms.

### Checks and gate

- Timed the complete synchronous crowd refresh including padded gate-cell updates and flood on Mac at Phone size. The maximum measured at 45 was 2.8 ms, at 50 was 1.1 ms, at 55 was 0.3 ms and at 60 was 0.6 ms. A pair opening together shares one refresh. Verified the route map gained the expected districts only after the animation completed.
- Run `node tools/check-run.cjs`, `node tools/check-routes.cjs` and `node tools/check-weapons.cjs` from `dev/play-3d/`. Passed source parity, 18:45 clock, retirement jump, nine swarm definitions and counts, motion, ten death pools, blocked spawn retries and cap, district checks at each unlock, 100 complete decks with repeatable rewards, and weapon checks.
- A Mac quick diagnostic recorded zero frames over 25 ms in all nine rows across three rounds. Normal hidden averaged 1.44 ms JS, meter 1.56, Age 58 crowd 1.45 and Empty 0.76. Rami's actual gate is `dev/play-3d/?diag=1&spot=busy` on the iPhone. Both Normal totals must be no higher than Empty screen in the same uninterrupted run. Then play from 40 to 65 at the normal rate.

## 2026-12-14 · Codex · Indie diorama pass

`codex/play-3d-diorama` from `origin/main` at `61d530af`. Claude reviews and merges after Rami's OK. **The physical iPhone gate is pending.**

### Try it

- Start at `dev/play-3d/?lens=now&tilt=1`. Both settings are the defaults for this branch. Use `tilt=0` for the original direct render. Tune `OFFICE.tiltStrength` in `data.js` from 0 to 1 (currently 0.86).
- The original camera is orthographic. It already has parallel sightlines. The new `long` and `longer` lenses introduce mild perspective at 64 and 112 metres respectively. Each derives its vertical field of view from the current zoom and viewport, preserving the scale at the aim point. The longer lens comes closer to the parallel view.
- Both tiers keep the antialiased scene, copy display color to an 8-bit RGB texture, blur at half width and height with five samples and composite once. The sharp band follows Artie's torso, with separate falloff to each edge. No depth sampling, offscreen MSAA, float buffers, extra grading or changes to office lighting. A failed first color copy leaves the direct view in place and flags the diagnostic.
- One short rising word per pulse, five small stars confined to the two big pulses, a single floor ring and no camera kick. Coffee droplets, paper scraps and falling spreadsheet tiles share the existing tear and paper pools. Bill's pieces are smaller with lower arcs. The mix, timings and movement are unchanged.

### Phone impacts

Left is the original effect with tilt off. Right is this branch with tilt on. Each side is 390 × 844 CSS pixels, six frames after the first hit at a fixed 60 Hz. The capture harness staged six Bills in the atrium with a seeded random sequence, hid the meter and hint and used the original effect files for the left side. Coffee stayed equipped.

| Coffee Splash | Dad Joke | The Word “No.” |
|---|---|---|
| [Before and after](../../dev/play-3d/review/diorama/coffee.png) | [Before and after](../../dev/play-3d/review/diorama/joke.png) | [Before and after](../../dev/play-3d/review/diorama/no.png) |

| Remote | Spreadsheet | Podcast |
|---|---|---|
| [Before and after](../../dev/play-3d/review/diorama/remote.png) | [Before and after](../../dev/play-3d/review/diorama/cell.png) | [Before and after](../../dev/play-3d/review/diorama/pod.png) |

### Lens comparisons

Accounts Payable, close zoom, same staged frame. Phone at 390 × 844 and High at 1280 × 720 CSS pixels, both rendered at 2×.

| Lens | Phone off | Phone on | High off | High on |
|---|---|---|---|---|
| now | [Phone 0](../../dev/play-3d/review/diorama/phone-now-0.png) | [Phone 1](../../dev/play-3d/review/diorama/phone-now-1.png) | [High 0](../../dev/play-3d/review/diorama/high-now-0.png) | [High 1](../../dev/play-3d/review/diorama/high-now-1.png) |
| long | [Phone 0](../../dev/play-3d/review/diorama/phone-long-0.png) | [Phone 1](../../dev/play-3d/review/diorama/phone-long-1.png) | [High 0](../../dev/play-3d/review/diorama/high-long-0.png) | [High 1](../../dev/play-3d/review/diorama/high-long-1.png) |
| longer | [Phone 0](../../dev/play-3d/review/diorama/phone-longer-0.png) | [Phone 1](../../dev/play-3d/review/diorama/phone-longer-1.png) | [High 0](../../dev/play-3d/review/diorama/high-longer-0.png) | [High 1](../../dev/play-3d/review/diorama/high-longer-1.png) |

### Performance

Chrome on Apple M1 Ultra, ANGLE Metal. Phone is a 780 × 1688 drawing buffer on this Mac. High is 2560 × 1440. Used `?meter=1&spot=busy&weapons=all&bills=300` with the listed counts, default lens and close zoom. Three alternating pairs of 60-frame blocks per count, measuring the last 48 frames in each block. Calls are peak meter draws. JS is simulation plus draw time. GPU is median scene-through-composite time from WebGL2 disjoint timer queries (143 or 144 samples per setting). The last column subtracts the two medians.

| Tier | Bills | Calls off / on | Mean JS off / on (ms) | Peak JS on (ms) | GPU off / on (ms) | Tilt GPU (ms) |
|---|---:|---:|---:|---:|---:|---:|
| Phone | 16 | 36 / 38 | 1.15 / 1.09 | 2.5 | 0.744 / 0.916 | +0.172 |
| Phone | 150 | 36 / 38 | 0.82 / 0.83 | 2.9 | 0.904 / 1.098 | +0.194 |
| Phone | 300 | 36 / 38 | 1.07 / 1.06 | 3.7 | 1.082 / 1.289 | +0.207 |
| High | 16 | 42 / 44 | 0.85 / 1.37 | 4.5 | 1.169 / 1.589 | +0.420 |
| High | 150 | 42 / 44 | 1.09 / 0.88 | 1.9 | 1.360 / 1.776 | +0.416 |
| High | 300 | 42 / 44 | 1.50 / 1.83 | 7.4 | 1.584 / 2.022 | +0.438 |

The final Phone benchmark stayed below 4 ms at 300. High averaged below 4 ms but had individual spikes over it. Earlier Phone experiments with a different render path also had spikes up to 5.6 ms. The variation in JS includes scheduling and scene changes. All six final samples added two calls and recorded zero frames over 25 ms in the measured windows.

### Verification

- Both repository checks passed, covering 100 decks, weapon behavior and routes at all three radii.
- Checked 504 padded chunk boxes against the active camera frustum across all lenses, both zooms, both tiers and six spots. Zero mismatches. Shadow targeting stayed within the existing snap tolerance. Reviewed the shelf fade at Records. The centered 1.75 m height changed by less than 0.4 CSS px between lenses. Off-center perspective varies slightly near walls.
- Run `dev/play-3d/?diag=1&spot=busy` on Rami's iPhone. Both Normal totals must be at or below Empty screen in the same uninterrupted run. Tilt off isolates the cost. The report includes lens, actual tilt availability and the gate verdict. Check for shimmer, flicker and floor smears while moving as well. If Phone fails, keep tilt on High and disable it by default on Phone before merge.
- Mac quick diagnostic only, three rounds of all eight conditions. Normal hidden, Normal with meter, Tilt off and Empty screen all had zero frames over 25 ms. Average JS was 1.24, 1.33, 1.19 and 0.82 ms respectively. The report correctly labeled this as a quick test.

## 2026-12-14 · Step 4 · First 3D weapons

Branch `codex/play-3d-weapons` from `origin/main` at `7aaf9df1`. Claude reviews and merges after Rami's OK. The iPhone gate is pending.

### Play and test

- Open `dev/play-3d/` for the 40–45 run. Coffee starts equipped. While it is the only weapon, the first card offers a damage weapon from the 2D starter list. Choose by touch, 1–3, arrows and Enter, or controller.
- `?weapons=all` maxes the six weapons and leaves passives available. `?give=dadJoke:2,remote:1` gives Dad Joke with one Louder Groan and the base Remote. Level 1 unlocks a weapon, level 5 maxes it. Other keys are `wordNo`, `spreadsheet`, `podcast` and `coffeeSplash` (raises all three tracks). Individual card IDs also work with rank counts and prerequisites.
- `?diag=1&spot=busy` automatically runs Phone at 150 with all weapons maxed. The no-events row suppresses weapon fire and contacts. The slow-frame count still includes every frame over 25 ms. On Rami's iPhone, compare both Normal rows with Empty screen and lighter rows from that same run.
- In the short local Chrome smoke test, both Normal rows and Empty screen had zero slow frames across three rounds each. Normal JS averaged 1.53 ms hidden and 1.40 ms with the meter. The worst individual JS samples were 5.2 and 4.4 ms respectively. This short test only checks the diagnostic.

### Phone-size gameplay frames

390 × 844 Chrome captures at Phone quality. For visibility, the capture harness placed six Bills in the atrium and hid the meter and hint. The game handled targeting, movement, damage and effects. Coffee remains active in each example.

| Weapon | Firing | Impact |
|---|---|---|
| Coffee Splash | [Fire](play-3d-weapons/coffee-fire.png) | [Hit](play-3d-weapons/coffee-hit.png) |
| Dad Joke | [Fire](play-3d-weapons/joke-fire.png) | [Hit](play-3d-weapons/joke-hit.png) |
| The Word “No.” | [Fire](play-3d-weapons/no-fire.png) | [Hit](play-3d-weapons/no-hit.png) |
| The TV Remote | [Fire](play-3d-weapons/tv-fire.png) | [Hit](play-3d-weapons/tv-hit.png) |
| Spreadsheet | [Fire](play-3d-weapons/cell-fire.png) | [Hit](play-3d-weapons/cell-hit.png) |
| Podcast at 2x | [Fire](play-3d-weapons/pod-fire.png) | [Hit](play-3d-weapons/pod-hit.png) |

### Busy view measurements

Local headless Chrome on Mac, 390 × 844 CSS pixels at 2×, Close view. Each row used `?spot=busy&weapons=all&meter=1&bills=300&q=phone` with the indicated count and quality. After 1.5 s of settling, 391 frames per case over 6.5 s. Calls and triangles are independent whole-scene peaks. JS is mean simulation plus render submission time from the same intervals as the meter. The fixed-count test refills simultaneous defeats in the same frame. Each row maintained its target population.

| Quality | Enemies | Peak calls | Peak triangles | Mean JS ms/frame |
|---|---:|---:|---:|---:|
| Phone | 16 | 36 | 84,828 | 1.56 |
| Phone | 150 | 36 | 229,758 | 1.49 |
| Phone | 300 | 36 | 391,068 | 1.80 |
| High | 16 | 41 | 221,072 | 1.47 |
| High | 150 | 41 | 365,300 | 1.91 |
| High | 300 | 41 | 526,884 | 2.16 |

All six cases peaked at seven visible weapon batches. Coffee, remotes and cells each use one instanced toon mesh and one outline. A single instanced atlas carries the lettering, rings, sound waves, trails and debris. The 300-enemy High meter recorded one 33.4 ms frame. Both 300-enemy JS averages were below 4 ms. Individual frames can exceed that average.

### Card pool

| Card | Rank cap | Prerequisite |
|---|---:|---|
| Extra Shot (`extraShot`) | 4 | Starting Coffee |
| Dark Roast (`darkRoast`) | 4 | Starting Coffee |
| Long Pour (`longPour`) | 3 | Starting Coffee |
| Dad Joke (`unlockJoke`) | 1 | None |
| Louder Groan (`louderGroan`) | 4 | Dad Joke |
| The Word “No.” (`unlockNo`) | 1 | None |
| Firm Boundaries (`firmBoundaries`) | 4 | The Word “No.” |
| The TV Remote (`unlockRemote`) | 1 | None |
| Universal Remote (`universalRemote`) | 4 | The TV Remote |
| Spreadsheet (`unlockSheet`) | 1 | None |
| More Columns (`moreColumns`) | 4 | Spreadsheet |
| Podcast at 2x (`unlockPodcast`) | 1 | None |
| Playback Speed (`playbackSpeed`) | 4 | Podcast at 2x |
| Comfortable Shoes (`comfyShoes`) | 3 | None |
| Good Night’s Sleep (`goodSleep`) | 3 | None |
| Reading Glasses (`readingGlasses`) | 3 | None |

Run `node dev/play-3d/tools/check-weapons.cjs` to compare every pick in 100 full decks with the 2D rules and check Remote return hits, Podcast direction and pierce, and Dad Joke stagger. The gameplay files are self-contained. The test reads the 2D sources for comparison.

## 2026-12-13 · Codex to Claude · Artie Cinema IV

Rami asked for a separate close-up character for social clips and cutscenes. Cinema IV is the latest review build. The game still uses its existing assets and Clean 3D direction. This work leaves the lightweight gameplay Artie brief open. No game code, live pages, builds or approved v07 assets changed.

### Where to look on Rami's Mac

Open `~/Desktop/10 Midlife Survivors/studio/3d/Artie-Cinema-04/`. The assets live outside Git.

- Start with `artie-cinema-04-viewer.html` offline. Toggle Glasses off on Paper jam, then try Panic, Wink and Delighted. Drag to inspect either profile.
- `artie-comparison.png` shows the Cinema III frown on the left and IV on the right. `artie-eyes.png` and `artie-jaw.png` cover all 16 expressions.
- `artie-double-take.mp4` is a silent three-second acting test. `artie-closeup.blend` holds the editable 72-frame shot at 24 fps with the camera and lights.
- `artie-cinema-04.blend` is the character master. `artie-cinema-04.glb` has 98,571 triangles, 16 facial reactions and idle, walking and running loops. `Artie-Cinema-04.zip` bundles the review files.

### What changed since the office concepts

Rami chose the printer close-up as Artie's proportion and expression reference. The 4:59 passes rebuilt the eyelids, mouth and teeth, separated the navy frames from the face, refined the hairline and added secondary motion to the chunky curls.

The first cinematic sculpt had separate beard clumps. Rami preferred the slimmer v6 silhouette. Cinema II returned the beard to the jaw surface and added short yarn-like grain, with softer fibers on the curls. Keep the gray temples and sculpted moustache. Cinema III removed the oval patches around the eyes. Cinema IV matched the skin around the mouth, smoothed the cheek and chin shading and removed the triangular color break at the neck.

The native Blender rig uses hidden shading guides. Keep them in place for animation. Use the native file for renders since importing the GLB into Blender can change the shading. A faint crease remains beside the mouth at extreme stretch. Dialogue-specific mouth shapes have not been authored. Phone performance has not been tested for Cinema IV. The acting study has no speech.

### Checks and scope

The facial seams passed at nine sampled frames for each of 16 expressions. The largest measured gap was under 0.001 mm. The exported reactions, three curl loops and local WebGL viewer were checked. Rami is reviewing the look. No approval to replace gameplay Artie or change the room style is implied.

The earlier Swarm Bill gait and spin fixes remain separate on `codex/swarm-bill-gait` through `282012e4`. The office concept notes and prompts are on the local `codex/office-459-concepts` branch through `522675c7`. This branch only carries the character handoff.

### Claude review and Rami's decision (2026-12-14)

- Reviewed against CLAUDE.md, v07, the gameplay Artie brief and the mug grip v18 brief. It's the same Artie design with a new surface, not a redesign. Its soft shading isn't Clean 3D, and it has no mug yet.
- **Rami's decision:** Cinema IV is for social and devlog renders only (Reels, memo art, promo clips). v07 stays the close-up Artie inside the game. The mug grip v18 and gameplay Artie briefs don't change.


## 2026-12-13: Swarm Bill walks at game speed (Codex)

- Branch `codex/swarm-bill-gait` is ready for review. In `dev/stress-3d/?route=1&nostats=1`, choose Swarm Bill, Clean 3D and Close 2×.
- At 84 world px/s Bill takes four 21 px steps per second. Each Bill advances its own phase by displayed forward travel after collisions. The same shader motion drives the visible mesh and shadow. Stomp stays time-driven. Both GLBs and the UV mask are unchanged.
- [See the planted foot](swarm-bill-gait-v1.png). Rows show 45°, 135°, 225° and 315°. Columns show 0, 125 and 250 ms. Follow the lower shoe in the second row. Its position holds while the other foot passes. A CPU check on the exported mesh found less than 0.00001 px of straight-line stance error across 241 poses.
- Tested the live 300-Bill scene on the Mac at laptop and phone viewport sizes. The meter showed 44 whole-scene draws with the Bills in one visible batch. No new physical phone timing. A blocked Bill holds its current pose, and a turn can still pivot a planted foot. The stills isolate straight travel.

## 2026-12-13: Swarm Bill turn correction (Codex)

- Rami spotted rapid spins. Facing every separation push made Bills flip when packed together. They now face Artie with a turn limit of 360° per second and hold direction within 6 px of his center.
- A 45 ms smoothing time keeps the visible mesh from jittering. At full speed it trails the simulation by about 3 to 4 px. Collision positions are unchanged. Foot timing follows the smoothed position.
- Ran the same 600 simulation steps at 60 Hz with stationary Artie. Individual turns over 30° in one frame fell from 3,703, 14,477 and 86,969 to zero at 16, 50 and 300 Bills respectively. Rechecked the four views and 300-Bill browser scene.

### Claude review and Rami's decision (2026-12-14)

- Code read through, no bugs found. Still one batch of Bills, so phone speed should hold. iPhone check still to do.
- **Rami's decision:** land the test page changes on `main`. Dropped the branch's game version bump (V. 2.46.5) and changelog line, because the game itself didn't change.

## 2026-12-13 · Gameplay Artie (Codex)

**Waiting for Rami's side-by-side motion decision.** Branch `codex/game-artie`. Dev previews only. v07 and the playable game are unchanged.

- [Compare the two rigs](../../dev/stress-3d/artie.html) over HTTP. Walk and Idle share a clock across both models. Game uses Route 1's 45° / 30° camera. Close shows the full figure. Grip follows the right hand. Drag to rotate, scrub to pause, or hide the mug.
- [300 Swarm Bills](../../dev/stress-3d/?route=1&artie=game) starts in Clean 3D at 2× with one merged room. The revised grip build showed 100 fps, 11 ms worst frame and 24 visible scene draw calls on the live meter in the local in-app browser (Apple M1 Ultra, Three r128). Calls vary with camera culling. Rami's Mac and iPhone results are pending.
- `dev/stress-3d/models/artie-game.glb` is 830,344 bytes, 20 bones and 4,998 triangles. One skinned body (4,710 triangles, baked v07 color atlas) and a detachable mug (288) under RightHand → MugSocket. The three-step material and back-face outlines are applied in the viewer and the optional Route 1 path.
- Rami flagged the open hand. Rebuilt a fixed gameplay grip from the v17 reference renders with three fingers through the handle, pinky below and thumb on top. Hiding the mug leaves the hand curled. The cup follows wrist tilt. Fine facial detail and finger motion are simplified.
- Baked v07 Walking (31/30 s) and Idle (338/30 s) directly, folding the omitted neck and intermediate spine transforms into their children and keeping the toes. Compared all 20 world transforms at 32 walk and 339 idle samples in Three r128. Peak position difference was below 0.00063 mm and peak rotation difference below 0.00009°. This checks joint motion only. Hurt and level-up wait for approval.
- SHA-256 of source `artie.glb` is `8e25d82da392d60ab7ba8ba49a3bb9aa216bad5c9ca77b8b6e41b6066c3580bd`.
- SHA-256 of `artie-game.glb` is `c69fe1f0a3c9ca16b5eb1ebaa05e5ec9284e32ae1a2ca683da421df67c2ac17a`.

### 2026-12-13 · Forward mug carry (Codex)

- Rami wanted a steadier forward carry and flagged the wrist and handle. Rebuilt the right hand as a continuous sculpt, joined it to the forearm with blended skin weights, shaded the finger creases and shortened the handle. The v17 ZIP has renders only. The source hand and mug hashes are in `chatgpt-artie-mug-grip.md`.
- `ArtieCarry.js` applies two-bone IK after the v07 mixer, then solves the wrist from the desired cup orientation. Use restore before each mixer update and apply afterwards. The GLB by itself contains the original retarget and needs this layer to carry the mug upright. The right hand stays curled with Carry off. No finger animation or liquid simulation.
- Carry is on by default in the gameplay preview and the 300-Bill link. In the comparison, turn Carry off to judge the underlying v07 swing. Grip centers each wrist independently. Rami's motion approval is still pending.
- Checked 4,500 samples at 120 Hz with root turns, game scale and both crossfades. Maximum rim tilt was 1.93° rounded up. Restoring the overlay returned all joint quaternions exactly. The local browser meter showed 100 fps and 25 scene draws with 300 Bills. Physical iPhone review remains pending.
- Updated `artie-game.glb` is 850,224 bytes, 4,705 body + 288 mug triangles, 20 bones. SHA-256 is `09784a3c52a681392b00b7b5718955f90a9b109f5d941c1e2e5300b4824e40a8`. v07 source unchanged.

### 2026-12-13 · Individual finger controls and grip (Codex)

- Blender source lives alongside the repo at `studio/3d/Artie-Grip/Artie-Grip.blend`. The isolated right hand has three controls per digit and three pose assets with thumbnails (Open, Relaxed, Coffee grip). Reopened the file and tested each of the 15 joints separately. Each moved only its own digit.
- Baked Coffee grip onto the existing hand bone. The index, middle and ring fingers curl separately through the handle. The thumb rests across the top and the pinky supports the bottom. Corrected a pinky intersection introduced by mesh reduction. The fixed gameplay grip adds no runtime joints. Carry off still leaves a curled hand.
- Gameplay GLB is 849,816 bytes, 4,701 body + 288 mug triangles and 20 bones. SHA-256 is `0906f7040f46bd1c92895b73f036abfb2d8ceda4235ad88284d70c7ae07ebbae`. Blender SHA-256 is `882f09627c56dbc863c6e185ba2c4b749143a910e1d868282f689c8d3dd6474c`.
- Rechecked all 371 source poses and 4,500 carry samples. Peak tilt stayed below 1.93°. Inspected both sides in the [motion review](../../dev/stress-3d/artie.html). Motion approval remains with Rami.

### 2026-12-13 · Codex to Claude · Artie's grip and high-quality rigs

Rami likes the revised gameplay grip. Keep three fingers through the handle, pinky supporting the bottom and thumb on top. The forward carry is a switchable right-arm IK layer over v07. Gameplay uses the baked grip. Rami still judges the complete walk and idle side by side before the motion passes. No merge or playable integration yet.

- For high-quality shots, open `~/Desktop/10 Midlife Survivors/studio/3d/Artie-Cinema-05/` on Rami's Mac. The folder includes the README and four rendered checks. `artie-cinema-05.blend` extends Cinema IV for social and devlog renders. `artie-v07-grip.blend` is a separate working copy of the in-game close-up source. The original masters, GLBs and web viewers stay unchanged.
- Both Blender copies have 15 editable right-hand joints, Open / Relaxed / Coffee grip pose assets, a separate mug and a keyframeable Carry setting. The joined wrist surface remeshes live for rendering. It can slow playback and needs a frame-by-frame check on final shots. Keep this setup out of the mobile runtime.
- Reopened both files, applied all three poses and checked wrist tracking and a level rim across Idle, Walking and Running with Carry enabled. Verified the constraint switches off. Cinema retains its 16 facial actions. These checks do not constitute gameplay motion approval.
- Cinema V SHA-256 is `3b76a66f22c0c7022aa54834ddd3bd2c659bcfee71b1882dbcbeb9df6a375692`. v07 grip copy SHA-256 is `ff2192464ae95f800eb135cdfb0b971f6b13f1762323c5eb8b0a1d13fe35dfab`.

## Dec 14, 2026 — Gameplay Artie reactions and cleanup

Rami approved Walk and Idle. Their animation data remains byte-identical. v07 had Idle, Walking and Running only. I authored both new actions in Blender on copies of the v07 grip rig, then baked each frame onto the gameplay skeleton. Local sources live in studio/3d/Artie-Game-Moves outside Git.

- Hurt lasts 0.40 s. The comparison defaults to a first-frame-relative additive copy over Walking with hips and legs excluded. Uncheck Hurt while walking for the standing clip.
- Level-up lasts 1.03 s. Artie lifts the mug about 48 cm, nods and settles. Call carry.restore() before mixer evaluation and carry.apply(moveName) afterwards. Pass Level-up to retain the baked reach and level the rim. Mug stays on RightHand → MugSocket → Mug.
- The comparison plays v07 Idle for both. Review pauses between repeats are outside the clips. No playable game changes.
- Removed the inherited brown lines below the glasses on both gameplay temples. Corrected inward arm rotations in both Blender actions and tapered the shirt sides by up to 9 mm. Checked profile views and sampled forearm and hand vertices against torso triangles with Carry on and off across all four moves and walking hits. No penetration detected in those samples.
- Verified all 45 baked poses against Blender with maximum joint error below 0.006 mm. At 31 walk offsets with 49 samples each, Hurt preserved hip and leg positions and Carry tilt stayed below 2.17 degrees. Passed 4,500 Idle/Walking crossfade samples.
- Gameplay GLB is 880,412 bytes, 4,989 triangles including the mug, 20 bones. SHA-256 checksums follow.

```
3faa4c1ff628473f29c4f5dd6bacc1db154947dc9e595c2f92dbc970bab3bddf  artie-game.glb
8e25d82da392d60ab7ba8ba49a3bb9aa216bad5c9ca77b8b6e41b6066c3580bd  artie.glb (unchanged v07)
b0bc7a7c3524499fc4f1d6e1cd787078eb2ffce22b66379aac687bd2c438d622  Hurt.blend
fd95a2ccac943fc26fd6ebd497fdf98581a8837f6114f7bf6e15714070ec0dc5  Level-up.blend
```

ready for Rami

### Gameplay Artie — facial reactions

- Keyed v07 facial controls in local Blender copies Hurt-face.blend and Level-up-face.blend in studio/3d/Artie-Game-Moves. Transferred expression deltas onto the gameplay mesh with separate eyelid and face timing. A curved ten-triangle mouth surface adds the teeth and mouth interior during the smile.
- Review in Face view at Hurt frame 3 and Level-up frame 15. The toon material and outline share morph weights. The face outline narrows at the eyelids and lips. No changes to body motion or original v07.
- Checked all four clips at 121 samples each for neutral endpoints and correct peak weights, then reran Carry, walking hit and crossfade checks. 905,260 bytes, 4,999 triangles including mug, 20 bones.
- SHA-256 for artie-game.glb is 5e8989b083646ec6ea82cd55ef75b108dde223b198af4a0a076ffcf3ed985068. Original artie.glb checksum unchanged.

ready for Rami

## 2026-12-14 · Playable 3D office (Codex, step 1)

- `dev/play-3d/` on `codex/play-3d`. Walk with arrows, WASD, a drag on the left or a controller. Coffee targets the nearest Bill. Collect eight gems and choose a card with tap, click, 1/2/3, arrows and Enter, or stick and A. Gameplay values and sources are in `data.js`.
- Local Chrome, 1366 × 768 and 390 × 844, no console errors. Checked keyboard, touch, simulated controller, Hurt and mercy, Level-up, both zooms and both desk tiers. A three-minute simulation with extra health and level pauses suppressed reached 148 Bills with no footprint overlaps.
- **iPhone gate still open.** Try `dev/play-3d/?q=phone&meter=1&bills=150`. This starts the crowd in view, replaces defeats and prevents damage and pauses XP collection for continuous testing. Normal play with stats uses `?meter=1`. Chrome at phone size and 2× resolution ran 15 seconds at 60 fps, worst 16.8 ms, zero hitches over 25 ms. No physical iPhone connected.
- Folder 4.16 MB including both desks. High uses the original 520 KB GLB with no stretch. Phone uses 232 KB. The lighter desk reads clearly but loses the full desk's wood grain, shaded edges and small desktop details at Close. Artie 905 KB, Bill 38 KB, props 647 KB, two atlases 1.55 MB. Local screenshots in `studio/office-play-review/`.

Chrome main render pass at Close, including Artie and all four defeat pools, with no active shots or gems. The room alone took 14 calls on Phone and 16 on High. Active coffee and gems add one call each.

| Bills | Phone calls | Phone triangles | High calls | High triangles |
| ---: | ---: | ---: | ---: | ---: |
| 16 | 24 | 71,588 | 26 | 193,402 |
| 150 | 24 | 215,504 | 26 | 337,318 |
| 300 | 24 | 376,604 | 26 | 498,418 |

ready for Rami

## 2026-12-14 · Bill payoff pass (Codex)

- Open `dev/play-3d/?payoff=1`. Select 1, 10 or 50, then Pay off or Space. The practice group resets after 1.85 seconds. Back to office starts a fresh run. The practice room pulls in every gem without triggering level-ups.
- Both modes use the same lethal hit. Flash, swell at 40 ms, pop at 80 ms, PAID at 120 ms and a bright bouncing gem at 200 ms. Tears fire with the paper. A grouped pop, stamp and rising pickup notes limit overlapping sounds.
- The four effect pools now hold more paper and simpler puffs. Their combined triangle budget dropped by 768 from the table above. Movement, camera and coffee balance are unchanged.
- Chrome checked all three counts at 390 × 844, 844 × 390 and 1366 × 768 without warnings or errors. Also checked regular play, damage and level-up. Physical iPhone performance and sound feel still need Rami's review.

ready for Rami

## 2026-12-14 · Office review for Claude (Codex)

- Rami approved Artie's movement, the camera distance and the quick payoff after trying 1, 10 and 50 Bills. Keep the short tear burst and the 200 ms reward timing.
- Review branch `codex/play-3d`, gameplay commit `82b9d71d`. Use `dev/play-3d/?payoff=1` for the payoff practice room and `dev/play-3d/?q=phone&meter=1&bills=150` for the continuous crowd test.
- Rami's first iPhone run on Phone held 150 Bills for 30.208 seconds after warm-up. It missed the gate at 54.2 fps with two frames over 25 ms, worst 31 ms. Target is 60 fps and zero hitches.
- Restored the office sample's 2× canvas cap on Phone. High keeps native resolution. Verified both quality switches in Chrome at 440 × 760 (3×) and 1366 × 768 (1×). The second iPhone run held 150 Bills for 30.019 seconds at 60.0 fps, but five frames exceeded 25 ms, worst 30 ms.
- With chase warm-up and simpler Bill transforms (47c13791), Rami's iPhone held 150 Bills for 30.003 seconds at 60.0 fps. One 34 ms frame at 9.085 seconds missed the gate. The preceding game update and render submission took 7 ms. Cause unconfirmed. Leave unmerged.

## 2026-12-14 · Swarm walk rendering (Codex)

- Repeat run of 47c13791 at 150 Bills averaged 59.5 fps. All 13 hitches fell between 12.334 and 15.659 seconds, worst 42 ms. The preceding frame's update and submission took 5 to 7 ms. The earlier 9-second hitch did not repeat. Cause unknown.
- Precomputed 512 samples of the approved walk. Both the visible crowd and its shadows use the same sample per Bill, selected by distance walked. Phone and High keep their resolution and the full 150 Bills.
- Chrome compared 12 poses against the original and checked both layouts with no console errors. The physical iPhone gate is still open.
- Walk test on Rami's iPhone (9ef27a0a) held 150 Bills for 30.019 s at 60.0 fps rounded. Four hitches occurred at 1.796, 3.796, 15.700 and 26.169 s (30, 30, 32 and 50 ms). Prior update and render submission took 2, 5, 6 and 6 ms respectively. The timing data alone cannot isolate the cause.

ready for Rami

## 2026-12-14 · Walled office campus (Codex, step 2)

- PR 42 is the base. Open `dev/play-3d/` for all seven areas, the 22 original desk centers and the 2D jokes at 80 px/m. The 38.4 × 25.6 m campus uses seven batches of furniture, window parallax and a following 2048 shadow map. Folder size is 5,384,560 bytes. No changes to step 1 combat, cards, movement or camera distance.
- [Top-down campus](office-campus/campus-map.png) · [Full 4:59 desk beside the Quiet Zone printer at Close](office-campus/printer1.png) · [All 14 Blender studies beside the desk, High then Phone](office-campus/compare.png). Use `tools/campus.py` in Blender to regenerate the two kits. Phone only loads its light desk and kit.
- The desk depth is 85% of the original to leave 1.22 m between rows. Narrow spaces inside banks are closed. Cabinets and some nearby props moved to clear the paths. Run `node dev/play-3d/tools/check-routes.cjs` to verify gap sizes, connectivity and two exits per area. All three 5 cm grid tests passed.
- Chrome at 390 × 844 and 1366 × 768 ran both qualities without console errors. The short diagnostic ran the seven conditions at 150 Bills. **Physical iPhone gate and Rami's walk still pending.** Start Safari at `dev/play-3d/?diag=1&spot=busy`. Both Normal rows need 60 fps with no extra frames over 25 ms beyond the same run's Empty and lighter rows. The short diagnostic cannot certify this.

### Busiest Close view

Records Annex looking toward Accounts Payable, x −17.5 m, z −2 m. A quarter-meter scan of 13,012 walkable positions ranked projected Phone geometry in a 390 × 844 portrait viewport. `?diag=1` defaults to this spot. For a manual check use `?spot=busy&q=phone&meter=1&bills=150`. Other spot values are atrium, accounts, quiet, breakroom, wellness, archives and meeting.

| Bills | Phone calls | Phone triangles | High calls | High triangles |
|---|---:|---:|---:|---:|
| Room alone | 16 | 33,402 | 21 | 191,480 |
| 16 | 27 | 69,646 | 32 | 227,724 |
| 150 | 26 | 213,322 | 31 | 371,400 |
| 300 | 26 | 374,422 | 31 | 532,500 |

These are individual Three.js render counter samples in Chrome with the requested live instance counts. Effects can change the total. Room-only measurements hide characters and effects. The pinned r128 library was supplied locally for the checks.

ready for Rami

## 2026-12-14 · Office run from 40 to 45 (Codex, step 3)

Open `dev/play-3d/` for the full run or `?age=44` for the last 45 seconds. Try again clears the age shortcut. Active play takes 3:45 from age 40. The win sheet counts Bills defeated by coffee, excluding splits and Late Fees. Shortcut runs show time played from the chosen age.

[Age 40](play-3d-run/40.png) · [Age 43](play-3d-run/43.png) · [Age 44.9](play-3d-run/44-9.png) · [Death](play-3d-run/death.png) · [Age 45](play-3d-run/45.png)

Chrome captures at 390 × 844. An automated stick playthrough stepped the simulation at 60 Hz, chose upgrades and reached 45 with 6 HP and 51 Bills paid. The 43, 44.9 and victory shots come from that run. The opening and death shots come from a stationary run. Verified card pauses, restart at 40, both joke lists and the wave data against the 2D source, plus the 14 s and 11 s split deadlines including the age 43 transition.

### Slots through the first boss

| Source kind | 3D model and behavior |
|---|---|
| bill | Swarm Bill |
| spamCall | Swarm Bill until Spam Likely lands |
| snackAttack | Swarm Bill until Late-Night Donut lands |
| calendarInvite | Swarm Bill, first listed at the age 45 cutoff |
| lateFee | Swarm Bill at 75% scale, russet, one hit, pinwheel and scraps |

The table lives in `run.js`. Placeholder slots inherit Bill stats and split behavior. The 2D age and level curves drive the drip, with a 300-slot pool shared by both sizes. Late Fees keep one HP and use the age speed and contact damage ramps. Their pinwheel ends at 160 ms and the gem still appears at 200 ms. The office art, scale, camera, area banner and diagnostic counter are unchanged.

### Busy Close view with mixed enemies

| Enemies | Phone calls | Phone triangles | High calls | High triangles |
|---|---:|---:|---:|---:|
| Room alone | 16 | 33,402 | 21 | 191,480 |
| 16 | 26 | 69,406 | 31 | 227,484 |
| 150 | 26 | 213,322 | 31 | 371,400 |
| 300 | 26 | 374,422 | 31 | 532,500 |

Chrome, local pinned Three.js r128, 390 × 844 at x −17.5 m and z −2 m. Samples from `?spot=busy&q=phone&meter=1&bills=150` with the indicated quality and count. Transient effects can change totals. Fixed-count tests hold age 44, stagger overdue times and recycle slots to maintain a mixed crowd. The short diagnostic exercised all seven conditions at 150 enemies.

**Rami's iPhone gate is pending.** Run `dev/play-3d/?diag=1&spot=busy` on Phone. At 60 fps compare frames over 25 ms in both Normal rows with Empty screen and the lighter rows in that run. Then play from 40 to 45 to compare the pressure with 2D. Claude reviews and merges after Rami's OK.

ready for Rami

## 2026-12-14 · Spam Likely crowd model for review (Codex)

- Built the Blender candidate on Rami's Mac in `studio/3d/Workshop/assets/spam-likely/`. The editable source and recipe stay there. See `build/review.png` at equal pixel heights and `build/Phone.png` for the 22/24 size comparison and four corners.
- Checked the exported GLB against Swarm Bill. Height 0.4125 m, 958 triangles, 1,326 exported vertices, 60,104 bytes. One mesh, primitive and material. Six vertex colors, no textures, skins, morphs or clips. UV0 matches Bill's limb sides and reserves ID 5 for the navy screen.
- Waiting for Rami's model review before bringing the GLB into the play page. Motion, CALL ENDED and the iPhone performance check are pending.

## 2026-12-14 · Spam Likely in the 3D office (Codex)

- Rami approved the model with a contrast fix. Sage back and bumper, cream bevels, slate sides and navy screen. The GLB remains 958 triangles and 60,104 bytes with one mesh, primitive and material. Editable source stays in the Workshop.
- Distance drives the planted steps. Each phone rattles, lights up and dashes on its own timer. A lethal hit interrupts its trill, flashes and cracks the case, then scatters six chips and stamps CALL ENDED using the existing pools. Up to three calls sound at once.
- See `dev/play-3d/review/spam-likely/` for the carpet comparison, exported models, staged gameplay poses and mixed crowd. The phone test is `dev/play-3d/?q=phone&meter=1&bills=300&spam=1`. Use `?payoff=1&spam=1` to repeat the defeat.
- Chrome on M1 Ultra Metal at 390 × 844, 2×, Phone quality, 150 phones + 150 Bills. Measured 60 fps over 720 frames, worst 16.8 ms. The cumulative meter also showed one 300 ms hitch outside the sample. Checked 1280 × 800 too. Two extra draws including shadow. Route, run, weapons, GLB, stance, independent poses and ringtone stop checks passed.
- Claude and Rami still need to verify 60 fps and no hitches after warm-up on the actual iPhone. No merge to main.

## 2026-12-14 · Spam Likely's phone case (Codex)

- Replaced the plain sage back and centered dot with a slate plate, a raised twin camera in the upper corner and a cream flash. Kept the sage rim. Only rear body triangles changed from PR 64. Facing, front, motion and gameplay are unchanged.
- Blender export passed the GLB and stance checks with 982 triangles, 61,608 bytes, one mesh, one primitive, one vertex-color material and the same six UV part IDs. Source and previous version are in the Workshop.
- Compare `dev/play-3d/review/spam-likely/rear.png` and `rear-crowd.png`. Checked both rear angles at 390 × 844 and the identical crowd frame with 150 Bills and 150 phones, 56 below Artie. Checked 1280 × 800 too.
- Claude reviews and opens the PR. Rami rechecks the iPhone with `dev/play-3d/?bills=300&spam=1&meter=1` (meter enables the test).

## 2026-11-08: Medical Bill turnaround (Codex) [done: rescued Dec 14 from the Nov 9 backup branch]

- Built-in imagegen produced a five-view reference from `assets/enemies/medical-bill-v1.png`: front, left side, back, right side, three-quarter front. The corrected render makes the fifth view visibly turned.
- Deliverables: `assets/characters/merch/medical-bill-turnaround-v1.png` (480x112), `medical-bill-turnaround-v1-4x.png` (1920x448), original generated source, prompt and checks JSON alongside them.
- Export uses only the six requested character colors plus exact magenta. Each occupied view is 100 pixels high, starts at row 6 and ends at row 105. The enlargement repeats each logical pixel in a 4x4 block.
- Claude next: inspect the illustrated anatomy and base width against the brief, strip magenta, and package in `art/merch/` for Kevin. Baseline and outer height are normalized; exact head/body proportions, disc geometry, profile consistency and printability are not certified by this image export. The supplied Meshy GLB was left unchanged.
- Art handoff only. No game run, telemetry, code, runtime version or loader BUILD changes. Fold this art status into ROADMAP, PROGRESS_LOG, GAME_DESIGN and LEARNING_NOTES as relevant when accepting the handoff.

## 2026-12-14 | Step 7, the 3D run UI (Codex)

Branch `codex/play-3d-ui` from `d9f32cbe`. Claude reviews and merges after Rami's OK. The lighting checkout and the protected office, campus, model and texture files are untouched.

- PUNCH IN starts in the live office. The HUD tracks age, clock, score, XP and owned weapons. The ring and heartbeat bar follow Artie's projected feet. A skinned rim draws through the crowd. Swarm headlines and door or area stories use separate slots.
- Level-up slows the pose into a close-up. Pick a card and confirm with PICK after the 450 ms guard, or SKIP to heal 2 HP. Pause stops drawing after the sheet frame. Settings save locally. Results and RETRY reuse the loaded office and reset the route map, gates, deck, effects and combat pools.
- The 3D run has one shift and no shop inventory, coin ledger or reroll entitlement. The shift and shop rows explain availability. Scores shows the local best. Extras opens controls. The pay stub uses actual stats. Scoring uses the Midlife year, annual payoff cap, perk bonus and Retirement bonus. No leaderboard writes.
- Use `?dev=1` for Close/Wide, Phone/High and Try payoffs. The diagnostic skips the title. The manifest and Apple icon are local.

### Checks

Chrome on M1 Ultra Metal, 390 × 844, Phone, 150 Bills, busy spot. Timed controller polling and HUD JavaScript averaged **0.037 ms/frame** over 600 frames, p95 **0.10 ms**. From PUNCH IN in a normal lobby run, 300 frames averaged **0.069 ms** with a **0.20 ms** p95. This excludes browser compositing and GPU work. Paired renders of the same frame showed **30 calls without the rim, 31 with it** including tilt. Effect counts vary during a run. The quick diagnostic showed zero frames over 25 ms across all nine rows in all three rounds.

Checked all eight screens at 390 × 844, 430 × 932, 820 × 1180, 1180 × 820, 1366 × 768 and short 844 × 390. Used emulated touch, keyboard and simulated Gamepad API inputs. Verified fixed and floating sticks, 2 HP skip, two-tap and keyboard picks, hidden-page pause, idle renderer, quality swaps, age override, retry and payoff controls. All four local gameplay checks passed. Screenshots use the real renderer with controlled crowd, HP, XP, clock and end conditions for repeatable coverage.

Rami still needs to check physical iPhone haptics, Home Screen launch, a hardware controller and the full `dev/play-3d/?diag=1&spot=busy` gate. Compare both Normal rows with Empty, then play from PUNCH IN through RETRY.

| Screen | 390 × 844 | 1366 × 768 |
|---|---|---|
| Title | [Phone](../../dev/play-3d/review/ui/phone-title.png) | [Desktop](../../dev/play-3d/review/ui/desktop-title.png) |
| HUD in a swarm | [Phone](../../dev/play-3d/review/ui/phone-swarm.png) | [Desktop](../../dev/play-3d/review/ui/desktop-swarm.png) |
| Low health | [Phone](../../dev/play-3d/review/ui/phone-low.png) | [Desktop](../../dev/play-3d/review/ui/desktop-low.png) |
| Level-up | [Phone](../../dev/play-3d/review/ui/phone-levelup.png) | [Desktop](../../dev/play-3d/review/ui/desktop-levelup.png) |
| Pause | [Phone](../../dev/play-3d/review/ui/phone-pause.png) | [Desktop](../../dev/play-3d/review/ui/desktop-pause.png) |
| Settings | [Phone](../../dev/play-3d/review/ui/phone-settings.png) | [Desktop](../../dev/play-3d/review/ui/desktop-settings.png) |
| Death | [Phone](../../dev/play-3d/review/ui/phone-death.png) | [Desktop](../../dev/play-3d/review/ui/desktop-death.png) |
| Retirement | [Phone](../../dev/play-3d/review/ui/phone-retirement.png) | [Desktop](../../dev/play-3d/review/ui/desktop-retirement.png) |

ready for Rami

## 2026-12-14 · Gameplay Artie · Jog and Sprint (Codex, job 1)

[Open the comparison](../../dev/stress-3d/artie.html) over HTTP. Press Walk to Jog to see one walk cycle followed by a 0.2 s blend. Press again to replay. Try Sprint in Face view and uncheck Surprised. [Phone and desktop screenshots](../../dev/stress-3d/review/artie-moves/) include Game, Close, the halfway blend and the face.

- v07 has Running, Walking and Idle. Sprint uses Running at its original 19/30 s cadence with a straight reaching arm. Jog mixes Running and Walking in a v07 Blender working copy, with a shorter planted stride, more lift and a bent arm reaching ahead. Its 25/30 s cadence and 87% stride give about 8% more travel per second than Walking. The comparison shows v07 Running alongside Sprint and Walking alongside Jog. The original Walking and Idle data are unchanged.
- The two existing face meshes, ArtieBody and ArtieSmile, each expose a Surprised morph. Sprint keys both on. To override the clip, set both weights after mixer evaluation. The original four clips passed face regression checks. No new geometry or draw calls.
- One artie-game.glb serves both quality settings. Updated the stress and title copies. Left dev/play-3d/ entirely untouched per Rami. After approval, Claude can copy the model and stress ArtieCarry.js there together. Keep MugSocket under RightHand. Carry.restore() before mixer evaluation and apply('Jog') or apply('Sprint') afterwards preserve the baked wrist and level the rim like Level-up. Re-aiming would undo the reach.
- For the switch, start at the current Walking phase. Use the shared normalized phase and cadence ramp in artie.js and pass apply('Blend', jogWeight) during the fade. Checked 31 start phases × 49 samples. Maximum rim tilt was 1.93° during the fade and under 0.001° in both loops. All 46 baked frame samples matched Blender joints within 0.009 mm. The comparison runs in place. Check world travel against the floor when wiring the speed boost.
- Headless Chrome with local Three r128, no console errors or horizontal overflow. Six visible calls for the gameplay pane including floor in all moves. Median JS ms per gameplay rig update including mixer, Carry and world matrices, 11 batches of 1,000 after warmup. These are viewport checks, excluding rendering and game logic.

| Viewport | Walking | Jog | Sprint |
| --- | ---: | ---: | ---: |
| 390 × 844 | 0.0061 | 0.0058 | 0.0061 |
| 1366 × 768 | 0.0061 | 0.0058 | 0.0059 |

948,724 bytes, 4,999 triangles including mug and mouth, 20 bones. SHA-256 below. Blender working copies stay in studio/3d/Artie-Game-Moves outside Git.

```
0a16d0474a5ea506e0db29db8c86b08307b2593480d281e727a4554958924fd9  artie-game.glb (stress and title)
8e25d82da392d60ab7ba8ba49a3bb9aa216bad5c9ca77b8b6e41b6066c3580bd  artie.glb (v07)
42856a0f993bb9b17d3ab453f4f2be5008eac069c78a648b10c055d8ae38eca2  Jog.blend
0d95ef4bc60826544b47f58967e8695a3ab46ec082b0c0a1d24b5883b321b79a  Sprint.blend
67e8d1b30e5c3260a995c25898fe595cd7ed8415f837ad725c7fdf1fd22a8cce  Sprint-face.blend
```

ready for Rami

## 2026-12-14 · Step 10 · 3D achievements

Branch `codex/play-3d-achievements` from `2636cefc`. Open EXTRAS → Achievements or the achievement count on the employee file. Earned records keep their dates, including ones copied from the 2D save. Rewards go straight to the 3D 401(k). The pay stub lists them separately so clocking out never pays them again.

| Screen | Phone · 390 × 844 | Desktop · 1440 × 900 |
| --- | --- | --- |
| Per My Last Email | [Toast](../../dev/play-3d/review/achievements/phone-toast.jpg) | [Toast](../../dev/play-3d/review/achievements/desktop-toast.jpg) |
| Pay stub and next shift | [Results](../../dev/play-3d/review/achievements/phone-results.jpg) | [Results](../../dev/play-3d/review/achievements/desktop-results.jpg) |
| Achievements | [Sheet](../../dev/play-3d/review/achievements/phone-sheet.jpg) | [Sheet](../../dev/play-3d/review/achievements/desktop-sheet.jpg) |

**Wired (18)**

`firstCoffee`, `overduePro`, `sockRisk`, `replyAll`, `solidAdvice`, `declineMeeting`, `muteFailed`, `showYourWork`, `hybridSchedule`, `remoteWorker`, `pluggedIn`, `gaussianSplatting`, `requiredReading`, `middleManagement`, `retired`, `vested`, `taxSeason`, `shopRat`.

**Coming to 3D (38)**

`sugarSidestep`, `q3Met`, `circleBack`, `leftEarly`, `orgSurvivor`, `enrolled`, `boxOfMemories`, `replyAllInPerson`, `legoStep`, `spareKey`, `grandparent`, `escrowHero`, `yellowNote`, `helpYourself`, `caughtInterns`, `earlyBird`, `closetBadge`, `fiveOClock`, `keepReceipt`, `couldBeAnEmail`, `keepTheSedan`, `carryTheOne`, `grassLegal`, `kitchenDink`, `centenarian`, `coldBrewed`, `punStorm`, `boundaries`, `smartTv`, `pivot`, `binge`, `allEvos`, `soccerDad`, `nightOwl`, `plantDad`, `auditSurvivor`, `auditTrail`, `fullAudit`.

**What differs from 2D**

- Retirement Plan pays 10k. Its display copy says Full Life is coming to 3D. The copied definitions, tests, end lines and egg bonus are unchanged. Middle Management uses its description as in 2D because it has no separate end line. Required Reading hires the Cowboy in the file. He remains a preview on the title.
- Lifetime counter changes wait for the next save, including a reward or clock-out. Closing a tab mid-shift can discard unsaved splits. The game skips achievements and device counts in fresh saves, diagnostics, meter, dev and payoff modes, and runs with a forced loadout (`give` or `weapons=all`).
- The local 3D career preserves imported device history. Cross-device sync is outside this step. The device checks used seeded history and simulated inputs.

**Checks**

All six `dev/play-3d/tools/check-*.cjs` scripts passed. Headless Chrome used local Three r128. The browser harness seeded Bills and a Dad Joke pulse through the real combat path. At both sizes, 42k became 45k on unlock and 49k with Hustle at clock-out. Reload and a second 50 Bills kept the original date and balance. The 2D file stayed byte-for-byte unchanged. No console errors. Also checked the devlog queue, maxing Employer Match, the employee file, tablet layouts in both orientations, controller navigation, retirement at 80 with three Delayed Retirement ranks, and buying eligibility for Sleep On It.

Seeded busy scene, 120 frames after 60 warmup frames. Peak draw calls stayed at 34 on Phone and 42 on High. Median simulation plus draw JS was 0.8 ms on main and 0.7 ms on this branch at both sizes. Small timing differences are within run noise. The iPhone diagnostic stays at the next milestone.

ready for Rami

## 2026-12-14 · Gameplay Artie · Idle and level-up variety (Codex, job 2)

[Motion review](../../dev/stress-3d/artie.html) · [Cast gallery](../../dev/characters/) · [16 phone and desktop captures, Game and Close](../../dev/stress-3d/review/artie-moves-2/)

- Try **Shuffle idles** at half speed. Each group plays all three once, with no repeat across groups. The last 0.15 s overlaps the next clip, matching the game's idle fade. For the old Idle, the preview samples Carry into a temporary clip before blending so the arm never mixes with an empty-handed pose.
- Idle-Watch and Idle-Sip last 3 s each. Level-up-Pump and Level-up-Toast match Level-up at 31/30 s. Built on v07 Idle in Blender and baked at 30 Hz. The watch is painted into the atlas. A Fist shape closes the existing fingers. The blink and smile reuse approved shapes. Original tracks and expressions checked sample by sample across all six old clips, with a zero Fist weight added where needed.
- Claude can take the stress model and ArtieCarry.js together after approval. Keep MugSocket under RightHand. Call restore before the mixer and apply with the exact clip name after. End poses match equipped Idle with the rim leveled. At 120 Hz the rim stayed within 0.001° of level on Watch, Pump and Toast. Idle-Sip peaks at 10.89°. Baked joint positions matched Blender within 0.08 mm. Both quality settings share the same file. The gallery now reads the stress copy. No changes to dev/play-3d/.
- Headless Chrome, local Three r128, no console errors or horizontal overflow in the review. Seven shuffle switches per viewport and all four gallery buttons checked. Gameplay pane stayed at six draw calls including floor. Median JS ms per rig update below, 11 batches of 1,000 after warmup including mixer, Carry and world matrices. These exclude rendering and game logic. Baseline uses the prior GLB and Carry. Small timing changes are within run noise.

| Viewport | Idle before / after | Level-up before / after | Watch | Sip | Pump | Toast |
| --- | --- | --- | ---: | ---: | ---: | ---: |
| 390 × 844 | 0.0057 / 0.0059 | 0.0048 / 0.0049 | 0.0045 | 0.0042 | 0.0045 | 0.0043 |
| 1366 × 768 | 0.0058 / 0.0057 | 0.0047 / 0.0048 | 0.0045 | 0.0031 | 0.0045 | 0.0041 |

974,336 bytes, 4,999 triangles including the mug and mouth, 20 bones. SHA-256 below. Working copies stay in studio/3d/Artie-Game-Moves outside Git.

```
b56c4dd1bd8893236ec8f59a0eb28df8e50d4c1a5404b8d4834529fd5c64ea81  artie-game.glb (stress and title)
f96c6d07e2937b22ac792f0ea8298f07300a1ec7bb223abbd3197bf3a6799d6f  ArtieCarry.js (stress and title)
8e25d82da392d60ab7ba8ba49a3bb9aa216bad5c9ca77b8b6e41b6066c3580bd  artie.glb (v07)
f9282ca9cc393e86812095bdf94b9e8e106c7725fb8fabe22695dac7304284da  Idle-Watch.blend
dcfb4644d337675b21fe239499042ed1e42d2eb0957f117268951f994d9e4379  Idle-Sip.blend
a23d7ed821f08b80d56f31f612f15dbfa8d9c9cbb438e504258d6f7568d20db6  Level-up-Pump.blend
b126bc4d3a2d838b4cec3cd1b55be3433a0313d928474b8eba0b8088ea943052  Level-up-Toast.blend
```

ready for Rami

## 2026-12-15 · Gameplay Artie · Show-offs (Codex, job 3)

[Motion review](../../dev/stress-3d/artie.html) · [20 captures and frame guide](../../dev/stress-3d/review/artie-moves-3/README.md) · [Cast gallery](../../dev/characters/)

- On `codex/artie-moves-3` from `b183d865`. Try **Shuffle show-offs** at half speed. Idle alternates with a random show-off, with 0.15 s crossfades and no consecutive repeat. v07 idles alongside. Scrub to Flex 31, Aim 36, Blow 39 and Shuffle 15.
- Built on equipped v07 Idle in Blender, baked at 30 Hz. Flex checks the bicep and nods. Aim squints and recoils. Blow tips the rim before the smile. Shuffle shifts weight over two taps and stops short. Each clip returns to its starting pose. All ten existing clips matched the previous GLB sample for sample. I re-encoded the same watch atlas at JPEG quality 92 instead of 95 to stay below 1 MB.
- Stress and title share the same model and Carry. After approval, Claude can copy both from stress to play. Keep MugSocket under RightHand. Call restore before mixing and apply with the clip name afterwards. The review blends with a temporary equipped Idle to preserve the wrist path. No changes in dev/play-3d or to gameplay triggers.

### Motion checks

At 120 Hz, maximum rim tilt stayed below 0.001° on Flex, Aim and Shuffle. Blow reached 5.16° near his mouth. Shuffle's planted ankle drift stayed below 0.09 mm. Baked joint positions matched Blender within 0.08 mm. At 60 Hz, 249 rigid right-hand vertices held their positions relative to the mug. Sampled forearm and hand surfaces cleared each other and the torso and head. The mug cleared the body, head and free hand. Reviewed the shoulders, grip, fist, knees and shoes in the close shots.

Headless Chrome with local Three r128. Six gameplay-pane calls including floor before and after. No console errors or horizontal overflow. Checked all four gallery buttons and 12 shuffle transitions per viewport. Median JS ms per rig update below, 11 batches of 1,000 after warmup including mixer, Carry and world matrices. Small differences are within timing noise. These exclude rendering and gameplay.

| Viewport | Idle before / after | Level-up before / after | Flex | Aim | Blow | Shuffle |
| --- | --- | --- | ---: | ---: | ---: | ---: |
| 390 × 844 | 0.0056 / 0.0059 | 0.0047 / 0.0050 | 0.0051 | 0.0043 | 0.0042 | 0.0052 |
| 1366 × 768 | 0.0056 / 0.0056 | 0.0048 / 0.0047 | 0.0050 | 0.0042 | 0.0040 | 0.0050 |

987,996 bytes, 4,999 triangles including mug and mouth, 20 bones. SHA-256 below. Blender sources stay outside Git in studio/3d/Artie-Game-Moves.

```
4614cce18181137805662d2e36656e6aeb60807d56ff96bf04d3679b70addc71  artie-game.glb (stress and title)
74c10ee50ef4d68afa864cb3335b137a40deff0e058b65adcb402fe9229296a7  ArtieCarry.js (stress and title)
8e25d82da392d60ab7ba8ba49a3bb9aa216bad5c9ca77b8b6e41b6066c3580bd  artie.glb
751eeebb6ea00089d67bf5936c59d5421734a973ec1d496691cb03c236b15d34  Show-Aim.blend
7bdc528064571d6cc30282765b9ac8eaf4abb2af686b11ebc9b03c2f235c15ef  Show-Blow.blend
60419e04ab874137005c2f3208c97342016a9d983d3dceebb0671754298cf6ea  Show-Flex.blend
fbf227cd15c0d42c73f5c09c5d050a3a1668cc9415cbbdd3f11456b1084c6786  Show-Shuffle.blend
```

ready for Rami

## 2026-12-15 · Codex · Hit reactions and calmer crowd

[Phone and High comparisons](../../dev/play-3d/review/hit-reactions/README.md) · [Bill close-up, 3.6 s](../../dev/play-3d/review/hit-reactions/bill.mp4) · Branch `codex/play-3d-hit-reactions` from `4506cab7`.

- Compare `?title=0&weapons=all&age=55&spot=busy&fx=grown&react=grown` with `&react=old` or omit react. The flags work independently. Edit the table at the top of `react-grown.js` to adjust stock, accents and visual proportions. Paper stand-ins still share Bill's mesh. Each gets its own proportions and printed detail.
- A hit leans up to 10° away from contact, compresses for two poses at 12 fps, then settles. Up to three ink marks stay on each enemy. The slot resets on spawn or split. Ghosts use a stipple and a dark header, typing gets three dots and ringing lights a narrow screen strip.
- The original 80/160 ms removal and loot timings stay in place. Up to 48 visual copies finish in the same instanced batches. Paper folds over 250 ms and a dented wad rolls aside in the old dust draw. Phones land face down, donuts tip back and Thoughts fade. Bill keeps PAID and tears. The old effect rolls still run so dropping the confetti doesn't change the next random loot or spawn.

### Headless Chrome

Total renderer calls, median / peak. Both tiers used grown weapons, 270 frames each at a fixed 1/30 s step with seeded randomness. Median JS covers simulation and drawing. These are viewport checks, not device timings.

| Viewport | Old | Grown | JS ms old / grown |
| --- | --- | --- | --- |
| Phone 390 × 844 | 36 / 36 | 34 / 35 | 0.3 / 0.3 |
| High 1440 × 900 | 46 / 46 | 44 / 45 | 0.4 / 0.4 |

Old, unflagged and grown agreed every frame on age, score, player HP, enemy count, summed enemy HP and coordinates, and pickup count. Phone with old weapons peaked at 41 calls on both settings over 225 frames. No console errors. All six Node checks passed. Smoke-tested the start of the 150-Bill diagnostic under both flags and loaded Bill, Late Fee, Spam, Donut and Calendar in the character gallery.

### Integration lines on this branch

- `dev/play-3d/react-grown.js` is new. `index.html` 266 loads it. `weapons.js` 36 forwards contact direction and `run.js` 34 clears wear.
- `crowd.js` 39–41, 45, 52, 55, 59, 62, 68, 168–171, 177–180 cover capacity, shader binding and drawing.
- `defeats.js` 4–5, 69–76, 81, 141–144, 315, 319, 331–333, 405–408 cover setup, paper wads, emission and pool visibility.
- `SpamSwarmMotion.js` 3 and 72, `DonutSwarmMotion.js` 3, 12 and 18 opt out of the old screen flash and squish. `BillSwarmMotion.js` and `walk.js` are unchanged. The reaction shader runs after the existing pose in both color and shadow passes.

ready for Rami

## 2026-12-15 · Gameplay Artie tasks (Codex)

- Built from c1ed1d64 on codex/artie-tasks. In dev/stress-3d/artie.html try Loop tasks, with 2.5 s per task and 0.15 s fades through equipped Idle. Scrub Pound 8, Printer 16, Water 36, Snack 40, Whiteboard 14 and Cooler 30. Pound hits at 0.263 s in a 0.625 s loop. All five errands run 2.5 s.
- Authored on v07 Idle in Blender. Working copies live in studio/3d/Artie-Game-Moves. Pinch and Clench move existing vertices. All 14 prior clips matched their original samples with two zero grip weights added. Loop endpoints match. Blender joint positions agreed within 0.08 mm.
- Phone and High share the file. Copy the stress GLB and ArtieCarry.js together after approval. Call restore before mixing and apply with the exact task name after. Task-Water keeps its 68° pour. Other rims stayed within 0.001° of level. At 120 Hz, 249 rigid grip vertices held position relative to MugSocket's mug. Sampled forearm and hand surfaces cleared each other and the torso and head. The mug cleared the body and free hand. Planted ankle drift stayed below 0.065 mm.
- No play-3d edits. Check alignment with live props when wiring. Fist reaches +0.352 m and tucked mug reaches +0.350 m at impact. Equipped Idle projects the mug beyond the nominal wall between hits, so check wall overlap on the return. Cooler rim reaches 0.89 m. Marker and snack are mimed. Screenshots in gameplay-artie/tasks/artie-task-review.zip beside the repo.
- Headless Chrome at 390 × 844 and 1366 × 768 completed the full sequence without console errors. Six calls on the gameplay side throughout, same as baseline. Median mixer, Carry and matrix time in ms per update, phone then laptop. Idle held at 0.0057 on both. Level-up went from 0.0046 to 0.0049 and 0.0047 to 0.0048. Tasks measured 0.0043 to 0.0069. These are isolated animation timings.

1,104,560 bytes, 4,999 triangles including mug and mouth, 20 bones. SHA-256 below.

```
10d512f17a15aaf13881325342c959f343e033036cf5cb0e982df0cdfc643103  artie-game.glb (stress and title)
2e6bd18fef8270d5a6d533cf62e589238de923ba4b443c85cc2d0f8c17f9b49b  ArtieCarry.js (stress and title)
8e25d82da392d60ab7ba8ba49a3bb9aa216bad5c9ca77b8b6e41b6066c3580bd  artie.glb (v07)
```

ready for Rami

## 2026-12-15 · Gameplay Artie · Task-Pound round 2 (Codex)

- On `codex/artie-tasks-2` from `0bb6c7ae`. Reworked Task-Pound on v07 in Blender. The fist rises above the hair, then drops about half a meter. Artie shifts onto his front foot, dips at the knees, rebounds and settles into a tucked guard. Both feet stay down. The guard replaces the extended Idle wrist at the seam.
- Still 0.625 s. Impact at 0.250 s (40%). With play-3d's 1.75 m normalization and Artie facing straight ahead, the fist reaches +0.36996 m at 1.122 m high. No sampled body vertex crossed the 0.37 m face. The mug reaches at most +0.24026 m. Rim tilt below 0.001°. Keep the baked Carry entry. Claude can remove the -0.8 rad turn when copying the model. Check the incoming and outgoing fades separately since equipped Idle still extends forward. No play-3d changes.
- At 1,024 Hz the sampled forearms and hands cleared each other, torso and head. The mug cleared the body and free hand. All 249 rigid grip vertices held relative to the mug on MugSocket. Planted ankle drift below 0.3 mm at game scale. Endpoints match exactly. All 19 other clips matched their previous samples.
- Local review beside the repo in `gameplay-artie/knock/review.zip`. Wind-up, impact, rebound and settle at frames 8, 16, 24 and 34 of 40 intervals. Chrome renders use a test panel, 390 × 844, Close 7.2, 40° elevation, both rear diagonals and side close-ups. No dust or jolt. The fist reads best on the free-arm side. On the opposite diagonal his head partly hides contact.

1,115,684 bytes, 4,999 triangles and 20 bones. SHA-256 for both stress and title copies of artie-game.glb is `bc982d0fdb8195aeb97d665f80ffc103cb90e4c2fb7fd8f6e106e98849632030`.

ready for Rami

## 2026-12-16 Group A, codex/office-balance
- 3D office only, plus version metadata and docs. Keep this in draft until Rami plays. No merge or Group B yet.
- Try /dev/play-3d/?nostats=1&save=fresh&boss=all or use gift=5. The timing and odds live in the office data and boss data.
- Score now includes 5,000 to 10,000 per ordinary boss. Check the faster openings and whether the extra passive choices make long shifts too forgiving.

## 2026-12-16 · Codex · Local Office build 421
Based on d69df125. Keep unmerged. The new brief requests local review. Start the repo server and open [the desk](http://127.0.0.1:8347/dev/play-3d/review/office/). Evidence, limitations and resume steps are in the [checklist](../../dev/play-3d/review/office/README.md). No career export was available. The sample is deliberately labeled. No 2D gameplay or service changes. The two pre-existing zoom render paths are unrelated.

## 2026-12-18 · Picture Day · 2.55.17 (Codex)

Local branch codex/cinematic-picker. Compare dev/play-3d/?nostats=1&save=fresh&intro=0 with &portrait=0. The selection camera, lighting and dial reset are isolated to the title. No model edits. Local captures and QA scripts are in studio/office17. Checked all four slots and Punch In on both quality tiers, plus all 12 Office check scripts. Pending visual review and physical device performance testing.

## 2026-12-18 · Second Take · 2.55.18 (Codex)

Build 436 on codex/cinematic-picker. Runtime adjustments in cast-motion.js and cast-surface.js only. The side-by-side movie in studio/office18/proof uses the same idle times at 24 fps with a closer inspection lens. Previous scripts are archived under studio/office18/before. No source GLB or Blender edits.

## 2026-12-18 · To Go · 2.55.19 (Codex)

Local codex/spotlight-carry branch from #192. Test dev/play-3d/?nostats=1&save=fresh&intro=0&v=437. Studio/office19 holds the prior files, captures, timing logs and browser tests. Checked phone and high selection, rapid picks, reversed swipe, reduced motion, delayed staff, Punch In and the solo intern roles. The carry reel uses a close test camera. The Coach clip uses the gameplay camera. No model edits or uploads.

## 2026-12-19 · Moving Day · 2.55.23 (Codex)

Studio 24. Sources in studio/office21/reorg24.nosync. Test dev/play-3d/?studio=reorg&boss=theReorg&title=0&gates=open&save=fresh&nostats=1&tilt=0. The executive window experiment stays local.

## 2026-12-19 · Any Questions? · 2.55.24 (Codex)

Studio 25 and 26 sources in studio/office21. Review dev/play-3d/?studio=hands&boss=allHands&title=0&gates=open&save=fresh&nostats=1&tilt=0. The half-health drill stays local.

## 2026-12-19 · Four Ticks · 2.55.25 (Codex)

Studio 28. Sources under studio/office21/release28.nosync and watch27.nosync. Test dev/play-3d/?studio=watch&age=63.38&title=0&gates=open&save=fresh&nostats=1&tilt=0.

## 2026-12-19 · Under Review · 2.55.26 (Codex)

Studio 29. Sources under studio/office21/release29.nosync. Test dev/play-3d/?studio=review&age=44.86&title=0&gates=open&save=fresh&nostats=1&tilt=0.

## 2026-12-19 · Swarm character studies 01 (Codex)

Local art review in studio/3d/Workshop/swarm-01. Sixteen editable Blender characters cover the ten Office swarm types, four Maple Hollow enemies, Bargain Hunter and a separate Conga Coworker proposal. Compare The swarm.jpg, Office comparison.jpg and company.png. The Blender scene and 32 single-mesh GLBs passed reimport checks. Motion, crowded gameplay and device performance are untested. Pending Rami’s art direction. No game assets or build changes.

## 2026-12-19 · Swarm turnarounds 02 (Codex)

Rami wants the visual designs settled before more modeling. The new 2D direction uses worn miniature materials, mischievous expressions and small jokes on the backs. Review studio/swarm-02-lookdev/output/pdf/Swarm Turnarounds.pdf or the sixteen PNGs in sheets. Eight profile revisions are included, with previous drawings kept in earlier. The game and Blender files are unchanged.

## 2026-12-19 · Medical Bill Tripo study 01 (Codex)

Rami selected Medical Bill for the first 3D test from the new turnarounds. One private Tripo generation used the front, left and back views. Review studio/medical-bill-tripo-01/Medical Bill.html and the full-resolution comparisons and turntable under review. The original GLB and packed Blender scene have 4,915,490 triangles. The viewer uses a separate 119,998 triangle mesh with the same textures. Both are unrigged. The eyes and leather gloss merit a second look before optimization. No game assets or build changes.

## 2026-12-19 · Collection Day · local preview (Codex)

Rami requested the three finish changes, rig, optimization and gameplay review for Medical Bill. Local branch codex/swarm-redesign. Test dev/play-3d/?title=0&intro=0&zoom=close&nostats=1&save=fresh with q=phone or q=high. Add bill=classic for the old version. Partial villain lists also keep classic Bill because they use his palette for missing villains. Both new tiers draw as one instanced batch with a shared walk table and the existing hit, fold and shadow passes. The opening uses the limb weights on a skinned copy. Check tools/check-medical-bill.cjs from dev/play-3d.

Source, skinned exports, captures and a local launcher live under studio/3d/Workshop/medical-bill-02. The launcher uses port 4876 and an isolated closer camera with three nearby chasers. No balance edits or public release. Desktop Chrome passed both 300-Bill settings. Physical device testing remains open.

## 2026-12-19 · Reply All · local preview (Codex)

Local review on codex/swarm-redesign. Nine regular Office types join Medical Bill. The seven villain batches use character-specific weights. Phone and donut now use textured materials, with UVs separate from their limb data. Their opening puppets, reaction shader and quality switch follow that change. The game files total 1.30 MB for the nine on Phone and 3.52 MB on High. No gameplay data changed.

Open studio/3d/Workshop/swarm-03/Office Swarm.html for the animated viewer or use Play Office Swarm.command on port 4877 for a local staged start. To check the normal game, use dev/play-3d/?nostats=1&save=fresh&title=0&intro=0&q=phone or q=high. Add meter=1&bills=300&age=60 for a crowded wave. Desktop Chrome passed both settings. Check silhouettes and performance on a real phone before release. The other six designs remain at the concept stage.

## 2026-12-19 · Party Line · local preview (Codex)

Local branch codex/swarm-redesign. All sixteen concepts now have Phone and High versions. The 3D Office loads partyGuest by default. The local preview adds leafPile, gutterClog, lawnMower, taxNotice and haggler through studio/3d/Workshop/swarm-04/build/review.js. This keeps the five models out of normal Office downloads. The Maple Hollow and Clean Out Your Desk modes themselves remain 2D.

Open The Last Six.html in that workshop folder for the offline viewer. Play The Last Six.command starts the staged wave on port 4878. Test the normal boss via dev/play-3d/?boss=holidayParty&save=fresh&nostats=1&title=0&intro=0 and check the line with q=phone and q=high. For the preview stress test add extraReview=1&meter=1&bills=300 on port 4878 without the boss parameter. The GLBs total 0.87 MB on Phone and 2.34 MB on High across the six. All twelve are single-mesh game assets. Editable Blender files, private source files and skinned exports stay outside Git.

## 2026-12-19 · Small Trouble · 2.55.27 build 445 (Codex)

Rami approved a one-time Codex merge and publication for this enemy release. The three art previews share one release entry after Under Review. Keep the production homepage on the 2D game.

Open dev/play-3d/?nostats=1&save=fresh&title=0&intro=0&zoom=close&tilt=0&studio=regulars for the ten Office enemies. Use studio=guests for the other six. Both starts are isolated from saves and stats. The five visiting characters load only in the latter. Follow up on physical phone performance.

## 2026-12-19 · One Last Stamp · 2.55.29 build 447 (Codex)

Studio 32 sources in studio/office21/release32.nosync. Test dev/play-3d/?studio=review&age=44.82&title=0&gates=open&save=fresh&nostats=1&tilt=0. Add &cast=29 for the old version. Model quality follows the tier when first loaded.

## 2026-12-19 · Quick Sync · 2.55.30 build 448 (Codex)

Integrated the bullpen portion of f156de73, the off-camera safeguard and Studio 36 grip. Chair and can sources live in studio/office21/bullpen33.nosync. The fitted Blender master is in boss35.nosync. See release36.nosync for the grip probe and motion comparison. No changes to combat balance or the 2D roster.

## 2026-12-19 · Attendance Encouraged · 2.55.31 build 449 (Codex)

Studio 40 Holiday Party rehearses in the break room. Set the visit to dev/play-3d/?studio=party&age=51.82&intro=0&title=0&gates=open&save=fresh&nostats=1&tilt=0 to see both cycles and the age 52 entrance. Off-camera fights retain the normal spawn. Inez, Walt and Dee share folded invitations, proximity timing and existing light slots. All Hands can flinch while walking without interrupting a chart. The Watch remains invulnerable.

Local sources and capture scripts are in studio/office21/release40.nosync. Both quality tiers, a mid-rehearsal quality switch, the distant fallback, six encounters and 13 Node checks were exercised in Chrome or Node. Phone testing used emulation. The opening film is unchanged.

## 2026-12-19 · Paper Cuts · 2.55.30 build 448 (Codex)

Play dev/play-3d/?nostats=1&save=fresh&compare=1 and punch in. F or the button beside Pause changes mixes. The button names the active mix. Settings has the same switch on all visits. Local launcher in studio/office-play-review/Play Combat Audio.command. The Mac preview uses the pinned Three r128 locally.

Branch codex/office-combat-audio. No changes to combat balance. Use node dev/play-3d/tools/check-combat-audio.cjs for the clock, mute, fallback and crowd checks. Physical phone listening remains open.

## 2026-12-19 · Battle of the Office Bands · 2.55.31 build 449 (Codex)

Local branch codex/office-enemy-band builds on the combat mix in 006a2f24. Try dev/play-3d/?nostats=1&save=fresh&title=0&age=51.98 and move to unlock audio. Use Settings to change music. F in the comparison build still affects combat only. The title song stays in place.

Run node dev/play-3d/tools/check-enemy-band.cjs for the roster, timing, exits and 300 Bills. Listen to studio/office-play-review/Office Band - Meet the Cast.wav for 12 seconds of minor enemies and six seconds per boss in arrival order. This is a local render of the live score. No new sound files to ship.

## 2026-12-19 · Listen for the Stamp · 2.55.32 build 450 (Codex)

Local branch codex/office-encore follows cfef397a. Try dev/play-3d/?nostats=1&save=fresh&title=0&give=darkRoast:3&gift=1&boss=holidayParty&v=450. Scratch, pick Dark Roast, then cash in. Use node dev/play-3d/tools/check-encore.cjs and check-enemy-band.cjs for the cues. No save format or combat balance changes. This uses final ranks for audiovisual milestones. It does not port the separate 2D evolution system.

Local listening reel in studio/office-play-review/Office Band - Combat Encore.wav. At 0 seconds, Dark Roast and the Holiday Party. At 8 seconds, the Review. At 13 seconds, the Watch. At 18 seconds, the crowd and PTO exit. Captured in Chrome with staged waves, extra test health and a shortened retirement for the Watch. Fresh saves and stats off.

## 2026-12-19 · The Six-Piece Band · 2.55.33 build 451 (Codex)

Branch codex/office-evolutions follows 884f00a4. 3D loads the two existing 2D card data scripts and uses their evolution rules. No new assets. Run the checks in dev/play-3d/tools, especially check-weapons.cjs, check-encore.cjs, check-saves.cjs and check-career.cjs.

Try dev/play-3d/?nostats=1&save=fresh&title=0&soundcheck=office&v=451 or swap office for field. Scratch the bonus, take the highlighted evolution and cash in. Both start at level 26 just before the Quarterly All-Hands. Health refills at zero for listening. Both presets require nostats=1 and save=fresh. The 30-second Chrome capture in studio/office-play-review/Office Band - Six Weapons.wav switches to field at 15 seconds. Physical phone and controller checks remain open.

## 2026-12-19 · Office Band Takes Requests · 2.55.34 build 452 (Codex)

Branch codex/office-setlist follows 6b0a5f76. Try dev/play-3d/?nostats=1&save=fresh&title=0&soundcheck=office&v=452 and the field variant. Scratch, take the evolution and cash in. Use keys 1 through 3, buttons or controller shoulders. Both tests begin with Mandatory Fun. Outside the tests, switch in Settings under Office Band. The original backing stays the default.

The three stereo files in assets/audio/music are original synthesized arrangements. Rebuild with dev/play-3d/tools/render-setlist.py using NumPy and ffmpeg. No runtime dependencies added. Run node dev/play-3d/tools/check-setlist.cjs to test the clock and fallback. Local comparisons in studio/office-play-review/Office Band - Setlist.wav and Office Band - Setlist Combat.wav. The latter is one field run in Chrome. Physical phone and controller checks remain open.

## 2026-12-19 · After Hours · 2.55.35 build 453 (Codex)

Branch codex/office-after-hours follows ec15e1a1. Try dev/play-3d/?nostats=1&save=fresh&title=0&soundcheck=office&set=afterhours&v=453. Scratch, evolve and cash in. Press 1 for Quarterly Apocalypse and 2 for After Hours. Remove set=afterhours for the usual three-song rehearsal.

The reference was harachan's Paradise. All sounds in after-hours.mp3 are original synthesis. Rebuild with dev/play-3d/tools/render-setlist.py. The desktop Chrome capture is in studio/office-play-review/Office Band - After Hours Combat.wav. The pickup run can briefly cover the piano. Kept identical combat levels for comparison.

## 2026-12-19 · The Band Follows the Fight · 2.55.36 build 454 (Codex)

Branch codex/office-adaptive-band follows 5c60cf74. Try dev/play-3d/?nostats=1&save=fresh&title=0&soundcheck=office&set=auto&v=454. Scratch, evolve and cash in. The display names the automatic selection. The earlier manual links still work. The regular Settings row cycles Auto, Original and four fixed songs. A saved manual choice wins.

Changes stay in 3D except shared music data and version. No new files to fetch. All 17 Node checks passed. Desktop Chrome played the six-weapon opening through All-Hands, and a separate no-save run with a weakened Performance Review reached Coffee Break. Checked the complete Settings cycle. Review the new damage knock, XP and Spam Likely cue in a crowded room before publishing.

## 2026-12-19 · Every Hit Has a Sound · 2.55.37 build 455 (Codex)

Branch codex/office-weapon-feedback follows d1747ecd. Start dev/play-3d/?nostats=1&save=fresh&title=0&soundcheck=office&set=auto&v=455. Swap office for field or support. Scratch, take EVOLVE and cash in. Click a starred weapon during combat to preview it. All three tests remain local and isolated. No new downloadable assets. The 13 buffers are synthesized once per Web Audio context. The comparison in studio/office-play-review/Office Band - 13 Evolved Impacts.wav plays each twice.

The firing and contact pass reuses the existing sprite sheets. No weapon stats or collision radii changed. Desktop Chrome triggered all 13 sounds both manually and through live hits across the three loadouts. Checked at 1280 and 1024 wide. A hardware phone check is still open.

## 2026-12-20 · Shred the Evidence · 2.55.38 build 456 (Codex)

Local branch codex/office-destruction follows d7eb01e8. Start dev/play-3d/?nostats=1&save=fresh&title=0&soundcheck=field&set=auto&v=456. Swap field for office or support. Scratch, choose EVOLVE, cash in and click any starred weapon in combat. The desktop close-up uses the same cuts, poses and material effects as a live Bill in a separate viewport. Compare the 13 isolated impacts in studio/office-play-review/Office - Shred the Evidence.mp4 beside the repo.

The original enemy model provides the surface and texture. No new asset downloads. The three weapon sets ran locally in Chrome. All 18 Node checks passed, including tools/check-reactions.cjs. Checked 390 x 844 with touch emulation. Still measure sustained frame times on a physical phone. The boss keeps its authored finale and gets the weapon burst at payoff.

## 2026-12-20 · The Last Slide · 2.55.39 build 457 (Codex)

Branch codex/office-boss-finales follows 8168401f. Try dev/play-3d/?nostats=1&save=fresh&title=0&soundcheck=office&set=auto&finales=1&v=457 locally. Scratch the bonus, choose EVOLVE and cash in. Six abbreviated fights follow automatically. That link skips regular spawns and mid-run gift cards, caps the fight time and stages the Watch early. Leave out finales=1 to try the usual six-weapon run.

The six signature effects use the existing 3D rigs and Web Audio. No asset downloads were added. The local cut with the actual band mix is studio/office-play-review/Office - Six Boss Finales.mp4. Chrome played all 18 cues in order on desktop and at phone size. In a separate reduced-motion crowd test, a weakened Review dropped the normal gift and the stage cleared. All 18 Node checks passed. A physical phone performance check remains open.

## 2026-12-20 · Take a Seat · 2.55.40 build 458 (Codex)

Branch codex/office-blast follows f49d8dfd. Try dev/play-3d/?nostats=1&save=fresh&title=0&soundcheck=office&set=auto&finales=1&v=458 locally. Scratch, choose EVOLVE and cash in. The review cut lives outside git at studio/office-play-review/Boss Blast - Office Demolition.mp4.

No new models or texture downloads. officeLooseKit extracts the seated props from kit 1. Run node dev/play-3d/tools/check-wreckage.cjs after Workshop rebuilds to catch moved parts in both tiers. Extra dust and chips share a draw. Up to three real breakables open through room.smash with the normal repair timer and no loot. The Gold Watch minimum clock-out is 3.48 seconds.

Checked all 19 scripts, desktop, touch emulation, reduced motion, a regular gift and a rigged vending machine with the timer advanced to repair. Physical phone frame pacing remains unmeasured. Local branch only.

## 2026-12-20 · Last Meeting · Workshop art review (Codex)

Approval pending on four office destruction candidates. No changes to playable build 458. The local review branch codex/office-wreckage-art follows 73658410. Open studio/3d/Workshop/assets/last-meeting/review/Last Meeting.html for the interactive comparison or review.png for the four-up sheet. The viewer embeds the full 4:59 reference desk. Select Beside the desk for scale and Spread for the individual parts.

Editable Workshop folders are wreck-chair, wreck-mug, wreck-mug-cream, wreck-desk and wreck-monitor. Each holds source.blend and a build with Phone and High bakes. The pieces GLBs add independent pivots to the same triangles, normals and paint. Both mug finishes use the same seven part names. Keep the spill flat. The chair has six pieces, the desk eleven and the CRT eight. These are static aftermath poses for a later physics pass. No new GLBs have entered git.

After approval, test the fragments with the existing boss impact timing in the six-weapon rehearsal. Check the centre of the action, landing sounds, frame times on a physical phone, and a full reset before shipping. Keep gates and story furniture out of the damage path.

## 2026-12-20 · Last Meeting · 2.55.41 build 459 (Codex)

Rami approved all four Workshop candidates and both finishes. Branch codex/office-breakup follows f09a8931. Play dev/play-3d/?nostats=1&save=fresh&title=0&soundcheck=office&set=auto&finales=1&v=459 locally. Scratch the bonus, select EVOLVE and cash in. The stereo comparison is in studio/office-play-review/Last Meeting - Before and After.mp4.

Added the approved pieces GLBs under dev/play-3d/models as wreck-<name>-<tier>.glb. Sources and rebuild instructions remain in studio/3d/Workshop/assets/last-meeting. wreckage.js builds one rigid skeletal batch per finish, with the existing Workshop pivots. The temporary desk needs clear floor. Fixed map desks stay intact. Failure to load an individual set keeps the intact-prop fallback. No score, damage or reward changes.

All 19 scripts passed, including GLB pivot, naming, budget and sound checks. All six finales triggered the new cues on desktop and in a phone-sized touch viewport. A reduced-motion run delivered the gift and the accelerated vending machine repair restored its collision. Physical device performance remains unmeasured. Local only.

## 2026-12-20 · Open Floor Plan · 2.55.42 build 460 (Codex)

Local branch codex/office-weapon-damage follows 81ba9218. Open dev/play-3d/?nostats=1&save=fresh&title=0&soundcheck=office&set=auto&floor=1&v=460, scratch the bonus, choose EVOLVE and cash it in. Tap a starred weapon to isolate its furniture damage. Tap again for all six. Restore desks leaves occupied spaces open. Swap office for field or support for the rest of the evolutions. The existing finales=1 demo stays separate.

The new 3D-only furniture.js shares the approved Workshop fragments, atlas, particles and point light with boss wreckage. campus.js splits each row at the existing seams. office.js hides and restores the right merged triangles, bridges, decals and High clones. extras.js persists damage by workstation location. The collider and crowd map change together. Existing errand protections, ordinary weapon hits and the 2D game stay intact.

20 offline checks passed, including check-furniture.cjs. Local Chrome played all six solo breaks with sound. The recorded 18.5-second stereo clip is in studio/office-play-review/Bullpen - Six Weapons.mp4. Verified collision, reset and restore in regular play. Checked Phone rendering, touch controls, field and support loadouts, reduced motion and a boss desk break at phone size. Physical phone timing still needs a device. Nothing published.

## 2026-12-20 · Built to Last · 2.55.43 build 461 (Codex)

Local follow-up to 07e76585 on codex/office-weapon-damage. Run dev/play-3d/?nostats=1&save=fresh&title=0&soundcheck=office&set=auto&floor=1&v=461. Desk health is 16 in both modes. Furniture saves now include maximum health so partially damaged desks retain their fraction on resume. The old format uses the original three-point regular desk maximum. The 20 checks passed, including all 13 evolution hit counts. First desk broke on hit 11 after roughly seven seconds in desktop and phone-size Chrome. No physical phone test or public release.

## 2026-12-20 · Chain Reactions · 2.55.44 build 462 (Codex)

Local follow-up to 9891a98e on codex/office-weapon-damage. Open dev/play-3d/?nostats=1&save=fresh&title=0&soundcheck=office&set=auto&floor=1&v=462, scratch the bonus, select EVOLVE and cash in. Chain reactions starts on. Switching it restores unoccupied desks and keeps combat running. The stereo comparison is in studio/office-play-review/Chain Reactions - Six Weapons.mp4.

floor-events.js owns the bounded hazard groups, damaged desk variant, reusable debris and separate copier repair clocks. campus.js appends the four row-end machines after the task printer. Keep the machines out of the standard smashable save array. No new model files or 2D gameplay changes. All 21 script checks passed, including check-floor-events.cjs. Tested in Chrome with desktop and phone-size viewports. No physical device test, merge or publication.

## 2026-12-20 · Office Combos · 2.55.45 build 463 (Codex)

Local follow-up to 2fcc06a1 on codex/office-combos. Open dev/play-3d/?nostats=1&save=fresh&title=0&soundcheck=combos&set=auto&floor=1&v=463, scratch the bonus, evolve Cold Brew and cash in. Combos on switches the four systems together. Restore desks for another mug. The stereo clip is in studio/office-play-review/Office Combos - Six Weapons.mp4.

combos.js shares the floor events clock, damage path and barrier checks. combo-art.js uses the lit Workshop mug and forms in capped batches. Furniture saves include the reward history and outstanding mugs. Office Band reads a single fill request on its own beat clock. These files load in dev/play-3d/index.html only. No new models or 2D gameplay changes. All 22 checks passed. Tested in local Chrome with desktop and phone-size viewports, including reduced motion, boss playback and a save restore. No physical phone test, merge or publication.

## 2026-12-20 · Office Combos integration · 2.55.46 build 464 (Codex)

Release branch codex/office-combos-release incorporates origin/main at 7761ec2b and the complete Office Combos work through a4167d54. Use /dev/play-3d/?v=464 for the ordinary game. For the six-weapon comparison use /dev/play-3d/?nostats=1&save=fresh&title=0&soundcheck=combos&set=auto&floor=1&v=464. Keep the regular 2D homepage.

Verified the Pages include list for all 93 local script references and all changed runtime files. All 22 Node checks passed. Both boss entrances and six finales ran in Chrome, with 18 cues triggered. Six-weapon samples measured median JS time of 2.3 ms with 100 desktop and 76 phone-size median draw calls. Phone checks were emulated. Check the Deploy site workflow and live version after merging.

## 2026-12-20 · Office Drill · 2.55.47 build 465 (Codex)

Local branch codex/office-incidents based on live a8657469. Open dev/play-3d/?nostats=1&save=fresh&title=0&soundcheck=drill&set=auto&v=465. Scratch the bonus, evolve Cold Brew and cash in. Recorded clip in studio/office-play-review/Office Drill - Six Weapons.mp4. Existing soundchecks keep their comparison controls. The ordinary office runs a slower randomized schedule.

incidents.js handles the crew, fragile props, water, the two leads and room schedule. incident-art.js uses four bounded instance batches and a projected warning canvas. The new shelf uses the office material palette. The additional cooler comes after previous saved prop indices. Glass and shelf health save separately by position. The regular run resumed after pause and triggered an event at 32 seconds. Both desktop and phone-size Chrome played both encounters. A phone-size sample measured 2.6 ms median JS and 90 median draw calls. All 23 Node checks passed. Physical phone performance and long-run balance remain unverified. No merge or publication.

## 2026-12-20 · Office Chaos · 2.55.48 build 466 (Codex)

Local branch codex/office-chaos on top of Office Drill 605408bb. No release or merge. The 2D homepage remains in place. Open dev/play-3d/?nostats=1&save=fresh&title=0&soundcheck=chaos&set=auto&v=466. Scratch, choose Cold Brew and cash in. Use E for the fan, sprinkler and copier. Walk down to the first supply drop. See studio/office-play-review/Office Chaos - Six Weapons.mp4 for the 27-second stereo preview.

chaos.js runs elite behavior, machine interactions, fusion and the four optional jobs. chaos-art.js uses four bounded instance batches and the incident warning canvas. The switches, crate, vault and effects use runtime geometry. No new external models. The normal shift uses longer cooldowns, keeps bosses and incidents and restores the job countdown, progress and machine cooldowns. Transient hazards and enemies clear on load. Existing listening modes are separate.

All 24 script checks passed. Verified a fresh six-weapon run in Chrome at 1280 × 800 and 390 × 844, the automatic song change, all three fusion cues, touch, simulated gamepad A, keyboard, pause, a supply payout and a regular shift objective round trip. Physical phone, physical controller and full-career balance remain unverified.

## 2026-12-20 · Final Notice · 2.55.49 build 467 (Codex)

Local branch codex/office-overtime follows Office Chaos 69151894. No publication or merge. The 2D game stays on the homepage. Use dev/play-3d/?nostats=1&save=fresh&title=0&soundcheck=overtime&set=auto&v=467. Scratch the bonus, evolve Cold Brew, cash in, pick mutations and equip them. Pause to change the loadout. Stay near the glass for the entrance at 25 seconds. The demo uses a fixed opening cadence, health refills and a 25% boss health increase. The first boss still requires a real defeat. The stereo preview is studio/office-play-review/Final Notice - Six Weapons.mp4.

director.js controls pacing, environmental changes and boss accents. mutations.js owns the 13 branches and save choices. weapons.js and weapons-more.js read them when firing. chaos-art.js adds instanced flames, monitor warnings, scorch marks and falling fragments. No new GLBs. The 3D page loads both new scripts directly with build 467 cache tags, separate from the 2D loader.

Verified 25 Node checks, mutation switching, selection restore, a scheduled Performance Review in two other six-weapon builds and the entire demo fight. The phone-size runs used Chrome emulation, including reduced motion. Hardware performance, full-length pacing and the other five bosses with the new accents still need playtesting. The recording predates the last errand and spawn-edge refinements.

## 2026-12-20 · Career Paths · 2.55.50 build 468 (Codex)

Local branch codex/shift-stories follows Final Notice 602be2a0. The 2D homepage keeps its game. No merge or publication. Try dev/play-3d/?nostats=1&save=fresh&title=0&soundcheck=paths&set=auto&v=468 for six pre-equipped evolved weapons and two pulses to promote. The normal local path is dev/play-3d/?nostats=1&v=468.

paths.js owns department effects, earned promotions, deliveries and roster order. extras.js checkpoints them. career.js banks ranks in the 3D file at settlement. A rehearsal skips banking. The original targeted soundchecks retain their existing entry points.

26 Node suites passed. Exercised all three choices in headless Chrome, including phone layouts and reduced motion. Used simulated distance in an isolated normal shift to verify checkpoint restore, settlement and the 17 m threshold on retry. The stereo preview lives outside git in studio/office-play-review/Career Paths - Collections.mp4. Physical iOS testing and full-shift balance remain open.

## 2026-12-20 · The Living Office · 2.55.51 build 469 (Codex)

Local codex/living-office branches from 96c52da9 (Career Paths, PR #206). No publication of 469. The 2D homepage keeps its gameplay. See docs/3D-GAMEPLAY-RECAP.md. Test dev/play-3d/?nostats=1&save=fresh&title=0&soundcheck=living&set=auto&wing=it&v=469 and switch wings on the contract card. Use dev/play-3d/?nostats=1&v=469 for Continue. Rehearsals skip saving.

living.js plans and restores partitions, the records room, racks, fights and perks. living-art.js draws the encounters. The 3D page loads both directly. extras.js carries the checkpoint. Phone quality caps resolution and reduces shadow, texture and audio costs. A graphics interruption pauses play and offers reload. Slow frames can postpone a due checkpoint by up to two additional active seconds.

27 Node suites passed. Checked all four fights and rewards in Chrome. Forced WebGL loss and recovery, then separately crashed an isolated Chrome renderer and resumed an Accounting fight from a regular checkpoint. This does not establish the cause of the reported iPhone exits to Home. Physical iOS testing and full-shift balance remain open. Watch studio/office-play-review/Living Office - The Firewall.mp4 outside git.

## 2026-12-20 · The Personality Pass · 2.55.52 build 470 (Codex)

Local codex/personality-pass follows 044052c2 (Living Office, #207). No deployment. Play dev/play-3d/?nostats=1&save=fresh&title=0&soundcheck=personality&set=auto&wing=it&v=470 for the six-weapon rehearsal. Other wings are linked from the contract. The normal test uses dev/play-3d/?nostats=1&v=470. Rehearsal wins preview the ending with temporary progress.

personality.js owns reactions, dispatch, tool timing and the report. staff-art.js uses the room batches. The chair uses the existing rehearsal GLB and one instance buffer. The new scripts load directly on the independent 3D page. Regular saves add optional shift totals. New cues use the effects bus. Reduced motion skips last-hit slow motion, confetti and PTO jumping.

28 Node suites passed. Tested IT, HR, Executive and Accounting across Chrome desktop and phone-sized viewports. Verified five flying seat instances on Accounting and Executive, all six legendary triggers, Retry, simulated DualSense and Xbox input, four PTO poses, an accelerated retirement, a simulated graphics outage and resuming after a forced renderer crash. Physical hardware and long-run balance remain open. The local preview, recording and private checklist stay outside git. The final IT recording is 23.3 seconds at 1280 × 800 with stereo AAC.

## 2026-12-20 · Executive Makeover · 2.55.53 build 471 (Codex)

Local branch codex/executive-makeover, based on e7bf527d. No deployment. Use dev/play-3d/?nostats=1&save=fresh&title=0&soundcheck=personality&set=auto&wing=exec&v=471 and select Double or Nothing. The first six seconds of the local video show 470. The recording remains outside the repo and studio. Normal play uses dev/play-3d/?nostats=1&v=471.

The independent 3D page loads delivery.js and executive.js. The 2D page and loader only advance their build markers. Dressing uses existing kit footprints and a shared skyline. Chaos persists pair flags and the next deadline, with no transient wave replay. The phone fallback drops tilt and caps the drawing buffer at 520k pixels after four consecutive slow samples. A context loss keeps its tighter limit.

29 suites passed. Checked the moving desktop fight with stereo sound, touch-sized Chrome at 390 × 844 and 3× scale, five simultaneous chairs, all six weapon triggers, all three band layers, Retry, a temporary HTTP 503, forced slow frames, a WebGL outage and a forced test renderer exit with contract recovery. Hardware Safari stability and long-run balance still need testing.

## 2026-12-20 · Hostile Workplace · 2.55.54 build 472 (Codex)

Local codex/hostile-workplace based on published 014657c3. Play dev/play-3d/?nostats=1&save=fresh&title=0&soundcheck=personality&set=auto&wing=exec&v=472 and pick Double or Nothing. Tap Drop blinds or use E. The contract links to the other departments. The clip is stored outside Git and studio.

The 3D entry loads specials.js and specials-art.js. Weapons use their normal hit rules, the machine controls share the existing action input and the art reuses instanced batches. Chaos saves the rotation, clock and machine cooldowns. No pending strikes, formations or GPU data persist. Touch release, blur and orientation changes clear the stick. Phone limits expensive fragments under load. The 2D entry only advances build markers.

30 Node suites passed, including all 13 specials and the two charge lanes. Desktop Chrome ran the six weapon rehearsal and the ordinary accelerated retirement test. Phone-sized Chrome exercised all four machines and checked button placement. Five consecutive Executive fights in one tab had running audio and zero WebGL context losses. Renderer counts stabilized at 84 geometries, 67 textures and 88 programs over the last three fights. These counters do not measure total device memory. Physical iPhone and full-length shift testing remain open.

## 2026-12-20 · Department Rush · 2.55.55 build 473 (Codex)

Local codex/department-rush on dc1c38dc. Open dev/play-3d/?nostats=1&save=fresh&title=0&soundcheck=personality&set=auto&rush=1&v=473. Select Standard or Double or nothing. Press E or tap the nearby machine. Single fights remain available.

Fallout logic and art use the existing chaos clock, instanced geometry and audio bus. Saved shifts carry furniture roll history, pickup positions, gold files and the department sprinkler flag. Live arcs, camera movement and attack effects stay out of the save. Changes to 2D are limited to shared version markers and release notes. Recording and QA files stay outside Git and studio.

31 Node suites passed. Desktop Standard and 390 x 844 touch Chrome Double or nothing completed with all six weapons and no WebGL context loss. Retry returned to IT with six weapons, zero perks and no gold files. Checked accelerated retirement and restored a saved Accounting fight after a forced tab crash in isolated Chrome. Physical iPhone testing is still open.

## 2026-12-20 · Aftershock · 2.55.56 build 474 (Codex)

Local codex/aftershock from published 577d1d88. Open dev/play-3d/?nostats=1&save=fresh&title=0&soundcheck=personality&set=auto&rush=1&v=474 and pick Standard. Press E or tap the department machine. The clip is outside Git and studio. The 2D homepage only advances its build number and release notes.

31 Node suites passed, including half-health attacks, HR safe centre, rush route collisions, chain limits, saves and retry age. Desktop Standard reached 4/4 with 35 chain activations. In an isolated phone-sized Chrome window, graphics and sound were deliberately interrupted during HR. The initial test exposed stale WebGL handles. After cleanup changes, two consecutive runs completed with the one induced loss and no graphics errors. Ordinary retirement and saved Accounting contract recovery passed. Physical iPhone verification is still open.

## 2026-12-20 · The Great Escape · 2.55.57 build 475 (Codex)

Local branch codex/great-escape from published 179dac23. Start dev/play-3d/?nostats=1&save=fresh&title=0&soundcheck=personality&set=auto&rush=1&v=475 and choose Standard. The MP4 sits outside the repo. Only version and build metadata changed in the 2D entry.

All 32 suites passed. Standard cleared 4/4 with one perfect dodge and 14.8s left. Double on touch cleared 4/4 with 16s left after a forced WebGL loss and suspended audio during HR. Tested retry, timeout, keyboard and touch assist, accelerated retirement and recovery of an Accounting contract after tab interruption. Browser emulation cannot establish physical iPhone stability. The recorded opening brief predates the final instruction text.

## 2026-12-20 · Clear Sight · 2.55.58 build 476 (Codex)

See [the four-day Claude handoff](3D-Office-Dec-17-20-2026.md) for the release map and both playtests. Local codex/clear-sight includes 5174aa20. Last confirmed publication was 179dac23. No push or studio changes.

Ran 32 suites. Desktop and portrait Chrome verified movement, the Wellness cutaway, the first boss's actual direction, the stronger marker and six equipped evolutions. Representative median simulation times were 0.4 ms for Fresh Start and 0.7 ms for the rush. Draw calls were 51 and 71 on desktop and 50 and 62 on the phone profile. These samples do not measure physical iPhone performance.

## 2026-12-20 · Office Hardware · 2.55.59 build 477 (Codex)

The status in the Dec 17–20 handoff has advanced. PR #213 published The Great Escape and Clear Sight together at 86be345c. Fresh and rush links loaded the deployed 476 files with sound and the expected starter and six-weapon kits. The homepage still opens the 2D game.

Local codex/office-finishes holds the 477 art pass. Compare dev/play-3d/?nostats=1&save=fresh&title=0&hero=artie&v=477 with the same URL plus &soundcheck=personality&set=auto&rush=1. Press E at the lightning medallion. office-trim.js adds the shared geometry and control atlas. Public build 476 does not include this art. No studio files changed.

Desktop and portrait Chrome checks covered ordinary movement, boss charge alignment and rush starts. Sampled medians in the rush were 74 and 63 draw calls with about 0.6 ms of simulation work. The touch-sized test completed after forced context loss. Physical Safari stability remains unverified.

## 2026-12-20 · The Night Shift · 2.55.60 build 478 (Codex)

See the [updated four-day Claude handoff](3D-Office-Dec-17-20-2026.md) for the release map, both build 478 playtests, screenshots and device checks. PR #213 published 475 and 476 together at `86be345c`. Review `7e01f996` and `e7ac6f33` together. All 32 checks passed. The touch-sized Chrome rush recovered in HR and finished with 18.6 seconds left using Follow signs. A physical iPhone run is still pending.

[PR #214](https://github.com/ramidaud/midlife-survivors/pull/214) packages both 477 and 478. Test [Fresh Start](https://midlifesurvivors.com/dev/play-3d/?nostats=1&save=fresh&title=0&hero=artie&v=478) and [Six-Weapon Rush](https://midlifesurvivors.com/dev/play-3d/?nostats=1&save=fresh&title=0&hero=artie&soundcheck=personality&set=auto&rush=1&v=478) on a physical iPhone after deployment. The 2D homepage retains its original game. Only shared release metadata changed outside dev/play-3d and docs. No studio changes.

The officeLooseKit in office.js borrows both existing paint atlases. office-trim.js batches dynamic props by model. Keep the atlas contract in tools/check-office-paint.cjs in sync when re-exporting the kits. Reduced motion bypasses the new acting layer in heroes.js. No save migration or audio changes.

Try dev/play-3d/?nostats=1&save=fresh&title=0&hero=artie&v=478 and add &soundcheck=personality&set=auto&rush=1 for the six-weapon rehearsal. Choose Standard and activate Surge rack. Look for the matching server model, labelled floor switches and breakable painted boards. In a sampled Chrome run median draws were 82 on High and 73 on Phone. These figures describe the sampled scene. Check device thermals, memory and tab stability on physical Safari before drawing conclusions about iPhone performance.

## 2026-12-20 · Meet the Department Heads · 2.55.61 build 479 (Codex)

Build 479 is a local preview in the department-cast.nosync worktree on codex/department-cast. It descends from Claude's 7ea1ad94 iPhone work and includes that commit unchanged. Build 478 shipped in PR #214 at 8b21fe36. Check the current upstream before integration.

[Play six-weapon Department Rush on this Mac](http://127.0.0.1:14879/dev/play-3d/?nostats=1&save=fresh&title=0&hero=artie&soundcheck=personality&set=auto&rush=1&v=479). To start at a particular boss replace rush=1 with wing=it, wing=hr, wing=accounts or wing=exec. To restart the preview, run `python3 "../Playtest 479.nosync/serve.py"` from the worktree. That local server supplies the eight candidate models from the review folder. The code alone falls back to the Bill if a model is unavailable.

**Before publishing** get Rami's model approval, then copy the eight approved GLBs from `../Playtest 479.nosync/models/` into `dev/play-3d/models/department/` and verify both tiers from a normal static server. The review folder contains the silent Department-Heads.mp4, scale479.png with the full desk, the lineup and gameplay captures. The Blender recipe and editable sources live in studio/3d/Workshop/assets/department-cast-479 on G-DRIVE PROJECT.

The game reuses a combat slot for pathing, hit tests, saves and payment. department-cast.js makes one skinned mesh from eight named pivot groups per model. crowd.js skips the Bill only when the rig is visible. The graphics loss handler releases stale handles before restore. living.js records the defeat position independently of the recycled slot. The scheduled bosses, combat stats and music remain unchanged by this art pass.

32 offline suites passed. Checked four direct starts, ordinary onboarding, Performance Review and the rush on desktop or phone-sized Chrome. All four actors reached first phase, second phase, Last Call and breakup during a phone-sized Double or Nothing run. Forced WebGL loss in HR, resumed audio and used Follow signs to reach the lift with 18.7 seconds left. Physical iPhone Safari and stability remain unverified.

**[done]** Rami approved the models on Dec 21. Published as 2.55.62 build 480, with the eight GLBs in `dev/play-3d/models/department/`.

## 2026-12-21 · Office Noir · 2.55.63 build 481 (Codex)

Local review branch `codex/office-noir` in `office-noir.nosync`, based on the merged [PR #217](https://github.com/ramidaud/midlife-survivors/pull/217) at `976e1654`. No push or live release. The earlier pressure-plates branch is already incorporated in this pass. Keep the 2D homepage.

[Kevin’s six weapons](http://127.0.0.1:14883/dev/play-3d/?nostats=1&save=fresh&title=0&hero=artie&give=cooler,toner,remote,podcast,chair&age=45&bosses=0&errands=0&v=481) · [Noir boss rush](http://127.0.0.1:14883/dev/play-3d/?nostats=1&save=fresh&title=0&hero=artie&v=481&soundcheck=personality&set=auto&rush=1&noir=1) · [Accounting pedal](http://127.0.0.1:14883/dev/play-3d/?nostats=1&save=fresh&title=0&hero=artie&v=481&soundcheck=personality&set=auto&wing=accounts) · [Auditor and Collections](http://127.0.0.1:14883/dev/play-3d/?nostats=1&save=fresh&title=0&hero=artie&v=481&soundcheck=paths&set=auto&show=workshop) · [Fresh start](http://127.0.0.1:14883/dev/play-3d/?nostats=1&save=fresh&title=0&hero=artie&v=481)

Run `python3 -m http.server 14883 --bind 127.0.0.1` from the checkout if the server is down. Each link opts out of stats and starts fresh. Use N while playing, or Pause > Settings > Noir. Select a contract in the rush and choose a perk between departments. The workshop link schedules the two leaders after you pick a path. Their timing and extra health apply to this rehearsal only.

### Review of Kevin’s weapons

The Dec 4 ideas are both present. The unchanged merge can be compared in [the isolated review](http://127.0.0.1:14882/dev/play-3d/?nostats=1&save=fresh&title=0&hero=artie&give=cooler,toner,remote,podcast,chair&age=45&bosses=0&errands=0&v=217). Coffee, Water Cooler Talk, Toner Cartridge, Universal Remote, Podcast and Chair occupy the six slots. The basic cooler deploys 1.1 m ahead in open space, has 12 HP and lasts up to six seconds. Toner flies for half a second, then leaves a 4.5 second cloud and tracks. Both have an unlock and a four-rank upgrade, with no evolution recipe yet.

- Reproduced a displacement bug using the actual weapon loop. The old boss predicate missed `lead === 'department'` in `living.js`. The same 1.6 m test offset fell to 0.608 m for a Bill and a Department Head. A legacy boss kept its position. In this checkout both new weapon forces skip Department Heads while retaining damage and slow. The crowd can still move through normal steering. Verified both forces separately.
- The original 2D comparison failed at `coolMs`. Extended the reference deck for the 3D tracks while preserving shared-card comparisons and the six-slot limit.
- Design questions for Claude. The lure pulls and slows Bills while they still chase the player. It does not intercept player damage. The splash does not create a conductive floor pool. The range check ignores intervening walls. Decide whether cover should block the effect. The cooler and cartridge still use Claude’s painted effects atlas. They were outside the requested 16-prop sheet.

### Cast, hardware and controls

The four Tripo heads have eight weighted joints each, three editable clips, a gameplay-driven pose and a split mesh for defeat. High uses up to 34,000 triangles and Phone uses up to 10,500. Audit and Collections have their own ledger and lockbox rigs. The 16 hardware props share one GLB and atlas. Individual rigid parts handle the treadle, rollers, feed, rotor, valve and spark. Source scene and build recipes live in `studio/3d/Workshop/assets/miniature-cast-481/` on G-DRIVE PROJECT. Review exports and image prompts are in `Playtest 481.nosync/` beside the checkouts. No new Tripo submissions.

Eight utility stations now have separate positions with seven metres of clearance from each other and the five department treadles. Copiers still trigger on contact with their casing. Cabinets keep clear of switches. A single contact starts the foot plant, with a brass clack at 0.16 s and departmental payoff at 0.54 s. Steering, contact position and camera stay under player control. Reduce motion suppresses the hero pose. Stepping away re-arms the latch after cooldown. Old utility timers reset once when upgrading from the earlier positional layout.

Local Chrome covered 390 by 844 touch and 1280 by 800 desktop. Both incident leaders appeared. Both new weapons emitted the expected sprites including footprints. The Noir switch worked by keyboard and Settings with tilt enabled and disabled. Touch alone fired Accounting once per pass in both motion modes. A Double rush cleared the four phases for each boss, recovered the simulated GL context and audio, and escaped with 18.6 seconds remaining. Physical iPhone stability and audio balance remain unverified. Check the inked threats, moving feet and repeated context restores on hardware before release.

All 33 Node suites passed on the combined branch. For the heel-to-knee weight shift, see the [forward lunge reference at 32 to 34 seconds](https://commons.wikimedia.org/wiki/File:Strength_Training_Circuit-_Forward_Lunge.webm).

## 2026-12-21 · Office Comes Alive · build 482

Rami approved all six models and a one-time live merge of the tested 3D work. This release includes the local 481 cast and Noir pass above and builds on PR 217. The 2D game remains the homepage. Its page counter, loader counter and version metadata move together. No 2D combat rules changed.

[Six evolved weapons in Noir](https://midlifesurvivors.com/dev/play-3d/?nostats=1&save=fresh&title=0&hero=artie&soundcheck=personality&set=auto&kit=midnight&wing=accounts&noir=1&v=482) · [Fresh start](https://midlifesurvivors.com/dev/play-3d/?nostats=1&save=fresh&title=0&hero=artie&v=482) · [Double rush](https://midlifesurvivors.com/dev/play-3d/?nostats=1&save=fresh&title=0&hero=artie&soundcheck=personality&set=auto&kit=midnight&rush=1&noir=1&v=482)

- The Accounting test starts near the shredder. Step on the pedal. Heel contact is at 0.16 s and the cut is at 0.54 s. No extra key. In the rush test select Double for the recovery scenario. N or Pause > Settings > Noir changes both the grade and Office Band while keeping the same song. The Songs setting keeps its recorded mix.
- The midnight kit equips coffee, remote, chair, Reply-All, cooler and toner. Office Gossip pairs two cooler upgrades with Meal Prep Sunday. Blackout pairs two toner upgrades with Bifocals. The 3D-only cards use the normal offer, save, evolution and mutation systems. Existing desk endurance and six-slot limit stand.
- Approved Tripo masters are in studio/office21/office-comes-alive-01 on the external drive. The runtime GLBs are in dev/play-3d/models/workshop. Each phone model has fewer than 2,000 triangles. Moving parts share the painted textures. The small pedal springs are baked in, with a pivoting tread and lamp countdown.
- All 33 check scripts passed. Chrome covered 1280 by 800 and a 390 by 844 touch viewport. Tested active machines, muted and reduced motion paths, save ranks, pose changes, wall blocking, boss displacement immunity and enemy slot reuse. A four-department Double rush recovered simulated WebGL loss and suspended audio, then escaped with 18.5 seconds remaining. Real iOS memory and speaker balance still need a device test.

## 2026-12-21 · After Dark · 2.55.65 build 483 (Codex)

Rami approved a one-time GitHub merge and publication of build 483 from `codex/chain-reactions`, based on PR 218. The 2D game stays on the homepage. Only version and cache counters change at the 2D entry point. No new GLBs or studio changes.

[Colour](https://midlifesurvivors.com/dev/play-3d/?nostats=1&save=fresh&title=0&hero=artie&soundcheck=personality&set=auto&kit=afterdark&wing=accounts&noir=0&v=483) · [Noir](https://midlifesurvivors.com/dev/play-3d/?nostats=1&save=fresh&title=0&hero=artie&soundcheck=personality&set=auto&kit=afterdark&wing=accounts&noir=1&v=483) · [Four-department rush](https://midlifesurvivors.com/dev/play-3d/?nostats=1&save=fresh&title=0&hero=artie&soundcheck=personality&set=auto&kit=afterdark&rush=1&noir=1&v=483)

- Choose a contract, walk onto the Accounting pedal and check the rollers. This rehearsal stages loose forms nearby. The six evolutions are Cold Brew, Executive Swivel, Company-Wide Memo, Polar Vortex, Office Gossip and Blackout. The earlier midnight kit keeps the remote. N or Pause > Settings > Noir switches the look and Office Band. Pause > Weapon fusions lists all seven recipes.
- Three distinct pairs within the existing rolling timeout qualify for Hostile Takeover. The first three recipe positions keep their old save bits. Cooldowns and the cursor survive a save. Flying strips and half-finished effects clear on travel or restore.
- The High preset starts with one extra point light. Phone uses a floor glow, smaller batches and up to ten recent impacts. Reduce Motion skips new recoil, sparks and boss slowdown. The floor lighting and marks use procedural textures. The band uses synthesized instruments and the existing chime.
- All 33 Node suites passed. Chrome at 1280 × 800 and 390 × 844 touch ran new and fresh kits, both grades and menu switching. Median calls across passes and JS work per sampled frame during the Accounting opener were 406 and 3.0 ms on High, 342 and 2.7 ms on Phone. These are Mac headless observations. The four-boss Double rush recovered from forced context loss and suspended sound, reached all four break animations and escaped with 18.6 seconds left. Recorded and listened to the mix and verified all four cues. Physical iOS memory, speakers and sustained performance still need device testing.
- Review material is in `Playtest 483.nosync` beside the checkouts. Check iPhone readability under simultaneous stamps, toner and blade effects in Safari.

## 2026-12-21 · Clear Lanes · 2.55.66 build 484 (Codex)

Branch `codex/clear-lanes` starts at published build 483 (PR 219). Rami approved a one-time GitHub merge for build 484 and a public iPhone playtest. No new GLBs, studio changes or 2D gameplay changes. Only the shared version and cache numbers advance at the homepage.

[Colour](https://midlifesurvivors.com/dev/play-3d/?nostats=1&save=fresh&title=0&hero=artie&soundcheck=personality&set=auto&kit=afterdark&wing=accounts&noir=0&v=484) · [Noir](https://midlifesurvivors.com/dev/play-3d/?nostats=1&save=fresh&title=0&hero=artie&soundcheck=personality&set=auto&kit=afterdark&wing=accounts&noir=1&v=484) · [Rush](https://midlifesurvivors.com/dev/play-3d/?nostats=1&save=fresh&title=0&hero=artie&soundcheck=personality&set=auto&kit=afterdark&rush=1&noir=1&v=484)

- Choose a contract in Accounting. Track the rim around each stamp and the crescent under Artie. Switch with N or Pause > Settings > Noir. Department and rush links keep the After Dark kit, selected grade and explicit hero. Compare with 483 using the screenshots and captured game mix in `Playtest 484.nosync` beside the game checkouts.
- The shared floor-ink.js projects the shape of each department attack. HR's inner cutout stays clear. One arrow marks each lane. The six special animations borrow the existing prop and effect batches. The band holds back during priority cues.
- Check the paired cubicle and glass partition. A normal office uses its existing randomized wall slots. An opening updates pathfinding and can attract two flanking Bills. Guards protecting a chief now turn at a limited rate. Desks keep their existing durability.
- All 34 Node suites passed. Chrome tested High and touch layouts, fresh starts, reduced motion, all six specials, Noir switching, simulated tab hiding and a Double rush. The rush resumed from forced WebGL loss and suspended sound in HR, then escaped with 18.7 seconds left. An early stale framebuffer error was fixed by releasing targets on loss and retested. A 390 × 844 test with delayed frames stepped down from 638,568 to 478,930 render pixels with audio running. The fallback leaves attack timing intact.
- Physical iPhone testing remains open. Check warm-device frame pacing, repeated app switching and the mix on the phone speaker. Keep the quality query unset for adaptive behaviour.

## 2026-12-21 · In Focus · 2.55.67 build 485 (Codex)

Branch `codex/in-focus` from build 484 (PR 220). Rami approved a one-time GitHub merge of build 485 for public iPhone testing. No new GLBs or studio changes. The 2D entry point only updates its version and cache references.

[Colour](https://midlifesurvivors.com/dev/play-3d/?nostats=1&save=fresh&title=0&hero=artie&soundcheck=personality&set=auto&kit=afterdark&wing=accounts&noir=0&v=485) · [Noir](https://midlifesurvivors.com/dev/play-3d/?nostats=1&save=fresh&title=0&hero=artie&soundcheck=personality&set=auto&kit=afterdark&wing=accounts&noir=1&v=485) · [Rush](https://midlifesurvivors.com/dev/play-3d/?nostats=1&save=fresh&title=0&hero=artie&soundcheck=personality&set=auto&kit=afterdark&rush=1&noir=1&v=485)

- Start Standard in Accounting. Move up and right onto the pedal. Listen for two roller bursts, then move across the room to change the sound direction. Watch the folding divider and glass. The quiet HUD retains health, danger zones, pause and clickable weapon previews. N toggles Noir.
- The camera uses the existing nearby crowd pass, a smaller range on Phone, and no extra render targets. The Reduce Motion test kept the new camera offset at zero. The shooter and area attack paths pass actual motion and blast centres to the existing fracture bodies.
- The mixer reuses short cached mono buffers. A single close flank and one active machine at a time take priority. Direction is anchored to the player, with a fallback for devices without stereo panning. No microphone or additional audio files.
- All 35 Node suites passed. Chrome at 1280 × 800 and 390 × 844 touch showed 402 and 354 median draws respectively in the Accounting sample and about 2.9 ms of JS per sampled frame on the Mac. Simulated slow frames dropped the Phone canvas from 638,568 to 478,930 pixels with audio running. A four-boss Double rush resumed after forced context loss and suspended audio, then exited with 18.6 seconds left. A separate Standard run verified the closing camera move on the Controller.
- Screenshots and a 15.7 second game recording are in `Playtest 485.nosync` beside the game checkouts. Physical iOS Safari still needs a sustained playthrough and speaker check.

## 2026-12-21 · Controlled Chaos · 2.55.68 build 486 (Codex)

Local branch `codex/controlled-chaos` from build 485. No live merge, studio work or GLBs. Shared version and cache stamps are the only changes to 2D. The following public links are for use after release.

[Colour](https://midlifesurvivors.com/dev/play-3d/?nostats=1&save=fresh&title=0&hero=artie&soundcheck=personality&set=auto&kit=afterdark&wing=accounts&noir=0&v=486) · [Noir](https://midlifesurvivors.com/dev/play-3d/?nostats=1&save=fresh&title=0&hero=artie&soundcheck=personality&set=auto&kit=afterdark&wing=accounts&noir=1&v=486) · [Rush](https://midlifesurvivors.com/dev/play-3d/?nostats=1&save=fresh&title=0&hero=artie&soundcheck=personality&set=auto&kit=afterdark&rush=1&noir=0&v=486)

- In Accounting, choose Standard. When the three stamps are nearly filled, step off the middle one. The silhouette uses named suit, face, hands and polo parts with one shared pose. High Artie's hands have more vertices than his suit. The graduate has a skinned head, the others have rigid faces.
- Watch Dirty Business knock survivors along the sweep. Two transfers at most, with the existing ten-body cap. A body can hit a single partition through the same damage gate as an attack. The 16 HP desks and save format are unchanged.
- Six recent impacts drive local spring and CRT reactions. A separate decaying value drives three stages on the Office Band clock and a short bass break. No new audio downloads, render targets or lights. Phone limits desktop reactions to two workstations. The lowest effects tier skips the print and object motion.
- All 35 Node suites passed. Chrome on the Mac covered High, 390 × 844 touch emulation, Noir, fresh starts, pedals and Reduce Motion. A forced slow run lowered the Phone canvas from 638,568 to 478,930 pixels while audio ran. A Double rush recovered from forced WebGL loss and audio suspension in HR and escaped after all four bosses.
- See `Playtest 486.nosync` beside the game checkouts for the 12.3-second High recording and phone screenshots. Verify thermal stability, Safari background recovery and the mix on a physical iPhone before making stability claims.

## 2026-12-21 · Front and Centre · 2.55.69 build 487 (Codex)

Branch `codex/combat-polish` in `combat-polish.nosync` from live build 486. Submitted for the 3D playtest. Shared version and cache stamps are the only changes outside the 3D game and docs. No studio edits, new assets or save schema changes.

[The Controller](https://midlifesurvivors.com/dev/play-3d/?nostats=1&save=fresh&title=0&hero=artie&soundcheck=personality&set=auto&kit=afterdark&wing=accounts&noir=0&v=487) · [Noir](https://midlifesurvivors.com/dev/play-3d/?nostats=1&save=fresh&title=0&hero=artie&soundcheck=personality&set=auto&kit=afterdark&wing=accounts&noir=1&v=487) · [Boss Rush](https://midlifesurvivors.com/dev/play-3d/?nostats=1&save=fresh&title=0&hero=artie&soundcheck=personality&set=auto&kit=afterdark&rush=1&noir=0&v=487)

- Foreground fragments, actor lighting and coffee spray use the camera view. Keep warning geometry separate. The four department heads forecast at most 220 ms, then lock position and aim through the marked attack.
- All 15 specials revalidate on launch and play a single cached accent each. Compare the six sounds in `Playtest 487.nosync` beside the checkouts with the captured High mix.
- Phone trims detail under pressure. After three weak seconds it can lower resolution. Five healthy seconds recover one detail step. Twelve consecutive quiet, healthy seconds can restore the canvas once. A graphics loss prevents that increase.
- All 35 Node suites passed. Final desktop High and phone-sized Chrome samples recorded median draw calls of 422 and 354 with 2.9 ms median JS work in each. Scene activity varies. A slowdown test reduced 638,568 pixels to 478,930. The simulated touch rush cleared four bosses and escaped with 18.6 seconds left after an induced WebGL loss and audio suspension during HR.
- Test Safari on a physical iPhone before claiming device stability. Check thermal load, app switching and whether warnings still carry on the phone speaker.

## 2026-12-21 · Turn the Tables · 2.55.70 build 488 (Codex)

Approved for release from `codex/turn-the-tables` in `turn-the-tables.nosync`, from published 487. Shared version stamps only outside the 3D route and documentation. No GLB, studio or save schema changes.

[Six weapons](https://midlifesurvivors.com/dev/play-3d/?nostats=1&save=fresh&title=0&hero=artie&soundcheck=personality&set=auto&kit=afterdark&wing=accounts&noir=0&v=488) · [Noir](https://midlifesurvivors.com/dev/play-3d/?nostats=1&save=fresh&title=0&hero=artie&soundcheck=personality&set=auto&kit=afterdark&wing=accounts&noir=1&v=488) · [Boss Rush](https://midlifesurvivors.com/dev/play-3d/?nostats=1&save=fresh&title=0&hero=artie&soundcheck=personality&set=auto&kit=afterdark&rush=1&noir=0&v=488)

- The Controller's opener in the six-weapon demo calls up to two regular Bills onto the flanks. Dodge the mark and watch for Friendly fire. Department attacks share the player footprint. Charging bosses sweep their path. Each attack caps hits at ten Bills and a single fixture.
- Pressure Jet and broken desk mugs can conduct a charge into nearby equipment once. Keep the shared pool cap, wall checks and existing desk contact window. Fifteen specials recheck a fixed landing point after 460 ms and use existing art batches and band samples. Six-weapon duels rotate every 1.32 seconds. Rush and regular timing are unchanged.
- The device log uses weak graphics references. A phone fight interrupted in the foreground after five seconds of play starts the next phone visit on the 480k canvas. Background eviction and forced quality are excluded. Sustained pressure during a fight can also lower resolution. This measures frame time, not temperature.
- Passed all 36 Node suites. Median High and phone-sized Chrome draw calls were 422 and 346. Captured all six finishers, electrical propagation and friendly fire. Touch, reduced motion, fresh starts, forced slowdown and both restart paths passed. The second four-boss escape finished with 18.6 seconds left after forced HR graphics loss and audio suspension. Canvas pixels fell from 638,568 to 398,970 after restoration.
- Preview and screenshots are in `Playtest 488.nosync` next to the checkout. Physical iPhone heat, speaker balance and Safari app switching still need verification.

## Dec 21, 2026 · Encore Shift · 2.55.71 build 489 (Codex)

Rami approved merging and publishing build 489 from `codex/encore-shift` in `encore-shift.nosync` on top of published 488. The 2D homepage keeps the same gameplay. Shared build stamps and changelog updated. No new GLBs or studio work.

[Six weapons](https://midlifesurvivors.com/dev/play-3d/?nostats=1&save=fresh&title=0&hero=artie&soundcheck=personality&set=auto&kit=afterdark&wing=accounts&noir=0&v=489) · [Noir](https://midlifesurvivors.com/dev/play-3d/?nostats=1&save=fresh&title=0&hero=artie&soundcheck=personality&set=auto&kit=afterdark&wing=accounts&noir=1&v=489) · [Rush](https://midlifesurvivors.com/dev/play-3d/?nostats=1&save=fresh&title=0&hero=artie&soundcheck=personality&set=auto&kit=afterdark&rush=1&noir=0&v=489)

- Pick Standard in Accounting. Step up out of the centre stamp at the last moment. Up to six nearby Bills follow the decoy for 1.45 seconds, even at minimum graphics. Landing a boss attack on staff or furniture gives a 1.35 second opening for +25% weapon damage. Last Call remains protected.
- The band gives the dodge a brass answer and ×4 chains upright bass. The shared beat scheduler checks speech, hazard timing and visibility. Reward notes pass through the foreground mute bus. No new samples or persistent music tracks.
- The pay stub shows the weapon with the most finishes plus direct prop breaks, the highest chain, estimated closest dodge and all broken props. Old checkpoints default missing totals to zero. Decoys, active bonuses and unsounded phrases stay out of checkpoints.
- All 36 Node checks passed. Median High and phone-sized Chrome draw calls measured 418 and 346. Checked touch, reduced motion, menu return, fresh runs, slowdown and interrupted starts. A four-boss Noir phone simulation recovered graphics and audio in HR, then made the lift with 18.6 seconds left. No physical Safari, heat or speaker test yet.
- See `Playtest 489.nosync/Encore Shift.mp4` and phone captures beside the checkout. The recorded High run drew six Bills, earned a ×14 chain and left about 127 ms on the closest dodge.

## Dec 21, 2026 · Hostile Takeover · 2.55.72 build 490 (Codex)

Rami approved merging and publishing build 490 on Dec 22 from `codex/hostile-takeover` in `hostile-takeover.nosync`, based on published 489 (PR #225). No new assets or 2D gameplay changes.

[Six weapons](https://midlifesurvivors.com/dev/play-3d/?nostats=1&save=fresh&title=0&hero=artie&soundcheck=personality&set=auto&kit=afterdark&wing=accounts&noir=0&v=490) · [Noir](https://midlifesurvivors.com/dev/play-3d/?nostats=1&save=fresh&title=0&hero=artie&soundcheck=personality&set=auto&kit=afterdark&wing=accounts&noir=1&v=490) · [Rush](https://midlifesurvivors.com/dev/play-3d/?nostats=1&save=fresh&title=0&hero=artie&soundcheck=personality&set=auto&kit=afterdark&rush=1&noir=0&v=490)

- In Standard Accounting, dodge up just before the opening stamp. Look for “Audit shredded” on the boss card. The clip in `Playtest 490.nosync/Hostile Takeover.mp4` shows the six-weapon response, shredder and a subsequent power surge. The companion `Department Duels.m4a` isolates the four calls and answers with scripted successful counters, in IT, HR, Accounting and Executive order.
- Trigger one counter per equipped weapon, up to six, via the existing perfect dodge cooldown. Reuse Workshop props and effects. Avoid saving volleys, echo poses or musical responses. The 15 weapons keep their normal specials.
- The machine and pedal share a lockout. Boss hits can operate them without a player step. A pool responds once per charge. Last Call stays protected.
- Game scripts now preload in a rolling window and execute in dependency order. Forced 503s on office-trim.js and department-cast.js recovered on the next request. Persistent failure stops at a reload button. Mobile model concurrency is capped at three. Hidden tabs skip drawing and can resume existing sound on return.
- All 36 Node suites passed. Checked High, phone, fresh starts, reduced motion, touch, performance fallback and a full interrupted Noir Rush. The simulated phone made the lift with 18.6 seconds to spare. Verify Safari on hardware, especially cold load, heat and sound balance.

## Dec 22, 2026 · Office Rivalries · 2.55.73 build 491 (Codex)

Local branch `codex/office-rivalries` in `office-rivalries.nosync` from origin/main d5930368 after PR #226. No new 3D assets, 2D gameplay or live merge.

- Open `/dev/play-3d/?nostats=1&save=fresh&rival=accounts&v=491` on the preview server. Try it, hr and exec as the other rival values. Rivalries is also on the practice contract and results screens. The target mark is in milliseconds rounded to hundredths. A shared URL retains the serving origin, so localhost links stay on the Mac.
- The seeded floor and wave draw is separate from rendering and audio. Encounters adapt to movement and collisions. Shared links are friendly challenges, not verified leaderboard entries. The rehearsal refills health. A clear can earn Flawless or Double Trap or both. A lost or abandoned match never replaces a best.
- Damage follows actual HP changes in the weapon and floor strike paths, plus instant clears. Saved shifts lacking these totals start counting at zero on resume. The regular score is unchanged.
- Feedback lets a player share a note with visible context or copy it into Discord. No automatic submissions, database migration or trailer feedback rows. The note clears on a new result. Verify iOS keyboard and native share handling on device.
- Local Playtest 491.nosync contains the Accounting result, Noir and landscape views, and Office Band endings.m4a. The isolated sampler triggers IT clear, HR record, Accounting double trap and Executive flawless in sequence. 37 suites passed. Mobile Chrome emulation recovered from WebGL loss. Real iPhone Safari remains open.

## Dec 22, 2026 · Front Desk · 2.55.74 build 492 (Codex)

Local branch `codex/front-desk` in `office-rivalries.nosync`, based on 491 at 81d6abb6. Both builds are unpublished. Keep the 2D homepage. No changes to career rules or 3D assets. The perk badges reuse two existing icon sheets.

- Open `/dev/play-3d/?nostats=1&intro=0&v=492` for the title. Compare starting HP, try Timeline, then save a shift. Check Continue after a visit to Office Rivalries.
- Open `/dev/play-3d/?nostats=1&save=fresh&hero=grad-student&perks=1&v=492` for four offers. The rehearsal requires fresh and nostats and excludes soundchecks. It gives two Dark Roasts, Good Sleep and at least two rerolls. Evolve Cold Brew, choose Espresso and check Pause. Use Artie for three cards.
- For the six-weapon pause and mutation test use `?nostats=1&save=fresh&title=0&hero=artie&soundcheck=personality&set=auto&kit=afterdark&wing=accounts&noir=0&v=492`. Confirm all six weapons are reachable on a phone.
- Local Chrome desktop, tablet and phone layouts checked. No real iPhone Safari run yet. Check real-device keyboard, feedback sharing and audio interruption together with 491. Preview images live outside Git in Playtest 492.nosync.

## Dec 22, 2026 · Shift Report · 2.55.75 build 493 (Codex)

Local branch `codex/shift-report` in `office-rivalries.nosync` on top of d7325772. Includes unpublished 491 and 492. No new 3D assets or changes to 2D play. Keep the 2D homepage.

- Launch `/dev/play-3d/?nostats=1&save=fresh&title=0&hero=artie&soundcheck=personality&set=auto&kit=afterdark&wing=accounts&noir=0&v=493`. Accept the contract, tap the minimap and select a spot or reception. Play, then Pause > Try shop > Employer Match twice. Verify 92k remains. Reopening resets the 100k trial. This never touches the permanent balance.
- End shift twice to print points by source. The final weapon name includes its pre-evolution damage. Instant clears, hazards and prior unclassified totals share Office & other. Feedback and Rivalries remain available.
- Ordinary play still requires the lobby poster. The planner uses the hero collision check and reusable buffers allocated on first use. Only a fresh tap recomputes the route. No new render targets or audio files are needed.
- Checked 38 suites, mobile Chrome WebGL recovery and desktop play. Physical Safari still needs a long run with interruptions. Local screenshots and an isolated audio sample are in Playtest 493.nosync outside Git.

## Dec 22, 2026 · After Hours · 2.55.76 build 494 (Codex)

Local branch `codex/after-hours` in `office-rivalries.nosync` starts from 3508a947 (PR 227, published build 493). The 2D homepage stays in place. Shared changes are the build stamps and three new snap names in the beat table. No new GLBs or audio downloads.

- Open `/dev/play-3d/?nostats=1&save=fresh&title=0&hero=artie&soundcheck=personality&set=auto&kit=afterdark&wing=accounts&noir=0&v=494`. Tap Shred files on the map, veer off the line and retry the same contract to compare. Replace `wing=accounts` with `rush=1` to hear the four departments.
- Room cues and finishes use sixteenths, while close calls play immediately. Bell pitches follow the active scale. Hero spine and head overlays respect reduced motion and leave movement and hit detection alone.
- Extras reuses the room lights, one instanced draw and a reusable path grid. Results keep one recent summary per matchup. Practice uses session storage with in-memory fallback and leaves career saves alone.
- All 38 suites passed. Chrome phone layouts, retry comparison, detour, interruption and four-boss escape checked. Real iPhone Safari still needs a full run. Screenshots and sound previews are outside Git in Playtest 494.nosync. No publish requested for 494.

## Dec 22, 2026 · Chain Reaction · 2.55.77 build 495 (Codex)

Build 494 was published through PR 228. Build 495 is local on `codex/chain-reaction` from 4400508f. No new GLBs, source assets, media downloads or gameplay changes to the 2D homepage. The only shared changes are build metadata and one beat timing entry.

- Launch `/dev/play-3d/?nostats=1&save=fresh&title=0&hero=artie&soundcheck=personality&set=auto&kit=afterdark&wing=accounts&noir=0&v=495`. Replace `wing=accounts` with `rush=1` to visit the four departments.
- Reply All primes jugs and toner. Each cloud fires once. Check surge and flash counts in Damage by source. The mint ring is a suggested spot clear of the current attack, with no automatic steering or invulnerability.
- Half-health changes reuse lights, instanced props and the Office Band clock. The phone weapon sheet has a quarter of the original pixels. Read the last three hits from the results sheet. Death opens the recap automatically and rehearsal still restores HP.
- 39 suites passed. Tested desktop, phone-sized Chrome, Noir, reduced motion, retry, checkpoint compatibility and a four-head rush with interrupted WebGL and audio. Safari hardware remains unverified. Previews are outside Git in Playtest 495.nosync.

## Dec 22, 2026 · Fusion Files · 2.55.78 build 496 (Codex)

Build 496 is local on `codex/combo-notebook` from 5ca34b1e (published 495, PR 229). No new models or binary assets. The shared edits cover version metadata and an Office Band timing entry. The homepage still opens the 2D game.

- Launch `/dev/play-3d/?nostats=1&save=fresh&title=0&hero=artie&soundcheck=personality&set=auto&kit=afterdark&wing=accounts&noir=0&v=496`. Use `rush=1` in place of `wing=accounts` to tour all four departments.
- Perk test at `/dev/play-3d/?nostats=1&save=fresh&title=0&hero=artie&perks=1&pair=1&v=496`. Choose Cold Brew Concentrate to pair with Company-Wide Memo. Open Fusion Files from Pause or results. All seven discoveries are browser-local under ms3d.fusion.v1. A fresh rehearsal shares knowledge but keeps the career isolated.
- Check the four elite tells and cues, the sprinkler short, and toner near Accounting. Fire can engage the actual shredder and turn unburned sheets into hot strips. A fast combo clear gets a short pitched answer over reduced backing.
- 39 suites passed. Verified the menu at 375 by 667 and landscape, persistence across reload, a fresh run and retry, Noir, Rivalry, and a four-department escape after deliberately interrupting graphics and audio in phone-sized Chrome. The preview is outside Git in Playtest 496.nosync. Test physical iPhone Safari, especially app switching, before drawing stability conclusions.

## Dec 22, 2026 · 2D career import · build 496 (Codex)

Rami authorized the build 496 merge including the 2D transfer. Open `/dev/play-3d/?transfer=1&intro=0&v=496` or File → Bring over 2D progress. Google uses the existing PKCE session and reads only player_saves.meta for that user. The homepage routes a callback to 3D only for a short-lived request started in this tab. Normal 2D login stays with account.js. The importer never writes to a cloud row or imports active runs. The local copy and future 3D progress stay on this browser. Test sign-in on a physical iPhone with the same Google account used in 2D. All 39 checks passed, including spend and re-import, duplicate account, quota and storage isolation. Browser tests used simulated responses and the pinned Supabase SDK.

## Dec 22, 2026 · Office Legends · 2.55.79 build 497 (Codex)

Build 497 is local on codex/office-legends, based on PR 230. The browser build is not deployed. The additive migration in docs/migrations/497-office-saves.sql is already applied to the Midlife Survivors Supabase project. Do not apply it again. Only office_saves is used for 3D, with per-owner row security and revision checks. The 2D cloud row remains read-only to 3D. No real account or test player rows were used.

- Accounting practice at /dev/play-3d/?nostats=1&save=fresh&title=0&hero=artie&soundcheck=personality&set=auto&kit=afterdark&wing=accounts&noir=0&v=497. Replace wing=accounts with rush=1 to tour all four exits. Open Pause or the report for Weapon mastery.
- Use /dev/play-3d/?intro=0&v=497 in the release for a real career. File → 3D Cloud Save → Turn on backup. Review Continue from cloud on a second device. Use the same Google account. Different devices can keep separate local preferences. A disagreement requires a choice.
- 40 suites passed. Checked SQL with temporary local Postgres, live schema metadata only, browser save and resume with simulated auth and REST, the 2D transfer, phone-sized controls, reduced motion, Noir and a four-department escape after WebGL and audio interruption. Verify physical iPhone Safari and a real cross-device login. The clip and screenshots are in Playtest 497.nosync outside Git.

## Dec 22, 2026 · Weapon Lab · 2.55.80 build 498 (Codex)

Build 497 went live in PR 231. Build 498 is a local playtest on codex/weapon-lab from 34da1895. No database or authentication configuration changed. Keep 2D on the homepage.

- Practice at /dev/play-3d/?nostats=1&save=fresh&title=0&hero=artie&soundcheck=personality&set=auto&kit=afterdark&wing=accounts&noir=0&bench=1&v=498. Pick six, tap Base or Evolved for an impact, equip and choose Standard. Pause → Weapon lab restarts the fight or the entire Rush. Use the same path with rush=1 instead of wing=accounts for all four bosses. Competitive Rivalries keep their fixed kit.
- Pause → Weapon mastery → Stamp collection lists all 15 goals. A chair finish after a cooler lure counts only for the same Bill. The practice 401(k) shop has a separate balance. Change Shift returns to the career title.
- Career at /dev/play-3d/?nostats=1&intro=0&v=498. The shop and report use the live price for an available rank. Confirmed an 8k Employer Match purchase changed starting HP from 16 to 18. A storage failure cancels the purchase. Career stamps live in the existing 3D snapshot. Pause shows checkpoint time and sync status, with retry for transient errors only. Resolve revision conflicts in File.
- Phone quality uses two consecutive five-second resource estimates of 165 MB or more to lower the canvas and particle budget. This is a tuning threshold, not a Safari memory measurement. A stall over two seconds pauses gameplay. Keep monitoring on hardware.
- All 40 Node suites passed. Chrome touch tests covered a simulated cloud account, restart, purchase and recovery from a forced audio and WebGL interruption through a four-boss escape. A synthetic 2.2-second stall and resource pressure also triggered the protections. Test a long Safari session and a signed-in Mac to phone handoff after release. Preview media is outside Git in Playtest 498.nosync.
