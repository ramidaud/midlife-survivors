// Step 13 Stage B (Dec 16). The Holiday Party (52), from src/holiday-party.js. Numbers: OFFICE.bosses.holidayParty.
// She chases you slowly while a conga line of coworkers (stitched party guests) follows her
// exact path. While 3 or more dance behind her she takes a quarter of your damage: knock dancers out of
// line (or pay them off), then punish. Mistletoe circles land near you: step in one and you slow down for
// an awkward moment, but nothing can hurt you during it. Below half health: more dancers, three circles,
// and a short Group Hug lunge every other attack.
(window.BossStyles=window.BossStyles||{}).conga=function(ctx) {
  const {T,B,room,hero,bills,reserve,run,crowd,effects,loot,router,lines,pixels,play,walk,turn,
    showLane,hideLane,scaling,visible}=ctx;
  const boss=ctx.boss, {b,D,rig,a}=boss, A=D.attack, C=A.conga, M=A.mistletoe, P2=A.phase2, SH=A.shield;
  const L=lines.holidayParty||{}, ML=(L.mistletoe||{}).awkwardLines||['...hi.'], name=D.name.toUpperCase();
  const tints=[room.P.sage,room.P.cream,room.P.slabEdge,room.P.oak].map(c=>room.col(c)); // party sweaters on the Bill art
  const line=[], crumbs=[];
  let joined=0, nextJoin=0, started=false, shielded=false, brokeOnce=false, tipAt=-9, flash=0;
  let lastCatch=-1e9, immuneUntil=0, slowLeft=0, flip=0, bag=[];

  // ---------------------------------------------------------------- floor art (walk-through, no outline, no shadow)
  function canvas(w,h,draw) {
    const c=document.createElement('canvas'); c.width=w; c.height=h; draw(c.getContext('2d'),w,h);
    const t=new T.CanvasTexture(c); t.anisotropy=4; return t;
  }
  function flat(tex,size) {
    const geo=new T.PlaneGeometry(size,size); geo.rotateX(-Math.PI/2);
    const mesh=new T.Mesh(geo,new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false}));
    mesh.renderOrder=2; mesh.visible=false; mesh.frustumCulled=false; room.scene.add(mesh);
    return mesh;
  }
  const sprig=(g,w)=>{ // a mistletoe sprig: two paper-outlined leaves and russet berries
    g.fillStyle='#3e7775'; g.strokeStyle='#f2d7a1'; g.lineWidth=w*.015;
    for (const s of [-1,1]) {g.beginPath(); g.ellipse(w/2+s*w*.11,w/2-w*.04,w*.14,w*.06,s*.6,0,Math.PI*2); g.fill(); g.stroke();}
    g.fillStyle='#c45c4b';
    for (const [x,y] of [[0,.07],[-.045,.11],[.045,.11]]) {g.beginPath(); g.arc(w/2+x*w,w/2+y*w,w*.038,0,Math.PI*2); g.fill(); g.stroke();}
  };
  const zoneTex=[false,true].map(armed=>canvas(128,128,(g,w)=>{
    g.fillStyle=armed ? 'rgba(131,168,154,.55)' : 'rgba(131,168,154,.25)';
    g.beginPath(); g.arc(w/2,w/2,w*.46,0,Math.PI*2); g.fill();
    g.strokeStyle='#f2d7a1'; g.lineWidth=w*.05;
    if (!armed) g.setLineDash([w*.08,w*.06]);
    g.beginPath(); g.arc(w/2,w/2,w*.46,0,Math.PI*2); g.stroke();
    sprig(g,w);
  }));
  const zones=[0,1,2].map(()=>({mesh:flat(zoneTex[0],1),dead:true}));
  const ringTex=canvas(128,128,(g,w)=>{ // the tinsel ring: she is protected while it shows
    g.strokeStyle='#f2d7a1'; g.lineWidth=w*.05; g.setLineDash([w*.1,w*.06]);
    g.beginPath(); g.arc(w/2,w/2,w*.44,0,Math.PI*2); g.stroke();
    for (let i=0;i<10;i++) {
      const t=i/10*Math.PI*2; g.fillStyle=i%2 ? '#83a89a' : '#fff0cf';
      g.beginPath(); g.arc(w/2+Math.cos(t)*w*.44,w/2+Math.sin(t)*w*.44,w*.035,0,Math.PI*2); g.fill();
    }
  });
  const ring=flat(ringTex,1.9);
  // The tinsel garland between the dancers, at hand height. One strip, rewritten in place each frame.
  const most=Math.max(C.max,P2.congaMax)+1, gpos=new Float32Array(most*2*3), gidx=[];
  for (let i=0;i<most-1;i++) gidx.push(i*2,i*2+1,i*2+2, i*2+1,i*2+3,i*2+2);
  const ggeo=new T.BufferGeometry();
  ggeo.setAttribute('position',new T.BufferAttribute(gpos,3).setUsage(T.DynamicDrawUsage));
  ggeo.setIndex(gidx);
  const garland=new T.Mesh(ggeo,new T.MeshBasicMaterial({color:room.col(room.P.sage),side:T.DoubleSide}));
  garland.frustumCulled=false; garland.visible=false; room.scene.add(garland);

  // ---------------------------------------------------------------- the conga line
  // Seed a trail across open floor so all six dancers have different targets
  // before the leader has taken her first step.
  function entrance(){
    const step=C.crumbEveryPx/pixels;
    const length=Math.ceil(C.start*C.spacingPx/C.crumbEveryPx);
    for(let k=0;k<16;k++){
      const a=k*Math.PI/8, trail=[];
      for(let j=0;j<=length;j++){
        const x=b.x+Math.cos(a)*step*j,z=b.z+Math.sin(a)*step*j;
        if(!room.free(x,z,.28)||Math.hypot(x-hero.x,z-hero.z)<1.7)break;
        const p={x,z,px:x,pz:z,size:1};
        if(!visible(p))break;
        trail.push(p);
      }
      if(trail.length>crumbs.length)crumbs.splice(0,crumbs.length,...trail);
      if(crumbs.length>length)break;
    }
    for(let i=0;i<C.start;i++)addGuest(crumbs[Math.round((i+1)*C.spacingPx/C.crumbEveryPx)]);
  }
  function addGuest(at) {
    // At the crowd cap replace a distant ordinary Bill so she still has guests.
    if(!reserve.length){
      const i=bills.findIndex(q=>q.kind==='bill'&&!q.dying&&!visible(q));
      if(i>=0)reserve.push(bills.splice(i,1)[0]);
    }
    const g=reserve.pop();
    if (!g) return;
    const tail=line.length ? line[line.length-1].g : b;
    g.x=tail.x-Math.sin(b.face)*.4; g.z=tail.z-Math.cos(b.face)*.4;
    if(at){g.x=at.x;g.z=at.z;}
    if (!room.free(g.x,g.z,.2)) {g.x=tail.x; g.z=tail.z;}
    run.init(g,'partyGuest');
    g.danceDelay=(joined%6)*.075;
    g.conga=true; g.tint=tints[joined%tints.length]; g.face=b.face; g.waitUntil=run.seconds+.3;
    bills.push(g); line.push({g,born:g.born}); joined++;
    for (let i=0;i<3;i++) effects.fragment('paper',g.x,g.z,Math.random()-.5,Math.random()-.5,Math.random());
  }
  const inLine=e=>e.g.born===e.born && !e.g.dying && e.g.conga;
  function steer(dt,lead) {
    for (let i=0;i<line.length;i++) {
      if (inLine(line[i])) continue;
      for (let j=i+1;j<line.length;j++) line[j].g.waitUntil=run.seconds+C.waitMs/1000; // "hey, wait up!"
      line.splice(i--,1);
    }
    for (let i=0;i<line.length;i++) {
      const g=line[i].g, want=Math.round((i+1)*C.spacingPx/C.crumbEveryPx);
      const pt=crumbs[Math.min(want,crumbs.length-1)] || b;
      const dx=pt.x-g.x, dz=pt.z-g.z, d=Math.hypot(dx,dz);
      g.flash-=dt;
      const far=C.leaveLineAtPx/pixels;
      if (d>far && (run.seconds>g.waitUntil+1.5 || d>far*2)) { // knocked clean out of line
        g.conga=false; line.splice(i--,1); continue;
      }
      if (run.seconds>=g.waitUntil && d>.06) {
        const step=Math.min(lead*C.catchUpMult,d*8)*dt, ox=g.x, oz=g.z;
        room.move(g,g.radius,dx/d*step,dz/d*step);
        const mx=g.x-ox, mz=g.z-oz;
        g.face=turn(g.face,Math.atan2(dx,dz),dt*8);
        g.phase=(g.phase+Math.max(0,mx*Math.sin(g.face)+mz*Math.cos(g.face))/(crowd.cycle*g.size))%1;
      }
      g.px=g.x; g.pz=g.z;
    }
  }
  function drawGarland() {
    let n=0;
    const pts=[b], gap=C.leaveLineAtPx/pixels;
    for (const e of line) { // the garland stops at anyone who's been shoved well out of step
      const q=pts[pts.length-1];
      if (Math.hypot(e.g.x-q.x,e.g.z-q.z)>gap) break;
      pts.push(e.g);
    }
    if (pts.length<2) {garland.visible=false; return;}
    for (let i=0;i<pts.length && i<most;i++) {
      const p=pts[i], q=pts[Math.min(pts.length-1,i+1)], o=pts[Math.max(0,i-1)];
      let dx=q.x-o.x, dz=q.z-o.z; const d=Math.hypot(dx,dz)||1; dx/=d; dz/=d;
      const y=i ? .5 : .95, w=.06;
      gpos.set([p.x-dz*w,y,p.z+dx*w, p.x+dz*w,y,p.z-dx*w],i*6); n=i+1;
    }
    ggeo.setDrawRange(0,(n-1)*6);
    ggeo.attributes.position.needsUpdate=true;
    garland.visible=true;
  }

  // ---------------------------------------------------------------- mistletoe
  function openFloor(x,z,r) {
    if (!room.free(x,z,r*.55)) return false;
    for (let k=0;k<8;k++) if (!room.free(x+Math.cos(k*Math.PI/4)*r,z+Math.sin(k*Math.PI/4)*r,.05)) return false;
    return true;
  }
  function placeZones(count,armAt) {
    const r=M.radius/pixels, live=[];
    const add=(x,z)=>{
      if (!openFloor(x,z,r) || live.some(q=>Math.hypot(q.x-x,q.z-z)<r*2+M.edgeGapPx/pixels)) return false;
      const zn=zones.find(q=>q.dead && !live.includes(q));
      if (!zn) return false;
      Object.assign(zn,{x,z,r,born:run.seconds,arm:armAt,die:armAt+M.armedMs/1000,dead:false});
      live.push(zn); return true;
    };
    if (!add(hero.x,hero.z)) // the first one lands on you, so you have to move
      for (let i=0;i<8 && !live.length;i++) add(hero.x+Math.cos(i*Math.PI/4)*.5,hero.z+Math.sin(i*Math.PI/4)*.5);
    const base=Math.random()*Math.PI*2, step=Math.max(100,M.minAngleDeg)*Math.PI/180;
    for (let i=0,tries=0;live.length<count && tries<24;tries++,i++) {
      const ang=base+(i%3)*step+(Math.random()-.5)*.5;
      const dist=(M.nearMinPx+Math.random()*(M.nearMaxPx-M.nearMinPx))/pixels;
      add(hero.x+Math.cos(ang)*dist,hero.z+Math.sin(ang)*dist);
    }
    return live.length;
  }
  function caught(zn) {
    lastCatch=run.seconds;
    slowLeft=M.slowAltMs/1000;
    hero.bossSafe=(M.slowAltMs+M.safeAfterMs)/1000;
    immuneUntil=run.seconds+M.immuneMs/1000;
    a.next=Math.max(a.next,run.seconds+M.noFollowUpMs/1000);
    zn.dead=true; zn.mesh.visible=false;
    router.story('MISTLETOE',ML[Math.floor(Math.random()*ML.length)],run.seconds);
    for (let i=0;i<8;i++) effects.fragment('paper',zn.x,zn.z,(Math.random()-.5)*2,(Math.random()-.5)*2,Math.random());
    // personal space: nearby coworkers (not her, not the conga) take a polite step back
    const reach=M.shoveRadius/pixels;
    for (const o of bills) {
      if (o.dying || o.isBoss || o.conga) continue;
      const dx=o.x-hero.x, dz=o.z-hero.z, d=Math.hypot(dx,dz);
      if (d<=0 || d>reach) continue;
      for (let left=M.shovePx/pixels;left>0;left-=.1) room.move(o,o.radius,dx/d*Math.min(.1,left),dz/d*Math.min(.1,left));
    }
  }
  function drawZones() {
    const now=run.seconds;
    for (const zn of zones) {
      if (zn.dead) continue;
      if (now>zn.die) {zn.dead=true; zn.mesh.visible=false; continue;}
      const armed=now>=zn.arm, k=armed ? 1 : Math.min(1,(now-zn.born)/Math.max(.01,zn.arm-zn.born));
      const m=zn.mesh, size=zn.r*2*(armed ? 1+.03*Math.sin(now*6) : .55+.45*k);
      m.visible=true; m.position.set(zn.x,.025,zn.z); m.scale.set(size,1,size);
      m.material.map=zoneTex[armed?1:0]; m.material.opacity=armed ? .95 : .35+.5*k;
      if (armed && !loot.shield && now>immuneUntil && now-lastCatch>M.minGapBetweenFreezesMs/1000 &&
          Math.hypot(hero.x-zn.x,hero.z-zn.z)<zn.r+20/pixels) caught(zn);
    }
  }

  // ---------------------------------------------------------------- the fight
  function partyLine() {
    const all=L.partyLines||[];
    if (!all.length) return;
    if (!bag.length) bag=all.slice().sort(()=>Math.random()-.5);
    router.story(name,bag.pop(),run.seconds);
  }
  function think(dt) {
    const now=run.seconds, Sc=scaling();
    a.t=(a.t||0)+dt;
    boss.phase2=b.hp/b.hpMax<=P2.atHpFrac;
    const lead=(boss.phase2 ? P2.walkSpeed : D.speed)*B.pressure.holidayParty.pace/pixels;
    if (!started && !visible(b)){walk(dt);return;}
    if (!started) {started=true; entrance(); nextJoin=now+B.guestInterval;}
    else if (now>=nextJoin) {
      nextJoin=now+B.guestInterval*(boss.phase2?.75:1);
      if (line.length<(boss.phase2 ? P2.congaMax : C.max)) addGuest();
    }
    const last=crumbs[0];
    if (!last || Math.hypot(b.x-last.x,b.z-last.z)>=C.crumbEveryPx/pixels) {
      const c=crumbs.length>=80 ? crumbs.pop() : {x:0,z:0};
      c.x=b.x; c.z=b.z; crumbs.unshift(c);
    }
    steer(dt,lead);
    // The line protects her: a tinsel ring while 3 or more dancers are in it.
    const now3=line.length>=SH.minLine;
    if (now3!==shielded) {
      shielded=now3;
      if (!shielded) {brokeOnce=true; router.story(name,'LINE BROKEN! Hit her now.',now); effects.ding && effects.ding();}
      else if (brokeOnce) router.story(name,'Back in line!',now);
    }
    b.guard=shielded ? SH.damageMult : 0;
    if (shielded && b.flash>flash && now-tipAt>SH.tipEveryMs/1000) {tipAt=now; router.story(name,'BREAK THE LINE! Knock a dancer out first.',now);}
    flash=b.flash;

    if (a.state==='chase' || a.state==='recover') {
      if (a.state==='recover' && a.t>A.recoverMs/1000) {a.state='chase'; a.next=now+B.cooldown*A.cooldownMs/1000;}
      walk(dt,1,line.length ? 'Conga' : 'Walking',lead*pixels);
      if (a.state==='chase' && now>=a.next && visible(b)) {
        const hug=boss.phase2 && flip++%2===1;
        a.move=hug ? 'hug' : 'mistletoe'; a.state='telegraph'; a.t=0;
        if (hug) {
          const H=P2.groupHug, dx=hero.x-b.x, dz=hero.z-b.z, d=Math.hypot(dx,dz)||1;
          a.dur=Sc.tele(H.telegraphMs);
          a.dx=dx/d; a.dz=dz/d; a.width=H.laneWidth/pixels; a.len=H.chargeMaxDist/pixels;
          b.face=Math.atan2(a.dx,a.dz);
          play(rig,'Windup',.12,a.dur);
        } else {
          a.dur=Sc.tele(A.telegraphMs,B.minTelegraphMsArea);
          if (!placeZones(boss.phase2 ? P2.zones : M.zones,now+a.dur)) {a.state='chase'; a.next=now+1.5; return;}
          b.face=Math.atan2(hero.x-b.x,hero.z-b.z);
          play(rig,'Mistletoe',.12,a.dur);
        }
        if (!a.announced) {a.announced=true; router.alarm({badge:A.bannerTitle,text:A.bannerSub},now,true);}
        else if (Math.random()<.6) partyLine();
      }
    } else if (a.state==='telegraph') {
      if (a.move==='hug') showLane(b,a,Math.min(1,a.t/a.dur),dt);
      if (a.t>=a.dur) {
        if (a.move==='hug') {a.state='attack'; a.t=0; a.sx=b.x; a.sz=b.z; play(rig,'Running',.06);}
        else {a.state='recover'; a.t=0;}
      }
    } else if (a.state==='attack') { // Group Hug: a short lunge down the lane
      const H=P2.groupHug, step=H.chargeSpeed*Sc.speed/pixels*dt, ox=b.x, oz=b.z;
      showLane(b,a,1,dt);
      room.move(b,.3,a.dx*step,a.dz*step);
      b.face=Math.atan2(a.dx,a.dz);
      const stuck=a.t>.06 && Math.hypot(b.x-ox,b.z-oz)<step*.35;
      if (stuck || Math.hypot(b.x-a.sx,b.z-a.sz)>=a.len || a.t>1.2) {hideLane(); a.state='recover'; a.t=0;}
    }
  }
  function tick(dt) {
    if (slowLeft>0) slowLeft-=dt;
    hero.bossSlow=slowLeft>0 ? M.slowAltMult : 1;
    if (hero.bossSafe>0) hero.bossSafe-=dt;
    drawZones();
    drawGarland();
    ring.visible=shielded && !b.dying;
    if (ring.visible) {ring.position.set(b.x,.03,b.z); ring.rotation.y=run.seconds*.7;}
  }
  // She's down: the dancers drift off as ordinary coworkers, the floor clears.
  function down() {
    for (const e of line) if (inLine(e)) e.g.conga=false;
    line.length=0; shielded=false; b.guard=0;
    for (const zn of zones) {zn.dead=true; zn.mesh.visible=false;}
  }
  function end() {
    down();
    hero.bossSlow=1; hero.bossSafe=0;
    for (const m of [...zones.map(z=>z.mesh),ring,garland]) {room.scene.remove(m); m.geometry.dispose(); m.material.dispose();}
    for (const t of [...zoneTex,ringTex]) t.dispose();
  }
  return {think,tick,down,end,get line(){return line.length;},get shielded(){return shielded;},
    get zones(){return zones.filter(z=>!z.dead);}};
};
