// Fold-out equipment shares the existing toon and emissive batches. X is
// screen right, V faces the camera. Components hinge around the central spine.
function createStaffArt({trim,room,hero,bills,prefs,near,book,chip,bright,put}){
  const p=room.personality,S=Math.SQRT1_2,navy=0x232641,cream=0xffedc7,gold=0xffb64e,red=0xff6647;
  const {cos,sin,PI}=Math;
  // Lateral travel, lift, twist and return time in seconds. The spring
  // reverses once before settling. No pose feeds back into the hit test.
  const actions={
    coffee:[-.09,.23,.07,.34],chair:[-.23,.06,-.62,.54],
    replyAll:[.11,.19,.19,.44],thermo:[-.07,.12,-.36,.32],
    casserole:[.16,.38,.23,.57],dadJoke:[-.06,-.39,.47,.4],
    remote:[-.29,.09,-.48,.31],spreadsheet:[.18,-.17,.61,.45],
    podcast:[-.18,.18,.29,.51],phones:[.14,.17,-.16,.29],
    wordNo:[-.14,-.31,-.09,.28],ooo:[-.27,.29,.57,.62],
    cooler:[-.06,-.21,.17,.49],toner:[-.05,-.29,.04,.26],
    sticky:[.21,-.08,-.36,.37]
  };
  function mount(q,ultimate=false){
    const a=ultimate?(room.specials.time-q.at)/1.03:(p.clock-q.at)/.62;
    if(prefs.motion&&a<0)return;
    const elapsed=a*1.03,t=prefs.motion?.5:Math.max(0,elapsed);
    const swing=prefs.motion?1:Math.max(0,Math.min(1,ultimate?1+elapsed/.21:a*4,(1-a)*5));
    const open=sin(swing*PI/2),pose=ultimate&&!prefs.motion?actions[q.key]:null;
    const phase=pose?Math.min(1,t/pose[3]):0;
    const spring=elapsed<0?-.52*open:sin(phase*PI*2)*(1-phase)**2*1.74;
    const finish=t>.57?sin(PI*(t-.57)/.46):0;
    const kick=pose?spring-.37*finish:0;
    const u=ultimate?-1.1+(pose?pose[0]*kick:0):q.slot*(.62+.36*open),v=ultimate?-.18:q.slot?.18:1.04;
    const x=hero.x+(u-v)*S,z=hero.z+(u+v)*S;
    const y=ultimate?1.59+(pose?pose[1]*kick+.14*finish:0):q.slot?1.35+.13*open:.81;
    const k=(ultimate?1.08:.84)*(room.phone?.81:1)*(.26+.74*open),ink=q.ink,rim=q.mode===2?gold:cream;
    function part(u,h,v,w,d,l,c,roll=0,lit=false){
      put(lit?bright:book,x+(u-v)*S*k,y+h*k,z+(u+v)*S*k,w*k,d*k,l*k,c,0,-PI/4,roll);
    }
    function sculpt(m,u,h,v,w,d,l,c,r=0){
      put(m,x+(u-v)*S*k,y+h*k,z+(u+v)*S*k,w*k,d*k,l*k,c,0,-PI/4,r);
    }
    const glow=(u,h,v,w,d,l,color=ink,r=0)=>part(u,h,v,w,d,l,color,r,true);
    const tilt=(1-open)*1.35+(pose?pose[2]*kick:0);
    // One folding miniature per special, driven by the attack clock.
    if(ultimate){
      const turn=prefs.motion?0:elapsed<0?-.74*open:
        -.74+(2*PI+.74)*(1-(1-Math.min(1,t/.74))**3)+.23*finish;
      const at=(u,h,v)=>[x+(u-v)*S*k,y+h*k,z+(u+v)*S*k];
      const wing=.15+.32*open;
      if(q.key==='coffee'){
        // Three extending espresso nozzles and a ceramic pressure chamber.
        sculpt(trim.rim,0,-.15,0,.58,.46,.58,0x245658);
        sculpt(trim.rim,0,.12,0,.65,.09,.65,gold);
        sculpt(trim.dome,0,.12,0,.54,.41,.54,cream);
        for(let j=-1;j<=1;j++){
          const jet=pose?Math.max(0,sin(PI*Math.min(1,Math.max(0,t-(j+1)*.055)/.23))):0;
          const u=j*.27*open,r=j*(.51*open+.26*jet);
          sculpt(trim.rim,u,-.13+.08*jet,.24,.17,.47,.17,navy,r);
          sculpt(trim.rim,u*1.36,-.32+.09*jet,.25,.19,.095,.19,gold,r);
          room.workshopArt.put('drop',...at(u*(1.5+.53*jet),-.43-.3*jet,.27),.21*k,-.6,-PI/4,r,0,0xb3faff);
        }
        return;
      }
      if(q.key==='chair'){
        trim.model('chair',x,y-.39*k,z,.72*k,0,-.74+turn,.08*open+.19*kick);
        for(let j=0;j<4;j++){
          const r=j*PI/2+turn,u=cos(r)*wing,v=sin(r)*wing;
          sculpt(trim.rim,u,-.31,v,.22,.115,.22,navy);
          sculpt(trim.rim,u,-.236,v,.16,.045,.16,gold);
        }
        return;
      }
      if(q.key==='replyAll'){
        for(const j of [-1,1,0]){
          const fan=pose?Math.min(1,Math.max(0,(t-.033*(j+1))*7),Math.max(0,(.82-t)*5)):1;
          const u=j*(.1+.37*fan)*open;
          room.workshopArt.put('letter',...at(u,j?.21*fan:.03,j?-.1:.14),.65*k,-.56,-PI/4,-u*.96,0,j?0x8ae1d6:0xffffff);
        }
        return;
      }
      if(q.key==='thermo'){
        sculpt(trim.rim,0,0,0,.57,.19,.57,navy);
        for(let j=0;j<6;j++){
          const radius=wing*(.78+.42*kick-.24*finish);
          const r=j*PI/3+turn*.33,u=cos(r)*radius,v=sin(r)*radius;
          sculpt(chip,u,v,.08,.115,.25*open,.115,j%2?ink:cream,r-PI/2);
        }
        sculpt(trim.dome,0,0,.17,.35,.35,.32,0x4586b6);
        sculpt(trim.dome,-.045,.046,.31,.115,.115,.085,cream);
        return;
      }
      if(q.key==='cooler'||q.key==='toner'){
        const water=q.key==='cooler';
        room.workshopArt.prop(q.key,x,y-(water?.49:.04)*k,z,k*(water?.91:1.06),-PI/4,water?.26*kick:t);
        for(const j of [-1,1]){
          if(water){
            // Fold out the two brass pressure valves.
            const valve=pose?.11*sin(t*21+j*1.57)*Math.min(1,t*18)*(1-t):0;
            sculpt(trim.rim,j*wing,-.08+valve,0,.18,.43,.18,navy,j*tilt);
            sculpt(trim.rim,j*wing,.145+valve,0,.24,.09,.24,gold);
            sculpt(trim.dome,j*wing,.21+valve,0,.16,.17,.16,ink);
          }else{
            // A sprung pair of stamp jaws closes on the downbeat.
            const clamp=pose?Math.max(0,1-14*Math.abs(elapsed),.65-9*Math.abs(t-.19)):0;
            const h=j*(.12+open*(.21-.235*clamp));
            part(0,h,0,.85,.084,.28,navy);
            part(0,h-j*.066,.04,.74,.047,.21,j>0?gold:ink);
            sculpt(trim.dome,j*wing,h,.13,.115,.115,.115,gold);
          }
        }
        return;
      }
    }
    if(q.key==='cooler'||q.key==='toner')return;
    // Share the launch model with the physical items in the office.
    const prop={chair:'chair',coffee:'cream',replyAll:'form',spreadsheet:'form',
      casserole:'top_lunch',sticky:'paper_drift'}[q.key];
    if(prop){
      const s=k*(prop==='cream'?3.5:prop==='chair'?.68:prop==='form'?1.88:1.36);
      const h=prop==='top_lunch'?y-.12*s:y;
      if(trim.model(prop,x,h,z,s,prop==='form'?.75:0,-.74+tilt*.36,.09*tilt))return;
    }
    if(ultimate)for(const j of [-1,1]){
      const r=j*(.1+.56*open);
      part(.49*j*open,.02,-.25,.22,.73,.15,navy,r);
      for(let i=0;i<3;i++)glow(j*(.45+.085*i)*open,.1+.11*i,-.14,.32,.064,.15,i===2?gold:ink,r);
    }
    switch(q.key){
      case 'chair':
        sculpt(trim.dome,0,.08,-.19,.56,.62,.19,navy);
        sculpt(trim.dome,0,.09,-.14,.49,.51,.16,ink);
        sculpt(trim.rim,0,-.14,0,.6,.13,.55,navy);
        sculpt(trim.rim,0,-.24,0,.095,.25,.09,rim);
        part(0,-.36,0,.59,.07,.09,navy);
        for(const j of [-1,1]){
          part(.31*j,-.02,0,.082,.14,.42,gold,tilt*j);
          sculpt(trim.dome,.23*j,-.42,0,.13,.13,.14,navy);
        }break;
      case 'coffee':
        sculpt(trim.rim,0,0,0,.54,.57,.54,cream);
        sculpt(trim.rim,0,.23,0,.6,.11,.6,navy);
        sculpt(trim.rim,0,.29,0,.51,.04,.51,0x6b341c);
        sculpt(trim.rim,0,-.055,0,.57,.27,.57,0x20837e);
        sculpt(trim.dome,0,-.05,.282,.14,.2,.072,gold,-.55);
        for(const j of [-1,1])sculpt(trim.dome,j*.085,.36+.19*open,.06,.065,.19*open,.07,cream,.38*j);
        break;
      case 'replyAll':
        for(let i=-1;i<=1;i++){
          const r=-i*open*.38;
          part(i*.32*open,.08*Math.abs(i),i*.04,.48,.38,.07,navy,r);
          part(i*.32*open,.08*Math.abs(i),.06+i*.04,.424,.323,.04,i?ink:cream,r);
        }
        for(const j of [-1,1])part(.11*j,.05,.15,.27,.04,.04,navy,.54*j);
        glow(0,-.04,.16,.097,.097,.042,ink,.78);break;
      case 'thermo':
        for(let j=0;j<6;j++){
          const r=j*PI/3+tilt;
          part(.195*cos(r),.195*sin(r),0,.46,.103,.105,navy,r);
          glow(.2*cos(r),.2*sin(r),.061,.405,.051,.049,ink,r);
          glow(.35*cos(r),.35*sin(r),.07,.109,.109,.066,cream,r+.78);
        }
        part(0,0,.09,.26,.26,.09,navy,.78);glow(0,0,.15,.17,.17,.06,ink,.78);break;
      case 'casserole':
        sculpt(trim.rim,0,-.11,0,.78,.31,.51,ink);
        sculpt(trim.rim,0,.01,0,.83,.074,.56,cream);
        sculpt(trim.dome,0,.09+.19*open,0,.82,.22,.54,navy);
        sculpt(trim.rim,0,.23+.19*open,0,.18,.08,.12,gold);
        for(let j=-1;j<=1;j++)sculpt(trim.dome,j*.18,.105,0,.104,.21*open+.01,.11,j?gold:ink,.32*j);
        break;
      case 'dadJoke':case 'podcast':
        sculpt(trim.rim,.026,-.12,0,.158,.55,.158,navy,.24);
        sculpt(trim.dome,-.06,.17,0,.38,.43,.38,0x405373);
        sculpt(trim.rim,-.06,.17,0,.4,.063,.4,ink,.24);
        sculpt(trim.rim,.074,-.33,0,.17,.062,.17,gold,.24);
        for(const j of [-1,1])glow(j*.355*open,.17,0,.066,.25,.07,rim,-j*.5);break;
      case 'phones':
        for(let i=0;i<8;i++){
          const a=PI*i/7;
          sculpt(trim.dome,.31*cos(a),.37*sin(a),0,.1,.196,.15,navy,a);
        }
        for(const j of [-1,1]){
          sculpt(trim.dome,j*.31,-.068,0,.23,.36,.3,navy,tilt*j);
          sculpt(trim.dome,j*.33,-.068,.06,.206,.315,.26,ink,tilt*j);
        }break;
      case 'remote':case 'spreadsheet':case 'sticky':case 'ooo':case 'wordNo':{
        const wide=q.key==='remote'?.34:.67;
        part(0,0,0,wide,.63,.16,navy);
        part(0,.026,.09,wide-.065,.497,.05,q.key==='wordNo'?red:ink);
        if(q.key==='wordNo')glow(0,.035,.13,.465,.108,.04,cream);
        else if(q.key==='ooo'){
          part(0,.046,.14,.32,.06,.071,navy,-.84);
          part(0,.046,.14,.32,.06,.071,navy,.84);
        }else if(q.key==='sticky')part(.171,-.126,.129,.213,.213,.031,cream,.77);
        else for(let i=0;i<6;i++)part((i%2-.5)*wide*.38,.17-Math.floor(i/2)*.146,.134,wide*.24,.086,.04,i===0?rim:navy);
        break;
      }
    }
  }
  function draw(){
    if(p.scene){
      if(!prefs.motion)for(let i=0;i<(room.phone?22:46);i++){
        const t=p.elapsed+i*.17,d=i%9*.32,r=i*2.4+t*.58;
        put(book,hero.x+d*cos(r),3.7-(t*1.63%3.6),hero.z+d*sin(r),.146,.023,.091,[gold,cream,0x6bf4c8][i%3],t*5,r,t*2);
      }
      return;
    }
    for(const b of bills){
      if(b.dying||b.elite||b.lead||b.isBoss||!near(b))continue;
      const {x,z}=b,y=b.size*OFFICE.body.bill;
      if(b.flee>p.clock||b.flag>p.clock||b.order>p.clock){
        const h=y+(b.role==='chief'?.55:.33),ink=b.flee>p.clock?cream:red;
        put(bright,x,h,z,.067,.189,.067,ink,.15);
        put(chip,x,h-.17,z,.055,.055,.055,ink);
      }
    }
    const special=room.specials?.current||room.specials?.winding;
    if(special)mount(special,true);
    // One silhouette at a time. Leave a clear view of the hero during
    // volleys. Real projectiles and the toolbar still signal every shot.
    else if(p.bits.length===1&&!room.crossfire&&p.bits[0].slot)mount(p.bits[0]);
  }
  return {draw};
}
