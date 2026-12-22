// Reuse painted Workshop props, LEDs and the room's floor rings.
function livingOfficeArt({trim,room,hero,prefs,book,chip,bright,pool,glass,put,ring,near}){
  const navy=0x202846,paper=0xffebc6,teal=0x2a777b,mint=0x80ffcd,gold=0xffae45;
  const {sin,cos,PI}=Math;
  // A fabric divider pivots as one assembly. The clips, pinned invoice
  // and brass rail stay attached until its feet hit the carpet.
  function partition(p,angle,k,ice=false,hit=false){
    const wide=p.wide??(p.w>p.d),s=sin(angle),c=cos(angle),side=p.sign||p.tilt||1;
    function piece(u,h,v,w,d,l,color){
      const reach=side*(s*h+c*v);
      put(book,p.x+(wide?u:reach),.045+(c*h-s*v)*k,p.z+(wide?reach:u),
          (wide?w:l)*k,d*k,(wide?l:w)*k,color,wide?side*angle:0,0,wide?0:-side*angle);
    }
    // A sprung reading lamp clips to the far end of the divider.
    // Its hinge rides the rail, even as the partition falls.
    const jolt=angle||prefs.motion?0:room.cinema?.rhythm.shake(p)||0;
    const tilt=.56*jolt,arm=.41*k;
    const u=-.76,base=1.42*k;
    const x=p.x+(wide?u*k:side*s*base),z=p.z+(wide?side*s*base:u*k);
    const ax=wide?side*angle:tilt,az=wide?tilt:-side*angle;
    const dx=wide?-sin(tilt):side*s*cos(tilt),dy=c*cos(tilt),dz=wide?side*s*cos(tilt):sin(tilt);
    piece(u,1.405,0,.24,.17,.25,navy);
    put(trim.rim,x+dx*arm*.45,.045+c*base+dy*arm*.45,z+dz*arm*.45,.055*k,.9*arm,.055*k,0xc2944a,ax,0,az);
    const lx=x+dx*arm,ly=.045+c*base+dy*arm,lz=z+dz*arm;
    put(trim.dome,lx,ly,lz,.45*k,.34*k,.45*k,0x186366,ax,0,az);
    put(trim.rim,lx-dx*.054*k,ly-dy*.054*k,lz-dz*.054*k,.46*k,.065*k,.46*k,0xffca6b,ax,0,az);
    put(trim.dome,lx-dx*.122*k,ly-dy*.122*k,lz-dz*.122*k,.32*k,.14*k,.32*k,0xffedbf,ax,0,az);
    const face=ice?0x79c7ce:hit?0x488a8c:0x357577;
    trim.shade(p.x,p.z,wide?2.62:.63,wide?.63:2.62);
    piece(0,.682,0,2.12,1.29,.13,navy);
    piece(0,.76,0,1.99,1.02,.156,face);
    piece(0,1.356,0,2.18,.087,.20,ice?0xcdffff:0xe4ba77);
    piece(0,.21,0,2.1,.05,.176,0xb2834c);
    for(const j of [-1,1]){
      piece(j*.89,.053,0,.16,.094,.42,navy);
      piece(j*1.027,.77,0,.055,1.13,.18,0x225158);
      piece(.43,.86,j*.087,.38,.47,.019,paper);
      piece(.43,1.075,j*.11,.087,.061,.038,0xad3726);
      if(!room.particleTier)for(let i=0;i<3;i++)piece(.398,.94-i*.08,j*.101,.24-i*.035,.021,.013,teal);
      // The note stays pinned along its top edge and lifts at the foot.
      const flap=1.17*Math.abs(jolt),reach=side*(s*1.1+c*j*.087);
      const bend=side*(angle-j*flap),offset=reach-.12*sin(bend);
      put(book,p.x+(wide?-.51:offset)*k,.045+(1.1*c-s*j*.087-.12*cos(bend))*k,
        p.z+(wide?offset:-.51)*k,(wide?.23:.018)*k,.24*k,(wide?.018:.23)*k,gold,
        wide?bend:0,0,wide?0:-bend);
    }
  }
  function panel(p){
    if(p.open||!near(p))return;
    const {x,z}=p,wide=p.w>p.d,a=wide?0:PI/2;
    const part=(u,y,v,w,h,d,ink)=>put(book,x+(wide?u:v),y,z+(wide?v:-u),w,h,d,ink,0,a);
    const ice=p.chilled>room.living.clock,hit=p.crack>room.living.clock;
    if(p.cubicle){
      partition(p,0,1,ice,hit);
      return;
    }
    if(p.glass){
      put(glass,x,.82,z,2.1,1.59,.08,ice?0xbaffff:0x86eaff,0,a);
      for(const j of [-1,1]){
        part(j*1.03,.82,0,.074,1.64,.14,navy);
        part(j*.97,.8,0,.064,.14,.15,gold);
        part(0,.82+j*.78,0,2.14,.08,.14,teal);
      }
      for(let j=-3;j<=3;j++)part(j*.275,.79,0,.19,.064,.09,p.hp<=3?gold:mint);
      for(let i=0;i<2;i++)put(bright,x+.045,1.21,z+.59-i*.17,.027,.49,.038,0xa6faff,0,a,-.61);
      // Hairline fractures fork from the strike, in the plane of the glass.
      const cracks=(p.bay==null?3:7)-p.hp;
      for(let j=0;j<Math.min(6,cracks*2);j++){
        const t=j*2.4,d=.18+.06*(j%3),u=cos(t)*d,v=sin(t)*d;
        const shard=(s,h,r,len)=>put(bright,x+(wide?s:.058),h,z+(wide?.058:-s),
          len,.018,.015,hit?gold:paper,wide?0:r,a,wide?r:0);
        shard(u,.87+v,t,d*2);
        shard(2*u+.085*cos(t+.61),.87+2*v+.085*sin(t+.61),t+.61,.17);
      }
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
    if(near(end))ring(end,.82,mint,.12);
    let p=hero,step=1.62,travel=0;
    for(const q of path){
      const a=Math.atan2(q.z-p.z,q.x-p.x),d=Math.hypot(q.x-p.x,q.z-p.z);
      while(step<d){
        if(travel+step>7)return;
        const x=p.x+step*cos(a),z=p.z+step*sin(a);
        const ink=prefs.motion||sin((travel+step)*1.7-l.clock*7)<.45?mint:paper;
        for(const side of [-1,1]){
          const angle=a+side*.68;
          put(bright,x-.145*cos(angle),.105,z-.145*sin(angle),.33,.028,.082,ink,0,-angle);
        }
        step+=1.88;
      }
      step-=d;travel+=d;p=q;
    }
  }
  // The room changes shift at half health. Reuse existing instanced props.
  function changeover(l){
    const f=l.fight;
    if(!f?.second||prefs.motion||f.last)return;
    const u=(l.clock-f.changed)/1.18;
    if(!(u>=0&&u<1))return;
    const k=Math.min(1,u*9,(1-u)*4),n=room.particleTier===2?3:room.phone||room.particleTier?6:12;
    const {x,z}=f.b;
    for(let i=0;i<n;i++){
      const a=i*2*PI/n,dist=1.42+1.8*u;
      if(f.index===0){
        // A surge races up the rack LEDs in two banks.
        const y=.31+2.2*((u*1.6+(i%3)/3)%1);
        put(bright,x+(i%2?1:-1)*1.44,y,z+.31*(i-n/2),.19*k,.055,.39*k,f.def.ink);
      }else if(f.index===1){
        const v=a+u*3.7;
        put(book,x+dist*cos(v),.22+u*(1.6+i%3*.46),z+dist*sin(v),.36*k,.025,.46*k,i%3?paper:f.def.ink,v,v,u*6);
      }else if(f.index===2){
        // A fan of stamped receipts cascades in alternating columns.
        const v=(u+i/n*.34)%1;
        put(book,x+dist*cos(a),.15+2.6*(1-v*v),z+dist*sin(a),.32*k,.028,.69*k,paper,v*4,a,.14);
        put(bright,x+dist*cos(a),.16+2.6*(1-v*v),z+dist*sin(a),.22*k,.041,.15*k,0xb64232,v*4,a,.14);
      }else{
        const h=.15+2.5*sin(PI*u)*(i%2?.47:1);
        put(bright,x+2.32*cos(a),h/2,z+2.32*sin(a),.09*k,h,.09*k,gold,0,-a);
        put(chip,x+2.32*cos(a),h,z+2.32*sin(a),.19*k,.15*k,.19*k,paper,0,-a);
      }
    }
  }
  function draw(l,t){
    lastCall(l);signs(l);changeover(l);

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
        const pane=b.type==='glass',k=Math.min(1,(1.25-age)*4),force=b.impulse;
        const cold=force?.kind==='thermo',ram=force?.kind==='chair',ink=force?.kind==='toner';
        if(b.cubicle){
          const a=Math.min(1,age*age*(ram?8:cold?3.4:4.8))*PI/2;
          partition(b,a-(age>.46?.14*Math.abs(sin((age-.46)*21))*Math.max(0,1-(age-.46)*4):0),k);
        }else if(!pane){
          const a=Math.min(1,age*age*(ram?8:cold?3.4:4.8))*PI/2;
          const y=.08+.65*cos(a),v=.65*sin(a),wide=b.wide;
          put(book,b.x+(wide?0:v),y,b.z+(wide?v:0),wide?2.14*k:.12,1.3*k,wide?.12:2.14*k,
            teal,wide?a:0,0,wide?0:-a);
        }
        const n=room.phone?room.particleTier===2?6:12:24;
        for(let i=0;i<n;i++){
          const t=cold?Math.max(0,age-.03*(i%5)):age;
          const a=i*2.4,d=t*(.6+(i%6)*.44),lift=ram?.46:cold?1.22:1;
          const y=Math.max(.082,.65+(i%4)*.27+t*(i%5)*lift-7*t*t);
          const travel=t*(ram?2.35:ink?-.93:1.25)*(1-.36*t);
          const side=force?force.deflect*1.65+force.spin*.48:0;
          const x=b.x+cos(a)*d+(force?travel*(force.dx+side*force.dz+force.windX):0);
          const z=b.z+sin(a)*d+(force?travel*(force.dz-side*force.dx+force.windZ):0);
          const tint=ink?0x644187:cold?0xb7faff:pane?0x6eeaff:paper;
          if(pane)put(chip,x,y,z,.045*k,.23*k,.095*k,i%3?tint:paper,a+t*7,t*5,a);
          else put(book,x,y,z,.21*k,.019,.16*k,i%3?tint:navy,a,t*5,t*7);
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
      const angle=Math.atan2(b-y,a-x);
      floorInk.tip(c,x+42*cos(angle),y+42*sin(angle),angle,8,e.remaining<10?'#ffc65a':'#80ffcd');
    }
    if(!l.fight)return;
    c.save();
    for(const h of l.hazards){
      if(l.clock<h.start)continue;
      c.globalAlpha=l.danger&&!h.threat?.47:1;
      const a=cos(h.angle),b=sin(h.angle),progress=Math.min(1,(l.clock-h.start)/(h.at-h.start));
      if(h.round){
        const distance=Math.hypot(hero.x-h.x,hero.z-h.z);
        floorInk.circle(c,project,h.x,h.z,h.w,h.inner,progress,h.fired,distance<h.w&&distance>=h.inner);
      }else{
        floorInk.lane(c,project,h.x-h.w*a/2,h.z-h.w*b/2,a,b,h.w,h.d/2,progress,'#ff574e',h.fired,prefs.motion);
      }
    }
    // A split enamel ring on the floor leaves the destination visible.
    const p=l.fight.step;
    if(l.danger&&p){
      c.globalAlpha=1;
      const [x,y]=project(p.x,p.z,.12);
      c.beginPath();
      for(let i=0;i<2;i++){
        const a=PI*(i+.11);
        c.moveTo(x+12*cos(a),y+7*sin(a));
        c.ellipse(x,y,12,7,0,a,a+.78*PI);
      }
      c.lineCap='round';c.lineWidth=4.5;c.strokeStyle='#122038';c.stroke();
      c.lineWidth=2.4;c.strokeStyle='#90ffda';c.stroke();
    }
    c.restore();
  }
  return {draw,overlay};
}
