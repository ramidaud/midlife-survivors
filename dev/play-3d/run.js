// Step 6. Midlife uses active seconds for combat and a separately scaled age clock.
// TODO bosses: Performance Review 45, New Boss 48, Holiday Party 52, Reorg 56,
// All-Hands 60, Gold Watch 63.5. Retirement ends the run directly.
window.createRun=function({params,hero,bills,reserve,room,crowd,test,achieve=()=>{},endAge=OFFICE.endAge}) {
  const {secondsPerYear,spawn:{waves},body,overdue,deaths,intensity:I}=OFFICE;
  const diag=params.get('diag')==='1', requested=Number(params.get('age'));
  let start=diag || (test&&!params.has('age')) ? 44 :
    Number.isFinite(requested) ? Math.max(40,Math.min(endAge,requested)) : 40;
  const speed=Number(params.get('speed'));
  const rate=Number.isFinite(speed)&&speed>0 ? speed : 1;
  let elapsedOffset=0,slowUntil=0,nextBirthday=41;
  const random=room.rival?.random||Math.random;
  let dealt=0,taken=0;
  // Only three incoming hits. Keep plain values so a reused enemy slot
  // cannot change a prior hit or pin a scene in a saved shift.
  const recentHits=[];
  function recordHurt(hp,b={}){
    if(room.rival?.result||!Number.isFinite(hp)||hp<=0)return;
    taken+=hp;
    const boss=room.living?.fight;
    const department=b.department??(boss?.b===b?boss.index:null);
    const kind=department!=null?'department':b.reason==='blast'?'blast':
      b.kind==='spamCall'&&b.charge?'charge':b.reason==='chat bubble'?'bubble':b.kind||'bill';
    const phase=b.stage??(b.lead==='department'?-1:0);
    if(recentHits.length>=3)recentHits.shift();
    recentHits.push({kind,department,phase,hp,at:Math.floor(seconds)});
  }
  // Outgoing damage only needs totals. The last slot covers floor
  // hazards, instant clears and unclassified damage from older saves.
  const sources=['coffee','joke','no','remote','cell','pod','casserole','phones','chair','replyAll','ooo','sticky','thermo','cooler','toner','office'];
  const damage=new Float64Array(sources.length);
  function recordHit(before,after,kind){
    if(room.rival?.result||!(before>0)||!Number.isFinite(before)||!Number.isFinite(after))return;
    const amount=Math.max(0,before-Math.max(0,after));
    const index=sources.indexOf(kind);
    damage[index<0?damage.length-1:index]+=amount;
    dealt+=amount;
  }
  function breakdown(){
    // Round the running sum so displayed weapon points always add to the total.
    let sum=0;
    return sources.map((id,i)=>{
      const points=Math.round(sum+damage[i])-Math.round(sum);
      sum+=damage[i];
      return {id,points};
    }).filter(row=>row.points).sort((a,b)=>b.points-a.points);
  }
  let age=start, seconds=0, paid=0, next=0, wave=0;
  let ledger=createLedger(start,hero);
  // Step 13: while a boss is up the swarm thins (its BOSS_ATTACKS swarm block), events wait.
  let hold=null, bosses=null, sides=null; // sides: the Reorg's New Org Chart (T, B, L, R screen edges)
  function curve(table) {
    for (let i=1;i<table.length;i++) {
      const a=table[i-1],b=table[i];
      if (age<=b[0]) return a[1]+(b[1]-a[1])*(age-a[0])/(b[0]-a[0]);
    }
    return table[table.length-1][1];
  }
  function updateWave() {
    while (waves[wave+1] && age>=waves[wave+1].minAge) wave++;
  }
  updateWave();
  function roll() {
    const mix=waves[wave].mix;
    let total=0;
    for (let i=0;i<mix.length;i++) total+=mix[i][1];
    let ticket=random()*total;
    for (let i=0;i<mix.length;i++) if ((ticket-=mix[i][1])<=0) return hold&&hold.pauseKinds.includes(mix[i][0]) ? 'bill' : mix[i][0];
    return 'bill';
  }
  function init(b,kind) {
    if (room.reactions) room.reactions.reset(b);
    b.role='';b.call=b.flag=b.order=b.flee=b.press=0;
    b.kind=kind; b.reboot=0; b.isBoss=false; b.offscreen=false;
    const stats=OFFICE[kind], years=age-40;
    b.fee=kind==='lateFee';
    b.hp=Math.max(1,Math.round((OFFICE.balance.hp[kind]??stats.hp)*(1+years*.09)*(1+(hero.level-1)*.10)));
    const NH=OFFICE.bill.newHire; // New Hire Orientation: softer Bills, so fewer go overdue and split into Late Fees
    if(kind==='bill'&&hero.newHire&&age<NH.billHpUntilAge)b.hp=Math.min(b.hp,NH.billHp);
    b.speed=Math.round(stats.speed*(1+Math.min(.8,years*.012)));
    b.size=stats.size/OFFICE.bill.size;
    b.radius=body.billRadius*b.size;
    b.px=b.x; b.pz=b.z; b.phase=random();
    b.dying=false; b.t=0; b.flash=0; b.roll=0; b.kx=0; b.kz=0; b.born=seconds;b.burnUntil=0;b.lead=null;b.elite=null;b.aimPing=null;
    b.popAt=b.fee || kind==='snackAttack' ? .16 : OFFICE.mix.pop*(room.defeatTwirl?1.9:1); // Dec 25: a touch longer so the hop reads
    b.stagger=0; b.lunge=0;
    b.ghost=b.typing=b.ringing=false;
    b.conga=false; b.tint=null; b.guard=0; b.unbeatable=false; b.wind=null; b.attackDamage=undefined; // step 13: a recycled conga dancer or boss slot starts clean
    b.charge=kind==='calendarInvite';
    b.spent=false;b.offset=b.phase*2*Math.PI;
    b.life=0; b.stride=b.speed;
    b.angle=Math.atan2(hero.z-b.z,hero.x-b.x);
    b.orbit=Math.hypot(hero.x-b.x,hero.z-b.z);
    b.nextPing=OFFICE.groupChat.fireEveryMs*(.5+.5*b.phase);
  }
  // Maintain the selected 50/50 stress mix even after uneven kills.
  const mixed=test && (params.get('donut')==='1'?'snackAttack':
    params.get('spam')==='1'?'spamCall':
    OFFICE[params.get('villain')]?params.get('villain'):null); // Dec 16: ?villain=lateFee stress mix
  function kindForSpawn() {
    if (mixed) {
      let count=0;
      for (const b of bills) if (b.kind===mixed) count++;
      return count*2<bills.length ? mixed : 'bill';
    }
    return test && age===44 && bills.length%3===0 ? 'lateFee' : roll();
  }
  function spawn(b,kind) {
    init(b,kind);
    if (mixed && kind==='spamCall') b.life=random()*(OFFICE.spamCall.ringAfterMs+OFFICE.spamCall.ringPauseMs);
    if (test) b.born-=random()*(b.fee ? 6 : overdue.overdueAfterMs/1000);
  }
  const {camera,bounds}=room, S=Math.SQRT1_2;
  const elevation=OFFICE.view.elevation*Math.PI/180,sin=Math.sin(elevation),cos=Math.cos(elevation);
  // Step 6: test the actual footprint and route before committing a slot.
  function spawnBill(cx,cz,visible,kind=kindForSpawn(),x,z,spread=0) {
    if(kind==='mixed')kind=roll();
    const b=reserve.pop();
    if (!b) return;
    const radius=body.billRadius*OFFICE[kind].size/OFFICE.bill.size;
    // Pick a point just outside one screen edge, then invert the iso projection.
    const pad=visible ? -body.bill/2 : body.bill;
    const edge=!visible&&!sides&&x===undefined&&room.director?.side();
    for (let n=0;n<100;n++) {
      if (x!==undefined && n<40) {
        const jitter=spread+n*.06;
        b.x=x+(random()*2-1)*jitter; b.z=z+(random()*2-1)*jitter;
        if (Math.hypot(hero.x-b.x,hero.z-b.z)<1.6) continue;
      } else {
        let u=random()*2-1,v=random()*2-1;
        if (!visible) {
          // Keep each wave on one front. If blocked, try adjacent edges in order.
          const {fronts,frontSeconds}=OFFICE.balance;
          const s=sides ? sides[Math.floor(random()*sides.length)] :
            n<25&&edge||fronts[(Math.floor(seconds/frontSeconds)+Math.floor(n/25))%fronts.length];
          if (s==='L'||s==='R') u=s==='L'?-1:1;
          else v=s==='T'?-1:1;
        }
        u*=camera.right+pad;
        v=(v*(camera.top+pad)-body.hero*.44*cos)/sin;
        b.x=cx+(u-v)*S; b.z=cz+(u+v)*S;
      }
      if (b.x<bounds.x0 || b.x>bounds.x1 || b.z<bounds.z0 || b.z>bounds.z1 || !crowd.reachable(b,radius)) continue;
      spawn(b,kind);
      if(!visible)room.personality?.hire(b);
      b.face=Math.atan2(hero.x-b.x,hero.z-b.z);
      bills.push(b); return b;
    }
    reserve.push(b);
  }
  function testAge(value) {
    if (!diag || age===value) return;
    age=value; wave=0; updateWave();
    for (let i=0;i<bills.length;i++) {
      const b=bills[i],kind=age===44 && i%3===0 ? 'lateFee' : roll();
      if (b.isBoss) continue;
      if (room.free(b.x,b.z,body.billRadius*OFFICE[kind].size/OFFICE.bill.size)) spawn(b,kind);
      else init(b,'bill');
    }
    for (const p of hero.pings) p.left=0;
  }
  function split(b) {
    let other;
    if (test) {
      for (let i=0;i<bills.length;i++) {
        const a=bills[i];
        if (a!==b && !a.dying) {other=a;if (a.fee) break;}
      }
    } else other=reserve.pop();
    if (!other) return;
    if (!test) bills.push(other);
    other.x=b.x; other.z=b.z; other.face=b.face;
    achieve('split');
    init(b,'lateFee'); init(other,'lateFee');
    room.move(b,b.radius,-.32,-.32);
    room.move(other,other.radius,.32,.32);
  }
  const router=createMessageRouter();
  let doors=createDoorStories(room,crowd,hero,start,test,diag,router);
  let swarms=createSwarms(room,hero,router,achieve);
  let nextEvent=curve(I.eventEveryMsByAge)/1000;
  function tick(dt,spawnBill) {
    seconds+=dt;
    if (!test) {
      const elapsed=elapsedOffset+seconds*rate,regular=Math.max(0,OFFICE.endAge-start)*secondsPerYear;
      age=Math.min(endAge,start+Math.min(elapsed,regular)/secondsPerYear+
        Math.max(0,elapsed-regular)/OFFICE.lateSecondsPerYear);
      while(nextBirthday<=age)achieve('age',{age:nextBirthday++});
      ledger.tick(age,seconds);
      updateWave();
    }
    // Refresh before spawning. On a jump to 65 finish any outstanding slides first.
    doors.tick(age,seconds,spawnBill,!test && age>=endAge);
    if (!test && age>=endAge) return true;
    const birthday=Math.max(0,(overdue.overdueEarlyUntilAge-age)*secondsPerYear/rate);
    for (let i=bills.length-1;i>=0;i--) {
      const b=bills[i];
      if (b.dying || b.isBoss) continue;
      if (mixed) {
        // Recycle completed dashes for sustained stress without changing real waves.
        if (b.kind==='spamCall' && b.spent) init(b,b.kind);
        continue;
      }
      const life=seconds-b.born;
      if (b.fee && test && life>=6) {
        const kind=roll();
        if (room.free(b.x,b.z,body.billRadius*OFFICE[kind].size/OFFICE.bill.size)) init(b,kind);
        continue;
      }
      if (b.kind!=='bill'||b.lead||b.elite) continue;
      const left=Math.min(overdue.overdueEarlyMs/1000-life,
        Math.max(birthday,overdue.overdueAfterMs/1000-life));
      if (left<=0) split(b);
      else if (left<.32) b.roll=.16*Math.sin(left*70);
    }
    if (test) return false;
    swarms.tick(seconds);
    const director=room.director;
    director?.tick(dt);
    if(room.rival){
      room.rival.waves(seconds,(kind,x,z)=>{
        if(bills.length<48)spawnBill(false,kind,hero.x+x,hero.z+z,.2);
      });
      return false;
    }
    if (elapsedOffset+seconds*rate>=nextEvent) {
      // A held swarm checks again every 5 s (MSG_PACING.swarmRetryMs).
      if ((hold && hold.pauseEvents)||director?.warning||director?.calm||director?.busy) nextEvent=elapsedOffset+seconds*rate+5;
      else {
        nextEvent=elapsedOffset+seconds*rate+curve(I.eventEveryMsByAge)/1000;
        swarms.fire(age,seconds,spawnBill,reserve.length);
      }
    }
    if (director?.warning||seconds<next) return false;
    const pace=director?.profile;
    const cur=waves[wave], after=waves[wave+1], levels=hero.level-1;
    const blend=(age-cur.minAge)/(after.minAge-cur.minAge);
    const delay=(cur.everyMs+(after.everyMs-cur.everyMs)*blend)*(hold ? hold.spawnDelayMult : pace?.delay??1);
    next=Math.max(next,seconds-dt)+Math.round(delay*Math.max(.45,1-levels*I.spawnFasterPerLevel))/1000;
    const cap=Math.round(curve(I.maxOnScreenByAge)*(hold ? hold.maxOnScreenMult : pace?.cap??1));
    const pack=Math.max(1,Math.round((Math.round(curve(I.packSizeByAge))+Math.floor(levels*I.packPerLevel))*(hold ? hold.packSizeMult : pace?.pack??1)));
    let anchor;
    for (let i=0;i<pack && bills.length<cap;i++) {
      if (!anchor) anchor=spawnBill(false);
      else spawnBill(false,roll(),anchor.x,anchor.z,.625);
    }
    return false;
  }
  // Step 7. Score the existing run with the Midlife year, payoff and clear rules.
  let year=-1,yearPaid=0,points=0;
  function save(out){
    Object.assign(out,{start,age,endAge,seconds,elapsed:elapsedOffset+seconds*rate,paid,
      next,wave,year,yearPaid,points,slowUntil,nextBirthday,nextEvent,dealt,taken,recentHits:recentHits.slice(),damage:Array.from(damage)});
    ledger.save(out.ledger);doors.save(out.doors);out.swarms=swarms.save();
    if(room.extras)out.extras=room.extras.save();
    if (bosses) out.bosses=bosses.save();
  }
  function restore(s){
    dealt=Number.isFinite(s.dealt)&&s.dealt>0?s.dealt:0;
    damage.fill(0);
    if(Array.isArray(s.damage)&&s.damage.length===damage.length&&
       s.damage.every(n=>Number.isFinite(n)&&n>=0)&&Math.abs(s.damage.reduce((a,b)=>a+b,0)-dealt)<1e-5)
      damage.set(s.damage);
    else damage[damage.length-1]=dealt;
    recentHits.length=0;
    if(Array.isArray(s.recentHits))for(const h of s.recentHits.slice(-3)){
      if(!h||typeof h.kind!=='string'||h.kind.length>48||!Number.isFinite(h.at)||h.at<0||
         !Number.isFinite(h.hp)||h.hp<=0)continue;
      recentHits.push({kind:h.kind,hp:h.hp,at:Math.floor(h.at),phase:Number.isInteger(h.phase)?h.phase:0,
        department:Number.isInteger(h.department)?h.department:null});
    }
    taken=Number.isFinite(s.taken)&&s.taken>0?s.taken:0;
    ({start,age,endAge,seconds,paid,next,wave,year,yearPaid,points,slowUntil,nextBirthday,nextEvent}=s);
    // Preserve scaled age even if the testing speed changes across a reload.
    elapsedOffset=s.elapsed-seconds*rate;
    ledger=createLedger(start,hero);ledger.restore(s.ledger);
    room.extras?.restore(s.extras);
    doors.restore(s.doors,age);swarms.restore(s.swarms);
    if (bosses) bosses.restore(s.bosses,age);
  }
  function repopulate(spawnBill){
    const pack=Math.round(curve(I.packSizeByAge))+Math.floor((hero.level-1)*I.packPerLevel);
    for(let i=0;i<pack;i++)spawnBill(false,roll());
  }
  return {save,restore,repopulate,router,recordHit,breakdown,
    recordHurt,get recentHits(){return recentHits;},
    get dealt(){return Math.round(dealt);},get taken(){return Math.round(taken);},
    attachBosses(api){bosses=api;}, setHold(h){hold=h;}, get hold(){return hold;}, setSides(s){sides=s;}, get sides(){return sides;}, get start(){return start;}, get endAge(){return endAge;},
   get ledger(){return ledger;},get endAge(){return endAge;},setEndAge(value){endAge=value;},tick,spawnBill,init,testAge,get doors(){return doors;},get age(){return age;},
    get swarmActive(){return swarms.active;},
    get seconds(){return seconds;},get paid(){return paid;},
    scoreParts(){return {time:(age-start)*1000,defeats:points,coins:5*(ledger.total+ledger.tapered),perks:hero.score||0,retirement:age>=endAge?25000:0};},
    get score(){return Math.round((age-start)*1000+points+5*(ledger.total+ledger.tapered)+(hero.score||0)+(age>=endAge?25000:0));},
    result(killer){
      if (!killer) return 'You made it to five. Someone else can lock up.';
      const jokes=deaths[killer];
      return jokes ? OFFICE[killer].name+' · '+jokes[Math.floor(random()*jokes.length)] : 'You clocked out early.';
    },
    reset(){
      router.reset();elapsedOffset=0;nextBirthday=41;hold=null;sides=null;if(bosses)bosses.reset();
      // Keep the rehearsal's opening wave consistent across retries.
      if(!room.rush&&!room.rival&&!room.afterdark)start=40;
      dealt=taken=0;damage.fill(0);recentHits.length=0;
      age=start;ledger=createLedger(start,hero);seconds=paid=next=wave=slowUntil=points=yearPaid=0;year=-1;
      updateWave();
      doors=createDoorStories(room,crowd,hero,start,test,diag,router);
      swarms=createSwarms(room,hero,router,achieve);
      nextEvent=curve(I.eventEveryMsByAge)/1000;
    },
    get pizzaAfterSlow(){return slowUntil>0&&seconds-slowUntil<OFFICE.loot.pizza.afterSlow;},
    get slow(){return seconds<slowUntil ? OFFICE.snackAttack.slowFactor : 1;},
    damage(b){
      if (b.kind==='snackAttack') slowUntil=seconds+OFFICE.snackAttack.slowDurationMs/1000;
      return (b.attackDamage??OFFICE[b.kind].damage)+Math.round(curve(I.hitDamageByAge)); // step 13: a boss attack names its own damage
    },
    pay(b,kind){
      // Instant clears bypass both the weapons and the floor strike path.
      if(b.hp>0&&!b.unbeatable)recordHit(b.hp,0);
      room.personality?.paid(b,kind);
      room.combos?.defeat?.(b);
      if(b.elite)room.chaos?.paid(b);
      if(b.lead==='department')room.living?.reward(b);
      else if(b.lead)room.incidents?.reward(b);
      achieve('kill',{kind:b.kind});
      if (b.fee) return; // Late Fees count for achievements only, never as paid Bills.
      if(b.isBoss){
        const {base,fast,full,expiry}=OFFICE.balance.bossScore;
        points+=base+Math.round(fast*Math.min(1,Math.max(0,(expiry-seconds+b.born)/(expiry-full))));
      }
      paid++;room.paths?.paid();
      if (year!==Math.floor(age)) {year=Math.floor(age);yearPaid=0;}
      points+=++yearPaid<=400 ? 2 : .25;
    }};
};
