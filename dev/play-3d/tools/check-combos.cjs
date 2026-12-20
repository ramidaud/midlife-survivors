// Run the real furniture, hazards and combos on one deterministic combat clock.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
global.window=global;
require('../data');require('../../../src/data/breakables');
const source=['combos','floor-events','furniture'].map(n=>fs.readFileSync(require.resolve('../'+n),'utf8')).join('\n');
const THREE={Vector3:class {set(x){this.x=x;return this;}project(){return this;}},Object3D:class {}};
const [combos,furniture]=vm.runInNewContext(source+'\n[createOfficeCombos,createFloorDamage]',{THREE,OFFICE,BREAKABLES});
const hero={x:0,z:0,hp:3,maxHp:5,magnet:10,coldBrew:true},bills=[],gems=[],sounds=[];
const desk={x:3,z:0,w:1,d:1,fixture:{x:3,z:0,kind:'desk',draw:[]}},wall={x:5,z:0,w:.1,d:5,tag:'wall'};
const solids=[desk,wall],room={plan:{solids},gates:[],free:(x,z,r)=>!solids.some(p=>
  !p.open&&Math.abs(p.x-x)<p.w/2+r&&Math.abs(p.z-z)<p.d/2+r)};
const log=k=>sounds.push(k);
const run={seconds:0,doors:{},router:{story:log},pay:()=>log('kill')},prefs={motion:false};
const effects={defeat(b){b.dying=true;},combat:{incident:log,cascade:log,impact(){},furniture(){},wreck(){}}};
let boss=false;
const opts={room,hero,bills,gems,effects,prefs,run,crowd:{refreshArea(){}},bossFight:()=>boss,
  power:{pulse(){assert.ok(!prefs.motion);}}};
const c=room.combos=combos(opts),f=room.furniture=furniture(opts);
function reset(){
  bills.length=gems.length=sounds.length=0;
  f.restore({combos:{prize:1}});
}
function step(n){for(let i=0;i<n;i++){run.seconds+=.01;c.frame(.01,1);f.tick(.01);}}
function enemy(x,z=0){const b={x,z,hp:30,born:1,size:1,radius:.2};bills.push(b);return b;}
reset();
const a=enemy(1.7),b=enemy(2.2);
c.hit(a,'chair',1,0);
assert.ok(c.move(a,.02));assert.equal(b.hp,29);
assert.ok(c.move(b,.04));assert.equal(b.hp,27);
assert.equal(desk.fixture.hp,14);
assert.equal(f.slam(desk,'chair'),false,'one contact window shared with shots');
step(82);
const heavy=enemy(3.72);heavy.size=1.32;
for(let i=0;i<7;i++){c.bulldoze(heavy);if(i<6)step(82);}
assert.ok(desk.open);
assert.ok(c.move(heavy,.04)&&heavy.x<3.72,'through the opening');
reset();
const w=enemy(4.68);w.hp=1;c.hit(w,'chair',1,0);c.move(w,.03);c.move(w,.03);
assert.ok(w.dying);assert.equal(sounds.filter(k=>k==='kill').length,1);
reset();
const t=enemy(0),near=enemy(.7),protectedOne=enemy(.2),ghost=enemy(.3);
protectedOne.isBoss=true;ghost.ghost=true;
c.hit(t,'coffee',1,0);c.conduct(-2,0,2,0);step(110);
assert.equal(t.hp,24);assert.equal(near.hp,24);assert.equal(ghost.hp,30);
t.hold=.7;t.holdKind='frost';t.holdBorn=t.born;
assert.equal(c.hit(t,'chair',1,0),7);assert.equal(t.hold,0);assert.equal(near.hp,22);
assert.equal(c.hit(t,'chair',1,0),0);assert.equal(protectedOne.hp,30);
t.born++;assert.equal(c.move(t,.01),false,'recycled enemy');
reset();
const first=enemy(.47),second=enemy(-.6,.55);
c.paper(0,0);c.heat(.47,0,.1);step(2);
assert.equal(first.hp,28);assert.equal(second.hp,30);
step(31);assert.equal(second.hp,28,'fire travels to a second page');
reset();
gems.push({x:1,z:0},{x:-2,z:0,coin:1},{x:8,z:0});
c.desk({x:1,z:0});step(60);assert.ok(!sounds.includes('ceremony'));
const save=JSON.parse(JSON.stringify(f.save()));
f.restore(save);step(25);assert.ok(sounds.includes('ceremony'));
step(150);assert.equal(hero.hp,5);assert.deepEqual(gems.map(g=>!!g.pulled),[true,true,false]);
assert.ok(sounds.includes(true));
c.desk({x:1,z:0});assert.equal(c.save().mugs.length,0);
for(let j=0;j<4;j++)c.collect();
assert.ok(sounds.includes(false));
const streak=()=>{for(let j=0;j<4;j++)c.paper(.5,0,true);};
reset();streak();assert.ok(c.frame(.02,1)<1);assert.ok(c.flash.strength>0);
assert.ok(c.takeFill());assert.ok(!c.takeFill());
step(120);streak();assert.ok(!c.takeFill(),'cooldown');
step(800);streak();assert.ok(c.takeFill());
assert.equal(c.frame(.02,.6),1,'no stacking with existing slow motion');
reset();boss=true;streak();assert.ok(!c.takeFill());boss=false;
reset();prefs.motion=true;streak();assert.equal(c.frame(.01,1),1);assert.equal(c.flash.strength,0);
reset();c.toggle();c.desk({x:1,z:0});assert.equal(c.save().paid.length,0);
const quiet=enemy(1);c.hit(quiet,'chair',1,0);assert.ok(!c.move(quiet,.03));
console.log('Passed transfers, heavy, wall, contact gate, combos, protected enemies, reward save, cooldown, accessibility and switch.');
