// Cosmetic only. Use the shift clock, fixed instance buffers and deterministic
// scatter so a different quality setting cannot change a combat roll.
function createOfficeCinema(room,hero,prefs,run,rig){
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
  const rhythm=officeRhythm(room,hero,run,prefs),echo=officeEcho(T,group,rig,room,prefs,rhythm);
  const frame=officeFraming(room,hero,prefs,run);
  const bursts=[],kick={x:0,z:0};
  let last=-1,stamp=-1,subject,entered;
  function reset(){
    frame.reset();rhythm.reset();echo.draw();
    bursts.length=0;last=stamp=-1;kick.x=kick.z=0;subject=null;
    if(light)light.intensity=0;
    document.body.classList.remove('case-open');
  }
  function emit(b,key,dx,dz,death){
    const t=run.seconds,major=death&&(b.isBoss||b.lead==='department');
    if(!major&&((hero.x-b.x)**2+(hero.z-b.z)**2>105||t-(death?stamp:last)<(room.phone?.19:.105)))return;
    if(major)frame.end(b);
    if(death)rhythm.strike(b.x,b.z,1,major);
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
    echo.draw();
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
      if(room.living?.focus&&!p.major)continue;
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
  return {draw,reset,kick,frame,rhythm,dodge(origin){rhythm.dodge();echo.capture(origin);},impact:(b,key,x,z)=>emit(b,key,x,z,false),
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
    const slip=room.cinema?.rhythm.dodgeAge??1;
    const tuck=slip<.44?.115*Math.sin(Math.PI*slip/.44):0;
    const snap=outro&&ending?Math.max(0,1-age/.3):0;
    const push=((intro*.115+outro*(ending?.31:.215)-snap*.09)*fit+tuck)*(1-.78*shot.pressure);
    const extra=(target?.045:.115)*shot.pressure;
    shot.zoom+=((push-extra)*limit-shot.zoom)*(1-Math.exp(-dt/.16));
    const lead=outro*(ending?.44:.31)+intro*.155;
    const frame=outro&&ending?Math.min(.38,Math.max(0,d/span-.46)*.53):0;
    const w=limit*(Math.min(lead,span*.14/Math.max(.01,d))*fit+frame*outro);
    shot.x+=(x*w-shot.x)*k;shot.z+=(z*w-shot.z)*k;
  }
  return {shot,step,end,reset};
}

// A short, local memory of impacts. The band reads an envelope, never a
// queue of notes, so a busy frame can't create a backlog of Web Audio nodes.
function officeRhythm(room,hero,run,prefs){
  const waves=Array.from({length:6},()=>({at:-10}));
  let cursor,energy,last,stamp,downbeat,slip;
  function reset(){
    cursor=energy=0;last=stamp=downbeat=slip=-10;
    for(const w of waves)w.at=-10;
  }
  reset();
  const level=()=>Math.max(0,energy-Math.max(0,run.seconds-last-.38)*2.45);
  function strike(x,z,power=1,finish=false){
    const now=run.seconds;
    if(finish){
      if(now-downbeat<1)return;
      downbeat=now;energy=0;
    }else if((x-hero.x)**2+(z-hero.z)**2>100)return;
    else if(now-downbeat>3.1&&now-last>=.13){
      energy=Math.min(9,level()+power);
      last=now;
    }
    if(prefs.motion||!finish&&now-stamp<.23)return;
    stamp=now;
    const w=waves[cursor++%waves.length];
    w.x=x;w.z=z;w.at=now;w.r=finish?10:power>=2?6.8:4.5;
  }
  // Time of arrival depends on distance. Keep each prop's spring moving
  // through weaker hits instead of snapping back to neutral every frame.
  function shake(p){
    const now=run.seconds;
    if(prefs.motion||room.particleTier===2||now-stamp>1.9)return 0;
    let value=0;
    for(const w of waves){
      const age=now-w.at;
      if(age<0||age>1.9)continue;
      const x=p.x-w.x,z=p.z-w.z,d=x*x+z*z;
      if(d>=w.r*w.r)continue;
      const t=age-Math.sqrt(d)/19;
      if(t>0&&t<1.35)value+=Math.sin(12*t)*Math.exp(-2.9*t)*(1-d/(w.r*w.r))*(x+z<0?-1:1);
    }
    return Math.max(-1,Math.min(1,value));
  }
  return {reset,strike,shake,dodge(){slip=run.seconds;},
    get moving(){return run.seconds-stamp<=1.9;},
    get intensity(){const e=level();return e>=7?3:e>=4?2:e>=2?1:0;},
    get rest(){const t=run.seconds-downbeat;return t>.64&&t<3.1;},
    get dodgeAge(){return run.seconds-slip;}};
}

// Freeze the actual skinned pose at the exit point. Share the hero's
// geometry and copy just bone matrices, with one reusable silhouette.
function officeEcho(T,group,rig,room,prefs,rhythm){
  const ink=new T.MeshBasicMaterial({skinning:true,transparent:true,depthWrite:false,opacity:0});
  const rigid=ink.clone();rigid.skinning=false;
  const parts=[],offset=new T.Matrix4();
  let root,source,skin,captured=false;
  function clear(){
    for(const p of parts)group.remove(p.ghost);
    skin?.dispose?.();
    parts.length=0;root=source=skin=null;captured=false;
  }
  rig.onSwap(clear);
  function prepare(){
    if(root===rig.root)return;
    clear();root=rig.root;
    // Hands have more vertices than the suit on High. Pick by role on
    // both tiers. The graduate's head is skinned, the other three rigid.
    const suit=root.getObjectByName('Suit');
    let body=suit;
    if(!body)root.traverseVisible(o=>{
      if(o.isSkinnedMesh&&(!body||o.geometry.attributes.position.count>body.geometry.attributes.position.count))body=o;
    });
    if(!body?.isSkinnedMesh)return;
    source=body.skeleton;
    skin=new T.Skeleton(source.bones.map(()=>({matrixWorld:new T.Matrix4()})),source.boneInverses);
    const meshes=suit?[body,...['Face','Hands','Polo'].map(name=>root.getObjectByName(name))]:[body];
    for(const mesh of meshes){
      if(!mesh?.isMesh)continue;
      const ghost=mesh.isSkinnedMesh?new T.SkinnedMesh(mesh.geometry,ink):new T.Mesh(mesh.geometry,rigid);
      ghost.name=mesh===body?'Perfect dodge':'Echo '+mesh.name;
      ghost.frustumCulled=ghost.matrixAutoUpdate=ghost.visible=false;
      if(mesh.isSkinnedMesh){
        ghost.bindMode='detached';
        ghost.bind(skin,mesh.bindMatrix);
      }
      group.add(ghost);parts.push({mesh,ghost});
    }
  }
  // Include the materials in the initial shader warmup on both tiers.
  if(!prefs.motion)prepare();
  function capture(origin){
    captured=false;
    if(prefs.motion||room.particleTier===2||!origin)return;
    prepare();
    if(!skin)return;
    root.updateMatrixWorld(true);
    for(let i=0;i<source.bones.length;i++)skin.bones[i].matrixWorld.copy(source.bones[i].matrixWorld);
    // Cancel the inverse bind for world-space skinning. The rigid head
    // takes its world transform from the same instant as the stride.
    offset.makeTranslation(origin.x-root.position.x,0,origin.z-root.position.z);
    for(const {mesh,ghost} of parts){
      ghost.matrix.multiplyMatrices(offset,mesh.isSkinnedMesh?mesh.bindMatrix:mesh.matrixWorld);
      ghost.matrixWorldNeedsUpdate=true;
    }
    captured=true;
  }
  function draw(){
    if(!captured)return;
    const t=rhythm.dodgeAge/(room.personality?.echo?1.45:.51);
    captured=!prefs.motion&&room.particleTier!==2&&t>=0&&t<1;
    for(const p of parts)p.ghost.visible=captured;
    if(!captured)return;
    ink.color.setHex(prefs.noir?0xff2642:0x8effe6);
    rigid.color.copy(ink.color);
    ink.opacity=rigid.opacity=.69*(1-t*t);
  }
  return {capture,draw};
}

// A one-second window, independent of simulation speed. Trim the cheap
// detail first and only resize between fights on the way back up.
function officeDetailBudget(room){
  let strong=0,weak=0,clear=0,pressure=0,reductions=0;
  function pause(){strong=weak=clear=pressure=0;}
  function sample(fps,late,phone,busy,losses){
    const rough=late>=4,healthy=!late&&fps>=(phone?43:52);
    weak=rough||fps<(phone?28:45)?weak+1:0;
    // Catch gradual slowdown during a long fight, even at a steady
    // 30 fps. Short pauses and a single late frame cannot trip this.
    pressure=phone&&busy&&fps<36?pressure+1:Math.max(0,pressure-2);
    strong=healthy?strong+1:0;
    clear=healthy&&!busy?clear+1:0;
    if(rough||fps<24||phone&&weak>=3)room.particleTier=2;
    else if(fps<(phone?35:45)||busy&&late>=2)
      room.particleTier=Math.max(1,room.particleTier);
    else if(strong>=5){
      room.particleTier=Math.max(losses?1:0,room.particleTier-1);
      strong=0;
    }
    if(!phone)return weak>=10?'phone':null;
    if((weak>=3||pressure>=14)&&!room.lightPhone){
      reductions++;pressure=0;
      return 'reduce';
    }
    // A second dip or a graphics reset keeps the safe canvas for this visit.
    if(room.lightPhone&&!losses&&reductions===1&&clear>=12&&!room.particleTier){
      pause();return 'restore';
    }
    return null;
  }
  return {sample,pause};
}
