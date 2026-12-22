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
  spec.tick(.91);assert.equal(spec.winding.key,key);assert.equal(spec.current,null);
  assert.equal(hits.length,0);
  clear=false;spec.tick(2);assert.equal(hits.length,0);
  assert.equal(spec.winding,null,'lost the target during anticipation');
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
// A burning page can start the rollers. It shares the normal cooldown,
// needs a visible path and does not set the next manual batch on fire.
clear=true;spec.reset();
let hotHits=0;
room.combos.heat=()=>hotHits++;
assert.ok(spec.backfire(shred,true));assert.ok(!spec.backfire(shred,true));
spec.tick(.55);assert.equal(spec.strips[0].hot,true);
spec.tick(.5);assert.equal(hotHits,1);
// A boss can touch the casing without touching the foot switch.
clear=true;spec.reset();
const casing=(h,x,z,r)=>Math.hypot(h.x-x,h.z-z)<r;
const stamp={x:shred.x+.59,z:shred.z-.59};
clear=false;assert.equal(control.tripBoss(hero,stamp,casing),undefined);
clear=true;assert.equal(control.tripBoss(hero,stamp,casing),'Audit shredded');
assert.equal(hero.press,null);assert.ok(shred.backfire);assert.equal(shred.hot,false);
assert.equal(control.tripBoss(hero,stamp,casing),undefined,'one shared pedal cooldown');
assert.ok(!spec.use(shred,{...shred,r:2}));
spec.travel();assert.equal(spec.strips.length,0);
console.log('All 15 weapon moves, visible targets, five machine locations, warmup and checkpoint isolation passed.');

// Sample each mount before release, at recoil and during the fold.
const art=vm.runInNewContext(fs.readFileSync(require.resolve('../staff-art'),'utf8')+'\ncreateStaffArt');
const transforms=[],prefs={motion:false},specials={};
function record(mesh,...args){
  assert.ok(args.every(Number.isFinite));transforms.push(args);
  return true;
}
const draw=art({trim:{model:record},hero,prefs,bills:[],put:record,
  room:{specials,personality:{bits:[]},workshopArt:{put:record,prop:record}}}).draw;
function sample(key,time){
  transforms.length=0;
  specials.time=time;
  specials.winding=specials.current=null;
  specials[time<0?'winding':'current']={key,ink:moves[key][3],at:0};
  draw();return JSON.stringify(transforms);
}
for(const key of Object.keys(moves)){
  prefs.motion=false;
  const poses=[-.1,0,.085,.78,.99].map(time=>sample(key,time));
  assert.ok(!poses.includes('[]')&&new Set(poses).size===poses.length,key);
  prefs.motion=true;
  assert.equal(sample(key,-.1),'[]');assert.equal(sample(key,0),sample(key,.88),key);
}

// Finishers use a floor point and live occupants. No delayed reward on
// loading a checkpoint or leaving the department during the wind-down.
bills.length=0;hero.x=hero.z=0;clear=true;
const occupants=Array.from({length:8},(_,i)=>({x:1+i*.03,z:0,hp:10,born:i}));
bills.push(...occupants);
const closed=new Set();
for(const key of Object.keys(moves)){
  room.legendary.reset({[key]:1});spec.reset();
  for(const b of occupants){b.x=1;b.z=0;}
  spec.tick(1.08);
  const before=trigger;
  spec.tick(.45);assert.equal(trigger,before);
  spec.tick(.03);
  const finish=spec.current.finish;
  assert.equal(finish.count,5,key);
  assert.equal(trigger,before+5);
  closed.add(finish.first+'/'+finish.last);
  spec.tick(.19);assert.equal(trigger,before+5);
}
assert.equal(closed.size,15);
for(const block of ['wall','travel','restore','leave']){
  clear=true;spec.reset();bills[0].x=1;spec.tick(1.09);
  const before=trigger;
  if(block==='travel')spec.travel();
  if(block==='restore')spec.reset(spec.save());
  if(block==='wall')clear=false;
  if(block==='leave')for(const b of occupants)b.x=12;
  spec.tick(.55);assert.equal(trigger,before,block);
}

// Test all counter keys independently of the mutation scheduler.
const credits=[],targets=[{x:2,z:1,hp:10}];
let kit;
const counters=make({room,hero,bills:targets,run,getDeck:()=>({loadout:()=>({levels:kit})})});
counters.connect({active:()=>true,visible:()=>clear,usable:b=>b.hp>0,sound(){},
  strike(b,n,x,z,force,k){assert.ok(n>0);credits.push(k);}});
for(const key of Object.keys(moves)){
  counters.reset();kit={[key]:1,unrelated:7};
  counters.counter(hero);counters.tick(.1);
  assert.equal(credits.at(-1),key);
  assert.equal(counters.returns.length,1);
}
kit=Object.fromEntries(Object.keys(moves).map(k=>[k,1]));
counters.reset();credits.length=0;counters.counter(hero);
counters.tick(.6);assert.equal(credits.length,1,'no burst after a long frame');
for(let i=0;i<9;i++){counters.tick(.15);assert.ok(counters.returns.length<=3);}
assert.equal(credits.length,6);
counters.counter(hero);clear=false;counters.tick(.1);clear=true;
counters.travel();counters.tick(.4);assert.equal(credits.length,6);
counters.counter(hero);counters.reset(counters.save());counters.tick(.2);
assert.equal(credits.length,6,'no delayed damage on restore');
// All fifteen finishes use existing batches, also in reduced motion.
const tag={style:{}};
const artFinish=vm.runInNewContext(fs.readFileSync(require.resolve('../specials-art'),'utf8')+'\ncreateSpecialArt',
  {document:{querySelector:s=>s==='#ultimate'?tag:null}});
for(const phone of [false,true])for(const motion of [false,true]){
  const specials={traps:[],strips:[],returns:[],time:.7};
  const render=artFinish({trim:{model:record},hero,bills:[],put:record,prefs:{motion},
    room:{phone,particleTier:phone?2:0,specials,workshopArt:{put:record}}});
  for(const [key,[,,,ink]] of Object.entries(moves)){
    transforms.length=0;
    specials.current=null;
    specials.returns=[{key,ink,x:1,z:0,tx:2,tz:0,dx:1,dz:0,at:.55}];
    render.draw();assert.ok(transforms.length>0&&transforms.length<=5,key);
    specials.returns=[];transforms.length=0;
    specials.current={key,ink,a:.4,finish:{at:.46,x:2,z:-2,r:1.55}};
    render.draw();
    assert.ok(transforms.length>0&&transforms.length<=(phone||motion?6:16),key);
  }
}
console.log('Checked follow-ups, occupied floor, wall cover, travel and all finisher poses.');
