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
  const S=Math.SQRT1_2,angle=-PI/4;
  function pad(p,id,color,on,ready,selected,t,refill=1){
    const {x,z}=p,age=room.chaos.clock-p.pressed,lit=ready||on;
    const ink=lit?color:0x655d54,light=selected||on?cream:ink;
    const down=prefs.motion?(on?1:0):Math.max(0,Math.min(1,(age-.11)/.05,(.46-age)/.13));
    const art=room.workshopArt;
    // Viewed from the aisle, every treadle is in front of its equipment.
    const X=x+.59,Z=z-.59;
    shade(x+.23,z-.23,2.08,2.24);
    const pedal=art.prop('pedal',x,.036,z,.98,angle,down,lit?0xffffff:0x81786c);
    if(!pedal&&!art.put('pedal',x,.104,z,.99,-PI/2,angle,0,down,lit?0xffffff:0x887e75))
      put(plate,x,.085,z,.87,.14,.85,ink,0,angle);
    // Five lamps across the foot of the treadle show spring reset time.
    for(let j=-2;j<=2;j++){
      const a=(pedal?.072:.099)*j;
      put(plate,x+a-(pedal?.288:.367),pedal?.185:.15,z+a+(pedal?.288:.367),.088,.051,.071,
        ready||refill>=(j+3)/5?(ready?light:brass):navy,0,angle);
    }
    put(plate,X,.068,Z,1,.124,.674,0x334449,0,angle);
    for(const j of [-1,1])put(rim,X+j*.27-.171,.152,Z+j*.27+.171,.088,.071,.088,light);
    // Vibration moves the exposed hardware but never the treadle, its
    // hit area, the cooldown lamps or the live mechanical animation.
    const shake=on||prefs.motion||room.particleTier===2?0:room.cinema?.rhythm.shake(p)||0;
    const spin=prefs.motion||!lit?0:on?age:0;
    if(id===2){
      if(!art.prop('shred',X,.13,Z,1.09,angle,spin*7+.41*shake))
        art.put('shred',X,.536,Z,.87,-.12,angle,0,spin*8);
    }else if(id===4){
      // Wind up on contact and coast to a stop through an integer number of turns.
      const phase=Math.max(0,Math.min(1,(age-.16)/4.16));
      const turns=prefs.motion||p.pressed<0?0:phase*phase*(3-2*phase)*PI*16;
      if(!art.prop('fan',X,.13,Z,1.24,angle,turns+.46*shake))
        art.put('fan',X,.624,Z,1,-.26,angle,0,lit?t*.89+spin*13:0);
    }else if(id===5){
      if(!art.prop('valve',X,.13,Z,1.08,angle,Math.min(1,spin*2)*PI+.26*shake)){
        put(rim,X,.264,Z,.53,.366,.53,0x296061);
        art.put('valve',X,.443,Z,.83,-1.08,angle,0,Math.min(1,spin*4)*PI);
      }
    }else if(id===0){
      model('server_rack',X,.103,Z,.395,0,angle);
      art.put('key',X-.119,.31,Z+.119,.416,-.86,angle);
    }else if(id===1){
      art.put('file',X,.382,Z,.75,-.22,angle);
      art.put('letter',X-.116,.34+.12*Math.abs(shake),Z+.116,.59,-.38+.34*shake,angle);
    }else if(id===6){
      put(plate,X,.397,Z,.81,.59,.48,0x315150,0,angle);
      art.put('valve',X-.175,.41,Z+.175,.43,0,angle,0,spin*3);
    }else{
      for(let j=0;j<5;j++)put(plate,X,.2+j*.091,Z,.76,.067,.26,j===4?brass:0x325568,0,angle);
      art.put('remote',X-.131,.32,Z+.131,.48,-.59,angle);
    }
  }
  function shield(b,a,ink,guard=false){
    const r=guard?.29:.4,x=b.px+sin(a)*r,z=b.pz+cos(a)*r,y=guard?.51:.68,k=guard?.83:1;
    const disc=(d,w,h,c)=>put(rim,x+d*sin(a),y,z+d*cos(a),w*k,h,w*k,c,PI/2,a);
    disc(0,.95,.097,navy);disc(.058,.87,.065,ink);
    if(room.workshopArt.put('shield',x+.119*sin(a),y,z+.119*cos(a),.84*k,0,a))return;
    disc(.097,.70,.06,0x215981);disc(.134,.44,.045,0x81edff);
    disc(.16,.28,.075,guard?brass:cream);
  }
  function armor(b,plates,ink){
    const a=b.face;
    for(let i=0;i<plates;i++){
      const y=.31+.135*i,w=.75+.055*i;
      put(rim,b.px,y,b.pz,w,.158,.6,navy,0,a);
      put(rim,b.px,y+.023,b.pz,w+.03,.10,.64,ink,0,a);
      room.workshopArt.put('armor',b.px+.325*sin(a),y+.017,b.pz+.325*cos(a),.36,0,a);
      put(dome,b.px+.32*sin(a),y+.03,b.pz+.32*cos(a),.11,.095,.055,cream,0,a);
    }
  }
  return {rim,dome,pad,model,shade,armor,shield};
}
