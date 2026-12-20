// Verify the loose pieces against the shipped atlases on both quality tiers.
// A Workshop rebuild can move a cup inside a merged mesh without changing its name.
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const scope={window:{}};
vm.runInNewContext(fs.readFileSync(__dirname+'/../office.js','utf8'),scope);
class BufferAttribute {
  constructor(array,itemSize){Object.assign(this,{array,itemSize,count:array.length/itemSize});}
  getX(i){return this.array[i*this.itemSize];}
  getY(i){return this.array[i*this.itemSize+1];}
  getZ(i){return this.array[i*this.itemSize+2];}
}
class BufferGeometry {
  constructor(){this.attributes={};}
  setAttribute(key,value){this.attributes[key]=value;}
  translate(...xyz){
    const a=this.attributes.position.array;
    for(let i=0;i<a.length;i++)a[i]+=xyz[i%3];
  }
}
const T={BufferGeometry,BufferAttribute};
assert.equal(scope.officeLooseKit(T,new Map()),null);
for(const tier of ['high','phone']){
  const file=fs.readFileSync(__dirname+'/../models/office-kit-1-'+tier+'.glb');
  const len=file.readUInt32LE(12),g=JSON.parse(file.toString('utf8',20,20+len));
  function read(id){
    const a=g.accessors[id],view=g.bufferViews[a.bufferView];
    const Type={5123:Uint16Array,5125:Uint32Array,5126:Float32Array}[a.componentType];
    const n={SCALAR:1,VEC2:2,VEC3:3}[a.type];
    return new BufferAttribute(new Type(file.buffer,file.byteOffset+28+len+(view.byteOffset||0)+(a.byteOffset||0),n*a.count),n);
  }
  const nodes=new Map(),map={};
  for(const node of g.nodes){
    if(!['chair','kitchen_counter','top_paperwork'].includes(node.name))continue;
    const p=g.meshes[node.mesh].primitives[0],a=p.attributes;
    nodes.set(node.name,{material:{map},geometry:{index:read(p.indices),
      attributes:{position:read(a.POSITION),normal:read(a.NORMAL),uv:read(a.TEXCOORD_0)}}});
  }
  const kit=scope.officeLooseKit(T,nodes);
  assert.equal(kit.map,map);
  for(const [key,part] of Object.entries(kit.parts)){
    const {position,normal,uv}=part.attributes;
    assert.equal(normal.count,position.count);
    assert.equal(uv.count,position.count);
    assert.ok(uv.array.every(Number.isFinite));
    const dims=[0,1,2].map(axis=>{
      const a=position.array.filter((_,i)=>i%3===axis);
      return +(Math.max(...a)-Math.min(...a)).toFixed(3);
    });
    const target=key==='chair'?[.536,1.044,.506]:key==='form'?[.235,.02,.29]:[.145,.132,.116];
    assert.ok(dims.every((d,i)=>Math.abs(d-target[i])<.004),tier+' '+key+' silhouette');
    const triangles=key==='chair'?[732,324]:key==='form'?[72,72]:[276,116];
    assert.equal(position.count/3,triangles[+(tier==='phone')],tier+' '+key+' triangle count');
    console.log(tier,key,position.count/3,dims);
  }
}

// The rigid batch copies attributes directly and uses node names to select
// hinges, sockets and landing sounds. Catch incompatible Workshop re-exports.
const models={
  chair:'arm-pad bolt broken-star loose-caster spare-wheel tilted-seat',
  mug:'chip-0 chip-1 chip-2 front-lip mug rim spill',
  desk:'broken-rail left-slab loose-form pedestal pulled-drawer right-slab splinter-0 splinter-1 splinter-2 splinter-3 splinter-4',
  monitor:'face logic-board plastic-0 plastic-1 plastic-2 plastic-3 plug vent-shell'
};
models['mug-cream']=models.mug;
for(const tier of ['phone','high'])for(const [key,names] of Object.entries(models)){
  const tag='wreck-'+key+'-'+tier;
  const file=fs.readFileSync(__dirname+'/../models/'+tag+'.glb');
  const len=file.readUInt32LE(12),g=JSON.parse(file.toString('utf8',20,20+len));
  assert.equal(file.readUInt32LE(8),file.length);
  assert.equal(g.materials.length,1);
  assert.equal(g.images.length,1);
  assert.ok(Number.isInteger(g.images[0].bufferView));
  const nodes=g.scenes[g.scene].nodes.map(i=>g.nodes[i]);
  assert.deepEqual(nodes.map(p=>p.name).sort(),names.split(' ').sort(),tag);
  let triangles=0;
  for(const node of nodes){
    assert.ok(node.translation?.length===3&&node.translation.every(Number.isFinite));
    assert.ok(!node.scale&&!node.rotation&&!node.matrix&&!node.children);
    const primitives=g.meshes[node.mesh].primitives;
    assert.equal(primitives.length,1);
    const {indices,attributes:a,material}=primitives[0],pos=g.accessors[a.POSITION];
    assert.equal(material,0);
    for(const k of ['POSITION','NORMAL','TEXCOORD_0']){
      const attr=g.accessors[a[k]];
      assert.equal(attr.componentType,5126);
      assert.equal(attr.count,pos.count);
      assert.ok(!g.bufferViews[attr.bufferView].byteStride);
    }
    assert.ok(pos.min.every((v,i)=>Math.abs(v+pos.max[i])<.0001),node.name+' pivot');
    assert.equal(g.accessors[indices].count%3,0);
    triangles+=g.accessors[indices].count/3;
  }
  assert.ok(triangles>0&&triangles<(tier==='phone'?2000:28403),tag);
  console.log(tag,nodes.length,'parts',triangles,'triangles');
}
