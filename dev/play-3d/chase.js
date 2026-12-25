// Cart chase with TJ and Derek. Uses their own rigged models (models/interns/phone/<id>.glb) when present;
// until Rami's Meshy models land it falls back to labeled Coach/Ben stand-ins. The 2D Lounge cart chase is separate.
// Builds the cart, TJ and Derek (hidden until placed). Used only by the cart lab.
async function buildInternCart(loader,clipName='Running'){
  const T=THREE,root=new T.Group(),mixers=[];
  const make=(w,h,d,x,y,z,c)=>{
    const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshToonMaterial({color:c}));
    m.position.set(x,y,z);root.add(m);return m;
  };
  for(const x of [-.45,.45])for(const z of [-.25,.25]){
    make(.055,.78,.055,x,.51,z,0x293150);
    make(.1,.15,.15,x,.1,z,0x19233b);
  }
  make(1.08,.5,.65,0,.45,0,0x467e79);make(1.17,.09,.74,0,.76,0,0xe4c999);
  for(const x of [-.34,0,.34])make(.2,.19,.19,x,.89,0,0xfff0cf);
  const labels=['TJ','DEREK'];let anyStandIn=false;
  await Promise.all(['tj','derek'].map(async(id,i)=>{
    let g,standIn=false;
    try{g=await loader.loadAsync('models/interns/phone/'+id+'.glb');}
    catch(e){standIn=anyStandIn=true;g=await loader.loadAsync('models/heroes/phone/'+(i?'ben':'coach')+'.glb');}
    const body=g.scene;applyArtieLook(body);
    const b=new T.Box3().setFromObject(body);
    body.scale.setScalar(1.48/(b.max.y-b.min.y));
    body.position.set(i?.5:-.5,-b.min.y*body.scale.x,-.63);root.add(body);
    const mixer=new T.AnimationMixer(body);
    mixer.clipAction(T.AnimationClip.findByName(g.animations,clipName)||g.animations[0]).play();mixers.push(mixer);
    if(!standIn)return;
    const c=document.createElement('canvas');c.width=256;c.height=80;
    const ctx=c.getContext('2d');ctx.fillStyle='#171c35';ctx.fillRect(0,0,256,80);
    ctx.fillStyle='#fff0cf';ctx.font='bold 42px sans-serif';ctx.textAlign='center';ctx.fillText(labels[i],128,54);
    const tag=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(c)}));
    tag.scale.set(.84,.27,1);tag.position.set(i?.63:-.63,1.81,-.64);root.add(tag);
  }));
  return {root,mixers,anyStandIn};
}

window.createCartTest=async function({loader,scene,hero,run,trace,effects}){
  const T=THREE,C=INTERNS.chase;
  const {root,mixers,anyStandIn}=await buildInternCart(loader);
  root.position.set(0,0,-1.5);
  scene.add(root);
  const route=[[0,6],[-3,6],[-3,-2],[3,-2],[3,6]];
  let leg=0,state='waiting',hits=0,until=0;
  function end(result){
    state=result;root.visible=false;trace(result,{hits,hp:hero.hp});
    run.router.story(result==='caught'?'SPECIAL DELIVERY':'MISSED DELIVERY',
      hits?'Two hits on us. Call it an unpaid internship.':'That meeting could have been a sprint.',run.seconds);
  }
  function tick(dt){
    if(!root.visible)return;
    if(state==='waiting'){
      run.router.story(anyStandIn?'TJ + DEREK · STAND-INS':'TJ + DEREK','Catch the cart! Hold S + D to chase.',run.seconds);
      state='running';
    }
    const p=root.position,dist=Math.hypot(hero.x-p.x,hero.z-p.z);
    if(dist<=C.catchRadius/OFFICE.pixels+.56){
      hero.hp=Math.min(hero.maxHp,hero.hp+Math.max(C.healMin,Math.floor(hero.maxHp*C.healFrac)));
      hits=C.shieldHits;until=run.seconds+C.shieldMs/1000;effects.ding();return end('caught');
    }
    if(run.seconds>=C.giveUpMs/1000)return end('escaped');
    if(run.seconds<.7)return;
    const [x,z]=route[leg],d=Math.hypot(x-p.x,z-p.z);
    const speed=((hero.speed||OFFICE.player.speed)*(hero.treat?.speed||1))/OFFICE.pixels*(dist>C.slowAfterPx/OFFICE.pixels?C.slowMult:C.speedMult);
    const k=Math.min(1,dt*speed/(d||1));
    root.rotation.y=Math.atan2(x-p.x,z-p.z);
    p.x+=(x-p.x)*k;p.z+=(z-p.z)*k;
    if(k===1)leg=(leg+1)%route.length;
    for(const m of mixers)m.update(dt*speed*.48);
  }
  return {tick,get state(){return state},absorb(){
    if(!hits||run.seconds>=until)return false;
    trace('blocked',{remaining:--hits});effects.ding();return true;
  }};
};

