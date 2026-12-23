// Local tactics sit on top of the office route map. Each attack commits to
// its line before it moves. Normal contact, shields and mercy still decide hits.
function createOfficeIncidents({room,hero,bills,run,crowd,effects,prefs,power,drill,spawnBill,loot,bossFight}){
  const props=room.plan.solids.filter(p=>p.fragile),crew=new Map(),bursts=[],wet=[];
  const walls=room.plan.solids.filter(p=>p.tag==='wall').concat(room.gates);
  let world,art,time,next,nextTeam,round,prior,leader,blackout,mode,until;
  let nextPair,joins,diverted;
  const active=b=>world.usable(b)&&!(b.reboot>0);
  const held=b=>b.hold>0&&b.holdBorn===b.born;
  const distance=b=>Math.hypot(hero.x-b.x,hero.z-b.z);
  const key=p=>p.x+'/'+p.z;
  const hp=p=>p.fragile==='glass'?5:7;
  function pose(p){
    for(const part of p.parts){
      part.visible=!p.open;
      if(part.userData.cracks)part.userData.cracks.visible=!p.open&&p.hp<5;
      part.rotation.x=!p.open&&p.fragile==='shelf'&&p.hp<4?.09:0;
      part.scale.y=1;
    }
    crowd.refreshArea(p.x-p.w/2,p.z-p.d/2,p.x+p.w/2,p.z+p.d/2);
  }
  function reset(data){
    disband();retire();
    time=blackout=until=0;mode='';leader=null;
    crew.clear();wet.length=bursts.length=0;
    nextPair=room.afterdark?.38:12;joins=diverted=0;
    next=data?.next??(drill?4.15:32);nextTeam=drill?4.35:14;
    round=data?.round||0;prior=data?.prior||'';
    for(const p of props){
      const old=data?.props?.[key(p)];
      p.hp=old?.[0]??hp(p);p.open=p.hp<=0;p.back=old?.[1]||0;p.ready=0;p.falling=null;
      pose(p);
    }
    art?.hide();
  }
  function save(){
    const saved={};
    for(const p of props)if(p.hp<hp(p))saved[key(p)]=[p.hp,p.back||0];
    return {props:saved,round,prior,next:Math.max(4,next-time)};
  }
  function burst(kind,x,z,w=1,d=1){
    if(prefs.motion)return;
    if(bursts.length===8)bursts.shift();
    bursts.push({kind,x,z,w,d,at:time});
  }
  function shock(x,z,r,n){
    for(const b of bills){
      if(!active(b)||(b.x-x)**2+(b.z-z)**2>r*r||!world.visible(x,z,b.x,b.z))continue;
      world.strike(b,n,x,z,3);
    }
  }
  function cooler(p){
    if(wet.length===4)wet.shift();
    wet.push({x:p.x,z:p.z,at:time});
    room.chaos?.flood(p.x,p.z,2.05,4.4,true);
    burst('water',p.x,p.z);
    world.sound('water',p.x,p.z);
    shock(p.x,p.z,2.36,4);
    if(!prefs.motion)power.pulse(p.x,p.z,2.36,.45,'blue',.86);
  }
  function breakProp(p){
    p.open=true;p.back=run.seconds+(drill?31:90);pose(p);
    const shelf=p.fragile==='shelf';
    burst(p.fragile,p.x,p.z,p.w,p.d);
    if(shelf){
      room.combos?.paper(p.x,p.z,true);
      if(!prefs.motion)p.falling=time;
    }
    world.sound(shelf?'topple':'pane',p.x,p.z);
    shock(p.x,p.z,shelf?2:1.5,5);
    if(!prefs.motion)power.pulse(p.x,p.z,1.6,.32,shelf?'orange':'blue',.72);
  }
  function damage(p,n){
    if(p.open||time<p.ready)return;
    p.ready=time+.38;p.hp-=n;
    if(p.hp<=0){breakProp(p);return;}
    if(p.hp===hp(p)-n||p.hp===3){
      world.sound(p.fragile==='glass'?'clack':'creak',p.x,p.z,.65);
      pose(p);
    }
  }
  function contact(x,z,r,fromX,fromZ){
    for(const p of props){
      if(p.open||time<p.ready||distance(p)>9||!floorIntersection(p,x,z,fromX,fromZ,r))continue;
      const tx=Math.max(p.x-p.w/2,Math.min(p.x+p.w/2,hero.x));
      const tz=Math.max(p.z-p.d/2,Math.min(p.z+p.d/2,hero.z));
      if(walls.some(g=>g!==p&&!g.open&&floorIntersection(g,hero.x,hero.z,tx,tz,0)))continue;
      damage(p,1);break;
    }
  }
  function rupture(x,z,r){
    for(const p of props){
      if(p.open||p.fragile!=='glass')continue;
      const a=Math.max(p.x-p.w/2,Math.min(p.x+p.w/2,x));
      const b=Math.max(p.z-p.d/2,Math.min(p.z+p.d/2,z));
      if(Math.hypot(a-x,b-z)<=r&&world.visible(x,z,a+.03*(x-a),b+.03*(z-b)))damage(p,3);
    }
  }
  function scenery(){
    for(const p of props){
      if(p.falling!=null){
        const f=prefs.motion?1:Math.min(1,(time-p.falling)/.48);
        for(const part of p.parts){
          part.visible=f<1;
          part.rotation.x=1.54*f*f;
          part.scale.y=1-.45*f;
        }
        if(f===1)p.falling=null;
      }
      if(distance(p)>8)continue;
      const inside=(b,r)=>Math.abs(b.x-p.x)<p.w/2+r&&Math.abs(b.z-p.z)<p.d/2+r;
      if(p.open){
        if(run.seconds>=p.back&&!inside(hero,.42)&&!bills.some(b=>inside(b,b.radius+.1))){
          p.hp=hp(p);p.open=false;pose(p);
        }
      }else if(hero.pushing&&inside(hero,.44)){
        const x=p.x-hero.x,z=p.z-hero.z;
        const dot=p.w>p.d?z*hero.pushZ:x*hero.pushX;
        if(dot>.06)damage(p,2);
      }
    }
    for(let i=wet.length-1;i>=0;i--){
      const h=wet[i];
      if(time-h.at>4.4){wet.splice(i,1);continue;}
      for(const b of bills)if(active(b)&&(b.x-h.x)**2+(b.z-h.z)**2<2.05**2&&world.visible(h.x,h.z,b.x,b.z)){
        if(b.slowBorn!==b.born||b.slowT<=0||b.slow>.42)b.slow=.42;
        b.slowBorn=b.born;b.slowT=Math.max(.17,b.slowT||0);
      }
    }
    while(bursts.length&&time-bursts[0].at>1.6)bursts.shift();
  }
  // Probe only the short approach. Around a corner, let the existing flood
  // route handle navigation. Never try to walk through a desk.
  function ray(b,dx,dz,max,r=b.radius){
    let length=0;
    for(let n=.14;n<=max+.001;n+=.14){
      if(!room.free(b.x+dx*n,b.z+dz*n,r))break;
      length=n;
    }
    return length;
  }
  function assign(b,role,side=0){
    const q={born:b.born,role,side,dx:0,dz:0,speed:0,dash:false,end:time+2.35};
    crew.set(b,q);return q;
  }
  // The nearest witnesses recoil. Two others can cut through the real gap.
  function reactToGap(p){
    if(bossFight()||run.hold||run.doors.speaking||distance(p)>8)return;
    let runners=0,scatter=0;
    for(const b of bills){
      if(crew.has(b)||b.lead||b.elite||b.isBoss||b.kind!=='bill'||b.role==='chief'||!active(b)||held(b))continue;
      const dx=b.x-p.x,dz=b.z-p.z,d=Math.hypot(dx,dz);
      if(d>4.7||d<.05||!world.visible(b.x,b.z,p.x,p.z))continue;
      if(d<1.48&&scatter<4){
        const q=assign(b,'recoil');
        q.dx=dx/d;q.dz=dz/d;q.speed=b.speed*1.48;q.end=time+.32;scatter++;
      }else if(runners<2&&dx*(hero.x-p.x)+dz*(hero.z-p.z)<0&&room.free(p.x,p.z,b.radius)){
        const q=assign(b,'cut',runners?1:-1);
        q.x=p.x;q.z=p.z;q.end=time+1.72;runners++;
      }
      if(runners===2&&scatter===4)break;
    }
  }
  function wind(b){
    const d=distance(b);
    if(d<1.45||d>5.85||held(b)||b.stagger>0&&b.staggerBorn===b.born)return false;
    const dx=(hero.x-b.x)/d,dz=(hero.z-b.z)/d;
    const length=ray(b,dx,dz,Math.min(6.6,d+1.2),b.lead==='audit'?.055:b.radius);
    if(length<d-.3)return false;
    const fan=b.lead==='audit';
    const q=assign(b,fan?'fan':'wind');
    Object.assign(q,{dx,dz,length,originX:b.x,originZ:b.z,at:time,end:time+(b.lead?1.12:.88)});
    if(fan){
      q.paths=[-.34,0,.34].map(turn=>{
        const angle=Math.atan2(dz,dx)+turn,x=Math.cos(angle),z=Math.sin(angle);
        return {x,z,length:ray(b,x,z,6.4,.055)};
      });
    }
    world.sound('signal',b.x,b.z,.86);
    return true;
  }
  // A chief holds two clerks in a short line. Breaking the line denies
  // cover. Interrupting the chief cancels both orders before they charge.
  let formation=null;
  function disband(b){
    if(!formation||b&&formation.chief!==b)return;
    for(const member of formation.guards){
      if(crew.get(member)?.squad===formation)crew.delete(member);
    }
    formation=null;
  }
  function covered(b){
    const f=formation;
    return !!(f&&f.chief===b&&b.born===f.born&&f.guards.some(g=>{
      const q=crew.get(g);
      return q?.squad===f&&q.role==='guard'&&q.born===g.born&&active(g)&&!held(g)&&
        (hero.x-b.x)*q.forwardX+(hero.z-b.z)*q.forwardZ>0&&
        Math.hypot(g.x-b.x,g.z-b.z)<1.55&&world.visible(b.x,b.z,g.x,g.z);
    }));
  }
  function form(b,left,right){
    if(formation||!left||!right||held(left)||held(right)||crew.has(b)||crew.has(left)||crew.has(right)||
       held(b)||distance(b)<1.8||distance(b)>5.5||bossFight()||run.hold||
       room.director?.warning||run.doors.speaking)return false;
    if(!world.visible(b.x,b.z,hero.x,hero.z))return false;
    const d=distance(b),dx=(hero.x-b.x)/d,dz=(hero.z-b.z)/d;
    formation={chief:b,born:b.born,guards:[left,right],end:time+3.2};
    for(const [i,g] of formation.guards.entries()){
      const q=assign(g,'guard',i?1:-1);
      Object.assign(q,{squad:formation,forwardX:dx,forwardZ:dz,end:time+1.04+i*.35});
    }
    return true;
  }
  // Choose two visible Bills on opposite shoulders of the player's route.
  // Both commit to the same meeting point. If the player turns, they miss.
  function flank(){
    if(room.rival||room.director?.alert||room.director?.calm||run.hold||run.doors.speaking||
       room.finale?.escape||hero.newHire&&!room.afterdark&&run.age<41)return false;
    const dx=Math.sin(hero.face||0),dz=Math.cos(hero.face||0);
    const x=hero.x+dx*1.28,z=hero.z+dz*1.28;
    if(!room.free(x,z,.24)||!world.visible(hero.x,hero.z,x,z))return false;
    let left,right,lc=Infinity,rc=Infinity;
    for(const b of bills){
      if(b.kind!=='bill'||b.role==='chief'||b.lead||b.elite||b.isBoss||held(b)||crew.has(b)||!active(b)||
         b.flee>room.personality?.clock||b.lureUntil>time&&b.lureBorn===b.born)continue;
      const a=b.x-hero.x,c=b.z-hero.z,side=a*dz-c*dx,d=a*a+c*c;
      if(d<4||d>31||Math.abs(side)<.65)continue;
      const cost=Math.abs(d-10);
      if(cost>=(side<0?lc:rc)||!world.visible(hero.x,hero.z,b.x,b.z)||!world.visible(b.x,b.z,x,z))continue;
      if(side<0){lc=cost;left=b;}else{rc=cost;right=b;}
    }
    return converge(left,right,x,z,dx,dz);
  }
  function converge(left,right,x,z,dx,dz){
    if(!left||!right||left===right||!room.free(x,z,.2)||room.rival)return false;
    for(const b of [left,right]){
      const side=b===left?-1:1;
      const q=assign(b,'side',side);
      q.meet={x,z,ax:x+side*dz*1.45,az:z-side*dx*1.45,at:time};
      q.end=time+2.15;
    }
    joins++;nextPair=time+4.4;
    if(!room.living?.hazards?.length&&!room.director?.warning)world.sound('roll',x,z,.32);
    return true;
  }
  function distract(b){
    b.lureUntil=time+.35;b.lureBorn=b.born;
    const q=crew.get(b);
    if(q?.born===b.born&&q.meet){crew.delete(b);diverted++;}
  }
  function team(){
    let runner=null,left=null,right=null,best=Infinity;
    for(const b of bills){
      if(!active(b)||held(b)||crew.has(b)||b.lead||b.elite||b.kind!=='bill')continue;
      const d=distance(b);
      if(d<2.15||d>6.6||!world.visible(b.x,b.z,hero.x,hero.z))continue;
      const cost=Math.abs(d-3.5);
      if(cost<best){if(runner&&!left)left=runner;runner=b;best=cost;}
      else if(!left)left=b;
      else if(!right)right=b;
    }
    if(!runner)return false;
    const rush=!leader&&(drill||run.age>=41||time>24);
    if(!rush||!wind(runner))assign(runner,'side',time%2<1?1:-1);
    if(left)assign(left,'side',-1);
    if(right)assign(right,'side',1);
    return true;
  }
  function volley(b,q){
    for(const path of q.paths){
      const p=hero.pings.find(p=>p.left<=0);
      if(!p)break;
      Object.assign(p,{audit:true,x:b.x,z:b.z,left:path.length/2.85,dx:path.x*2.85,dz:path.z*2.85});
    }
    world.sound('roll',b.x,b.z);
  }
  function stop(b){
    const q=crew.get(b);
    if(!q)return;
    q.role='rest';q.dash=false;q.end=time+.62;q.speed=0;
  }
  const brace={dx:0,dz:0,speed:0};
  function steer(b,dt){
    if(b.lead==='department')return room.living?.steer(b);
    if(formation?.chief===b&&covered(b))return brace;
    const q=crew.get(b);
    if(!q||q.born!==b.born)return;
    if(q.role==='cut'||q.role==='recoil'){
      if(time>=q.end||held(b)||b.lead||b.elite){crew.delete(b);return;}
      if(q.role==='recoil')return q;
      const dx=q.x-b.x,dz=q.z-b.z,d=Math.hypot(dx,dz);
      if(d>.35){
        q.dx=dx/d;q.dz=dz/d;q.speed=b.speed*1.06;
        if(!room.free(b.x+.28*q.dx,b.z+.28*q.dz,b.radius)){crew.delete(b);return;}
        return q;
      }
      q.role='side';q.end=time+1.03;
    }
    if(q.role==='guard'){
      const lead=q.squad.chief;
      if(held(b)||b.elite||b.lead||b.flee>room.personality.clock||!active(lead)||lead.born!==q.squad.born){
        crew.delete(b);return;
      }
      if(time>=q.end){
        crew.delete(b);
        if(!wind(b))return;
        const charge=crew.get(b);charge.squad=q.squad;
        return charge;
      }
      // Rotate until committed. A quick flank can bypass their cover.
      const heading=Math.atan2(q.forwardZ,q.forwardX);
      const turn=Math.atan2(hero.z-lead.z,hero.x-lead.x)-heading;
      const a=heading+Math.max(-dt*2.3,Math.min(dt*2.3,Math.atan2(Math.sin(turn),Math.cos(turn))));
      q.forwardX=Math.cos(a);q.forwardZ=Math.sin(a);
      const x=lead.x+.63*q.forwardX-q.side*.56*q.forwardZ;
      const z=lead.z+.63*q.forwardZ+q.side*.56*q.forwardX;
      if(!room.free(x,z,b.radius)||!world.visible(b.x,b.z,x,z)){crew.delete(b);return;}
      q.dx=(x-b.x)*4;q.dz=(z-b.z)*4;q.speed=b.speed*1.68;
      return q;
    }
    if(q.meet){
      const p=q.meet,wide=time-p.at<.94;
      const x=wide?p.ax:p.x,z=wide?p.az:p.z;
      const dx=x-b.x,dz=z-b.z,d=Math.hypot(dx,dz);
      if(held(b)||b.elite||b.lead||b.flee>room.personality?.clock||room.director?.alert||
          time>=q.end||!wide&&d<.32||!room.free(b.x+dx*.14,b.z+dz*.14,b.radius)){
        crew.delete(b);return;
      }
      if(!(q.scan>time)){
        q.scan=time+.24;
        if(!world.visible(b.x,b.z,x,z)){crew.delete(b);return;}
      }
      q.dx=dx/Math.max(.35,d);q.dz=dz/Math.max(.35,d);q.speed=b.stride*(wide?1.04:1.29);
      return q;
    }
    if(q.role==='side'){
      const d=distance(b);
      if(time>=q.end||d<1.55){crew.delete(b);return;}
      const dx=(hero.x-b.x)/d,dz=(hero.z-b.z)/d;
      // Compare both approaches three times per second.
      if(!(q.scan>time)){
        q.scan=time+.32;
        const cost=side=>{
          const x=b.x+.74*(dx-dz*side),z=b.z+.74*(dz+dx*side);
          if(!room.free(x,z,b.radius)||!world.visible(b.x,b.z,x,z))return 5;
          let hazard=0;
          for(const p of room.chaos?.pools||[]){
            if((p.x-x)**2+(p.z-z)**2<p.r*p.r)hazard=Math.max(hazard,p.hot>room.chaos.clock?3:1);
          }
          return hazard;
        };
        if(cost(q.side)>cost(-q.side))q.side=-q.side;
      }
      const side=q.side*(d<3.1?1.28:.83),norm=Math.hypot(1,side);
      q.dx=(dx-side*dz)/norm;q.dz=(dz+side*dx)/norm;
      if(!room.free(b.x+q.dx*.32,b.z+q.dz*.32,b.radius)){crew.delete(b);return;}
      q.speed=b.speed*1.14;
    }else if(q.role==='rest'){
      if(time>=q.end){crew.delete(b);return;}
    }else if(held(b)||b.stagger>0&&b.staggerBorn===b.born||
        !q.dash&&Math.hypot(q.originX-b.x,q.originZ-b.z)>.3){
      stop(b);
    }else if(!q.dash&&time>=q.end){
      if(q.role==='fan'){volley(b,q);stop(b);}
      else{q.dash=true;q.speed=OFFICE.pixels*5.9;q.left=q.length;}
    }
    if(q.dash){
      if(q.left<=0)stop(b);
      else{q.speed=Math.min(5.9,q.left/Math.max(.001,dt))*OFFICE.pixels;q.left-=q.speed*dt/OFFICE.pixels;}
    }
    return q;
  }

  function alarm(name,message){
    if(!run.doors.speaking&&!bossFight())run.router.story(name.toUpperCase(),message,run.seconds);
  }
  function arrive(kind,r,angle){
    for(let n=0;n<10;n++){
      const a=angle+n*2.4,x=hero.x+Math.cos(a)*r,z=hero.z+Math.sin(a)*r;
      if(!room.free(x,z,.42)||!world.visible(hero.x,hero.z,x,z))continue;
      const b=spawnBill(true,kind,x,z,0);
      if(b)return b;
    }
  }
  function promote(id){
    const b=arrive('bill',3.8,-.75);
    if(!b||!room.free(b.x,b.z,.33))return false;
    b.lead=id;b.size=1.48;b.radius=.33;b.guard=.67;
    b.hp=room.workshop?168:drill?64:Math.round(10+hero.level*1.45+b.hp);
    leader={b,born:b.born,max:b.hp,expires:time+17,again:time+.22};
    alarm(id==='audit'?'The Auditor':'Collections',id==='audit'?'Slip between the three marked shots.':'Sidestep the line, then hit back.');
    world.sound('arrival',b.x,b.z);
    return true;
  }
  function reward(b){
    if(leader?.b!==b||leader.born!==b.born)return;
    leader=null;
    next=Math.max(next,time+2.6);
    crew.delete(b);
    const prize=b.lead==='audit'?'pto':'pack';
    if(loot.spawn(prize,b.x,b.z))alarm('Claim approved',prize==='pto'?'Pick up your PTO.':'Grab the Fanny Pack.');
    world.sound('ceremony',b.x,b.z);
    if(!prefs.motion)power.pulse(b.x,b.z,1.65,.34,'teal',.9);
  }
  function retire(){
    if(!leader)return;
    const {b,born}=leader;leader=null;
    if(b.born!==born||!b.lead)return;
    b.lead=null;b.size=1;b.radius=OFFICE.body.billRadius;b.guard=0;
    b.hp=Math.min(b.hp,Math.max(2,OFFICE.bill.hp));b.born=run.seconds;
    crew.delete(b);
  }
  function incident(){
    const zone=room.plan.floorRects.find(f=>hero.x>=f.x0&&hero.x<=f.x1&&hero.z>=f.z0&&hero.z<=f.z1)?.district;
    const home={lobby:'rush',bullpen:'collect',breakroom:'snacks',wellness:'spill',server:'outage',
      conference:'meeting',executive:'audit',parking:'rush'}[zone]||'rush';
    const deck=drill?['collect','outage','audit','rush','spill']:[home,home,'collect','outage','audit','rush','spill'];
    const pump=room.breakables.find(p=>p.id==='water_cooler'&&!p.open&&distance(p)<6&&world.visible(hero.x,hero.z,p.x,p.z));
    const choices=deck.filter(k=>k!==prior&&(k!=='spill'||pump));
    let id=drill?deck[round%deck.length]:choices[Math.floor(Math.random()*choices.length)];
    if(id==='spill'&&!pump)id='snacks';
    if(id==='spill'){
      room.smash(pump,pump.hp);
      alarm('Water main','The flood slows the swarm. Cross it safely.');
    }
    if(id==='snacks'){
      alarm('Sugar rush','Two trays of donuts. Split the gap.');
      for(let i=0;i<6;i++)arrive('snackAttack',4.6+i*.31,i%2?-.25:-1.32);
    }
    if(id==='meeting'){
      alarm('Double booked','Two inboxes. Watch for crossfire.');
      for(const angle of [.78,3.92])arrive('groupChat',3.6,angle);
    }
    if((id==='collect'||id==='audit')&&!promote(id))id='rush';
    if(id==='outage'){
      blackout=3.8;room.extras.trip(blackout);
      alarm('Power cut','Phones are rebooting. Slip past them.');
      world.sound('outage',hero.x,hero.z);
      for(const b of bills)if(active(b)&&['spamCall','groupChat','calendarInvite'].includes(b.kind)){
        if(b.ringing)effects.ring(b,false);
        b.reboot=3;
      }
    }
    if(id==='rush'){
      alarm('Mail rush','Watch both aisles. Leave yourself an exit.');
      for(let i=0;i<5;i++)arrive(i===4?'spamCall':'bill',4.8+i*.3,(i%2?2.5:-.65)+i*.11);
      nextTeam=time+.2;
    }
    mode=prior=id;round++;until=time+4;
    next=time+(drill?(id==='collect'||id==='audit'?10:6.5):38+Math.random()*19);
  }
  function tick(dt){
    time+=dt;blackout=Math.max(0,blackout-dt);scenery();
    if(time>until)mode='';
    if(formation){
      const {chief,born,end}=formation;
      if(!active(chief)||chief.born!==born||held(chief)||chief.elite||chief.lead||
         bossFight()||time>=end||distance(chief)>7)disband();
    }
    if(bossFight()){
      crew.clear();retire();next=Math.max(next,time+7);nextTeam=time+4;return;
    }
    for(const [b,q] of crew)if(!active(b)||q.born!==b.born||(q.role==='side'||q.role==='cut'||q.role==='recoil')&&time>q.end)crew.delete(b);
    if(leader){
      const {b,born}=leader;
      if(b.dying||born!==b.born||!b.lead)leader=null;
      else if(time>leader.expires||distance(b)>10)retire();
      else if(!crew.has(b)&&time>=leader.again&&active(b)){
        leader.again=time+(wind(b)?3.55:.2);
      }
    }
    if(time>=nextPair&&!drill&&room.personality&&!room.rival){
      nextPair=time+(flank()?(room.afterdark?4.4:8):.88);
    }
    if(room.workshop&&round<2){
      if(!leader&&time>(round?8:1.2)&&!run.hold&&!run.doors.speaking&&!room.living?.active){
        const id=round?'collect':'audit';
        if(promote(id)){round++;mode=id;until=time+4;next=time+24;}
      }
      return;
    }
    if(time>=next&&!room.living?.active&&!room.director?.busy&&!room.director?.calm&&!room.chaos?.busy&&!leader&&!run.hold&&!run.doors.speaking&&(drill||!run.swarmActive))incident();
    if(time>=nextTeam&&!room.living?.active&&!room.director?.warning&&!room.director?.calm&&!run.hold)nextTeam=time+(team()?(drill?3.7:6.4):.66);
  }
  function overlay(visible){
    if(!visible){art?.hide();return;}
    art??=officeIncidentArt({room,hero,bills,crew,props,bursts,wet,prefs,ray});
    art.draw(time,blackout,leader);
  }
  return {connect(w){world=w;},tick,steer,distract,converge,get flanks(){return joins;},get diverted(){return diverted;},stop,form,covered,reactToGap,disband,guarding:b=>crew.get(b)?.role==='guard',facing(b){const q=crew.get(b);return q?.role==='guard'?Math.atan2(q.forwardX,q.forwardZ):null;},get formation(){return formation;},reward,reset,save,contact,rupture,cooler,overlay,
    seal(p){
      const inside=a=>Math.abs(a.x-p.x)<p.w/2+.65&&Math.abs(a.z-p.z)<p.d/2+.65;
      if(!props.includes(p)||inside(hero)||bills.some(inside))return;
      p.open=false;p.hp=hp(p);p.ready=time+3.5;pose(p);
    },
    breach(p){if(props.includes(p)&&!p.open){p.hp=0;breakProp(p);}},
    get event(){return mode;},get count(){return round;},get leader(){return leader?.b;},get clock(){return time;},
    get winding(){
      const q=leader&&crew.get(leader.b);
      return q&&(q.role==='fan'||q.role==='wind')?Math.min(1,(time-q.at)/(q.end-q.at)):0;
    }};
}
