// Run with node tools/check-villains.cjs from dev/play-3d.
// The seven textured office villains stay crowd-cheap (one mesh, one material, one texture).
const assert=require('node:assert/strict'), fs=require('node:fs');
global.window=global;
require('../data');
require('../midlife');
require('../villains');
const params=s=>new URLSearchParams(s);
assert.deepEqual(villainKinds3D(params('')),VILLAINS_3D.all);
assert.deepEqual(villainKinds3D(params('villains=old')),[]);
assert.equal(villainKinds3D(params('villains=all')).length,7);
assert.deepEqual(villainKinds3D(params('villains=lateFee,nope,groupChat')),['lateFee','groupChat']);
for (const kind of VILLAINS_3D.all) {
  assert.ok(OFFICE[kind],'no gameplay data for '+kind);
  for (const [tier,tris,tex,bytes] of [['phone',1000,512,150000],['high',4000,1024,400000]]) {
    const glb=fs.readFileSync(__dirname+'/../models/villains/'+tier+'/'+kind+'.glb');
    const json=JSON.parse(glb.toString('utf8',20,20+glb.readUInt32LE(12)));
    assert.ok(glb.length<bytes,kind+' '+tier+' too big');
    assert.equal(json.meshes.length,1);
    assert.equal(json.materials.length,1);
    assert.equal(json.meshes[0].primitives.length,1);
    assert.equal(json.images.length,1);
    const p=json.meshes[0].primitives[0];
    assert.ok(json.accessors[p.indices].count/3<=tris,kind+' '+tier+' triangles');
    assert.ok(!json.skins && !json.animations && !p.targets);
    assert.ok('TEXCOORD_0' in p.attributes);
    const mask=json.accessors[p.attributes._WALK],pos=json.accessors[p.attributes.POSITION];
    assert.equal(mask.count,pos.count);
    assert.equal(mask.type,'VEC2');
    assert.equal(mask.componentType,5126);
    assert.equal(pos.min[1],0);
    assert.equal(pos.max[1],1);
    const offset=28+glb.readUInt32LE(12)+json.bufferViews[mask.bufferView].byteOffset;
    const parts=new Set();
    for(let i=0;i<mask.count;i++){
      const w=glb.readFloatLE(offset+i*8+4);
      assert.ok(w>=0 && w<=1);
      parts.add(glb.readFloatLE(offset+i*8));
    }
    const groups={calendarInvite:[0,1,2,3,4,5,6],backTwinge:[0,3,4],officeGossip:[0,1,2,3,4,5],
      threeAmThought:[0,5,6],groupChat:[0,1,2,5,6]};
    assert.deepEqual(parts,new Set(groups[kind]||[0,1,2,3,4]),kind+' '+tier);
    // A JPEG's size sits in its SOF marker.
    const view=json.bufferViews[json.images[0].bufferView], img=glb.subarray(28+glb.readUInt32LE(12)+view.byteOffset);
    let at=2,w=0;
    while (at<img.length) {const m=img[at+1]; if (m>=0xc0&&m<=0xc2) {w=img.readUInt16BE(at+7);break;} at+=2+img.readUInt16BE(at+2);}
    assert.equal(w,tex,kind+' '+tier+' texture');
  }
}
console.log('villains ok:',VILLAINS_3D.all.length,'types, on by default:',VILLAINS_3D.on.join(', '));
