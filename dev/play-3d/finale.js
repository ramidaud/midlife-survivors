// Transient combat and rush state. The career never owns rush perks.
function createOfficeFinale({room,hero,prefs,crowd,power}){
  let world,escape,blast,boost,slow,cooldown,dodges;
  const perks=[0,0,0];
  function reset(){
    escape=blast=null;
    boost=slow=cooldown=dodges=0;
    perks.fill(0);
  }
  reset();
  function choosing(){
    const t=room.living.transfer;
    return !!t&&!t.chosen&&room.living.clock>=t.at;
  }
  function choose(i){
    if(!choosing()||![0,1,2].includes(i))return false;
    room.living.transfer.chosen=true;
    perks[i]++;
    world.sound('promotion',hero.x,hero.z);
    return true;
  }
  function dodge(origin){
    if(cooldown>0)return;
    dodges++;cooldown=.8;slow=prefs.motion?0:.3;boost=2.5+perks[2];
    const count=room.personality.bait?.(origin);
    room.specials?.counter?.(origin);
    room.cinema?.dodge(origin);
    room.personality.notice(count?'PERFECT DODGE  /  DECOY':'PERFECT DODGE','+'+(35+25*perks[2])+'% damage  /  '+boost+'s','dodge',6,1.3);
  }
  function evacuate(){
    for(const g of room.gates)if(!g.open)room.openGate(g.id);
    escape={warm:2,remaining:30,metres:0,done:false,auto:false,drop:.4,replan:0,stuck:0};
  }
  function follow(){
    const e=escape;
    if(!e?.route||e.done)return false;
    e.auto=!e.auto;
    if(e.auto)e.route.trace();
    world.sound('signal',hero.x,hero.z,.55);
    return true;
  }
  function steer(input){
    const e=escape;
    if(!e?.auto||e.done)return;
    if(input>.2){e.auto=false;return;}
    const p=e.route.path[0];
    if(!p)return;
    const dx=p.x-hero.x,dz=p.z-hero.z,distance=Math.hypot(dx,dz);
    if(distance>.001)return {dx:dx/distance,dz:dz/distance,distance};
  }
  function tick(dt){
    cooldown-=dt;boost-=dt;
    if(blast&&room.living.clock-blast.at>1.25)blast=null;
    const e=escape;
    if(!e||e.done)return;
    if(!e.route){
      e.warm-=dt;
      if(e.warm>0)return;
      crowd.refresh(true);
      e.route=createLiftRoute(room,hero);
      room.extras.trip(3);
      room.personality.notice('THE GREAT ESCAPE','Follow the arrows to the lobby lift','evacuate',6,3);
    }
    const r=e.route;
    e.remaining=Math.max(0,e.remaining-dt);
    e.stuck=e.auto&&!hero.walking?e.stuck+dt:0;
    e.replan-=dt;
    if(e.stuck>.3||(!e.auto&&e.replan<=0)||(!r.path.length&&e.replan<=0)){
      r.trace();e.replan=.35;e.stuck=0;
    }
    e.metres=r.update();
    const won=Math.hypot(hero.x-r.end.x,hero.z-r.end.z)<.86;
    if(won||!e.remaining){
      e.done=true;e.won=won;e.auto=false;if(won)e.metres=0;
      world.sound(won?'arrival':'outage',hero.x,hero.z);
      room.personality.escaped(won);
      return;
    }
    e.drop-=dt;
    if(e.drop<=0){
      const a=room.living.clock*4.7,x=hero.x+Math.cos(a)*1.65,z=hero.z+Math.sin(a)*1.65;
      room.living.lights.push({x,z,at:room.living.clock,hit:false});
      room.living.rupture(x,z,1.8);
      world.sound('topple',x,z,.45);
      e.drop=.35+.5*e.remaining/30;
    }
  }
  return {reset,tick,choose,dodge,evacuate,follow,steer,perks,connect(w){world=w;},
    hold(b){
      const f=room.living.fight;
      if(f?.b!==b||f.spent)return false;
      b.hp=1;return true;
    },
    burst(b,index){
      blast={x:b.x,z:b.z,index,at:room.living.clock};
      world.sound(['voltage','release','clack','turbine'][index],b.x,b.z,.82);
    },
    scale(dt){
      slow=prefs.motion?0:Math.max(0,slow-dt);
      const u=slow/.3;
      return 1-.69*u*u*(3-2*u);
    },
    get damage(){return (1+.15*perks[0])*(boost>0?1.35+.25*perks[2]:1);},
    get speed(){return 1+.12*perks[1];},
    get window(){return .35+.08*perks[1];},
    get choosing(){return choosing();},get escape(){return escape;},
    get blast(){return blast;},get dodges(){return dodges;}
  };
}
