// One actor. The rig stays outside the enemy pool until the scheduled encounter.
function conferenceStage({room,hero,load,params}){
 const T=THREE,x=49.7,z=24.37,yaw=-.30,stage=new T.Group(),tmp=new T.Quaternion();
 stage.rotation.y=yaw;stage.name='Conference rehearsal';stage.position.set(x,0,z);room.scene.add(stage);
 const landing=new T.Vector3();
 const smooth=(x,a,b)=>{let u=Math.max(0,Math.min(1,(x-a)/(b-a)));return u*u*(3-2*u)};
 let data,request,actor,piece,bars,pie,age=0,exit=-1,last=-1,done=false;
 const free=room.free,move=room.move;
 function blocked(a,b,r){
  if(!actor||!stage.visible)return false;
  const dx=a-x,dz=b-z,k=stage.scale.x;
  const u=(dx*Math.cos(yaw)-dz*Math.sin(yaw))/k,v=(dx*Math.sin(yaw)+dz*Math.cos(yaw))/k;
  return (Math.abs(u)<.5+r/k && v>-.23-r/k && v<.71+r/k) || (Math.abs(u-1.03)<.77+r/k&&Math.abs(v+.54)<.14+r/k);
 }
 room.free=(x,z,r)=>free(x,z,r)&&!blocked(x,z,r);
 room.move=(a,r,dx,dz)=>{
  if(!actor||blocked(a.x,a.z,r))return move(a,r,dx,dz);
  move(a,r,blocked(a.x+dx,a.z,r)?0:dx,0);
  move(a,r,0,blocked(a.x,a.z+dz,r)?0:dz);
 };
 function prop(key){
  const {pts,indices}=data[key],g=new T.BufferGeometry(),a=new T.InterleavedBuffer(new Float32Array(pts),9);
  ['position','normal','color'].forEach((k,i)=>g.setAttribute(k,new T.InterleavedBufferAttribute(a,3,i*3)));
  g.setIndex(indices);
  const mesh=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.8}));
  mesh.name=key;mesh.castShadow=true;mesh.receiveShadow=true;return mesh;
 }
 // Reuse the exact set in combat. The screen is entirely behind z=0.
 let furniture;
 function combat(scale){
  if(!data)return null;
  if(!furniture){
   furniture=[true,false].map(screen=>{
    const m=prop('podium'),g=m.geometry;
    g.setIndex(data.podium.indices.filter(i=>(data.podium.pts[i*9+2]<0)===screen));
    if(screen)g.translate(-1.03,0,.54);
    m.visible=false;room.scene.add(m);return m;
   });
  }
  for(const m of furniture)m.scale.setScalar(scale);
  return furniture;
 }
 function prepare(r){
  if(r.plan)return;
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
  piece.position.fromArray(a.pos);pie.visible=a.pie;bars.visible=!a.pie;
 }
 function clear(){
  if(actor){actor.mixer.stopAllAction();actor.current=null;pose(actor,0,0);actor.root.visible=false;actor=null;}
  last=-1;exit=-1;
 }
 function reset(){release();clear();stage.visible=false;done=false;age=0;}
 function preload(){
  if(!request)request=fetch('models/hands-stage.json?v=442').then(r=>r.json()).then(d=>{
   data=d;piece=prop('piece');bars=prop('bars');pie=prop('pie');stage.add(prop('podium'),piece,pie,bars);
  }).catch(e=>console.warn('Conference unavailable',e));
 }
 function tick(dt,due,absent){
  const distance=Math.hypot(hero.x-x,hero.z-z);
  stage.visible=distance<16&&!absent&&!done;
  if(!stage.visible){if(actor)clear();return true;}
  const r=load('allHands');
  if(!r||!data){stage.visible=false;return true;}
  if(actor!==r){
   clear();r.root.rotation.y=0;prepare(r);actor=r;r.mixer.stopAllAction();r.current=null;
   stage.scale.copy(r.root.scale);r.root.visible=true;r.root.position.set(x,0,z);r.root.rotation.y=yaw;piece.visible=true;
  }
  if(due&&exit<0){
   exit=0;
  }
  age+=dt;
  if(exit>=0){
   exit+=dt;
   if(!r.current){
    const u=smooth(exit,0,.35);
    pose(r,Math.max(0,last),1);
    const grip=data.poses[0];
    for(const [k,{o,parent,inv,base}] of Object.entries(r.plan)){
     const q=grip.q[k];
     o.quaternion.slerp(q?tmp.fromArray(q).normalize().premultiply(inv).multiply(parent).multiply(base):base,u);
    }
    piece.position.lerp(landing.fromArray(grip.pos),u);
    for(const m of r.meshes)if(m.morphTargetDictionary)for(const [k,i] of Object.entries(m.morphTargetDictionary))
     m.morphTargetInfluences[i]+=(Number(k==='Audience'||k==='Question')-m.morphTargetInfluences[i])*u;
    if(u<1)return false;
    r.current=r.actions.Walking;
    r.current.reset().play();
   }
   const u=smooth(exit,.35,.83),v=smooth(exit,.58,1.58);
   // The mixer crossfades the last planted pose into a full stride.
   r.current.setEffectiveWeight(u);
   r.mixer.update(dt);
   for(const m of r.meshes)if(m.morphTargetInfluences)m.morphTargetInfluences.fill(0);
   piece.visible=u<.42;
   r.root.position.x=x+1.3*Math.sin(v*Math.PI*.5);
   r.root.position.y=0;
   r.root.position.z=z+.84*v*v*v;
   r.root.rotation.y=yaw+(1.53-yaw)*smooth(v,0,.28)-2.47*smooth(v,.6,1);
   return exit>=1.58;
  }
  const f=Math.floor(age*12)%data.poses.length;
  if(f!==last){pose(r,f,1);last=f;}
  return false;
 }
 function depart(b){
  if(!actor||exit<1.58)return false;
  const {x:sx,z:sz}=actor.root.position;
  if(Math.hypot(hero.x-sx,hero.z-sz)<1.48||!room.free(sx,sz,.35))return false;
  b.x=sx;b.z=sz;return true;
 }
 // Follow the authored palm, glance and delayed eyebrow through the whole question.
 let clicker,performer;
 function ask(r,t,duration){
  if(!r.plan||!data)return;
  const f=Math.min(98,Math.floor(24+74*t/duration));
  const a=data.poses[f],w=smooth(t,0,.4)*(1-smooth(t,duration-.45,duration));
  performer=r;
  for(const [key,{o,parent,inv,base}] of Object.entries(r.plan)){
   const q=a.q[key];
   o.quaternion.slerp(q?tmp.fromArray(q).normalize().premultiply(inv).multiply(parent).multiply(base):base,w);
  }
  for(const m of r.meshes)if(m.morphTargetDictionary)
   for(const [key,i] of Object.entries(m.morphTargetDictionary))
    m.morphTargetInfluences[i]=(key==='Audience'?1:key==='Slide'?0:a.face[key]||0)*w;
  if(!clicker)clicker=prop('piece');
  if(clicker.parent!==r.root)r.root.add(clicker);
  clicker.position.fromArray(a.pos);
  clicker.scale.setScalar(smooth(w,.77,1));
  clicker.visible=w>.77;
 }
 function release(){
  if(!performer)return;
  clicker.visible=false;
  for(const m of performer.meshes)m.morphTargetInfluences?.fill(0);
  performer=null;
 }
 return {preload,ask,release,combat,tick,depart,reset,commit(r){clear();r.root.rotation.y=0;prepare(r);done=true;stage.visible=false;},get state(){return done?'battle':exit>=0?'leaving':actor?'presenting':'away'}};
}
