// One actor. The rig stays outside the enemy pool until the scheduled encounter.
function planningRoom({room,hero,load,params}){
 const T=THREE,x=6.8,z=-25.10,stage=new T.Group(),tmp=new T.Quaternion();
 stage.name='Planning cart';stage.position.set(x,0,z);room.scene.add(stage);
 const smooth=(x,a,b)=>{let u=Math.max(0,Math.min(1,(x-a)/(b-a)));return u*u*(3-2*u)};
 let data,request,actor,piece,age=0,exit=-1,last=-1,done=false;
 function prop(key){
  const {pts,indices}=data[key],g=new T.BufferGeometry(),a=new T.InterleavedBuffer(new Float32Array(pts),9);
  ['position','normal','color'].forEach((k,i)=>g.setAttribute(k,new T.InterleavedBufferAttribute(a,3,i*3)));
  g.setIndex(indices);
  const mesh=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.8}));
  mesh.name=key;mesh.castShadow=true;mesh.receiveShadow=true;return mesh;
 }
 function prepare(r){
  if(r.plan)return;
  r.root.rotation.y=0;
  const bones={},root=r.root;
  root.updateMatrixWorld(true);
  root.traverse(o=>{
   if(!o.isBone)return;
   const key=o.name.replace(/^mixamorig_?/,'');
   const parent=o.parent.getWorldQuaternion(new T.Quaternion());
   bones[key]={o,base:o.quaternion.clone(),parent,inv:parent.clone().invert()};
  });
  r.plan=bones;
 }
 function pose(r,f,w){
  const a=data.poses[f];
  for(const [k,entry] of Object.entries(r.plan)){
   const {o,parent,base,inv}=entry,q=a.q[k];
   o.quaternion.copy(base);
   if(q){
    tmp.fromArray(q).normalize().premultiply(inv).multiply(parent).multiply(base);
    o.quaternion.slerp(tmp,w);
   }
  }
  for(const m of r.meshes){
   const keys=m.morphTargetDictionary;
   if(keys)for(const k in a.face)if(keys[k]!=null)m.morphTargetInfluences[keys[k]]=a.face[k]*w;
  }
  piece.position.set(a.x,a.h,.451);
 }
 function clear(){
  if(actor){actor.mixer.stopAllAction();actor.current=null;pose(actor,0,0);actor.root.visible=false;actor=null;}
  last=-1;exit=-1;
 }
 function reset(){clear();done=false;age=0;}
 function tick(dt,due,absent){
  const distance=Math.hypot(hero.x-x,hero.z-z);
  stage.visible=distance<16;
  if(!stage.visible){if(actor)clear();return true;}
  if(!request)request=fetch('models/reorg-stage.json?v=441').then(r=>r.json()).then(d=>{
   data=d;piece=prop('piece');piece.position.set(-.282,.782,.451);stage.add(prop('cart'),piece);
  }).catch(e=>{console.warn('Planning room unavailable',e);setTimeout(()=>{request=null;},10000);});
  if(absent||done){if(actor)clear();return true;}
  const r=load('theReorg');
  if(!r||!data)return true;
  if(actor!==r){
   clear();prepare(r);actor=r;r.mixer.stopAllAction();r.current=null;
   stage.scale.copy(r.root.scale);r.root.visible=true;r.root.position.set(x,0,z);r.root.rotation.y=0;
  }
  if(due&&exit<0){
   exit=0;
   r.current=r.actions.Walking;
   r.current.reset().play();
  }
  age+=dt;
  if(exit>=0){
   exit+=dt;
   const u=smooth(exit,0,.48),v=smooth(exit,.34,1.22);
   const f=Math.max(0,last);
   // The mixer crossfades the last planted pose into a full stride.
   r.current.setEffectiveWeight(u);
   r.mixer.update(dt);
   for(const m of r.meshes)if(m.morphTargetInfluences)m.morphTargetInfluences.fill(0);
   piece.position.set(data.poses[f].x,data.poses[f].h,.451);
   piece.position.y+=u*(.782-piece.position.y);
   r.root.position.x=x+1.3*Math.sin(v*Math.PI*.5);
   r.root.position.y=0;
   r.root.position.z=z+.84*v*v*v;
   r.root.rotation.y=1.53*smooth(v,0,.28)-2.47*smooth(v,.6,1);
   return exit>=1.22;
  }
  const f=Math.floor(age*12)%data.poses.length;
  if(f!==last){pose(r,f,1);last=f;}
  return false;
 }
 function depart(b){
  if(!actor||exit<1.22)return false;
  const {x:sx,z:sz}=actor.root.position;
  if(Math.hypot(hero.x-sx,hero.z-sz)<1.48||!room.free(sx,sz,.35))return false;
  b.x=sx;b.z=sz;return true;
 }
 return {tick,depart,reset,commit(r){clear();done=true;if(data)prepare(r);},get state(){return done?'battle':exit>=0?'leaving':actor?'planning':'away'}};
}
