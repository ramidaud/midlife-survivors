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
load(source,'../../../src/data',['achievements','meta','pickups','hustle','modes','start-area']);
load(game,'../../../src/data',['upgrades','loadout']);
load(game,'..',['achievements','data','midlife','benefits','career','cards','office-layout']);
const {OFFICE,openCareer,createDeck,retirementAge,createLedger}=game;
const equal=(a,b)=>assert.deepEqual(JSON.parse(JSON.stringify(a)),JSON.parse(JSON.stringify(b)));
// 3D-only achievements sit after the 2D list and are left out of the parity check.
const only3d=new Set(game.ACHIEVEMENTS_3D_ONLY);
equal(game.ACHIEVEMENTS.filter(a=>!only3d.has(a.id)),source.ACHIEVEMENTS);
equal(game.ACHIEVEMENTS.slice(source.ACHIEVEMENTS.length).map(a=>a.id),[...only3d]);
for(const name of ['ACH_END_LINES','EGG_BONUS','COIN_ECONOMY','META_SHOP','SHOP_COMING_SOON','DEFAULT_CONTROLS','DEFAULT_ACCESSIBILITY'])
  equal(game[name],source[name]);
for(const [i,a] of source.ACHIEVEMENTS.entries())
  assert.equal(String(game.ACHIEVEMENTS[i].test),String(a.test),a.id);
game.navigator={maxTouchPoints:0};
game.screen={width:1440,height:900};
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
const quote=l.quote(2,75),beforeDrop=l.total;
l.collect(2,75);
assert.equal(l.total-beforeDrop,quote);
assert.equal(l.bonus,1);
assert.ok(Math.abs(l.tapered-2.73)<1e-9);
for(let i=0;i<100;i++)l.walk(60);
l.settle(43.5);
assert.equal(l.paycheck,11);
assert.equal(l.hustle,1);
assert.equal(l.total,14);
console.log('2D benefits, prices, locks, ranks, storage isolation, fresh mode and coin ledger passed.');

// Recreate a copied career with one prior unlock and an almost-maxed shop item.
delete store[key];
const prior=store[original]=JSON.stringify({coins:500,ranks:{compoundInterest:5},
  achievements:{unlocked:{replyAll:1234},life:{splits:8}}});
store['devlog-read']=JSON.stringify(['14-achievement-unlocked-gaussian-splatting',1,2,3,4,5,6,7,8,9]);
const office=openCareer(params),notifications=[];
office.listen(a=>notifications.push(a.id));
assert.equal(office.meta.coins,513);
assert.equal(office.meta.unlockedChars.coldWarCowboy,true);
assert.ok(office.buy(match,game.shopPrice(match,office.meta)));
assert.ok(office.meta.achievements.unlocked.shopRat);
const stub=()=>({age:54,ledger:{total:0},score:100});
office.begin();
const start=writes;
office.achieve('kill',{kind:'officeGossip'});
office.achieve('split');
office.latest();
for(let i=0;i<49;i++)office.achieve('kill',{kind:'bill'});
assert.equal(writes,start);
office.finish(stub(),'bill',false,null,{chair:{fresh:{finishes:1},earned:true}});
assert.equal(openCareer(params).meta.stamps.chair,true);
assert.equal(office.meta.achievements.life.splits,9);
office.begin();
office.achieve('split');
const balance=office.meta.coins;
for(let i=0;i<49;i++)office.achieve('kill',{kind:'bill'});
assert.equal(office.meta.coins,balance);
office.achieve('kill',{kind:'bill'});
assert.equal(openCareer(params).meta.coins,balance+3);
for(let i=0;i<20;i++)office.achieve('kill',{kind:'calendarInvite'});
for(const kind of ['groupChat','mathWorksheet','threeAmThought'])office.achieve('kill',{kind});
office.achieve('pizzaAfterSlow');
office.achieve('swarmSurvived',{id:'taxSeason'});
office.achieve('age',{age:55});
assert.equal(game.shopItemLocked(sleep,office.meta),false);
game.navigator.maxTouchPoints=5;
game.screen.width=390;
const receipt=stub();
office.finish(receipt,'backTwinge',true);
equal(receipt.ledger.newly.map(a=>a.id),['overduePro','firstCoffee','declineMeeting','muteFailed',
  'showYourWork','solidAdvice','sugarSidestep','taxSeason','middleManagement','sockRisk','hybridSchedule','pluggedIn']);
