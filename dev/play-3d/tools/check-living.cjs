// Exercise the actual campus solids, attack shapes and checkpoint state.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
global.window=global;
for(const file of ['./data','./office-layout','../../src/data/breakables','./extras-data','./campus']){
  require('../'+file);
}
for(const name of ['living','furniture'])vm.runInThisContext(fs.readFileSync(require.resolve('../'+name+'.js'),'utf8'));
function scenario(i,demo=false,rush=false){
  const plan=planCampus(OFFICE_LAYOUT,80);
  planLivingOffice(plan,rush);
  const h=OFFICE_HEADS[i],hero={x:h.x,z:h.z,hp:7,maxHp:12,level:8,rerolls:0};
  const room={plan,rush,incidents:{},chaos:{},extras:{trip(){}},gates:plan.gates,
    openGate(id){plan.gates.find(g=>g.id===id).open=true;},free(){return true;}};
  const crowd={reachable:()=>true,refreshArea(){}},bosses={},bills=[];
  const run={age:45,doors:{},ledger:{total:0,collect(n){this.total+=n;}}};
  function spawnBill(v,kind,x,z){
    const b={kind,x,z,px:x,pz:z,born:0,hp:4};bills.push(b);return b;
  }
  room.addBill=(x,z)=>spawnBill(true,"bill",x,z);
  const live=createLivingOffice({room,hero,bills,run,crowd,spawnBill,bosses,prefs:{motion:true},power:{pulse(){assert.fail()}},demo,wing:i});
  live.connect({usable:()=>false,sound(){},visible:()=>true});
  live.reset();live.begin();
  return {live,run,hero,bosses,room};
}
// The opener is fair even at full stride. The second stamp can lead,
// but turning back after it is painted must never move the hit area.
for(const blocked of [false,true]){
  const {live,hero,room}=scenario(2,true);
  live.start(0);
  hero.x+=.4;live.tick(.66);
  const f=live.fight;
  assert.equal(f.aimX,hero.x);
  live.tick(1.32);
  if(blocked)room.free=()=>false;
  for(let i=0;i<9;i++){hero.x+=.15;live.tick(.05);}
  assert.ok(live.steer(f.b).speed>0);
  if(blocked)assert.equal(f.side,0);
  for(let i=0;i<32&&f.round<2;i++){hero.x+=.09;live.tick(.05);}
  assert.equal(f.round,2);
  if(blocked)assert.equal(f.aimX,hero.x);
  else assert.ok(f.aimX>hero.x&&f.aimX-hero.x<=.561);
  const paint=live.hazards.map(h=>[h.x,h.z,h.at]);
  hero.x-=5;live.tick(.09);
  assert.deepEqual(live.hazards.map(h=>[h.x,h.z,h.at]),paint);
  assert.equal(live.steer(f.b).speed,0);
}
for(const i of [0,1,2,3])for(const risk of [0,1]){
  const {live,run,hero,bosses}=scenario(i);
  assert.equal(live.spot(),i);
  live.request();assert.equal(live.pending,OFFICE_HEADS[i]);
  assert.ok(live.start(-1));assert.ok(!live.active);
  live.request();assert.ok(live.start(risk));assert.equal(live.start(risk),false);
  const before=live.fight.b.hp;
  live.tick(.68);
  assert.equal(live.hazards.length,[1,1,3,4][i]);
  assert.equal(live.steer(live.fight.b).speed,0);
  live.tick(1.3);
  assert.equal(live.damage.attackDamage,risk?2:1);
  live.tick(.05);assert.equal(live.damage,null);
  live.fight.b.hp=before*.4;
  const snap=structuredClone(live.save());
  live.reset(snap);live.begin();live.tick(.05);
  assert.equal(live.fight.b.hp,before*.4);assert.equal(live.fight.second,true);
  assert.equal(live.hazards.length,0);
  assert.deepEqual(live.save().mask,snap.mask);
  bosses.active='allHands';live.tick(1);assert.equal(live.active,false);
  bosses.active=null;live.tick(.05);
  const b=live.fight.b;
  live.reward(b);live.reward(b);
  // Keep the final pose independent of recycled enemy slots and checkpoints.
  const {px,pz}=b;
  b.px+=3;b.pz-=1;
  assert.deepEqual(live.departure,{index:i,at:live.clock,x:px,z:pz});
  assert.equal(live.save().departure,undefined);
  assert.equal(live.spot(),-1);
  assert.equal(run.ledger.total,risk?20:10);
  assert.equal(live.damageMult,i===0&&risk?1.15:1);
  assert.equal(hero.maxHp,i===1&&risk?15:12);
  assert.equal(live.xp,i===2&&risk?1.25:1);
  assert.equal(live.speed,i===3&&risk?1.15:1);
  live.tick(1.8);assert.equal(live.lights.length,0);assert.equal(live.departure,null);
  live.reset(structuredClone(live.save()));live.begin();live.tick(.1);
  assert.equal(live.spot(),-1);assert.ok(!live.fight);
}
{
  const {live,run,hero}=scenario(0,true);
  live.start(1);live.tick(46);assert.equal(live.departure,null);assert.ok(!live.active);assert.equal(run.ledger.total,0);
  const racks=live.props.filter(p=>p.rack);
  assert.equal(racks.length,3);
  for(let i=0;i<4;i++){const p=racks[1];live.contact(p.x,p.z,.1,p.x,p.z);live.tick(.4);}
  live.tick(.4);assert.ok(racks.every(p=>p.open));
  const site=live.records,panels=live.panels.filter(p=>p.site!=null&&!p.open);
  assert.equal(panels.length,4);
  const door=panels[0];
  Object.assign(hero,{x:door.x-.42,z:door.z,pushing:true,pushX:1,pushZ:0});
  for(let i=0;i<3;i++)live.tick(.4);
  assert.ok(door.open);
  Object.assign(hero,site);live.tick(.1);live.tick(.1);
  assert.equal(hero.rerolls,1);assert.equal(live.records,null);
  live.reset(structuredClone(live.save()));live.begin();live.tick(.4);
  assert.equal(hero.rerolls,1);
}
// A rush has one contract, four distinct payouts and no early results.
for(const risk of [0,1]){
  const {room,run,live,hero}=scenario(0,true),wins=[];
  room.rush=true;
  room.personality={scare(){},win:h=>wins.push(h.id)};
  assert.ok(!live.start(-1));assert.ok(live.start(risk));
  let hp=0;
  for(let i=0;i<4;i++){
    const f=live.fight;
    assert.equal(f.index,i);assert.ok(f.max>hp);hp=f.max;
    assert.equal(f.left,risk?45:80);
    live.reward(f.b);live.reward(f.b);
    assert.equal(live.cleared,i+1);
    if(i===3)break;
    live.advance();assert.equal(live.fight,null);assert.ok(live.active);
    live.tick(2.16);live.advance();
  }
  assert.deepEqual(wins,['it','hr','accounts','exec']);
  assert.equal(live.transfer,null);assert.ok(!live.active);
  assert.equal(run.ledger.total,risk?80:40);assert.equal(hero.maxHp,15);
  assert.equal(live.damageMult,1.15*1.12);
  live.reset();live.begin();assert.equal(live.cleared,0);assert.equal(live.pending.id,'it');
  let lost=false;room.personality.expired=()=>lost=true;
  live.start(risk);live.tick(81);assert.ok(lost&&live.failed);assert.equal(live.transfer,null);
}
// Rush dividers belong to the route grid. The half-health attack has
// a full warning, a unique shape and enough time to cross the new opening.
for(const i of [0,1,2,3]){
  const {live,room,hero}=scenario(i,true,true);
  const pair=live.panels.filter(p=>p.bay===i);
  assert.equal(pair.length,2);
  for(const p of pair){
    assert.ok(!p.open&&room.plan.solids.includes(p));
    assert.ok(!room.plan.solids.concat(room.gates).some(q=>q.bay==null&&
      Math.abs(p.x-q.x)<(p.w+q.w)/2&&Math.abs(p.z-q.z)<(p.d+q.d)/2));
  }
  live.start(0);live.tick(.67);
  live.fight.b.hp=live.fight.max*.5;live.tick(.01);
  assert.equal(live.hazards.length,0);
  live.tick(.22);assert.ok(pair[0].open&&!pair[1].open);
  live.tick(.4);assert.ok(pair.every(p=>p.open));assert.equal(live.routes,1);
  assert.equal(live.hazards.length,[3,1,4,8][i]);
  assert.ok(live.hazards.every(h=>h.at-h.start>=1&&h.at>live.clock));
  if(i===1){
    assert.ok(live.hazards[0].inner>.8);
    live.tick(1.08);assert.ok(!live.damage,'HR has a safe centre');
    live.tick(1.29);hero.x+=1.38;live.tick(1.08);assert.ok(live.damage);
  }else assert.ok(live.hazards.at(-1).at>live.hazards[0].at);
}
{
  const {live}=scenario(0,true,true),glass=live.panels.find(p=>p.glass&&p.bay===0);
  for(let i=0;i<4;i++){live.rupture(glass.x+.5,glass.z,.6);live.tick(.33);}
  assert.ok(glass.open);live.tick(.47);assert.equal(live.routes,1);
  live.reset();live.begin();assert.equal(live.routes,0);assert.ok(!glass.open);
}
console.log('Living office passed. Four attack patterns, both contracts, expiration, save recovery, boss interruption, chain and hidden room.');
// Lethal hits must commit exactly one finisher, even on a one-shot kill.
vm.runInThisContext(fs.readFileSync(require.resolve('../finale.js'),'utf8'));
for(let i=0;i<4;i++){
  const {room,hero,live,run}=scenario(i,true);
  room.living=live;room.personality={notice(){},win(){},scare(){}};
  const game=room.finale=createOfficeFinale({room,hero,prefs:{motion:true}});
  let paid=0;
  live.connect({visible:()=>true,sound(){},usable:()=>false,
    strike(b){assert.ok(!game.hold(b));paid++;live.reward(b);}});
  live.start(1);
  const b=live.fight.b;
  b.hp=-100;assert.ok(game.hold(b));assert.equal(b.hp,1);
  live.tick(.01);assert.equal(live.hazards.length,[5,2,5,8][i]);
  assert.ok(live.fight.last);
  for(let k=0;k<60;k++)live.tick(1/30);
  assert.equal(game.dodges,0);
  assert.equal(game.blast.index,i);
  assert.equal(paid,1);assert.equal(run.ledger.total,20);
}
{
  const {room,hero,live}=scenario(0,true);
  room.living=live;room.personality={notice(){}};
  let print;
  room.cinema={dodge(origin){print=origin;}};
  const game=room.finale=createOfficeFinale({room,hero,prefs:{motion:false},power:{pulse(){}}});
  live.start(0);live.tick(.66);live.tick(1);
  const h=live.hazards[0];assert.ok(h.near);
  hero.x-=Math.sin(h.angle);hero.z+=Math.cos(h.angle);
  live.tick(.27);
  assert.equal(game.dodges,1);assert.equal(live.damage,null);
  assert.equal(print,h.near);
  assert.ok(Math.abs(print.margin-.26)<.001);
  assert.ok(game.scale(.02)<1);assert.equal(live.damageMult,1.35);
  game.dodge({x:1,z:0});assert.equal(print,h.near,'cooldown preserves the original pose');
  assert.equal(game.scale(.3),1);
  game.tick(2.51);assert.equal(game.damage,1);
}
{
  const {live,room,hero}=scenario(2,true,true);
  const wall=live.panels.find(p=>p.cubicle&&!p.open);
  hero.x=wall.x+.55;hero.z=wall.z+.55;
  let opened=0;room.incidents.reactToGap=p=>{assert.equal(p,wall);opened++;};
  const strike=kind=>live.contact(wall.x,wall.z,.09,wall.x,wall.z,kind);
  strike('thermo');assert.ok(wall.chilled>live.clock);
  strike('chair');assert.equal(wall.hp,2,'one contact per damage window');
  live.slam(wall.x,wall.z,.2,'chair',1,0);assert.equal(wall.hp,2,'bodies share the weapon gate');
  live.tick(.34);live.slam(wall.x,wall.z,.2,'chair',1,0);assert.equal(wall.chilled,0);
  assert.ok(wall.open);assert.equal(opened,1);
  const checkpoint=structuredClone(live.save());
  hero.x+=3;live.reset(checkpoint);live.begin();
  assert.ok(wall.open,'shortcut survives reload');
}

