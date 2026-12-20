// Step 13 (Dec 16). The office bosses in 3D. Stage A: the boss system, The Performance Review (45)
// and Your New Boss (48). Stage B: The Holiday Party (52, boss-party.js) and The Reorg (56,
// boss-reorg.js) plug in through BossStyles. Stage C: The Quarterly All-Hands (60, boss-allhands.js) and
// The Gold Watch (1.5 years before retirement, boss-watch.js). Numbers live in OFFICE.bosses (boss-data.js).
// A boss borrows one slot from the Bill pool, so coffee, the loadout weapons, PTO Day (which skips
// it), contact damage and the gift card drop (loot.drop) all treat it like the 2D game does.
// Models: Meshy + Blender by Codex, approved by Rami on Dec 15 (Phone and High GLBs, baked clips).
window.createBosses=function({studio,room,loader,hero,bills,reserve,run,crowd,effects,loot,achieve,params,
  getQuality,view,visible,test,hurt=()=>false}) {
  const T=THREE, B=OFFICE.bosses, {pixels}=OFFICE, S=Math.SQRT1_2, $=s=>document.querySelector(s);
  const off=!!test || params.get('diag')==='1' || params.get('bosses')==='0';
  // Dev switch: ?boss=performanceReview (or any built id) arrives 3 s in; ?boss=all runs them back to back.
  const ask=params.get('boss');
  const forced=ask==='all' ? B.built.slice() : B.built.includes(ask) ? [ask] : null;
  const bar=$('#bossbar'), name=bar && bar.querySelector('b'), fill=bar && bar.querySelector('i');
  const lines=window.BOSS_ATTACKS||{}; // 2D pep talks, crash line and bonk words (src/data/bosses.js)
  let beaten=[], boss=null, downAt=-Infinity, slowUntil=0;
  const router=run.router, arrow=$('#boss-arrow'), point=new T.Vector3();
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
    arrow.style.transform='translate('+tx+'px,'+ty+'px) rotate('+(Math.atan2(y,x)+Math.PI/2)+'rad)';
  }
  function volley(){
    const {b,kind}=boss, p=B.pressure[kind];
    const aim=kind==='performanceReview'?Math.atan2(boss.a.dz,boss.a.dx):Math.atan2(hero.z-b.z,hero.x-b.x);
    for(let i=0;i<p.fan;i++){
      const a=aim+(i-(p.fan-1)/2)*p.spread;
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
    if(kind==='performanceReview'&&review&&!review.failed)return review.load();
    if(kind==='goldWatch'&&timepiece&&!timepiece.failed)return timepiece.load();
    if(kind==='allHands')conference?.preload();
    const q=getQuality(), key=kind+'|'+q;
    if (!loads.has(key)) loads.set(key,loader.loadAsync('models/boss-'+kind+(q==='high'?'-high':'')+'.glb'+(kind==='theReorg'?'?v=441':kind==='allHands'?'?v=442':kind==='newBoss'?'?v=448':''))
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
      if(kind==='theReorg'||kind==='allHands'||kind==='newBoss'){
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
    const box=new T.Box3().setFromObject(root), raw=D.height ? box.max.y : box.max.y-Math.max(0,box.min.y);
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
    const c=document.createElement('canvas'); c.width=64; c.height=128;
    const g=c.getContext('2d');
    g.fillStyle='rgba(196,92,75,.7)'; g.fillRect(0,0,64,128);      // --ms-danger
    g.fillStyle='#f2d7a1';                                          // --ms-paper chevron
    g.beginPath(); g.moveTo(8,40); g.lineTo(32,16); g.lineTo(56,40); g.lineTo(56,58); g.lineTo(32,34); g.lineTo(8,58); g.closePath(); g.fill();
    g.fillRect(0,0,4,128); g.fillRect(60,0,4,128);
    const tex=new T.CanvasTexture(c); tex.wrapS=tex.wrapT=T.RepeatWrapping;
    const geo=new T.PlaneGeometry(1,1); geo.rotateX(-Math.PI/2); geo.translate(0,0,.5); // from the boss forward along +z
    const mesh=new T.Mesh(geo,new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,opacity:.6}));
    mesh.renderOrder=2; mesh.visible=false; mesh.frustumCulled=false;
    room.scene.add(mesh);
    return {mesh,tex};
  })();
  function hideLane() {lane.mesh.visible=false;}
  function showLane(b,a,k) {
    const m=lane.mesh;
    m.visible=true; m.position.set(b.x,.03,b.z);
    m.rotation.y=Math.atan2(a.dx,a.dz); m.scale.set(a.width,1,a.len);
    lane.tex.repeat.set(1,a.len/a.width/2); lane.tex.offset.y-=.02; // chevrons slide away from the boss
    m.material.opacity=.55+.45*k*(.75+.25*Math.abs(Math.sin(performance.now()/70)));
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
      if (k) {load(k);if(!visit||run.seconds>=11.5)preview(k);}
      return k && run.seconds>=Math.max(visit?(studio==='hands'?11.95:13.65):3,downAt+3) ? k : null;
    }
    for (const k of B.built) {
      if (beaten.includes(k)) continue;
      if (run.age>=ageOf(k)-.4) load(k); // fetch the model a few seconds early
      if(run.age>=ageOf(k)-3/OFFICE.secondsPerYear && run.seconds-downAt>=B.breather-3)preview(k);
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
  const bullpen=off?null:bullpenStage({room,hero,loader,getQuality,load,crowd,effects});
  const planning=off?null:planningRoom({room,hero,load,params});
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
    if (!(kind==='newBoss'&&bullpen?.depart(b)) && !(rig.review&&review.depart(b)) && !(kind==="theReorg"&&planning?.depart(b)) && !(kind==='allHands'&&conference?.depart(b)) && !(kind==='goldWatch'&&timepiece?.depart(b)) && !place(b)) {reserve.push(b); return;}
    if(kind==='newBoss')bullpen?.commit();
    if(rig.review)review.commit();
    if(rig.mechanical)timepiece.commit();
    if(kind==='allHands')conference?.commit(rig);
    if(kind==='theReorg')planning?.commit(rig);
    const D=B[kind], years=Math.max(0,run.age-40), radius=D.radius||B.radius;
    Object.assign(b,{kind,bonusPaid:false,isBoss:true,reboot:0,unbeatable:false,attackDamage:undefined,guard:0,conga:false,tint:null,fee:false,ghost:false,typing:false,ringing:false,charge:false,spent:false,
      dying:false,t:0,flash:0,kx:0,kz:0,roll:0,phase:0,stagger:0,lunge:0,hold:0,slowT:0,
      born:run.seconds,radius,size:radius*2*pixels/OFFICE.bill.size,speed:D.speed*(B.pressure[kind]?.pace||1),
      popAt:B.finale});
    b.hp=b.hpMax=Math.max(1,Math.round(D.hp*(B.pressure[kind]?.hp||1)*(1+Math.max(0,hero.level-1)*B.hpPerLevel)*(1+years*B.hpPerYear)));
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
    boss.phase2=!!A.phase2 && b.hp/b.hpMax<=A.phase2.atHpFrac;
    if (a.state==='chase' || a.state==='recover') {
      if (a.state==='recover' && a.t>A.recoverMs/1000) {a.state='chase';a.next=run.seconds+B.cooldown*A.cooldownMs/1000;}
      walk(dt,(boss.phase2&&A.phase2.walkSpeedMult||1)*(a.state==='recover'?.5:1));
      if (a.state==='chase' && run.seconds>=a.next && visible(b)) {
        a.left=A.style==='dashChain' ? (boss.phase2 ? A.phase2.chainCount : A.chainCount) : 1;
        startTelegraph(true);
      }
    } else if (a.state==='telegraph') {
      showLane(b,a,Math.min(1,a.t/a.dur));
      if (a.t>=a.dur) {
        if(A.style==='charge' && !b.offscreen)volley();
        a.state='attack'; a.t=0; a.sx=b.x; a.sz=b.z;
        play(rig,A.style==='charge' ? 'Charge' : 'Dash',.06);
      }
    } else if (a.state==='attack') {
      showLane(b,a,1);
      const spd=(A.style==='charge' ? A.chargeSpeed : A.dashSpeed*B.dashBoost*(boss.phase2?A.phase2.dashSpeedMult:1))*Sc.speed/pixels;
      const step=spd*dt, ox=b.x, oz=b.z;
      room.move(b,.3,a.dx*step,a.dz*step);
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
    const k=due();
    const sync=bullpen?.tick(dt,k==='newBoss',beaten.includes('newBoss')||boss?.kind==='newBoss');
    const ready=planning?.tick(dt,k==='theReorg',beaten.includes('theReorg')||boss?.kind==='theReorg');
    const speech=conference?.tick(dt,k==='allHands',beaten.includes('allHands')||boss?.kind==='allHands');
    const signed=review?.tick(dt,k==='performanceReview',beaten.includes('performanceReview')||boss?.kind==='performanceReview');
    const wake=timepiece?.tick(dt,k==='goldWatch',beaten.includes('goldWatch')||boss?.kind==='goldWatch');
    if(k && (k!=='newBoss'||sync!==false) && (k!=='performanceReview'||signed!==false) && (k!=='goldWatch'||wake!==false) && (k!=='theReorg'||ready!==false) && (k!=='allHands'||speech!==false))spawn(k);
    if (!boss) return;
    const {b,rig}=boss;
    if (b.dying) {
      if (!boss.downDone) { // the defeat beat: a short slow-mo, the crumple, then the gift card
        boss.downDone=true; lane.mesh.visible=false;
        slowUntil=performance.now()+B.slowMo.seconds*1000;
        papers.length=0;
        play(rig,'Defeat',.1,B.finale);
        effects.whoomp();
        achieve('bossKill',{kind:boss.kind});
        router.alarm({badge:'BOSS DOWN',text:B.pressure[boss.kind]?.shout||'TIME IS UP!'},run.seconds,true);
        effects.bossBurst(b.x,b.z);
        if (boss.style && boss.style.down) boss.style.down();
      }
    } else {
      if (b.flash>boss.flash && run.seconds-boss.hurtAt>2 && boss.a.state==='chase' && !b.unbeatable) {boss.hurtAt=run.seconds;play(rig,'Hurt',.08);}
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
      if(b.t>1.25&&!boss.burst){boss.burst=true;effects.bossBurst(b.x,b.z);}
    }
    const frac=boss.style && boss.style.bar!=null ? boss.style.bar : b.hp/b.hpMax; // the Watch shows time left, not health
    fill.style.transform='scaleX('+Math.max(0,Math.min(1,frac)).toFixed(3)+')';
    bar.classList.toggle('low',boss.phase2);
  }
  // Retirement with the Watch still ticking: the hands stop at 5:00 and you clock out. play.js holds the
  // results screen while this returns true (about 2.4 s), so the moment gets its beat.
  function clockOut(dt) {
    if (!boss || !boss.style || !boss.style.clockOut) return false;
    return boss.style.clockOut(dt);
  }
  // Called by play.js when the boss's slot is recycled (its defeat finished).
  function finish(b) {
    if (!boss || boss.b!==b) return;
    beaten.push(boss.kind);
    if (boss.D.attack.drop) loot.spawn(boss.D.attack.drop,b.x+.7,b.z-.7);
    effects.bossBurst(b.x,b.z,true);
    clear();
    downAt=run.seconds;
  }
  function clear() {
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
    bar.hidden=true; bar.classList.remove('low');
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
    bullpen?.reset();review?.reset();planning?.reset();conference?.reset();timepiece?.reset();featured="";
    if (boss) clear();
    if (!saved) beaten=Object.keys(B.ages).filter(k=>k!=='goldWatch' && B.ages[k]<run.start); // the Watch waits for your retirement
    downAt=-Infinity; slowUntil=0;
  }
  function reset() {
    bullpen?.reset();review?.reset();planning?.reset();conference?.reset();timepiece?.reset();
    if (boss) clear(); else b_reset();
    beaten=[]; downAt=-Infinity; slowUntil=0;
  }
  // What a boss style (boss-party.js, boss-reorg.js) gets to work with.
  const ctx={T,B,room,loader,hero,bills,reserve,run,crowd,effects,loot,router,lines,pixels,params,achieve,
    blockers,blocked,baseFree,view,visible,scaling,play,walk,turn,showLane,hideLane,hurt,prop,conference,timepiece,ageOf,late,
    get boss(){return boss;}};
  run.attachBosses({save,restore,reset});
  return {tick,finish,begin,reset,clockOut,ageOf,bullpen,review,planning,conference,timepiece,
    scale:()=>performance.now()<slowUntil ? B.slowMo.scale : 1,
    get active(){return boss ? boss.kind : null;},
    get beaten(){return beaten.slice();},
    get boss(){return boss ? boss.b : null;},
    get state(){return boss ? boss.a.state : null;},
    get style(){return boss ? boss.style : null;}, get blockers(){return blockers.length;}};
};
