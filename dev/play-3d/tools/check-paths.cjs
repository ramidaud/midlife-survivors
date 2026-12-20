const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const env={};
vm.runInNewContext(fs.readFileSync(require.resolve('../paths.js'),'utf8'),env);
function shift(index,rank=0){
  const hero={x:0,z:0,hp:5,maxHp:12};
  const bills=Array.from({length:6},(_,i)=>({x:i+.5,z:0,born:i,hp:200}));
  bills.push({x:-1,z:0,hp:200},{x:0,z:1,hp:200,isBoss:true});
  const gems=[{x:3,z:0},{x:7,z:0},{x:-1,z:0}];
  const ledger={total:0,collect(n){this.total+=n;}};
  const run={doors:{},ledger};
  const room={chaos:{},incidents:{},free:()=>true};
  const events=[];
  const path=env.createShiftPaths({room,hero,bills,gems,run,bosses:{},prefs:{motion:true},
    crowd:{reachable:()=>true},power:{pulse(){assert.fail('Reduced motion');}}});
  path.connect({visible:(x,z,tx)=>tx>=0,usable:b=>!b.isBoss,
    strike(b,d,x,z,force){b.hp-=d;b.force=force;},arc(){},sound(k){events.push(k);}});
  const meta={departments:{sales:rank,collections:rank,payroll:rank}};
  path.begin(meta,false);
  assert.ok(path.pending);
  assert.equal(path.offers().length,3);
  assert.equal(path.pick(-1),false);
  assert.ok(path.pick(index));
  assert.equal(path.pick(0),false);
  const snapshot=()=>structuredClone(path.save());
  const resume=()=>{
    const state=snapshot();path.reset(null);path.reset(structuredClone(state));path.begin(meta,true);
    assert.deepEqual(snapshot(),state);
  };
  function cast(){
    path.walk(18);
    for(let i=0;i<10;i++){path.paid();path.gem();}
    path.tick(4);
  }
  return {path,hero,bills,gems,ledger,run,room,events,cast,resume,snapshot};
}
for(const i of [0,1,2])for(const perk of [0,1]){
  const {path,bills,gems,hero,run,events,cast,resume,snapshot}=shift(i);
  for(const key of ['jobs','elites','scenes','prizes']){
    const order=snapshot()[key];
    assert.deepEqual([...order].sort(),order.map((_,k)=>k));
    assert.equal(path.order(key,0),order[0]);
  }
  cast();assert.equal(events[1],['voltage','chill','cash'][i]);
  if(i===0)assert.equal(bills.filter(b=>b.hp<200).length,3);
  if(i===1){assert.equal(bills[0].hold,2);assert.equal(bills[3].hold,undefined);}
  if(i===2){assert.ok(gems[0].pulled);assert.equal(gems[1].pulled,undefined);assert.equal(bills[0].force,7);}
  resume();
  for(let n=1;n<5;n++)cast();
  run.swarmActive=true;assert.ok(!path.pending);
  run.swarmActive=false;assert.ok(path.pending);
  assert.equal(path.offers().length,2);
  assert.ok(path.pick(perk));assert.ok(!path.pending);
  resume();cast();
  if(i===0)assert.equal(perk?path.speed:bills.filter(b=>b.hp<200).length,perk?1.2:6);
  if(i===1)assert.equal(perk?bills[0].hp:bills[5].hold,perk?189:2);
  if(i===2)assert.equal(perk?hero.hp:gems[1].pulled,perk?6:true);
  assert.equal(bills[6].hp,200);assert.equal(bills[7].hp,200);assert.ok(!gems[2].pulled);
}
{
  const {path,room,hero,ledger,resume,snapshot}=shift(0,3);
  path.walk(15);path.tick(.1);assert.equal(snapshot().casts,1);
  path.walk(15);path.tick(.5);assert.equal(snapshot().casts,1);
  room.chaos.mission={};path.tick(14);assert.equal(path.delivery,null);room.chaos.mission=null;
  for(let n=0;n<3;n++){
    path.tick(39);assert.ok(path.delivery);resume();
    hero.x=path.delivery.x;hero.z=path.delivery.z;path.tick(.01);
    assert.equal(path.delivery,null);assert.equal(snapshot().claimed,n+1);
    resume();path.tick(.01);assert.equal(snapshot().claimed,n+1);
  }
  assert.equal(ledger.total,6);assert.equal(hero.hp,8);
  path.tick(39);path.tick(13);assert.equal(path.delivery,null);assert.equal(snapshot().claimed,3);
}
console.log('All six perks, collision, cooldowns, shuffled rosters, delivery payouts and resume passed.');
