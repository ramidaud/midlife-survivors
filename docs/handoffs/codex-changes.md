# Codex changes

## 2026-12-13: Swarm Bill walks at game speed (Codex)

- Branch `codex/swarm-bill-gait` is ready for review. In `dev/stress-3d/?route=1&nostats=1`, choose Swarm Bill, Clean 3D and Close 2×.
- At 84 world px/s Bill takes four 21 px steps per second. Each Bill advances its own phase by actual distance after collisions. The same shader motion drives the visible mesh and shadow. Stomp stays time-driven. Both GLBs and the UV mask are unchanged.
- [See the planted foot](swarm-bill-gait-v1.png). Rows show 45°, 135°, 225° and 315°. Columns show 0, 125 and 250 ms. Follow the lower shoe in the second row. Its position holds while the other foot passes. A CPU check on the exported mesh found less than 0.00001 px of straight-line stance error across 241 poses.
- Tested the live 300-Bill scene on the Mac at laptop and phone viewport sizes. The meter showed 44 whole-scene draws with the Bills in one visible batch. No new physical phone timing. A blocked Bill holds its current pose, and abrupt direction changes can pivot the planted foot. The stills isolate straight travel.
