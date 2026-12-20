// The same toon ramp and paper palette as the office. Four instanced
// batches cover switches, elite accessories, job props and fusion effects.
function officeChaosArt({room,hero,bills,prefs,stations,pools,blasts,waves,jobs,quote}){
  const T=THREE,pi=Math.PI,pose=new T.Object3D(),color=new T.Color(),group=new T.Group();
  group.name='Office machinery';room.scene.add(group);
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
  const book=batch(new T.BoxGeometry(1,1,1),260,lit);
  const pool=batch(new T.CircleGeometry(1,24).rotateX(-pi/2),72,
    new T.MeshBasicMaterial({transparent:true,depthWrite:false,opacity:.39}));
  const tide=batch(new T.RingGeometry(.975,1,36).rotateX(-pi/2),84,
    new T.MeshBasicMaterial({transparent:true,depthWrite:false,opacity:.82}));
  function put(m,x,y,z,w,h,d,ink,rx=0,ry=0,rz=0){
    if(m.count>=m.instanceMatrix.count)return;
    pose.position.set(x,y,z);pose.scale.set(w,h,d);pose.rotation.set(rx,ry,rz);pose.updateMatrix();
    m.setColorAt(m.count,color.setHex(ink));m.setMatrixAt(m.count++,pose.matrix);
  }
  const button=document.querySelector('#operate'),card=document.querySelector('#assignment'),toast=document.querySelector('#fusion');
  const navy=0x293850,cream=0xffedbd,blue=0x5bd8ff,mint=0x69ffce,gold=0xffbc4a,red=0xff5343;
  const cos=Math.cos,sin=Math.sin,tau=pi*2;
  let clock,job,chosen;
  const near=p=>Math.abs(p.x-hero.x)+Math.abs(p.z-hero.z)<15;
  function ring(p,r,ink,y=.063){put(tide,p.x,y,p.z,r,1,r,ink);}
  function machine(p,t){
    const {x,z,id}=p,on=p.end>clock,ready=p.ready<=clock,fan=id==='fan';
    if(chosen===p)ring(p,.79,cream,.13);
    if(id==='copier'){
      if(p.p.trip)ring(p,.94,red);
      return;
    }
    const ink=!ready&&!on?0x738494:fan?gold:blue;
    put(book,x,.045,z,1.04,.085,1.04,navy);
    for(const s of [-1,1]){
      put(book,x+.46*s,.1,z,.065,.05,.99,ink);
      put(book,x,.1,z+.46*s,.9,.05,.065,ink);
    }
    if(fan){
      for(let i=0;i<6;i++){
        const a=i*tau/6+t*(on?9:ready?1:0);
        put(book,x+.24*cos(a),.124,z+.24*sin(a),.35,.036,.12,cream,.18,.28-a);
      }
      put(chip,x,.15,z,.15,.11,.15,gold);
      if(on)for(let i=0;i<24;i++){
        const k=(t*1.24+i*.71)%1,a=i*2.4+k*2,r=.45+k*3.2;
        put(book,x+r*cos(a),.25+sin(pi*k)*1.12,z+r*sin(a),.12,.02,.18,i%2?cream:gold,a,a,k*5);
      }
    }else{
      for(let i=-1;i<2;i++)put(book,x,.11,z+i*.24,.72,.065,.095,0x91b7c9);
      put(book,x,.16,z,.37,.11,.37,ink,0,.785);
      put(book,x,.22,z,.17,.05,.17,cream,0,.785);
    }
  }
  function water(p,t){
    const hot=p.hot>clock,ink=hot?gold:blue;
    if(!p.spill){
      put(pool,p.x,.042,p.z,p.r,1,p.r,0x40b4ec);
      for(let i=0;i<36;i++){
        const a=i*2.4,r=p.r*Math.sqrt((i+.5)/36),k=(i*.31+t*1.75)%1;
        put(book,p.x+r*cos(a),.12+1.46*(1-k),p.z+r*sin(a),.023,.13,.023,0x98e4ff,0,a,.23);
      }
    }
    ring(p,p.r,ink);
    if(hot)for(let i=0;i<10;i++){
      const a=i*2.4+Math.floor(t*10),r=p.r*(.35+i*.059);
      put(book,p.x+r*cos(a),.1,p.z+r*sin(a),.31,.04,.064,gold,0,a,.25);
    }
  }
  function surge(p,t){
    const {id,x,z}=p,u=(clock-p.at)/(p.end-p.at),f=prefs.motion?.68:u;
    const fire=id==='roast',ice=id==='blackIce',zap=id==='thunderbrew';
    const ink=fire||id==='blast'?0xff833f:ice?0xa1fff3:zap?gold:0xadef58;
    const r=p.r*(fire?Math.min(1,f*6):.18+.82*Math.sin(f*pi/2));
    ring(p,r,ink,.12);
    if(fire)put(pool,x,.05,z,r,1,r,0xca4c27);
    for(let i=0;i<(zap?7:24);i++){
      const a=i*2.4+(ice?f*2.7:0),k=fire?(i*.42+t*2.8)%1:f;
      const h=fire?.76*(1-k):ice?.35+.53*sin(pi*k):.22+sin(pi*k);
      const d=fire?r*(.46+.54*(i%7)/6):r;
      put(chip,x+d*cos(a),h*.62,z+d*sin(a),ice?.16:.095,h*.76,.11,
        i%3?ink:cream,0,-a,ice?-.75:fire?-.2:-.55);
    }
  }
  function objective(m,t){
    const {x,z,id}=m;
    ring(m,m.r,mint,.11);
    ring(m,m.r*.88,cream,.09);
    if(id<=1){
      const vault=id===1;
      put(book,x,.39,z,.9,.68,.72,vault?navy:0xbc7341);
      put(book,x,.77,z,.98,.13,.78,vault?0x6b8494:gold);
      for(const s of [-1,1])put(book,x+.28*s,.45,z,.084,.83,.8,cream);
      if(vault){
        put(book,x,.42,z+.38,.35,.36,.08,0x869dac);
        put(chip,x,.43,z+.47,.17,.16,.1,gold,0,t);
      }else{
        put(book,x,.85,z,.43,.045,.11,navy);put(book,x,.85,z,.12,.045,.43,navy);
      }
    }else for(let i=0;i<8;i++){
      const a=i*pi/4;
      put(book,x+m.r*cos(a),.12,z+m.r*sin(a),.16,.18,.39,mint,0,-a);
    }
    for(const s of [-1,1])put(book,x+.12*s,1.36+.06*sin(t*4),z,.36,.105,.1,mint,0,0,s*.58);
  }
  function draw(now,m,p,label,message,gamepad){
    clock=now;job=m;chosen=p;
    const t=prefs.motion?0:now;
    group.visible=true;
    for(const mesh of batches)mesh.count=0;
    if(m)missionCard(m);
    card.hidden=!m;
    button.hidden=!p;
    if(p)write(button,(gamepad?'A  ·  ':document.body.classList.contains('touch')?'':'E  ·  ')+label);
    toast.hidden=!message;
    if(message)write(toast,message);
    if(m&&near(m))objective(m,t);
    for(const q of blasts){ring(q,q.r,red,.14);ring(q,q.r*(q.end-now)/1.18,cream,.15);}
    for(const b of bills){
      if(!b.elite||b.dying||!near(b))continue;
      const {id,ink,plates,at}=b.elite;
      if(id==='shield'&&plates){
        put(book,b.x+.39*sin(b.face),.91,b.z+.39*cos(b.face),.81,1,.09,ink,0,b.face);
      }else if(id==='armor'){
        for(let i=0;i<plates;i++)put(book,b.x,.61+i*.25,b.z,.88,.18,.61,ink,0,b.face);
      }else if(id==='virus'&&at<Infinity)ring(b,3*Math.max(.1,1-(at-now)),ink);
      else if(id==='explosive')put(chip,b.x,1.38,b.z,.22,.22,.22,ink,0,t*4);
    }
    for(const q of stations)if(near(q))machine(q,t);
    for(const q of pools)if(near(q))water(q,t);
    for(const q of waves)if(near(q))surge(q,t);
    for(const mesh of batches){
      mesh.visible=mesh.count>0;
      if(mesh.visible)mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=true;
    }
  }
  function write(node,text){if(node.textContent!==text)node.textContent=text;}
  function missionCard(m){
    const d=Math.hypot(m.x-hero.x,m.z-hero.z),need=m.id===3?8:2;
    const task=['Grab crate','Stand still 2s','Exit '+(m.stage+1)+'/2','Hold 8s'][m.id];
    write(card.children[0],jobs[m.id]+' · '+Math.ceil(m.left)+'s');
    write(card.children[1],task+' · '+quote(m.id)+' coins');
    card.children[2].style.transform='scaleX('+Math.min(1,m.progress?m.progress/need:d<m.r?1:0)+')';
  }
  function overlay(c,project,w,h){
    if(!group.visible)return;
    c.save();c.font='bold 14px system-ui';c.textAlign='center';c.textBaseline='middle';
    const dark='#221e34';
    for(const b of bills){
      if(!b.elite||b.dying||!near(b))continue;
      const {id,ink,plates}=b.elite;
      if((id==='armor'||id==='shield')&&!plates)continue;
      const [x,y]=project(b.px,b.pz,id==='infected'?1.14:1.56),r=id==='infected'?6:11;
      c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=dark;c.fill();
      c.strokeStyle='#'+ink.toString(16);c.lineWidth=2;c.stroke();c.fillStyle=c.strokeStyle;
      c.fillText(id==='explosive'?'!':id==='shield'?'◆':id==='armor'?plates:'+',x,y);
    }
    // Keep the danger boundary legible through paper, ice and large crowds.
    for(const q of blasts){
      if(!near(q))continue;
      c.beginPath();
      for(let i=0;i<=32;i++){
        const a=i*tau/32;
        c.lineTo(...project(q.x+q.r*cos(a),q.z+q.r*sin(a),.08));
      }
      c.closePath();c.lineWidth=5;c.strokeStyle=dark;c.stroke();
      c.lineWidth=2.6;c.strokeStyle='#ff6251';c.stroke();
      c.fillStyle='#ff403322';c.fill();
      const [x,y]=project(q.x,q.z,.4);
      c.fillStyle=dark;c.beginPath();c.arc(x,y,12,0,tau);c.fill();
      c.fillStyle='#ff8979';c.fillText('!',x,y);
    }
    if(job){
      const [x,y]=project(job.x,job.z,1.4);
      const dx=x-w/2,dy=y-h/2;
      const f=Math.min(1,(w*.5-23)/Math.abs(dx),(h*.5-62)/Math.abs(dy));
      if(f>=1){
        c.beginPath();c.moveTo(x-8,y-11);c.lineTo(x,y-3);c.lineTo(x+8,y-11);
        c.lineWidth=7;c.strokeStyle=dark;c.stroke();
        c.lineWidth=3.5;c.strokeStyle='#69ffce';c.stroke();
      }else{
        c.translate(w/2+dx*f,h/2+dy*f);c.rotate(Math.atan2(dy,dx));
        c.beginPath();c.moveTo(13,0);c.lineTo(-9,-10);c.lineTo(-5,0);c.lineTo(-9,10);c.closePath();
        c.fillStyle='#69ffce';c.fill();c.lineWidth=3;c.strokeStyle=dark;c.stroke();
      }
    }
    c.restore();
  }
  function hide(){group.visible=false;button.hidden=card.hidden=toast.hidden=true;}
  return {draw,overlay,hide};
}
