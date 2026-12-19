// Step 13 Stage C (Dec 16). The Quarterly All-Hands (60), from src/all-hands.js. Numbers: OFFICE.bosses.allHands.
// He walks to about 200 px from you, plants behind his lectern and clicks to the next slide. The screen behind
// him shows what's coming; the dashed shape on the floor is the rule (never the same slide twice in a row):
//   Bar Chart: 4 tall bars light up left to right. Step into a gap.
//   Pie Chart: 4 slices around him go live (5 in phase 2). Stand in an empty slice or step outside.
//   Line Graph: a thick line draws itself across the floor near you. Step off it.
// Phase 2 (half health): every third slide is a Q&A. Two spotlights follow you for 5 s; stand in one for
// 0.8 s and you get called on. Keep moving and they never catch you.
// The 2D game works in screen pixels (x right, y down). Here the same numbers live on the floor in a frame
// that lines up with the screen: u runs right, v runs down the screen. Floor art is flat, no outline, no shadow.
(window.BossStyles=window.BossStyles||{}).deck=function(ctx) {
  const {T,room,hero,run,effects,router,pixels,play,walk,scaling,visible,hurt,prop,view,achieve}=ctx;
  const boss=ctx.boss, {b,D,rig,a}=boss, A=D.attack, P2=A.phase2, Q=P2.qa, S=Math.SQRT1_2, B=ctx.B;
  const SLIDES=['barChart','pieChart','lineGraph'];
  const CLIP={barChart:'Bar chart',pieChart:'Pie chart',lineGraph:'Line graph',qa:'Q and A'};
  const el=OFFICE.view.elevation*Math.PI/180, hr=OFFICE.body.heroRadius*pixels*.6;
  const C={paper:'#fff0cf',ink:'#171c35',live:'#c45c4b',pie:0xbfa8cf,teal:'#3e7775',orange:'#ef9347',screen:'#f2d7a1'};
  const toU=(x,z)=>(x+z)*S, toV=(x,z)=>(z-x)*S;                      // world metres -> screen-aligned floor metres
  const toX=(u,v)=>(u-v)*S, toZ=(u,v)=>(u+v)*S;
  const ROT=-Math.PI/4;                                               // floor art built along u turns by this
  const name=D.name.toUpperCase();
  let n=0, last=null, seen={}, p2Said=false, plan=null, slide=null, liveAt=0, until=0;

  // ---------------------------------------------------------------- floor art
  function canvas(w,h,draw) {
    const c=document.createElement('canvas'); c.width=w; c.height=h; draw(c.getContext('2d'),w,h);
    const t=new T.CanvasTexture(c); t.anisotropy=4; return t;
  }
  function decal(geo,map,count=0,color) {
    const mat=new T.MeshBasicMaterial({map,color:color||0xffffff,transparent:true,depthWrite:false,side:T.DoubleSide});
    const m=count ? new T.InstancedMesh(geo,mat,count) : new T.Mesh(geo,mat);
    if (count) {m.count=0; m.instanceMatrix.setUsage(T.DynamicDrawUsage);}
    m.renderOrder=2; m.visible=false; m.frustumCulled=false; room.scene.add(m);
    return m;
  }
  const plane=()=>{const g=new T.PlaneGeometry(1,1); g.rotateX(-Math.PI/2); return g;};
  // a rectangle along +u from its start (lines) and one centred on its middle (bars)
  const startGeo=plane().translate(.5,0,0), midGeo=plane();
  const dashTex=canvas(128,128,(g,w)=>{ // the dashed outline of a coming bar: paper squares on an ink edge
    g.fillStyle='rgba(255,240,207,.06)'; g.fillRect(0,0,w,w);
    g.strokeStyle=C.ink; g.lineWidth=8; g.strokeRect(4,4,w-8,w-8);
    g.fillStyle=C.paper; for (let d=8;d<w-8;d+=20) for (const [x,y] of [[d,6],[d,w-6],[6,d],[w-6,d]]) g.fillRect(x-4,y-4,8,8);
  });
  const liveTex=canvas(64,64,(g,w)=>{g.fillStyle=C.live; g.fillRect(0,0,w,w); g.strokeStyle=C.ink; g.lineWidth=6; g.strokeRect(3,3,w-6,w-6);});
  const dotTex=canvas(64,32,(g)=>{g.fillStyle=C.ink; g.fillRect(16,6,22,20); g.fillStyle=C.paper; g.fillRect(20,10,14,12);});
  dotTex.wrapS=T.RepeatWrapping;
  const strokeTex=canvas(64,32,(g,w,h)=>{g.fillStyle=C.ink; g.fillRect(0,0,w,h); g.fillStyle=C.live; g.fillRect(0,4,w,h-8);});
  const bars=decal(midGeo,dashTex,6), barsLive=decal(midGeo,liveTex,6);
  const lineDash=decal(startGeo,dotTex), lineLive=decal(startGeo,strokeTex);
  const wedgeGeo=new T.CircleGeometry(1,8,0,Math.PI*2/A.pieChart.slices); wedgeGeo.rotateX(Math.PI/2);
  const wedges=decal(wedgeGeo,null,6,A.pieChart.pie||C.pie);
  wedges.material.map=canvas(32,32,(g,w)=>{g.fillStyle='#fff'; g.fillRect(0,0,w,w);});
  const ringGeo=new T.RingGeometry(.96,1,64); ringGeo.rotateX(-Math.PI/2);
  const pieRing=decal(ringGeo,null,0,0x171c35);
  const spotTex=canvas(128,128,(g,w)=>{
    g.fillStyle='rgba(255,240,207,.55)'; g.beginPath(); g.arc(w/2,w/2,w*.46,0,Math.PI*2); g.fill();
    g.lineWidth=w*.06; g.strokeStyle=C.ink; g.stroke();
    g.lineWidth=w*.035; g.strokeStyle=C.orange; g.beginPath(); g.arc(w/2,w/2,w*.4,0,Math.PI*2); g.stroke();
  });
  // Keep the soft pool on the floor. Only the rim and time remaining cross furniture.
  const rim=canvas(128,128,(g,w)=>{
    g.beginPath();g.arc(w/2,w/2,w*.46,0,Math.PI*2);
    g.strokeStyle=C.ink;g.lineWidth=w*.08;g.stroke();
    g.strokeStyle=C.paper;g.lineWidth=w*.044;g.stroke();
  });
  const spots=[0,1].map(()=>({mesh:decal(plane(),spotTex),edge:decal(plane(),rim),fill:decal(new T.RingGeometry(.38,.48,64,1,Math.PI/2,Math.PI*2).rotateX(-Math.PI/2),null,0,C.live),u:0,v:0,dwell:0,dimUntil:0}));
  for(const {edge,fill} of spots){
    edge.material.depthTest=fill.material.depthTest=false;
    edge.renderOrder=5;fill.renderOrder=6;
  }
  const all=[bars,barsLive,lineDash,lineLive,wedges,pieRing,...spots.flatMap(s=>[s.mesh,s.edge,s.fill])];
  const M=new T.Matrix4(), Qt=new T.Quaternion(), V=new T.Vector3(), SC=new T.Vector3(), UP=new T.Vector3(0,1,0);
  function put(im,i,u,v,ang,sx,sz) { // one instance on the floor at (u,v), turned ang (2D radians, u toward v)
    V.set(b0.x+toX(u,v)/pixels,.03,b0.z+toZ(u,v)/pixels); Qt.setFromAxisAngle(UP,ROT-ang); SC.set(sx,1,sz);
    im.setMatrixAt(i,M.compose(V,Qt,SC));
  }
  const b0={x:0,z:0}; // the floor frame's origin for this slide (world metres)

  // ---------------------------------------------------------------- the stage: his screen and lectern
  // The screen stands behind him (away from the camera) and shows the next slide; the lectern stands toward you.
  const stage={screen:null,lectern:null,icon:null};
  const icons={};
  for (const k of ['blank',...SLIDES,'qa']) icons[k]=canvas(256,160,(g,w,h)=>{
    g.fillStyle=C.screen; g.fillRect(0,0,w,h); g.strokeStyle=C.ink; g.lineWidth=10; g.strokeRect(5,5,w-10,h-10);
    g.fillStyle=C.teal;
    if (k==='barChart') [36,68,52,96].forEach((bh,i)=>g.fillRect(40+i*48,h-26-bh,28,bh));
    else if (k==='pieChart') {g.fillStyle=C.orange; g.beginPath(); g.moveTo(w/2,h/2); g.arc(w/2,h/2,52,0,Math.PI*1.3); g.fill();
      g.fillStyle=C.teal; g.beginPath(); g.moveTo(w/2,h/2); g.arc(w/2,h/2,52,Math.PI*1.3,Math.PI*2); g.fill();}
    else if (k==='lineGraph') {g.strokeStyle=C.live; g.lineWidth=12; g.beginPath(); g.moveTo(34,h-30); g.lineTo(150,h-70); g.lineTo(206,36); g.stroke();
      g.fillStyle=C.live; g.beginPath(); g.moveTo(226,22); g.lineTo(190,30); g.lineTo(216,56); g.fill();}
    else if (k==='qa') {g.fillStyle=C.ink; g.font='bold 116px Atkinson Hyperlegible, sans-serif'; g.textAlign='center'; g.fillText('?',w*.73,h/2+40);}
  });
  const scale=rig.root.scale.x;
  const furniture=ctx.conference?.combat(scale);
  const props=furniture?Promise.resolve(furniture):Promise.all([prop('allHands-screen',scale),prop('allHands-lectern',scale)]);
  props.then(([screen,lectern])=>{
    if (ended) return;
    stage.screen=screen; stage.lectern=lectern;
    if (screen && !screen.userData.icon) {
      const g=new T.PlaneGeometry(furniture?1.48:1.9,furniture ? .98 : 1.12), m=new T.Mesh(g,new T.MeshBasicMaterial({map:icons.blank}));
      m.position.set(0,furniture?1.47:1.62,.075); screen.add(m); screen.userData.icon=m;
    }
    if (screen) {stage.icon=screen.userData.icon; stage.icon.material.map=icons[slide]||icons.blank; screen.visible=true;}
  });
  const look=new T.Vector3();
  function placeStage(planted) {
    const {screen,lectern}=stage;
    room.camera.getWorldDirection(look);
    const lx=look.x, lz=look.z, ll=Math.hypot(lx,lz)||1;
    if (screen) {
      screen.visible=!b.dying || run.seconds-downT<1.2;
      screen.position.set(b.x+lx/ll*A.props.behindM,0,b.z+lz/ll*A.props.behindM);
      screen.rotation.y=Math.atan2(-lx,-lz); // faces the camera
    }
    if (lectern) {
      lectern.visible=planted && !b.dying;
      lectern.position.set(b.x+Math.sin(b.face)*A.props.lecternM,0,b.z+Math.cos(b.face)*A.props.lecternM);
      if(furniture)lectern.position.set(b.x,0,b.z);
      lectern.rotation.y=b.face+(furniture?0:Math.PI);
    }
  }
  function showIcon(k) {if (stage.icon) stage.icon.material.map=icons[k];}

  // ---------------------------------------------------------------- planning a slide (2D numbers, floor pixels)
  function heroUV() {return {u:toU(hero.x-b0.x,hero.z-b0.z)*pixels,v:toV(hero.x-b0.x,hero.z-b0.z)*pixels};}
  function planBars(K) {
    b0.x=hero.x; b0.z=hero.z; // the bars line up across the floor around you
    const step=K.barW+K.gapPx, k=Math.floor(Math.random()*K.bars);
    return {bars:Array.from({length:K.bars},(_,i)=>({u:(i-k)*step,v:0,w:K.barW,h:K.barH,hit:false}))};
  }
  function planPie(K,armed) {
    b0.x=b.x; b0.z=b.z;
    const n=K.slices, picks=[], order=[...Array(n).keys()].sort(()=>Math.random()-.5);
    for (const i of order) {
      if (picks.length>=armed) break;
      if (!picks.some(j=>Math.abs(j-i)<=1 || Math.abs(j-i)>=n-1)) picks.push(i);
    }
    return {r:K.radius,n,picks,a0:Math.random()*Math.PI*2,hit:false};
  }
  function planLine(K) {
    b0.x=hero.x; b0.z=hero.z;
    const ou=(Math.random()*2-1)*K.nearPlayerPx, ov=(Math.random()*2-1)*K.nearPlayerPx, ang=-Math.PI/4; // bottom-left to top-right
    const w=2*room.camera.right*pixels, h=2*room.camera.top/Math.sin(el)*pixels, L=Math.hypot(w,h);
    return {u0:ou-Math.cos(ang)*L,v0:ov-Math.sin(ang)*L,ang,len:2*L,drawn:0,hit:false,doneAt:0};
  }
  function planQA() {
    b0.x=hero.x; b0.z=hero.z;
    for (const [i,s] of spots.entries()) Object.assign(s,{u:(i?1:-1)*Q.startPx,v:0,dwell:0,dimUntil:0});
    return {};
  }
  const inSlice=(P,u,v)=>{
    if (Math.hypot(u,v)>P.r) return -1;
    const s=Math.PI*2/P.n; let ang=Math.atan2(v,u)-P.a0;
    ang=((ang%(Math.PI*2))+Math.PI*2)%(Math.PI*2);
    return Math.floor(ang/s);
  };
  const toSeg=(pu,pv,u0,v0,u1,v1)=>{
    const vx=u1-u0, vy=v1-v0, L2=vx*vx+vy*vy||1, t=Math.max(0,Math.min(1,((pu-u0)*vx+(pv-v0)*vy)/L2));
    return Math.hypot(pu-(u0+vx*t),pv-(v0+vy*t));
  };

  // ---------------------------------------------------------------- the fight
  function hide() {for (const m of all) m.visible=false;}
  function next(now) {
    const p2=boss.phase2;
    n++;
    const choices=SLIDES.filter(s=>s!==last);
    slide=n===1 ? 'barChart' : p2 && n%P2.qaEvery===0 ? 'qa' : choices[Math.floor(Math.random()*choices.length)];
    last=slide;
    const K=A[slide]||{}, Sc=scaling();
    if (slide==='barChart') plan=planBars(K);
    else if (slide==='pieChart') plan=planPie(K,p2 ? P2.pieArmed : K.armed);
    else if (slide==='lineGraph') plan=planLine(K);
    else plan=planQA();
    const dur=slide==='qa' ? Q.durMs/1000 : Sc.tele(K.telegraphMs,K.floor==='area' ? B.minTelegraphMsArea : B.minTelegraphMs);
    a.state=slide==='qa' ? 'qa' : 'telegraph'; a.t=0; a.dur=dur; until=now+dur;
    b.face=Math.atan2(hero.x-b.x,hero.z-b.z);
    play(rig,CLIP[slide],.12,Math.min(dur,slide==='qa' ? 2 : dur));
    showIcon(slide);
    if (!seen[slide]) {seen[slide]=true; router.alarm({badge:slide==='qa' ? 'Q&A' : K.title,text:slide==='qa' ? 'Keep moving.' : A.bannerSub},now,true);}
    effects.whoomp && effects.whoomp();
  }
  function endSlide(now) {
    hide(); plan=null; slide=null; showIcon('blank');
    a.state='walk'; a.t=0; a.next=now+B.cooldown*(boss.phase2 ? P2.cooldownMs : A.cooldownMs)/1000;
    play(rig,'Idle',.25);
  }
  const hit=(dmg,area)=>hurt('allHands',dmg,b0,slide,{pixels,...area});

  function think(dt) {
    const now=run.seconds;
    a.t=(a.t||0)+dt;
    boss.phase2=b.hp/b.hpMax<=P2.atHpFrac;
    if (boss.phase2 && !p2Said) {p2Said=true; router.alarm({badge:'ANY QUESTIONS?',text:'Keep moving. Spotlights call on whoever stands still.'},now,true);}
    if (a.state==='chase') a.state='walk';
    if (a.state==='walk') {
      const d=Math.hypot(hero.x-b.x,hero.z-b.z)*pixels;
      if (now>=a.next && visible(b)) {next(now); return;}
      if (d>A.standPx*.8) walk(dt); // close enough: wait at the lectern
      else {b.face=ctx.turn(b.face,Math.atan2(hero.x-b.x,hero.z-b.z),dt*4); play(rig,'Idle');}
      return;
    }
    const K=A[slide]||{}, Sc=scaling();
    if (a.state==='telegraph' && now>=until) {a.state='live'; liveAt=now; effects.whoomp && effects.whoomp();}
    const live=a.state==='live', t=live ? (now-liveAt)*1000 : 0, k=Math.min(1,a.t/a.dur);
    const p=heroUV(), ta=.35+.55*k;
    if (slide==='barChart') {
      let done=true, nd=0, nl=0;
      plan.bars.forEach((r,i)=>{
        const on=live && t>=i*K.staggerMs && t<i*K.staggerMs+K.liveMs;
        if (!live || t<i*K.staggerMs+K.liveMs) done=false;
        if (on) {
          put(barsLive,nl++,r.u,r.v,0,r.w/pixels,r.h/pixels);
          if (!r.hit && Math.abs(p.u-r.u)<=r.w/2+hr && Math.abs(p.v-r.v)<=r.h/2+hr) {r.hit=true; hit(K.damage,{u:r.u,v:r.v,w:r.w,h:r.h,hr});}
        } else if (!live || t<i*K.staggerMs) put(bars,nd++,r.u,r.v,0,r.w/pixels,r.h/pixels);
      });
      bars.count=nd; barsLive.count=nl;
      bars.visible=nd>0; barsLive.visible=nl>0;
      bars.material.opacity=live ? .9 : ta;
      bars.instanceMatrix.needsUpdate=barsLive.instanceMatrix.needsUpdate=true;
      if (live && done) endSlide(now);
    } else if (slide==='pieChart') {
      const P=plan;
      P.picks.forEach((i,j)=>put(wedges,j,0,0,P.a0+i*Math.PI*2/P.n,P.r/pixels,P.r/pixels));
      wedges.count=P.picks.length; wedges.visible=true; wedges.instanceMatrix.needsUpdate=true;
      wedges.material.color.set(live ? 0xc45c4b : C.pie); wedges.material.opacity=live ? .7 : .25+.45*k;
      pieRing.visible=true; pieRing.position.set(b0.x,.031,b0.z); pieRing.scale.setScalar(P.r/pixels); pieRing.material.opacity=.5*ta;
      if (live) {
        const pp=heroUV();
        if (!P.hit && P.picks.includes(inSlice(P,pp.u,pp.v))) {P.hit=true; hit(K.damage,{r:P.r,picks:P.picks,n:P.n,a0:P.a0});}
        if (t>=K.liveMs) endSlide(now);
      }
    } else if (slide==='lineGraph') {
      const L=plan, hw=K.halfW;
      lineDash.visible=true;
      lineDash.position.set(b0.x+toX(L.u0,L.v0)/pixels,.029,b0.z+toZ(L.u0,L.v0)/pixels);
      lineDash.rotation.y=ROT-L.ang; lineDash.scale.set(L.len/pixels,1,22/pixels);
      lineDash.material.map.repeat.set(L.len/26,1); lineDash.material.opacity=live ? .4 : ta;
      if (live) {
        L.drawn=Math.min(L.len,t/1000*K.drawSpeed*Sc.speed);
        const eu=L.u0+Math.cos(L.ang)*L.drawn, ev=L.v0+Math.sin(L.ang)*L.drawn;
        lineLive.visible=L.drawn>1;
        lineLive.position.copy(lineDash.position); lineLive.position.y=.032;
        lineLive.rotation.y=lineDash.rotation.y; lineLive.scale.set(Math.max(.01,L.drawn/pixels),1,hw*2/pixels);
        if (!L.hit && toSeg(p.u,p.v,L.u0,L.v0,eu,ev)<=hw+hr) {L.hit=true; hit(K.damage,{u:L.u0,v:L.v0,eu,ev,hw,hr});}
        if (L.drawn>=L.len) {if (!L.doneAt) L.doneAt=now; if (now-L.doneAt>=K.liveMs/1000) endSlide(now);}
      }
    } else if (slide==='qa') {
      for (const s of spots) {
        const du=p.u-s.u, dv=p.v-s.v, d=Math.hypot(du,dv)||1, step=Math.min(d,Q.speed*dt);
        s.u+=du/d*step; s.v+=dv/d*step;
        const dim=now<s.dimUntil, inside=!dim && Math.hypot(p.u-s.u,p.v-s.v)<=Q.radius;
        s.dwell=inside ? s.dwell+dt*1000 : 0;
        const x=b0.x+toX(s.u,s.v)/pixels, z=b0.z+toZ(s.u,s.v)/pixels, size=Q.radius*2/pixels;
        s.mesh.visible=true; s.mesh.position.set(x,.03,z); s.mesh.scale.set(size,1,size); s.mesh.material.opacity=dim ? .25 : 1;
        const f=Math.min(1,s.dwell/Q.dwellMs);
        s.edge.visible=true;s.edge.position.copy(s.mesh.position);s.edge.scale.copy(s.mesh.scale);
        s.edge.material.opacity=dim ? .24 : .94;
        s.fill.visible=f>0;s.fill.position.copy(s.mesh.position);s.fill.scale.copy(s.mesh.scale);
        s.fill.geometry.setDrawRange(0,6*Math.ceil(64*f));
        if (s.dwell>=Q.dwellMs) {
          s.dwell=0; s.dimUntil=now+Q.dimMs/1000; hit(Q.damage,{u:s.u,v:s.v,r:Q.radius});
          router.alarm({badge:'CALLED ON',text:Q.line},now,true);
        }
      }
      if (now>=until) endSlide(now);
    }
  }
  let downT=0, ended=false;
  function tick() {placeStage(a.state!=='walk' && !!slide || (a.state==='walk' && Math.hypot(hero.x-b.x,hero.z-b.z)*pixels<=A.standPx*.8));}
  function down() {hide(); showIcon('blank'); downT=run.seconds;}
  function end() {
    document.body.classList.remove('conference-fight');
    ctx.conference?.release();ended=true; hide();
    for (const m of [stage.screen,stage.lectern]) if (m) m.visible=false;
    for (const m of all) {room.scene.remove(m); m.material.dispose();}
    for (const g of [startGeo,midGeo,wedgeGeo,ringGeo]) g.dispose();
    for (const s of spots) {s.mesh.geometry.dispose();s.edge.geometry.dispose(); s.fill.geometry.dispose();}
    for (const t of [dashTex,liveTex,dotTex,strokeTex,spotTex,rim,wedges.material.map]) t.dispose();
    if (stage.icon) stage.icon.material.map=icons.blank;
    for (const k of Object.keys(icons)) if (k!=='blank') icons[k].dispose();
  }
  document.body.classList.add('conference-fight');
  a.state='walk';
  return {think,tick,down,end,get slide(){return slide;},get plan(){return plan;}};
};
