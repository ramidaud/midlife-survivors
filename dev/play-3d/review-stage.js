// Reception. The stamp, paper and bell stay with the counter when the actor leaves.
function reviewStage({room,hero,getQuality,crowd,effects}){
  const T=THREE, x=4.9,z=-6.92, root=new T.Group(), desk=new T.Group(), parts={};
  const down=new T.Vector3(0,-1,0), axis=new T.Vector3();
  const ease=(v,a,b)=>{const u=Math.min(1,Math.max(0,(v-a)/(b-a)));return u*u*(3-2*u)};
  const pulse=(t,a,b,c,d)=>ease(t,a,b)-ease(t,c,d);
  let rig,task,failed=false,clock=0,exit=-1,done=false,landing,step=0,hurt=0;
  root.name='Performance Review';desk.name='Reception';
  desk.position.set(x,0,z);root.visible=desk.visible=false;
  room.scene.add(desk,root);

  // Studio 32. Bone directions are expressed in actor coordinates.
  const classic=new URLSearchParams(location.search).get('cast')==='29';
  let actor, lastPose=-1;
  function dress(scene){
    const V=T.Vector3,Q=T.Quaternion, X=new V(1,0,0),Y=new V(0,1,0),Z=new V(0,0,1);
    const bones={},world={},rest={},at={},scale=2.29;
    scene.scale.setScalar(scale);scene.updateMatrixWorld(true);
    let skin;
    scene.traverse(o=>{
      if(o.isSkinnedMesh){skin=o;o.frustumCulled=false;o.castShadow=o.receiveShadow=true;}
      if(!o.isBone)return;
      const key=o.name.replace(/^mixamorig:?/,'');
      bones[key]=o;world[key]=o.getWorldQuaternion(new Q());rest[key]=o.quaternion.clone();
      at[key]=o.getWorldPosition(new V());
    });
    if(!skin||!bones.Head)throw Error('Unexpected Tripo skeleton');
    const eyes=['A','B'].map(k=>{
      const bead=scene.getObjectByName('Bead'+k),brow=scene.getObjectByName('Felt'+k);
      return {bead,brow,origin:bead.position.clone(),size:bead.scale.clone(),home:brow.position.clone(),angle:brow.quaternion.clone()};
    });
    const turn=(key,axis,r)=>bones[key].quaternion.copy(rest[key]).multiply(new Q().setFromAxisAngle(axis.clone().applyQuaternion(world[key].clone().invert()),r));
    function absolute(key,parent,rotation){
      bones[key].quaternion.copy(rest[key]).premultiply(world[parent].clone().invert().multiply(rotation).multiply(world[parent]));
    }
    // Each wrist is positioned from the grip, with a fixed length upper arm and forearm.
    function reach(side,target,orientation,curl){
      const arm=side+'Arm',fore=side+'ForeArm',hand=side+'Hand',i=side==='Right'?-1:1;
      const a=at[arm],u=at[fore].clone().sub(a),v=at[hand].clone().sub(at[fore]);
      const ray=target.clone().sub(a),l=u.length(),r=v.length(),d=T.MathUtils.clamp(ray.length(),Math.abs(l-r)+.002,l+r-.001);
      ray.normalize();
      const pole=new V(i*.74,-.72,-.64);pole.addScaledVector(ray,-pole.dot(ray)).normalize();
      const h=(l*l-r*r+d*d)/(2*d),bend=ray.clone().multiplyScalar(h).addScaledVector(pole,Math.sqrt(Math.max(0,l*l-h*h)));
      const upper=new Q().setFromUnitVectors(u.normalize(),bend.clone().normalize());
      const lower=new Q().setFromUnitVectors(v.normalize(),ray.multiplyScalar(d).sub(bend).normalize());
      absolute(arm,side+'Shoulder',upper);
      absolute(fore,arm,upper.clone().invert().multiply(lower));
      absolute(hand,fore,lower.clone().invert().multiply(orientation));
      for(const [finger,f] of [['Index',.6492],['Middle',.8404],['Ring',1.064],['Pinky',1.3524]]){
        for(let n=1;n<=3;n++)turn(hand+finger+n,Z,-i*[0,.29,.44,.33][n]*f*curl);
      }
      turn(hand+'Thumb1',X,i===1?-.834:-.533*curl);
      if(i<0)bones[hand+'Thumb1'].quaternion.multiply(new Q().setFromAxisAngle(Y.clone().applyQuaternion(world[hand+'Thumb1'].clone().invert()),.5256*curl));
      turn(hand+'Thumb2',Z,-i*.1084*curl);
    }
    // Hold the rigid board with the head bone. Darts lead the brow and the head.
    function expression(read,side,browLift,press,blink,nod,tilt){
      for(let j=0;j<2;j++){
        const {bead,brow,origin,size,home,angle}=eyes[j],raise=j===0?browLift:read*.14;
        const up=.023*raise-.007*press;
        bead.position.copy(origin).add(new V(-.012*side,-.006*read,.001*read).applyQuaternion(world.Head.clone().invert()));
        bead.scale.copy(size);bead.scale.y*=1-.91*blink;
        brow.position.copy(home).add(new V(0,up,-.156*up).applyQuaternion(world.Head.clone().invert()));
        brow.quaternion.copy(angle).multiply(new Q().setFromAxisAngle(Z,(j===0?1:-1)*raise*.25));
      }
      const head=new Q().setFromEuler(new T.Euler(nod,-.19*tilt,.09*tilt-.038*press,'YXZ'));
      absolute('Head','Neck',head);
    }
    const handRot=(rx,ry,rz)=>new Q().setFromEuler(new T.Euler(rx,ry,rz,'YZX'));
    function work(t,e){
      const p=parts,F=ease(e,0,.32),letgo=ease(e,.4,.77),air=ease(e,.68,1.69),hop=4*air*(1-air);
      const strike=pulse(t,.63,.84,.99,1.29)+pulse(t,1.99,2.16,2.31,2.59);
      const slide=(pulse(t,1.22,1.46,1.53,1.92)+pulse(t,2.61,2.91,2.98,3.36))*(1-F);
      const ink=pulse(t,5.18,5.72,6.26,6.91)*(1-F);
      const dip=pulse(t,5.73,5.93,6.11,6.31)*(1-F);
      const check=pulse(t,3.13,3.27,4.99,5.16)*(1-F);
      const tilt=pulse(t,3.27,3.74,4.9,5.41)*(1-F);
      const cock=pulse(t,3.54,3.94,4.72,5.12)*(1-F);
      const blink=pulse(t,1.08,1.167,1.25,1.36)+pulse(t,4.59,4.67,4.75,4.89);
      const hit=strike*(1-F)+F,release=letgo;
      const lift=(.129+.032*Math.sin(t*3.8)+.056*slide-.074*check)*(1-hit)*(1-dip);
      const sx=-.421-.391*ink,sy=1.131+lift+.08*ink,sz=.564-.025*ink;
      p.stamp.position.set(sx,sy,sz);
      p.form.position.set(-.26+.255*slide,1.12,.61);
      p.form.rotation.y=.105*slide;
      p.mark.position.set(-.421+.255*slide,1.136,.564+.018*slide);p.mark.rotation.y=.105*slide;
      p.mark.visible=F===1||(!F&&((t>=.84&&t<1.49)||(t>=2.16&&t<2.94)));
      const crouch=.048*pulse(e,.3,.51,.56,.72);
      scene.position.set(-.186*ink,0,.118*(1-release));
      expression((1-check)*(1-release),check,cock,hit*(1-release),blink,
        .105*(1-tilt)+.082*hit-.145*tilt-.14*release+.014*Math.sin(5*t),tilt);
      const stampWrist=new V(sx-.139-scene.position.x,sy+.2619+crouch,sz-.182-scene.position.z);
      stampWrist.lerp(new V(-.63,1.03+.49*hop,.27),release);
      stampWrist.x-=.11*Math.sin(Math.PI*release);
      stampWrist.y+=.19*Math.sin(Math.PI*release);
      reach('Right',stampWrist,handRot(-1.53+.76*release,.11,-.065),.98-.82*ease(e,.33,.55));
      const ring=pulse(e,0,.26,.38,.75);
      const paperWrist=new V(.274+.19*slide-.56*scene.position.x,1.236+.026*Math.sin(Math.PI*slide)+crouch,.202+.015*slide);
      paperWrist.lerp(new V(.712,1.524+crouch,.32),ring);
      paperWrist.y+=.052*Math.sin(Math.PI*ring);
      paperWrist.lerp(new V(.61,1.08+.47*hop,.25),release);
      reach('Left',paperWrist,handRot(-1.29+.68*release,-.78+.58*release+.945*ring,1.28-.97*release),.045+.036*slide);
      turn('LeftUpLeg',X,.54*hop);turn('RightUpLeg',X,-.57*hop);
      turn('LeftLeg',X,.46*hop);turn('RightLeg',X,.74*hop);
    }
    function fight(stride,wind,rush,down,step,hurt){
      scene.position.set(0,0,0);
      expression(0,0,wind ? .64:0,rush?1:0,pulse(step%32,21,21.6,22,23),rush ? .24:wind?-.13:-hurt,.13*Math.sin(step*.35));
      for(const side of ['Left','Right']){
        const sign=side==='Right'?-1:1,swing=stride*sign;
        turn(side+'UpLeg',X,.6*swing);
        turn(side+'Leg',X,.4*Math.max(0,-swing));
        reach(side,new V(sign*(.585+.19*down),.895+(wind ? .26:0)+.32*down,.14+.23*swing+(rush ? .18:0)),handRot(-.52-.48*swing,0,0),wind||rush ? .78:.27);
      }
    }
    return {work,fight,skin,scene};
  }

  // Each pivot contains positions, normalized byte normals and linear colors, then triangle indices.
  function unpack(data){
    const size=new DataView(data).getUint32(0,true);
    const rows=JSON.parse(new TextDecoder().decode(new Uint8Array(data,4,size)));
    let offset=4+size;
    const meshes=[];
    for(const [name,parent,a,b,c,n,count] of rows){
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.BufferAttribute(new Float32Array(data,offset,3*n),3));offset+=12*n;
      g.setAttribute('normal',new T.BufferAttribute(new Int8Array(data,offset,3*n),3,true));offset+=3*n;
      g.setAttribute('color',new T.BufferAttribute(new Uint8Array(data,offset,3*n),3,true));offset+=3*n;
      g.setIndex(new T.BufferAttribute(new Uint16Array(data,offset,count),1));offset=(offset+2*count+3)&~3;
      const prop=['counter','form','mark','bell','stamp'].includes(name);
      const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:name==='bell' ? .27 : .78,metalness:name==='bell' ? .62 : .04});
      const m=parts[name]=new T.Mesh(g,mat);
      m.name=name;m.position.set(a,b,c);m.castShadow=m.receiveShadow=true;
      (parent?parts[parent]:prop?desk:root).add(m);
      if(!prop)meshes.push(m);
    }
    if(actor){
      for(const child of root.children)child.visible=false;
      root.add(actor.scene);
      meshes.length=0;meshes.push(actor.skin);
      parts.counter.position.z=.70;
    }
    rig={root,meshes,review:true,current:null,actions:{},arms:[],mixer:new T.AnimationMixer(root),
      act(name){if(name==='Hurt')hurt=.36}};
  }
  function load(){
    if(!task){
      const tier=getQuality()==='high'?'high':'phone';
      const table=fetch((classic?'models/review-29-':'models/reception-32-')+tier+'.bin').then(r=>{
        if(!r.ok)throw Error(r.status);return r.arrayBuffer();
      });
      const model=classic?null:new T.GLTFLoader().loadAsync('models/review-32-'+tier+'.glb');
      task=Promise.all([table,model]).then(([data,g])=>{
        if(g)actor=dress(g.scene);
        unpack(data);
      }).catch(e=>{failed=true;console.warn('Reception unavailable',e)});
    }
    return rig;
  }
  function sleeve(m,start,end,length){
    axis.subVectors(end,start);
    m.position.copy(start);m.scale.y=axis.length()/length;
    m.quaternion.setFromUnitVectors(down,axis.normalize());
  }
  const shoulder=new T.Vector3(),elbow=new T.Vector3();
  function arm(i,a,b,c,lift){
    const side=i<0?'L':'R',hand=parts['hand'+side];
    shoulder.set(i*.475,1.275+lift,0);
    elbow.set(i*(.629+.04*c),1.02+lift+.42*(b-1),c*.38-.023);
    hand.position.set(a,b,c);
    sleeve(parts['arm'+side],shoulder,elbow,.32);
    sleeve(parts['sleeve'+side],elbow,hand.position,.392);
  }
  function look(t,glare,nod){
    const p=parts;
    p.face.rotation.set(nod,-.27*glare,.032*Math.sin(t*2));
    p.eyes.position.x=-.026*glare;
    p.eyes.position.y=.153+.032*glare;
    p.eyes.scale.y=1-.94*pulse(t%3.7,2.64,2.7,2.75,2.85);
    p.browL.position.y=.286+.073*glare;p.browL.rotation.z=-.19*glare;
    p.browR.rotation.z=.13*glare;
  }
  function ding(){
    const ac=effects.ac;
    if(!ac||effects.muted||ac.state!=='running')return;
    for(const hz of [1270,2531,3580]){
      const o=ac.createOscillator(),g=ac.createGain(),now=ac.currentTime;
      o.frequency.value=hz;g.gain.value=.033;g.gain.exponentialRampToValueAtTime(.0001,now+.71);
      o.connect(g);g.connect(effects.bus||ac.destination);o.start();o.stop(now+.72);
    }
  }
  function pose(t,e){
    const p=parts,finish=ease(e,0,.32),jump=ease(e,.68,1.69),release=ease(e,.44,.83);
    const hit=pulse(t,.64,.86,1,1.28)+pulse(t,2,2.16,2.3,2.6);
    const slide=pulse(t,1.26,1.49,1.51,1.91)+pulse(t,2.65,2.93,3,3.32);
    const pad=pulse(t,5.3,5.78,6.28,6.92)*(1-finish);
    const rise=(.181*(1-hit)+.071*Math.sin(t*4)*(1-hit))*(1-finish);
    const glare=pulse(t,3.15,3.48,4.95,5.52)*(1-finish);
    const hop=4*jump*(1-jump),dx=landing?landing.x-x:0,dz=landing?landing.z-z:0;
    root.position.set(x+dx*jump,2.03*hop-.048*pulse(e,.29,.53,.54,.69),z+dz*jump);
    root.rotation.y=jump*Math.atan2(hero.x-root.position.x,hero.z-root.position.z);
    p.form.position.x=-.333+.56*slide*(1-finish);
    p.form.rotation.y=.14*slide*(1-finish);
    p.mark.visible=finish===1||(!finish&&((t>=.86&&t<1.26)||(t>=2.16&&t<2.65)));
    p.stamp.position.set(-.427-.823*pad,1.139+rise*(1-pad)+.071*pad,.748-.048*pad);
    p.bell.rotation.z=e>0 ? .24*Math.sin(44*(e-.32))*pulse(e,.31,.35,.4,.74):0;
    if(actor){actor.work(t,e);return;}
    p.spring.rotation.x=.18*(hit+pulse(e,.33,.41,.42,.69));
    look(t,glare,.108*(1-glare)+.105*(hit+finish)-.19*release);
    arm(-1,p.stamp.position.x-.086,1.414+(p.stamp.position.y-1.144)+release*(.435*hop-.56),.72-.56*release,0);
    const reach=(1-slide)*(1-finish);
    arm(1,.148+.55*slide*(1-finish)+.48*finish,1.27+.11*reach+.43*hop-.42*release,.65-.47*release,0);
    p.legL.rotation.x=-.58*hop;p.legR.rotation.x=.59*hop;
  }
  function chooseLanding(){
    for(const dx of [.62,-.62,1.48,-1.48,0]){
      const b={x:x+dx,z:z+2.02};
      if(Math.hypot(hero.x-b.x,hero.z-b.z)>1.6&&room.free(b.x,b.z,.41)&&crowd.reachable(b,.3))return b;
    }
  }
  function tick(dt,due,absent){
    const distance=Math.hypot(hero.x-x,hero.z-z);
    if(!rig&&!failed&&!absent&&distance<12)load();
    if(!rig)return failed;
    desk.visible=distance<18;
    for(const old of room.scene.userData.reception||[])old.visible=!desk.visible;
    if(absent||done){
      if(!done){root.visible=false;parts.stamp.position.set(...(actor?[-.421,1.131,.564]:[-.427,1.139,.748]));parts.mark.visible=true}
      return true;
    }
    root.visible=desk.visible;
    if(due&&exit<0){
      if(distance>8||!(landing=chooseLanding()))return true;
      exit=0;
    }
    if(exit<0)clock+=dt;
    else{
      if(exit<.32&&exit+dt>=.32)ding();
      exit+=dt;
    }
    const frame=Math.floor(clock*12)%84;
    if(root.visible&&(exit>=0||frame!==lastPose)){
      pose(frame/12,exit);
      lastPose=frame;
    }
    return exit>=1.69;
  }
  function battle(dt,a,b){
    const p=parts,wind=a.state==='telegraph',rush=a.state==='attack',down=b.dying?ease(b.t,.14,1.4):0;
    step+=dt*(rush?19:10);
    const stride=wind||b.dying?0:Math.sin(step),lift=.052*Math.abs(stride)-(wind ? .078:0);
    hurt=Math.max(0,hurt-dt);
    root.rotation.x=1.54*down;root.position.y=lift+.29*down;
    if(actor){actor.fight(stride,wind,rush,down,step,hurt);return;}
    look(step/10,wind?1:0,(rush ? .255:wind?-.19:0)-hurt+.12*Math.sin(step)*down);
    p.spring.rotation.x=.12*Math.sin(step*2);
    for(const i of [-1,1]){
      p[i<0?'legL':'legR'].rotation.x=.61*i*stride;
      arm(i,i*(.63+.25*down),.836+(wind ? .255:0)+.41*down,.157+.29*i*stride+(rush ? .265:0),0);
    }
  }
  return {tick,load,battle,get failed(){return failed},
    get lift(){return exit>=0&&!done?root.position.y:0},
    get state(){return failed?'fallback':done?'battle':exit>=.68?'leaving':exit>=0?'press':rig?'idle':'loading'},
    depart(b){if(!landing||Math.hypot(hero.x-landing.x,hero.z-landing.z)<1.2)return false;
      Object.assign(b,landing);return true},
    commit(){done=true;parts.stamp.position.set(...(actor?[-.421,1.131,.564]:[-.427,1.139,.748]));parts.mark.visible=true;parts.bell.rotation.z=0},
    reset(){lastPose=-1;clock=step=hurt=0;exit=-1;done=false;landing=null;root.visible=false;root.rotation.set(0,0,0);
      if(rig)for(const m of rig.meshes)m.material.emissive.setScalar(0)}
  };
}
