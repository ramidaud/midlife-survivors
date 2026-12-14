// One shared route map. Flood from Artie's cell only when he crosses a grid line.
window.createCrowd = function(room, src, hero, bills) {
  const {scene, bounds, free, move, patchCleanFinish, toonSteps} = room;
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
  let mesh;
  src.traverse(o => { if (o.isMesh && !mesh) mesh = o; });
  const geo = mesh.geometry.clone();
  const gait=createWalk(T,geo,MAX_BILLS);
  const mat = patchCleanFinish(gait.material(new T.MeshToonMaterial({
    vertexColors:true, side:T.DoubleSide, gradientMap:toonSteps
  })), {rim:true,key:'bill-table-walk'});
  const billMesh = new T.InstancedMesh(geo,mat,MAX_BILLS);
  billMesh.customDepthMaterial = gait.material(new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking}));
  const box = new T.Box3().setFromBufferAttribute(geo.attributes.position);
  const swarmScale = BILL_H/(box.max.y-box.min.y);
  const walk = BillSwarmMotion.settings.walk, cycle = swarmScale*walk.stride/walk.duty;
  billMesh.castShadow = true;
  billMesh.frustumCulled = false;
  scene.add(billMesh);
  const motion=createOfficeMotion(room,hero);
  const head = new Int32Array(w*h), next = new Int16Array(MAX_BILLS);
  const reach = Math.ceil(body.spacing/cell);
  function chase(dt) {
    flood();
    motion.tick(dt);
    head.fill(-1);
    for (let i=0;i<bills.length;i++) {
      const b = bills[i];
      if (b.dying) continue;
      const a = index(b);
      b.cell=a; next[i] = head[a]; head[a] = i;
    }
    const blend = 1-Math.exp(-dt/nav.blend);
    for (let i=0;i<bills.length;i++) {
      const b = bills[i];
      if (b.dying) continue;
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
      motion.steer(b,dt,dx,dz);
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
      const scale=dt*b.stride/pixels/Math.max(1,Math.sqrt(dx*dx+dz*dz));
      // Step 4: stagger through the normal gait and collision path.
      if (b.stagger>0 && b.staggerBorn===b.born) {
        const t=Math.min(dt,b.stagger);
        move(b,b.radius,b.sx*t,b.sz*t); b.stagger-=t;
      } else {
        const ox=b.x,oz=b.z;
        move(b,b.radius,dx*scale,dz*scale);
        if ((b.charge || b.kind==='mathWorksheet') && scale>0 &&
            ((b.x-ox)**2+(b.z-oz)**2<scale*scale*.12 || b.life>6500 && b.charge)) {
          b.spent=true;b.charge=false;b.orbit=0;
        }
      }
      const mx=(b.x-b.px)*blend, mz=(b.z-b.pz)*blend;
      b.px+=mx; b.pz+=mz;
      const hx=hero.x-b.px,hz=hero.z-b.pz;
      if (hx*hx+hz*hz>BILL_R*BILL_R) {
        // Shortest turn without three extra trig evaluations per enemy.
        const diff=Math.atan2(hx,hz)-b.face, limit=nav.turn*dt;
        const turn=diff-2*Math.PI*Math.round(diff/(2*Math.PI));
        b.face+=T.MathUtils.clamp(turn*blend,-limit,limit);
      }
      b.phase=(b.phase+(mx*Math.sin(b.face)+mz*Math.cos(b.face))/(cycle*b.size))%1;
      b.flash-=dt;
    }
  }
  const transform = new T.Matrix4(), tint = new T.Color(), white = new T.Color(1, 1, 1), hit = new T.Color(1, 0.55, 0.48);
  // Step 3. One shared mesh, including splits and pinwheel defeats.
  const colors={bill:white,lateFee:room.col(room.P.russet)};
  for (const wave of spawn.waves) for (const [kind] of wave.mix) {
    if (!colors[kind]) colors[kind]=room.col(OFFICE[kind].tint);
  }
  const ghost=room.col(0x526078), warning=room.col(0xf2d7a1);
  function draw() {
    for (let i = 0; i < bills.length; i++) {
      const b = bills[i];
      gait.pose(i,b.phase);
      tint.copy(b.flash>0 ? hit : b.ghost ? ghost : b.typing||b.ringing ? warning : colors[b.kind]);
      let scale = swarmScale*b.size;
      if (b.dying && !b.fee) {
        const {pop,swell}=OFFICE.mix;
        const rise=T.MathUtils.clamp((b.t-swell)/(pop-swell),0,1);
        scale*=1+.32*rise;
        tint.setScalar(12);
      }
      // Keep the simple yaw path except when rolling around the body centre.
      const c=Math.cos(b.face)*scale, s=Math.sin(b.face)*scale;
      const roll=b.dying ? (b.fee ? 2*Math.PI*b.t/b.popAt : 0) : b.roll;
      if (roll) {
        const x=Math.cos(roll), y=Math.sin(roll), h=BILL_H*b.size/2;
        transform.set(c*x,-c*y,s,b.px+c/scale*y*h,
          scale*y,scale*x,0,h*(1-x), -s*x,s*y,c,b.pz-s/scale*y*h, 0,0,0,1);
      } else transform.set(c,0,s,b.px, 0,scale,0,0, -s,0,c,b.pz, 0,0,0,1);
      billMesh.setMatrixAt(i,transform);
      billMesh.setColorAt(i,tint);
    }
    billMesh.count=bills.length;
    gait.upload(bills.length);
    billMesh.instanceMatrix.needsUpdate=billMesh.instanceColor.needsUpdate=true;
  }
  billMesh.setColorAt(0,white);
  billMesh.instanceColor.setUsage(T.DynamicDrawUsage);
  billMesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  // An opened age gate frees new floor: rebuild the open map and re-flood (Claude, Dec 14).
  function refresh() {
    // Only gate rectangles can change. Recheck their padded cells together.
    for (let j=0;j<room.gates.length;j++) {
      const g=room.gates[j];
      if (!g.open || g._routed) continue;
      const x0=Math.floor((g.x-g.w/2-BILL_R-left)/cell), x1=Math.ceil((g.x+g.w/2+BILL_R-left)/cell);
      const z0=Math.floor((g.z-g.d/2-BILL_R-top)/cell), z1=Math.ceil((g.z+g.d/2+BILL_R-top)/cell);
      for (let z=z0;z<=z1;z++) for (let x=x0;x<=x1;x++) {
        const i=z*w+x;
        open[i]=free(xAt(i),zAt(i),BILL_R);
      }
    }
    target = -1; flood();
  }
  return {mesh: billMesh, draw, chase, refresh, reachable: (b,r=BILL_R) => route[index(b)]>=0 && free(b.x,b.z,r)};
};
