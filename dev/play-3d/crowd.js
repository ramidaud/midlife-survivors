// One shared route map. Flood from Artie's cell only when he crosses a grid line.
window.createCrowd = function(room, src, hero, bills) {
  const {scene, bounds, free, move, patchCleanFinish, toonSteps} = room;
  const {body, navigation:nav, spawn, pixels, bill} = OFFICE;
  const T = THREE, MAX_BILLS = spawn.max, BILL_H = body.bill, BILL_R = body.billRadius;
  const cell = nav.cell, left = bounds.x0, top = bounds.z0;
  const w = Math.floor((bounds.x1-left)/cell)+1, h = Math.floor((bounds.z1-top)/cell)+1;
  const open = new Uint8Array(w*h), route = new Int16Array(w*h), queue = new Int16Array(w*h);
  const xAt = i => left + (i%w)*cell, zAt = i => top + Math.floor(i/w)*cell;
  const index = a => Math.min(w-1, Math.round((a.x-left)/cell)) + w*Math.min(h-1, Math.round((a.z-top)/cell));
  for (let i=0;i<open.length;i++) open[i] = free(xAt(i),zAt(i),BILL_R);
  const dirs = [1,-1,w,-w,w+1,w-1,1-w,-1-w];
  let target = -1;
  function flood() {
    let start = index(hero);
    if (!open[start]) start += dirs.find(d => open[start+d]) || 0;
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
  const u = {time:{value:0}, mode:{value:1}};
  let mesh;
  src.traverse(o => { if (o.isMesh && !mesh) mesh = o; });
  const geo = mesh.geometry.clone();
  const phase = new T.InstancedBufferAttribute(new Float32Array(MAX_BILLS),1).setUsage(T.DynamicDrawUsage);
  geo.setAttribute('aBillPhase',phase);
  const mat = patchCleanFinish(BillSwarmMotion.makeMaterial(T, new T.MeshToonMaterial({
    vertexColors:true, side:T.DoubleSide, gradientMap:toonSteps
  }),u), {rim:true,key:'bill-walk'});
  const billMesh = new T.InstancedMesh(geo,mat,MAX_BILLS);
  billMesh.customDepthMaterial = BillSwarmMotion.makeMaterial(T,new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking}),u);
  const box = new T.Box3().setFromBufferAttribute(geo.attributes.position);
  const swarmScale = BILL_H/(box.max.y-box.min.y);
  const walk = BillSwarmMotion.settings.walk, cycle = swarmScale*walk.stride/walk.duty;
  billMesh.castShadow = true;
  billMesh.frustumCulled = false;
  scene.add(billMesh);
  const head = new Int16Array(w*h), next = new Int16Array(MAX_BILLS);
  const reach = Math.ceil(body.spacing/cell);
  function chase(dt) {
    flood();
    head.fill(-1);
    for (let i=0;i<bills.length;i++) {
      const b = bills[i];
      if (b.dying) continue;
      const a = index(b);
      next[i] = head[a]; head[a] = i;
    }
    const blend = 1-Math.exp(-dt/nav.blend);
    for (let i=0;i<bills.length;i++) {
      const b = bills[i];
      if (b.dying) continue;
      const a = index(b);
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
      const dist = Math.hypot(dx,dz);
      if (dist>BILL_R) { dx/=dist; dz/=dist; } else { dx=dz=0; }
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
      const scale=dt*bill.speed/pixels/Math.max(1,Math.hypot(dx,dz));
      move(b,BILL_R,dx*scale,dz*scale);
      const mx=(b.x-b.px)*blend, mz=(b.z-b.pz)*blend;
      b.px+=mx; b.pz+=mz;
      const hx=hero.x-b.px,hz=hero.z-b.pz;
      if (hx*hx+hz*hz>BILL_R*BILL_R) {
        const diff=Math.atan2(hx,hz)-b.face, limit=nav.turn*dt;
        b.face+=T.MathUtils.clamp(Math.atan2(Math.sin(diff),Math.cos(diff))*blend,-limit,limit);
      }
      b.phase=(b.phase+(mx*Math.sin(b.face)+mz*Math.cos(b.face))/cycle)%1;
      b.flash-=dt;
    }
  }
  const dummy = new T.Object3D(), tint = new T.Color(), white = new T.Color(1, 1, 1), hit = new T.Color(1, 0.55, 0.48);
  function draw() {
    for (let i = 0; i < bills.length; i++) {
      const b = bills[i];
      let sx = 1, sy = 1, wob = 0;
      phase.setX(i,b.phase); tint.copy(b.flash>0 ? hit : white);
      if (b.dying) {
        const t = b.t, s = b.style;
        tint.copy(hit);
        if (s === 'tears') { wob = Math.sin(t * 40) * 0.08; sy = 1 - 0.25 * Math.min(1, t / b.hold); sx = 1 + 0.08 * Math.sin(t * 25); if (t > b.hold - 0.12) { const q = (t - (b.hold - 0.12)) / 0.12; sy *= 1 - q * 0.85; sx *= 1 + q * 0.5; } }
        else {
          // flinch up for a beat, then pancake
          const q = Math.min(1, t / Math.max(0.01, b.hold));
          if (q < 0.35) { sy = 1 + 0.25 * (q / 0.35); sx = 1 - 0.1 * (q / 0.35); }
          else { const k = (q - 0.35) / 0.65; sy = 1.25 - 1.12 * k; sx = 0.9 + 0.75 * k; }
        }
      }
      dummy.position.set(b.px, 0, b.pz); dummy.rotation.set(0, b.face + wob, 0);
      dummy.scale.set(swarmScale * sx, swarmScale * sy, swarmScale * sx); dummy.updateMatrix();
      billMesh.setMatrixAt(i, dummy.matrix); billMesh.setColorAt(i, tint);
    }
    billMesh.count=bills.length;
    phase.needsUpdate=billMesh.instanceMatrix.needsUpdate=billMesh.instanceColor.needsUpdate=true;
  }
  billMesh.setColorAt(0,white);
  billMesh.instanceColor.setUsage(T.DynamicDrawUsage);
  billMesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  return {draw, chase, reachable: b => route[index(b)]>=0 && free(b.x,b.z,BILL_R)};
};
