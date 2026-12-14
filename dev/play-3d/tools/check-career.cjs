// node dev/play-3d/tools/check-career.cjs
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const source=vm.createContext({}),game=vm.createContext({});
function load(env,dir,files){
  env.window=env;
  for(const name of files){
    const filename=path.join(__dirname,dir,name+'.js');
    vm.runInContext(fs.readFileSync(filename,'utf8'),env,{filename});
  }
}
load(source,'../../../src/data',['meta','pickups','hustle','modes','start-area']);
load(game,'..',['data','midlife','benefits','career','cards','office-layout']);
const {OFFICE,openCareer,createDeck,retirementAge,createLedger}=game;
const equal=(a,b)=>assert.deepEqual(JSON.parse(JSON.stringify(a)),JSON.parse(JSON.stringify(b)));
for(const name of ['COIN_ECONOMY','META_SHOP','SHOP_COMING_SOON','DEFAULT_CONTROLS','DEFAULT_ACCESSIBILITY'])
  equal(game[name],source[name]);
equal(OFFICE.coin,source.PICKUPS.coin401k);
equal(game.OFFICE_LAYOUT.floors,source.START_AREA_LAYOUT.floors);
assert.equal(OFFICE.coinLife*1000,source.FLOOR_LIMITS.coinLifeMs);
for(const key in OFFICE.hustle)assert.equal(OFFICE.hustle[key],source.HUSTLE[key]);
for(const key of ['lateSecondsPerYear','overtimeYearsPerRank'])assert.equal(OFFICE[key],source.RUN_MODES.midlife[key]);
for(const item of game.META_SHOP)for(let i=0;i<=item.maxRank;i++){
  const m={ranks:{other:3,[item.id]:i},achievements:{unlocked:{middleManagement:i>0}}};
  assert.equal(game.shopPrice(item,m),source.shopPrice(item,m));
  assert.equal(game.shopItemLocked(item,m),source.shopItemLocked(item,m));
}
const original='midlife_survivors_save_v1',key='midlife_survivors_3d_save_v1';
const seed=JSON.stringify({coins:250,runsPlayed:4,ranks:{sleepOnIt:1},future:[1,2]});
const store={[original]:seed,'midlife.3d.best':'321','midlife.3d.settings':'{"sound":false}'};
let writes=0;
game.localStorage={getItem:k=>store[k]??null,setItem(k,v){assert.equal(k,key);store[k]=v;writes++;}};
const params=new URLSearchParams();
const c=openCareer(params),match=game.META_SHOP[0],sleep=game.META_SHOP.at(-1);
assert.equal(c.meta.bestScore,321);
assert.equal(writes,1);
store[original]=JSON.stringify({coins:999});
assert.equal(openCareer(params).meta.coins,250);
store[original]=seed;
assert.equal(c.meta.settings3d.sound,false);
assert.equal(c.buy(sleep,game.shopPrice(sleep,c.meta)),false);
const hero=()=>({speed:230,damage:1,interval:650});
const locked=hero();
createDeck(locked,params,c.meta);
assert.equal(locked.rerolls,0);
assert.equal(c.buy(match,9),true);
assert.equal(c.buy(match,9),false); // stale quote
assert.equal(c.meta.coins,241);
assert.equal(c.meta.shopInflationPaid,1);
store[key]=JSON.stringify({...c.meta,external:true,coins:300,settings3d:{sound:true}});
c.settings({lefty:true});
assert.equal(c.meta.settings3d.sound,true);
c.finish({age:48,ledger:{total:10},score:1234},'bill');
const saved=openCareer(params).meta;
assert.equal(saved.coins,310);
assert.equal(saved.runsPlayed,5);
assert.equal(saved.bestScore,1234);
assert.equal(saved.external,true);
equal(saved.future,[1,2]);
assert.equal(store[original],seed);
const before=writes;
assert.equal(openCareer(params).buy(match,999),false);
const fresh=openCareer(new URLSearchParams('save=fresh'));
assert.equal(fresh.meta.coins,0);
fresh.settings({sound:false});
fresh.finish({age:45,score:5000,ledger:{total:15}});
assert.equal(fresh.buy(match,8),true);
assert.equal(fresh.latest().coins,7);
assert.equal(writes,before);
store[key]='{broken';
assert.equal(openCareer(params).meta.coins,0);
const m={ranks:Object.fromEntries(game.META_SHOP.map(item=>[item.id,2])),achievements:{unlocked:{middleManagement:true}}};
const h=hero();
createDeck(h,params,m);
assert.equal(retirementAge(m),75);
assert.deepEqual([h.hp,h.maxHp,h.speed,h.cd,h.magnet,h.xpMult,h.coinMult,h.revives,h.rerolls],
  [16,16,276,.92**2,165,1.16,1.3,2,2]);
assert.deepEqual([h.damage,h.jokeDamage,h.noDamage,h.remoteDamage,h.sheetDamage,h.podDamage],[3,4,3,4,3,4]);
const l=createLedger(40,h);
l.collect(1,40);l.collect(1,40);
assert.equal(l.drops,1);
l.collect(2,75);
assert.equal(l.bonus,1);
assert.ok(Math.abs(l.tapered-2.73)<1e-9);
for(let i=0;i<100;i++)l.walk(60);
l.settle(43.5);
assert.equal(l.paycheck,11);
assert.equal(l.hustle,1);
assert.equal(l.total,14);
console.log('2D benefits, prices, locks, ranks, storage isolation, fresh mode and coin ledger passed.');
