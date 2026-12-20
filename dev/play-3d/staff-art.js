// Fold-out equipment shares the existing toon and emissive batches. X is
// screen right, V faces the camera. Components hinge around the central spine.
function createStaffArt({room,hero,bills,prefs,near,book,chip,bright,put}){
  const p=room.personality,S=Math.SQRT1_2,navy=0x232641,cream=0xffedc7,gold=0xffb64e,red=0xff6647;
  const {cos,sin,PI}=Math;
  function mount(q,ultimate=false){
    const a=ultimate?(room.specials.time-q.at)/1.03:(p.clock-q.at)/.62;
    const swing=prefs.motion?1:Math.min(1,a*4,(1-a)*5),open=Math.sin(swing*1.57);
    const u=ultimate?-.96:q.slot*(.62+.36*open),v=ultimate?-.18:q.slot?.18:1.04;
    const x=hero.x+(u-v)*S,z=hero.z+(u+v)*S,y=ultimate?1.68:q.slot?1.35+.13*open:.81;
    const k=(ultimate?1.44:1)*(room.phone?.81:1)*(.26+.74*open),ink=q.ink,rim=q.mode===2?gold:cream;
    function part(u,h,v,w,d,l,c,roll=0,lit=false){
      put(lit?bright:book,x+(u-v)*S*k,y+h*k,z+(u+v)*S*k,w*k,d*k,l*k,c,0,-PI/4,roll);
    }
    const glow=(u,h,v,w,d,l,color=ink,r=0)=>part(u,h,v,w,d,l,color,r,true);
    const tilt=(1-open)*1.35;
    if(ultimate)for(const j of [-1,1]){
      const r=j*(.1+.56*open);
      part(.49*j*open,.02,-.25,.22,.73,.15,navy,r);
      for(let i=0;i<3;i++)glow(j*(.45+.085*i)*open,.1+.11*i,-.14,.32,.064,.15,i===2?gold:ink,r);
    }
    switch(q.key){
      case 'chair':
        part(0,.07,-.19,.53,.58,.15,navy);
        part(0,.09,-.1,.43,.43,.09,ink);
        part(0,-.14,0,.6,.13,.55,navy);
        part(0,-.24,0,.095,.25,.09,rim);
        part(0,-.36,0,.59,.07,.09,navy);
        for(const j of [-1,1]){
          part(.31*j,-.02,0,.082,.14,.42,gold,tilt*j);
          glow(.23*j,-.42,0,.13,.13,.14);
        }break;
      case 'coffee':
        part(0,0,0,.55,.56,.38,navy);part(0,-.03,.05,.48,.48,.39,cream);
        part(0,.26,0,.62,.106,.46,navy);glow(0,.17,.251,.5,.061,.04);
        part(0,-.08,.26,.176,.194,.05,0xb15c36,.64);
        for(const j of [-1,1]){
          part(j*.34*open,0,0,.12,.41,.22,navy,j*tilt);
          glow(j*.34*open,.04,.123,.07,.24,.04);
        }break;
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
        part(0,-.10,0,.71,.32,.54,navy);part(0,-.085,0,.67,.22,.57,ink);
        part(0,.019,0,.83,.065,.59,cream);
        part(0,.116+.24*open,0,.76,.095,.56,navy,.14*open);
        part(0,.19+.24*open,0,.2,.09,.12,ink);
        for(let j=-1;j<=1;j++)glow(j*.187,.12,0,.105,.23*open+.01,.11,j?gold:ink,.32*j);
        break;
      case 'dadJoke':case 'podcast':
        part(0,-.11,0,.15,.56,.16,navy,.24);
        part(-.06,.17,0,.38,.33,.29,navy,.24);
        for(let j=-1;j<=1;j++)glow(-.06,j*.075+.18,.16,.29,.029,.04,ink,.24);
        for(const j of [-1,1])glow(j*.355*open,.17,0,.066,.25,.07,rim,-j*.5);break;
      case 'phones':
        part(0,.27,0,.62,.09,.15,navy);
        for(const j of [-1,1]){
          part(j*.31,.08,0,.09,.41,.12,navy);
          part(j*.31,-.068,0,.19,.32,.26,ink,tilt*j);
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
      if(b.role==='chief'){
        put(book,x,y,z,.68,.12,.46,navy,0,-PI/4);
        put(book,x,y+.102,z,.45,.17,.32,0x824635,0,-PI/4);
        put(bright,x,y+.068,z,.478,.052,.34,gold,0,-PI/4);
      }
      if(b.role==='clerk'){
        const lean=prefs.motion?0:b.order>p.clock?b.flank*.32:.09*sin(9*p.clock+b.x);
        put(book,x,y+.035,z,.45,.097,.34,0x126973,0,-PI/4,lean);
        put(book,x-.099,y,z+.099,.48,.038,.33,0x58c8be,0,-PI/4,lean);
      }
      if(b.flee>p.clock||b.flag>p.clock||b.order>p.clock){
        const h=y+(b.role==='chief'?.55:.33),ink=b.flee>p.clock?cream:red;
        put(bright,x,h,z,.067,.189,.067,ink,.15);
        put(chip,x,h-.17,z,.055,.055,.055,ink);
      }
    }
    const special=room.specials?.current;
    if(special)mount(special,true);
    for(const q of p.bits)if(!special||q.slot===1&&q.key!==special.key)mount(q);
  }
  return {draw};
}
