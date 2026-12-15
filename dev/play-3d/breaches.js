// Breakable walls (Dec 15, Rami): a second way into the dead-end rooms.
// Each breach is a short new hall with a cracked drywall panel in it. The panel
// blocks like a closed door until it is smashed (coffee, remotes, podcasts,
// spreadsheets, Dad Jokes, or Artie shoving into it). Breakable any time, but
// tough, so breaking in early is a gamble while the swarm closes in.
// Numbers are plain so Rami can tweak them. Meters, x east, z south.
window.OFFICE_BREACHES = {
  hp: 60,          // coffee does 1 per hit, so about 60 hits
  shove: 4,        // damage per second while Artie pushes into the panel
  halls: [
    // A: the Executive Wing's dead-end hall now reaches the Bullpen.
    {id:'breach-bullpen-executive', name:'Executive shortcut', from:'bullpen', to:'executive',
      x0:25.0, x1:27.8, z0:-14.2, z1:-13.0, panelZ:-13.6, walls:false},
    // B: Bullpen south wall to the Conference Rooms' north wall.
    {id:'breach-bullpen-conference', name:'Conference shortcut', from:'bullpen', to:'conference',
      x0:43.6, x1:46.4, z0:6.6, z1:11.6, panelZ:9.1, walls:true},
    // C: Bullpen's south bay to the Wellness Corner.
    {id:'breach-bullpen-wellness', name:'Wellness shortcut', from:'bullpen', to:'wellness',
      x0:19.0, x1:21.8, z0:10.4, z1:12.8, panelZ:11.6, walls:true},
  ],
};

// Cut the halls into the floor plan before campus.js reads it: split any wall the
// hall crosses, add the hall floor, and give longer halls their own side walls.
(function applyBreaches(layout, B) {
  if (!layout || !B || new URLSearchParams(location.search).get('breach') === '0') {
    if (B) B.halls = [];
    return;
  }
  const px = 80, walls = [];
  for (const w of layout.walls) {
    let pieces = [w];
    for (const h of B.halls) {
      const hx0 = h.x0 * px, hx1 = h.x1 * px, hz0 = h.z0 * px, hz1 = h.z1 * px;
      const next = [];
      for (const p of pieces) {
        const horizontal = p.width >= p.height;
        const crosses = p.x < hx1 && p.x + p.width > hx0 && p.y < hz1 && p.y + p.height > hz0;
        if (!crosses || !horizontal) { next.push(p); continue; }
        if (p.x < hx0) next.push({ ...p, width: hx0 - p.x });
        if (p.x + p.width > hx1) next.push({ ...p, x: hx1, width: p.x + p.width - hx1 });
      }
      pieces = next;
    }
    walls.push(...pieces);
  }
  for (const h of B.halls) {
    layout.floors.push({ x: h.x0 * px, y: h.z0 * px, width: (h.x1 - h.x0) * px, height: (h.z1 - h.z0) * px,
      district: 'corridors', material: 'wood', breach: h.id });
    if (!h.walls) continue;
    const y = h.z0 * px + 32, height = (h.z1 - h.z0) * px - 64;
    walls.push({ axis: 'y', side: 'w', style: 'office', x: h.x0 * px - 16, y, width: 16, height });
    walls.push({ axis: 'y', side: 'e', style: 'office', x: h.x1 * px, y, width: 16, height });
  }
  layout.walls = walls;
})(window.OFFICE_LAYOUT, window.OFFICE_BREACHES);
