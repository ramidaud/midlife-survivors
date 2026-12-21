// Step the actual gameplay clock without any renderer, wall timer or animation.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
global.window=global;
for(const file of ['../data','../office-layout','../../../src/data/breakables','../extras-data','../campus'])require(file);
const events=vm.runInNewContext(['../furniture','../floor-events'].map(file=>fs.readFileSync(require.resolve(file),'utf8')).join('\n')+
  '\ncreateFloorEvents',{THREE:{Vector3:class {set(x){this.x=x;return this;}project(){return this;}}},OFFICE,BREAKABLES});
const plan=planCampus(OFFICE_LAYOUT,OFFICE.pixels);
const pods=plan.solids.filter(p=>p.podCopier);
assert.equal(pods.length,4);
const task=plan.chunks.find(c=>c.id==='bullpen').props.find(p=>p.key==='printer');
assert.ok(!task.smash,'keep the original printer working');
const pod=pods.find(p=>p.x===44.18),desk=plan.solids.find(p=>p.fixture?.x===42.4&&p.z===-5.2);
const hero={x:42,z:-6.6},bills=[],run={seconds:0,paid:0,pay(){this.paid++;}},log=[];
const wall={x:44.8,z:pod.z,w:.2,d:8},barriers=[wall];
const room={plan,free:(x,z,r)=>!barriers.some(p=>Math.abs(x-p.x)<p.w/2+r&&Math.abs(z-p.z)<p.d/2+r)},crowd={refreshArea(){}},effects={
  defeat(b){b.dying=true;},combat:{incident(key){log.push(key);}}
};
const opts={room,hero,bills,run,crowd,effects,prefs:{motion:true},power:{pulse(){assert.fail('reduced motion');}},
  fixtures:[desk],barriers,occupied:(p,b,r)=>Math.abs(p.x-b.x)<p.w/2+r&&Math.abs(p.z-b.z)<p.d/2+r};
const game=events(opts),step=n=>{for(let j=0;j<n;j++){run.seconds+=.01;game.tick(.01);}};
function enemy(x,z,hp=40){const b={x,z,born:0,radius:.2,hp};bills.push(b);return b;}
game.reset();
const shielded=enemy(45,pod.z),boss=enemy(43,pod.z),ghost=enemy(43.35,pod.z);
boss.isBoss=true;ghost.ghost=true;
const target=enemy(42.78,-4.9),straggler=enemy(43.87,-7,1);
assert.ok(game.desk(desk.fixture,1,0));
step(45);
assert.ok(!pod.open&&pod.trip,'audible lead before explosion');
assert.equal(target.slow,.47);
assert.ok(target.stagger>0&&Math.hypot(target.sx,target.sz)>0,'rolling chair knocks enemies back');
assert.ok(log.includes('clack')&&log.includes('zap'));
step(15);
assert.ok(pod.open);
assert.equal(log.filter(k=>k==='copier').length,1);
assert.equal(shielded.hp,40);
assert.equal(boss.hp,40);
assert.equal(ghost.hp,40);
assert.equal(run.paid,1);
assert.ok(straggler.dying);
const saved=JSON.parse(JSON.stringify(game.save()));
game.reset(saved);step(250);
assert.ok(pod.open);
assert.equal(run.paid,1);
assert.equal(log.filter(k=>k==='copier').length,1);
hero.x=pod.x;hero.z=pod.z;run.seconds+=90;step(1);
assert.ok(pod.open,'do not regrow under Artie');
hero.z=-6.6;step(1);assert.ok(!pod.open);
game.toggle();game.reset();
assert.ok(pods.every(p=>p.disabled&&p.open));
assert.equal(game.desk(desk.fixture,1,0),false);
const hp=target.hp;game.printer(pod);step(100);assert.equal(target.hp,hp);
game.toggle();game.reset();
assert.ok(!pod.disabled&&!pod.open);
barriers.push({x:43.4,z:pod.z,w:.12,d:3});
game.desk(desk.fixture,1,0);step(60);
assert.ok(!pod.open,'the chain cannot pass through a wall');
console.log('Passed chain, payoff, walls, slow, charge, chair, electrical damage, save, occupancy, off and reduced motion.');
// Position is relative to the listener. Walls soften secondary sounds,
// while warnings retain at least 86 percent of their authored level.
{
  let world;const heard=[];
  const actors=[{x:3,z:1,hp:2,born:4}];
  const env={phone:true,plan:{solids:[]},incidents:{connect(w){world=w;}},
    chaos:{clock:1,stations:[{id:'fan',x:1,z:2,end:3}],connect(){}},
    specials:{time:3,traps:[{id:2,start:2}]}};
  const walls=[],settings={sound:true,combat:true};
  env.specials.traps[0].x=4;env.specials.traps[0].z=0;
  const a=events({...opts,room:env,hero:{x:0,z:0},bills:actors,prefs:settings,fixtures:[],barriers:walls,
    effects:{combat:{incident:(key,seed,pan,gain)=>heard.push({key,pan,gain})}}});
  world.sound('signal',-6,-2);world.sound('signal',6,2);world.sound('clack',6,2);
  walls.push({x:3,z:1,w:.5,d:2});world.sound('clack',6,2);world.sound('signal',6,2);
  assert.ok(heard[0].pan<0&&heard[0].pan===-heard[1].pan);
  assert.ok(heard[3].gain<heard[2].gain&&heard[4].gain>=.86);
  walls.length=0;a.tick(.2);actors[0].x=2;a.tick(.2);env.chaos.stations=[];a.tick(.35);
  for(const key of ['fan','roller','scuff'])assert.ok(heard.some(s=>s.key===key&&s.pan>0),key);
  const count=heard.length;settings.sound=false;a.tick(.6);assert.equal(heard.length,count);
}
