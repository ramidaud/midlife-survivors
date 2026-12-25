function officeLoadError(what){
  const cover=document.querySelector('#curtain'),retry=document.createElement('button');
  cover.hidden=false;cover.textContent='Could not load the '+what+'. ';
  retry.textContent='Try again';retry.onclick=()=>location.reload();
  cover.style.pointerEvents='auto';cover.append(retry);
}

(async () => {
  'use strict';
  const T=THREE, $=s=>document.querySelector(s), all=s=>Array.from(document.querySelectorAll(s));
  const {pixels,player,coffee,gem,level,spawn,body,view,mix,timing}=OFFICE;
  const params=new URLSearchParams(location.search),rival=officeChallenge(params);
  // Step 7. URL overrides win over saved display preferences.
  const lab=officeLab(params);
  // Listening rehearsals use the real deck. They never read or bank a career.
  const soundcheck=params.get('nostats')==='1'&&params.get('save')==='fresh'&&
    ['office','field','support','combos','drill','chaos','overtime','paths','living','personality'].includes(params.get('soundcheck'))&&params.get('soundcheck');
  // Practice a real evolution without reading or writing the player's career.
  const perkPreview=!soundcheck&&params.get('nostats')==='1'&&params.get('save')==='fresh'&&params.get('perks')==='1';
  if(perkPreview){
    params.set('give',params.get('pair')==='1'?'darkRoast:2,goodSleep,replyAll:3,bifocals,evoMemo':'darkRoast:2,goodSleep');
    params.set('title','0');
    params.set('gift','0');
  }
  const showcase=soundcheck&&params.get('finales')==='1';
  const comboTest=soundcheck==='combos'&&!showcase;
  const drill=soundcheck==='drill'&&!showcase;
  const overtimeTest=soundcheck==='overtime'&&!showcase;
  const personalityTest=soundcheck==='personality'&&!showcase;
  const livingTest=(soundcheck==='living'||personalityTest)&&!showcase;
  const rush=personalityTest&&params.get('rush')==='1';
  const wing=rush?0:Math.max(0,OFFICE_HEADS.findIndex(h=>h.id===params.get('wing')));
  const execTest=personalityTest&&OFFICE_HEADS[wing].id==='exec';
  const pathsTest=(soundcheck==='paths'||livingTest)&&!showcase;
  const chaosTest=soundcheck==='chaos'&&!showcase;
  const floorTest=comboTest||soundcheck&&!showcase&&params.get('floor')==='1';
  if(floorTest||drill||chaosTest||pathsTest){
    if(!params.has('errands'))params.set('errands','0');
    params.set('bosses','0');
    if(!params.has('age'))params.set('age',pathsTest?'44':chaosTest?'49.4':drill?'50.5':'53');
  }
  if(overtimeTest){
    params.set('age','44');params.set('errands','0');params.set('bosses','1');
    params.set('boss','performanceReview');
  }
  if(showcase){
    params.set('age','40');params.set('zoom','close');
    document.body.classList.add('finales');
  }
  if(soundcheck){
    const office=soundcheck==='office';
    params.set('give',comboTest||drill||chaosTest||overtimeTest||pathsTest?
      'darkRoast:2,extraShot:2,chair:3,thermo:3,casserole:3,replyAll:3,dadJoke:3,comfyShoes,multivitamin,mealPrep,bifocals,readingGlasses,goodSleep,evoSwivel,evoPolarVortex,evoPotluck,evoMemo,evoPunStorm':
      soundcheck==='support'?
      'darkRoast:2,extraShot:2,wordNo:3,ooo:3,remote:3,replyAll:3,sticky:3,lumbar,comfyShoes,bifocals,fitnessTracker,goodSleep,readingGlasses,evoColdBrew,evoBoundaries,evoSmartTv,evoMemo,evoPostItWall':
      office?
      'darkRoast:2,extraShot:2,remote:3,spreadsheet:3,podcast:3,dadJoke:3,replyAll:3,goodSleep,readingGlasses,comfyShoes,bifocals,lumbar:2,evoSmartTv,evoPivotTable,evoBingeMode,evoMemo,evoPunStorm':
      'darkRoast:2,extraShot:2,casserole:3,phones:3,chair:3,sticky:3,thermo:3,mealPrep,cardigan,comfyShoes,fitnessTracker,multivitamin,goodSleep,evoDnd,evoSwivel,evoPotluck,evoPostItWall,evoColdBrew');
    if(params.get('kit')==='afterdark'){
      params.set('give','darkRoast:2,extraShot:2,cooler:3,toner:3,chair:3,thermo:3,replyAll:3,mealPrep,bifocals,comfyShoes,multivitamin,goodSleep,evoGossip,evoBlackout,evoSwivel,evoPolarVortex,evoMemo,evoColdBrew');
    }
    if(params.get('kit')==='midnight'){
      params.set('give','darkRoast:2,extraShot:2,cooler:3,toner:3,chair:3,remote:3,replyAll:3,mealPrep,bifocals,comfyShoes,goodSleep,evoGossip,evoBlackout,evoSwivel,evoSmartTv,evoMemo,evoColdBrew');
    }
    if(pathsTest){
      if(!params.get('give').includes('evoColdBrew'))params.set('give',params.get('give')+',evoColdBrew');
      params.set('gift','0');
    }
    $('#hpread span').textContent='HP ↻';
    $('#hpread').title='Soundcheck · Health refills at zero';
    if(!params.has('age'))params.set('age',params.get('set')==='auto'?'59.4':'59.86');
    if(!params.has('gift'))params.set('gift','1');
  }
  const timingStyle=['wave','beat','snap'].includes(params.get('pack'))?params.get('pack'):OFFICE.pack.default;
  const career=openCareer(params);
  const prefs=shiftPreferences(params,career.meta);
  if(soundcheck){
    // The two manual rehearsal links keep their original numbering.
    const mode=params.get('set'),band=window.MUSIC.band;
    const {fun,rock,coffee,afterHours}=band.setlist;
    if(mode==='auto')prefs.arrangement='auto';
    else if(mode==='afterhours'){
      band.setlist={rock,afterHours};
      prefs.arrangement='afterHours';
    }else{
      band.setlist={fun,rock,coffee};
      prefs.arrangement='fun';
    }
  }
  const start=campusStart(params);
  if(overtimeTest&&!params.has('spot'))Object.assign(start,{x:27.5,z:3.62,face:0});
  if((chaosTest||pathsTest)&&!params.has('spot'))Object.assign(start,{x:36.35,z:-6.5,face:0});
  if(livingTest){
    const {x,z}=OFFICE_HEADS[wing];
    Object.assign(start,execTest?{x:49.65,z:-22.35,face:0}:{x,z,face:0});
  }
  if(drill&&!params.has('spot'))Object.assign(start,{x:27.48,z:4.97,face:0});
  if(floorTest&&!params.has('spot'))Object.assign(start,{x:42.15,z:-6.6,face:0});
  const studio=params.get('nostats')==='1' && params.get('save')==='fresh' && ['reorg','hands','watch','review','bullpen','party'].includes(params.get('studio')) ? params.get('studio') : null;
  if(studio==='party')Object.assign(start,{x:-21.32,z:7.17});
  if(studio==='bullpen')Object.assign(start,{x:25.01,z:-1.53});
  if(studio==='review')Object.assign(start,{x:3.65,z:-4.45});
  if(studio==='watch')Object.assign(start,{x:48.64,z:-23.35});
  if(studio==='reorg')Object.assign(start,{x:6.22,z:-23.55});
  if(studio==='hands')Object.assign(start,{x:49.05,z:25.94});
  const visit=window.officeCast?.find(params.get('visit'));
  if(visit)[start.x,start.z]=visit.spawn;
  const touch=navigator.maxTouchPoints>0 || matchMedia('(pointer: coarse)').matches;
  let quality=['phone','high'].includes(params.get('q')) ? params.get('q') :
    prefs.quality || (touch || innerWidth<1024 ? 'phone' : 'high');
  let contextLosses=0,lost=false;
  const meter=$('#meter'), stage=$('#stage'), hint=$('#hint');
  // Dev console (Dec 14): ?fps=1 or ?dev=1 shows the live line without test mode.
  meter.hidden=!['meter','fps','dev'].some(k=>params.get(k)==='1');
  const test=params.get('meter')!=='1' ? 0 : T.MathUtils.clamp(parseInt(params.get('bills'),10)||0,0,spawn.max);
  // Opt-in opening lineups only run in isolated, stats-free visits.
  const cast=params.get('studio');
  const swarmVisit=params.get('nostats')==='1' && params.get('save')==='fresh' &&
    !params.has('villains') && ['regulars','guests'].includes(cast)
      ? await (await import('./swarm-visit.js?v=445')).prepareSwarmVisit(cast) : null;
  let openingWave=swarmVisit;
  const stressPhones=test && params.get('spam')==='1';
  const preview=params.get('dev')==='1' && params.get('payoff')==='1';
  const mode=$('#mode'), pay=$('#pay');
  document.body.classList.toggle('touch',touch);
  document.body.classList.toggle('preview',preview);
  $('#trial').hidden=!preview;
  mode.textContent=preview?'Back to office':'Try payoffs';
  mode.onclick=()=>{
    const url=new URL(location.href);
    if (preview) url.searchParams.delete('payoff');
    else url.searchParams.set('payoff','1');
    location.href=url;
  };
  const afterdark=personalityTest&&params.get('kit')==='afterdark';
  const room=createOffice(stage,quality,rush||afterdark);
  room.rival=rival;room.executiveTest=execTest;room.rush=rush;room.afterdark=afterdark;
  const look=createRunLook(room,params); // Diorama: install before rig and crowd.
  look.setTilt(prefs.tilt);look.setNoir(prefs.noir);
  const {scene,camera,renderer,bounds}=room;
  const tickCoworkers=window.officeCast?.install(scene,room);
  const loader=officeLoader(new T.GLTFLoader(),quality==='phone'||navigator.maxTouchPoints?3:Infinity);
  const crowdModels=new Map(), villainKinds=villainKinds3D(params);
  // Keep the original paper cast available for comparisons and the old villain palette.
  const billModel=params.get('bill')==='classic'||params.has('villains')&&params.get('villains')!=='all'
    ? 'bill-swarm' : 'medical-bill';
  async function loadCrowd(q) {
    if (!crowdModels.has(q)) {
      const suffix=q==='high'?'-high':'';
      const [villains,models]=await Promise.all([loadVillains3D(loader,villainKinds,q),Promise.all([billModel,'spam-likely','late-night-donut'].map(async name=>{
        const glb=await loader.loadAsync('models/'+name+suffix+'.glb?v=445');
        const mesh=glb.scene.getObjectByProperty('isMesh',true);
        if (mesh.material.map) mesh.geometry.userData.crowdMap=mesh.material.map;
        return mesh.geometry;
      }))]);
      models.villains=villains; // textured office villains
      crowdModels.set(q,models);
    }
    return crowdModels.get(q);
  }
  // Step 8. Reuse downloaded kit, prop and desk buffers for the close shot.
  T.Cache.enabled=true;
  // Dec 16: the four Meshy heroes. One rig object for the session; the title lineup swaps
  // the model behind it (heroes.js). The last pick is remembered on this device.
  const heroRigs=new Map();
  // Dec 16: Artie's mug for the Meshy heroes, read once from his model (heroes.js attachMug). A missing mug never blocks a hero.
  let mugFile=null;
  const mugSource=()=>mugFile||(mugFile=loader.loadAsync('models/artie-game.glb?moves=21').catch(()=>null));
  function heroRig(slug,q){
    const studio=studioHero3D(slug,params);
    const key=slug?slug+'|'+q:'classic';
    if(!heroRigs.has(key))heroRigs.set(key,Promise.all([loader.loadAsync(slug?heroModel3D(slug,q,params):'models/artie-game.glb?moves=21'),
      studio?loader.loadAsync('models/'+slug+'-drink.glb').catch(()=>null):slug?mugSource():null])
      .then(([g,mug])=>{
        const r=studio?createStudioHero(g,mug,slug):slug?createMeshyHero(g,mug,slug):createArtie(room,g);
        if(r.root.parent&&heroRigs.size>1)r.root.parent.remove(r.root); // only the rig in use is in the scene
        return r;
      }).catch(e=>{heroRigs.delete(key);throw e;}));
    return heroRigs.get(key);
  }
  const heroParam=params.has('hero')?HEROES_3D.findIndex(h=>h.slug&&h.slug===params.get('hero')):-1;
  let heroPick=params.get('hero')==='artie'||params.get('hero')==='classic'?0:heroParam>=0?heroParam:
    Math.max(0,HEROES_3D.findIndex(h=>{try{return h.id===localStorage.getItem('ms3d-hero');}catch{return false;}}));
  const skipStaff=!!test||preview||params.get('diag')==='1'||(lab&&params.get('cart')==='1')||!INTERNS.enabled;
  // The Lounge and chase share this object. Populate it behind the
  // selector, without replacing the counter and cover callback they install.
  const staff=skipStaff||(params.get('intern')==='0'&&params.get('lounge')==='0')?null:{};
  const curtain=$('#curtain');
  // A request that never answers used to leave "Opening the office…" up forever. Say so, and offer the fix.
  const slowLoad=setTimeout(()=>{
    if(curtain.hidden)return;
    curtain.textContent='Still opening the office. Slow connection? Tap to reload.';
    curtain.style.cursor='pointer';curtain.style.pointerEvents='auto';curtain.onclick=()=>location.reload();
  },15000);
  let waitingForStaff=false;
  function shiftReady(){
    if(!staff||staff.people){
      if(waitingForStaff)curtain.hidden=true;
      waitingForStaff=false;
      return true;
    }
    if(!waitingForStaff){
      curtain.textContent='Clocking in the crew…';
      curtain.hidden=false;waitingForStaff=true;
    }
    return false;
  }
  const [game,models,lootArt]=await Promise.all([heroRig(heroSlug3D(HEROES_3D[heroPick],params),quality),
    loadCrowd(quality),createLootArt(room,loader,quality),room.load(),document.fonts.load('16px Silkscreen')]);
  clearTimeout(slowLoad);curtain.style.cursor='';curtain.onclick=null;
  $('#curtain').textContent='Setting the stage…';
  const resetGates=captureDoors(room);
  const hero={...start,hp:player.hp,speed:player.speed,interval:coffee.every,damage:coffee.damage,
    who:'officeWorker',walking:false,clean:0,still:0,jogging:false,unhit:0,showGap:0,showOff:false,kills:[],clock:0,xp:0,level:1,need:level.first,mercy:0};
  const bills=[], gems=[];
  const rig=createHeroRig(scene,prefs); rig.use(game,heroSlug3D(HEROES_3D[heroPick],params));
  hero.who=HEROES_3D[heroPick].id;
  const effects=createDefeats(room,prefs), crowd=createCrowd(room,models,hero,bills,effects);
  if (!prefs.sound) effects.sound(false);
  const power=createPowerFX(room,rig,prefs,params); // Dec 15: PTO slow-mo waves, Energy Drink glow
  const fresh={...hero};
  let heroTurn=0;
  // Swap the hero model in place (title lineup, a resumed shift, a quality change).
  async function useHero(i,q=quality,beforeSwap){
    const turn=++heroTurn,entry=HEROES_3D[i],slug=heroSlug3D(entry,params);
    const next=await heroRig(slug,q);
    if(beforeSwap&&turn===heroTurn)await beforeSwap();
    if(turn!==heroTurn)return false; // a newer pick won
    heroPick=i;hero.who=fresh.who=entry.id;
    if(params.get('save')!=='fresh')try{localStorage.setItem('ms3d-hero',entry.id);}catch{}
    rig.use(next,slug);rig.tick(hero,0,false);
    return true;
  }
  let elapsed=0, playing=false, celebration=0;
  const clamp=T.MathUtils.clamp, S=Math.SQRT1_2;
  const elevation=view.elevation*Math.PI/180, sin=Math.sin(elevation), cos=Math.cos(elevation);
  // Camera (Dec 14, Rami): Wide is the default on desktop, Close on phones.
  // ?zoom= wins, then the saved setting. Diag keeps Close so rows compare.
  let cx=start.x, cz=start.z, zoom=['close','wide'].includes(params.get('zoom')) ? params.get('zoom') :
    params.get('diag')==='1' ? 'close' :
    ['close','wide'].includes(prefs.camera) ? prefs.camera : (touch || innerWidth<1024 ? 'close' : 'wide');
  // Diagnostic switches (diag.js, ?diag=1). All off in normal play.
  const D={ratio:0, noEvents:false, noCast:false, blank:false, noTilt:!!showcase}, empty=new T.Scene();
  let ui;
  let pickerDetail=false;
  // Studio visit only. Ease back to the selected gameplay lens as soon as the
  // player walks away or the director steps out from behind the cart.
  const reorgVisit=!!studio && !params.has('zoom');
  if(studio==='hands')document.body.classList.add('conference-visit');
  if(['watch','review','bullpen','party'].includes(studio))document.body.classList.add('watch-visit');
  if(reorgVisit)document.body.classList.add('cart-visit');
  let focus=reorgVisit?1:0, releasing=false;
  const [minSpan,minHeight,minWidth]=({
    party:[3.26,2.76,4.12],bullpen:[3.12,2.62,2.6],review:[4.3,3.44,3.38],
    watch:[3.2,2.73,2.6],hands:[4.6,3.7,3.58]
  })[studio]||[3.95,3.48,3.02];
  function frameVisit(w,h){
    const span=Math.max(minSpan,minHeight*Math.sqrt(w/h),minWidth*Math.sqrt(h/w));
    const fightSpan=Math.max(8.65,view[zoom]);
    const unit=(fightSpan+(span-fightSpan)*focus)/Math.sqrt(w*h);
    camera.right=w*unit/2;camera.left=-camera.right;
    camera.top=h*unit/2;camera.bottom=-camera.top;
    look.project();
  }
  // Only a lost foreground phone run starts lean. A normal background
  // discard or a forced quality comparison must not change the next run.
  let lightPhone=!!(quality==='phone'&&!params.has('q')&&window.FLIGHT?.interruptedPlay);
  room.lightPhone=D.lightPhone=lightPhone;
  room.particleTier=lightPhone?1:0;
  function resize() {
    const w=stage.clientWidth,h=stage.clientHeight;
    if (!w || !h) return;
    // Match office-sample on Phone. Keep projection and HUD in CSS pixels.
    const native=devicePixelRatio || 1;
    const normal=quality==='phone' ? Math.min(native,OFFICE.phonePixelRatio) : native;
    // Smooth fine hair and glasses in the picker, without increasing the in-run render cost.
    const compact=quality==='phone'||contextLosses>0;
    const cap=contextLosses?400000:lightPhone?480000:room.afterdark?640000:710000;
    const ratio=compact?Math.min(D.ratio||normal,contextLosses?1.15:1.5,Math.sqrt(cap/(w*h))):
      D.ratio || (pickerDetail?Math.max(normal,Math.min(2,Math.sqrt(3000000/(w*h)))):normal);
    const canvas=renderer.domElement;
    if (canvas.width!==Math.floor(w*ratio) || canvas.height!==Math.floor(h*ratio) ||
        renderer.getPixelRatio()!==ratio) {
      renderer.setDrawingBufferSize(w,h,ratio);
      canvas.style.width=w+'px';
      canvas.style.height=h+'px';
    }
    const unit=view[zoom]/Math.sqrt(w*h);
    camera.right=w*unit/2; camera.left=-camera.right;
    camera.top=h*unit/2; camera.bottom=-camera.top;
    ui?.invalidate();
    look.project(); // Diorama
    if(reorgVisit)frameVisit(w,h);
  }
  function aim(dt) {
    // Project the four viewport corners onto the floor. Stop tracking at the walls,
    // yielding just enough at cutaway corners to keep Artie clear of the HUD.
    const adaptive=!studio&&!test&&!preview&&!showcase;
    const suite=adaptive?clamp(Math.min((hero.x-42)/5,(-15-hero.z)/5),0,1):0;
    const department=room.living?.fight?.b;
    const shot=adaptive&&room.cinema?.frame.shot;
    const action=adaptive?Math.max(suite,department||room.living?.departure?1:clamp((bills.length-22)/32,0,1)):0;
    const framing=prefs.motion?0:action;
    const shift=shot&&!prefs.motion?shot.zoom:0;
    const goal=clamp(1-framing*(camera.right<camera.top?.23:.14)+shift,.72,1.105);
    if(Math.abs(camera.zoom-goal)>.0001){
      camera.zoom+=(goal-camera.zoom)*(1-Math.exp(-dt/(shot?.phase==='finish'?.22:.38)));
      look.project();
    }
    D.focusAction=action;
    const margin=studio?0:(1-suite)*S*(camera.right+camera.top/sin);
    const mx=Math.min(margin,(bounds.x1-bounds.x0)/2);
    const mz=Math.min(margin,(bounds.z1-bounds.z0)/2);
    const dx=clamp(hero.x,bounds.x0+mx,bounds.x1-mx)-hero.x;
    const dz=clamp(hero.z,bounds.z0+mz,bounds.z1-mz)-hero.z;
    const pan=ui?.running?OFFICE.extras.pan:0;
    const side=clamp((dx+dz)*S+(pan?ui.panX*camera.right*pan:0),-camera.right*.62,camera.right*.62);
    const limit=Math.max(0,camera.top*.62-body.hero*.42)/sin;
    const depth=clamp((dz-dx)*S+(pan?ui.panY*camera.top*pan/sin:0),-limit,limit);
    const k=1-Math.exp(-dt/view.follow);
    cx+=(hero.x+S*(side-depth)-cx)*k;
    cz+=(hero.z+S*(side+depth)-cz)*k;
    if(department&&!prefs.motion){
      // Fit a duo on narrow displays, without losing the movement target.
      const x=department.px-hero.x,z=department.pz-hero.z;
      const weight=Math.min(.30,camera.right*.36/Math.max(.01,Math.hypot(x,z)));
      cx+=k*(x*weight-S*(side-depth));
      cz+=k*(z*weight-S*(side+depth));
    }
    const targetBoss=showcase&&window.PLAY?.bosses.boss;
    if(targetBoss){
      cx+=(targetBoss.x-cx)*.29;cz+=(targetBoss.z-cz)*.29;
    }
    const entrance=room.director?.entry;
    if(entrance&&!prefs.motion){
      const t=room.director.time-entrance.at;
      if(t<1.6){
        const blend=.39*Math.sin(t*Math.PI/1.6);
        const ox=entrance.x-hero.x,oz=entrance.z-hero.z;
        const amount=blend*Math.min(1,Math.min(camera.right,camera.top)/Math.max(.1,Math.hypot(ox,oz)));
        cx+=k*ox*amount;cz+=k*oz*amount;
      }
    }
    const y=targetBoss?1.36:body.hero*.44+suite*.78;
    if(reorgVisit){
      const target=releasing?0:clamp(1-Math.hypot(hero.x-start.x,hero.z-start.z)/1.55,0,1);
      if(focus!==target){
        focus+=(target-focus)*(1-Math.exp(-dt/.31));
        if(Math.abs(target-focus)<.0008)focus=target;
        frameVisit(stage.clientWidth,stage.clientHeight);
      }
      const angle=elevation-focus*(['bullpen','party'].includes(studio) ? .39 : .24);
      if(studio==='party')look.follow(cx+.20*focus,y+.46*focus,cz-4.31*focus,Math.sin(angle),Math.cos(angle));
      else if(studio==='bullpen')look.follow(cx+.13*focus,y+.12*focus,cz-3.53*focus,Math.sin(angle),Math.cos(angle));
      else if(studio==='review')look.follow(cx+1.25*focus,y+.43*focus+(window.PLAY?.bosses.review?.lift||0)*.76,cz-2.09*focus,Math.sin(angle),Math.cos(angle));
      else if(studio==='watch')look.follow(cx+.88*focus,y+.46*focus,cz-1.46*focus,Math.sin(angle),Math.cos(angle));
      else look.follow(cx+(studio==='hands' ? .99 : .32)*focus,y+.21*focus,cz-(studio==='hands'?1.13:.74)*focus,Math.sin(angle),Math.cos(angle));
    }else{
      const kick=room.combos?.kick;
      const shake=prefs.motion?0:1-.63*action;
      const hit=room.fallout?.kick,recoil=room.cinema?.kick;
      const lead=shot&&!prefs.motion?shot:null;
      look.follow(cx+(lead?.x||0)+((kick?.x||0)+(hit?.x||0)+(recoil?.x||0))*shake,y,cz+(lead?.z||0)+((kick?.z||0)+(hit?.z||0)+(recoil?.z||0))*shake,sin,cos);
    }
    room.updateSkyParallax(cx,cz,prefs.motion);
    room.follow(hero.x,hero.z);
  }
  function pressed(attr,value) {
    for (const b of all('[data-'+attr+']')) b.setAttribute('aria-pressed',b.dataset[attr]===value);
  }
  pressed('quality',quality);
  for (const b of all('[data-quality]')) b.onclick=()=>ui.quality(b.dataset.quality);
  async function changeQuality(q){
    if (!playing || quality===q) return;
    playing=false;
    $('#curtain').hidden=false;
    try {
      const nextModels=await loadCrowd(q);
      T.Cache.enabled=true;
      await lootArt.load(q);
      await room.setQuality(q);
      await title.load(q); // Step 8
      if(rig.slug)await useHero(heroPick,q); // Meshy heroes come in Phone and High
      crowd.setModels(nextModels);
      quality=q;
      resize();
      pressed('quality',q);
      const url=new URL(location.href);
      url.searchParams.set('q',q);
      history.replaceState(null,'',url);
      renderer.compile(scene,camera);
      draw(); await frame();
      return true;
    } catch (error) {
      console.error(error);
      hint.hidden=false;hint.textContent="Could not switch quality. Check your connection.";
    } finally {
      T.Cache.clear();T.Cache.enabled=false;
      last=performance.now();
      $('#curtain').hidden=true; playing=true;
    }
  };
  function setZoom(z) {
    if (!view[z]) return;
    zoom=z; pressed('zoom',zoom); resize();
  }
  for (const b of all('[data-zoom]')) b.onclick=()=>setZoom(b.dataset.zoom);
  pressed('zoom',zoom);
  addEventListener('resize',resize);
  resize(); aim(10);


  // Touch-zone stick (Ben's playtest, Dec 14): catch either thumb anywhere in
  // the lower 70%. Direction is thumb vs. the stick's own base, and the base
  // trails the thumb past the rim so turning around is instant.
  const keys=new Set(), stick=$('#stick'), knob=$('#stick i'), rest=$('#rest');
  let pointer=null, ox,oy,sx=0,sy=0,stickX=0,stickY=0;
  const ring=$('#mouse-ring'),foot=new T.Vector3();
  let mouse=null;
  function release() { mouse=null;ring.hidden=true;pointer=null; sx=sy=stickX=stickY=0; stick.hidden=true; rest.classList.remove('steering'); }
  stage.onpointerdown=e=>{
    if (preview || !playing || !ui.running || celebration>0 || pointer!==null) return;
    if(e.pointerType==='mouse'){
      if(e.button!==0)return;
      pointer=e.pointerId;stage.setPointerCapture(pointer);mouse={};stage.onpointermove(e);return;
    }
    if(e.clientY<innerHeight*.3)return;
    // Step 7. A fixed base stays anchored when the thumb leaves the rim.
    const fixed=prefs.stick==='fixed';
    if (fixed) {
      const r=rest.getBoundingClientRect();
      ox=r.left+r.width/2; oy=r.top+r.height/2;
      if (Math.hypot(e.clientX-ox,e.clientY-oy)>view.stick*2) return;
    }
    pointer=e.pointerId; stage.setPointerCapture(pointer);
    if (!fixed) {ox=e.clientX; oy=e.clientY;}
    stick.style.transform='translate('+ox+'px,'+oy+'px) translate(-50%,-50%)';
    stick.hidden=false;
    rest.classList.add('steering'); stage.onpointermove(e);
  };
  stage.onpointermove=e=>{
    if (pointer!==e.pointerId) return;
    if(mouse){
      mouse.x=e.clientX;mouse.y=e.clientY;ring.hidden=false;
      ring.style.transform='translate('+mouse.x+'px,'+mouse.y+'px) translate(-50%,-50%)';return;
    }
    let x=e.clientX-ox,y=e.clientY-oy;
    const d=Math.hypot(x,y),r=view.stick;
    if (d>r) {
      if (prefs.stick!=='fixed') {ox=e.clientX-x/d*r; oy=e.clientY-y/d*r;} x=x/d*r; y=y/d*r;
      stick.style.transform='translate('+ox+'px,'+oy+'px) translate(-50%,-50%)';
    }
    sx=x/r; sy=y/r;
    knob.style.transform='translate('+x+'px,'+y+'px) translate(-50%,-50%)';
  };
  stage.onlostpointercapture=stage.onpointercancel=stage.onpointerup=e=>{if(pointer===e.pointerId) release();};
  addEventListener('blur',()=>{keys.clear();release();});
  addEventListener('orientationchange',release);
  document.addEventListener('visibilitychange',()=>{if(document.hidden){keys.clear();release();}});
  // Safari can interrupt an existing context while the app is in the background.
  // Resume from a trusted gesture, without changing the player's sound setting.
  function wakeAudio(){
    if(!document.hidden&&effects.ac?.state!=='running')effects.audioInit();
  }
  addEventListener('pointerdown',wakeAudio);
  addEventListener('pointerup',wakeAudio);
  addEventListener('keydown',wakeAudio);
  // Step 7. The UI owns menu navigation, the guard and the shift lifecycle.
  let deck=createDeck(hero,params);
  function showChoices(ended,killer) {
    if (ended) ui.finish(killer);
    else {
      ui.promote(deck);
      // Beat audio step 5: a promotion lands on the beat (the recorded sting, or three quick notes while it rests).
      const m=window.PLAY&&PLAY.music;
      if(!(m&&m.sting&&m.sting('levelUp')))effects.promote();
    }
  }
  addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
  function input(dt) {
    let x=+ (keys.has('d')||keys.has('arrowright')) - (keys.has('a')||keys.has('arrowleft'));
    let y=+ (keys.has('s')||keys.has('arrowdown')) - (keys.has('w')||keys.has('arrowup'));
    if(pointer!==null&&!mouse){
      // Remap the active throw so the first movement is a small step.
      // Release and direction reversals are immediate, even on slow frames.
      const len=Math.hypot(sx,sy),amount=Math.min(1,Math.max(0,(len-.16)/.84));
      const blend=!amount||sx*stickX+sy*stickY<=0?1:1-Math.exp(-dt/.033);
      stickX+=(sx*amount/(len||1)-stickX)*blend;
      stickY+=(sy*amount/(len||1)-stickY)*blend;
      x=stickX;y=stickY;
    }
    if(mouse){
      foot.set(hero.x,0,hero.z).project(camera);
      x=mouse.x-(foot.x+1)*innerWidth/2;y=(mouse.y-(1-foot.y)*innerHeight/2)/sin;
      if(Math.hypot(x,y)<view.stick*.28)x=y=0;
    }
    if (ui.padMoving) {x=ui.x;y=ui.y;}
    if (!ui.running || celebration>0) return;
    hero.velocity=0;
    const auto=room.finale?.steer(Math.hypot(x,y));
    if(auto){x=(auto.dx+auto.dz)*S;y=(auto.dz-auto.dx)*S;}
    const length=Math.hypot(x,y), px=hero.x,pz=hero.z;
    const threshold=(pointer!==null&&!mouse&&!ui.padMoving) ? .025 : view.deadZone;
    const pushing=length>threshold, wl=Math.hypot(x-y,x+y)||1;
    const habit=style.move(dt,pushing?(x-y)/wl:0,pushing?(x+y)/wl:0); // Breakaway momentum, Clocked In steady hands
    if (pushing) {
      const jog=hero.drink>0?OFFICE.loot.drink.speed:hero.jogging?player.jogSpeed:1; // Artie moves: 8% faster while jogging
      // Apply the movement boost after saved stats, so resumes never stack it.
      const stride=hero.speed*player.walkMult*(room.living?.speed||1)*(room.paths?.speed||1)*habit*jog*(hero.treat?.speed||1)*run.slow*(hero.bossSlow||1)/pixels*dt*S/Math.max(1,length); // Step 6: Donut slow; step 13: mistletoe
      const step=auto?Math.min(stride,auto.distance*S):stride;
      room.move(hero,body.heroRadius,(x-y)*step,(x+y)*step);
    }
    hero.pushing=pushing;
    hero.pushX=(x-y)/wl;hero.pushZ=(x+y)/wl;
    hero.walking=hero.x!==px||hero.z!==pz;
    if (hero.walking) {
      hero.face=Math.atan2(hero.x-px,hero.z-pz);
      const moved=Math.hypot(hero.x-px,hero.z-pz);
      hero.velocity=moved*pixels/dt;
      if(run.age<OFFICE.hustle.bonusUntilAge)run.ledger.walk(moved*pixels); // Step 9
      room.paths?.walk(moved);career.walk(moved); // Getting Your Steps In (meters)
    }
    // Walk clean for a while and Artie breaks into a jog. A short pause
    // (bumping a desk, a thumb slip) doesn't count as stopping.
    if (hero.walking) {hero.clean+=dt;hero.still=0;}
    else if ((hero.still+=dt)>player.jogGrace) hero.clean=0;
    hero.jogging=hero.clean>=player.jogAfter;
    // Show-offs: firing on all cylinders while standing still earns a silly move.
    hero.clock+=dt;hero.unhit+=dt;hero.showGap+=dt;
    while(hero.kills.length&&hero.kills[0]<hero.clock-player.showClean)hero.kills.shift();
    if(hero.still>=player.showStill&&hero.unhit>=player.showClean&&hero.showGap>=player.showGap
      &&hero.kills.length>=player.showKills){hero.showOff=true;hero.showGap=0;}
  }

  // Reuse slots for the entire run. At capacity, bank additional XP in an existing gem.
  const reserve=Array.from({length:spawn.max},()=>({}));
  // Step 6: one clock and spawn pool for all office enemies.
  const run=createRun({params,hero,bills,reserve,room,crowd,test,achieve:career.achieve,endAge:retirementAge(career.meta)});
  // Dec 16: each hero's body, habit and favorite weapons (hero-styles.js, numbers in data.js heroStyles).
  const style=createHeroStyle({hero,run,power,room,bills,effects,pixels});
  const desks=[];
  for(const c of room.plan.chunks){
    for(const d of c.desks)desks.push({x:d.x-.61,z:d.z+.41});
    for(const p of c.props)if(p.key==='executive_desk'||p.key==='reception_counter'){
      // Leave room for the final stamp and service bell on the lobby counter.
      desks.push(p.key==='reception_counter'&&p.x===4.9&&p.z===-6.22 ? {x:p.x+.32,z:p.z+.22} : p);
    }
  }
  const loot=createLoot({trace:lab?.trace,hero,run,gems,bills,desks,achieve:career.achieve,pop:effects.pickup,
    visible(b){
      const dx=b.px-cx,dz=b.pz-cz;
      const y=(dz-dx)*S*sin+(body.hero*.44-body.bill*b.size*.5)*cos;
      return Math.abs((dx+dz)*S)<=camera.right&&Math.abs(y)<=camera.top;
    },
    leave(b,i){effects.leave(b);run.pay(b);remove(bills,i,reserve);},
    // PTO Day: time slows and everyone on screen is paid off in waves, nearest first.
    sweep(list){
      effects.whoomp();
      power.sweep(list,hero,b=>{
        if(b.dying||b.lead==='department'||!bills.includes(b))return;
        run.pay(b);effects.defeat(b);
        const dx=b.x-hero.x,dz=b.z-hero.z,d=Math.hypot(dx,dz)||1;
        b.kx=dx/d*2.4;b.kz=dz/d*2.4;
      });
    },
    taken(kind){
      if(kind==='pack')liftPack(gems,hero,timingStyle);
      lab?.trace('pickup',{kind,x:hero.x,z:hero.z});
      power.taken(kind,hero);
    },
    extraGem(b){drop(b,0,0,0);},
    open(tier,why){lab?.trace("bonus",{tier,score:run.score});ui.gift(tier,deck,false,why);}
  });
  run.router.birthday=loot.birthday;
  // Step 13: the office bosses (bosses.js). They borrow a Bill slot, so weapons and the gift card drop just work.
  const bosses=createBosses({studio,room,loader,hero,bills,reserve,run,crowd,effects,loot,achieve:career.achieve,params,test,
    prefs,showcase,getQuality:()=>quality,view:()=>({cx,cz}),
    // Stage C: a slide or a clock hand hits like a Bill would (same mercy window), with the attack's own damage.
    hurt:(kind,damage,source,reason='boss pattern',area)=>hero.mercy<=0 && ui.running && hurt({kind,source,reason,area,attackDamage:damage}),
    visible(b){
      const dx=b.px-cx,dz=b.pz-cz;
      const y=(dz-dx)*S*sin+(body.hero*.44-body.bill*b.size*.5)*cos;
      return Math.abs((dx+dz)*S)<=camera.right*.92&&Math.abs(y)<=camera.top*.92;
    }});
  const saves=createShiftSave({params,hero,run,career,loot,getDeck:()=>deck});
  function punchIn(saved){
    rival?.reset();career.begin();
    const m=career.latest();
    hero.benefits=Object.values(m.ranks).some(n=>n>0);
    run.setEndAge(retirementAge(m));
    hero.speed=player.speed;hero.damage=coffee.damage;hero.interval=coffee.every;
    hero.unhit=hero.showGap=0;hero.kills.length=0;hero.showOff=false;
    deck=createDeck(hero,params,m,room.practiceKit);
    if(!saved)style.fresh(deck);
    if(soundcheck){
      // Promotions are earned one rank at a time. Five evolutions stand in
      // for earlier boss rewards and do not inflate the enemy health curve.
      const {levels}=deck.loadout();
      const target=Object.values(levels).reduce((sum,n)=>sum+n,0);
      while(hero.level<target){
        hero.level++;hero.need=Math.round(hero.need*level.growth)+level.step;
      }
    }
    if(lab&&params.has('level')){
      const target=Math.min(80,Number(params.get('level')));
      const cards=Array.from({length:hero.cards||3},()=>({firstChild:{},querySelector(){return {}}}));
      while(hero.level<target){
        deck.deal(cards);deck.pick(0);deck.clearPicks();
        hero.level++;hero.need=Math.round(hero.need*level.growth)+level.step;
      }
    } // the hero's body and starting weapon (a resumed shift keeps its own)
    // New Hire Orientation (as in 2D): a fresh save's first shifts start with +2 health. A resumed shift keeps its saved health.
    const NH=OFFICE.bill.newHire;
    hero.newHire=(m.runsPlayed||0)<NH.runs;
    if(hero.newHire)hero.hp=hero.maxHp+=NH.bonusMaxHp;
    saves.start(saved);
    room.paths?.begin(m,!!saved);room.living?.begin();
    if(pathsTest&&room.legendary)room.legendary.apply(Object.fromEntries(room.legendary.owned().map(k=>[k,1])));
    style.begin();
    bosses.begin(!!saved);
    deck.listen((key,final,evolution)=>{
      if(evolution)career.achieve('evolve',{name:evolution});
      effects.encore.upgrade(key,final,evolution);
    });
    if(saved){
      elapsed=run.seconds;
      weapons.reset();rig.tick(hero,0,false);aim(10);
      run.repopulate(spawnBill);
    }
    return deck;
  }
  // Preserve the original XP pool limit and reserve separate space for coins.
  const capacity=spawn.max*2;
  let looseGems=0;
  const spareGems=Array.from({length:capacity},()=>({}));
  // Step 4: shared combat and rendering pools.
  // Dec 15: Dad Joke bubbles with the hero's own recorded voice (jokes.js).
  const jokes=createJokes(hero,run,effects);
  room.breakables=room.plan.solids.filter(s=>s.views&&!s.podCopier);
  if(!showcase&&!test&&!preview&&params.get('diag')!=='1'){
    room.combos=effects.combos=createOfficeCombos({room,hero,bills,gems,effects,run,power,prefs,
      comboTest,getQuality:()=>quality,bossFight:()=>!!bosses.active});
  }
  if(room.combos&&!studio&&(!soundcheck||drill||chaosTest||overtimeTest||pathsTest)){
    room.incidents=createOfficeIncidents({room,hero,bills,run,crowd,effects,prefs,power,drill,
      spawnBill,loot,bossFight:()=>!!bosses.active});
  }
  if(room.incidents){
    room.workshop=soundcheck==='paths'&&params.get('show')==='workshop';
    room.leadCast=createDepartmentCast(room,loader,hero,prefs,()=>quality,true);
    if(room.workshop)await room.leadCast.prepare(4);
  }
  if(room.incidents&&!drill){
    room.chaos=effects.chaos=createOfficeChaos({room,hero,bills,run,crowd,prefs,power,effects,demo:chaosTest,
      spawnBill,loot,bossFight:()=>!!bosses.active});
  }
  if(room.chaos&&(!soundcheck||overtimeTest||pathsTest)){
    room.legendary=createLegendaryMutations({getDeck:()=>deck,demo:overtimeTest||pathsTest});
    room.director=effects.director=createShiftDirector({room,hero,bills,run,power,prefs,bosses,effects,demo:overtimeTest,getQuality:()=>quality});
  }
  const scriptedStart=['give','gift','loot','power','drink','boss'].some(key=>params.has(key));
  if(room.director&&(pathsTest||(!soundcheck&&!scriptedStart))){
    room.living=effects.living=createLivingOffice({room,hero,bills,run,crowd,spawnBill,prefs,power,bosses,demo:livingTest,wing});
    room.departmentCast=createDepartmentCast(room,loader,hero,prefs,()=>quality);
    if(livingTest)await room.departmentCast.prepare(wing);
    if(!soundcheck||personalityTest)room.personality=effects.personality=createPersonality({room,hero,run,bills,spawnBill,effects,prefs,rig,demo:personalityTest});
    if(!livingTest)room.paths=createShiftPaths({room,run,hero,bills,gems,crowd,bosses,prefs,power,demo:pathsTest});
  }
  if(room.legendary)room.specials=effects.specials=createOfficeSpecials({room,hero,bills,run,effects,getDeck:()=>deck,demo:personalityTest});
  if(room.personality)room.finale=effects.finale=createOfficeFinale({room,hero,prefs,crowd,power});
  if(room.personality)room.fallout=effects.fallout=createOfficeFallout({room,hero,run,prefs,power});
  room.furniture=createFloorDamage({room,hero,bills,crowd,effects,loader,prefs,run,floorTest,power,
    off:!!(showcase||test||preview||params.get('diag')==='1'),getQuality:()=>quality,getDeck:()=>deck});
  const weapons=createWeapons(room,rig,hero,bills,reserve,run,effects,jokes);
  // Errands (Dec 15): TO-DOs you stand still to finish. Bits are the paper, drops and dust tasks throw.
  const bits=createTaskBits(room);
  effects.encore=createOfficeEncore({hero,bosses,power,bits,effects,prefs,getDeck:()=>deck});
  const errands=createErrands({room,crowd,hero,run,bits,camera,params,off:showcase||['review','bullpen','party'].includes(studio)||!!test||preview||params.get('diag')==='1',
    reward(e,prop,P){
      const spot={x:hero.x,z:hero.z,t:mix.gem};
      if(e.reward==='coins')for(const o of [-30,-15,0,15,30])drop(spot,0,1,o);
      else if(e.reward==='snack')loot.spawn('pizza',hero.x+(prop.x-hero.x)*.35,hero.z+(prop.z-hero.z)*.35);
      else if(e.reward==='heal')hero.hp=Math.min(hero.maxHp||player.hp,hero.hp+3);
      // Bonus XP rides in one gem: half a level, or a whole level plus half for the roadmap.
      const value=Math.ceil(hero.need*P.xpLevelFrac+(e.reward==='level'?Math.max(1,hero.need-hero.xp):0));
      drop(spot,0,0,0,value/(hero.xpMult||1));
      effects.ding();
      loot.bonus(e.id);
    },
    defeatNear(x,z,radius){
      for(const b of bills){
        if(b.dying||b.boss||b.isBoss||b.lead==='department')continue;
        const dx=b.x-x,dz=b.z-z,d=Math.hypot(dx,dz);
        if(d>radius)continue;
        run.pay(b);effects.defeat(b);b.kx=(d?dx/d:1)*3;b.kz=(d?dz/d:0)*3;
      }
    }});
  // A cut crown with a shallow table and a dark girdle. The same stone
  // and light response are used at all XP tiers, including the magnet arc.
  const cut=new T.LatheGeometry([[0,-1],[1,-.09],[1,.08],[.57,.65],[0,.65]]
    .map(([r,h])=>new T.Vector2(r,h)),6).toNonIndexed();
  cut.computeVertexNormals();cut.scale(gem.size/pixels,gem.size/pixels,gem.size/pixels);
  const stones=new T.InstancedMesh(cut,
    new T.MeshToonMaterial({gradientMap:room.toonSteps}),capacity);
  stones.frustumCulled=false;stones.count=0;
  scene.add(stones);
  // r128 sizes lazy color buffers from the current draw count, initially zero.
  stones.instanceColor=new T.InstancedBufferAttribute(new Float32Array(capacity*3),3).setUsage(T.DynamicDrawUsage);
  // A rolled edge, recessed field and raised dollar stamp in one draw.
  const blank=new T.LatheGeometry([[0,-.13],[.89,-.13],[1,-.08],[1,.08],[.92,.17],[.77,.17],[.7,.09],[0,.09]]
    .map(([r,h])=>new T.Vector2(r,h)),14).toNonIndexed();
  const brass=Array.from(blank.attributes.position.array),inks=[];
  const stampColor=new T.Color();
  for(let i=0;i<brass.length;i+=9){
    const r=Math.hypot(brass[i],brass[i+2]);
    stampColor.copy(room.col(r<.73?0xb66b2c:brass[i+1]>.11?0xffdc84:0xd89545));
    for(let j=0;j<3;j++)inks.push(stampColor.r,stampColor.g,stampColor.b);
  }
  const die=new T.BoxGeometry(1,1,1).toNonIndexed().attributes.position;
  function strike(x,z,w,d){
    for(let i=0;i<die.count;i++){
      brass.push(x+w*die.getX(i),.13+.075*die.getY(i),z+d*die.getZ(i));
      inks.push(1,.79,.36);
    }
  }
  strike(0,0,.095,1.24);
  for(const j of [-1,0,1])strike(0,j*.35,.67,.14);
  for(const j of [-1,1])strike(.275*j,.174*j,.13,.27);
  const mint=new T.BufferGeometry();
  mint.setAttribute('position',new T.Float32BufferAttribute(brass,3));
  mint.setAttribute('color',new T.Float32BufferAttribute(inks,3));mint.computeVertexNormals();
  const tokens=new T.InstancedMesh(mint,new T.MeshToonMaterial({gradientMap:room.toonSteps,
    vertexColors:true,emissive:0x210e02}),capacity);
  tokens.name='Payday';tokens.count=0;tokens.frustumCulled=false;scene.add(tokens);
  tokens.instanceMatrix.setUsage(T.DynamicDrawUsage);
  const dummy=new T.Object3D();
  const amber=room.col(0xffab40),violet=room.col(0xd995ff);
  const glint=new T.Color(4,4,4),blue=room.col(gem.color);
  stones.material.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',
      '#include <color_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * .55;');
  };
  if(!studio&&!preview&&!test){
    room.cinema=createOfficeCinema(room,hero,prefs,run,rig);
    effects.rhythm=room.cinema.rhythm;
  }
  const workshopArt=room.workshopArt=createWorkshopArt(room,loader,()=>quality,prefs);
  function drawLoot() {
    lootArt.draw(quality,loot,hero);
    // Keep a single source of truth for collection, bounce and flight.
    tokens.count=0;
    let visible=0;
    for (let i=0;i<gems.length;i++) {
      const g=gems[i];
      if (g.age<0) continue;
      const jump=Math.sin(Math.PI*Math.min(1,g.age/mix.jump));
      dummy.position.set(g.x,(g.lift||0)+.21+.035*Math.sin(elapsed*5+i)+jump*.48,g.z);
      if(g.coin){
        dummy.rotation.set(prefs.motion?.42:.45+.28*Math.sin(4*elapsed+i),-.785,
          prefs.motion?0:.32*Math.sin(3*elapsed+i),'YXZ');
        dummy.scale.setScalar(.137*(1+.32*jump));dummy.updateMatrix();
        tokens.setMatrixAt(tokens.count++,dummy.matrix);
        continue;
      }
      dummy.rotation.set(0,prefs.motion?i:elapsed*2+i,0);
      dummy.scale.set(1,1.4,1);
      dummy.scale.multiplyScalar((1+.65*jump)*(g.value>=gem.xp*5?1.6:g.value>=gem.xp*3?1.32:1));
      stones.setColorAt(visible,g.age<mix.flash ? glint : g.value>=gem.xp*5?amber:g.value>=gem.xp*3?violet:blue);
      dummy.updateMatrix();stones.setMatrixAt(visible++,dummy.matrix);
    }
    tokens.visible=tokens.count>0;
    if(tokens.visible)tokens.instanceMatrix.needsUpdate=true;
    stones.count=visible; stones.instanceColor.needsUpdate=true; stones.instanceMatrix.needsUpdate=true;
    // Hysteresis keeps the visual budget stable at the edge of a pack.
    // Never suppress enemy tells, attack footprints, or simulation events.
    let close=0;
    for(const b of bills){
      if(!b.dying&&(b.x-hero.x)**2+(b.z-hero.z)**2<16&&++close===12)break;
    }
    room.closeBills=close;
    room.crossfire=!!room.living?.focus||close>=(room.crossfire?4:7)||(room.personality?.bits.length||0)>=2;
    room.clearView.value=room.cinema&&!D.titleCamera&&!D.blank&&!room.personality?.scene?1:0;
    workshopArt.begin();
    weapons.draw();room.combos?.draw();room.chaos?.draw(ui.running&&!D.titleCamera&&!D.blank,ui.gamepad);
    workshopArt.end();
    room.cinema?.draw(ui.running&&!D.titleCamera&&!D.blank,bosses.boss);
  }
  // Step 6: pass the current view center to the shared formation placer.
  function spawnBill(visible,kind,x,z,spread) {
    if(showcase)return null;
    if(studio==='party'&&!bosses.active&&!bosses.beaten.includes('holidayParty'))return null;
    if(studio==='bullpen'&&!bosses.active&&!bosses.beaten.includes('newBoss'))return null;
    if(studio==='review'&&!bosses.active&&!bosses.beaten.includes('performanceReview'))return null;
    if(studio==='watch'&&!bosses.active)return null;
    if((studio==='hands'&&!bosses.active&&!bosses.beaten.includes('allHands'))||(studio==='reorg'&& !bosses.active&&!bosses.beaten.includes('theReorg')))return null;
    return run.spawnBill(cx,cz,visible,kind,x,z,spread);
  }
  function remove(list,i,pool) {
    pool.push(list[i]);
    list[i]=list[list.length-1];list.pop();
  }
  function payoffs(dt) {
    let popped=0;
    for (const b of bills) {
      if (!b.dying) continue;
      b.t+=dt;
      if (b.kx||b.kz) {
        room.move(b,b.radius,b.kx*dt,b.kz*dt);
        b.px=b.x; b.pz=b.z;
        const fade=Math.exp(-dt*6); b.kx*=fade; b.kz*=fade;
      }
      if (b.t>=b.popAt) popped++;
    }
    if (!popped) return;
    effects.pop(popped);
    for (let i=bills.length-1;i>=0;i--) {
      const b=bills[i];
      if (!b.dying || b.t<b.popAt) continue;
      room.cinema?.pop(b);
      if(b.kind==='spamCall')extras.disconnected(b);
      if (b.isBoss) bosses.finish(b);
      else if(!room.departmentCast?.replaces(b))effects.finish(b,popped);
      if(!test&&!preview)hero.kills.push(hero.clock); // show-off kill count
      const value=room.personality?(b.isBoss||b.lead||b.elite?5:b.role==='chief'?3:1):1;
      drop(b,dt,0,0,gem.xp*value);
      if(!test&&!preview){
        loot.drop(b);
        if(b.kind==='officeGossip'){
          drop(b,dt,1,-8);drop(b,dt,2,8);
        }else if(Math.random()<OFFICE.coin.dropChance)drop(b,dt,1,10);
      }
      remove(bills,i,reserve);
    }
  }
  function drop(b,dt,coin,offset,value=gem.xp){
    if(!coin&&looseGems>=spawn.max){
      // At capacity keep XP on an existing gem, never on an expiring coin.
      for(const other of gems)if(!other.coin){other.value+=value;break;}
      return;
    }
    const g=spareGems.pop();
    if(!g)return;
    if(!coin)looseGems++;
    g.x=b.x+offset/pixels;g.z=b.z+(coin?10/pixels:0);
    g.trail=null;g.lift=0;g.flight=null;g.value=value;g.coin=coin;g.pulled=false;g.age=b.t-mix.gem-dt;
    gems.push(g);
  }
  // Step 6: pings and contact share the same mercy interval and death attribution.
  const ping={kind:'groupChat',reason:'chat bubble',area:{distance:.38}};
  function hurt(b) {
    if(style.bump(b))return false; // Breakaway: at full speed, small Bills bounce off the Soccer Dad
    if(loot.shield)return false;
    if(hero.bossSafe>0)return false; // step 13: an awkward mistletoe moment, nobody can hurt you
    // Noise-Cancelling Headphones (weapons-more.js): the bubble eats the hit and pops.
    if(cart?.absorb()||interns.absorb()||weapons.absorb()){hero.mercy=player.mercy/1000;return false;}
    const shield=hero.cardigan && run.seconds>=hero.shieldAt;
    if(shield || (hero.dodge && Math.random()<hero.dodge)){
      if(shield)hero.shieldAt=run.seconds+hero.cardigan;
      hero.mercy=player.mercy/1000;
      effects.ding();
      return false;
    }
    const before=hero.hp;
    if (!test) hero.hp=Math.max(0,hero.hp-Math.max(1,run.damage(b)-(hero.armor||0)));
    hero.mercy=player.mercy/1000;
    if (hero.hp<before) {
      run.recordHurt(before-hero.hp,b);effects.combat?.hurt();rig.flinch(hero,b.source||b);
    }
    lab?.damage(b,hero,bosses.boss,camera,before);
    extras.interrupt();
    hero.clean=0;hero.jogging=false;hero.unhit=0;hero.showOff=false;style.hit();
    rig.play('Hurt');
    // Preserve damage, shields and the hurt cue during long listening tests.
    if(soundcheck&&hero.hp<=0){
      hero.hp=hero.maxHp;hero.mercy+=1.5;
    }
    if(hero.hp<=0&&hero.revives>0){
      hero.revives--;hero.hp=Math.ceil(hero.maxHp/2);hero.mercy+=1.5;style.revived();
    }
    if (hero.hp<=0) {showChoices(true,b.kind);return true;}
    return false;
  }
  function combat(dt) {
    hero.mercy-=dt;
    payoffs(dt);
    if(!ui.running)return;
    if(hero.regen && hero.clock>=hero.regenAt){
      hero.hp=Math.min(hero.maxHp,hero.hp+1);
      hero.regenAt=hero.clock+hero.regen;
    }
    const blast=room.living?.damage||room.chaos?.damage;
    if(blast&&hero.mercy<=0&&hurt(blast))return;
    ping.source=hero.messageSource;
    if (hero.messageHit && hero.mercy<=0 && hurt(ping)) return;
    let nearest=null, distance=Infinity,skim=null;
    for(let i=bills.length-1;i>=0;i--) {
      const b=bills[i];
      if (b.dying || b.ghost || (b.isBoss && b.offscreen)) continue; // Step 6: phased Thoughts
      const d=Math.hypot(hero.x-b.x,hero.z-b.z);
      if (d<=distance) {nearest=b;distance=d;}
      // A charging phone has to pass its closest point outside the hit
      // radius. Use the existing contact scan, never award dodge perks.
      if(b.charge&&hero.mercy<=0&&!b.reboot){
        const gap=d-body.heroRadius-b.radius;
        if(gap>0&&gap<.26&&b.vx*(b.x-hero.x)+b.vz*(b.z-hero.z)>0)skim=b;
      }
      if (!(b.reboot>0) && d<body.heroRadius+b.radius && hero.mercy<=0 && hurt(b)) return;
    }
    if(skim&&hero.mercy<=0)room.personality?.skim(skim);
    // Step 4: all six attacks share the nearest-target scan.
    weapons.tick(dt,nearest,D.noEvents||(showcase&&(!bosses.active||bosses.boss.dying)));
    if(bosses.boss?.dying&&!$('#joke').hidden)jokes.hush();
    breaches(dt);
    collect(dt);
    if(ui.running)errands.tick(dt);
  }
  // Breakable walls (breaches.js): Artie can shoulder into one, and a smashed
  // wall pays out a few coins and maybe a treat.
  const extras=createOfficeExtras({room,run,hero,bills,bosses,crowd,loader,loot,bits,effects,params,drop,prefs,errands,practice:!!soundcheck,off:showcase||test||preview||params.get('diag')==='1'});
  const walls=room.gates.filter(g=>g.breach);
  let pounding=false, poundBeat=0;
  function breaches(dt) {
    hero.slam=Math.max(0,(hero.slam||0)-dt*4.6);
    pounding=false;
    for (const g of walls) {
      if (!g.open) {
        if (hero.pushing && !D.noEvents) {
          const dx=Math.max(Math.abs(hero.x-g.x)-g.w/2,0), dz=Math.max(Math.abs(hero.z-g.z)-g.d/2,0);
          if (Math.hypot(dx,dz)<body.heroRadius+.25) { // generous: a big step at low fps can stop short of the panel
            // Artie pounds on it: face the wall, lean in on a beat, kick up drywall dust.
            const wx=clamp(hero.x,g.x-g.w/2,g.x+g.w/2), wz=clamp(hero.z,g.z-g.d/2,g.z+g.d/2);
            if((wx-hero.x)*hero.pushX+(wz-hero.z)*hero.pushZ<=0)continue;
            hero.face=Math.atan2(wx-hero.x,wz-hero.z);
            if(hero.task!=='pound')poundBeat=.6; // Task-Pound lands its knock 40% into a 0.625 s loop
            hero.walking=false;hero.task='pound'; pounding=true; hero.poundGap=Math.hypot(dx,dz); // artie.js stands him a fist from the face
            if((poundBeat+=dt/.625)>=1){
              // Each knock lands as one hit (same damage per second as the old steady shove),
              // so the panel jolts on the beat instead of buzzing.
              poundBeat-=1;
              hero.slam=1;
              g._knockSide=Math.sign(g.z-hero.z)||1;
              room.damageBreach(g,OFFICE_BREACHES.shove*.625);
              for(let i=0;i<6;i++)bits.emit('dust',wx+(Math.random()-.5)*.3,.9+Math.random()*.5,wz+(Math.random()-.5)*.3,
                (hero.x-wx)*1.5+(Math.random()-.5),.4,(hero.z-wz)*1.5+(Math.random()-.5));
            }
          }
        }
        continue;
      }
      if (!g._fresh) continue;
      g._fresh=false;
      if (test || preview) continue;
      run.router.story('BREAKING DOWN BARRIERS','Facilities has opened a ticket.',run.seconds);
      const spot={x:g.x,z:g.z,t:mix.gem+dt};
      for (const o of [-24,-8,8,24]) drop(spot,dt,1,o);
      const kinds=['pack','jolt','pto'];
      loot.spawn(kinds[Math.floor(Math.random()*kinds.length)],g.x,g.z+.6);
    }
    if (!pounding && hero.task==='pound') {hero.task=null;poundBeat=0;}
  }
  function collect(dt) {
    for (let i=gems.length-1;i>=0;i--) {
      const g=gems[i], dx=hero.x-g.x,dz=hero.z-g.z,d=Math.hypot(dx,dz);
      g.age+=dt;
      if(g.coin&&!g.pulled&&g.age>=OFFICE.coinLife){remove(gems,i,spareGems);continue;}
      if (g.age<mix.flash) continue;
      if (preview ? g.age>=mix.pull : d<hero.magnet/pixels || hero.treat?.vacuum>0) g.pulled=true;
      if (!g.pulled) continue;
      room.combos?.trail(g,dt);
      if(g.flight){
        if(!flyGem(g,hero,dt,prefs.motion))continue;
        lab?.trace('bank',{xp:g.value});
      }
      const step=dt*gem.speed/pixels;
      if (!g.flight && d>Math.max(step,player.size/(2*pixels))) {g.x+=dx*step/d;g.z+=dz*step/d;continue;}
      room.combos?.collect();
      if (!effects.combat?.collect(!!g.coin)) effects.ding();
      if(g.coin||g.value>=gem.xp*3)rig.collect();
      if(g.coin)run.ledger.collect(g.coin,run.age);
      else if (!test && !preview){
        room.paths?.gem();
        hero.xpFrac+=g.value*(room.living?.xp||1)*hero.xpMult*(hero.treat?.xp||1)*(hero.checkedOff>0?OFFICE_ERRANDS.payoff.xp:1); // errand CHECKED OFF
        const whole=Math.floor(hero.xpFrac);
        hero.xp+=whole;hero.xpFrac-=whole;
      }
      if(!g.coin){
        looseGems--;
        if(!prefs.motion)for(let j=0;j<OFFICE.pack.burst;j++){
          const a=j*2*Math.PI/OFFICE.pack.burst+i;
          bits.emit('spark',hero.x,.55,hero.z,Math.cos(a)*2,2,Math.sin(a)*2);
        }
      }
      remove(gems,i,spareGems);
      if (hero.xp>=hero.need) {
        hero.xp-=hero.need;hero.level++;
        hero.need=Math.round(hero.need*level.growth)+level.step;
        hero.walking=false;hero.face=-Math.PI/4;
        rig.play('Level-up');
        // The generic promotion uses the same detachable drink as the toast.
        if(studioHero3D(rig.slug,params)){
          const drink=rig.root.getObjectByName('Mug');
          if(drink)drink.visible=true;
        }
        celebration=rig.duration; ui.beginPromotion();
        break;
      }
    }
  }
  // A separate practice run uses the exact same lethal hit, pools and gem paths.
  // Arrange the crowd in screen-space rows around Artie, skipping furniture.
  let group=1, trialTime=-1;
  function arrange(n) {
    group=n;
    pressed('size',String(n));
    while (bills.length) reserve.push(bills.pop());
    while (gems.length) spareGems.push(gems.pop());
    looseGems=0;
    const positions=[];
    const hx=(hero.x-cx+hero.z-cz)*S, hz=(hero.z-cz-hero.x+cx)*S;
    for (let spacing=.83;positions.length<n;spacing*=.85) {
      positions.length=0;
      for(let row=-12;row<=12;row++) for(let col=-12;col<=12;col++) {
        const u=(col+.5*(row%2))*spacing, v=row*spacing;
        if (Math.abs(u+hx)>camera.right-.45 || Math.abs((v+hz)*sin+.22)>camera.top*.77-.38) continue;
        if (Math.hypot(u,v*.65)<.96) continue;
        const x=hero.x+(u-v)*S, z=hero.z+(u+v)*S;
        if (x<bounds.x0 || x>bounds.x1 || z<bounds.z0 || z>bounds.z1 || !room.free(x,z,body.billRadius)) continue;
        positions.push({x,z,score:u*u+v*v*.62});
      }
      if (spacing<.3) break;
    }
    positions.sort((a,b)=>a.score-b.score);
    for (const {x,z} of positions.slice(0,n)) {
      const b=reserve.pop();
      b.x=x; b.z=z; b.face=-Math.PI/4+(hero.x-x)*.13;
      run.init(b,params.get('donut')==='1'?'snackAttack':params.get('spam')==='1'?'spamCall':OFFICE[params.get('villain')]?params.get('villain'):'bill');
      bills.push(b);
    }
    pay.textContent='Pay off '+bills.length;
    for (const button of all('[data-size]')) button.disabled=false;
    pay.disabled=false;
    trialTime=-1;
  }
  for(const btn of all('[data-size]')) btn.onclick=()=>arrange(+btn.dataset.size);
  pay.onclick=()=>{
    if(!playing || trialTime>=0) return;
    effects.audioInit();
    for (const b of bills) effects.defeat(b);
    trialTime=0;
    for (const button of all('[data-size]')) button.disabled=true;
    pay.disabled=true;
    pay.textContent=bills.length+' paid!';
  };
  if (preview) {
    addEventListener('resize',()=>{aim(10);if(trialTime<0) arrange(group);});
    addEventListener('keydown',e=>{
      if(e.code==='Space' && !e.repeat) {e.preventDefault();pay.click();}
    });
  }
  let clockingOut=false;
  function signOff(dt){
    const p=room.personality;
    if(!p){showChoices(true);return;}
    if(!p.scene){weapons.reset();hero.walking=false;hero.task=null;hero.face=-Math.PI/4;rig.play('Level-up');}
    const done=p.close(dt);
    ui.push(Math.min(1,p.elapsed/1.5));rig.tick(hero,dt,true);
    effects.tick(dt);bits.tick(dt);
    if(done)showChoices(true);
  }
  // Change floors without creating another run or touching career data.
  function changeFloor(next){
    release();keys.clear();
    while(bills.length){const b=bills.pop();effects.ring(b,false);reserve.push(b);}
    while(gems.length)spareGems.push(gems.pop());
    looseGems=0;
    for(const p of hero.pings)p.left=0;
    hero.messageHit=false;
    weapons.reset();room.chaos.travel();room.cinema?.reset();room.personality.arrive();
    room.executiveTest=next===3;
    const {x,z}=next===3?{x:49.65,z:-22.35}:OFFICE_HEADS[next];
    Object.assign(hero,{x,z,walking:false,pushing:false,mercy:1.5,face:0});
    crowd.refresh(true);rig.tick(hero,0,false);aim(10);
    room.living.advance();
  }
  function simulate(dt,activeSeconds,moveDt=dt) {
    if(room.personality?.closing){signOff(dt);return;}
    if (preview) {
      elapsed+=dt;
      if (trialTime>=0) {
        trialTime+=dt;
        payoffs(dt); collect(dt);
        if (trialTime>=mix.reset) arrange(group);
      }
      effects.tick(dt); room.tick(dt); rig.tick(hero,dt,false);
      return;
    }
    input(moveDt);
    if (!ui.running) return;
    if (celebration>0) {
      ui.push(1-celebration/rig.duration);
      rig.tick(hero,rig.fullClock?dt:dt*(1-(1-celebration/rig.duration)**3),true); // Meshy heroes play their whole cheer
      celebration-=dt;
      if (celebration<=0) {ui.push(1);showChoices(false);}
      return;
    }
    const lift=room.living?.transfer;
    if(lift?.chosen&&room.living.clock>=lift.at)changeFloor(lift.next);
    elapsed+=dt;
    if(studio==='party')releasing=!!bosses.active||['leaving','battle','fallback'].includes(bosses.rehearsal?.state);
    else if(studio==='bullpen')releasing=!!bosses.active||['leaving','battle','fallback'].includes(bosses.bullpen?.state);
    else if(studio==='review')releasing=!!bosses.active||['leaving','battle','fallback'].includes(bosses.review?.state);
    else if(studio==='watch')releasing=['flying','battle'].includes(bosses.timepiece?.state);
    else if(reorgVisit)releasing=['leaving','battle'].includes((studio==='hands'?bosses.conference:bosses.planning)?.state);
    room.cinema?.frame.step(moveDt,bosses.active?bosses.boss:null,room.closeBills||0);
    aim(moveDt);
    if (openingWave) {openingWave(run,hero,bills,test);openingWave=null;}
    // Step 6: run.tick opens doors and refreshes routes before retirement.
    const retired=run.tick(activeSeconds,spawnBill);
    if(retired||(showcase&&bosses.active==='goldWatch'&&run.seconds-bosses.boss.born>=3.3)){
      // The normal combat loop stops here. Clear the flying shots before
      // the hands stop so the victory tableau has no frozen projectiles.
      if(!clockingOut){clockingOut=true;weapons.reset();}
      effects.tick(dt);
      if(!bosses.clockOut(dt))signOff(dt);
      return;
    }
    loot.tick(activeSeconds);
    if(!ui.running)return;
    cart?.tick(dt);interns.tick(dt);lounge.tick(dt);tickTreat(hero,dt);extras.tick(dt);room.personality?.tick(dt);crowd.chase(dt); bosses.tick(dt); effects.encore.tick(); combat(dt);
    // In the mixed stress test replace dashes that leave the camera, so
    // offscreen phones cannot quietly thin out the benchmark.
    if (stressPhones) {
      for (let i=bills.length-1;i>=0;i--) {
        const b=bills[i];
        if (b.dying) continue;
        const dx=b.px-cx, dz=b.pz-cz;
        const y=(dz-dx)*S*sin+(body.hero*.44-body.bill*b.size*.5)*cos;
        if (Math.abs((dx+dz)*S)>camera.right || Math.abs(y)>camera.top) {
          if (b.ringing) effects.ring(b,false);
          remove(bills,i,reserve);
        }
      }
    }
    // Step 4: refill simultaneous defeats in fixed-count benchmarks only.
    for (let i=bills.length;i<test;i++) spawnBill(true);
    effects.tick(dt);room.tick(dt);bits.tick(dt);
    rig.tick(hero,dt,celebration>0);
  }
  function draw() {
    window.PLAY?.rehearsal?.frame();
    room.departmentCast?.draw();room.leadCast?.draw();
    crowd.draw(D.titleCast||(room.personality?.scene?[]:bills));drawLoot();bits.draw();power.setAura(ui.running&&!preview&&!D.titleCamera&&celebration<=0);power.draw(); // Step 8
    const picker=!!D.titleCamera&&D.titleTilt===0;
    if(picker!==pickerDetail){pickerDetail=picker;resize();}
    room.reduceInk=prefs.motion;
    if(!title.drawPortrait())look.render(D.blank?empty:scene,hero,D); // Diorama
    room.incidents?.overlay(ui.running&&!room.personality?.scene&&!D.titleCamera&&!D.blank);
    if(soundcheck)room.reactions?.drawPreview();
  }
  // Step 7. Reset mutable run state without creating a second renderer or scene.
  function retry() {
    room.executiveTest=execTest;
    clockingOut=false;openingWave=swarmVisit;
    while (bills.length) {const b=bills.pop();effects.ring(b,false);reserve.push(b);}
    while (gems.length) spareGems.push(gems.pop());
    looseGems=0;
    for (const key in hero) if (!(key in fresh)) delete hero[key];
    Object.assign(hero,fresh);
    for (const p of hero.pings) p.left=0;
    deck=createDeck(hero,params);
    room.cinema?.reset();extras.reset();loot.reset();power.reset();resetGates();errands.reset();interns.reset();lounge.reset(); crowd.refresh(true); run.reset(); weapons.reset(); effects.combat?.reset(); effects.encore.reset(); effects.tick(10);
    elapsed=celebration=0;rig.tick(hero,0,false);aim(10);
  }
  // Step 8. The title shares the equipped rig and instanced batches.
  const title=createTitle({shiftReady,saves,room,rig,crowd,hero,start,run,prefs,params,D,aim,loader,spawnBill,
    heroes:{use:useHero,get pick(){return heroPick;}}});
  const cart=lab&&params.get('cart')==='1'?await createCartTest({loader,scene,hero,run,trace:lab.trace,effects}):null;
  const interns=await createInternRun({staff,scene,camera,room,hero,run,bosses,effects,achieve:career.achieve,params,off:skipStaff,running:()=>ui.running});
  if(studio==='party')bosses.rehearsal?.preload();
  if(studio==='bullpen')bosses.bullpen?.preload();
  await title.load(quality); // Nearby coworkers stream on approach in extras.tick.
  T.Cache.clear();T.Cache.enabled=false;
  ui=createShiftUI({soundcheck,perkPreview,title,room,rig,crowd,bills,run,hero,look,prefs,quality,changeQuality,params,effects,
    camera:{get:()=>zoom,set:setZoom},
    extras,keys,release,retry,career,punchIn,loot,saves,aim,stage,preview,test,resetTime(){last=performance.now();}});
  title.menu.useCareer(career,saves); // Step 9
  const lounge=await createLoungeCart({staff,scene,camera,room,hero,run,bosses,bills,effects,career,ui,params,off:skipStaff});
  const music=createMusic3D({effects,ui,run,prefs,params,bills,bosses,soundcheck});
  // Dev console: every shift keeps a small performance log on this device (perf.html reads it).
  const perf=createPerfLog({renderer,params,quality:()=>quality,getZoom:()=>zoom});
  window.PLAY_PERF_END=perf.end;
  const free=params.get('dev')==='1' ? createFreeCam({camera,room,look,hero,sin,height:body.hero*.44,canUse:()=>ui.running,
    onToggle(on){
      $('#freecam').setAttribute('aria-pressed',on);
      if (!on) {look.project();aim(10);}
    }}) : null;
  if (free) $('#freecam').onclick=()=>{ if (ui.running) free.toggle(); };
  const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
  // Keep the stress-test rehearsal for benchmarks only. Regular launches
  // warm the shared shaders once without simulating a full practice run.
  const rehearse=test||params.get('diag')==='1'||params.get('meter')==='1';
  if(rehearse){
    for (let i=0;i<spawn.max;i++) spawnBill(true);
    if (bills.length) run.init(bills[0],'spamCall');
    if (bills.length>1) run.init(bills[1],'snackAttack');
    gems.push({x:0,z:0,age:0});
    loot.spawn('salad',hero.x,hero.z);
    power.pulse(hero.x,hero.z,1,1,'teal',.1);power.draw(); // compile the ring shader behind the curtain
    renderer.compile(scene,camera);
    for (const name of ['Idle','Walking','Jog','Sprint','Hurt','Level-up','Show','Idle']) {
      hero.drink=name==='Sprint'?OFFICE.loot.drink.seconds:0;
      hero.walking=name==='Sprint'||name==='Walking'||name==='Jog'||name==='Hurt';hero.jogging=name==='Jog';
      rig.play(name);
      rig.tick(hero,1/60,name==='Level-up');
      draw(); await frame();
    }
    gems.pop();loot.reset();power.reset();power.draw();
    // Exercise the real chase and collision loop during the existing settle period.
    // Discard practice positions so a new run starts with fresh, undamaged Bills.
    const settle=performance.now();
    while (performance.now()-settle<timing.settle) {
      crowd.chase(1/60);
      rig.tick(hero,1/60,false); room.tick(1/60);
      draw(); await frame();
    }
    while (bills.length) reserve.push(bills.pop());
    for (const p of hero.pings) p.left=0; // Step 6: discard practice messages as well.
    if (!preview) for (let i=0;i<test;i++) spawnBill(true);
  }else{
    rig.tick(hero,0,false);
    room.tick(0);
    renderer.compile(scene,camera);
  }
  draw();
  await frame();
  // Live breakdown (Dec 24): with the FPS meter on (?fps=1), every frame is sorted into play, busy, boss or menu
  // and its time split into coworkers, rest of simulation, drawing and HUD/saves. A slow gap is charged to the
  // frame before it, because that frame's work caused it. The COPY REPORT button puts a summary on the clipboard.
  const trace={},ctxNow=()=>bosses.active?'boss':bills.length>=100?'busy':'play';
  let prevParts=null;
  const stalls=[]; // the worst single frames (work over 100 ms), with when and what was happening
  function track(ctx,ms,parts){
    const work=parts[0]+parts[1]+parts[2]+parts[3];
    if(work>100&&stalls.length<8)stalls.push({sec:+(performance.now()/1000).toFixed(1),age:+run.age.toFixed(1),ctx,boss:bosses.active||null,bills:bills.length,work:Math.round(work),gap:Math.round(ms),parts:parts.map(x=>Math.round(x))});
    if(ms>500||ms<=0){prevParts=null;return;}
    const s=trace[ctx]||(trace[ctx]={frames:0,slow:0,ms:0,p:[0,0,0,0],sp:[0,0,0,0],worst:0,mostBills:0});
    s.frames++;s.ms+=ms;for(let k=0;k<4;k++)s.p[k]+=parts[k];
    if(ms>25&&prevParts){s.slow++;for(let k=0;k<4;k++)s.sp[k]+=prevParts[k];}
    s.worst=Math.max(s.worst,parts[0]+parts[1]+parts[2]+parts[3]);s.mostBills=Math.max(s.mostBills,bills.length);
    prevParts=parts;
  }
  function traceReport(){
    const r={what:'3D live breakdown',parts:'ms per frame: coworkers, rest of simulation, draw, HUD and saves',quality,age:+run.age.toFixed(1),
      tags:[...document.querySelectorAll('script[src*="coworkers.js"],script[src*="play.js"]')].map(x=>x.src.split('/').pop()),
      screen:innerWidth+'x'+innerHeight+' @'+devicePixelRatio,calls:renderer.info.render.calls,tris:renderer.info.render.triangles,stalls,rows:{}};
    const a=(v,n)=>v.map(x=>+(x/Math.max(1,n)).toFixed(2));
    for(const [k,s] of Object.entries(trace))r.rows[k]={frames:s.frames,avgGapMs:+(s.ms/s.frames).toFixed(1),slowFrames:s.slow,slowPct:+(100*s.slow/s.frames).toFixed(1),avgParts:a(s.p,s.frames),slowFrameParts:a(s.sp,s.slow),worstWorkMs:+s.worst.toFixed(1),mostBills:s.mostBills};
    return JSON.stringify(r);
  }
  window.PLAY_REPORT=traceReport;
  if(!meter.hidden){
    const copy=document.createElement('button');copy.type='button';copy.id='meter-copy';copy.textContent='COPY REPORT';
    copy.onclick=async()=>{const text=traceReport();try{await navigator.clipboard.writeText(text);}catch(_){const t=document.createElement('textarea');t.value=text;document.body.appendChild(t);t.select();document.execCommand('copy');t.remove();}copy.textContent='COPIED';setTimeout(()=>{copy.textContent='COPY REPORT'},1500);};
    meter.after(copy);
  }
  let work=0; // Step 4: same simulation + render interval as diag.js.
  let last=await frame(), since=last,frames=0,hitches=0,worst=0;
  if (preview) {hint.hidden=true;arrange(1);}
  ui.start();
  if(staff){
    const hire=()=>loadOfficeInterns(loader,quality,room.fitTexture).then(({people})=>{staff.people=people;});
    if(title.active){
      requestAnimationFrame(()=>hire().catch(error=>{
        console.error(error);
        waitingForStaff=true;officeLoadError('crew');
      }));
    }else await hire();
  }
  playing=true;curtain.hidden=true;last=since=performance.now();
  function refocus(){
    last=since=performance.now();frames=work=dropFrom=dropFrames=0;
    keys.clear();release();
    if(document.hidden&&room.phone&&effects.ac?.state==='running'){
      effects.ac.suspend().catch(()=>{});
    }
    if(!document.hidden&&!lost){
      resize();ui.invalidate();
      if(effects.ac&&!effects.muted)wakeAudio();
    }
  }
  document.addEventListener('visibilitychange',refocus);
  addEventListener('pageshow',e=>{if(e.persisted)refocus();});
  document.addEventListener('resume',refocus);
  // Auto drop (Dec 15, Rami's OK): if High stays under 45 fps for 10 s of play, switch to Phone once.
  // Older iPhones can't draw High Bills past ~30 on screen. A forced ?q= or a test run keeps its quality.
  const canDrop=!params.has('q') && !test && !preview && params.get('diag')!=='1';
  const budget=officeDetailBudget(room);
  // Read the existing five-second flight recorder. This is a resource
  // estimate, not an OS memory limit. Never add a per-frame allocation.
  let lastReading,heavyReadings=0;
  let lateFrames=0,lastSample=0,dropFrom=0,dropFrames=0,dropped=false;
  function autoDrop(now) {
    const phone=quality==='phone';
    if(!canDrop)return;
    if(!dropFrom){
      budget.pause();lastSample=dropFrom=now;lateFrames=dropFrames=0;return;
    }
    if(now-lastSample>72)lateFrames++;
    lastSample=now;dropFrames++;
    if(now-dropFrom<1000)return;
    const busy=!!(room.closeBills>=4||room.living?.fight||bosses.active||room.director?.alert||run.swarmActive);
    const reading=window.FLIGHT?.latest;
    if(phone&&reading&&reading!==lastReading){
      lastReading=reading;
      const mb=reading.meshMB+reading.textureMB+reading.targetMB+reading.soundMB;
      heavyReadings=mb>=165?heavyReadings+1:0;
    }
    let change=budget.sample(dropFrames*1000/(now-dropFrom),lateFrames,phone,busy,contextLosses);
    dropFrom=now;dropFrames=lateFrames=0;
    if(phone&&heavyReadings>=2){
      room.particleTier=2;
      change=room.lightPhone?null:'reduce';
    }
    if(!change||dropped&&change==='phone')return;
    if(change!=='phone'){
      lightPhone=D.lightPhone=room.lightPhone=change==='reduce';
      resize();return;
    }
    dropFrom=0;
    dropped=true;
    ui.quality('phone').then(()=>run.router.story('PHONE QUALITY','Switched for smoother play. Settings can change it back.',run.seconds));
  }
  function loop(now) {
    if(lost||document.hidden){last=now;requestAnimationFrame(loop);return;}
    const ms=Math.max(0,now-last);last=now;
    if(window.PLAY?.rehearsal?.studio){
      window.PLAY.rehearsal.studio(Math.min(.05,ms/1000));requestAnimationFrame(loop);return;
    }
    if (playing && !document.hidden && free?.on) {
      // Dev free camera: the shift is frozen, only the view moves.
      free.apply(); draw(); perf.pause(now); dropFrom=0;
      requestAnimationFrame(loop); return;
    }
    if (playing && !document.hidden) {
      const t0=performance.now();
      const dt=Math.min(timing.maxStep,ms/1000);
      // Safari can stall without sending visibilitychange. Do not run
      // down a boss clock or apply held movement over that missing time.
      if(room.phone&&ui.running&&ms>2000&&!test&&!preview&&!params.has('diag')){
        keys.clear();release();ui.suspend();
      }
      ui.poll();
      const active=ui.running;const menu0=performance.now();
      const q0=performance.now();
      if(active&&!D.noCast)tickCoworkers?.(dt,hero);
      const q1=performance.now(); // diag only: how long the coworkers took this frame
      // Power-up slow motion runs the whole world's clock slower for a moment.
      if (active) {
        const pace=power.scale()*Math.min(prefs.motion?1:bosses.scale(),room.personality?.scale(dt)??1,room.finale?.scale(dt)??1);
        const k=pace*(room.combos?.frame(dt,pace)??1);
        power.tick(dt,hero);
        simulate(dt*k,(rival?dt:ms/1000)*k,dt*pace);
      }
      else if (!ui.animate(dt)) {
        jokes.hush(); // a sheet is open: a joke still talking stops, like the 2D game
        perf.pause(now); dropFrom=0; // A sheet is open: this time isn't play, so it can't lower the fps sample.
        if(!meter.hidden)track('menu',ms,[0,performance.now()-menu0,0,0]);
        if (window.PLAY_FRAME) window.PLAY_FRAME(now,ms,0,0,-1);
        requestAnimationFrame(loop);return;
      }
      const t1=performance.now();
      draw();
      const t2=performance.now();
      ui.hud();
      if(active)saves.frame(ms,t2-t0);
      if (active) {perf.frame(now,ms,t2-t0,{seconds:run.seconds,age:run.age,bills:bills.length,level:hero.level,pickups:loot.count});autoDrop(now);}
      else {perf.pause(now);dropFrom=dropFrames=0;}
      if (window.PLAY_FRAME||!meter.hidden) {
        // diag and ?fps=1 only: where the time went (coworkers, rest of the simulation, drawing, HUD and saves)
        const t3=performance.now(),parts=[q1-q0,t1-t0-(q1-q0),t2-t1,t3-t2];
        window.PLAY_PARTS=parts;
        if(!meter.hidden)track(ctxNow(),ms,parts);
        if(window.PLAY_FRAME)window.PLAY_FRAME(now,ms,t1-t0,t2-t1,t0-now);
      }
      if (!meter.hidden) {
        if (ms>timing.hitch) hitches++;
        worst=Math.max(ms,worst);frames++;work+=t2-t0;
        if (now-since>=1000) {
          const info=renderer.info.render;
          meter.textContent=(test?'Test · ':'')+Math.round(frames*1000/(now-since))+' fps · '+hitches+
            ' hitches · worst '+worst.toFixed(1)+' ms · '+info.calls+' calls · '+info.triangles+' tris · '+(work/frames).toFixed(2)+' ms JS · '+bills.length+' Bills · age '+run.age.toFixed(1);
          since=now;frames=work=0;
        }
      }
    }
    // Frames while paused (loading, a sheet) still reach the diagnostic, flagged, so no time goes unseen.
    else {
      perf?.pause(now); dropFrom=0;
      if (window.PLAY_FRAME) window.PLAY_FRAME(now,ms,0,0,-1);
    }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
  // Safari can drop the WebGL context while the tab is in the background. three.js rebuilds
  // it on restore; count it so ?diag=1 and tests can see it happened, and refit the view.
  const recovery=$('#recovery');
  renderer.domElement.addEventListener('webglcontextlost',event=>{
    event.preventDefault();contextLosses++;lost=true;
    if(room.phone){room.particleTier=2;lightPhone=D.lightPhone=room.lightPhone=true;}
    keys.clear();release();
    ui.suspend();
    recovery.hidden=false;
    recovery.querySelector('p').textContent=saves.enabled&&saves.write()?
      'Shift saved. Waiting for graphics to return. If needed, reload and choose Continue.':
      'Waiting for graphics to return. Reloading will leave this screen.';
  });
  recovery.querySelector('button').onclick=()=>location.reload();
  renderer.domElement.addEventListener('webglcontextrestored',()=>{
    resize();look.setTilt(false);
    lost=false;refocus();recovery.hidden=true;
    if(!document.hidden)draw();
  });
  const rehearsal=lab?.start({rig,renderer,camera,room,scene,hero,bills,gems,loot,drop,run,ui,mix});
  window.PLAY={cart,interns,lounge,career,rehearsal,extras,rig,useHero,style,get deck(){return deck;},bosses,music,effects,errands,bits,loot,power,get contextLosses(){return contextLosses;},diagnoseTitle:ui.diagnoseTitle,testAge:run.testAge,get age(){return run.age;},get seconds(){return run.seconds;},get sides(){return run.sides;},get run(){return run;},room,hero,aim,renderer,scene,camera,crowd,D,resize,get bills(){return bills.length;},quality:()=>quality};
  if (params.get('diag')==='1' && window.runDiagnostic) window.runDiagnostic();
})().catch(error=>{
  console.error(error);
  officeLoadError('office');
});
