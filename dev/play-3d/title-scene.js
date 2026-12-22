// Step 8. One RAF, room and renderer. The run camera remains the authoritative
// endpoint, including wall clamping, zoom, alternate lenses and live resizes.
function createTitle({shiftReady,saves,room,rig,crowd,hero,start,run,prefs,params,D,aim,loader,spawnBill,heroes}){
  const T=THREE,{scene,camera:game}=room;
  const app=document.querySelector('#title'),hud=document.querySelector('#hud');
  const shutter=document.querySelector('#shutter');
  const camera=new T.PerspectiveCamera(),set=titleSet(room,loader,start,params);
  // Keep the campus floor. Lower the merged furniture out of the sightline
  // for the low shot, then reveal it as the removable flats go down.
  function furniture(k){
    for(const group of scene.children){
      if(group.visible&&group.children[0]?.userData.box){
        group.position.y=-4*(1-smooth(k,.19,.56));
      }
    }
  }
  const sun=scene.children.find(o=>o.isDirectionalLight);
  const hemi=scene.children.find(o=>o.isHemisphereLight);
  const daylight=sun.intensity,bounce=hemi.intensity;
  const grownLook=params.get('look')!=='old'&&OFFICE.lookGrown;
  const titleSunScale=grownLook?grownLook.titleSunScale:.29;
  const titleHemiScale=grownLook?grownLook.titleHemiScale:.6;
  const target=new T.Vector3(),end=new T.Vector3(),v=new T.Vector3();
  const mix=T.MathUtils.lerp,smooth=T.MathUtils.smoothstep;
  const close=new T.Color(0xffe4bd),rim=new T.Color(0xa0dfff),green=new T.Color(0x82ffdf);
  const cast=[
    [-1.04,-.45,'bill'],[1.35,-.68,'bill'],[.94,-1.65,'spamCall'],[-.55,-1.11,'snackAttack'],
    [1.86,.41,'snackAttack'],[-2.07,.33,'spamCall'],[-2.6,-.64,'bill'],[2.58,-.49,'bill'],
    [1.72,-1.34,'spamCall'],[-3.46,.1,'snackAttack'],[3.5,.38,'bill']
  ].map(([x,z,kind])=>{
    const b={x,z};run.init(b,kind);return b;
  });
  // Life Dial (Dec 16): up to 29 more wait in rings around the rug, behind and to
  // the sides, never between the camera and the hero. The first 11 stay as they were.
  const kinds=['bill','bill','spamCall','snackAttack'];
  for(let i=0;i<29;i++){
    const a=(i*137.5%250-125)*Math.PI/180,r0=2.3+(i%5)*.55;
    const r=Math.cos(a)>0?Math.min(r0,2.9/Math.cos(a)):r0;
    const b={x:r*Math.sin(a),z:-r*Math.cos(a)};run.init(b,kinds[i%4]);cast.push(b);
  }
  let crowdSize=11,pull=0,pullTo=0;const view=[];
  // Direct instanced meshes belong to the run's gem, weapon and payoff
  // pools. The cast lives inside crowd.mesh and remains on camera.
  const pools=scene.children.filter(o=>o.isInstancedMesh||o.geometry?.isInstancedBufferGeometry);
  const masks=pools.map(o=>o.layers.mask);
  function extras(on){
    pools.forEach((o,i)=>o.layers.mask=on?masks[i]:0);
    for(const batch of crowd.mesh.children){
      batch.material.transparent=!on;
      batch.material.opacity=1;
      batch.castShadow=true;
    }
  }
  let mode='',time=0,t=0,mouseX=0,mouseY=0,cheer=0,quality,double,loading;
  const opening=[],empty=[];
  let diag=false,land,menu,first,lights=[],last=0;
  const findHead=()=>rig.root.getObjectByName('mixamorigHead')||rig.root.getObjectByName('Head');
  let head=findHead();const baseHead=new T.Quaternion();
  // Dec 16: the lineup swaps the hero model. Put the old head back, aim the new one.
  // The close-up v07 double belongs to the classic Artie rig only.
  rig.onSwap?.(()=>{
    if(posed){head.quaternion.copy(baseHead);posed=false;}
    head=findHead();
    if(!rig.classic)double?.(false,0);
    else loadDouble();
  });
  const portraits=params.get('portrait')!=='0';
  let portrait,focus=0,entry=0,gap=0,portraitX=.5;
  let switching=0,posed=false,space=.33,center=.5,ready=true,picking=Promise.resolve(true);
  function measure(){
    if(!app.classList.contains('on'))return;
    // Fit the portrait to the space above the employee selector. In wide
    // layouts the desk controls and the live character sit side by side.
    const picker=app.querySelector('#picker'),brand=app.querySelector('#brand');
    portraitX=picker.offsetLeft/innerWidth;
    const a=portraitX>.55?app.querySelector('#top').offsetHeight:brand.offsetTop+brand.offsetHeight;
    const b=picker.offsetTop;
    gap=Math.max(0,(b-a)/innerHeight);
    center=(a+b)/2/innerHeight;
    space=Math.max(.2,(b-a-18)/innerHeight);
  }
  addEventListener('resize',measure);
  const framingObserver=new ResizeObserver(measure);
  for(const el of app.querySelectorAll('#picker,#brand,#bottom,#top'))framingObserver.observe(el);
  // Zoom Out proof. Only the forced URL loads the shot or waits for v07.
  let proof;
  // Desk film uses the normal loop underneath a skippable, inline layer.
  let deskFilm,film,settle=1,handoff=null,openingsMod=null,activeOpening='desk-codex'; // Floor 40 rotation
  const test=params.get('intro')==='zoom-test'&&params.get('diag')!=='1';
  let deskCast;
  async function load(q){
    if(q==='high')loader.setMeshoptDecoder(MeshoptDecoder);
    quality=q;
    if(!mode&&params.get('title')==='0'&&params.get('diag')!=='1'&&!saves.read())return;
    await set.load(q);
    if(!test&&!deskCast&&params.get('diag')!=='1'&&params.get('cast')!=='old'){
      const {villains}=await import('./opening-rigs.js?v=445');
      deskCast=villains(room,crowd,[{id:0,size:.68},{id:2,size:.72}]);
      deskCast.show(false);
    }
    // Floor 40 rotation: load openings list + player unless diag/bills/payoff suppresses intros.
    const reel=params.get('intro');
    if(!mode&&params.get('diag')!=='1'&&!params.has('bills')&&params.get('payoff')!=='1'){
      const om=await import('./openings.js');
      openingsMod=om;
      if(!reel||reel==='1'||om.findOpening(reel)){
        const m=await import('./opening-film.js');
        deskFilm=(a,p,id)=>m.deskFilm(a,p,id||activeOpening);
      }
    }
    if(test&&!mode&&!params.has('bills')&&params.get('payoff')!=='1'){
      const [{zoomTest},g]=await Promise.all([import('./opening-zoom-out.js?v=445'),
        q==='high'?loader.loadAsync('models/artie-closeup.glb'):null]);
      if(g)double=titleDouble(rig,g.scene);
      proof=zoomTest({room,rig,crowd,start,run,prefs,D,camera,set,shutter,model:g?.scene,double});
    }
    if(mode)loadDouble();
  }
  function loadDouble(){
    if(quality==='high'&&rig.classic&&!loading&&!double){
      loading=true;
      requestAnimationFrame(()=>requestAnimationFrame(()=>{
        loading=loader.loadAsync('models/artie-closeup.glb').then(g=>{
          double=titleDouble(rig,g.scene);double(false,0);
        }).catch(e=>console.warn('Using equipped gameplay Artie',e));
      }));
    }
  }
  function phase(next,id){
    // Zoom proof exits through the same path for every input.
    if(proof&&mode==='intro'){proof.dispose();proof=null;}
    if(film){film.dispose();film=null;}
    if(id)activeOpening=id; // Floor 40 rotation
    if(next==='intro'&&deskFilm){film=deskFilm(app,prefs,activeOpening);handoff=film.cam;settle=0;t=0;}
    entry=mode?focus:1;
    if(next==='intro')focus=0;
    mode=next;time=0;last=performance.now();
    app.classList.toggle('loading',mode==='intro'||mode==='back');
    app.classList.toggle('stamping',mode==='punch');
    app.classList.remove('reveal','punching');
    app.querySelector('#continue:enabled, #punch').focus({preventScroll:true});
  }
  async function replay(id){ // Floor 40 rotation
    menu.reset();
    if(id)activeOpening=id;
    if(!deskFilm){
      const m=await import('./opening-film.js');
      deskFilm=(a,p,n)=>m.deskFilm(a,p,n||activeOpening);
    }
    phase('intro',activeOpening);
  }
  let continuing=null;
  function punch(saved=null){
    if(mode!=='loop')return;
    continuing=saved;
    phase('punch');
    // Age 40 opens with one Bill. Pre-place exactly the normal first pack,
    // without advancing the clock or adding the other preview enemies.
    if(!saved&&!diag&&run.age===40){
      run.tick(0,(visible,kind)=>first=spawnBill(visible,kind,start.x+1.13,start.z-2.86));
      opening[0]=first;
    }
  }
  // Move only the actor. Keep the desk, camera sway and light pool fixed.
  let slide=0,transition=0,outgoing=null,direction=0;
  function glide(to,ms,token){
    const from=slide;let startTime;
    return new Promise(resolve=>{
      function step(now){
        if(token!==transition)return resolve();
        if(mode!=='loop'||prefs.motion){slide=0;return resolve();}
        startTime??=now;
        const u=Math.min(1,Math.max(0,(now-startTime)/ms));
        slide=mix(from,to,smooth(u,0,1));
        if(u<1)requestAnimationFrame(step);else resolve();
      }
      requestAnimationFrame(step);
    });
  }
  const api={
    get busy(){return mode!=='loop';},
    punch,replay,skip(){if(mode==='intro')phase('loop');},
    drag(dx){
      if(!ready||prefs.motion||mode!=='loop')return;
      transition++;outgoing=null;
      if(dx)slide=T.MathUtils.clamp(dx/Math.min(innerWidth,480),-.33,.33);
      else if(slide)glide(0,170,transition);
    },
    pick(i,dir){
      if(heroes.pick===i&&ready){set.pick(null);return picking;}
      const previous=rig.root;
      const token=++transition;
      if(outgoing){outgoing=null;slide=0;}
      const sign=mode==='loop'&&!prefs.motion?Math.sign(dir):0;
      ready=false;set.pick(null);switching=performance.now();
      const overlap=sign&&focus>.9&&!rig.classic;
      const exit=sign&&!overlap?()=>glide(-sign,190,token):null;
      return picking=heroes.use(i,undefined,exit).then(ok=>{
        if(token!==transition)return false;
        ready=ok;switching=0;
        if(ok&&sign&&mode==='loop'){
          direction=sign;
          if(overlap&&previous!==rig.root&&!rig.classic)outgoing=previous;
          slide=sign+(outgoing?T.MathUtils.clamp(slide,-.33,.33):0);
          glide(0,outgoing?460:320,token);
        }else slide=0;
        return ok;
      },e=>{
        if(token===transition){slide=0;switching=0;}
        console.warn('Hero model unavailable',e);return false;
      });
    },
    ready(i){return ready&&heroes.pick===i;},
    // Life Dial: 0 at 40, 1 at retirement. Returns how many are after you.
    age(f){
      crowdSize=Math.round(11+29*Math.pow(Math.max(0,Math.min(1,f)),1.35));
      pullTo=f;return crowdSize;
    },
    get current(){return heroes.pick;},
    cheer(){if(!set.stand.visible&&!cheer){rig.play('Level-up');cheer=rig.duration;}},
    hit(x,y){
      if(focus>.5)return Math.abs(x-innerWidth*portraitX)<gap*innerHeight*.38&&Math.abs(y-innerHeight*center)<gap*innerHeight*.5;
      v.set(start.x,.95,start.z).project(camera);
      return Math.abs(x-(1+v.x)*innerWidth/2)<innerHeight*.115&&Math.abs(y-(1-v.y)*innerHeight/2)<innerHeight*.18;
    }
  };
  menu=titleMenu(app,api,prefs);
  addEventListener('pointermove',e=>{
    if(e.pointerType==='mouse'){
      mouseX=e.clientX/innerWidth-.5;mouseY=e.clientY/innerHeight-.5;
    }
  });
  function open(begin,best,kind){
    loadDouble();extras(false);land=begin;diag=kind==='title'||kind==='punch';first=null;
    menu.refresh();menu.reset();measure();
    aim(10);
    if(kind==='back'){
      phase('back');
      if(params.get('title')==='0')set.load(quality).catch(e=>console.warn('Title desk unavailable',e));
    }
    else{
      // Floor 40 rotation: first launch plays desk-codex, then rotates daily via openings.js.
      // Reading localStorage itself can throw where storage is blocked.
      let store=null;if(params.get('save')!=='fresh')try{store=localStorage;}catch{}
      const resume=quality==='phone'&&!params.has('intro')&&saves.read();
      const pick=!resume&&openingsMod?openingsMod.resolveOpening(params,store,diag,proof):null;
      if(pick)activeOpening=pick.id;
      phase(!diag&&(pick||proof)?'intro':'loop',pick?.id);
      if(!diag&&params.get('transfer')==='1'){
        params.delete('transfer');
        menu.importFile();
      }
      if(kind==='punch')punch();
    }
  }
  function restore(){
    if(posed){head.quaternion.copy(baseHead);posed=false;}
  }
  function leave(){
    focus=0;
    deskCast?.show(false);
    if(film){film.dispose();film=null;}
    if(first)first.pz=first.z;
    extras(true);furniture(1);restore();double?.(false,0);
    rig.root.visible=true;rig.root.rotation.y=hero.face;
    set.root.visible=false;sun.intensity=daylight;hemi.intensity=bounce;
    room.tick(0);D.titleCamera=D.titleCast=null;D.titleTilt=undefined;
    hud.classList.remove('landing');hud.style.opacity='';
    shutter.style.opacity=0;mode='';cheer=0;
  }
  // Each LightKit update restores the actual lamp anchors before this blend.
  function light(dt,k){
    room.tick(dt);
    sun.intensity=daylight*mix(titleSunScale,1,k);hemi.intensity=bounce*mix(titleHemiScale*1.48,1,k);
    if(lights.length!==room.lamps.size||(lights.length&&lights[0].parent!==scene))
      lights=scene.children.filter(o=>o.isPointLight);
    function slot(i,color,x,y,z,power,range){
      const l=lights[i];if(!l)return;
      l.color.lerp(color,1-k);l.intensity=mix(power,l.intensity,k);
      l.distance=mix(range,l.distance,k);
      l.position.lerp(v.set(start.x+x,y,start.z+z),1-k);
    }
    const blink=!prefs.motion&&t%7.2<.17 ? .82+.16*Math.sin(t*92):1;
    slot(0,close,-.8,2.22,1.55,4.35,5.1);
    slot(1,rim,1.15,2.05,-1.25,4.05,4.25);
    slot(2,green,-1.03,1.15,-1.78,2.1*blink,1.8);
  }
  function shot(k){
    const aspect=innerWidth/innerHeight,wide=innerWidth>=1024&&innerHeight>=600;
    const span=Math.max(wide?4.2:4.8,2.25/aspect,1.73/space)*(1+.5*pull);
    const a=film||mode!=='intro'?6:!prefs.motion?time:time<2?0:time<4?3.2:6;
    const u=smooth(a,1,3.42),w=smooth(a,2.64,5.54);
    const drift=prefs.motion?0:w*(1-k)*(handoff&&handoff.t0?1:smooth(settle,0,1));
    const st=t+(handoff?handoff.t0:0);
    // Clock > CRT > portrait. The camera clears the desk before turning.
    const x=mix(mix(1.04,-1.08,u),0,w),y=mix(mix(1.51,1.04,u), .875+span*(center-.5),w);
    const z=mix(mix(-3.215,-2.24,u),0,w);
    const distance=mix(mix(Math.max(2.85,2.29/aspect),Math.max(3.15,1.85/aspect),u),9.4*(1+.35*pull),w);
    const height=mix(mix(Math.max(1.41,1.16/aspect),Math.max(1.62,.98/aspect),u),span,w);
    // Film handoff: the sway continues from where the film's camera was.
    const angle=mix(.12,.19,u)*(1-w)+drift*(.047*Math.sin(st*.33)+mouseX*.1);
    const pitch=mix(.025,.16,u)*(1-w)+w*(.075+.62*pull)+drift*(.008*Math.sin(st*.48)-mouseY*.034);
    const d=game.isPerspectiveCamera?game.near+42:60;
    game.getWorldDirection(end).multiplyScalar(d).add(game.position);
    if(continuing){
      // Move the lens and the rig together after clearing the title desk.
      const travel=smooth(k,.48,1);
      end.x+=(continuing.hero.x-start.x)*travel;
      end.z+=(continuing.hero.z-start.z)*travel;
    }
    target.set(start.x+x,y,start.z+z).lerp(end,k);
    const radius=mix(distance,d,k*(.25+.75*k)),yaw=mix(angle,-Math.PI/4,k);
    const tilt=mix(pitch,OFFICE.view.elevation*Math.PI/180,k);
    camera.position.set(Math.sin(yaw)*Math.cos(tilt),Math.sin(tilt),Math.cos(yaw)*Math.cos(tilt))
      .multiplyScalar(radius).add(target);
    camera.lookAt(target);camera.updateMatrixWorld();
    camera.aspect=aspect;
    camera.fov=2*Math.atan(mix(height/2,game.top,k)/radius)*180/Math.PI;
    camera.near=Math.max(.08,radius-mix(1.75+6*w,42,k));
    camera.far=radius+mix(4.4,70,k);
    camera.updateProjectionMatrix();
    if(game.isOrthographicCamera&&k>.5){
      // Normalize clip W on the focus plane before flattening the perspective.
      const m=camera.projectionMatrix.elements,b=smooth(k,.5,1);
      for(let i=0;i<16;i++)m[i]=mix(m[i]/radius,game.projectionMatrix.elements[i],b);
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    }
    D.titleCamera=camera;D.titleTilt=smooth(k,.6,1);
    return innerHeight*OFFICE.body.hero/mix(height,game.top*2,k);
  }
  function animate(dt){
    const now=performance.now();
    time+=Math.min(.25,(now-last)/1000);last=now;t+=dt;
    // Desk film holds the measured camera and cast through the dissolve.
    if(film){dt=0;t=0;for(let i=0;i<cast.length;i++)cast[i].phase=i*.23%1;}
    else if(settle<1)settle+=dt;
    if((mode==='intro'&&(film?film.finished(now):time>=(proof?5:6)))||(mode==='back'&&time>=1.1))phase('loop');
    // Handoff: keep the live camera measured so the film can line up with it.
    if(film&&!film.fit){shot(0);film.align(p=>{v.set(start.x+p[0],p[1],start.z+p[2]).project(camera);
      return [(1+v.x)*innerWidth/2,(1-v.y)*innerHeight/2];});}
    if(film?.opaque&&D.titleCamera===camera)return false;
    const back=mode==='back',out=mode==='punch',intro=mode==='intro'&&!film;
    const progress=back?1-time/1.1:out?(time-.33)/1.67:0;
    const k=prefs.motion?+(progress>.5):smooth(progress,0,1);
    if(out&&time>=2){
      if(diag){phase('loop');punch();return animate(0);}
      if(!shiftReady())return false;
      leave();land(continuing);continuing=null;return true;
    }
    app.classList.toggle('reveal',intro&&time>5.04);
    app.classList.toggle('punching',out&&time>.49);
    const cut=prefs.motion?1-smooth(Math.min(Math.abs(time-2),Math.abs(time-4)),0,.19):0;
    shutter.style.opacity=intro?Math.max(cut,1-smooth(time,0,.78)):
      prefs.motion&&(back||out)?1-smooth(Math.abs(progress-.5),0,.16):0;
    hud.classList.toggle('landing',out&&time>1.7);
    if(out)hud.style.opacity=smooth(time,1.7,2);
    // Zoom proof borrows the title set and lamp slots for five seconds.
    if(proof&&intro){
      furniture(0);set.root.visible=true;set.time(time,0);light(dt,0);
      proof.restore();rig.tick(hero,dt,false);proof.frame(time,lights);
      return true;
    }
    // The dial eases the camera; punching in or coming back drops it to 40.
    if(mode!=='loop')pullTo=0,crowdSize=Math.min(crowdSize,11);
    pull+=(pullTo-pull)*(prefs.motion?1:Math.min(1,dt*3.5));
    const closeUp=portraits&&!rig.classic&&gap*innerHeight>=120;
    const framing=mode==='loop'?mix(entry,1,smooth(time,0,.54)):out?entry*(1-smooth(time,0,.47)):0;
    focus=closeUp?framing*(1-smooth(pull,0,.15)):0;
    if(prefs.motion)focus=focus>.5?1:0;
    const size=shot(k);
    furniture(k);set.root.visible=true;
    set.shadow.material.opacity=1-smooth(k,.4,.8);
    set.mat.visible=k<.58;set.mat.material.opacity=1-smooth(k,.25,.58);
    set.time(t,out?smooth(time,.18,.31):back?k:0);
    set.reveal(1-smooth(k,.25,.58));
    light(dt,smooth(k,.18,.96));
    restore();
    rig.tick(hero,dt,cheer>0,smooth(k,.18,.95));cheer=Math.max(0,cheer-dt);
    if(continuing){
      rig.root.position.x=mix(start.x,continuing.hero.x,smooth(k,.48,1)*k);
      rig.root.position.z=mix(start.z,continuing.hero.z,smooth(k,.48,1)*k);
      room.follow(rig.root.position.x,rig.root.position.z);
    }
    // The old body would sit under the new nameplate for the whole load, so it steps out after a beat.
    rig.root.visible=!set.stand.visible&&!(switching&&performance.now()-switching>350);
    rig.root.rotation.y=mix(.035*Math.sin(t*.49),hero.face,k);
    if(mode!=='loop')slide=0;
    if(!slide||focus<.5||outgoing===rig.root)outgoing=null;
    if(slide){
      const span=2*camera.position.distanceTo(rig.root.position)*Math.tan(camera.fov*Math.PI/360)*camera.aspect;
      const portraitSpan=gap>0?.78*innerWidth/(gap*innerHeight):span;
      const travel=mix(span*.78,portraitSpan*.78,focus);
      if(outgoing){
        outgoing.position.x=rig.root.position.x+(slide-direction)*travel;
        outgoing.rotation.y=-.13-.35*(slide-direction);
      }
      rig.root.position.x+=slide*travel;
      rig.root.rotation.y-=.35*slide;
    }
    if(!prefs.motion)rig.root.rotation.y+=focus*(-.13+mouseX*.22+.055*Math.sin(t*.61));
    const lift=(intro? smooth(time,3.5,4.64):1)*(1-smooth(k,0,.4));
    if(head){
      baseHead.copy(head.quaternion);posed=true;
      head.rotateX(.16*(1-lift)*(1-k)-.095*lift-.049*focus);
    }
    // Large monitors can keep even the gameplay hero above 200 CSS px.
    // In that case finish the pose-matched swap near the end of the crane.
    const pixels=size*Math.cos(k*OFFICE.view.elevation*Math.PI/180);
    if(rig.classic)double?.(quality==='high'&&pixels>200&&k<.91,lift);
    // The waiting crowd rushes the light and dissolves as the campus
    // comes up. The real first Bill advances out from behind the wall.
    const fade=smooth(k,.26,.55);
    for(const batch of crowd.mesh.children){
      batch.material.opacity=fade===1?1:1-fade;
      batch.castShadow=fade<.5;
    }
    const onDesk=deskCast&&!film&&mode==='loop';
    deskCast?.show(!!onDesk);
    if(fade===1){
      if(first){
        first.pz=first.z-1.3*(1-smooth(k,.55,1));
        first.phase=(first.phase+dt)%1;
        crowd.mesh.children[0].material.opacity=smooth(k,.55,.7);
        crowd.mesh.children[0].castShadow=true;
      }
      D.titleCast=first?opening:empty;
      return true;
    }
    view.length=0;
    for(let i=0;i<crowdSize;i++){
      const b=cast[i];
      const surge=1+.064*Math.sin(t*1.6+i*3)-.28*smooth(progress,0,.41);
      const f=smooth(k,.12,.48);
      b.px=start.x+b.x*surge;
      b.pz=start.z+b.z*surge;
      b.phase=(b.phase+dt*(.64+.07*(i%4)+k))%1;
      b.face=mix(-Math.sign(b.x)*.29,Math.atan2(-b.x,-b.z),f);
      b.stageTint=mix(i<4 ? .49 : .32,1,smooth(k,.05,.6));
      if(onDesk&&(i===0||i===3)){
        const donut=i===3;
        const x=donut ? -.34 : -1.16,z=.35;
        const pose={...b,id:donut?2:0,table:.96,roll:0,stageTint:.62,
          px:start.x-.91+x*Math.cos(.27)+z*Math.sin(.27),
          pz:start.z-2.32-x*Math.sin(.27)+z*Math.cos(.27)};
        deskCast.pose(pose,donut?1:0,prefs.motion?0:Math.sin(t*(donut?3.7:2.3)+i));
      }else view.push(b);
    }
    D.titleCast=view;
    return true;
  }
  function drawPortrait(){
    if(!focus||!rig.root.visible||!mode||D.blank)return false;
    if(!portrait)portrait=titlePortrait(room,start);
    portrait(camera,rig.root,focus,center,gap,outgoing,portraitX);
    return true;
  }
  return {open,load,animate,leave,menu,drawPortrait,get intro(){return mode==='intro';},get active(){return !!mode;}};
}

