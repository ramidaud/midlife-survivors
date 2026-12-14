// Converts src/data/start-area.js (START_AREA_LAYOUT, campus-age60-slice) into
// dev/play-3d/office-layout.js so dev/play-3d stays self-contained for GitHub Pages.
// Run: node dev/play-3d/tools/build-real-layout.cjs
const fs = require('node:fs');
const path = require('node:path');

const repoRoot = path.resolve(__dirname, '../../..');
const srcPath = path.join(repoRoot, 'src/data/start-area.js');
const outPath = path.join(repoRoot, 'dev/play-3d/office-layout.js');

global.window = {};
eval(fs.readFileSync(srcPath, 'utf8'));
const L = window.START_AREA_LAYOUT;

// Merge collinear adjacent wall segments sharing axis, side, style, and coordinate
function mergeWalls(walls) {
  const byKey = new Map();
  for (const w of walls) {
    const style = w.style || 'office';
    const side = w.side || 'interior';
    const key = w.axis === 'x'
      ? `x|${w.y}|${w.height}|${side}|${style}`
      : `y|${w.x}|${w.width}|${side}|${style}`;
    if (!byKey.has(key)) byKey.set(key, []);
    byKey.get(key).push(w);
  }
  const merged = [];
  for (const list of byKey.values()) {
    const axis = list[0].axis;
    list.sort((a, b) => axis === 'x' ? a.x - b.x : a.y - b.y);
    let cur = { ...list[0], style: list[0].style || 'office', side: list[0].side || 'interior' };
    for (let i = 1; i < list.length; i++) {
      const n = list[i];
      if (axis === 'x' && Math.abs((cur.x + cur.width) - n.x) <= 2) {
        cur.width = (n.x + n.width) - cur.x;
      } else if (axis === 'y' && Math.abs((cur.y + cur.height) - n.y) <= 2) {
        cur.height = (n.y + n.height) - cur.y;
      } else {
        merged.push({ axis: cur.axis, side: cur.side, style: cur.style, x: cur.x, y: cur.y, width: cur.width, height: cur.height });
        cur = { ...n, style: n.style || 'office', side: n.side || 'interior' };
      }
    }
    merged.push({ axis: cur.axis, side: cur.side, style: cur.style, x: cur.x, y: cur.y, width: cur.width, height: cur.height });
  }
  return merged;
}

const JOKES = {
  lobby: 'You are here. Your inbox has been here all weekend.',
  bullpen: 'Four pods, one jammed printer, and every pile marked urgent since 2009.',
  parking: 'Parked diagonally in 2021. Nobody remembers who has the keys.',
  breakroom: 'The pizza is communal. The mug and the last slice of cake are not.',
  server: 'Rows of blinking lights in the chill. Closest thing the third floor has to a fireplace.',
  conference: 'Hour nine of the roadmap sync. This definitely could have been an email.',
  executive: 'Corner office energy. Butterscotch candies included at age fifty-five.',
  wellness: 'HR says you should relax. The nap pod is still out of order.',
};

const SHORT = {
  lobby: 'Lobby',
  bullpen: 'Bullpen',
  parking: 'Parking',
  breakroom: 'Break Room',
  server: 'Server Room',
  conference: 'Conference',
  executive: 'Executive',
  wellness: 'Wellness',
};

const COLORS = {
  lobby: 0xa88b70,
  bullpen: 0x526078,
  parking: 0x303750,
  breakroom: 0xa88b70,
  server: 0x243447,
  conference: 0x3e7775,
  executive: 0x874c3b,
  wellness: 0x83a89a,
};

const TOUR = {
  lobby: [0, -296],
  bullpen: [1880, -240],
  parking: [-1520, -1120],
  breakroom: [-2040, 180],
  server: [360, -1960],
  conference: [3272, 1980],
  executive: [3920, -1840],
  wellness: [560, 1280],
  closet: [-540, 224],
  busy: [2040, -192], // Bullpen Accounting/HR/Commons hub (always open at age 40 for ?diag=1&spot=busy)
};

