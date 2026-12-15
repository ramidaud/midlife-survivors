// node dev/play-3d/tools/check-loot.cjs
const assert=require('node:assert/strict');
global.window=global;
for(const name of ['pickups','items','healing'])require('../../../src/data/'+name);
for(const name of ['data','benefits','achievements','career','cards','loot','midlife'])require('../'+name);
const L=OFFICE.loot;
assert.equal(L.pizza.heal,PICKUPS.pizza.heal);
assert.equal(L.pizza.life*1000,FLOOR_LIMITS.pizzaLifeMs);
assert.equal(L.salad.fraction,PICKUPS.salad.healFrac);
assert.equal(L.salad.life*1000,PICKUPS.salad.lifeMs);
assert.equal(L.items.chance,ITEM_DROPS.fromEnemy);
assert.equal(L.items.cap,ITEM_DROPS.maxOnFloor);
assert.equal(L.items.life*1000,ITEM_DROPS.lifeMs);
assert.equal(L.drink.seconds*1000,FIELD_ITEMS.energyDrink.durMs);
assert.equal(L.drink.speed,FIELD_ITEMS.energyDrink.speedMult);
assert.equal(L.drink.shieldMinSpeed,FIELD_ITEMS.energyDrink.shieldMinSpeed);
assert.deepEqual(Object.values(L.items.weights),Object.values(FIELD_ITEMS).map(i=>i.weight));
const hero={x:0,z:0,hp:1,maxHp:20,speed:230,interval:650,damage:1};
const run={age:47,ledger:createLedger(40,hero),doors:{},router:{story(){}}};
const bills=[{id:1},{id:2,isBoss:true},{id:3,out:true},{id:4,ghost:true}];
const gems=[{coin:1},{coin:0}],awards=[],opened=[];
let extras=0,pops=0;
const loot=createLoot({hero,run,gems,bills,desks:[{x:7,z:0},{x:1,z:0}],
  placeGift:p=>p.x=3,visible:b=>!b.out,leave:(b,i)=>bills.splice(i,1),
  extraGem:()=>extras++,achieve:id=>awards.push(id),pop:()=>pops++,open:t=>opened.push(t)});
const {floor,spawn,tick}=loot;
function grab(k,tier){assert.ok(spawn(k,0,0,tier));tick(.01);}
loot.reset();
grab('pizza');assert.equal(hero.hp,3);assert.equal(awards.length,0);
run.pizzaAfterSlow=true;grab('pizza');assert.deepEqual(awards,['pizzaAfterSlow']);
grab('salad');assert.equal(hero.hp,9);
hero.maxHp=10;hero.hp=1;grab('salad');assert.equal(hero.hp,4);
hero.maxHp=100;
for(const [age,n] of [[45,18],[50,25],[55,18],[60,25],[65,22]]){
  hero.hp=1;loot.birthday(age);
  assert.equal(floor[0].x,1);assert.ok(floor[0].desk);
  tick(.01);assert.equal(hero.hp,n+1);
  assert.equal(floor.length,0);
}
grab('pack');assert.ok(gems.every(g=>g.pulled));
grab('pto');assert.deepEqual(bills.map(b=>b.id),[2,3]);
grab('jolt');assert.equal(hero.drink,12);
hero.velocity=59;assert.equal(loot.shield,false);
hero.velocity=60;assert.equal(loot.shield,true);
spawn('pack',5,5);spawn('pto',6,6);assert.equal(spawn('jolt',7,7),false);
spawn('salad',5,5);spawn('salad',6,6);assert.equal(spawn('salad',7,7),false);
spawn('pizza',6,6);
const snapshot=JSON.stringify(floor);
tick(0);assert.equal(JSON.stringify(floor),snapshot);assert.equal(hero.drink,12);
tick(12);assert.equal(loot.shield,false);assert.equal(hero.drink,0);
tick(2);assert.equal(floor.length,3);
tick(16);assert.equal(floor.length,1);
tick(30);assert.equal(floor.length,0);
assert.equal(loot.count,pops);
const random=Math.random;
try{
  Math.random=()=>0;
  for(const kind of ['lateFee','officeGossip','lateFee'])loot.drop({kind,x:5,z:5});
  assert.equal(extras,1);
  assert.equal(floor.filter(p=>p.kind==='gift').length,0);
  assert.equal(floor.filter(p=>p.kind==='pack').length,2);
  loot.reset();
  const chest=PICKUPS.bossChest;
  for(const kind of [...Object.keys(chest.tiers),'futureBoss']){
    loot.drop({isBoss:true,kind,x:0,z:0});tick(.01);
    assert.equal(opened.pop(),chest.tiers[kind]??chest.defaultTier);
  }
  assert.ok(loot.bossDefeated(3));assert.equal(floor[0].x,3);
  hero.x=3;tick(.01);hero.x=0;assert.equal(opened.pop(),3);
  loot.drop({kind:'bill',x:8,z:0});loot.drop({kind:'bill',x:8,z:0});
  assert.equal(floor.filter(p=>p.kind==='pizza').length,1);
  for(const tier of [1,3,5]){
    const deck=createDeck(hero,new URLSearchParams());
    const before=run.ledger.total;
    const result=redeemGift(tier,deck,run);
    assert.equal(result.rewards.length,tier);
    assert.equal(result.coins,PICKUPS.bossChest.coinMultPerTier[tier]);
    assert.equal(run.ledger.total-before,result.coins);
    assert.ok(result.rewards.every(name=>!name.includes('Seniority')));
  }
  const max=createDeck(hero,new URLSearchParams('weapons=all&give=comfyShoes:3,goodSleep:3,readingGlasses:3'));
  run.age=60;
  const bonus=redeemGift(5,max,run);
  assert.equal(bonus.coins,27);
  assert.ok(bonus.rewards.every(name=>name.includes('Seniority')));
  assert.ok(Math.abs(hero.seniorityDmg-1.06**5)<1e-10);
  Math.random=()=>.26;hero.hp=1;max.upgrade();
  assert.equal(hero.hp,7);assert.equal(hero.maxHp,102);
}finally{Math.random=random;}
console.log('Healing, Donut recovery, birthday sources, items, shield, caps, pause, expiry, payouts and seniority passed.');
