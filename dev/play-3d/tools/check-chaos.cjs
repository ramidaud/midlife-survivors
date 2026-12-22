// The same simulation as a shift, with a controllable clock and a single aisle.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const make=vm.runInNewContext(fs.readFileSync(require.resolve('../chaos'),'utf8')+'\ncreateOfficeChaos');
let boss=false,wall=false;
const bills=[],hits=[],sounds=[],rewards=[],hero={x:36.35,z:-6.5,level:4};
const copier={podCopier:true,x:38.22,z:-8};
const room={plan:{solids:[copier]},incidents:{},combos:{heat(){}},free:()=>true,
  move(b,r,dx,dz){b.x+=dx;b.z+=dz;}};
const run={age:48,seconds:0,doors:{},router:{story(){}},ledger:{total:0,collect(n){this.total+=n;}}};
function spawnBill(visible,kind,x,z){
  const b={kind,x,z,face:0,hp:20,born:run.seconds,stride:100,radius:.22};
  bills.push(b);return b;
}
const game=make({room,run,hero,bills,spawnBill,prefs:{motion:true},demo:true,bossFight:()=>boss,
  crowd:{reachable:()=>true},loot:{spawn:k=>rewards.push(k)},power:{pulse(){assert.fail('reduced motion');}}});
game.connect({usable:b=>!b.isBoss&&!b.dying&&b.hp>0,visible:()=>!wall,active:()=>true,
  strike:(b,n)=>hits.push([b,n]),arc(){},sound:k=>sounds.push(k),overload(p){p.trip=true;}});
function step(dt){run.seconds+=dt;game.tick(dt);}
function reset(s={}){
  bills.length=hits.length=sounds.length=0;
  game.reset({nextJob:500,nextElite:500,nextFusion:500,...s});
}
reset();
const blown=spawnBill(true,'bill',hero.x-.9,hero.z);
const center={x:hero.x,z:hero.z};
const visit=(x,z)=>{hero.x=x;hero.z=z;step(.01);};
game.use();assert.ok(!copier.trip);
visit(copier.x-.73,copier.z);assert.ok(copier.trip);
const stations=game.stations.filter(p=>!p.p);
assert.equal(stations.length,8);
for(const a of stations)for(const b of stations)if(a!==b)assert.ok(Math.hypot(a.x-b.x,a.z-b.z)>=7);
const fan=stations.find(p=>p.id==='fan'),rain=stations.find(p=>p.id==='rain');
blown.x=fan.x+.6;blown.z=fan.z;
visit(fan.x,fan.z);step(.1);assert.ok(!sounds.includes('turbine'));
step(.08);step(.05);assert.ok(blown.x>fan.x+.6);
const cloud={x:fan.x+1,z:fan.z};
wall=true;game.wind(cloud,.1);assert.equal(cloud.x,fan.x+1);
wall=false;game.wind(cloud,.1);assert.ok(cloud.x>fan.x+1);
assert.ok(sounds.includes('pedal'));assert.equal(hero.pedalLift,0);
blown.x=rain.x-.9;blown.z=rain.z;visit(rain.x,rain.z);step(.17);step(.05);
assert.equal(blown.slow,.42);
assert.ok(sounds.includes('turbine')&&sounds.includes('water'));
wall=true;game.conduct(hero.x,hero.z,hero.x-1,hero.z);step(.05);assert.equal(hits.length,0);
wall=false;game.conduct(hero.x,hero.z,hero.x-1,hero.z);step(.05);assert.equal(hits.length,1);
step(.05);assert.equal(hits.length,1);
step(.49);assert.equal(hits.length,2);
const cooled=game.save();game.reset(cooled);visit(rain.x,rain.z);step(.2);Object.assign(hero,center);assert.equal(sounds.filter(k=>k==='water').length,1);

