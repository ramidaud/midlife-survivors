// Step 6. Special movement steers through the same collision and gait code as Bills.
// At furniture, a missed charge or a blocked orbit returns to the route map.
window.createOfficeMotion=function(room,h) {
  const {pixels,groupChat:G,threeAmThought:T,spamCall:S,backTwinge:B,mathWorksheet:M}=OFFICE;
  const projected=new THREE.Vector3();
  const pings=h.pings=Array.from({length:64},()=>({x:0,z:0,dx:0,dz:0,left:0}));
  let cursor=0;
  function ping(b) {
    projected.set(b.x,.75,b.z).project(room.camera);
    if (Math.abs(projected.x)>.93 || Math.abs(projected.y)>.85) return false;
    const p=pings[cursor];
    cursor=(cursor+1)%pings.length;
    const a=b.aimPing??Math.atan2(h.z-b.z,h.x-b.x);
    p.audit=false;p.x=b.x;p.z=b.z;p.left=G.pingLifeMs/1000;
    p.dx=Math.cos(a)*G.pingSpeed/pixels;p.dz=Math.sin(a)*G.pingSpeed/pixels;
    return true;
  }
  function tick(dt) {
    h.messageHit=false;
    for (let i=0;i<pings.length;i++) {
      const p=pings[i];
      if (p.left<=0) continue;
      p.left-=dt;p.x+=p.dx*dt;p.z+=p.dz*dt;
      if (!room.free(p.x,p.z,.055)) p.left=0;
      else if ((p.x-h.x)**2+(p.z-h.z)**2<.38*.38) {
        h.messageHit=true;h.messageSource=p;p.left=0;
      }
    }
  }
  function steer(b,dt,dx,dz) {
    const kind=b.kind;
    if (kind==='bill'||kind==='lateFee'||kind==='snackAttack'||kind==='officeGossip') {
      b.vx=dx;b.vz=dz;return;
    }
    const ms=b.life+=dt*1000;
    let speed=b.speed;
    if (kind==='spamCall' && ms>=S.ringAfterMs && !b.spent) {
      if (!b.ringing && !b.charge) {
        b.ringing=true;
        b.angle=Math.atan2(h.z-b.z,h.x-b.x);
      }
      if (ms<S.ringAfterMs+S.ringPauseMs) speed=0;
      else {b.ringing=false;b.charge=true;speed=S.dashSpeed;}
    } else if (kind==='backTwinge') {
      if (ms%(B.lungeMs+B.restMs)>B.lungeMs) speed=0;
    } else if (kind==='threeAmThought') {
      b.ghost=ms%(T.solidMs+T.ghostMs)>=T.solidMs;
      if (b.ghost) speed=T.ghostSpeed;
      const w=2*Math.PI*T.weaveHz, side=Math.cos(b.offset+w*ms/1000)*T.weavePx*w;
      const forward=dx;
      dx-=dz*side/speed;dz+=forward*side/speed;
      speed=Math.hypot(speed,side);
    } else if (kind==='groupChat') {
      const dist=Math.hypot(h.x-b.x,h.z-b.z)*pixels;
      const keep=Math.max(150,Math.min(G.keepDistance,Math.min(room.camera.right,room.camera.top)*pixels*.72));
      if (dist<keep-40) {dx=-dx;dz=-dz;}
      else if (dist<=keep+40) {const x=dx;dx=dz;dz=-x;speed*=.8;}
      b.typing=ms>=b.nextPing-G.typingMs;
      if(room.incidents&&b.typing&&b.aimPing==null)b.aimPing=Math.atan2(h.z-b.z,h.x-b.x);
      if(ms>=b.nextPing){
        b.nextPing=ms+(ping(b)?G.fireEveryMs:300);
        b.aimPing=null;b.typing=false;
      }
    } else if (kind==='mathWorksheet' && b.orbit>0) {
      b.orbit=Math.max(0,b.orbit-M.closeInPerSec*dt/pixels);
      b.angle+=M.spinPerSec*dt*(b.offset<Math.PI?-1:1);
      const x=h.x-b.x-Math.cos(b.angle)*b.orbit, z=h.z-b.z-Math.sin(b.angle)*b.orbit;
      const d=Math.hypot(x,z);
      if (d>.001) {dx=x/d;dz=z/d;speed=Math.min(speed,d*5*pixels);}
    }
    if (b.charge) {dx=Math.cos(b.angle);dz=Math.sin(b.angle);}
    b.vx=dx;b.vz=dz;b.stride=speed;
  }
  return {steer,tick};
};
