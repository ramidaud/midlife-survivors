// Reuse the office's instanced boxes, chips and rings. No pickup textures,
// render targets or additional lights are allocated on phones.
function createFalloutArt({trim,shade,room,put,book,chip,bright,ring,near,prefs}){
  const state=room.fallout,navy=0x25344b,paper=0xffefcc,gold=0xffbc49;
  // Reuse a bounded number of existing workshop instances. Each burst
  // has a launch, a ballistic arc and a soft landing at floor height.
  function finale(c){
    const n=room.particleTier===2?5:room.phone||room.particleTier?9:24;
    const t=state.time-c.at;
    for(let i=0;i<n;i++){
      const u=(t-i%4*.071)/(.84+.093*(i%4));
      if(u<0||u>=1)continue;
      const a=2.4*i+c.index*.58,r=.33+u*(1.9+i%5*.49);
      const s=Math.min(1,(1-u)*6),x=c.x+r*Math.cos(a),z=c.z+r*Math.sin(a);
      const y=.12+(1-u)*(.6+(7+i%4)*u);
      if(c.index===0){
        put(chip,x,y,z,.09*s,.29*s,.09*s,i%3?0x58e8ff:paper,a,u*6,a+u*8);
      }else if(c.index===1){
        put(book,x,y+.23*Math.sin(10*u+i),z,.38*s,.024,.5*s,i%3?paper:0xf98376,u*5,a+u*3,a);
      }else if(c.index===2){
        put(trim.rim,x,y,z,.25*s,.06*s,.25*s,i%4?gold:0x65dbaa,u*11,a,u*4);
      }else{
        put(book,x,y,z,.27*s,.11*s,.31*s,i%2?0x863534:navy,u*8,a,a-u*6);
        put(bright,x,y+.044,z,.18*s,.045,.09*s,gold,u*8,a,a-u*6);
      }
    }
  }
  function draw(){
    if(!prefs.motion&&state.curtain&&near(state.curtain))finale(state.curtain);
    const t=prefs.motion?0:state.time,p=state.cabinet;
    if(p&&near(p)){
      const {x,z}=p,broken=p.broken!=null;
      const u=broken?Math.min(1,(state.time-p.broken)*1.38):0;
      put(book,x,.084,z,.69,.16,.58,navy);
      if(!broken){
        shade(x,z,1.53,1.38);
        if(trim.model('files',x,0,z,1.23,0,-Math.PI/4)){
          // One printed file slips out a little further with each hit.
          const slide=(3-p.hp)*.073;
          trim.model('form',x-slide,.997,z+slide,1.46,0,-.62);
          put(trim.rim,x-.02,1.017,z+.02,.104,.018,.104,gold);
        }else{
          put(book,x,.58,z,.66,.98,.54,navy);
          put(book,x,1.09,z,.72,.075,.61,0x84c5c2);
          for(let j=0;j<3;j++){
            const y=.27+j*.32,v=z+.29+(p.hp<=j?.14:0);
            put(book,x,y,v,.57,.275,.11,0x438284);
            put(bright,x,y+.04,v+.057,.2,.08,.014,paper);
            put(book,x,y-.052,v+.08,.26,.044,.08,gold);
          }
          put(bright,x,1.14,z,.32,.04,.16,gold);
        }
      }else if(u<1&&!prefs.motion){
        for(let j=0;j<10;j++){
          const a=j*2.4,r=u*(.55+j*.075);
          put(book,x+r*Math.sin(a),.13+(1-u)*.61+Math.sin(u*Math.PI)*(.49+j*.08),
            z+r*Math.cos(a),.32*(1-u),j<3?.13:.024,.2*(1-u),j<3?0x438284:paper,a,u*5,a+u*4);
        }
      }
    }
    for(const q of state.drops){
      if(!near(q))continue;
      const {x,z,kind}=q,cash=kind==='cash',file=kind==='file';
      const ink=cash?0x55ffaf:file?gold:0xff724a;
      const y=.57+(prefs.motion?0:.53*Math.sin(Math.PI*Math.min(1,q.age/.71))+.07*Math.cos(5*t));
      shade(x,z,1.13,1);
      ring(q,.42,ink,.083);
      const turn=-.78+.21*Math.sin(t*2.6+x);
      if(room.workshopArt.put(cash?'cash':file?'file':'mug',x,y,z,cash||file?.68:.53,
          file||cash?-.72:-.16,turn)){
        if(!file&&!cash&&!prefs.motion)for(let j=0;j<2;j++){
          const a=(t*1.3+j*.5)%1;
          put(trim.dome,x+.07*Math.sin(5*a+j*3),y+.27+a*.29,z,.061*(1-a),.127*(1-a),.055*(1-a),paper,0,0,.33);
        }
      }else if(cash){
        put(book,x,y,z,.55,.22,.31,0x219863);
        for(const j of [-1,1])put(bright,x,y+j*.086,z,.57,.035,.32,ink);
        put(bright,x,y,z,.13,.25,.33,paper);
      }else if(file){
        put(book,x,y+.2,z,.27,.13,.07,0xe79728);
        put(book,x,y,z,.56,.39,.14,gold);
        put(bright,x,y+.16,z+.04,.5,.06,.12,paper);
        put(bright,x,y,z+.09,.6,.31,.075,0xffa515,-.13);
        put(chip,x,y+.43,z,.105,.175,.105,paper,0,t*3);
      }else{
        put(trim.rim,x,y,z,.39,.42,.39,0xb9422d);
        put(trim.rim,x,y+.19,z,.414,.049,.414,paper);
        put(trim.rim,x,y+.211,z,.335,.019,.335,0x542517);
        put(trim.dome,x-.14,y,z+.14,.136,.144,.038,paper,0,-Math.PI/4);
        for(let i=0;i<9;i++){
          const a=i*Math.PI/8;
          put(trim.dome,x+.16+.1*Math.sin(a),y+.115*Math.cos(a),z+.16+.1*Math.sin(a),.076,.078,.076,ink);
        }
      }
      for(let j=0;j<(room.crossfire?1:file?4:2);j++){
        const a=t*2+j*2.4;
        put(chip,x+.38*Math.sin(a),y+.12*Math.cos(a*2),z+.38*Math.cos(a),.037,.09,.037,ink);
      }
    }
  }
  return {draw};
}
