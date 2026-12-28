I played Deep Rock Survivor and got a little jealous. I'd always meant to make a 3D version of Midlife Survivors, but seeing a survivor game done that well in 3D gave me hope I could pull this one into that world. On December 14, I decided the whole game goes 3D.

I knew it would work when I watched it run smoothly on my iPhone and in my desktop browser, with every 3D model I threw at it. It handled all of it, and I started to wonder if I was aiming too low.

Letting go of the pixel art hurt a little. I think I was hanging on to making a recreation of Vampire Survivors, when I should have been making my own spin on it.

It isn't quite what I pictured yet. I keep going back and forth between a few looks. I want it polished and sophisticated without tipping into cartoonish, and that's hard to fit into one useful prompt. So it's a lot of tweaking.

The 2D version taught me a lot about difficulty and pacing, and this time I could think about that much earlier because I knew what I wanted. I'm still tuning it, and it's getting better.

## How it works under the hood

For the coders out there: the 3D game is three.js and plain JavaScript, with no build step, running as a static site on GitHub Pages. A push to the repo is a deploy, and I test builds right on my phone.

I didn't rewrite the rules for 3D. The 3D page reads the 2D game's own data files for weapons, bosses, music and voice lines, so both versions stay in step.

Most of the models come from Meshy, with props built in Blender. Everything ships as GLB files, in a lighter Phone version and a sharper High version.

The swarm was the real test. My first 3D Bill was built from 24 separate parts. Put 300 of him on screen and my Mac dropped to 10 frames a second. The fix was Swarm Bill: one solid piece, no skeleton, with his waddle done in a shader. Now the whole scene with 300 Bills takes 45 draw calls instead of almost 8,000.

The phone had its own hiccup, one slow frame every few seconds. It turned out to be warm-up after loading, so now the game quietly plays through the heavy moments behind the "Getting ready" screen. A hands-off hitch test checks every build for it.

The music runs on a beat clock shared with the 2D game, so songs loop on whole bars and pops land on the beat. The 2D and 3D games now share one career save, so your progress comes with you, and 3D has its own leaderboard.

Each AI has a lane. ChatGPT sets the look, Antigravity builds rooms, Codex makes models and tunes balance, and Claude writes the briefs and tests, then merges after I say OK. I'm the switchboard in the middle.

## What's next

You can play the 3D preview right now at midlifesurvivors.com/3d/, or tap TRY THE 3D PREVIEW on the classic title screen. The classic 2D game is still the default for now. First, I want to match everything the current game does. Then comes level two, Maple Falls, a full neighborhood with a few houses you can walk into. To get there, you'll survive the commute home in a mini game that's part driving sim and part survivor run, with weapons that build up faster and bigger the closer you get. Then you park, step out of the car, and the sun is going down over Maple Falls. Once that's ready, I'll share it widely.

Until then, my favorite thing in the game is the PTO power-up. Your character leaps into the air, the world slows down, and for one second you both get a little vacation.

If you liked the old version, you're going to find a lot to love about the new one.
