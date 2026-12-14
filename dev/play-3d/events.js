// Step 6. Gate stories borrow the existing ticker. A pair of birthdays gets
// two turns in the slot, with the door nearest Artie speaking first.
window.createDoorStories=function(room,crowd,hero,start,test,diag) {
  const lines={
    'parking-access':'Your badge works here now. Your car is still out there.',
    'break-access':'Someone saved you the corner piece.',
    'server-return':'A whole room of fans. Finally.',
    'conference-return':'They saved you a seat by the good outlet.',
    'executive-return':'Your old desk plant made it up here first.',
    'wellness-conference':'Take a breath. The fern can cover for you.'
  };
  const ticker=document.querySelector('#area'), queue=[], gates=room.gates;
  let until=0, speaking=false;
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
        if (test || ending) continue;
        const wing=OFFICE_LAYOUT.departments.find(d=>d.id===g.toDistrict);
        const x=g.x+2*Math.sign(wing.x/OFFICE.pixels-g.x);
        for (let j=-1;j<=1;j++) spawn(false,'bill',x,g.z+j*.65,.32);
      }
    }
    if (seconds<until) return;
    if (queue.length) {
      if (queue.length>1 && distance(queue[1])<distance(queue[0])) queue.reverse();
      const g=queue.shift(), title=document.createElement('b');
      title.textContent=g.name.toUpperCase();
      ticker.replaceChildren(title,' · Age '+g.age+'. '+lines[g.id]);
      ticker.hidden=false; speaking=true; until=seconds+4;
    } else if (speaking) {
      speaking=false; ticker.hidden=true;
    }
  }
  return {tick,get speaking(){return speaking;}};
};

// src/main.js spawnSwarm. Fold off-screen positions onto reachable office
// floor in spawnBill, preserving order along a wall and around a ring.
window.createSwarms=function({camera},hero) {
  const {events,pixels,intensity}=OFFICE;
  const alarm=document.querySelector('#alarm');
  let until=0;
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
      spawn(false,ev.kind,hero.x+x,hero.z+z,ev.pattern==='pack'?1:0);
    }
    alarm.firstElementChild.textContent=ev.badge;
    alarm.lastElementChild.textContent=ev.text;
    alarm.hidden=false; until=now+4.5;
  }
  return {fire,tick(now){if (now>=until && !alarm.hidden) alarm.hidden=true;}};
};
