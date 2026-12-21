// Office hardware. The moving parts share the lighting of the furniture.
function createOfficeTrim({room,batch,put,lit,prefs,shade}){
  const T=THREE,{cos,sin,PI}=Math,navy=0x17203a,brass=0xffbb54,cream=0xffedc8;
  const segments=room.phone?10:16;
  const profile=[[0,-.5],[.43,-.5],[.5,-.29],[.5,.27],[.43,.5],[0,.5]];
  const rim=batch(new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x,y)),segments),320,lit);
  const dome=batch(new T.SphereGeometry(.5,segments,6),200,lit);
  rim.name='Spun metal';dome.name='Enamel';
  // Share the actual Workshop buffers. Batch only what appears, bind
  // lazily, and rebind both geometry and texture on a tier change.
  const models=new Map();
  function model(id,x,y,z,k,rx=0,ry=0,rz=0,tint=0xffffff,height=k,depth=k){
    const kit=room.looseKit,geo=kit?.props?.[id];
    if(!geo)return false;
    const map=kit.maps[id]||kit.map;
    let m=models.get(id);
    if(!m){
      const mat=new T.MeshToonMaterial({map,gradientMap:room.toonSteps,side:T.DoubleSide});
      room.patchCleanFinish(mat,{key:'loose-office'});
      m=batch(geo,40,mat);m.name='Workshop '+id;m.receiveShadow=true;
      m.userData.workshop=true;models.set(id,m);
    }
    if(m.count>=m.instanceMatrix.count)return false;
    m.geometry=geo;m.material.map=map;
    put(m,x,y,z,k,height,depth,tint,rx,ry,rz);
    return true;
  }
  // Chamfered maintenance hatch. The cast lip, gasket, pressed enamel
  // switch and grille blades are independently lit from the room.
  const path=new T.Shape();
  path.moveTo(-.37,-.46);
  for(const [x,y] of [[.37,-.46],[.46,-.37],[.46,.37],[.37,.46],[-.37,.46],[-.46,.37],[-.46,-.37]])path.lineTo(x,y);
  path.closePath();
  const cast=new T.ExtrudeGeometry(path,{depth:.12,bevelSize:.04,bevelThickness:.04,bevelSegments:1});
  cast.center().rotateX(-PI/2).scale(1,5,1);
  const finish=new T.MeshToonMaterial({gradientMap:room.toonSteps});
  room.patchCleanFinish(finish,{key:'maintenance'});
  const plate=batch(cast,180,finish);
  plate.userData.workshop=true;plate.name='Service hatches';plate.receiveShadow=true;
  // Small screen-printed instructions with chipped paint and a stripe of safety tape.
  const sheet=document.createElement('canvas'),c=sheet.getContext('2d'),tau=PI*2;
  sheet.width=512;sheet.height=256;
  function disc(x,y,r,color){
    c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=color;c.fill();
  }
  function stroke(coords,w=8,color='#fff4ce'){
    c.beginPath();
    for(let j=0;j<coords.length;j+=2)c.lineTo(coords[j],coords[j+1]);
    c.strokeStyle=color;c.lineWidth=w;c.stroke();
  }
  for(let id=0;id<8;id++){
    c.save();c.translate(64+128*(id%4),id<4?64:192);
    c.lineJoin=c.lineCap='round';
    c.fillStyle='#293745';c.fillRect(-64,-64,128,128);
    c.fillStyle='#39505c';c.fillRect(-60,-60,120,112);
    c.fillStyle='#293746';c.fillRect(-56,-56,112,104);
    for(let j=-60;j<52;j+=23)stroke([j,62,j+10,52],8,'#efbb6a');
    c.translate(0,-4);c.scale(1.14,1.14);
    const paper='#fff4ce',hot='#ffb34e';
    if(id===0){
      c.beginPath();c.moveTo(7,-40);c.lineTo(-29,5);c.lineTo(-4,5);c.lineTo(-11,40);
      c.lineTo(29,-9);c.lineTo(6,-9);c.lineTo(17,-40);c.fillStyle='#98f5ff';c.fill();
    }else if(id===1){
      for(const j of [-1,1]){
        disc(j*23,-3,8,'#ff9db9');stroke([j*33,17,j*23,12,j*16,16],8,'#ff9db9');
      }
      disc(0,-17,12,paper);stroke([-12,19,-9,7,0,5,9,7,12,19],10);
    }else if(id===2){
      stroke([-19,-5,-19,-31,19,-31,19,-5],7);
      stroke([-31,-3,31,-3],10,'#84f5c8');
      for(let j=-2;j<=2;j++)stroke([j*10,9,j*10,31-6*(j&1)],6);
    }else if(id===3){
      for(let i=0;i<3;i++)stroke([-24,-25+i*14,24,-25+i*14],8);
      stroke([0,5,0,31,-11,20,0,31,11,20],7,hot);
    }else if(id===4){
      for(let j=0;j<5;j++){
        c.rotate(tau/5);c.beginPath();c.ellipse(8,-22,11,17,.72,0,tau);c.fillStyle=paper;c.fill();
      }
      disc(0,0,12,'#1e3248');disc(0,0,8,hot);
    }else if(id===5){
      c.beginPath();c.moveTo(0,-36);c.bezierCurveTo(20,-6,42,25,0,34);c.bezierCurveTo(-42,25,-20,-6,0,-36);
      c.fillStyle='#80e5ff';c.fill();stroke([-10,6,-10,13,-5,19],5);
    }else if(id===6){
      c.beginPath();c.arc(0,-12,15,PI,tau);c.lineWidth=8;c.strokeStyle=paper;c.stroke();
      c.fillStyle=hot;c.fillRect(-23,-11,46,37);disc(0,5,6,'#17203a');stroke([0,6,0,16],4,'#17203a');
    }else{
      stroke([-22,-23,22,-23,-22,23,22,23,-22,-23],6);
    }
    c.restore();
    c.fillStyle='#c9b79452';
    for(let j=0;j<90;j++)c.fillRect(128*(id%4)+(j*37)%127,128*(id>>2)+((j*j+id*37)%127),j%7?1:4,1);
  }
  const faceGeo=new T.PlaneGeometry(1,1).rotateX(-PI/2);
  const icons=new T.InstancedBufferAttribute(new Float32Array(64),1).setUsage(T.DynamicDrawUsage);
  faceGeo.setAttribute('icon',icons);
  const faceMat=new T.MeshToonMaterial({map:new T.CanvasTexture(sheet),gradientMap:room.toonSteps});
  faceMat.onBeforeCompile=s=>{
    s.vertexShader='attribute float icon;\n'+s.vertexShader.replace('#include <uv_vertex>',
      '#include <uv_vertex>\nvUv=(vec2(mod(icon,4.),1.-floor(icon/4.))+.015+uv*.97)/vec2(4.,2.);');
  };
  faceMat.map.encoding=T.sRGBEncoding;
  room.patchCleanFinish(faceMat,{key:'pedal-print'});
  const face=batch(faceGeo,64,faceMat);
  face.name='Service labels';
  function pad(p,id,color,on,ready,selected,t){
    const {x,z}=p,enabled=on||ready,ink=enabled?color:0x616979;
    const y=on?.115:.168;
    shade(x,z,2.05,1.66);
    function piece(m,u,h,v,w,d,l,c,r=0){
      put(m,x+u,h,z+v,w,d,l,c,0,r);
    }
    // Dark contact lip, slate cast body, inset bed. A lamp and a
    // spring-loaded pedal remain legible without a spinning pointer.
    piece(plate,0,.029,0,1.22,.057,.97,0x171c31);
    piece(plate,0,.066,0,1.16,.067,.91,0x526477);
    piece(plate,0,.099,0,1.047,.024,.81,0x242e43);
    for(const j of [-1,1]){
      for(const v of [-.339,.339])piece(rim,j*.51,.112,v,.065,.021,.065,0xc0b49a);
      piece(plate,.356,.124,j*.268,.195,.044,.063,j===1?ink:0x6b7580);
    }
    piece(plate,-.142,y,0,.674,.092,.674,enabled?0x9f9583:0x495564);
    if(face.count<icons.count){
      icons.setX(face.count,enabled?id:7);icons.needsUpdate=true;
      piece(face,-.142,y+.048,0,.562,1,.562,enabled?0xffffff:0x90a1a7);
    }
    const light=on||selected?cream:ink;
    if(id===4||id===5){
      // Exposed impeller and a brass sprinkler valve set into the service slot.
      piece(rim,.341,.144,0,.339,.07,.339,navy);
      const fan=id===4,spin=prefs.motion||!enabled?0:fan?t*(on?10:.92):on?PI/4:0;
      for(let j=0;j<(fan?5:4);j++){
        const r=spin+j*tau/(fan?5:4);
        piece(dome,.341+.091*cos(r),.184,.091*sin(r),.142,.045,fan?.079:.049,
          fan?0xa6b4b0:0xc78849,-r+(fan?.4:0));
      }
      piece(rim,.341,.2,0,.117,on?.123:.058,.117,light);
    }else{
      for(let i=-2;i<=2;i++)piece(plate,.346,.144,i*.084,.229,.055,.044,i===-2?light:0x52627a);
    }
    piece(plate,-.144,.114,.371,.412,.033,.046,light);
  }
  function shield(b,a,ink,guard=false){
    const r=guard?.29:.4,x=b.px+sin(a)*r,z=b.pz+cos(a)*r,y=guard?.51:.68,k=guard?.83:1;
    const disc=(d,w,h,c)=>put(rim,x+d*sin(a),y,z+d*cos(a),w*k,h,w*k,c,PI/2,a);
    disc(0,.95,.097,navy);disc(.058,.87,.065,ink);
    disc(.097,.70,.06,0x215981);disc(.134,.44,.045,0x81edff);
    disc(.16,.28,.075,guard?brass:cream);
  }
  function armor(b,plates,ink){
    const a=b.face;
    for(let i=0;i<plates;i++){
      const y=.31+.135*i,w=.75+.055*i;
      put(rim,b.px,y,b.pz,w,.158,.6,navy,0,a);
      put(rim,b.px,y+.023,b.pz,w+.03,.10,.64,ink,0,a);
      put(dome,b.px+.32*sin(a),y+.03,b.pz+.32*cos(a),.11,.095,.055,cream,0,a);
    }
  }
  return {rim,dome,pad,model,shade,armor,shield};
}
