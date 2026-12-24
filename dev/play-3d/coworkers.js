// Office cast. Each scene uses its own Blender timeline at twelve poses per second.
(()=>{
'use strict';
if(!window.DecompressionStream || new URLSearchParams(location.search).get('coworkers')==='0')return;
const stations=[
 {name:'Inez',invite:[.72,-.63,.719,-.14],tempo:1.15,x:20.4,z:-5.68,size:2.02,spawn:[20.21,-3.9]},
 {name:'Walt',invite:[.95,-.49,.76,.24],tempo:.94,x:40.30,z:27.04,size:1.92,spawn:[40.45,28.49]},
 {name:'Dee',invite:[.03,-1.08,.781,-.22],tempo:1.12,x:-28.4,z:2.85,size:1.91,spawn:[-28.32,4.52]}
];
// Dee has sent the same striped invitation to payroll and the conference room.
// Folded paper and a little gold seal, batched with each station's fixed props.
function invitations(T,station,list){
 const [x,y,z,angle]=station.invite;
 for(let i=station.name==='Dee'?2:0;i>=0;i--){
  const tr=new T.Matrix4().makeRotationZ(angle+i*.19).setPosition(x-i*.038,y+i*.014,z+i*.004);
  tr.premultiply(new T.Matrix4().makeScale(1/station.size,1/station.size,1/station.size));
  function paper(rgb,h,points){
   const v=[],n=[],idx=[],uv=[];
   for(let k=0;k<points.length;k+=2){
    v.push(points[k],points[k+1],h);n.push(0,0,1);uv.push(0,0);
    if(k>=4)idx.push(0,k/2-1,k/2);
   }
   list.push({v:new Float32Array(v),n,idx,uv,rgb,tr:tr.elements});
  }
  paper([.14,.32,.24],0,[-.126,-.081,.126,-.081,.126,.081,-.126,.081]);
  paper([.96,.76,.48],.001,[-.117,-.073,.117,-.073,.117,.073,-.117,.073]);
  paper([.65,.10,.05],.002,[-.124,.08,.124,.08,0,-.028]);
  paper([.98,.53,.09],.003,[-.028,-.016,0,-.045,.028,-.016,0,.013]);
 }
}
function installCast(scene,room){
 const T=THREE, loader=new T.TextureLoader(), clock={time:0};
 async function load(station){
  const url='cast/'+station.name;
  async function fetchOK(path){const r=await fetch(path);if(!r.ok)throw Error(path);return r}
  const [{frames,parts},buffer]=await Promise.all([
   fetchOK(url+'.json').then(r=>r.json()),
   fetchOK(url+'.bin').then(r=>new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())
  ]);
  const maps=new Map();
  // Wait for all textures before cleaning up a partial network failure.
  const results=await Promise.allSettled([...new Set(parts.map(p=>p.tex).filter(Boolean))].map(async tex=>{
   maps.set(tex,await loader.loadAsync(url+tex+'.jpg'));
  }));
  const failure=results.find(r=>r.status==='rejected');
  if(failure){
    for(const map of maps.values())map.dispose();
    throw failure.reason;
  }
  const root=new T.Group();root.visible=false;root.name=station.name;root.rotation.x=-Math.PI/2;
  root.position.set(station.x,0,station.z);root.scale.setScalar(station.size);
  const jobs=[],flags=[],batches=new Map();
  for(const p of parts){
   for(const k of ['v','n','uv','idx','tr','weights','cache','morph'])if(p[k]){
    const A=k==='idx'?Uint32Array:k==='cache'?Int16Array:Float32Array;
    p[k]=new A(buffer,...p[k]);
   }
   // Each signed 16-bit body pose after the first stores the change from the preceding pose.
   if(p.cache){
    const stride=p.cache.length/frames;
    for(let i=stride;i<p.cache.length;i++)p.cache[i]+=p.cache[i-stride];
   }
   const key=p.kind+p.tex+(p.tr.length>16?'moving':'fixed');
   if(!batches.has(key))batches.set(key,[]);
   batches.get(key).push(p);
  }
  invitations(T,station,batches.get('propfixed'));
  for(const [key,list] of batches){
   const count=list.reduce((s,p)=>s+p.v.length,0),g=new T.BufferGeometry();
   const pos=new Float32Array(count),normal=new Float32Array(count),posB=new Float32Array(count),normalB=new Float32Array(count),rgb=new Float32Array(count),uv=new Float32Array(count/3*2);
   const indices=[],updates=[];
   let off=0;
   for(const p of list){
    const base=off,m=new T.Matrix4(),nm=new T.Matrix3();
    const src=p.v.slice(),v=new T.BufferAttribute(posB.subarray(base,base+src.length),3);
    const n=new T.BufferAttribute(normalB.subarray(base,base+src.length),3);
    for(const i of p.idx)indices.push(i+off/3);
    for(let i=0;i<src.length;i+=3)rgb.set(p.rgb,base+i);
    uv.set(p.uv,base/3*2);
    function write(f){
     m.fromArray(p.tr,p.tr.length>16?16*f:0);nm.getNormalMatrix(m);
     if(p.cache){
      for(let i=0,j=f*src.length;i<src.length;i++)src[i]=p.cache[j+i]/16384;
     }else if(p.morph){
      src.set(p.v);
      for(let j=0;j<p.weights.length/frames;j++){
       const w=p.weights[f*p.weights.length/frames+j];if(!w)continue;
       for(let i=0,k=j*src.length;i<src.length;i++)src[i]+=w*p.morph[k+i];
      }
     }
     v.array.set(src);v.applyMatrix4(m);n.array.set(p.n);n.applyNormalMatrix(nm);
    }
    write(0);if(p.cache||p.morph||p.tr.length>16)updates.push(write);
    off+=src.length;
   }
   pos.set(posB);normal.set(normalB); // the first pose goes straight to the screen; later poses are built in the B arrays
   g.setIndex(indices);
   for(const [k,a] of Object.entries({position:pos,normal,color:rgb,uv}))g.setAttribute(k,new T.BufferAttribute(a,k==='uv'?2:3));
   const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.85,side:T.DoubleSide});
   if(station.name==='Dee'&&key==='propmoving')mat.emissive.setScalar(.16);
   if(list[0].tex){
    mat.map=maps.get(list[0].tex);
    mat.emissiveMap=mat.map;mat.emissive.setScalar(list[0].tex==="desk" ? .58 : .23);mat.map.encoding=T.sRGBEncoding;mat.map.wrapS=mat.map.wrapT=T.RepeatWrapping;
   }
   const mesh=new T.Mesh(g,mat);mesh.name=key;mesh.castShadow=true;mesh.receiveShadow=true;mesh.frustumCulled=false;
   root.add(mesh);
   if(updates.length){
    // Dec 24: one pose step used to rebuild every vertex and normal in a single frame, twelve times a
    // second: about 3 ms on a laptop and 13 ms on a phone. Now the next pose is built in spare arrays
    // (posB, normalB) in small pieces, one or two per frame, and copied onto the screen when it is due.
    for(const update of updates)jobs.push(f=>update(f));
    if(list[0].cache){
     // The same normals three.js computes (area-weighted face normals, then normalized), in slices.
     const ix=g.index.array,tris=ix.length/3,verts=count/3,TRI=6000,VERT=16000;
     jobs.push(()=>normalB.fill(0));
     for(let a=0;a<tris;a+=TRI)jobs.push(()=>{
      for(let t=a,end=Math.min(tris,a+TRI);t<end;t++){
       const A=ix[3*t]*3,B=ix[3*t+1]*3,C=ix[3*t+2]*3;
       const cbx=posB[C]-posB[B],cby=posB[C+1]-posB[B+1],cbz=posB[C+2]-posB[B+2];
       const abx=posB[A]-posB[B],aby=posB[A+1]-posB[B+1],abz=posB[A+2]-posB[B+2];
       const x=cby*abz-cbz*aby,y=cbz*abx-cbx*abz,z=cbx*aby-cby*abx;
       normalB[A]+=x;normalB[A+1]+=y;normalB[A+2]+=z;normalB[B]+=x;normalB[B+1]+=y;normalB[B+2]+=z;normalB[C]+=x;normalB[C+1]+=y;normalB[C+2]+=z;
      }
     });
     for(let a=0;a<verts;a+=VERT)jobs.push(()=>{
      for(let i=a,end=Math.min(verts,a+VERT);i<end;i++){
       const k=i*3,l=Math.hypot(normalB[k],normalB[k+1],normalB[k+2])||1;
       normalB[k]/=l;normalB[k+1]/=l;normalB[k+2]/=l;
      }
     });
    }
    flags.push(()=>{pos.set(posB);normal.set(normalB);g.attributes.position.needsUpdate=g.attributes.normal.needsUpdate=true;});
   }
  }
  scene.add(root);let last=-1,ready=-1,building=-1,piece=0;
  function show(f){for(const flag of flags)flag();last=f;ready=building=-1;piece=0;root.userData.pose=f+1;}
  function tick(frame,hero){
   root.visible=Math.hypot(hero.x-station.x,hero.z-station.z)<16;
   if(!root.visible)return;
   const f=frame%frames;
   // Show the next pose as soon as it is built. If the phone hasn't finished it, keep the current pose a
   // little longer instead of building it all in one frame (that was the hitch).
   if(ready>=0&&f!==last){show(ready);}
   else if(last<0){show(0);} // the first pose is already in the geometry
   if(ready>=0)return;
   const next=(f+1)%frames;
   if(building!==next){building=next;piece=0;}
   // About 2 ms of work per frame, plus whatever the last piece needs (one piece is always allowed).
   const t0=performance.now();
   do jobs[piece++](next); while(piece<jobs.length&&performance.now()-t0<2);
   if(piece>=jobs.length)ready=next;
  }
  tick.dispose=()=>{
   scene.remove(root);
   for(const part of root.children){part.geometry.dispose();part.material.dispose();}
   for(const map of maps.values())map.dispose();
   jobs.length=0;
  };
  return tick;
 }
 // Never block the title or simulation on a background asset. Retry transient failures.
 const actors=stations.map(station=>({station,next:0,pose:0,pace:1}));
 function releaseActor(actor){
  actor.tick.dispose();
  actor.tick=null;actor.away=0;actor.next=clock.time;
 }
 // Dispose the old renderer's handles while that context is lost.
 // A restored renderer must never be asked to delete the old buffers.
 room?.renderer?.domElement.addEventListener('webglcontextlost',()=>{
  for(const actor of actors)if(actor.tick)releaseActor(actor);
 });
 return (dt,hero)=>{
  clock.time+=dt;
  for(const actor of actors){
   const s=actor.station,distance=Math.hypot(hero.x-s.x,hero.z-s.z);
   // A distant actor retains its full pose cache. Release that cache and
   // its private meshes on phones, with a grace period for backtracking.
   if(actor.tick&&room?.phone&&distance>19){
    actor.tick(Math.floor(actor.pose),hero);
    actor.away=(actor.away||0)+dt;
    if(actor.away>6)releaseActor(actor);
    continue;
   }
   actor.away=0;
   if(actor.tick){
    // Keep each baked pose intact. Typing and wrapping speed up as you pass.
    // Walt sleeps through it, at a slightly slower pace.
    const near=Math.max(0,1-distance/4);
    actor.pace+=(1+(s.tempo-1)*near-actor.pace)*Math.min(1,dt*3);
    actor.pose+=dt*12*actor.pace;
    actor.tick(Math.floor(actor.pose),hero);
   }
   else if(clock.time>=actor.next && distance<(room?.phone?10:16)){
    actor.next=Infinity;
    load(s).then(tick=>{actor.tick=tick;actor.retries=0;}).catch(error=>{
     console.warn('Coworker unavailable',s.name,error);
     actor.retries=(actor.retries||0)+1;
     actor.next=clock.time+Math.min(30,2**actor.retries);
    });
   }
  }
 };
}
window.officeCast={install:installCast,find:name=>stations.find(s=>s.name===name)};
})();
