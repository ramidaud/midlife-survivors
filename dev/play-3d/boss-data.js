// Step 13 (Dec 16): the office bosses. 2D source of truth: src/data/enemies.js (name, hp, speed),
// src/data/bosses.js (attacks), src/data/modes.js (ages). Pixels and milliseconds like the 2D files,
// so numbers can be copied across. Models: Meshy + Blender (Codex), approved by Rami Dec 15.
OFFICE.bosses={ // Rami: tweak boss numbers here
  // Arrival ages (modes.js midlife). Only "built" bosses arrive; the rest come in Stages B and C.
  ages:{performanceReview:45,newBoss:48,holidayParty:52,theReorg:56,allHands:60},
  built:['performanceReview','newBoss'],
  height:2.1,            // metres on screen (Artie is 1.75). The GLBs are 1.9 m tall.
  hpPerYear:.10, hpPerLevel:.28, // src/data/swarms.js INTENSITY.bossHpPerYear / bossHpPerLevel
  maxWaitYears:3, breather:8,     // BOSS_QUEUE: one boss at a time, then 8 s to open the gift card
  radius:.4,             // metres: what bumps into Artie and what his coffee has to reach
  slowMo:{seconds:.3,scale:.25},  // the defeat beat
  minTelegraphMs:550, telegraphAgeCutPerYear:4, speedAgeAddPerYear:.012, speedMultCap:1.45, // BOSS_ATTACK_TUNING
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
  }
};
// Read by run.js (damage, names, death lines) like any office enemy.
for (const k of OFFICE.bosses.built) OFFICE[k]={...OFFICE.bosses[k],tint:0xffffff,size:52};
OFFICE.deaths.performanceReview=["Did not meet expectations in Q3.","Placed on a Performance Improvement Plan.",
  "Asked 'Where do you see yourself in 5 years?' and blanked.","Scheduled for a 'quick sync' with HR and never returned.",
  "Q3 synergy remains undiscussed.","PIP stood for Please Immediately Panic.","Five-year plan loading... error."];
OFFICE.deaths.newBoss=["Booked into a walking one-on-one at noon.","High-fived into early retirement by a 26-year-old.",
  "You could not match the synergy of a cold-brew habit."];
