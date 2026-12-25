// Single source of truth for Midlife Survivors Version Tracking & Patch Notes (`src/data/version.js`).
// Older entries live in changelog-archive.js (opened only by What's New). Keep the newest 8 here; when a 9th is added, move the oldest one over to the top of the archive.
// Update `version`, `displayVersion`, `lastUpdated`, `build`, and prepend a `changelog` entry after each finished step!

const GAME_VERSION = {
  version: "2.55.97",
  displayVersion: "V. 2.55.97",
  lastUpdated: "Dec 25, 2026",
  codename: "Version Two",
  build: 517,
  changelog: [
    {
      ver: "V. 2.55.97", date: "Dec 25, 2026", title: "Gift card is a lottery scratch-off", where: "3D office",
      teaser: "The gift card is now a loud Office Lotto scratch-off ticket with a big winner moment.",
      highlights: ["Your gift is a scratch-off ticket. A coin scratches the foil off each prize, and every perk shows its own picture.", "Then the ticket stamps WINNER (or MEGA JACKPOT), confetti falls and your 401(k) deposit counts up. Tap the ticket to skip ahead.", "Reduced motion shows the finished ticket with no scratching, blinking or confetti."]
    },
    {
      ver: "V. 2.55.96", date: "Dec 25, 2026", title: "Compare the music mix", where: "3D office",
      teaser: "Add ?mix=classic to the 3D address to hear the band the way it played before Dec 22.",
      highlights: ["Add ?mix=classic to the 3D address for the older band mix: no rests after a boss falls, no call-and-answer breaks, no clear answers or curtain bows.", "The normal mix is unchanged. This is only for comparing the two by ear."]
    },
    {
      ver: "V. 2.55.95", date: "Dec 25, 2026", title: "Choose a department shows what you get", where: "3D office",
      teaser: "Each department card now has a little picture of its power, its charge cost and its promotion options.",
      highlights: ["Department cards show a tiny diagram of what the power does, how much it costs to charge, and which two perks a promotion offers.", "Promotion cards show a before and after, like Chain 3 Bills to 6 Bills."]
    },
    {
      ver: "V. 2.55.92", date: "Dec 25, 2026", title: "Evolutions keep their picture", where: "3D office",
      teaser: "Evolved weapons now show their own icon in your slots, and Office Gossip and Blackout finally have art.",
      highlights: ["After you evolve a weapon, its slot shows the evolution's own picture instead of the plain weapon drawing.", "Office Gossip and Blackout get pixel icons, so their level-up cards no longer look like the base weapon."]
    },
    {
      ver: "V. 2.55.91", date: "Dec 25, 2026", title: "Gift card slot machine, smaller floppy", where: "3D office",
      teaser: "Gift card reels show each perk's picture and land with sparks. Ben's floppy disk is half size.",
      highlights: ["Gift cards pull your upgrades on a slot machine. Every reel shows the perk's own picture, and the result glows, pops and bursts. Reduced motion turns the extras off.", "Ben's flying floppy disk is half its old size. Reach and damage are unchanged."]
    },
    {
      ver: "V. 2.55.90", date: "Dec 25, 2026", title: "Desk dividers and a fuller parking lot", where: "3D office",
      teaser: "Cubicle walls now stand between the desks, and the parking lot has more cars.",
      highlights: ["The cubicle dividers you can knock down now stand in the gaps between desks in the Bullpen, not out in the open aisles.", "The Parking Lot has ten more cars, parked along the west curb and filling the open bays."]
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
  ]
};

window.GAME_VERSION = GAME_VERSION;
