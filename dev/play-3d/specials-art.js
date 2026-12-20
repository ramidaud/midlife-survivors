// Use the established instanced office batches even for the big attacks.
// Floor cues stay below the crowd. Safety markings draw over this layer.
function createSpecialArt({room,hero,put,book,chip,bright,ring,near,prefs}){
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
    if(active)ring(p,prefs.motion?4.35:.57+3.78*Math.min(1,age/.54),ink,.135);
    part(0,.058,0,1.04,.092,.88,navy);
    for(const j of [-1,1]){
      part(.46*j,.12,0,.09,.08,.84,ink);
      part(0,.12,j*.38,.94,.07,.052,gold);
      part(.41*j,.16,.28,.065,.035,.041,cream,true);
    }
    if(p.id===0){
      // A rack rises from the grate. LED banks ripple down its face.
      for(let i=0;i<4;i++){
        const h=.176+i*(.075+.15*lift);
        part(0,h,0,.72,.075,.54,i%2?0x42557a:navy);
        part(-.21,h,.28,.23,.038,.038,ink,true);
        part(.21,h,.28,.072,.038,.04,sin(t*4+i)>0?cream:ink,true);
      }
    }else if(p.id===1){
      part(0,.15,0,.71,.11,.54,cream);
      part(0,.23,0,.41,.09,.41,ink,true,PI/4);
      for(let i=0;i<6;i++){
        const a=i*PI/3+t*.6;
        put(chip,p.x+.32*cos(a),.28+lift*.43,p.z+.32*sin(a),.087,.09,.087,ink);
      }
    }else if(p.id===2){
      for(let i=-3;i<=3;i++)part(.106*i,.173,0,.065,.085,.49,i%2?cream:ink);
      part(0,.236,-.18,.47,.023,.285,cream);
      for(let i=0;i<6;i++)part((i-2.5)*.081,.219,.15,.05,.02,.12+.22*(.5+.5*sin(t*4+i)),ink);
    }else{
      if(active&&p.x>45&&!prefs.motion)blinds(age);
      for(let i=-2;i<=2;i++)part(0,.155+lift*(i+3)*.23,i*.116,.77,.079,.093,i%2?gold:0x91443a);
      part(0,.21+lift*.82,0,.27,.06,.27,ink,true,PI/4);
      part(0,.243+lift*.82,0,.138,.018,.138,navy,false,PI/4);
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
      const a=Math.atan2(hero.x-g.x,hero.z-g.z),x=g.px+.24*sin(a),z=g.pz+.24*cos(a);
      put(book,x,.52,z,.73,.81,.096,navy,0,a);
      put(bright,x+.064*sin(a),.5,z+.064*cos(a),.596,.64,.038,0x28788a,0,a);
      for(const j of [-1,1]){
        put(bright,x+.09*sin(a),.51+j*.28,z+.09*cos(a),.62,.049,.05,0x7dffff,0,a);
        put(bright,x+j*.09*cos(a)+.09*sin(a),.53,z-j*.09*sin(a)+.09*cos(a),.068,.27,.05,cream,0,a);
      }
    }
  }
  function attack(q){
    const {x,z,a,ink,key}=q;
    const t=prefs.motion?.48:Math.min(1,(s.time-q.at)/.86);
    if(t>=1)return;
    const k=Math.min(1,(1-t)*4),f=1-(1-t)**3;
    const n=room.phone?(room.lightPhone?7:12):21;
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
        put(key==='coffee'?chip:book,x+d*cos(a)-v*sin(a),h,z+d*sin(a)+v*cos(a),
          .16*k,.125*k,.11*k,i%2?ink:cream,t*8,-a,i);
      }
    }else if(key==='replyAll'){
      for(const p of q.spots){
        ring(p,.64*f,ink);
        put(book,p.x,1.03+t*.83,p.z,.46*k,.31*k,.07*k,cream,0,-PI/4);
        put(bright,p.x-.04,1.03+t*.83,p.z+.04,.16*k,.16*k,.04*k,ink,0,-PI/4,.78);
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
      if(spin)ring(q,r*.79,gold,.13);
      for(let i=0;i<n;i++){
        const v=cone?a+(i/(n-1)-.5)*2.12:i*tau/n+(spin?4*t:0);
        const h=ice?.84:spin?.27:.39;
        put(ice?chip:bright,o.x+r*cos(v),.13+h*.48,o.z+r*sin(v),.095*k,h*k,
          (spin?.67:ice?.19:.29)*k,i%3?ink:cream,spin?.34:0,-v,ice?-.45:.12);
      }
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
    if(q)attack(q);
  }
  return {draw,hide};
}
