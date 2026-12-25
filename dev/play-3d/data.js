// Gameplay values in original pixels and milliseconds. Source paths are relative to src/data/.
window.OFFICE = {
  // Loot uses seconds and metres except for player speeds (original px/s).
  balance:{
    fronts:['L','T','R','B','L','B','R','T'], frontSeconds:12,
    hp:{calendarInvite:4,backTwinge:3,officeGossip:10,groupChat:6,mathWorksheet:9},
    bossScore:{base:5000,fast:5000,full:30,expiry:120},
    regen:[20,15,10], cardigan:[30,25,20], chance:.08, meal:.5
  },
  loot: {
    meals:{window:24,cap:2,spacing:3.5},
    earlyDrink:{seconds:180,keep:.15,distance:3.4},
    bonus:{five:.02,three:.1,heal:2},
    radius:.51, giftDistance:1.22, deskReach:1.36, deskHeight:.98, scale:.78, turn:.49, blinkHz:3,
    pizza:{heal:2,life:60,blink:5,chance:.02,cooldown:20,afterSlow:8}, // Maple Hollow snackDrop, the enemy pizza source
    salad:{fraction:.22,min:3,life:14,fade:3,cap:2,chance:.45,pity:3},
    cakes:{45:[.18,2],50:[.25,3],55:[.18,2],60:[.25,3],65:[.22,3]},
    items:{chance:.006,cap:2,life:30,weights:{pack:5,jolt:4,pto:2}},
    // Energy Drink (Dec 15, Rami): nothing can hurt Artie for the whole drink, moving or not.
    drink:{seconds:12,speed:1.35},
    // Power-up moments (powerups.js). Seconds are real time; slow is the world's clock speed.
    power:{slow:.25,slowHold:.7,slowEase:.9,hop:1.05,hopHeight:.55,aura:.55,auraRadius:.8,waves:4,sweep:.62,sweepDelay:.1,
      glow:.5,warn:2.5,blinkHz:4,trail:.7,trailWidth:.44,packRing:3.2},
    gifts:{
      1:{name:'Thank You E-Card',price:5,tag:'A Token of Our Appreciation',coins:4,
        fine:'Valid for one small drip coffee. Tip not included. Not valid on Tuesdays, holidays or any day ending in Y.'},
      3:{name:'Home & Hardware',price:25,tag:'For the Weekend Project',coins:10,
        fine:'Covers one drawer pull and a forty-minute search for aisle 47. The weekend project remains unstarted.'},
      5:{name:'Prepaid Rewards',price:50,tag:'Accepted Almost Anywhere*',coins:18,
        fine:'*Activation fee $4.95. Monthly fee after six months. Balance may be used toward the activation fee.'}
    },
    countMs:660,
    // Why you got a gift card (Dec 25, Rami): the reason shows as a joke. Keys are errand ids and boss kinds.
    reasons:{
      printing:'Thanks for fixing the printer.',snack:'Thanks for restocking the snack drawer.',
      roadmap:'Thanks for making the roadmap look like it has a plan.',fruitTree:'Thanks for watering the office plant. It was not a fruit tree.',
      water:'Thanks for changing the water jug. HR noticed your back.',
      performanceReview:'For surviving your review. Meets expectations.',newBoss:'A welcome gift from your manager, who is 26.',
      holidayParty:'Thanks for coming to the party. Attendance was logged.',theReorg:'Sorry about the reorg. Here is a card.',
      allHands:'Thanks for sitting through the All-Hands. Cameras were off.',goldWatch:'Congratulations on the gold watch. Here is a card.',
      any:['Thanks for being a team player.','For going above and slightly beyond.','Our records say you earned this.']
    },
    scratchMs:900, scratchStagger:620
  },
  pixels: 80, // whole-game-3d.md, pixels per metre
  player: {speed:230, hp:12, mercy:550, size:32,
    walkMult:1.15, jogAfter:1.25, jogSpeed:1.08, jogGrace:.35,
    showStill:3, showClean:6, showKills:5, showGap:10}, // show-offs (Rami, Dec 15): still 3 s, no hit 6 s, 5 kills in those 6 s, 10 s apart.
    // docs/plans/artie-moves.md: seconds walking clean, speed, stop grace // player.js PLAYER speed, maxHp, hurtCooldownMs, size
  // Dec 16: hero play styles (docs/plans/hero-play-styles.md, Rami's OK Dec 15). Body, one habit, favorite weapons.
  // hpAdd adds to the base 12 health. speed, magnet, cd and xp multiply. start is a weapon key the hero clocks in with.
  // favorites: weapon keys (coffee = Coffee's own upgrades) whose cards show up favoriteWeight times as often.
  heroStyles: {
    favoriteWeight:2,
    officeWorker:{habit:'Clocked In', hpAdd:2, start:null, favorites:['coffee','sticky','chair'],
      errandSpeed:1.4, steadyAfter:2, steadyCd:.9}, // errands 40% faster; stand still 2 s and weapons fire 10% faster
    photographer:{habit:'Breakaway', hpAdd:-2, speed:1.12, start:'dadJoke', favorites:['dadJoke','casserole','phones'],
      breakaway:{buildAfter:.5, fullAt:2, bonus:.15, turn:.6, lose:4, push:340, stagger:.42, calloutGap:20}},
    gradStudent:{jokes:[
      'My thesis has a dependent. It’s me.',
      'I’m raising two kids and a sample size.',
      'I cited my toddler. He was the primary source of the noise.',
      'Office hours are over. Apparently the laundry has follow-up questions.',
      'My kid asked why. Finally, a peer reviewer who read the paper.',
      'I packed a balanced lunch. It’s sitting perfectly level on the kitchen counter.'
    ],habit:'Office Hours', hpAdd:-3, magnet:1.5, cd:.9, xp:1.1, start:'wordNo', favorites:['wordNo','replyAll','ooo'],
      cards:4}, // four promotion cards instead of three; gems worth 10% more
    coldWarCowboy:{habit:'Reboot', hpAdd:4, speed:.92, start:'remote', favorites:['remote','thermo','sticky'],
      reboots:1, rebootRadius:3.2, gadgetLife:1.25} // one free restart with a shockwave; spaghetti, notes and freezes last 25% longer
  },
  bill: {speed:84, hp:3, damage:1, size:24, // enemies.js ENEMIES.bill
    newHire:{runs:2, billHpUntilAge:43, billHp:2, bonusMaxHp:2}}, // New Hire Orientation (2D main.js): first 2 shifts get +2 health and 2-HP Bills until 43
  projectileCap:144, // three-way volleys with Sleep, long range and evolved orbitals
  coffee: {every:650, speed:440, range:480, damage:1, size:12}, // weapons.js WEAPONS.coffeeSplash
  // Dec 15: the seven loadout weapons (weapons.js WEAPONS.casserole ... thermostat). Pixels and ms.
  loadout: {
    casserole:{every:5200, life:4500, radius:54, damage:1, tick:500, healEvery:1500, heal:1},
    headphones:{recharge:14000, popRadius:150, popDamage:3},
    chair:{every:2600, speed:360, life:1500, damage:3, radius:18},
    replyAll:{every:2000, chains:4, jump:170, damage:2},
    ooo:{radius:120, slow:.55},
    sticky:{every:1500, count:2, stick:1500, popRadius:50, damage:2, life:9000, max:10},
    thermo:{every:7000, radius:150, freeze:1600, damage:1},
    // Dec 21: Kevin's Water Cooler Talk. A cooler on the floor pulls Bills in to gossip (slows them, soaks them), then gushes. Pixels, ms.
    cooler:{every:6500, life:6000, radius:125, damage:1, tick:800, pull:170, slow:.6, gush:1.3, gushDamage:3, hp:12, chew:.7},
    // Kevin's Toner Cartridge: a grenade that bursts into a black cloud. Bills inside stumble around it and track black footprints.
    toner:{every:5800, life:4500, radius:100, damage:1, tick:600, slow:.62, push:95, throwRange:300, fly:.5, printLife:5},
    passiveSlots:6,slots:6 // loadout.js LOADOUT.weaponSlots: Coffee plus five more
  },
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
  view: {close:7.9, wide:11.6, elevation:50, follow:.13, stick:44, deadZone:.25},
  // Light and lens pass (?look=grown). One table so every mood dial lives together.
  lookGrown: {
    // Round 2 (Dec 15, Rami: "crank the numbers further for more mood"). Every
    // change from Antigravity's round 1 roughly doubles its distance from ?look=old.
    // 1. Base light contrast (warm sun from above, cool navy-slate bounce from floor)
    ambient: 0.05,
    hemi: 0.19,
    hemiSky: 0xf5e6cc,
    hemiGround: 0x2f4560,
    sun: 1.12,
    sunColor: 0xffebcc,
    shadowNavy: [0.38, 0.50, 1.22],
    shadowTintMix: 0.92,
    // 2. Pools of light & contact darkening (LightKit + bakeLight RGB canvas)
    lampScale: 1.6,
    lampRange: 1.25,
    bakedWarmSpill: [0.54, 0.29, 0.09],
    bakedCoolSpill: [0.045, 0.19, 0.27],
    contactDark: 0.78,
    wallAO: '#8a0000',
    propAOInner: '#ff0000',
    propAOOuter: '#c40000',
    lampPoolHalo: '#00f000',
    lampPoolCore: '#00b400',
    coolPool: '#0000d0',
    windowBeam: '#00c8f6',
    // 3. Floor steps back (darker, less saturated so props, Artie, enemies & loot pop)
    floorLuma: 0.78,
    floorSat: 0.70,
    floorInkBoost: 1.10,
    // 4. Slightly longer lens (tabletop miniature feel, between ortho 60 and ?lens=long 64)
    lensDistance: 63,
    // 5. Light grade inside existing tilt-shift composite pass (?tilt=0 turns off)
    gradeLift: [0.016, 0.024, 0.058],
    gradeContrast: 0.24,
    vignetteStrength: 0.22,
    vignetteInner: 0.36,
    vignetteOuter: 1.0,
    // 5b. Stronger miniature tilt-shift (Dec 15, Rami: "go even further"). Screen-height
    // fractions from the hero: sharp inside tiltInner, half-size blur by tiltOuter,
    // then the quarter-size blur fades in (tiltWide). tiltPop = toy-like saturation.
    tiltInner: 0.07,
    tiltOuter: 0.18,
    tiltWide: 0.9,
    tiltRadius: 2.2,
    tiltPop: 0.12,
    // 6. Title scene lighting ratios (keeps spotlit Artie at 4:59 & Punch In balanced)
    titleSunScale: 0.22,
    titleHemiScale: 0.76,
  },
  phoneMotion: {creepCycle:.225, dashCycle:.46, lift:.032, runLift:.068, creepLean:.15, dashLean:.44,
    rattles:7, hops:3, hop:.072, chips:6, chipSize:.19, mark:1.53, ringVoices:3},
  navigation: {cell:.25, push:.8, turn:Math.PI*2, blend:.045},
  timing: {settle:2500, hitch:25, maxStep:.05}, // office-sample warm-up and brief
};
