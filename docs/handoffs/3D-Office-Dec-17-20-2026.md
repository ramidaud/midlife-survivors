# Midlife Survivors 3D | Claude handoff | December 17–20, 2026

Rami wants a polished first shift, readable combat at full power and a stable iPhone experience. The 3D Office now has a connected loop from choosing an employee to building a loadout, fighting through changing rooms and clocking out. The biggest remaining questions are first-time navigation, how much to help during the escape and real-device reliability.

## Where to pick up

| State | Revision | Scope |
| --- | --- | --- |
| Last confirmed published | 2.55.56, build 474, `179dac23`, PR #212 | Aftershock and everything through it |
| Local | 2.55.57, build 475, `5174aa20` | The Great Escape |
| Local, includes 475 | 2.55.58, build 476, `codex/clear-sight` | Derek's readability and movement pass |

The local worktree is `~/Desktop/10 Midlife Survivors/office-audio.nosync`. The branch for 476 descends from `codex/great-escape`. Review the combined changes with `git diff 179dac23..codex/clear-sight` from a checkout sharing these refs. Do not apply build 475 twice. Neither local build has been pushed. Confirm the current upstream before integrating. Leave the 2D homepage in place. The shared files in the local changes carry version, cache and changelog updates only.

## What changed over four days

**Dec 17–18 | Characters and the first minute.** The team brought the one-piece employee models into the office with separate High and Phone assets, animation, drink props, grip and facial adjustments. The final picker offers Artie, Coach, Grad Student and Ben. The temporary six-person roster was superseded. TJ and Derek are interns in chases and the Lounge. Hero selection gained swipe controls, portrait lighting and Life Dial fixes. Startup skips the old fixed practice delay. The office also gained heater and CRT lighting, background cast and the Lounge Cart.

**Dec 19 | Enemies and scheduled bosses.** Inez, Walt and Dee joined the office. Sixteen smaller enemies gained miniature models and crowd animation. Performance Review at reception, Your New Boss in the bullpen, Holiday Party, The Reorg, All Hands and Gold Watch gained staged entrances, prop work and fight-specific movement. These six scheduled bosses are separate from the four optional department heads. The first normal boss arrives at age 45.

**Dec 19–20 | Sound and weapon identity.** Rami prefers Office Band, especially Quarterly Apocalypse. Auto uses Mandatory Fun early, After Hours later, Quarterly Apocalypse for pressure and bosses, and Existential Coffee Break during breathers. Arrangements change on shared musical boundaries. The cast and bosses contribute cues and musical parts. New damage knocks replaced the repeated grunt. Warnings, shield breaks, impacts, pickups and boss endings have separate audio cues. Music briefly drops to make important hits audible. Weapon and environmental sounds use stereo positioning.

**Combat and progression.** The 3D game has 13 weapon evolutions, distinct evolved impacts and reactions, 26 legendary mutations and 13 automatic specials. Up to six weapons can run together. The pause menu shows evolution requirements. Enemies stagger, splat, pop or shred according to the finishing weapon. Each scheduled boss has its own destruction sequence. Rami's reference was the clarity and impact of Deep Rock Survivor. The setting, enemies, models and sound remain original to the Office.

| Evolved pair | Combo | Effect |
| --- | --- | --- |
| Cold Brew + Company-Wide Memo | Thunderbrew | Electricity jumps through enemies and liquid |
| Executive Swivel + Polar Vortex | Black Ice | Freeze and shatter a group |
| Pun Storm + Potluck | Roast Battle | Ignite forms and blast enemies back |

**The room participates in combat.** Approved broken furniture and mugs, chairs, drawers, forms and chips fly through boss finishes. Evolved weapons can break ordinary office furniture. Desks take 16 damage with at least 0.4 seconds between hits. Chairs break quickly. Broken desks open actual movement routes. Copiers, fans, coolers, sprinklers, electricity, broken glass, linked racks and spreading paper fires create hazards and opportunities. Furniture can award magnetic pickups, short protection or damage bonuses. Damage and loot are bounded to avoid runaway chains.

**Builds 464–469 | Shift structure.** PRs #205–207 brought these systems together with flanking attacks, four elite variants, the Auditor and Collections encounters, changing incidents, side jobs, timed deliveries and pressure that adapts to player health and nearby enemies. Players choose Field Sales, Collections or Payroll. Walking, paying Bills or collecting XP charges the respective ability. Five activations earn a promotion choice on a normal shift. Six movable partitions, a hidden records room and optional contracts add reasons to explore. Normal shifts preserve progress through checkpoints.

**Builds 470–474 | Personality, department fights and stability.** PRs #208–212 added PA and inbox messages, panic and intern reactions, clearer projectile art, an Executive office makeover, a chief protected by flanking clerks, interactive department traps, retirement feedback and a shift report. Department Rush strings together The Firewall, The Mediator, The Controller and The Chair. Standard gives 55 seconds per head. Double or Nothing gives 30 seconds, 35% more health and double pay. Each transforms at half health with a different attack pattern, silhouette and band phrase. Aftershock added bounded weapon chains, breakable corners, lighter mobile effects and recovery work.

