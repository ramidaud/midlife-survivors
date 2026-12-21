// Check the exported runtime assets, including the shader byte layout.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
function read(name){
  const buf=fs.readFileSync(path.join(__dirname,'../models/department',name+'.glb'));
  assert.equal(buf.readUInt32LE(0),0x46546c67);
  assert.equal(buf.readUInt32LE(8),buf.length);
  const end=20+buf.readUInt32LE(12);
  const g=JSON.parse(buf.toString('utf8',20,end));
  assert.ok(g.images[0].bufferView!=null);
  const view=id=>{
    const a=g.accessors[id],v=g.bufferViews[a.bufferView];
    const pos=end+8+(v.byteOffset||0)+(a.byteOffset||0);
    return buf.subarray(pos,pos+v.byteLength);
  };
  return {g,view};
}
for(const name of ['firewall','mediator','controller','chair','audit','collect']){
  for(const tier of ['high','phone']){
    const {g,view}=read(name+'-'+tier),p=g.meshes[0].primitives[0];
    assert.equal(g.skins[0].joints.length,8);
    assert.equal(g.animations.length,3);
    assert.ok(g.accessors[p.indices].count/3<=(tier==='phone'?10500:34000));
    const {JOINTS_0:j,WEIGHTS_0:w}=p.attributes;
    assert.ok(g.accessors[w].normalized);
    const weights=view(w),joints=view(j),active=new Set();
    for(let k=0;k<weights.length;k+=4){
      assert.ok(joints[k]<8);
      assert.equal(joints[k+1],0);
      assert.equal(weights[k]+weights[k+1],255);
      if(weights[k])active.add(joints[k]);
      if(weights[k+1])active.add(joints[k+1]);
    }
    assert.equal(active.size,8);
  }
}
const {g}=read('hardware');
assert.equal(g.scenes[0].nodes.length,16);
for(const i of g.scenes[0].nodes){
  const n=g.nodes[i];
  const count=n.children.reduce((sum,j)=>{
    const p=g.meshes[g.nodes[j].mesh].primitives[0];
    return sum+g.accessors[p.indices].count/3;
  },0);
  assert.ok(count>0&&count<2000,n.name+' triangle budget');
}
for(const name of ['pedal_Treadle','shred_Roller','shred_Feed','valve_Wheel','fan_Rotor','bomb_Spark']){
  const i=g.nodes.findIndex(n=>n.name===name);
  assert.ok(g.animations.some(a=>a.channels.some(c=>c.target.node===i)),name);
}
console.log('Both tiers, 12 skins, 16 props and 6 mechanical tracks passed.');
