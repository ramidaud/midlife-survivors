// Fold-out equipment shares the existing toon and emissive batches. X is
// screen right, V faces the camera. Components hinge around the central spine.
function createStaffArt({trim,room,hero,bills,prefs,near,book,chip,bright,put}){
  const p=room.personality,S=Math.SQRT1_2,navy=0x232641,cream=0xffedc7,gold=0xffb64e,red=0xff6647;
  const {cos,sin,PI}=Math;
  function mount(q,ultimate=false){
    const a=ultimate?(room.specials.time-q.at)/1.03:(p.clock-q.at)/.62;
    const swing=prefs.motion?1:Math.min(1,a*4,(1-a)*5),open=Math.sin(swing*1.57);
    const u=ultimate?-.96:q.slot*(.62+.36*open),v=ultimate?-.18:q.slot?.18:1.04;
    const x=hero.x+(u-v)*S,z=hero.z+(u+v)*S,y=ultimate?1.68:q.slot?1.35+.13*open:.81;
    const k=(ultimate?1.08:.84)*(room.phone?.81:1)*(.26+.74*open),ink=q.ink,rim=q.mode===2?gold:cream;
    function part(u,h,v,w,d,l,c,roll=0,lit=false){
      put(lit?bright:book,x+(u-v)*S*k,y+h*k,z+(u+v)*S*k,w*k,d*k,l*k,c,0,-PI/4,roll);
    }
    function sculpt(m,u,h,v,w,d,l,c,r=0){
      put(m,x+(u-v)*S*k,y+h*k,z+(u+v)*S*k,w*k,d*k,l*k,c,0,-PI/4,r);
    }
    const glow=(u,h,v,w,d,l,color=ink,r=0)=>part(u,h,v,w,d,l,color,r,true);
    const tilt=(1-open)*1.35;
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
    const special=room.specials?.current;
    if(special)mount(special,true);
    // One silhouette at a time. Leave a clear view of the hero during
    // volleys. Real projectiles and the toolbar still signal every shot.
    else if(p.bits.length===1&&!room.crossfire&&p.bits[0].slot)mount(p.bits[0]);
  }
  return {draw};
}
