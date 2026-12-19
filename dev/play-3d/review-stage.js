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
    rig={root,meshes,review:true,current:null,actions:{},arms:[],mixer:new T.AnimationMixer(root),
      act(name){if(name==='Hurt')hurt=.36}};
  }
  function load(){
    if(!task){
      const tier=getQuality()==='high'?'high':'phone';
      task=fetch('models/review-29-'+tier+'.bin').then(r=>{
        if(!r.ok)throw Error(r.status);return r.arrayBuffer();
      }).then(unpack).catch(e=>{failed=true;console.warn('Reception unavailable',e)});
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
    if(!rig&&!failed&&distance<12)load();
    if(!rig)return failed;
    desk.visible=distance<18;
    for(const old of room.scene.userData.reception||[])old.visible=!desk.visible;
    if(absent||done){
      if(!done){root.visible=false;parts.stamp.position.set(-.427,1.139,.748);parts.mark.visible=true}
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
    if(root.visible)pose(Math.floor(clock*12)/12%7,exit);
    return exit>=1.69;
  }
  function battle(dt,a,b){
    const p=parts,wind=a.state==='telegraph',rush=a.state==='attack',down=b.dying?ease(b.t,.14,1.4):0;
    step+=dt*(rush?19:10);
    const stride=wind||b.dying?0:Math.sin(step),lift=.052*Math.abs(stride)-(wind ? .078:0);
    hurt=Math.max(0,hurt-dt);
    root.rotation.x=1.54*down;root.position.y=lift+.29*down;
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
    commit(){done=true;parts.stamp.position.set(-.427,1.139,.748);parts.mark.visible=true;parts.bell.rotation.z=0},
    reset(){clock=step=hurt=0;exit=-1;done=false;landing=null;root.visible=false;root.rotation.set(0,0,0);
      if(rig)for(const m of rig.meshes)m.material.emissive.setScalar(0)}
  };
}
