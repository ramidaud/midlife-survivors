// Playtest fix (Dec 25): small hit indicators above enemies.
// Quiet cream numbers float up from the enemy's head when it is hurt, and a tiny
// speech bubble or ink drop shows when the Water Cooler or Toner Cartridge is working on it.
// One instanced draw, one small atlas, a fixed pool. ?hits=0 turns it all off (to compare).
window.createHitPips=function(room){
  const params=new URLSearchParams(location.search);
  const T=THREE, tau=Math.PI*2, camera=room.camera;
  const api={on:params.get('hits')!=='0',hit(){},icon(){},tick(){},draw(){},toggle(v){api.on=v===undefined?!api.on:!!v;}};
  const CAP=160;
  // Atlas: 8 across, 2 down, 64px cells. 0-9 digits, 10 speech bubble, 11 ink drop.
  const cell=64, sheet=document.createElement('canvas'), g=sheet.getContext('2d');
  sheet.width=cell*8; sheet.height=cell*2;
  const ink='#10142a', paper='#fff0cf';
  g.lineJoin=g.lineCap='round'; g.textAlign='center'; g.textBaseline='middle';
  g.font='bold 44px "Atkinson Hyperlegible", sans-serif';
  for(let i=0;i<10;i++){
    const x=cell*(i%8)+cell/2, y=cell*Math.floor(i/8)+cell/2+2;
    g.lineWidth=9; g.strokeStyle=ink; g.strokeText(String(i),x,y);
    g.fillStyle=paper; g.fillText(String(i),x,y);
  }
  // speech bubble (cell 10)
  {const x=cell*2+cell/2,y=cell+cell/2;
    g.beginPath(); g.ellipse(x,y-3,22,15,0,0,tau); g.moveTo(x-8,y+9); g.lineTo(x-14,y+22); g.lineTo(x+2,y+11);
    g.fillStyle=paper; g.fill(); g.lineWidth=5; g.strokeStyle=ink; g.stroke();
    g.fillStyle=ink; for(const d of [-9,0,9]){g.beginPath();g.arc(x+d,y-3,3,0,tau);g.fill();}}
  // ink drop (cell 11)
  {const x=cell*3+cell/2,y=cell+cell/2;
    g.beginPath(); g.moveTo(x,y-24); g.bezierCurveTo(x+26,y+2,x+20,y+24,x,y+24); g.bezierCurveTo(x-20,y+24,x-26,y+2,x,y-24);
    g.fillStyle='#3a4258'; g.fill(); g.lineWidth=6; g.strokeStyle=ink; g.stroke();
    g.beginPath(); g.ellipse(x-7,y+5,4,7,.4,0,tau); g.fillStyle='#8b94b0'; g.fill();}
  const tex=new T.CanvasTexture(sheet); tex.minFilter=T.LinearFilter; tex.generateMipmaps=false;
  const quad=new T.PlaneGeometry(1,1);
  const attr=new T.InstancedBufferAttribute(new Float32Array(CAP*3),3).setUsage(T.DynamicDrawUsage);
  quad.setAttribute('tile',attr);
  const mesh=new T.InstancedMesh(quad,new T.ShaderMaterial({
    uniforms:{atlas:{value:tex}},transparent:true,depthWrite:false,depthTest:false,
    vertexShader:`attribute vec3 tile; varying vec3 st;
      void main(){ st=vec3((tile.xy+uv)*vec2(.125,.5),tile.z);
        gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.); }`,
    fragmentShader:`uniform sampler2D atlas; varying vec3 st;
      void main(){ vec4 c=texture2D(atlas,st.xy); gl_FragColor=vec4(c.rgb,c.a*st.z); }`
  }),CAP);
  mesh.name='Hit pips'; mesh.frustumCulled=false; mesh.renderOrder=20; mesh.count=0;
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage); room.scene.add(mesh);

  // Floating items: a short list of {x,y,z,t,life,id,dx,size}. A number is a few digit items sharing one clock.
  const items=[]; let time=0, newThisFrame=0;
  const dm=new T.Matrix4(), sc=new T.Vector3();
  function head(b){return (OFFICE.body.bill||1.2)*(b.size||1)+.28;}
  function spawn(b,ids,life,size,rise){
    const w=size*.62, x0=-(ids.length-1)*w/2;
    for(let i=0;i<ids.length;i++){
      if(items.length>=CAP-8)return;
      items.push({x:b.x,z:b.z,y:head(b),t:0,life,id:ids[i],ox:x0+i*w,size,rise});
    }
  }
  api.hit=function(b,amount){
    if(!api.on||!b||newThisFrame>=5||items.length>CAP*.6)return;
    const now=time;
    // One number per enemy at a time: fold quick repeat hits into the next one.
    if(b.pipAt!==undefined&&b.pipBorn===b.born&&now-b.pipAt<.22){b.pipSum=(b.pipSum||0)+amount;return;}
    const n=Math.max(1,Math.round(amount+(b.pipBorn===b.born?b.pipSum||0:0)));
    b.pipAt=now;b.pipBorn=b.born;b.pipSum=0;newThisFrame++;
    const ids=String(Math.min(999,n)).split('').map(Number);
    spawn(b,ids,.7,.32*Math.min(1.5,.85+.12*ids.length+(b.isBoss?.25:0)),.9);
  };
  api.icon=function(b,kind){
    if(!api.on||!b||newThisFrame>=5||items.length>CAP*.6)return;
    if(b.iconAt!==undefined&&b.iconBorn===b.born&&time-b.iconAt<1.1)return;
    b.iconAt=time;b.iconBorn=b.born;newThisFrame++;
    spawn(b,[kind==="drop"?11:10],1.0,.38,.55);
  };
  api.tick=function(dt){
    time+=dt; newThisFrame=0;
    for(let i=items.length-1;i>=0;i--){items[i].t+=dt;if(items[i].t>=items[i].life)items.splice(i,1);}
  };
  const right=new T.Vector3(), up=new T.Vector3();
  api.draw=function(){
    mesh.count=0;
    if(!api.on||!items.length){mesh.visible=false;return;}
    mesh.visible=true;
    right.set(1,0,0).applyQuaternion(camera.quaternion); up.set(0,1,0).applyQuaternion(camera.quaternion);
    for(const it of items){
      if(mesh.count>=CAP)break;
      const k=it.t/it.life, ease=1-(1-k)*(1-k);
      const pop=Math.min(1,it.t*14);
      const a=(k<.15?k/.15:1-Math.max(0,(k-.55)/.45))*.9;
      const px=it.x+right.x*it.ox, py=it.y+it.rise*ease*.55+right.y*it.ox, pz=it.z+right.z*it.ox;
      dm.makeRotationFromQuaternion(camera.quaternion);
      dm.scale(sc.set(it.size*(.6+.4*pop),it.size*(.6+.4*pop),1)); dm.setPosition(px,py,pz);
      mesh.setMatrixAt(mesh.count,dm);
      const id=it.id; attr.setXYZ(mesh.count,id%8,1-Math.floor(id/8),a);
      mesh.count++;
    }
    mesh.instanceMatrix.needsUpdate=true; attr.needsUpdate=true;
  };
  api.reset=function(){items.length=0;mesh.count=0;};
  return api;
};
