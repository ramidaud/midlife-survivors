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
