// Dec 15 (Rami: "add the other weapons back into the game"). The seven loadout weapons
// from the 2D game. Numbers live in data.js (OFFICE.loadout, copied from src/data/weapons.js),
// card upgrades in cards.js, the behaviour follows src/weapons_more.js.
// Everything draws as one batch of sprites from one small painted sheet (one draw call).
//   Mom's Spaghetti   drops a bowl: burns Bills inside, heals Artie standing in it
//   Headphones        a bubble eats one hit, then pops in a damage wave, recharges
//   Office Chair      rolls at the nearest Bill and bowls through the line
//   Reply-All Storm   zaps the nearest Bill, then jumps to more
//   Out-of-Office     an "Away" field: Bills inside move at about half speed
//   Sticky Notes      notes on the floor hold a Bill, then pop
//   Thermostat Wars   a cold snap freezes everything nearby
//   Water Cooler Talk (Kevin's idea, Dec 21) a cooler on the floor pulls Bills in to gossip, slows and soaks them, then gushes
window.createMoreWeapons=function(room,h,bills,slots,hit,effects){
  const T=THREE, {scene,camera}=room, tau=Math.PI*2, px=OFFICE.pixels;
  // ---------------------------------------------------------------- the painted sheet
  const SAUCE=0,BOWL=1,BUBBLE=2,CHAIR=3,MAIL=4,AWAY=5,NOTE=6,FLAKE=7,FROST=8,POP=9,STEAM=10,ZAP=11,NOTE2=12,EDGE=13,SKID=14,COOLER=15,GRENADE=16,CLOUD=17,PRINT=18,EMBER=19,DROP=20;
  const sheet=document.createElement('canvas'), g=sheet.getContext('2d');
  // A 128 px tile still covers a phone-sized jug. Keep the same UVs.
  const scale=room.phone ? .5 : 1;
  sheet.width=1024*scale;sheet.height=2048*scale;g.scale(scale,scale); // 4 across, 8 down (16 wasn't enough)
  const ink='#10142a', paper='#fff0cf', orange='#ef9347', russet='#b5543c', teal='#3e7775',
    mint='#88bfaf', sage='#83a89a', lilac='#bfa8cf', slate='#526078', butter='#f2d27a', ice='#cfe6ee';
  function stroke(c,w){g.strokeStyle=c;g.lineWidth=w;g.stroke();}
  function fill(c){g.fillStyle=c;g.fill();}
  function circle(r){g.beginPath();g.arc(0,0,r,0,tau);}
  const paint=[
    ()=>{ // SAUCE: the hot zone on the floor
      circle(118);fill('rgba(181,84,60,.30)');circle(118);stroke(russet,8);
      for(let i=0;i<14;i++){const a=i*tau/14;g.beginPath();g.arc(Math.cos(a)*78,Math.sin(a)*78,10+i%3*4,0,tau);fill('rgba(239,147,71,.45)');}
    },
    ()=>{ // BOWL of spaghetti
      g.beginPath();g.ellipse(0,18,96,52,0,0,Math.PI);g.lineTo(-96,18);stroke(ink,18);fill(paper);
      g.beginPath();g.ellipse(0,18,96,30,0,0,tau);stroke(ink,14);fill('#e8c46a');
      for(let i=0;i<6;i++){g.beginPath();g.arc(-50+i*20,10+i%2*8,22,3.4,6);stroke('#c99a3c',6);}
      g.beginPath();g.ellipse(4,4,40,18,0,0,tau);fill(russet);
      for(const [x,y] of [[-14,0],[18,8],[2,-6]]){g.beginPath();g.arc(x,y,9,0,tau);fill('#6e3a28');}
    },
    ()=>{ // BUBBLE around Artie
      circle(112);fill('rgba(136,191,175,.16)');circle(112);stroke(ink,10);circle(112);stroke(mint,6);
      g.beginPath();g.arc(0,0,92,3.6,4.6);stroke(paper,9);
    },
    ()=>{ // CHAIR, rolling
      g.lineJoin=g.lineCap='round';
      g.beginPath();g.roundRect(-58,-100,116,96,26);stroke(ink,20);fill(slate);
      g.beginPath();g.roundRect(-70,-8,140,38,16);stroke(ink,20);fill('#3a4466');
      g.beginPath();g.moveTo(0,30);g.lineTo(0,70);stroke(ink,18);
      g.beginPath();g.moveTo(-62,84);g.lineTo(62,84);stroke(ink,16);
      for(const x of [-62,0,62]){g.beginPath();g.arc(x,92,14,0,tau);stroke(ink,10);fill('#222842');}
      g.beginPath();g.moveTo(-36,-82);g.lineTo(28,-82);stroke('#7d88a8',10);
    },
    ()=>{ // MAIL: a cascade of email windows
      g.lineJoin='round';
      for(let i=2;i>=0;i--){
        g.beginPath();g.rect(-92+12*i,-60-18*i,166,131);stroke(ink,12);fill(paper);
        g.beginPath();g.rect(-92+12*i,-60-18*i,166,21);fill(teal);
      }
      g.beginPath();g.moveTo(-85,-30);g.lineTo(-9,23);g.lineTo(67,-30);stroke(ink,14);
      g.beginPath();g.arc(70,-56,30,0,tau);stroke(ink,12);fill(russet);
      g.font='bold 40px Atkinson Hyperlegible, sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillStyle=paper;g.fillText('!',70,-54);
    },
    ()=>{ // AWAY: the out-of-office field
      circle(116);fill('rgba(191,168,207,.20)');
      g.setLineDash([22,16]);circle(116);stroke(lilac,8);g.setLineDash([]);
      g.font='26px Silkscreen';g.textAlign='center';g.textBaseline='middle';
      g.fillStyle='rgba(16,20,42,.55)';g.fillText('AWAY',0,-90);
    },
    ()=>{ // NOTE on the floor
      g.rotate(-.12);g.beginPath();g.rect(-80,-80,160,160);stroke(ink,16);fill(butter);
      g.beginPath();g.rect(-80,-80,160,34);fill('#e6bb52');
      for(let i=0;i<3;i++){g.beginPath();g.moveTo(-54,-14+i*34);g.lineTo(44-i*18,-14+i*34);stroke('#8a7340',9);}
    },
    ()=>{ // FLAKE over a frozen Bill
      g.lineCap='round';
      for(let i=0;i<6;i++){g.save();g.rotate(i*tau/6);
        g.beginPath();g.moveTo(0,0);g.lineTo(0,-96);g.moveTo(0,-56);g.lineTo(-26,-80);g.moveTo(0,-56);g.lineTo(26,-80);
        stroke(ink,26);stroke(ice,13);g.restore();}
      circle(16);fill(paper);
    },
    ()=>{ // FROST: the cold snap ring
      circle(112);stroke('rgba(207,230,238,.55)',26);circle(112);stroke(paper,6);
      for(let i=0;i<12;i++){const a=i*tau/12;g.beginPath();g.moveTo(Math.cos(a)*88,Math.sin(a)*88);g.lineTo(Math.cos(a)*120,Math.sin(a)*120);stroke(ice,8);}
    },
    ()=>{ // POP burst
      g.beginPath();
      for(let j=0;j<16;j++){const r=j%2?52:110;g.lineTo(r*Math.cos(j*tau/16),r*Math.sin(j*tau/16));}
      g.closePath();stroke(ink,14);fill(paper);
    },
    ()=>{ // STEAM puff
      g.beginPath();g.arc(-24,10,40,0,tau);g.arc(26,-4,46,0,tau);g.arc(0,-40,40,0,tau);fill('rgba(255,240,207,.8)');
    },
    ()=>{ // ZAP spark between envelopes
      g.lineJoin='round';g.beginPath();g.moveTo(-100,10);g.lineTo(-30,-26);g.lineTo(-6,14);g.lineTo(46,-30);g.lineTo(100,0);
      stroke(ink,30);stroke(butter,14);
    },
    ()=>{ // NOTE2: a note that is holding a Bill
      g.rotate(.1);g.beginPath();g.rect(-80,-80,160,160);stroke(ink,16);fill(orange);
      g.beginPath();g.rect(-80,-80,160,34);fill(russet);
    },
    ()=>{ // Friendly blast perimeter with a dark keyline on bright flooring.
      g.setLineDash([18,14]);circle(116);stroke(ink,10);stroke(butter,6);
    },
    ()=>{
      for(const y of [-42,42]){
        g.beginPath();g.moveTo(-106,y);g.lineTo(93,y);stroke(ink,19);stroke(paper,8);
      }
    },
    ()=>{ // COOLER: a bottled water cooler with a paper-cup stack
      g.lineJoin=g.lineCap='round';
      g.beginPath();g.roundRect(-58,-4,116,128,18);stroke(ink,16);fill(paper);
      g.beginPath();g.roundRect(-58,-4,116,40,14);fill(slate);
      g.beginPath();g.roundRect(-44,52,88,22,8);stroke(ink,8);fill(ice);
      g.beginPath();g.arc(-22,92,9,0,tau);fill(russet);g.beginPath();g.arc(22,92,9,0,tau);fill(teal);
      g.beginPath();g.moveTo(-50,-4);g.lineTo(-44,-84);g.quadraticCurveTo(0,-122,44,-84);g.lineTo(50,-4);
      g.closePath();stroke(ink,16);fill('rgba(136,191,175,.82)');
      g.beginPath();g.moveTo(-40,-46);g.quadraticCurveTo(0,-58,40,-46);stroke(paper,7);
      g.beginPath();g.arc(-20,-70,8,0,tau);fill(paper);g.beginPath();g.arc(8,-24,6,0,tau);fill(paper);
    },
    ()=>{ // GRENADE: a toner cartridge
      g.lineJoin=g.lineCap='round';
      g.beginPath();g.roundRect(-70,-44,140,88,16);stroke(ink,16);fill(slate);
      g.beginPath();g.roundRect(-70,-44,140,28,14);fill('#3a4466');
      g.beginPath();g.rect(-30,-4,60,26);fill(paper);g.beginPath();g.arc(0,9,7,0,tau);fill(ink);
      g.beginPath();g.moveTo(70,-10);g.lineTo(100,-10);stroke(ink,12);
    },
    ()=>{ // CLOUD: black toner dust on the floor
      for(let i=0;i<9;i++){const a=i*tau/9;g.beginPath();g.arc(Math.cos(a)*62,Math.sin(a)*62,44+i%3*8,0,tau);fill('rgba(16,20,42,.30)');}
      circle(70);fill('rgba(16,20,42,.40)');
      g.setLineDash([14,12]);circle(116);stroke('rgba(16,20,42,.55)',7);g.setLineDash([]);
    },
    ()=>{ // PRINT: a small black footprint
      g.beginPath();g.ellipse(0,18,22,38,0,0,tau);fill('rgba(16,20,42,.82)');
      for(let i=0;i<4;i++){g.beginPath();g.arc(-21+i*14,-30-(i%3?0:5),8,0,tau);fill('rgba(16,20,42,.82)');}
    },
    ()=>{ // Flame cut from a sheet of carbon paper
      g.beginPath();g.moveTo(-4,-109);g.bezierCurveTo(86,-36,94,63,5,98);
      g.bezierCurveTo(-60,91,-86,28,-60,-22);g.lineTo(-36,4);g.quadraticCurveTo(4,-38,-4,-109);
      stroke(ink,16);fill('#eb6438');
      g.beginPath();g.moveTo(7,-41);g.bezierCurveTo(42,16,49,71,0,85);
      g.quadraticCurveTo(-48,54,7,-41);fill('#ffe497');
    },
    ()=>{ // Enamel droplet with a white window reflection
      g.beginPath();g.moveTo(0,-103);g.bezierCurveTo(224,162,-224,162,0,-103);
      stroke(ink,16);fill('#36ceb9');g.beginPath();g.arc(-4,22,32,2.7,4.05);stroke(paper,16);
    }
  ];
  paint.forEach((p,i)=>{g.save();g.translate(128+256*(i%4),128+256*Math.floor(i/4));p();g.restore();});
  const texture=new T.CanvasTexture(sheet);
  const capacity=640, plane=new T.PlaneGeometry(1,1);
  const tile=new T.InstancedBufferAttribute(new Float32Array(capacity*3),3).setUsage(T.DynamicDrawUsage);
  plane.setAttribute('tile',tile);
  const mesh=new T.InstancedMesh(plane,new T.ShaderMaterial({
    uniforms:{atlas:{value:texture}},transparent:true,depthWrite:false,
    vertexShader:`attribute vec3 tile; varying vec3 st;
      void main(){ st=vec3((tile.xy+0.02+uv*0.96)*vec2(0.25,0.125),tile.z);
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.); }`,
    fragmentShader:`uniform sampler2D atlas; varying vec3 st;
      void main(){ vec4 c=texture2D(atlas,st.xy); gl_FragColor=vec4(c.rgb,c.a*st.z); }`
  }),capacity);
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  mesh.name='More Weapons FX'; mesh.frustumCulled=false; mesh.count=0; mesh.renderOrder=11;
  scene.add(mesh);
  const mat=new T.Matrix4(), rot=new T.Matrix4(), scl=new T.Vector3();
  function sprite(id,x,y,z,size,a=0,alpha=1,floor=false,height=size) {
    const i=mesh.count;
    if (i>=capacity || alpha<=0) return;
    tile.setXYZ(i,id%4,7-Math.floor(id/4),alpha);
    if (floor) mat.makeRotationX(-Math.PI/2); else mat.makeRotationFromQuaternion(camera.quaternion);
    if (a) mat.multiply(rot.makeRotationZ(a));
    mat.scale(scl.set(size,height,1)); mat.setPosition(x,y,z);
    mesh.setMatrixAt(i,mat); mesh.count++;
  }

  // ---------------------------------------------------------------- simulation
  const alive=b=>!b.dying&&!b.ghost;
  const boss=b=>b.boss||b.isBoss;
  function hold(b,s,kind){
    if (boss(b)) s*=.25;
    if (!(b.holdBorn===b.born&&b.hold>s)) {b.hold=s;b.holdBorn=b.born;}
    b.holdKind=kind;
  }
  function near(x,z,r,f){
    for (let i=0;i<bills.length;i++){
      const b=bills[i]; if(!alive(b))continue;
      const dx=b.x-x,dz=b.z-z,d2=dx*dx+dz*dz,reach=r+b.radius;
      if (d2<=reach*reach){const d=Math.sqrt(d2);f(b,d?dx/d:1,d?dz/d:0);}
    }
  }
  const bowls=Array.from({length:12},()=>({on:false,x:0,z:0,age:0,tick:0}));
  const chairs=Array.from({length:12},()=>({on:false,x:0,z:0,dx:0,dz:0,age:0,hit:new Float64Array(slots).fill(-1)}));
  const zaps=Array.from({length:48},()=>({x:0,z:0,x2:0,z2:0,t:1}));
  const notes=Array.from({length:OFFICE.loadout.sticky.max+10},()=>({on:false,x:0,z:0,age:0,armed:-1,a:0}));
  const blasts=Array.from({length:4},()=>({id:FROST,x:0,z:0,r:0,t:1}));
  const coolers=Array.from({length:6},()=>({on:false,x:0,z:0,age:0,tick:0,life:1,r:1,hp:1}));
  const carts=Array.from({length:6},()=>({on:false,x:0,z:0,tx:0,tz:0,t:0}));
  const clouds=Array.from({length:6},()=>({on:false,x:0,z:0,age:0,tick:0,life:1,r:1}));
  const feet=Array.from({length:110},()=>({x:0,z:0,a:0,t:-99,side:1}));
  let footAt=0;
  const L=OFFICE.loadout, popR=L.sticky.popRadius/px, noteLife=L.sticky.life/1000, jump=L.replyAll.jump/px;
  const mods=room.legendary?.mods||{};
  let away=0,spentShield=false;
  let cas=0, chair=0, reply=0, sticky=0, thermo=0, cool=0, toner=0, phonesWait=0, heal=0, zapAt=0, blastAt=0, time=0;
  function blast(id,r,x=h.x,z=h.z){const b=blasts[blastAt++%blasts.length];b.id=id;b.x=x;b.z=z;b.r=r;b.t=0;}
  function zap(x,z,x2,z2,delay){const p=zaps[zapAt++%zaps.length];p.x=x;p.z=z;p.x2=x2;p.z2=z2;p.t=-delay;}
  // One brief material response per target group. Keep these in the same atlas.
  const prints={casserole:STEAM,phones:BUBBLE,chair:SKID,replyAll:ZAP,ooo:AWAY,sticky:NOTE,thermo:FLAKE,cooler:BUBBLE,toner:STEAM};
  const contacts=Array.from({length:28},()=>({end:0}));
  const nextPrint={};
  let printAt=0;
  function contact(kind,x,z,dx,dz){
    if(time<(nextPrint[kind]||0))return;
    nextPrint[kind]=time+.065;
    const p=contacts[printAt++%contacts.length];
    p.id=prints[kind];p.x=x;p.z=z;p.end=time+.19;
    p.a=p.id===SKID?Math.atan2((dx-dz)*Math.sin(OFFICE.view.elevation*Math.PI/180),dx+dz):0;
  }
  // Trace a real Reply All segment. Delay the reaction until the moving
  // spark arrives. Each prop can relay once, even at a crossing of arcs.
  const supply=officeSupplyChain(room,clouds,coolers);
  const bursts=Array.from({length:4},()=>({end:0}));
  let pulseAt=0;
  function release(o,wet){
    const key=wet?'cooler':'toner',r=wet?Math.min(3.5,o.r*L.cooler.gush):o.r*1.17;
    const p=bursts[pulseAt++%bursts.length];
    p.x=o.x;p.z=o.z;p.r=r;p.wet=wet;p.end=time+.62;
    room.combos?.relay?.(key,o.x,o.z);
    effects.officeCue?.(wet?'gush':'kindle');
    if(wet)room.chaos?.conduct(o.x,o.z,o.x,o.z);
    else{
      room.combos?.paper?.(o.x,o.z);
      room.combos?.heat(o.x,o.z,r);
    }
    supply.pass(o,r,wet,time);
    // The cooler still delivers its normal gush. The electrical bonus
    // and the flash share ordinary weapon damage, armour and hit credit.
    near(o.x,o.z,r,(b,dx,dz)=>{
      if(room.chaos?.clearPath(o.x,o.z,b)===false)return;
      hit(b,key,wet?2:Math.max(2,h.tonerDamage*2),dx*.22,dz*.22,'no');
    });
  }
  function reset(){
    for(const p of bursts)p.end=0;
    for(const p of contacts)p.end=0;
    for(const k in nextPrint)nextPrint[k]=0;
    for (const list of [bowls,chairs,notes,coolers,carts,clouds]) for (const o of list) o.on=false;
    for (const f of feet) f.t=-99;
    for(const b of bills){b.inkSpent=b.tonerUntil=b.tonerBorn=b.footBorn=undefined;}
    for (const z of zaps) z.t=1; for (const b of blasts) b.t=1;
    cas=1.6; chair=.9; reply=.6; sticky=.4; thermo=2.4; cool=1.8; toner=3.2; phonesWait=0; heal=0; time=0;
    away=0;spentShield=false;h.phonesReady=!!h.phones;
  }
  reset();

  function tick(dt,target){
    time+=dt;
    for (const z of zaps) if (z.t<1) z.t+=dt*3;
    for (const b of blasts) if (b.t<1) b.t+=dt*2.6;

    // Mom's Spaghetti
    if (h.casserole && (cas-=dt)<=0) {
      room.personality?.fire('casserole');cas+=h.casMs*h.cd/1000;
      for(let i=0;i<(mods.casserole===1?3:h.potluck?2:1);i++){
        const n=bowls.find(o=>!o.on)||bowls.reduce((a,o)=>o.age>a.age?o:a);
        if(i===0&&mods.casserole===2)for(const bowl of bowls)bowl.follow=false;
        n.follow=i===0&&mods.casserole===2;
        n.on=true;n.x=h.x;n.z=h.z;n.age=0;n.tick=0;n.life=h.casLife*(h.potluck?1.5:1);
        if(i){
          const angle=Math.random()*tau;
          for(let j=0;j<8;j++){
            const a=angle+j*tau/8,d=(mods.casserole===1?119:70)/px,x=h.x+d*Math.cos(a),z=h.z+d*Math.sin(a);
            if(room.free(x,z,.12)){n.x=x;n.z=z;break;}
          }
        }
      }
    }
    let inBowl=false;
    for (const o of bowls) {
      if (!o.on) continue;
      o.age+=dt; if (o.age>=o.life) {o.on=false;continue;}
      if(o.follow){o.x=h.x;o.z=h.z;}
      const r=h.casRadius/px;
      if ((h.x-o.x)**2+(h.z-o.z)**2<=r*r) inBowl=true;
      if((o.tick-=dt)<=0){
        o.tick+=L.casserole.tick/1000;
        room.furniture?.contact('casserole',o.x,o.z,r);
        if(h.potluck){
          room.combos?.heat(o.x,o.z,r);
          if(h.toner)supply.pass(o,r,true,time);
        }
        near(o.x,o.z,r,(b,dx,dz)=>hit(b,'casserole',h.casDamage,dx*.2,dz*.2,'no'));
      }
    }
    if (inBowl && h.hp<(h.maxHp||OFFICE.player.hp)) {
      if ((heal+=dt)>=L.casserole.healEvery/(h.potluck?2000:1000)) {heal=0;h.hp=Math.min(h.maxHp||OFFICE.player.hp,h.hp+Math.round(L.casserole.heal*(h.foodMult||1)));effects.ding();}
    } else heal=0;

    // Headphones recharge
    if (h.phones && !h.phonesReady && (phonesWait-=dt)<=0) h.phonesReady=true;

    // Rolling Office Chair
    if (h.chair && target && (chair-=dt)<=0) {
      room.personality?.fire('chair');chair+=h.chairMs*h.cd/1000;
      const heading=Math.atan2(target.z-h.z,target.x-h.x);
      for(const offset of (mods.chair===1?[-.72,-.36,0,.36,.72]:h.swivel?[-.4,0,.4]:[0])){
        const c=chairs.find(o=>!o.on);
        if(!c)break;
        c.on=true;c.x=h.x;c.z=h.z;c.dx=Math.cos(heading+offset);c.dz=Math.sin(heading+offset);c.age=0;c.back=false;c.hit.fill(-1);
      }
    }
    for (const c of chairs) {
      if (!c.on) continue;
      c.age+=dt; if (c.age>=L.chair.life/1000) {c.on=false;continue;}
      const step=h.chairSpeed/px*dt;
      room.furniture?.contact('chair',c.x+c.dx*step,c.z+c.dz*step,L.chair.radius*1.3/px,c.x,c.z,c.dx,c.dz);
      const blocked=!room.free(c.x+c.dx*step,c.z+c.dz*step,.12);
      if(mods.chair===2&&!c.back&&(blocked||c.age>=L.chair.life/2000)){
        c.back=true;c.dx*=-1;c.dz*=-1;c.hit.fill(-1);
        if(!room.free(c.x+c.dx*step,c.z+c.dz*step,.12)){c.on=false;continue;}
      }else if(blocked){c.on=false;continue;}
      c.x+=c.dx*step;c.z+=c.dz*step;
      near(c.x,c.z,L.chair.radius*(h.swivel?1.3:1)/px,b=>{
        const id=b.weaponSlot; if (c.hit[id]===b.born) return;
        c.hit[id]=b.born; hit(b,'chair',h.chairDamage,c.dx,c.dz,'remote');
      });
    }

    // Reply-All Storm: a chain from the nearest Bill
    if (h.replyAll && target && (reply-=dt)<=0) {
      room.personality?.fire('replyAll');reply+=h.replyMs*h.cd/1000;
      // Reserve a second starting point before walking either chain. One
      // hit per enemy per cast, even where the two branches cross.
      const seen=new Set([target]),starts=[target];
      function closest(x,z,r){
        let best=r*r,next=null;
        for(const b of bills){
          if(!alive(b)||seen.has(b)||b.hp<=0||b.offscreen)continue;
          const d2=(b.x-x)**2+(b.z-z)**2;
          if(d2<best){best=d2;next=b;}
        }
        return next;
      }
      if(h.memo){
        const second=closest(h.x,h.z,320/px);
        if(second){starts.push(second);seen.add(second);}
        if(mods.replyAll===2){
          const third=closest(h.x,h.z,320/px);
          if(third){starts.push(third);seen.add(third);}
        }
      }
      for(let cur of starts){
        let fx=h.x,fz=h.z;
        for(let k=0;cur&&k<h.replyChains+(mods.replyAll===1?4:h.memo?1:0);k++){
          seen.add(cur);zap(fx,fz,cur.x,cur.z,k*.06);
          if(h.toner||h.cooler)supply.spark(fx,fz,cur.x,cur.z,time+k*.06);
          const dx=cur.x-fx,dz=cur.z-fz,d=Math.hypot(dx,dz)||1;
          room.furniture?.contact('replyAll',cur.x,cur.z,.29,fx,fz);
          room.combos?.conduct(fx,fz,cur.x,cur.z);
          hit(cur,'replyAll',h.replyDamage,dx/d,dz/d,'cell');
          fx=cur.x;fz=cur.z;
          cur=closest(fx,fz,jump);
        }
      }
    }

    // Out-of-Office: the slow field follows Artie
    const burn=h.sabbatical&&(away-=dt)<=0;
    if(burn)away+=1;
    const awayRadius=h.oooRadius*(mods.ooo===1?1.46:1)/px;
    if(h.ooo&&burn)room.personality?.fire('ooo');
    if (h.ooo&&burn)room.furniture?.contact('ooo',h.x,h.z,awayRadius);
    if (h.ooo) near(h.x,h.z,awayRadius,(b,dx,dz)=>{
      if(burn&&mods.ooo===2)hold(b,.46,'frost');
      // A slow field makes contact only on entry, never once per frame.
      if(burn)hit(b,'ooo',1,0,0,'no');
      else if(!(b.slowT>0&&b.slowBorn===b.born)&&effects.encore?.impact('ooo',b.x,b.z)===true)
        effects.combat?.impact('ooo',true);
      b.slow=boss(b)?Math.max(h.oooSlow,.8):h.oooSlow;b.slowBorn=b.born;b.slowT=.12;
    });

    // Sticky Notes
    if (h.sticky && (sticky-=dt)<=0) {
      room.personality?.fire('sticky');sticky+=h.stickyEveryMs*h.cd/1000;
      const cap=L.sticky.max+(h.postItWall?10:0);
      const count=Math.min(cap,h.stickyCount+(h.postItWall?6:0)+(mods.sticky===1?6:0));
      for (let k=0;k<count;k++) {
        let n=notes[0];
        for(let i=0;i<cap;i++){
          const o=notes[i];
          if(!o.on){n=o;break;}
          if(o.armed<0&&(n.armed>=0||o.age>n.age))n=o;
        }
        const a=h.postItWall?k*tau/count:Math.random()*tau,r=(mods.sticky===1&&k%2?149:h.postItWall?90:40+Math.random()*90)/px;
        const x=h.x+Math.cos(a)*r,z=h.z+Math.sin(a)*r;
        if (!room.free(x,z,.05)) continue;
        n.on=true;n.x=x;n.z=z;n.age=0;n.armed=-1;n.a=(Math.random()-.5)*.6;
      }
    }
    for (const n of notes) {
      if (!n.on) continue;
      n.age+=dt;
      if (n.armed<0) {
        if (n.age>=noteLife) {n.on=false;continue;}
        near(n.x,n.z,22/px,b=>{if(n.armed<0){n.armed=h.stickyMs/1000;hold(b,h.stickyMs/1000,'note');}});
      } else if ((n.armed-=dt)<=0) {
        const r=popR*(h.postItWall?1.4:1);
        n.on=false; blast(POP,r,n.x,n.z);
        room.furniture?.contact('sticky',n.x,n.z,r);
        near(n.x,n.z,r,(b,dx,dz)=>{
          if(mods.sticky===2)hold(b,1.25,'note');
          hit(b,'sticky',h.stickyDamage,dx,dz,'no');
        });
      }
    }

    if(h.cooler)room.workshopArt?.warm('cooler');
    if(h.toner)room.workshopArt?.warm('toner');
    coolerTick(dt);
    target_=target;tonerTick(dt);

    // Thermostat Wars
    if (h.thermo && (thermo-=dt)<=0) {
      room.personality?.fire('thermo');thermo+=h.thermoMs*h.cd/1000;
      const r=h.thermoRadius*(mods.thermo===1?1.46:1)/px; blast(FROST,r);room.furniture?.contact('thermo',h.x,h.z,r);
      near(h.x,h.z,r,(b,dx,dz)=>{hold(b,h.thermoFreezeMs/(mods.thermo===2?500:1000),'frost');hit(b,'thermo',h.thermoDamage,dx*.1,dz*.1,'no');});
    }
  }
  let target_=null;
  const softLook=new URLSearchParams(location.search).get('soft')!=='0';
  // Water Cooler Talk: cooler tick is split out so tick() stays readable.
  function coolerTick(dt){
    if (h.cooler && (cool-=dt)<=0) {
      room.personality?.fire('cooler');cool+=h.coolMs*h.cd/1000;
      // Drop it a little ahead of Artie so Bills gather in front, not on his toes.
      const a=h.face??0, ahead=1.1;
      let x=h.x+Math.sin(a)*ahead, z=h.z+Math.cos(a)*ahead;
      if(!room.free(x,z,.3)){x=h.x;z=h.z;}
      const n=coolers.find(o=>!o.on)||coolers.reduce((m,o)=>o.age>m.age?o:m);
      n.batch={};n.on=true;n.x=x;n.z=z;n.age=0;n.tick=L.cooler.tick/1000;n.life=h.coolLife;n.r=h.coolRadius/px*(h.officeGossip?(mods.cooler===1?1.52:1.26):1);n.hp=h.coolHp;n.spark=0;
    }
    for (const o of coolers) {
      if (!o.on) continue;
      o.age+=dt;
      // Bills crowding the jug chew on it. It tanks until its HP runs out, then gushes.
      let chewing=0;
      for(let i=0;i<bills.length;i++){const b=bills[i];if(!alive(b))continue;const dx=b.x-o.x,dz=b.z-o.z;if(dx*dx+dz*dz<.55&&!boss(b)&&!b.lead&&room.chaos?.clearPath?.(o.x,o.z,b)!==false)chewing++;}
      o.hp-=Math.min(chewing,8)*L.cooler.chew*dt;
      if (o.age>=o.life||o.hp<=0||o.spark&&time>=o.spark) { // the break is over: gush
        o.on=false;
        const r=o.r*L.cooler.gush;
        if(h.officeGossip){
          room.chaos?.flood(o.x,o.z,Math.min(3.5,r),mods.cooler===2?9.2:4.6);
          room.inkHit?.();
        }else room.chaos?.flood(o.x,o.z,Math.min(1.8,r),2.8,true);
        if(o.spark&&time>=o.spark)release(o,true);
        blast(POP,r,o.x,o.z);room.furniture?.contact('cooler',o.x,o.z,r);
        near(o.x,o.z,r,(b,dx,dz)=>{
          if(room.chaos?.clearPath?.(o.x,o.z,b)!==false)hit(b,'cooler',h.coolGush,dx*.4,dz*.4,'no');
        });
        continue;
      }
      const soak=(o.tick-=dt)<=0; if(soak)o.tick+=L.cooler.tick/1000;
      near(o.x,o.z,o.r,(b,dx,dz)=>{
        if(room.chaos?.clearPath?.(o.x,o.z,b)===false)return;
        // Gossip: drift toward the cooler (bosses don't wander off) and slow down.
        if(!boss(b)&&!b.lead){
          if(b.luredBy!==o.batch||b.lureBorn!==b.born){
            b.luredBy=o.batch;b.lureBorn=b.born;room.personality?.lure?.();
          }
          room.incidents?.distract?.(b);
          const d=Math.hypot(b.x-o.x,b.z-o.z);
          if(d>.45){const s=Math.min(d-.45,L.cooler.pull/px*dt*(h.officeGossip?1.85:1));room.move(b,b.radius,-dx*s,-dz*s);}
        }
        room.hitPips?.icon(b,'bubble'); // Dec 25: shows who is gossiping at the cooler
        if(!(b.slowT>0&&b.slowBorn===b.born&&b.slow<L.cooler.slow)){b.slow=L.cooler.slow;b.slowT=.25;b.slowBorn=b.born;}
        if(soak)hit(b,'cooler',h.coolDamage,dx*.05,dz*.05,'no');
      });
    }
  }
  // Toner Cartridge: lob, burst into a black cloud, Bills inside stumble around and leave footprints.
  function tonerTick(dt){
    const T_=L.toner;
    if (h.toner && target_ && (toner-=dt)<=0) {
      room.personality?.fire('toner');toner+=h.tonerMs*h.cd/1000;
      const c=carts.find(o=>!o.on);
      if(c){
        const dx=target_.x-h.x,dz=target_.z-h.z,d=Math.hypot(dx,dz)||1,reach=Math.min(d,T_.throwRange/px);
        let tx=h.x+dx/d*reach,tz=h.z+dz/d*reach;
        if(!room.free(tx,tz,.2)){tx=h.x+dx/d*reach*.5;tz=h.z+dz/d*reach*.5;}
        c.on=true;c.x=h.x;c.z=h.z;c.tx=tx;c.tz=tz;c.t=0;
      }
    }
    for (const c of carts) {
      if (!c.on) continue;
      c.t+=dt/T_.fly;
      if (c.t<1) continue;
      c.on=false;
      const o=clouds.find(k=>!k.on)||clouds.reduce((m,k)=>k.age>m.age?k:m);
      o.on=true;o.x=c.tx;o.z=c.tz;o.age=0;o.tick=0;o.life=h.tonerLife;o.r=h.tonerRadius/px;o.spark=0;o.spent=false;
      if(h.blackout){
        room.inkHit?.();
        near(o.x,o.z,o.r,(b)=>{
          if(!boss(b)&&!b.lead&&room.chaos?.clearPath?.(o.x,o.z,b)!==false)hold(b,mods.toner===1?1.55:.82,'paper');
        });
      }
      blast(POP,o.r*.8,o.x,o.z);room.furniture?.contact('toner',o.x,o.z,o.r);
    }
    for (const o of clouds) {
      if (!o.on) continue;
      o.age+=dt; if (o.age>=o.life) {o.on=false;continue;}
      room.chaos?.wind?.(o,dt);
      if(o.spark&&!o.spent&&time>=o.spark){o.spent=true;release(o,false);}
      const soak=(o.tick-=dt)<=0; if(soak)o.tick+=T_.tick/1000;
      near(o.x,o.z,o.r,(b,dx,dz)=>{
        if(room.chaos?.clearPath?.(o.x,o.z,b)===false)return;
        // Disoriented: shoved outward and sideways, so the crowd goes around the cloud, not through it.
        if(!boss(b)&&!b.lead){
          const s=T_.push/px*dt,wob=Math.sin(time*5+b.x*3+b.z*2);
          room.move(b,b.radius,dx*s-dz*s*wob*.9,dz*s+dx*s*wob*.9);
        }
        if(!(b.slowT>0&&b.slowBorn===b.born&&b.slow<T_.slow)){b.slow=T_.slow;b.slowT=.3;b.slowBorn=b.born;}
        b.tonerUntil=time+1.8;b.tonerBorn=b.born;
        room.hitPips?.icon(b,'drop'); // Dec 25: shows who the toner is working on
        if(soak)hit(b,'toner',h.tonerDamage,dx*.05,dz*.05,'no');
      });
    }
    // One delayed splash per Bill leaving the ink. Never let a recycled slot
    // detonate or a secondary hit start another chain.
    if(h.blackout){
      let budget=3;
      for(const b of bills){
        if(!alive(b)||b.tonerBorn!==b.born||b.inkSpent===b.tonerUntil||
           !(b.tonerUntil>time&&b.tonerUntil-time<1.15))continue;
        b.inkSpent=b.tonerUntil;
        const radius=mods.toner===2?1.65:1.05;
        blast(CLOUD,radius,b.x,b.z);
        near(b.x,b.z,radius,(other,dx,dz)=>{
          if(room.chaos?.clearPath?.(b.x,b.z,other)!==false)hit(other,'toner',h.tonerDamage,dx*.12,dz*.12,'no');
        });
        if(!--budget)break;
      }
    }
    // Black footprints: a Bill that has toner on its shoes marks the floor every few steps.
    for (let i=0;i<bills.length;i++){
      const b=bills[i];
      if(b.dying||!(b.tonerUntil>time&&b.tonerBorn===b.born))continue;
      if(b.footBorn!==b.born){b.footBorn=b.born;b.fx=b.x;b.fz=b.z;}
      const dx=b.x-b.fx,dz=b.z-b.fz;
      if(dx*dx+dz*dz<.1)continue;
      room.personality?.print?.();
      const f=feet[footAt++%feet.length];
      f.x=b.x;f.z=b.z;f.a=Math.atan2(dx,dz);f.t=time;f.side*=-1;
      b.fx=b.x;b.fz=b.z;
    }
  }
  // Headphones: called by play.js before a hit lands. True means the bubble ate it.
  function absorb(){
    if (!h.phones || !h.phonesReady) return false;
    if(h.dnd&&!spentShield)spentShield=true;
    else {spentShield=false;h.phonesReady=false;phonesWait=h.phonesMs*h.cd/(mods.phones===1?2000:1000);}
    const r=h.phonesPopRadius*(mods.phones===2?1.6:1)/px; blast(BUBBLE,r);
    // A ranged attack may pop the shield with no enemy inside its blast.
    room.personality?.fire('phones');
    if(h.dnd){effects.encore?.impact('phones',h.x,h.z);room.furniture?.contact('phones',h.x,h.z,r);}
    near(h.x,h.z,r,(b,dx,dz)=>{
      if(mods.phones===2)hold(b,1.2,'frost');
      hit(b,'phones',h.phonesPopDamage,dx,dz,'no');
    });
    return true;
  }
  // Reuse the Holiday Party chair's geometry and finish. One instanced draw
  // for a full volley. Keep the painted fallback while a tier is loading.
  let rolling=null,lunch=null;
  const pose=new T.Object3D();
  function swivel(calm){
    if(rolling)rolling.visible=false;
    if(!h.chair||!room.personality)return false;
    const seat=room.rollingChair?.()||room.swivelSeat?.();
    if(!seat)return false;
    if(!rolling){
      rolling=new T.InstancedMesh(seat.geometry,seat.material,chairs.length);
      rolling.name='Motor pool';rolling.frustumCulled=false;
      rolling.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(rolling);
    }
    rolling.geometry=seat.geometry;rolling.material=seat.material;rolling.count=0;
    for(const c of chairs){
      if(!c.on)continue;
      const a=Math.atan2(c.dx,c.dz),f=Math.min(1,c.age*8,(L.chair.life/1000-c.age)*6);
      pose.position.set(c.x,.035,c.z);
      pose.rotation.set(calm?0:-.08,a+(h.swivel&&!calm?c.age*10:0),calm?0:.12*Math.sin(11*c.age),'YXZ');
      pose.scale.setScalar((h.swivel?.72:.6)*Math.max(.1,f));pose.updateMatrix();
      rolling.setMatrixAt(rolling.count++,pose.matrix);
      if(h.swivel&&!calm)room.combatLight.light(4,c.x-.24*c.dx,.09,c.z-.24*c.dz,.69,.20,Math.atan2(-c.dz,c.dx),c.age,.84,true);
    }
    rolling.visible=rolling.count>0;
    if(rolling.visible)rolling.instanceMatrix.needsUpdate=true;
    return true;
  }
  function draw(){
    const calm=document.body.classList.contains('calm');
    mesh.count=0;
    const {light}=room.combatLight;
    const danger=room.living?.focus;
    for(const p of bursts){
      if(p.end<=time)continue;
      const t=1-(p.end-time)/.62,fade=(1-t)*(danger?.74:1);
      const n=calm?1:room.particleTier||danger?3:room.phone?5:9;
      const span=2*p.r*(calm?1:.32+.68*Math.sin(t*1.57));
      light(p.wet?1:9,p.x,.078,p.z,span,span,0,t,fade*.74,true);
      for(let i=0;i<n;i++){
        const a=i*tau/n+t*.37,d=calm?0:p.r*(.17+t*(.56+i%3*.08));
        const height=calm?.55:.18+(p.wet?Math.sin(Math.PI*t)*1.24:t*.87);
        sprite(p.wet?DROP:EMBER,p.x+Math.cos(a)*d,height,p.z+Math.sin(a)*d,
          (.51+.09*(i%3))*(1-.44*t),calm?0:Math.cos(a)*(p.wet?1.2:.4),fade);
      }
    }
    const kit=room.looseKit;
    if(lunch){lunch.count=0;lunch.visible=false;}
    for (const o of bowls) {
      if (!o.on) continue;
      const f=Math.min(1,o.age*6), fade=Math.min(1,(o.life-o.age)*2);
      sprite(SAUCE,o.x,.03,o.z,2.08*h.casRadius/px,o.age*.3,.9*fade,true);
      if(h.potluck)light(9,o.x,.044,o.z,2.16*h.casRadius/px,2.16*h.casRadius/px,0,o.age,.76*fade,true);
      if(kit?.props?.top_lunch){
        if(!lunch){
          const mat=new T.MeshToonMaterial({map:kit.map,gradientMap:room.toonSteps,side:T.DoubleSide});
          room.patchCleanFinish(mat,{key:'loose-office'});
          lunch=new T.InstancedMesh(kit.props.top_lunch,mat,bowls.length);
          lunch.frustumCulled=false;lunch.name='Working lunch';lunch.count=0;
          lunch.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(lunch);
        }
        lunch.geometry=kit.props.top_lunch;lunch.material.map=kit.map;
        pose.position.set(o.x,.048,o.z);
        pose.rotation.set(0,o.x+o.z,0);
        pose.scale.setScalar(1.68*Math.min(f,fade));pose.updateMatrix();
        lunch.setMatrixAt(lunch.count++,pose.matrix);
      }else sprite(BOWL,o.x,.32,o.z,.62*f,0,fade);
      const s=(time*1.3+o.x)%1;
      sprite(STEAM,o.x+.08*Math.sin(time*3+o.z),.6+s*.5,o.z,.3+s*.25,0,(1-s)*.7*fade);
    }
    if(lunch?.count){lunch.visible=true;lunch.instanceMatrix.needsUpdate=true;}
    for (const o of coolers) {
      if (!o.on) continue;
      const f=Math.min(1,o.age*6), fade=Math.min(1,(o.life-o.age)*3), d=2.16*o.r;
      light(8,o.x,.042,o.z,d,d,0,o.age,(danger?.18:room.crossfire?.43:.64)*fade,true);
      if(!room.workshopArt?.prop('cooler',o.x,.04,o.z,1.36*Math.min(f,fade),-.785,h.officeGossip?o.age:0))
        sprite(COOLER,o.x,.68*f,o.z,1.4*f,0,fade);
      if(o.spark)sprite(ZAP,o.x,1.28,o.z,.55,0,.94);
      const hpBar=Math.max(0,o.hp/h.coolHp); // a little paper-cup tally of its HP
      for(let k=0;k<Math.ceil(hpBar*5);k++)sprite(BUBBLE,o.x-.2+k*.1,1.5,o.z,.09,0,.8*fade);
      const s=calm?.52:((time*1.1+o.x)%1+1)%1; // a drip of gossip rising from the jug
      sprite(BUBBLE,o.x+(calm?0:.1*Math.sin(time*4+o.z)),.9+s*.5,o.z,.12+.1*s,0,(1-s)*.6*fade);
      if(h.officeGossip&&!calm&&!room.crossfire&&o.age<1){
        const phase=(o.age*.92)%1;
        light(1,o.x,.057,o.z,d*phase,d*phase,0,phase,.54*(1-phase)*fade,true);
      }
    }
    if(h.ooo){
      const d=2.16*h.oooRadius*(mods.ooo===1?1.46:1)/px;
      light(8,h.x,.04,h.z,d,d,0,time,.83,true);
    }
    for (const f of feet) {
      const age=time-f.t,life=L.toner.printLife;
      if(age<0||age>life||danger&&age>.55)continue;
      sprite(PRINT,f.x+f.side*.06*Math.cos(f.a),.03,f.z-f.side*.06*Math.sin(f.a),.2,-f.a,Math.min(1,(life-age)*.7)*(softLook?.5:.8),true);
    }
    for (const o of clouds) {
      if (!o.on) continue;
      const f=Math.min(1,o.age*5),fade=Math.min(1,(o.life-o.age)*2),d=2.16*o.r;
      sprite(CLOUD,o.x,.045,o.z,d*f,o.age*.25,(danger?.28:o.spent?.49:.82)*fade,true);
      if(o.spark&&!o.spent)sprite(EMBER,o.x,.33,o.z,.47,0,.93);
    }
    for (const c of carts) {
      if (!c.on) continue;
      const t=Math.min(1,c.t);
      const x=c.x+(c.tx-c.x)*t,y=.3+1.1*Math.sin(Math.PI*t),z=c.z+(c.tz-c.z)*t;
      if(!room.workshopArt?.prop('toner',x,y,z,h.blackout?.66:.53,-.785,t))
        sprite(GRENADE,x,y,z,.38,t*9,1);
    }
    for (const n of notes) {
      if (!n.on) continue;
      const fade=n.armed<0?Math.min(1,(noteLife-n.age)*2):1;
      const pulse=n.armed<0?1:1+.12*Math.sin(time*24);
      if(n.armed>=0){
        const d=2.16*popR*(h.postItWall?1.4:1);
        light(9,n.x,.038,n.z,d,d,0,n.age,.72*fade,true);
      }
      sprite(n.armed<0?NOTE:NOTE2,n.x,.035,n.z,.42*pulse*Math.min(1,n.age*8),n.a,fade,true);
    }

    if(!swivel(calm))for (const c of chairs) if (c.on) sprite(CHAIR,c.x,.5,c.z,h.swivel?.94:.78,
      calm?0:h.swivel?c.age*16:Math.sin(time*18)*.25,Math.min(1,(L.chair.life/1000-c.age)*4));
    if (h.phones && h.phonesReady){
      const t=calm?.5:time%1;
      const width=h.dnd&&!spentShield?2.15:1.9;
      light(6,h.x,.9,h.z,width,width,0,t,.9);
    }
    for (const z of zaps) {
      if (z.t<0||z.t>=1) continue;
      const a=1-z.t;
      if (z.x!==z.x2||z.z!==z.z2) {
        const dx=z.x2-z.x,dz=z.z2-z.z;
        // Map the two ends of the painted bolt to the actual world contacts.
        const ang=Math.atan2(-dz,dx),travel=calm?1:Math.min(1,z.t*4);
        light(3,z.x+dx*.5,.86,z.z+dz*.5,Math.hypot(dx,dz),.54,ang,calm?0:z.t,a,true);
        light(5,z.x+dx*travel,.88,z.z+dz*travel,.45,.32,0,z.t,a);
      }
    }
    for (const b of blasts) {
      if (b.t>=1) continue;
      const t=b.t, d=2.17*b.r*(calm?1:1-(1-t)**3);
      if(b.id===CLOUD)sprite(CLOUD,b.x,.068,b.z,d,t*.42,.73*(1-t),true);
      const edge=b.id===FROST?7:b.id===BUBBLE?1:9;
      const span=b.r*2.16;
      light(edge,b.x,.076,b.z,span,span,0,t,(1-t*t)*(danger?.21:room.crossfire?.56:.83),true);

    }
    for (const b of bills) {
      if (b.dying||!(b.hold>0&&b.holdBorn===b.born)) continue;
      if (b.holdKind==='frost') light(6,b.x,.52*b.size,b.z,.75*b.size,.94*b.size,0,0,.41*Math.min(1,b.hold*3));
    }
    if(!calm)for(const p of contacts){
      if(p.end<=time||room.crossfire&&(p.x-h.x)**2+(p.z-h.z)**2<1.1)continue;
      const f=(p.end-time)/.19;
      const type=p.id===FLAKE?7:p.id===BUBBLE?6:p.id===AWAY?8:p.id===ZAP?3:5;
      light(type,p.x,.82+.23*(1-f),p.z,.66,.53,p.a,1-f,.86*f);
    }
    tile.needsUpdate=true;
    mesh.visible=mesh.count>0;
    if (mesh.visible) mesh.instanceMatrix.needsUpdate=true;
  }
  return {tick,draw,reset,absorb,contact};
};

