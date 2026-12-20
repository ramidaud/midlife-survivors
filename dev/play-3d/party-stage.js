// Holiday Party rehearsal in the break room. Chair and hat pivots live in the row's frame.
function partyStage({room,hero,loader,getQuality,load,crowd,effects}){
  const T=THREE,x=-21.7,z=2.17,yaw=-.61,end=1.88;
  const {prepare,restore,aim,bend,rot,euler}=officeStagePose();
  const stage=new T.Group(),sets=new Map();
  stage.name='Dress rehearsal';stage.position.set(x,0,z);stage.rotation.y=yaw;
  room.scene.add(stage);
  const smooth=(t,a,b)=>{const u=T.MathUtils.clamp((t-a)/(b-a),0,1);return u*u*(3-2*u)};
  const pulse=(t,a,b,c,d)=>smooth(t,a,b)*(1-smooth(t,c,d));
  let clock=0,exit=-1,done=false,actor,props,landing,failed=false,trim;
  function furniture(){
    const q=getQuality();
    if(!sets.has(q)){
      sets.set(q,null);
      loader.loadAsync('models/rehearsal'+(q==='high'?'-high':'')+'.glb?v=449').then(g=>{
        const group=g.scene,parts={group};
        group.traverse(o=>{
          if(!o.isMesh)return;
          o.castShadow=o.receiveShadow=true;o.material.roughness=.79;parts[o.name]=o;
        });
        for(let j=0;j<3;j++){
          const seat=parts['Seat'+j],hat=parts['Hat'+j];
          seat.position.set(.844+.726*j,0,.425-.076*j);
          seat.rotation.y=-.12*j;
          hat.position.copy(seat.position);
          hat.position.y=1.02;hat.position.z-=.23;
          hat.rotation.z=[.54,-.09,.067][j];
        }
        parts.Confetti.position.set(.45,0,.12);
        group.visible=false;stage.add(group);sets.set(q,parts);
      }).catch(e=>{failed=true;console.warn('Break room rehearsal unavailable',e)});
    }
    return sets.get(q);
  }
  // Lend the existing model to the projectile batch without loading the actor.
  room.swivelSeat=()=>furniture()?.Seat0;
  // One draw for the foil. A curved cord joins the hands. Each paper strip twists independently.
  function garland(){
    const count=112,geometry=new T.BufferGeometry(),positions=new T.BufferAttribute(new Float32Array(count*12),3);
    const colors=[],indices=[],palette=[0xfac766,0xb55622,0xffe6ac,0xf08a35,0x964027];
    for(let i=0;i<count;i++){
      const c=new T.Color(palette[(i*7+Math.floor(i/4))%5]).convertSRGBToLinear();
      for(let j=0;j<4;j++)colors.push(c.r,c.g,c.b);
      const a=4*i;
      indices.push(a,a+1,a+2,a+1,a+3,a+2);
    }
    geometry.setAttribute('position',positions);geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    geometry.setIndex(indices);
    const mesh=new T.Mesh(geometry,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));
    mesh.frustumCulled=false;stage.add(mesh);
    const l=new T.Vector3(),r=new T.Vector3(),thumb=new T.Vector3();
    function grip(b,side,target){
      b[side+'HandMiddle2'].o.getWorldPosition(target);
      b[side+'HandThumb3'].o.getWorldPosition(thumb);
      stage.worldToLocal(target.lerp(thumb,.45));
    }
    return {mesh,update(b,t,taut,release){
      grip(b,'Right',l);
      grip(b,'Left',r);
      const close=Math.max(0,1-l.distanceTo(r));
      for(let j=0;j<count;j++){
        const u=j/(count-1),sag=Math.sin(u*Math.PI);
        const x=T.MathUtils.lerp(l.x,r.x,u),y=T.MathUtils.lerp(l.y,r.y,u)-sag*(.095+close*.55)*(1-taut);
        const z=T.MathUtils.lerp(l.z,r.z,u)+.095*sag;
        const a=j*2.4+.52*Math.sin(t*6+u*11),radius=.036+.036*(.5+.5*Math.sin(j*23));
        const cx=T.MathUtils.lerp(x,.74+1.47*u,release);
        const cy=T.MathUtils.lerp(y,1.025-.31*Math.abs(Math.sin(u*2*Math.PI)),release)+.32*release*(1-release);
        const cz=T.MathUtils.lerp(z,.289-.15*u,release);
        for(let k=0;k<4;k++){
          const h=(k<2?-1:1)*radius,w=(k%2?1:-1)*.018;
          positions.setXYZ(j*4+k,cx+w+h*Math.cos(a)*.45,cy+h*Math.sin(a),cz+h*Math.cos(a));
        }
      }
      positions.needsUpdate=true;
    }};
  }
  function pose(t,e){
    const b=actor.stageBones,root=actor.root,cycle=t%4.08;
    const attention=smooth(e,0,.24),tight=pulse(e,.08,.34,.53,.78);
    const come=pulse(e,.52,.76,1.14,1.33),go=smooth(e,1.06,end);
    const check=pulse(cycle,.16,.53,2.13,2.76)*(1-attention);
    const fix=pulse(cycle,.55,1.02,1.6,2.1)*(1-attention);
    const straighten=smooth(cycle,1.03,1.48),slip=smooth(cycle,2.43,2.96);
    const nod=.045*Math.sin(t*6),beat=Math.sin(t*4.4);
    const turn=.16*check-.15*attention;
    root.rotation.y=yaw+turn;
    root.position.set(x,0,z);
    const tilt=-.094*fix+.038*beat*(1-attention);
    bend(b.Spine,.045+.076*fix,0,tilt);
    const turnHead=.69*check+.08*beat-.27*attention;
    bend(b.Neck,0,.34*turnHead,0);
    bend(b.Head,nod+.11*check-.105*attention,.66*turnHead,-.08*beat+.11*check);
    for(const m of actor.meshes){
      const w=m.morphTargetInfluences,k=m.morphTargetDictionary;
      if(!w)continue;
      w[k.Squint]=Math.max(.48*fix,pulse(cycle,2.86,2.96,3.02,3.13));
      w[k.Skeptical]=.6*check+.34*come;
      if(k.Glance!==undefined)w[k.Glance]=smooth(cycle,.13,.39)*(1-smooth(cycle,3.22,3.58))*(1-attention);
      w[k['Big grin']]=.35+.55*come-.31*pulse(cycle,2.85,3.1,3.72,4.06)*(1-attention);
      w[k.Surprise]=.83*pulse(cycle,2.93,3.19,3.45,3.77)*(1-attention);
    }
    // The left sleeve reaches along the row. The right index curls twice to cue the dancers.
    b.Spine.inverse=rot.setFromEuler(euler.set(.045+.076*fix,0,tilt)).invert();
    for(const i of [-1,1]){
      const side=i<0?'Right':'Left',part=k=>b[side+k];
      const reach=i>0?fix:0,call=i<0?come:0;
      const upper=part('Arm'),lower=part('ForeArm'),hand=part('Hand');
      const sway=.15*Math.sin(4.4*t+i*.63)*(1-attention);
      aim(upper,b.Spine,i*(.65+reach+.56*tight),-.88+.76*reach+.46*tight+.6*call,.47+sway*(1-reach)+.33*reach*(1-straighten));
      aim(lower,upper,i*(-.3+1.43*reach+1.4*tight),.44+sway*(1-reach)-.31*reach+.52*call,.95-.69*reach+.51*reach*(1-straighten)-.21*tight);
      aim(hand,lower,i*(-.65+1.21*reach+1.28*tight),.1-.34*reach+1.4*call,1-.65*reach-.68*call);
      bend(part('HandThumb2'),0,i*.09,-i*(.12+.10*tight-.08*call));
      for(const finger of ['Index','Middle','Ring','Pinky']){
        const grip=finger==='Index'?.16:finger==='Middle'?.22:finger==='Ring'?.26:.30;
        const curl=finger==='Index' ? .28+.46*Math.sin(23*e):.96;
        for(const j of [1,2,3]){
          const joint=part('Hand'+finger+j);
          if(joint)bend(joint,0,0,-i*((grip+.14*tight)*(1-call)+call*curl)*(j===2?1.16:j===3?.70:1));
        }
      }
    }
    const angle=.54*(1-straighten+slip)+.073*Math.sin(29*(cycle-2.96))*pulse(cycle,2.91,2.96,3,3.46);
    props.Hat0.rotation.z=T.MathUtils.lerp(angle,.54,attention);
    trim.mesh.visible=true;trim.update(b,t+Math.max(0,e),tight,smooth(e,.64,1.24));
    if(e>1.06){
      if(!actor.current){actor.current=actor.actions.Conga;actor.current.reset().play();}
      const blend=smooth(e,1.06,1.42);
      for(const joint of Object.values(b))(joint.seat ||= new T.Quaternion()).copy(joint.o.quaternion);
      actor.current.time=e-1.06;actor.mixer.update(0);
      for(const joint of Object.values(b))joint.o.quaternion.slerp(joint.seat,1-blend);
      for(const m of actor.meshes)m.morphTargetInfluences?.fill(0);
      root.position.x+=(landing.x-x)*go;root.position.z+=(landing.z-z)*go;
      const face=Math.atan2(hero.x-landing.x,hero.z-landing.z);
      root.rotation.y+=Math.atan2(Math.sin(face-root.rotation.y),Math.cos(face-root.rotation.y))*blend;
    }
  }
  function safe(p){
    return Math.hypot(hero.x-p.x,hero.z-p.z)>1.55&&room.free(p.x,p.z,.42)&&crowd.reachable(p,.3);
  }
  function clear(){restore(actor);actor=null;if(trim)trim.mesh.visible=done&&exit>=end;}
  function tick(dt,due,absent){
    const distance=Math.hypot(hero.x-x,hero.z-z);
    stage.visible=distance<12;
    if(!stage.visible||failed){if(actor)clear();return true;}
    const set=furniture();
    if(!set)return true;
    if(props!==set){
      if(props)props.group.visible=false;
      props=set;props.group.visible=true;
    }
    if(absent||done){if(actor)clear();return true;}
    const r=load('holidayParty');
    if(!r)return true;
    if(!trim)trim=garland();
    if(actor!==r){clear();prepare(r);actor=r;}
    if(due&&exit<0){
      // Outside the current lens, use the regular entrance and its sound cue.
      const screen=new T.Vector3(x,1,z).project(room.camera);
      if(distance>7||Math.abs(screen.x)>1||Math.abs(screen.y)>1)return true;
      landing=[-.58,-1.16,.18].map(dx=>({x:x+dx,z:z+1.15})).find(safe);
      if(!landing)return true;
      exit=0;
    }
    if(exit<0)clock+=dt;
    else{
      if(exit<.26&&exit+dt>=.26)stageNoise(effects,.24,8400,.19);
      if(exit<.69&&exit+dt>=.69)stageNoise(effects,.32,6800,.13);
      exit+=dt;
    }
    pose(clock,exit);return exit>=end;
  }
  return {tick,preload(){furniture();load('holidayParty');},
    depart(b){if(exit<end||!landing||!safe(landing))return false;Object.assign(b,landing);return true},
    commit(){if(exit<0)stageNoise(effects,.24,8400,.19);done=true;clear()},
    reset(){done=false;clock=0;exit=-1;landing=null;clear();stage.visible=false;},
    get state(){return failed?'fallback':done?'battle':exit>=1.06?'leaving':exit>=0?'beckon':actor?'rehearsing':'away'}
  };
}
