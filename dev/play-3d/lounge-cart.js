// The Lounge cart in 3D (Dec 17, Rami). TJ and Derek park the cart on screen for the first two minutes of every
// run, and wheel it back after each boss you beat. Walk up to it and a sheet opens (the run pauses). It sells
// run perks for 401(k) coins from your saved wallet, same as the 2D Day One cart. Not yet in 3D: the Lounge-only
// weapons (Mic Drop, Say Cheese) and Polygon Upgrade. ?lounge=0 turns it off, ?lounge=1 opens it a few seconds in.
window.LOUNGE_3D={
  startMs: 120000,       // open for the first two minutes (2D: cart.openMs)
  bossMs: 60000,         // after each boss, about a minute (2D promotion window: 50 s)
  openRadius: 1.9,       // walk this close to browse
  leaveRadius: 3.4,      // walk this far away before it opens again
  threatRadius: 2.25, threatCount: 3, // 2D rule: no browsing with 3 Bills within 180 px
  catalog: [
    {id:'stalePastry', name:'Stale Pastry',    price:6,  stock:2, healFlat:3,   text:'Heals 3. Still mostly pastry.'},
    {id:'coldBrew',    name:'Cold Brew Cup',   price:10, stock:1, speedMult:1.2, durMs:12000, text:'20% faster for 12 seconds.'},
    {id:'loanerBadge', name:'Loaner Badge',    price:14, stock:1, vacuumMs:4000, text:'Pulls in every gem nearby.'},
    {id:'cushion',     name:'Ergonomic Cushion', price:25, stock:1, runMaxHp:2, text:'+2 max health for this whole run. Lumbar approved.'},
    {id:'firstAid',    name:'First-Aid Kit',   price:28, stock:1, healFrac:.28, healMin:4, text:'Big heal. Once per run.'},
    {id:'beans',       name:'Good Beans',      price:30, stock:1, runSpeedMult:1.08, text:'8% faster for this whole run. Single origin, obviously.'},
    {id:'emergency',   name:'Emergency Contact', price:100, stock:1, runRevive:1, text:'If a hit would end your run, get back up with half health. Once, this run.'}
  ],
  lines: {
    startOpen:'TJ and Derek parked the Lounge cart nearby. Walk up to it in the first 2 minutes.',
    bossOpen:'TJ and Derek wheeled the cart back. Nice work on the boss. Walk up to shop.',
    shutter:'The cart rolled back to the Break Room. See you after the next boss.',
    broke:'Cart: come back when you have {n}k in your 401(k). TJ is not running a charity.',
    buy:'Receipt is a vibe.'
  }
};

// Treat timers (Double Shot, Cold Brew, Gem Run...). One place so every source of hero.treat counts down the same way.
window.tickTreat=function(hero,dt){
  const t=hero.treat;if(!t)return;
  t.left-=dt;if(t.vacuum>0)t.vacuum-=dt;
  if(t.left<=0)hero.treat=null;
};
window.giveTreat=function(hero,p){
  const t=hero.treat||{kind:'cart',left:0,speed:1,damage:1,xp:1,vacuum:0};
  if(p.speed)t.speed=Math.max(t.speed,p.speed);
  if(p.damage)t.damage=Math.max(t.damage,p.damage);
  if(p.xp)t.xp=Math.max(t.xp,p.xp);
  if(p.vacuum)t.vacuum=Math.max(t.vacuum,p.vacuum);
  t.left=Math.max(t.left,p.left);hero.treat=t;
};

