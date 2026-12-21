// No renderer, wall clock or storage. Check that pressure changes tomorrow's
// pack, cooldowns survive a save and warnings never double-pay a finale.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=f=>fs.readFileSync(require.resolve('../'+f),'utf8');
const create=vm.runInNewContext(source('director')+'\ncreateShiftDirector',{OFFICE:{bosses:{performanceReview:{name:'Review'}}}});
const mutations=vm.runInNewContext(source('mutations')+'\ncreateLegendaryMutations');
const hero={x:0,z:0,hp:14,maxHp:14},bills=[],bosses={beaten:[]},log=[];
let wet=false,solid=false;
const pane={x:0,z:3,w:5,fragile:'glass'};
const room={plan:{solids:[pane]},free:()=>!solid,chaos:{wet:()=>wet,flood(){log.push('flood');}},
  incidents:{seal(p){p.open=false;},breach(p){p.open=true;}},extras:{trip(){}},combos:{heat(){}},furniture:{slam(){}}};
const run={seconds:0,doors:{},router:{story(){},alarm(){}}};
const d=create({hero,room,bills,run,bosses,prefs:{motion:true},power:{pulse(){assert.fail('motion');}}});
d.connect({sound:key=>log.push(key),visible:()=>!solid,usable:b=>b.hp>0,strike(){}});
function tick(seconds){for(let i=0;i<Math.round(seconds*10);i++){run.seconds+=.1;d.tick(.1);}}
d.reset();tick(19.5);
assert.equal(d.phase,'Crossfire');assert.equal(d.side(),'T');assert.equal(d.side(),'B');
tick(10.1);assert.equal(d.surge,true);assert.ok(d.profile.pack>1);
assert.equal(new Set([d.side(),d.side(),d.side()]).size,3);
const state=d.save();d.reset(state);tick(.1);assert.equal(d.side(),'T');
hero.hp-=4;tick(2.1);assert.ok(d.calm);assert.ok(d.profile.delay>2);
assert.equal(d.side(),'');
run.swarmActive=true;tick(2);assert.equal(d.profile,null);run.swarmActive=false;
d.reset({nextScene:0,scene:1});tick(.2);assert.ok(log.includes('flood'));
d.reset({nextScene:0,scene:2});tick(3.6);assert.ok(d.fires.length>1&&d.fires.length<=4);
const saved=JSON.parse(JSON.stringify(d.save()));
d.reset(saved);assert.equal(d.fires.length,saved.fires.length);
wet=true;tick(.1);assert.equal(d.fires.length,0);assert.equal(d.marks.length,saved.fires.length);
wet=false;d.warn('performanceReview');d.warn('performanceReview');tick(.2);
assert.ok(d.warning);assert.equal(d.profile,null);assert.equal(log.filter(k=>k==='lockdown').length,1);
const b={kind:'performanceReview'};
assert.ok(d.breach(b,b.kind));assert.equal(pane.open,true);assert.ok(b.z>=2.1);
bosses.active=b.kind;d.arrive(b);assert.ok(!d.warning);
d.battle(b,.73);assert.equal(d.second,false);
d.battle(b,.47);d.battle(b,.34);assert.equal(d.second,true);assert.equal(log.filter(k=>k==='overtime').length,1);
b.dying=true;d.battle(b,0);d.battle(b,0);assert.equal(log.filter(k=>k==='release').length,1);
d.end();assert.ok(d.calm);assert.equal(d.alert,false);
d.reset();assert.equal(d.marks.length+d.fires.length+d.impacts.length,0);
const unlocked=new Set(['coffee']),getDeck=()=>({evolved:k=>unlocked.has(k)});
const f=mutations({getDeck}),test=mutations({getDeck,demo:true});
assert.equal(Object.keys(f.catalog).length,15);
assert.ok(f.pending());f.apply({coffee:1,phones:2});assert.ok(!f.pending());
assert.equal(f.mods.phones,undefined);f.apply({coffee:2});assert.equal(f.mods.coffee,1);
const ref=f.mods;
f.reset(f.save());assert.equal(f.mods,ref);assert.equal(ref.coffee,1);
test.apply({coffee:1});test.apply({coffee:2});assert.equal(test.mods.coffee,2);
unlocked.add('phones');assert.ok(f.pending());f.reset();assert.equal(ref.coffee,undefined);
console.log('Director pacing, world events, boss boundaries, mutations and saves passed.');
