// No additional GPU batches. Reuse the room's toon pieces, LEDs and floor rings.
function livingOfficeArt({room,hero,prefs,book,chip,bright,pool,put,ring,near}){
  const navy=0x202846,paper=0xffebc6,teal=0x2a777b,mint=0x80ffcd,gold=0xffae45;
  const {sin,cos,PI}=Math;
  function panel(p){
    if(p.open||!near(p))return;
    const {x,z}=p,wide=p.w>p.d,a=wide?0:PI/2;
    const part=(u,y,v,w,h,d,ink)=>put(book,x+(wide?u:v),y,z+(wide?v:-u),w,h,d,ink,0,a);
    part(0,.72,0,2.14,1.32,.14,teal);
    part(0,1.37,0,2.21,.065,.19,navy);
    part(0,.35,0,2.16,.38,.17,navy);
    for(const j of [-1,1]){
      part(j*1.04,.72,0,.09,1.42,.2,navy);
      part(j*.87,.08,0,.21,.14,.42,navy);
      part(-.57,.92,.09*j,.44,.58,.02,paper);
      part(-.57,1.12,.112*j,.3,.07,.018,gold);
      part(.47,.86,.09*j,.31,.31,.022,p.hp<3?0xff5d42:p.site!=null?mint:gold);
    }
    for(let j=0;j<p.hp;j++)part(-.27+j*.26,1.37,0,.15,.079,.205,paper);
  }
  function suit(f,t){
    const b=f.b,ink=f.def.ink,y=1.72+.038*sin(t*4),x=b.px,z=b.pz,a=-PI/4;
    const face=(u,h,d,w,v,l,color,lit=false,tilt=0)=>put(lit?bright:book,x+(u-d)*.707,y+h,z+(u+d)*.707,w,v,l,color,0,a,tilt);
    ring(b,.68,ink);
    face(0,-.57,.04,.89,.24,.66,navy);
    for(const j of [-1,1]){
      face(.49*j,-.55,0,.28,.21,.67,ink,false,-.14*j);
      face(.49*j,-.62,0,.3,.055,.68,navy);
    }
    if(f.second){
      const blink=prefs.motion?0:sin(t*4)*.055;
      for(const j of [-1,1])face(j*.55,.24+blink,.32,.085,.32,.09,0xff7449,true,-j*.31);
    }
    if(f.index===0){
      // Server cabinet helmet, drive slots and ear cups.
      face(0,.14,0,1.12,.69,.74,navy);
      for(let j=0;j<3;j++){
        face(0,-.055+.18*j,.38,.95,.13,.055,teal);
        face(-.12,-.055+.18*j,.42,.49,.044,.024,ink,true);
        face(.34,-.055+.18*j,.42,.071,.072,.024,j===1?gold:mint,true);
      }
      for(const j of [-1,1])face(.61*j,-.28,0,.21,.55,.52,ink);
    }else if(f.index===1){
      // Pink headset and a stack of obligatory forms.
      for(let i=0;i<4;i++)face(0,.02+.093*i,0,1.13,.085,.76,i%2?ink:paper,false,sin(i)*.055);
      for(const j of [-1,1])face(.56*j,-.36,0,.27,.54,.44,ink);
      face(.4,-.57,.44,.49,.083,.08,navy);face(.14,-.58,.46,.18,.16,.16,ink);
    }else if(f.index===2){
      face(0,.13,0,.92,.73,.6,navy);face(0,.31,.32,.74,.17,.05,ink,true);
      for(let i=0;i<8;i++)face((i%4-1.5)*.19,.1-Math.floor(i/4)*.17,.33,.13,.11,.06,i===7?gold:paper);
      face(0,-.17,.18,1.25,.065,.87,teal);
    }else{
      // High-backed leather, a scalloped brass crest and the same three
      // bars as the desk plaque. The visor turns red after the first phase.
      face(0,.19,-.06,1.06,.57,.74,0x593430);
      face(0,.16,.321,.95,.39,.035,0x914130);
      face(0,.42,.33,1.09,.064,.08,gold);
      for(const j of [-1,0,1]){
        face(j*.34,.46,0,.21,.21,.24,gold,false,.78);
        face(j*.117,.20,.36,.078,j?.14:.23,.04,gold,true);
      }
      face(0,-.01,.35,1.17,.09,.32,navy);
      for(const j of [-1,1]){
        face(.21*j,-.14,.43,.38,.22,.11,navy,false,.09*j);
        face(.21*j,-.14,.5,.29,.071,.034,f.second?0xff3926:gold,true,.09*j);
      }
      const tie=f.second?0xff482d:0xc62b3f;
      face(0,-.62,.42,.17,.52,.09,tie,true);
      face(0,-.35,.42,.16,.16,.11,tie,true,PI/4);
      face(0,-.65,.48,.19,.04,.05,gold,true);
      for(const j of [-1,1]){
        face(.56*j,-.69,0,.32,.84,.57,0x803d36);
        face(.56*j,-.94,0,.33,.07,.59,gold,true);
        face(.17*j,-.43,.382,.16,.35,.09,paper,false,-j*.58);
      }
    }
  }
  function draw(l,t){
    for(const p of l.panels)panel(p);
    if(l.records&&near(l.records)){
      const {x,z}=l.records;
      put(book,x,.32,z,.75,.63,.57,navy);
      for(const j of [-1,1]){
        put(book,x,.34+j*.145,z+.28,.69,.24,.064,teal);
        put(bright,x,.34+j*.145,z+.32,.26,.067,.035,paper);
      }
      put(book,x,.69,z,.56,.08,.39,gold,0,.19);
      put(chip,x,.96+.1*sin(t*2.6),z,.11,.19,.11,mint);
    }
    if(l.vault&&near({x:21.6,z:-18.8})){
      ring({x:21.6,z:-18.8},1,gold);
      put(book,21.6,.35,-18.8,.97,.66,.73,teal);
      put(book,21.6,.71,-18.8,1.06,.14,.78,gold);
      put(chip,21.6,1.18+.12*sin(t*4),-18.8,.18,.31,.18,mint);
    }
    if(l.fight)suit(l.fight,t);
    if(prefs.motion)return;
    for(const q of l.lights){
      const age=l.clock-q.at;
      if(age<0||age>.96)continue;
      const u=Math.min(1,age/.48),y=3.5-3.38*u*u,k=age>.48?Math.max(.01,1-(age-.48)/.48):1;
      put(book,q.x,y,q.z,1.29*k,.13,.37,navy,0,.52,.55*sin(u*PI));
      put(bright,q.x,y+.07,q.z,1.14*k,.08,.29,age<.48?paper:gold,0,.52,.55*sin(u*PI));
    }
    for(const b of l.bursts){
      const age=l.clock-b.at;
      if(age<0||!near(b))continue;
      if(b.type==='severance'){
        // Heavy gilt trim follows a short arc. Pay slips tumble behind it.
        for(let i=0;i<(room.phone?17:36);i++){
          const a=i*2.4,v=1.1+(i%7)*.44,d=v*age*(1-.31*age);
          const x=b.x+d*sin(a),z=b.z+d*cos(a),k=Math.min(1,(1.25-age)*5);
          const h=Math.max(.08,1.2+age*(1.9+i%5*.82)-age*age*(i%3?5:9));
          if(i%3)put(book,x,h,z,.31*k,.021*k,.16*k,i%2?paper:mint,a+age*6,a,age*4);
          else put(bright,x,h,z,.19*k,.08*k,.08*k,gold,age*7,a,age*5);
        }
        continue;
      }
      const n=room.phone?9:16,light=b.type==='light',rack=b.type==='rack';
      for(let j=0;j<n;j++){
        const a=j*2.4,v=1.1+j%4*.53,d=v*age,k=Math.min(1,(1.25-age)*5);
        const x=b.x+d*sin(a),z=b.z+d*cos(a),y=Math.max(.12,(light?.22:1)+age*(1.85+j%5*.86)-6.8*age*age);
        const ink=light?gold:rack?0x61edff:b.type==='forms'?paper:b.type==='coins'?gold:teal;
        if(j%3===0||light)put(bright,x,y,z,.055*k,.17*k,.048*k,ink,a,age*6,j);
        else put(book,x,y,z,(rack?.47:.29)*k,.061*k,.21*k,j%2?ink:navy,age*7,j,age*4);
      }
    }
  }
  function overlay(l,c,project){
    if(!l.fight)return;
    c.save();
    for(const h of l.hazards){
      const a=cos(h.angle),b=sin(h.angle),progress=Math.min(1,(l.clock-h.start)/(h.at-h.start));
      function shape(u){
        c.beginPath();
        if(h.round)for(let j=0;j<=36;j++){
          const angle=j*PI/18;
          c.lineTo(...project(h.x+h.w*cos(angle)*u,h.z+h.w*sin(angle)*u,.11));
        }
        else for(const [dx,dz] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
          const x=h.w*dx*.5,z=h.d*dz*.5*u;
          c.lineTo(...project(h.x+x*a-z*b,h.z+x*b+z*a,.11));
        }
        c.closePath();
      }
      shape(1);c.fillStyle=h.fired?'#ffc553a0':'#ff36262e';c.fill();
      c.lineWidth=5;c.strokeStyle='#2e1834';c.stroke();c.lineWidth=2.5;c.strokeStyle='#ff6554';c.stroke();
      shape(progress);c.strokeStyle='#ffe8c3';c.lineWidth=1.5;c.stroke();
    }
    c.restore();
  }
  return {draw,overlay};
}
