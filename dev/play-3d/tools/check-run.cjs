// No browser required. Check the self-contained run against the source data
// and drive the full clock with a tiny stand-in for animated doors.
const assert=require('node:assert/strict');
global.window=global;
for (const file of ['enemies','swarms','deaths','modes']) require('../../../src/data/'+file);
for (const file of ['data','benefits','achievements','career','midlife','office-layout','events','run']) require('../'+file);
assert.equal(OFFICE.secondsPerYear,RUN_MODES.midlife.secondsPerYear);
assert.equal(OFFICE.endAge,RUN_MODES.midlife.endAge);
assert.deepEqual(OFFICE.spawn.waves,SPAWNING.waves);
assert.deepEqual(OFFICE.events,SWARM_EVENTS.filter(e=>e.minAge<=80));
for (const [key,value] of Object.entries(OFFICE.intensity)) assert.deepEqual(value,INTENSITY[key]);
const kinds=Object.keys(OFFICE.deaths);
assert.equal(kinds.length,10);
for (const kind of kinds) {
  const data=OFFICE[kind];
  for (const key of Object.keys(data)) {
    if (key==='tint') continue;
    const value=key==='size'?Math.round(data.size*ENEMIES[kind].scale):data[key];
    assert.deepEqual(value,ENEMIES[kind][key],kind+' '+key); // deepEqual: bill.newHire is an object
  }
  assert.deepEqual(OFFICE.deaths[kind],DEATHS[kind]);
}
const nodes={},stories=[];
global.document={
  querySelector:key=>nodes[key]??={firstElementChild:{},lastElementChild:{},
    replaceChildren(title){stories.push(title.textContent);}},
  createElement:()=>({})
};
function game(query) {
  const gates=OFFICE_LAYOUT.gates.map(g=>({...g,open:false,z:g.y}));
  const room={gates,camera:{right:4,top:3},
    openGate(id){const g=gates.find(g=>g.id===id);g._opening=true;return true;},
    tick(dt){for (const g of gates) if (g._opening && dt>=.32) {g.open=true;g._opening=false;}}};
  const floods=[];
  const crowd={refresh(){floods.push(gates.filter(g=>g.open).length);}};
  const run=createRun({params:new URLSearchParams(query),room,crowd,bills:[],reserve:Array(300),hero:{x:0,z:0,level:1}});
  return {run,room,floods};
}
const noop=()=>{};
const {run,room,floods}=game('');
for(let t=1;t<=1125;t++) {
  assert.equal(run.tick(1,noop),t===1125);
  room.tick(1);
  for (const gate of room.gates) assert.equal(gate.open,t>=(gate.age-40)*45);
}
assert.deepEqual(floods,[2,4,5,6]);
assert.equal(new Set(stories).size,6);
assert.equal(run.age,65);
assert.equal(run.seconds,1125);
assert.equal(run.score,50120); // 24k before taper, including dividends at retirement
assert.equal(run.ledger.dividends,19);
assert.equal(run.ledger.tapered,5);
run.ledger.settle(run.age);
assert.equal(run.ledger.paycheck,75);
assert.equal(run.ledger.hustle,4);
assert.equal(run.score,50515);
assert.match(run.result(),/five/);
for (const kind of kinds) {
  const line=run.result(kind);
  assert.ok(DEATHS[kind].some(s=>line.endsWith(s)));
}
const overtime=game('').run;
overtime.setEndAge(80);
assert.equal(overtime.tick(1125,noop),false);
assert.equal(overtime.age,65);
assert.equal(overtime.tick(250,noop),false);
assert.equal(overtime.age,75);
assert.equal(overtime.tick(125,noop),true);
assert.equal(overtime.age,80);
const jump=game('speed=10');
assert.equal(jump.run.tick(112.5,noop),true);
assert.deepEqual(jump.floods,[6]);
assert.equal(game('age=80').run.age,65);
assert.equal(game('age=-5').run.age,40);
{
  const rehearsal=game('age=44');
  rehearsal.room.rush=true;rehearsal.run.reset();
  assert.equal(rehearsal.run.age,44);
  rehearsal.room.rush=false;rehearsal.run.reset();
  assert.equal(rehearsal.run.age,40);
}
const events=OFFICE.events;
for (const event of events) {
  OFFICE.events=[event];
  const swarms=createSwarms(room,{x:0,z:0});
  for (const age of [event.minAge,80]) {
    let count=0;
    swarms.fire(age,0,(visible,kind,x,z)=>{
      assert.equal(kind,event.kind);assert.ok(Number.isFinite(x+z));
      if(kind==='mathWorksheet')assert.ok(Math.abs(x+z)*Math.SQRT1_2<=room.camera.right);
      count++;return {};
    },300);
    assert.equal(count,Math.round(event.count*(1+(age-event.minAge)*.035)));
    assert.equal(nodes['#alarm'].firstElementChild.textContent,event.badge);
  }
}
OFFICE.events=events;
console.log('Midlife clock, six doors, simultaneous retirement, 10 death pools, waves and ten event counts passed.');

