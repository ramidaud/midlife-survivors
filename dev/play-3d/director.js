// The director changes *future* packs. Existing enemies keep their health,
// routes and speed. Boss holds and authored story waves own their timing.
function createShiftDirector({room,hero,bills,run,power,prefs,bosses,effects,demo,getQuality}){
  const phases=[
    {name:'Build',delay:1.1,pack:1,cap:.88},
    {name:'Crossfire',delay:.91,pack:1.15,cap:1},
    {name:'Surge',delay:.72,pack:1.35,cap:1.1},
    {name:'Breather',delay:2.65,pack:.42,cap:.48}
  ];
  const edges=['T','R','B','L'],durations=demo?[5,5,7,7]:[19,10,11,8];
  const fixtures=room.plan.solids.filter(p=>p.fixture);
  const glass=room.plan.solids.filter(p=>p.fragile==='glass');
  const fires=[],marks=[],impacts=[];
  const distance=(p,q=hero)=>Math.hypot(p.x-q.x,p.z-q.z);
  const visible=(a,b)=>world.visible(a.x,a.z,b.x,b.z);
  let announced,world,phase,elapsed,round,front,pressure,health,loss,rest,clock,nextScene,scene,prelude,entry,
    second,lastShock,finish,dim,heatAt,profile,warningAt;
  const sound=(kind,p=hero,level=1)=>world.sound(kind,p.x,p.z,level);
  const glow=(p,r,color)=>{if(!prefs.motion)power.pulse(p.x,p.z,r,.38,color,.82);};
  function save(){
    return {phase,elapsed,round,front,pressure,rest,clock,nextScene,scene,
      marks:marks.map(p=>({...p})),fires:fires.map(p=>({...p}))};
  }
  function reset(data){
    phase=data?.phase??0;elapsed=data?.elapsed??0;round=data?.round??0;front=data?.front??0;
    pressure=data?.pressure??0;rest=data?.rest??0;clock=data?.clock??0;
    nextScene=data?.nextScene??(demo?3:21);scene=data?.scene??0;
    prelude=entry=profile=null;
    announced=null;health=null;loss=dim=heatAt=0;warningAt=lastShock=-50;finish=second=false;
    marks.length=fires.length=impacts.length=0;
    for(const m of data?.marks||[])marks.push({...m});
    for(const f of data?.fires||[])fires.push({...f});
  }
  function change(n){
    if(n===0)round++;
    phase=n;elapsed=front=0;
    if(n===3)rest=clock+20;
    if(room.living?.active||run.doors.speaking||room.chaos.mission||room.incidents.leader)return;
    if(n===1)run.router.story('CROSSFIRE','Two sides. Keep an aisle open.',run.seconds);
    if(n===2){sound('rush');run.router.story('SURGE','Three fronts. Find the gap.',run.seconds);}
    if(n===3)run.router.story('COFFEE BREAK','Grab the drops while the floor is quiet.',run.seconds);
  }
  function pace(dt){
    let near=0;
    for(const b of bills){
      if(b.dying||b.ghost||b.isBoss)continue;
      const r=(b.x-hero.x)**2+(b.z-hero.z)**2;
      if(r<25)near+=r<5?3:1;
    }
    loss=Math.max(0,loss-dt*.65)+Math.max(0,(health??hero.hp)-hero.hp);
    health=hero.hp;
    const stress=Math.min(1,near/42+loss*.17+Math.max(0,.45-hero.hp/hero.maxHp));
    pressure+=(stress-pressure)*(1-Math.exp(-dt*1.8));
    if(bosses.active||run.hold||run.swarmActive||prelude){
      profile=null;return;
    }
    elapsed+=dt;
    const struggling=loss>=2||pressure>.86||hero.hp<=hero.maxHp*.25;
    if(!demo&&phase!==3&&clock>=rest&&struggling&&elapsed>2)change(3);
    else if(elapsed>=durations[phase]*(demo?1:phase===3?1+pressure*.65:phase===2?1-pressure*.32:1)){
      change((phase+1)%4);
    }
    profile=phases[phase];
  }
  function side(){
    if(!profile||phase===0||phase===3)return '';
    // Reserve a fourth edge. Rotate it each cycle to vary the escape route.
    return edges[(round+(phase===1?2*(front++%2):front++%3))%4];
  }

  function stain(p){
    if(marks.length>=28)marks.shift();
    marks.push({x:p.x,z:p.z,r:p.r*.94});
  }
  function ignite(p,depth=0){
    if(fires.length>=8||room.chaos.wet(p)||fires.some(f=>distance(f,p)<1.04))return;
    fires.push({x:p.x,z:p.z,r:1.22,depth,spread:clock+1.13,end:clock+6.2});
    sound('fire',p,.82);glow(p,1.5,'orange');
    room.combos.heat(p.x,p.z,1.26);
  }
  function nearby(p,r){
    return fixtures.filter(t=>!t.open&&distance(t,p)<=r&&visible(t,p)).sort((a,b)=>distance(a,p)-distance(b,p));
  }
  function fireTick(){
    const heat=clock>=heatAt;
    if(heat)heatAt=clock+.64;
    for(let i=fires.length-1;i>=0;i--){
      const f=fires[i],wet=room.chaos.wet(f);
      if(clock>=f.end||wet){
        if(wet)sound('spill',f,.65);
        stain(f);fires.splice(i,1);continue;
      }
      if(clock>=f.spread&&f.depth<3){
        f.spread=f.end+1;
        const next=nearby(f,3.35).find(t=>!room.chaos.wet(t)&&fires.every(q=>distance(t,q)>1.04));
        if(next)ignite(next,f.depth+1);
        else for(let j=0;j<7;j++){
          const a=j*2.4+f.depth*.64,q={x:f.x+1.69*Math.cos(a),z:f.z+1.69*Math.sin(a)};
          if(room.free(q.x,q.z,.38)&&visible(f,q)&&!room.chaos.wet(q)&&fires.every(t=>distance(t,q)>1.04)){
            ignite(q,f.depth+1);break;
          }
        }
      }
      if(!heat)continue;
      room.combos.heat(f.x,f.z,f.r);
      for(const b of bills)if(world.usable(b)&&distance(f,b)<f.r&&visible(f,b))world.strike(b,2,f.x,f.z,0);
      const piece=nearby(f,1.31)[0];
      if(piece)room.furniture.slam(piece,'casserole');
    }
  }
  function spot(angle,r){
    for(let j=0;j<12;j++){
      const a=angle+j*2.4,p={x:hero.x+r*Math.cos(a),z:hero.z+r*Math.sin(a)};
      if(room.free(p.x,p.z,.45)&&visible(hero,p))return p;
    }
    return {x:hero.x,z:hero.z};
  }
  function transform(id){
    if(id===0){
      room.extras.trip(3.15);sound('outage');
      for(const b of bills)if(world.usable(b)&&['spamCall','groupChat','calendarInvite'].includes(b.kind)){
        if(b.ringing)effects.ring(b,false);
        b.reboot=3.15;
      }
      run.router.story('GRID FAILURE','Phones offline. Move through the gap.',run.seconds);
    }else if(id===1){
      const p=spot(-1.55,1.9);
      room.chaos.flood(p.x,p.z,2.7,9);sound('water',p);glow(p,2.7,'blue');
      run.router.story('BURST PIPE','Charge the flood with Reply-All.',run.seconds);
    }else{
      const p=nearby(hero,4.4).find(t=>!room.chaos.wet(t))||spot(1.43,3.1);
      ignite(p);
      run.router.story('PAPER FIRE','Lure Bills into the flames. Water stops the spread.',run.seconds);
    }
  }

  // Three seconds of warning. The music stays on its bar clock during the cut.
  function warn(kind){
    if(prelude||bosses.active||announced===kind)return;
    announced=kind;
    room.personality?.incoming(kind);
    prelude=kind;warningAt=clock;profile=null;
    sound('lockdown');room.extras.trip(1.25);
    // The manager's security panel can close briefly, but only over clear
    // floor. Never lock a district, an exit or an occupied doorway.
    if(kind==='performanceReview'){
      const panel=glass.find(p=>p.w>4&&distance(p)>2.1&&distance(p)<5.6);
      if(panel)room.incidents.seal(panel);
    }
    run.router.alarm({badge:OFFICE.bosses[kind].name.toUpperCase(),text:'INCOMING'},run.seconds,true);
  }
  function breach(b,kind){
    if(kind!=='performanceReview')return false;
    const panes=glass.filter(p=>distance(p)>=2.1&&distance(p)<5.6).sort((p,q)=>distance(p)-distance(q));
    for(const p of panes){
      if(!p.open)room.incidents.breach(p);
      // Shift along the pane toward the screen centre for portrait cameras.
      const shift=Math.min(p.w*.32,Math.max(-p.w*.32,(hero.x+hero.z-p.x-p.z)*.38));
      for(const x of [p.x+shift,p.x]){
        if(distance({x,z:p.z})<2.1||!room.free(x,p.z,.46)||!world.visible(hero.x,hero.z,x,p.z))continue;
        b.x=x;b.z=p.z;return true;
      }
    }
    return false;
  }
  function shock(p,r,count){
    const parts=nearby(p,r);
    for(const q of parts.slice(0,count))room.furniture.slam(q,'chair');
    for(const pane of glass)if(!pane.open&&distance(pane,p)<r&&visible(p,pane)){
      room.incidents.breach(pane);break;
    }
  }
  function burst(p,r,ink){
    impacts.push({x:p.x,z:p.z,r,ink,at:clock});
    if(impacts.length>5)impacts.shift();
    glow(p,r,'orange');
  }
  function arrive(b){
    prelude=null;entry={x:b.x,z:b.z,at:clock,kind:b.kind};
    finish=second=false;
    burst(b,2.9,0xffb67a);sound('shatter',b);
    shock(b,2.75,3);
  }
  function movingBoss(b){
    if(clock-lastShock<.48)return;
    lastShock=clock;shock(b,1.6,2);
  }
  function battle(b,frac){
    if(b.dying){
      if(!finish){
        finish=true;sound('release',b);
        burst(b,4.2,0xffda7b);shock(b,4.25,6);
      }
      return;
    }
    if(!second&&frac<=.5){
      second=true;
      sound('overtime',b);
      burst(b,2.6,0xf87561);shock(b,3.3,4);
      if(b.kind==='performanceReview')run.router.alarm({badge:'FINAL NOTICE',text:'Sidestep the five memos.'},run.seconds,true);
      const p=spot(1.4,2.3);
      if(['holidayParty','allHands','goldWatch'].includes(b.kind)){
        room.chaos.flood(p.x,p.z,2.55,8);sound('water',p);
      }else ignite(p);
    }
  }
  function end(){
    prelude=entry=null;second=finish=false;
    phase=3;elapsed=0;rest=clock+18;profile=phases[3];
    nextScene=Math.max(nextScene,clock+12);
  }
  function tick(dt){
    clock+=dt;
    if(prelude&&clock-warningAt>8)prelude=null;
    pace(dt);fireTick();
    while(impacts.length&&clock-impacts[0].at>1.12)impacts.shift();
    let target=fires.length?.14:0;
    if(bosses.active&&!finish)target=second?.43:.26;
    if(prelude)target=.69;
    dim+=(target-dim)*(1-Math.exp(-dt*5));
    if(clock>=nextScene&&!room.living?.active&&!prelude&&!bosses.active&&!run.hold&&!run.doors.speaking&&!room.incidents.leader&&!room.incidents.event&&!room.chaos.mission){
      const slot=scene++%3;
      transform(room.paths?.order('scenes',slot)??slot);
      nextScene=clock+(demo?5.7:36+Math.random()*14);
    }
  }
  return {connect(w){world=w;},save,reset,tick,side,warn,breach,arrive,battle,movingBoss,end,
    fires,marks,impacts,demo,getQuality,get time(){return clock;},get entry(){return entry;},
    get profile(){return profile;},get phase(){return phases[phase].name;},
    get warning(){return prelude;},get second(){return second&&!finish;},
    get busy(){return !!prelude||demo&&!bosses.beaten.length;},
    get calm(){return profile===phases[3];},get surge(){return profile===phases[2];},
    get dim(){return dim;},get alert(){return !!prelude||!!entry&&!finish;}};
}
