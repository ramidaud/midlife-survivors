# Codex changes

## 2026-12-13: Swarm Bill walks at game speed (Codex)

- Branch `codex/swarm-bill-gait` is ready for review. In `dev/stress-3d/?route=1&nostats=1`, choose Swarm Bill, Clean 3D and Close 2×.
- At 84 world px/s Bill takes four 21 px steps per second. Each Bill advances its own phase by displayed forward travel after collisions. The same shader motion drives the visible mesh and shadow. Stomp stays time-driven. Both GLBs and the UV mask are unchanged.
- [See the planted foot](swarm-bill-gait-v1.png). Rows show 45°, 135°, 225° and 315°. Columns show 0, 125 and 250 ms. Follow the lower shoe in the second row. Its position holds while the other foot passes. A CPU check on the exported mesh found less than 0.00001 px of straight-line stance error across 241 poses.
- Tested the live 300-Bill scene on the Mac at laptop and phone viewport sizes. The meter showed 44 whole-scene draws with the Bills in one visible batch. No new physical phone timing. A blocked Bill holds its current pose, and a turn can still pivot a planted foot. The stills isolate straight travel.

## 2026-12-13: Swarm Bill turn correction (Codex)

- Rami spotted rapid spins. Facing every separation push made Bills flip when packed together. They now face Artie with a turn limit of 360° per second and hold direction within 6 px of his center.
- A 45 ms smoothing time keeps the visible mesh from jittering. At full speed it trails the simulation by about 3 to 4 px. Collision positions are unchanged. Foot timing follows the smoothed position.
- Ran the same 600 simulation steps at 60 Hz with stationary Artie. Individual turns over 30° in one frame fell from 3,703, 14,477 and 86,969 to zero at 16, 50 and 300 Bills respectively. Rechecked the four views and 300-Bill browser scene.
