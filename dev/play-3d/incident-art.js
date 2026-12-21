// Physical debris shares the room camera and depth buffer. Draw only attack
// information above the action, so a falling desk can't hide a warning.
function officeIncidentArt({room,hero,bills,crew,props,bursts,wet,prefs,ray}){
  const T=THREE,pi=Math.PI,pose=new T.Object3D(),color=new T.Color(),group=new T.Group();
  group.name='Office incidents';room.scene.add(group);
  const batches=[];
  function batch(geometry,capacity,material){
    const m=new T.InstancedMesh(geometry,material,capacity);
    // r128 allocates setColorAt's default buffer from the current draw
    // count, which is zero before the first burst.
    m.instanceColor=new T.InstancedBufferAttribute(new Float32Array(capacity*3),3).setUsage(T.DynamicDrawUsage);
    m.frustumCulled=false;m.count=0;m.instanceMatrix.setUsage(T.DynamicDrawUsage);
    batches.push(m);group.add(m);return m;
  }
  const lit=new T.MeshToonMaterial({gradientMap:room.toonSteps});
  const chip=batch(new T.OctahedronGeometry(1),216,lit);
  const book=batch(new T.BoxGeometry(1,1,1),80,lit);
  const pool=batch(new T.CircleGeometry(1,24).rotateX(-pi/2),20,
    new T.MeshBasicMaterial({transparent:true,depthWrite:false,opacity:.39}));
  const tide=batch(new T.RingGeometry(.975,1,36).rotateX(-pi/2),8,
    new T.MeshBasicMaterial({transparent:true,depthWrite:false,opacity:.82}));
  function put(m,x,y,z,w,h,d,ink,rx=0,ry=0,rz=0){
    if(m.count>=m.instanceMatrix.count)return;
    pose.position.set(x,y,z);pose.scale.set(w,h,d);pose.rotation.set(rx,ry,rz);pose.updateMatrix();
    m.setColorAt(m.count,color.setHex(ink));m.setMatrixAt(m.count++,pose.matrix);
  }
  const covers=[0xb25643,0x609890,0xffe6b7,0x495a79];
  function matter(now){
    for(const m of batches)m.count=0;
    for(const p of props){
      if(!p.open||Math.abs(p.x-hero.x)+Math.abs(p.z-hero.z)>13)continue;
      const shelf=p.fragile==='shelf';
      for(let i=0;i<12;i++){
        const u=(i%6-2.5)*.16,a=2.4*i;
        const x=p.x+p.w*u+.21*Math.sin(a),z=p.z+p.d*u+.31*Math.cos(a);
        if(shelf)put(book,x,.045,z,.17,.055,.28,covers[i%4],0,a);
        else put(chip,x,.047,z,.064,.028,.17,i%3?0x86d0d8:0xf4fffa,0,a);
      }
    }
    for(const p of wet){
      const t=now-p.at,k=Math.min(1,4.4-t,prefs.motion?1:.35+t*2.3);
      put(pool,p.x,.034,p.z,k*1.95,1,k*1.9,0x35acdf);
      for(let i=0;i<4;i++){
        const a=i*1.6;
        put(pool,p.x+k*Math.cos(a)*1.44,.036,p.z+k*Math.sin(a)*1.46,k*.66,1,k*.61,0x89dfef);
      }
      put(tide,p.x,.043,p.z,2.05*k,1,2.05*k,0xb7f3ff);
    }
    if(!prefs.motion)for(const p of bursts){
      const t=now-p.at,shelf=p.kind==='shelf',water=p.kind==='water';
      for(let i=0;i<(shelf?16:32);i++){
        const a=i*2.4,u=(i%9-4)*.105,v=.7+(i%5)*.33,r=v*(1-Math.exp(-3*t));
        const x=p.x+p.w*u+r*Math.sin(a),z=p.z+p.d*u+r*Math.cos(a);
        const y=(water?.75:.45+i%7*.24)+(water?3.7:1.7)*v*t-7.9*t*t;
        if(y<=0)continue;
        if(shelf)put(book,x,y,z,.14,.29,.22,covers[i%4],t*6,a,t*5);
        else put(chip,x,y,z,.053,.14,.042,i%3?(water?0x44c0fb:0x9decef):0xffffff,water?a*.04:t*8,a,t*4);
      }
    }
    group.visible=false;
    for(const m of batches){
      m.visible=m.count>0;
      if(m.visible){group.visible=true;m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true;}
    }
  }

  const board=document.createElement('canvas'),c=board.getContext('2d'),v=new T.Vector3();
  board.style.cssText='pointer-events:none;position:absolute;inset:0;width:100%;height:100%;z-index:1';
  board.setAttribute('aria-hidden','true');document.querySelector('#screen').appendChild(board);
  const dark='#241d31',hot='#ff6251',paper='#fff4cd',gold='#ffbd52';
  let w,h,scale,litEdge;
  function project(x,z,y=0){
    v.set(x,y,z).project(room.camera);
    return [(1+v.x)*w/2,(1-v.y)*h/2];
  }
  function path(points,stroke,width,fill){
    c.beginPath();
    for(const p of points)c.lineTo(p[0],p[1]);
    if(fill){c.closePath();c.fillStyle=fill;c.fill();}
    if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke();}
  }
  function stripe(points,ink,width){
    path(points,dark,width+2.4);path(points,ink,width);
  }
  function lane(b,dx,dz,length,progress,width,ink){
    if(length<.28)return;
    const at=(u,s)=>project(b.x+u*dx-dz*s,b.z+u*dz+dx*s,.09);
    const outline=[at(0,-width),at(length,-width),at(length,width),at(0,width)];
    path(outline,'rgba(46,15,22,.78)',3.8,'rgba(184,34,35,.25)');
    path(outline,ink,1.7,'rgba(255,129,65,.08)');
    const stop=length*progress;
    path([outline[0],at(stop,-width),at(stop,width),outline[3]],null,0,'rgba(255,75,44,.28)');
    for(let u=.72;u<length;u+=.85){
      stripe([at(u-.22,-width*.62),at(u,0),at(u-.22,width*.62)],u<stop?paper:ink,2.3);
    }
  }
  function label(lead){
    const {b,max}=lead,[x,y]=project(b.px,b.pz,1.72);
    if(x<0||x>w||y<0||y>h)return;
    const name=b.lead==='audit'?'AUDITOR':'COLLECTIONS';
    c.save();c.translate(Math.max(58,Math.min(w-58,x)),Math.max(42,y));
    c.font='bold 12px "Atkinson Hyperlegible", sans-serif';c.textAlign='center';
    const r=c.measureText(name).width/2+12;
    path([[-r,-23],[r,-23],[r,-2],[r-5,3],[-r,3]],paper,1.1,'#20203a');
    c.fillStyle=paper;c.fillText(name,0,-9);
    c.fillStyle='#55465a';c.fillRect(-r+5,-5,2*r-10,4);
    c.fillStyle=gold;c.fillRect(-r+5,-5,(2*r-10)*Math.max(0,b.hp/max),4);
    c.restore();
  }
  function draw(time,blackout,leader){
    matter(time);
    board.hidden=false;
    const ratio=Math.min(devicePixelRatio,room.phone?1:1.5);
    if(innerWidth!==w||innerHeight!==h||ratio!==scale){
      w=innerWidth;h=innerHeight;scale=ratio;board.width=w*ratio;board.height=h*ratio;
      c.setTransform(ratio,0,0,ratio,0,0);c.lineJoin=c.lineCap='round';
      litEdge=c.createRadialGradient(w/2,h/2,Math.min(w,h)*.17,w/2,h/2,Math.max(w,h)*.55);
      litEdge.addColorStop(0,'rgba(12,21,45,0)');litEdge.addColorStop(1,'rgba(10,24,52,.62)');
    }
    c.clearRect(0,0,w,h);
    if(blackout>0){c.globalAlpha=Math.min(1,blackout);c.fillStyle=litEdge;c.fillRect(0,0,w,h);c.globalAlpha=1;}
    let lines=0,danger=0;
    for(const [b,q] of crew){
      if(b.dying||q.dash||q.role==='side'||q.role==='guard'||q.role==='rest')continue;
      const f=Math.min(1,(time-q.at)/(q.end-q.at));
      if(q.role==='fan'){
        for(const path of q.paths)lane(b,path.x,path.z,path.length,f,.22,hot);
      }else lane(b,q.dx,q.dz,q.length,f,b.radius+.28,hot);
      lines++;
    }
    for(const b of bills){
      if(b.isBoss||b.dying||b.ghost||b.reboot>0)continue;
      const d=(b.x-hero.x)**2+(b.z-hero.z)**2;
      if(d<1.8)danger++;
      if(lines>=1||d>32||!(b.ringing||b.typing))continue;
      const angle=b.ringing?b.angle:b.aimPing??Math.atan2(hero.z-b.z,hero.x-b.x),s=OFFICE.spamCall;
      const f=b.ringing?(b.life-s.ringAfterMs)/s.ringPauseMs:1-(b.nextPing-b.life)/OFFICE.groupChat.typingMs;
      const dx=Math.cos(angle),dz=Math.sin(angle);
      const length=ray(b,dx,dz,Math.sqrt(d)+.7,b.ringing?b.radius:.055);
      if(length<.28)continue;
      lane(b,dx,dz,length,Math.max(0,Math.min(1,f)),b.ringing?.45:.18,gold);
      lines++;
    }
    // Keep incoming chat and audit shots distinct from XP in dense volleys.
    for(const shot of hero.pings){
      if(shot.left<=0)continue;
      const [x,y]=project(shot.x,shot.z,.82);
      if(x<0||x>w||y<0||y>h)continue;
      // Outline the path behind the incoming shot. Keep its face readable.
      const [tx,ty]=project(shot.x-shot.dx*.12,shot.z-shot.dz*.12,.82);
      const a=Math.atan2(ty-y,tx-x);
      const tail=Math.max(10,.29*w*room.camera.zoom/(2*room.camera.right));
      c.beginPath();c.arc(x,y,tail,a-.72,a+.72);
      c.strokeStyle=dark;c.lineWidth=4;c.stroke();c.lineWidth=2;c.strokeStyle=hot;c.stroke();
    }
    document.body.classList.toggle('incoming',lines>0);
    // The top and foot marks stay visible through foreground enemies.
    if(danger||lines||blackout){
      const [x,y]=project(hero.x,hero.z,1.98),[fx,fy]=project(hero.x,hero.z,.06);
      const ink=hero.mercy>0?'#9ef8e2':danger?gold:paper;
      path([[x-8,y-7],[x+8,y-7],[x,y+1]],dark,2,ink);
      const r=Math.max(11,w*.39/room.camera.right/Math.SQRT2);
      c.beginPath();c.ellipse(fx,fy,r,r*.68,0,.15*pi,.85*pi);
      c.strokeStyle=dark;c.lineWidth=5;c.stroke();c.lineWidth=2.6;c.strokeStyle=ink;c.stroke();
    }
    room.chaos?.overlay(c,project,w,h);
    if(leader&&!leader.b.dying)label(leader);
  }
  function hide(){document.body.classList.remove('incoming');board.hidden=true;group.visible=false;}
  return {hide,draw};
}
