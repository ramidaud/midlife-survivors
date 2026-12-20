// Run with node tools/check-reactions.cjs. Match r128's raw normalized getters.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const env={window:{}};
vm.runInNewContext(fs.readFileSync(__dirname+'/../react-grown.js','utf8'),env);
class Attribute{
  constructor(array,size,normalized=false){
    this.array=array;this.size=size;this.count=array.length/size;this.normalized=normalized;
  }
  getX(i){return this.array[i*this.size];}
  getY(i){return this.array[i*this.size+1];}
  getZ(i){return this.array[i*this.size+2];}
}
class Geometry{
  constructor(){this.attributes={};}
  setAttribute(name,attr){this.attributes[name]=attr;}
}
class Box3{
  setFromBufferAttribute(){return {min:{x:-1,y:0},max:{x:1,y:2}};}
}
const T={Box3,InstancedBufferGeometry:Geometry,Float32BufferAttribute:Attribute};
for(const packed of [false,true]){
  const geo=new Geometry();
  geo.index=new Attribute([0,1,2,2,3,0],1);
  geo.setAttribute('position',new Attribute([-1,0,0,1,0,0,1,2,0,-1,2,0],3));
  geo.setAttribute('normal',new Attribute([0,0,1,0,0,1,0,0,1,0,0,1],3));
  const uv=[0,0,1,0,1,1,0,1];
  geo.setAttribute('uv',new Attribute(packed?Uint16Array.from(uv,n=>n*65535):uv,2,packed));
  const {panel,position:p,uv:st}=env.fractureSurface(T,geo,.5).attributes;
  const parts=new Set();
  let area=0;
  for(let i=0;i<p.count;i++){
    assert.ok(Math.abs(st.getX(i)-p.getX(i)-.5)<1e-6);
    assert.ok(Math.abs(st.getY(i)-p.getY(i))<1e-6);
    assert.equal(panel.getZ(i),panel.getZ(i-i%3));
    parts.add(panel.getZ(i));
    if(i%3)continue;
    const cross=(p.getX(i+1)-p.getX(i))*(p.getY(i+2)-p.getY(i))-
                (p.getY(i+1)-p.getY(i))*(p.getX(i+2)-p.getX(i));
    assert.ok(cross>=-1e-8);
    area+=cross/2;
  }
  assert.equal(parts.size,9);
  assert.ok(Math.abs(area-1)<1e-6,'no lost or overlapping surface');
}
let profile;
env.makeBreaks=(room,prefs,style)=>{profile=style;return {};};
env.THREE={Color:class{},Matrix4:class{},Vector3:class{}};
const r=env.window.createGrownReactions({col:v=>v},{});
const list=['coffee','dadJoke','wordNo','remote','spreadsheet','podcast','casserole',
  'phones','chair','replyAll','ooo','sticky','thermo'];
const poses=new Set(),finishes=new Set();
for(const key of list){
  const s=profile(key);
  assert.ok(s[0]>0,key);
  poses.add(s.slice(2,5).join(','));
  finishes.add(s.slice(5).join(','));
}
assert.equal(poses.size,13);
assert.equal(finishes.size,13);
for(const [a,b] of Object.entries({dadJoke:'joke',wordNo:'no',spreadsheet:'cell',podcast:'pod'})){
  assert.equal(profile(a),profile(b));
}
const target={};
r.reset(target);r.hit(target,3,4,'coffee');
assert.equal(target.hitX,.6);assert.equal(target.hitZ,.8);
target.finisher='coffee';r.reset(target);
assert.equal(target.finisher,null);assert.equal(target.wear,0);assert.equal(target.soaked,-Infinity);
console.log('Nine UV-continuous pieces, 13 distinct poses and finishes, preview aliases and enemy reuse passed.');
