// Music tracks (Nov 5): made by Rami in Google Flow Music (Lyria 3.5), trimmed and evened out by Claude.
// Mix pass (Nov 5, Rami: "seriously overwhelming"): in-run music sits well under the effects.
// Tweak freely: vol (0 to 1), the ages where the office music changes, and fade times in seconds.
// To try a different take, swap the file and keep the name. The code-made groove plays if a file can't load.
// Beat audio (Dec 15, Rami: "keep the beat lab the foundation for all the sounds"). Plan: docs/plans/beat-audio.md.
//   bpm, beat0  = the track's tempo and where its first beat falls (seconds), measured from the file.
//   loopBars    = how many whole bars play before the track jumps back to its first beat. It ends before the fade-out,
//                 on a multiple of 4 bars, so the loop never slips off the beat.
//   key         = five notes (MIDI numbers, 60 = middle C) that sound right over the track, for sounds that play in key.
window.MUSIC = {
  ver: 2,
  tracks: {
    title:  { file: "assets/audio/music/title.mp3",          vol: 0.45, bpm: 105.03, beat0: 0.027, loopBars: 72, key: [62, 65, 67, 69, 72] },
    calm:   { file: "assets/audio/music/office-1-calm.mp3",  vol: 0.28, bpm: 125.99, beat0: 0.052, loopBars: 88, key: [66, 68, 70, 73, 75] },  // ages 40 to 49
    busy:   { file: "assets/audio/music/office-2-busy.mp3",  vol: 0.28, bpm: 119.99, beat0: 0.014, loopBars: 68, key: [60, 63, 65, 67, 70] },  // ages 50 to 57
    chaos:  { file: "assets/audio/music/office-3-chaos.mp3", vol: 0.3,  bpm: 120.01, beat0: 0.081, loopBars: 84, key: [61, 63, 68, 70, 73] },  // 58 and up: the power-fantasy years
    boss:   { file: "assets/audio/music/boss.mp3",           vol: 0.32, bpm: 102.52, beat0: 0.445, loopBars: 68, key: [60, 63, 65, 67, 70] },   // while a birthday boss is on screen
    lounge: { file: "assets/audio/music/lounge.mp3",         vol: 0.32, bpm: 85.00,  beat0: 0.024, loopBars: 56, key: [60, 63, 65, 67, 70] },   // Student Lounge open
    retire: { file: "assets/audio/music/retire-party.mp3",   vol: 0.45, bpm: 90.04,  beat0: 0.057, loopBars: 56, key: [61, 63, 65, 68, 70] }   // the HAPPY RETIREMENT screen
  },
  // Office Band (Dec 15, beat audio step 6): a song made only from the game's own sounds, picked in 3D Settings > Music.
  // It starts as a kick (a wall bonk) and a bass line at 40 and adds a layer at each age below, like the office filling up.
  // Every sample is retuned or cut short to fit. Tweak the ages, volumes or tempo freely.
  band: {
    bpm: 120, key: [57, 60, 62, 64, 67],   // A minor pentatonic, the 2D game's old groove
    vol: 0.5,
    // 3D rhythm sections. The original desk instruments and all live sections share this clock.
    setlist: {
      fun:    {name:'Mandatory Fun', file:'assets/audio/music/mandatory-fun.mp3', vol:1.3},
      rock:   {name:'Quarterly Apocalypse', file:'assets/audio/music/quarterly-apocalypse.mp3', vol:1.29},
      coffee: {name:'Existential Coffee Break', file:'assets/audio/music/existential-coffee-break.mp3', vol:1.3},
      afterHours: {name:'After Hours', file:'assets/audio/music/after-hours.mp3', vol:1.3}
    },
    auto: {openingSeconds:8, breakSeconds:16},
    setBars: 16,
    files: { kick: "assets/audio/sfx/sfx-wall-bonk-3.mp3", snare: "assets/audio/sfx/sfx-paper-rip.mp3",
             hats: "assets/audio/sfx/sfx-xp-gem-2.mp3", buzz: "assets/audio/sfx/sfx-phone-buzz.mp3", chime: "assets/audio/sfx/sfx-phone-chime.mp3" },
    roots: { hats: 81, chime: 69 },       // the note those two files already play
    ages: { snare: 46, hats: 52, buzz: 56, melody: 60 },
    bass: [110, 110, 220, 110, 131, 131, 262, 131, 147, 147, 294, 147, 165, 147, 131, 98],   // Hz, one per eighth note, played an octave down
    melody: [0, -1, 2, -1, 3, -1, 4, 3, 2, -1, 1, -1, 0, -1, -1, -1]                       // notes of the key per sixteenth, -1 = rest
  },
  stings: {
    levelUp:  { file: "assets/audio/sting/level-up.mp3",  vol: 0.35, minGapMs: 20000 }, // at most every 20 s; the beep covers the rest
    gameOver: { file: "assets/audio/sting/game-over.mp3", vol: 0.6 }
  },
  office: { busyAt: 50, chaosAt: 58 },
  switchFade: 1.2,   // seconds the old track takes to fade when the music changes (a boss arrives, you turn 50). The new one starts on the next bar line.
  loopFade: 0.06,    // a tiny blend where a track jumps back to its first beat, so the seam never clicks
  pauseLevel: 0.3,   // music volume while paused or picking a level-up card
  stingDuck: 0.5,   // music volume under a sting
  // Where each sound lands (step 2, Dec 15). 16 = next sixteenth note, 8 = eighth, 4 = beat, 1 = start of the next bar,
  // 0 or no line = right away (feedback you need instantly, like getting hurt). Every new sound gets a line here.
  // Step 5 (Dec 15): the big moments land on the next beat: level up, a chest, a Dad Joke (the groan ring and the voice),
  // a boss arriving or going down. The boss music itself still changes on a bar line.
  snap: { hit: 16, billPaid: 16, shoot: 16, gem: 16, coin: 8, hurt: 0, bossWarning: 0, weaponUpgrade: 16, evolvedHit: 16,
          levelUp: 8, sting: 4, chestOpen: 4, dadJoke: 4, voice: 4, bossSpawn: 4, bossDefeat: 4,
          officeRelay: 16, officeRoom: 16, officeElite: 16, officeFinish: 16, officeSlip: 0,
          pop: 16, ding: 16, pickup: 8, whoomp: 4 },   // 3D sounds (dev/play-3d/defeats.js): a Bill popping, a gem, a loot pickup, PTO Day
  // The longest a moment may wait for its beat (seconds). Menu clicks use the level-up sound, so it never waits long.
  waits: { levelUp: 0.3, sting: 0.6, chestOpen: 0.6, dadJoke: 0.6, voice: 0.6, bossSpawn: 0.6, bossDefeat: 0.6, whoomp: 0.6 },
  voiceDuck: 0.4,    // music volume while a hero tells a Dad Joke out loud
  // The note each recording already plays (MIDI number, one per take), so it can be retuned to the song's key.
  // Gems climb the song's scale while you chain them; coins do the same, a step at a time.
  roots: { gem: [103, 81], coin: [95] },
  maxWait: 0.13,     // seconds a sixteenth-note sound may wait before it just plays
  maxPerStep: 3      // copies of one sound on the same sixteenth: 40 hits become one clean hit
};
