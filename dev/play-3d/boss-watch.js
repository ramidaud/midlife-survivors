// Step 13 Stage C (Dec 16). The Gold Watch, from src/gold-watch.js. Numbers: OFFICE.bosses.goldWatch.
// The last fight before retirement, and it can't be beaten (like the Reaper in Vampire Survivors).
//   - It floats toward you and holds about 200 px away. Its hands do the damage, one attack at a time:
//     a warning on the floor, the attack, then a pause.
//   - Minute Hand / Hour Hand: a hand sweeps around the watch. Only its LEADING EDGE hurts, so you can run
//     with it, duck inside, or cross behind it once it has passed.
//   - Alarm: rings expand from the watch with a safe gap at 12 o'clock (the top of the screen).
//   - Stripped Gears: brass gears pop out and bounce around the screen.
//   - Your hits wind it back: a shove away from you and slower hands for a moment.
//   - Phases follow the clock: Ticking, then Overtime (adds Hour Hand + Alarm), then The Last Minute (faster).
//   - Reach retirement and the hands stop at 5:00 on their own: you clock out (play.js waits for the beat).
// Floor art is flat, with no outline and no shadow. Like boss-allhands.js, the 2D pixel numbers live on the
// floor in a frame lined up with the screen: u runs right, v runs down the screen.
(window.BossStyles=window.BossStyles||{}).watch=function(ctx) {
  const {T,room,hero,run,effects,router,pixels,play,walk,scaling,visible,hurt,view,achieve,ageOf,late}=ctx;
  const boss=ctx.boss, {b,D,rig,a}=boss, A=D.attack, B=ctx.B, S=Math.SQRT1_2;
  const el=OFFICE.view.elevation*Math.PI/180, UP=-Math.PI/2, ROT=-Math.PI/4, TAU=Math.PI*2;
  const toU=(x,z)=>(x+z)*S, toV=(x,z)=>(z-x)*S, toX=(u,v)=>(u-v)*S, toZ=(u,v)=>(u+v)*S;
  const wrap=x=>x-TAU*Math.floor((x+Math.PI)/TAU);
  const C={paper:'#fff0cf',ink:'#171c35',gold:'#d9a441',cream:'#f2d7a1',orange:'#ef9347'};
  const arrival=ageOf('goldWatch');
  let phase=1, taught={}, slowUntil=0, pushU=0, pushV=0, hits=0, windAt=-9, ended=false;
  let clock=null; // the clock-out beat
  b.unbeatable=true; b.hp=b.hpMax=1e6;

  // ---------------------------------------------------------------- floor art
  function canvas(w,h,draw) {
    const c=document.createElement('canvas'); c.width=w; c.height=h; draw(c.getContext('2d'),w,h);
    const t=new T.CanvasTexture(c); t.anisotropy=4; return t;
  }
  function decal(geo,map,color,count=0) {
    const mat=new T.MeshBasicMaterial({map,color:color||0xffffff,transparent:true,depthWrite:false,side:T.DoubleSide});
    const m=count ? new T.InstancedMesh(geo,mat,count) : new T.Mesh(geo,mat);
    if (count) {m.count=0; m.instanceMatrix.setUsage(T.DynamicDrawUsage);}
    m.renderOrder=2; m.visible=false; m.frustumCulled=false; room.scene.add(m);
    return m;
  }
  const plane=()=>{const g=new T.PlaneGeometry(1,1); g.rotateX(-Math.PI/2); return g;};
  const handGeo=plane().translate(.5,0,0);
  const handTex=canvas(256,32,(g,w,h)=>{ // a long gold hand with an ink edge and a darker leading tip
    g.fillStyle=C.ink; g.beginPath(); g.moveTo(0,4); g.lineTo(w-34,2); g.lineTo(w,h/2); g.lineTo(w-34,h-2); g.lineTo(0,h-4); g.fill();
    g.fillStyle=C.gold; g.beginPath(); g.moveTo(4,9); g.lineTo(w-36,8); g.lineTo(w-8,h/2); g.lineTo(w-36,h-8); g.lineTo(4,h-9); g.fill();
    g.fillStyle=C.cream; g.fillRect(8,h/2-2,w-60,4);
  });
  const hand=decal(handGeo,handTex);
  const dialTex=canvas(256,256,(g,w)=>{ // the clock face: twelve ticks around the sweep
    g.strokeStyle=C.cream; g.lineWidth=6;
    for (let i=0;i<12;i++) {
      const an=UP+i*Math.PI/6, r0=w/2-14, r1=w/2-2;
      g.beginPath(); g.moveTo(w/2+Math.cos(an)*r0,w/2+Math.sin(an)*r0); g.lineTo(w/2+Math.cos(an)*r1,w/2+Math.sin(an)*r1); g.stroke();
    }
    g.lineWidth=2; g.strokeStyle='rgba(242,215,161,.5)'; g.beginPath(); g.arc(w/2,w/2,w/2-8,0,TAU); g.stroke();
  });
  const dial=decal(plane(),dialTex);
  const dotTex=canvas(64,64,(g,w)=>{g.fillStyle=C.orange; g.beginPath(); g.arc(w/2,w/2,w*.4,0,TAU); g.fill(); g.lineWidth=5; g.strokeStyle=C.ink; g.stroke();});
  const arrow=decal(plane(),dotTex);
  const pulseGeo=new T.RingGeometry(.9,1,48); pulseGeo.rotateX(-Math.PI/2);
  const pulse=decal(pulseGeo,null,0xd9a441);
  // Alarm rings: one strip each, rewritten in place (no new geometry while the rings grow).
  const SEG=56;
  function strip() {
    const pos=new Float32Array((SEG+1)*2*3), idx=[];
    for (let i=0;i<SEG;i++) idx.push(i*2,i*2+1,i*2+2, i*2+1,i*2+3,i*2+2);
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage)); geo.setIndex(idx);
    const m=new T.Mesh(geo,new T.MeshBasicMaterial({color:0xd9a441,transparent:true,depthWrite:false,side:T.DoubleSide}));
    m.renderOrder=2; m.visible=false; m.frustumCulled=false; room.scene.add(m);
    return m;
  }
  const rings=[strip(),strip(),strip()];
  function setRing(m,cx,cz,rPx,halfPx,gapDeg,opacity) { // a ring around (cx,cz) with its gap at 12 o'clock
    const g=gapDeg*Math.PI/360, a0=UP+g, a1=UP-g+TAU, pos=m.geometry.attributes.position.array;
    for (let i=0;i<=SEG;i++) {
      const t=a0+(a1-a0)*i/SEG, cu=Math.cos(t), sv=Math.sin(t);
      for (let s=0;s<2;s++) {
        const r=(rPx+(s ? halfPx : -halfPx))/pixels, u=cu*r, v=sv*r, o=(i*2+s)*3;
        pos[o]=cx+toX(u,v); pos[o+1]=.03; pos[o+2]=cz+toZ(u,v);
      }
    }
    m.geometry.attributes.position.needsUpdate=true;
    m.material.opacity=opacity; m.visible=true;
  }
  const gearTex=canvas(64,64,(g,w)=>{ // a brass gear seen from above
    g.translate(w/2,w/2);
    g.fillStyle=C.ink; for (let i=0;i<8;i++) {g.rotate(Math.PI/4); g.fillRect(-6,-30,12,12);}
    g.beginPath(); g.arc(0,0,24,0,TAU); g.fill();
    g.fillStyle=C.gold; for (let i=0;i<8;i++) {g.rotate(Math.PI/4); g.fillRect(-4,-28,8,10);}
    g.beginPath(); g.arc(0,0,21,0,TAU); g.fill();
    g.fillStyle=C.ink; g.beginPath(); g.arc(0,0,7,0,TAU); g.fill();
  });
  const MAXG=Math.max(A.gears.gearCount,A.phase3.gearCount);
  const gearMesh=decal(plane(),gearTex,0xffffff,MAXG);
  const gears=[];
  const all=[hand,dial,arrow,pulse,...rings,gearMesh];
  function hide() {for (const m of all) if (m!==gearMesh) m.visible=false;}
  const M4=new T.Matrix4(), Qt=new T.Quaternion(), V=new T.Vector3(), SC=new T.Vector3(), YUP=new T.Vector3(0,1,0);

  // ---------------------------------------------------------------- the clock
  function phaseNow() {
    const P=A.phases, L=late() ? A.latePhaseAfterYears : {}, t=run.age-arrival;
    if (t>=(L.lastMinute||P.lastMinute.afterYears)) return 3;
    if (t>=(L.overtime||P.overtime.afterYears)) return 2;
    return 1;
  }
  const mods=()=>phase===3 ? A.phase3 : phase===2 ? A.phase2 : {};
  function pick() {
    const opts=[['minuteHand',phase===1 ? A.minuteHand.weightPhase1 : A.minuteHand.weightPhase2],
      ['gears',phase===1 ? A.gears.weightPhase1 : A.gears.weightPhase2]];
    if (phase>=2) opts.push(['hourHand',A.hourHand.weightPhase2],['alarm',A.alarm.weightPhase2]);
    let r=Math.random()*opts.reduce((s,[,w])=>s+(w||0),0);
    for (const [k,w] of opts) if ((r-=(w||0))<=0) return k;
    return 'minuteHand';
  }
  const heroPx=()=>({u:toU(hero.x-b.x,hero.z-b.z)*pixels,v:toV(hero.x-b.x,hero.z-b.z)*pixels});
  const hit=(dmg,reason,area,src=b)=>{const before=hero.mercy; hurt('goldWatch',dmg,src,reason,area); if (before<=0 && hero.mercy>0) hits++;}; // for Keep The Receipt
  function teach(key) {
    if (taught[key]) return; taught[key]=true;
    const t=A.banners[key]; if (t) router.alarm({badge:t[0],text:t[1]},run.seconds,true);
  }

  // Your hits wind it back: a shove away from you (bigger hits shove more, up to a cap) and slower hands.
  b.wind=(amount)=>{
    if (clock) return;
    const W=A.wind, p=heroPx(), d=Math.hypot(p.u,p.v)||1;
    const add=Math.min(W.maxPushPerHit,W.pushPerDamage*amount);
    pushU-=p.u/d*add; pushV-=p.v/d*add;
    const sp=Math.hypot(pushU,pushV); if (sp>W.maxPushSpeed) {pushU*=W.maxPushSpeed/sp; pushV*=W.maxPushSpeed/sp;}
    slowUntil=run.seconds+W.handSlowMs/1000;
    if (a.state==='float' && run.seconds-windAt>1.2) {windAt=run.seconds; play(rig,'Wind push',.08);}
  };
  function drift(dt) {
    if (!pushU && !pushV) return;
    room.move(b,.4,toX(pushU,pushV)*dt/pixels,toZ(pushU,pushV)*dt/pixels);
    const k=Math.pow(.88,dt*60); pushU*=k; pushV*=k;
    if (Math.abs(pushU)+Math.abs(pushV)<4) pushU=pushV=0;
  }

  function begin(now) {
    const Sc=scaling(), kind=pick(), K=A[kind];
    a.kind=kind; a.state='telegraph'; a.t=0;
    a.dur=Sc.tele(K.telegraphMs,kind==='alarm' ? B.minTelegraphMsWatch : B.minTelegraphMs);
    if (kind==='minuteHand' || kind==='hourHand') {
      const p=heroPx(), toP=Math.atan2(p.v,p.u);
      a.dir=Math.random()<.5 ? 1 : -1;
      // start well away from you, coming around toward you (the hour hand starts on the far side)
      a.ang=wrap(toP-a.dir*(kind==='hourHand' ? 150 : 110)*Math.PI/180);
    }
    teach(kind);
    play(rig,'Windup',.12,a.dur);
    effects.whoomp && effects.whoomp();
  }
  function startAttack(now,spd) {
    a.state='attack'; a.t=0; hide();
    if (a.kind==='minuteHand' || a.kind==='hourHand') play(rig,'Sweep',.1);
    else if (a.kind==='alarm') play(rig,'Alarm',.1);
    else { // gears pop out in an even spread
      play(rig,'Wind push',.08);
      const G=A.gears, n=phase===3 ? A.phase3.gearCount : G.gearCount, off=Math.random()*TAU, sp=G.gearSpeed*spd;
      gears.length=0;
      for (let i=0;i<n;i++) {
        const an=off+i*TAU/n;
        gears.push({x:b.x,z:b.z,vu:Math.cos(an)*sp,vv:Math.sin(an)*sp,die:now+G.gearLifeMs/1000,spin:Math.random()*TAU});
      }
    }
  }
  // A hand sweeping around the watch. Only the leading edge hurts: you're hit if you were inside the
  // slice the edge passed through since the last frame (so a fast hand can't skip over you).
  function sweep(dt,spd) {
    const H=A[a.kind], step=H.sweepDegPerSec*Math.PI/180*spd*Math.min(.05,dt)*a.dir;
    const prev=a.ang; a.ang=wrap(a.ang+step);
    drawHand(a.ang,H,1);
    const p=heroPx(), r=Math.hypot(p.u,p.v);
    if (r<=H.handLength+14 && r>6) {
      const edge=(H.leadingEdgeThickness+12)/Math.max(r,24), ahead=wrap((Math.atan2(p.v,p.u)-prev)*a.dir);
      if (ahead>=-edge*.5 && ahead<=Math.abs(step)+edge*.5) hit(H.damage,'hand',{angle:a.ang,length:H.handLength/pixels,edge});
    }
    return a.t*1000>=H.sweepDurationMs;
  }
  function drawHand(ang,H,opacity) {
    hand.visible=true; hand.position.set(b.x,.034,b.z); hand.rotation.y=ROT-ang;
    hand.scale.set(H.handLength/pixels,1,H.handWidth*1.6/pixels); hand.material.opacity=opacity;
  }
  function alarm(spd) {
    const R=A.alarm, t=a.t*1000, p=heroPx(), dist=Math.hypot(p.u,p.v);
    const inGap=Math.abs(wrap(Math.atan2(p.v,p.u)-UP))<=R.gapArcDeg*Math.PI/360;
    let alive=0;
    for (let i=0;i<R.ringCount;i++) {
      const rt=t-i*R.ringGapMs; rings[i].visible=false;
      if (rt<0) {alive++; continue;}
      const r=R.startRadius+R.expandSpeed*spd*rt/1000;
      if (r>R.maxRadius) continue;
      alive++;
      setRing(rings[i],b.x,b.z,r,R.ringHalfThickness,R.gapArcDeg,.85);
      if (!inGap && Math.abs(dist-r)<=R.ringHalfThickness+20) hit(R.damage,'alarm',{radius:r/pixels,halfWidth:(R.ringHalfThickness+20)/pixels});
    }
    return alive===0;
  }
  function tickGears(dt,now) {
    const {cx,cz}=view(), hu=room.camera.right-.15, hv=room.camera.top/Math.sin(el)-.15, G=A.gears;
    let n=0;
    for (let i=gears.length-1;i>=0;i--) {
      const q=gears[i];
      if (now>=q.die) {gears.splice(i,1); continue;}
      q.x+=toX(q.vu,q.vv)*dt/pixels; q.z+=toZ(q.vu,q.vv)*dt/pixels;
      const u=toU(q.x-cx,q.z-cz), v=toV(q.x-cx,q.z-cz); // bounce off the edges of the screen
      if (Math.abs(u)>hu) {q.vu=-Math.sign(u)*Math.abs(q.vu); const k=hu*Math.sign(u)-u; q.x+=toX(k,0); q.z+=toZ(k,0);}
      if (Math.abs(v)>hv) {q.vv=-Math.sign(v)*Math.abs(q.vv); const k=hv*Math.sign(v)-v; q.x+=toX(0,k); q.z+=toZ(0,k);}
      q.spin+=dt*6;
      if (Math.hypot(hero.x-q.x,hero.z-q.z)*pixels<=G.gearSize/2+16) {hit(G.damage,'gear',{distance:(G.gearSize/2+16)/pixels},q); gears.splice(i,1); continue;}
      const fade=Math.min(1,(q.die-now)/.6), size=G.gearSize*1.4*1.6/pixels*fade;
      V.set(q.x,.12,q.z); Qt.setFromAxisAngle(YUP,q.spin); SC.set(size,1,size);
      gearMesh.setMatrixAt(n++,M4.compose(V,Qt,SC));
    }
    gearMesh.count=n; gearMesh.visible=n>0; gearMesh.instanceMatrix.needsUpdate=true;
  }

  function think(dt) {
    const now=run.seconds, Sc=scaling();
    a.t=(a.t||0)+dt;
    if (a.state==='chase') a.state='float';
    const ph=phaseNow();
    if (ph>phase) {
      phase=ph; boss.phase2=true;
      const info=ph===2 ? A.phases.overtime : A.phases.lastMinute;
      router.alarm({badge:info.title,text:info.bannerSub},now,true);
    }
    const m=mods(), wound=now<slowUntil ? A.wind.handSlowMult : 1, spd=Sc.speed*(m.speedMult||1)*wound;
    tickGears(dt,now);
    const blink=.35+.35*Math.abs(Math.sin(now*1000/160));
    if (a.state==='float') {
      const d=Math.hypot(hero.x-b.x,hero.z-b.z)*pixels;
      if (d>A.holdDistance) walk(dt,1,'Walking');
      else {b.face=ctx.turn(b.face,Math.atan2(hero.x-b.x,hero.z-b.z),dt*3); if (!rig.actions['Wind push']?.isRunning()) play(rig,'Idle');}
      drift(dt);
      if (now>=a.next && visible(b)) begin(now);
      return;
    }
    drift(dt);
    if (a.state==='telegraph') {
      const k=Math.min(1,a.t/a.dur);
      if (a.kind==='minuteHand' || a.kind==='hourHand') {
        const H=A[a.kind], len=H.handLength/pixels;
        dial.visible=true; dial.position.set(b.x,.031,b.z); dial.rotation.y=ROT; dial.scale.set(len*2,1,len*2);
        dial.material.opacity=.35+.3*k;
        drawHand(a.ang,H,.25+.5*blink);
        const ahead=a.ang+a.dir*.35, r=H.handLength*.75;
        arrow.visible=true; arrow.position.set(b.x+toX(Math.cos(ahead)*r,Math.sin(ahead)*r)/pixels,.035,b.z+toZ(Math.cos(ahead)*r,Math.sin(ahead)*r)/pixels);
        arrow.scale.set(.3,1,.3); arrow.material.opacity=blink+.3;
      } else if (a.kind==='alarm') setRing(rings[2],b.x,b.z,140,6,A.alarm.gapArcDeg,blink+.2);
      else {pulse.visible=true; pulse.position.set(b.x,.03,b.z); pulse.scale.setScalar((40+20*k)/pixels); pulse.material.opacity=blink+.2;}
      if (a.t>=a.dur) startAttack(now,spd);
      return;
    }
    if (a.state==='attack') {
      let done=false;
      if (a.kind==='minuteHand' || a.kind==='hourHand') done=sweep(dt,spd);
      else if (a.kind==='alarm') done=alarm(spd);
      else done=true; // gears fly on their own after launch
      if (done) {
        hide(); a.state='float'; a.t=0;
        // the cooldown counts from the end of the attack; a little shorter in later phases
        a.next=now+Math.max(1.5,A[a.kind].cooldownMs/1000*(m.cooldownMult||1))+A.recoverMs/1000;
        play(rig,'Walking',.2);
      }
    }
  }
  function tick(dt) {if (!clock && !ended && gears.length===0) gearMesh.visible=false;}

  // You reached retirement: the hands stop at 5:00. The keepsake, the bonus and the achievements are yours.
  function clockOut(dt) {
    if (ended) return false;
    if (!clock) {
      clock={t:0,len:Math.max(2.2,(rig.actions['Clock out']?.getClip().duration||2)+.4)};
      hide(); gears.length=0; gearMesh.visible=false;
      play(rig,'Clock out',.12);
      const V=A.victory;
      router.alarm({badge:V.title,text:V.sub},run.seconds,true);
      router.story('CLOCKED OUT',V.line,run.seconds);
      achieve('bossKill',{kind:'goldWatch'});
      if (!hits) achieve('bossKill',{kind:'goldWatchClean'});
      const L=run.ledger; if (L) {L.bonus+=A.killBonusCoins; L.total+=A.killBonusCoins;}
      effects.bossBurst && effects.bossBurst(b.x,b.z);
      window.goldWatchBeat=true;
    }
    clock.t+=dt;
    if(rig.mechanical)ctx.timepiece.battle(dt,a,clock.t);
    rig.mixer.update(dt);
    rig.root.position.set(b.x,0,b.z);
    return clock.t<clock.len;
  }
  function end() {
    document.body.classList.remove('watch-fight');
    ended=true; hide(); gears.length=0;
    b.unbeatable=false; b.wind=null;
    for (const m of all) {room.scene.remove(m); m.geometry.dispose(); m.material.dispose();}
    for (const t of [handTex,dialTex,dotTex,gearTex]) t.dispose();
  }
  document.body.classList.add('watch-fight');
  a.state='float';
  return {think,tick,end,clockOut,get phase(){return phase;},get hits(){return hits;},get gears(){return gears.length;},
    get attack(){return a.state==='float' ? null : a.kind;},
    get bar(){return Math.max(0,(run.endAge-run.age)/Math.max(.01,run.endAge-arrival));}};
};
