// Ordinary enemies, furniture and elemental contacts share one combat clock.
// Keep camera and band accents on their own clocks so they never change aim.
function createOfficeCombos({room,hero,bills,gems,effects,run,power,prefs,comboTest,getQuality,bossFight}){
  const lab=comboTest?document.querySelector('#floor-mix'):null;
  const flash={strength:0,x:0,z:0};
  const kick={x:0,z:0},shove=new Map(),rest=new Map(),bursts=[],sheets=[],mugs=[],paid=new Set();
  let world,on=true,time=0,sequence=0,nextBump=0,nextSplash=0,nextHeavy=0;
  let last=-10,chain=0,peak=0,recover=0,vx=0,vz=0,fill=0,notes=0,lastNote=-10;
  let prize=0,art,summary,summaryUntil=0;
  let rise=0,packUntil=0,firstDown=0,knocked=0,resolveUntil=0,restUntil=0;
  const relays={cooler:0,toner:0};
  const active=()=>on&&world?.active();
  const close=(x,z,r=6.8)=>(x-hero.x)**2+(z-hero.z)**2<r*r;
  function labels(){
    if(!lab)return;
    const btn=lab.querySelector('#floor-effects');
    btn.textContent=on?'Combos on':'Combos off';
    btn.setAttribute('aria-pressed',String(on));
    btn.title='Compare collisions, weapon combos, streaks and coffee rewards';
    if(!summary){
      summary=document.createElement('span');summary.id='combo-note';
      lab.querySelector('output').after(summary);
    }
    summary.textContent=on?'Find the gold mug':'Original desk effects';
  }
  function note(text,seconds=1){
    if(!lab||time<summaryUntil)return;
    summary.textContent=text;summaryUntil=time+seconds;
  }
  function reset(data){
    travel();ready.fill(0);
    for(const k of Object.keys(relays))relays[k]=Number.isSafeInteger(data?.relays?.[k])?data.relays[k]:0;
    for(let i=0;i<3;i++)counts[i]=data?.links?.[i]||0;
    flash.strength=0;
    time=sequence=nextBump=nextSplash=nextHeavy=summaryUntil=0;
    last=lastNote=-10;chain=peak=recover=fill=vx=vz=kick.x=kick.z=notes=0;
    shove.clear();rest.clear();sheets.length=bursts.length=mugs.length=0;
    art?.hide();paid.clear();
    for(const id of data?.paid||[])paid.add(id);
    prize=data?.prize??(comboTest?1:1+Math.floor(Math.random()*6));
    for(const m of data?.mugs||[])if(mugs.length<4&&Number.isFinite(m.x+m.z+m.age))mugs.push({...m});
    labels();
  }
  function save(){
    return {links:counts.slice(),relays:{...relays},paid:[...paid],prize,mugs:mugs.map(m=>({...m}))};
  }
  function burst(kind,x,z,dx=0,dz=0){
    if(prefs.motion||!close(x,z,8))return;
    if(bursts.length>=22)bursts.shift();
    bursts.push({kind,x,z,dx,dz,start:time,seed:++sequence});
  }
  function score(label,x,z,points=1){
    if(!close(x,z,6.3))return;
    if(time-last>1.2)chain=0;
    chain=Math.min(20,chain+points);last=time;
    rise=chain>=8?3:chain>=4?2:1;
    room.personality?.chain?.(chain);
    if(label)note(label+' · ×'+chain);
    if(chain<8||recover>0||bossFight())return;
    recover=9;fill=1;
    world.sound('rush',x,z,.84);
    if(!prefs.motion){
      peak=.31;flash.x=x;flash.z=z;
      const d=Math.hypot(hero.x-x,hero.z-z)||1;
      vx=.073*(hero.x-x)/d;vz=.073*(hero.z-z)/d;
      power.pulse(x,z,1.68,.32,'teal',.86);
      burst('impact',x,z);
    }
    note('Chain ×'+chain);
    chain=0;
  }
  function frame(dt,pace){
    flash.strength=0;kick.x=kick.z=0;
    if(!active())return 1;
    recover=Math.max(0,recover-dt);
    if(prefs.motion||pace<.99||bossFight())peak=0;
    if(peak<=0)return 1;
    peak=Math.max(0,peak-dt);
    const t=.31-peak,k=Math.sin(t*65)*Math.exp(-t*13);
    kick.x=vx*k;kick.z=vz*k;flash.strength=3.8*Math.exp(-16*t);
    return .62+.38*Math.min(1,Math.max(0,(t-.075)/.22));
  }
  // A finite impulse, with up to two transfers through a pack. No
  // secondary pushes to bosses, ghosts or a newly recycled enemy slot.
  function launch(b,kind,x,z,speed,depth=0){
    if(b.lead==='department'||b.hold>0&&b.holdBorn===b.born||shove.size>=10||!world.usable(b)||shove.has(b))return false;
    const r=rest.get(b);
    if(r?.born===b.born&&r.until>time)return false;
    let d=Math.hypot(x,z);
    if(d<.01){x=b.x-hero.x;z=b.z-hero.z;d=Math.hypot(x,z)||1;}
    const start=time+(depth&&room.personality ? .055 : 0);
    const s={born:b.born,kind,dx:x/d,dz:z/d,speed:speed/Math.max(.88,b.size),depth,
      start,end:start+.255,until:time+.76,tip:0,lift:0,spin:0};
    shove.set(b,s);rest.set(b,s);
    b.stagger=0;
    return true;
  }
  function move(b,dt){
    const s=shove.get(b);
    if(!s||!active()||s.born!==b.born||!world.usable(b))return false;
    if(b.hold>0&&b.holdBorn===b.born){shove.delete(b);rest.delete(b);return false;}
    if(time<s.start)return true;
    const {dx,dz}=s;
    let hit=null;
    for(let left=s.speed*dt;left>0;left-=.085){
      const step=Math.min(.085,left),x=b.x+step*dx,z=b.z+step*dz;
      if(!room.free(x,z,b.radius)){
        let furniture=false;
        for(const p of world.fixtures){
          if(p.open||Math.abs(x-p.x)>p.w/2+b.radius||Math.abs(z-p.z)>p.d/2+b.radius)continue;
          furniture=true;
          room.furniture.slam(p,s.kind,dx,dz,b.x,b.z);break;
        }
        if(!furniture)room.living?.slam?.(x,z,b.radius,s.kind,dx,dz);
        room.cinema?.rhythm.strike(b.x,b.z,1.5);
        s.stop=time;
        shove.delete(b);
        burst('impact',b.x,b.z,-dx,-dz);
        world.sound('clack',b.x,b.z,.66);
        world.strike(b,2,x,z,1.45);
        score('Slam',x,z);
        return true;
      }
      b.x=x;b.z=z;
    }
    s.speed*=Math.exp(-4*dt);
    if(s.depth>=2||s.speed<2.3)return true;
    for(const other of bills){
      if(other===b||shove.has(other)||!world.usable(other))continue;
      const x=other.x-b.x,z=other.z-b.z,r=b.radius+other.radius+.055;
      if(x*x+z*z>r*r||x*dx+z*dz<.03||!world.visible(b.x,b.z,other.x,other.z))continue;
      if(launch(other,s.kind,dx+x,dz+z,s.speed*.84,s.depth+1)){
        room.reactions?.hit(other,dx,dz,s.kind);hit=other;break;
      }
    }
    if(hit){
      s.stop=time;shove.delete(b);
      room.cinema?.rhythm.strike(b.x,b.z,1.5);
      world.strike(hit,1,b.x,b.z,0);
      burst('impact',b.x,b.z,dx,dz);
      world.sound(s.depth?'topple':'clack',b.x,b.z,.6+s.depth*.12);
      score('Domino',b.x,b.z);
    }
    return true;
  }
  // A shoulder leads the transfer, then the feet catch up. An abrupt
  // stop kicks the torso back without moving the collision footprint.
  function tumble(b){
    const s=rest.get(b);
    if(!s||!active()||prefs.motion||s.born!==b.born||!world.usable(b)||b.hold>0&&b.holdBorn===b.born)return;
    const t=time-s.start;
    if(t<0||t>.5)return;
    const u=Math.min(1,t/.44),arc=Math.sin(Math.PI*Math.sqrt(u));
    const recoil=s.stop==null?0:Math.min(1,(time-s.stop)/.27);
    s.tip=.51*arc-.69*Math.sin(Math.PI*recoil);
    s.lift=.17*Math.sin(Math.PI*Math.min(1,t/.28));
    s.spin=arc*(s.depth%2?-.51:.51);
    return s;
  }
  function sweep(b,dx,dz){
    if(active()&&close(b.x,b.z,6))launch(b,'chair',dx,dz,9.2);
  }
  function bulldoze(b){
    if(!active()||time<nextHeavy||!world.usable(b)||b.ghost||b.hold>0&&b.holdBorn===b.born||
       !close(b.x,b.z,5.5)||shove.has(b))return;
    const dx=hero.x-b.x,dz=hero.z-b.z;
    for(const p of world.fixtures){
      if(p.open||Math.abs(p.x-b.x)>p.w/2+b.radius+.075||Math.abs(p.z-b.z)>p.d/2+b.radius+.075)continue;
      if((p.x-b.x)*dx+(p.z-b.z)*dz<=0||!world.visible(b.x,b.z,p.x,p.z))continue;
      if(!room.furniture.slam(p,'chair',dx,dz,b.x,b.z))return;
      nextHeavy=time+.8;
      // When a heavy finishes breaking the obstacle, let its momentum
      // carry it through the opening instead of following the old detour.
      if(p.open)launch(b,'chair',dx,dz,9);
      else if(!prefs.motion)room.reactions?.hit(b,-dx,-dz,'chair');
      burst('impact',b.x,b.z,dx,dz);
      world.sound('clack',b.x,b.z,.78);
      score('Bulldoze',b.x,b.z);
      return;
    }
  }
  // These are physical contacts, separate from the automatic fusion rotation.
  // A front visits at most three enemies. Recycled crowd slots are checked
  // by birth time, and no damage is applied until the next simulation tick.
  const chains=[],counts=[0,0,0],ready=[0,0,0];
  let lastLink=-10,label='',hotspot=null;
  function link(id,p){
    if(!room.personality||time<ready[id]||chains.length>=3)return;
    ready[id]=time+1.26;
    const seen=new Map();
    if(p.born!=null)seen.set(p,p.born);
    chains.push({id,x:p.x,z:p.z,at:time+.09,hops:0,seen});
    counts[id]++;
    if(time-lastLink>=2.1){
      label=['Ice splinters','Wired espresso','Pressure cooker'][id];
      lastLink=time;
    }
    if(id===1)room.chaos?.conduct(p.x,p.z,p.x,p.z);
    if(id===2){burst('impact',p.x,p.z);world.sound('fire',p.x,p.z,.74);}
  }
  function links(){
    for(let i=chains.length-1;i>=0;i--){
      const q=chains[i];
      if(q.at>time)continue;
      // Glass inflicts splash damage. Resolve it after the initiating hit
      // so a fragile enemy cannot be paid twice by the same strike.
      if(q.hops===0){
        room.living?.rupture?.(q.x,q.z,2.35);
        room.incidents?.rupture?.(q.x,q.z,2.35);
      }
      let target,r=q.id===2?3.35:2.85;
      for(const b of bills){
        if(!world.usable(b)||q.seen.has(b)&&q.seen.get(b)===b.born)continue;
        const d=Math.hypot(q.x-b.x,q.z-b.z);
        if(d<r&&world.visible(q.x,q.z,b.x,b.z)){r=d;target=b;}
      }
      if(!target){chains.splice(i,1);continue;}
      const b=target;
      q.seen.set(b,b.born);q.hops++;q.at=time+.16;
      if(q.id===0){
        if(!b.lead&&!(b.hold>0&&b.holdBorn===b.born)){
          b.holdBorn=b.born;b.holdKind='frost';b.hold=.72;
        }
        burst('ice',b.x,b.z);
      }else if(q.id===1){
        world.arc(q.x,.28,q.z,b.x,.65,b.z,.2);
        room.chaos?.conduct(q.x,q.z,b.x,b.z);
      }else{
        heat(b.x,b.z,1.16);burst('impact',b.x,b.z);
        if(!prefs.motion)power.pulse(b.x,b.z,.98,.29,'orange',.61);
      }
      world.sound(['chill','zap','topple'][q.id],b.x,b.z,.34+q.hops*.09);
      world.strike(b,2+q.hops,q.x,q.z,q.id===2?3.3:.6);
      q.x=b.x;q.z=b.z;
      if(q.hops===3){score('Chain reaction',q.x,q.z,2);chains.splice(i,1);}
    }
  }
  function travel(){
    rise=packUntil=knocked=resolveUntil=restUntil=chain=fill=0;last=-10;
    chains.length=sheets.length=bursts.length=0;hotspot=null;lastLink=-10;
    shove.clear();rest.clear();
  }
  function hit(b,kind,dx,dz){
    if(!active()||!world.usable(b)||!close(b.x,b.z,7))return 0;
    if(kind==='casserole'&&hero.potluck)hotspot={x:b.x,z:b.z,until:time+2.2};
    if(kind==='joke'&&hero.punStorm&&hotspot?.until>time&&
      Math.hypot(b.x-hotspot.x,b.z-hotspot.z)<2.55&&world.visible(b.x,b.z,hotspot.x,hotspot.z)){
      link(2,hotspot);hotspot=null;
    }
    if(kind==='coffee'&&hero.coldBrew&&time>=nextSplash){
      nextSplash=time+1.65;
      if(!world.hazards.some(h=>h.kind==='coffee'&&(b.x-h.x)**2+(b.z-h.z)**2<1)){
        const h=world.hazard('coffee',b.x,b.z,3.6);
        h.brew=true;
        if(!prefs.motion)room.reactions?.spill(b.x,.17,b.z,dx,dz,true,false);
      }
    }
    const ice=kind==='chair'&&b.holdBorn===b.born&&b.holdKind==='frost'&&b.hold>0;
    if(ice){
      b.hold=0;
      burst('ice',b.x,b.z,dx,dz);
      world.sound('ice',b.x,b.z);
      score('Shatter',b.x,b.z,3);
      link(0,b);
      for(const other of bills){
        if(other===b||!world.usable(other)||(other.x-b.x)**2+(other.z-b.z)**2>1.12**2)continue;
        if(world.visible(b.x,b.z,other.x,other.z))world.strike(other,2,b.x,b.z,1.75);
      }
    }
    if(kind==='chair'||kind==='joke'&&hero.punStorm||kind==='pod'&&hero.bingeMode||kind==='remote'&&hero.smartTv){
      if(time>=nextBump&&launch(b,kind,dx,dz,kind==='chair'?10:7.2))nextBump=time+.125;
    }
    return ice?7:0;
  }
  function conduct(x,z,tx,tz){
    room.chaos?.conduct(x,z,tx,tz);
    chargeCoffee(x,z,tx,tz);
  }
  function chargeCoffee(x,z,tx,tz){
    if(!active())return;
    const dx=tx-x,dz=tz-z;
    for(const h of world.hazards){
      if(h.kind!=='coffee'||h.charged)continue;
      const t=Math.max(0,Math.min(1,((h.x-x)*dx+(h.z-z)*dz)/(dx*dx+dz*dz||1)));
      if((h.x-x-dx*t)**2+(h.z-z-dz*t)**2>1.16||!world.visible(x,z,h.x,h.z))continue;
      h.charged=true;h.next=0;h.pulses=3;
      world.sound('current',h.x,h.z);
      score('Live wire',h.x,h.z,2);
      link(1,h);
    }
  }
  function paper(x,z,copier=false){
    if(!active())return;
    const n=copier?5:3;
    for(let j=0;j<n;j++){
      const a=(sequence+j)*2.4,r=.47+j*.35;
      const px=x+Math.cos(a)*r,pz=z+Math.sin(a)*r;
      if(!room.free(px,pz,.04)||!world.visible(x,z,px,pz))continue;
      if(sheets.length>=24)sheets.shift();
      sheets.push({x:px,z:pz,angle:a,start:time,fire:null});
    }
    if(copier)score('Copier',x,z,2);
  }
  // Reserve the actual sheets as the rollers engage. Burning paper stays
  // with the fire simulation and cannot be used a second time.
  function feed(p){
    const stack=[];
    for(let i=sheets.length-1;i>=0&&stack.length<5;i--){
      const s=sheets[i];
      if(s.fire!==null||Math.hypot(p.x-s.x,p.z-s.z)>4.35||!world.visible(p.x,p.z,s.x,s.z))continue;
      stack.push(s);sheets.splice(i,1);
    }
    return stack;
  }
  function ignite(s,delay){
    if(s.fire!==null)return;
    s.fire=time+delay;s.next=s.fire;
    if(!delay){
      score('Flash fire',s.x,s.z,2);
      world.sound('fire',s.x,s.z);
    }
  }
  function heat(x,z,r){
    if(!active())return;
    for(const s of sheets){
      if(s.fire===null&&(s.x-x)**2+(s.z-z)**2<(r+.32)**2&&world.visible(x,z,s.x,s.z)){
        ignite(s,0);break;
      }
    }
  }

  function elemental(dt){
    for(const h of world.hazards){
      if(!h.charged||!h.pulses||h.next>time)continue;
      h.next=time+.48;h.pulses--;
      let hits=0;
      for(const b of bills){
        if(!world.usable(b)||(b.x-h.x)**2+(b.z-h.z)**2>1.32**2||!world.visible(h.x,h.z,b.x,b.z))continue;
        world.arc(h.x,.09,h.z,b.x,b.size*.63,b.z,.19);
        world.strike(b,2,h.x,h.z,0);
        if(++hits>=4)break;
      }
      if(hits)world.sound('zap',h.x,h.z,.66);
      if(!prefs.motion)power.pulse(h.x,h.z,1.32,.26,'blue',.72);
    }
    let roller;
    for(let i=sheets.length-1;i>=0;i--){
      const s=sheets[i];
      if(s.fire===null){
        if(time-s.start>7)sheets.splice(i,1);
        continue;
      }
      if(time>s.fire+1.45){sheets.splice(i,1);continue;}
      if(s.next>time)continue;
      s.next=time+.48;
      if(!s.spread){
        s.spread=true;
        const traps=room.specials;
        if(!roller&&traps&&!run.hold&&!run.doors.speaking&&!room.finale?.escape&&!room.personality?.scene){
          roller=traps.traps?.find(p=>p.id===2&&p.landed!==false&&p.ready<=traps.time&&
            (p.x-s.x)**2+(p.z-s.z)**2<2.7**2&&world.visible(s.x,s.z,p.x,p.z));
        }
        for(const n of sheets){
          if(n.fire!==null||(n.x-s.x)**2+(n.z-s.z)**2>1.68**2||!world.visible(s.x,s.z,n.x,n.z))continue;
          ignite(n,.3);break;
        }
      }
      for(const b of bills){
        if(!world.usable(b)||(b.x-s.x)**2+(b.z-s.z)**2>.74**2||!world.visible(s.x,s.z,b.x,b.z))continue;
        if(b.burnBorn===b.born&&b.burnUntil>time)continue;
        b.burnBorn=b.born;b.burnUntil=time+.39;
        world.strike(b,2,s.x,s.z,0);
      }
    }
    // Engaging consumes unburned pages. Wait until iteration is complete.
    if(roller&&room.specials.backfire(roller,true)){
      roller.pressed=room.chaos?.clock??time;
      score('Hot rollers',roller.x,roller.z,3);
      world.sound('fire',roller.x,roller.z,.78);
    }
  }

  // One golden mug per group of six distinct desks. Repairs can't reroll
  // a desk. The isolated comparison guarantees a mug on its first break.
  function desk(f){
    if(!active())return;
    paper(f.x,f.z);
    score('Break',f.x,f.z,2);
    const id=f.x+'/'+f.z;
    if(paid.has(id))return;
    paid.add(id);
    if(paid.size!==prize)return;
    prize+=6;
    // Let the monitor fall before the reward comes out of the drawer.
    mugs.push({x:f.x,z:f.z,age:-.72});
  }
  // Mirror the isometric movement controls. On narrow screens the mug
  // can land behind the HUD or just outside the visible aisle.
  function guide(m){
    const x=m.x-hero.x,z=m.z-hero.z;
    const sector=Math.round(Math.atan2(z-x,x+z)*4/Math.PI);
    const arrow='→↘↓↙←↖↑↗'[(sector+8)%8];
    const hint=x*x+z*z<.36?'Golden coffee':'Gold mug '+arrow;
    if(summary.textContent!==hint)summary.textContent=hint;
    summaryUntil=time+.24;
  }
  function rewards(dt){
    for(let i=mugs.length-1;i>=0;i--){
      const m=mugs[i],prev=m.age;
      m.age+=dt;
      if(prev<0&&m.age>=0)world.sound('ceremony',m.x,m.z);
      if(prev<.53&&m.age>=.53){
        if(!prefs.motion)room.reactions?.spill(m.x,.07,m.z,.1,.2,true,false);
        world.sound('spill',m.x,m.z,.71);
      }
      if(lab&&m.age>=0&&i===0)guide(m);
      if(m.age<1.15)continue;
      if(m.age>18){mugs.splice(i,1);continue;}
      const dx=hero.x-m.x,dz=hero.z-m.z,d=Math.hypot(dx,dz);
      if(d>Math.max(2.05,hero.magnet/OFFICE.pixels)||!world.visible(m.x,m.z,hero.x,hero.z))continue;
      if(d>.33){
        const k=Math.min(1,4.5*dt/d);
        m.x+=dx*k;m.z+=dz*k;
        continue;
      }
      mugs.splice(i,1);
      const max=hero.maxHp||OFFICE.player.hp;
      const heal=Math.min(2,Math.max(0,max-hero.hp));
      hero.hp+=heal;
      for(const g of gems)if(close(g.x,g.z,5.6))g.pulled=true;
      if(!prefs.motion)power.pulse(hero.x,hero.z,2,.38,'orange',.73);
      effects.combat?.cascade(true);
      if(!run.doors.speaking)run.router.story('GOLDEN COFFEE',(heal?'+'+heal+' HP · ':'')+'Nearby gems and coins pulled in.',run.seconds);
    }
  }
  function trail(g,dt){
    if(!active()||prefs.motion||g.age<0){
      if(g.trail&&!g.flight)g.lift=0;
      g.trail=null;
      return;
    }
    const d=Math.hypot(hero.x-g.x,hero.z-g.z);
    const t=g.trail??={x:g.x,z:g.z,start:Math.max(.01,d)};
    if(!g.flight)g.lift=Math.min(.73,t.start*.22)*Math.sin(Math.PI*Math.min(1,d/t.start));
    const follow=1-Math.exp(-dt*14);
    t.x+=follow*(g.x-t.x);t.z+=follow*(g.z-t.z);
  }
  function collect(){
    if(!active())return;
    if(time-lastNote>.64)notes=0;
    notes++;lastNote=time;
    if(notes===4||notes===9||notes%16===0)effects.combat?.cascade(false);
  }
  function tick(dt){
    if(!active())return;
    time+=dt;
    // closeBills is the existing four-metre census. Walking away from a
    // mob without defeating it should never earn a musical resolution.
    if(time>=restUntil){
      if(time>=packUntil||time-firstDown>2.2)knocked=0;
      if(room.closeBills>=4)packUntil=time+2.2;
      if(time<packUntil&&knocked>=3&&(room.closeBills<=1||knocked>=8)&&time-last<=1.8){
        resolveUntil=time+1.15;restUntil=time+5;packUntil=knocked=0;
      }
    }
    if(lab&&summaryUntil>0&&time>=summaryUntil){
      summaryUntil=0;summary.textContent=paid.size?'Combos ready':'Find the gold mug';
    }
    for(const [b,s] of shove)if(s.end<time||s.born!==b.born||!world.usable(b))shove.delete(b);
    for(const [b,r] of rest)if(r.until<time||r.born!==b.born)rest.delete(b);
    for(let i=bursts.length-1;i>=0;i--)if(time-bursts[i].start>.58)bursts.splice(i,1);
    elemental(dt);links();rewards(dt);
  }
  function draw(){
    if(!active()||!room.looseKit){art?.hide();return;}
    if(!bursts.length&&!sheets.length&&!mugs.length&&!world.hazards.length&&!gems.length){art?.hide();return;}
    if(art?.kit!==room.looseKit){
      art?.hide();
      const kit=room.looseKit;
      art=kit.combos??=officeComboArt(room,kit,getQuality(),prefs);
    }
    art.draw(time,bursts,sheets,mugs,world.hazards,gems);
  }
  return {connect(api){world=api;},comparison:comboTest,kick,flash,frame,move,tumble,sweep,bulldoze,hit,conduct,chargeCoffee,heat,desk,paper,feed,
    travel,get links(){return counts;},get chainName(){return time-lastLink<1.17?label:'';},
    trail,collect,tick,draw,reset,save,toggle(){on=!on;},
    relays,
    relay(key,x,z){
      if(!active())return;
      relays[key]++;
      const name=key==='cooler'?'Power surge':'Toner flash';
      if(time-lastLink>.95&&close(x,z)){label=name;lastLink=time;}
      score(name,x,z,2);
    },
    collateral(x,z,n){if(active())score('Friendly fire',x,z,n);},
    defeat(b){
      if(active()&&!b.fee&&!b.isBoss&&time<packUntil&&close(b.x,b.z,4.6)){
        if(!knocked)firstDown=time;
        ++knocked;
      }
    },
    get rise(){return active()&&time-last<=1.2?rise:0;},
    takeClear(){
      if(!active()||time>=resolveUntil)return false;
      resolveUntil=fill=0;return true;
    },
    takeFill(){const play=fill;fill=0;return play&&active();}};
}