// Drive timers directly. The mock projection holds Group Chat on screen.
global.THREE={Vector3:class {
  set(){return this;}
  project(){this.x=this.y=0;return this;}
}};
require('../motion');
const h={x:0,z:0};
room.free=()=>true;
const motion=createOfficeMotion(room,h);
function enemy(kind) {
  const b={x:-2,z:0};
  run.init(b,kind);
  return b;
}
const phone=enemy('spamCall');
motion.steer(phone,1.46,1,0);
assert.equal(phone.stride,0);
motion.steer(phone,.63,0,1);
assert.equal(phone.stride,275);
assert.equal(phone.vx,1);
const back=enemy('backTwinge');
motion.steer(back,.53,1,0);
assert.equal(back.stride,0);
motion.steer(back,.48,1,0);
assert.equal(back.stride,back.speed);
const thought=enemy('threeAmThought');
motion.steer(thought,1.81,1,0);
assert.equal(thought.ghost,true);
motion.steer(thought,1.5,1,0);
assert.equal(thought.ghost,false);
const chat=enemy('groupChat');
motion.steer(chat,2.61,1,0);
assert.ok(h.pings[0].left>0);
for (let i=0;i<20 && !h.messageHit;i++) motion.tick(.05);
assert.equal(h.messageHit,true);
assert.equal(run.damage(enemy('snackAttack')),4);
assert.equal(run.slow,.68);
console.log('Phone lock, lunge, ghost phase, chat ping, contact scaling and slow passed.');

// Even a valid formation coordinate must be rejected if the current route
// doesn't reach it. A failed search must return the unused slot.
const reserve=Array.from({length:OFFICE.spawn.max},()=>({})),bills=[];
let allowed=false,checks=0;
const crowd={refresh(){},reachable(b,r){
  assert.equal(r,OFFICE.body.billRadius*OFFICE.officeGossip.size/OFFICE.bill.size);
  checks++;
  return allowed && b.x<5;
}};
const floor={camera:room.camera,bounds:{x0:-50,x1:50,z0:-50,z1:50},gates:[],tick(){}};
const placer=createRun({room:floor,crowd,bills,reserve,params:new URLSearchParams('age=52'),hero:{x:0,z:0,level:1}});
const place=()=>placer.spawnBill(0,0,false,'officeGossip',20,20);
assert.equal(place(),undefined);
assert.equal(checks,100);
assert.equal(reserve.length,300);
allowed=true;
for (let i=0;i<300;i++) assert.ok(place().x<5);
assert.equal(place(),undefined);
assert.equal(bills.length,300);
console.log('Blocked formation rejected, slots recycled, hard cap held.');

// Step 7. Retry clears clock, rewards, payoff score and both message slots.
run.reset();
assert.equal(run.age,40);
assert.equal(run.score,0);
assert.equal(nodes['#area'].hidden,true);
assert.equal(nodes['#alarm'].hidden,true);
run.pay({fee:true});
assert.equal(run.paid,0);
for(let i=0;i<404;i++)run.pay({fee:false});
assert.equal(run.paid,404); // The yearly score taper never discounts the pay stub.
assert.equal(run.score,801);
run.reset();
assert.equal(run.paid,0);
assert.equal(run.score,0);

const fresh=game('').run, snack={x:0,z:1};
fresh.init(snack,'snackAttack');
assert.equal(snack.speed,96);
assert.equal(snack.hp,2);
assert.equal(snack.radius,OFFICE.body.billRadius);
fresh.damage(snack);
fresh.tick(1.39,noop);
assert.equal(fresh.slow,.68);
fresh.tick(.02,noop);
assert.equal(fresh.slow,1);
const stressBills=[], stressReserve=Array.from({length:300},()=>({}));
const stress=createRun({room:floor,crowd:{reachable:()=>true},bills:stressBills,reserve:stressReserve,
  params:new URLSearchParams('donut=1'),hero:{x:0,z:0,level:1},test:300});