// One instance of each intern. When the cashier runs out, the other covers the counter.
async function loadOfficeInterns(loader,quality,fitTexture){
  async function hire(person){
    const id=person.id;
    const file='models/heroes/'+quality+'/'+id+'15.glb';
    const model=await loader.loadAsync(file).catch(()=>loader.loadAsync('models/interns/phone/'+id+'.glb'));
    const body=model.scene;
    body.updateMatrixWorld(true);
    const bounds=new THREE.Box3().setFromObject(body);
    body.scale.setScalar(1.6/(bounds.max.y-bounds.min.y));
    body.name=person.name;
    body.traverse(o=>{
      if(!o.isMesh)return;
      o.frustumCulled=false;
      o.material.skinning=!!o.isSkinnedMesh;
      o.material.morphTargets=!!o.morphTargetInfluences;
      applyCastSurface(o,id);
      if(quality==='phone')fitTexture?.(o.material.map,512);
    });
    const mixer=new THREE.AnimationMixer(body);
    function pose(name){
      mixer.stopAllAction();
      const clip=THREE.AnimationClip.findByName(model.animations,name)||model.animations[0];
      mixer.clipAction(clip).reset().play();mixer.update(0);
    }
    return {person,body,mixer,pose,ground:-bounds.min.y*body.scale.x};
  }
  const people=[];
  // Avoid decoding two skinned GLBs and their texture sets simultaneously.
  if(quality==='phone')for(const person of INTERNS.roster)people.push(await hire(person));
  else people.push(...await Promise.all(INTERNS.roster.map(hire)));
  return {people,runner:null,cover:null};
}

