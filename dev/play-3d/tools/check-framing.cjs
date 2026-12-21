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
{
  const rhythm=vm.runInNewContext(fs.readFileSync(require.resolve('../cinema'),'utf8')+'\nofficeRhythm');
  const room={particleTier:0},run={seconds:0},prefs={},hero={x:0,z:0};
  const r=rhythm(room,hero,run,prefs);
  for(let i=0;i<500;i++)r.strike(0,0);
  assert.equal(r.intensity,0,'one frame cannot fill the meter');
  run.seconds=.1;
  assert.ok(Math.abs(r.shake({x:1,z:0}))>.1);
  assert.equal(r.shake({x:6,z:0}),0);
  prefs.motion=true;assert.equal(r.shake(hero),0);
  for(let i=0;i<8;i++){run.seconds+=.25;r.strike(0,0);}
  assert.equal(r.intensity,3,'Reduce Motion preserves the score');
  run.seconds+=5;assert.equal(r.intensity,0);
  r.dodge();assert.equal(r.dodgeAge,0);
  r.strike(0,0,3,true);run.seconds+=1;
  assert.ok(r.rest);r.strike(0,0,3);assert.equal(r.intensity,0);
  run.seconds+=2.2;assert.ok(!r.rest);
  r.reset();assert.ok(!r.moving&&r.dodgeAge>1);
}

// Exercise the actual cast node names. High Artie's hand mesh is bigger
// than the suit, and only the graduate has a skinned Face.
{
  const echo=vm.runInNewContext(fs.readFileSync(require.resolve('../cinema'),'utf8')+'\nofficeEcho');
  class Matrix4 {copy(){return this;}makeTranslation(){}multiplyMatrices(){}}
  class Mesh {
    constructor(geometry){this.geometry=geometry;this.matrix=new Matrix4();}
    bind(s){this.skeleton=s;}
  }
  class MeshBasicMaterial {
    constructor(){this.color={setHex(){},copy(){}};}
    clone(){return new MeshBasicMaterial();}
  }
  class Skeleton {constructor(bones){this.bones=bones;}}
  const T={Matrix4,Mesh,SkinnedMesh:Mesh,MeshBasicMaterial,Skeleton};
  for(const quality of ['phone','high'])for(const name of ['artie10','grad15','ben-08c','coach-08c']){
    const b=fs.readFileSync(__dirname+'/../models/heroes/'+quality+'/'+name+'.glb');
    const glb=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)));
    const skeleton=new Skeleton([{matrixWorld:new Matrix4()}]);
    const meshes=glb.nodes.filter(n=>n.mesh!=null).map(n=>({
      isMesh:true,geometry:n.name,isSkinnedMesh:n.skin!=null,skeleton
    }));
    const root={position:{x:0,z:0},updateMatrixWorld(){},getObjectByName:n=>meshes.find(m=>m.geometry===n)};
    const parts=new Set(),rig={root,onSwap(f){this.swap=f;}},room={},prefs={},clock={dodgeAge:0};
    const print=echo(T,{add:p=>parts.add(p),remove:p=>parts.delete(p)},rig,room,prefs,clock);
    print.capture(root.position);print.draw();
    const visible=()=>[...parts].filter(p=>p.visible);
    assert.deepEqual(visible().map(p=>p.geometry).slice(0,3),['Suit','Face','Hands']);
    assert.equal(!!visible()[1].skeleton,name==='grad15');
    assert.ok(parts.size<=4);
    clock.dodgeAge=.52;print.draw();assert.equal(visible().length,0);
    for(const reduced of [true,false]){
      prefs.motion=reduced;room.particleTier=reduced?0:2;
      clock.dodgeAge=0;print.capture(root.position);print.draw();assert.equal(visible().length,0);
    }
    rig.swap();assert.equal(parts.size,0);
  }
}

// A recovery must not resize in a fight or oscillate on a struggling phone.
for(const lost of [0,1]){
  const room={particleTier:0,lightPhone:false};
  const budget=vm.runInNewContext(fs.readFileSync(require.resolve('../cinema'),'utf8')+'\nofficeDetailBudget')(room);
  const second=(fps,busy=false)=>budget.sample(fps,0,true,busy,lost);
  second(19);second(19);budget.pause();assert.equal(second(22),null);
  second(22);assert.equal(second(22),'reduce');room.lightPhone=true;
  assert.equal(room.particleTier,2);
  for(let i=0;i<15;i++)assert.equal(second(55,true),null);
  assert.equal(room.particleTier,lost);
  for(let i=0;i<11;i++)assert.equal(second(55),null);
  assert.equal(second(55),lost?null:'restore');
  if(!lost){
    room.lightPhone=false;
    second(21);second(21);assert.equal(second(21),'reduce');room.lightPhone=true;
    for(let i=0;i<30;i++)assert.equal(second(55),null);
  }
}
{
  const room={particleTier:0,lightPhone:false};
  const budget=vm.runInNewContext(fs.readFileSync(require.resolve('../cinema'),'utf8')+'\nofficeDetailBudget')(room);
  for(let i=0;i<30;i++)assert.equal(budget.sample(31,0,true,false,0),null);
  for(let i=0;i<13;i++)assert.equal(budget.sample(31,0,true,true,0),null);
  assert.equal(budget.sample(31,0,true,true,0),'reduce');
}
