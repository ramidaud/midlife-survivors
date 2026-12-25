// Step 13 (Dec 16). The office bosses in 3D. Stage A: the boss system, The Performance Review (45)
// and Your New Boss (48). Stage B: The Holiday Party (52, boss-party.js) and The Reorg (56,
// boss-reorg.js) plug in through BossStyles. Stage C: The Quarterly All-Hands (60, boss-allhands.js) and
// The Gold Watch (1.5 years before retirement, boss-watch.js). Numbers live in OFFICE.bosses (boss-data.js).
// A boss borrows one slot from the Bill pool, so coffee, the loadout weapons, PTO Day (which skips
// it), contact damage and the gift card drop (loot.drop) all treat it like the 2D game does.
// Models: Meshy + Blender by Codex, approved by Rami on Dec 15 (Phone and High GLBs, baked clips).
window.createBosses=function({studio,room,loader,hero,bills,reserve,run,crowd,effects,loot,achieve,params,
  getQuality,view,visible,test,prefs,showcase=false,hurt=()=>false}) {
  const T=THREE, B=OFFICE.bosses, {pixels}=OFFICE, S=Math.SQRT1_2, $=s=>document.querySelector(s);
  const debris=createOfficeWreckage({room,hero,effects,prefs,getQuality,loader});
  const finale=createOfficeFinales({room,effects,prefs,getQuality,debris});
  const off=!!test || params.get('diag')==='1' || params.get('bosses')==='0';
  // Dev switch: ?boss=performanceReview (or any built id) arrives 3 s in; ?boss=all runs them back to back.
  const ask=params.get('boss');
  const forced=ask==='all'||(showcase&&!ask) ? B.built.slice() : B.built.includes(ask) ? [ask] : null;
  const bar=$('#bossbar'), name=bar && bar.querySelector('b'), fill=bar && bar.querySelector('i');
  const lines=window.BOSS_ATTACKS||{}; // 2D pep talks, crash line and bonk words (src/data/bosses.js)
  let beaten=[], boss=null, downAt=-Infinity, slowUntil=0;
  const router=run.router, arrow=$('#boss-arrow'), point=new T.Vector3();
  const arrowTag=arrow.appendChild(document.createElement('em')); // direction arrows name where they lead (Dec 25)
  const papers=hero.bossPapers=[];
  function locate(b){
    point.set(b.x,1,b.z).project(room.camera);
    b.offscreen=Math.abs(point.x)>1 || Math.abs(point.y)>1;
    arrow.hidden=!b.offscreen || b.dying;
    if(arrow.hidden)return;
    const k=Math.min(.88/Math.abs(point.x),.82/Math.abs(point.y));
    const x=point.x*innerWidth/2,y=-point.y*innerHeight/2;
    const top=innerWidth<600 ? innerHeight*.36 : innerHeight*.24;
    const ty=Math.max(top,innerHeight/2+y*k);
    const tx=innerHeight/2+y*k<top ? innerWidth*(x<0?.06:.94) : innerWidth/2+x*k;
    const turn=Math.atan2(y,x)+Math.PI/2;
    arrow.style.transform='translate('+tx+'px,'+ty+'px) rotate('+turn+'rad)';
    arrowTag.textContent='BOSS · '+(B[b.kind]?.label||'');
    arrowTag.style.transform='rotate('+-turn+'rad) translate('+(x<0?'.9rem,':'-.9rem,')+'0) translateX('+(x<0?'50%':'-50%')+')';
  }
  function volley(){
    const {b,kind}=boss, p=B.pressure[kind];
    const aim=kind==='performanceReview'?Math.atan2(boss.a.dz,boss.a.dx):Math.atan2(hero.z-b.z,hero.x-b.x);
    const fan=kind==='performanceReview'&&room.director?.second?5:p.fan;
    for(let i=0;i<fan;i++){
      const a=aim+(i-(fan-1)/2)*p.spread;
      papers.push({x:b.x,z:b.z,dx:Math.cos(a)*p.speed,dz:Math.sin(a)*p.speed,age:0});
    }
    effects.whoomp();
  }
  function paperwork(dt){
    for(let i=papers.length-1;i>=0;i--){
      const p=papers[i];
      p.age+=dt;p.x+=p.dx*dt;p.z+=p.dz*dt;
      const hit=p.age>.18 && Math.hypot(p.x-hero.x,p.z-hero.z)<OFFICE.body.heroRadius+.16;
      if(hit || p.age>3 || !baseFree(p.x,p.z,.06))papers.splice(i,1);
      if(hit)hurt(boss.kind,2,p,'paperwork',{radius:.16,hero:OFFICE.body.heroRadius});
    }
  }

  // ---------------------------------------------------------------- moving solids (Stage B)
  // The Reorg's rolling desks. Everything that walks goes through room.free/room.move, so wrapping
  // them here makes the desks solid for Artie, the crowd, the boss and thrown coffee, without
  // touching office.js. Anyone a desk ends up on top of may walk out of it.
  const blockers=[], baseFree=room.free, baseMove=room.move;
  function blocked(x,z,r) {
    for (let i=0;i<blockers.length;i++) {
      const k=blockers[i];
      if (x+r>k.x0 && x-r<k.x1 && z+r>k.z0 && z-r<k.z1) return true;
    }
    return false;
  }
  room.free=(x,z,r)=>baseFree(x,z,r) && (!blockers.length || !blocked(x,z,r));
  room.move=(a,r,dx,dz)=>{
    if (!blockers.length || blocked(a.x,a.z,r)) return baseMove(a,r,dx,dz);
    baseMove(a,r,dx && !blocked(a.x+dx,a.z,r) ? dx : 0,0);
    baseMove(a,r,0,dz && !blocked(a.x,a.z+dz,r) ? dz : 0);
  };

  // ---------------------------------------------------------------- models
  const loads=new Map(), rigs=new Map();
  const ramp=new T.DataTexture(new Uint8Array([48,156,255]),3,1,T.LuminanceFormat);
  ramp.minFilter=ramp.magFilter=T.NearestFilter; ramp.needsUpdate=true;
  function load(kind) {
    debris.warm();
    if(kind==='performanceReview'&&review&&!review.failed)return review.load();
    if(kind==='goldWatch'&&timepiece&&!timepiece.failed)return timepiece.load();
    if(kind==='allHands')conference?.preload();
    const q=getQuality(), key=kind+'|'+q;
    if (!loads.has(key)) loads.set(key,loader.loadAsync('models/boss-'+kind+(q==='high'?'-high':'')+'.glb'+(kind==='theReorg'?'?v=441':kind==='allHands'?'?v=442':kind==='newBoss'?'?v=448':kind==='holidayParty'?'?v=449':''))
      .then(g=>{rigs.set(key,dress(g,kind));return true;})
      .catch(e=>{console.error(e);loads.delete(key);return false;}));
    return rigs.get(key)||null;
  }
  // Clean 3D: three hard toon steps and a dark outline, like Artie (ArtieLook.js).
  function dress(g,kind) {
    const root=g.scene, meshes=[], D=B[kind]||{};
    if (kind==='goldWatch') mergeWatch(root);
    root.traverse(o=>{if (o.isMesh) meshes.push(o);});
    for (const mesh of meshes) {
      const {map,color,vertexColors}=mesh.material;
      const skinning=!!mesh.isSkinnedMesh, morphTargets=!!mesh.morphTargetInfluences;
      mesh.frustumCulled=false; mesh.castShadow=true;
      mesh.material=new T.MeshToonMaterial({color,map,vertexColors,skinning,morphTargets,gradientMap:ramp,side:T.DoubleSide});
      const gold=kind==='goldWatch';
      mesh.material.onBeforeCompile=sh=>{
        sh.fragmentShader=sh.fragmentShader.replace('#include <encodings_fragment>',(gold ? GLINT : '')+'gl_FragColor = LinearTosRGB(gl_FragColor);');
      };
      if(kind==='theReorg'||kind==='allHands'||kind==='newBoss'||kind==='holidayParty'){
        mesh.material=new T.MeshStandardMaterial({color,map,vertexColors,skinning,morphTargets,roughness:.82,side:T.DoubleSide});
        continue;
      }
      if (mesh.userData.noInk) continue; // the watch's small hands and crown: no outline, two fewer draws each
      const ink=new T.MeshBasicMaterial({color:0x171c35,side:T.BackSide,skinning,morphTargets});
      ink.onBeforeCompile=sh=>{
        sh.vertexShader=sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed += normal * .006;');
      };
      const outline=new (skinning?T.SkinnedMesh:T.Mesh)(mesh.geometry,ink);
      if (skinning) outline.bind(mesh.skeleton,mesh.bindMatrix);
      if (morphTargets) outline.morphTargetInfluences=mesh.morphTargetInfluences;
      outline.frustumCulled=false;
      mesh.add(outline);
    }
    root.updateMatrixWorld(true);
    const box=new T.Box3().setFromObject(root), raw=kind==='holidayParty' ? .981 : D.height ? box.max.y : box.max.y-Math.max(0,box.min.y);
    root.scale.setScalar((D.height||B.height)/(raw>.1?raw:1.9)); // the watch keeps its baked hover: height is to the top
    root.visible=false;
    room.scene.add(root);
    const mixer=new T.AnimationMixer(root), actions={};
    for (const c of g.animations) actions[c.name]=mixer.clipAction(c);
    for (const n of ['Windup','Hurt','Defeat','Wall bonk','Sugar crash','Mistletoe','Restructure','Redraw',
      'Bar chart','Pie chart','Line graph','Q and A','Wind push','Clock out']) if (actions[n]) {
      actions[n].setLoop(T.LoopOnce,1); actions[n].clampWhenFinished=true;
    }
    const arms=[];
    root.traverse(o=>{
      if(/(LeftArm|RightArm|^Arm-?1)$/.test(o.name))arms.push({bone:o,rest:o.quaternion.clone()});
    });
    if(kind==='newBoss'){
      actions.Dash=actions.Running;
      for(const m of meshes)m.material.emissiveMap=m.material.map;
    }
    return {root,mixer,actions,meshes,arms,current:null};
  }
  // The gold: Clean 3D toon steps plus a cream rim glint, so the case reads as polished metal without an
  // environment map (no extra texture, no extra light). Only the watch uses it.
  const GLINT=`{ vec3 n=normalize(vNormal); float rim=pow(1.0-abs(n.z),3.0); float band=step(.55,n.y)*step(n.x,.15)*.35;
    gl_FragColor.rgb+=vec3(1.0,.94,.81)*(step(.62,rim)*.32+band); }\n`;
  // The watch arrives as ten pieces. The dial, collar and ball never move on their own, so they become one
  // vertex-coloured piece on the case; only the case and that piece get outlines. Phone: 7 draws instead of 20.
  function mergeWatch(root) {
    root.updateMatrixWorld(true);
    let body=null; root.traverse(o=>{if (o.name==='Body') body=o;});
    if (!body) return;
    const moving=new Set(), parts=[];
    for (const n of ['Crown','Hour','Minute','Chain']) body.traverse(o=>{if (o.name===n) o.traverse(c=>moving.add(c));});
    body.traverse(o=>{
      if (!o.isMesh) return;
      if (moving.has(o)) {o.userData.noInk=true; return;}
      parts.push(o);
    });
    if (parts.length<2) return;
    const inv=new T.Matrix4().copy(body.matrixWorld).invert(), m=new T.Matrix4(), pos=[], nor=[], col=[];
    for (const o of parts) {
      const g=(o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(m.multiplyMatrices(inv,o.matrixWorld));
      const c=o.material.color||new T.Color(1,1,1);
      pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array);
      for (let i=0;i<g.attributes.position.count;i++) col.push(c.r,c.g,c.b);
      g.dispose(); o.parent.remove(o);
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geo.setAttribute('normal',new T.Float32BufferAttribute(nor,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(col,3));
    const merged=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true}));
    merged.name='Dial (merged)'; body.add(merged);
  }
  // Stage props (the All-Hands' lectern and screen): toon + outline like the bosses, no animation.
  const props=new Map();
  function prop(name,scale) {
    if (!props.has(name)) props.set(name,loader.loadAsync('models/boss-'+name+'.glb').then(g=>{
      const root=g.scene, meshes=[];
      root.traverse(o=>{if (o.isMesh) meshes.push(o);}); // collect first: each one gets an outline child
      for (const o of meshes) {
        const {map,color,vertexColors}=o.material;
        o.castShadow=true; o.frustumCulled=false;
        o.material=new T.MeshToonMaterial({color,map,vertexColors,skinning:!!o.isSkinnedMesh,gradientMap:ramp});
        o.material.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <encodings_fragment>','gl_FragColor = LinearTosRGB(gl_FragColor);');};
        const ink=new T.MeshBasicMaterial({color:0x171c35,side:T.BackSide});
        ink.onBeforeCompile=sh=>{sh.vertexShader=sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed += normal * .012;');};
        const line=new T.Mesh(o.geometry,ink); line.frustumCulled=false; o.add(line);
      }
      root.scale.setScalar(scale); root.visible=false; room.scene.add(root);
      return root;
    }).catch(e=>{console.error(e); props.delete(name); return null;}));
    return props.get(name);
  }
  function play(rig,name,fade=.15,fit) {
    if(rig.mechanical||rig.review){rig.act(name);return;}
    // A stationary presenter still gets to finish the flinch. Attacks always take priority.
    if(name==='Idle' && rig.current===rig.actions.Hurt && rig.current?.isRunning())return;
    const next=rig.actions[name]||rig.actions.Idle;
    if (!next) return;
    if (rig.current===next && !fit) return;
    next.reset(); next.timeScale=fit ? next.getClip().duration/fit : 1;
    next.play();
    if (rig.current && rig.current!==next) rig.current.crossFadeTo(next,fade,false);
    rig.current=next;
  }

  // ---------------------------------------------------------------- floor warning (walk-through decal)
  // A flat lane on the floor: no outline, no shadow, never blocks (World rules). One draw while it shows.
  const lane=(()=>{
    const c=document.createElement('canvas'); c.width=96;c.height=384;
    const g=c.getContext('2d');
    g.fillStyle='#fa362435';g.fillRect(0,0,96,384);
    g.strokeStyle='#29192d';g.lineWidth=8;g.strokeRect(1,1,94,382);
    g.strokeStyle='#ff574e';g.lineWidth=3;g.strokeRect(2,2,92,380);
    floorInk.tip(g,48,72,-Math.PI/2,15,'#ffe9bd');
    const tex=new T.CanvasTexture(c); tex.wrapS=tex.wrapT=T.RepeatWrapping;
    const geo=new T.PlaneGeometry(1,1); geo.rotateX(-Math.PI/2); geo.translate(0,0,.5); // from the boss forward along +z
    // After rotating the plane, its top edge sits at the boss. Map the
    // texture tip (high V) to the far end of the locked attack vector.
    const uv=geo.attributes.uv;
    for(let i=0;i<uv.count;i++)uv.setY(i,1-uv.getY(i));
    const mesh=new T.Mesh(geo,new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,opacity:.6}));
    mesh.name='Charge warning';
    mesh.renderOrder=2; mesh.visible=false; mesh.frustumCulled=false;
    room.scene.add(mesh);
    return {mesh,tex};
  })();
  function hideLane() {lane.mesh.visible=false;}
  function showLane(b,a,k,dt) {
    const m=lane.mesh;
    m.visible=true; m.position.set(b.x,.03,b.z);
    m.rotation.y=Math.atan2(a.dx,a.dz); m.scale.set(a.width,1,a.len);
    m.material.opacity=.78+.22*k;
  }

  // ---------------------------------------------------------------- schedule
  function scaling() {
    const years=Math.max(0,run.age-40);
    return {tele:(ms,floor=B.minTelegraphMs)=>Math.max(floor,ms-years*B.telegraphAgeCutPerYear)/1000,
      speed:Math.min(B.speedMultCap,1+years*B.speedAgeAddPerYear)};
  }
  let featured='';
  function preview(k){
    if(k&&featured!==k&&router.feature?.('boss',k))featured=k;
  }
  function due() {
    if (off || boss) return null;
    if (forced) {
      const k=forced.find(k=>!beaten.includes(k));
      if(studio==='watch'&&k==='goldWatch'){
        load(k);
        return timepiece.elapsed>=4.48||timepiece.failed||timepiece.distant?k:null;
      }
      const visit=(studio==='reorg'&&k==='theReorg')||(studio==='hands'&&k==='allHands');
      if(k&&room.director?.demo){
        load(k);
        if(run.seconds>=22){room.director.warn(k);preview(k);}
        return run.seconds>=25?k:null;
      }
      if (k) {load(k);if(!visit||run.seconds>=11.5)preview(k);}
      return k && run.seconds>=Math.max(visit?(studio==='hands'?11.95:13.65):3,downAt+(showcase?1.15:3)) ? k : null;
    }
    for (const k of B.built) {
      if (beaten.includes(k)) continue;
      if (run.age>=ageOf(k)-.4) load(k); // fetch the model a few seconds early
      if(run.age>=ageOf(k)-3/(late()&&run.age>=OFFICE.endAge?OFFICE.lateSecondsPerYear:OFFICE.secondsPerYear) && run.seconds-downAt>=B.breather-3){
        room.director?.warn(k);preview(k);
      }
      if (run.age<ageOf(k) || (k!=='goldWatch' && run.seconds-downAt<B.breather)) return null;
      return k;
    }
    return null;
  }
  // The Gold Watch arrives 1.5 years before YOUR retirement (Delayed Retirement moves it). Past 65 the years
  // are short, so in Overtime it comes 2.7 years early instead: the same 67.5 s duel (2D GoldWatch.arrivalAge).
  function late() {return run.endAge>OFFICE.endAge+.01;}
  function ageOf(k) {
    if (k!=='goldWatch') return B.ages[k];
    const A=B.goldWatch.attack;
    return run.endAge-(late() ? A.lateArrivesYearsBeforeEnd : A.arrivesYearsBeforeEnd);
  }
  // Prefer a visible entrance outside contact range, away from the phone HUD.
  function place(b) {
    const {camera,bounds}=room, {cx,cz}=view(), el=OFFICE.view.elevation*Math.PI/180;
    const sin=Math.sin(el), cos=Math.cos(el), pad=-.65;
    if(showcase)for(const u of [2.7,-2.7,2.25,-2.25,1.95,-1.95]){
      for(const v of [0,-.85,.75,1.32,-1.32]){
        b.x=hero.x+(u-v)*S;b.z=hero.z+(u+v)*S;
        if(room.free(b.x,b.z,.54)&&crowd.reachable(b,.3))return true;
      }
    }
    for (let n=0;n<160;n++) {
      let u=Math.random()*2-1, v=Math.random()*2-1;
      if (n<120) {
        u*=.84; v=v*.36+.29;
        if (Math.abs(u)<.5 && Math.abs(v)<.35) continue;
      }
      else {u*=1.6; v*=1.6;}
      u*=camera.right+pad; v=(v*(camera.top+pad)-OFFICE.body.hero*.44*cos)/sin;
      b.x=cx+(u-v)*S; b.z=cz+(u+v)*S;
      if (b.x<bounds.x0||b.x>bounds.x1||b.z<bounds.z0||b.z>bounds.z1) continue;
      if (Math.hypot(b.x-hero.x,b.z-hero.z)<3 || !room.free(b.x,b.z,.34) || !crowd.reachable(b,.3)) continue;
      return true;
    }
    return false;
  }
  const review=off?null:reviewStage({room,hero,getQuality,effects,crowd});
  const timepiece=off?null:watchStage({room,hero,getQuality,effects});
  const conference=off?null:conferenceStage({room,hero,load,params});
  const rehearsal=off&&params.get('soundcheck')!=='personality'?null:partyStage({room,hero,loader,getQuality,load,crowd,effects});
  const bullpen=off?null:bullpenStage({room,hero,loader,getQuality,load,crowd,effects});
  const planning=off?null:planningRoom({room,hero,load,params});
  const stages={performanceReview:review,newBoss:bullpen,holidayParty:rehearsal,
    theReorg:planning,allHands:conference,goldWatch:timepiece};
  const stations=Object.entries(stages);
  function spawn(kind) {
    const rig=kind==='performanceReview'?load(kind):kind==='goldWatch'&&timepiece&&!timepiece.failed?timepiece.load():rigs.get(kind+'|'+getQuality()) || [...rigs.entries()].find(([k])=>k.startsWith(kind+'|'))?.[1];
    if (!rig) return;
    let b=reserve.pop();
    if (!b) { // a full floor: the farthest Bill steps out for the boss
      let far=-1, best=-1;
      for (let i=0;i<bills.length;i++) {
        const d=(bills[i].x-hero.x)**2+(bills[i].z-hero.z)**2;
        if (!bills[i].dying && d>best) {best=d;far=i;}
      }
      if (far<0) return;
      b=bills[far]; bills[far]=bills[bills.length-1]; bills.pop();
    }
    // A failed custom rig falls back to the ordinary spawn and combat clips.
    const stage=(kind==='performanceReview'&&!rig.review)||(kind==='goldWatch'&&!rig.mechanical)
      ? null : stages[kind];
    if ((showcase||!stage?.depart(b)) && !room.director?.breach(b,kind) && !place(b)) {reserve.push(b); return;}
    stage?.commit(rig);
    const D=B[kind], years=Math.max(0,run.age-40), radius=D.radius||B.radius;
    Object.assign(b,{kind,lead:null,elite:null,bonusPaid:false,isBoss:true,reboot:0,unbeatable:false,attackDamage:undefined,guard:0,conga:false,tint:null,fee:false,ghost:false,typing:false,ringing:false,charge:false,spent:false,
      dying:false,t:0,flash:0,kx:0,kz:0,roll:0,phase:0,stagger:0,lunge:0,hold:0,slowT:0,
      born:run.seconds,radius,size:radius*2*pixels/OFFICE.bill.size,speed:D.speed*(B.pressure[kind]?.pace||1),
      popAt:B.finale});
    b.hp=b.hpMax=Math.max(1,Math.round(D.hp*(B.pressure[kind]?.hp||1)*(1+Math.max(0,hero.level-1)*B.hpPerLevel)*(1+years*B.hpPerYear)));
    if(room.director?.demo)b.hp=b.hpMax=Math.round(b.hp*1.25);
    b.px=b.x; b.pz=b.z; b.face=Math.atan2(hero.x-b.x,hero.z-b.z);
    if (room.reactions) room.reactions.reset(b);
    bills.push(b);
    boss={b,kind,D,rig,a:{state:'chase',next:run.seconds+(B.pressure[kind]?B.opening:D.attack.firstAttackDelayMs/1000),announced:false,chains:0,bag:[]},
      flash:0,hurtAt:-9,phase2:false,downDone:false,style:null};
    const make=(window.BossStyles||{})[D.attack.style];
    if (make) boss.style=make(ctx);
    rig.root.visible=true; rig.root.position.set(b.x,0,b.z); rig.root.rotation.y=b.face;
    play(rig,'Walking',0);
    run.setHold(D.swarm);
    debris.arrive(b);room.director?.arrive(b);
    if(featured!==kind&&!router.feature?.('boss',kind))router.alarm({badge:D.name.toUpperCase(),text:D.intro},run.seconds,true);
    effects.whoomp();
    bar.hidden=false; name.textContent=D.name.toUpperCase(); fill.style.transform='scaleX(1)';
  }

  // ---------------------------------------------------------------- the fight
  function startTelegraph(first) {
    const {b,D,a,rig}=boss, A=D.attack, Sc=scaling();
    a.state='telegraph'; a.t=0;
    a.dur=Sc.tele(first ? A.telegraphMs : A.chainTelegraphMs||A.telegraphMs);
    const dx=hero.x-b.x, dz=hero.z-b.z, d=Math.hypot(dx,dz)||1;
    a.dx=dx/d; a.dz=dz/d; // locked now: no leading, no tracking
    a.width=A.laneWidth/pixels;
    const cam=room.camera;
    a.len=A.style==='charge' ? A.chargeMaxDist/pixels :
      Math.min(A.dashMaxDist/pixels,A.dashMaxViewFrac*Math.min(2*cam.right,2*cam.top));
    b.face=Math.atan2(a.dx,a.dz);
    play(rig,'Windup',.12,a.dur);
    if (!a.announced) {a.announced=true;router.alarm({badge:A.bannerTitle,text:boss.kind==='performanceReview'?'Dodge the papers and charge.':A.bannerSub},run.seconds,true);}
    else if (boss.kind==='newBoss') pep();
  }
  function pep(text) {
    const L=lines.newBoss||{}, a=boss.a;
    if (!text) {
      if (!a.bag.length) a.bag=(L.pepTalks||["Let's sync!"]).slice().sort(()=>Math.random()-.5);
      text=a.bag.pop();
    }
    router.story('YOUR NEW BOSS',text,run.seconds);
  }
  function bonk() {
    const {b,a,rig,kind}=boss, W=B.bonk, own=(lines[kind]||{}).bonkWords;
    a.state='stagger'; a.t=0;
    a.bx=-a.dx*W.bounceSpeed/pixels; a.bz=-a.dz*W.bounceSpeed/pixels;
    lane.mesh.visible=false;
    const words=own && Math.random()<.6 ? own : W.words;
    router.story(B[kind].label,words[Math.floor(Math.random()*words.length)],run.seconds);
    play(rig,rig.actions['Wall bonk'] ? 'Wall bonk' : 'Hurt',.08);
    effects.whoomp();
    for (let i=0;i<5;i++) effects.fragment('paper',b.x+a.dx*.4,b.z+a.dz*.4,(Math.random()-.5)*2-a.dx,(Math.random()-.5)*2-a.dz,Math.random());
  }
  function think(dt) {
    const {b,D,a,rig}=boss, A=D.attack, Sc=scaling();
    if (boss.style) return boss.style.think(dt); // Stage B styles keep their own clock and phase
    a.t=(a.t||0)+dt;
    boss.phase2=A.phase2?b.hp/b.hpMax<=A.phase2.atHpFrac:!!room.director?.second;
    if (a.state==='chase' || a.state==='recover') {
      if (a.state==='recover' && a.t>A.recoverMs/1000) {a.state='chase';a.next=run.seconds+B.cooldown*A.cooldownMs/1000*(boss.phase2?.74:1);}
      walk(dt,(boss.phase2&&(A.phase2?.walkSpeedMult||1.18)||1)*(a.state==='recover'?.5:1));
      if (a.state==='chase' && run.seconds>=a.next && visible(b)) {
        a.left=A.style==='dashChain' ? (boss.phase2 ? A.phase2.chainCount : A.chainCount) : 1;
        startTelegraph(true);
      }
    } else if (a.state==='telegraph') {
      showLane(b,a,Math.min(1,a.t/a.dur),dt);
      if (a.t>=a.dur) {
        if(A.style==='charge' && !b.offscreen)volley();
        a.state='attack'; a.t=0; a.sx=b.x; a.sz=b.z;
        a.collateral=null;a.exposed=a.dented=a.replied=a.tripped=false;
        play(rig,A.style==='charge' ? 'Charge' : 'Dash',.06);
      }
    } else if (a.state==='attack') {
      showLane(b,a,1,dt);
      const spd=(A.style==='charge' ? A.chargeSpeed : A.dashSpeed*B.dashBoost*(boss.phase2?A.phase2.dashSpeedMult:1))*Sc.speed/pixels;
      const step=spd*dt, ox=b.x, oz=b.z;
      room.move(b,.3,a.dx*step,a.dz*step);
      room.living?.ram?.(b,a,ox,oz);
      room.director?.movingBoss(b);
      b.face=Math.atan2(a.dx,a.dz);
      const went=Math.hypot(b.x-a.sx,b.z-a.sz);
      // Walls and big furniture stop a charge: bounce back, wobble, then chase again.
      if (a.t>.06 && Math.hypot(b.x-ox,b.z-oz)<step*.35) {
        bonk(); if (A.style==='dashChain') a.chains++; return;
      }
      const done=A.style==='charge' ? a.t>A.chargeDurationMs/1000 || went>=a.len : went>=a.len || a.t>a.len/spd+.4;
      if (done) {
        lane.mesh.visible=false;
        if (A.style==='charge') {a.state='recover';a.t=0;play(rig,'Walking',.2);return;}
        if (--a.left>0) {startTelegraph(false);return;}
        a.chains++;
        const crash=boss.phase2 && a.chains%A.phase2.crashEvery===0;
        a.state=crash ? 'crash' : 'winded'; a.t=0;
        if (crash) {pep((lines.newBoss||{}).crashLine||'Sugar crash. Need a minute.');play(rig,'Sugar crash',.15);}
        else play(rig,rig.actions['Check phone'] ? 'Check phone' : 'Idle',.15);
      }
    } else if (a.state==='stagger') {
      const W=B.bonk, bounce=W.bounceMs/1000;
      if (a.t<bounce) {const k=1-a.t/bounce; room.move(b,.3,a.bx*k*dt,a.bz*k*dt);}
      if (a.t>bounce+W.dizzyMs/1000) {a.state='chase';a.next=run.seconds+A.cooldownMs/1000;}
    } else if (a.state==='winded' || a.state==='crash') {
      if (a.t>(a.state==='crash' ? A.phase2.crashMs : A.windedMs)/1000) {a.state='chase';a.next=run.seconds+A.cooldownMs/1000;}
    }
  }
  // Walk toward Artie along the crowd's route map (around desks, through open doors).
  function walk(dt,mult=1,clip='Walking',speed=boss.b.speed) {
    const {b,rig}=boss;
    const to=crowd.toward(b), dx=to.x-b.x, dz=to.z-b.z, d=Math.hypot(dx,dz);
    const v=speed*mult*(b.slowT>0&&b.slowBorn===b.born?b.slow:1);
    const far=Math.hypot(hero.x-b.x,hero.z-b.z)>B.radius+OFFICE.body.heroRadius;
    if (d>.01 && far) {
      const step=v/pixels*dt;
      room.move(b,.3,dx/d*step,dz/d*step);
      b.face=turn(b.face,Math.atan2(dx,dz),dt*6);
      if (rig.current!==rig.actions.Hurt || !rig.actions.Hurt.isRunning()) play(rig,clip);
    } else play(rig,'Idle');
  }
  function turn(from,to,max) {
    const diff=to-from, d=diff-2*Math.PI*Math.round(diff/(2*Math.PI));
    return from+Math.max(-max,Math.min(max,d));
  }
  function tick(dt) {
    debris.tick(dt);
    const k=due();
    let ready=true;
    for(const [kind,stage] of stations){
      const waiting=stage?.tick(dt,k===kind,beaten.includes(kind)||boss?.kind===kind)===false;
      if(k===kind&&waiting)ready=false;
    }
    if(k&&ready)spawn(k);
    if (!boss) return;
    const {b,rig}=boss;
    room.director?.battle(b,boss.style?.bar??b.hp/b.hpMax);
    // The isolated six-weapon rehearsal also works hands-free. Let a
    // weapon finish the boss, with a timed fallback for missed volleys.
    if(showcase&&!b.dying&&!b.unbeatable){
      const age=run.seconds-b.born;
      if(age>2.65)b.hp=Math.min(b.hp,1);
      if(age>3.55){b.hp=0;effects.defeat(b,b.hitKind);}
    }
    if (b.dying) {
      if (!boss.downDone) { // the defeat beat: a short slow-mo, the crumple, then the gift card
        boss.downDone=true; lane.mesh.visible=false;
        slowUntil=performance.now()+B.slowMo.seconds*1000;
        papers.length=0;
        play(rig,'Defeat',.1,B.finale);
        achieve('bossKill',{kind:boss.kind});
        router.alarm({badge:'BOSS DOWN',text:B.pressure[boss.kind]?.shout||'TIME IS UP!'},run.seconds,true);
        bar.classList.add('finishing');
        name.textContent=boss.D.name.toUpperCase();
        if (boss.style && boss.style.down) boss.style.down();
      }
    } else {
      if (b.flash>boss.flash && run.seconds-boss.hurtAt>2 && (boss.a.state==='chase'||boss.a.state==='walk') && !b.unbeatable) {boss.hurtAt=run.seconds;play(rig,'Hurt',.08);}
      think(dt);
      if(boss.kind==='theReorg' && visible(b) && run.seconds>=(boss.volleyAt??b.born+B.opening)){
        if(!boss.warning){
          boss.warning=run.seconds+1;
          play(rig,'Redraw',.1,1);
          router.alarm({badge:'PAPER CUTS',text:'Dodge the spread of memos.'},run.seconds,true);
        }else if(run.seconds>=boss.warning){
          volley();boss.warning=0;boss.volleyAt=run.seconds+4;
        }
      }
      paperwork(dt);
    }
    if (boss.style && boss.style.tick) boss.style.tick(dt);
    b.flash-=dt; boss.flash=b.flash; // the crowd's chase counts this down for Bills; the boss counts its own
    b.px=b.x; b.pz=b.z;
    rig.root.position.set(b.x,0,b.z);
    rig.root.rotation.y=b.face;
    const glow=b.flash>0 ? .45 : 0;
    for (const m of rig.meshes) m.material.emissive.setScalar(glow+(boss.kind==='newBoss' ? .1 : 0));
    locate(b);
    rig.mixer.update(dt);
    if(rig.review)review.battle(dt,boss.a,b);
    if(rig.mechanical)timepiece.battle(dt,boss.a);
    if(!b.dying && boss.style?.slide==='qa')conference?.ask(rig,boss.a.t,boss.a.dur);
    else conference?.release();
    if(b.dying){
      // Raise both upper arms toward world up, then release into the baked collapse.
      const weight=Math.min(1,b.t*4,Math.max(0,(1.45-b.t)*3));
      for(const {bone} of rig.arms){
        const direction=new T.Vector3(0,1,0).applyQuaternion(bone.parent.getWorldQuaternion(new T.Quaternion()).invert());
        const axis=new T.Vector3(0,bone.name.startsWith('Arm')?-1:1,0);
        bone.quaternion.slerp(new T.Quaternion().setFromUnitVectors(axis,direction),weight);
      }
      finale.step(b,rig,b.t);
    }
    const frac=boss.style && boss.style.bar!=null ? boss.style.bar : b.hp/b.hpMax; // the Watch shows time left, not health
    fill.style.transform='scaleX('+Math.max(0,Math.min(1,frac)).toFixed(3)+')';
    bar.classList.toggle('low',boss.phase2);
  }
  // Retirement with the Watch still ticking: the hands stop at 5:00 and you clock out. play.js holds the
  // results screen while this returns true (about 2.4 s), so the moment gets its beat.
  function clockOut(dt) {
    if (!boss || !boss.style || !boss.style.clockOut) return false;
    bar.classList.add('finishing');
    debris.tick(dt);
    return boss.style.clockOut(dt);
  }
  // Called by play.js when the boss's slot is recycled (its defeat finished).
  function finish(b) {
    if (!boss || boss.b!==b) return;
    if(!showcase)room.personality?.notice('BOSS CLEARED  /  '+boss.D.name,'Gift card earned. Your upgrades are ready.','reward',5,3.5);
    beaten.push(boss.kind);room.director?.end();
    if (!showcase&&boss.D.attack.drop) loot.spawn(boss.D.attack.drop,b.x+.7,b.z-.7);
    if(showcase)b.bonusPaid=true;
    clear();
    downAt=run.seconds;
  }
  function clear() {
    finale.clear();
    if (boss && boss.style && boss.style.end) boss.style.end();
    arrow.hidden=true;papers.length=0;
    if (boss) {
      boss.rig.root.visible=false;
      for(const {bone,rest} of boss.rig.arms)bone.quaternion.copy(rest);
    }
    boss=null; lane.mesh.visible=false;
    b_reset();
  }
  function b_reset() {
    bar.hidden=true; bar.classList.remove('low','finishing');
    run.setHold(null);
  }
  // Saves (step 11): bosses already beaten stay beaten after resume. A boss you were fighting comes back.
  function save() {return {beaten:beaten.slice()};}
  function restore(s,age) {
    beaten=Array.isArray(s?.beaten) ? s.beaten.filter(k=>B.ages[k]) :
      Object.keys(B.ages).filter(k=>k!=='goldWatch' && B.ages[k]<age); // a shift saved before bosses existed (the Watch always comes)
    downAt=-Infinity; slowUntil=0;
    if (boss) clear();
  }
  // A new shift: bosses before the starting age don't come (2D beginFreshRunAtDecade).
  function begin(saved) {
    debris.clear();
    for(const [,stage] of stations)stage?.reset();
    featured="";
    if (boss) clear();
    if (!saved) beaten=Object.keys(B.ages).filter(k=>k!=='goldWatch' && B.ages[k]<run.start); // the Watch waits for your retirement
    downAt=-Infinity; slowUntil=0;
  }
  function reset() {
    debris.clear();
    for(const [,stage] of stations)stage?.reset();
    if (boss) clear(); else b_reset();
    beaten=[]; downAt=-Infinity; slowUntil=0;
  }
  // What a boss style (boss-party.js, boss-reorg.js) gets to work with.
  const ctx={T,B,room,loader,finale,hero,bills,reserve,run,crowd,effects,loot,router,lines,pixels,params,achieve,
    blockers,blocked,baseFree,view,visible,scaling,play,walk,turn,showLane,hideLane,hurt,prop,conference,timepiece,ageOf,late,
    get boss(){return boss;}};
  run.attachBosses({save,restore,reset});
  return {tick,finish,begin,reset,clockOut,ageOf,rehearsal,bullpen,review,planning,conference,timepiece,
    scale:()=>performance.now()<slowUntil ? B.slowMo.scale : 1,
    get active(){return boss ? boss.kind : null;},
    get lastDefeat(){return downAt;},
    get beaten(){return beaten.slice();},
    get boss(){return boss ? boss.b : null;},
    get state(){return boss ? boss.a.state : null;},
    get telegraph(){
      if(!boss||boss.b.dying)return null;
      const a=boss.a;
      return a.state==='telegraph'||(a.state==='qa'&&a.t<.5) ? a : null;
    },
    get style(){return boss ? boss.style : null;}, get blockers(){return blockers.length;}};
};

