// Step 7. One headline, one ticker. Door stories outrank location cues.
// Alarms and stories follow the run clock. Rewards span screens.
window.createMessageRouter=function(){
  const headline=document.querySelector('#alarm'),ticker=document.querySelector('#area');
  let alarmUntil=0,storyUntil=0,previous;
  const last=new Map();
  // Rewards can also arrive on the title, in the shop or at clock-out.
  // Use a single timer there and in play, holding it through pause and perks.
  const rewards=[];
  let timer,until,remaining=4500,held=true;
  function display(){
    if(held||timer||!rewards.length)return;
    const {def,tick}=rewards[0],toast=document.querySelector('#reward');
    toast.innerHTML=`<b>ACHIEVED</b><span><strong>${def.name} +${def.reward}k</strong>${achievementDescription(def)}</span>`;
    toast.hidden=false;
    if(remaining===4500)tick();
    until=performance.now()+remaining;
    timer=setTimeout(()=>{
      timer=null;remaining=4500;toast.hidden=true;
      rewards.shift();display();
    },remaining);
  }
  function story(name,text,now){
    // Lower third (Dec 25): name above, line below, same shape as the character-sheet band.
    const b=document.createElement('b'),line=document.createElement('span');
    b.textContent=name;line.textContent=text;ticker.replaceChildren(b,line);
    ticker.hidden=false;storyUntil=now+4;
  }
  return {
    reward(def,tick){
      rewards.push({def,tick});
      display();
    },
    screen(state){
      const toast=document.querySelector('#reward');
      // Reserve space on the pay stub screen so a last-second award never covers the score.
      if(state==='results')document.querySelector('.res-top').after(toast);
      else if(toast.parentElement.id==='results')document.querySelector('#screen').prepend(toast);
      held=!['run','results','title','shop'].includes(state);
      if(held&&timer){
        clearTimeout(timer);timer=null;
        remaining=Math.max(1,until-performance.now());
        document.querySelector('#reward').hidden=true;
      }
      display();
    },
    alarm(event,now,force){
      if(!force&&alarmUntil && now<alarmUntil+1.2)return; // step 13: a boss's intro and first attack always show
      headline.firstElementChild.textContent=event.badge;
      headline.lastElementChild.textContent=event.text;
      headline.hidden=false;alarmUntil=now+4.5;
    },
    story,
    location(d,now){
      if(!d){previous=null;return;}
      if(d===previous||now<storyUntil+.8&&storyUntil>0)return;
      previous=d;
      if(now-(last.get(d)??-Infinity)<60)return;
      last.set(d,now);story(d.name,d.joke,now);
    },
    tick(now){
      if(now>=alarmUntil&&!headline.hidden)headline.hidden=true;
      if(now>=storyUntil&&!ticker.hidden)ticker.hidden=true;
    },
    reset(){
      alarmUntil=storyUntil=0;previous=null;last.clear();headline.hidden=ticker.hidden=true;
    }
  };
};

