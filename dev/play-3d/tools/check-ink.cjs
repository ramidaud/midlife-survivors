// Compare projected warning footprints with their attack dimensions.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const ink=vm.runInNewContext(fs.readFileSync(require.resolve('../floor-ink.js'),'utf8')+'\nfloorInk');
const project=(x,z)=>[32*(x+z),18*(z-x)];
function canvas(){
  return {path:[],fills:[],tips:[],angles:[],save(){},restore(){},stroke(){},closePath(){},
    beginPath(){this.path=[];},moveTo(...p){this.path.push(p);},lineTo(...p){this.path.push(p);},
    fill(rule){this.fills.push({path:this.path,rule});},
    translate(...p){this.tips.push(p);},rotate(a){this.angles.push(a);}};
}
for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
  const c=canvas(),at=(f,w)=>project(3+dx*f-dz*w,-1+dz*f+dx*w);
  ink.lane(c,project,3,-1,dx,dz,6,.35,.8);
  assert.deepEqual(c.fills[0].path,[at(0,-.35),at(6,-.35),at(6,.35),at(0,.35)]);
  const [x,y]=at(0,0),[u,v]=at(6,0);
  assert.equal(c.angles.length,1);
  assert.ok(Math.abs(c.angles[0]-Math.atan2(v-y,u-x))<1e-6);
  const still=progress=>{
    const g=canvas();ink.lane(g,project,3,-1,dx,dz,6,.35,progress,'red',false,true);
    return g.tips;
  };
  assert.deepEqual(still(.2),still(.94));
  const fired=canvas();ink.lane(fired,project,3,-1,dx,dz,6,.35,1,'red',true);
  assert.equal(fired.tips.length,0);
}
const c=canvas();
ink.circle(c,(x,z)=>[x,z],0,0,4,1.5,.5,false,false);
assert.equal(c.fills.length,1);
assert.equal(c.fills[0].rule,'evenodd');
assert.equal(c.fills[0].path.length,66);
c.fills[0].path.forEach(([x,z],i)=>assert.ok(Math.abs(Math.hypot(x,z)-(i<33?4:1.5))<1e-6));
console.log('Passed four projected charge directions, calm markers and safe centre.');
