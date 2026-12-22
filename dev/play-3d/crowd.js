// One shared route map. Flood from Artie's cell only when he crosses a grid line.
window.createCrowd = function(room, models, hero, bills, effects) {
  const [geo,phones,donuts]=models;
  const {scene, bounds, patchCleanFinish, toonSteps} = room;
  // Step 13 Stage B: read through room so the Reorg's rolling desks (bosses.js) count as solid.
  const free=(x,z,r)=>room.free(x,z,r), move=(a,r,dx,dz)=>room.move(a,r,dx,dz);
  const {body, navigation:nav, spawn, pixels} = OFFICE;
  const T = THREE, MAX_BILLS = spawn.max, BILL_H = body.bill, BILL_R = body.billRadius;
  const cell = nav.cell, left = bounds.x0, top = bounds.z0;
  const w = Math.floor((bounds.x1-left)/cell)+1, h = Math.floor((bounds.z1-top)/cell)+1;
  const open = new Uint8Array(w*h), route = new Int32Array(w*h), queue = new Int32Array(w*h); // Int32: the real office has more cells than Int16 can index
  const xAt = i => left + (i%w)*cell, zAt = i => top + Math.floor(i/w)*cell;
  const index = a => Math.min(w-1, Math.round((a.x-left)/cell)) + w*Math.min(h-1, Math.round((a.z-top)/cell));
  for (let i=0;i<open.length;i++) open[i] = free(xAt(i),zAt(i),BILL_R);
  const dirs = [1,-1,w,-w,w+1,w-1,1-w,-1-w];
  let target = -1;
  function flood() {
    let start = index(hero);
    if (!open[start]) {
      for (let i=0;i<dirs.length;i++) {
        if (open[start+dirs[i]]) {start+=dirs[i];break;}
      }
    }
    if (target === start) return;
    target = start;
    route.fill(-1);
    route[start] = queue[0] = start;
    let end = 1;
    for (let i=0;i<end;i++) {
      const a = queue[i];
      for (let k=0;k<dirs.length;k++) {
        const b = a+dirs[k], dx = b%w-a%w;
        if (!open[b] || route[b]>=0 || Math.abs(dx)>1) continue;
        if (k>=4 && !(open[a+dx] && open[b-dx])) continue;
        route[b] = a;
        queue[end++] = b;
      }
    }
  }
  flood();
  // Route 1 gait. Only forward travel advances a foot, never time or a sideways shove.
  const reactions=room.reactions;
  const capacity=MAX_BILLS;
  const gait=createWalk(T,geo,capacity);
  const mat = patchCleanFinish(gait.material(new T.MeshToonMaterial({
    map:geo.userData.crowdMap||null, vertexColors:!geo.userData.crowdMap, side:T.DoubleSide, gradientMap:toonSteps
  })), {rim:true,key:geo.userData.crowdMap?'medical-bill':'bill-table-walk'});
  const billMesh = new T.InstancedMesh(geo,mat,capacity);
  billMesh.customDepthMaterial = gait.material(new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking}));
  const box = new T.Box3().setFromBufferAttribute(geo.attributes.position);
  const swarmScale = BILL_H/(box.max.y-box.min.y);
  const cycle = swarmScale*gait.cycle;
  billMesh.castShadow = true;
  billMesh.frustumCulled = false;
  const spam=createSpamMotion(T,phones,capacity,!!reactions);
  const phoneMesh=new T.InstancedMesh(phones,patchCleanFinish(spam.material(new T.MeshToonMaterial({
    map:phones.userData.crowdMap,side:T.DoubleSide,gradientMap:toonSteps
  })),{rim:true,key:'spam-motion'}),capacity);
  phoneMesh.customDepthMaterial=spam.material(new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking}));
  phoneMesh.castShadow=true;
  phoneMesh.frustumCulled=false;
  const donut=createDonutMotion(T,donuts,capacity,!!reactions);
  const donutMesh=new T.InstancedMesh(donuts,patchCleanFinish(donut.material(new T.MeshToonMaterial({
    map:donuts.userData.crowdMap,side:T.DoubleSide,gradientMap:toonSteps
  })),{key:'donut-motion'}),capacity);
  donutMesh.customDepthMaterial=donut.material(new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking}));
  donutMesh.castShadow=true;
  donutMesh.frustumCulled=false;
  const group=new T.Group();
  group.add(billMesh,phoneMesh,donutMesh);
  if (reactions) reactions.bind(group.children);
  scene.add(group);
  // The other office villains and party guests, one textured draw per type (villains.js). Kept outside group,
  // whose children the title, opening and reactions code index as Bill, phone and donut.
  const villains=models.villains ? createVillainCrowd(room,models.villains,capacity) : null;
  const M=OFFICE.phoneMotion;
  // The source GLB is already shorter. Normalize before applying the gameplay size.
  const phoneScale=BILL_H/new T.Box3().setFromBufferAttribute(phones.attributes.position).max.y;
  function bindSurfaces(){
    if(!reactions)return;
    reactions.register('bill',billMesh,swarmScale);
    reactions.register('spamCall',phoneMesh,phoneScale);
    reactions.register('snackAttack',donutMesh,swarmScale);
  }
  bindSurfaces();
  const motion=createOfficeMotion(room,hero);
  const head = new Int32Array(w*h), next = new Int16Array(MAX_BILLS);
  const reach = Math.ceil(body.spacing/cell);
  function chase(dt) {
    flood();
    motion.tick(dt);
    if (villains) villains.tick(dt);
    head.fill(-1);
    for (let i=0;i<bills.length;i++) {
      const b = bills[i];
      if (b.dying || b.isBoss || b.conga) continue; // step 13: bosses.js moves the boss and its conga line
      const a = index(b);
      b.cell=a; next[i] = head[a]; head[a] = i;
    }
    const blend = 1-Math.exp(-dt/nav.blend);
    for (let i=0;i<bills.length;i++) {
      const b = bills[i];
      if (b.dying || b.isBoss || b.conga) continue;
      if(b.reboot>0){b.reboot-=dt;continue;}
      const a = b.cell;
      let dest = route[a];
      if (dest<0) {
        // A continuous position can round onto a blocked cell.
        for (let k=0;k<dirs.length;k++) {
          const n = a+dirs[k];
          if (route[n]>=0 && Math.abs(n%w-a%w)<=1) { dest=n; break; }
        }
      }
      let dx = hero.x-b.x, dz = hero.z-b.z;
      if (dest>=0 && dest!==target && dx*dx+dz*dz>cell*cell*4) {
        // Look ahead along straight runs to soften grid turns.
        if (route[dest]-dest===dest-a) dest=route[dest];
        dx=xAt(dest)-b.x; dz=zAt(dest)-b.z;
      }
      const dist = Math.sqrt(dx*dx+dz*dz);
      if (dist>BILL_R) { dx/=dist; dz/=dist; } else { dx=dz=0; }
      const phone=b.kind==='spamCall', wasRinging=b.ringing;
      motion.steer(b,dt,dx,dz);
      if (phone && wasRinging!==b.ringing) effects.ring(b,b.ringing);
      dx=b.vx;dz=b.vz;
      const gx=a%w, gz=Math.floor(a/w);
      for (let z=Math.max(0,gz-reach);z<=Math.min(h-1,gz+reach);z++)
        for (let x=Math.max(0,gx-reach);x<=Math.min(w-1,gx+reach);x++)
          for (let j=head[z*w+x];j>=0;j=next[j]) {
            if (j===i) continue;
            const ex=b.x-bills[j].x, ez=b.z-bills[j].z, d2=ex*ex+ez*ez;
            if (d2>0 && d2<body.spacing*body.spacing) {
              const push=nav.push/Math.sqrt(d2);
              dx+=ex*push; dz+=ez*push;
            }
          }
      const tactic=room.incidents?.steer(b,dt)||(b.elite&&room.chaos?.steer?.(b))||room.personality?.steer(b,dx,dz);
      if(tactic){dx=tactic.dx;dz=tactic.dz;}
      // The telegraphed line is locked even when the crowd pushes sideways.
      if (phone && b.charge) {dx=b.vx; dz=b.vz;}
      // Dec 15: Sticky Notes and Thermostat Wars hold a Bill in place; Out-of-Office slows it (weapons-more.js).
      const held=b.hold>0 && b.holdBorn===b.born, slowed=b.slowT>0 && b.slowBorn===b.born;
      if (held) b.hold-=dt;
      if (slowed) b.slowT-=dt;
      const scale=held ? 0 : dt*(tactic?.speed??b.stride)/pixels/Math.max(1,Math.sqrt(dx*dx+dz*dz))*(slowed?b.slow:1);
      // Step 4: stagger through the normal gait and collision path.
      const launched=room.combos?.move(b,dt);
      if(b.dying)continue;
      if (!launched&&b.stagger>0 && b.staggerBorn===b.born) {
        const t=Math.min(dt,b.stagger);
        move(b,b.radius,b.sx*t,b.sz*t); b.stagger-=t;
      } else if(!launched) {
        const ox=b.x,oz=b.z;
        move(b,b.radius,dx*scale,dz*scale);
        if(tactic?.dash&&scale>0&&(b.x-ox)**2+(b.z-oz)**2<scale*scale*.8)room.incidents.stop(b);
        if(b.size>=1.16&&scale>0)room.combos?.bulldoze(b);
        if ((b.charge || b.kind==='mathWorksheet') && scale>0 &&
            ((b.x-ox)**2+(b.z-oz)**2<scale*scale*.12 || b.life>6500 && b.charge)) {
          b.spent=true;b.charge=false;b.orbit=0;
        }
      }
      const follow=b.ringing ? 1 : blend;
      const mx=(b.x-b.px)*follow, mz=(b.z-b.pz)*follow;
      b.px+=mx; b.pz+=mz;
      const hx=hero.x-b.px,hz=hero.z-b.pz;
      if (phone && (b.charge || b.ringing)) b.face=Math.PI/2-b.angle;
      else if(tactic?.dash)b.face=Math.atan2(dx,dz);
      else if (hx*hx+hz*hz>BILL_R*BILL_R) {
        // Shortest turn without three extra trig evaluations per enemy.
        const diff=Math.atan2(hx,hz)-b.face, limit=nav.turn*dt;
        const turn=diff-2*Math.PI*Math.round(diff/(2*Math.PI));
        b.face+=T.MathUtils.clamp(turn*blend,-limit,limit);
      }
      const travel=mx*Math.sin(b.face)+mz*Math.cos(b.face);
      const period=b.kind==='lawnMower' ? 2*Math.PI*.137*BILL_H :
        phone ? phoneScale*(b.charge?M.dashCycle:M.creepCycle) : cycle;
      if (!b.ringing) b.phase=(b.phase+(phone?Math.max(0,travel):travel)/(period*b.size))%1;
      if (b.kind==='snackAttack') {
        const d2=hx*hx+hz*hz;
        if (d2>4) b.lunge=0;
        else if (b.lunge>0 || d2<2.25) b.lunge=Math.min(.48,b.lunge+dt);
      }
      b.flash-=dt;
    }
  }
  const transform = new T.Matrix4(), tint = new T.Color(), white = new T.Color(1, 1, 1), hit = new T.Color(1, 0.55, 0.48);
  // Pack each species densely, independent of the order of the simulation slots.
  const colors={bill:white,lateFee:room.col(room.P.russet)};
  for (const wave of spawn.waves) for (const [kind] of wave.mix) {
    if (!colors[kind]) colors[kind]=room.col(OFFICE[kind].tint);
  }
  const ghost=room.col(0x526078), warning=room.col(0xf2d7a1);
  function draw(cast=bills) {
    let n=0,m=0,k=0;
    if (villains) villains.begin();
    for (let i=0;i<cast.length;i++) {
      const b=cast[i];
      if (b.isBoss||b.lead&&(room.departmentCast?.replaces(b)||room.leadCast?.replaces(b)))continue;
      if (villains && villains.has(b.kind)) {villains.pose(b,hero);continue;}
      const phone=b.kind==='spamCall', snack=b.kind==='snackAttack';
      const slot=snack?k++:phone?m++:n++, target=snack?donutMesh:phone?phoneMesh:billMesh;
      if (snack) donut.pose(slot,b);
      else if (phone) spam.pose(slot,b);
      else gait.pose(slot,b.phase);
      if (reactions) {
        reactions.draw(target,slot,b,(phone?phoneScale:swarmScale)*b.size);
        continue;
      }
      tint.copy(b.flash>0 ? hit : phone || snack ? white : b.ghost ? ghost : b.typing||b.ringing ? warning : b.tint || colors[b.kind] || white);
      if(b.stageTint)tint.multiplyScalar(b.stageTint);
      let scale = (phone?phoneScale:swarmScale)*b.size;
      if (b.dying && !b.fee && !snack) {
        const {pop,swell}=OFFICE.mix;
        const rise=T.MathUtils.clamp((b.t-swell)/(pop-swell),0,1);
        scale*=1+.32*rise;
        if (!phone) tint.setScalar(12);
      }
      // Keep the simple yaw path except when rolling around the body centre.
      const c=Math.cos(b.face)*scale, s=Math.sin(b.face)*scale;
      const roll=b.dying ? (b.fee ? 2*Math.PI*b.t/b.popAt : 0) : b.roll;
      if (phone && b.dying) {
        const squash=1-.27*Math.sin(Math.PI*b.t/b.popAt);
        transform.set(c,0,s,b.px, 0,scale*squash,0,0, -s,0,c,b.pz, 0,0,0,1);
      } else if (roll) {
        const x=Math.cos(roll), y=Math.sin(roll), h=BILL_H*b.size/2;
        transform.set(c*x,-c*y,s,b.px+c/scale*y*h,
          scale*y,scale*x,0,h*(1-x), -s*x,s*y,c,b.pz-s/scale*y*h, 0,0,0,1);
      } else transform.set(c,0,s,b.px, 0,scale,0,0, -s,0,c,b.pz, 0,0,0,1);
      target.setMatrixAt(slot,transform);
      target.setColorAt(slot,tint);
    }
    upload(billMesh,gait,n);
    upload(phoneMesh,spam,m);
    upload(donutMesh,donut,k);
    if (villains) villains.end();
  }
  function upload(batch,motion,count) {
    batch.count=count;
    batch.visible=count>0;
    if (!count) return;
    motion.upload(count);
    batch.instanceMatrix.needsUpdate=batch.instanceColor.needsUpdate=true;
  }
  for(const batch of group.children) {
    batch.setColorAt(0,white);
    batch.instanceColor.setUsage(T.DynamicDrawUsage);
    batch.instanceMatrix.setUsage(T.DynamicDrawUsage);
  }
  // Reuse the motion buffers owned by the pose writers, including the depth pass.
  // Both tiers have identical heights and pivots, so scale and stride stay fixed.
  function setModels(models) {
    group.children.forEach((batch,i)=>{
      const next=models[i];
      for (const [name,attr] of Object.entries(batch.geometry.attributes)) {
        if (attr.isInstancedBufferAttribute) next.setAttribute(name,attr);
      }
      batch.geometry=next;
      if (next.userData.crowdMap) batch.material.map=next.userData.crowdMap;
    });
    bindSurfaces();
    if (villains && models.villains) villains.setModels(models.villains);
  }
  // An opened age gate frees new floor: rebuild the open map and re-flood (Claude, Dec 14).
  function refresh(reset=false) {
    // Only gate rectangles can change. Recheck their padded cells together.
    for (let j=0;j<room.gates.length;j++) {
      const g=room.gates[j];
      if (!reset && (!g.open || g._routed)) continue;
      const x0=Math.floor((g.x-g.w/2-BILL_R-left)/cell), x1=Math.ceil((g.x+g.w/2+BILL_R-left)/cell);
      const z0=Math.floor((g.z-g.d/2-BILL_R-top)/cell), z1=Math.ceil((g.z+g.d/2+BILL_R-top)/cell);
      for (let z=z0;z<=z1;z++) for (let x=x0;x<=x1;x++) {
        const i=z*w+x;
        open[i]=free(xAt(i),zAt(i),BILL_R);
      }
    }
    target = -1; flood();
  }
  // Step 13 Stage B: the Reorg's desks moved. Recheck the cells under a box and re-flood.
  function refreshArea(x0,z0,x1,z1) {
    const a0=Math.max(0,Math.floor((x0-BILL_R-left)/cell)), a1=Math.min(w-1,Math.ceil((x1+BILL_R-left)/cell));
    const c0=Math.max(0,Math.floor((z0-BILL_R-top)/cell)), c1=Math.min(h-1,Math.ceil((z1+BILL_R-top)/cell));
    for (let z=c0;z<=c1;z++) for (let x=a0;x<=a1;x++) {const i=z*w+x; open[i]=free(xAt(i),zAt(i),BILL_R);}
    target = -1; flood();
  }
  // Step 13: the next waypoint toward Artie on the shared route map (bosses walk around desks too).
  const way={x:0,z:0};
  function toward(b) {
    const a=index(b);
    let dest=route[a];
    if (dest<0) for (let k=0;k<dirs.length;k++) {const n=a+dirs[k]; if (route[n]>=0 && Math.abs(n%w-a%w)<=1) {dest=n;break;}}
    if (dest<0 || dest===target || (hero.x-b.x)**2+(hero.z-b.z)**2<cell*cell*4) {way.x=hero.x;way.z=hero.z;return way;}
    if (route[dest]>=0 && route[dest]-dest===dest-a) dest=route[dest];
    way.x=xAt(dest); way.z=zAt(dest); return way;
  }
  return {mesh: group, villains: villains && villains.mesh, setModels, draw, chase, refresh, refreshArea, toward, cycle, reachable: (b,r=BILL_R) => route[index(b)]>=0 && free(b.x,b.z,r)};
};
