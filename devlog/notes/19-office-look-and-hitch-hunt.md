# Memo 19 notes: the office goes 3D, and the hunt for a hiccup (Dec 14, 2026)

Raw material for a future memo. Rami's words first: this needs his voice memo and answers to the questions below before any post is drafted. Screenshots are in `devlog/img/19/`.

## What happened (facts, in order)
1. **The question.** Rami wanted the levels as polished as Artie, with their own indie look. Plan: one sample room first (the office). ChatGPT sets the look, Claude writes the brief with the limits, Antigravity builds it.
2. **ChatGPT's paintings.** "Office at 4:59": a soft, miniature-diorama office with a jammed copier, a mail sorter, a water cooler and a clock stuck at 4:59.
3. **Diorama vs Clean 3D.** Claude built both looks side by side with ChatGPT's desk, Artie and the swarm. Rami leaned Diorama, but on his iPhone it flickered, stuttered and shimmered. Three rounds of fixes, then a middle option, "Warm Clean". It still glitched on his phone, so Rami picked **plain Clean 3D for now**. Diorama and Warm Clean are parked, not dead.
4. **Antigravity's first pass.** A 20 by 14 m office, wide lanes for 300 Bills, the landmarks from the paintings, and a desk slimmed from 28k to 3.7k triangles. It was steady on the iPhone. Rami compared two shadings with a toggle ("Soft" vs the "Punchy" look from the earlier swarm test) and picked Soft.
5. **Step 2.** A sticker sheet (4:59 clocks, mug sign, sticky notes, coffee ring), a 3-layer city outside the windows, and a floor that stands out. It got cheaper too: 9 draw calls, down from 15.
6. **The hiccup hunt.** The phone kept showing a frame of about 36 ms every few seconds, even with only 16 Bills, while the Mac never did. Claude added a one-tap "Hitch hunt" that switches things off one at a time. Run 1: hitches only in the first row. Run 2, with "Everything on" repeated between rows: all zeros. So the hiccup is a warm-up cost right after loading (shaders and the 15 MB Artie getting ready), not something that costs every frame. Fix: warm everything up before play starts.

7. **Finishing the room.** Antigravity did the whole finish in one go: bigger stickers and a big 4:59 clock, clutter from the paintings, a lighting finish, quiet office loops (blinking cursors, cooler bubbles, a clock stuck at 4:59), and two quality levels. Phone stays light; High (desktops) uses ChatGPT's full 28k desk because Rami missed the detail.
8. **The gate.** The first iPhone run still hitched for a moment at the start. Claude let the "Getting ready..." screen run 2.5 seconds longer. Next run: **0 hitches on all four rows at 60 fps** (`devlog/img/19/iphone-gate-passed.png`). On the Mac, High ran at 100 fps with 0 hitches.

## Things a reader might learn
- A look that's pretty on a laptop can break on a phone. Test on the real device.
- "60 fps" can hide stutter. Count the slow frames, not just the average.
- iPhone Safari holds web pages to 60 fps by default, even on 120 Hz screens.
- To find a bug, switch one thing off at a time, and repeat the baseline so luck doesn't fool you.

## Interview questions for Rami (rough answers are fine)
1. What did you feel when the Diorama look kept glitching? Was it hard to let it go?
2. You're a photographer. What did you see in Soft vs Punchy that made you pick Soft?
3. What's it like steering three AIs (ChatGPT, Claude, Antigravity) on one room?
4. The office at 4:59: is that a real feeling from your work days?
5. Anything surprise you about how a "hiccup" gets hunted down?

## Changelog note
These were test pages (`dev/`), not game builds, so nothing goes in the player changelog (`src/data/version.js`) yet. The changelog gets an entry when the 3D office reaches the actual game.
