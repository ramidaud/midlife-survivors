# Beat audio: every sound on the music's beat

**Decided Dec 15, 2026 (Rami):** "I loveeeee the beat lab, lets keep that the foundation for all the sounds in the game." The Beat lab (`dev/beat-lab/`) is the reference for how the game sounds, in 2D and 3D.

## The idea in three lines
- One **beat clock** knows where every beat of the playing song falls.
- Every sound asks the clock *when* to play. Busy sounds wait for the next sixteenth note (never more than about 130 ms). Moments wait for the next beat or bar. Urgent feedback (getting hurt) never waits.
- Pitched sounds play **in the song's key**, so a chain of gems becomes a little tune.

## What we know already
- All seven music tracks hold a steady tempo (measured Dec 15): calm 126 bpm, busy and chaos 120, boss 102.5, title 105, lounge 85, retirement 90.
- The 2D music player crossfades each loop over 4 seconds. That knocks the beat out of line, so it has to change.
- Most tracks fade out over their last few seconds, so a loop must end on the last **whole bar before the fade**, not at the end of the file.
- The 3D game has no music yet, and its sounds are made in code (`dev/play-3d/defeats.js`). Good news: code-made sounds are the easiest to put on a beat.

## Steps (one at a time, each one playable)
| # | Step | What Rami will hear |
|---|---|---|
| 1 | **[done Dec 15, V. 2.48.1]** **Shared beat clock + whole-bar music loops.** A new `src/beat.js` used by both games. Tempo, first beat and key for each track go into `src/data/music.js`. The 2D music loops on whole bars and switches tracks on a bar line. | 2D music loops with no seam and changes on the beat (a boss arriving, turning 50). No other change yet. |
| 2 | **[done Dec 15, V. 2.48.2]** **2D hits, gems and coins on the beat.** Through the clock, with the same snap table and the 3-per-sixteenth cap as the lab. Gem chains climb the scale. | The 2D swarm starts to groove. |
| 3 | **[done Dec 15, V. 2.48.3]** **Music in 3D.** The same tracks by age, plus the boss track, on the shared clock. | The 3D office finally has music. |
| 4 | **[done Dec 15, V. 2.48.5]** **3D pops, gems and rings on the beat.** `defeats.js` asks the clock before it plays. | The 3D swarm grooves like the lab. |
| 5 | **[done Dec 15, V. 2.48.6]** **Moments on the beat.** Level up, chest, Dad Joke and boss sounds on the next beat (the boss *music* still changes on the bar; the boss sound waits only a beat so it stays with the picture), music dipping under a joke. 3D gets a level-up sound. | The big moments land with the music. |
| 6 | **[done Dec 15, V. 2.48.7]** **Office Band (3D Settings > Music > BAND).** The loop built from game sounds, adding a layer as you age, as an option or a mode. | A song made of the game itself. |

## The rule for new sounds
Every new sound gets a line in the snap table: sixteenth, eighth, beat, bar, or never (only for urgent feedback). If it has a clear pitch, it also gets its root note so it can be tuned to the song. Its own wait stays under an eighth of a second unless it is a moment.

## Not doing
- No rhythm-game rules. You're never punished for being off the beat; the only input is still moving.
- No new ElevenLabs music or sound generation without Rami's go (credits).
