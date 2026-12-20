// Exercise live campus footprints and weapon eligibility without a renderer.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
global.window=global;
for(const file of ['../data','../office-layout','../../../src/data/breakables','../extras-data','../campus'])require(file);
const api=vm.runInNewContext(fs.readFileSync(require.resolve('../furniture'),'utf8')+
  '\n({floorStyles,floorMotion,createFloorDamage})',{
  THREE:{Vector3:class {set(x){this.x=x;return this;}project(){return this;}},Object3D:class {}},BREAKABLES
});
const plan=planCampus(OFFICE_LAYOUT,OFFICE.pixels);
const fixtures=plan.solids.filter(p=>p.fixture);
assert.equal(fixtures.filter(p=>p.fixture.kind==='desk').length,19);
assert.equal(fixtures.filter(p=>p.fixture.kind==='chair').length,4);
assert.ok(!fixtures.some(p=>p.views||p.fixture.style==='y2009_1'));
const p=fixtures.find(s=>s.fixture.x===42.4&&s.z===-8),f=p.fixture;
let draws=0,refresh=0,evolved=false;
f.draw.push(()=>draws++);
const hero={x:42.15,z:-6.6},bills=[],run={seconds:0},audio=[],gate={x:42.25,z:-7.1,w:2,d:.1,open:false};
const room={plan,breakables:[],gates:[gate]};
const combat={furniture(key){audio.push(key);},impact(){}};
const damage=api.createFloorDamage({room,hero,bills,run,effects:{combat},prefs:{motion:true},
  getDeck:()=>({evolved:key=>key===evolved}),crowd:{refreshArea(){refresh++;}}});
function hit(k){
  run.seconds+=.45;damage.tick(.45);
  if(k==='replyAll')damage.contact(k,hero.x,-9,.08,hero.x,hero.z);
  else damage.contact(k,p.x,p.z,.08);
}
damage.restore();
hit('coffee');
assert.equal(f.hp,3);
evolved='coffee';
hit('coffee');
assert.equal(f.hp,3,'a closed door shields the desk');
gate.open=true;
evolved=false;
hit('coffee');
assert.equal(f.hp,3,'a base weapon cannot demolish a workstation');
const signatures=new Set();
for(const [kind,[key]] of Object.entries(api.floorStyles)){
  damage.restore();evolved=key;
  const before=audio.length;
  for(let i=0;i<3&&!p.open;i++)hit(kind);
  assert.ok(p.open,key);
  assert.equal(audio.length,before+1);
  assert.equal(audio.at(-1),key);
  assert.equal(fixtures.filter(s=>s.open).length,1);
  const move=api.floorMotion(kind,.6,.8,3);
  const o={p:{name:'arm'},vx:1,vy:1,vz:1,turn:1,spin:1,age:.11};
  move.launch(o,.52,.22,.37,-.23);move.flight(o,.02);
  assert.ok([o.vx,o.vy,o.vz,o.spin].every(Number.isFinite));
  signatures.add(JSON.stringify(o));
}
assert.equal(signatures.size,13,'each evolution changes motion');
const snapshot=JSON.parse(JSON.stringify(damage.save()));
damage.restore();
assert.ok(!p.open);
damage.restore(snapshot);
assert.ok(p.open);
run.seconds+=89;damage.tick(1);
assert.ok(p.open,'repair clock survives resume');
hero.z=-8;run.seconds+=2;damage.tick(1);
assert.ok(p.open,'no repair under the player');
bills.push({x:hero.x,z:hero.z,radius:.26});hero.z=-6.6;
damage.rebuild();
assert.ok(p.open,'manual restore waits for enemies too');
bills.pop();damage.tick(.02);
assert.ok(!p.open);
assert.equal(draws,refresh);
assert.equal(f.hp,3);
assert.equal(Object.keys(damage.save()).length,0);
const chair=fixtures.find(s=>s.fixture.kind==='chair');
hero.x=chair.x;hero.z=chair.z+1;
evolved='coffee';damage.tick(1);
damage.contact('coffee',chair.x,chair.z,.05);
assert.ok(chair.open);
console.log('Furniture passed. Checked 13 reactions, 23 footprints, base weapons, gates, restore, save and occupancy.');
