// Your New Boss. The waiting actor uses the combat skeleton but owns no enemy slot.
function bullpenStage({room,hero,loader,getQuality,load,crowd,effects}) {
  const T=THREE, x=25.05,z=-5.2, yaw=-.53, end=1.45;
  const stage=new T.Group(), sets=new Map();
  stage.name='Quick Sync';stage.position.set(x,0,z);room.scene.add(stage);
  const smooth=(t,a,b)=>{const u=T.MathUtils.clamp((t-a)/(b-a),0,1);return u*u*(3-2*u)};
  const pulse=(t,a,b,c,d)=>smooth(t,a,b)*(1-smooth(t,c,d));
  let props,actor,clock=0,exit=-1,done=false,landing,failed=false;
  function furniture(){
    const q=getQuality();
    if(!sets.has(q)){
      sets.set(q,null);
      loader.loadAsync('models/bullpen'+(q==='high'?'-high':'')+'.glb?v=448').then(g=>{
        const group=g.scene, parts={group};
        group.traverse(o=>{
          if(!o.isMesh)return;
          o.castShadow=o.receiveShadow=true;
          o.material.roughness=.76;parts[o.name]=o;
        });
        parts.Refills.position.set(.9,0,.07);parts.Refills.rotation.y=-.29;
        parts.Buzz.material=parts.Buzz.material.clone();parts.Buzz.material.roughness=.34;
        parts.Buzz.material.side=T.DoubleSide;
        parts.rest=parts.Buzz.geometry.attributes.position.array.slice();
        group.visible=false;stage.add(group);sets.set(q,parts);
      }).catch(e=>{failed=true;console.warn('Bullpen props unavailable',e)});
    }
    return sets.get(q);
  }

  // Lend the real rolling office chair (seat plus casters, one mesh) to the chair attack.
  const rolled=new Map();
  room.rollingChair=()=>{
    const q=getQuality(),parts=furniture();
    if(!parts)return null;
    if(!rolled.has(q)){
      const a=parts.Swivel.geometry,b=parts.Casters.geometry,g=new T.BufferGeometry();
      for(const name of ['position','normal','color']){
        const x=a.attributes[name],y=b.attributes[name];
        if(!x||!y)continue;
        const n=new Float32Array(x.array.length+y.array.length);n.set(x.array);n.set(y.array,x.array.length);
        g.setAttribute(name,new T.BufferAttribute(n,x.itemSize));
      }
      const ia=a.index.array,ib=b.index.array,na=a.attributes.position.count,idx=new Uint32Array(ia.length+ib.length);
      idx.set(ia);for(let i=0;i<ib.length;i++)idx[ia.length+i]=ib[i]+na;
      g.setIndex(new T.BufferAttribute(idx,1));
      rolled.set(q,{geometry:g,material:parts.Swivel.material});
    }
    return rolled.get(q);
  };
  const {prepare,restore:releaseRig,aim,bend,rot,euler}=officeStagePose();
  function restore(){releaseRig(actor);actor=null;if(shadow)shadow.visible=false;}
  let shadow;
  function floorShadow(angle,tap,opacity){
    if(!shadow){
      const c=document.createElement('canvas');c.width=c.height=96;
      const g=c.getContext('2d'),fade=g.createRadialGradient(48,48,0,48,48,48);
      fade.addColorStop(0,'#151425');fade.addColorStop(.5,'#151425a0');fade.addColorStop(1,'#15142500');
      g.fillStyle=fade;g.fillRect(0,0,96,96);
      const mat=new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false});
      shadow=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),mat,3);
      shadow.frustumCulled=false;stage.add(shadow);
    }
    shadow.visible=opacity>0;
    shadow.material.opacity=.52*opacity;
    const m=shadow.matrix;
    for(const i of [-1,0,1]){
      const u=i*.355,v=i?(i<0 ? .561-.162*tap:.561):0;
      m.makeRotationY(angle+i*.22).scale(direction.set(i ? .39:1.14,1,i ? .58:1.02));
      m.setPosition(Math.cos(angle)*u+Math.sin(angle)*v,.014,Math.cos(angle)*v-Math.sin(angle)*u);
      shadow.setMatrixAt(i+1,m);
    }
    shadow.instanceMatrix.needsUpdate=true;
  }
  const direction=new T.Vector3();
  // Build a palm coordinate frame from the metacarpals, independent of bone roll.
  const V=T.Vector3,Q=T.Quaternion;
  function palm(f,up){
    const z=f.clone().normalize(),x=up.clone().cross(z).normalize();
    return new Q().setFromRotationMatrix(new T.Matrix4().makeBasis(x,z.clone().cross(x),z));
  }
  function hold(i,b,spine,lean,center,pinch,release,raise,open){
    const upper=b('Arm'),lower=b('ForeArm'),hand=b('Hand'),mid=b('HandMiddle1');
    if(!hand.offset){
      hand.offset=mid.point.clone().sub(hand.point);
      hand.palmInv=palm(hand.offset,b('HandIndex1').point.clone().sub(b('HandPinky1').point)).invert();
    }
    const orientation=palm(new V(-i*(.33-.56*release),.06-.65*release,1),new V(0,1,0)).multiply(hand.palmInv);
    const point=center.clone().add(new V(i*(.181-.007*pinch-.006*i+.015*open+.165*release),i*(.026-.014*pinch)-.145*release,-.016-.17*release));
    const wrist=point.sub(hand.offset.clone().applyQuaternion(orientation));
    const pivot=upper.point.clone().sub(spine.point).applyAxisAngle(new V(1,0,0),lean).add(spine.point);
    const axis=wrist.clone().sub(pivot),a=upper.point.distanceTo(lower.point),c=lower.point.distanceTo(hand.point);
    const dist=T.MathUtils.clamp(axis.length(),Math.abs(a-c)+.001,a+c-.001);axis.normalize();
    const len=(a*a-c*c+dist*dist)/(2*dist);
    const pole=new V(i*(.6+.4*raise),-1,-.32);
    pole.addScaledVector(axis,-pole.dot(axis)).normalize();
    const arm=axis.clone().multiplyScalar(len).addScaledVector(pole,Math.sqrt(Math.max(0,a*a-len*len)));
    const fore=axis.multiplyScalar(dist).sub(arm);
    aim(upper,spine,arm.x,arm.y,arm.z);aim(lower,upper,fore.x,fore.y,fore.z);
    function apply(bone,parentInv,q){
      bone.o.quaternion.copy(bone.inv).multiply(parentInv).multiply(q).multiply(bone.parent).multiply(bone.base);
    }
    apply(hand,lower.inverse,orientation);
    for(const digit of ['Index','Middle','Ring','Pinky','Thumb']){
      let parentInv=orientation.clone().invert();
      for(let j=1;j<=3;j++){
        const ph=b('Hand'+digit+j),thumb=digit==='Thumb';
        if(!ph?.dir)continue;
        // Index fingers bridge the rim, the shorter outer fingers tuck under it.
        const curl=digit==='Index' ? -.116-.026*i
          : digit==='Middle' ? -.016+.01*i+(.052-.042*i)*pinch
          : digit==='Ring' ? .058-.021*i
          : .029-.044*i*pinch-.13*pinch*(1-pinch);
        const angle=([0,.31,.89,1.35][j]+curl+.018*pinch)*(1-release);
        const goal=thumb?new V(-i*.84,.17-.15*pinch,-.26+j*.22-.48*release):new V(-i*Math.sin(angle),-i*.065,Math.cos(angle));
        const q=new Q().setFromUnitVectors(ph.dir.clone().applyQuaternion(orientation),goal.normalize()).multiply(orientation);
        q.slerp(orientation,release*.89);
        apply(ph,parentInv,q);parentInv=q.invert();
      }
    }
  }
  function pose(t,e){
    const bones=actor.stageBones,root=actor.root, s=root.scale.x;
    const stop=smooth(e,0,.14),crush=smooth(e,.205,.405),rise=smooth(e,.61,1.04);
    const tense=pulse(e,.1,.31,.45,.68), drop=pulse(e,.31,.46,.54,.81);
    const side=Math.sin(t*1.63)*.18+.065*Math.sin(t*3.26);
    const bounce=(.5-.5*Math.cos(t*18.5))**2*(1-stop);
    const study=pulse(t%6.6,1.3,1.76,2.85,3.24);
    const squeeze=.22*pulse(t%6.6,1.85,2.18,2.72,3.34)+.32*pulse(t%6.6,4.12,4.36,5,5.48);
    const focus=study*(1-stop)+stop, pinch=squeeze*(1-crush)+crush;
    const lean=.19+.036*Math.sin(t*3)+.11*drop+.16*rise;
    const swivel=yaw+side*(1-stop)-.14*stop;
    floorShadow(swivel,bounce,1-rise);
    const height=(-.494-.009*drop)/s;
    const shift=smooth(e,.59,.97);
    root.rotation.y=swivel;root.position.set(x+Math.sin(swivel)*.22*shift,height*s,z+Math.cos(swivel)*.22*shift);
    bend(bones.Spine,lean,0,0);
    bend(bones.Head,-.19-.32*focus-.09*drop,.09-.05*focus-side,.045*Math.sin(2*t)-.103*focus);
    for(const m of actor.meshes){
      m.material.emissive.setScalar(.16);const keys=m.morphTargetDictionary;
      if(!keys)continue;
      const w=m.morphTargetInfluences;
      const look=pulse(t%6.6,1.16,1.31,2.81,3.03)*(1-stop)+stop;
      w[keys.LeftBrow]=.12+.79*focus-.69*tense;
      w[keys.RightBrow]=-.24*focus+.34*study-.34*tense;
      w[keys.Glance]=.55*pulse(t%6.6,.52,.64,1.14,1.31)-.29*look;
      w[keys.Down]=.72*(1-look);
      w[keys.Narrow]=Math.max(.42*tense+.16*focus,pulse(t%3.27,1.01,1.09,1.13,1.24));
      w[keys.Smirk]=.25+.68*focus;
    }
    const center=new V(.024*Math.sin(t*2)*(1-stop),1.347+.018*Math.sin(t*3)+.13*pulse(e,.1,.31,.54,.75)-.048*drop,.56+.039*tense);
    for(const i of [-1,1]){
      const part=i<0?'Right':'Left',b=k=>bones[part+k];
      const tap=i<0?bounce:0;
      aim(b('UpLeg'),null,i*.445,.044+.129*tap,1);
      aim(b('Leg'),b('UpLeg'),i*.13,-1,.21-.36*tap);
      aim(b('Foot'),b('Leg'),i*.37,-.515-.5*tap,1);
      rot.setFromEuler(euler.set(-lean,0,0));bones.Spine.inverse=rot;
      hold(i,b,bones.Spine,lean,center,pinch,smooth(e,.515,.78),tense,smooth(e,.49,.54));
    }
    const chair=props.Swivel, base=props.Casters, roll=1-(1-smooth(e,.61,1.35))**2;
    chair.rotation.y=swivel+1.92*roll;
    base.position.set(.37*roll,0,-.81*roll);chair.position.copy(base.position);
    chair.position.y=.023*rise+.016*Math.sin(roll*5*Math.PI)*(1-roll);
    const can=props.Buzz,throwT=smooth(e,.68,1.24);
    const anchor=center.clone().applyAxisAngle(new V(0,1,0),swivel);
    anchor.y+=height*s;
    if(e<.53||!props.launch)props.launch=anchor;
    can.position.copy(props.launch).lerp(new V(.65,.103,.64),throwT);
    can.position.y+=1.17*throwT*(1-throwT)+.07*pulse(e,1.24,1.32,1.32,1.43);
    can.rotation.set((.045-.14*drop)*(1-crush)+4.712*throwT,swivel-.16,(.04+.05*Math.sin(t*2))*(1-crush)+.31*throwT);
    crumple(pinch);
    if(e>=.72){
      const blend=smooth(e,.72,1.08),run=smooth(e,.7,end);
      root.position.y*=1-blend;
      root.position.x+=(landing.x-root.position.x)*run;
      root.position.z+=(landing.z-root.position.z)*run;
      const face=Math.atan2(hero.x-landing.x,hero.z-landing.z);
      root.rotation.y+=Math.atan2(Math.sin(face-swivel),Math.cos(face-swivel))*blend;
      if(!actor.current){
        actor.current=actor.actions.Running;
        actor.current.reset().play();
      }
      // Sample the baked stride from the same skeleton, blending out of the seated pose.
      for(const b of Object.values(bones))(b.seat ||= new T.Quaternion()).copy(b.o.quaternion);
      actor.current.time=e-.72;actor.mixer.update(0);
      for(const b of Object.values(bones))b.o.quaternion.slerp(b.seat,1-blend);
      for(const m of actor.meshes)m.morphTargetInfluences?.fill(0);
    }
  }
  function crumple(amount){
    const {Buzz,rest}=props, pos=Buzz.geometry.attributes.position;
    if(props.dent===amount)return;
    props.dent=amount;
    for(let j=0;j<pos.count;j++){
      const x=rest[j*3],y=rest[j*3+1],z=rest[j*3+2];
      const fold=amount*Math.max(0,1-Math.abs(y)*7.2);
      const k=1+fold*(Math.sin(Math.atan2(z,x)*4+y*46)*.31-.35);
      pos.setXYZ(j,x*k+.012*fold,y*(1-.54*amount)+.014*fold*Math.cos(x*45),z*k);
    }
    pos.needsUpdate=true;
  }
  function safe(p){return Math.hypot(hero.x-p.x,hero.z-p.z)>1.48 && room.free(p.x,p.z,.41)&&crowd.reachable(p,.3)}
  function tick(dt,due,absent){
    const distance=Math.hypot(hero.x-x,hero.z-z);
    stage.visible=distance<12;
    if(!stage.visible||failed){
      if(actor)restore();
      return true;
    }
    const set=furniture();
    if(!set)return true;
    if(props!==set){
      if(props)props.group.visible=false;
      props=set;props.group.visible=true;
    }
    if(absent||done){
      if(actor)restore();
      props.Buzz.visible=exit>=0;
      if(exit<0){
        props.Swivel.rotation.y=yaw+.41;
        props.Swivel.position.set(0,0,0);props.Casters.position.set(0,0,0);
      }
      return true;
    }
    props.Buzz.visible=true;
    const r=load('newBoss');
    if(!r)return true;
    if(actor!==r){restore();prepare(r);actor=r;}
    if(due&&exit<0){
      // Outside the current lens, use the regular entrance and its sound cue.
      const screen=new T.Vector3(x,1,z).project(room.camera);
      if(distance>7||Math.abs(screen.x)>1||Math.abs(screen.y)>1)return true;
      landing=[-.42,.38,-1.05].map(dx=>({x:x+dx,z:z+1.13})).find(safe);
      if(!landing)return true;
      exit=0;
    }
    if(exit<0)clock+=dt;
    else{
      if(exit<.27&&exit+dt>=.27)stageNoise(effects,.22,4280,.39);
      if(exit<.65&&exit+dt>=.65)stageNoise(effects,.54,830,.21);
      exit+=dt;
    }
    pose(clock,exit);
    return exit>=end;
  }
  return {tick,preload(){furniture();load('newBoss');},
    depart(b){if(exit<end||!landing||!safe(landing))return false;Object.assign(b,landing);return true},
    commit(){if(exit<0){if(props)props.Buzz.visible=false;stageNoise(effects,.22,4280,.34);}
      done=true;restore()},
    reset(){restore();stage.visible=false;clock=0;done=false;exit=-1;landing=null;if(props)props.group.visible=true},
    get state(){return failed?'fallback':done?'battle':exit>=.62?'leaving':exit>=0?'crush':actor?'seated':'away'}
  };
}