// Photograph the equipped actor with the same renderer and animation clock.
// The office plate is small. Only the actor needs the full picker resolution.
function titlePortrait(room,start){
  const T=THREE,r=room.renderer,stage=new T.Scene(),lens=new T.PerspectiveCamera();
  const plate=new T.WebGLRenderTarget(1,1);
  plate.texture.encoding=r.outputEncoding;
  if(r.capabilities.isWebGL2){
    plate.texture.generateMipmaps=true;
    plate.texture.minFilter=T.LinearMipmapLinearFilter;
  }
  stage.add(new T.HemisphereLight(0xfff5e9,0xb4c7ea,.44));
  for(const [x,y,z,color,power] of [
    [-4,3,3,0xffdfbf,1.24],[3,1,3,0xbad8ff,.31],[2,2,-3,0xffdbac,2.25]
  ]){
    const lamp=new T.DirectionalLight(color,power);
    lamp.position.set(x,y,z);stage.add(lamp);
  }
  const screen=new T.Camera(),plane=new T.PlaneGeometry(2,2);
  const uniforms={office:{value:plate.texture},focus:{value:0},frame:{value:new T.Vector3()},anchor:{value:.5}};
  function layer(fragmentShader,transparent=false){
    const mesh=new T.Mesh(plane,new T.ShaderMaterial({
      uniforms,transparent,depthTest:false,depthWrite:false,
      vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader:'varying vec2 v;uniform sampler2D office;uniform float focus;uniform vec3 frame;uniform float anchor;'+fragmentShader
    }));
    mesh.frustumCulled=false;return mesh;
  }
  const background=layer(`
    void main(){
      vec2 d=(v-vec2(anchor,frame.x))*vec2(frame.y,1.)/frame.z;
      vec3 c=vec3(0.);
      for(int i=0;i<16;i++){
        float a=float(i)*2.4;
        vec2 tap=vec2(cos(a)/frame.y,sin(a))*sqrt(float(i)+.5)*.012*frame.z;
        c+=texture2D(office,v+tap*focus,2.6*focus).rgb/16.;
      }
      float glow=exp(-dot(d,d)*1.5);
      vec3 shade=mix(vec3(.043,.061,.13),vec3(.09,.20,.235),glow);
      gl_FragColor=vec4(mix(c,shade+c*(.29+.21*glow),focus),1.);
    }`);
  const fade=layer(`
    void main(){
      float y=(frame.x-v.y)/frame.z;
      float wing=smoothstep(.23,.51,abs(v.x-anchor));
      gl_FragColor=vec4(.054,.069,.146,focus*max(wing*.85,smoothstep(.28,.96,y)));
    }`,true);
  const point=new T.Vector3();
  return function draw(camera,root,focus,center,gap,outgoing,anchor){
    uniforms.anchor.value=anchor;
    const {width,height}=r.domElement;
    plate.setSize(Math.ceil(width/3),Math.ceil(height/3));
    uniforms.focus.value=focus;
    uniforms.frame.value.set(1-center,width/height,gap);
    lens.copy(camera);
    // Enlarge around chest height, keeping the eyes clear of the news ribbon.
    point.set(start.x,1.22,start.z);
    const scale=gap*2*camera.position.distanceTo(point)*Math.tan(camera.fov*Math.PI/360)/1.22;
    point.project(camera);
    const zoom=T.MathUtils.lerp(1,scale,focus);
    const m=lens.projectionMatrix.elements;
    m[0]*=zoom;m[5]*=zoom;
    m[8]+=focus*(point.x*scale-(2*anchor-1));
    m[9]+=focus*(point.y*scale-(1-2*center));
    lens.projectionMatrixInverse.copy(lens.projectionMatrix).invert();
    const clear=r.autoClear;
    try{
      root.visible=false;
      r.setRenderTarget(plate);r.render(room.scene,camera);
      r.setRenderTarget(null);r.render(background,screen);
      r.autoClear=false;r.clearDepth();
      root.visible=true;
      // Both scenes have identity transforms. Borrow the scene child for
      // this pass only so equipment and animation bindings stay attached.
      // Both actors share depth and the fixed key light during the handoff.
      // The departing rig is already detached by the equipment swap.
      const count=stage.children.length;
      stage.children.push(root);
      if(outgoing)stage.children.push(outgoing);
      try{r.render(stage,lens);}finally{stage.children.length=count;}
      r.render(fade,screen);
    }finally{
      root.visible=true;r.autoClear=clear;r.setRenderTarget(null);
    }
  };
}