// Re-spaced 1.2x Bullpen desk coordinates (px at 80 px = 1 m):
// 2.40 m (192 px) pitch, 2.80 m (224 px) row spacing -> 1.36 m clear row gap, >= 2.8 m main lanes!
const BULLPEN_DESKS = [
  // Accounting pod (NW Bullpen)
  [1632, -640, 'paperwork'], [1824, -640, 'tidy'], [2016, -640, 'y2009_0'],
  [1632, -416, 'y2009_1'],   [1824, -416, 'paperwork'],
  // HR pod (SW Bullpen)
  [1632, 32, 'family_0'],    [1824, 32, 'tidy'],   [2016, 32, 'sticky_0'],
  [1632, 256, 'lunch'],      [1824, 256, 'family_1'],
  // IT pod (NE Bullpen)
  [3200, -640, 'sticky_1'],  [3392, -640, 'paperwork'], [3584, -640, 'tidy'],
  [3200, -416, 'y2009_0'],   [3392, -416, 'sticky_2'],
  // Marketing pod (SE Bullpen)
  [3104, 32, 'sticky_0'],    [3296, 32, 'lunch'],  [3488, 32, 'paperwork'],
  [3104, 256, 'family_0'],   [3296, 256, 'tidy'],
  // Manager's glass office desk (South Bullpen)
  [2200, 668, 'y2009_1'],
];

const departments = L.districts.map(d => {
  const xs = d.polygon.map(p => p[0]);
  const ys = d.polygon.map(p => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs);
  const y0 = Math.min(...ys), y1 = Math.max(...ys);
  return {
    id: d.id,
    name: d.name.toUpperCase(),
    shortName: SHORT[d.id] || d.name,
    x: Math.round((x0 + x1) / 2),
    y: Math.round((y0 + y1) / 2),
    width: x1 - x0,
    height: y1 - y0,
    polygon: d.polygon,
    color: COLORS[d.id] || 0x526078,
    joke: JOKES[d.id] || '',
    desks: d.id === 'bullpen' ? BULLPEN_DESKS : [],
    tour: TOUR[d.id] || [Math.round((x0 + x1) / 2), Math.round((y0 + y1) / 2)],
  };
});

// Keep compact assetSpecs needed for 3D footprint conversion
const assetSpecs = {};
for (const [k, s] of Object.entries(L.assetSpecs || {})) {
  assetSpecs[k] = {
    solid: !!s.solid,
    mount: s.mount || 'floor',
    fp: s.footprint ? [s.footprint.width || 0, s.footprint.back || 0, s.footprint.front || 0] : [0, 0, 0],
  };
}

const out = {
  id: L.id,
  name: 'Corporate Campus (Real Floor Plan)',
  width: L.bounds.width,
  height: L.bounds.height,
  bounds: L.bounds,
  spawn: L.spawn,
  routeWidth: L.routeWidth || 224,
  tour: TOUR,
  departments,
  floors: L.floors,
  walls: mergeWalls(L.walls),
  gates: L.gates,
  structures: L.structures || [],
  placements: L.placements.map(p => ({
    id: p.id,
    prop: p.prop,
    x: p.x,
    y: p.y,
    variant: p.variant || 0,
    district: p.district || null,
    solid: p.solid,
    mount: p.mount || null,
    caption: p.caption || null,
  })),
  partitions: (L.officeLoop && L.officeLoop.partitions) || [],
  labels: L.labels || [],
  floorDecor: L.floorDecor || [],
  assetSpecs,
  hidden: L.promotions && L.promotions.hidden ? L.promotions.hidden : null,
};

const js = `// Real 2D office floor plan (93.2 x 62.8 m at 80 px = 1 m), synced from src/data/start-area.js.
// Generated by dev/play-3d/tools/build-real-layout.cjs. Eight districts, six age gates, and the Supply Closet.
window.OFFICE_LAYOUT = ${JSON.stringify(out)};
`;

fs.writeFileSync(outPath, js, 'utf8');
console.log(`Wrote ${outPath} (${(js.length / 1024).toFixed(1)} KB):`);
console.log(`  ${departments.length} districts, ${out.floors.length} floors, ${out.walls.length} merged walls (from ${L.walls.length}), ${out.gates.length} gates, ${out.placements.length} placements, ${BULLPEN_DESKS.length} Bullpen 1.2x desks`);
