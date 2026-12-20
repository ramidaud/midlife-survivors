// Use the real mutation catalogue. Each move needs a target, a clear lane
// and an unlocked mutation. A saved shift must never replay a trap hit.
const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm');
const {make,legendary,moves}=vm.runInNewContext(['specials','mutations']
  .map(file=>fs.readFileSync(require.resolve('../'+file),'utf8')).join('\n')+
  '\n({make:createOfficeSpecials,legendary:createLegendaryMutations,moves:OFFICE_SPECIALS})');
const hero={x:0,z:0,hp:2,maxHp:3},bills=[],run={doors:{}};
let clear=true,trigger=0;
const room={free:()=>true,legendary:legendary({getDeck:()=>({evolved:()=>true})}),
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
  spec.tick(.2);assert.equal(trigger,before+1);
  spec.reset(spec.save());spec.tick(1);assert.equal(trigger,before+1);assert.ok(!spec.nearby());
}
assert.equal(trigger,5);
console.log('All 13 weapon moves, visible targets, five machine locations, warmup and checkpoint isolation passed.');
