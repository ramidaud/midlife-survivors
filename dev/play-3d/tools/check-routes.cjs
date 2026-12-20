// Offline route & gate check for the real 93.2 x 62.8 m office campus.
// Run: node dev/play-3d/tools/check-routes.cjs
const assert = require('node:assert/strict');
global.window = global;
require('../data.js');
require('../office-layout.js');
require('../../../src/data/breakables');
require('../extras-data');
require('../campus.js');

const plan = planCampus(OFFICE_LAYOUT, OFFICE.pixels);
const { areas, chunks, solids, floorRects, gates, bounds } = plan;

assert.equal(areas.length, 8, 'Expected 8 real districts');
assert.equal(gates.filter(g=>g.toDistrict==='closet').length,2);
assert.equal(gates.filter(g=>Number.isFinite(g.age)).length, 6, 'Expected 6 age-gated doors');

// Verify crowd.js Int32Array safety (w * h must stay under 2,147,483,647)
const navCell = OFFICE.navigation.cell;
const nw = Math.floor((bounds.x1 - bounds.x0) / navCell) + 1;
const nh = Math.floor((bounds.z1 - bounds.z0) / navCell) + 1;
assert(nw * nh < 2147483647, `crowd.js Int32Array overflow: ${nw}x${nh}=${nw * nh} >= 2147483647`);
console.log(`crowd.js nav grid: ${nw}x${nh} = ${nw * nh} cells at ${navCell} m (< 2147483647 OK)`);

function inFloor(x, z, r) {
  // Point (plus small margin) must sit inside the union of the 31 real floor rectangles
  const eps = 0.08;
  for (let i = 0; i < floorRects.length; i++) {
    const f = floorRects[i];
    if (x >= f.x0 - eps && x <= f.x1 + eps && z >= f.z0 - eps && z <= f.z1 + eps) return true;
  }
  return false;
}

function testReachability(r, age, secret=false) {
  const step = 0.20; // 20 cm offline grid over 93.2 x 62.8 m (467 x 315 = 147,105 cells)
  const w = Math.floor((bounds.x1 - bounds.x0) / step) + 1;
  const h = Math.floor((bounds.z1 - bounds.z0) / step) + 1;
  const cells = new Uint8Array(w * h);
  const idx = (x, z) => Math.max(0, Math.min(w - 1, Math.round((x - bounds.x0) / step))) +
    w * Math.max(0, Math.min(h - 1, Math.round((z - bounds.z0) / step)));

  const activeSolids = solids.concat(gates.filter(g=>age<g.age && !(secret&&g.toDistrict==="closet")).map(g => ({ x: g.x, z: g.z, w: g.w, d: g.d, tag: 'gate' })));

  // Spatial bucket grid (4 m) so offline check finishes in < 150 ms
  const bSize = 4, bw = Math.ceil((bounds.x1 - bounds.x0) / bSize) + 1;
  const bh = Math.ceil((bounds.z1 - bounds.z0) / bSize) + 1;
  const buckets = Array.from({ length: bw * bh }, () => []);
  for (const s of activeSolids) {
    const bx0 = Math.max(0, Math.floor((s.x - s.w / 2 - r - bounds.x0) / bSize));
    const bx1 = Math.min(bw - 1, Math.floor((s.x + s.w / 2 + r - bounds.x0) / bSize));
    const bz0 = Math.max(0, Math.floor((s.z - s.d / 2 - r - bounds.z0) / bSize));
    const bz1 = Math.min(bh - 1, Math.floor((s.z + s.d / 2 + r - bounds.z0) / bSize));
    for (let bz = bz0; bz <= bz1; bz++) {
      for (let bx = bx0; bx <= bx1; bx++) buckets[bx + bz * bw].push(s);
    }
  }

  let openCount = 0;
  for (let gz = 0; gz < h; gz++) {
    const z = bounds.z0 + gz * step;
    const bz = Math.min(bh - 1, Math.floor((z - bounds.z0) / bSize));
    for (let gx = 0; gx < w; gx++) {
      const x = bounds.x0 + gx * step;
      if (!inFloor(x, z, r)) continue;
      const bx = Math.min(bw - 1, Math.floor((x - bounds.x0) / bSize));
      const list = buckets[bx + bz * bw];
      let blocked = false;
      for (let k = 0; k < list.length; k++) {
        const s = list[k];
        if (Math.abs(x - s.x) < s.w / 2 + r && Math.abs(z - s.z) < s.d / 2 + r) {
          blocked = true;
          break;
        }
      }
      if (!blocked) {
        cells[gx + gz * w] = 1;
        openCount++;
      }
    }
  }

  const startPt = campusStart(new URLSearchParams());
  const start = idx(startPt.x, startPt.z);
  assert.equal(cells[start], 1, `Lobby spawn (${startPt.x}, ${startPt.z}) is blocked at r=${r}`);
  const queue = new Int32Array(w * h);
  let qh = 0, qt = 0;
  cells[start] = 2;
  queue[qt++] = start;
  const dirs = [1, -1, w, -w];
  while (qh < qt) {
    const cur = queue[qh++];
    const cx = cur % w;
    for (let k = 0; k < 4; k++) {
      const n = cur + dirs[k];
      if (n < 0 || n >= cells.length || cells[n] !== 1) continue;
      if (k < 2 && Math.abs((n % w) - cx) !== 1) continue;
      cells[n] = 2;
      queue[qt++] = n;
    }
  }

  const checkSpot = (name, x, z, expected) => {
    const reached = cells[idx(x, z)] === 2;
    assert.equal(reached, expected, `${name} (${x.toFixed(2)}, ${z.toFixed(2)}) reached=${reached}, expected=${expected} (age=${age}, r=${r})`);
  };

  for (const a of areas) {
    const gate=gates.find(g=>g.toDistrict===a.id);
    checkSpot(a.name,a.tour[0]/OFFICE.pixels,a.tour[1]/OFFICE.pixels,!gate||age>=gate.age||(secret&&a.id==="executive"));
  }
  checkSpot('Supply closet',21,-18.8,secret);
  if(r<=.31){
    for(const id of ['plate','cable','map','smash']){
      const spot=campusStart(new URLSearchParams('spot='+id));
      checkSpot(id,spot.x,spot.z,['map','smash'].includes(id)||age>=50);
    }
  }
  const busy=campusStart(new URLSearchParams('spot=busy'));
  checkSpot('spot=busy',busy.x,busy.z,true);
  console.log(`Age ${age} | r=${r.toFixed(2)} m | ${qt}/${openCount} reachable cells | eight district checks + busy passed`);
}

for (const age of [40,45,50,55,60]) {
  for (const r of [OFFICE.body.billRadius,OFFICE.body.heroRadius]) testReachability(r,age);
}
testReachability(.58,60);

for(const r of [.22,.30])testReachability(r,50,true);

// Try the union of all alternative partitions. Every real shift removes
// walls from this worst case, so these paths must remain open in every roll.
require('node:vm').runInThisContext(require('node:fs').readFileSync(require.resolve('../living.js'),'utf8'));
planLivingOffice(plan);
for(const age of [40,45,50,55,60])for(const r of [.22,.30])testReachability(r,age);
testReachability(.30,50,true);
