# Voice jokes: ElevenLabs script (Dec 15)

**Status (Dec 15): recorded.** Rami picked preview 1 for every voice. All 33 batches were generated on Eleven v4 (one take each), cut by word timestamps into `assets/audio/voice/<hero>/`, and wired into the 2D game (`src/voice-lines.js`). Batch G was sent with `[elderly voice]` before every line.

Each playable hero gets their own voice, and each one reads every Dad Joke the game can tell, in their own way. One voice per hero, about 70 short lines each, recorded in small batches so they're easy to cut.

**Why every hero reads every joke:** the game picks jokes by stage (office, hospital, home, social, senior), not by hero. So the Soccer Dad can land "Reply-all is a lifestyle" just as often as Artie can. Each hero needs their own take on the whole list.

## How to use this (about 45 minutes)

1. **Make the four voices** (ElevenLabs, Voices, Create a Voice, **Voice Design**). Paste each hero's *Voice prompt* and *Preview text* below. Generate, listen to the 3 options, save the best one with the name given.
2. **Generate speech** (Text to Speech). Model: **Eleven v3** (or v4 if that's what the app offers; both read the [tags]). Stability: **Natural** to start; try **Creative** for the Soccer Dad if he sounds flat. Speed 1.0.
3. **Paste one batch at a time** (each grey box). Don't paste the whole hero at once: long takes drift and lose the character. Generate 2 takes of a batch, keep the better one, download it as MP3.
4. **Name the file** by the batch code, e.g. `artie_A_general.mp3`. Drop all files in `~/Desktop/10 Midlife Survivors/studio/voice/` (make the folder). Claude does the cutting: it splits each file at the pauses and names every clip by its order (`artie_A_general_01.mp3` and so on).
5. **If one line comes out wrong,** don't redo the batch. Paste just that line, generate, and name it with its number (`artie_C_hospital_04.mp3`).

### Rules the script follows
- **The words match the speech bubbles exactly.** Only the [tags] and punctuation (dots, dashes, caps for stress) were added, so captions and audio always agree.
- **Tags are light,** one or two per line. Too many tags make v3 wobble.
- **[long pause] between lines** gives clean gaps for cutting. If v3 ever *says* "long pause" out loud, replace them with a blank line plus `...`.
- **Ben is based on a real friend.** His voice is designed, not cloned. Only clone a real person's voice with that person's OK.
- **Age 80+ lines (batch G)** are read a little older and crankier. The game also lowers the pitch on its own at 80+.

---

## The four voices

### 1. Artie, "The 9-to-5er" (save as `MS Artie`)

**Voice prompt:**
> A 40-year-old American man with a warm, mid-pitched Midwestern voice, slightly nasal, a little tired. A kind office guy who has survived twelve reorganizations and finds all of it quietly absurd. Dry, deadpan, understated: he undersells every joke and lets a small sigh or a wry half-laugh do the work. Relaxed conversational pace, natural breaths, real and unpolished. Close-mic studio recording, clean, no music, no reverb.

**Preview text:**
> Per my last email... I will be surviving until five o'clock. Or age eighty. Whichever comes first. I brought a mug. Do not touch the mug. I'm serious about the mug.

### 2. Dale "Coach" Mercer, "The Soccer Dad" (save as `MS Dale`)

**Voice prompt:**
> A 43-year-old American man from Ohio with a big, friendly baritone, a little hoarse from nine years of yelling encouragement on a youth soccer sideline. Loud, upbeat, proud of every pun, and he starts laughing at his own joke before the punchline lands. Talks fast when he's excited, claps his hands, cheers like everyone in the room is on his team. Warm, goofy, sincere, never mean. Close-mic studio recording, clean, no music, no reverb.

**Preview text:**
> Hustle back on defense! Hustle! ...Hey, did you hear about the claustrophobic astronaut? He just needed a little SPACE! Ha! Okay, okay, orange slices at halftime, let's go!

### 3. Marisol Vega, "Dr. Vega, almost", The Grad Student at 45 (save as `MS Grad`)

Rami named her Marisol Vega on Dec 15.

**Voice prompt:**
> A 45-year-old American woman with a sharp, quick alto. Works full time and is in grad school at night, running on four hours of sleep, cold coffee and a midnight deadline. Clipped, precise, teacherly diction with bone-dry sarcasm, and every so often an exhausted laugh that cracks into real delight. Fast when annoyed, slow and pointed when delivering a burn. Smart, tired, funny. Close-mic studio recording, clean, no music, no reverb.

**Preview text:**
> I have a paper due at midnight and a staff meeting at eight. Your calendar invite... has been declined. Respectfully. Okay, not that respectfully.

### 4. Ben, "The Coldwar Cowboy" (save as `MS Ben`)

**Voice prompt:**
> An American man in his late forties with a low, gravelly, unhurried voice and a faint rural Midwestern twang. An IT help-desk legend since 2002 who wears a cowboy hat to work. Laconic and deadpan: long beat before the punchline, a slow grin you can hear, and then out of nowhere a burst of pure delight like "hot diggity dog!" Easygoing, a little mischievous, never in a rush. Close-mic studio recording, clean, no music, no reverb.

**Preview text:**
> Have you tried turning it off and on again? ...No? [chuckles] Then I will. Hot diggity dog. Better than twenty bucks found in an old PC.

---

## Artie's script (`MS Artie`)

**artie_A_general**
```
[deadpan] Didn't scan? Must be free!
[long pause]
[annoyed] Who touched the thermostat?!
[long pause]
[sighs] I'm not sleeping... I'm resting my eyes!
[long pause]
Are we paying to air-condition the whole neighborhood?
[long pause]
Let's rock and roll... [short pause] right after my ibuprofen.
[long pause]
Careful, that's load-bearing drywall!
[long pause]
[confidently] I know a guy who can fix that.
[long pause]
Lefty loosey, righty... [thoughtful] hang on.
[long pause]
Back in a minute. Gotta check the gutters.
[long pause]
[chuckles] That's a "future me" problem.
```

**artie_B_office**
```
[deadpan] Per my last email... and the twelve before that!
[long pause]
The microwave has claims on that leftover.
[long pause]
If you're free at 4:58... you're not free.
[long pause]
Reply-all is a lifestyle, not a button.
[long pause]
[sighs] My standing desk is sitting today.
[long pause]
This meeting could've been a calendar decline.
[long pause]
Breakroom coffee: burnt, beloved, mandatory.
[long pause]
I brought a mug. [short pause] Do NOT touch the mug.
[long pause]
Synergy? [surprised] I thought we fired synergy.
[long pause]
[proudly] Parking garage cardio counts as steps!
```

**artie_C_hospital**
```
Out-of-network is just Latin for... surprise.
[long pause]
[sighs] The pager knows when you sit down.
[long pause]
Jell-O is not a personality... but it's dinner.
[long pause]
[tired] 3 AM: baby's fine. I'm negotiating with time.
[long pause]
Copay first. Existential dread second.
[long pause]
Vinyl chairs: where backs go to complain.
[long pause]
We packed the bag. Twice. [sighs] Still forgot the charger.
[long pause]
[deadpan] Sleep is a rumor we tell coworkers.
```

**artie_D_home**
```
[exhales sharply] LEGO: the original home security system.
[long pause]
Carpool math beats Common Core math.
[long pause]
The water heater knocks in Morse... for money.
[long pause]
Homework help: I, too, am discovering fractions.
[long pause]
[proudly] Snack schedule is my magnum opus.
[long pause]
Yard work: where weekends go to retire.
[long pause]
We own a house! [short pause] The house also owns us.
[long pause]
Lost a sock. [thoughtful] Gained a mystery.
[long pause]
Thermostat wars: Geneva Conventions apply.
```

**artie_E_social**
```
Rain check number four still counts as friendship.
[long pause]
Splitting the check evenly is a contact sport.
[long pause]
Group chat: forty-seven unread... zero plans.
[long pause]
Nine PM is the new midnight, [short pause] and I honor it.
[long pause]
Tapas: paying rent for three olives.
[long pause]
Let's pencil that in... in disappearing ink.
[long pause]
[deadpan] I muted the chat. It evolved.
[long pause]
[cheerfully] We should do this more often! [short pause] Annually.
```

**artie_F_senior**
```
Early-bird buffet: cardio before soup.
[long pause]
Pickleball: where knees file HR complaints.
[long pause]
[deadpan] HOA newsletter: gripping seasonal content.
[long pause]
If we leave now, we beat the four o'clock seating.
[long pause]
My hip is a better forecast than the app.
[long pause]
Scam call? Ask them to hold for my attorney.
[long pause]
Visor on. Knees braced. [short pause] Let's dink.
[long pause]
Father Time can take a number.
```

**artie_G_eighty** (read older, crankier)
```
[annoyed] Turn that racket down, it's 4:15 PM!
[long pause]
My left knee says a storm's rolling in!
[long pause]
[suspicious] Is this covered by Medicare Part B?
[long pause]
If we leave now, we'll beat the 3 PM dinner rush!
[long pause]
[shouting] Get off my meticulously edged Bermuda grass!
```

**artie_H_own**
```
Per my last email, I will be surviving until 5:00 PM or age 80... whichever comes first.
[long pause]
That one's glowing red, [short pause] so I'm billing overtime.
[long pause]
[pleasantly surprised] A real bonus, and it's not even a pizza party.
[long pause]
Now that's what I call... cross-functional synergy.
[long pause]
[tired] I'm one minor inconvenience away from using sick leave.
[long pause]
[warmly] Bless the interns, they remembered my afternoon coffee.
[long pause]
A crisp desk salad, and nobody stole it from the fridge.
[long pause]
I'll just squint at the top bar until this blows over.
[long pause]
[relieved] The hands stopped at five... and my out-of-office is on.
```

---

## Dale's script (`MS Dale`)

**dale_A_general**
```
[excited] Didn't scan? Must be FREE!
[long pause]
[shouting] Who touched the thermostat?!
[long pause]
I'm not sleeping, I'm resting my eyes! [laughing]
[long pause]
Are we paying to air-condition the whole NEIGHBORHOOD?
[long pause]
Let's rock and roll! [short pause] Right after my ibuprofen.
[long pause]
Careful, that's load-bearing drywall! [chuckles]
[long pause]
I know a guy who can fix that!
[long pause]
Lefty loosey, righty... [short pause] hang on, hang on.
[long pause]
Back in a minute! Gotta check the gutters!
[long pause]
[laughing] That's a "future me" problem!
```

**dale_B_office**
```
Per my last email... and the twelve before that! [laughing]
[long pause]
The microwave has claims on that leftover!
[long pause]
If you're free at 4:58, you're NOT free!
[long pause]
Reply-all is a lifestyle, not a button!
[long pause]
My standing desk is sitting today! [chuckles]
[long pause]
This meeting could've been a calendar decline!
[long pause]
Breakroom coffee: burnt, beloved, MANDATORY!
[long pause]
I brought a mug. Do not touch the mug! [laughing]
[long pause]
Synergy? I thought we FIRED synergy!
[long pause]
[excited] Parking garage cardio counts as steps!
```

**dale_C_hospital**
```
Out-of-network is just Latin for SURPRISE!
[long pause]
The pager knows when you sit down! [chuckles]
[long pause]
Jell-O is not a personality... but it's dinner!
[long pause]
3 AM: baby's fine! [short pause] I'm negotiating with time.
[long pause]
Copay first, existential dread second!
[long pause]
Vinyl chairs: where backs go to complain! [laughing]
[long pause]
We packed the bag. TWICE. Still forgot the charger!
[long pause]
Sleep is a rumor we tell coworkers!
```

**dale_D_home**
```
[shouting] LEGO: the original home security system!
[long pause]
Carpool math beats Common Core math!
[long pause]
The water heater knocks in Morse for money! [laughing]
[long pause]
Homework help: I too am discovering fractions!
[long pause]
[proudly] Snack schedule is my magnum opus!
[long pause]
Yard work: where weekends go to retire!
[long pause]
We own a house! The house also owns us! [laughing]
[long pause]
Lost a sock. Gained a MYSTERY!
[long pause]
Thermostat wars: Geneva Conventions apply!
```

**dale_E_social**
```
Rain check number four still counts as friendship!
[long pause]
Splitting the check evenly is a contact sport! [laughing]
[long pause]
Group chat: forty-seven unread, zero plans!
[long pause]
Nine PM is the new midnight, and I HONOR it!
[long pause]
Tapas: paying rent for three olives!
[long pause]
Let's pencil that in... in disappearing ink! [chuckles]
[long pause]
I muted the chat. It EVOLVED.
[long pause]
[excited] We should do this more often! [short pause] Annually!
```

**dale_F_senior**
```
Early-bird buffet: cardio before soup!
[long pause]
Pickleball: where knees file HR complaints! [laughing]
[long pause]
HOA newsletter: gripping seasonal content!
[long pause]
If we leave now, we beat the four o'clock seating! Let's go!
[long pause]
My hip is a better forecast than the app!
[long pause]
Scam call? Ask them to hold for my attorney!
[long pause]
[excited] Visor on. Knees braced. Let's DINK!
[long pause]
Father Time can take a number!
```

**dale_G_eighty** (read older, still the loudest guy in the room)
```
[shouting] Turn that racket down, it's 4:15 PM!
[long pause]
My left knee says a storm's rolling in!
[long pause]
Is this covered by Medicare Part B?
[long pause]
If we leave now, we'll beat the 3 PM dinner rush! Hustle!
[long pause]
[shouting] Get off my meticulously edged Bermuda grass!
```

**dale_H_own**
```
[shouting] Hustle back on defense! [short pause] Also, did you hear about the claustrophobic astronaut? He just needed a little space! [laughing]
[long pause]
Keep your knees bent, that glowing red one has hustle!
[long pause]
[excited] Look at that chest, the whole sideline earned this one!
[long pause]
That's varsity-level gear right there. Great hustle!
[long pause]
Calling a quick timeout, somebody pass the orange slices!
[long pause]
Great pass from the bench, let's go grab that handoff!
[long pause]
Doctor said more fiber, let's hustle before it wilts!
[long pause]
Curveball from the ref. Adjust your stance and play on!
[long pause]
[cheering] And that's the final whistle, great game everybody!
```

---

## The Grad Student's script (`MS Grad`)

**grad_A_general**
```
Didn't scan? [deadpan] Must be free.
[long pause]
[annoyed] Who touched the thermostat?!
[long pause]
I'm not sleeping. I'm resting my eyes.
[long pause]
Are we paying to air-condition the whole neighborhood?
[long pause]
Let's rock and roll... right after my ibuprofen.
[long pause]
Careful. That's load-bearing drywall.
[long pause]
I know a guy who can fix that.
[long pause]
Lefty loosey, righty... [thoughtful] hang on.
[long pause]
Back in a minute. Gotta check the gutters.
[long pause]
[sarcastic] That's a "future me" problem.
```

**grad_B_office**
```
[sharply] Per my last email... and the twelve before that!
[long pause]
The microwave has claims on that leftover.
[long pause]
If you're free at 4:58, you're not free.
[long pause]
Reply-all is a lifestyle. Not a button.
[long pause]
My standing desk is sitting today.
[long pause]
[pointedly] This meeting could've been a calendar decline.
[long pause]
Breakroom coffee: burnt. Beloved. Mandatory.
[long pause]
I brought a mug. Do not touch the mug.
[long pause]
Synergy? [deadpan] I thought we fired synergy.
[long pause]
Parking garage cardio counts as steps!
```

**grad_C_hospital**
```
Out-of-network is just Latin for... surprise.
[long pause]
The pager knows when you sit down.
[long pause]
Jell-O is not a personality. [short pause] But it's dinner.
[long pause]
[tired] 3 AM: baby's fine. I'm negotiating with time.
[long pause]
Copay first, existential dread second.
[long pause]
Vinyl chairs: where backs go to complain.
[long pause]
We packed the bag. Twice. [exhales sharply] Still forgot the charger.
[long pause]
Sleep is a rumor we tell coworkers.
```

**grad_D_home**
```
LEGO: the original home security system.
[long pause]
Carpool math beats Common Core math.
[long pause]
The water heater knocks in Morse... for money.
[long pause]
[laughing] Homework help: I too am discovering fractions.
[long pause]
Snack schedule is my magnum opus.
[long pause]
Yard work: where weekends go to retire.
[long pause]
We own a house! The house also owns us.
[long pause]
Lost a sock. Gained a mystery.
[long pause]
Thermostat wars: Geneva Conventions apply.
```

**grad_E_social**
```
Rain check number four still counts as friendship.
[long pause]
Splitting the check evenly is a contact sport.
[long pause]
Group chat: forty-seven unread, zero plans.
[long pause]
[sighs] Nine PM is the new midnight, and I honor it.
[long pause]
Tapas: paying rent for three olives.
[long pause]
Let's pencil that in... in disappearing ink.
[long pause]
I muted the chat. It evolved.
[long pause]
[sarcastic] We should do this more often! [short pause] Annually.
```

**grad_F_senior**
```
Early-bird buffet: cardio before soup.
[long pause]
Pickleball: where knees file HR complaints.
[long pause]
HOA newsletter: gripping seasonal content.
[long pause]
If we leave now, we beat the four o'clock seating.
[long pause]
My hip is a better forecast than the app.
[long pause]
[sharply] Scam call? Ask them to hold for my attorney.
[long pause]
Visor on. Knees braced. Let's dink.
[long pause]
[deadpan] Father Time can take a number.
```

**grad_G_eighty** (read older, a retired professor who still grades everything)
```
[annoyed] Turn that racket down, it's 4:15 PM!
[long pause]
My left knee says a storm's rolling in.
[long pause]
Is this covered by Medicare Part B?
[long pause]
If we leave now, we'll beat the 3 PM dinner rush!
[long pause]
[shouting] Get off my meticulously edged Bermuda grass!
```

**grad_H_own**
```
I have a paper due at midnight and a staff meeting at eight. [short pause] Your calendar invite has been declined.
[long pause]
[sarcastic] Great, a peer reviewer with a red pen and an attitude.
[long pause]
[delighted] Actual funding, and I didn't even have to write a paper!
[long pause]
Consider that weapon officially defended and published.
[long pause]
If I don't find a free bagel soon, I'm dropping this class.
[long pause]
An undergrad with free coffee is my favorite sight on earth.
[long pause]
Fresh vegetables on my budget? I need to sprint for that!
[long pause]
[sighs] Another surprise fee, and financial aid is already closed.
[long pause]
[curious] Does beating the clock count toward my thesis credits?
```

---

## Ben's script (`MS Ben`)

**ben_A_general**
```
Didn't scan? [short pause] Must be free.
[long pause]
Who touched the thermostat?
[long pause]
I'm not sleeping. [short pause] I'm resting my eyes.
[long pause]
Are we paying to air-condition the whole neighborhood?
[long pause]
Let's rock and roll... [short pause] right after my ibuprofen.
[long pause]
Careful. That's load-bearing drywall.
[long pause]
[confidently] I know a guy who can fix that.
[long pause]
Lefty loosey, righty... [long pause] hang on.
[long pause]
Back in a minute. Gotta check the gutters.
[long pause]
[chuckles] That's a "future me" problem.
```

**ben_B_office**
```
Per my last email... [short pause] and the twelve before that.
[long pause]
The microwave has claims on that leftover.
[long pause]
If you're free at 4:58... you're not free.
[long pause]
Reply-all is a lifestyle, not a button.
[long pause]
My standing desk is sitting today.
[long pause]
This meeting could've been a calendar decline.
[long pause]
Breakroom coffee: burnt, beloved, mandatory.
[long pause]
I brought a mug. [short pause] Do not touch the mug.
[long pause]
Synergy? [chuckles] I thought we fired synergy.
[long pause]
Parking garage cardio counts as steps.
```

**ben_C_hospital**
```
Out-of-network is just Latin for... surprise.
[long pause]
The pager knows when you sit down. [chuckles]
[long pause]
Jell-O is not a personality. But it's dinner.
[long pause]
3 AM: baby's fine. I'm negotiating with time.
[long pause]
Copay first, existential dread second.
[long pause]
Vinyl chairs: where backs go to complain.
[long pause]
We packed the bag. Twice. [short pause] Still forgot the charger.
[long pause]
Sleep is a rumor we tell coworkers.
```

**ben_D_home**
```
LEGO: the original home security system.
[long pause]
Carpool math beats Common Core math.
[long pause]
[mischievously] The water heater knocks in Morse for money.
[long pause]
Homework help: I too am discovering fractions.
[long pause]
Snack schedule is my magnum opus.
[long pause]
Yard work: where weekends go to retire.
[long pause]
We own a house. [short pause] The house also owns us.
[long pause]
Lost a sock. Gained a mystery.
[long pause]
Thermostat wars: Geneva Conventions apply.
```

**ben_E_social**
```
Rain check number four still counts as friendship.
[long pause]
Splitting the check evenly is a contact sport.
[long pause]
Group chat: forty-seven unread... zero plans.
[long pause]
Nine PM is the new midnight, and I honor it.
[long pause]
Tapas: paying rent for three olives.
[long pause]
Let's pencil that in... in disappearing ink.
[long pause]
I muted the chat. [short pause] It evolved.
[long pause]
We should do this more often! [chuckles] Annually.
```

**ben_F_senior**
```
Early-bird buffet: cardio before soup.
[long pause]
Pickleball: where knees file HR complaints.
[long pause]
HOA newsletter: gripping seasonal content.
[long pause]
If we leave now, we beat the four o'clock seating.
[long pause]
My hip is a better forecast than the app.
[long pause]
[mischievously] Scam call? Ask them to hold for my attorney.
[long pause]
Visor on. Knees braced. Let's dink.
[long pause]
Father Time can take a number.
```

**ben_G_eighty** (read older, slower, even drier)
```
Turn that racket down. It's 4:15 PM.
[long pause]
My left knee says a storm's rolling in.
[long pause]
Is this covered by Medicare Part B?
[long pause]
If we leave now, we'll beat the 3 PM dinner rush.
[long pause]
[annoyed] Get off my meticulously edged Bermuda grass.
```

**ben_H_jokes** (his own lines from the Bulky Boyz chat; about half his jokes come from here)
```
You can pick your friends, you can pick your nose... [short pause] but you can't pick your friend's nose.
[long pause]
[chuckles] Working hard, or hardly working?
[long pause]
Don't sweat the petty things. [short pause] And don't pet the sweaty things.
[long pause]
Raw carrots give me the hiccups. It's a fact.
[long pause]
A country legend once pulled my finger.
[long pause]
Everyone talks about the Funky Drummer. [short pause] But what about the Amen Break?
[long pause]
Research has actually shown coffee to be quite good for you.
[long pause]
[excited] Hot diggity dog!
[long pause]
Have you tried turning it off and on again?
```

**ben_I_own**
```
Have you tried turning it off and on again? [short pause] No? [chuckles] Then I will.
[long pause]
Whoa, somebody overclocked that guy way past factory.
[long pause]
[excited] Hot diggity dog. Better than twenty bucks in an old PC.
[long pause]
That's like jumping from dial-up straight to a T1 line.
[long pause]
[sighs] Life is suffering. And low on RAM. Breakroom, now.
[long pause]
Hey, the student worker brought snacks. Let's go say hi.
[long pause]
A real lunch that didn't come out of a coil machine. Nice.
[long pause]
System threw a weird pop-up. Give it a minute to clear.
[long pause]
Blinking 5:00 forever, just like my parents' old VCR.
```

---

## What's next (after the audio comes back)
- Claude cuts the files into clips, trims the silence, evens out the loudness, and makes small web files.
- The game plays the clip that matches the joke's speech bubble, in the hero's voice. The old robot browser voice stays only as a backup if a clip is missing.
- Later, if you like it: short grunts for getting hit and level-ups, and voices for the interns and bosses.