## Local changes awaiting review

**475 | The Great Escape.** Moving clear of a marked attack during its final 0.35 seconds earns a guitar bend, brief slow motion and +35% damage for 2.5 seconds. Reduced motion skips the slowdown. At 14% health each department head commits a Last Call attack before collapsing. IT fans five beams, HR leaves a safe band between rings, Accounting stamps five targets and Executive fires eight spokes. In the rush, choose Overtime, Quick feet or Counteroffer after each of the first three wins. Picks stack for that run only. The final victory opens gates for a 30-second evacuation to the lobby lift with falling lights and a band finale. Floor arrows use actual collision geometry. E or Follow signs enables assisted steering. Manual movement cancels it.

**476 | Clear Sight.** Derek reported that he could not tell where he could walk, lost his character in crowds, saw the first boss's arrows pointing backwards and found the starting pace slow. The camera rose from 40° to 50° with slightly wider framing. Wall faces and outlines now use the active camera to fade around the hero while preserving low collision edges. A mint foot ring, stronger silhouette and overhead indicator track the hero in crowds and boss fights. Shared charge arrows point and scroll with the locked attack vector in Performance Review, Your New Boss and Holiday Party. Walking is 15% faster. A clean 1.25 seconds of movement grants the 8% jog from shift one. The 10,000-step achievement retains its coin reward. The speed change applies after saved stats so resuming cannot compound it.

## Test on Rami's Mac

These links use a temporary career and disable stats. The local server must be running on port 4789 from the worktree above. For a restart use `python3 -m http.server 4789 --bind 127.0.0.1` in that directory.

- [Fresh Start](http://127.0.0.1:4789/dev/play-3d/?nostats=1&save=fresh&title=0&hero=artie&v=476) opens at level 1 without permanent perks. Choose Field Sales for the walking comparison. This is the regular onboarding experience, including its starter protection.
- [Six-weapon Department Rush](http://127.0.0.1:4789/dev/play-3d/?nostats=1&save=fresh&title=0&hero=artie&soundcheck=personality&set=auto&rush=1&v=476) starts at level 26 with all six evolutions and auto-refilling health. Choose Standard and turn up the sound. Use 1, 2 or 3 for perks. Test the escape manually before using assistance.
- [First boss shortcut](http://127.0.0.1:4789/dev/play-3d/?nostats=1&save=fresh&title=0&hero=artie&v=476&boss=performanceReview) forces an early Performance Review specifically for checking arrow direction. It bypasses part of the normal shift setup.
- The previous build's 90-second stereo recording is at `~/Desktop/10 Midlife Survivors/Playtest 475.nosync/The Great Escape.mp4`. It predates the camera and movement changes.

## Verification and open work

- 475 passed 32 Node suites, desktop and portrait rush runs, timeout and retry checks, accelerated retirement and saved Accounting recovery after a simulated tab crash. The recorded Standard run finished with 14.8 seconds left using assisted steering.
- 476 passed 32 Node suites. Desktop and touch-sized Chrome started both modes with audio. The measured walk and jog speeds were 264.5 and 285.66 game pixels per second. Checked the first charge texture against the actual displacement of the boss. In an isolated 390 × 844 Chrome profile, Double or Nothing finished all four fights and reached the lift with 18.6 seconds left using Follow signs after forced graphics and audio interruption in HR.
- Rami reported iPhone browser exits to the Home Screen with no consistent trigger. Phone mode reduces render resolution, texture and audio use, limits debris and releases distant cast resources. A graphics interruption pauses play. Normal career recovery depends on the last successful checkpoint. Fresh playtests intentionally do not save.
- **Device testing remains open.** Test several shifts in iPhone Safari, including repeated restarts, backgrounding and heat. Check low-memory behavior, audio resume, whether the player stays visible under heavy effects and whether faster movement makes the escape too easy. Ask Derek to retry the unupgraded shift before adding more complexity.

## Code map

The standalone 3D entry is `dev/play-3d/index.html`. In that directory look at `play.js`, `data.js`, `career.js`, `office.js`, `ui.js` and `ui.css` for movement and readability. Charge warnings live in `bosses.js` and `boss-party.js`. Rush state and art are in `living.js`, `living-art.js`, `finale.js`, `evacuation.js`, `chaos.js`, `chaos-art.js` and `personality.js`. Check `music.js` for band scheduling. Run the `tools/check-*.cjs` suites from the 3D directory.

Use the dated entries in `docs/PROGRESS_LOG.md` and `docs/handoffs/codex-changes.md` for detail. Earlier experiments reused some build numbers. Use the integrated commit history and PR numbers above to establish release order. Game checkouts remain on the Mac. The Desktop studio link requires G-DRIVE PROJECT to be mounted for studio work.
