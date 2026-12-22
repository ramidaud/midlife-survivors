// The map searches the same walkable area as the hero. No WebGL required.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const src=fs.readFileSync(require.resolve('../extras.js'),'utf8');
const {officeRoute}=vm.runInNewContext(src+';({officeRoute})',{window:{},OFFICE:{body:{heroRadius:.3}}});
const grid={},start={x:2,z:2};
let open=false;
const room={
  plan:{bounds:{x0:0,x1:10,z0:0,z1:10}},
  free(x,z,r){
    return x>=r&&z>=r&&x<=10-r&&z<=10-r&&
      (Math.abs(x-5)>r+.1||open&&z>6+r&&z<8-r);
  }
};
assert.equal(officeRoute(room,start,8,2,grid),null);
const initial=grid.queue;
open=true;
const route=officeRoute(room,start,8,2,grid);
assert.ok(route.length>2);
assert.equal(grid.queue,initial);
assert.ok(Math.hypot(route.at(-1).x-8,route.at(-1).z-2)<.4);
for(let i=1;i<route.length;i++){
  const a=route[i-1],b=route[i];
  assert.ok(a.x===b.x||a.z===b.z);
  for(let j=0;j<=100;j++)
    assert.ok(room.free(a.x+(b.x-a.x)*j/100,a.z+(b.z-a.z)*j/100,.3));
}
open=false;
assert.equal(officeRoute(room,start,8,2,grid),null);
assert.equal(officeRoute(room,start,NaN,2,grid),null);
assert.equal(officeRoute(room,start,40,-10,grid),null);
console.log('Closed and reopened paths, player clearance, stale routes and buffer reuse passed.');
