/* Reopen the delivered bytes in the real Three.js r128 GLTFLoader. */
const fs=require('fs'), path=require('path'), crypto=require('crypto'), vm=require('vm');
const THREE=require('../runtime/vendor/three-r128.cjs');
global.THREE=THREE;
global.ProgressEvent=class ProgressEvent{constructor(type,props={}){this.type=type;Object.assign(this,props)}};
vm.runInThisContext(fs.readFileSync(path.join(__dirname,'../runtime/vendor/GLTFLoader-r128.js'),'utf8'),{filename:'GLTFLoader-r128.js'});
const input=path.resolve(process.argv[2]||path.join(__dirname,'../model/Bill-Swarm.glb'));
const output=path.resolve(process.argv[3]||path.join(__dirname,'Bill-Swarm-r128-report.json'));
const bytes=fs.readFileSync(input);
if(bytes.readUInt32LE(0)!==0x46546c67)throw Error('Not GLB');
const json=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)).toString('utf8').trim());
const buffer=bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength);
new THREE.GLTFLoader().parse(buffer,'',gltf=>{
 const meshes=[];gltf.scene.traverse(o=>{if(o.isMesh)meshes.push(o)});
 const mats=new Set(meshes.flatMap(m=>Array.isArray(m.material)?m.material:[m.material]));
 const box=new THREE.Box3().setFromObject(gltf.scene),size=box.getSize(new THREE.Vector3());
 const stats={threeRevision:THREE.REVISION,loader:'unmodified three@0.128.0 examples/js/loaders/GLTFLoader.js',asset:input,
  sha256:crypto.createHash('sha256').update(bytes).digest('hex'),fileSizeBytes:bytes.length,
  raw:{meshes:json.meshes?.length||0,primitives:(json.meshes||[]).reduce((a,m)=>a+m.primitives.length,0),materials:json.materials?.length||0,
   skins:json.skins?.length||0,nodesWithSkin:(json.nodes||[]).filter(n=>n.skin!==undefined).length,
   morphTargets:(json.meshes||[]).reduce((s,m)=>s+m.primitives.reduce((a,p)=>a+(p.targets?.length||0),0),0),animations:json.animations?.length||0,textures:json.textures?.length||0},
  loaded:{meshes:meshes.length,materials:mats.size,skinnedMeshes:meshes.filter(m=>m.isSkinnedMesh).length,animations:gltf.animations.length,
   morphTargets:meshes.reduce((a,m)=>a+(m.morphTargetInfluences?.length||0),0),vertices:meshes.reduce((a,m)=>a+m.geometry.attributes.position.count,0),triangles:meshes.reduce((a,m)=>a+(m.geometry.index?.count||m.geometry.attributes.position.count)/3,0),
   bounds:{minimum:box.min.toArray(),maximum:box.max.toArray(),size:size.toArray()}},
  parts:{},assertions:{},status:'not approved yet',devicePerformanceMeasured:false};
 const m=meshes[0],pos=m?.geometry.attributes.position,uv=m?.geometry.attributes.uv;
 if(uv)for(let i=0;i<uv.count;i++){
  const id=Math.round(uv.getX(i)),w=uv.getY(i);
  if(!stats.parts[id])stats.parts[id]={vertices:0,weightMin:1e9,weightMax:-1e9,boundsMin:[1e9,1e9,1e9],boundsMax:[-1e9,-1e9,-1e9]};
  const r=stats.parts[id];r.vertices++;r.weightMin=Math.min(r.weightMin,w);r.weightMax=Math.max(r.weightMax,w);
  for(let j=0;j<3;j++){const x=pos.array[i*3+j];r.boundsMin[j]=Math.min(r.boundsMin[j],x);r.boundsMax[j]=Math.max(r.boundsMax[j],x)}
 }
 stats.assertions={revision128:THREE.REVISION==='128',oneMesh:stats.raw.meshes===1&&stats.loaded.meshes===1,
  onePrimitive:stats.raw.primitives===1,oneMaterial:stats.raw.materials===1&&stats.loaded.materials===1,
  noSkin:stats.raw.skins===0&&stats.raw.nodesWithSkin===0&&stats.loaded.skinnedMeshes===0,
  noMorph:stats.raw.morphTargets===0&&stats.loaded.morphTargets===0,noAnimation:stats.raw.animations===0&&stats.loaded.animations===0,
  under150KB:bytes.length<150000,under1500Triangles:stats.loaded.triangles<=1500,
  height045:Math.abs(size.y-.45)<.00001,groundOrigin:Math.abs(box.min.y)<.00001,
  vertexColours:!!m.geometry.attributes.color,uvPartMask:!!uv&&Object.keys(stats.parts).length===5&&Object.values(stats.parts).every(p=>p.weightMin>=-1e-6&&p.weightMax<=1+1e-6)};
 stats.passed=Object.values(stats.assertions).every(Boolean);
 fs.writeFileSync(output,JSON.stringify(stats,null,2)+'\n');
 console.log(JSON.stringify(stats,null,2));if(!stats.passed)process.exitCode=1;
},error=>{console.error(error);process.exitCode=1});