function officeSupplyChain(room,clouds,coolers){
  const groups=[clouds,coolers];
  const clear=(x,z,o)=>room.chaos?.clearPath?.(x,z,o)!==false;
  function spark(x,z,tx,tz,at){
    const dx=tx-x,dz=tz-z,length=dx*dx+dz*dz;
    for(const group of groups){
      for(const o of group){
        if(!o.on||o.spark||o.age<.15)continue;
        const u=length?Math.min(1,Math.max(0,((o.x-x)*dx+(o.z-z)*dz)/length)):0;
        const a=x+dx*u,b=z+dz*u;
        const wet=group===coolers,r=wet?.9:o.r;
        if((a-o.x)**2+(b-o.z)**2>r*r||!clear(x,z,o))continue;
        // Give a jug time to gather a crowd before its pressure trips.
        o.spark=at+(wet?Math.max(.36,2.25-o.age):.14);
      }
    }
  }
  function pass(from,r,wet,time){
    for(const o of wet?clouds:coolers){
      if(!o.on||Math.hypot(o.x-from.x,o.z-from.z)>r+(wet?o.r:.45)||!clear(from.x,from.z,o))continue;
      if(o.spent)continue;
      const at=time+.22;
      if(!o.spark||at<o.spark)o.spark=at;
    }
  }
  return {spark,pass};
}
