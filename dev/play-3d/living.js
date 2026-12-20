// Register potential walls before the campus builds its collision buckets.
// Only the selected partitions block motion. Broken ones stay down until retry.
const OFFICE_HEADS=[
  {id:'it',district:'server',dept:'IT',name:'The Firewall',perk:'Overclock',bonus:'+15% weapon damage',x:4.4,z:-23.7,ink:0x70e7ff,tip:'Step out of the circuit.'},
  {id:'hr',district:'conference',dept:'HR',name:'The Mediator',perk:'Benefits',bonus:'+3 max HP and heal 3',x:40,z:19,ink:0xff91b2,tip:'Leave the marked circle.'},
  {id:'accounts',district:'bullpen',dept:'Accounting',name:'The Controller',perk:'Compound interest',bonus:'+25% XP from gems',x:34,z:-5,ink:0x70f5bf,tip:'Dodge the three stamps.'},
  {id:'exec',district:'executive',dept:'Executive',name:'The Chair',perk:'Fast track',bonus:'+15% movement speed',x:36,z:-19,ink:0xffbd53,tip:'Dodge the diagonal cross.'}
];
const FILE_ROOMS=[{x:48,z:-4},{x:4,z:17},{x:40,z:-25}];
function planLivingOffice(plan){
  const panels=[];
  // Minimum 1.85 m clearance at these sites. No age doors or tasks move.
  for(const [x,z] of [[1,-2],[-4,2],[7,-2],[30,-2],[27,3],[33,-2],[7,-22],[0,-20],[38,17],[49,18],[39,-20],[37,-21]]){
    const w=panels.length%2?2.18:.22,d=w===.22?2.18:.22;
    panels.push({x,z,w,d,tag:'wall',open:true,panel:true});
  }
  // A hidden records room occupies one of three surveyed clearings.
  for(const [site,{x,z}] of FILE_ROOMS.entries())for(const side of [-1,1]){
    panels.push({site,x:x+side*1.09,z,w:.22,d:2.18,tag:'wall',open:true,panel:true});
    panels.push({site,x,z:z+side*1.09,w:2.18,d:.22,tag:'wall',open:true,panel:true});
  }
  plan.solids.push(...panels);
  plan.panels=panels;
}
function createLivingOffice({room,hero,bills,run,crowd,spawnBill,prefs,power,bosses,demo,wing}){
  const panels=room.plan.panels,racks=room.plan.solids.filter(p=>p.rack);
  const props=panels.concat(racks),bursts=[],lights=[],hazards=[];
  let world,state,fight,notice='',until=0,damage=null,restore,clock=0;
  let transfer=null,failed=false;
  const dist=(a,b=hero)=>Math.hypot(a.x-b.x,a.z-b.z);
  const near=(p,b,r)=>Math.abs(p.x-b.x)<p.w/2+r&&Math.abs(p.z-b.z)<p.d/2+r;
  const clear=(p,b)=>world.visible(p.x,p.z,b.x,b.z);
  const busy=()=>bosses.active||room.director?.alert||run.hold||run.doors.speaking;
  function refresh(p){
    if(p.rack)for(const mesh of p.viewsRack)mesh.scale.y=p.open?.075:1;
    crowd.refreshArea(p.x-p.w/2,p.z-p.d/2,p.x+p.w/2,p.z+p.d/2);
  }
  function reset(data){
    clock=until=0;failed=false;transfer=fight=damage=null;notice='';
    lights.length=hazards.length=bursts.length=0;
    state=null;pending=offer=null;
    restore=data&&Array.isArray(data.mask)&&data.mask.length===panels.length&&
      FILE_ROOMS[data.site]&&Array.isArray(data.done)&&Array.isArray(data.wins)&&
      (!data.resume||OFFICE_HEADS[data.resume.index])?data:null;
    for(const p of props){
      p.ready=0;p.hp=p.rack?4:3;p.drop=0;
      if(p.open!==!!p.panel){p.open=!!p.panel;refresh(p);}
    }
  }
  function begin(){
    const site=Math.floor(Math.random()*FILE_ROOMS.length);
    const mask=[];
    for(let i=0;i<panels.length;i+=2){
      const left=Math.random()<.5;
      mask.push(left,!left);
    }
    for(const [i,p] of panels.entries())if(p.site!=null)mask[i]=p.site===site;
    state=restore||{mask,site,opened:false,done:[],wins:[],vault:Math.floor(Math.random()*3),found:false};
    restore=null;
    for(const [i,p] of props.entries()){
      const hp=state.health?.[i];
      if(Number.isFinite(hp))p.hp=hp;
      p.open=p.hp<=0||!!p.panel&&(!state.mask[i]||near(p,hero,.46));
      refresh(p);
    }
    // Wind-ups never cross a checkpoint. Retry the interrupted fight at
    // its saved health with the same clock and no second acceptance.
    pending=state.resume||null;
    delete state.resume;
    offer=demo?wing:null;
  }
  let pending=null,offer=null;
  function save(){
    if(!state)return;
    const resume=fight?{index:fight.index,risk:fight.risk,hp:fight.b.hp,max:fight.max,left:fight.left,sprayed:!!fight.sprayed}:pending;
    return {...state,health:props.map(p=>p.hp),resume};
  }
  function note(text,n=2.1){notice=text;until=clock+n;}
  function spot(){
    if(room.rush||!state||fight||pending||busy()||room.incidents.leader||room.chaos.mission||run.swarmActive)return -1;
    const zone=room.plan.floorRects.find(f=>hero.x>=f.x0&&hero.x<=f.x1&&hero.z>=f.z0&&hero.z<=f.z1)?.district;
    return OFFICE_HEADS.findIndex((h,i)=>h.district===zone&&!state.done.includes(i));
  }
  function request(){
    const i=spot();
    if(i>=0)offer=i;
  }
  function start(risk){
    const index=offer;
    if(index==null||!state||fight||(room.rush&&risk<0))return false;
    offer=null;
    if(risk<0)return true;
    pending={index,risk:!!risk};
    summon();
    return true;
  }
  // Stay on the route map around obstacles. Each head has a preferred
  // firing distance and a distinct movement pattern between marked shots.
  const step={dx:0,dz:0,speed:0};
  function steer(b){
    if(!fight||fight.b!==b)return;
    const d=dist(b);
    if(d>3.15||!clear(b,hero))return;
    const x=(hero.x-b.x)/(d||1),z=(hero.z-b.z)/(d||1);
    const {index,round}=fight;
    const range=[2.15,2.45,1.95,1.91][index],sign=round%2?1:-1;
    const drift=[0,.68,sign*.92,sign*(fight.second?.95:.63)][index];
    const approach=Math.min(1,Math.max(-1,(d-range)*1.6));
    step.dx=x*approach-z*drift;step.dz=z*approach+x*drift;
    step.speed=hazards.some(h=>!h.fired)?0:[90,104,98,135][index];
    return step;
  }
  function summon(){
    const {index,risk,hp,max,left,sprayed}=pending;
    for(let i=0;i<36;i++){
      const a=i*2.4-.93,r=i<16?2.9:2.22;
      const p={x:hero.x+Math.cos(a)*r,z:hero.z+Math.sin(a)*r};
      if(!crowd.reachable(p,.52)||!clear(hero,p))continue;
      const b=spawnBill(true,'bill',p.x,p.z,0);
      if(!b)return;
      const evolved=room.legendary?.owned().length||0;
      const health=max??Math.round((room.rush?[245,325,410,535][index]:room.executiveTest?548:room.specials&&demo?492:demo?365:12+hero.level*3+b.hp*2+evolved*35)*(risk?1.35:1));
      Object.assign(b,{lead:'department',size:1.85,radius:.36,guard:.72,hp:hp??health,attackDamage:1});
      fight={index,sprayed,def:OFFICE_HEADS[index],b,max:health,risk,left:left??(risk?30:55),next:clock+.65,round:0,at:clock};
      pending=null;
      room.extras.trip(.8);world.sound('lockdown',b.x,b.z,.86);
      note(fight.def.tip,1.7);
      return;
    }
  }
  function debris(p,type,delay=0){
    if(bursts.length>=12)bursts.shift();
    bursts.push({x:p.x,z:p.z,type,at:clock+delay});
  }
  function drop(p,chain=true){
    if(p.open)return;
    p.open=true;p.hp=0;p.drop=0;refresh(p);
    debris(p,p.rack?'rack':'panel');
    world.sound(p.rack?'shatter':'topple',p.x,p.z);
    if(!prefs.motion)power.pulse(p.x,p.z,2,.34,p.rack?'blue':'orange',.75);
    if(p.rack){
      room.personality?.scare(p,4);
      for(const b of bills)if(world.usable(b)&&dist(b,p)<2.6&&clear(p,b))world.strike(b,5,p.x,p.z,2);
      if(chain)for(const q of racks)if(!q.open&&dist(q,p)<2.55)q.drop=clock+.24;
    }
  }
  function hit(p,n){
    if(p.open||p.ready>clock)return;
    p.ready=clock+.32;p.hp-=n;
    if(p.hp<=0)drop(p);else world.sound('clack',p.x,p.z,.58);
  }
  function contact(x,z,r,fromX,fromZ){
    for(const p of props){
      if(p.open||dist(p)>8||!floorIntersection(p,x,z,fromX,fromZ,r))continue;
      const d=dist(p)||1,k=Math.min(1,(p.panel?1.15:.5)/d);
      if(world.visible(hero.x,hero.z,p.x+(hero.x-p.x)*k,p.z+(hero.z-p.z)*k))hit(p,1);
    }
  }
  function collapse(p,index){
    const close=props.filter(q=>!q.open&&dist(q,p)<6).sort((a,b)=>dist(a,p)-dist(b,p));
    for(const [i,q] of close.slice(0,3).entries())q.drop=clock+.12+i*.27;
    for(let i=0;i<4;i++){
      const a=i*1.57+index*.7;
      lights.push({x:p.x+Math.cos(a)*1.7,z:p.z+Math.sin(a)*1.7,at:clock+i*.18,hit:false});
    }
    debris(p,['rack','forms','coins','severance'][index]);
    room.extras.trip(1.35);
    world.sound(['outage','ceremony','cash','shatter'][index],p.x,p.z);
  }
  function resolve(won){
    const {b,index,def,risk}=fight;
    fight=null;hazards.length=0;damage=null;
    state.done.push(index);
    if(!won){
      if(room.rush){failed=true;room.personality.expired(def);}
      b.lead=null;b.size=1;b.radius=OFFICE.body.billRadius;b.guard=0;b.attackDamage=undefined;
      b.hp=Math.min(b.hp,OFFICE.bill.hp);b.born=run.seconds;
      note('Contract expired · Bonus lost');return;
    }
    collapse(b,index);
    if(risk||room.rush){
      state.wins.push(index);
      if(index===1){hero.maxHp+=3;hero.hp+=3;}
    }
    const before=run.ledger.total;
    run.ledger.collect(risk?20:10,run.age);
    if(room.rush&&index<3)transfer={next:index+1,risk,at:clock+2.15};
    room.personality?.win(def,run.ledger.total-before,risk||room.rush);
    note('+'+(run.ledger.total-before)+' coins · '+(risk||room.rush?def.perk:def.name+' down'),3.6);
    if(index===0||index===3)for(const g of room.gates)if(g.toDistrict==='closet')room.openGate(g.id);
    const gate=room.gates.find(g=>g.breach&&!g.open&&g.id.includes(['executive','conference','wellness','executive'][index]));
    if(gate)room.damageBreach(gate,gate.hp);
  }
  function attack(){
    const f=fight,{b,index,risk}=f;
    const fast=b.hp<=f.max*.5,delay=(fast?.96:1.26)-(risk?.13:0);
    const a=Math.atan2(hero.z-b.z,hero.x-b.x);
    function mark(x,z,w,d,angle=0,round=false){
      hazards.push({x,z,w,d,angle,round,at:clock+delay,start:clock,fired:false});
    }
    if(index===0||index===3){
      const rail=theta=>{
        let r=0;
        while(r<6&&room.free(b.x+Math.cos(theta)*(r+.2),b.z+Math.sin(theta)*(r+.2),.05))r+=.2;
        if(r>.1)mark(b.x+Math.cos(theta)*r/2,b.z+Math.sin(theta)*r/2,r,.93,theta);
      };
      if(index===0){rail(a);if(fast){rail(a+.62);rail(a-.62);}}
      else for(let i=0;i<4;i++)rail(a+i*Math.PI/2);
    }else if(index===1){
      mark(hero.x,hero.z,fast?1.92:1.55,0,0,true);
    }else{
      for(const j of [-1,0,1])mark(hero.x-j*Math.sin(a)*1.94,hero.z+j*Math.cos(a)*1.94,fast?1.04:.85,0,0,true);
    }
    f.next=clock+delay+(fast?1.24:1.9);f.round++;
    world.sound('signal',b.x,b.z,.72);
  }
  function combat(dt){
    const f=fight;
    if(!f)return;
    if(!f.second&&f.b.hp<=f.max*.5){
      if(f.index===3){
        debris(f.b,'severance');world.sound('cash',f.b.x,f.b.z,.57);
      }
      f.second=true;world.sound('rush',f.b.x,f.b.z,.65);
      if(!prefs.motion)power.pulse(f.b.x,f.b.z,1.5,.32,'orange',.7);
    }
    if(busy()){
      hazards.length=0;f.next=clock+1.2;return;
    }
    f.left-=dt;
    if(f.left<=0||dist(f.b)>14)return resolve(false);
    if(clock>=f.next)attack();
    for(const h of hazards){
      if(h.at>clock||h.fired)continue;
      h.fired=true;
      const x=hero.x-h.x,z=hero.z-h.z,c=Math.cos(h.angle),s=Math.sin(h.angle);
      const inside=h.round?Math.hypot(x,z)<h.w:Math.abs(x*c+z*s)<h.w/2&&Math.abs(z*c-x*s)<h.d/2;
      if(inside&&clear(f.b,hero))damage={kind:'bill',attackDamage:f.risk?2:1,reason:f.def.name};
      if(f.index!==3||h===hazards[0])
        world.sound(['voltage','stamp','cash','stamp'][f.index],h.x,h.z);
      if(!prefs.motion&&h.round)power.pulse(h.x,h.z,h.w,.21,'orange',.78);
    }
    while(hazards.length&&hazards[0].at<clock-.24)hazards.shift();
  }
  function tick(dt){
    if(!state)return;
    clock+=dt;damage=null;
    if(pending&&!busy())summon();
    if(fight&&bosses.active){
      const {b,index,risk,max,left}=fight;
      pending={index,risk,hp:b.hp,max,left,sprayed:!!fight.sprayed};fight=null;hazards.length=0;
      b.lead=null;b.guard=0;b.size=1;b.radius=OFFICE.body.billRadius;b.attackDamage=undefined;b.hp=1;
    }
    combat(dt);
    for(const p of props){
      if(p.open)continue;
      if(p.drop&&clock>=p.drop)drop(p);
      else if(hero.pushing&&near(p,hero,.46)&&(p.x-hero.x)*hero.pushX+(p.z-hero.z)*hero.pushZ>.1)hit(p,1);
    }
    for(const q of lights)if(!q.hit&&clock>q.at+.48){
      q.hit=true;debris(q,'light');world.sound('pane',q.x,q.z,.62);
      for(const b of bills)if(world.usable(b)&&dist(b,q)<1.5&&clear(q,b))world.strike(b,5,q.x,q.z,2);
    }
    while(lights.length&&clock-lights[0].at>1.05)lights.shift();
    while(bursts.length&&clock-bursts[0].at>1.25)bursts.shift();
    const safe=FILE_ROOMS[state.site];
    if(!state.opened&&dist(safe)<.73){
      state.opened=true;
      hero.rerolls=(hero.rerolls||0)+1;
      world.sound('cash',hero.x,hero.z);note('Hidden records · +1 reroll',3);
    }
    if(!state.found&&dist({x:21.6,z:-18.8})<1.18){
      state.found=true;const id=state.vault;
      if(id===0)run.ledger.collect(12,run.age);
      if(id===1)hero.hp=hero.maxHp;
      if(id===2)hero.rerolls=(hero.rerolls||0)+2;
      note('Secret stash · '+['Bonus coins','Full health','+2 rerolls'][id],3);
      world.sound('promotion',hero.x,hero.z);
    }
  }
  return {connect(w){world=w;},reset,begin,save,tick,contact,request,start,spot,steer,
    reward(b){if(fight?.b===b)resolve(true);},collapse,
    get pending(){return offer==null?null:OFFICE_HEADS[offer];},
    advance(){
      if(!transfer||clock<transfer.at)return;
      pending={index:transfer.next,risk:transfer.risk};transfer=null;summon();
    },
    get transfer(){return transfer;},get failed(){return failed;},
    get cleared(){return state?.wins.length||0;},
    get active(){return !!fight||!!transfer;},get fight(){return fight;},get damage(){return damage;},
    get speed(){return state?.wins.includes(3)?1.15:1;},get xp(){return state?.wins.includes(2)?1.25:1;},
    get damageMult(){return (state?.wins.includes(0)?1.15:1)*(room.rush&&state?.wins.includes(2)?1.12:1);},
    get clock(){return clock;},get message(){return until>clock?notice:'';},
    get records(){return state&&!state.opened?FILE_ROOMS[state.site]:null;},
    get vault(){return state&&!state.found&&room.gates.some(g=>g.toDistrict==='closet'&&g.open);},
    get report(){return state?.wins.map(i=>OFFICE_HEADS[i].perk).join(' · ');},
    props,panels,bursts,lights,hazards,demo};
}
