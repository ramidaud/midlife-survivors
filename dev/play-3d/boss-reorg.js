// Step 13 Stage B (Dec 16). The Reorg (56), from src/reorg.js. Numbers: OFFICE.bosses.theReorg.
// He brings his own rolling Hot Desks (the office's furniture stays put). Two attacks:
//  - Restructure: ghost outlines and arrows show where 2 or 3 desks will slide, then they roll there.
//    A desk never lands on you, never blocks a door, and never boxes you in (we check you can still
//    reach two edges of the screen first). Step into a desk's path and it stops short. Desks never hurt.
//  - New Org Chart: for a few seconds every new enemy comes from one or two screen edges (below half
//    health: one edge, then the opposite one). Chips on the screen edge show where, ahead of time.
// While he works the whiteboard he stands still: that's your window. When he's beaten, the desks roll away.
(window.BossStyles=window.BossStyles||{}).reorg=function(ctx) {
  const {T,B,room,loader,hero,run,crowd,effects,router,lines,pixels,play,walk,scaling,visible,view,
    blockers,baseFree}=ctx;
  const boss=ctx.boss, {b,D,rig,a}=boss, A=D.attack, H=A.hotDesks, R=A.restructure, O=A.orgChart, P2=A.phase2;
  const L=lines.theReorg||{}, name=D.name.toUpperCase(), S=Math.SQRT1_2, MAX=4;
  const heroR=OFFICE.body.heroRadius;
  const desks=[], ghosts=[];  // desks: {x,z,hw,hd,blk,pop,gone}; ghosts: placement outlines {x,z,until}
  let plans=[], nextPlace=0, recent=[], bag=[], spawnPlan=null, alive=true;

  // ---------------------------------------------------------------- the Hot Desk model
  // The office's own empty desk (office-props.glb), chair left behind, merged into one piece with
  // palette vertex colours: all desks are one draw plus one outline draw.
  let mesh=null, ink=null, foot={hw:.7,hd:.33};
  const COLORS={mat_navy:'navy',mat_slate:'slate',mat_slate_light:'slateLight',mat_sage:'sage',mat_teal:'teal',
    mat_oak:'oak',mat_cream:'cream',mat_paper:'paper',mat_russet:'russet',mat_crt:'crt'};
  loader.loadAsync('models/office-props.glb').then(g=>{
    if (!alive) return;
    const pos=[], nor=[], col=[];
    g.scene.updateMatrixWorld(true);
    g.scene.traverse(o=>{
      if (!o.isMesh || !o.name.startsWith('prop_empty_desk_') || o.name.includes('russet')) return;
      const geo=(o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(o.matrixWorld);
      const c=room.col(room.P[COLORS[o.material.name]]||room.P.cream);
      pos.push(...geo.attributes.position.array); nor.push(...geo.attributes.normal.array);
      for (let i=0;i<geo.attributes.position.count;i++) col.push(c.r,c.g,c.b);
    });
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geo.setAttribute('normal',new T.Float32BufferAttribute(nor,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(col,3));
    geo.computeBoundingBox();
    const bb=geo.boundingBox;
    geo.translate(-(bb.min.x+bb.max.x)/2,-bb.min.y,-(bb.min.z+bb.max.z)/2);
    // read the footprint before scaling: three.js rescales geo.boundingBox in place
    foot={hw:(bb.max.x-bb.min.x)*H.scale/2,hd:(bb.max.z-bb.min.z)*H.scale/2};
    geo.scale(H.scale,H.scale,H.scale);
    mesh=new T.InstancedMesh(geo,room.patchCleanFinish(new T.MeshToonMaterial({vertexColors:true,gradientMap:room.toonSteps}),{key:'hot-desk'}),MAX);
    const line=new T.MeshBasicMaterial({color:0x171c35,side:T.BackSide});
    line.onBeforeCompile=sh=>{sh.vertexShader=sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed += normal * .012;');};
    ink=new T.InstancedMesh(geo,line,MAX);
    for (const m of [mesh,ink]) {m.count=0; m.frustumCulled=false; m.instanceMatrix.setUsage(T.DynamicDrawUsage); room.scene.add(m);}
    mesh.castShadow=true;
  }).catch(e=>console.error(e));

  // ---------------------------------------------------------------- floor art (walk-through decals)
  function canvas(w,h,draw) {
    const c=document.createElement('canvas'); c.width=w; c.height=h; draw(c.getContext('2d'),w,h);
    return new T.CanvasTexture(c);
  }
  function decals(tex,geo) {
    const m=new T.InstancedMesh(geo,new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false}),8);
    m.renderOrder=2; m.count=0; m.frustumCulled=false; m.instanceMatrix.setUsage(T.DynamicDrawUsage);
    room.scene.add(m); return m;
  }
  const ghostTex=canvas(128,64,(g,w,h)=>{ // dashed paper outline: furniture is about to land here
    g.fillStyle='rgba(242,215,161,.22)'; g.fillRect(0,0,w,h);
    g.strokeStyle='#f2d7a1'; g.lineWidth=6; g.setLineDash([14,9]); g.strokeRect(3,3,w-6,h-6);
  });
  const arrowTex=canvas(64,256,(g,w,h)=>{ // a danger-red track with a paper arrowhead at the far end
    g.fillStyle='rgba(196,92,75,.75)'; g.fillRect(w*.32,0,w*.36,h-44);
    g.fillStyle='#f2d7a1'; g.beginPath(); g.moveTo(4,h-48); g.lineTo(w/2,h-2); g.lineTo(w-4,h-48); g.closePath(); g.fill();
  });
  const flatGeo=new T.PlaneGeometry(1,1); flatGeo.rotateX(-Math.PI/2);
  const arrowGeo=flatGeo.clone(); arrowGeo.translate(0,0,.5);
  const ghostMesh=decals(ghostTex,flatGeo), arrowMesh=decals(arrowTex,arrowGeo);
  const M4=new T.Matrix4(), Q=new T.Quaternion(), V=new T.Vector3(), SC=new T.Vector3(), UP=new T.Vector3(0,1,0);

  // ---------------------------------------------------------------- the New Org Chart chips (HUD, tokens only)
  const chips=document.createElement('div');
  chips.className='orgchart'; chips.setAttribute('aria-live','polite');
  for (const s of ['T','B','L','R']) {
    const c=document.createElement('div'); c.className='orgchart-chip '+s; c.dataset.side=s; c.hidden=true;
    c.innerHTML='<i></i><b>NEW ORG CHART</b><i></i>'; chips.appendChild(c);
  }
  document.body.appendChild(chips);
  function showChips(sides) {for (const c of chips.children) c.hidden=!sides || !sides.includes(c.dataset.side);}

  // ---------------------------------------------------------------- geometry helpers (metres)
  const rect=(x,z)=>({x0:x-foot.hw,x1:x+foot.hw,z0:z-foot.hd,z1:z+foot.hd});
  const overlap=(p,q,pad=0)=>p.x0-pad<q.x1 && p.x1+pad>q.x0 && p.z0-pad<q.z1 && p.z1+pad>q.z0;
  const nearHero=(r,pad)=>hero.x+heroR+pad>r.x0 && hero.x-heroR-pad<r.x1 && hero.z+heroR+pad>r.z0 && hero.z-heroR-pad<r.z1;
  function clearOfStatic(r) { // no wall, furniture or closed door anywhere under the desk
    for (let x=r.x0+.1;x<=r.x1-.09;x+=Math.max(.1,(r.x1-r.x0-.2)/5))
      for (let z=r.z0+.1;z<=r.z1-.09;z+=Math.max(.1,(r.z1-r.z0-.2)/3)) if (!baseFree(x,z,.1)) return false;
    return true;
  }
  function gateClear(r) {
    const pad=R.gateClearPx/pixels;
    return !room.gates.some(g=>!g.breach && overlap(r,{x0:g.x-g.w/2,x1:g.x+g.w/2,z0:g.z-g.d/2,z1:g.z+g.d/2},pad));
  }
  function inView(r,margin) { // you can see where it lands
    const {cx,cz}=view(), cam=room.camera, sin=Math.sin(OFFICE.view.elevation*Math.PI/180);
    for (const [x,z] of [[r.x0,r.z0],[r.x1,r.z0],[r.x0,r.z1],[r.x1,r.z1]]) {
      const u=((x-cx)+(z-cz))*S, v=((z-cz)-(x-cx))*S;
      if (Math.abs(u)>cam.right-margin || Math.abs(v*sin)>cam.top-margin) return false;
    }
    return true;
  }
  // Can Artie still reach at least two edges of the screen, through gaps he fits in, with these rects solid?
  function notBoxedIn(solid) {
    const {cx,cz}=view(), cam=room.camera, sin=Math.sin(OFFICE.view.elevation*Math.PI/180), c=.4;
    const U=cam.right, V=cam.top/sin, W=Math.ceil(2*U/c), Hh=Math.ceil(2*V/c);
    const at=(i,j)=>{const u=-U+i*c, v=-V+j*c; return [cx+(u-v)*S, cz+(u+v)*S];};
    const ok=new Int8Array(W*Hh).fill(-1), queue=new Int32Array(W*Hh);
    const open=(i,j)=>{
      const k=j*W+i;
      if (ok[k]<0) {
        const [x,z]=at(i,j);
        ok[k]=baseFree(x,z,heroR) && !blockers.some(q=>!solid.skip?.includes(q) && x+heroR>q.x0 && x-heroR<q.x1 && z+heroR>q.z0 && z-heroR<q.z1) &&
          !solid.some(q=>x+heroR>q.x0 && x-heroR<q.x1 && z+heroR>q.z0 && z-heroR<q.z1) ? 1 : 0;
      }
      return ok[k]===1;
    };
    const hu=((hero.x-cx)+(hero.z-cz))*S, hv=((hero.z-cz)-(hero.x-cx))*S;
    let si=Math.round((hu+U)/c), sj=Math.round((hv+V)/c);
    const near=[[0,0],[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1],[1,-1],[-1,1]].find(([p,q])=>{
      const i=si+p, j=sj+q; return i>=0 && j>=0 && i<W && j<Hh && open(i,j);});
    if (!near) return false;
    si+=near[0]; sj+=near[1];
    const seen=new Uint8Array(W*Hh); let n=1; queue[0]=sj*W+si; seen[queue[0]]=1;
    const edges=new Set();
    for (let q=0;q<n;q++) {
      const k=queue[q], i=k%W, j=(k-i)/W;
      if (i===0) edges.add('L'); if (j===0) edges.add('B'); if (i===W-1) edges.add('R'); if (j===Hh-1) edges.add('T');
      if (edges.size>=R.reachEdgesMin) return true;
      for (const [p,r] of [[1,0],[-1,0],[0,1],[0,-1]]) {
        const ni=i+p, nj=j+r;
        if (ni<0 || nj<0 || ni>=W || nj>=Hh) continue;
        const nk=nj*W+ni;
        if (!seen[nk] && open(ni,nj)) {seen[nk]=1; queue[n++]=nk;}
      }
    }
    return false;
  }

  // ---------------------------------------------------------------- Hot Desks
  function placeDesks(count) {
    for (let k=0;k<count;k++) for (let t=0;t<30;t++) {
      const ang=Math.random()*Math.PI*2, dist=(H.placeMinPx+Math.random()*(H.placeMaxPx-H.placeMinPx))/pixels;
      const x=hero.x+Math.cos(ang)*dist, z=hero.z+Math.sin(ang)*dist, r=rect(x,z);
      const others=desks.filter(d=>!d.gone).map(d=>d.blk).concat(ghosts.map(g=>rect(g.x,g.z)));
      if (!inView(r,.4) || !clearOfStatic(r) || !gateClear(r) || nearHero(r,.6) ||
          others.some(q=>overlap(r,q,R.minGapPx/pixels))) continue;
      if (!notBoxedIn(ghosts.map(g=>rect(g.x,g.z)).concat([r]))) continue;
      ghosts.push({x,z,until:run.seconds+H.placeTelegraphMs/1000});
      break;
    }
  }
  function makeDesk(x,z) {
    const blk=rect(x,z);
    if (nearHero(blk,.05)) return; // he's standing there: skip it
    blockers.push(blk);
    desks.push({x,z,blk,pop:0,gone:false,fade:0});
    crowd.refreshArea(blk.x0,blk.z0,blk.x1,blk.z1);
    effects.whoomp();
  }
  function setBlk(d) {
    d.blk.x0=d.x-foot.hw; d.blk.x1=d.x+foot.hw; d.blk.z0=d.z-foot.hd; d.blk.z1=d.z+foot.hd;
  }

  // ---------------------------------------------------------------- Restructure
  function planSlides(moves) {
    const out=[], pool=desks.filter(d=>!d.gone).sort(()=>Math.random()-.5);
    for (const d of pool) {
      if (out.length>=moves) break;
      for (let t=0;t<R.rerollTries*4;t++) {
        const axis=Math.random()<.5 ? 'x' : 'z', sign=Math.random()<.5 ? -1 : 1;
        const len=(R.slideMinPx+Math.random()*(R.slideMaxPx-R.slideMinPx))/pixels;
        const tx=d.x+(axis==='x'?sign*len:0), tz=d.z+(axis==='z'?sign*len:0), r=rect(tx,tz);
        const sweep={x0:Math.min(r.x0,d.blk.x0),x1:Math.max(r.x1,d.blk.x1),z0:Math.min(r.z0,d.blk.z0),z1:Math.max(r.z1,d.blk.z1)};
        const others=desks.filter(o=>!o.gone && o!==d && !out.some(p=>p.d===o)).map(o=>o.blk).concat(out.map(p=>p.r));
        if (!inView(r,.4) || !clearOfStatic(sweep) || !gateClear(r) || nearHero(r,R.playerMarginPx/pixels) ||
            others.some(q=>overlap(sweep,q,.1))) continue;
        const moved=out.map(p=>p.r).concat([r]), solid=moved.slice();
        solid.skip=out.map(p=>p.d.blk).concat([d.blk]); // the desks that move don't count where they stand now
        if (!notBoxedIn(solid)) continue;
        out.push({d,r,tx,tz,axis,sign,sx:d.x,sz:d.z,done:false});
        break;
      }
    }
    return out;
  }

  // ---------------------------------------------------------------- the fight
  function memo() {
    const all=L.memoLines||[];
    if (!all.length) return;
    if (!bag.length) bag=all.slice().sort(()=>Math.random()-.5);
    router.story(name,bag.pop(),run.seconds);
  }
  function think(dt) {
    const now=run.seconds, Sc=scaling();
    a.t=(a.t||0)+dt;
    boss.phase2=b.hp/b.hpMax<=P2.atHpFrac;
    // He rolls his desks in when he shows up (and a 4th below half health).
    const want=boss.phase2 ? P2.hotDeskCount : H.count, have=desks.filter(d=>!d.gone).length+ghosts.length;
    if (mesh && visible(b) && have<want && now>=nextPlace) {nextPlace=now+1.5; placeDesks(want-have);}
    for (let i=ghosts.length-1;i>=0;i--) if (now>=ghosts[i].until) {makeDesk(ghosts[i].x,ghosts[i].z); ghosts.splice(i,1);}

    if (a.state==='chase' || a.state==='recover') {
      if (a.state==='recover' && a.t>A.recoverMs/1000) {a.state='chase'; a.next=now+B.cooldown*A.cooldownMs/1000;}
      walk(dt,a.state==='recover' ? .5 : 1);
      if (a.state!=='chase' || now<a.next || !visible(b) || desks.filter(d=>!d.gone).length<2) return;
      // Restructure 60, New Org Chart 40, never the same one three times running.
      const w=A.weights;
      let pick=!recent.length ? 'restructure' : Math.random()*(w.restructure+w.orgChart)<w.restructure ? 'restructure' : 'orgChart';
      if (recent.length>=2 && recent[0]===pick && recent[1]===pick) pick=pick==='restructure' ? 'orgChart' : 'restructure';
      recent.unshift(pick); recent.length=Math.min(recent.length,2);
      a.move=pick; a.state='telegraph'; a.t=0;
      b.face=Math.atan2(hero.x-b.x,hero.z-b.z);
      if (pick==='restructure') {
        plans=planSlides(boss.phase2 ? P2.moves : R.moves);
        if (!plans.length) {a.state='chase'; a.next=now+1.5; return;} // nothing safe to move: try again soon
        a.dur=Sc.tele(R.telegraphMs,B.minTelegraphMsArea);
        play(rig,'Restructure',.12,a.dur);
      } else {
        const corners=[['T','L'],['T','R'],['B','L'],['B','R']], edges=['T','B','L','R'], opp={T:'B',B:'T',L:'R',R:'L'};
        const sides=boss.phase2 ? [edges[Math.floor(Math.random()*4)]] : corners[Math.floor(Math.random()*4)];
        const lead=Math.max(B.minTelegraphMsEdgeMarker,O.markerLeadMs)/1000;
        const dur=(boss.phase2 ? P2.orgChart.durationMs/2 : O.durationMs)/1000;
        spawnPlan={sides,from:now+lead,until:now+lead+dur,hop:boss.phase2 ? [opp[sides[0]]] : null};
        showChips(sides);
        a.dur=lead;
        play(rig,'Redraw',.12,a.dur);
      }
      if (!a.announced) {a.announced=true; router.alarm({badge:A.bannerTitle,text:A.bannerSub},now,true);}
      else if (Math.random()<.6) memo();
    } else if (a.state==='telegraph') {
      if (a.t>=a.dur) {a.state=a.move==='restructure' ? 'attack' : 'recover'; a.t=0;}
    } else if (a.state==='attack') { // the desks roll
      const spd=R.slideSpeed/pixels, stop=R.stopShortPx/pixels;
      let moving=false;
      for (const p of plans) {
        if (p.done || p.d.gone) {p.done=true; continue;}
        const d=p.d, rem=p.axis==='x' ? p.tx-d.x : p.tz-d.z;
        if (Math.abs(rem)<.005) {p.done=true; continue;}
        const step=Math.sign(rem)*Math.min(Math.abs(rem),spd*dt);
        const nx=d.x+(p.axis==='x'?step:0), nz=d.z+(p.axis==='z'?step:0);
        if (nearHero(rect(nx,nz),stop)) {p.done=true; continue;} // you're in the way: it stops short
        d.x=nx; d.z=nz; setBlk(d); moving=true;
      }
      if (!moving || a.t>2.5) {
        for (const p of plans) {
          const d=p.d;
          crowd.refreshArea(Math.min(p.sx,d.x)-foot.hw,Math.min(p.sz,d.z)-foot.hd,Math.max(p.sx,d.x)+foot.hw,Math.max(p.sz,d.z)+foot.hd);
        }
        plans=[]; a.state='recover'; a.t=0;
      }
    }
  }
  function tick(dt) {
    const now=run.seconds;
    // New Org Chart: spawns come from the marked edges for a while (phase 2 hops to the opposite edge once).
    if (spawnPlan) {
      if (now>=spawnPlan.from && now<=spawnPlan.until) run.setSides(spawnPlan.sides);
      else if (now>spawnPlan.until) {
        if (spawnPlan.hop) {
          const lead=O.markerLeadMs/1000;
          spawnPlan={sides:spawnPlan.hop,from:now+lead,until:now+lead+P2.orgChart.durationMs/2000,hop:null};
          showChips(spawnPlan.sides); run.setSides(null);
        } else {spawnPlan=null; showChips(null); run.setSides(null);}
      }
    }
    draw(dt);
  }
  function draw(dt) {
    const now=run.seconds;
    let g=0, n=0;
    const ghost=(x,z,k)=>{
      M4.compose(V.set(x,.028,z),Q.identity(),SC.set(foot.hw*2,1,foot.hd*2)); ghostMesh.setMatrixAt(g++,M4);
    };
    for (const gh of ghosts) ghost(gh.x,gh.z);
    if (a.state==='telegraph' && a.move==='restructure') for (const p of plans) {
      ghost(p.tx,p.tz);
      const dx=p.tx-p.sx, dz=p.tz-p.sz, len=Math.hypot(dx,dz);
      Q.setFromAxisAngle(UP,Math.atan2(dx,dz));
      M4.compose(V.set(p.sx,.03,p.sz),Q,SC.set(.55,1,len)); arrowMesh.setMatrixAt(n++,M4);
    }
    ghostMesh.count=g; arrowMesh.count=n;
    ghostMesh.material.opacity=.6+.35*Math.abs(Math.sin(now*8));
    if (g) ghostMesh.instanceMatrix.needsUpdate=true;
    if (n) arrowMesh.instanceMatrix.needsUpdate=true;
    if (!mesh) return;
    let c=0;
    for (let i=desks.length-1;i>=0;i--) {
      const d=desks[i];
      d.pop=Math.min(1,d.pop+dt/.3);
      if (d.gone) {d.fade+=dt/(H.despawnFadeMs/1000); if (d.fade>=1) {desks.splice(i,1); continue;}}
      const s=d.gone ? 1-d.fade : .6+.4*(1-Math.pow(1-d.pop,3))*(d.pop<1 ? 1+.08*Math.sin(d.pop*Math.PI) : 1);
      M4.compose(V.set(d.x,d.gone ? -d.fade*.4 : 0,d.z),Q.identity(),SC.set(s,s,s));
      mesh.setMatrixAt(c,M4); ink.setMatrixAt(c,M4); c++;
    }
    mesh.count=ink.count=c;
    mesh.instanceMatrix.needsUpdate=ink.instanceMatrix.needsUpdate=true;
  }
  // He's down: the desks roll away, the spawns go back to normal.
  function down() {
    spawnPlan=null; showChips(null); run.setSides(null);
    plans=[]; ghosts.length=0;
    for (const d of desks) if (!d.gone) {
      d.gone=true; d.fade=0;
      const k=blockers.indexOf(d.blk); if (k>=0) blockers.splice(k,1);
      crowd.refreshArea(d.blk.x0,d.blk.z0,d.blk.x1,d.blk.z1);
    }
  }
  function end() {
    down(); alive=false;
    for (const m of [mesh,ink,ghostMesh,arrowMesh]) if (m) {room.scene.remove(m); m.material.dispose();}
    if (mesh) mesh.geometry.dispose();
    flatGeo.dispose(); arrowGeo.dispose(); ghostTex.dispose(); arrowTex.dispose();
    chips.remove();
  }
  return {think,tick,down,end,
    get desks(){return desks.filter(d=>!d.gone).map(d=>({x:d.x,z:d.z,...d.blk}));},
    get ghosts(){return ghosts.length;}, get plans(){return plans.length;}, get spawnPlan(){return spawnPlan;}};
};
