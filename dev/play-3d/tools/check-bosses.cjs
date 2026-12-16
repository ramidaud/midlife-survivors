// node dev/play-3d/tools/check-bosses.cjs
// Step 13: the 3D office bosses against the 2D source of truth, the swarm hold, gift tiers and saves.
const assert=require('node:assert/strict');
global.window=global;
for (const f of ['enemies','swarms','deaths','modes','bosses','pickups'])require('../../../src/data/'+f);
for (const f of ['data','boss-data','benefits','achievements','career','midlife','office-layout','events','run','loot'])require('../'+f);
const B=OFFICE.bosses, M=RUN_MODES.midlife;
// Ages: modes.js ages override enemies.js spawnAge (Holiday Party 52).
for (const k of Object.keys(B.ages)) assert.equal(B.ages[k],(M.ages&&M.ages[k])||ENEMIES[k].spawnAge,k+' age');
assert.deepEqual(Object.keys(B.ages),M.bosses.filter(k=>k in B.ages));
// Stats and attacks match 2D.
const ms=['telegraphMs','chainTelegraphMs','cooldownMs','firstAttackDelayMs','recoverMs','chargeSpeed','chargeDurationMs','chargeMaxDist',
  'dashSpeed','dashMaxDist','dashMaxViewFrac','chainCount','laneWidth','windedMs','bannerTitle','bannerSub','style'];
for (const k of B.built) {
  const D=B[k], E=ENEMIES[k], A=BOSS_ATTACKS[k];
  for (const key of ['name','label','hp','speed','damage']) assert.equal(D[key],E[key],k+' '+key);
  for (const key of ms) if (key in D.attack && key in A) assert.deepEqual(D.attack[key],A[key],k+' '+key);
  if (A.phase2) for (const key of Object.keys(D.attack.phase2)) assert.equal(D.attack.phase2[key],A.phase2[key],k+' phase2 '+key);
  for (const key of ['spawnDelayMult','packSizeMult','maxOnScreenMult','pauseEvents']) assert.equal(D.swarm[key],(A.swarm||BOSS_ATTACKS.newBoss.swarm)[key],k+' swarm '+key);
  assert.ok(D.attack.telegraphMs>=BOSS_ATTACK_TUNING.minTelegraphMs,k+' telegraph floor');
  assert.equal(OFFICE[k].damage,E.damage); assert.ok(OFFICE.deaths[k].length>=3);
}
assert.equal(B.minTelegraphMs,BOSS_ATTACK_TUNING.minTelegraphMs);
assert.equal(B.hpPerYear,INTENSITY.bossHpPerYear); assert.equal(B.hpPerLevel,INTENSITY.bossHpPerLevel);
assert.equal(B.breather*1000,BOSS_QUEUE.breatherMs); assert.equal(B.maxWaitYears,BOSS_QUEUE.maxWaitYears);
// The 2D table's gift tiers for every office boss.
for (const k of Object.keys(B.ages)) assert.ok([1,3,5].includes(OFFICE.loot.giftSources.tiers[k]),k+' tier');
// Swarm hold: a boss thins the waves, swaps paused kinds for Bills and holds swarm events.
const stub=()=>({});
global.createDoorStories=()=>({tick(){},save(){},restore(){},speaking:false});
const fired=[];
global.createSwarms=()=>({tick(){},fire(){fired.push(1);},save:()=>[],restore(){}});
global.createMessageRouter=()=>({story(){},alarm(){},tick(){},reset(){}});
function makeRun(){
  const hero={x:0,z:0,level:1,pings:[]}, bills=[], reserve=Array.from({length:300},stub);
  const room={camera:{right:5,top:5},bounds:{x0:-99,x1:99,z0:-99,z1:99},free:()=>true,move(){}};
  const crowd={reachable:()=>true};
  const params=new URLSearchParams('age=50');
  return {run:createRun({params,hero,bills,reserve,room,crowd,test:0}),bills};
}
{
  const {run}=makeRun();
  run.setHold(B.newBoss.swarm); assert.equal(run.hold,B.newBoss.swarm);
  fired.length=0;
  for (let i=0;i<3000;i++) run.tick(.05,()=>{}); // 150 s at 50: an event would fire (every ~70 s)
  assert.equal(fired.length,0,'swarm events wait for the boss');
  run.setHold(null);
  for (let i=0;i<3000;i++) run.tick(.05,()=>{});
  assert.ok(fired.length>0,'events resume after the boss');
}
// Saves: beaten bosses round-trip through the run checkpoint; an old save skips bosses already passed.
{
  const {run}=makeRun(); let got=null;
  run.attachBosses({save:()=>({beaten:['performanceReview']}),restore:(s,age)=>{got={s,age};},reset(){}});
  const out={ledger:{},doors:{}}; run.save(out);
  assert.deepEqual(out.bosses,{beaten:['performanceReview']});
  run.restore(JSON.parse(JSON.stringify(out)));
  assert.deepEqual(got.s,{beaten:['performanceReview']});
}
// A boss in the Bill list: PTO Day never takes it, and its defeat drops its gift card tier.
{
  const hero={x:0,z:0,hp:5,maxHp:10};
  const boss={kind:'newBoss',isBoss:true,x:2,z:3};
  const bills=[boss,{kind:'bill',x:1,z:1}], swept=[];
  const loot=createLoot({hero,run:{age:48,doors:{},ledger:{collect(){}},router:{story(){}}},gems:[],bills,desks:[],placeGift(){},visible:()=>true,
    leave(b,i){bills.splice(i,1);},sweep:list=>swept.push(...list),extraGem(){},achieve(){},pop(){},open(){}});
  loot.spawn('pto',0,0); loot.tick(.01);
  assert.ok(!swept.includes(boss)&&!bills.every(b=>b!==boss),'PTO Day spares the boss');
  loot.drop(boss);
  const gift=loot.floor.find(p=>p.kind==='gift');
  assert.equal(gift.value,1); assert.equal(gift.x,2);
}
console.log('Boss ages, 2D stats and attacks, telegraph floor, swarm hold, gift tiers, PTO Day and save round trip passed.');