window.createLoungeCart=async function({loader,scene,camera,room,hero,run,bosses,bills,effects,career,ui,params,off}){
  const T=THREE,L=LOUNGE_3D,none={tick(){},reset(){},get open(){return false;}};
  if(off||params.get('lounge')==='0'||!INTERNS.enabled)return none;
  const forced=params.get('lounge')==='1';
  const {root,mixers}=await buildInternCart(loader,'Idle');
  root.visible=false;scene.add(root);
  const sign=(()=>{
    const c=document.createElement('canvas');c.width=512;c.height=96;
    const g=c.getContext('2d');g.fillStyle='#171c35';g.fillRect(0,0,512,96);
    g.fillStyle='#f2d7a1';g.fillRect(6,6,500,84);g.fillStyle='#171c35';
    g.font='34px Silkscreen, monospace';g.textAlign='center';g.textBaseline='middle';g.fillText('LOUNGE CART · OPEN',256,50);
    const s=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(c),depthTest:false}));
    s.scale.set(1.6,.3,1);s.position.set(0,2.15,0);s.renderOrder=20;return s;
  })();
  root.add(sign);
  const ring=new T.Mesh(new T.RingGeometry(L.openRadius-.12,L.openRadius,48).rotateX(-Math.PI/2),
    new T.MeshBasicMaterial({color:0xf2d7a1,transparent:true,opacity:.8,depthWrite:false}));
  ring.position.y=.04;ring.renderOrder=3;root.add(ring);
  const v3=new T.Vector3(),ndc=(x,z)=>{v3.set(x,1,z).project(camera);return v3;};
  let want='start',shown=false,until=0,armed=true,told=false,pulse=0,prevBoss=null,bossAt=0;
  const bought={};
  const cheapest=Math.min(...L.catalog.map(i=>i.price));
  const say=(title,text)=>run.router.story(title,text,run.seconds);
  function reset(){root.visible=false;shown=false;want='start';armed=true;told=false;prevBoss=null;bossAt=0;for(const k in bought)delete bought[k];}
  function place(){
    // On screen (phones are narrow), free floor, not on top of the hero.
    for(let n=0;n<120;n++){
      const a=Math.random()*6.283,d=2.6+Math.random()*2.4;
      const x=hero.x+Math.cos(a)*d,z=hero.z+Math.sin(a)*d;
      if(!room.free(x,z,.7))continue;
      const q=ndc(x,z);if(Math.abs(q.x)>.5||Math.abs(q.y)>.55||Math.hypot(q.x,q.y)<.3)continue;
      root.position.set(x,0,z);root.rotation.y=Math.atan2(hero.x-x,hero.z-z);return true;
    }
    return false;
  }
  function openWindow(kind){
    if(!place())return false;
    shown=true;root.visible=true;armed=false;told=false;
    until=run.seconds+(kind==='boss'?L.bossMs:L.startMs)/1000;
    say('LOUNGE CART',kind==='boss'?L.lines.bossOpen:L.lines.startOpen);
    return true;
  }
  function items(){
    const coins=career.latest().coins;
    return L.catalog.map(it=>{
      const left=it.stock-(bought[it.id]||0);
      return {id:it.id,name:it.name,text:it.text,price:it.price,
        reason:left<=0?'SOLD<br>OUT':coins<it.price?'TOO<br>PRICEY':''};
    });
  }
  function buy(id){
    const it=L.catalog.find(i=>i.id===id);
    if(!it||(bought[id]||0)>=it.stock||!career.spend(it.price))return false;
    bought[id]=(bought[id]||0)+1;
    if(it.healFlat)hero.hp=Math.min(hero.maxHp,hero.hp+it.healFlat);
    if(it.healFrac)hero.hp=Math.min(hero.maxHp,hero.hp+Math.max(it.healMin||1,Math.floor(hero.maxHp*it.healFrac)));
    if(it.speedMult)giveTreat(hero,{speed:it.speedMult,left:it.durMs/1000});
    if(it.vacuumMs)giveTreat(hero,{vacuum:it.vacuumMs/1000,left:it.vacuumMs/1000});
    if(it.runMaxHp){hero.maxHp+=it.runMaxHp;hero.hp+=it.runMaxHp;}
    if(it.runSpeedMult)hero.speed*=it.runSpeedMult;
    if(it.runRevive)hero.revives=(hero.revives||0)+it.runRevive;
    effects.ding();
    return true;
  }
  const sheet={
    title:'LOUNGE CART',
    help:coins=>coins>=cheapest?'Prices are in your saved 401(k). '+L.lines.buy:'Nothing in your 401(k) yet. '+L.lines.broke.replace('{n}',cheapest),
    items,buy,
    onClose(){armed=false;}
  };
  function near(){return Math.hypot(hero.x-root.position.x,hero.z-root.position.z);}
  function threatened(){
    let n=0;
    for(const b of bills){
      if(b.dying||!(b.hp>0||b.isBoss))continue;
      if(Math.hypot(b.x-hero.x,b.z-hero.z)<L.threatRadius&&++n>=L.threatCount)return true;
    }
    return false;
  }
  function tick(dt){
    if(!ui.running)return;
    // A boss just went down: the cart comes back (not at retirement, and only if you are still standing).
    const bk=bosses.active;
    if(prevBoss&&!bk&&hero.hp>0&&run.age<run.endAge-1.5){want='boss';bossAt=run.seconds+2.5;}
    prevBoss=bk;
    if(want&&!bk&&run.seconds>=(want==='boss'?bossAt:forced?3:.8)){
      const kind=want;if(openWindow(kind))want=null;else if(want==='start')want=null;
      if(kind==='boss'&&shown)for(const k in bought)if(L.catalog.find(i=>i.id===k)?.stock>1)bought[k]=0;
    }
    if(!shown)return;
    pulse+=dt;ring.material.opacity=.6+Math.sin(pulse*4)*.2;
    for(const m of mixers)m.update(dt);
    if(run.seconds>until){shown=false;root.visible=false;say('LOUNGE CART',L.lines.shutter);return;}
    const d=near();
    if(d>L.leaveRadius){armed=true;told=false;}
    if(!armed||d>L.openRadius||bk||hero.hp<=0||threatened())return;
    if(career.latest().coins<cheapest){
      if(!told){told=true;say('LOUNGE CART',L.lines.broke.replace('{n}',cheapest));}
      return;
    }
    ui.openCart(sheet);
  }
  return {tick,reset,root,get open(){return shown;},items,buy};
};
