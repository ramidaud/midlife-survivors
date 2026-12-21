// Shared lit Workshop cup and forms. Keep the sparks, flames and pickup
// wakes in small fixed-size batches independent of swarm size.
function officeComboArt(room,kit,q,prefs){
  const T=THREE,pi=Math.PI,high=q==='high';
  const group=new T.Group(),pose=new T.Object3D(),rgb=new T.Color(),meshes=[];
  group.name='Chain effects';room.scene.add(group);
  function batch(name,geo,mat,limit){
    const m=new T.InstancedMesh(geo,mat,limit);
    m.name=name;m.frustumCulled=false;m.instanceMatrix.setUsage(T.DynamicDrawUsage);
    m.instanceColor=new T.InstancedBufferAttribute(new Float32Array(limit*3),3).setUsage(T.DynamicDrawUsage);
    m.count=0;m.visible=false;meshes.push(m);group.add(m);
    return m;
  }
  function put(m,x,y,z,w,h,d,color,rx=0,ry=0,rz=0){
    if(m.count>=m.instanceMatrix.count)return;
    pose.position.set(x,y,z);pose.rotation.set(rx,ry,rz,'YXZ');pose.scale.set(w,h,d);
    pose.updateMatrix();m.setColorAt(m.count,rgb.setHex(color));m.setMatrixAt(m.count++,pose.matrix);
  }
  const matte=new T.MeshToonMaterial({gradientMap:room.toonSteps});
  const paper=new T.MeshToonMaterial({map:kit.map,gradientMap:room.toonSteps,side:T.DoubleSide});
  room.patchCleanFinish(paper,{key:'loose-office'});
  const ink=new T.MeshBasicMaterial(),ice=batch('Ice splinters',new T.OctahedronGeometry(1),matte,high?240:124);
  const pin=batch('Sparks',new T.OctahedronGeometry(1),ink,high?208:108);
  const form=batch('Hot paper',kit.parts.form,paper,24);
  const cup=batch('Golden coffee',kit.parts.cream,paper,4);
  const halo=batch('Pickup rim',new T.RingGeometry(.93,1,36).rotateX(-pi/2),ink,36);
  // Curve the tip of each faceted flame away from the base. Hotter,
  // shorter lobes fit inside the outer silhouette and sway independently.
  const flame=new T.SphereGeometry(1,7,6),verts=flame.attributes.position;
  for(let i=0;i<verts.count;i++){
    const t=.5+.5*verts.getY(i),width=1.45*(1-t)**.86;
    verts.setXYZ(i,verts.getX(i)*width+1.1*t*t-.34*Math.sin(5*t),t-.5,verts.getZ(i)*width);
  }
  const bowl=batch('Hot core',flame,ink,150);
  const light=new T.MeshBasicMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending});
  // Radial falloff for the light under an ember or a live coffee spill.
  const map=document.createElement('canvas');map.width=map.height=96;
  const c=map.getContext('2d'),g=c.createRadialGradient(48,48,0,48,48,48);
  g.addColorStop(0,'#ffffffce');g.addColorStop(.55,'#ffffff51');g.addColorStop(1,'#ffffff00');
  c.fillStyle=g;c.fillRect(0,0,96,96);
  light.map=new T.CanvasTexture(map);
  const pool=batch('Reflected light',new T.PlaneGeometry(1,1).rotateX(-pi/2),light,70);
  const trail=batch('Magnet wakes',new T.OctahedronGeometry(1),new T.MeshBasicMaterial({
    transparent:true,opacity:.73,depthWrite:false}),high?196:98);
  const shade=officeContactShadows(T,group);
  function draw(time,bursts,sheets,mugs,hazards,gems){
    for(const m of meshes)m.count=0;
    shade.count=0;
    const calm=prefs.motion;
    if(!calm)for(const b of bursts){
      const t=time-b.start,u=t/.58,k=1-u,shatter=b.kind==='ice';
      const n=room.crossfire?(shatter?6:4):shatter?(high?22:room.particleTier===2?5:room.particleTier?8:13):room.particleTier?4:8;
      for(let i=0;i<n;i++){
        const a=i*2.4+b.seed,r=.4+.6*Math.sin(i*1.95+a)**2;
        const d=(shatter?1.48:.78)*r*(1-k*k);
        const x=b.x+Math.cos(a)*d,z=b.z+Math.sin(a)*d;
        const y=Math.max(.08,.42+(shatter?3.9:2.7)*r*t-7.6*t*t);
        if(shatter){
          put(ice,x,y,z,.074*k,(.18+r*.13)*k,.056*k,i%3?0x6fd5ff:0xe3ffff,a+t*7,a,t*5);
        }else put(pin,x,y,z,.034*k,.136*k,.036*k,i%2?0xffc66d:0xffedbf,a,a,t*9);
      }
      put(pool,b.x,.058,b.z,k*2.8,1,k*2.8,shatter?0x44ceff:0xf7954a);
    }
    for(const p of sheets){
      const t=p.fire===null?-1:time-p.fire;
      const life=t<0?1:Math.max(.01,1-t/1.5);
      put(form,p.x,.046,p.z,life,1,life,t<0?0xffffff:0x963419,0,p.angle);
      if(t<0)continue;
      put(pool,p.x,.06,p.z,1.82*life,1,1.82*life,0xff6a26);
      const anim=calm?0:t;
      for(let i=0;i<3;i++){
        const a=p.angle+i*2.1,h=life*(.51+.23*Math.sin(a+14*anim));
        const x=p.x+.125*Math.cos(a),z=p.z+.125*Math.sin(a),tilt=.27*Math.cos(a+8*anim);
        put(bowl,x,.06+h*.5,z,.169*life,h,.149*life,0xe74618,tilt,a+anim*2,.21);
        put(bowl,x-.032,.08+h*.29,z+.042,.123*life,h*.66,.146*life,0xffcb56,tilt,a-anim,-.08);
        if(!calm)put(pin,x,.22+(t*1.6+i*.27)%1,z,.024,.068*life,.022,0xffde92,a*.14,a,.2);
      }
    }
    for(const h of hazards){
      if(!h.charged||!h.pulses)continue;
      const r=calm?1.02:.86+.23*Math.sin(8*time+h.seed);
      put(pool,h.x,.061,h.z,2.74,1,2.4,0x248bea);
      put(halo,h.x,.063,h.z,r,1,r*.88,0x88eeff,0,h.seed);
    }
    for(const m of mugs){
      const t=m.age;
      if(t<0)continue;
      const hop=calm?0:t<.53?.86+2.42*t-7.61*t*t:
        t<.82?.19*Math.sin(pi*(t-.53)/.29):t<1?.065*Math.sin(pi*(t-.82)/.18):.055+.05*Math.sin(5*t);
      const y=.244+hop;
      const spin=calm?0:t<.53?t*6:3.18+(t-.53)*.87;
      put(cup,m.x,y,m.z,2.95,2.95,2.95,0xffce63,0,spin,calm?0:.36*Math.sin(t*14)*Math.exp(-t*3));
      put(halo,m.x,.055,m.z,.41,1,.41,0xffc351);
      put(pool,m.x,.047,m.z,1.62,1,1.62,0xffb637);
      for(let j=0;j<4;j++){
        const a=j*pi*.5+(calm?0:t*2.1);
        put(pin,m.x+.38*Math.cos(a),y+.17+.06*j,m.z+.38*Math.sin(a),.038,.11,.038,0xffefa6);
      }
      pose.position.set(m.x,.032,m.z);pose.rotation.set(-pi/2,0,0);pose.scale.set(.94,.66,1);pose.updateMatrix();
      shade.setMatrixAt(shade.count++,pose.matrix);
    }
    if(!calm)for(const gem of gems){
      if(!gem.trail||!gem.pulled||gem.age<0)continue;
      const dx=gem.trail.x-gem.x,dz=gem.trail.z-gem.z,len=Math.min(.91,Math.hypot(dx,dz));
      if(len<.045)continue;
      const a=Math.atan2(dx,dz);
      put(trail,gem.x+Math.sin(a)*len*.5,.194+(gem.lift||0),gem.z+Math.cos(a)*len*.5,
        .045,.038,len*.66,gem.coin?0xffca57:0x6fdfff,0,a);
    }
    group.visible=false;
    for(const m of [...meshes,shade]){
      m.visible=m.count>0;
      if(m.visible){
        group.visible=true;m.instanceMatrix.needsUpdate=true;
        if(m.instanceColor)m.instanceColor.needsUpdate=true;
      }
    }
  }
  return {draw,kit,hide(){group.visible=false;}};
}