// The solo chase shares its timing, roster, catches and rewards with src/interns.js.
window.createInternRun=async function({staff,scene,camera,room,hero,run,bosses,effects,achieve,params,off,running}){
  const T=THREE,C=INTERNS.chase,D=INTERNS.delivery,px=OFFICE.pixels,S2=Math.SQRT1_2;
  const none={tick(){},absorb(){return false;},reset(){}};
  if(off||params.get('intern')==='0'||!INTERNS.enabled||!INTERNS.live3d?.on)return none;
  const forced=params.get('intern')==='1';
  const root=new T.Group();
  root.visible=false;scene.add(root);
  let index=0,runner;
  // Use the actual top row of the 2D treat atlas.
  const atlas=new T.TextureLoader().load('../../assets/items/treats-v1.png');
  atlas.encoding=T.sRGBEncoding;atlas.repeat.set(1/3,.5);
  const parcel=new T.Sprite(new T.SpriteMaterial({map:atlas,depthWrite:false}));
  parcel.scale.set(.65,.65,1);parcel.visible=false;scene.add(parcel);
  let drop;
  function toss(kind){
    const p=root.position,a=Math.random()*Math.PI*2;
    let dx=Math.cos(a)*60/px,dz=Math.sin(a)*45/px;
    if(!room.free(p.x+dx,p.z+dz,.2)){dx=0;dz=0;}
    drop={kind,x:p.x,z:p.z,dx,dz,at:run.seconds};
    atlas.offset.set(['coffee','burrito','bundt'].indexOf(kind)/3,.5);
    parcel.position.set(p.x,.6,p.z);parcel.visible=true;
  }
  function collect(){
    const {kind,x,z,dx,dz,at}=drop,elapsed=run.seconds-at;
    const f=1-Math.pow(1-Math.min(1,elapsed/.38),2);
    parcel.position.set(x+dx*f,.32+.32*(1-f)+.44*Math.sin(Math.PI*f),z+dz*f);
    if(elapsed<.65)return;
    if(elapsed<15){
      if(Math.hypot(hero.x-parcel.position.x,hero.z-parcel.position.z)>OFFICE.loot.radius)return;
      const t=C.treats[kind];
      giveTreat(hero,{speed:t.speedMult,damage:t.damageMult,xp:t.xpMult,vacuum:(t.vacuumMs||0)/1000,left:t.durMs/1000});
      hero.treat.kind=kind;effects.ding();
      run.router.story(t.name,t.text,run.seconds);
    }
    parcel.visible=false;drop=null;
  }
  function selectRunner(){
    runner=staff.people[index++%staff.people.length];
    staff.runner=runner;
    staff.cover?.();
    root.add(runner.body);
    runner.body.position.set(0,runner.ground,0);
    runner.pose('Running');
    tg.fillStyle='#83a89a';tg.fillRect(0,0,512,96);tg.fillStyle='#171c35';
    tg.fillText('★ ALLY · '+runner.person.name.toUpperCase()+' · CATCH ME!',256,50);
    tag.material.map.needsUpdate=true;
  }
  function release(){
    if(runner)root.remove(runner.body);
    runner=staff.runner=null;
  }
  // "ALLY" tag and a soft green ring under the cart, so new players read friend, not enemy (2D lesson, Gemini review).
  const tagCanvas=document.createElement('canvas');tagCanvas.width=512;tagCanvas.height=96;
  const tg=tagCanvas.getContext('2d');
  tg.fillStyle='#83a89a';tg.fillRect(0,0,512,96);tg.fillStyle='#171c35';tg.font='34px Silkscreen, monospace';
  tg.textAlign='center';tg.textBaseline='middle';tg.fillText('★ ALLY · CATCH ME!',256,50);
  const tag=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(tagCanvas),depthTest:false}));
  tag.scale.set(2.1,.4,1);tag.position.set(0,1.93,0);tag.renderOrder=20;root.add(tag);
  const ring=new T.Mesh(new T.RingGeometry(.45,.54,40).rotateX(-Math.PI/2),
    new T.MeshBasicMaterial({color:0x83a89a,transparent:true,opacity:.95,depthWrite:false}));
  ring.position.y=.04;ring.renderOrder=3;root.add(ring);
  const v3=new T.Vector3();
  const ndc=(x,z)=>{v3.set(x,1,z).project(camera);return v3;};
  let state='idle',nextAt=0,startedAt=0,hits=0,until=0,heading=0,taunted=false,pulse=0,bubbleUntil=0;
  const pick=a=>a[Math.floor(Math.random()*a.length)];
  const cadence=age=>{const rows=D.cadenceByAge;let ms=rows[0][1];for(const [a,m] of rows)if(age>=a)ms=m;return ms/1000;};
  function arm(){nextAt=forced&&nextAt===0?run.seconds+4:run.seconds+cadence(run.age)*(1+(Math.random()*2-1)*D.jitterFrac);}
  function reset(){drop=null;parcel.visible=false;release();index=0;root.visible=false;state='idle';hits=0;until=0;hero.treat=null;nextAt=forced?run.seconds+4:run.seconds+D.armAfterMs/1000+Math.random()*10;}
  nextAt=0;reset();
  function place(){
    // Somewhere you can SEE: inside the screen (phones are narrow), free floor, with room to run.
    for(let n=0;n<120;n++){
      const a=Math.random()*6.283,d=(C.spawnDist[0]+Math.random()*(C.spawnDist[1]-C.spawnDist[0]))/px;
      const x=hero.x+Math.cos(a)*d,z=hero.z+Math.sin(a)*d*.8;
      if(staff.counter?.visible&&Math.hypot(x-staff.counter.position.x,z-staff.counter.position.z)<2.2)continue;
      if(!room.free(x,z,.6)||!room.free(x+Math.cos(a)*1.5,z+Math.sin(a)*1.5,.6))continue;
      const q=ndc(x,z);if(Math.abs(q.x)>.81||Math.abs(q.y)>.7||Math.hypot(q.x,q.y)<.3)continue;
      root.position.set(x,0,z);heading=a;return true;
    }
    return false;
  }
  function say(text){run.router.story(runner.person.name.toUpperCase(),text,run.seconds);}
  function end(result){
    const before=hero.hp,r=runner.person;release();state='idle';root.visible=false;hero.internTagOn=false;
    if(result==='caught'){
      hero.hp=Math.min(hero.maxHp,hero.hp+Math.max(C.healMin,Math.floor(hero.maxHp*C.healFrac)));
      hits=C.shieldHits;until=run.seconds+C.shieldMs/1000;
      const odds=C.treatOdds[r.id],bag=[];
      for(const k in odds)for(let i=0;i<odds[k];i++)bag.push(k);
      const kind=pick(bag),t=C.treats[kind];
      toss(kind);
      effects.ding();achieve&&achieve('internCaught',{});
      if(room.personality)room.personality.caught(r.name,hero.hp-before,hits,t.name);
      else run.router.story(t.name+' · '+r.name.toUpperCase(),'"'+pick(r.lines)+'" Shield up! Grab the treat.',run.seconds);
    }else if(result==='boss'){
      run.router.story(r.name.toUpperCase(),pick(INTERNS.fleeLines),run.seconds);
    }else run.router.story(r.name.toUpperCase(),pick(C.escapeLines),run.seconds);
  }
  // Run away from the hero: try 16 headings, keep the free ones, pick the one that ends farthest from the hero.
  function flee(dt,speed){
    const p=root.position;let best=-1e9,bh=heading;
    for(let k=0;k<16;k++){
      const h=k*Math.PI/8,dx=Math.cos(h),dz=Math.sin(h);
      let ok=true,far=0;
      for(const L of [.9,1.8,3]){const qx=p.x+dx*L,qz=p.z+dz*L;if(!room.free(qx,qz,.5)){ok=false;break;}far=Math.hypot(qx-hero.x,qz-hero.z);}
      const turn=Math.abs(Math.atan2(Math.sin(h-heading),Math.cos(h-heading)));
      const score=(ok?far:far-30)-turn*1.2;
      if(score>best){best=score;bh=h;}
    }
    heading+=Math.atan2(Math.sin(bh-heading),Math.cos(bh-heading))*Math.min(1,dt*8);
    const nx=p.x+Math.cos(heading)*speed*dt,nz=p.z+Math.sin(heading)*speed*dt;
    if(room.free(nx,nz,.5)){p.x=nx;p.z=nz;}
    root.rotation.y=Math.atan2(Math.cos(heading),Math.sin(heading));
  }
  function tick(dt){
    if(!running())return;
    if(drop)collect();
    if(state==='idle'){
      if(run.seconds<nextAt)return;
      arm();
      if(bosses.active||hero.hp<=0||!place())return;
      selectRunner();
      state='running';startedAt=run.seconds;taunted=false;root.visible=true;
      run.router.story('SPECIAL DELIVERY',runner.person.name+' has a coffee for you. Catch them for a heal and a shield!',run.seconds);
      return;
    }
    const p=root.position,dist=Math.hypot(hero.x-p.x,hero.z-p.z);
    if(bosses.active)return end('boss');
    if(dist<C.catchRadius/px)return end('caught');
    if(run.seconds-startedAt>=C.giveUpMs/1000)return end('escaped');
    let speed=((hero.speed||OFFICE.player.speed)*(hero.treat?.speed||1))/px*C.speedMult;
    const q=ndc(p.x,p.z),offScreen=Math.abs(q.x)>.92||Math.abs(q.y)>.92;
    if(dist>C.slowAfterPx/px||offScreen){speed*=C.slowMult;if(!taunted){taunted=true;say(pick(C.tauntLines));}}else taunted=false;
    pulse+=dt;ring.scale.setScalar(1+Math.sin(pulse*7)*.12);ring.material.opacity=.7+Math.sin(pulse*7)*.25;
    if(room.personality&&!offScreen&&dist<2.8&&run.seconds-startedAt<6)speed*=1.16;
    flee(dt,speed);
    runner.mixer.update(dt*speed*.48);
  }
  return {tick,reset,root,parcel,get state(){return state;},absorb(){
    if(!hits||run.seconds>=until)return false;
    hits--;effects.ding();return true;
  }};
};
