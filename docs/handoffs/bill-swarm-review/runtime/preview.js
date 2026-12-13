/* Fit the actual instance transforms and the measured rest/motion envelope. */
function fitBillReviewCamera(THREE, camera, crowd, aspect) {
 const boundsMin = [-0.2055312381201004, 0, -0.04713729865022024];
 const boundsMax = [0.2055562180201048, 0.4512000463151979, 0.07148013789492955];
 const viewOffset = new THREE.Vector3(3.2, 2.1 - (crowd.count === 1 ? .21 : .14), 5.5);
 const depthAxis = viewOffset.clone().normalize();
 const rightAxis = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), depthAxis).normalize();
 const upAxis = new THREE.Vector3().crossVectors(depthAxis, rightAxis).normalize();
 const low = [Infinity, Infinity, Infinity], high = [-Infinity, -Infinity, -Infinity];
 const matrix = new THREE.Matrix4(), corner = new THREE.Vector3();
 crowd.updateMatrixWorld(true);
 for (let i = 0; i < crowd.count; i++) {
  crowd.getMatrixAt(i, matrix);
  for (let bits = 0; bits < 8; bits++) {
   corner.set((bits & 1) ? boundsMax[0] : boundsMin[0], (bits & 2) ? boundsMax[1] : boundsMin[1], (bits & 4) ? boundsMax[2] : boundsMin[2]);
   corner.applyMatrix4(matrix).applyMatrix4(crowd.matrixWorld);
   const projected = [corner.dot(rightAxis), corner.dot(upAxis), corner.dot(depthAxis)];
   for (let axis = 0; axis < 3; axis++) {
    low[axis] = Math.min(low[axis], projected[axis]);
    high[axis] = Math.max(high[axis], projected[axis]);
   }
  }
 }
 const centre = new THREE.Vector3()
  .addScaledVector(rightAxis, (low[0] + high[0]) / 2)
  .addScaledVector(upAxis, (low[1] + high[1]) / 2)
  .addScaledVector(depthAxis, (low[2] + high[2]) / 2);
 const paddingFactor = 1.08;
 const halfHeight = .5 * Math.max(high[1] - low[1], (high[0] - low[0]) / aspect) * paddingFactor;
 const halfDepth = (high[2] - low[2]) / 2;
 const distance = Math.max(viewOffset.length(), halfDepth + 1);
 camera.left = -halfHeight * aspect; camera.right = halfHeight * aspect;
 camera.top = halfHeight; camera.bottom = -halfHeight;
 camera.near = .01; camera.far = Math.max(100, distance + halfDepth + 1);
 camera.position.copy(centre).addScaledVector(depthAxis, distance);
 camera.up.set(0, 1, 0); camera.lookAt(centre);
 camera.updateProjectionMatrix(); camera.updateMatrixWorld(true);
 return {instances: crowd.count, aspect, paddingFactor, target: centre.toArray(), distance, halfHeight};
}
(async function(){'use strict';
const stage=document.querySelector('#stage'),status=document.querySelector('#status'),q=new URLSearchParams(location.search);
const loader=new THREE.GLTFLoader(),load=url=>new Promise((a,b)=>loader.load(url,a,undefined,b));
try{
const main=await load(q.get('asset')||'../model/Bill-Swarm.glb');let mesh;main.scene.traverse(x=>{if(x.isMesh)mesh=x});if(!mesh)throw Error('No mesh in exported GLB');
const geometry=mesh.geometry.clone(),count=geometry.attributes.position.count,max=300,phase=new Float32Array(max);
for(let i=0;i<max;i++)phase[i]=(i*.61803398875)%1;
geometry.setAttribute('aBillPhase',new THREE.InstancedBufferAttribute(phase,1));
geometry.computeBoundingSphere();geometry.boundingSphere.radius+=.09;
const uniforms={time:{value:0},mode:{value:1}},material=BillSwarmMotion.makeMaterial(THREE,mesh.material,uniforms),crowd=new THREE.InstancedMesh(geometry,material,max);crowd.frustumCulled=false;crowd.name='SwarmBillSingleBatch';
const scene=new THREE.Scene();scene.background=new THREE.Color(0xffffff);scene.add(crowd);scene.add(new THREE.HemisphereLight(0xffffff,0x526078,1.0));const key=new THREE.DirectionalLight(0xffffff,.9);key.position.set(-3,5,6);scene.add(key);
const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,preserveDrawingBuffer:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.outputEncoding=THREE.sRGBEncoding;renderer.toneMapping=THREE.NoToneMapping;stage.appendChild(renderer.domElement);
const camera=new THREE.OrthographicCamera(),dummy=new THREE.Object3D();let active=1,paused=false,elapsed=0,last=performance.now(),frameCount=0,lastStatus=0;
function resize(){
 const w=stage.clientWidth,h=stage.clientHeight;renderer.setSize(w,h,false);
 fitBillReviewCamera(THREE,camera,crowd,w/Math.max(1,h));
}
function setCount(n){n=Number.isFinite(n)?Math.max(1,Math.min(300,Math.floor(n))):1;active=n;crowd.count=n;const cols=Math.ceil(Math.sqrt(n*1.25)),rows=Math.ceil(n/cols);for(let i=0;i<n;i++){dummy.position.set(n===1?0:(i%cols-(cols-1)/2)*.44,0,n===1?0:(Math.floor(i/cols)-(rows-1)/2)*.44);dummy.rotation.set(0,0,0);dummy.updateMatrix();crowd.setMatrixAt(i,dummy.matrix)}crowd.instanceMatrix.needsUpdate=true;document.querySelector('#count').value=String(n);resize()}
function setMode(m){m=[0,1,2].includes(m)?m:1;uniforms.mode.value=m;document.querySelector('#motion').value=String(m)}
function renderAt(t){uniforms.time.value=t;renderer.render(scene,camera);return{calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,instances:active,mode:uniforms.mode.value,time:t}}
function frame(now){const dt=Math.min(.05,(now-last)/1000);last=now;if(!paused)elapsed+=dt;const info=renderAt(elapsed);frameCount++;if(now-lastStatus>500){status.textContent=`${active} Bill${active===1?'':'s'} · ${info.calls} draw call${info.calls===1?'':'s'} · ${info.triangles.toLocaleString()} triangles · Three.js r${THREE.REVISION}`;lastStatus=now}requestAnimationFrame(frame)}
document.querySelector('#count').onchange=e=>setCount(+e.target.value);document.querySelector('#motion').onchange=e=>setMode(+e.target.value);document.querySelector('#pause').onclick=e=>{paused=!paused;e.target.textContent=paused?'Play':'Pause'};window.addEventListener('resize',resize);
window.billReview={ready:true,setCount,setMode,renderAt,pause:()=>{paused=true},renderer,scene,camera,crowd,uniforms,geometry,asset:q.get('asset')||'../model/Bill-Swarm.glb',revision:THREE.REVISION};
setCount(+(q.get('count')||1));setMode(+(q.get('motion')||1));requestAnimationFrame(frame);
}catch(error){document.querySelector('#error').textContent=String(error.stack||error);status.textContent='Could not load the local review. Serve the package folder with a local HTTP server.';window.billReview={ready:false,error:String(error)}}
})();
