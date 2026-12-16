// node dev/play-3d/tools/check-bosses.cjs
// Step 13: the 3D office bosses against the 2D source of truth, the swarm hold, gift tiers and saves.
const assert=require('node:assert/strict');
global.window=global;
for (const f of ['enemies','swarms','deaths','modes','bosses','pickups'])require('../../../src/data/'+f);
for (const f of ['data','boss-data','benefits','achievements','career','midlife','office-layout','events','run','loot'])require('../'+f);
const B=OFFICE.bosses, M=RUN_MODES.midlife;
function same(mine,theirs,path) {
  for (const key of Object.keys(mine)) {
    if (!(key in theirs)) continue;
    if (mine[key] && typeof mine[key]==='object' && !Array.isArray(mine[key])) same(mine[key],theirs[key],path+'.'+key);
    else assert.deepEqual(mine[key],theirs[key],path+'.'+key);
  }
}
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
  if (A.phase2) same(D.attack.phase2,A.phase2,k+' phase2');
  // Stage B blocks: every number both sides share must match 2D (3D-only keys such as laneWidth are skipped).
  for (const key of ['conga','shield','mistletoe','hotDesks','restructure','orgChart','weights',
    'barChart','pieChart','lineGraph','minuteHand','hourHand','alarm','gears','wind','phases','phase3','banners','latePhaseAfterYears',
    'holdDistance','arrivesYearsBeforeEnd','lateArrivesYearsBeforeEnd','killBonusCoins','standPx'])
    if (D.attack[key]!=null && A[key]!=null) {
      if (typeof A[key]==='object') same(D.attack[key],A[key],k+' '+key); else assert.equal(D.attack[key],A[key],k+' '+key);
    }
  if (D.attack.drop) assert.ok(['jolt','salad','pack'].includes(D.attack.drop),k+' drop');
  for (const key of ['spawnDelayMult','packSizeMult','maxOnScreenMult','pauseEvents']) assert.equal(D.swarm[key],(A.swarm||BOSS_ATTACKS.newBoss.swarm)[key],k+' swarm '+key);
  // every warning in the block (top level or per attack) is at least the 2D floor
  const teles=[]; (function walk(o){for (const [key,v] of Object.entries(o)) {if (key==='telegraphMs') teles.push(v); else if (v && typeof v==='object' && !Array.isArray(v)) walk(v);}})(D.attack);
  assert.ok(teles.length && teles.every(t=>t>=BOSS_ATTACK_TUNING.minTelegraphMs),k+' telegraph floor');
  assert.equal(OFFICE[k].damage,E.damage); assert.ok(OFFICE.deaths[k].length>=3);
}
assert.equal(B.minTelegraphMs,BOSS_ATTACK_TUNING.minTelegraphMs);
assert.equal(B.minTelegraphMsArea,BOSS_ATTACK_TUNING.minTelegraphMsArea);
assert.equal(B.minTelegraphMsEdgeMarker,BOSS_ATTACK_TUNING.minTelegraphMsEdgeMarker);
assert.equal(B.minTelegraphMsWatch,BOSS_ATTACK_TUNING.minTelegraphMsWatch);
// Stage C: the All-Hands Q&A and the Watch's victory words come from 2D too.
assert.equal(B.allHands.attack.phase2.qa.line,BOSS_ATTACKS.allHands.phase2.qa.line);
assert.equal(B.goldWatch.attack.victory.title,BOSS_ATTACKS.goldWatch.victory.title);
assert.equal(B.goldWatch.attack.victory.line,BOSS_ATTACKS.goldWatch.victory.lines.any);
for (const key of ['hp','speed','damage','size']) assert.equal(OFFICE.partyGuest[key],ENEMIES.partyGuest[key],'partyGuest '+key);
assert.ok(OFFICE.deaths.partyGuest.length>=3);
assert.equal(B.hpPerYear,INTENSITY.bossHpPerYear); assert.equal(B.hpPerLevel,INTENSITY.bossHpPerLevel);
assert.equal(B.breather*1000,BOSS_QUEUE.breatherMs); assert.equal(B.maxWaitYears,BOSS_QUEUE.maxWaitYears);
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
// The Reorg's New Org Chart: with a side set, every off-screen spawn comes from that screen edge.
{
  const {run,bills}=makeRun(), S=Math.SQRT1_2;
  for (const [side,test] of [['L',u=>u<0],['R',u=>u>0]]) {
    run.setSides([side]);
    for (let i=0;i<20;i++) {const b=run.spawnBill(0,0,false,'bill'); assert.ok(test((b.x+b.z)*S),side+' edge');}
    assert.deepEqual(run.sides,[side]);
  }
  run.setSides(null); assert.equal(run.sides,null);
  // A recycled conga dancer or boss slot starts clean.
  const b=bills[0]; b.isBoss=true; b.conga=true; b.tint={}; b.guard=.25; run.init(b,'bill');
  assert.ok(!b.isBoss && !b.conga && !b.tint && !b.guard,'slot reset');
}
// Ordinary fronts stay together for twelve seconds, then turn.
{
  const {run}=makeRun();
  for(let i=0;i<10;i++){
    const b=run.spawnBill(0,0,false,'bill');
    assert.ok((b.x+b.z)*Math.SQRT1_2 < -5);
  }
  run.tick(OFFICE.balance.frontSeconds,()=>{});
  const b=run.spawnBill(0,0,false,'bill');
  assert.ok((b.z-b.x)*Math.SQRT1_2 < -5);
  const hp=k=>{const b={x:0,z:0};run.init(b,k);return b.hp;};
  assert.ok(hp('officeGossip')>hp('calendarInvite')&&hp('calendarInvite')>hp('spamCall'));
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
// A boss in the Bill list: PTO Day never takes it, and its defeat opens a bonus without a ground pickup.
{
  const hero={x:0,z:0,hp:5,maxHp:10};
  const boss={kind:'newBoss',isBoss:true,x:2,z:3};
  const bills=[boss,{kind:'bill',x:1,z:1}], swept=[];
  let opened;const loot=createLoot({hero,run:{age:48,doors:{},ledger:{collect(){}},router:{story(){}}},gems:[],bills,desks:[],visible:()=>true,
    leave(b,i){bills.splice(i,1);},sweep:list=>swept.push(...list),extraGem(){},achieve(){},pop(){},open(t){opened=t;}});
  loot.spawn('pto',0,0); loot.tick(.01);
  assert.ok(!swept.includes(boss)&&!bills.every(b=>b!==boss),'PTO Day spares the boss');
  loot.drop(boss);
  assert.equal(loot.floor.length,0);assert.ok([1,3,5].includes(opened));
  const {run}=makeRun();
  for(const [elapsed,points] of [[30,10000],[75,7500],[120,5000]]){
    const score=run.score;
    run.pay({...boss,born:run.seconds-elapsed});
    assert.equal(run.score-score,points+2);
  }
}
console.log('Boss ages, 2D stats and attacks (Stage B and C blocks too), telegraph floors, swarm hold, spawn edges, slot reset, gift tiers, PTO Day and save round trip passed.');
