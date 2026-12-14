// Step 6. Midlife uses active seconds for combat and a separately scaled age clock.
// TODO bosses: Performance Review 45, New Boss 48, Holiday Party 52, Reorg 56,
// All-Hands 60, Gold Watch 63.5. Retirement at 65 currently ends the run directly.
window.createRun=function({params,hero,bills,reserve,room,crowd,test}) {
  const {secondsPerYear,endAge,spawn:{waves},body,overdue,deaths,intensity:I}=OFFICE;
  const diag=params.get('diag')==='1', requested=Number(params.get('age'));
  const start=diag || (test&&!params.has('age')) ? 44 :
    Number.isFinite(requested) ? Math.max(40,Math.min(endAge,requested)) : 40;
  const speed=Number(params.get('speed'));
  const rate=Number.isFinite(speed)&&speed>0 ? speed : 1;
  let slowUntil=0;
  let age=start, seconds=0, paid=0, next=0, wave=0;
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
    let ticket=Math.random()*total;
    for (let i=0;i<mix.length;i++) if ((ticket-=mix[i][1])<=0) return mix[i][0];
    return 'bill';
  }
  function init(b,kind) {
    b.kind=kind;
    const stats=OFFICE[kind], years=age-40;
    b.fee=kind==='lateFee';
    b.hp=Math.max(1,Math.round(stats.hp*(1+years*.09)*(1+(hero.level-1)*.10)));
    b.speed=Math.round(stats.speed*(1+Math.min(.8,years*.012)));
    b.size=stats.size/OFFICE.bill.size;
    b.radius=body.billRadius*b.size;
    b.px=b.x; b.pz=b.z; b.phase=Math.random();
    b.dying=false; b.t=0; b.flash=0; b.roll=0; b.kx=0; b.kz=0; b.born=seconds;
    b.popAt=b.fee ? .16 : OFFICE.mix.pop;
    b.stagger=0;
    b.ghost=b.typing=b.ringing=false;
    b.charge=kind==='calendarInvite';
    b.spent=false;b.offset=b.phase*2*Math.PI;
    b.life=0; b.stride=b.speed;
    b.angle=Math.atan2(hero.z-b.z,hero.x-b.x);
    b.orbit=Math.hypot(hero.x-b.x,hero.z-b.z);
    b.nextPing=OFFICE.groupChat.fireEveryMs*(.5+.5*b.phase);
  }
  // ?meter=1&bills=300&spam=1 keeps a reproducible half-phone stress mix.
  const mixed=test && params.get('spam')==='1';
  function kindForSpawn() {
    if (mixed) {
      // Replacing only fallen Bills must not turn the entire test into phones.
      let phones=0;
      for (const b of bills) if (b.kind==='spamCall') phones++;
      return phones*2<bills.length ? 'spamCall' : 'bill';
    }
    return test && age===44 && bills.length%3===0 ? 'lateFee' : roll();
  }
  function spawn(b,kind) {
    init(b,kind);
    if (mixed && kind==='spamCall') b.life=Math.random()*(OFFICE.spamCall.ringAfterMs+OFFICE.spamCall.ringPauseMs);
    if (test) b.born-=Math.random()*(b.fee ? 6 : overdue.overdueAfterMs/1000);
  }
  const {camera,bounds}=room, S=Math.SQRT1_2;
  const elevation=OFFICE.view.elevation*Math.PI/180,sin=Math.sin(elevation),cos=Math.cos(elevation);
  // Step 6: test the actual footprint and route before committing a slot.
  function spawnBill(cx,cz,visible,kind=kindForSpawn(),x,z,spread=0) {
    const b=reserve.pop();
    if (!b) return;
    const radius=body.billRadius*OFFICE[kind].size/OFFICE.bill.size;
    // Pick a point just outside one screen edge, then invert the iso projection.
    const pad=visible ? -body.bill/2 : body.bill;
    for (let n=0;n<100;n++) {
      if (x!==undefined && n<40) {
        const jitter=spread+n*.06;
        b.x=x+(Math.random()*2-1)*jitter; b.z=z+(Math.random()*2-1)*jitter;
        if (Math.hypot(hero.x-b.x,hero.z-b.z)<1.6) continue;
      } else {
        let u=Math.random()*2-1,v=Math.random()*2-1;
        if (!visible) {
          if (Math.random()<.5) u=Math.sign(u); else v=Math.sign(v);
        }
        u*=camera.right+pad;
        v=(v*(camera.top+pad)-body.hero*.44*cos)/sin;
        b.x=cx+(u-v)*S; b.z=cz+(u+v)*S;
      }
      if (b.x<bounds.x0 || b.x>bounds.x1 || b.z<bounds.z0 || b.z>bounds.z1 || !crowd.reachable(b,radius)) continue;
      spawn(b,kind);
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
    init(b,'lateFee'); init(other,'lateFee');
    room.move(b,b.radius,-.32,-.32);
    room.move(other,other.radius,.32,.32);
  }
  const doors=createDoorStories(room,crowd,hero,start,test,diag);
  const swarms=createSwarms(room,hero);
  let nextEvent=curve(I.eventEveryMsByAge)/1000;
  function tick(dt,spawnBill) {
    seconds+=dt;
    if (!test) {
      age=Math.min(endAge,start+seconds*rate/secondsPerYear);
      updateWave();
    }
    // Refresh before spawning. On a jump to 65 finish any outstanding slides first.
    doors.tick(age,seconds,spawnBill,!test && age>=endAge);
    if (!test && age>=endAge) return true;
    const birthday=Math.max(0,(overdue.overdueEarlyUntilAge-age)*secondsPerYear/rate);
    for (let i=bills.length-1;i>=0;i--) {
      const b=bills[i];
      if (b.dying) continue;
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
      if (b.kind!=='bill') continue;
      const left=Math.min(overdue.overdueEarlyMs/1000-life,
        Math.max(birthday,overdue.overdueAfterMs/1000-life));
      if (left<=0) split(b);
      else if (left<.32) b.roll=.16*Math.sin(left*70);
    }
    if (test) return false;
    swarms.tick(seconds);
    if (seconds*rate>=nextEvent) {
      nextEvent=seconds*rate+curve(I.eventEveryMsByAge)/1000;
      swarms.fire(age,seconds,spawnBill,reserve.length);
    }
    if (seconds<next) return false;
    const cur=waves[wave], after=waves[wave+1], levels=hero.level-1;
    const blend=(age-cur.minAge)/(after.minAge-cur.minAge);
    const delay=cur.everyMs+(after.everyMs-cur.everyMs)*blend;
    next=Math.max(next,seconds-dt)+Math.round(delay*Math.max(.45,1-levels*I.spawnFasterPerLevel))/1000;
    const cap=Math.round(curve(I.maxOnScreenByAge));
    const pack=Math.round(curve(I.packSizeByAge))+Math.floor(levels*I.packPerLevel);
    let anchor;
    for (let i=0;i<pack && bills.length<cap;i++) {
      if (!anchor) anchor=spawnBill(false);
      else spawnBill(false,roll(),anchor.x,anchor.z,.625);
    }
    return false;
  }
  const label=document.querySelector('#age');
  let shown;
  function displayAge() {
    const tenths=Math.floor(age*10);
    if (shown!==tenths) {shown=tenths;label.textContent='Age '+(tenths/10).toFixed(1);}
  }
  function result(killer) {
    displayAge();
    const $=s=>document.querySelector(s);
    $('#result').hidden=false;
    $('dialog h1').textContent=killer?'Overdue!':'Retirement';
    const total=Math.floor(seconds+.001);
    const time=Math.floor(total/60)+':'+String(total%60).padStart(2,'0');
    $('#summary').textContent=label.textContent+' · '+time+' · Level '+hero.level+
      '\nBills paid '+paid+(hero.score?' · Bonus '+hero.score:'');
    const jokes=deaths[killer];
    $('#line').textContent=killer ? OFFICE[killer].name+' · '+jokes[Math.floor(Math.random()*jokes.length)] :
      'You made it to five. Someone else can lock up.';
    const names=['Coffee Splash'];
    for (const [key,name] of Object.entries({dadJoke:'Dad Joke',wordNo:'The Word “No.”',remote:'TV Remote',
      spreadsheet:'Spreadsheet',podcast:'Podcast at 2x'})) if (hero[key]) names.push(name);
    $('#loadout').textContent=names.join(' · ');
  }
  document.querySelector('#again').onclick=()=>{
    const url=new URL(location.href);
    url.searchParams.delete('age');
    location.assign(url);
  };
  return {tick,spawnBill,init,result,displayAge,testAge,doors,get age(){return age;},
    get slow(){return seconds<slowUntil ? OFFICE.snackAttack.slowFactor : 1;},
    damage(b){
      if (b.kind==='snackAttack') slowUntil=seconds+OFFICE.snackAttack.slowDurationMs/1000;
      return OFFICE[b.kind].damage+Math.round(curve(I.hitDamageByAge));
    },
    pay(b){if (!b.fee) paid++;}};
};
