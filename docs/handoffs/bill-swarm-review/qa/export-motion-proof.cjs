/* CPU evaluation of the same deformation equations shipped in the shader. */
const fs=require('fs'),path=require('path'),vm=require('vm'),crypto=require('crypto');
const THREE=require('../runtime/vendor/three-r128.cjs'),motion=require('../runtime/bill-swarm-motion.js');global.THREE=THREE;
vm.runInThisContext(fs.readFileSync(path.join(__dirname,'../runtime/vendor/GLTFLoader-r128.js'),'utf8'));
const input=path.resolve(process.argv[2]||path.join(__dirname,'../model/Bill-Swarm.glb')),out=path.join(__dirname,'motion-proof');fs.mkdirSync(out,{recursive:true});
const raw=fs.readFileSync(input);new THREE.GLTFLoader().parse(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength),'',g=>{
 let mesh;g.scene.traverse(o=>{if(o.isMesh)mesh=o});const pos=mesh.geometry.attributes.position,uv=mesh.geometry.attributes.uv,norm=mesh.geometry.attributes.normal,n=pos.count;
 const fps=25,clips=[{name:'Walk',mode:1,duration:.96,cycles:3},{name:'Stomp',mode:2,duration:1.20,cycles:3}],frames=[];
 for(const clip of clips){clip.startFrame=frames.length;clip.frameCount=Math.round(clip.duration*clip.cycles*fps);for(let f=0;f<clip.frameCount;f++)frames.push({clip:clip.name,mode:clip.mode,time:f/fps});}
 const points=new Float32Array(frames.length*n*3),normals=new Float32Array(points.length);let offset=0;
 for(const frame of frames)for(let v=0;v<n;v++){
  const mask=[uv.getX(v),uv.getY(v)],p=motion.evaluateVertex([pos.getX(v),pos.getY(v),pos.getZ(v)],mask,frame.time,frame.mode),q=motion.evaluateVertex([norm.getX(v),norm.getY(v),norm.getZ(v)],mask,frame.time,frame.mode,0,true);const len=Math.hypot(...q)||1;
  for(let k=0;k<3;k++){points[offset]=p[k];normals[offset]=q[k]/len;offset++;}
 }
 const checks={sampleCountPerCycle:241,walk:{minY:1e9,maxFootPlantError:0},stomp:{minY:1e9,maxFootPlantError:0},boundsMin:[1e9,1e9,1e9],boundsMax:[-1e9,-1e9,-1e9]};
 for(const [name,mode]of[['walk',1],['stomp',2]]){const s=motion.settings[name];for(let f=0;f<=240;f++){const t=s.duration*f/240;for(let v=0;v<n;v++){const mask=[uv.getX(v),uv.getY(v)],p=motion.evaluateVertex([pos.getX(v),pos.getY(v),pos.getZ(v)],mask,t,mode);checks[name].minY=Math.min(checks[name].minY,p[1]);for(let k=0;k<3;k++){checks.boundsMin[k]=Math.min(checks.boundsMin[k],p[k]);checks.boundsMax[k]=Math.max(checks.boundsMax[k],p[k]);}if(pos.getY(v)===0&&mask[1]===1&&(mask[0]===1||mask[0]===2)){const foot=motion.foot(t/s.duration+(mask[0]===2?.5:0),mode);if(foot[1]===0)checks[name].maxFootPlantError=Math.max(checks[name].maxFootPlantError,Math.abs(p[1]));}}}}
 const meta={kind:'CPU-equivalent evaluation of shipped vertex-shader equations, rendered from the actual exported GLB; not a GPU runtime capture',asset:input,assetSHA256:crypto.createHash('sha256').update(raw).digest('hex'),vertexCount:n,frameCount:frames.length,fps,seconds:frames.length/fps,storage:'little-endian float32; frame, vertex, xyz; glTF +Y up; convert to Blender (x,-z,y)',clips,frames,checks,source:'../runtime/bill-swarm-motion.js',positionsFile:'positions.f32',normalsFile:'normals.f32',restPositionsFile:'rest-positions.f32',status:'not approved yet',gpuDrawCallsMeasured:false,iPhonePerformanceMeasured:false};
 fs.writeFileSync(path.join(out,'positions.f32'),Buffer.from(points.buffer));fs.writeFileSync(path.join(out,'normals.f32'),Buffer.from(normals.buffer));fs.writeFileSync(path.join(out,'rest-positions.f32'),Buffer.from(pos.array.buffer,pos.array.byteOffset,pos.array.byteLength));fs.writeFileSync(path.join(out,'motion-proof.json'),JSON.stringify(meta,null,2)+'\n');
 console.log(JSON.stringify({vertexCount:n,frameCount:frames.length,fps,seconds:frames.length/fps,checks,output:out},null,2));
 if(checks.walk.minY<-.00001||checks.stomp.minY<-.00001||checks.walk.maxFootPlantError>.00001||checks.stomp.maxFootPlantError>.00001)process.exitCode=1;
},e=>{console.error(e);process.exitCode=1});
