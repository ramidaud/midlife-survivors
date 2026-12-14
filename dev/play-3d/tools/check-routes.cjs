// Offline check. From dev/play-3d run node tools/check-routes.cjs.
const assert = require('node:assert/strict');
global.window = global;
require('../data.js');
require('../office-layout.js');
require('../campus.js');

const {areas,chunks,solids,X,Z} = planCampus(OFFICE_LAYOUT, OFFICE.pixels);
assert.equal(areas.length,7);
assert.deepEqual(chunks.flatMap(c=>c.desks.map(d=>[d.x*80,d.z*80,d.style])),
                 areas.flatMap(a=>a.desks));
for (const [i,a] of solids.entries()) {
  const gaps=[X-Math.abs(a.x)-a.w/2, Z-Math.abs(a.z)-a.d/2];
  for (const b of solids.slice(0,i)) {
    const dx=Math.max(0,Math.abs(a.x-b.x)-(a.w+b.w)/2);
    const dz=Math.max(0,Math.abs(a.z-b.z)-(a.d+b.d)/2);
    gaps.push(Math.hypot(dx,dz));
  }
  for (const g of gaps) assert(g<1e-6 || g>=1.19999, 'Narrow gap at '+JSON.stringify(a));
}

// Four-way flood at 5 cm. A 60 cm radius reserves a full 1.2 m passage.
for (const r of [OFFICE.body.billRadius, OFFICE.body.heroRadius, .6-1e-6]) {
  const width=40*X+1, height=40*Z+1;
  const cells=new Uint8Array(width*height);
  const index=(x,z)=>Math.round((x+X)*20)+width*Math.round((z+Z)*20);
  let total=0;
  for (let i=0;i<cells.length;i++) {
    const x=i%width/20-X, z=Math.floor(i/width)/20-Z;
    if (Math.abs(x)>X-Math.max(.4,r) || Math.abs(z)>Z-Math.max(.4,r)) continue;
    if (solids.some(b=>Math.abs(x-b.x)<b.w/2+r && Math.abs(z-b.z)<b.d/2+r)) continue;
    cells[i]=1;
    total++;
  }
  const start=index(...OFFICE_LAYOUT.spawn.map(v=>v/80)), queue=[start];
  assert.equal(cells[start],1);
  cells[start]=2;
  const steps=[1,-1,width,-width];
  for (let i=0;i<queue.length;i++) for (const step of steps) {
    const n=queue[i]+step;
    if (cells[n]===1) {cells[n]=2;queue.push(n);}
  }
  assert.equal(queue.length,total,'Isolated floor cells');
  for (const a of areas) {
    let exits=0;
    for (const sign of [-1,1]) for (const vertical of [true,false]) {
      for (let k=-49;k<=49;k++) {
        const x=(a.x+a.width*(vertical?sign/2:k/100))/80;
        const z=(a.y+a.height*(vertical?k/100:sign/2))/80;
        if (cells[index(x,z)]===2) {exits++;break;}
      }
    }
    assert(exits>=2,a.name+' has fewer than two exits');
    if (r===OFFICE.body.heroRadius) {
      assert.equal(cells[index(...a.tour.map(v=>v/80))],2,a.name);
    }
  }
  const busy=campusStart(new URLSearchParams('spot=busy'));
  if (r<=OFFICE.body.heroRadius) assert.equal(cells[index(busy.x,busy.z)],2);
  console.log(r.toFixed(2)+' m radius, '+total+' cells connected, all seven exit checks passed');
}
