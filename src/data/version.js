// Single source of truth for Midlife Survivors Version Tracking & Patch Notes (`src/data/version.js`).
// Older entries live in changelog-archive.js (opened only by What's New). Keep the newest 8 here; when a 9th is added, move the oldest one over to the top of the archive.
// Update `version`, `displayVersion`, `lastUpdated`, `build`, and prepend a `changelog` entry after each finished step!

const GAME_VERSION = {
  version: "2.55.86",
  displayVersion: "V. 2.55.86",
  lastUpdated: "Dec 25, 2026",
  codename: "Version Two",
  build: 504,
  changelog: [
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
    },
    {
      ver: "V. 2.55.80", date: "Dec 22, 2026", title: "Weapon Lab", where: "3D office",
      teaser: "Try six weapons in the lab and spend your 401(k) on permanent stat upgrades.",
      highlights: ["Compare base and evolved hits in practice.", "Earn 15 assignment stamps, including Chair Meeting.", "Check the latest cloud backup at Pause.", "Phones pause after a long stall and trim effects under sustained load."]
    },
    {
      ver: "V. 2.55.79", date: "Dec 22, 2026", title: "Office Legends", where: "3D office",
      teaser: "Break up a flank, earn gold on your favorite tool and hear the band play each boss out.",
      highlights: ["Turn on 3D cloud backup in Employee File to continue a shift on another device.", "Earn mastery trim for all 15 weapons. Practice runs preview each goal.", "Lure a pair of flanking Bills away with the cooler.", "Each department ends with a different burst and a final Office Band riff."]
    },
    {
      ver: "V. 2.55.78", date: "Dec 22, 2026", title: "Fusion Files", where: "3D office",
      teaser: "File seven weapon recipes and hear the Office Band answer a crowd clear.",
      highlights: ["Open Employee File to import 2D career progress from this device or Google.", "Look for perk pairings and check Fusion Files in Pause or the shift report.", "Four elite Bills bring new moves and musical cues.", "Sprinklers short out and burning paperwork can start the shredder."]
    }
  ]
};

window.GAME_VERSION = GAME_VERSION;
