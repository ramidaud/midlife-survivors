// Exercise the escape across the real office floor with furniture intact.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
global.window=global;
for(const n of ['data','office-layout','../../src/data/breakables','extras-data','campus'])require('../'+n);
for(const n of ['living','evacuation'])vm.runInThisContext(fs.readFileSync(require.resolve('../'+n),'utf8'));
const plan=planCampus(OFFICE_LAYOUT,80);
planLivingOffice(plan,true);
const buckets=new Map();
for(const p of plan.solids){
  if(p.panel)p.open=p.bay!=null;
  for(let x=Math.floor(p.x-p.w/2-1);x<=p.x+p.w/2+1;x++)for(let z=Math.floor(p.z-p.d/2-1);z<=p.z+p.d/2+1;z++){
    const key=x*1000+z;
    if(!buckets.has(key))buckets.set(key,[]);
    buckets.get(key).push(p);
  }
}
const room={bounds:plan.bounds,free(x,z,r){
  return plan.floorRects.some(f=>x>=f.x0-.08&&x<=f.x1+.08&&z>=f.z0-.08&&z<=f.z1+.08)&&
    !buckets.get(Math.floor(x)*1000+Math.floor(z))?.some(p=>!p.open&&Math.abs(p.x-x)<r+p.w/2&&Math.abs(p.z-z)<r+p.d/2);
}};
const hero={x:49.65,z:-22.35};
const route=createLiftRoute(room,hero);
console.log('Route',route.update(),route.path.length,room.free(route.end.x,route.end.z,.3));

// Stress the longer route with unopened shortcuts, under a 30 s clock.
assert.ok(route.update()>50&&route.update()<110);
assert.ok(room.free(route.end.x,route.end.z,.3));
vm.runInThisContext(fs.readFileSync(require.resolve('../finale'),'utf8'));
let outcome;
Object.assign(room,{gates:[],extras:{trip(){}},living:{clock:0,lights:[],rupture(){}},
  personality:{escaped(ok){outcome=ok;},notice(){}}});
const game=createOfficeFinale({room,hero,prefs:{motion:true},crowd:{refresh(){}}});
game.connect({sound(){}});
room.living.transfer={at:1};
assert.equal(game.choose(0),false);
room.living.clock=1;
assert.equal(game.choose(4),false);
for(const i of [0,1,2]){
  room.living.transfer={at:1};
  assert.ok(game.choosing&&game.choose(i));
  assert.equal(game.choose(i),false);
}
assert.equal(game.damage,1.15);assert.equal(game.speed,1.12);
game.dodge();game.dodge();
assert.equal(game.dodges,1);assert.equal(game.scale(.01),1);
assert.ok(game.damage>1.8);
game.tick(3.6);assert.equal(game.damage,1.15);
game.evacuate();game.tick(2);
assert.ok(game.follow());assert.equal(game.steer(.9),undefined);
assert.ok(!game.escape.auto&&game.follow());
for(let i=0;i<900&&!game.escape.done;i++){
  const v=game.steer(0);
  if(v){
    const d=Math.min(4/30,v.distance);
    hero.x+=v.dx*d;hero.z+=v.dz*d;
    assert.ok(room.free(hero.x,hero.z,.3),'route clipped a solid');
    hero.walking=true;
  }
  game.tick(1/30);
}
assert.equal(outcome,true);
game.reset();
assert.deepEqual(game.perks,[0,0,0]);assert.equal(game.escape,null);assert.equal(game.dodges,0);
hero.x=49.65;hero.z=-22.35;
game.evacuate();
for(let i=0;i<321;i++)game.tick(.1);
assert.equal(outcome,false);assert.equal(game.escape.remaining,0);
assert.equal(game.follow(),false);
