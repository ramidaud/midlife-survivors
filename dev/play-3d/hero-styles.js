// Hero play styles in 3D (Dec 16). Numbers live in data.js (OFFICE.heroStyles); plan: docs/plans/hero-play-styles.md.
// Each hero has a body (health, speed, reach), one habit that changes how you move, and favorite weapons.
//   Artie, Clocked In: errands finish 40% faster, and standing still 2 s steadies his hands (weapons 10% faster).
//   Dale, Breakaway: running the same way builds speed; at full speed he shoulders small enemies aside.
//   Marisol, Office Hours: four promotion cards, gems worth 10% more.
//   Ben, Reboot: one free restart with a shockwave, and placed weapons last longer.
// Body numbers are set once when a fresh shift starts and are saved with it. Habits read hero.who every frame.
window.createHeroStyle=function({hero,run,power,room,bills,effects,pixels}){
  const H=OFFICE.heroStyles, style=()=>H[hero.who]||H.officeWorker;
  let charge=0,hx=0,hz=0,trailAt=0,callAt=-1e9,still=0,clock=0;

  // A fresh shift: body, starting weapon. A resumed shift keeps what it saved.
  function fresh(deck){
    const S=style();
    hero.maxHp=Math.max(4,hero.maxHp+(S.hpAdd||0));hero.hp=hero.maxHp;
    hero.speed=Math.round(hero.speed*(S.speed||1));
    hero.magnet=Math.round(hero.magnet*(S.magnet||1));
    hero.cd*=S.cd||1;
    hero.xpMult=(hero.xpMult||1)*(S.xp||1);
    hero.revives=(hero.revives||0)+(S.reboots||0);
    if(S.gadgetLife){hero.stickyMs=Math.round(hero.stickyMs*S.gadgetLife);hero.thermoFreezeMs=Math.round(hero.thermoFreezeMs*S.gadgetLife);}
    if(S.start)deck.give(S.start,1);
  }
  // Every shift, fresh or resumed: the habit flags (never saved, they follow the hero).
  function begin(){
    const S=style();
    charge=hx=hz=0;still=0;hero.steady=false;
    hero.errandSpeed=S.errandSpeed||1;
    hero.cards=S.cards||3;
    if(S.gadgetLife)hero.casLife*=S.gadgetLife; // not saved, so it's set again every shift
  }
  const level=()=>{const B=style().breakaway;return B?Math.max(0,Math.min(1,(charge-B.buildAfter)/(B.fullAt-B.buildAfter))):0;};
  const full=()=>{const B=style().breakaway;return !!B&&charge>=B.fullAt;};

  // Called every frame from input(). dx, dz: the world direction you're pushing (0, 0 when you aren't). Returns a speed multiplier.
  function move(dt,dx,dz){
    clock+=dt;
    const S=style();
    // Clocked In: steady hands after standing still. cd is a multiplier, so it comes off cleanly when he moves.
    if(S.steadyAfter){
      still=hero.walking?0:still+dt;
      const want=still>=S.steadyAfter;
      if(want!==hero.steady){
        hero.steady=want;
        hero.cd*=want?S.steadyCd:1/S.steadyCd;
        if(want)power.pulse(hero.x,hero.z,.9,.5,'sage',.55);
      }
    }
    const B=S.breakaway;
    if(!B)return 1;
    const wasFull=full();
    if(dx||dz){
      const same=(hx||hz)?dx*hx+dz*hz:1; // 1 = same way, 0 = right angle, -1 = U-turn
      charge=same>=B.turn?Math.min(B.fullAt,charge+dt):Math.max(0,charge-dt*B.lose*2);
      hx=hx*.85+dx*.15;hz=hz*.85+dz*.15;const l=Math.hypot(hx,hz)||1;hx/=l;hz/=l; // the heading follows a gentle curve
    }else charge=Math.max(0,charge-dt*B.lose);
    const lv=level();
    // A footstep trail while the run builds (one ring at a time, in the shared power-up batch).
    if(lv>0&&hero.walking&&clock>=trailAt){trailAt=clock+.12;power.pulse(hero.x-hx*.3,hero.z-hz*.3,.22+.22*lv,.45,'slate',.25+.35*lv);}
    if(full()&&!wasFull&&run.seconds-callAt>B.calloutGap){
      callAt=run.seconds;
      const lines=['Coach is doing laps again.','On your left!','Full sprint. Small Bills bounce off.','Hustle! Nothing small can stop him now.'];
      run.router.story('BREAKAWAY',lines[Math.floor(Math.random()*lines.length)],run.seconds);
    }
    return 1+B.bonus*lv;
  }
  // Breakaway at full speed: a small enemy that touches Dale gets shouldered aside instead of hurting him.
  function bump(b){
    const B=style().breakaway;
    if(!B||!full()||!b||b.x===undefined||b.isBoss||b.boss||b.attackDamage)return false;
    const dx=b.x-hero.x,dz=b.z-hero.z,d=Math.hypot(dx,dz)||1;
    if(b.stagger>0&&b.staggerBorn===b.born)return true; // already flying
    b.stagger=B.stagger;b.staggerBorn=b.born;b.sx=dx/d*B.push/pixels;b.sz=dz/d*B.push/pixels;
    if(room.reactions)room.reactions.hit(b,dx/d,dz/d);
    return true;
  }
  function hit(){charge=0;}
  // Reboot: Ben's free restart clears the floor around him.
  function revived(){
    const S=style();
    if(!S.reboots)return;
    power.pulse(hero.x,hero.z,S.rebootRadius,.6,'teal',.7);
    for(const b of bills){
      if(b.dying||b.boss||b.isBoss)continue;
      const dx=b.x-hero.x,dz=b.z-hero.z,d=Math.hypot(dx,dz);
      if(d>S.rebootRadius)continue;
      run.pay(b);effects.defeat(b);b.kx=(d?dx/d:1)*3;b.kz=(d?dz/d:0)*3;
    }
    run.router.story('REBOOT','Have you tried turning it off and on again? Ben has.',run.seconds);
  }
  // A shift save keeps the cd without the steady bonus, so resuming never keeps it for free.
  const savedCd=()=>hero.steady?hero.cd/style().steadyCd:hero.cd;
  return {fresh,begin,move,bump,hit,revived,savedCd,level,full,style};
};
