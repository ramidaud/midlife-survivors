// Repaint only unused cells of the original atlas. The bottom right cell
// holds four smaller prints (16..19). All marks share the weapon sprite draw.
window.createGrownFX=function(room,hero,effects,c,sprite) {
  const drop=0,stain=2,page=4,stamp=7,star=9,seal=11,pulse=12,receipt=13,coin=14;
  const corner=16,speck=17,cut=18,shine=19;
  const ink='#3a4258',slate='#526078',cream='#fff0cf',fold='#d3b78d',
    teal='#3e7775',sage='#83a89a',brown='#874c3b',red='#c45c4b',tau=2*Math.PI;
  function print(id,paint) {
    c.save();
    if(id<16) c.translate(128+256*(id%4),128+256*Math.floor(id/4));
    else {c.translate(832+128*(id%2),832+(id<18?0:128));c.scale(.5,.5);}
    c.clearRect(-128,-128,256,256);
    c.lineJoin=c.lineCap='round';
    paint();c.restore();
  }
  function fill(color,line,w) {
    c.fillStyle=color;c.fill();
    if(line){c.strokeStyle=line;c.lineWidth=w;c.stroke();}
  }
  function oval(x,y,w,h,...colors) {
    c.beginPath();c.ellipse(x,y,w,h,0,0,tau);fill(...colors);
  }
  function poly(color,line,w,...points) {
    c.beginPath();
    for(let i=0;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
    c.closePath();fill(color,line,w);
  }
  function rect(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h);}
  // Fixed dry-brush grain. Never advance the game's random sequence.
  function grain(n) {
    c.globalCompositeOperation='destination-out';
    for(let i=1;i<=n;i++) rect(118*Math.sin(i*17),118*Math.sin(i*31),2+i%6,1+i%4,ink);
  }
  print(drop,()=>{
    c.beginPath();c.moveTo(-115,4);c.bezierCurveTo(-60,-7,5,-95,83,-52);
    c.bezierCurveTo(153,-7,85,94,-18,43);c.closePath();fill('#a3522a','#281d28',13);
    oval(46,-13,51,36,'#ef9347');oval(53,-26,29,12,cream);oval(9,-13,8,7,cream);
  });
  for(const id of [stain,pulse])print(id,()=>{
    const color=id===stain?brown:teal;
    if(id===pulse){
      c.beginPath();c.arc(0,0,106,0,tau);
      c.strokeStyle=cream;c.lineWidth=14;c.stroke();
    }
    for(let i=0;i<180;i++){
      const a=i*tau/180,r=106+1.6*Math.sin(5*a)+Math.sin(13*a);
      c.globalAlpha=.55+.4*Math.cos(a*3);
      oval(Math.cos(a)*r,Math.sin(a)*r,5+2*Math.sin(7*a),6,color);
      if(i%17===2)oval(92*Math.cos(a),92*Math.sin(a),i%5+1,2,color);
    }
    c.globalAlpha=1;
    if(id===stain){oval(-72,82,13,8,brown);oval(-94,72,5,4,brown);}
    grain(330);
  });
  print(page,()=>{
    poly(cream,ink,9,-84,-108,83,-108,83,70,47,108,-84,108);
    rect(-70,-92,140,34,teal);
    rect(-60,-80,55,8,cream);rect(36,-80,24,8,cream);
    for(let row=0;row<6;row++){
      const y=-54+row*22;
      if(row%2===0)rect(-70,y,140,21,'#f2d7a1');
      rect(-70,y,140,3,sage);
      for(let j=0;j<3;j++){
        rect(-70+j*46,y,3,22,sage);
        rect(-61+j*46,y+8,16+(row*7+j*11)%18,7,row===4&&j===2?red:slate);
      }
    }
    poly(fold,ink,5,47,106,47,70,82,70);
  });
  print(stamp,()=>{
    // Bevelled wood block, rubber pad and turned lacquer handle.
    poly(ink,ink,7,-103,45,102,45,102,97,-103,97);
    rect(-98,78,196,13,red);
    poly(brown,ink,7,-104,41,-80,13,80,13,104,41,104,73,-104,73);
    poly(red,null,0,-101,41,-79,16,79,16,101,41);
    rect(-85,50,170,14,cream);rect(-45,54,90,6,brown);
    oval(0,23,55,13,ink);
    c.beginPath();c.moveTo(-42,18);c.bezierCurveTo(2,-31,-75,-45,-44,-93);
    c.bezierCurveTo(-31,-114,31,-114,44,-93);
    c.bezierCurveTo(75,-45,-2,-31,42,18);c.closePath();fill(red,ink,9);
    oval(0,13,39,10,brown);oval(-19,-85,16,8,cream);rect(-19,-43,7,38,brown);
  });
  print(seal,()=>{
    c.strokeStyle=red;c.lineWidth=11;c.strokeRect(-106,-57,212,114);
    c.fillStyle=red;c.font='1000 98px Arial';c.textAlign='center';c.fillText('NO.',0,35,188);
    grain(650);
  });
  print(receipt,()=>{
    poly(cream,ink,12,-68,-102,-45,-92,-20,-104,5,-92,28,-102,60,-94,
      60,19,81,94,55,106,32,96,6,106,-18,95,-49,104,-68,24);
    rect(-51,-71,92,19,teal);
    for(let j=0;j<3;j++){rect(-49,-37+j*19,47,8,slate);rect(15,-37+j*19,26,8,ink);}
    poly(fold,null,0,-62,21,55,15,60,37,-58,49);
    for(let j=0;j<9;j++)rect(-40+j*11,55,4+j%4,26,ink);
  });
  print(coin,()=>{
    oval(0,9,105,97,brown,ink,10);
    for(let i=-80;i<=80;i+=16)rect(i,Math.sqrt(10000-i*i)-14,6,17,fold);
    oval(0,-8,104,97,'#f2d7a1',ink,9);
    oval(0,-8,82,77,fold,brown,7);
    c.fillStyle=brown;c.font='bold 103px Arial';c.textAlign='center';c.fillText('25',0,27,119);
    c.beginPath();c.arc(0,-6,91,3.55,4.94);c.strokeStyle=cream;c.lineWidth=15;c.stroke();
  });
  print(corner,()=>poly(cream,slate,8,-97,-94,96,-73,52,-30,53,2,12,6,-12,58,-68,98));
  print(speck,()=>{oval(0,0,73,85,ink);oval(76,-75,19,16,ink);});
  print(cut,()=>poly(ink,null,0,-111,26,29,-26,114,-23,13,14));
  print(shine,()=>oval(0,0,97,88,cream));

  // Subtle pass (Dec 15, Rami: "too intense, more refined, more real, more subtle").
  // Rami: "the payoff should be the interactions". Weapons in flight stay quiet;
  // the hit (ink, paper, Bill's PAID stamp) carries the moment. Tune here.
  const Q={drops:4,dropHead:.36,dropTail:.21,arc:1.26,dropAlpha:1,
    stain:.5,stainAlpha:.56,stainLife:1.15,pages:1,page:.3,flap:.12,pageAlpha:.92,
    seal:.62,sealAlpha:.5,ring:.32,block:.52,cut:.4,cutAlpha:.55,
    bit:.8,bitAlpha:.95,bits:3,receipt:.25,coin:.21,bounce:.26,shine:.6};
  const stepT=t=>Math.floor(t*12)/12;
  const marks=Array.from({length:48},()=>({id:0,x:0,z:0,r:0,end:0,start:0}));
  const bits=Array.from({length:320},()=>({id:0,x:0,z:0,vx:0,vz:0,start:-1,angle:0}));
  let calm=false;
  let time=0,mark=0,bit=0,gems=[];
  function leave(id,x,z,r,life) {
    const m=marks[mark++%marks.length];
    m.id=id;m.x=x;m.z=z;m.r=r;m.end=time+life;m.start=time;
  }
  function fire(kind,radius) {
    if(kind==='no')leave(seal,hero.x,hero.z,radius,1.6);
    return kind==='no'||kind==='coffee'||kind==='cell';
  }
  function fragment(kind,x,z,vx,vz,seed) {
    const b=bits[bit++%bits.length];
    b.id=kind==='coffee'?drop:seed===0?corner:speck;
    b.x=x;b.z=z;b.vx=vx;b.vz=vz;b.start=time;b.angle=seed*tau+time;
  }
  function hit(kind,x,z,dx,dz) {
    if(kind!=='coffee'&&kind!=='cell'&&kind!=='no')return false;
    if(kind==='coffee'){
      leave(stain,x,z,Q.stain,Q.stainLife);
      if(!calm)leave(shine,x,z,.38,.105);
    }
    if(kind==='cell')leave(cut,x,z,Q.cut,.2);
    if(calm)return true;
    for(let j=0;j<Q.bits;j++){
      const a=time+j*tau/Q.bits;
      const kick=kind==='coffee'?.95:.3;
      effects.fragment(kind,x,z,dx*kick+1.55*Math.cos(a),dz*kick+1.55*Math.sin(a),j/Q.bits);
    }
    return true;
  }
  function drawMarks() {
    for(let i=0;i<marks.length;i++){
      const m=marks[i];
      if(m.end<=time)continue;
      const t=stepT(time-m.start),x=m.x,z=m.z,fade=Math.min(1,(m.end-m.start-t)*1.3);
      if(m.id===shine)sprite(star,x,.87,z,m.r*(1+t*4),i,1-t*9);
      else if(m.id===stain)sprite(stain,x,.024,z,m.r*(t?.98:1.08),i,Q.stainAlpha*fade,true);
      else if(m.id===cut)sprite(cut,x,.85,z,m.r,-.65+i%2*1.3,Q.cutAlpha*(1-t*4),false,.12);
      else {
        // Face the standard isometric camera. Move the block towards the
        // lens so Artie's shoes don't hide the face on contact.
        const a=-Math.PI/4+.14;
        if(t<.42)sprite(pulse,x,.05,z,2.32*m.r,0,.8*(1-2*t),true);
        if(t>0){
          sprite(seal,x-.7,.04,z-.1,Q.seal,a,Q.sealAlpha*fade,true);
        }
        if(!calm&&t<.25)sprite(stamp,x-.72,t===0?.9:t<.17?.28:.5,z-.08,
          Q.block*(t===1/12?1.08:1),-.12,t>.17?.6:.95,false,Q.block*(t===1/12?.72:1));
      }
    }
  }
  function drawBits() {
    for(let i=0;i<bits.length;i++){
      const b=bits[i],t=b.id===drop?time-b.start:stepT(time-b.start);
      if(t>=.42)continue;
      const size=(b.id===corner?.23:b.id===drop?.24:.14)*Q.bit*(1-t);
      sprite(b.id,b.x+t*b.vx,.76+t*(2.3-9*t),b.z+t*b.vz,size,b.angle+7*t,
        Q.bitAlpha*Math.min(1,4*(.42-t)),false,size*(t?1:.65));
    }
  }
  function drawLoot() {
    const {jump,flash}=OFFICE.mix;
    for(let i=0;i<gems.length;i++){
      const g=gems[i];
      // XP stays a real 3D gem (Dec 15, Rami: "the gems just feel better to collect").
      // Receipts read too much like the spreadsheet villains, so only coins are paper-drawn.
      if(g.age<0||!g.coin)continue;
      const t=stepT(g.age);
      if(g.fxStep!==t||g.age<g.fxAge){
        g.fxStep=t;g.fxX=g.x;g.fxZ=g.z;
      }
      g.fxAge=g.age;
      const phase=t*4+i,bounce=Math.sin(Math.PI*Math.min(1,t/jump));
      const y=.16+.02*Math.sin(phase)+bounce*Q.bounce,size=(g.coin?Q.coin:Q.receipt)*(1+.3*bounce);
      const tilt=g.coin?.67+.26*Math.cos(phase):1;
      sprite(g.coin?coin:receipt,g.fxX,y,g.fxZ,size,.14*Math.sin(phase),1,false,
        size*tilt*(t===.25?.83:1));
      if(t<flash || (g.coin&&Math.sin(phase)>.95))
        sprite(shine,g.fxX-.04,y+.04,g.fxZ,(t<flash?.16:.09)*Q.shine,.6,.8,false,.035);
    }
  }
  function drawShots(shots) {
    for(let i=0;i<shots.length;i++){
      const p=shots[i],t=p.age;
      if(p.kind!=='coffee'&&p.kind!=='cell')continue;
      if(p.kind==='cell'){
        const flap=Math.sin(12*t+i*2.4),size=Q.page*(hero.pivotTable?1.35:1)*(t?1:.8),half=(Q.pages-1)>>1;
        if(!calm&&hero.pivotTable){
          const r=hero.sheetRadius/OFFICE.pixels;
          sprite(cut,p.x+p.dz*.13*r,.78,p.z-p.dx*.13*r,.54,Math.atan2((p.dz+p.dx)*.643,p.dz-p.dx),.62,false,.15);
        }
        for(let j=-half;j<=half;j++){
          const offset=j*(.079+.032*flap);
          sprite(page,p.x+offset,.8+.03*flap-.04*j*j,p.z+offset,size,
            -.34*j+Q.flap*flap,Q.pageAlpha,false,size*(1+.08*Math.cos(12*t+i+j)));
        }
      }else{
        const a=Math.atan2((p.dx-p.dz)*.643,p.dx+p.dz);
        const gap=.17;
        for(let j=calm?0:Q.drops-1;j>=0;j--){
          const d=p.dist/OFFICE.pixels-gap*j;
          if(d<0)continue;
          const f=Math.min(1,d/(hero.range/OFFICE.pixels));
          const y=.78+((p.y0||.78)-.78)*(1-f)**4+Q.arc*f*(1-f);
          const size=(j===0?Q.dropHead:Q.dropTail-.02*j)*(hero.coldBrew?1.18:1);
          const tangent=a+.16*(1-2*f)*Math.sign(p.dx+p.dz);
          sprite(drop,p.x-p.dx*gap*j,y,p.z-p.dz*gap*j,size,tangent,Q.dropAlpha-j*.13,false,size*.91);
        }
      }
    }
  }
  room.grownFX={fragment,loot(list){gems=list;}};
  return {fire,hit,tick(dt){time+=dt;},draw(shots){
    calm=document.body.classList.contains('calm');
    drawMarks();drawLoot();drawShots(shots);if(!calm)drawBits();
  }};
};
