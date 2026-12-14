// Step 6. Self-contained office subset of src/data/enemies.js, swarms.js and deaths.js.
// Original units are pixels and milliseconds. Tints multiply the shared Bill mesh.
OFFICE.endAge=65;
Object.assign(OFFICE.bill,{tint:0xffffff,name:'Bill'});
Object.assign(OFFICE.lateFee,{tint:0x874c3b,name:'Late Fee'});
OFFICE.spamCall={tint:0xab9ccc,name:"Spam Likely",speed:56,dashSpeed:275,ringAfterMs:1450,ringPauseMs:620,hp:2,damage:1,size:22};
OFFICE.snackAttack={tint:0xe4a6b9,name:"Late-Night Donut",speed:96,hp:2,damage:1,slowFactor:0.68,slowDurationMs:1400,size:24};
OFFICE.calendarInvite={tint:0x81b5e1,name:"Calendar Invite",speed:165,hp:2,damage:1,size:26};
OFFICE.backTwinge={tint:0xc45c4b,name:"Back Twinge",speed:188,lungeMs:520,restMs:480,hp:2,damage:1,size:20};
OFFICE.officeGossip={tint:0x5a9db8,name:"Reply-All Chain",speed:75,hp:7,damage:2,size:34};
OFFICE.threeAmThought={tint:0x827bb2,name:"3 AM Thought",speed:72,hp:3,damage:1,size:28,solidMs:1800,ghostMs:1500,ghostSpeed:125,weaveHz:0.8,weavePx:18};
OFFICE.groupChat={tint:0x83a89a,name:"Group Chat",speed:80,hp:4,damage:1,size:30,keepDistance:260,fireEveryMs:2600,typingMs:850,pingSpeed:190,pingLifeMs:3200};
OFFICE.mathWorksheet={tint:0xe6c84f,name:"Math Homework",speed:260,hp:7,damage:2,size:30,spinPerSec:1.6,closeInPerSec:34};

