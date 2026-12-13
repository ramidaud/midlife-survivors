# Midlife Survivors: Short Mode, Achievements & New Jokes

**Design draft for Rami** — a ~15-minute Speed Midlife mode, ~28 achievements, run-history/evolution gallery, Annual Checkup replacements, plus copy-paste Dad Joke and death-line pools keyed to the live data files.

**Sources:** [github.com/ramidaud/midlife-survivors](https://github.com/ramidaud/midlife-survivors) · [Playtest (GitHub Pages)](https://ramidaud.github.io/midlife-survivors/)

---

## Table of contents

1. [Overview](#1-overview)
2. [Speed Midlife (Short Mode)](#2-speed-midlife-short-mode)
3. [Daily Challenge](#3-daily-challenge)
4. [Achievements](#4-achievements)
5. [Run history, gallery & Checkup replacements](#5-run-history-gallery--checkup-replacements)
6. [Dad Jokes](#6-dad-jokes)
7. [Death lines](#7-death-lines)
8. [Open questions for Rami](#8-open-questions-for-rami)

---

## 1. Overview

### Why this doc

> **Playtest + source:** Full Career (40→100 at 1 min/year) is a strong endgame, but early sessions feel short, coins land ~25k in under a minute, rarity labels on level-ups are cryptic, and Dad Joke bubbles vanish mid-swarm. This page specs shorter loops, meta hooks, and sharper copy without mean health jokes.

All paths below plug into systems already in the repo: `PLAYER` / `SPAWNING` / `INTENSITY`, evolutions in `upgrades.js`, bosses in `enemies.js`, meta save in `meta.js`, lower-thirds in `ui.js`, leaderboard in `leaderboard.js`.

### Suggested ship order

1. **Speed Midlife mode flag** — Title toggle + `secondsPerYear` / spawn multipliers. Biggest addiction win for playtests.
2. **Joke bubble + rarity UX** — Raise bubble depth/hold; plain rarity labels (Common / Rare / Evolution). Quick clarity.
3. **Annual Checkup replacement pool** — Stop maxed filler; keep late level-ups interesting.
4. **Achievements + toast** — Meta save field + hooks on existing events.
5. **Fresh joke / death copy** — Drop arrays into `weapons.js` / `deaths.js`; stage-aware pools optional.
6. **Daily challenge + gallery** — After short mode is stable; separate board and Extras screens.

### Tone guardrails

- Warm, specific, midlife — never mean about bodies, diabetes, weight, or mental health.
- Donut / pizza jokes stay about timing and temptation, not shame.
- Keep speech-bubble lines ≈60 characters so they fit like existing Dad Jokes.

---

## 2. Speed Midlife (Short Mode)

A titled run mode beside Full Career. Same loop, compressed calendar so a lunch break can hit a boss arc and a score post.

| | |
|---|---|
| **Pitch name** | Speed Midlife (aka Decade Dash) |
| **Target length** | ~12–18 real minutes |
| **Age span** | 40 → 55 (default) or pick a Decade Dash 50→65 / 60→75 |
| **Win** | Beat the mode boss, or survive to `endAge` |
| **Lose** | Same HP death + death lines |

### Concrete timing

| Knob | Full Career (now) | Speed Midlife |
|---|---|---|
| `secondsPerYear` | 60 | 15 (4× clock) |
| Default span | 40→100 (~60 min) | 40→55 (~15 min) |
| Bosses in default | 7 milestones | 45 PR + 52 Mortgage only |
| XP firstLevel / growth | 8 / 1.35 | 6 / 1.28 (more picks in short run) |
| Spawn everyMs blend | as waves | ×0.85 on top of age curve |
| Pack size | ageCurve | +1 flat (min 2 at start) |
| Swarm event gap | 80s→35s | ×0.7 |
| Coin yield | compound tiers | ×0.35 then bank (anti-25k-in-1-min) |
| Retirement @80 | +15k auto | N/A in default Speed |

> **Coin fix:** Playtest ~25k coins in under a minute is too rich for meta shop. Speed mode should use `coinMult: 0.35` and Full Career should consider capping early compound (e.g. no `streakBonus` before age 50, or `dividendEveryYears` only after first boss).

### Boss & spawn map (default 40→55)

| Real ~min | Age | Event |
|---|---|---|
| 0:00 | 40 | Bills drip; tip start |
| ~1:15 | 45 | Boss: Performance Review |
| ~3:00 | 52 | Boss: 30-Year Mortgage |
| ~3:45 | 55 | Mode clear: bonus chest + score post |

Decade Dash variants shift the window: 50→65 includes Midlife Crisis V8 at 60; 60→75 includes HOA at 70; 80→92 is Senior Sprint (Pickleball at 90, no Father Time).

### Title screen & saves

1. **Title main row** — Segmented or two CTAs: `START FULL CAREER` | `SPEED MIDLIFE`. Keep character cards shared.
2. **Extras → Mode** — Speed span picker: 40–55 / 50–65 / 60–75 / Senior Sprint 80–92. Store `meta.runMode` + `meta.speedSpanId`.
3. **Save / Resume** — Reuse `midlife_survivors_active_run_v1` but stamp `runMode`. Resume banner shows SPEED or FULL. Do not mix modes mid-run.
4. **Leaderboard** — Separate boards: `scores` (full) vs `scores_speed` (and optional `scores_daily`). Score formula can keep years×1000 but years are fewer — add `speedClearBonus: 8000` on clear.

### Files / constants to touch

| File | Change |
|---|---|
| `src/data/player.js` | Add `SPEED_MODES` table: id, startAge, endAge, secondsPerYear, coinMult, xpGrowth, bossAllowlist |
| `src/data/enemies.js` | No HP rewrite; bossAllowlist filters spawnBoss list in main.js |
| `src/data/swarms.js` | Optional `speedIntensity` multipliers or read `meta.runMode` in ageCurve callers |
| `src/data/pickups.js` | Speed XP: firstLevelXp 6, growth 1.28; or override in beginFreshRun |
| `src/data/meta.js` | `runMode`, `speedSpanId` in loadMeta/saveMeta defaults |
| `src/data/leaderboard.js` | `tableSpeed`, `speedClearBonus`; lbSubmit picks table by mode |
| `src/main.js` | Apply mode on beginFreshRun; endAge win; coinMult in collectCoin; filter bosses |
| `src/ui.js` | Title CTAs, resume label, GO score board switch, rarity label pass |
| `src/leaderboard.js` | `computeRunScore` mode branch; fetch/post table name |

```js
// src/data/player.js (add)
window.SPEED_MODES = {
  default: {
    id: "speed_40_55",
    name: "Speed Midlife",
    startAge: 40,
    endAge: 55,
    secondsPerYear: 15,
    coinMult: 0.35,
    xp: { firstLevelXp: 6, growth: 1.28, stepXp: 3 },
    spawnEveryMult: 0.85,
    packBonus: 1,
    swarmGapMult: 0.7,
    bosses: ["performanceReview", "mortgageRefinance"],
    clearBonusCoins: 8,
  },
  // … decadeDash50, decadeDash60, seniorSprint
};
```

---

## 3. Daily Challenge

One seeded short run per UTC day. Same Speed Midlife rules (~15 min), but character + modifier are fixed so the board is comparable.

| | |
|---|---|
| **Seed** | `YYYY-MM-DD` → mulberry32; drives enemy mix weights + which modifier |
| **Character** | Hash day % 3 → 9-to-5er / Soccer Dad / Grad Student (force unlock for the run only) |
| **Board** | `scores_daily` with `day` column; one post per name per day |
| **UI** | Title → Daily Challenge card showing today's modifier name |

### Modifier pool (rotate by seed)

| Id | Name | Effect |
|---|---|---|
| quietHours | Quiet Hours | Spam Likely dashSpeed −25%; Bills overdueAfterMs −2s |
| openOffice | Open Office | Pack size +1; magnet −20% |
| doubleBooked | Double-Booked | Calendar Invite weight ×2 in mix |
| sugarFree | Sugar-Free Monday | No Donut spawns; pizza heal +1 |
| inboxZero | Inbox Zero | Reply-All HP −2; gem XP ×1.15 |
| earlyBird | Early Bird | Start age 48 inside Speed span; +1 free perk |

Implement as `src/data/daily.js` + `applyDailyModifier(stats, enemiesCopy)` called from `beginFreshRun`. Do not mutate global `ENEMIES` permanently — clone for the run.

---

## 4. Achievements

Funny midlife names, hooked to systems that already fire in `main.js` / `ui.js`. Rewards are mostly coins + cosmetics (title flair, speech-bubble color, plant tint) so they do not break balance.

| Id | Name | Unlock | Reward |
|---|---|---|---|
| firstCoffee | Per My Last Email | Kill 50 Bills in one run | +3k |
| overduePro | Past Due Professional | Trigger 10 Late Fee splits | +2k |
| dontAnswer | Do Not Disturb | Survive a Spam Likely dash without taking dmg | Bubble skin: muted phone |
| sugarSidestep | Stronger Than Glaze | Get slowed by a Donut then heal with pizza | +2k |
| sockRisk | The Sock Incident | Die to Back Twinge once | Cosmetic: ice pack hat |
| replyAllSurvivor | Leave This Thread | Kill a Reply-All Chain | +4k |
| ghostedThought | Solid Advice | Kill a 3 AM Thought while solid | +3k |
| declineMeeting | This Could Have Been An Email | Dodge 20 Calendar Invites (near-miss) | +3k |
| muteFailed | Mute Failed | Kill a Group Chat after it types | +3k |
| showYourWork | Show Your Work | Kill Math Homework | +4k |
| q3Met | Exceeds Expectations | Beat Performance Review | +5k + decade flair |
| escrowHero | Initial Here | Beat 30-Year Mortgage | +6k |
| keepTheSedan | Keep The Sedan | Beat Midlife Crisis V8 | +8k |
| grassLegal | 0.2 Inches Legal | Beat HOA President | +8k |
| vested | Fully Vested | Reach Age 80 (retirement payout) | +10k + Title: Early Bird |
| kitchenDink | Kitchen Violation | Beat Pickleball Champ | +12k |
| centenarian | Shake Death's Hand | Touch Father Time at 100 | +25k + certificate flair |
| coldBrewed | Concentrate | Unlock Cold Brew evolution | +5k |
| punStorm | Unhinged | Unlock Pun Storm | +5k |
| boundaries | Healthy Boundaries | Unlock Healthy Boundaries evo | +5k |
| smartTv | Lost The Remote | Unlock Smart TV | +5k |
| pivot | Pivot Table Of Doom | Unlock Pivot Table | +5k |
| binge | One More Episode | Unlock Binge Mode | +5k |
| allEvos | Fully Evolved Adult | Unlock all 6 evolutions (lifetime) | +20k + gallery badge |
| soccerDad | Orange Slice Logistics | Clear a run as Soccer Dad to age 50+ | +5k |
| nightOwl | Seminar Survivor | Clear a run as Grad Student to age 50+ | +5k |
| taxSeason | April Is Coming | Survive Tax Season swarm | +3k |
| plantDad | Breakroom Forager | Smash 25 plants lifetime | Pizza magnet +10% once |
| shopRat | Maxed The Match | Max Employer Match shop rank | Title flair: Matched |
| speedClear | Lunch Break Legend | Clear Speed Midlife once | +8k + unlock Daily Challenge |

### Implementation notes

1. Add `src/data/achievements.js`: `{ id, name, desc, test, reward }`.
2. Extend meta save: `achievements: { unlocked: {}, progress: {} }` inside `midlife_survivors_save_v1`.
3. `window.unlockAchievement(id)` in main.js: idempotent, `saveMeta`, `sfx('levelUp')`, lower-third toast `badge: ACHIEVED`.
4. Hooks: `damageBill` kill branch, `spawnSwarm` survive timer, `spawnBoss` defeat, evolution `apply`, `collectPizza`, shop buy, mode clear, `showGameOver`.
5. UI: Extras → Achievements grid (locked = silhouette + hint). Pause can show progress pips.
6. Do not gate core weapons behind achievements; cosmetics and coins only.

```js
// meta.js loadMeta merge
achievements: parsed.achievements || { unlocked: {}, progress: {} },

// toast
window.showLowerThird("win", "ACHIEVED", def.name + " — " + def.desc, 4000);
```

---

## 5. Run history, gallery & Checkup replacements

### Run history + evolution gallery

Light meta screen under Extras. Not a full stats platform — just enough to make evolutions feel collectible and deaths feel story-like.

- `meta.runHistory`: last 15 runs `{ age, mode, char, kills, coins, cause, evos[], ts }` written in `showGameOver`.
- Evolution Gallery: 6 slots; fill silhouette when `meta.achievements` or `meta.evosSeen` records that evo at least once.
- Optional: tap an evo to see which passive + weapon rank it needs (reuse upgrade `text`).
- Files: `meta.js` schema, `ui.js` Extras view, one write in `showGameOver`.

### Replace Annual Checkup filler

> **Problem:** `annualCheckup` has `maxRank: 99` and no `when`, so late level-ups become endless +3 HP. Fine as a safety net once — dull as the only card.

Proposed replacement pool (rotate into the 3-card offer when weapon/passive ranks are mostly capped):

| Id | Name | Effect | Cap |
|---|---|---|---|
| leftoverFriday | Leftover Friday Pizza | Instant +5 HP; small magnet pulse | 6 |
| ptoDay | PTO Day | Clear all non-boss enemies once | 3 |
| fannyPack | Fanny Pack | Vacuum all gems/coins on screen | 4 |
| standingDesk | Standing Desk | +8% speed for 45s (buff) | 5 |
| calendarBlock | Focus Block | +25% damage 30s | 5 |
| hrSnack | HR Appreciation Snacks | +2 max HP (no huge stack) | 8 |

Keep one `annualCheckup` at maxRank 3 only. When the offer pool would be empty, draw from this Late-Career Consumable set (`isConsumable: true`) instead of infinite checkups. Prefer showing at most one consumable per level-up screen.

### Quick UX fixes (from playtest)

- Dad Joke bubble: raise depth above swarm tags (depth 30+), holdMs 2800, scale up with `largeCaptions`, optional pause-time slowmo 0.4s on joke fire.
- Level-up rarity: map `isEvolution` → gold EVOLUTION, unlocks → UNLOCK, ranks → UPGRADE, consumables → BOOST — drop cryptic Tier jargon.
- Coin economy: soft-cap early compound streakBonus until age 50; review dividendEveryYears against Speed coinMult.

---

## 6. Dad Jokes

### Existing lines to replace first

Weakest / generic in `weapons.js` — swap these for stage-aware lines below:

- Hi Hungry, I'm Dad!
- Working hard or hardly working?
- It's not the heat, it's the humidity!
- Looks like rain... we really needed this.
- We're making great time on this drive!
- In my day, coffee cost a nickel! (overused senior trope)

**Keep:** thermostat, resting eyes, ibuprofen, load-bearing drywall, Medicare Part B, Bermuda grass.

### New pools (copy-paste)

Suggested shape: keep `lines` as global fallback; add `linesByStage` keyed like `stages.js` ids. In `fireDadJoke`, prefer stage pool, else age bracket, else `lines`.

```js
// Drop into WEAPONS.dadJoke (weapons.js)
linesByStage: {
  office: [ // 40s — Open-Plan Office
    "Per my last email… and the twelve before that!",
    "The microwave has claims on that leftover.",
    "If you're free at 4:58, you're not free.",
    "Reply-all is a lifestyle, not a button.",
    "My standing desk is sitting today.",
    "This meeting could've been a calendar decline.",
    "Breakroom coffee: burnt, beloved, mandatory.",
    "I brought a mug. Do not touch the mug.",
    "Synergy? I thought we fired synergy.",
    "Parking garage cardio counts as steps!",
  ],
  hospital: [ // ~44–49 — St. Deductible
    "Out-of-network is just Latin for surprise.",
    "The pager knows when you sit down.",
    "Jell-O is not a personality, but it's dinner.",
    "3 AM: baby's fine. I'm negotiating with time.",
    "Copay first, existential dread second.",
    "Vinyl chairs: where backs go to complain.",
    "We packed the bag. Twice. Still forgot the charger.",
    "Sleep is a rumor we tell coworkers.",
  ],
  home: [ // 50s — Suburban Home
    "LEGO: the original home security system.",
    "Carpool math beats Common Core math.",
    "The water heater knocks in Morse for money.",
    "Homework help: I too am discovering fractions.",
    "Snack schedule is my Magnum Opus.",
    "If the minivan is rocking, it's the car seats.",
    "Yard work: where weekends go to retire.",
    "We own a house! The house also owns us.",
    "Lost a sock. Gained a mystery.",
    "Thermostat wars: Geneva Conventions apply.",
  ],
  social: [ // 60s — Social Courtyard
    "Rain check #4 still counts as friendship.",
    "Splitting the check evenly is a contact sport.",
    "Group chat: 47 unread, 0 plans.",
    "9 PM is the new midnight, and I honor it.",
    "Tapas: paying rent for three olives.",
    "Let's pencil that in… in disappearing ink.",
    "Adult friendships: RSVP optional, guilt included.",
    "I muted the chat. It evolved.",
    "Dinner at 6:45? That's when cancellations hatch.",
    "We should do this more often! (annually)",
  ],
  senior: [ // 80+ — Sunset Palms
    "Early-bird buffet: cardio before soup.",
    "Pickleball: where knees file HR complaints.",
    "HOA newsletter: gripping seasonal content.",
    "If we leave now, we beat the 4:00 seating.",
    "My hip is a better forecast than the app.",
    "Bingo is not a contact sport. Allegedly.",
    "Scam call? Ask them to hold for my attorney.",
    "Part D: the final dungeon crawl.",
    "Visor on. Knees braced. Let's dink.",
    "Father Time can take a number.",
  ],
},
// Optional ageBracket fallback if stage is auto-shifting mid-joke:
lines40s: [ /* reuse office */ ],
lines50s: [ /* reuse home */ ],
lines60s: [ /* reuse social */ ],
lines80s: [ /* reuse senior */ ],
```

### Bubble readability

- `showPlayerSpeechBubble`: depth 30, stroke thicker, hold 2800ms (punStorm: still show line every other pulse).
- During swarms, pin bubble to HUD lower-third joke slot instead of world space (toggle in a11y).
- Respect `largeCaptions` — already in `DEFAULT_ACCESSIBILITY`.

---

## 7. Death lines

### New death lines (keyed)

Append into `window.DEATHS` in `src/data/deaths.js`. Voice: warm, specific, never mean. Keys match `hurtPlayer` / `showGameOver` killer ids.

```js
// Additional lines — merge into existing arrays
bill: [
  "Autopay blinked. So did you.",
  "The envelope said FINAL. It meant it.",
  "Itemized into the next life.",
],
lateFee: [
  "$35 never looked so athletic.",
  "Midnight plus one minute: legend status.",
  "Overdue fees held a reunion on your lawn.",
],
spamCall: [
  "Extended warranty found your soft spot.",
  "Unknown number. Known outcome.",
  "Dinner time is peak ambush hour.",
],
snackAttack: [
  "The kitchen light won the staring contest.",
  "Midnight snack committee overruled you.",
  "Glaze happened. Momentum did not.",
],
backTwinge: [
  "A polite sneeze. An impolite spine.",
  "The sock was not worth it. It never is.",
  "Wrong pillow. Right away, consequences.",
],
officeGossip: [
  "Reply All: the final form of cardio.",
  "CC'd into a plot you didn't audition for.",
  "Thread length exceeded life expectancy.",
],
threeAmThought: [
  "2009 called. It brought slides.",
  "The stove was fine. You were not.",
  "Inbox zero? Try brain zero.",
],
calendarInvite: [
  "Recurring forever: the silent killer.",
  "Back-to-back, then flat.",
  "Accepted on accident. Lived on purpose. Briefly.",
],
groupChat: [
  "Who's bringing ice? History will remember.",
  "412 reactions. Zero exits.",
  "Muted in app. Unmuted in fate.",
],
mathWorksheet: [
  "New Math: same kid, new rules, old parent.",
  "Two trains left. You stayed.",
  "Showing work required. Work declined.",
],
performanceReview: [
  "Q3 synergy remains undiscussed.",
  "PIP stood for Please Immediately Panic.",
  "Five-year plan loading… error.",
],
mortgageRefinance: [
  "Page 83 wanted an initial. You gave up.",
  "APR did cardio around you.",
  "Escrow ate the last hit point.",
],
midlifeCrisis: [
  "Leather jacket: approved. Knees: pending.",
  "The V8 had a better exit strategy.",
  "Podcast mic on. Common sense off.",
],
hoaPresident: [
  "Trash cans: 4 minutes late to glory.",
  "Eggshell was never on the palette.",
  "The ruler does not negotiate.",
],
retirementBoss: [
  "Password hint: your first pet's Wi-Fi.",
  "Slideshow outlasted the retiree.",
  "RMD math without coffee: classified hazard.",
],
pickleballChamp: [
  "Muriel sends her regards. And a visor.",
  "Dink shot: small ball, big feelings.",
  "Line call disputed. Hamstring settled it.",
],
// optional generic fallback if killer key missing
fallback: [
  "Midlife called. You picked up.",
  "The actuarial tables were undefeated today.",
  "Form W-40 filed itself.",
],
```

### Stage-label-aware variants

Optional: when `getActiveStage().labels[kind]` differs, append or swap one line so Hospital/Home/Social/Senior deaths match the sticker the player saw.

```js
// e.g. deathsByStage.hospital.bill
"The co-pay had better cardio than you.",
"Deductible cleared. You did not.",
// home.bill
"Tuition due. Courage overdue.",
"LEGO: small brick, big campaign.",
// social.bill
"Splitting evenly split you.",
"Flake energy, final form.",
// senior.bill
"Part D co-pay completed the combo.",
"HOA special assessment: very special.",
```

Hook in `showGameOver`: `const stageKey = getActiveStage(currentAge, meta).id;` then `DEATHS_BY_STAGE[stageKey]?.[killer] || DEATHS[killer]`.

---

## 8. Open questions for Rami

- Default Speed span 40→55 only, or ship Decade Dash pickers on day one?
- Should Daily Challenge unlock after first Speed clear, or always visible?
- Consumable level-ups: pause the swarm (current level-up pause) or instant cast?
- Any jokes/deaths to veto before merge?
