// Use the established instanced office batches even for the big attacks.
// Floor cues stay below the crowd. Safety markings draw over this layer.
function createSpecialArt({trim,room,hero,put,book,chip,bright,ring,near,prefs}){
  const s=room.specials,tag=document.querySelector('#ultimate');
  const {sin,cos,PI}=Math,tau=2*PI,S=Math.SQRT1_2;
  const navy=0x1d2541,gold=0xf5bc59,cream=0xffedcc;
  let prior,slot;
  function hide(){
    tag.hidden=true;prior=null;
    slot?.classList.remove('charged');slot=null;
  }
  // The bottom rail reaches the sill on exactly the trap's hit frame.
  // Each slat unfurls from the valance, then the louvers coil open again.
  function blinds(age){
    const phase=age/.54;
    const drop=Math.max(0,Math.min(1,phase*phase,(1.42-age)/.57));
    const count=room.phone?10:14,step=2.72/count;
    for(const east of [false,true]){
      function slat(y,h,ink,lit,angle=0){
        put(lit?bright:book,east?53.99:49.77,y,east?-21.93:-27.85,
          east?.1:8.86,h,east?12.06:.1,ink,east?0:angle,0,east?angle:0);
      }
      const opening=.25+1.05*(1-drop);
      for(let i=0;i<count;i++){
        const y=3.28-(i+.5)*step*drop;
        slat(y,step*.86*drop+.006,i%2?0x244458:0x325568,false,opening);
      }
      slat(3.255-2.72*drop,.071,age<.54?gold:cream,true);
    }
  }
  function machinery(p,selected){
    const age=s.time-p.start,active=age<1.42,t=prefs.motion?0:s.time;
    const lift=active&&!prefs.motion?Math.sin(PI*Math.min(1,age/.59)):0;
    const ink=p.ready<=s.time||active?p.ink:0x59677b;
    function part(u,h,v,w,d,l,c,lit=false,a=0){
      put(lit?bright:book,p.x+(u-v)*S,h,p.z+(u+v)*S,w,d,l,c,0,-PI/4+a);
    }
    if(selected)ring(p,.74,ink,.14);
    if(active&&!p.backfire)ring(p,prefs.motion?4.35:.57+3.78*Math.min(1,age/.54),ink,.135);
    trim.pad(p,p.label==='Seal vault'?6:p.id,ink,active,p.ready<=s.time,selected,t,1-(p.ready-s.time)/s.cooldown);
    if(!active)return;
    // The mechanism stays beside the step. Keep the hero's boots in view.
    if(p.id===2){
      if(!prefs.motion&&p.stack)for(const sheet of p.stack){
        const u=Math.min(1,Math.max(0,(age-.1)/.44))**2;
        put(book,sheet.x+(p.x+.59-sheet.x)*u,.06+.7*u,p.z+(sheet.z-.59-p.z)*u,
          .24,.018,.34,cream,-u,sheet.angle+u*4);
      }
      if(!prefs.motion&&age>.54){
        const count=room.particleTier?7:room.phone?12:22;
        for(let i=0;i<count;i++){
          const f=(age-.54-i%4*.032)/.73;
          if(f<0||f>1)continue;
          const a=i*2.4,r=f*(1+i%5*.32);
          put(book,p.x+.59+r*cos(a),.63*(1-f)+4.1*f*(1-f),p.z-.59+r*sin(a),
            .065,.012,.11,i%4?cream:ink,f*8,a,i+f*11);
        }
      }
      if(!prefs.motion)for(let i=0;i<9;i++){
        const f=Math.min(1,Math.max(0,(age-.16-.025*i)/.86));
        if(f<=0||f>=1)continue;
        part((i-4)*(.059+.14*f),.45+Math.sin(PI*f)*.52-.38*f,
          -.58+f*1.49,.051,.022,.218,cream,false,i*f);
      }
      return;
    }
    const pad=p;
    p={x:pad.x+.59,z:pad.z-.59,id:pad.id};
    const up=prefs.motion?.74:Math.max(0,Math.min(1,age*5,(1.42-age)*4));
    if(p.id===0){
      for(let i=0;i<3;i++)part(-.135,.264+i*.154,.261,.18,.047,.031,i===Math.floor(t*6)%3?cream:ink,true);
    }else if(p.id===1){
      if(!trim.model('top_paperwork',p.x,.158-.43*(1-up),p.z,1.27,0,.18)){
        part(0,.15,0,.71,.11,.54,cream);
        part(0,.23,0,.41,.09,.41,ink,true,PI/4);
      }
      for(let i=0;i<6;i++){
        const a=i*PI/3+t*.6;
        put(chip,p.x+.32*cos(a),.28+lift*.43,p.z+.32*sin(a),.087,.09,.087,ink);
      }
    }else{
      if(active&&p.x>45&&!prefs.motion)blinds(age);
      for(let i=-2;i<=2;i++)part(0,.155+lift*(i+3)*.23,i*.116,.77,.079,.093,i%2?gold:0x91443a);
      if(!trim.model('award_trophy',p.x,.2+lift*.82,p.z,1.52,0,-PI/4)){
        part(0,.21+lift*.82,0,.27,.06,.27,ink,true,PI/4);
        part(0,.243+lift*.82,0,.138,.018,.138,navy,false,PI/4);
      }
      if(active&&!prefs.motion&&age>.54){
        const f=(age-.54)/.88;
        for(let i=0;i<12;i++){
          const a=i*PI/6,r=1+f*3.35;
          put(book,p.x+r*cos(a),.19+.45*sin(f*PI),p.z+r*sin(a),.095,.11,1.05*(1-f),gold,0,-a);
        }
      }
    }
  }
  function shields(){
    const squad=room.incidents?.formation;
    if(!squad||!room.incidents.covered(squad.chief))return;
    const b=squad.chief;
    ring(b,.68,0x66d8ff,.12);
    for(const g of squad.guards){
      if(!room.incidents.guarding(g))continue;
      trim.shield(g,room.incidents.facing(g)??Math.atan2(hero.x-g.x,hero.z-g.z),0x64ffcf,true);
    }
  }
  function attack(q){
    const {x,z,a,ink,key}=q;
    const t=prefs.motion?.48:Math.min(1,(s.time-q.at)/.86);
    if(t>=1)return;
    const k=Math.min(1,(1-t)*4),f=1-(1-t)**3;
    const n=room.particleTier===2?6:room.lightPhone?7:room.particleTier?9:room.phone?12:21;
    const center={x:q.tx,z:q.tz};
    function ray(theta,color,r,offset=0){
      const d=r*f;
      put(bright,x+.5*d*cos(theta)-offset*sin(theta),.37,z+.5*d*sin(theta)+offset*cos(theta),d,.075*k,.078*k,color,0,-theta);
    }
    if(key==='coffee'||key==='remote'||key==='sticky'||key==='wordNo'){
      const rewind=key==='remote',r=rewind?1-f:f;
      for(const j of [-1,1])ray(a,ink,5.45,j*(key==='coffee'?.19:.57));
      for(let i=0;i<n;i++){
        const u=(r+i/n)%1,d=5.45*u,v=.31*sin(12*u+8*t),h=.49+.21*cos(12*u+8*t);
        const px=x+d*cos(a)-v*sin(a),pz=z+d*sin(a)+v*cos(a);
        if(key==='coffee'){
          put(trim.dome,px,h,pz,.28*k,.115*k,.11*k,i%3?0xcf6025:cream,0,-a);
          put(trim.dome,px+.031*cos(a),h+.048*k,pz+.031*sin(a),.12*k,.038*k,.045*k,ink,0,-a);
        }else if(rewind){
          for(const j of [-1,1])put(bright,px,h+.055*j,pz,.16*k,.047*k,.055*k,ink,0,-a,j*.74);
        }else if(key==='sticky'){
          put(book,px,h,pz,.196*k,.182*k,.018*k,0xffce58,t*4,-PI/4,.25);
          put(bright,px,h+.06,pz,.205*k,.043*k,.039*k,cream,t*4,-PI/4,.25);
        }else{
          put(trim.rim,px,h,pz,.219*k,.045*k,.219*k,ink,PI/2,-PI/4);
          put(bright,px-.025,h,pz+.025,.158*k,.043*k,.035*k,cream,0,-PI/4);
        }
      }
    }else if(key==='cooler'||key==='toner'){
      if(key==='toner')ring(center,1.85*f,ink);
      for(let i=0;i<n;i++){
        const a=i*2.4+f*2,r=1.85*(key==='cooler'?1-f:f);
        put(chip,q.tx+r*cos(a),.16+sin(PI*t)*(.36+.09*(i%5)),q.tz+r*sin(a),
          .093*k,.19*k,.085*k,key==='toner'&&i%2?navy:ink,a,t*7);
      }
    }else if(key==='replyAll'){
      for(const p of q.spots){
        const y=1.03+t*.61;
        if(room.workshopArt.put('letter',p.x,y,p.z,.41*k,-.68,-PI/4,.26*t))continue;
        put(book,p.x,y,p.z,.56*k,.39*k,.07*k,navy,0,-PI/4);
        put(bright,p.x-.04,y,p.z+.04,.51*k,.33*k,.048*k,cream,0,-PI/4);
        for(const j of [-1,1])put(book,p.x-.071+j*.087*k,y+.047*k,p.z+.071+j*.087*k,.31*k,.037*k,.034*k,0x285060,0,-PI/4,j*.49);
        put(trim.dome,p.x-.097,y-.029*k,p.z+.097,.115*k,.115*k,.054*k,0xc84137,0,-PI/4);
      }
    }else if(key==='casserole'){
      for(const p of q.spots){
        ring(p,1.37*f,ink);
        for(let i=0;i<7;i++){
          const r=i*tau/7;
          put(chip,p.x+.84*f*cos(r),.17+sin(t*PI)*.63,p.z+.84*f*sin(r),.17*k,(.43+.15*cos(i))*k,.17*k,i%2?ink:gold,.14,r,.21);
        }
      }
    }else if(key==='spreadsheet'||key==='podcast'){
      const split=key==='podcast';
      for(const j of split?[-.31,.31]:[0,PI/2,PI,1.5*PI])ray(a+j,ink,5.5);
    }else{
      const circle=key==='thermo'||key==='ooo',o=circle?center:q;
      const cone=key==='dadJoke',ice=key==='thermo',spin=key==='chair';
      const r=(cone?5.5:ice?2.3:circle?2.75:spin?3.2:3.75)*f;
      if(!cone)ring(o,r,ink,.16);

      for(let i=0;i<n;i++){
        const v=cone?a+(i/(n-1)-.5)*2.12:i*tau/n+(spin?4*t:0);
        const h=ice?.84:spin?.27:.39;
        put(ice?chip:bright,o.x+r*cos(v),.13+h*.48,o.z+r*sin(v),.095*k,h*k,
          (spin?.67:ice?.19:.29)*k,i%3?ink:cream,spin?.34:0,-v,ice?-.45:.12);
      }
    }
  }
  // Reuse the enamel, paper and lighting batches. Take over from the
  // launch at impact instead of stacking a second full-screen effect.
  function finish(q){
    const {key,ink}=q,{x,z,r,at}=q.finish;
    const t=prefs.motion?.45:Math.min(1,(s.time-at)/.54);
    if(t>=1)return;
    const f=1-(1-t)**3,lift=sin(PI*t),k=Math.min(1,4*(1-t));
    const n=prefs.motion||room.particleTier===2?3:room.phone||room.particleTier?5:8;
    for(let i=0;i<n;i++){
      const a=q.a+i*tau/n,u=cos(a),v=sin(a),d=r*(.21+.74*f);
      const h=.13+lift*(i%2?.55:.94),px=x+d*u,pz=z+d*v;
      if(key==='coffee'){
        // Break a crown of crema into droplets.
        room.workshopArt.put('drop',px,h,pz,.34*k,-.81,-PI/4,a+2.8*t,0,i%2?0xffe4bb:cream);
        put(trim.dome,px,.09+lift*.27,pz,.13*k,.47*lift,.13*k,cream,0,-a,.51);
      }else if(key==='chair'){
        const b=a+f*3.8;
        put(trim.rim,x+d*cos(b),.21+.21*lift,z+d*sin(b),.28*k,.14*k,.28*k,navy,PI/2,-b,t*7);
        put(bright,x+d*cos(b-.19),.14,z+d*sin(b-.19),.064*k,.058*k,.48*k,gold,0,-b);
      }else if(key==='replyAll'){
        const b=a+t*2,radius=r*(.91-.81*t);
        room.workshopArt.put('letter',x+radius*cos(b),.22+t*1.21,z+radius*sin(b),.46*k,-.71,-PI/4,b);
      }else if(key==='thermo'){
        const ice=(i%2?.87:1.38)*lift;
        put(chip,px,.15+ice*.5,pz,.23*k,ice+.03,.22*k,i%2?ink:cream,0,-a,-.4);
      }else if(key==='cooler'){
        const b=a-3*f,radius=r*(1-f*.86);
        put(trim.dome,x+radius*cos(b),.12+lift*.94,z+radius*sin(b),.29*k,.37*k,.29*k,ink,0,-b,.32);
      }else if(key==='toner'){
        const blot=r*(.56+.42*f)*(i%2?1:.68);
        put(trim.dome,x+blot*u,.07,z+blot*v,.53*k,.075,.39*k,navy,0,a);
        put(trim.dome,px,.15+lift*.43,pz,.17*k,.21*k,.17*k,ink,0,-a,-.62);
      }else if(key==='sticky'||key==='spreadsheet'||key==='ooo'){
        const row=key==='spreadsheet',away=key==='ooo';
        const b=row?i*PI/2:away?a-3*t:a;
        const dist=row?d*(i<4?1:.54):away?r*(1-t):d;
        put(book,x+dist*cos(b),away?h+t:.18+lift*.43,z+dist*sin(b),.37*k,.038,.3*k,
          i%2?ink:cream,away?t*6:lift, -b,row?0:t*3);
      }else if(key==='wordNo'||key==='remote'){
        const back=key==='remote',b=q.a+(i/(n-1)-.5)*1.84;
        const radius=back?r*(1-t):d;
        put(bright,x+cos(b)*radius,.22+.25*lift,z+sin(b)*radius,.39*k,.11*k,.11*k,back?ink:0xff6245,0,-b,back?-.62:.5);
      }else if(key==='casserole'){
        put(trim.dome,px,h,pz,.22*k,.44*k,.22*k,i%2?gold:ink,0,-a,.44);
      }else{
        const mic=key==='dadJoke',split=key==='podcast';
        const b=mic?q.a+(i/(n-1)-.5)*1.7:split?q.a+(i%2?1:-1)*(.26+i*.075):a;
        put(trim.rim,x+d*cos(b),mic?1.23-f:.22+.18*lift,z+d*sin(b),
          .11*k,(split?.75:.42)*k,.11*k,i%2?ink:cream,0,-b,mic?PI*f:.17);
      }
    }
  }
  // A travelling streak and a weapon-shaped tip, drawn in the existing
  // batches. Reduced motion keeps just the contact mark at the target.
  function riposte(q){
    const {key,dx,dz}=q,t=Math.min(1,(s.time-q.at)/.32);
    const u=prefs.motion?1:1-(1-t)**3;
    const x=q.x+(q.tx-q.x)*u,z=q.z+(q.tz-q.z)*u;
    const y=.6+sin(PI*u)*.51,ink=prefs.noir?0xff2642:q.ink;
    const k=Math.min(1,(1-t)*3),a=-Math.atan2(dz,dx);
    if(!prefs.motion){
      const tail=Math.min(.84,Math.hypot(x-q.x,z-q.z))*.5*k;
      put(bright,x-dx*tail,y,z-dz*tail,2*tail,.034,.064,ink,0,a);
    }
    // Borrow the same enamel pieces as the attacks and the desk kit.
    const spin=prefs.motion?0:t;
    if(key==='chair'&&trim.model('chair',x,y,z,.61*k,.17,a+spin*4.5,.16))return;
    if(key==='replyAll'&&room.workshopArt.put('letter',x,y,z,.63*k,-.62,-PI/4,spin*2))return;
    if(key==='coffee'&&room.workshopArt.put('drop',x,y,z,.49*k,-.71,-PI/4,spin*3))return;
    if(key==='remote'&&room.workshopArt.put('remote',x,y,z,.61*k,-.59,-PI/4,-spin))return;
    if(key==='spreadsheet'&&room.workshopArt.put('key',x,y,z,.49*k,-.86,-PI/4,spin))return;
    if(key==='casserole'&&trim.model('top_lunch',x,y,z,.78*k,.18,a+spin*2))return;
    if(key==='replyAll'||key==='sticky'||key==='spreadsheet'){
      put(book,x,y,z,.41*k,.042,.29*k,cream,0,a);
      put(bright,x,y+.036,z,.13*k,.025,.13*k,ink,0,a+.79);
    }else if(key==='chair'){
      put(book,x,y,z,.36*k,.078,.39*k,navy,0,a);
      put(bright,x-.16*dx,y+.14,z-.16*dz,.072*k,.32*k,.38*k,ink,0,a);
    }else if(key==='thermo'||key==='ooo'){
      for(let i=0;i<3;i++)put(bright,x,y,z,.59*k,.047,.057,ink,0,a+i*PI/3);
    }else{
      if(key==='cooler'||key==='toner'){
        const oil=key==='toner',radius=(oil?u:1-u)*.37+.095;
        for(let i=0;i<3;i++){
          const v=i*tau/3+spin*3;
          put(trim.dome,x+radius*cos(v),y+.14*sin(v),z+radius*sin(v),.17*k,.21*k,.17*k,oil&&i?navy:ink);
        }
        return;
      }
      const size=.15;
      put(chip,x,y,z,size*k,size*k,size*k,ink,0,a);
      if(!room.lightPhone)for(const side of [-1,1])
        put(bright,x+side*.14*dz,y,z-side*.14*dx,.24*k,.04,.065,ink,0,a+side*.42);
    }
  }
  function draw(selected){
    if(room.personality?.scene){hide();return;}
    const q=s.current;
    if(q!==prior){
      hide();prior=q;
      if(q){
        slot=document.querySelector('.slots [data-weapon="'+q.key+'"]');
        slot?.classList.add('charged');
        tag.textContent=q.name;
        tag.style.color='#'+q.ink.toString(16).padStart(6,'0');
        tag.hidden=false;
      }
    }
    shields();
    for(const p of s.traps)if(near(p))machinery(p,p===selected);
    for(const f of s.strips)if(near(f)){
      put(book,f.x,.54,f.z,.52,.052,.14,f.hot?0xffc666:cream,0,-f.angle);
      put(bright,f.x-.31*f.dx,.54,f.z-.31*f.dz,.34,.035,.049,f.hot?0xff613a:0x70f5bf,0,-f.angle);
    }
    for(const shot of s.returns)riposte(shot);
    if(q?.finish)finish(q);
    else if(q)attack(q);
  }
  return {draw,hide};
}