// Step 6. Gate stories borrow the existing ticker. A pair of birthdays gets
// two turns in the slot, with the door nearest Artie speaking first.
window.createDoorStories=function(room,crowd,hero,start,test,diag,router=createMessageRouter()) {
  const lines={
    'parking-access':'Your badge works here now. Your car is still out there.',
    'break-access':'Someone saved you the corner piece.',
    'server-return':'A whole room of fans. Finally.',
    'conference-return':'They saved you a seat by the good outlet.',
    'executive-return':'Your old desk plant made it up here first.',
    'wellness-conference':'Take a breath. The fern can cover for you.'
  };
  const queue=[], gates=room.gates;
  let until=0, speaking=false, next=Math.ceil(start);
  const distance=g=>(hero.x-g.x)**2+(hero.z-g.z)**2;
  // A late test start has already earned earlier birthdays.
  for (const g of gates) {
    if (g.age<start || test && g.age<=start) room.openGate(g.id);
  }
  room.tick(.32);
  let changed=false;
  for (const g of gates) if (g.open) changed=true;
  if (changed) crowd.refresh();
  for (const g of gates) if (g.open) g._routed=true;
  function tick(age,seconds,spawn,ending) {
    if (diag) return;
    let refresh=false;
    for (let i=0;i<gates.length;i++) {
      const g=gates[i];
      if (!g.open && !g._opening && age>=g.age && room.openGate(g.id) && !test) queue.push(g);
    }
    if (ending) room.tick(.32);
    for (let i=0;i<gates.length;i++) {
      const g=gates[i];
      if (g.open && !g._routed) refresh=true;
    }
    if (refresh) {
      crowd.refresh();
      for (let i=0;i<gates.length;i++) {
        const g=gates[i];
        if (!g.open || g._routed) continue;
        g._routed=true;
        if (test || ending || g.breach || !Number.isFinite(g.age)) continue;
        const wing=OFFICE_LAYOUT.departments.find(d=>d.id===g.toDistrict);
        const x=g.x+2*Math.sign(wing.x/OFFICE.pixels-g.x);
        for (let j=-1;j<=1;j++) spawn(false,'bill',x,g.z+j*.65,.32);
      }
    }
    // A pair of doors may share one birthday. Cake also arrives at 65 in overtime.
    if(!test)while(next<=age){router.birthday?.(next);next++;}
    if (seconds<until) return;
    if (queue.length) {
      if (queue.length>1 && distance(queue[1])<distance(queue[0])) queue.reverse();
      const g=queue.shift();
      if(!router.feature?.('room',g.toDistrict))router.story(g.name.toUpperCase(),'Age '+g.age+'. '+lines[g.id],seconds);
      speaking=true;until=seconds+4.8;
    } else if(speaking) {
      speaking=false;
    }
  }
  function save(out){
    out.open=gates.filter(g=>g.open||g._opening).map(g=>g.id);
    out.queue=queue.map(g=>g.id);out.next=next;out.until=until;
  }
  function restore(s,age){
    next=s.next;until=s.until;speaking=false;
    queue.length=0;
    for(const id of s.queue){
      const gate=gates.find(g=>g.id===id);
      if(gate)queue.push(gate);
    }
    for(const g of gates)if(!g.open&&(g.age<=age||s.open.includes(g.id)))room.openGate(g.id);
    room.tick(.32);
    for(const g of gates)g._routed=g.open;
    crowd.refresh(true);
  }
  return {save,restore,tick,get speaking(){return speaking;}};
};

// src/main.js spawnSwarm. Fold off-screen positions onto reachable office
// floor in spawnBill, preserving order along a wall and around a ring.
window.createSwarms=function({camera},hero,router=createMessageRouter(),achieve) {
  const active=[];
  const {events,pixels,intensity}=OFFICE;
  function fire(age,now,spawn,space) {
    let total=0;
    for (let i=0;i<events.length;i++) if (events[i].minAge<=age) total+=events[i].weight;
    if (!total || !space) return;
    let ticket=Math.random()*total,ev;
    for (let i=0;i<events.length;i++) {
      const e=events[i];
      if (age>=e.minAge && (ticket-=e.weight)<=0) {ev=e;break;}
    }
    const count=Math.min(space,Math.round(ev.count*(1+(age-ev.minAge)*intensity.swarmGrowthPerYear)));
    const margin=90/pixels, half=camera.right, deep=camera.top/Math.sin(OFFICE.view.elevation*Math.PI/180);
    const r=Math.hypot(half,deep)+margin,angle=Math.random()*Math.PI*2,side=Math.floor(Math.random()*4);
    let spawned=0;
    for (let i=0;i<count;i++) {
      const t=(i+.5)*2/count-1;
      let x,z;
      if (ev.pattern==='wall') {
        const u=side<2?t*half:(side===2?-1:1)*(half+margin);
        const v=side>=2?t*deep:(side===0?-1:1)*(deep+margin);
        x=(u-v)*Math.SQRT1_2;z=(u+v)*Math.SQRT1_2;
      } else {
        const a=ev.pattern==='ring'?i*2*Math.PI/count:angle;
        x=r*Math.cos(a); z=r*Math.sin(a);
      }
      // Homework used to orbit beyond the diagonal of the entire viewport.
      const scale=ev.kind==='mathWorksheet' ? Math.min(1,.85*Math.min(half,deep)/r) : 1;
      if(spawn(false,ev.kind,hero.x+x*scale,hero.z+z*scale,ev.pattern==='pack'?1:0))spawned++;
    }
    if(!spawned)return;
    if(achieve)active.push({id:ev.id,end:now+20});
    router.alarm(ev,now);
  }
  return {fire,get active(){return active.length>0;},save:()=>active,restore(saved){
    active.length=0;
    for(const entry of saved)active.push(entry);
  },tick(now){
    router.tick(now);
    while(active.length && now>=active[0].end){
      const event=active.shift();
      if(hero.hp>0)achieve('swarmSurvived',{id:event.id});
    }
  }};
};