assert.equal(office.meta.coins,balance-2+receipt.ledger.newly.reduce((n,a)=>n+a.reward,0));
game.screen.width=820;
office.begin();
office.achieve('age',{age:80});
office.finish({...stub(),age:80});
equal(office.meta.played,{desktop:1,phone:1,tablet:1,controller:1});
assert.equal(office.meta.achievements.unlocked.replyAll,1234);
assert.equal(notifications.length,18);
office.begin();
const evolutions=game.UPGRADES.filter(c=>c.isEvolution);
assert.equal(evolutions.length,13);
for(const c of evolutions.slice(0,-1))office.achieve('evolve',{name:c.name});
assert.equal(office.unlocked('allEvos'),false);
office.achieve('evolve',{name:evolutions.at(-1).name});
assert.equal(notifications.length,25);
assert.equal(Object.keys(openCareer(params).meta.achievements.life.evos).length,13);
office.achieve('evolve',{name:evolutions[0].name});
assert.equal(notifications.length,25);
equal(Object.keys(office.meta.achievements.unlocked).sort(),vm.runInContext('[...WIRED_ACHIEVEMENTS].filter(id=>!ACHIEVEMENTS_3D_ONLY.includes(id)).sort()',game));
// Getting Your Steps In: steps bank at the end of a shift and earn the achievement mid-shift.
{
  office.begin();
  const milestone=game.ACHIEVEMENTS.find(a=>a.id==='gettingYourStepsIn');
  assert.doesNotMatch(milestone.desc+' '+milestone.endLine,/unlock.*jog/i);
  assert.equal(OFFICE.player.speed*OFFICE.player.walkMult,264.5);
  assert.equal(OFFICE.player.jogAfter,1.25);
  office.walk(1500);                       // 2,000 steps
  assert.equal(office.unlocked('gettingYourStepsIn'),false);
  office.finish(stub());
  assert.equal(openCareer(params).meta.achievements.life.steps,2000);
  office.begin();
  office.walk(5999);                       // 9,998 total, still locked
  assert.equal(office.unlocked('gettingYourStepsIn'),false);
  const before=office.meta.coins;
  office.walk(1.5);                        // 10,000: unlocks now, pays once
  assert.equal(office.unlocked('gettingYourStepsIn'),true);
  assert.equal(openCareer(params).meta.coins,before+3);
  office.walk(750);
  office.finish(stub());
  assert.equal(openCareer(params).meta.achievements.life.steps,11000);
}
assert.equal(store[original],prior);
for(let n=1;n<=4;n++){
  const c=openCareer(params);
  c.begin();c.finish(stub(),'bill',false,'sales');
  assert.equal(openCareer(params).meta.departments.sales,Math.min(n,3));
}
assert.equal(store[original],prior);
for(const query of ['diag=1','meter=1','dev=1','dev=1&payoff=1','save=fresh&speed=10','give=coffee:5','weapons=all']){
  store[key]='{}';
  const blocked=openCareer(new URLSearchParams(query));
  blocked.listen(()=>assert.fail(query));
  blocked.begin();
  blocked.achieve('age',{age:80});
  blocked.finish(stub(),'backTwinge',true,'sales');
  assert.equal(blocked.meta.departments,undefined);
  equal(blocked.meta.achievements.unlocked,{});
  equal(blocked.meta.played,{});
}
console.log('Achievement data, tests, 26 wired IDs, shift resets, device history, rewards and exclusions passed.');

// Transfer uses a preview and a single write. Neither active shift is a
// migration source, even on a phone where both games have been played.
{
  const db={[original]:seed,midlife_survivors_3d_active_run_v1:'3D shift',midlife_survivors_active_run_v1:'2D shift'};
  let blocked=false;
  game.localStorage={getItem:k=>db[k]??null,setItem(k,v){
    assert.equal(k,key);if(blocked)throw Error('quota');db[k]=v;
  }};
  const transfer=new URLSearchParams('transfer=1'),office=openCareer(transfer);
  assert.equal(office.meta.coins,0);
  const incoming=office.local2d();
  assert.equal(office.transfer(incoming).coins,250);
  assert.equal(JSON.parse(db[key]).coins,0);
  office.transfer(incoming,null,true);
  office.settings({lefty:true});
  office.spend(30);
  const cloud={...incoming,bestScore:500,unlockedDecades:[50],ranks:{compoundInterest:800},
    achievements:{unlocked:{requiredReading:123},life:{plants:30}},settings3d:{lefty:false}};
  office.transfer(cloud,'first',true);
  const again=openCareer(params);
  assert.equal(again.meta.coins,220);
  assert.equal(again.meta.bestScore,500);
  assert.equal(again.meta.achievements.life.plants,30);
  assert.equal(again.meta.unlockedChars.coldWarCowboy,true);
  assert.equal(again.meta.settings3d.lefty,true);
  assert.equal(again.meta.ranks.compoundInterest,game.META_SHOP.find(i=>i.id==='compoundInterest').maxRank);
  assert.equal(again.meta.ranks.sleepOnIt,1);
  assert.equal(again.local2d(),null);
  assert.throws(()=>again.transfer(cloud,'other',true),/owner/);
  const snapshot=db[key];
  assert.equal(openCareer(new URLSearchParams('save=fresh')).transfer(cloud,'first',true),null);
  const quotaShop=openCareer(params),espresso=game.META_SHOP.find(i=>i.id==='espressoMachine');
  const originalBalance=quotaShop.meta.coins,originalRank=quotaShop.meta.ranks.espressoMachine;
  blocked=true;
  assert.equal(quotaShop.buy(espresso,game.shopPrice(espresso,quotaShop.meta)),false);
  assert.equal(quotaShop.meta.coins,originalBalance);
  assert.equal(quotaShop.meta.ranks.espressoMachine,originalRank);
  assert.throws(()=>again.transfer({...cloud,coins:777},'first',true),/quota/);
  assert.equal(again.meta.coins,220);
  assert.equal(db[key],snapshot);
  assert.equal(db[original],seed);
  assert.equal(db.midlife_survivors_3d_active_run_v1,'3D shift');
  assert.equal(db.midlife_survivors_active_run_v1,'2D shift');
}
console.log('Local and Google career imports, reload, ownership, quota and both active shifts passed.');
