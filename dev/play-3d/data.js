// Gameplay values in original pixels and milliseconds. Source paths are relative to src/data/.
window.OFFICE = {
  pixels: 80, // whole-game-3d.md, pixels per metre
  player: {speed:230, hp:12, mercy:550, size:32,
    jogAfter:4, jogSpeed:1.08, jogGrace:.35,
    showStill:3, showClean:6, showKills:5, showGap:10}, // show-offs (Rami, Dec 15): still 3 s, no hit 6 s, 5 kills in those 6 s, 10 s apart.
    // docs/plans/artie-moves.md: seconds walking clean, speed, stop grace // player.js PLAYER speed, maxHp, hurtCooldownMs, size
  bill: {speed:84, hp:3, damage:1, size:24}, // enemies.js ENEMIES.bill
  coffee: {every:650, speed:440, range:480, damage:1, size:12}, // weapons.js WEAPONS.coffeeSplash
  gem: {xp:1, size:10, color:0x5fb3f0, radius:110, speed:380}, // pickups.js PICKUPS.wisdomGem
  level: {first:8, growth:1.35, step:4}, // pickups.js LEVELING firstLevelXp, growth, stepXp
  // Step 3. modes.js RUN_MODES.midlife, enemies.js ENEMIES and SPAWNING.waves
  secondsPerYear:45,
  lateFee:{speed:125,hp:1,damage:1,size:18},
  overdue:{overdueAfterMs:11000,overdueEarlyMs:14000,overdueEarlyUntilAge:43},
  spawn:{max:300, waves:[
    {"minAge":40,"everyMs":1400,"mix":[["bill",10]]},
    {"minAge":42,"everyMs":820,"mix":[["bill",7],["spamCall",3],["snackAttack",1]]},
    {"minAge":43.5,"everyMs":700,"mix":[["bill",6],["spamCall",3],["snackAttack",2]]},
    {"minAge":45,"everyMs":520,"mix":[["bill",5],["spamCall",3],["snackAttack",2],["calendarInvite",2]]},
    {"minAge":50,"everyMs":380,"mix":[["bill",4],["spamCall",2],["snackAttack",2],["backTwinge",2],["officeGossip",1],["calendarInvite",2],["threeAmThought",2],["groupChat",1]]},
    {"minAge":60,"everyMs":320,"mix":[["bill",3],["spamCall",3],["snackAttack",2],["backTwinge",3],["officeGossip",2],["calendarInvite",2],["threeAmThought",2],["groupChat",1],["mathWorksheet",1]]},
    {"minAge":70,"everyMs":280,"mix":[["bill",2],["spamCall",3],["snackAttack",3],["backTwinge",4],["officeGossip",3],["calendarInvite",2],["threeAmThought",3],["groupChat",2],["mathWorksheet",2]]},
    {"minAge":80,"everyMs":240,"mix":[["bill",2],["spamCall",4],["snackAttack",3],["backTwinge",5],["officeGossip",4],["calendarInvite",2],["threeAmThought",4],["groupChat",3],["mathWorksheet",2]]},
    {"minAge":90,"everyMs":200,"mix":[["spamCall",4],["snackAttack",4],["backTwinge",6],["officeGossip",5],["threeAmThought",5],["groupChat",3],["mathWorksheet",3]]}
  ]},
  // deaths.js DEATHS including MORE_DEATHS
  deaths:{
    bill:[
      "Crushed by a late electric bill.",
      "Buried under 'FINAL NOTICE' envelopes.",
      "Signed out by an autopay failure.",
      "Paper-cut into early retirement by a water bill.",
      "Overwhelmed by a surprise HOA fee.",
      "Read the itemized hospital bill. Didn't recover.",
      "You gave it a solid eight hours, plus a working lunch. The spreadsheets will still be here when you get back.",
      "Autopay blinked. So did you.",
      "The envelope said FINAL. It meant it.",
      "Itemized into the next life."
    ],
    lateFee:[
      "A $35 Late Fee finally emptied your wallet and your stamina.",
      "Forgot to click 'Submit Payment' before midnight.",
      "Compounded into oblivion by overdue charges.",
      "$35 never looked so athletic.",
      "Midnight plus one minute: legend status.",
      "Overdue fees held a reunion on your lawn."
    ]
  },
  body: {hero:1.75, bill:1.75*36/64, heroRadius:.30, billRadius:.22, spacing:.45}, // office-sample visual heights and footprints in metres
  start: {x:-1.4, z:1.2, face:-.45}, // office-sample open aisle, angled toward camera
  // Payoff timeline from Rami's Dec 14 review, seconds after lethal contact.
  mix: {cry:.25, flash:.1, swell:.04, pop:.08, stamp:.12, gem:.20, ink:1.4,
        jump:.28, pull:.45, reset:1.85, streak:.85},
  // Slice-only rendering, steering and test settings (no 2D equivalents).
  tiltStrength: .86, // 0 to 1, maximum edge softness on both tiers
  phonePixelRatio: 2, // office-sample resize cap, High uses native resolution
  view: {close:7.2, wide:11.0, elevation:40, follow:.13, stick:44, deadZone:.25},
  phoneMotion: {creepCycle:.225, dashCycle:.46, lift:.032, runLift:.068, creepLean:.15, dashLean:.44,
    rattles:7, hops:3, hop:.072, chips:6, chipSize:.19, mark:1.53, ringVoices:3},
  navigation: {cell:.25, push:.8, turn:Math.PI*2, blend:.045},
  timing: {settle:2500, hitch:25, maxStep:.05}, // office-sample warm-up and brief
};
