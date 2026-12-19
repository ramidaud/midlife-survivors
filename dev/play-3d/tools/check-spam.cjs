// Run with node tools/check-spam.cjs from dev/play-3d.
const assert=require('node:assert/strict');
global.window=global;
require('../data');
require('../midlife');
require('../SpamSwarmMotion');
require('../DonutSwarmMotion');
function checkModel(name,high) {
  const spam=name==='spam-likely', donut=name==='late-night-donut', suffix=high?'-high':'';
  const glb=require('node:fs').readFileSync(__dirname+'/../models/'+name+suffix+'.glb');
  const json=JSON.parse(glb.toString('utf8',20,20+glb.readUInt32LE(12)));
  assert.ok(high || glb.length<150000);
  assert.equal(json.meshes.length,1);
  assert.equal(json.materials.length,1);
  assert.equal(json.meshes[0].primitives.length,1);
  const p=json.meshes[0].primitives[0];
  const triangles=json.accessors[p.indices].count/3;
  const limits={'bill-swarm':1500,'spam-likely':999,'late-night-donut':1000};
  assert.ok(triangles <= (high ? 4000 : limits[name]));
  if (donut && !high) assert.ok(triangles>=800);
  assert.ok(!p.targets && !json.skins && !json.animations);
  const pos=json.accessors[p.attributes.POSITION];
  assert.equal(pos.min[1],0);
  assert.ok(Math.abs(pos.max[1]-(spam ? .45*OFFICE.spamCall.size/OFFICE.bill.size : .45))<1e-6);
  const sewn=spam||donut;
  if(sewn){
    assert.equal(json.textures.length,1);
    assert.equal(json.images.length,1);
    assert.ok(glb.length<(high?400000:150000));
    assert.equal(json.accessors[p.attributes.TEXCOORD_0].count,pos.count);
  }else assert.ok('COLOR_0' in p.attributes && !json.textures);
  const uv=json.accessors[sewn?p.attributes._WALK:p.attributes.TEXCOORD_0], view=json.bufferViews[uv.bufferView];
  const offset=28+glb.readUInt32LE(12)+view.byteOffset+(uv.byteOffset||0);
  const parts=new Set();
  for(let i=0;i<uv.count;i++){
    const start=offset+i*(view.byteStride||8);
    parts.add(glb.readFloatLE(start));
    const weight=glb.readFloatLE(start+4);
    assert.ok(weight>=0 && weight<=1);
  }
  assert.deepEqual(parts,new Set(spam ? [0,1,2,3,4,5] : [0,1,2,3,4]));
  return [...pos.min,...pos.max];
}
for (const name of ['bill-swarm','spam-likely','late-night-donut']) {
  const phone=checkModel(name,false), high=checkModel(name,true);
  phone.forEach((value,i)=>assert.ok(Math.abs(value-high[i])<=.02,name+' bound '+i));
}
class InstancedBufferAttribute {
  constructor(array){this.array=array;this.updateRange={};}
  setUsage(){return this;}
  setXYZW(i,...values){this.array.set(values,4*i);}
}
const a={};
const motion=createSpamMotion({InstancedBufferAttribute},{setAttribute(k,v){a[k]=v.array;}},4);
const creep={phase:.1};
motion.pose(0,creep);
motion.pose(1,{...creep,ringing:true,life:OFFICE.spamCall.ringAfterMs+100});
motion.pose(2,{...creep,charge:true});
motion.pose(3,{...creep,dying:true,t:.04,popAt:.08,ringing:true});
assert.equal(a.aLean[2],0);
assert.ok(a.aLean[6]>0 && a.aPhone[7]>0);
assert.ok(a.aLean[9]>a.aLean[1]);
assert.equal(a.aLean[14],0);
assert.equal(a.aLean[15],.5);
for(const charge of [false,true]){
  motion.pose(0,{phase:.1,charge});
  const z=a.aSteps[0];
  motion.pose(0,{phase:.3,charge});
  const cycle=charge?OFFICE.phoneMotion.dashCycle:OFFICE.phoneMotion.creepCycle;
  assert.ok(Math.abs(z-a.aSteps[0]-.2*cycle)<1e-6);
  assert.equal(a.aSteps[1],0);
}
console.log('Phone and High crowd GLBs, independent poses, ring cutoff state and planted stance passed.');

const dough={};
const donut=createDonutMotion({InstancedBufferAttribute},{setAttribute(k,v){dough[k]=v.array;}},5);
const step={phase:.25,lunge:0,flash:0,popAt:.16};
donut.pose(0,step);
donut.pose(1,{...step,lunge:.16});
donut.pose(2,{...step,lunge:.36});
donut.pose(3,{...step,flash:.075});
donut.pose(4,{...step,dying:true,t:.16});
donut.upload(5);
assert.ok(dough.aRoll[1]>0 && dough.aSquash[3]>0);
assert.ok(dough.aSquash[5]<.75 && dough.aAction[4]===1);
assert.ok(dough.aSquash[11]>dough.aSquash[3]);
assert.ok(dough.aSquash[12]<1 && dough.aAction[14]!==0);
assert.ok(dough.aSquash[17]<.15 && dough.aSquash[19]===0);
console.log('Donut roll, wind-up, spring, hit and final squish passed.');
