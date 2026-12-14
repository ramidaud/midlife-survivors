# Villain defeats and the next 3D characters (proposal, Dec 14)

Status: **proposal**. Nothing here is decided until Rami says so, one item at a time. No other tool gets a brief until he approves.

Try it first: midlifesurvivors.com/dev/defeats/ (Swarm Bill, five defeat styles, Shred, Slow motion, phone test).

## 1. How defeats stay cheap with 300 villains

- **Four shared pools** for every villain in the game: scraps (paper, plastic, sprinkles), drops (tears, coffee, frosting), puffs (dust, steam, smoke) and floor marks (stamps and splats from one picture sheet).
- A pool is a fixed set of slots drawn in one go. When a villain goes down, the game writes where and when each piece starts; the graphics chip works out where it is every frame. Oldest pieces get recycled first.
- So defeats cost **4 draw calls in total**, whether 1 villain pops or 300 do, and adding a new villain adds zero.
- Each villain's defeat is a short **recipe** in a data list (like enemies and weapons): which pools, how many pieces, which colors, which stamp, which sound. Rami can tune the jokes without touching game logic.
- Floor marks fade after 9 seconds, like the 2D scraps. One mark per defeat at most.

## 2. Defeat recipe per villain (draft)

| Villain | Goes down how | Pools |
|---|---|---|
| **Bill** (DECIDED Dec 14, Rami: Bill's mix) | Flinch, flatten, paper poof, red PAID stamp. About 1 in 4 cries first. | scraps, puffs, marks, drops |
| **Late Fee** | Spins like a pinwheel and pops into small russet scraps. | scraps, puffs |
| **Spam Likely** | Ringtone cuts off mid-ring, case cracks into plastic chips, CALL ENDED mark. | scraps, marks |
| **Calendar Invite** | Rips in half, pages flap away, DECLINED stamp. | scraps, marks |
| **Late-Night Donut** | Big frosting SPLAT on the carpet and a sprinkle burst. | drops, scraps, marks |
| **Back Twinge** | A loud crack, then a hiss of steam like a heat pack. | puffs |
| **Reply-All Chain** (elite) | Bursts link by link, envelopes fan out, UNSUBSCRIBED stamp. | scraps, marks |
| **3 AM Thought** | Yawns, then floats up as a few Zzz and a soft puff. No splat (it was only a thought). | puffs |
| **Group Chat** | Bubbles pop like balloons, "left the chat". | puffs, scraps |
| **Math Homework** | Crumples into a ball, bounces away, eraser crumbs. | scraps |
| **Bosses** | Keep today's boss defeat (slow motion, white flicker, topple, confetti, boss stamp), rebuilt in 3D with the same pools, just bigger. | all four |

Tears go to villains with faces when it's funny (Bill, Calendar Invite, Group Chat), never every time.

## 3. Order for the next 3D characters (draft)

Goal: the first five years of a run (ages 40 to 45) fully in 3D, so Rami can play the early game, then the age-50 batch.

| # | Character | Why now | Look | Brief | Build |
|---|---|---|---|---|---|
| 1 | **Late Fee** | Bill split in two: reuse Swarm Bill, smaller and russet, one sitting | (Bill's) | Claude | Claude |
| 2 | **Spam Likely** | Next to appear (age 42), new move (ring, then dash) | ChatGPT | Claude | Codex |
| 3 | **Late-Night Donut** | Age 45, best splat in the game | ChatGPT | Claude | Codex |
| 4 | **Calendar Invite** | Age 45, charges in lines | ChatGPT | Claude | Codex |
| 5 | **Annual Performance Review** (first boss) | Age 45 boss, close-up model, separate from crowd models | ChatGPT | Claude | Codex |
| 6 | Age-50 batch: Back Twinge, Reply-All, 3 AM Thought | After 1 to 5 are in | ChatGPT | Claude | Codex or Antigravity |

- Crowd villains follow Swarm Bill's rules: one piece, one material, about 1,000 triangles, motion done on the graphics chip, 300 on screen at 60 fps on the iPhone (Phone quality is the gate).
- Codex builds crowd villains because it already knows Swarm Bill's motion code; it starts after gameplay Artie passes. Antigravity stays on rooms.
- ChatGPT can paint Spam Likely's look while Codex is still on Artie, so nothing waits.

## Decisions to bring Rami, one at a time
1. ~~Which Bill defeat feels best~~ **Decided Dec 14: Bill's mix.**
2. ~~The character order~~ **Decided Dec 14: Late Fee, then Spam Likely.** The rest of the order stays a draft.
3. Who builds (Codex for crowd villains) and when to send the first ChatGPT look brief.
