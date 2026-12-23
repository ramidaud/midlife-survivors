// Furniture pays once per location per shift. Keep rewards separate from
// ordinary coins and XP so a checkpoint never rolls the same drawer twice.
function createOfficeFallout({room,hero,run,prefs,power}){
  let curtain=null;
  const paid=new Set(),drops=[],kick={x:0,z:0};
  let world,time,files,count,cabinet,thump,finish;
  const distance=(p,q=hero)=>Math.hypot(p.x-q.x,p.z-q.z);
  const visible=(p,q=hero)=>world.visible(p.x,p.z,q.x,q.z);
  function reset(s){
    curtain=null;time=0;files=s?.files||0;count=s?.count||0;
    paid.clear();for(const id of s?.paid||[])paid.add(id);
    drops.length=0;for(const p of s?.drops||[])drops.push({...p});
    clearFloor();
  }
  function clearFloor(){
    cabinet=thump=null;finish=-10;kick.x=kick.z=0;
  }
  function save(){return {files,count,paid:[...paid],drops:drops.map(p=>({...p}))};}
  function collect(p){
    let label,detail;
    count++;
    if(p.kind==='file'&&files<3){
      files++;label='Gold file';detail='+'+files*8+'% weapon damage this shift';
      world.sound('promotion',hero.x,hero.z,.94);
    }else if(p.kind==='coffee'){
      const hp=Math.min(2,hero.maxHp-hero.hp);
      hero.hp+=hp;hero.mercy=Math.max(hero.mercy||0,2);
      label='Espresso';detail=(hp?'+'+hp+' HP   ·   ':'')+'2s protection';
      world.sound('spill',hero.x,hero.z,.7);world.sound('ceremony',hero.x,hero.z,.58);
    }else{
      const before=run.ledger.total;
      run.ledger.collect(p.kind==='file'?14:6,run.age);
      label='Petty cash';detail='+'+(run.ledger.total-before)+' coins';
      world.sound('cash',hero.x,hero.z,.95);
    }
    room.personality.notice(label,detail,'reward',3,1.65);
    if(!prefs.motion)power.pulse(hero.x,hero.z,.91,.26,p.kind==='file'?'orange':'blue',.69);
  }
  function drop(p,kind){
    if(drops.length>=12)drops.shift();
    drops.push({x:p.x,z:p.z,age:0,kind});
    world.sound('clack',p.x,p.z,.74);
  }
  function salvage(p){
    const key=p.x+'/'+p.z;
    if(paid.has(key))return;
    paid.add(key);
    if(p.fixture?.kind!=='desk'&&paid.size>1&&Math.random()>.32)return;
    const roll=Math.random();
    drop(p,roll<.08?'file':roll<.48?'coffee':'cash');
  }
  function open(p){
    p.broken=time;world.sound('shatter',p.x,p.z,.76);
    drop(p,p.kind);
  }
  function contact(x,z,r,fx,fz){
    const p=cabinet;
    if(!p||p.broken!=null||p.ready>time||!floorIntersection(p,x,z,fx,fz,r)||!visible(p))return;
    p.ready=time+.23;
    if(--p.hp<=0)open(p);
    else world.sound('stamp',p.x,p.z,.65);
  }
  function setup(f){
    f.drawer=true;
    for(let i=0;i<20;i++){
      const a=2.4*i-.2,x=hero.x+Math.cos(a)*1.44,z=hero.z+Math.sin(a)*1.44;
      const p={x,z,w:.67,d:.55,hp:3,ready:time,kind:['cash','coffee','file','coffee'][f.index]};
      if(!room.free(x,z,.43)||!visible(p)||room.specials?.traps.some(t=>distance(p,t)<2.2)||
        room.chaos?.stations?.some(t=>distance(p,t)<1.94))continue;
      cabinet=p;break;
    }
  }
  // At overload the pipes rupture in a connected line from the boss.
  // Existing controls and lightning weapons can energize the water early.
  function overload(f){
    f.sprayed=true;
    const b=f.b,a=Math.atan2(hero.z-b.z,hero.x-b.x);
    room.extras.trip(3.7);
    world.sound('outage',b.x,b.z,.86);world.sound('water',b.x,b.z,.8);
    let prev=b;
    for(let i=0;i<3;i++){
      let next;
      for(const da of [0,.68,-.68,1.28,-1.28]){
        const p={x:prev.x+Math.cos(a+da)*(i?1.68:.1),z:prev.z+Math.sin(a+da)*(i?1.68:.1)};
        if(room.free(p.x,p.z,.17)&&visible(p,prev)){next=p;break;}
      }
      if(!next)break;
      const pool=room.chaos.flood(next.x,next.z,1.1,5.3);
      pool.emergency=true;
      if(!i)pool.spark=pool.at+1;
      prev=next;
    }
    if(cabinet&&cabinet.broken==null)open(cabinet);
    room.personality.notice('Power failure','Lure enemies through charged water.','pa',2,2);
  }
  function bow(b,index){
    finish=time;
    curtain={x:b.x,z:b.z,index,at:time,burst:false};
    if(!prefs.motion)power.pulse(b.x,b.z,1.9,.35,['blue','teal','orange','orange'][index],.83);
  }
  function impact(b){
    const boss=b.isBoss||b.lead==='department';
    if(boss)finish=time;
    if(prefs.motion||(!boss&&(distance(b)>5||thump&&time-thump.at<.48)))return;
    const k=(boss?.26:.085)/(distance(b)||1);
    thump={x:(hero.x-b.x)*k,z:(hero.z-b.z)*k,at:time,length:boss?.34:.18};
  }
  function tick(dt){
    time+=dt;
    if(curtain){
      const c=curtain,age=time-c.at;
      if(age>=.26&&!c.burst){
        c.burst=true;
        // The second impact uses the regular furniture gates, including
        // the greater resistance of desks. Keep live combat out of replays.
        if(!room.rival){
          room.furniture?.contact?.(['replyAll','thermo','chair','coffee'][c.index],c.x,c.z,2.65);
          room.combos?.paper?.(c.x,c.z);
        }
        if(!prefs.motion)power.pulse(c.x,c.z,3.8,.46,'teal',.65);
      }
      if(age>=1.4)curtain=null;
    }
    const f=room.living.fight;
    if(f&&!run.hold&&!run.doors.speaking){
      if(!f.drawer&&room.personality.demo)setup(f);
      if(!f.sprayed&&(room.living.clock-f.at>=3.15||f.b.hp<=f.max*.58))overload(f);
    }
    const u=thump?(time-thump.at)/thump.length:1;
    const k=u>=1||prefs.motion?0:Math.sin(u*Math.PI*1.65)*(1-u)**2*1.8;
    kick.x=k?thump.x*k:0;kick.z=k?thump.z*k:0;
    for(let i=drops.length-1;i>=0;i--){
      const p=drops[i],d=distance(p);p.age+=dt;
      if(p.age>16){drops.splice(i,1);continue;}
      if(p.age<.86||d>3.25||!visible(p))continue;
      if(d<.31){drops.splice(i,1);collect(p);continue;}
      const step=Math.min(1,dt*5.8/d);
      p.x+=(hero.x-p.x)*step;p.z+=(hero.z-p.z)*step;
    }
  }
  return {bow,get curtain(){return curtain;},reset,save,contact,salvage,tick,impact,kick,drops,connect(w){world=w;},
    travel(){curtain=null;for(const p of drops)collect(p);drops.length=0;clearFloor();},
    get cabinet(){return cabinet;},get time(){return time;},
    get count(){return count;},get files(){return files;},get finale(){return time-finish<.86;}};
}
