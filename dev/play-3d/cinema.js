// Cosmetic only. Use the shift clock, fixed instance buffers and deterministic
// scatter so a different quality setting cannot change a combat roll.
function createOfficeCinema(room,hero,prefs,run){
  const T=THREE,group=new T.Group(),night=new T.Group();
  group.name='After dark';room.scene.add(group);group.add(night);
  const pose=new T.Object3D(),color=new T.Color(),batches=[];
  const plane=new T.PlaneGeometry(1,1),tau=Math.PI*2;
  function texture(size,paint){
    const c=document.createElement('canvas');
    c.width=c.height=size;paint(c.getContext('2d'),size);
    return new T.CanvasTexture(c);
  }
  function batch(geometry,options,count){
    const m=new T.InstancedMesh(geometry,new T.MeshBasicMaterial(options),count);
    m.instanceMatrix.setUsage(T.DynamicDrawUsage);
    m.instanceColor=new T.InstancedBufferAttribute(new Float32Array(3*count),3).setUsage(T.DynamicDrawUsage);
    m.frustumCulled=false;m.count=0;batches.push(m);group.add(m);
    return m;
  }
  function put(m,x,y,z,w,h,d,ink,angle,billboard=false){
    if(m.count>=m.instanceMatrix.count)return;
    pose.position.set(x,y,z);pose.scale.set(w,h,d);
    if(billboard)pose.quaternion.copy(room.camera.quaternion);
    else if(m===embers)pose.rotation.set(angle,angle*2,angle*3);
    else pose.rotation.set(-Math.PI/2,0,angle);
    pose.updateMatrix();m.setMatrixAt(m.count,pose.matrix);
    m.setColorAt(m.count++,color.setHex(ink));
  }
  const alpha={transparent:true,depthWrite:false};
  const soft=texture(64,c=>{
    const g=c.createRadialGradient(32,32,0,32,32,32);
    g.addColorStop(0,'white');g.addColorStop(.44,'#ffffff86');g.addColorStop(1,'#ffffff00');
    c.fillStyle=g;c.fillRect(0,0,64,64);
  });
  const stain=texture(128,c=>{
    c.fillStyle='white';
    for(let i=0;i<65;i++){
      const a=i*2.4,r=i<30?12+i*.52:30+(i%9)*3;
      c.beginPath();c.ellipse(64+Math.cos(a)*r,64+Math.sin(a)*r,
        i<30?16:2+i%6,i<30?10:1+i%3,a,0,tau);c.fill();
    }
  });
  const marks=batch(plane,{...alpha,map:stain,opacity:.73},22);
  const smoke=batch(plane,{...alpha,map:soft,opacity:.45},18);
  const shadows=batch(plane,{...alpha,map:soft,opacity:.64},48);
  const glow=batch(plane,{...alpha,map:soft,blending:T.AdditiveBlending,opacity:.76},10);
  const embers=batch(new T.OctahedronGeometry(1),{},96);
  // A baked gobo across the actual floor, below all gameplay markings.
  const blinds=texture(512,(c,n)=>{
    c.translate(n/2,n/2);c.rotate(-.34);
    const g=c.createRadialGradient(0,0,20,0,0,235);
    g.addColorStop(0,'#fffefa99');g.addColorStop(.56,'#fffefa65');g.addColorStop(1,'#fffefa00');
    c.fillStyle=g;c.fillRect(-250,-250,500,500);
    c.globalCompositeOperation='source-atop';c.fillStyle='#060711ed';
    for(let y=-250;y<250;y+=26)c.fillRect(-250,y,500,12);
    c.fillRect(-38,-250,14,500);
  });
  const {x0,x1,z0,z1}=room.bounds;
  blinds.wrapS=blinds.wrapT=T.RepeatWrapping;blinds.repeat.set((x1-x0)/11,(z1-z0)/10);
  const floor=new T.Mesh(plane,new T.MeshBasicMaterial({...alpha,map:blinds,opacity:.56}));
  floor.rotation.x=-Math.PI/2;floor.scale.set(x1-x0,z1-z0,1);
  floor.position.set((x0+x1)/2,.019,(z0+z1)/2);night.add(floor);
  const plate=texture(128,c=>{
    c.fillStyle='#22080b';c.fillRect(0,36,128,56);
    c.fillStyle='#ef102b';c.fillRect(3,39,122,50);
    c.fillStyle='white';c.font='900 42px sans-serif';c.textAlign='center';c.fillText('EXIT',64,79);
  });
  const signMaterial=new T.SpriteMaterial({...alpha,map:plate});
  const exits=[{x:.8,z:-9.04},...room.gates.filter(g=>!g.breach)].map(g=>{
    const label=new T.Sprite(signMaterial);label.scale.setScalar(1.22);
    label.position.set(g.x,2.33,g.z);night.add(label);return {g,label};
  });
  // One fixed light on High. Never add/remove lights per hit (shader rebuild).
  const light=room.phone?null:new T.PointLight(0xffffff,0,2.85,2);
  if(light)room.scene.add(light);
  const profiles={
    coffee:[0xffc679,.034],chair:[0xffb34d,.071],thermo:[0xa0f8ff,.022],
    replyAll:[0x6afffb,.026],cooler:[0x55eacc,.047],toner:[0xb084ff,.038]
  };
  const frame=officeFraming(room,hero,prefs,run);
  const bursts=[],kick={x:0,z:0};
  let last=-1,stamp=-1,subject,entered;
  function reset(){
    frame.reset();
    bursts.length=0;last=stamp=-1;kick.x=kick.z=0;subject=null;
    if(light)light.intensity=0;
    document.body.classList.remove('case-open');
  }
  function emit(b,key,dx,dz,death){
    const t=run.seconds,major=death&&(b.isBoss||b.lead==='department');
    if(!major&&((hero.x-b.x)**2+(hero.z-b.z)**2>105||t-(death?stamp:last)<(room.phone?.19:.105)))return;
    if(major)frame.end(b);
    if(death)stamp=t;else last=t;
    const [ink,force]=profiles[key]||[0xffe2a3,.023];
    const angle=Math.atan2(dz||0,dx||0);
    const limit=room.phone?(room.particleTier===2?4:room.particleTier?6:9):22;
    while(bursts.length>=limit)bursts.shift();
    bursts.push({x:b.x,z:b.z,t,angle,ink,death,major,key,force:major?.11:death?0:force});
  }
  function draw(active,boss){
    group.visible=!!active;night.visible=!!prefs.noir;
    if(light)light.intensity=0;
    kick.x=kick.z=0;
    if(!active)return;
    const now=run.seconds,low=room.phone||room.particleTier>0,calm=prefs.motion;
    const head=room.living?.fight?.b||boss;
    if(head!==subject){subject=head;entered=now;}
    document.body.classList.toggle('case-open',!!head&&!head.dying&&now-entered<1.85);
    for(const m of batches)m.count=0;
    // Break the blinds just under the player's silhouette. The existing
    // locator and the red danger stencils still sit above this pool.
    if(prefs.noir)put(glow,hero.x,.033,hero.z,2.65,2.65,1,0x747273,0);
    if(prefs.noir)for(const {g,label} of exits){
      label.visible=g.open!==false&&Math.abs(g.x-hero.x)+Math.abs(g.z-hero.z)<12;
      if(label.visible){
        const size=calm?2.7:2.8+.48*Math.sin(now*4);
        put(glow,g.x,.034,g.z,size,size,1,0xff0013,0);
      }
    }
    if(prefs.noir&&head&&!head.dying&&!head.offscreen){
      const w=calm?2.75:2.75+.46*Math.sin(now*4);
      put(glow,head.x,.039,head.z,w,w,1,0xcf001c,0);
    }
    let flash=false;
    for(let i=bursts.length-1;i>=0;i--){
      const p=bursts[i],age=now-p.t,life=p.death?(p.major?4:2.15):.39;
      if(age>life||age<0){bursts.splice(i,1);continue;}
      const {x,z,angle,ink}=p,size=p.major?2.1:p.death?1.14:.73;
      const dx=Math.cos(angle),dz=Math.sin(angle);
      if(p.death){
        const s=size*Math.min(1,(life-age)*2.6);
        put(marks,x,.031,z,s*1.45,s,1,prefs.noir?0x09080b:0x372535,angle+p.t);
        if(!calm&&age<.94&&room.particleTier!==2&&(!room.phone||i>=bursts.length-3)){
          const w=size*(.34+age)*(1-age);
          put(smoke,x+age*dx*.32,.44+age,z+age*dz*.32,w,w*1.8,1,0x292231,0,true);
        }
      }
      if(calm)continue;
      if(!flash&&age<.16&&p.force){
        flash=true;
        const f=(1-age/.16)**2;
        const side=p.key==='chair'||p.key==='toner';
        kick.x=(side?-dz:dx)*p.force*f;kick.z=(side?dx:dz)*p.force*f;
        const w=2.45*size*f;
        put(glow,x-dx*.22,.047,z,w,w*.8,1,ink,angle);
        if(light&&!low){
          light.position.set(x-dx*.7,1.18,z-dz*.7);light.color.setHex(ink);
          light.intensity=f*(p.major?3.8:2.25);
        }
      }
      if(age>.47||room.particleTier===2)continue;
      const count=(low?3:7)*(p.major?3:1);
      for(let j=0;j<count;j++){
        const a=angle+(p.death?j*2.4:Math.sin(j*12.1)*1.25);
        const d=age*(1.1+j%5)*size,y=.55+age*(.58+j%4)-8*age*age;
        if(y<=.02)continue;
        const px=x+Math.cos(a)*d,pz=z+Math.sin(a)*d;
        const s=.044*size*(1-age/.47);
        put(embers,px,y,pz,s,s*2.7,s,p.death&&j%3?prefs.noir?0x0e0c0e:0x795740:ink,a+age*10);
        if(!low)put(shadows,px,.029,pz,.19,.13,1,0x0c1020,a);
      }
    }
    for(const m of batches)if(m.count)m.instanceColor.needsUpdate=m.instanceMatrix.needsUpdate=true;
  }
  return {draw,reset,kick,frame,impact:(b,key,x,z)=>emit(b,key,x,z,false),
    pop:b=>emit(b,b.finisher,b.hitX,b.hitZ,true)};
}
// Frame offsets are visual only. Keep camera targeting, spawn placement
// and the office axes independent of the animated lead room.
function officeFraming(room,hero,prefs,run){
  const shot={x:0,z:0,zoom:0,fade:false,quiet:false,phase:'walk',pressure:0};
  let target=null,born,entered=0,until=-1,finish=null,busyAt=-1;
  function reset(){
    target=finish=null;until=busyAt=-1;
    shot.x=shot.z=shot.zoom=shot.pressure=0;shot.fade=shot.quiet=false;shot.phase='walk';
  }
  function end(b){finish={x:b.x,z:b.z,at:run.seconds};}
  function step(dt,boss,count){
    const now=run.seconds,live=room.living,head=live?.fight?.b||boss;
    const subject=head&&!head.dying&&!head.offscreen?head:null;
    if(subject!==target||subject&&subject.born!==born){
      target=subject;born=subject?.born;entered=now;
      if(subject)finish=null;
    }
    const intro=target?Math.max(0,1-(now-entered)/1.72):0;
    const ending=live?.departure;
    const age=ending?live.clock-ending.at:finish?now-finish.at:2;
    if(ending)finish=null;
    const outro=age>=0&&age<1.24?Math.sin(Math.PI*age/1.24)**2:0;
    if(target||count>=6||outro||live?.hazards?.length){
      if(busyAt<0)busyAt=now;
      until=now+1.15;
    }else if(now>=until)busyAt=-1;
    shot.fade=busyAt>=0&&now-busyAt>.46;
    shot.quiet=busyAt>=0&&now-busyAt>.72;
    const k=1-Math.exp(-dt/.34);
    shot.pressure+=(Math.min(1,Math.max(0,(count-3)/9))-shot.pressure)*k;
    shot.phase=outro?'finish':intro?'entrance':target?'duel':shot.pressure>.28?'swarm':'walk';
    if(prefs.motion){shot.x=shot.z=shot.zoom=0;return;}
    const phone=room.phone,limit=phone?.76:1;
    const actor=outro?(ending||finish):target;
    const x=actor?(actor.px??actor.x)-hero.x:0,z=actor?(actor.pz??actor.z)-hero.z:0;
    const d=Math.hypot(x,z),span=Math.min(room.camera.right,room.camera.top);
    // A small push on the first reveal and a larger one after the final
    // impact. Yield to approaching Bills and never chase a distant actor.
    const fit=Math.max(0,Math.min(1,1.85-d/Math.max(.1,span)));
    const push=(intro*.115+outro*.215)*fit*(1-.78*shot.pressure);
    const extra=(target?.045:.115)*shot.pressure;
    shot.zoom+=((push-extra)*limit-shot.zoom)*(1-Math.exp(-dt/.16));
    const lead=outro*.31+intro*.155;
    const w=limit*Math.min(lead,span*.14/Math.max(.01,d))*fit;
    shot.x+=(x*w-shot.x)*k;shot.z+=(z*w-shot.z)*k;
  }
  return {shot,step,end,reset};
}