OFFICE.intensity={
  packSizeByAge:[[40,1],[43,1],[47,2],[55,3],[70,4],[85,5],[95,6]],
  maxOnScreenByAge:[[40,70],[50,120],[58,170],[65,210],[100,250]],
  hitDamageByAge:[[40,0],[48,1],[55,2],[62,3]],
  eventEveryMsByAge:[[40,80000],[60,60000],[80,45000],[100,35000]],
  packPerLevel:0.35,
  spawnFasterPerLevel:0.028,
  swarmGrowthPerYear:0.035,
};
OFFICE.events=[
  {id:"taxSeason",minAge:43,weight:3,pattern:"ring",kind:"bill",count:14,badge:"TAX SEASON",text:"You're surrounded by Bills. Pick a gap and push through."},
  {id:"robocalls",minAge:46,weight:3,pattern:"wall",kind:"spamCall",count:12,badge:"ROBOCALLS",text:"A wall of Spam Likely incoming. Dodge sideways."},
  {id:"donutDrop",minAge:50,weight:2,pattern:"pack",kind:"snackAttack",count:14,badge:"DONUT DROP",text:"Someone brought donuts. Do not touch the donuts."},
  {id:"lateFeeRush",minAge:55,weight:2,pattern:"wall",kind:"lateFee",count:16,badge:"PAST DUE",text:"A rush of Late Fees. Small, fast, everywhere."},
  {id:"replyAll",minAge:58,weight:2,pattern:"ring",kind:"officeGossip",count:8,badge:"REPLY ALL",text:"The whole office hit Reply All. Keep your distance."},
  {id:"backOut",minAge:65,weight:2,pattern:"ring",kind:"backTwinge",count:12,badge:"THREW OUT BACK",text:"Back Twinges from every side. Move when they pause."},
  {id:"backToBack",minAge:48,weight:2,pattern:"wall",kind:"calendarInvite",count:14,badge:"BACK-TO-BACK",text:"Back-to-back meetings charging through. Find the gap."},
  {id:"insomnia",minAge:54,weight:2,pattern:"ring",kind:"threeAmThought",count:12,badge:"3 AM",text:"Can't sleep. Every thought at once. Hit them when they're solid."},
  {id:"homework",minAge:62,weight:2,pattern:"ring",kind:"mathWorksheet",count:8,badge:"HOMEWORK",text:"Math Homework is circling. Break out before it closes in."},
  {id:"allAtOnce",minAge:80,weight:2,pattern:"ring",kind:"mixed",count:26,badge:"EVERYTHING",text:"Everything, all at once. Welcome to your 80s."}
];
OFFICE.deaths.spamCall=[
  "Answered a call about your car's extended warranty.",
  "Picked up an unknown number from your own area code.",
  "Cornered by a robocall at dinner time.",
  "Extended warranty found your soft spot.",
  "Unknown number. Known outcome.",
  "Dinner time is peak ambush hour."
];
OFFICE.deaths.snackAttack=[
  "Ate four glazed donuts at 11:30 PM and entered a food coma.",
  "Succumbed to a late-night kitchen raid.",
  "Defeated by carbs after 40.",
  "The breakroom decaf pot was mislabeled again. Go home, put your feet up, and start fresh at nine.",
  "The kitchen light won the staring contest.",
  "Midnight snack committee overruled you.",
  "Glaze happened. Momentum did not."
];
OFFICE.deaths.calendarInvite=[
  "Double-booked, then triple-booked, then flattened.",
  "Ran over by a meeting that could have been an email.",
  "Accepted a recurring 7 AM sync. No end date.",
  "A calendar invite with no agenda finally caught up to you. Clock out and go get a sandwich.",
  "That five-minute quick sync turned into a two-hour workshop. Nobody blames you for lying down.",
  "Recurring forever: the silent killer.",
  "Back-to-back, then flat.",
  "Accepted on accident. Lived on purpose. Briefly."
];
OFFICE.deaths.backTwinge=[
  "Sneezed once at 44. Threw out your entire lower back.",
  "Slept on the wrong pillow and never stood up straight again.",
  "Bent over to pick up a sock. Fatal mistake.",
  "You pulled something reaching for a dropped pen. Take the rest of the afternoon to ice it.",
  "You stood up a little too fast and the third floor won this round. Drink some water before your next run.",
  "Your lower back filed a formal grievance with HR. Grab a heating pad and we will circle back tomorrow.",
  "A polite sneeze. An impolite spine.",
  "The sock was not worth it. It never is.",
  "Wrong pillow. Right away, consequences."
];
OFFICE.deaths.officeGossip=[
  "Someone replied 'Thanks!' to all 400 people and your inbox collapsed.",
  "Dragged into a 47-message passive-aggressive email thread.",
  "CC'd on drama that wasn't even in your department.",
  "You accidentally clicked Reply All and decided it was best to simply go home.",
  "Reply All: the final form of cardio.",
  "CC'd into a plot you didn't audition for.",
  "Thread length exceeded life expectancy."
];
OFFICE.deaths.threeAmThought=[
  "Lay awake replaying something you said in 2009.",
  "Remembered every unanswered email at once.",
  "Wondered if the stove was off. Forever.",
  "Your reading glasses were on top of your head the entire time. Rest your eyes and try again tomorrow.",
  "2009 called. It brought slides.",
  "The stove was fine. You were not.",
  "Inbox zero? Try brain zero."
];
OFFICE.deaths.groupChat=[
  "Muted the group chat. It found you anyway.",
  "Buried under 412 thumbs-up reactions.",
  "Someone asked 'who's bringing ice?' and you never recovered.",
  "Your password expired mid-battle and required a special character you have never seen before.",
  "Who's bringing ice? History will remember.",
  "412 reactions. Zero exits.",
  "Muted in app. Unmuted in fate."
];
OFFICE.deaths.mathWorksheet=[
  "Couldn't explain long division the 'new way.'",
  "Show your work. You could not show your work.",
  "Trapped in a word problem about two trains.",
  "New Math: same kid, new rules, old parent.",
  "Two trains left. You stayed.",
  "Showing work required. Work declined."
];
