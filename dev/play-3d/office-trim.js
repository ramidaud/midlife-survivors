// Fitted accessories share three instanced draws. All hardware uses the
// same local axes as an employee, with its face pointing along local +Z.
function createOfficeTrim({room,batch,put,lit,prefs}){
  const T=THREE,{cos,sin,PI}=Math,navy=0x17203a,brass=0xffbb54,cream=0xffedc8;
  const segments=room.phone?10:16;
  const profile=[[0,-.5],[.43,-.5],[.5,-.29],[.5,.27],[.43,.5],[0,.5]];
  const rim=batch(new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x,y)),segments),320,lit);
  const dome=batch(new T.SphereGeometry(.5,segments,6),200,lit);
  rim.name='Spun metal';dome.name='Enamel';
  // Circular controls with seven engraved pictograms in one small atlas.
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
    const enamel=c.createLinearGradient(0,-58,0,58);
    enamel.addColorStop(0,'#516585');enamel.addColorStop(.49,'#263853');enamel.addColorStop(1,'#131c33');
    disc(0,0,63,'#09182b');disc(0,0,59,enamel);
    for(let i=0;i<24;i++){
      const a=i*PI/12;
      stroke([50*cos(a),50*sin(a),54*cos(a),54*sin(a)],i%3?2:4,i%3?'#899db4':'#ffe5aa');
    }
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
  }
  const faceGeo=new T.PlaneGeometry(1,1).rotateX(-PI/2);
  const icons=new T.InstancedBufferAttribute(new Float32Array(64),1).setUsage(T.DynamicDrawUsage);
  faceGeo.setAttribute('icon',icons);
  const faceMat=new T.MeshBasicMaterial({map:new T.CanvasTexture(sheet),alphaTest:.5});
  faceMat.onBeforeCompile=s=>{
    s.vertexShader='attribute float icon;\n'+s.vertexShader.replace('#include <uv_vertex>',
      '#include <uv_vertex>\nvUv=(vec2(mod(icon,4.),1.-floor(icon/4.))+.015+uv*.97)/vec2(4.,2.);');
  };
  const face=batch(faceGeo,64,faceMat);
  face.name='Control medallions';
  function pad(p,id,color,on,ready,selected,t){
    const {x,z}=p,enabled=on||ready,ink=enabled?color:0x68788b;
    const y=on?.107:.14;
    put(rim,x,.044,z,1.34,.09,1.34,navy);
    put(rim,x,.084,z,1.26,.062,1.26,enabled?0x94837a:0x526077);
    put(rim,x,y,z,1.12,.074,1.12,ink);
    for(let i=0;i<8;i++){
      const a=(i+.5)*PI/4;
      put(dome,x+cos(a)*.594,.118,z+sin(a)*.594,.056,.034,.056,i%2?navy:cream);
    }
    if(face.count<icons.count){
      icons.setX(face.count,enabled?id:7);icons.needsUpdate=true;
      const spin=id===4&&enabled&&!prefs.motion?t*(on?9:.68):0;
      put(face,x,y+.041,z,.945,1,.945,enabled?0xffffff:0x99a5b4,0,-PI/4-spin);
    }
    if(on||selected){
      const a=prefs.motion?0:t*2;
      for(let j=0;j<4;j++){
        const q=a+j*PI/2;
        put(dome,x+.62*cos(q),.14,z+.62*sin(q),.083,.082,.19,cream,0,-q);
      }
    }
  }
  function badge(b,role,t){
    const x=b.px,z=b.pz,k=b.size*.84,y=OFFICE.body.bill*b.size-.062;
    const chief=role==='chief',tilt=prefs.motion?0:chief?-.09:.085*sin(t*7+x);
    // A felt crown with a pinched top, or a green accountant visor.
    if(chief){
      put(rim,x,y,z,.84*k,.071*k,.59*k,navy,0,-PI/4,tilt);
      put(rim,x,y+.145*k,z,.57*k,.24*k,.45*k,0x763b2a,0,-PI/4,tilt);
      put(dome,x,y+.269*k,z,.33*k,.021*k,.13*k,0x4d2c29,0,-PI/4,tilt);
      put(rim,x,y+.06*k,z,.63*k,.072*k,.505*k,brass,0,-PI/4,tilt);
      put(dome,x-.18*k,y+.09*k,z+.18*k,.12*k,.13*k,.08*k,cream,0,-PI/4);
    }else{
      put(rim,x,y-.028*k,z,.71*k,.107*k,.46*k,0x153f4d,0,-PI/4,tilt);
      put(dome,x-.128*k,y,z+.128*k,.73*k,.072*k,.47*k,0x29847a,0,-PI/4,tilt);
      put(rim,x,y+.015*k,z,.7*k,.035*k,.45*k,0xa4ffde,0,-PI/4,tilt);
    }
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
  return {rim,dome,pad,badge,armor,shield};
}
