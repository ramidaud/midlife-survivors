// Step 13 (Dec 16): the office bosses. 2D source of truth: src/data/enemies.js (name, hp, speed),
// src/data/bosses.js (attacks), src/data/modes.js (ages). Pixels and milliseconds like the 2D files,
// so numbers can be copied across. Models: Meshy + Blender (Codex), approved by Rami Dec 15.
OFFICE.bosses={ // Rami: tweak boss numbers here
  // Arrival ages (modes.js midlife). Only "built" bosses arrive; the rest come in Stages B and C.
  ages:{performanceReview:45,newBoss:48,holidayParty:52,theReorg:56,allHands:60,goldWatch:63.5}, // the Watch really comes 1.5 years before YOUR retirement
  built:['performanceReview','newBoss','holidayParty','theReorg','allHands','goldWatch'],
  // 3D adjustments over the original 2D moves. Speeds in metres/s for projectiles.
  finale:3.2,
  pressure:{
    performanceReview:{pace:1.3,hp:1.5,shout:'I EXCEEDED EXPECTATIONS!',fan:3,spread:.32,speed:4.8},
    newBoss:{pace:1.65,hp:1.35,shout:'BUT I JUST GOT PROMOTED!'},
    holidayParty:{pace:1.3,hp:1.25,shout:'THE DJ IS NONREFUNDABLE!'},
    theReorg:{pace:1.45,hp:1.4,shout:'MY DIRECT REPORTS!',fan:5,spread:.4,speed:3.7},
    allHands:{pace:1.5,hp:1.25,shout:'ONE MORE SLIDE!'}
  },
  opening:.45, cooldown:.65, dashBoost:1.28, guestInterval:2.3,
  height:2.1,            // metres on screen (Artie is 1.75). The GLBs are 1.9 m tall.
  hpPerYear:.10, hpPerLevel:.28, // src/data/swarms.js INTENSITY.bossHpPerYear / bossHpPerLevel
  maxWaitYears:3, breather:8,     // BOSS_QUEUE: one boss at a time, then 8 s to open the gift card
  radius:.4,             // metres: what bumps into Artie and what his coffee has to reach
  slowMo:{seconds:.3,scale:.25},  // the defeat beat
  minTelegraphMs:550, minTelegraphMsArea:750, minTelegraphMsEdgeMarker:900, minTelegraphMsWatch:700, telegraphAgeCutPerYear:4, speedAgeAddPerYear:.012, speedMultCap:1.45, // BOSS_ATTACK_TUNING
  bonk:{bounceSpeed:260,bounceMs:320,dizzyMs:850,words:['BONK!','OOF!','THUD!','WHO PUT A WALL HERE?','LOAD-BEARING!','NOT IN THE BUDGET']},
  performanceReview:{
    name:'The Performance Review',label:'HR',hp:36,speed:68,damage:2,
    intro:'Just walked in. Keep moving in wide circles.',
    attack:{style:'charge',bannerTitle:'REVIEW TIME',bannerSub:'Sidestep the line.',
      telegraphMs:700,cooldownMs:4200,firstAttackDelayMs:1600,recoverMs:300,
      chargeSpeed:400,chargeDurationMs:1100,chargeMaxDist:560,laneWidth:68},
    swarm:{spawnDelayMult:1.25,packSizeMult:.8,maxOnScreenMult:.8,pauseKinds:['calendarInvite'],pauseEvents:true}
  },
  newBoss:{
    name:'Your New Boss (Age 26)',label:'MGR',hp:64,speed:100,damage:1,
    intro:'He wants a quick sync. Keep moving.',
    attack:{style:'dashChain',bannerTitle:'QUICK SYNC',bannerSub:"He's dashing. Step off the arrows.",
      telegraphMs:650,chainTelegraphMs:600,cooldownMs:3800,firstAttackDelayMs:1800,
      dashSpeed:520,dashMaxDist:400,dashMaxViewFrac:.8,chainCount:2,laneWidth:88,windedMs:1100,
      phase2:{atHpFrac:.5,chainCount:3,dashSpeedMult:1.1,walkSpeedMult:1.1,crashEvery:3,crashMs:2000},
      drop:'jolt'}, // he left his spare can (2D: energyDrink)
    swarm:{spawnDelayMult:1.25,packSizeMult:.8,maxOnScreenMult:.8,pauseKinds:['calendarInvite'],pauseEvents:true}
  },
  // Stage B (boss-party.js). She leads a conga line of coworkers. While 3 or more dance behind her,
  // she takes a quarter of your damage: knock them out of line, then punish. Mistletoe circles slow
  // you for an awkward moment (nothing can hurt you during it). Below half health: Group Hug lunges.
  holidayParty:{
    name:'The Holiday Party',label:'PARTY',hp:60,speed:62,damage:2,
    intro:'She brought a conga line. Break it up to get at her.',
    attack:{style:'conga',bannerTitle:'MISTLETOE',bannerSub:'Break the conga line to get at her.',
      telegraphMs:1000,cooldownMs:5200,firstAttackDelayMs:2000,recoverMs:300,
      conga:{start:6,max:6,joinEveryMs:5000,spacingPx:42,crumbEveryPx:8,waitMs:500,catchUpMult:1.6,leaveLineAtPx:120},
      shield:{minLine:3,damageMult:.25,tipEveryMs:4000},
      mistletoe:{zones:2,radius:56,nearMinPx:160,nearMaxPx:240,minAngleDeg:100,edgeGapPx:64,armedMs:2400,
        slowAltMult:.35,slowAltMs:900,safeAfterMs:400,immuneMs:2500,noFollowUpMs:1500,minGapBetweenFreezesMs:3000,
        shoveRadius:120,shovePx:80},
      phase2:{atHpFrac:.5,zones:3,walkSpeed:70,congaMax:8,joinEveryMs:3500,
        groupHug:{telegraphMs:700,chargeSpeed:300,chargeMaxDist:200,laneWidth:68}},
      drop:'salad'}, // party platter leftovers
    swarm:{spawnDelayMult:1.35,packSizeMult:.7,maxOnScreenMult:.7,pauseKinds:['snackAttack','calendarInvite'],pauseEvents:true}
  },
  // Stage B (boss-reorg.js). He rolls in his own Hot Desks. Restructure: ghost outlines and arrows show
  // where desks will slide, then they roll there (never onto you, never boxing you in). New Org Chart:
  // for a few seconds every new enemy comes from one or two screen edges. Neither hurts; the swarm does.
  theReorg:{
    name:'The Reorg',label:'ORG',hp:65,speed:58,damage:2,
    intro:'He brought his own desks. Keep an exit open.',
    attack:{style:'reorg',bannerTitle:'RESTRUCTURING',bannerSub:'Desks are moving. Follow the arrows.',
      cooldownMs:5000,firstAttackDelayMs:2200,recoverMs:300,weights:{restructure:60,orgChart:40},
      hotDesks:{count:3,scale:.8,placeMinPx:180,placeMaxPx:300,placeTelegraphMs:900,despawnFadeMs:600},
      restructure:{telegraphMs:1000,moves:2,slideMinPx:128,slideMaxPx:224,slideSpeed:240,
        playerMarginPx:24,stopShortPx:8,minGapPx:96,gateClearPx:64,reachEdgesMin:2,rerollTries:3},
      orgChart:{markerLeadMs:1200,durationMs:6000,edges:2},
      phase2:{atHpFrac:.5,hotDeskCount:4,moves:3,orgChart:{durationMs:8000,edges:1,hopOnce:true}},
      drop:'pack'}, // everything consolidated (2D: fannyPack)
    swarm:{spawnDelayMult:1.3,packSizeMult:.75,maxOnScreenMult:.75,pauseKinds:['calendarInvite'],pauseEvents:true}
  },
  // Stage C (boss-allhands.js). He walks to about 200 px from you, plants at his lectern and clicks to the next
  // slide. The screen behind him shows what's coming; the dashed shape on the floor is the rule:
  //   Bar Chart: 4 tall bars light up left to right. Step into a gap.
  //   Pie Chart: 4 slices around him go live (5 in phase 2). Stand in an empty slice or step outside.
  //   Line Graph: a thick line draws itself across the floor near you. Step off it.
  // Phase 2 (half health): every third slide is a Q&A. Two spotlights follow you; stand in one for 0.8 s and you get called on.
  allHands:{
    name:'The Quarterly All-Hands',label:'Q3',hp:170,speed:54,damage:2,
    intro:'Read the slide on the floor. Walk out of the shapes.',
    attack:{style:'deck',bannerTitle:'ALL-HANDS',bannerSub:'Read the slide on the floor. Walk out of the shapes.',
      cooldownMs:4200,firstAttackDelayMs:2000,standPx:200,
      barChart:{telegraphMs:950,floor:'area',bars:4,barW:72,barH:300,gapPx:104,staggerMs:150,liveMs:600,damage:2,title:'Q3 RESULTS'},
      pieChart:{telegraphMs:950,floor:'area',slices:12,armed:4,radius:240,liveMs:700,damage:2,title:'BUDGET BREAKDOWN'},
      lineGraph:{telegraphMs:800,floor:'line',halfW:14,nearPlayerPx:80,drawSpeed:600,liveMs:400,damage:2,title:'UP AND TO THE RIGHT'},
      phase2:{atHpFrac:.5,cooldownMs:3600,pieArmed:5,qaEvery:3,
        qa:{radius:64,startPx:200,speed:150,durMs:5000,dwellMs:800,damage:2,dimMs:1500,line:'So, what do YOU think?'}},
      props:{behindM:1.1,lecternM:.6}, // 3D only: the screen stands behind him (away from the camera), the lectern toward you
      drop:'salad'},
    swarm:{spawnDelayMult:1.4,packSizeMult:.7,maxOnScreenMult:.7,pauseKinds:['groupChat','mathWorksheet','calendarInvite'],pauseEvents:true}
  },
  // Stage C (boss-watch.js), from src/gold-watch.js. It can't be beaten. It floats toward you and holds about
  // 200 px away; its hands do the damage (only the leading edge of a sweeping hand hurts). Your hits wind it
  // back (a shove and slower hands). Reach retirement and the hands stop at 5:00 on their own: you clock out.
  // Phases follow the clock: Ticking, then Overtime (adds Hour Hand + Alarm), then The Last Minute (faster).
  goldWatch:{
    name:'The Gold Watch',label:'TIME',hp:150,speed:48,damage:2,
    height:1.75, radius:.7, // 3D only: metres to the top of the case (it hovers), and its body
    intro:"It can't be beaten. Survive until five o'clock.",
    attack:{style:'watch',bannerTitle:'THE GOLD WATCH',bannerSub:"It can't be beaten. Survive until five o'clock.",
      firstAttackDelayMs:2000,recoverMs:280,holdDistance:200,arrivesYearsBeforeEnd:1.5,lateArrivesYearsBeforeEnd:2.7,latePhaseAfterYears:{overtime:.9,lastMinute:2},
      phases:{overtime:{title:'UNPAID OVERTIME',afterYears:.5,bannerSub:'The ticking speeds up. Nobody approved this.'},
        lastMinute:{title:'THE LAST MINUTE',afterYears:1.1,bannerSub:"Every second counts now. Almost five o'clock."}},
      wind:{pushPerDamage:6,maxPushPerHit:60,maxPushSpeed:240,handSlowMult:.85,handSlowMs:400},
      phase2:{cooldownMult:.92,speedMult:1.08},
      phase3:{cooldownMult:.8,speedMult:1.22,gearCount:6},
      killBonusCoins:35,
      banners:{minuteHand:['MINUTE HAND','Fast sweep around the dial. Keep moving.'],
        hourHand:["BANKERS' HOURS",'Thick arm swinging wide. Sidestep early.'],
        alarm:['5 AM ALARM','No snooze button. Slip out the gap at 12.'],
        gears:['STRIPPED GEARS','Bouncing brass incoming. Mind the ricochet.']},
      victory:{title:"FIVE O'CLOCK",sub:'The hands stop at 5:00. Your time is yours.',
        line:'The hands stopped at five, and my out-of-office is on.',
        keepsake:'Gold-plated, engraved by HR, and permanently stopped at 5:00 PM.'},
      minuteHand:{telegraphMs:800,cooldownMs:5200,handLength:280,handWidth:18,leadingEdgeThickness:14,
        sweepDegPerSec:55,sweepDurationMs:3200,damage:2,weightPhase1:60,weightPhase2:35},
      hourHand:{telegraphMs:900,cooldownMs:7000,handLength:160,handWidth:28,leadingEdgeThickness:18,
        sweepDegPerSec:40,sweepDurationMs:4000,damage:2,weightPhase2:25},
      alarm:{telegraphMs:950,cooldownMs:8000,ringCount:2,ringGapMs:750,expandSpeed:120,startRadius:40,
        maxRadius:280,ringHalfThickness:16,gapArcDeg:75,damage:2,weightPhase2:25},
      gears:{telegraphMs:600,cooldownMs:6000,gearCount:4,gearSpeed:160,gearSize:18,gearLifeMs:4500,
        damage:1,weightPhase1:40,weightPhase2:15}},
    swarm:{spawnDelayMult:1.8,packSizeMult:.4,maxOnScreenMult:.45,pauseKinds:['groupChat','mathWorksheet','calendarInvite'],pauseEvents:true}
  }
};
// Read by run.js (damage, names, death lines) like any office enemy.
for (const k of OFFICE.bosses.built) OFFICE[k]={...OFFICE.bosses[k],tint:0xffffff,size:52};
// The Holiday Party's dancers: ordinary Bills in party colours (2D partyGuest also borrows the Bill art).
OFFICE.partyGuest={name:'Conga Coworker',label:'',speed:62,hp:8,damage:1,size:34,tint:0x83a89a};
OFFICE.deaths.performanceReview=["Did not meet expectations in Q3.","Placed on a Performance Improvement Plan.",
  "Asked 'Where do you see yourself in 5 years?' and blanked.","Scheduled for a 'quick sync' with HR and never returned.",
  "Q3 synergy remains undiscussed.","PIP stood for Please Immediately Panic.","Five-year plan loading... error."];
OFFICE.deaths.newBoss=["Booked into a walking one-on-one at noon.","High-fived into early retirement by a 26-year-old.",
  "You could not match the synergy of a cold-brew habit."];
OFFICE.deaths.holidayParty=["Swept away by a runaway accounting conga line.","Overheated in a three-ply acrylic reindeer sweater.",
  "Cornered by the punch bowl for forty-five minutes."];
OFFICE.deaths.partyGuest=["Conga'd into a corner.","You were the last one on the dance floor.","Someone started the Electric Slide."];
OFFICE.deaths.theReorg=["Flattened by a brand-new horizontal org chart.","Moved into a cross-functional pod with no chairs.",
  "Lost in a dotted-line reporting loop until five."];
OFFICE.deaths.allHands=['Got called on during Q&A. Said "great question." It was not.','Stood in the pie chart. You were the budget cut.',
  'Slide 46 of 47. So close.','Could have been an email.'];
OFFICE.deaths.goldWatch=['You spent twenty minutes staring at the clock waiting for 4:59 to turn into 5:00.',
  'The Minute Hand caught you sneaking toward the coat rack at 4:58.','A loose gear rolled under your sensible shoes. So close to the retirement cake.'];
