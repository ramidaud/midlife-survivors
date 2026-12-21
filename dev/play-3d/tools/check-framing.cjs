// Simulate the camera clock without a GPU. No random spawns or timed waits.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const frame=vm.runInNewContext(fs.readFileSync(require.resolve('../cinema'),'utf8')+'\nofficeFraming');
for(const phone of [false,true]){
  const living={clock:0,hazards:[]},room={phone,living,camera:{right:4,top:7}};
  const run={seconds:0},hero={x:1,z:-2},prefs={motion:false};
  const f=frame(room,hero,prefs,run),s=f.shot;
  const actor={x:3,z:-2,born:1};
  const advance=(frames,n=0)=>{
    for(let i=0;i<frames;i++){
      living.clock=run.seconds+=1/60;f.step(1/60,null,n);
      assert.ok(Math.hypot(s.x,s.z)<=.561,'lead room capped');
      assert.ok(Number.isFinite(s.zoom));
    }
  };
  advance(25);assert.equal(s.phase,'walk');
  living.fight={b:actor};
  advance(32);assert.equal(s.phase,'entrance');assert.ok(s.fade&&!s.quiet);
  assert.ok(s.zoom>0&&s.x>0);
  advance(110);assert.equal(s.phase,'duel');assert.ok(s.quiet);
  living.fight=null;
  living.departure={x:actor.x,z:actor.z,at:living.clock};
  advance(40);assert.equal(s.phase,'finish');assert.ok(s.zoom>.09);
  living.departure=null;advance(125);assert.ok(!s.quiet&&!s.fade);
  advance(88,12);assert.equal(s.phase,'swarm');assert.ok(s.zoom<-.06);
  advance(20);assert.ok(s.quiet,'brief gap does not expand the HUD');
  advance(110);assert.ok(!s.quiet&&Math.abs(s.zoom)<.005);
  prefs.motion=true;living.fight={b:actor};advance(70,12);
  assert.ok(s.quiet);assert.equal(Math.abs(s.x)+Math.abs(s.z)+Math.abs(s.zoom),0);
  f.reset();assert.ok(!s.quiet&&!s.pressure&&!s.fade);
}
console.log('Passed camera framing, HUD hold and reduced motion on high and phone.');
