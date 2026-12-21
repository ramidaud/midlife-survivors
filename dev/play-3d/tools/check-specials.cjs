// Use the real mutation catalogue. Each move needs a target, a clear lane
// and an unlocked mutation. A saved shift must never replay a trap hit.
const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm');
const {make,legendary,moves}=vm.runInNewContext(['specials','mutations']
  .map(file=>fs.readFileSync(require.resolve('../'+file),'utf8')).join('\n')+
  '\n({make:createOfficeSpecials,legendary:createLegendaryMutations,moves:OFFICE_SPECIALS})');
const hero={x:0,z:0,hp:2,maxHp:3},bills=[],run={doors:{}};
let clear=true,trigger=0;
const room={move(b,r,dx,dz){b.x+=dx;b.z+=dz;},free:()=>true,legendary:legendary({getDeck:()=>({evolved:()=>true})}),
  personality:{notice(){},scare(){}},combos:{paper(){}}};
const spec=make({room,hero,bills,run,demo:true});
const hits=[];
spec.connect({active:()=>true,visible:()=>clear,usable:b=>b.hp>0&&!b.isBoss,
  sound(){},arc(){},strike(){trigger++;}});
spec.arm((b,key,n,dx,dz)=>{assert.ok(n>0&&Number.isFinite(dx+dz));hits.push(key);});
assert.deepEqual(Object.keys(moves).sort(),Object.keys(room.legendary.catalog).sort());
const foe={x:2,z:0,born:3,hp:80};
bills.push(foe);spec.reset();spec.tick(3);assert.equal(hits.length,0);
for(const key of Object.keys(moves)){
  room.legendary.reset({[key]:1});hits.length=0;spec.reset();
  clear=false;spec.tick(2);assert.equal(hits.length,0);
  clear=true;spec.tick(.5);assert.deepEqual(hits,[key]);
  const saved=JSON.parse(JSON.stringify(spec.save()));spec.reset(saved);
  assert.equal(spec.current,null);spec.tick(.2);assert.equal(hits.length,1);
}
assert.equal(hero.hp,hero.maxHp);
room.legendary.reset();spec.reset();
for(const p of spec.traps){
  hero.x=p.x;hero.z=p.z;foe.x=p.x+1;foe.z=p.z;
  assert.equal(spec.nearby(),p);spec.use(p);spec.use(p);
  const before=trigger;spec.tick(.35);assert.equal(trigger,before);
  if(p.id===2)assert.ok(foe.x<p.x+1&&foe.z<p.z,'rollers draw the Bill into the feed');
  spec.tick(.2);assert.equal(trigger,before+1);
  spec.reset(spec.save());spec.tick(1);assert.equal(trigger,before+1);assert.ok(!spec.nearby());
}
assert.equal(trigger,5);
// Play the actual contact transition. No keyboard, pointer or pad events.
const chaos=vm.runInNewContext(fs.readFileSync(require.resolve('../chaos'),'utf8')+'\ncreateOfficeChaos');
room.move=()=>{};room.plan={solids:[]};room.specials=spec;room.legendary.reset();
const control=chaos({room,hero,bills,run,demo:false,prefs:{motion:false},power:{pulse(){}},bossFight:()=>false});
control.connect({visible:()=>clear,active:()=>true,usable:b=>b.hp>0,sound(){},strike(){trigger++;},arc(){}});
control.reset({nextJob:500,nextElite:500,nextFusion:500});
const shred=spec.traps.find(p=>p.id===2);
hero.x=shred.x+1;hero.z=shred.z;
foe.x=shred.x;foe.z=shred.z;
const before=trigger;
control.tick(.05);control.use();assert.equal(shred.ready,0);
hero.x=shred.x;clear=false;control.tick(.05);assert.equal(shred.ready,0);
clear=true;control.tick(.05);assert.ok(shred.ready>0);
control.tick(.1);assert.ok(hero.pedalLift>.2);assert.equal(trigger,before);
control.tick(.46);assert.equal(trigger,before+1);assert.equal(hero.pedalLift,0);
hero.x+=1;control.tick(.02);hero.x-=1;control.tick(.1);
control.tick(9.1);control.tick(.6);assert.equal(trigger,before+1);
hero.x+=1;control.tick(.02);hero.x-=1;control.tick(.1);
control.tick(.57);assert.equal(trigger,before+2);
// Run an explosion through the real trap without a player step.
control.reset({nextJob:500,nextElite:500,nextFusion:500});
hero.x+=6;foe.x=shred.x+5;
room.combos.feed=()=>[{x:shred.x,z:shred.z}];
control.paid({hp:0,elite:{id:'explosive'},x:shred.x,z:shred.z});
control.tick(1.2);assert.ok(shred.ready>0);assert.equal(hero.press,null);
control.tick(.55);assert.equal(spec.strips.length,1);
const startHits=trigger;
control.tick(.5);assert.equal(trigger,startHits+1);assert.equal(spec.strips.length,0);
spec.reset();assert.ok(spec.use(shred,{...shred,r:2}));
spec.tick(.55);clear=false;spec.tick(.5);
assert.equal(trigger,startHits+1);assert.equal(spec.strips.length,0);
console.log('All 15 weapon moves, visible targets, five machine locations, warmup and checkpoint isolation passed.');