reset();
visit(rain.x,rain.z);step(.18);step(.5);
assert.ok(!sounds.includes('current'));
step(.3);assert.ok(sounds.includes('current'),'sprinkler shorts without a weapon');
Object.assign(hero,center);
reset({nextElite:0});step(.1);
let b=bills[0];assert.equal(b.elite.id,'armor');
assert.equal(game.steer(b).speed,0);
const aim=b.elite.lockX;step(.6);hero.x+=.3;
assert.equal(game.steer(b).dx,aim);assert.ok(game.steer(b).speed>b.stride);
Object.assign(hero,center);
wall=true;assert.equal(game.steer(b),undefined);wall=false;
assert.ok(game.mitigate(b,5,'coffee')<5);assert.equal(game.mitigate(b,5,'chair'),5);assert.equal(b.elite.plates,0);
reset({nextElite:0,elite:1});step(.1);b=bills[0];
assert.ok(game.steer(b).speed>b.stride);
b.x=hero.x+1;b.z=hero.z;game.paid(b);assert.ok(!sounds.includes('fuse'));
b.hp=0;game.paid(b);game.paid(b);assert.equal(sounds.filter(k=>k==='fuse').length,1);
step(1);assert.equal(game.damage,null);step(.19);assert.equal(game.damage.attackDamage,1);
step(.1);assert.equal(game.damage,null);
// A fuse may land a pedal from across the room, once, through clear air.
reset();
const blow=()=>{game.paid({hp:0,x:fan.x+.2,z:fan.z,elite:{id:'explosive'}});step(1.19);};
wall=true;blow();assert.equal(fan.ready,0);
wall=false;blow();assert.ok(fan.ready>game.clock);assert.equal(hero.press,null);
blow();assert.equal(sounds.filter(k=>k==='turbine').length,1);
reset({nextElite:0,elite:2});step(.1);b=bills[0];
b.x=hero.x;b.z=hero.z-2;assert.ok(game.steer(b).dx<0);
step(1.6);assert.ok(game.steer(b).dx>0);assert.equal(game.mitigate(b,8,'coffee'),0);
b.face=Math.PI;assert.equal(game.mitigate(b,8,'coffee'),8);
reset({nextElite:0,elite:3});step(.1);b=bills[0];
for(let i=0;i<4;i++)spawnBill(true,'bill',b.x+.16*i,b.z);
step(1);assert.equal(bills.filter(t=>t.stride===150).length,2);
step(4.1);assert.ok(bills.every(t=>t.stride===100));

reset({nextFusion:0});
const target=spawnBill(true,'bill',hero.x+1,hero.z);
hero.memo=true;step(.1);assert.equal(hits.length,0);
Object.assign(hero,{coldBrew:true,swivel:true,polarVortex:true,punStorm:true,potluck:true});
assert.ok(game.recipes().slice(0,3).every(f=>f.active&&!f.known));
assert.equal(game.pairing('replyAll').other,'coffee');
wall=true;step(.1);wall=false;assert.ok(game.recipes().every(f=>!f.known));
step(.1);assert.ok(game.recipes()[0].fresh);step(3.7);
assert.equal(target.holdKind,'frost');assert.equal(target.holdBorn,target.born);
step(3.7);step(.4);
assert.deepEqual(sounds,['thunderbrew','blackIce','roast']);assert.equal(hits.length,4);

