// Dev free camera (Dec 14, Rami's pick): ?dev=1 only. F or the Free cam button freezes the
// shift and lets you orbit, pan and zoom anywhere to inspect rooms and art. Players keep Close/Wide.
// Mouse: drag orbits, Shift-drag or right-drag pans, wheel zooms.
// Touch: one finger orbits, two fingers pinch to zoom and drag to pan. Q/E turn 90°, R resets.
function createFreeCam({camera,room,look,hero,sin,height,canUse,onToggle}) {
  const T=THREE, D=60, ISO=-Math.PI/4, PITCH=Math.asin(sin);
  let on=false, yaw=ISO, pitch=PITCH, zoom=1;
  const target=new T.Vector3();
  const pointers=new Map();
  let pinch=0, mid=null;
  function reset() { yaw=ISO; pitch=PITCH; zoom=1; target.set(hero.x,height,hero.z); }
  function toggle(value=!on) {
    on=value;
    if (on) reset();
    else { camera.zoom=1; camera.updateProjectionMatrix(); pointers.clear(); }
    onToggle(on);
  }
  function apply() {
    const c=Math.cos(pitch);
    camera.position.set(target.x+D*c*Math.sin(yaw),target.y+D*Math.sin(pitch),target.z+D*c*Math.cos(yaw));
    camera.lookAt(target);
    camera.zoom=zoom; camera.updateProjectionMatrix();
    room.follow(target.x,target.z);
  }
  // Move the target in screen space so a drag tracks the finger.
  function pan(dx,dy) {
    const unit=2*camera.top/zoom/innerHeight;
    const right=new T.Vector3(Math.cos(yaw),0,-Math.sin(yaw));
    const ahead=new T.Vector3(-Math.sin(yaw),0,-Math.cos(yaw));
    target.addScaledVector(right,-dx*unit).addScaledVector(ahead,dy*unit/Math.max(.2,Math.sin(pitch)));
  }
  function orbit(dx,dy) {
    yaw-=dx*.006;
    pitch=Math.min(1.5,Math.max(.12,pitch+dy*.004));
  }
  const zoomBy=f=>{zoom=Math.min(8,Math.max(.25,zoom*f));};
  const mine=e=>on && !e.target.closest('button,#tools,#perf-link');
  addEventListener('pointerdown',e=>{
    if (!mine(e)) return;
    e.stopImmediatePropagation(); e.preventDefault();
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,pan:e.shiftKey||e.button===2});
  },{capture:true});
  addEventListener('pointermove',e=>{
    if (!on || !pointers.has(e.pointerId)) return;
    e.stopImmediatePropagation(); e.preventDefault();
    const p=pointers.get(e.pointerId), dx=e.clientX-p.x, dy=e.clientY-p.y;
    p.x=e.clientX; p.y=e.clientY;
    if (pointers.size===1) { if (p.pan) pan(dx,dy); else orbit(dx,dy); return; }
    const [a,b]=[...pointers.values()];
    const span=Math.hypot(a.x-b.x,a.y-b.y), centre={x:(a.x+b.x)/2,y:(a.y+b.y)/2};
    if (pinch) zoomBy(span/pinch);
    if (mid) pan(centre.x-mid.x,centre.y-mid.y);
    pinch=span; mid=centre;
  },{capture:true});
  const up=e=>{
    if (!pointers.has(e.pointerId)) return;
    e.stopImmediatePropagation(); pointers.delete(e.pointerId); pinch=0; mid=null;
  };
  addEventListener('pointerup',up,{capture:true});
  addEventListener('pointercancel',up,{capture:true});
  addEventListener('contextmenu',e=>{ if (on) e.preventDefault(); });
  addEventListener('wheel',e=>{
    if (!on) return;
    e.stopImmediatePropagation(); e.preventDefault();
    zoomBy(Math.exp(-e.deltaY*.0015));
  },{capture:true,passive:false});
  addEventListener('keydown',e=>{
    if (e.repeat || e.target.closest?.('input,textarea')) return;
    const k=e.key.toLowerCase();
    if (k==='f') { if (on || canUse()) toggle(); e.stopImmediatePropagation(); return; }
    if (!on) return;
    if (k==='q') yaw+=Math.PI/2; else if (k==='e') yaw-=Math.PI/2; else if (k==='r') reset(); else return;
    e.stopImmediatePropagation();
  },{capture:true});
  return {toggle,apply,get on(){return on;}};
}
