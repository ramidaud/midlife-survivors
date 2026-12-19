// Run from dev/play-3d with node tools/check-medical-bill.cjs
const assert=require('node:assert/strict'), fs=require('node:fs');
global.window=global;
require('../BillSwarmMotion');
require('../walk');
class InstancedBufferAttribute {
  constructor(array){this.array=array;this.updateRange={};}
  setUsage(){return this;}
  setXYZW(i,...v){this.array.set(v,i*4);}
}
for(const high of [false,true]){
  const glb=fs.readFileSync(__dirname+'/../models/medical-bill'+(high?'-high':'')+'.glb');
  const length=glb.readUInt32LE(12),g=JSON.parse(glb.toString('utf8',20,20+length));
  assert.equal(glb.readUInt32LE(8),glb.length);
  assert.ok(glb.length<(high?400000:150000));
  for(const list of [g.meshes,g.meshes[0].primitives,g.images,g.materials])assert.equal(list.length,1);
  assert.ok(!g.skins&&!g.animations);
  const p=g.meshes[0].primitives[0],a=p.attributes;
  const pos=g.accessors[a.POSITION],mask=g.accessors[a._WALK];
  assert.equal(pos.count,g.accessors[a.TEXCOORD_0].count);
  assert.equal(pos.count,mask.count);
  assert.equal(mask.componentType,5126);assert.equal(mask.type,'VEC2');
  assert.ok(g.accessors[p.indices].count/3<=(high?4000:1500));
  assert.equal(pos.min[1],0);assert.ok(Math.abs(pos.max[1]-.45)<1e-6);
  const parts=new Set(),offset=28+length+g.bufferViews[mask.bufferView].byteOffset;
  for(let i=0;i<mask.count;i++){
    const part=glb.readFloatLE(offset+i*8),weight=glb.readFloatLE(offset+i*8+4);
    assert.ok(weight>=0&&weight<=1);
    if(weight===1||!part)parts.add(part);
  }
  assert.deepEqual(parts,new Set([0,1,2,3,4]));
}
const geometry={attributes:{_walk:true},setAttribute(k,v){this.attributes[k]=v;}};
const gait=createWalk({InstancedBufferAttribute},geometry,300);
const {aLeft,aRight,aArm}=geometry.attributes;
for(let i=0;i<512;i++){
  gait.pose(0,i/512);
  gait.pose(299,i/512+.5);
  const foot=i<256?aLeft:aRight;
  assert.equal(foot.array[3],0);
  assert.ok(Math.abs(foot.array[2]+gait.cycle*((i%256)/512-.25))<1e-6);
  assert.equal(aLeft.array[2],aRight.array[299*4+2]);
  assert.ok(Math.abs(aArm.array[1]+aArm.array[299*4+1])<1e-6);
}
gait.upload(300);
assert.equal(aLeft.updateRange.count,1200);
console.log('Both Medical Bill tiers, five groups, 512 planted stance samples and 300 instance slots passed.');
