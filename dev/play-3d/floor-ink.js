// Project the actual attack footprint. The enamel inlay advances along
// its perimeter like a clock, never across the playable centre.
const floorInk=(()=>{
  const tau=2*Math.PI,outline='#241729',paper='#fff1d1',red='#ff5146';
  function line(c,ink,width){
    c.lineWidth=width;c.strokeStyle=ink;c.stroke();
  }
  function tip(c,x,y,a,r,ink){
    c.save();c.translate(x,y);c.rotate(a);c.lineJoin='round';
    c.beginPath();c.moveTo(r,0);c.lineTo(-r*.66,r*.72);
    c.lineTo(-r*.3,0);c.lineTo(-r*.66,-r*.72);c.closePath();
    line(c,outline,2.7);c.fillStyle=ink;c.fill();c.restore();
  }
  function trace(c,project,x,z,r,u=1){
    for(let i=0;i<=32*u;i++){
      const a=i*tau/32-Math.PI/2;
      const p=project(x+r*Math.cos(a),z+r*Math.sin(a),.11);
      if(i===0)c.moveTo(...p);else c.lineTo(...p);
    }
    if(u===1)c.closePath();
  }
  function circle(c,project,x,z,r,hole,u,fired,inside){
    c.save();
    const late=u>.77;
    c.globalAlpha*=fired?.53:inside||late?1:.84;
    c.beginPath();trace(c,project,x,z,r);
    if(hole)trace(c,project,x,z,hole);
    c.fillStyle=fired?'#ffb96432':inside?late?'#ff302539':'#ff36261f':'#ff362611';
    c.fill('evenodd');line(c,outline,inside?3.8:2.7);line(c,fired?paper:red,inside?2.3:1.55);
    if(!fired){
      c.beginPath();trace(c,project,x,z,r,u);line(c,paper,inside?1.35:.88);
      if(hole){c.beginPath();trace(c,project,x,z,hole);line(c,'#91ffdb',1.7);}
    }
    c.restore();
  }
  function lane(c,project,x,z,dx,dz,len,half,u,ink=red,fired=false,calm=false){
    if(len<.1)return;
    const at=(d,s)=>project(x+d*dx-dz*s,z+d*dz+dx*s,.11);
    const p=at(0,-half),q=at(len,-half),a=at(len,half),b=at(0,half);
    c.save();c.globalAlpha*=fired?.56:.86+.14*u;
    c.lineJoin='round';c.beginPath();c.moveTo(...p);c.lineTo(...q);c.lineTo(...a);c.lineTo(...b);c.closePath();
    c.fillStyle=fired?'#ffc0633b':u>.78?'#ff39232c':'#ff402018';c.fill();
    line(c,outline,3);line(c,ink,1.55);
    if(!fired){
      c.beginPath();c.moveTo(...p);c.lineTo(...at(len*u,-half));c.moveTo(...b);c.lineTo(...at(len*u,half));line(c,paper,1);
      const point=at(len*(calm?.77:.55+.32*u),0);
      const pixels=Math.hypot(a[0]-q[0],a[1]-q[1]);
      if(Math.hypot(q[0]-p[0],q[1]-p[1])>34)
        tip(c,...point,Math.atan2(q[1]-p[1],q[0]-p[0]),Math.min(7,pixels*.28),u>.78?paper:ink);
    }
    c.restore();
  }
  // Let the floor grain show through overlapping spills. A single shared
  // mask gives the edge a few broken glints without another draw call.
  let mask;
  function wash(T){
    if(mask)return mask;
    const tile=document.createElement('canvas');
    tile.width=tile.height=128;
    const c=tile.getContext('2d'),g=c.createRadialGradient(64,64,0,64,64,64);
    g.addColorStop(0,'#545454');g.addColorStop(.79,'#999');
    g.addColorStop(.96,'#bbb');g.addColorStop(1,'#222');
    c.fillStyle=g;c.fillRect(0,0,128,128);
    c.strokeStyle='#fff';c.lineWidth=1.7;c.lineCap='round';
    for(const a of [.4,2.9,4.15,5.1]){
      c.beginPath();c.arc(64,64,59,a,a+.37);c.stroke();
    }
    return mask=new T.CanvasTexture(tile);
  }
  return {circle,lane,tip,wash};
})();
