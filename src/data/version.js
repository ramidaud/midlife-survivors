// Single source of truth for Midlife Survivors Version Tracking & Patch Notes (`src/data/version.js`).
// Older entries live in changelog-archive.js (opened only by What's New). Keep the newest 8 here; when a 9th is added, move the oldest one over to the top of the archive.
// Update `version`, `displayVersion`, `lastUpdated`, `build`, and prepend a `changelog` entry after each finished step!

const GAME_VERSION = {
  version: "2.55.83",
  displayVersion: "V. 2.55.83",
  lastUpdated: "Dec 24, 2026",
  codename: "Version Two",
  build: 501,
  changelog: [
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
    },
    {
      ver: "V. 2.55.77", date: "Dec 22, 2026", title: "Chain Reaction", where: "3D office",
      teaser: "Spark a toner flash, burst a cooler and hear the band change gears.",
      highlights: ["Reply All can trigger toner and cooler chain reactions.", "Department heads change the lighting and music at half health.", "A mint mark suggests a gap in a boss attack. Check your last three hits after work."]
    },
    {
      ver: "V. 2.55.76", date: "Dec 22, 2026", title: "After Hours", where: "3D office",
      teaser: "Follow the lights, catch a close call and compare your last two shifts.",
      highlights: ["Each department has its own lighting and sounds.", "Track a floor switch or objective and reroute around obstacles.", "Watch your employee react to close dodges and finishing blows. Compare highlights after a shift."]
    }
  ]
};

window.GAME_VERSION = GAME_VERSION;
