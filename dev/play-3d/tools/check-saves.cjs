// Run the actual deck, ledger, age clock, gate stories and career against memory storage.
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const active='midlife_survivors_3d_active_run_v1',original='midlife_survivors_active_run_v1';
const data={[original]:'2D run',midlife_survivors_save_v1:'{"coins":4}'};
let writes=0,blocked=false;
const storage={
  getItem(k){assert.notEqual(k,original);return data[k]??null;},
  setItem(k,v){
    assert.notEqual(k,original);assert.notEqual(k,'midlife_survivors_save_v1');
    if(blocked)throw new Error('full');
    if(k===active)writes++;
    data[k]=v;
  },
  removeItem(k){assert.equal(k,active);delete data[k];}
};
function create(query=''){
  const document={querySelector:()=>({firstElementChild:{},lastElementChild:{},replaceChildren(){}}),createElement:()=>({})};
  const context=vm.createContext({document,localStorage:storage,navigator:{maxTouchPoints:0},screen:{width:1440}});
  context.window=context;
  for(const file of ['../../src/data/upgrades','../../src/data/loadout','data','midlife','benefits','achievements','career','office-layout','cards','events','run','loot','saves']){
    vm.runInContext(fs.readFileSync(path.join(__dirname,'../'+file+'.js'),'utf8'),context,{filename:file});
  }
  const params=new URLSearchParams(query),career=context.openCareer(params);
  const hero={x:0,z:1,face:1,level:1,xp:0,kills:[],need:8,speed:230,interval:650,damage:1,clock:0,clean:0,still:0,unhit:0,showGap:0};
  career.begin();
  const deck=context.createDeck(hero,params,career.meta);
  const gates=context.OFFICE_LAYOUT.gates.map(g=>({...g,open:false,z:g.y}));
  const room={camera:{right:3,top:4},gates,openGate(id){gates.find(g=>g.id===id)._opening=true;return true;},
    tick(dt){for(const g of gates)if(g._opening&&dt>=.32){g.open=true;g._opening=false;}}};
  const run=context.createRun({params,hero,room,crowd:{refresh(){}},reserve:Array(300),bills:[],achieve:career.achieve,endAge:75});
  const loot=context.createLoot({hero,run,desks:[{x:0,z:1}],pop(){},achieve:career.achieve,open(){}});
  loot.reset();run.router.birthday=loot.birthday;
  const saves=context.createShiftSave({params,hero,run,career,loot,getDeck:()=>deck});
  return {saves,career,run,hero,loot,deck,gates};
}
const noop=()=>({}),read=()=>JSON.parse(data[active]);
const a=create('speed=50');
a.saves.start();
a.run.tick(2.99,noop);a.saves.frame(16,2);assert.equal(writes,0);
a.run.tick(.02,noop);a.saves.frame(44,3);a.saves.frame(16,28);assert.equal(writes,0);
a.saves.frame(16,1);assert.equal(writes,1);
a.saves.write();assert.equal(writes,1);
a.run.tick(1.6,noop);
a.loot.spawn('jolt',0,1,0,false,true);a.loot.tick(.02);a.loot.tick(.3);
a.loot.spawn('pizza',20,5);
for(let i=0;i<50;i++)a.run.pay({kind:'bill'});
a.run.pay({kind:'officeGossip'});a.career.walk(4.4);a.career.achieve('split');
a.run.damage({kind:'snackAttack'});
a.run.ledger.walk(22);a.run.ledger.collect(2,a.run.age);a.run.ledger.gift(10,60);
for(const id of ['remote','spreadsheet','cardigan','multivitamin','bifocals','mealPrep'])a.deck.give(id,3);
Object.assign(a.hero,{hp:7,level:18,need:315,xp:13,xpFrac:.5,rerolls:2,revives:1,score:500,kills:[1,2]});
a.saves.choice(false,4,true);
const snapshot=read();
assert.equal(snapshot.run.paid,51); // Includes Office Gossip as well as the 50 ordinary Bills.
assert.equal(snapshot.gift,4);assert.equal(snapshot.revealed,true);assert.equal(snapshot.run.endAge,75);assert.equal(snapshot.loot.count,2);
assert.deepEqual(snapshot.loot.eaten,[45]);assert.equal(snapshot.hero.drink,11.7);
assert.equal(snapshot.run.ledger.fraction,.5);assert(snapshot.run.ledger.tapered>0);
assert.equal(snapshot.shift.bills,50);assert(snapshot.shift.newly.includes('firstCoffee'));
assert(snapshot.run.swarms.length);assert.equal(snapshot.run.doors.open.length,2);
assert(a.saves.quit());assert.equal(a.saves.write(),false);
const b=create();
const saved=b.saves.read();assert(saved);b.saves.start(saved);
assert.equal(b.run.paid,51);
assert.equal(b.hero.mercy,2);assert.equal(b.loot.floor.length,0);
assert.equal(b.gates.filter(g=>g.open).length,2);
assert.equal(b.run.score,a.run.score);assert.equal(b.run.slow,a.run.slow);
b.saves.write();assert.deepEqual(read(),snapshot);
b.run.tick(.1,noop);assert(Math.abs(b.run.age-snapshot.run.age-.1/45)<1e-8);
b.loot.birthday(45);assert.equal(b.loot.floor.length,0);
b.saves.choice();assert.equal(read().gift,0);
const buttons=Array.from({length:3},()=>({firstChild:{},querySelector:()=>({})}));
b.deck.deal(buttons);b.saves.choice(true);
const chosen=read().deck.picks;assert(chosen.length);
const c=create();c.saves.start(c.saves.read());c.deck.deal(buttons);c.saves.choice(true);
assert.deepEqual(read().deck.picks,chosen);
blocked=true;c.hero.hp--;assert.equal(c.saves.quit(),false);blocked=false;assert(c.saves.write());
for(const flag of ['diag=1','meter=1','dev=1','payoff=1','save=fresh','loot=all','drink=1','gift=3','give=remote','weapons=all']){
  const prev={...data},test=create(flag);
  assert.equal(test.saves.read(),null);test.saves.start();test.saves.write();test.saves.clear();
  test.career.finish(test.run,'bill');
  assert.deepEqual(data,prev,flag);
}
for(const reason of ['death','retirement','end shift']){
  c.saves.clear();assert.equal(data[active],undefined,reason);
  c.saves.write();assert.equal(data[active],undefined);
  c.saves.start();c.saves.write();assert(c.saves.read());
}
c.saves.start();assert.equal(data[active],undefined);
for(const raw of ['junk','null','{"v":1}',JSON.stringify({...snapshot,v:2}),JSON.stringify({...snapshot,hero:{}})]){
  data[active]=raw;assert.equal(c.saves.read(),null);
}
const slow=create();
slow.saves.start();slow.run.tick(5.05,noop);slow.saves.frame(95,78);
assert.ok(slow.saves.read().run.seconds>=5,'a slow phone still gets a checkpoint');
const evo=create();
evo.saves.start();
for(const [id,n] of [['darkRoast',2],['goodSleep',1],['wordNo',3],['comfyShoes',1]])evo.deck.give(id,n);
evo.deck.deal(buttons);evo.saves.choice(true);
const ready=create();ready.saves.start(ready.saves.read());ready.deck.deal(buttons);
assert.deepEqual(Array.from(read().deck.picks).slice(0,2).sort(),['evoBoundaries','evoColdBrew']);
for(const card of ready.deck.bonusChoices().filter(c=>c.evolution))ready.deck.redeem(card);
ready.hero.boundariesPulse=1;
ready.saves.choice();ready.saves.write();
const resumed=create();resumed.saves.start(resumed.saves.read());
assert.equal(resumed.hero.coldBrew,true);
assert.equal(resumed.hero.healthyBoundaries,true);
assert.equal(resumed.hero.boundariesPulse,1);
assert.equal(resumed.hero.interval,ready.hero.interval);
assert.equal(resumed.hero.damage,4);
assert.equal(resumed.deck.bonusChoices().some(c=>c.evolution),false);
for(const key of Object.keys(snapshot.deck.ranks))if(key.startsWith('evo'))delete snapshot.deck.ranks[key];
delete snapshot.hero.boundariesPulse;
data[active]=JSON.stringify(snapshot);assert(c.saves.read(),'pre-evolution shift');
delete snapshot.deck.ranks.darkRoast;
data[active]=JSON.stringify(snapshot);assert.equal(c.saves.read(),null);
assert.equal(data[original],'2D run');assert.equal(data.midlife_survivors_save_v1,'{"coins":4}');
console.log('Shift checkpoint round trip, scaled age, perks, gifts, doors, swarms, ledger, isolation, exclusions and clear rules passed.');
