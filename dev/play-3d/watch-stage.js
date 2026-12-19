// Studio 28. One mechanical actor, with a separate case stand on the executive desk.
function watchStage({room,hero,getQuality,effects}){
 const T=THREE, x=49.66,z=-25.08,y=1.038,yaw=-.41,scale=.39;
 const stand=new T.Group(),root=new T.Group(),face=new T.Group(),stamp=new T.Object3D();
 stand.name='Executive gift';root.name='Four ticks';face.name='Time';
 stand.position.set(x,y,z);stand.rotation.y=yaw;stand.scale.setScalar(scale);root.add(face);
 room.scene.add(stand,root);stand.visible=root.visible=false;
 let rig,frames,links,key,eyes,minute,hour,task,failed=false,done=false,exit=-1,age=0,ex=0,ez=0,clock=0,event='',since=0;
 const smooth=(v,a,b)=>{const k=Math.max(0,Math.min(1,(v-a)/(b-a)));return k*k*(3-2*k)};
 let audio,bytes,decoding=false,last=-1;
 function sound(f){
  const c=effects.ac;
  if(c&&bytes&&!decoding){decoding=true;c.decodeAudioData(bytes,a=>audio=a,()=>{});}
  if(f===last)return;
  const prior=last;last=f;
  if(!audio||effects.muted||!c||c.state!=='running')return;
  for(const [start,duration] of [[8,.47],[20,.47],[32,.47],[44,.47],[55,2.4]]){
   if(prior<start&&f>=start&&f-start<3){
    const src=c.createBufferSource();src.buffer=audio;src.connect(effects.bus||c.destination);src.start(0,start/12,duration);
   }
  }
 }
 const get=async(file,mode)=>{const res=await fetch('models/'+file);if(!res.ok)throw Error(file);return res[mode]()};
 // Phone stores separate float positions, normalized byte normals/colors and 16-bit indices.
 const pieces=[];
 let tier,metadata,pending=false,unavailable;
 const quality=()=>getQuality()==='high'?'high':'phone';
 const geometry=q=>get('watch-28-'+q+'.bin','arrayBuffer');
 function unpack(data,q,buf,k){
  const [offset,n,count]=data[q][k],g=new T.BufferGeometry();
  if(q==='phone'){
   g.setAttribute('position',new T.BufferAttribute(new Float32Array(buf,offset,3*n),3));
   g.setAttribute('normal',new T.BufferAttribute(new Int8Array(buf,offset+12*n,3*n),3,true));
   g.setAttribute('color',new T.BufferAttribute(new Uint8Array(buf,offset+15*n,3*n),3,true));
   g.setIndex(new T.BufferAttribute(new Uint16Array(buf,offset+18*n,count),1));
  }else{
   const attr=new T.InterleavedBuffer(new Float32Array(buf,offset,n),9);
   ['position','normal','color'].forEach((name,i)=>g.setAttribute(name,new T.InterleavedBufferAttribute(attr,3,3*i)));
   g.setIndex(new T.BufferAttribute(new Uint32Array(buf,offset+n*4,count),1));
  }
  return g;
 }
 function switchTier(q){
  if(pending||q===unavailable||q===tier)return;
  pending=true;
  geometry(q).then(buf=>{
   if(q!==quality())return;
   const next=pieces.map(o=>unpack(metadata,q,buf,o.name));
   pieces.forEach((o,i)=>{o.geometry.dispose();o.geometry=next[i]});
   tier=q;
  }).catch(e=>{unavailable=q;console.warn('Keeping current watch detail',e)}).finally(()=>pending=false);
 }
 function load(){
  if(task)return rig;
  get('four-ticks.mp3','arrayBuffer').then(a=>bytes=a).catch(()=>{});
  tier=quality();
  task=Promise.all([get('watch-28.json','json'),geometry(tier)]).then(([data,buf])=>{
   frames=data.poses;
   for(const frame of frames)frame.links=data.links[frame.links];
   const meshes=[];
   function mesh(k,parent){
    const g=unpack(data,tier,buf,k);
    const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:k==='box' ? .86 : .42,metalness:['link','key'].includes(k) ? .33 : .04});
    mat.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <lights_fragment_end>','#include <lights_fragment_end>\nreflectedLight.indirectDiffuse += diffuseColor.rgb * .43;')};
    const o=k==='link'?new T.InstancedMesh(g,mat,29):new T.Mesh(g,mat);
    o.name=k;o.castShadow=true;o.receiveShadow=true;o.frustumCulled=false;parent.add(o);
    pieces.push(o);
    if(parent!==stand)meshes.push(o);
    return o;
   }
   // A leather writing pad catches the chain and keeps the teeth off the lacquer.
   const pad=new T.Mesh(new T.BoxGeometry(1.49,.024,1.005),new T.MeshStandardMaterial({color:0x583529,roughness:.78}));
   pad.position.set(49.475,1.026,-24.975);pad.receiveShadow=true;
   stand.updateMatrixWorld(true);stand.attach(pad);
   mesh('box',stand);key=mesh('key',stand);mesh('case',face);
   eyes=mesh('eyes',face);eyes.position.set(0,-.188,.19);
   hour=mesh('hour',face);minute=mesh('minute',face);hour.position.z=minute.position.z=.21;
   links=mesh('link',root);
   metadata=data;
   rig={root,meshes,current:null,actions:{},arms:[],mixer:new T.AnimationMixer(root),mechanical:true,act(n){if(event!==n||n==='Wind push'){event=n;since=0}}};
  }).catch(e=>{failed=true;console.warn('Executive watch unavailable',e)});
  return rig;
 }
 function chain(a,k,t){
  links.count=k>=.54?14:29;
  for(let i=0;i<links.count;i++){
   const [px,py,pz,w,qx,qy,qz,r]=a.links[i],d=i-4;
   const u=k?Math.max(0,Math.min(1,k*1.8-(28-i)*.027)):0;
   stamp.position.set(px,pz,-py);
   stamp.quaternion.set(qx,qz,-qy,w).normalize();
   if(k){
    const sway=Math.sin(t*3+d*.24)*.055;
    stamp.position.x+=(.88+sway+.042*Math.min(4,d)-px)*u;
    stamp.position.y+=(face.position.y+.70-.134*Math.max(0,d)-pz)*u;
    stamp.position.z+=(.01+py)*u;
   }
   stamp.scale.setScalar(r*(d>9?1-smooth(k,.04,.54):1));
   stamp.updateMatrix();links.setMatrixAt(i,stamp.matrix);
  }
  links.instanceMatrix.needsUpdate=true;
 }
 let poseFrame=-1;
 function pose(f){
  const a=frames[f];face.position.y=a.y;eyes.scale.y=a.eye;eyes.visible=a.eye>.09;
  minute.rotation.z=-a.m;hour.rotation.z=-a.h;
  key.position.set(a.key[0],a.key[2],-a.key[1]);key.rotation.y=.19;
  if(f!==poseFrame)chain(a,0,0);
  poseFrame=f;
 }
 function clear(){poseFrame=-1;exit=-1;last=-1;root.visible=false;}
 function reset(){clear();done=false;age=clock=0;stand.visible=false;face.rotation.set(0,0,0);event='';}
 function target(){
  for(const [dx,dz] of [[1.31,1.97],[1.86,1.24],[-1.86,1.05],[1.2,2.8],[-1.8,2.5]]){
   if(room.free(x+dx,z+dz,.46)&&Math.hypot(hero.x-x-dx,hero.z-z-dz)>1.75){ex=x+dx;ez=z+dz;return true}
  }
  return false;
 }
 function tick(dt,due,absent){
  const near=Math.hypot(hero.x-x,hero.z-z)<13;
  if(rig&&(near||absent))switchTier(quality());
  stand.visible=!!rig&&near&&!failed;
  if(absent||done||failed)return true;
  if(!near){clear();return true}
  if(!load())return true;
  stand.visible=root.visible=true;
  root.position.copy(stand.position);root.rotation.y=yaw;root.scale.setScalar(scale);
  age+=dt;
  if(due&&exit<0&&target())exit=0;
  if(exit<0){
   const t=age%6.5,f=Math.min(53,Math.floor(t*12));
   pose(f);sound(f);
   if(t>5.2){const rewind=smooth(t,5.2,6.5);pose(Math.round(53*(1-rewind)))}
   return true;
  }
  exit+=dt;
  const f=Math.min(83,53+Math.floor(exit*12));
  pose(f);sound(f);
  const k=smooth(exit,1.26,2.72),lift=smooth(exit,.98,2.62);
  root.position.set(x+(ex-x)*k,y*(1-k)+.29*Math.sin(Math.PI*k),z+(ez-z)*k);
  root.scale.setScalar(scale+(.755-scale)*lift);
  root.rotation.y=yaw+(-.78-yaw)*lift;
  face.position.y+=(1.38-face.position.y)*k;
  face.rotation.x=-.24*lift;
  if(lift){chain(frames[f],lift,0);poseFrame=-1;}
  return exit>=2.72;
 }
 function depart(b){
  if(exit<2.72||Math.hypot(hero.x-ex,hero.z-ez)<1.38||!room.free(ex,ez,.34))return false;
  b.x=ex;b.z=ez;return true;
 }
 function commit(){
  done=true;clock=0;pose(83);root.scale.setScalar(.755);face.rotation.set(-.24,0,0);
 }
 function battle(dt,a,finish=0){
  clock+=dt;since+=dt;
  root.rotation.y=-Math.PI/4;
  const charge=a.state==='telegraph'?smooth(a.t,0,a.dur):0;
  const recoil=event==='Wind push'?Math.sin(Math.PI*Math.min(1,since/.34)):0;
  const k=smooth(finish,0,1.5);
  face.position.y=1.38+.069*Math.sin(clock*3.3)-charge*.09-recoil*.072;
  face.rotation.x=-.24-.13*recoil;face.rotation.z=.04*Math.sin(clock*2.8)+charge*.12;
  eyes.visible=true;eyes.scale.y=Math.max(.045,1-.55*charge-.92*k);
  const spin=a.state==='attack'?smooth(a.t,0,.68)*Math.PI*2:0;
  minute.rotation.z=(-.94+charge*.24-spin)*(1-k)-Math.PI*2*k;
  hour.rotation.z=(1.02-charge*.2)*(1-k)-Math.PI*5/6*k;
  chain(frames[83],1,clock);
 }
 return {get elapsed(){return age},get distant(){return Math.hypot(hero.x-x,hero.z-z)>=13},load,tick,reset,commit,depart,battle,get failed(){return failed},get state(){return done?'battle':exit>=1.25?'flying':exit>=0?'awake':root.visible?'ticking':'away'}};
}
