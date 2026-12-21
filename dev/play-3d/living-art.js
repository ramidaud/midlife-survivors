// Reuse painted Workshop props, LEDs and the room's floor rings.
function livingOfficeArt({trim,room,hero,prefs,book,chip,bright,pool,glass,put,ring,near}){
  const navy=0x202846,paper=0xffebc6,teal=0x2a777b,mint=0x80ffcd,gold=0xffae45;
  const {sin,cos,PI}=Math;
  function panel(p){
    if(p.open||!near(p))return;
    const {x,z}=p,wide=p.w>p.d,a=wide?0:PI/2;
    const part=(u,y,v,w,h,d,ink)=>put(book,x+(wide?u:v),y,z+(wide?v:-u),w,h,d,ink,0,a);
    if(p.glass){
      put(glass,x,.82,z,2.1,1.59,.08,0x86eaff,0,a);
      for(const j of [-1,1]){
        part(j*1.03,.82,0,.074,1.64,.14,navy);
        part(j*.97,.8,0,.064,.14,.15,gold);
        part(0,.82+j*.78,0,2.14,.08,.14,teal);
      }
      for(let j=-3;j<=3;j++)part(j*.275,.79,0,.19,.064,.09,p.hp<=3?gold:mint);
      for(let i=0;i<2;i++)put(bright,x+.045,1.21,z+.59-i*.17,.027,.49,.038,0xa6faff,0,a,-.61);
      if(p.hp<=3)for(let j=0;j<5;j++)put(bright,x+.06,.82,z,.027,1.02,.022,paper,0,a,j*.62);
      return;
    }
    // Match the existing panel footprint. The three clips on the upper
    // rail still come off as weapons break through. Clear the whole vignette
    // with its owner, including whatever the last presenter left behind.
    if(trim.model('roadmap_whiteboard',x,0,z,1.55,0,wide?0:-PI/2,0,0xffffff,.72,.83)){
      trim.shade(x,z,wide?3.1:.86,wide?.86:3.1);
      const hp=p.bay!=null?Math.ceil(p.hp/3):p.hp;
      for(let i=0;i<hp;i++)part(-.27+i*.26,1.452,0,.16,.075,.151,
        p.hp<3?0xff6247:p.site!=null?mint:gold);
      if(p.bay!=null){
        const id=['walk_cables','cake_slice','top_paperwork','top_tidy'][p.bay];
        trim.model(id,x-.28,.014,z+.19,p.bay===0?1:1.21,0,-.19);
      }
      return;
    }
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
    for(let j=0;j<(p.bay!=null?Math.ceil(p.hp/3):p.hp);j++)part(-.27+j*.26,1.37,0,.15,.079,.205,paper);
  }
  function transform(f,face,t){
    // Slide the hardware off the body, then turn each hinge into place.
    const u=prefs.motion?1:Math.min(1,(room.living.clock-f.changed)/.54);
    const k=1-(1-u)**3,ink=f.def.ink,hot=0xff6132;
    for(const side of [-1,1]){
      const x=side*(.36+.61*k),tilt=side*k*.34;
      face(.64*k*side,-.22,0,.61*k,.16,.29,navy,false,tilt);
      if(f.index===0){
        // Twin vertical heat sinks with a climbing load indicator.
        face(x,.04,0,.43,1.36,.46,navy,false,-tilt);
        for(let j=0;j<6;j++){
          const h=-.45+j*.195;
          face(x+h*Math.sin(tilt),.04+h,.25,.34,.1,.048,j===Math.floor(t*8)%6?hot:ink,true,-tilt);
        }
        face(x+side*.21,.75,0,.095,.34,.1,hot,true,-tilt);
      }else if(f.index===1){
        // Fan the HR files open like a pair of paper wings.
        for(let j=0;j<4;j++){
          const a=(.29+j*.34)*k;
          const px=side*(.51+Math.sin(a)*.64*k),py=Math.cos(a)*.75-.21;
          face(px,py,-.28+j*.095,.36,1.13,.075,j%2?paper:ink,false,-side*a);
          face(px+.38*side*Math.sin(a),py+.38*Math.cos(a),.14+j*.02,.23,.089,.05,hot,true,-side*a);
        }
      }else if(f.index===2){
        // Counter-rotating brass coin drums on the calculator.
        face(x,-.04,0,.74,.74,.4,navy,false,.785);
        face(x,-.04,.24,.39,.39,.13,gold,false,t*side*2);
        for(let j=0;j<8;j++){
          const a=j*PI/4+t*side*2;
          face(x+.36*cos(a),-.04+.36*sin(a),.32,.155,.135,.12,j%2?ink:gold,true,a);
        }
      }else{
        // Crown unfolds above the chair, armrests become gilded gauntlets.
        face(x,-.56,0,.55,.87,.61,navy,false,tilt);
        for(let j=0;j<3;j++)face(x-side*(j-1)*.083,-.8+j*.24,.36,.51,.13,.14,gold,true,tilt);
        face(x,.23,0,.18,.95,.24,gold,false,-tilt);
        face(x+.15*side,.77,0,.26,.26,.24,hot,true,.785);
        face(side*.33,.67*k,.21,.17,.51*k,.17,gold,false,-tilt);
      }
    }
    face(0,.68*k,.12,.32,.32,.23,hot,true,PI/4);
  }
  function suit(f,t){
    const b=f.b,ink=f.def.ink,y=1.72+.038*sin(t*4),x=b.px,z=b.pz,a=-PI/4;
    const face=(u,h,d,w,v,l,color,lit=false,tilt=0)=>put(lit?bright:book,x+(u-d)*.707,y+h,z+(u+d)*.707,w,v,l,color,0,a,tilt);
    const shell=(m,u,h,d,w,v,l,color,tilt=0)=>put(m,x+(u-d)*.707,y+h,z+(u+d)*.707,w,v,l,color,0,a,tilt);
    const {rim,dome}=trim;
    ring(b,.68,ink);
    shell(rim,0,-.57,.04,.89,.19,.66,navy);
    for(const j of [-1,1]){
      shell(dome,.49*j,-.55,0,.35,.26,.64,ink,-.14*j);
      shell(rim,.49*j,-.62,0,.31,.063,.59,navy);
    }
    if(f.second){
      transform(f,face,t);
      const blink=prefs.motion?0:sin(t*4)*.055;
      for(const j of [-1,1])face(j*.55,.24+blink,.32,.085,.32,.09,0xff7449,true,-j*.31);
    }
    if(f.index===0){
      // A domed network helmet with a smoked visor and twin receivers.
      shell(dome,0,.05,0,1.18,.96,.96,navy);
      shell(rim,0,.15,0,1.21,.116,.99,teal);
      shell(dome,0,.035,.36,1.06,.48,.47,0x163853);
      for(const j of [-1,1]){
        shell(dome,j*.575,-.11,0,.24,.53,.48,teal);
        shell(dome,j*.58,-.12,.15,.16,.27,.22,ink);
        face(j*.206,.027,.582,.24,.058,.048,ink,true,-j*.16);
        face(j*.49,.47,-.08,.052,.55,.051,navy,false,-j*.16);
        shell(dome,j*.53,.735,-.08,.128,.128,.128,j<0?0xff6132:mint);
      }
    }else if(f.index===1){
      // Rose headset with a curved band and boom microphone.
      for(let j=0;j<9;j++){
        const q=PI*j/8;
        shell(dome,.59*cos(q),.53*sin(q)-.04,0,.145,.31,.24,navy,q);
      }
      for(const j of [-1,1]){
        shell(dome,j*.59,-.18,0,.34,.61,.61,ink);
        shell(dome,j*.63,-.15,.19,.23,.33,.32,paper);
      }
      face(.41,-.42,.39,.55,.063,.08,navy,false,.36);
      shell(dome,.137,-.51,.43,.25,.16,.18,navy);
    }else if(f.index===2){
      // Stacked coin cap and tinted accountant's eyeshade.
      shell(dome,0,.02,0,.94,.64,.69,teal);
      shell(rim,0,-.06,.24,1.17,.088,.91,0x33b785);
      for(let i=0;i<3;i++){
        shell(rim,.05*i,.239+.088*i,0,.62,.113,.47,i===1?0xba652c:gold);
      }
      for(let j=-1;j<=1;j++)face(j*.165,.13,.338,.093,.056,.032,ink,true);
    }else{
      // High-backed leather, a scalloped brass crest and the same three
      // bars as the desk plaque. The visor turns red after the first phase.
      shell(dome,0,.16,-.06,1.13,.82,.82,0x593430);
      shell(rim,0,.16,0,1.11,.25,.86,0x914130);
      shell(rim,0,.39,0,1.02,.093,.81,gold);
      for(const j of [-1,0,1]){
        face(j*.34,.46,0,.21,.21,.24,gold,false,.78);
        face(j*.117,.20,.36,.078,j?.14:.23,.04,gold,true);
      }
      shell(rim,0,-.01,.29,1.17,.08,.55,navy);
      for(const j of [-1,1]){
        shell(dome,.21*j,-.14,.43,.41,.28,.14,navy,.09*j);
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
  function lastCall(l){
    const b=room.finale?.blast;
    if(!b||prefs.motion)return;
    const t=(l.clock-b.at)/1.25,u=1-(1-t)**3,fade=Math.min(1,(1-t)*4);
    const ink=[0x68eaff,paper,gold,0xff9355][b.index];
    if(t<.57)ring(b,.46+u*3.35,ink,.115);
    const count=room.particleTier>=1?12:20;
    for(let i=0;i<count;i++){
      const phase=2*PI*i/count,a=phase+(b.index===1?u*4:0);
      const r=.26+u*(1.35+.42*(i%4)),x=b.x+r*cos(a),z=b.z+r*sin(a);
      const y=Math.max(.1,.8+(6+i%3)*t-10*t*t);
      if(b.index===0){
        put(bright,x,y,z,.66*fade,.07,.11,ink,0,-a,t*4);
        put(book,x,y+.12,z,.34*fade,.15,.35,navy,t*3,-a,t*8);
      }else if(b.index===1){
        put(book,x,y+.56*sin(phase*3),z,.48*fade,.042,.62*fade,i%4?paper:0xff97aa,phase+t*4,-a,t*5);
      }else if(b.index===2){
        put(chip,x,y,z,.26*fade,.24*fade,.075*fade,gold,phase+t*11,-a,t*9);
        if(i%2===0)put(bright,x,y+.24,z,.055,.29*fade,.055,paper);
      }else{
        const h=(i%2?1.18:2.4)*sin(PI*t);
        put(bright,x,.15+h/2,z,.11*fade,h,.11,i%2?ink:gold);
        put(chip,x,.24+h,z,.2*fade,.3*fade,.2*fade,paper,0,a,t*5);
      }
    }
  }
  function signs(l){
    const e=room.finale?.escape;
    if(!e?.route||e.done)return;
    const {path,end}=e.route;
    if(near(end)){ring(end,.88,gold,.12);ring(end,.73,mint,.13);}
    let p=hero,step=.92,travel=0;
    for(const q of path){
      const a=Math.atan2(q.z-p.z,q.x-p.x),d=Math.hypot(q.x-p.x,q.z-p.z);
      while(step<d){
        if(travel+step>10)return;
        const x=p.x+step*cos(a),z=p.z+step*sin(a);
        const ink=prefs.motion||sin((travel+step)*1.7-l.clock*7)<.45?mint:paper;
        for(const side of [-1,1]){
          const angle=a+side*.68;
          put(bright,x-.24*cos(angle),.105,z-.24*sin(angle),.56,.05,.155,ink,0,-angle);
        }
        step+=1.14;
      }
      step-=d;travel+=d;p=q;
    }
  }
  function draw(l,t){
    lastCall(l);signs(l);
    if(l.fight)suit(l.fight,t);
    for(const p of l.panels)panel(p);
    if(l.records&&near(l.records)){
      const {x,z}=l.records;
      if(trim.model('files',x,0,z,1.07,0,-.38)){
        trim.shade(x,z,1.36,1.19);
        trim.model('form',x,.875,z,1.47,0,.19);
      }else{
        put(book,x,.32,z,.75,.63,.57,navy);
        for(const j of [-1,1]){
          put(book,x,.34+j*.145,z+.28,.69,.24,.064,teal);
          put(bright,x,.34+j*.145,z+.32,.26,.067,.035,paper);
        }
        put(book,x,.69,z,.56,.08,.39,gold,0,.19);
      }
      put(chip,x,.96+.1*sin(t*2.6),z,.11,.19,.11,mint);
    }
    if(l.vault&&near({x:21.6,z:-18.8})){
      ring({x:21.6,z:-18.8},1,gold);
      put(book,21.6,.35,-18.8,.97,.66,.73,teal);
      put(book,21.6,.71,-18.8,1.06,.14,.78,gold);
      put(chip,21.6,1.18+.12*sin(t*4),-18.8,.18,.31,.18,mint);
    }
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
      if(b.type==='glass'||b.type==='panel'){
        const pane=b.type==='glass',k=Math.min(1,(1.25-age)*4);
        if(!pane){
          const a=Math.min(1,age*age*4.8)*PI/2;
          const y=.08+.65*cos(a),v=.65*sin(a),wide=b.wide;
          put(book,b.x+(wide?0:v),y,b.z+(wide?v:0),wide?2.14*k:.12,1.3*k,wide?.12:2.14*k,
            teal,wide?a:0,0,wide?0:-a);
        }
        const n=room.phone?room.particleTier===2?6:12:24;
        for(let i=0;i<n;i++){
          const a=i*2.4,d=age*(.6+(i%6)*.44),y=Math.max(.082,.65+(i%4)*.27+age*(i%5)-7*age*age);
          const x=b.x+cos(a)*d,z=b.z+sin(a)*d;
          if(pane)put(chip,x,y,z,.045*k,.23*k,.095*k,i%3?0x6eeaff:paper,a+age*7,age*5,a);
          else put(book,x,y,z,.21*k,.019,.16*k,i%3?paper:navy,a,age*5,age*7);
        }
        continue;
      }
      if(b.type==='severance'){
        // Heavy gilt trim follows a short arc. Pay slips tumble behind it.
        for(let i=0;i<(room.particleTier?9:room.phone?17:36);i++){
          const a=i*2.4,v=1.1+(i%7)*.44,d=v*age*(1-.31*age);
          const x=b.x+d*sin(a),z=b.z+d*cos(a),k=Math.min(1,(1.25-age)*5);
          const h=Math.max(.08,1.2+age*(1.9+i%5*.82)-age*age*(i%3?5:9));
          if(i%3)put(book,x,h,z,.31*k,.021*k,.16*k,i%2?paper:mint,a+age*6,a,age*4);
          else put(bright,x,h,z,.19*k,.08*k,.08*k,gold,age*7,a,age*5);
        }
        continue;
      }
      const n=room.particleTier?5:room.phone?9:16,light=b.type==='light',rack=b.type==='rack';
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
    // A turn marker stays visible when a high cubicle hides the floor.
    const e=room.finale?.escape,q=e?.route?.path[0];
    if(q&&!e.done){
      const [x,y]=project(hero.x,hero.z,.55),[a,b]=project(q.x,q.z,.55);
      c.save();c.translate(x,y);c.rotate(Math.atan2(b-y,a-x));
      c.beginPath();c.moveTo(64,0);c.lineTo(42,-13);c.lineTo(48,0);c.lineTo(42,13);c.closePath();
      c.strokeStyle='#10162b';c.lineWidth=5;c.lineJoin='round';c.stroke();
      c.fillStyle=e.remaining<10?'#ffc65a':'#80ffcd';c.fill();c.restore();
    }
    if(!l.fight)return;
    c.save();
    for(const h of l.hazards){
      if(l.clock<h.start)continue;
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
        if(h.inner){
          for(let j=36;j>=0;j--){
            const angle=j*PI/18;
            const point=project(h.x+h.inner*cos(angle),h.z+h.inner*sin(angle),.11);
            if(j===36)c.moveTo(...point);else c.lineTo(...point);
          }
          c.closePath();
        }
      }
      shape(1);c.fillStyle=h.fired?'#ffc553a0':'#ff36262e';c.fill();
      c.lineWidth=5;c.strokeStyle='#2e1834';c.stroke();c.lineWidth=2.5;c.strokeStyle='#ff6554';c.stroke();
      shape(h.inner?1-progress*(1-h.inner/h.w):progress);c.strokeStyle=h.inner?'#80ffcd':'#ffe8c3';c.lineWidth=1.5;c.stroke();
    }
    c.restore();
  }
  return {draw,overlay};
}