// Six evolutions in a legendary shift. Two activations survive a checkpoint,
// and ten seconds with no visible target breaks the streak.
const checkpoint=game.save();
reset();assert.equal(game.recipes().filter(r=>r.known&&!r.fresh).length,3);
game.reset(checkpoint);assert.equal(game.recipes().filter(r=>r.fresh).length,3);
room.legendary={};
const impacts=[];
room.furniture={contact:(...args)=>impacts.push(args)};
reset({nextFusion:0});
spawnBill(true,'bill',hero.x+1,hero.z);
step(.1);assert.equal(game.momentum,1);
step(3.7);assert.equal(game.momentum,2);
const chainSave=JSON.parse(JSON.stringify(game.save()));
game.reset(chainSave);step(3.7);
assert.equal(game.momentum,3);
assert.equal(hits.filter(([,n])=>n===14).length,1);
assert.deepEqual(impacts,[['chair',hero.x,hero.z,4.4]]);
game.reset(game.save());assert.equal(game.momentum,0);
step(3.7);assert.equal(game.momentum,1);
wall=true;step(10);assert.equal(game.momentum,0);
wall=false;step(.1);assert.equal(game.momentum,1);
assert.equal(impacts.length,1);
// Non-consecutive bits also complete a chain. The new kit can rotate
// through all four additions without permanently bypassing older recipes.
room.afterdark=true;
Object.assign(hero,{officeGossip:true,blackout:true,punStorm:false,potluck:false});
reset({nextFusion:0});
const subject=spawnBill(true,'bill',hero.x+1,hero.z);
step(.01);assert.equal(game.takeRiff(),'liquidation');assert.equal(game.takeRiff(),null);
assert.ok(game.pools[0].hot>0);assert.equal(game.momentum,1);
step(2.61);assert.equal(game.takeRiff(),'dirty');assert.ok(hits.some(([,n])=>n===8));
step(2.61);assert.equal(game.takeRiff(),'brain');assert.equal(subject.holdKind,'frost');
assert.equal(game.momentum,3);assert.equal(hits.filter(([,n])=>n===14).length,1);
const count=hits.length;step(.69);assert.equal(hits.length,count+1);
step(1.94);assert.equal(game.takeRiff(),'toxic');step(.36);assert.equal(subject.slow,.31);
step(2.3);assert.ok(sounds.includes('thunderbrew'));
delete room.afterdark;
delete room.legendary;
const enter=()=>{hero.x=game.mission.x;hero.z=game.mission.z;};
for(let job=0;job<4;job++){
  reset({nextJob:0,job});step(.05);
  assert.equal(game.mission.id,job);
  const before=game.mission.left;
  boss=true;step(3);assert.equal(game.mission.left,before);assert.equal(game.intense,false);
  boss=false;enter();
  if(job===1){
    hero.walking=true;step(2.1);assert.equal(game.mission.progress,0);
    hero.walking=false;step(1);game.reset(JSON.parse(JSON.stringify(game.save())));step(1);
  }else if(job===2){
    step(.12);assert.equal(game.mission.stage,1);assert.ok(Math.hypot(hero.x-game.mission.x,hero.z-game.mission.z)>1);
    enter();step(.12);
  }else if(job===3){
    for(let i=0;i<8;i++)step(1);
    assert.equal(bills.length,8);
  }else step(.1);
  assert.equal(game.mission,null);game.reset(game.save());step(.1);
  assert.equal(rewards.length,job+1);
}
assert.deepEqual(rewards,['pack','pto','pizza','pto']);assert.equal(run.ledger.total,32);
reset({nextJob:0});step(.1);step(12);assert.equal(game.mission,null);assert.equal(rewards.length,4);
// Adjacent pools conduct on a delay. A wall or a dry aisle stops the chain.
for(const blocked of [false,true]){
  reset();
  const puddles=[0,1.65,3.3,6].map(x=>game.flood(x,0,1,6));
  wall=false;puddles[0].spark=.1;
  wall=blocked;step(.11);assert.ok(puddles[0].hot);assert.equal(puddles[1].hot,0);
  step(.4);assert.equal(!!puddles[1].hot,!blocked);assert.equal(puddles[2].hot,0);
  step(.4);assert.equal(!!puddles[2].hot,!blocked);assert.equal(puddles[3].hot,0);
  step(6);assert.equal(game.pools.length,0);
}
console.log('Office Chaos passed. Machinery, walls, elites, fusion, mission clocks, restore and payouts.');

// Puddle propagation uses game time. A spill only trips its neighbour
// once, respects cover, and cannot evict the eighth ordinary pool.
reset();wall=false;
const chair={x:11.3,z:9,fixture:{}},slams=[];
room.furniture={slam:p=>slams.push(p)};
game.connect({usable:()=>false,visible:()=>!wall,active:()=>true,fixtures:[chair],
  hazard(){},sound(){},arc(){}});
const brew=game.spill(10,9);
assert.ok(brew);assert.ok(!game.spill(10.1,9.2));
game.flood(8.3,9,.83,6);game.conduct(8.3,9,8.3,9);
assert.ok(brew.spark);step(.4);assert.ok(brew.hot);assert.equal(slams.length,0);
step(.27);assert.deepEqual(slams,[chair]);
step(2.61);game.conduct(10,9,10,9);step(.4);assert.equal(slams.length,1);
reset();wall=true;const dry=game.spill(10,9);
game.conduct(10,9,10,9);step(.7);assert.equal(dry.hot,0);
for(let i=0;i<7;i++)game.flood(1,1,1,2);
assert.ok(!game.spill(12,12));assert.ok(game.pools.includes(dry));
reset();wall=false;
game.connect({usable:b=>b.hp>0,visible:()=>!wall,active:()=>true,
  strike:(b,n)=>hits.push([b,n]),arc(){},sound(){}});
game.flood(14,10,1,4);
const actor={x:13,z:10};
assert.equal(game.tripBoss(actor,{},()=>true),undefined);
game.conduct(14,10,14,10);wall=true;
assert.equal(game.tripBoss(actor,{},()=>true),undefined);
wall=false;
for(let i=0;i<8;i++)spawnBill(true,'bill',14,10);
assert.equal(game.tripBoss(actor,{},()=>true),'Power surge');
assert.equal(hits.length,4);
assert.equal(game.tripBoss(actor,{},()=>true),undefined,'one discharge per charge');
