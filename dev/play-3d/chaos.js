// All timers advance on the playable shift clock. Save decisions and cooldowns,
// never references to a Bill, a flying projectile or a transient blast.
function createOfficeChaos({room,hero,bills,run,crowd,prefs,power,effects,demo,spawnBill,loot,bossFight}){
  const distance=(a,b=hero)=>Math.hypot(a.x-b.x,a.z-b.z);
  const clear=(a,b)=>world.visible(a.x,a.z,b.x,b.z);
  const stations=[],pools=[],blasts=[],waves=[];
  const rehearsal=room.afterdark&&!room.rival;
  const types=['armor','explosive','shield','virus'];
  const colors={armor:0xffbd55,explosive:0xff6651,shield:0x89dcff,virus:0xb3ee64,infected:0xb3ee64};
  const hints=['A chair breaks all three plates.','Leave the red circle. Lure Bills in.','Flank the blue shield.','Stop the spread before the pulse.'];
  const jobs=['Supply drop','Executive vault','Evacuation','Last stand'];
  const prizes=[4,9,7,12];
  const fusions=[
    ['coldBrew','memo','thunderbrew','Thunderbrew'],
    ['swivel','polarVortex','blackIce','Black Ice'],
    ['punStorm','potluck','roast','Roast Battle'],
    ['officeGossip','memo','liquidation','Liquidation'],
    ['blackout','swivel','dirty','Dirty Business'],
    ['coldBrew','polarVortex','brain','Brain Freeze'],
    ['officeGossip','blackout','toxic','Toxic Workplace']
  ];
  // One bit per distinct pair. A quiet stretch or a repeated pair starts over.
  let chain,untilPair,encore,riff;
  // Clearing the low bit twice leaves a bit only for three distinct pairs.
  function complete(){
    const rest=chain&(chain-1);
    return !!(rest&(rest-1));
  }
  function momentum(){
    if(time<encore)return 3;
    if(time>=untilPair||!chain)return 0;
    return chain&(chain-1)?2:1;
  }
  let time,world,art,mission,nextJob,job,nextElite,elite,nextFusion,pair,toast,until,pending;
  const blocked=()=>bossFight()||room.director?.busy||run.hold||run.doors.speaking;
  const ping=(key,p,level=1)=>world.sound(key,p.x,p.z,level);
  const pulse=(p,r,color)=>{if(!prefs.motion)power.pulse(p.x,p.z,r,.34,color,.85);};
  function note(text,duration=1.65){toast=text;until=time+duration;}
  const ingredients=['Cold Brew Concentrate + Company-Wide Memo','Executive Swivel + Polar Vortex','Unhinged Pun Storm + Potluck',
    'Office Gossip + Company-Wide Memo','Blackout + Executive Swivel',
    'Cold Brew Concentrate + Polar Vortex','Office Gossip + Blackout'];
  const moves=['Chain lightning jumps between Bills.','Freeze nearby Bills in place.',
    'Ignite paperwork in the blast.','Flood the target and electrify the water.',
    'Spin the crowd sideways.','Freeze a group, then shatter the ice.',
    'Leave a slowing pool that keeps dealing damage.'];
  // Knowledge is independent of the player's career, score and loadout.
  // The seven stable fusion IDs survive changes to display order.
  const bases={coldBrew:'coffee',memo:'replyAll',swivel:'chair',polarVortex:'thermo',
    punStorm:'dadJoke',potluck:'casserole',officeGossip:'cooler',blackout:'toner'};
  const clues=['Try something caffeinated with your outgoing mail.','A rolling chair needs a slick floor.',
    'Heat up your best punchline.','Send a message around the water cooler.',
    'Take a sharp turn through a toner cloud.','Chill your morning coffee.','Spill ink at the water cooler.'];
  const known=new Set(),filed=new Set(),prefix='ms3d.fusion.v1.';
  function readBook(){
    try{for(const [,,id] of fusions)if(localStorage.getItem(prefix+id)==='1')known.add(id);}catch{}
  }
  readBook();
  function discover(id){
    if(known.has(id))return false;
    known.add(id);filed.add(id);
    try{localStorage.setItem(prefix+id,'1');globalThis.officeDirty?.();}catch{}
    return true;
  }
  function recipes(){
    return fusions.map(([a,b,id,name],i)=>({name,active:!!(hero[a]&&hero[b]),pair:ingredients[i],move:moves[i],
      id,keys:[bases[a],bases[b]],clue:clues[i],known:known.has(id),fresh:filed.has(id)}));
  }
  function pairing(key){
    const rows=recipes().filter(r=>r.keys.includes(key));
    for(const row of rows.sort((a,b)=>Number(b.known)-Number(a.known))){
      const other=row.keys.find(k=>k!==key);
      if(other==='coffee'?!hero.skipCoffee:hero[other])return {...row,other};
    }
  }
  // One service fitting per aisle. Reserve each department machine first.
  // Keep IDs stable when a future floor plan blocks one of the anchors.
  let spaced=false;
  function reset(s){
    filed.clear();readBook();
    for(const [,,id] of fusions)if(s?.filed?.includes?.(id)){filed.add(id);known.add(id);}
    if(!spaced){
      spaced=true;
      const plan=[
        ['rain',27.9,5.6],['fan',18.8,-8.4],['rain',44,.6],['fan',1.8,-2.1],
        ['rain',-23,6],['fan',-3.7,-19.4],['rain',8,16],['fan',-24,-20]
      ];
      for(const [id,x,z] of plan){
        for(let j=0;j<42;j++){
          const a=j*2.4,r=.51*Math.sqrt(j);
          const q={id,x:x+r*Math.cos(a),z:z+r*Math.sin(a),key:id+'/'+x};
          if(!room.free(q.x,q.z,.76)||!room.free(q.x+.61,q.z-.61,.45))continue;
          if(room.specials?.traps.some(v=>distance(q,v)<7)||
             stations.some(v=>distance(q,v)<(v.p?3.65:7)))continue;
          stations.push(q);break;
        }
      }
    }
    time=s?.time??0;job=s?.job??0;elite=s?.elite??0;pair=s?.pair??(room.afterdark?3:0);riff=null;
    nextJob=s?.nextJob??(demo?4:29);nextElite=s?.nextElite??(room.workshop?.5:demo?.65:rehearsal?.85:18);
    nextFusion=s?.nextFusion??(room.afterdark?1.25:room.rush||room.executiveTest?1.95:demo?3.36:6);
    room.specials?.reset(s?.specials);room.fallout?.reset(s?.fallout);
    chain=s?.chain??0;untilPair=s?.untilPair??0;encore=0;
    mission=s?.mission?{...s.mission}:null;
    pending=null;toast='';until=0;
    pools.length=blasts.length=waves.length=0;
    for(const [i,p] of stations.entries()){p.ready=(p.p?s?.ready?.[i]:s?.service?.[p.key])??0;p.end=0;}
    contacts.clear();hero.pedalLift=0;hero.stand=0;hero.press=null;hop=-1;
    for(const p of [...stations,...(room.specials?.traps||[])]){p.pressed=-10;p.landed=true;}
    art?.hide();
  }
  function save(){
    return {filed:[...filed],fallout:room.fallout?.save(),specials:room.specials?.save(),time,job,elite,pair,chain,untilPair,nextJob,nextElite,nextFusion,mission:mission?{...mission}:null,service:Object.fromEntries(stations.filter(p=>p.key).map(p=>[p.key,p.ready])),ready:stations.filter(p=>p.p).map(p=>p.ready)};
  }
  function arrive(angle,r){
    for(let i=0;i<12;i++){
      const a=angle+i*2.4,x=hero.x+Math.cos(a)*r,z=hero.z+Math.sin(a)*r;
      if(room.free(x,z,.36)&&world.visible(hero.x,hero.z,x,z))return spawnBill(true,'bill',x,z,0);
    }
  }
  function promote(){
    const index=room.paths?.order('elites',elite%4)??elite%4,id=types[index],b=arrive(2.48+elite*1.6,3.65);
    if(!b)return false;
    b.elite={id,ink:colors[id],plates:id==='armor'?3:id==='shield'?2:0,at:time+.96,born:time};
    b.hp=room.workshop?72:demo?46:rehearsal?(id==="armor"?30:24):b.hp+Math.min(18,2+hero.level);
    b.size=1.32;
    if(id==='virus')b.hp+=demo?15:1;
    if(demo||elite<4){
      const name=['Armored Bill','Explosive Bill','Shielded Bill','Contagious Bill'][index];
      if(!run.router.feature?.('card',{kicker:'NEW ON THE FLOOR',name:name.toUpperCase(),line:hints[index],tone:'danger'}))run.router.story(name,hints[index],run.seconds);
    }
    effects?.officeCue?.('elite',index);
    ping('arrival',b,.8);elite++;return true;
  }
  // Reuse the elite's record as the steering vector. Let the normal
  // pathfinder handle blind corners and crowd.js handle collisions and ice.
  function steer(b){
    const e=b.elite;
    if(!e||e.id==='infected'||distance(b)>4.6||!clear(b,hero))return;
    const age=time-e.born,d=distance(b)||1,x=(hero.x-b.x)/d,z=(hero.z-b.z)/d;
    let speed=1,side=0;
    if(e.id==='armor'){
      const phase=age%3.1;
      if(phase<.55){e.lockX=x;e.lockZ=z;speed=0;}
      else if(phase<1.1&&e.lockX!=null){
        e.dx=e.lockX;e.dz=e.lockZ;e.speed=b.stride*2.08;return e;
      }else speed=.74;
    }else if(e.id==='explosive'){
      speed=age%2.4<1.25?1.48:.49;
    }else if(e.id==='shield'&&e.plates){
      side=age%3<1.5?.87:-.87;speed=.65;
    }else if(e.id==='virus'){
      speed=d<2.35&&e.at-time<1.6?-.6:.78;
    }else return;
    e.dx=x*speed-z*side;e.dz=z*speed+x*side;e.speed=speed?b.stride*Math.max(1,speed):0;
    return e;
  }
  function mitigate(b,n,kind){
    const e=b.elite;
    if(!e.plates)return n;
    const shield=e.id==='shield';
    if(shield&&((hero.x-b.x)*Math.sin(b.face)+(hero.z-b.z)*Math.cos(b.face)<=0||kind==='replyAll'))return n;
    if(kind==='chair')e.plates=0;
    else e.plates--;
    ping(e.plates?'clack':'pane',b,.66);
    if(!e.plates){pulse(b,1,'blue');return n;}
    return shield?0:Math.max(1,Math.round(n*.35));
  }
  function paid(b){
    if(b.hp>0||b.elite.id!=='explosive'||b.elite.spent)return;
    b.elite.spent=true;
    blasts.push({x:b.x,z:b.z,end:time+1.18,r:2.08});
    ping('fuse',b);
  }
  function enemies(){
    let count=0;
    for(const b of bills){
      const e=b.elite;
      if(!e||!world.usable(b))continue;
      if(e.id==='infected'){
        if(time>=e.at){b.stride=e.stride;b.elite=null;}
        continue;
      }
      count++;
      if(e.id!=='virus'||time<e.at)continue;
      e.at=time+5.6;
      let left=2;
      for(const t of bills){
        if(t.elite||t.lead||t.kind!=='bill'||!world.usable(t)||distance(b,t)>3||!clear(b,t))continue;
        t.elite={id:'infected',ink:colors.infected,at:time+4,stride:t.stride};
        t.stride*=1.5;
        world.arc(b.x,1,b.z,t.x,1,t.z,.26);
        if(!--left)break;
      }
      wave('virus',b,3,.52);ping('static',b);
    }
    for(let i=blasts.length-1;i>=0;i--){
      const p=blasts[i];
      if(time<p.end)continue;
      blasts.splice(i,1);room.personality?.scare(p,p.r+1.7);
      if(!blocked()&&distance(p)<p.r&&clear(p,hero))pending={kind:'bill',attackDamage:1,reason:'blast',x:p.x,z:p.z};
      area(p,p.r,b=>world.strike(b,10,p.x,p.z,4));
      if(world.active()&&!run.hold&&!run.doors.speaking&&!room.finale?.escape&&!room.personality?.scene){
        for(const q of stations)detonate(p,q,time);
        if(room.specials)for(const q of room.specials.traps)detonate(p,q,room.specials.time);
      }
      wave('blast',p,p.r,.42);ping('copier',p);pulse(p,p.r,'orange');
    }
    if(time<nextElite||room.director?.calm||blocked()||room.incidents.leader||count>=(demo?4:2))return;
    nextElite=time+(promote()?(room.workshop?3.5:demo?4.6:rehearsal?(room.rush?6.5:4.2):16+Math.random()*6):1);
  }
  function area(p,r,visit){
    for(const b of bills)if(world.usable(b)&&distance(b,p)<r&&clear(p,b))visit(b);
  }

  // Each switch is flush with the ground. Test the live collision map, since
  // the layout may change independently of these preferred anchor points.
  for(const p of room.plan.solids)if(p.podCopier)stations.push({id:'copier',x:p.x,z:p.z,p});
  function flood(x,z,r,life,spill=false){
    if(pools.length>=8)pools.shift();
    const p={x,z,r,spill,at:time,end:time+life,hot:0,next:0};
    pools.push(p);return p;
  }
  // Keep coffee in the same eight-pool budget as rain and cooler water.
  // A new spill never evicts a puddle or restarts an existing short.
  function spill(x,z,desk=false){
    if(pools.length>=8||pools.some(q=>q.brew&&Math.hypot(x-q.x,z-q.z)<.92))return;
    if(!desk&&!room.free(x,z,.08))return;
    const p=flood(x,z,1.1,desk?5.6:4.7,true);
    p.brew=true;
    if(!desk){
      world.hazard?.('coffee',x,z,4.7);
      ping('spill',p,.55);
    }
    const source=pools.find(q=>q.hot>time&&q.end>time&&distance(p,q)<q.r+p.r&&clear(p,q));
    if(source){
      p.spark=time+.31;
      world.arc(source.x,.16,source.z,x,.12,z,.31);
    }
    return p;
  }
  function short(p){
    // Spend the charge once, on a visible copier or the nearest fixture.
    let target,best=2.55;
    for(const q of stations)if(q.id==='copier'&&!q.p.open&&!q.p.trip&&distance(p,q)<best&&clear(p,q)){
      target=q;best=distance(p,q);
    }
    if(target)world.overload(target.p);
    else{
      for(const q of world.fixtures||[]){
        if(q.open||Math.abs(q.x-p.x)>best||Math.abs(q.z-p.z)>best)continue;
        const d=distance(p,q);
        if(d<best&&clear(p,q)){target=q;best=d;}
      }
      if(target)room.furniture?.slam(target,'remote',target.x-p.x,target.z-p.z,p.x,p.z);
    }
    if(target)world.arc(p.x,.13,p.z,target.x,.87,target.z,.32);
    ping('zap',p,.72);
    room.cinema?.rhythm.strike(p.x,p.z,1.25);
  }
  function charge(p){
    if(p.hot>time||time>=p.end)return;
    p.spark=0;p.hot=time+2.4;ping('current',p);pulse(p,p.r,'blue');
    // The front advances once across touching pools, never back into dry
    // ground or through walls. Each pool can be recharged independently.
    if(p.spread)return;
    room.combos?.chargeCoffee?.(p.x,p.z,p.x,p.z);
    p.spread=true;
    if(p.brew)p.trip=time+.24;
    for(const q of pools){
      if(q===p||q.hot>time||q.spark||time>=q.end||distance(p,q)>p.r+q.r||!clear(p,q))continue;
      q.spark=time+.38;
      world.arc(p.x,.15,p.z,q.x,.17,q.z,.38);
    }
  }
  function conduct(x,z,tx,tz){
    const dx=tx-x,dz=tz-z;
    for(const p of pools){
      if(p.hot>time)continue;
      const u=Math.max(0,Math.min(1,((p.x-x)*dx+(p.z-z)*dz)/(dx*dx+dz*dz||1)));
      const px=x+dx*u,pz=z+dz*u;
      if(Math.hypot(px-p.x,pz-p.z)<p.r&&world.visible(px,pz,p.x,p.z))charge(p);
    }
  }
  function wind(cloud,dt){
    for(const p of stations)if(p.id==='fan'&&p.end>time){
      const d=distance(cloud,p);
      if(d>4.8||!clear(p,cloud))continue;
      const step=dt*2.9/(d||1);
      const q={x:cloud.x+(d?cloud.x-p.x:1)*step,z:cloud.z+(cloud.z-p.z)*step};
      if(room.free(q.x,q.z,.09)&&clear(cloud,q))Object.assign(cloud,q);
    }
  }
  // A boss can stamp the actual hardware or the foot pedal. Use the
  // same latch as a player step without moving or animating the player.
  function tripBoss(actor,h,marked){
    if(!world?.active()||run.hold||run.doors.speaking||room.finale?.escape||room.personality?.scene)return;
    const s=room.specials;
    if(s)for(const p of s.traps){
      if(p.ready>s.time||p.landed===false||!clear(actor,p))continue;
      const unit={x:p.x+.59,z:p.z-.59};
      if(!marked(h,p.x,p.z,.36)&&!(marked(h,unit.x,unit.z,.49)&&clear(actor,unit)))continue;
      if(!s.backfire(p))continue;
      p.pressed=time-.16;land(p);
      world.arc(p.x,.21,p.z,actor.x,.92,actor.z,.28);
      return ['Rack overload','Meeting adjourned','Audit shredded','Blinds slammed'][p.id];
    }
    for(const p of pools){
      if(p.hot<=time||p.end<=time||p.spent===p.hot||!marked(h,p.x,p.z,p.r)||!clear(actor,p))continue;
      p.spent=p.hot;
      world.arc(p.x,.1,p.z,actor.x,1,actor.z,.32);
      ping('zap',p);
      let count=0;
      for(const b of bills){
        if(b.lead||b.isBoss||!world.usable(b)||distance(p,b)>p.r+.85||!clear(p,b))continue;
        world.arc(p.x,.08,p.z,b.x,.67,b.z,.21);
        world.strike(b,4,p.x,p.z,2.4);
        if(++count===4)break;
      }
      return 'Power surge';
    }
  }
  function detonate(blast,p,clock){
    if(clock<p.ready||p.p?.open||p.p?.trip||p.landed===false||distance(blast,p)>blast.r||!clear(blast,p))return;
    if(p.id==='copier'){world.overload(p.p);return;}
    if(p.label){
      if(!room.specials.use(p,blast))return;
    }else p.ready=time+(demo?10:23);
    p.pressed=time-.16;
    land(p);
  }
  // Touch the hardware with the player's feet. A latch stays closed until
  // the player steps clear, even if the cooldown expires underneath them.
  const contacts=new Set();
  // The treadle is about a third of a metre tall. Lift the hero onto it so the
  // boots rest on the plate instead of sinking into the casing.
  function standOn(dt){
    let want=0;
    if(world?.active()&&!run.hold&&!room.finale?.escape){
      const near=p=>{const d=Math.hypot(hero.x-p.x,hero.z-p.z);want=Math.max(want,.33*Math.max(0,Math.min(1,(.85-d)/.4)));};
      for(const p of stations)if(p.id!=='copier')near(p);
      for(const p of room.specials?.traps||[])near(p);
    }
    hero.stand=(hero.stand||0)+(want-(hero.stand||0))*Math.min(1,dt*14);
    if(hero.stand<.003&&!want)hero.stand=0;
  }
  let hop=-1;
  function pedals(dt=.016){
    hero.pedalLift=0;standOn(dt);
    if(!world?.active()||run.hold||run.doors.speaking||room.finale?.escape||room.personality?.scene)return;
    function step(p,clock){
      // A copier is solid. Bumping its casing counts as contact.
      const copier=p.id==='copier';
      const r=copier?Math.hypot(Math.max(0,Math.abs(hero.x-p.x)-.43),Math.max(0,Math.abs(hero.z-p.z)-.41)):
        distance(p);
      const radius=copier?.38:.77;
      if(r>radius+.22){contacts.delete(p);return;}
      if(r>radius||contacts.has(p)||!clear(hero,p))return;
      contacts.add(p);
      if(clock<p.ready||p.p?.open||p.p?.trip)return;
      if(copier){
        if(!world.overload(p.p))return;
        world.arc(hero.x,1,hero.z,p.x,1,p.z,.48);
        pulse(p,1.5,'teal');return;
      }
      if(p.label){
        if(!room.specials.use(p))return;
      }else p.ready=time+(demo?10:23);
      // Reserve the switch on entry. The spring and sound land on the heel.
      hop=time;hero.press={x:p.x,z:p.z,age:0,dx:p.x-hero.x,dz:p.z-hero.z};
      p.pressed=time;p.landed=false;
    }
    function handle(p,clock){
      step(p,clock);
      if(p.landed!==false||time-p.pressed<.16)return;
      land(p);
    }
    if(room.specials)for(const p of room.specials.traps)handle(p,room.specials.time);
    for(const p of stations)handle(p,time);
    if(hero.press){
      const t=hero.press.age=time-hop;
      if(t>=.41)hero.press=null;
      else if(!prefs.motion&&t<.16)hero.pedalLift=.23*Math.sin(Math.PI*t/.16);
    }
  }
  function land(p){
    p.landed=true;
    ping('pedal',p);
    if(!p.label){
      // Dec 25: say what the pedal just did. Bosses shrug it off, so say that too.
      note((p.id==='fan'?'Turbine fan: blows Bills back':'Sprinkler: soaks and slows Bills')+(bossFight()?' (staff only, bosses ignore it)':''),2.1);
      p.end=time+(p.id==='fan'?3.6:1.1);
      if(p.id==='fan'){
        ping('turbine',p);
        // Capture loose sheets once, while their desks are still intact.
        p.drafts=[];
        for(const desk of world.fixtures||[]){
          const f=desk.fixture;
          if(desk.open||f?.kind!=='desk'||distance(p,f)>4.8)continue;
          const k=1-1.1/Math.max(distance(p,f),1.1);
          if(!clear(p,{x:p.x+(f.x-p.x)*k,z:p.z+(f.z-p.z)*k}))continue;
          p.drafts.push({x:f.x,z:f.z});
          if(p.drafts.length===5)break;
        }
      }
      else{
        room.personality?.notice('FACILITIES  /  Sprinklers','Water shorts after a beat. Lure Bills in.','pa',3,4);
        flood(p.x,p.z,3.14,7).spark=time+.78;ping('water',p);
      }
    }
    pulse(p,.92,'teal');
  }
  function nearby(){
    if(!world?.active())return;
    const trap=room.specials?.nearby();
    if(trap)return trap;
    let best,d=2.65;
    for(const p of stations){
      const r=distance(p);
      if(r>d||time<p.ready||p.id==='copier'||!clear(hero,p))continue;
      best=p;d=r;
    }
    return best;
  }
  // Steering assistance during escape remains optional.
  function use(){return room.finale?.escape&&room.finale.follow();}
  function machines(dt){
    for(const p of stations)if(p.id==='fan'&&p.end>time){
      area(p,3.65,b=>{
        if(b.lead||b.isBoss)return;
        const k=dt*(4.8+2.2*Math.max(0,p.end-time-2.6))/(distance(p,b)||1);
        room.move(b,b.radius,(b.x-p.x)*k,(b.z-p.z)*k);
      });
    }
    for(let i=pools.length-1;i>=0;i--){
      const p=pools[i];
      if(time>=p.end){pools.splice(i,1);continue;}
      if(p.spark&&time>=p.spark)charge(p);
      if(p.trip&&time>=p.trip){p.trip=0;short(p);}
      const zap=p.hot>time&&time>=p.next;
      if(zap)p.next=time+.47;
      area(p,p.r,b=>{
        if(!(b.slowT>0&&b.slowBorn===b.born&&b.slow<.42)){
          b.slow=.42;b.slowT=.19;b.slowBorn=b.born;
        }
        if(zap){world.arc(p.x,.08,p.z,b.x,.7,b.z,.19);world.strike(b,3,p.x,p.z,.4);}
      });
    }
  }

  // Consume one shared cooldown, never a weapon slot. Rotate past locked pairs.
  function wave(id,p,r,duration){
    if(waves.length>=10)waves.shift();
    waves.push({id,x:p.x,z:p.z,r,at:time,end:time+duration,next:time+.34});
  }
  function fusion(){
    for(let i=waves.length-1;i>=0;i--){
      const p=waves[i];
      if(time>=p.end){waves.splice(i,1);continue;}
      if(p.id==='brain'&&time>=p.next){
        p.next=Infinity;
        ping('shatter',p,.57);
        area(p,p.r,b=>world.strike(b,8,p.x,p.z,2.8));
      }
      if(p.id==='toxic'&&time>=p.next){
        p.next=time+.48;
        area(p,p.r,b=>{
          if(!b.lead&&!(b.slowBorn===b.born&&b.slowT>0&&b.slow<.31)){
            b.slow=.31;b.slowBorn=b.born;b.slowT=.55;
          }
          world.strike(b,3,p.x,p.z,0);
        });
      }
      if(p.id==='roast'&&time>=p.next){
        p.next+=.36;area(p,p.r,b=>world.strike(b,3,p.x,p.z,0));
      }
    }
    if(nextFusion>time||run.hold||run.doors.speaking)return;
    let recipe,index;
    for(let i=0;i<fusions.length;i++){
      index=(pair+i)%fusions.length;
      const f=fusions[index];
      if(hero[f[0]]&&hero[f[1]]){recipe=f;break;}
    }
    if(!recipe)return;
    let target,d=5.4;
    for(const b of bills)if(world.usable(b)&&distance(b)<d&&clear(hero,b)){target=b;d=distance(b);}
    if(!target)return;
    const [,,id,name]=recipe;
    pair=(index+1)%fusions.length;nextFusion=time+(room.afterdark?2.6:room.rush||room.executiveTest?3.06:demo?3.65:hero.level>=70?4.5:7.5);
    const discovered=discover(id);
    note(name);ping(id,hero);
    if(index>=3)riff={id,end:time+.68};
    if(room.legendary&&fusions.filter(([a,b])=>hero[a]&&hero[b]).length>=3){
      const bit=1<<index;
      if(time>=untilPair||(chain&bit))chain=0;
      chain|=bit;untilPair=time+10;
      if(!complete())note(name+' · '+momentum()+'/3');
    }
    if(id==='thunderbrew'){
      const seen=new Set();
      let from=hero;
      for(let i=0;i<6&&target;i++){
        const b=target;
        seen.add(b);world.arc(from.x,1,from.z,b.x,.85,b.z,.34);
        conduct(from.x,from.z,b.x,b.z);wave(id,b,.81,.43);
        world.strike(b,7,from.x,from.z,2);
        from=b;d=3.5;target=null;
        area(from,d,t=>{if(!seen.has(t)&&distance(t,from)<d){target=t;d=distance(t,from);}});
      }
      pulse(hero,2,'blue');
    }else if(id==='blackIce'){
      const r=Math.max(3.45,d+.15);
      area(hero,r,b=>{
        if(b.holdBorn!==b.born||!(b.hold>1.45))b.hold=1.45;
        b.holdBorn=b.born;b.holdKind='frost';
        world.strike(b,4,hero.x,hero.z,0);
      });
      wave(id,hero,r,.83);pulse(hero,r,'teal');
    }else if(id==='liquidation'){
      const p=flood(target.x,target.z,2.85,4.1);
      room.cinema?.rhythm.strike(p.x,p.z,2);
      charge(p);wave(id,p,p.r,.75);
      world.arc(hero.x,.94,hero.z,p.x,.14,p.z,.32);
      area(p,p.r,b=>world.strike(b,5,p.x,p.z,.32));
    }else if(id==='dirty'){
      const r=Math.max(3.4,d+.15);
      wave(id,hero,r,.92);
      room.cinema?.rhythm.strike(hero.x,hero.z,2);
      area(hero,r,b=>{
        const dx=b.x-hero.x,dz=b.z-hero.z;
        world.strike(b,8,hero.x-dz,hero.z+dx,4);
        if(b.hp>0)room.combos?.sweep?.(b,dx+dz,dz-dx);
      });
      room.furniture?.contact('chair',hero.x,hero.z,r);
    }else if(id==='brain'){
      wave(id,target,2.65,1.14);waves.at(-1).next=time+.68;
      area(target,2.65,b=>{
        if(!b.lead&&!(b.holdBorn===b.born&&b.hold>.78)){
          b.hold=.78;b.holdBorn=b.born;b.holdKind='frost';
        }
      });
    }else if(id==='toxic'){
      wave(id,target,2.72,3.16);
      flood(target.x,target.z,2.72,3.16,true);
    }else{
      wave(id,target,2.52,1.83);pulse(target,2.52,'orange');
      area(target,2.52,b=>world.strike(b,3,target.x,target.z,.56));
      room.combos.heat(target.x,target.z,2.52);
    }
    if(complete()){
      chain=0;encore=time+(room.afterdark?2.25:2.8);
      note(name+' · Hostile Takeover 3/3',2.25);
      room.cinema?.rhythm.strike(hero.x,hero.z,3);
      wave('takeover',hero,4.4,1.21);pulse(hero,4.4,'orange');
      area(hero,4.4,b=>world.strike(b,14,hero.x,hero.z,3.6));
      // Use normal contact gates so desks still need multiple volleys.
      room.furniture?.contact('chair',hero.x,hero.z,4.4);
      room.combos.paper?.(hero.x,hero.z);
      ping('ceremony',hero,.76);
    }
    if(discovered&&time>=encore)note('Discovered · '+name,1.95);
  }

  function destination(n){
    for(let i=0;i<48;i++){
      const a=2.34+n*1.41+i*2.4,r=(demo?3.1:7.2)*(1-Math.floor(i/12)*.18);
      const p={x:hero.x+r*Math.cos(a),z:hero.z+r*Math.sin(a)};
      if(crowd.reachable(p,.54)&&clear(hero,p)&&stations.every(t=>distance(t,p)>1.8)&&!room.specials?.traps.some(t=>distance(t,p)<2.2))return p;
    }
  }
  function jobsTick(dt){
    if(blocked())return;
    if(!mission){
      if(room.living?.active||room.paths?.delivery||time<nextJob||room.director?.calm||run.swarmActive||room.incidents.event||room.incidents.leader)return;
      const p=destination(job);
      if(!p){nextJob=time+2;return;}
      const slot=job++%4,id=room.paths?.order('jobs',slot)??slot;
      mission={...p,id,stage:0,left:(demo?10:21)+(id===3?6:0),progress:0,adds:0,r:id===3?2.14:.98};
      ping('signal',hero);
    }
    const m=mission,inside=distance(m)<m.r&&clear(hero,m);
    m.left-=dt;
    if(m.left<=0){mission=null;nextJob=time+(demo?3:47);return;}
    if(m.id===1){
      m.progress=inside&&!hero.walking?m.progress+dt:0;
      if(m.progress<2)return;
    }else if(m.id===3){
      if(!inside)return;
      if(m.progress>=m.adds*2&&m.adds<4){
        arrive(1.6*m.adds,3.6);arrive(1.6*m.adds+Math.PI,3.8);m.adds++;
      }
      m.progress+=dt;
      if(m.progress<8)return;
    }else if(!inside)return;
    else if(m.id===2&&!m.stage){
      const exit=destination(job+1);
      if(exit){Object.assign(m,exit,{stage:1});ping('signal',hero);}
      return;
    }
    mission=null;nextJob=time+(demo?3.3:47);
    const before=run.ledger.total;
    run.ledger.collect(prizes[m.id],run.age);
    const amount=run.ledger.total-before;
    loot.spawn(['pack','pto','pizza','pto'][m.id],m.x,m.z);
    note(jobs[m.id]+'  +'+amount+' coins',2.35);ping('ceremony',hero);pulse(hero,2,'teal');
  }
  function tick(dt){
    time+=dt;pending=null;
    room.fallout?.tick(dt);machines(dt);room.specials?.tick(dt);enemies();fusion();pedals(dt);jobsTick(dt);
  }
  function draw(visible,gamepad){
    if(!visible||!time){art?.hide();return;}
    art??=officeChaosArt({room,hero,bills,prefs,stations,pools,blasts,waves,jobs,quote:id=>run.ledger.quote(prizes[id],run.age)});
    const e=room.finale?.escape;
    const p=e?(e.route&&!e.done?{label:e.auto?'Steer manually':'Follow signs'}:null):nearby();
    art.draw(time,blocked()?null:mission,p,p?.label,room.living?.message||(time<until?toast:room.combos?.chainName||''),gamepad);
  }
  return {connect(w){world=w;room.specials?.connect(w);room.fallout?.connect(w);},reset,save,tick,draw,use,tripBoss,recipes,pairing,steer,paid,mitigate,conduct,flood,spill,wind,
    takeRiff(){const id=riff&&time<riff.end?riff.id:null;riff=null;return id;},
    overlay(...args){art?.overlay(...args);},get damage(){return pending;},
    travel(){
      pools.length=blasts.length=waves.length=0;
      room.specials?.travel?.();riff=null;
      contacts.clear();hero.pedalLift=0;hero.stand=0;hero.press=null;hop=-1;
      for(const p of [...stations,...(room.specials?.traps||[])]){p.pressed=-10;p.landed=true;}
      pending=null;until=0;room.incidents?.disband();room.combos?.travel();room.fallout.travel();
    },
    get cooldown(){return demo?10:23;},get pools(){return pools;},get stations(){return stations;},get clock(){return time;},
    clearPath(x,z,b){return !world||world.visible(x,z,b.x,b.z);},
    wet(p){return pools.some(q=>time<q.end&&distance(p,q)<q.r&&clear(p,q));},
    get mission(){return mission;},get momentum(){return momentum();},get intense(){return momentum()>=2||!!mission&&!blocked();},
    get busy(){return demo||!!mission;}};
}
