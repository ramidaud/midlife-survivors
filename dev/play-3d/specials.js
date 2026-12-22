// Only a chosen mutation can take the spotlight. Its normal attack keeps
// firing. The extra move uses the same hit, guard and payoff rules.
const OFFICE_SPECIALS={
  coffee:     ['Pressure Jet','Pierce a whole lane','voltage',0x7ceeff,9],
  chair:      ['Spin Cycle','Knock back the front row','turbine',0xffb841,6],
  replyAll:   ['Mail Merge','Link up to six targets','mail',0x66ffbd,5],
  thermo:     ['Flash Freeze','Lock a crowd in ice','chill',0x93d8ff,4],
  casserole:  ['Hot Lunch','Drop three sizzling dishes','fire',0xff8357,8],
  dadJoke:    ['Mic Drop','Stagger a wide cone','topple',0xff98ce,8],
  remote:     ['Hard Rewind','Pull a lane toward the screen','static',0xc5aaff,7],
  spreadsheet:['Cross Audit','Cut two intersecting rows','cash',0x74ffd5,8],
  podcast:    ['Stereo Blast','Split a sonic beam in two','rush',0xbb9fff,7],
  phones:     ['Noise Floor','Shove away nearby threats','release',0x97baff,5],
  wordNo:     ['Veto','Blast a path and recover 1 HP','stamp',0x55f5c7,5],
  ooo:        ['Long Vacation','Slow a group at range','water',0x64dcff,6],
  cooler:     ['Hot Gossip','Pull a group into a charged puddle','water',0x59ebd4,4],
  toner:      ['Ink Stamp','Pin the crowd in a blot','stamp',0xaa91de,6],
  sticky:     ['Legal Hold','Pin the nearest file','pane',0xffdf69,10]
};
// The last beat lands on the floor at the first impact. Radius, force,
// damage, sound and the band's two-note answer. Never follow a pooled Bill.
const OFFICE_FINISH={
  coffee:     [1.12,2.7,3,'spill',69,76],
  chair:      [1.68,5.2,2,'roll',52,45],
  replyAll:   [1.42,1.8,3,'mail',79,88],
  thermo:     [1.55,2.1,4,'shatter',88,93],
  casserole:  [1.53,2.8,3,'fire',60,67],
  dadJoke:    [1.38,3.8,2,'clack',62,57],
  remote:     [1.62,-3,2,'static',81,69],
  spreadsheet:[1.27,2.5,4,'cash',72,79],
  podcast:    [1.44,3.5,3,'rush',67,76],
  phones:     [1.82,4.1,2,'release',64,52],
  wordNo:     [1.14,4.8,3,'stamp',57,45],
  ooo:        [1.66,0,2,'water',74,81],
  cooler:     [1.72,-3.1,2,'water',64,72],
  toner:      [1.34,0,4,'stamp',63,52],
  sticky:     [1.21,0,3,'pane',76,72]
};
function createOfficeSpecials({room,hero,bills,run,effects,demo,getDeck}){
  const order=Object.keys(OFFICE_SPECIALS),traps=[];
  const stations=[
    ['Surge rack','IT','Backup power arcs across the aisle.','current',0x61ddff],
    ['Call meeting','HR','Attendance is mandatory. Movement is optional.','signal',0xff86b3],
    ['Shred files','Accounting','The evidence goes in first.','cash',0x70f5bf],
    ['Drop blinds','Executive','The board has closed the room.','shatter',0xffbe58]
  ];
  // Floor controls are flush. They never add a new obstacle to a route.
  for(const [i,[x,z]] of [[4.4,-23.7],[40,19],[34,-5],[49.65,-22.35],[36,-19]].entries()){
    for(let j=0;j<18;j++){
      const a=.33+j*2.4,d=1.89+.026*j;
      const px=x+Math.cos(a)*d,pz=z+Math.sin(a)*d;
      if(!room.free(px,pz,.61)||!room.free((px+x)/2,(pz+z)/2,.23))continue;
      const id=Math.min(i,3),[label,dept,line,sound,ink]=stations[id];
      const outer=i===4;
      traps.push({x:px,z:pz,id,label:outer?'Seal vault':label,dept,
        line:outer?'Severance payments are on hold.':line,sound,ink});break;
    }
  }
  let time=0,next=0,cursor=0,world,hit,current,winding,preparedFor;
  const visible=(a,b)=>world.visible(a.x,a.z,b.x,b.z);
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
  const strips=[],returns=[];
  let volley;
  // Fire in loadout order from the dodge echo. One return per weapon,
  // no recursive specials, and never a catch-up burst on a slow frame.
  function counter({x,z}){
    if(!world?.active()||room.finale?.escape)return;
    const levels=getDeck?.()?.loadout().levels||room.legendary.mods;
    const keys=Object.keys(levels).filter(k=>levels[k]&&order.includes(k)).slice(0,6);
    volley=keys.length?{keys,x,z,next:time+.055,index:0}:null;
  }
  function answer(){
    if(!volley||time<volley.next)return;
    const origin=volley,key=origin.keys[origin.index++];
    origin.next=time+.142;
    if(origin.index>=origin.keys.length)volley=null;
    const {x,z}=origin,head=room.living?.fight;
    let b,best=5.2;
    for(const q of bills){
      if(!world.usable(q)||q.lead||q.isBoss)continue;
      const d=distance(origin,q);
      if(d<best&&visible(origin,q)){b=q;best=d;}
    }
    // Alternate crowd control and punishment of an exposed head.
    if(head&&!head.last&&world.usable(head.b)&&distance(origin,head.b)<6&&visible(origin,head.b)&&
       (!b||origin.index%2===0&&room.living.exposed?.(head.b)))b=head.b;
    if(!b)return;
    const [,,sound,ink,power]=OFFICE_SPECIALS[key];
    const d=distance(origin,b)||1,dx=(b.x-x)/d,dz=(b.z-z)/d;
    const evolved=room.legendary.mods[key];
    const q={key,x,z,tx:b.x,tz:b.z,at:time,ink,dx,dz};
    if(returns.length===3)returns.shift();
    returns.push(q);
    let force=0;
    switch(key){
      case 'chair':force=5;break;
      case 'phones':force=3.5;break;
      case 'wordNo':force=2.8;break;
      case 'dadJoke':force=1.75;break;
      case 'remote':force=-3;break;
      case 'cooler':force=-4.5;break;
      case 'toner':freeze(b,.54,'paper');break;
      case 'sticky':freeze(b,.86,'paper');break;
      case 'thermo':freeze(b,.72,'frost');break;
      case 'ooo':freeze(b,.35,'frost');break;
      case 'coffee':room.chaos?.spill?.(b.x,b.z);break;
      case 'replyAll':room.chaos?.conduct?.(x,z,b.x,b.z);break;
      case 'casserole':room.combos?.heat?.(b.x,b.z,1);break;
      case 'spreadsheet':force=1.45;break;
      case 'podcast':force=2.1;break;
    }
    const n=Math.max(1,Math.round(power*(evolved?.58:.32)));
    room.reactions?.hit(b,dx,dz,key);
    world.strike(b,b.lead?Math.max(1,Math.round(n*b.guard))*(room.living.exposed?.(b)?1.25:1):n,x,z,b.lead?0:force,key);
    world.sound(sound,q.tx,q.tz,.34);
  }
  function travel(){
    current=winding=null;preparedFor=-1;
    strips.length=returns.length=0;volley=null;
    for(const p of traps){p.stack=null;p.fired=true;p.start=-10;}
  }
  function reset(s){
    travel();
    time=s?.time??0;cursor=s?.cursor??0;next=s?.next??(demo?1.05:4);
    current=null;
    traps.forEach((p,i)=>{p.ready=s?.ready?.[i]??0;p.start=-10;p.fired=true;});
  }
  function nearby(){
    if(world?.active())return traps.find(p=>p.ready<=time&&distance(hero,p)<2.8&&visible(hero,p));
  }
  function use(p,source=hero){
    if(distance(source,p)>(source===hero?.8:source.r)||!world||!visible(source,p))return false;
    return engage(p,false);
  }
  function engage(p,backfire,hot=false){
    if(!world?.active()||!traps.includes(p)||p.ready>time)return false;
    p.backfire=backfire;
    p.ready=time+(demo?9:22);p.start=time;p.fired=false;
    if(p.id===2){
      p.hot=hot;p.stack=room.combos?.feed?.(p);
    }
    if(!backfire)room.personality?.notice(p.dept+'  /  '+p.label,p.line,'pa',3,2.5);
    world.sound('charge',p.x,p.z,.29);
    return true;
  }
  function freeze(b,t,kind){
    if(b.lead||b.isBoss)return;
    if(!(b.holdBorn===b.born&&b.hold>t)){
      b.hold=t;b.holdBorn=b.born;b.holdKind=kind;
    }
  }
  function eject(p){
    if(!p.stack?.length)return;
    const targets=bills.filter(b=>world.usable(b)&&distance(p,b)<7&&visible(p,b))
      .sort((a,b)=>distance(a,p)-distance(b,p));
    world.sound('pane',p.x,p.z,.67);
    for(let i=0;i<p.stack.length;i++){
      const target=targets[i%targets.length];
      const angle=target?Math.atan2(target.z-p.z,target.x-p.x):i*2.4;
      strips.push({hot:p.hot,x:p.x,z:p.z,dx:Math.cos(angle),dz:Math.sin(angle),angle,end:time+.72});
    }
    p.stack=null;
  }
  function fly(dt){
    for(let i=strips.length-1;i>=0;i--){
      const s=strips[i];
      let gone=time>=s.end;
      // Substep fast strips to prevent tunnelling past a thin wall or Bill.
      for(let left=dt*10;!gone&&left>0;left-=.24){
        const step=Math.min(.24,left),q={x:s.x+s.dx*step,z:s.z+s.dz*step};
        if(!visible(s,q)||!room.free(q.x,q.z,.04)){gone=true;break;}
        Object.assign(s,q);
        for(const b of bills){
          if(!world.usable(b)||distance(s,b)>(b.radius||.22)+.19||!visible(s,b))continue;
          if(s.hot)room.combos?.heat(s.x,s.z,1.2);
          world.strike(b,s.hot?8:6,s.x-s.dx,s.z-s.dz,2);
          gone=true;break;
        }
      }
      if(gone)strips.splice(i,1);
    }
  }
  function trip(p){
    p.fired=true;
    world.sound(p.sound,p.x,p.z);
    if(p.id===2){world.sound('copier',p.x,p.z,.72);room.inkHit?.();}
    let count=0;
    for(const b of bills){
      if(!world.usable(b)||distance(p,b)>4.35||!visible(p,b))continue;
      if(p.id===0&&count++<6){
        world.arc(p.x,.26,p.z,b.x,.82,b.z,.35);
        room.chaos?.conduct?.(p.x,p.z,b.x,b.z);
      }
      if(p.id===1)freeze(b,2.5,'paper');
      if(p.id===2&&count++<4){
        room.combos?.paper?.(b.x,b.z);
        if(p.hot&&count===1)room.combos?.heat(b.x,b.z,1.3);
      }
      if(p.id===3&&b.role==='chief')room.incidents?.disband(b);
      world.strike(b,[10,4,12,8][p.id],p.x,p.z,p.id===3?6:0);
    }
    if(p.id===2)eject(p);
    if(p.id===3)room.personality?.scare(p,4.35);
  }
  function enemy(b){
    return (world.usable(b)||(b.isBoss&&!b.dying&&!b.unbeatable&&!b.offscreen&&!b.ghost&&b.hp>0));
  }
  function launch(key,target){
    const [name,,sound,ink,damage]=OFFICE_SPECIALS[key],x=hero.x,z=hero.z;
    const a=Math.atan2(target.z-z,target.x-x),dx=Math.cos(a),dz=Math.sin(a);
    const tx=target.x,tz=target.z;
    const q=current={key,name,ink,x,z,tx,tz,dx,dz,a,at:time,spots:[]};
    if(key==='casserole')for(const j of [0,-1,1]){
      const point={x:tx-dz*j*1.45,z:tz+dx*j*1.45};
      if(!j||room.free(point.x,point.z,.1)&&visible(hero,point))q.spots.push(point);
    }
    const accent=effects?.combat?.mechanism?.(key,!!(room.director?.warning||room.living?.hazards?.some(h=>!h.fired&&h.at-room.living.clock<.5)));
    world.sound(sound,x,z,accent?.54:.78);
    if(key==='coffee')room.chaos?.spill?.(tx,tz);
    if(key==='cooler'){
      room.chaos?.flood(tx,tz,1.85,3);
      room.chaos?.conduct(tx,tz,tx,tz);
    }
    const strike=b=>{
      const rx=b.x-x,rz=b.z-z,d=Math.hypot(rx,rz)||.001;
      const u=rx*dx+rz*dz,v=Math.abs(rx*dz-rz*dx);
      let push=0;
      switch(key){
        case 'coffee': if(u<0||v>.64)return;break;
        case 'chair': if(d>3.2)return;push=4;break;
        case 'replyAll':{
          if(q.spots.length>=6)return;
          const prev=q.spots.at(-1)||hero;
          if(!visible(prev,b))return;
          world.arc(prev.x,.84,prev.z,b.x,.84,b.z,.45);q.spots.push({x:b.x,z:b.z});
          room.chaos?.conduct?.(prev.x,prev.z,b.x,b.z);break;
        }
        case 'thermo':if(Math.hypot(tx-b.x,tz-b.z)>2.3)return;freeze(b,1.55,'frost');break;
        case 'casserole':if(!q.spots.some(p=>distance(p,b)<1.37&&visible(p,b)))return;break;
        case 'dadJoke':if(u<d*.48)return;push=2.6;break;
        case 'remote':if(u<0||v>1.05)return;push=-2.5;break;
        case 'spreadsheet':if(Math.min(v,Math.abs(u))>.65)return;break;
        case 'podcast':if(u<0||Math.abs(v-u*.32)>.68&&b!==target)return;break;
        case 'phones':if(d>3.75)return;push=5;break;
        case 'wordNo':if(u<0||v>1.42)return;push=3;break;
        case 'ooo':
          if(Math.hypot(tx-b.x,tz-b.z)>2.75)return;
          if(!b.lead&&!b.isBoss){b.slowBorn=b.born;b.slow=.23;b.slowT=3;}
          break;
        case 'cooler':case 'toner':{
          const range=Math.hypot(tx-b.x,tz-b.z);
          if(range>1.85)return;
          if(key==='toner')freeze(b,1.15,'paper');
          else if(range>.1&&!b.isBoss&&!b.lead){
            for(let left=Math.min(1,range);left>0;left-=.1){
              const step=Math.min(.1,left)/range;
              room.move(b,b.radius,(tx-b.x)*step,(tz-b.z)*step);
            }
          }
          break;
        }
        case 'sticky':if(v>.93||u<0)return;freeze(b,2.4,'paper');break;
      }
      hit(b,key,damage,rx/d,rz/d);
      if(!b.dying&&!b.lead&&!b.isBoss&&push){
        b.staggerBorn=b.born;b.stagger=.28;b.sx=rx/d*push;b.sz=rz/d*push;
      }
    };
    if(key==='wordNo')hero.hp=Math.min(hero.maxHp,hero.hp+1);
    strike(target);
    for(const b of bills)if(b!==target&&enemy(b)&&distance(hero,b)<5.6&&visible(hero,b))strike(b);
    if(['coffee','chair','casserole','thermo'].includes(key))
      room.furniture?.contact(key,tx,tz,key==='coffee'?.33:1.6,x,z);
  }
  function finish(q){
    const [r,force,n,sound,first,last]=OFFICE_FINISH[q.key];
    const p=q.finish={x:q.tx,z:q.tz,r,at:time,first,last,count:0};
    const key=q.key;
    // Recheck occupants. A department head takes guarded damage without
    // displacement. Last Call and scripted story bosses keep their rules.
    const fight=room.living?.fight;
    if(fight&&!fight.last&&world.usable(fight.b)&&distance(p,fight.b)<=r&&visible(p,fight.b)){
      const b=fight.b;
      const guarded=Math.max(1,Math.round(n*b.guard));
      world.strike(b,room.living.exposed?.(b)?guarded*1.25:guarded,p.x,p.z,0,key);
      p.boss=true;
    }
    for(const b of bills){
      if(b.lead||b.isBoss||!world.usable(b)||distance(p,b)>r||!visible(p,b))continue;
      if(key==='sticky'||key==='toner')freeze(b,.68,'paper');
      if(key==='ooo')freeze(b,.51,'frost');
      const side=key==='chair';
      const x=side?b.x+(b.z-p.z):p.x,z=side?b.z-(b.x-p.x):p.z;
      world.strike(b,n,x,z,force,key);
      if(++p.count===5)break;
    }
    if(key==='coffee'||key==='cooler'||key==='replyAll')room.chaos?.conduct?.(p.x,p.z,p.x,p.z);
    if(key==='chair'||key==='thermo')room.furniture?.contact(key,p.x,p.z,r);
    if(key==='casserole')room.combos?.heat?.(p.x,p.z,r);
    const urgent=room.director?.warning||room.living?.hazards?.some(h=>!h.fired&&h.at-room.living.clock<.42);
    world.sound(sound,p.x,p.z,urgent?.23:.67);
  }
  function tick(dt){
    time+=dt;
    while(returns.length&&time-returns[0].at>.32)returns.shift();
    if(current&&time-current.at>1.03)current=null;
    if(!world?.active()||run.hold||run.doors.speaking)return;
    if(room.personality?.closing)volley=null;
    else answer();
    if(current&&!current.finish&&time-current.at>=.46&&!room.personality?.closing)finish(current);
    if(strips.length)fly(dt);
    for(const p of traps){
      if(p.fired)continue;
      const age=time-p.start;
      if(p.id===2&&age>.16){
        // The heel engages the rollers. Stop at the mouth and respect solid desks.
        const pull=Math.max(0,Math.min(age,.54)-Math.max(.16,age-dt))*8;
        for(const b of bills){
          if(b.lead||b.isBoss||!world.usable(b)||distance(p,b)>4.35||!visible(p,b))continue;
          const dx=p.x+.59-b.x,dz=p.z-.59-b.z,d=Math.hypot(dx,dz);
          if(d<.35)continue;
          freeze(b,.12,'paper');
          for(let left=Math.min(d-.34,pull);left>0;left-=.1){
            const step=Math.min(.1,left)/d;
            room.move(b,b.radius,dx*step,dz*step);
          }
        }
      }
      if(age>=.54)trip(p);
    }
    if(!hit||room.personality?.closing){winding=null;return;}
    // Recheck on release. A charge is only a pose, never a stored target
    // or a promise to fire through cover if the target leaves the lane.
    const charge=time<next;
    if(charge){
      if(next-time>.21||preparedFor===next||current)return;
      preparedFor=next;
    }else{
      winding=null;next=time+.25;
    }
    for(let i=0;i<order.length;i++){
      const index=(cursor+i)%order.length,key=order[index];
      if(!room.legendary.mods[key])continue;
      let target,best=key==='chair'?3.2:key==='phones'?3.75:5.55;
      for(const b of bills)if(enemy(b)){
        const d=distance(hero,b);
        if(d<best&&visible(hero,b)){target=b;best=d;}
      }
      if(!target)continue;
      if(charge){winding={key,ink:OFFICE_SPECIALS[key][3],at:next};return;}
      cursor=(index+1)%order.length;
      // Shorter gaps let the six-weapon demo reach Ink Stamp before
      // a good dodge ends the duel. Normal shifts and Rush keep pace.
      next=time+(!demo?5.6:room.afterdark&&!room.rush?1.32:1.62);
      launch(key,target);return;
    }
  }
  return {reset,tick,nearby,use,backfire:(p,hot)=>engage(p,true,hot),traps,strips,travel,counter,returns,connect(w){world=w;},arm(fn){hit=fn;},
    save:()=>({time,next,cursor,ready:traps.map(p=>p.ready)}),
    get cooldown(){return demo?9:22;},get time(){return time;},get current(){return current;},get winding(){return winding;}};
}