for (let n=stressReserve.length;n>0;n--) assert.ok(stress.spawnBill(0,0,true));
const donutCount=()=>stressBills.filter(b=>b.kind==='snackAttack').length;
assert.equal(donutCount(),150);
for (let i=0;i<12;i++) {
  const j=stressBills.findIndex(b=>b.kind==='snackAttack');
  stressReserve.push(stressBills.splice(j,1)[0]);
}
for (let n=stressReserve.length;n>0;n--) assert.ok(stress.spawnBill(0,0,true));
assert.equal(donutCount(),150);
console.log('Donut stats, 1.4 second slow and mixed stress replacement passed.');

// Achievement events come from the actual run clock and successful splits.
const log=[],record=(on,data)=>log.push([on,data]),worker={x:0,z:0,level:1,hp:1};
const wave=createSwarms(room,worker,{alarm:noop,tick:noop},record);
wave.fire(43,1,()=>({}),100);
wave.tick(20.99);
assert.equal(wave.active,true);
assert.equal(log.length,0);
wave.tick(21);
assert.equal(wave.active,false);
assert.deepEqual(log,[['swarmSurvived',{id:'taxSeason'}]]);
wave.fire(43,22,()=>({}),100);
worker.hp=0;
wave.tick(42);
assert.equal(log.length,1);
worker.hp=1;
const overdue={},slots=[];
const shift=createRun({room:{...floor,move:noop},crowd,hero:worker,bills:[overdue],reserve:slots,
  params:new URLSearchParams('speed=100'),achieve:record,endAge:80});
shift.init(overdue,'bill');
shift.tick(12,noop);
assert.equal(overdue.kind,'bill');
slots.push({});
shift.tick(1,noop);
assert.equal(overdue.kind,'lateFee');
shift.tick(2,noop);
assert.equal(log.filter(([on])=>on==='split').length,1);
assert.deepEqual(log.filter(([on])=>on==='age').map(([,d])=>d.age),Array.from({length:40},(_,i)=>41+i));
for(const kind of kinds)shift.pay({kind,fee:kind==='lateFee'});
assert.deepEqual(log.filter(([on])=>on==='kill').map(([,d])=>d.kind),kinds);
console.log('Swarm survival, split capacity, birthdays and all ten kill events passed.');

// Damage is actual HP removed. An overkill or repeated Last Call hit cannot
// score the same HP twice. Totals do not change the career score.
{
  const {run:r}=game('');
  const original=r.score;
  r.recordHit(3,-15,"coffee");
  r.recordHit(4,1);
  r.recordHit(1,1);
  r.recordHit(0,-2);
  r.recordHurt(2);
  assert.equal(r.dealt,6);
  assert.equal(r.taken,2);
  assert.equal(r.score,original);
  const snapshot={ledger:{},doors:{}};
  r.save(snapshot);r.reset();
  assert.equal(r.dealt+r.taken,0);
  r.restore(snapshot);
  assert.equal(r.dealt,6);
  assert.equal(r.taken,2);
  assert.equal(r.breakdown().find(row=>row.id==='coffee').points,3);
  assert.equal(r.breakdown().find(row=>row.id==='office').points,3);
  r.recordHit(1,.25,'toner');r.recordHit(1,.25,'chair');
  assert.equal(r.breakdown().reduce((total,row)=>total+row.points,0),r.dealt);
  delete snapshot.damage;r.restore(snapshot);
  assert.equal(JSON.stringify(r.breakdown()),'[{"id":"office","points":6}]');
  delete snapshot.dealt;delete snapshot.taken;
  r.restore(snapshot);
  assert.equal(r.dealt+r.taken,0);
}

// The three most recent hits survive a checkpoint without holding live actors.
{
  const {run:r}=game('');
  const actor={kind:'calendarInvite',charge:true};
  r.recordHurt(1);r.recordHurt(2,actor);
  actor.kind='spamCall';r.recordHurt(1,actor);
  r.recordHurt(2,{kind:'bill',department:2,stage:1});
  r.recordHurt(0,actor);
  const snapshot={ledger:{},doors:{}};
  r.save(snapshot);r.reset();
  assert.equal(r.recentHits.length,0);
  r.restore(JSON.parse(JSON.stringify(snapshot)));
  assert.deepEqual(r.recentHits.map(h=>h.kind),['calendarInvite','charge','department']);
  assert.equal(r.recentHits[2].phase,1);
  assert.equal(r.recentHits[2].department,2);
  assert.equal(r.taken,6);
  delete snapshot.recentHits;r.restore(snapshot);
  assert.equal(r.recentHits.length,0);
}
