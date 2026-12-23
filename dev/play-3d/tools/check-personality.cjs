// Exercise the actual crowd, message priorities and save boundary with a small HUD.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const cues=[],strip={dataset:{},children:[{},{},{}],firstElementChild:{style:{setProperty(){}}}};
global.window=global;
global.PLAY={music:{accent:id=>cues.push(id)}};
global.document={querySelector:id=>id==='#dispatch'?strip:{querySelector:()=>({})}};
global.OFFICE={bosses:{performanceReview:{name:'Review'}}};
vm.runInThisContext(fs.readFileSync(require.resolve('../personality.js'),'utf8'));
const mods=Object.fromEntries(Object.keys(SHIFT_TOOLS).map(k=>[k,1]));
const hero={x:0,z:0,who:'officeWorker'},run={age:45,seconds:1,paid:0};
const room={free:()=>true,living:{},director:{},legendary:{mods,owned:()=>Object.keys(mods)}};
const bills=Array.from({length:3},(_,i)=>({x:2,z:i*.5,kind:'bill',hp:4,radius:.22,size:1,speed:80,flee:0,call:0,order:0}));
const make=(demo,motion=false)=>createPersonality({hero,room,run,bills,prefs:{motion},demo});
const p=make(false);
for(const b of bills)p.hire(b);
const [a,b,c]=bills;
assert.ok(a.hp>4&&a.size>1&&b.size<1);
p.tick(.1);assert.equal(c.flank,-b.flank);
assert.ok(p.steer(b,1,0).dz<0&&p.steer(c,1,0).dz>0);
p.paid(a,'joke');a.dying=true;
assert.equal(p.save().scares,2);
assert.equal(p.steer(b,1,0).dz,1);
p.tick(1.6);assert.ok(!p.steer(b,1,0));
p.incoming('performanceReview');assert.equal(strip.dataset.type,'boss');
p.caught('TJ',1,3,'Lunch');p.notice('IT','Unimportant');
assert.equal(strip.dataset.type,'reward');assert.match(strip.children[2].textContent,/3 shield hits/);
for(const key of Object.keys(mods)){p.fire(key);assert.equal(p.bits[0].key,key);p.tick(.7);}
for(const key of Object.keys(mods))p.fire(key);
assert.equal(p.bits.length,3);
const snapshot=JSON.parse(JSON.stringify(p.save()));
p.reset(snapshot);assert.equal(p.bits.length,0);
assert.match(p.report()[1],/Pun Storm/);assert.equal(p.save().catches,1);
p.win({name:'Test',bonus:'Power'},10,true);p.tick(2);assert.equal(p.closing,false);
for(const calm of [false,true]){
  const r=make(true,calm);
  r.paid({isBoss:true,kind:'performanceReview',x:0,z:0},'coffee');
  assert.equal(r.scale(.3)<1,!calm);
  r.win({name:'Test'},10,false);r.tick(2);assert.ok(r.closing);
  assert.ok(!r.close(.3));assert.ok(r.close(3.1));
  r.reset();assert.ok(!r.closing);assert.equal(r.save().boss,0);
}
for(const calm of [false,true]){
  const r=make(false,calm);
  const origin={x:0,z:0,margin:.061};
  room.chaos={clearPath:(x,z,q)=>q!==c};
  b.born=1;b.flee=c.flee=0;b.order=c.order=0;
  assert.equal(r.bait(origin),1);
  assert.ok(r.steer(b,1,0).dx<0);
  assert.ok(!r.steer(c,1,0));
  b.born++;assert.ok(!r.steer(b,1,0));
  r.chain(5);r.tick(.28);
  assert.equal(r.takeSolo(),'dodge','dodge has priority over the chain');
  assert.equal(r.takeSolo(),undefined);
  r.tick(1.2);assert.equal(r.echo,null);
  r.chain(3);assert.equal(r.takeSolo(),undefined);
  r.chain(8);assert.equal(r.takeSolo(),'chain');
  r.chain(9);assert.equal(r.takeSolo(),undefined,'no back-to-back bass breaks');
  r.wreck('cell');r.wreck();r.wreck('cell');r.paid({},'coffee');
  const save=r.save();r.reset(save);r.wreck('cell');
  assert.equal(save.broken.spreadsheet,2);
  assert.match(r.report()[1],/Pivot Table · 3 props/);
  assert.deepEqual(r.highlights().map(pair=>pair[1]),['×9','~61 ms','4']);
  r.bait({...origin,margin:.135});r.arrive();
  assert.equal(r.echo,null);assert.equal(r.save().closest,61);
  r.chain(5);r.tick(2);assert.equal(r.takeSolo(),undefined);
  r.reset({hits:{}});assert.equal(r.save().wrecks,0);
}
assert.equal(cues.filter(id=>id==='retire').length,2);
// A near miss can play a flinch without earning a timed dodge or moving the hero.
const log=[];
const acting=createPersonality({room,hero,run,bills,prefs:{},demo:true,
  rig:{react(h,src,dodge){log.push(dodge);}},effects:{officeCue(id){log.push(id);}}});
const phone={x:1,z:1};
acting.skim(phone);acting.skim(phone);
assert.deepEqual(log,[true,'slip']);
assert.equal(acting.closest,null);
acting.bait({...phone,margin:.076});
assert.equal(acting.closest,76);
acting.tick(1.3);
acting.paid({...phone,elite:{id:'lead'}},'coffee');
acting.paid({...phone,isBoss:true,kind:'performanceReview'},'coffee');
assert.deepEqual(log,[true,'slip',true,'slip',false,'snap',false,'seal']);
console.log('Staff tactics, 13 gear triggers, checkpoint report, rewards and finale passed.');

// A support tool can master its own challenge with no damage or kills.
vm.runInThisContext(fs.readFileSync(require.resolve('../mastery.js'),'utf8'));
const masteryDemo=make(true);
for(let i=0;i<24;i++)masteryDemo.lure();
masteryDemo.fire('cooler');
masteryDemo.print();masteryDemo.wreck('chair');
const totals=masteryDemo.save();
masteryDemo.reset(JSON.parse(JSON.stringify(totals)));
const row=shiftMastery({breakdown:()=>[{id:'joke',points:21},{id:'office',points:105}]},masteryDemo.save(),
  {cooler:true,toner:true,chair:true},{chair:{props:11},toner:{prints:255}});
assert.equal(row.cooler.total.uses,1);
assert.equal(row.dadJoke.total.damage,21);
assert.equal(row.office,undefined);
assert.equal(masteryRank('cooler',row.cooler.total),1);
assert.equal(masteryRank('chair',row.chair.total),2);
assert.equal(masteryRank('toner',row.toner.total),3);
assert.equal(Object.keys(OFFICE_TASKS).length,15);

assert.deepEqual(Object.keys(OFFICE_STAMPS).sort(),Object.keys(OFFICE_TASKS).sort());
const stampTest=make(true);
stampTest.paid({born:2,luredBy:{},lureBorn:1},'chair');
assert.equal(stampTest.save().meeting,0,'a recycled Bill has a new identity');
stampTest.paid({born:2,luredBy:{},lureBorn:2},'chair');
assert.equal(stampTest.save().completed.chair,true);
stampTest.reset(JSON.parse(JSON.stringify(stampTest.save())));
const meeting=shiftMastery({breakdown:()=>[]},stampTest.save(),{chair:true,skipCoffee:true},{});
assert.equal(meeting.chair.earned,true);
assert.equal(meeting.coffee,undefined);
