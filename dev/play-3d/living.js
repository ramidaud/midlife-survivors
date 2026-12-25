// Register potential walls before the campus builds its collision buckets.
// Only the selected partitions block motion. Broken ones stay down until retry.
const OFFICE_HEADS=[
  {id:'it',district:'server',dept:'IT',name:'The Firewall',perk:'Overclock',bonus:'+15% weapon damage',x:4.4,z:-23.7,ink:0x70e7ff,tip:'Step out of the circuit.'},
  {id:'hr',district:'conference',dept:'HR',name:'The Mediator',perk:'Benefits',bonus:'+3 max HP and heal 3',x:40,z:19,ink:0xff91b2,tip:'Leave the marked circle.'},
  {id:'accounts',district:'bullpen',dept:'Accounting',name:'The Controller',perk:'Compound interest',bonus:'+25% XP from gems',x:34,z:-5,ink:0x70f5bf,tip:'Dodge the three stamps.'},
  {id:'exec',district:'executive',dept:'Executive',name:'The Chair',perk:'Fast track',bonus:'+15% movement speed',x:36,z:-19,ink:0xffbd53,tip:'Dodge the diagonal cross.'}
];
const FILE_ROOMS=[{x:48,z:-4},{x:4,z:17},{x:40,z:-25}];
const OFFICE_PHASES=[
  ['Split circuit','Cross the gap after the first beam.','voltage'],
  ['Open enrollment','Step into the eye of the ring.','ceremony'],
  ['Rolling audit','Step sideways off the stamp line.','cash'],
  ['Hostile merger','Dodge the cross, then switch lanes.','lockdown']
];
function planLivingOffice(plan,rush=false){
  const panels=[];
  // Minimum 1.85 m clearance at these sites. No age doors or tasks move.
  // Cubicle dividers stand in the seams between neighboring desks (Dec 25 playtest: they looked
  // randomly placed). Glass panes (every fourth index, from 2) keep their old doorways. Each pair
  // still turns exactly one panel on per run, so the order and the saved masks do not change.
  for(const [x,z] of [[21.65,-8],[41.25,-8],[7,-2],[23.95,.4],[21.6,3.2],[43.55,-8],[7,-22],[40.05,.4],[21.6,-5.2],[41.2,-5.2],[39,-20],[23.95,-8]]){
    const w=panels.length%2?2.18:.22,d=w===.22?2.18:.22;
    // Preserve saved mask indices and the surveyed collision footprints.
    const glass=panels.length%4===2;
    panels.push({x,z,w,d,glass,cubicle:!glass,tag:'wall',open:true,panel:true});
  }
  // A hidden records room occupies one of three surveyed clearings.
  for(const [site,{x,z}] of FILE_ROOMS.entries())for(const side of [-1,1]){
    panels.push({site,x:x+side*1.09,z,w:.22,d:2.18,tag:'wall',open:true,panel:true});
    panels.push({site,x,z:z+side*1.09,w:2.18,d:.22,tag:'wall',open:true,panel:true});
  }
  // Two joined breakaway dividers in the rehearsal. They use real
  // collision and routing, and never change a normal checkpoint's mask.
  if(rush)for(const [bay,[x,z,side]] of [[4.4,-23.7,-1],[40,19,1],[34,-5,-1],[49.65,-22.35,-1]].entries()){
    panels.push({x:x+side*2.52,z:z+.94,w:.2,d:2.16,glass:true,bay,tag:'wall',open:true,panel:true},
      {x:x+side*1.33,z:z+1.93,w:2.18,d:.18,bay,cubicle:true,tag:'wall',open:true,panel:true});
  }
  plan.solids.push(...panels);
  plan.panels=panels;
}
function createLivingOffice({room,hero,bills,run,crowd,spawnBill,prefs,power,bosses,demo,wing}){
  const panels=room.plan.panels,racks=room.plan.solids.filter(p=>p.rack);
  const props=panels.concat(racks),bursts=[],lights=[],hazards=[];
  let opening;
  function exposed(b){
    return opening&&opening.actor===b&&opening.born===b.born&&clock<opening.until&&
      !b.dying&&!b.unbeatable&&(!opening.head||(fight===opening.head&&!fight.last))?opening.until-clock:0;
  }
  function expose(actor,move){
    if(move.exposed||move.last||actor.unbeatable)return;
    move.exposed=true;
    if(move.call)move.call.answer=clock;
    opening={actor,born:actor.born,head:actor===fight?.b?fight:null,until:clock+1.35};
    if(!opening.head&&!room.finale?.escape)note('Guard down · +25%',1.35);
  }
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
    opening=null;room.finale?.reset();clock=until=0;failed=false;transfer=fight=damage=null;notice='';
    lights.length=hazards.length=bursts.length=0;
    state=null;pending=offer=departure=null;
    restore=data&&Array.isArray(data.mask)&&data.mask.length===panels.length&&
      FILE_ROOMS[data.site]&&Array.isArray(data.done)&&Array.isArray(data.wins)&&
      (!data.resume||OFFICE_HEADS[data.resume.index])?data:null;
    for(const p of props){
      p.crack=0;p.chilled=0;p.tilt=0;p.impulse=null;
      p.ready=0;p.hp=p.rack?4:p.bay!=null?(p.glass?7:9):3;p.drop=0;
      if(p.open!==!!p.panel){p.open=!!p.panel;refresh(p);}
    }
  }
  function begin(){
    const random=room.rival?.random||Math.random;
    const site=Math.floor(random()*FILE_ROOMS.length);
    const mask=[];
    for(let i=0;i<panels.length;i+=2){
      const left=random()<.5;
      mask.push(left,!left);
    }
    for(const [i,p] of panels.entries())if(p.site!=null)mask[i]=p.site===site;
    for(const [i,p] of panels.entries())if(p.bay!=null)mask[i]=true;
    state=restore||{mask,site,opened:false,done:[],wins:[],vault:Math.floor(random()*3),found:false};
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
  let pending=null,offer=null,departure=null;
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
    if(room.rival)room.rival.ready=true;
    pending={index,risk:!!risk};
    summon();
    return true;
  }
  // Stay on the route map around obstacles. Each head has a preferred
  // firing distance and a distinct movement pattern between marked shots.
  const step={dx:0,dz:0,speed:0};
  function steer(b){
    if(!fight||fight.b!==b)return;
    const f=fight;
    if(f.last||hazards.some(h=>!h.fired)){
      step.dx=step.dz=step.speed=0;return step;
    }
    const d=dist(b);
    if(d>3.65||!clear(b,hero))return;
    const x=(hero.x-b.x)/(d||1),z=(hero.z-b.z)/(d||1);
    const {index,round}=f;
    const range=[2.15,2.45,1.95,1.91][index];
    // Probe once per decision, never per crowd member. Choose the
    // open shoulder when a straight sidestep would run into a cubicle.
    if(clock>=f.decide){
      const across=x*f.vz-z*f.vx;
      const sign=Math.abs(across)>.68?Math.sign(across):round%2?1:-1;
      let side=index===1?-sign:sign;
      const free=s=>room.free(b.x-z*s*.57,b.z+x*s*.57,b.radius);
      if(!free(side))side=free(-side)?-side:0;
      f.side=side;f.decide=clock+.42;
    }
    const rush=x*f.vx+z*f.vz;
    const drift=f.side*[.36,.72,.94,f.second?.96:.62][index];
    const approach=Math.min(1,Math.max(-1,(d-range)*1.52+Math.max(-.5,Math.min(.5,rush*.22))));
    step.dx=x*approach-z*drift;step.dz=z*approach+x*drift;
    step.speed=[90,104,98,135][index];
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
      const health=max??Math.round((room.rush?[325,420,540,675][index]:room.executiveTest?548:room.specials&&demo?492:demo?365:(12+hero.level*3+b.hp*2+evolved*35)*2)*(risk?1.35:1));
      Object.assign(b,{lead:'department',size:1.85,radius:.36,guard:.72,hp:hp??health,attackDamage:1});
      fight={index,sprayed,phase:OFFICE_PHASES[index],def:OFFICE_HEADS[index],b,max:health,risk,left:left??(risk?45:80),next:clock+.65,round:0,at:clock,
        hx:hero.x,hz:hero.z,vx:0,vz:0,decide:clock,side:0};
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
  function drop(p,chain=true,kind){
    if(p.open)return;
    p.open=true;p.hp=0;p.drop=0;refresh(p);room.personality?.wreck?.(kind);
    room.cinema?.rhythm.strike(p.x,p.z,2);
    debris(p,p.rack?'rack':p.glass?'glass':'panel');
    const effect=bursts[bursts.length-1];
    effect.wide=p.w>p.d;
    effect.cubicle=p.cubicle;effect.sign=p.tilt||1;
    effect.impulse=p.impulse;
    if(p.cubicle||p.glass)room.incidents?.reactToGap?.(p);
    if(p.bay!=null){
      const mate=panels.find(q=>q.bay===p.bay&&!q.open);
      if(mate){
        mate.drop=clock+.38;
        mate.impulse=floorImpulse(room,mate,hero,p.impulse?.kind,0,0,p.x,p.z);
        mate.tilt=(mate.w>mate.d?mate.impulse.dz:mate.impulse.dx)>=0?1:-1;
      }
      else{
        state.routes=(state.routes||0)+1;
        world.sound('release',p.x,p.z,.6);
      }
    }
    if(p.panel)room.combos?.paper?.(p.x,p.z);
    world.sound(p.rack?'shatter':p.glass?'laminate':p.cubicle?'hinge':'topple',p.x,p.z);
    if(!prefs.motion)power.pulse(p.x,p.z,2,.34,p.rack?'blue':'orange',.75);
    if(p.rack){
      room.personality?.scare(p,4);
      for(const b of bills)if(world.usable(b)&&dist(b,p)<2.6&&clear(p,b))world.strike(b,5,p.x,p.z,2);
      if(chain)for(const q of racks)if(!q.open&&dist(q,p)<2.55)q.drop=clock+.24;
    }
  }
  function hit(p,n,kind,vx,vz,x,z){
    if(p.open||p.ready>clock)return;
    if(p.glass||p.cubicle){
      p.impulse=floorImpulse(room,p,hero,kind,vx,vz,x,z);
      const axis=p.w>p.d?p.impulse.dz:p.impulse.dx;
      p.tilt=(axis|| (p.w>p.d?p.z-hero.z:p.x-hero.x))>=0?1:-1;
      p.crack=clock+.23;
      if(kind==='thermo')p.chilled=clock+2.8;
      else if(p.chilled>clock){
        n+=2;p.chilled=0;world.sound('ice',p.x,p.z,.55);
      }
      if(kind==='chair'&&p.cubicle||kind==='replyAll'&&p.glass)n++;
    }
    p.ready=clock+.32;p.hp-=n;
    if(p.hp<=0)drop(p,true,kind);
    else world.sound(p.glass&&p.hp<=3?'pane':'clack',p.x,p.z,.58);
  }
  // A body can only dent the single partition it physically met.
  // Share the weapon cooldown and never punch through to a second wall.
  function slam(x,z,r,kind,dx,dz){
    if(!state)return;
    for(const p of panels)if(!p.open&&Math.abs(x-p.x)<=p.w/2+r&&Math.abs(z-p.z)<=p.d/2+r){
      hit(p,1,kind,dx,dz,x,z);return;
    }
  }
  function contact(x,z,r,fromX,fromZ,kind,vx,vz){
    for(const p of props){
      if(p.open||dist(p)>8||!floorIntersection(p,x,z,fromX,fromZ,r))continue;
      const d=dist(p)||1,k=Math.min(1,(p.panel?1.15:.5)/d);
      if(world.visible(hero.x,hero.z,p.x+(hero.x-p.x)*k,p.z+(hero.z-p.z)*k))hit(p,1,kind,vx,vz,x,z);
    }
  }
  // Clamp the hit point to the near edge. A second wall can never
  // transmit the blast through the one being tested.
  function rupture(x,z,r){
    if(!state)return;
    for(const p of panels){
      if(p.open||p.drop)continue;
      const dx=x-p.x,dz=z-p.z;
      const a=p.x+Math.max(-p.w/2,Math.min(p.w/2,dx));
      const b=p.z+Math.max(-p.d/2,Math.min(p.d/2,dz));
      if(Math.hypot(a-x,b-z)>r||!world.visible(x,z,a+.03*(x-a),b+.03*(z-b)))continue;
      hit(p,2,undefined,0,0,x,z);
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
    room.rival?.finish(won,run);
    fight=null;hazards.length=0;damage=null;
    state.done.push(index);
    if(!won){
      if(room.rush||room.rival){failed=true;room.personality.expired(def);}
      b.lead=null;b.size=1;b.radius=OFFICE.body.billRadius;b.guard=0;b.attackDamage=undefined;
      b.hp=Math.min(b.hp,OFFICE.bill.hp);b.born=run.seconds;
      note('Contract expired · Bonus lost');return;
    }
    departure={index,at:clock,x:b.px,z:b.pz};
    room.cinema?.rhythm.strike(b.x,b.z,3,true);
    collapse(b,index);room.finale?.burst(b,index);room.fallout?.bow?.(b,index);
    if(risk||room.rush){
      state.wins.push(index);
      if(index===1){hero.maxHp+=3;hero.hp+=3;}
    }
    const before=run.ledger.total;
    run.ledger.collect(risk?20:10,run.age);
    if(room.rush&&index<3)transfer={next:index+1,risk,at:clock+2.15};
    room.personality?.win(def,run.ledger.total-before,risk||room.rush);
    if(room.rush&&index===3)room.finale?.evacuate();
    note('+'+(run.ledger.total-before)+' coins · '+(risk||room.rush?def.perk:def.name+' down'),3.6);
    if(index===0||index===3)for(const g of room.gates)if(g.toDistrict==='closet')room.openGate(g.id);
    const gate=room.gates.find(g=>g.breach&&!g.open&&g.id.includes(['executive','conference','wellness','executive'][index]));
    if(gate)room.damageBreach(gate,gate.hp);
  }
  // One hit list per attack, including when rails cross or a dash spans
  // several frames. Keep party escorts, other bosses and covered Bills safe.
  function marked(h,x,z,radius=0){
    const u=x-h.x,v=z-h.z;
    if(h.round){
      const r=u*u+v*v;
      return r<(h.w+radius)**2&&r>=Math.max(0,h.inner-radius)**2;
    }
    const across=Math.abs(u*h.c+v*h.s)-h.w/2,along=Math.abs(v*h.c-u*h.s)-h.d/2;
    return radius?Math.max(0,across)**2+Math.max(0,along)**2<radius*radius:across<0&&along<0;
  }
  function backfire(actor,h,move,kind){
    if(!world?.active?.())return;
    const seen=move.collateral??=new Set();
    let n=0;
    for(const b of bills){
      if(seen.size>=10)break;
      if(b===actor||b.lead||seen.has(b)||!world.usable(b)||!marked(h,b.x,b.z)||!clear(actor,b))continue;
      seen.add(b);n++;
      const dx=b.x-actor.x,dz=b.z-actor.z,d=Math.hypot(dx,dz)||1;
      room.reactions?.hit(b,dx/d,dz/d,kind);
      room.cinema?.impact(b,kind,dx/d,dz/d);
      world.strike(b,6,actor.x,actor.z,4.8);
    }
    if(n){
      expose(actor,move);
      room.combos?.collateral?.(h.x,h.z,n);
    }
    if(!move.tripped&&!move.last&&!actor.unbeatable){
      const label=room.chaos?.tripBoss?.(actor,h,marked);
      if(label){
        room.rival?.traps.add(label);
        move.tripped=label;
        expose(actor,move);
        room.combos?.collateral?.(h.x,h.z,2);
        note(label,1.17);
      }
    }
    if(n&&!move.replied){
      move.replied=true;
      world.sound('clack',h.x,h.z,.84);
      room.cinema?.rhythm.strike(h.x,h.z,1.15);
      if(!move.tripped&&fight?.b===actor&&!fight.last)note('Friendly fire',.76);
    }
    if(move.dented)return;
    for(const p of world.fixtures||[]){
      if(p.open||Math.abs(p.x-h.x)>6||Math.abs(p.z-h.z)>6)continue;
      const x=Math.max(p.x-p.w/2,Math.min(p.x+p.w/2,h.x));
      const z=Math.max(p.z-p.d/2,Math.min(p.z+p.d/2,h.z));
      if(!marked(h,x,z)||!world.visible(actor.x,actor.z,x,z))continue;
      if(room.furniture?.slam(p,kind,p.x-actor.x,p.z-actor.z,actor.x,actor.z)){
        move.dented=true;expose(actor,move);break;
      }
    }
  }
  function ram(b,a,x,z){
    const d=Math.hypot(b.x-x,b.z-z);
    backfire(b,{x:(x+b.x)/2,z:(z+b.z)/2,w:d+1.06,d:1.06,c:a.dx,s:a.dz},a,'chair');
  }
  function attack(last=false){
    const f=fight,{b,index,risk}=f;
    const fast=f.second,delay=last?1.32:(fast?1.06:1.26)-(risk?.13:0);
    // Lock the aim before showing the warning. A moving player can bait
    // a lead shot and reverse. Never lead an opener, last call or blind shot.
    const read=!last&&f.round>0&&Math.hypot(f.vx,f.vz)>.85&&clear(b,hero);
    const lead=read?Math.min(.22,.56/Math.hypot(f.vx,f.vz)):0;
    let x=hero.x+lead*f.vx,z=hero.z+lead*f.vz;
    if(lead&&(!room.free(x,z,.21)||!world.visible(b.x,b.z,x,z))){x=hero.x;z=hero.z;}
    f.aimX=x;f.aimZ=z;
    const a=Math.atan2(z-b.z,x-b.x);
    const alternate=!last&&f.round%2===1;
    f.collateral=null;f.exposed=f.dented=f.replied=f.tripped=false;
    f.call=last?null:{at:clock};
    function mark(x,z,w,d,angle=0,round=false,lag=0,inner=0){
      hazards.push({x,z,w,d,angle,c:Math.cos(angle),s:Math.sin(angle),round,inner,at:clock+delay+lag,start:clock+lag,fired:false});
    }
    if(index===0||index===3){
      const rail=(theta,lag=0)=>{
        let r=0;
        while(r<6&&room.free(b.x+Math.cos(theta)*(r+.2),b.z+Math.sin(theta)*(r+.2),.05))r+=.2;
        if(r>.1)mark(b.x+Math.cos(theta)*r/2,b.z+Math.sin(theta)*r/2,r,fast?.78:.93,theta,false,lag);
      };
      if(last){
        const count=index===0?5:8;
        for(let i=0;i<count;i++)rail(a+(index===0?(i-2)*.42:i*Math.PI/4));
      }else if(index===0){
        rail(a);
        if(fast){
          const spread=alternate?.61:.81;
          rail(a+spread,.47);rail(a-spread,.47);
        }
      }else{
        const cross=a+(alternate?Math.PI/4:0);
        for(let i=0;i<4;i++)rail(cross+i*Math.PI/2);
        if(fast)for(let i=0;i<4;i++)rail(cross+Math.PI/4+i*Math.PI/2,.82);
      }
    }else if(index===1){
      if(last){
        mark(hero.x,hero.z,1.25,0,0,true);
        mark(hero.x,hero.z,3.8,0,0,true,0,2.45);
      }else if(fast)mark(x,z,2.48,0,0,true,0,alternate?1.06:.88);
      else mark(x,z,1.55,0,0,true);
    }else if(last){
      mark(hero.x,hero.z,1.1,0,0,true);
      for(const i of [-1,1])for(const j of [-1,1])mark(hero.x+i*1.4,hero.z+j*1.4,1,0,0,true,.28);
    }else if(fast){
      const heading=!alternate?a:read?Math.atan2(f.vz,f.vx):a+Math.PI/2;
      for(let j=0;j<4;j++){
        const d=(j-1)*1.31;
        mark(x+d*Math.cos(heading),z+d*Math.sin(heading),1.03,0,0,true,j*.24);
      }
    }else{
      const line=a+(alternate?f.side*.56:0);
      for(const j of [-1,0,1])mark(x-j*Math.sin(line)*1.94,z+j*Math.cos(line)*1.94,.85,0,0,true);
    }
    f.next=clock+delay+(fast?1.24:1.9);f.round++;
    world.sound('signal',b.x,b.z,.72);
  }
  // Suggest just one landing spot. Check the whole walk to it and every
  // pending rail or stamp, including delayed arms of a cross.
  function escapeStep(f){
    let first=null;
    for(const h of hazards){
      h.threat=!h.fired&&clock>=h.start&&marked(h,hero.x,hero.z);
      if(h.threat&&(!first||h.at<first.at))first=h;
    }
    f.danger=first&&clear(f.b,hero)?first:null;
    if(!f.danger){f.step=f.check=null;return;}
    if(f.stepAt>clock&&first===f.check)return;
    f.check=first;f.stepAt=clock+.1;f.step=null;
    const heading=Math.atan2(hero.z-f.b.z,hero.x-f.b.x);
    let limit=3.22;
    for(let i=0;i<16;i++){
      const a=heading+i*Math.PI/8,dx=Math.cos(a),dz=Math.sin(a);
      for(let d=.18;d<limit;d+=.18){
        const x=hero.x+d*dx,z=hero.z+d*dz;
        if(!room.free(x,z,OFFICE.body.heroRadius))break;
        if(d<.48)continue;
        let blocked=false;
        for(const h of hazards)if(!h.fired&&marked(h,x,z,.15)){blocked=true;break;}
        if(blocked)continue;
        if((x-f.b.x)**2+(z-f.b.z)**2<.7)continue;
        f.step={x,z};limit=d;break;
      }
    }
  }
  function combat(dt){
    const f=fight;
    if(!f)return;
    const mx=hero.x-f.hx,mz=hero.z-f.hz;
    f.hx=hero.x;f.hz=hero.z;
    if(dt>0&&mx*mx+mz*mz<.85){
      const k=1-Math.exp(-dt/.17);
      f.vx+=(mx/dt-f.vx)*k;f.vz+=(mz/dt-f.vz)*k;
    }else f.vx=f.vz=0;
    if(!f.second&&f.b.hp<=f.max*.5){
      hazards.length=0;
      f.changed=clock;f.next=clock+.51;
      // The transformation tears open any remaining side passage.
      const pane=(room.rush||room.afterdark)&&panels.find(p=>p.bay===f.index&&!p.open);
      if(pane&&!pane.drop){
        pane.drop=clock+.19;
        pane.impulse=floorImpulse(room,pane,hero,'surge',0,0,f.b.x,f.b.z);
        pane.tilt=(pane.w>pane.d?pane.impulse.dz:pane.impulse.dx)>=0?1:-1;
      }
      world.sound(f.phase[2],f.b.x,f.b.z,.8);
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
    if(!f.last&&room.finale&&f.b.hp<=f.max*.14){
      hazards.length=0;attack(true);
      f.last=clock;f.detonate=clock+1.54+(f.index===2?.28:0);
      f.left=Math.max(f.left,f.detonate-clock+.1);
      world.sound(['charge','ceremony','clack','lockdown'][f.index],f.b.x,f.b.z,.8);
      room.personality.notice('LAST CALL  /  '+f.def.dept,
        ['Slip between the beams','Move into the clear ring','Run straight past the stamps','Dodge the eight spokes'][f.index],'pa',5,1.35);
    }else if(!f.last&&clock>=f.next)attack();
    // In the six-weapon Accounting rehearsal, send two real Bills down
    // the flanks of the opening stamp. They use the normal spawn reserve.
    if(room.afterdark&&demo&&!room.rush&&f.index===2&&f.round===1&&!f.flanked&&
        hazards[0]&&hazards[0].at-clock<.45&&hazards[0].at>clock){
      f.flanked=true;
      const pair=[];
      for(const h of [hazards[0],hazards[2]]){
        if(!h||dist(h)<1.65||!crowd.reachable(h,.32)||!clear(f.b,h))continue;
        pair.push(spawnBill(true,'bill',h.x,h.z,0));
      }
      // Give the two existing stamp runners opposite approach lanes.
      if(pair[0]&&pair[1]){
        const a=pair[0],b=pair[1],d=Math.hypot(b.x-a.x,b.z-a.z)||1;
        room.incidents?.converge?.(a,b,hero.x,hero.z,(a.z-b.z)/d,(b.x-a.x)/d);
      }
    }
    let escaped=null;
    for(const h of hazards){
      if(h.fired||clock<h.start)continue;
      const inside=marked(h,hero.x,hero.z);
      if(h.at>clock){
        if(inside&&h.at-clock<=room.finale?.window&&clear(f.b,hero)){
          h.near??={x:hero.x,z:hero.z};
          h.near.margin=h.at-clock; // last sampled instant inside the mark
        }
        continue;
      }
      h.fired=true;
      if(!inside&&h.near&&Math.hypot(hero.x-h.near.x,hero.z-h.near.z)>.08)escaped=h.near;
      if(inside&&clear(f.b,hero))damage={kind:'bill',attackDamage:f.risk?2:1,reason:f.def.name,department:f.index,source:f.b,stage:f.last?2:f.second?1:0};
      backfire(f.b,h,f,['remote','phones','cell','chair'][f.index]);
      if(f.second)rupture(h.x,h.z,h.round?h.w:1.45);
      if(!hazards.some(q=>q!==h&&q.fired&&q.at===h.at))
        world.sound(['voltage','stamp','cash','stamp'][f.index],h.x,h.z);
      if(!prefs.motion&&h.round)power.pulse(h.x,h.z,h.w,.21,'orange',.78);
    }
    if(escaped&&!damage){
      const prior=room.finale.dodges;
      room.finale.dodge(escaped);
      if(f.call&&prior!==room.finale.dodges){f.call.answer=clock;f.call.dodged=true;}
    }
    while(hazards.length&&hazards[0].at<clock-.24)hazards.shift();
    if(f.last&&clock>=f.detonate){
      f.spent=true;f.b.hp=1;world.strike(f.b,2,hero.x,hero.z,0);
    }
  }
  function tick(dt){
    if(!state)return;
    clock+=dt;damage=null;room.finale?.tick(dt);
    if(pending&&!busy())summon();
    if(fight&&bosses.active){
      const {b,index,risk,max,left}=fight;
      pending={index,risk,hp:b.hp,max,left,sprayed:!!fight.sprayed};fight=null;hazards.length=0;
      b.lead=null;b.guard=0;b.size=1;b.radius=OFFICE.body.billRadius;b.attackDamage=undefined;b.hp=1;
    }
    combat(dt);
    if(fight)escapeStep(fight);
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
  return {connect(w){world=w;room.finale?.connect(w);},reset,begin,save,tick,contact,slam,ram,rupture,request,start,spot,steer,
    get departure(){return departure&&clock-departure.at<1.25?departure:null;},
    get danger(){return fight?.danger||null;},
    get focus(){return !!fight&&(!!fight.danger||!!fight.last||fight.second&&clock-fight.changed<1.1);},
    get routes(){return state?.routes||0;},
    reward(b){if(fight?.b===b)resolve(true);},collapse,
    get pending(){return offer==null?null:OFFICE_HEADS[offer];},
    advance(){
      if(!transfer||clock<transfer.at)return;
      pending={index:transfer.next,risk:transfer.risk};transfer=null;summon();
    },
    get transfer(){return transfer;},get failed(){return failed;},
    get cleared(){return state?.wins.length||0;},
    get active(){return !!fight||!!transfer||!!room.finale?.escape;},get fight(){return fight;},get damage(){return damage;},
    get speed(){return (state?.wins.includes(3)?1.15:1)*(room.finale?.speed||1);},get xp(){return state?.wins.includes(2)?1.25:1;},
    exposed,get damageMult(){return (room.finale?.damage||1)*(state?.wins.includes(0)?1.15:1)*(room.rush&&state?.wins.includes(2)?1.12:1);},
    get clock(){return clock;},get message(){return until>clock?notice:'';},
    get records(){return state&&!state.opened?FILE_ROOMS[state.site]:null;},
    get vault(){return state&&!state.found&&room.gates.some(g=>g.toDistrict==='closet'&&g.open);},
    get report(){return state?.wins.map(i=>OFFICE_HEADS[i].perk).join(' · ');},
    props,panels,bursts,lights,hazards,demo};
}
