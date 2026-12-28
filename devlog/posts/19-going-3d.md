I played Deep Rock Galactic: Survivor back in November. It's the same kind of game I'm making, a survivors-like, but in 3D.^[Survivor is a top-down spin-off of the first-person original, built on the Vampire Survivors formula. Funday started it after a conversation about Vampire Survivors with Ghost Ship's CEO at Gamescom 2022. More on [Wikipedia](https://en.wikipedia.org/wiki/Deep_Rock_Galactic:_Survivor).] I felt both excited to see it in practice and done so well, but also a little jealous that I didn't start working on that before I saw this.

Here's a bit of my run from that night: the countdown to get to the drop pod at the end of a stage.

<video src="img/18-drg-drop-pod.mp4" poster="img/18-drg-drop-pod.jpg" autoplay muted loop playsinline controls></video>

*My run, Nov 16. [Deep Rock Galactic: Survivor](https://store.steampowered.com/app/2321470/Deep_Rock_Galactic_Survivor/) is made by [Funday Games](https://www.fundaygames.dk/deep-rock-galactic-survivor) and published by Ghost Ship Publishing.*

**Get it:** [Steam](https://store.steampowered.com/app/2321470/Deep_Rock_Galactic_Survivor/) · [Xbox](https://www.xbox.com/en-us/games/store/-/9phgqprbbsxk) · [PlayStation 5](https://store.playstation.com/concept/10019431/) · [Nintendo Switch](https://www.nintendo.com/us/store/products/deep-rock-galactic-survivor-switch/) · [iPhone and iPad](https://apps.apple.com/us/app/6742194903) · [Android](https://play.google.com/store/apps/details?id=com.ghostshippublishing.deeprockgalacticsurvivor). The phone versions are free to try.

I'd always meant to make a 3D version of Midlife Survivors, but seeing a survivor game done that well in 3D gave me hope I could pull this one into that world. On December 14, I decided the whole game goes 3D.

I knew it would work when I watched it run smoothly on my iPhone and in my desktop browser, with every 3D model I threw at it. It handled all of it, and I started to wonder if I was aiming too low.

Back in November, I pictured a kind of three-quarter top-down level with multiple heights and places to explore, with really great animation art for the enemies, the heroes and the bosses. I also wrote that I didn't want to undersell the pixel art thing I'd been building this whole time.

Letting go of the pixel art hurt a little. I think I was hanging on to making a recreation of Vampire Survivors, when I should have been making my own spin on it.

It isn't quite what I pictured yet. I keep going back and forth between a few looks. I want it polished and sophisticated without tipping into cartoonish, and that's hard to fit into one useful prompt. So it's a lot of tweaking.

The 2D version taught me a lot about difficulty and pacing, and this time I could think about that much earlier because I knew what I wanted. I'm still tuning it, and it's getting better.

## How it works under the hood

For the coders out there: the 3D game is three.js and plain JavaScript, with no build step, running as a static site on GitHub Pages. A push to the repo is a deploy, and I test builds right on my phone.

I didn't rewrite the rules for 3D. The 3D page reads the 2D game's own data files for weapons, bosses, music and voice lines, so both versions stay in step.

The models come from [Meshy](https://www.meshy.ai/) and [Tripo](https://www.tripo3d.ai/), with props built in Blender. Everything ships as GLB files, in a lighter Phone version and a sharper High version.

Here are some of them, straight from the game files. Tap Meet the cast, pick a character, then drag to spin them around.

<div class="video-embed explore"><iframe title="The Midlife Survivors cast as 3D models you can spin" loading="lazy" src="https://midlifesurvivors.com/devlog/viewer/19/" allow="fullscreen"></iframe></div>

The swarm was the real test. My first 3D Bill was built from 24 separate parts. Put 300 of him on screen and my Mac dropped to 10 frames a second. The fix was Swarm Bill: one solid piece, no skeleton, with his waddle done in a shader. That brought the whole scene with 300 Bills down to 45 draw calls instead of almost 8,000.

The phone had its own hiccup, one slow frame every few seconds. It turned out to be warm-up after loading, so now the game quietly plays through the heavy moments behind the "Getting ready" screen. A hands-off hitch test checks every build for it.

The music runs on a beat clock shared with the 2D game, so songs loop on whole bars and pops land on the beat. The 2D and 3D games now share one career save, so your progress comes with you, and 3D has its own leaderboard.

Each AI has a lane. ChatGPT sets the look, Antigravity builds rooms, Codex makes models and tunes balance, and Claude writes the briefs and tests, then merges after I say OK. I'm the switchboard in the middle.

## What's next

You can play the 3D preview right now at midlifesurvivors.com/3d/, or tap TRY THE 3D PREVIEW on the classic title screen. The classic 2D game is still the default for now. First, I want to match everything the current game does. Then comes level two, Maple Falls, a full neighborhood with a few houses you can walk into. To get there, you'll survive the commute home in a mini game that's part driving sim and part survivor run, with weapons that build up faster and bigger the closer you get. Then you park, step out of the car, and the sun is going down over Maple Falls. Once that's ready, I'll share it widely.

Further out, I keep thinking about my gaming group. The original Deep Rock Galactic is what we play together, and it was just a lot of fun to play in a group. I wouldn't mind seeing a survivor game take on a multiplayer aspect. I think it would be a really fun experience to share with someone else, or a group of people, and I'd certainly consider that for future versions of Midlife.

Until then, my favorite thing in the game is the PTO power-up. Your character leaps into the air, the world slows down, and for one second you both get a little vacation.

If you liked the old version, you're going to find a lot to love about the new one.
