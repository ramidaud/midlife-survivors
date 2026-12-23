// Fixed simulation clock, with real office footprints and no renderer.
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
global.window=global;
for(const f of ['../data','../midlife','../office-layout','../../../src/data/breakables','../extras-data','../campus'])require(f);
const source=['../furniture','../incidents','../motion'].map(f=>fs.readFileSync(require.resolve(f),'utf8')).join('\n');
const ctx={OFFICE,window:{},THREE:{Vector3:class{set(){return this;}project(){return this;}}}};
const make=vm.runInNewContext(source+'\ncreateOfficeIncidents',ctx);
const plan=planCampus(OFFICE_LAYOUT,80),panes=plan.solids.filter(p=>p.fragile==='glass');
assert.equal(panes.length,5);assert.equal(plan.solids.filter(p=>p.fragile==='shelf').length,2);
assert.ok(!plan.chunks.find(c=>c.id==='lobby').props.find(p=>p.key==='water_cooler').smash);
let boss=false,blocked=false;
const hero={x:0,z:0},bills=[],sounds=[],rewards=[],run={seconds:0,age:46,doors:{},router:{story(){}}};
const room={plan,gates:[],breakables:[],free:x=>!blocked||x<1,extras:{trip:t=>sounds.push(t)}};
const motion=ctx.window.createOfficeMotion(room,hero);
function spawnBill(show,kind,x,z){
  const b={kind,x,z,born:run.seconds,hp:8,radius:.22,speed:84,size:1,phase:0};
  bills.push(b);return b;
}
const game=make({room,hero,run,bills,prefs:{motion:true},power:{pulse(){assert.fail('motion');}},
  bossFight:()=>boss,crowd:{refreshArea(){}},drill:true,spawnBill,loot:{spawn:k=>rewards.push(k)}});
game.connect({sound:k=>sounds.push(k),usable:b=>!b.isBoss&&!b.dying&&!b.ghost,visible:()=>true,
  strike(b,n){b.hp-=n;}});
function step(t){run.seconds+=t;game.tick(t);}
function reset(round=0){
  run.seconds=0;hero.x=hero.z=0;boss=false;blocked=false;
  game.reset({round,next:1});bills.length=0;
}
reset();
const a=spawnBill(true,'bill',3.5,0),b=spawnBill(true,'bill',3.75,0),c=spawnBill(true,'bill',4,0);
game.reset({round:0,next:5});step(4.4);
assert.equal(game.steer(a,.01).role,'wind');
assert.ok(game.steer(b,.01).dz*game.steer(c,.01).dz<0,'opposite flanks');
hero.z=1.8;step(.9);
const line=game.steer(a,.01);
assert.ok(line.dash&&line.dz===0,'no tracking during a telegraphed dash');
game.stop(a);assert.equal(game.steer(a,.01).speed,0);
a.born++;assert.equal(game.steer(a,.01),undefined,'recycled slot');
const lead=game.leader;assert.equal(lead.lead,'collect');
game.reward(lead);game.reward(lead);assert.deepEqual(rewards,['pack']);
reset(2);step(1.1);step(.3);
const auditor=game.leader;assert.equal(auditor.lead,'audit');
assert.equal(game.steer(auditor,.01).role,'fan');
step(1.13);game.steer(auditor,.01);
assert.equal(hero.pings.filter(p=>p.left>0).length,3);
boss=true;step(.1);assert.equal(game.leader,undefined);
assert.equal(auditor.lead,null);step(90);assert.equal(game.count,3);
reset(1);
const phone=spawnBill(true,'spamCall',1,1),vip=spawnBill(true,'spamCall',1,1);vip.isBoss=true;
step(1.1);assert.equal(phone.reboot,3);assert.ok(!vip.reboot);
assert.ok(sounds.includes('outage'));
game.cooler({x:0,z:0});step(.01);assert.equal(vip.hp,8);
const target=spawnBill(true,'bill',0,0);step(.01);assert.equal(target.slow,.42);
reset();
const g=panes[0];hero.x=g.x;hero.z=g.z-.7;
function hit(){game.contact(g.x,g.z,.18,g.x,g.z);}
hit();hit();assert.equal(g.hp,4,'one hit per contact window');
for(let i=0;i<4;i++){step(.41);hit();}
assert.ok(g.open);const snapshot=JSON.parse(JSON.stringify(game.save()));
game.reset();assert.ok(!g.open);game.reset(snapshot);assert.ok(g.open);
hero.z=g.z;step(40);assert.ok(g.open,'no regrowth under player');
hero.z-=1;step(.02);assert.ok(!g.open);
reset();game.reset({next:6});blocked=true;
const trapped=spawnBill(true,'bill',3,0);step(4.4);
assert.notEqual(game.steer(trapped,.01)?.role,'wind','wall blocks charge');
for(const p of hero.pings)p.left=0;
const chat=spawnBill(true,'groupChat',-2,0);
room.incidents=game;chat.life=0;chat.nextPing=900;room.camera={right:6,top:4};
motion.steer(chat,.1,1,0);hero.z=1.2;motion.steer(chat,.81,1,0);
assert.equal(hero.pings[0].dz,0,'chat commits to the signalled angle');
console.log('Passed flanks, locked aim, wall, protected actors, both leads, cooldowns, spills, power and saved glass.');