// A stamp has one footprint for player and staff. Overlap and dashes
// never pay twice, cross cover or hit the boss. A desk takes one dent.
{
  const {live,room,hero}=scenario(2,true);
  const hits=[],dents=[];
  let open=true;
  const p={x:hero.x,z:hero.z,w:.5,d:.5};
  room.furniture={slam(q){dents.push(q);return true;}};
  live.connect({usable:b=>!b.lead,visible:()=>open,active:()=>true,
    fixtures:[p],sound(){},strike:b=>hits.push(b)});
  live.start(0);live.tick(.68);
  const b=live.fight.b,victim=room.addBill(hero.x,hero.z);
  room.addBill(hero.x+4,hero.z+3);
  hero.x-=3;live.tick(1.32);
  assert.deepEqual(hits,[victim]);assert.deepEqual(dents,[p]);
  assert.equal(live.exposed(b),1.35);
  assert.equal(live.exposed(victim),0);
  live.tick(1.36);assert.equal(live.exposed(b),0);
  const dash={dx:1,dz:0},attacker={x:p.x+.25,z:p.z};
  open=false;live.ram(attacker,dash,p.x-.12,p.z);
  assert.equal(hits.length,1);assert.equal(dents.length,1);
  assert.equal(live.exposed(attacker),0);
  open=true;
  for(let i=0;i<5;i++)live.ram(attacker,dash,p.x-.12,p.z);
  assert.deepEqual(hits,[victim,victim]);assert.equal(dents.length,2);
  assert.ok(!hits.includes(b));
  assert.ok(live.exposed(attacker)>1);
  attacker.born=12;assert.equal(live.exposed(attacker),0,'recycled slots recover their guard');
  live.connect({active:()=>true,usable:()=>false,visible:()=>true,fixtures:[p],sound(){}});
  const move={dx:1,dz:0};
  live.ram(attacker,move,p.x,p.z);
  assert.ok(live.exposed(attacker)>1,'a dent alone breaks the guard');
  live.tick(.38);live.ram(attacker,move,p.x,p.z);
  assert.ok(live.exposed(attacker)<1,'the same dash cannot extend its opening');
  live.reset();assert.equal(live.exposed(attacker),0);
}

// Only suggest a spot on walkable floor outside the marked stamp.
{
  const {live,room,hero}=scenario(2,true);
  live.start(0);live.tick(.67);
  assert.ok(live.danger&&live.fight.step);
  const p=live.fight.step;
  for(const h of live.hazards)assert.ok(Math.hypot(p.x-h.x,p.z-h.z)>=h.w+.14);
  room.free=()=>false;live.tick(.12);
  assert.equal(live.fight.step,null,'do not route through a wall');
  room.free=()=>true;hero.x=p.x;hero.z=p.z;live.tick(.12);
  assert.equal(live.danger,null);
  assert.equal(live.fight.step,null);
}
