// Single source of truth for Midlife Survivors Version Tracking & Patch Notes (`src/data/version.js`).
// Older entries live in changelog-archive.js (opened only by What's New). Keep the newest 8 here; when a 9th is added, move the oldest one over to the top of the archive.
// Update `version`, `displayVersion`, `lastUpdated`, `build`, and prepend a `changelog` entry after each finished step!

const GAME_VERSION = {
  version: "2.55.92",
  displayVersion: "V. 2.55.92",
  lastUpdated: "Dec 25, 2026",
  codename: "Version Two",
  build: 511,
  changelog: [
    {
      ver: "V. 2.55.92", date: "Dec 25, 2026", title: "Evolutions keep their picture", where: "3D office",
      teaser: "Evolved weapons now show their own icon in your slots, and Office Gossip and Blackout finally have art.",
      highlights: ["After you evolve a weapon, its slot shows the evolution's own picture instead of the plain weapon drawing.", "Office Gossip and Blackout get pixel icons, so their level-up cards no longer look like the base weapon."]
    },
    {
      ver: "V. 2.55.89", date: "Dec 25, 2026", title: "One career for 2D and 3D", where: "Classic and 3D",
      teaser: "Your coins, shop ranks and unlocks are now shared between the classic game and the 3D office.",
      highlights: ["The first time you open 3D, your classic and 3D saves are backed up and combined into one career.", "Coins you earn or spend in either game change the same wallet.", "Older 3D saves keep the larger of the two coin totals, so nothing is counted twice."]
    },
    {
      ver: "V. 2.55.88", date: "Dec 25, 2026", title: "Ben's floppy has its own card", where: "3D office",
      teaser: "Ben's weapon card, loadout and title screen now say Floppy Disk instead of TV Remote.",
      highlights: ["The Coldwar Cowboy's starting weapon shows a floppy icon and the name Floppy Disk everywhere you read it.", "Its upgrade card is called Bigger Disk Drive for Ben. Other heroes still get the TV Remote."]
    },
    {
      ver: "V. 2.55.87", date: "Dec 25, 2026", title: "Ben throws a floppy disk, clear city view", where: "3D office",
      teaser: "The Coldwar Cowboy's boomerang is now a floppy disk, and the Executive windows show one skyline.",
      highlights: ["Ben's starting weapon flies out as a spinning floppy disk and comes back.", "The Executive office skyline no longer has window frames painted in, so you no longer see a double set of panes."]
    },
    {
      ver: "V. 2.55.86", date: "Dec 25, 2026", title: "Easier to read hits and weapons", where: "3D office",
      teaser: "Small numbers pop above enemies you hit, the Water Cooler pulls harder, and defeats hop and twirl.",
      highlights: ["Small cream numbers float up from an enemy when it takes a hit. Add ?hits=0 to the address to turn them off.", "The Water Cooler pulls Bills in much harder. A speech bubble over a Bill means it is stuck gossiping, and an ink drop means the Toner Cartridge stained it.", "Combat rings are softer with less hard outline, and toner footprints are fainter. Add ?soft=0 for the old rings.", "Defeated Bills hop and twirl a moment before they burst. Add ?defeat=old for the quick pop."]
    },
    {
      ver: "V. 2.55.85", date: "Dec 25, 2026", title: "Real rolling chairs, pedals you stand on, playtest fixes", where: "3D office",
      teaser: "The Executive Swivel launches actual rolling office chairs, and pedals now hold you up.",
      highlights: ["The Rolling Office Chair weapon now sends out the swivel chair with wheels, not a folding chair.", "When you step on a pedal you stand on top of it, boots on the plate, and hop as you press it. A message says what the pedal did.", "The opening lobby cart leaves after you visit it, and only one map sign stands by reception.", "District contracts start by themselves after a few seconds in the room, and their heads take about twice as long to beat.", "Interns chase at your current speed, the Energy Drink glow and trail are back, and the Grad Student speaks again.", "Phone defeats stamp a lost-signal symbol with no box. Your New Boss waits beside the copier, not inside it."]
    },
    {
      ver: "V. 2.55.84", date: "Dec 25, 2026", title: "Easier to find the leaderboard", where: "Title screen",
      teaser: "The LEADERBOARD button is bigger and opens on the Midlife board.",
      highlights: ["The button on the title screen is larger, with a teal fill.", "It opens on the Midlife board, which has the most scores. The tabs still switch to Full Life and All-Time."]
    },
    {
      ver: "V. 2.55.83", date: "Dec 24, 2026", title: "Lighter start", where: "Classic game",
      teaser: "Older patch notes now load only when you open What's New.",
      highlights: ["The game's first download is about 15% smaller.", "What's New still shows every past version, and falls back to the newest few if you're offline."]
    },
    {
      ver: "V. 2.55.82", date: "Dec 24, 2026", title: "Faster start", where: "Classic game",
      teaser: "The classic game spends less time preparing its art before the title screen.",
      highlights: ["Props are matched to the game palette with far less work, so the first screen appears sooner.", "The art looks exactly the same."]
    },
    {
      ver: "V. 2.55.81", date: "Dec 23, 2026", title: "Classic and 3D, linked", where: "Title screens",
      teaser: "The classic game now has a way into the 3D office, and the 3D office has a way back.",
      highlights: ["New TRY THE 3D PREVIEW link under PUNCH IN opens midlifesurvivors.com/3d/.", "The 3D title has a Back to classic link, and a Play classic button if the office can't open.", "3D progress stays in its own save and never touches your classic save."]
    }
  ]
};

window.GAME_VERSION = GAME_VERSION;