// Two guards protect the chief, then charge the committed lanes in sequence.
blocked=false;boss=false;reset();room.personality={clock:0};
const chief=spawnBill(true,'bill',3,0),left=spawnBill(true,'bill',2.5,-.5),right=spawnBill(true,'bill',2.5,.5);
assert.ok(game.form(chief,left,right));assert.ok(game.covered(chief));
assert.equal(game.steer(chief,.02).speed,0);
hero.x=6;assert.equal(game.covered(chief),false,'attack behind guard facing');
game.steer(left,.02);assert.equal(game.covered(chief),false,'guards need time to turn');
hero.x=0;assert.equal(game.covered(chief),true);
step(1.1);assert.equal(game.steer(left,.02).role,'wind');assert.ok(game.covered(chief));
step(.32);assert.equal(game.steer(right,.02).role,'wind');assert.ok(!game.covered(chief));
step(.6);assert.equal(game.steer(left,.02).dash,true);assert.equal(game.steer(right,.02).dash,false);
game.disband(chief);assert.ok(!game.steer(left,.02));assert.ok(!game.formation);
assert.ok(game.form(chief,left,right));chief.born++;step(.01);assert.ok(!game.formation);
console.log('Shield coverage, staggered charge timing and pooled slot cleanup passed.');
reset();
const witness=spawnBill(true,'bill',2.6,0),runner=spawnBill(true,'bill',4,0);
const protectedActor=spawnBill(true,'bill',2.42,0);protectedActor.elite=true;
game.reactToGap({x:2,z:0});
assert.equal(game.steer(witness,.02).role,'recoil');
assert.ok(!game.steer(protectedActor,.02));
assert.equal(game.steer(runner,.02).role,'cut');
runner.x=2.25;room.chaos={clock:0,pools:[{x:1.51,z:.74,r:.5,hot:2}]};
assert.ok(game.steer(runner,.02).dz<0,'approach through the dry aisle');
step(.38);assert.ok(!game.steer(witness,.02));
console.log('Gap reaction, protected actors and dry flanking path passed.');

reset();
const flankA=spawnBill(true,'bill',0,3),flankB=spawnBill(true,'bill',0,3);
flankA.stride=flankB.stride=84;
assert.ok(game.converge(flankA,flankB,0,0,0,1));
assert.ok(game.steer(flankA,.02).dx<0&&game.steer(flankB,.02).dx>0);
game.distract(flankA);game.distract(flankA);
assert.equal(game.diverted,1);assert.equal(game.steer(flankA,.02),undefined);
flankB.born++;
assert.equal(game.steer(flankB,.02),undefined,'no flank on a recycled Bill');
reset();assert.equal(game.flanks,0);
