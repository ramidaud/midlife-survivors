// One clerk runs the opening Lobby cart and the later Break Room counter.
// 3D supports the ordinary goods, without the 2D skin and exclusive weapons.
window.LOUNGE_3D={
  startMs: INTERNS.lounge.cart.openMs,       // open for the first two minutes (2D: cart.openMs)
  bossMs: INTERNS.lounge.openMsPromotion,
  openRadius: 1.9,       // walk this close to browse
  leaveRadius: 3.4,      // walk this far away before it opens again
  threatRadius: 2.25, threatCount: 3, // 2D rule: no browsing with 3 Bills within 180 px
  lines: {
    shutter:'The cart rolled back to the Break Room. See you after the next boss.',
    broke:'Cart: come back when you have {n}k in your 401(k). The interns are not running a charity.',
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

window.createLoungeCart=async function({staff,scene,camera,room,hero,run,bosses,bills,effects,career,ui,params,off}){
  const T=THREE,L=LOUNGE_3D,none={tick(){},reset(){},get open(){return false;}};
  if(off||params.get('lounge')==='0'||!INTERNS.enabled)return none;
  const forced=params.get('lounge')==='1';
  const root=new T.Group();staff.counter=root;
  let cashier;
  // The cart is stationary. Its cashier and the solo runner use separate poses.
  const box=(w,h,d,x,y,z,color)=>{
    const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshToonMaterial({color}));
    mesh.position.set(x,y,z);root.add(mesh);
  };
  for(const x of [-.45,.45])for(const z of [-.25,.25]){
    box(.055,.78,.055,x,.51,z,0x293150);
    box(.1,.15,.15,x,.1,z,0x19233b);
  }
  box(1.08,.5,.65,0,.45,0,0x467e79);box(1.17,.09,.74,0,.76,0,0xe4c999);
  for(const x of [-.34,0,.34])box(.2,.19,.19,x,.89,0,0xfff0cf);
  function assign(person){
    if(cashier)root.remove(cashier.body);
    cashier=person;
    root.add(person.body);
    person.body.position.set(.48,person.ground,-.62);
    person.pose('Idle');
    const g=sign.material.map.image.getContext('2d');
    g.fillStyle='#171c35';g.fillRect(0,0,512,96);g.fillStyle='#f2d7a1';
    g.fillText('LOUNGE · '+person.person.name.toUpperCase(),256,50);
    sign.material.map.needsUpdate=true;
  }
  staff.cover=()=>{
    if(cashier===staff.runner)assign(staff.people.find(p=>p!==staff.runner));
  };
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
  let want='start',shown=false,until=0,armed=true,told=false,pulse=0;
  const shop=INTERNS.lounge;
  const lobby=shop.cart.catalog.filter(it=>!it.skin&&!it.weapon);
  const counter=shop.catalog.filter(it=>!it.skin&&!it.clearRadius);
  let catalog=lobby,cheapest=0;
  const bought={},sold={},opened=new Set();
  const cost=it=>it.price+(bought[it.id]||0)*shop.priceRampAdd;
  const say=(title,text)=>run.router.story(title,text,run.seconds);
  function reset(){
    root.visible=false;shown=false;want='start';armed=true;told=false;opened.clear();
    for(const k in bought)delete bought[k];
  }
  function place(dayOne){
    const px=OFFICE.pixels;
    const cart=OFFICE_LAYOUT.placements.find(p=>p.prop==='coffee_cart'&&p.district===shop.districtId);
    const spots=dayOne?shop.cart.spots.filter(([x,z])=>Math.hypot(x-hero.x*px,z-hero.z*px)>=shop.cart.minDistance):
      [[cart.x,cart.y+140],[cart.x-150,cart.y],[cart.x,cart.y-140],[cart.x+150,cart.y]];
    const start=Math.floor(Math.random()*spots.length);
    for(let j=0;j<spots.length;j++){
      const [x,z]=spots[(start+j)%spots.length].map(v=>v/px);
      if(!room.free(x,z,.75))continue;
      root.position.set(x,0,z);root.rotation.y=Math.atan2(hero.x-x,hero.z-z);return true;
    }
    return false;
  }
  function openWindow(kind){
    const dayOne=kind==='start';
    if(!place(dayOne))return false;
    const available=staff.people.filter(p=>p!==staff.runner);
    assign(available[Math.floor(Math.random()*available.length)]);
    catalog=dayOne?lobby:counter;
    cheapest=Math.min(...catalog.map(cost));
    for(const k in sold)delete sold[k];
    shown=true;root.visible=true;armed=true;told=false;
    until=run.seconds+(dayOne?L.startMs:L.bossMs)/1000;
    say(dayOne?'LOUNGE CART':'BREAK ROOM',(dayOne?shop.cart.lines.open:shop.lines.open).replace('{name}',cashier.person.name));
    return true;
  }
  function items(){
    const coins=career.latest().coins;
    return catalog.map(it=>{
      const left=it.stock-(sold[it.id]||0);
      return {id:it.id,name:it.name,text:it.text,price:cost(it),
        reason:left<=0||bought[it.id]>=it.perRun?'SOLD<br>OUT':coins<cost(it)?'TOO<br>PRICEY':''};
    });
  }
  function buy(id){
    const it=catalog.find(i=>i.id===id);
    if(!it||(sold[id]||0)>=it.stock||bought[id]>=it.perRun||!career.spend(cost(it)))return false;
    sold[id]=(sold[id]||0)+1;
    bought[id]=(bought[id]||0)+1;
    if(it.useSaladFrac)hero.hp=Math.min(hero.maxHp,hero.hp+Math.max(OFFICE.loot.salad.min,Math.floor(hero.maxHp*OFFICE.loot.salad.fraction)));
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
    get title(){return 'LOUNGE · '+cashier.person.name.toUpperCase();},
    help:coins=>coins>=cheapest?'Prices are in your saved 401(k). '+L.lines.buy:'Nothing in your 401(k) yet. '+L.lines.broke.replace('{n}',cheapest),
    items,buy,
    onClose(){armed=false;if(catalog===lobby){shown=false;root.visible=false;}} // Dec 25: the opening cart leaves once you have visited it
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
    const bk=bosses.active;
    if(shown&&bk){root.visible=false;shown=false;}
    if(want==='start'&&run.seconds>=(forced?3:.3)){
      want=null;
      if(!bk&&(forced||(run.seconds<3&&career.latest().coins>=Math.min(...lobby.map(i=>i.price)))))openWindow('start');
    }
    for(const age of shop.promotionAges)if(run.age>=age&&!opened.has(age)){
      opened.add(age);want='counter';
    }
    if(want==='counter'&&!shown&&!bk&&room.gates.some(g=>g.id==='break-access'&&g.open)&&openWindow('counter'))want=null;
    if(!shown)return;
    pulse+=dt;ring.material.opacity=.6+Math.sin(pulse*4)*.2;
    cashier.mixer.update(dt);
    if(run.seconds>until){shown=false;root.visible=false;say('LOUNGE',catalog===lobby?shop.cart.lines.shutter:shop.lines.shutter);return;}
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
