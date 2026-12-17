// Cart chase with TJ and Derek. Uses their own rigged models (models/interns/phone/<id>.glb) when present;
// until Rami's Meshy models land it falls back to labeled Coach/Ben stand-ins. The 2D Lounge cart chase is separate.
// Builds the cart, TJ and Derek (hidden until placed). Shared by the lab test and the live run.
async function buildInternCart(loader){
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
    mixer.clipAction(T.AnimationClip.findByName(g.animations,'Running')||g.animations[0]).play();mixers.push(mixer);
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
    const speed=OFFICE.player.speed/OFFICE.pixels*(dist>C.slowAfterPx/OFFICE.pixels?C.slowMult:C.speedMult);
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

// Live intern chase (Dec 17). TJ and Derek run off with the cart during a real run. Catch it for a heal,
// a 2-hit shield and a treat (INTERNS.chase.treats). Numbers live in src/data/interns.js.
// ?intern=1 sends the first cart a few seconds in; ?intern=0 turns it off.
window.createInternRun=async function({loader,scene,room,hero,run,bosses,effects,achieve,params,off,running}){
  const T=THREE,C=INTERNS.chase,L=INTERNS.live3d,px=OFFICE.pixels;
  const none={tick(){},absorb(){return false;},reset(){}};
  if(off||params.get('intern')==='0'||!INTERNS.enabled||!L.on)return none;
  const forced=params.get('intern')==='1';
  const {root,mixers}=await buildInternCart(loader);
  root.visible=false;scene.add(root);
  let state='idle',count=0,leg=0,route=[],hits=0,until=0,startedAt=0;
  const pick=a=>a[Math.floor(Math.random()*a.length)];
  const due=()=>forced&&count===0?run.seconds>=4:run.age>=(L.ages[count]??Infinity);
  function reset(){root.visible=false;state='idle';count=0;hits=0;until=0;hero.treat=null;}
  function place(){
    // A free spot about spawnDist away, then a loop of free points around it.
    for(let n=0;n<60;n++){
      const a=Math.random()*6.283,d=(C.spawnDist[0]+Math.random()*(C.spawnDist[1]-C.spawnDist[0]))/px*1.6;
      const x=hero.x+Math.cos(a)*d,z=hero.z+Math.sin(a)*d;
      if(!room.free(x,z,.55))continue;
      const pts=[];
      for(let k=1;k<=8;k++){
        const b=a+k*.9+Math.random()*.3,r=4+Math.random()*3,qx=x+Math.cos(b)*r,qz=z+Math.sin(b)*r;
        if(room.free(qx,qz,.55))pts.push([qx,qz]);
      }
      if(pts.length<3)continue;
      route=pts;leg=0;root.position.set(x,0,z);root.visible=true;return true;
    }
    return false;
  }
  function end(result){
    state='idle';root.visible=false;count++;
    if(result==='caught'){
      hero.hp=Math.min(hero.maxHp,hero.hp+Math.max(C.healMin,Math.floor(hero.maxHp*C.healFrac)));
      hits=C.shieldHits;until=run.seconds+C.shieldMs/1000;
      const odds=C.treatOdds[Math.random()<.5?'tj':'derek'],bag=[];
      for(const k in odds)for(let i=0;i<odds[k];i++)bag.push(k);
      const kind=pick(bag),t=C.treats[kind];
      hero.treat={kind,left:t.durMs/1000,speed:t.speedMult||1,damage:t.damageMult||1,xp:t.xpMult||1,vacuum:(t.vacuumMs||0)/1000};
      effects.ding();achieve&&achieve('internCaught',{});
      run.router.story(t.name,'Caught them. '+t.text+', plus a 2-hit shield.',run.seconds);
    }else run.router.story('MISSED DELIVERY',pick(C.escapeLines)+' That meeting could have been a sprint.',run.seconds);
  }
  function tick(dt){
    if(!running())return;
    if(hero.treat){
      hero.treat.left-=dt;if(hero.treat.vacuum>0)hero.treat.vacuum-=dt;
      if(hero.treat.left<=0)hero.treat=null;
    }
    if(state==='idle'){
      if(!due()||bosses.active||hero.hp<=0)return;
      if(!place())return;
      state='running';startedAt=run.seconds;
      run.router.story('SPECIAL DELIVERY','TJ and Derek are running off with the cart. Catch them!',run.seconds);
      return;
    }
    const p=root.position,dist=Math.hypot(hero.x-p.x,hero.z-p.z);
    if(dist<=C.catchRadius/px+.56)return end('caught');
    if(run.seconds-startedAt>=C.giveUpMs/1000||bosses.active)return end('escaped');
    if(run.seconds-startedAt<.7)return;
    const [x,z]=route[leg],d=Math.hypot(x-p.x,z-p.z);
    const speed=OFFICE.player.speed/px*(dist>C.slowAfterPx/px?C.slowMult:C.speedMult);
    const step=Math.min(d,dt*speed),nx=p.x+(x-p.x)/(d||1)*step,nz=p.z+(z-p.z)/(d||1)*step;
    if(d<.2||!room.free(nx,nz,.5)){leg=(leg+1)%route.length;return;}
    root.rotation.y=Math.atan2(x-p.x,z-p.z);p.x=nx;p.z=nz;
    for(const m of mixers)m.update(dt*speed*.48);
  }
  return {tick,reset,root,get state(){return state;},absorb(){
    if(!hits||run.seconds>=until)return false;
    hits--;effects.ding();return true;
  }};
};
