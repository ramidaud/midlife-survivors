# Hero play styles (proposal, Dec 15)

**Status: PROPOSAL.** Nothing here is decided until Rami picks. Decisions go one at a time (list at the bottom).

**Short version:** today the four heroes mostly differ by a starting weapon and a stat bump, so a run feels about the same whoever you pick. The plan gives each hero three layers: a **body** (health, speed, reach), one **signature habit** you feel in the first 30 seconds, and a few **favorite weapons** that show up more often for them. Later, each hero earns **Life Stages** (variants) by being played, the way Deep Rock Galactic: Survivor does it.

---

## Where we are today

| Hero | What's different now | Does it *play* differently? |
|---|---|---|
| **Artie** (The 9-to-5er) | +2 health, starts with Coffee Splash | Barely. He's the baseline. |
| **Dale** (The Soccer Dad) | Dad Joke, 25% wider joke blast, 12% faster | A little: he's quicker. |
| **Marisol** (The Grad Student) | "No." shockwave, 1.5x gem magnet, 10% faster weapons | A little: gems come to her. |
| **Ben** (The Coldwar Cowboy) | Floppy Disk + Remote, +2 health, one Reboot per run | Most different, thanks to Reboot. |

All four see the same level-up cards in the same mix. The 3D game is Artie only for now.

## What Deep Rock Galactic: Survivor does (the useful bits)

- **Four classes, four bodies.** Scout is fast and fragile, Gunner is slow and tanky, Driller digs fast, Engineer builds turrets. You feel it as soon as you move.
- **Each class has its own weapon pool.** Gunner's guns never show up for the Scout. That's why builds feel different, not just stats.
- **Class mods (subclasses).** Level up a class by playing it and you unlock variants with a different starting weapon and stat bonuses. It gives you a reason to come back to a hero.
- **One input still.** None of it adds a button. The differences live in stats, weapons and passives.

What we take: the **body**, a **weapon lean**, and **variants earned by playing**. What we skip for now: fully separate weapon pools. We have about 11 weapons, so locking them per hero would leave each hero with three. A lean (favorites show up more) gets most of the feel without new art.

---

## The three layers

1. **Body.** Health, speed, pickup reach. Big enough that you notice, small enough that nobody is "the bad one".
2. **Signature habit.** One always-on rule that nudges *how you move*. It must be felt in the first 30 seconds and it never needs a button.
3. **Favorite weapons.** Three weapons appear about twice as often on that hero's level-up cards. Every weapon is still possible for everyone.

## The four heroes

### Artie, The 9-to-5er: "Shows up, gets it done"
- **Plays like:** the all-rounder and the hero you learn on. Holds ground, clears errands.
- **Body:** 14 health, normal speed, normal reach.
- **Signature: Clocked In.** Errands finish 40% faster and pay a bit more XP. Standing still for 2 seconds gives a small steady-hands bonus (weapons 10% faster) until he moves.
- **Favorites:** Coffee Splash, Sticky Notes, Rolling Office Chair.
- **Feels like:** "I've got a system."

### Dale, The Soccer Dad: "Never stops running"
- **Plays like:** a kiter. Big loops around the swarm, always moving.
- **Body:** 10 health (fragile), fastest feet.
- **Signature: Breakaway.** Running in one general direction for 2 seconds builds momentum, up to 15% extra speed. At top speed, small enemies he runs into get bumped aside instead of hurting him (bosses still hurt). Stopping or a hit resets it.
- **Favorites:** Dad Joke, Mom's Spaghetti, Noise-Cancelling Headphones.
- **Feels like:** "Coach is doing laps again."

### Marisol, The Grad Student: "Slow start, huge finish"
- **Plays like:** a greedy scaler. Weak at 40, scary by 60 if she survives.
- **Body:** 9 health (most fragile), normal speed, biggest reach (gem magnet).
- **Signature: Office Hours.** She sees **four** level-up cards instead of three. Gems are worth 10% more.
- **Favorites:** The Word "No.", Reply-All Storm, Out-of-Office Reply.
- **Feels like:** "I've read about this."

### Ben, The Coldwar Cowboy: "Turn it off and on again"
- **Plays like:** a tank who plants himself and lets gadgets work.
- **Body:** 16 health (toughest), 8% slower.
- **Signature: Reboot (already in).** Once a run, a fatal hit restarts him at half health with a shockwave. Add: his placed weapons (floppies, the thermostat) last 25% longer.
- **Favorites:** Floppy Disk, Thermostat Wars, The TV Remote.
- **Feels like:** "This has been running since 2002 and it's fine."

### At a glance

| | Health | Speed | Reach | Signature | Wants you to... |
|---|---|---|---|---|---|
| Artie | 14 | normal | normal | Clocked In | hold ground, do errands |
| Dale | 10 | fast | normal | Breakaway | keep running |
| Marisol | 9 | normal | big | Office Hours | grab gems, choose well |
| Ben | 16 | slow | normal | Reboot | plant and let gadgets work |

---

## Later: Life Stages (like DRG's class mods)

Play a hero enough and you unlock a variant with a different start. Two each, unlocked by that hero's career level (shifts survived with them). Ideas only:
- **Artie:** *Middle Manager* (starts with Spreadsheet, errands give coins) / *Remote Worker* (starts with Headphones, faster, fewer health).
- **Dale:** *Team Mom* (Mom's Spaghetti start, heals the whole circle) / *Ref* (Dad Joke blasts stun).
- **Marisol:** *Defended* (starts with Podcast at 2x, five cards) / *Adjunct* (cheaper Lounge, fewer health).
- **Ben:** *Help Desk* (Remote start, Reboot twice) / *Server Room* (Thermostat start, slower and tougher).

## How it fits the 3D plan

- All numbers go in data files (`src/data/meta.js` for 2D, `dev/play-3d/data.js` for 3D) so Rami can tweak them.
- The 2D game has all four heroes today, so it's the fastest place to feel the difference. The 3D game gets hero select when the Meshy models land (Coach is the pilot), and it reads the same numbers.
- Voices are already per hero, so each signature can have its own spoken line later.

## First small step (once the direction is OK'd)

Build **Dale's Breakaway** in the 2D game. He's the most different from Artie, and you feel it in ten seconds of running. Playable test: pick the Soccer Dad, run in a straight line, feel him speed up, and bump through a few Bills. About one 60-minute sitting.

## Decisions for Rami, one at a time

1. Is the three-layer idea (body, signature, favorite weapons) the right direction?
2. Which hero's signature gets built first? (Suggested: Dale.)
3. Do the health numbers feel right (9 to 16), or keep everyone closer together?
4. Favorites as a lean (twice as often) or fully separate weapon pools like DRG?
5. Life Stages: yes later, or skip?