// Reusable office finale stage. The prop builders work in metres, with +X
// across the screen, Y up and +Z towards the player. Nothing collides here.
function createOfficeFinales({room,effects,prefs,getQuality,debris}){
  const T=THREE,tau=Math.PI*2,S=Math.SQRT1_2;
  const shows={
    // style, time of break, accent, secondary, light
    performanceReview:[0,1.02,0xe44438,0xffbc61,0xffefcd],
    newBoss:[1,1.12,0x498cff,0x27efee,0xdbffff],
    holidayParty:[2,1.19,0xff396f,0xffd84a,0x4ff6d5],
    theReorg:[3,1.15,0x17bdb5,0xf8b558,0xffefd5],
    allHands:[4,1.24,0x7762ff,0x47ddff,0xff7ca7],
    goldWatch:[5,1.67,0xffac25,0xffdf84,0xffffed]
  };
  const stage=new T.Group();
  stage.name='Boss finale';stage.visible=false;stage.rotation.y=-Math.PI/4;
  room.scene.add(stage);
  const timing={value:0},mode={value:0},strength={value:1};
  const colors=[new T.Color(),new T.Color(),new T.Color()];
  const shared={age:timing,style:mode,palette:{value:colors},force:strength};
  const glsl=`
    uniform float age,style,force;
    uniform vec3 palette[3];
    const float TAU=6.2831853;
    mat2 rot(float v){float s=sin(v),c=cos(v);return mat2(c,s,-s,c);}`;
  // One draw for a dense burst of foils, material scraps and hot trails.
  // The particles begin on the posed model, then the GPU integrates their
  // trajectories from birth time. No per-frame spawning or sorting.
  const limit=768;
  const geo=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1,1));
  const seeds=new T.InstancedBufferAttribute(new Float32Array(limit*4),4);
  const origins=new T.InstancedBufferAttribute(new Float32Array(limit*3),3);
  geo.setAttribute('initial',seeds);geo.setAttribute('shell',origins);
  let noise=4567;
  const random=()=> (noise=noise*16807%2147483647)/2147483647;
  for(let i=0;i<limit;i++)seeds.setXYZW(i,random(),random(),random(),i%8);
  const sparks=new T.Mesh(geo,new T.ShaderMaterial({
    uniforms:shared,transparent:true,side:T.DoubleSide,depthWrite:false,
    vertexShader:glsl+`
      attribute vec4 initial;
      attribute vec3 shell;
      varying vec2 st;
      varying vec3 shade;
      varying float trail,alpha;
      void main(){
        float a=initial.x*TAU,r=initial.y,q=initial.z,k=initial.w;
        trail=step(4.5,k);
        float t=age-(style==5.?.08:.22)*r*r;
        float life=mix(1.1+.72*q,.32+.4*q,trail);
        if(style==2. && trail==0.)life+=.36;
        float f=t/life;
        if(f<0.||f>=1.){gl_Position=vec4(2.,2.,2.,1.);return;}
        vec3 p=shell;
        vec3 v=vec3(cos(a),.29+sin(a),sin(1.7*a+q*7.)*.8)*(2.+5.*q);
        float g=8.7;
        if(style==0.){v.y=1.+r*5.;v.x*=1.33;p.y*=.4;}
        if(style==1.){v.y=(q-.44)*5.;v.x=sign(cos(a))*(3.+6.*r);g=4.;}
        if(style==2.){v.y=1.7+4.25*q;v.x*=.94;g=7.3;}
        if(style==3.){v.x=mod(k,3.)*3.2-3.2+cos(a);v.y=1.+r*4.;g=11.;}
        if(style==4.){v.x*=1.16;v.y=sin(a)*6.;v.z*=.28;}
        if(style==5.){
          a=floor(initial.x*12.)*TAU/12.+(q-.5)*.15;
          v=vec3(cos(a),sin(a),-.38*sin(a))*(1.9+6.2*r);g=2.9;
        }
        v*=force;
        float travel=(1.-exp(-2.2*t))*.455;
        p.xz+=v.xz*travel;
        float landing=(v.y+sqrt(v.y*v.y+4.*g*max(.01,p.y)))/(2.*g);
        float bounce=max(0.,t-landing);
        p.y=t<landing?p.y+t*(v.y-g*t):.048+max(0.,bounce*(1.76-7.*bounce));
        float flutter=(a*2.+t*(8.+r*13.))*force;
        if(style==2.&&trail==0.)p.x+=.14*sin(flutter);
        vec4 eye=modelViewMatrix*vec4(p,1.);
        st=uv*2.-1.;
        vec2 v2=(modelViewMatrix*vec4(v.x,v.y-2.*g*t,v.z,0.)).xy;
        float angle=atan(v2.y,v2.x+.0001);
        float w=.042+.099*r;
        vec2 size=vec2(w,w*(.48+.46*q));
        if(style==0.)size*=vec2(1.26,1.54);
        if(style==1.)size=vec2(w*.78);
        if(style==2.&&k<2.)size*=vec2(2.35,.53);
        if(style==4.)size=vec2(1.43*w,w);
        size.y*=.22+.78*abs(cos(flutter));
        if(trail>.5)size=vec2((.24+.68*r)*(1.-f),.025+.042*q);
        eye.xy+=rot(trail>.5?angle:flutter)*(position.xy*size)*(1.-smoothstep(.64,1.,f));
        shade=k<1.5?palette[0]:k<3.5?palette[1]:palette[2];
        if(style==2.&&k==3.)shade=vec3(.54,.25,1.);
        if(style==0.&&k<4.)shade=vec3(1.,.91,.72);
        if(trail<.5)shade*=.67+.39*abs(sin(flutter));
        shade+=.48*exp(-8.*t)+.46*pow(abs(cos(flutter)),24.);
        alpha=(1.-smoothstep(.66,1.,f))*(trail>.5?.84:1.);
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader:glsl+`
      varying vec2 st;
      varying vec3 shade;
      varying float trail,alpha;
      void main(){
        vec3 c=shade;
        float opacity=alpha;
        if(trail>.5){
          opacity*=exp(-abs(st.y)*3.)*(1.-st.x*st.x);
          c+=.73*exp(-abs(st.y)*9.);
        }else if(style==0.||style==3.){
          if(st.y>.53)c*=palette[0];
          else if(abs(st.x)<.68&&fract(st.y*2.35)<.25)c*=.54;
        }else if(style==5.){
          opacity*=1.-smoothstep(.37,.91,abs(st.x)+abs(st.y));
        }
        gl_FragColor=vec4(c,opacity);
      }`
  }));
  sparks.frustumCulled=false;sparks.renderOrder=17;stage.add(sparks);
  const vec=new T.Vector3();
  function sample(rig,b){
    const tier=getQuality()==='high'?limit:288;
    geo.instanceCount=prefs.motion?42:tier;
    const available=rig.meshes.filter(m=>m.geometry?.attributes.position&&m.visible);
    const total=available.reduce((n,m)=>n+m.geometry.attributes.position.count,0);
    rig.root.updateMatrixWorld(true);
    for(let i=0;i<geo.instanceCount;i++){
      let n=Math.floor(seeds.getY(i)*total);
      vec.set(0,1,0);
      if(!rig.mechanical)for(const m of available){
        const attr=m.geometry.attributes.position;
        if(n>=attr.count){n-=attr.count;continue;}
        if(m.isSkinnedMesh)m.boneTransform(n,vec);
        else vec.fromBufferAttribute(attr,n);
        vec.applyMatrix4(m.matrixWorld);
        const x=vec.x-b.x,z=vec.z-b.z;
        vec.set((x+z)*S,Math.max(.09,vec.y),(z-x)*S);
        break;
      }
      origins.setXYZ(i,vec.x,vec.y,vec.z);
    }
    origins.needsUpdate=true;
  }
  // Two planes share the same clock, a carpet shockwave and a local light.
  function light(floor){
    const mat=new T.ShaderMaterial({uniforms:shared,transparent:true,depthWrite:false,
      blending:floor?T.NormalBlending:T.AdditiveBlending,
      vertexShader:`varying vec2 st;
        void main(){st=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:glsl+`
        varying vec2 st;
        void main(){
          float d=length(st),a=atan(st.y,st.x);
          float t=max(0.,age);
          float pre=age<0.?smoothstep(-.63,0.,age):0.;
          float shape=0.;
          vec3 c=mix(palette[0],palette[1],.5+.48*cos(a*4.));
          ${floor?`
            float r=.13+.82*(1.-exp(-3.2*t));
            float off=abs(d-r);
            shape=(exp(-off*114.)+.47*exp(-off*22.))*(1.-smoothstep(.09,.85,t));
            shape+=.48*exp(-d*d*8.)*(pre+exp(-4.*t)*step(0.,age));
            shape+=.62*exp(-abs(d-.23+.12*pre)*88.)*pre;
            if(style==5.)shape+=.61*pow(max(0.,cos(a*12.)),16.)*exp(-abs(d-.58)*21.)*smoothstep(-1.5,-.3,age);
          `:`
            float pulse=age>=0.?exp(-5.7*t):.35*pre;
            float beams=pow(abs(cos(a*5.+sin(3.*a))),18.);
            shape=pulse*(exp(-d*d*7.)+.68*beams*(1.-d)+.69*exp(-abs(st.y)*66.)*(1.-d));
            c=mix(c,vec3(1.,.96,.82),exp(-d*d*11.));
          `}
          float opacity=force*clamp(shape,0.,1.)*(1.-smoothstep(.89,1.,d));
          ${floor?`
            float contrast=.58*force*(1.-smoothstep(.24,.97,d))*(1.-smoothstep(.05,.97,age))*smoothstep(-.95,-.34,age);
            float alpha=opacity+contrast*(1.-opacity);
            vec3 base=vec3(.047,.032,.11);
            c=mix(c,vec3(1.,.94,.77),.7*smoothstep(.68,1.14,shape));
            gl_FragColor=vec4(mix(base,c,opacity/max(.001,alpha)),alpha);
          `:`gl_FragColor=vec4(c,opacity);`}

        }`});
    const size=floor?7.7:5.2;
    const m=new T.Mesh(new T.PlaneGeometry(size,size),mat);
    m.position.y=floor?.042:.94;m.rotation.x=floor?-Math.PI/2:-.69;
    m.renderOrder=floor?8:15;stage.add(m);
    return m;
  }
  const wave=light(true),flash=light(false);
  // Three instanced solids construct the six signature props. No dynamic lights.
  function pool(geometry,capacity){
    const m=new T.InstancedMesh(geometry,new T.MeshStandardMaterial({roughness:.38,metalness:.17}),capacity);
    // r128 sizes instanceColor from count on the first write.
    m.setColorAt(0,new T.Color(1,1,1));
    m.count=0;m.frustumCulled=false;m.instanceMatrix.setUsage(T.DynamicDrawUsage);
    stage.add(m);return m;
  }
  // Bevel each edge once. A narrow normal transition catches the office key.
  const block=new T.BoxGeometry(1,1,1,3,3,3),{position:pos,normal:norm}=block.attributes;
  for(let i=0;i<pos.count;i++){
    vec.fromBufferAttribute(pos,i);
    for(const axis of ['x','y','z'])if(Math.abs(vec[axis])<.48)vec[axis]=Math.sign(vec[axis])*.433;
    const dx=Math.sign(vec.x)*Math.max(0,Math.abs(vec.x)-.433);
    const dy=Math.sign(vec.y)*Math.max(0,Math.abs(vec.y)-.433);
    const dz=Math.sign(vec.z)*Math.max(0,Math.abs(vec.z)-.433);
    const s=1/Math.hypot(dx,dy,dz);
    norm.setXYZ(i,s*dx,s*dy,s*dz);
    pos.setXYZ(i,vec.x+dx*(.067*s-1),vec.y+dy*(.067*s-1),vec.z+dz*(.067*s-1));
  }
  const cube=pool(block,128),round=pool(new T.CylinderGeometry(.5,.5,1,24),20);
  const orb=pool(new T.SphereGeometry(.5,20,12),8),pools=[cube,round,orb];
  const dummy=new T.Object3D(),color=new T.Color();
  function part(m,c,x,y,z,w,h,d,rx=0,ry=0,rz=0){
    if(Math.min(w,h,d)<=.001)return;
    dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.set(rx,ry,rz);
    dummy.updateMatrix();m.setMatrixAt(m.count,dummy.matrix);
    m.setColorAt(m.count++,color.setHex(c).convertSRGBToLinear());
  }
  const clamp=x=>Math.max(0,Math.min(1,x));
  function smooth(x){const f=clamp(x);return f*f*(3-2*f);}
  const cream=0xffefc6,red=0xf04135,ink=0x182243,gold=0xffb93b,mint=0x24dbbc,blue=0x4ecffe;
  function props(id,t){
    for(const m of pools)m.count=0;
    const a=Math.max(0,t),fade=1-smooth((a-1.23)/.56);
    const amount=smooth((t+shows[current.kind][1])/.34)*fade;
    if(id===0){
      // Enormous lacquered rubber stamp. One hard landing, one short rebound.
      const k=amount*(1-smooth((a-.28)/.42));
      const y=.08+2.36*(1-smooth((t+.38)/.38))+.31*Math.max(0,Math.sin(a*12))*Math.exp(-4*a);
      part(cube,red,0,y,0,2.54*k,.16*k,1.42*k);
      part(cube,ink,0,y+.14*k,0,2.6*k,.15*k,1.48*k);
      part(cube,0xa54d2a,0,y+.28*k,0,2.46*k,.19*k,1.32*k);
      part(cube,gold,0,y+.23*k,0,2.49*k,.034*k,1.36*k);
      part(cube,0x703725,0,y+.377*k,0,2.25*k,.06*k,1.14*k);
      part(round,gold,0,y+.42*k,0,.88*k,.13*k,.88*k);
      part(round,0x932619,0,y+.62*k,0,.47*k,.41*k,.47*k);
      part(round,gold,0,y+.74*k,0,.53*k,.052*k,.53*k);
      part(orb,red,0,y+.96*k,0,.82*k,.82*k,.82*k);
      if(t>=0){
        for(const s of [-1,1]){
          part(cube,red,0,.056,.53*s,2.22*fade,.022,.074);
          part(cube,red,1.1*s,.056,0,.074,.022,1.12*fade);
        }
        part(cube,red,-.23,.06,0,.67*fade,.026,.14,0,-.54);
        part(cube,red,.27,.06,-.11,.88*fade,.026,.14,0,.74);
      }
    }else if(id===1){
      // The quick sync ends in a three-way phone crash.
      for(let i=0;i<3;i++){
        const s=i-1,h=1-smooth((a-.56)/.4),k=amount*h;
        const x=s*(1.3+.34*Math.sin(10*t+i)+2.5*a),y=2.78-.96*s*s+Math.cos(t*13+i)*.18+a*(2.6-7*a);
        const r=.31*s+6*a;
        // Each alert is a little handset with a speaker, chat and reply.
        const panel=(c,u,v,z,w,h,d)=>{
          const px=u*Math.cos(r)-v*Math.sin(r),py=u*Math.sin(r)+v*Math.cos(r);
          part(cube,c,x+k*px,y+k*(.873*py+.488*z),.21+k*(.873*z-.488*py),w*k,h*k,d*k,-.51,0,r);
        };
        panel(ink,0,0,0,.56,1.02,.103);
        panel(0x235487,0,0,.057,.47,.815,.024);
        panel(cream,0,.455,.058,.15,.029,.016);
        panel(blue,0,-.453,.058,.101,.037,.016);
        panel(cream,-.046,.19,.085,.32,.158,.018);
        panel(mint,.047,-.041,.085,.32,.145,.018);
        panel(blue,.086,-.226,.085,.234,.083,.018);
        for(let j=-1;j<=1;j++)panel(ink,-.046+.074*j,.19,.101,.034,.04,.017);
      }
    }else if(id===2){
      const k=amount*(1-smooth(a/.16)),y=2.89+.12*Math.cos(6*t);
      part(orb,ink,0,y,-.46,.81*k,.81*k,.81*k);
      for(let j=-2;j<=2;j++)for(let i=0;i<12;i++){
        const u=i*tau/12+t*5,r=.42*k*Math.cos(j*.5);
        part(cube,[red,mint,cream,gold,blue][(i+2*j+5)%5],r*Math.sin(u),y+.42*k*Math.sin(j*.5),r*Math.cos(u)-.46,
          .21*k*Math.cos(j*.5),.193*k,.037*k,-j*.5,u);
      }
      // Two loose, curling ribbons from the party cannons.
      if(t>=0)for(let i=0;i<52;i++){
        const s=i%2?1:-1,f=(i>>1)/26,u=a-f*.39;
        if(u<=0)continue;
        const x=s*(.38+u*2.58+.14*Math.sin(18*u)),h=1.07+5.32*u-4.09*u*u;
        part(cube,s>0?gold:0xff4687,x,h,.4*Math.sin(12*u),.126*fade,.076*fade,.063*fade,0,0,s*(1.09-1.28*u));
      }
    }else if(id===3){
      // Pull the reporting lines taut. The connectors snap first.
      for(let i=0;i<7;i++){
        const row=i===0?0:i<3?1:2,slot=i+1-2**row;
        const x=(slot-(2**row-1)/2)*(3.68/2**row),y=2.91-row*.76;
        const u=Math.max(0,t-row*.095),turn=(i%2?1:-1)*u*5.6;
        const h=Math.max(.09,y+u*(1.14-9*u)),k=amount*(1-smooth((u-.72)/.47));
        if(t<0&&row){
          const parent=row===1?0:slot<2?-.92:.92;
          part(cube,cream,x,y+.22,0,.034,.45*amount,.03);
          part(cube,cream,(parent+x)*.5,y+.43,0,Math.abs(parent-x)*amount,.035,.03);
          part(cube,cream,parent,y+.62,0,.034,.4*amount,.03);
        }
        part(cube,[gold,mint,cream][row],x*(1+.78*u),h,0,.72*k,.39*k,.16*k,-.52,0,turn);
        if(!u){
          part(cube,ink,x+.08,h+.096,.052,.32*k,.052*k,.036*k,-.52);
          part(cube,0x735841,x+.04,h+.025,.098,.24*k,.029*k,.035*k,-.52);
          part(orb,ink,x-.21,h+.093,.067,.102*k,.103*k,.102*k);
          part(cube,ink,x-.21,h+.009,.115,.149*k,.061*k,.044*k,-.52);
        }
      }
    }else if(id===4){
      // The last slide overshoots the target, scatters and falls flat.
      for(let i=0;i<9;i++){
        const x=(i-4)*.43,k=amount*(1-smooth((a-.56)/.58));
        const h=.38+(.14*i+.68*Math.abs(Math.sin(5*t+i)))*amount;
        const y=Math.max(.1,h/2+a*(4.5+Math.sin(i)*2-10*a));
        const rot=a*(i-4)*1.88,px=x*(1+1.5*a);
        part(cube,[mint,blue,0xb891ff,0xff478c][i%4],px,y,-.24,.32*k,h*k,.33*k,0,0,rot);
        part(cube,cream,px-.5*h*k*Math.sin(rot),y+.5*h*k*Math.cos(rot),-.24,.342*k,.046*k,.356*k,0,0,rot);
      }
    }else{
      // The hands stop first, then the twelve brass indices fly off the dial.
      const r=1.35+1.95*smooth(a/.65),k=amount*(1-smooth((a-.42)/.27));
      for(let i=0;i<12;i++){
        const u=i*tau/12,x=Math.sin(u)*r,y=Math.cos(u)*r;
        part(cube,i%3?gold:cream,x,1.23+.77*y,-.64*y,(i%3?.07:.14)*k,.35*k,.08*k,-.69,0,-u);
      }
      if(t>=0)for(let i=0;i<5;i++){
        const u=i*tau/5+a*.68,r=.68+2.1*a,x=r*Math.sin(u),y=1.18+.74*r*Math.cos(u),z=-.67*r*Math.cos(u);
        part(round,gold,x,y,z,.43*k,.11*k,.43*k,.88);
        part(round,ink,x,y+.05,z+.06,.19*k,.12*k,.19*k,.88);
        for(let j=0;j<8;j++){
          const v=j*tau/8+4*a;
          part(cube,gold,x+.244*k*Math.sin(v),y+.18*k*Math.cos(v),z-.16*k*Math.cos(v),.093*k,.135*k,.074*k,-.69,0,-v);
        }
      }
    }
    for(const m of pools){
      m.visible=m.count>0;
      if(!m.count)continue;
      m.instanceMatrix.needsUpdate=m.instanceColor.needsUpdate=true;
    }
  }
  let current=null;
  function clear(){
    if(!current)return;
    const {rig,scale,rotation}=current;
    rig.root.scale.copy(scale);rig.root.rotation.copy(rotation);
    for(const m of rig.meshes)m.material.emissive.setScalar(0);
    stage.visible=false;current=null;
  }
  function step(b,rig,elapsed){
    const [id,at,c0,c1,c2]=shows[b.kind];
    if(!current){
      current={kind:b.kind,rig,scale:rig.root.scale.clone(),rotation:rig.root.rotation.clone(),hit:false,resolve:false};
      colors[0].setHex(c0);colors[1].setHex(c1);colors[2].setHex(c2);
      stage.visible=true;mode.value=id;
      debris.prime(b);
      effects.hush();
      if(!prefs.combat)effects.whoomp();
      effects.combat?.bossCue(b.kind,0);
    }
    const root=rig.root,calm=prefs.motion,t=elapsed-at;
    stage.position.set(b.x,0,b.z);
    timing.value=t;strength.value=calm?.23:1;
    if(!current.hit){
      const k=calm?0:smooth(elapsed/at);
      root.scale.copy(current.scale);
      if(id===0){
        const squish=.77*smooth((t+.15)/.15)*k;
        root.scale.y*=1-squish;root.scale.x*=1+squish*.74;
      }else if(id===1){
        const dash=Math.sin(elapsed*17)*.62*k;
        root.position.x+=dash;root.position.z+=dash;
        root.rotation.z=dash*.6;root.scale.x*=1+Math.abs(dash);
      }else if(id===2){
        root.rotation.y+=k*tau*1.45;root.position.y+=k*(1.25+.24*Math.sin(elapsed*11));
      }else if(id===3){
        root.rotation.z=Math.sin(elapsed*14)*.21*k;
        root.scale.y*=1+.4*k;root.scale.x*=1-.38*k;
      }else if(id===4){
        root.scale.y*=1-.78*k;root.scale.x*=1+.83*k;
        root.position.y+=.68*k;
      }
      for(const m of rig.meshes)m.material.emissive.copy(colors[1]).multiplyScalar((calm?.15:.85)*smooth((t+.32)/.32));
      if(t>=0){
        debris.blast(b,id);
        sample(rig,b);
        current.hit=true;root.visible=false;
        effects.combat?.bossCue(b.kind,1);
        if(!calm&&b.finisher&&!b.unbeatable)room.reactions?.finish(b,1,true);
      }
    }
    // The Watch has a shorter clock-out window than a combat defeat.
    if(!current.resolve&&elapsed>=(id===5?2.04:2.39)){
      current.resolve=true;effects.combat?.bossCue(b.kind,2);
    }
    flash.visible=!calm;wave.visible=t<1.1;sparks.visible=current.hit;
    if(calm)for(const m of pools)m.visible=false;
    else props(id,t);
  }
  return {step,clear};
}
