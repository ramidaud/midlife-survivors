// Step 4. Timings and reach from src/data/weapons.js, contact windows from
// src/weapons_extra.js. The simulation uses metres and seconds.
window.createWeapons=function(room,rig,hero,bills,reserve,run,effects,jokes) {
  const {pixels,coffee,mix}=OFFICE, h=hero, fx=createWeaponFX(room,rig,hero,effects);
  const pips=room.hitPips=window.createHitPips?createHitPips(room):null; // Dec 25: hit indicators (?hits=0 turns them off)
  const tau=2*Math.PI,mods=room.legendary?.mods||{};
  let echo=0;
  let now=0, angle=0, heading=Math.PI/2, cells=0;
  // Stagger pre-equipped opening cues. New cards still fire on pickup.
  let brew=0, joke=h.dadJoke ? .8 : 0, no=h.wordNo?1.22:0;
  let remote=h.remote ? .22 : 0, podcast=h.podcast ? .48 : 0;
  // A slot can become another Bill or a Late Fee before a wave returns.
  // Track its incarnation separately from the projectile's repeat window.
  reserve.forEach((b,i)=>{b.weaponSlot=i; b.stagger=0;});
  // Coffee leaves from the cup itself, wherever the arm is (walk, jog, flourish).
  // Looked up again after a hero swap (Dec 16), so every hero's coffee leaves their own cup.
  let mugRoot=null,mugAt=null; const cup=new THREE.Vector3();
  const mugNow=()=>{if(rig&&mugRoot!==rig.root){mugRoot=rig.root;mugAt=rig.root.getObjectByName('MugSocket');}return mugAt;};
  function projectile() {
    return {kind:'',x:0,z:0,y0:0,dx:0,dz:0,dist:0,back:false,age:0,hits:0,
      until:new Float64Array(reserve.length),born:new Float64Array(reserve.length)};
  }
  // Grow once per occupied slot. Ordinary runs keep the small initial pool.
  const pool=Array.from({length:36},projectile);
  function launch(kind,a) {
    for (let i=0;i<OFFICE.projectileCap;i++) {
      const p=pool[i]??(pool[i]=projectile());
      if (p.kind) continue;
      p.kind=kind; p.dx=Math.sin(a); p.dz=Math.cos(a);
      p.x=h.x; p.z=h.z; p.y0=0; p.age=p.dist=p.hits=0; p.back=false; p.wallUntil=0;
      const mug=kind==='coffee'&&mugNow();
      if (mug) {
        mug.getWorldPosition(cup);
        p.x=cup.x; p.z=cup.z; p.y0=cup.y;
      }
      p.until.fill(0);
      return p;
    }
  }
  // Additional weapons draw their own contact shapes and share a base sound until evolved.
  function hit(b,kind,damage,dx,dz,look=kind) {
    if (b.isBoss && b.offscreen) return;
    if(room.living)damage*=room.living.damageMult*(1+.08*(room.fallout?.files||0));
    if (h.crit && Math.random()<h.crit) damage*=2;
    if (room.reactions) room.reactions.hit(b,dx,dz,kind);
    room.cinema?.impact(b,kind,dx,dz);
    if(kind!==look)more.contact(kind,b.x,b.z,dx,dz);
    else fx.hit(kind,b.x,b.z,dx,dz);
    const peak=effects.encore?.impact(kind,b.x,b.z);
    if(peak!=='evolved')effects.combat?.impact(look,peak);
    b.flash=mix.flash;
    if (h.checkedOff>0) damage*=OFFICE_ERRANDS.payoff.damage; // errand CHECKED OFF
    if (h.treat?.damage) damage*=h.treat.damage; // intern treat (FOOD COMA POWER)
    if (b.guard) damage=Math.max(1,Math.round(damage*b.guard)); // step 13: the Holiday Party's conga line soaks 3/4
    if ((b.isBoss||b.lead)&&room.living?.exposed?.(b)) damage*=1.25;
    if (b.unbeatable) {if (b.wind) b.wind(damage,dx,dz); return;} // step 13: the Gold Watch can't be beaten; hits wind it back
    damage+=room.combos?.hit(b,kind,dx,dz)||0;
    if(b.role==='chief'&&room.incidents?.covered?.(b))damage=Math.max(1,Math.ceil(damage*.4));
    if(b.elite)damage=room.chaos.mitigate(b,damage,kind);
    pips?.hit(b,h.seniorityDmg ? Math.ceil(damage*h.seniorityDmg) : damage);
    const before=b.hp;
    b.hp-=h.seniorityDmg ? Math.ceil(damage*h.seniorityDmg) : damage;
    const held=b.hp<=0&&room.finale?.hold(b);
    run.recordHit?.(before,b.hp,kind);
    if(held)return;
    if (kind==='no' && b.hp>0 && !b.isBoss) {
      // Step along the collision map so even a capped shove respects walls.
      for (let left=Math.min(520,h.noPush)*(mods.wordNo===1?2:1)/pixels;left>0;left-=.1) {
        const step=Math.min(.1,left);
        room.move(b,b.radius,dx*step,dz*step);
      }
    }
    if (b.hp<=0) {
      run.pay(b,kind); effects.defeat(b,kind); b.kx=dx*2.2; b.kz=dz*2.2;
    } else if (b.lead==='department')return;
    else if (kind==='joke' && !b.isBoss) {
      b.stagger=h.punStorm?.32:.24; b.staggerBorn=b.born;
      b.sx=dx*70/pixels; b.sz=dz*70/pixels;
    } else if (kind!=='no') room.move(b,b.radius,dx*.12,dz*.12);
  }
  // Breakable walls (breaches.js) soak up hits like a very patient Bill.
  const walls=room.gates.filter(g=>g.breach).concat(room.breakables||[]);
  function strike(g,n,kind){
    if(!g.views)return room.damageBreach(g,n);
    room.smash(g,n,false,kind);
    if(g.open)room.furniture?.secondary(g,kind);
  }
  function wallAt(x,z,r) {
    for (let i=0;i<walls.length;i++) {
      const g=walls[i];
      if (g.open || g._opening) continue;
      const dx=Math.max(Math.abs(x-g.x)-g.w/2,0), dz=Math.max(Math.abs(z-g.z)-g.d/2,0);
      if (dx*dx+dz*dz<=r*r) return g;
    }
    return null;
  }
  function pulse(kind,radius,damage) {
    room.personality?.fire(kind);fx.fire(kind,radius);
    room.furniture?.contact(kind,h.x,h.z,radius);
    for (const g of walls) {
      const dx=Math.max(Math.abs(h.x-g.x)-g.w/2,0), dz=Math.max(Math.abs(h.z-g.z)-g.d/2,0);
      if (!g.open && dx*dx+dz*dz<=radius*radius) strike(g,damage,kind);
    }
    for (let i=0;i<bills.length;i++) {
      const b=bills[i], dx=b.x-h.x,dz=b.z-h.z,d2=dx*dx+dz*dz;
      if (b.dying || b.ghost || d2>radius*radius) continue;
      const d=Math.sqrt(d2);
      hit(b,kind,damage,d?dx/d:1,d?dz/d:0);
    }
  }
  function fire(dt,target) {
    if (h.walking) heading=h.face;
    const aim=target ? Math.atan2(target.x-h.x,target.z-h.z) : heading;
    brew-=dt;
    if (!h.skipCoffee && brew<=0 && target) {
      launch('coffee',aim);
      if(h.coldBrew){
        const spread=mods.coffee===2?.09:.22;
        launch('coffee',aim-spread);launch('coffee',aim+spread);
        if(mods.coffee===1){launch('coffee',aim-.44);launch('coffee',aim+.44);}
      }
      room.personality?.fire('coffee');fx.fire('coffee',0,aim); effects.combat?.shot();
      brew=Math.max(-dt,brew)+Math.round(h.interval*h.cd)/1000;
    }
    if (h.remote && (remote-=dt)<=0) {
      const count=h.remoteCount+(mods.remote===1?2:0);
      for (let i=0;i<count;i++) launch('remote',aim+(i-(count-1)/2)*.35);
      room.personality?.fire('remote');fx.fire('remote'); remote+=h.remoteMs*h.cd/1000;
    }
    if (h.podcast && (podcast-=dt)<=0) {
      launch('pod',heading);
      if(h.bingeMode){launch('pod',heading-.3);launch('pod',heading+.3);}
      if(mods.podcast===1)launch('pod',heading+Math.PI);
      room.personality?.fire('pod');fx.fire('pod'); podcast+=h.podMs*h.cd/1000;
    }
    const total=h.sheetCount*(mods.spreadsheet===1?2:1);
    if (h.spreadsheet && cells<total) {
      room.personality?.fire('cell');fx.fire('cell');
      while(cells<total){
        const cell=launch('cell',0);
        if(!cell)break;
        cell.dist=cells++;
      }
    }
    if(echo>0&&(echo-=dt)<=0)pulse('joke',h.jokeRadius/pixels,h.jokeDamage);
    if (h.dadJoke && (joke-=dt)<=0) {
      if(mods.dadJoke===2)echo=.45;
      pulse('joke',h.jokeRadius*(mods.dadJoke===1?1.42:1)/pixels,h.jokeDamage); joke+=Math.round(h.jokeMs*h.cd)/1000;
      if (jokes) jokes.pulse();
    }
    if (h.wordNo && (no-=dt)<=0) {
      if(h.healthyBoundaries){
        h.boundariesPulse=(h.boundariesPulse||0)+1;
        if((mods.wordNo===2||h.boundariesPulse%2===0)&&h.hp<h.maxHp){h.hp++;effects.ding?.();}
      }
      pulse('no',h.noRadius/pixels,h.noDamage); no+=Math.round(3200*h.cd)/1000;
    }
  }
  function step(p,dt) {
    const k=p.kind,oldX=p.x,oldZ=p.z;
    let radius,damage,delay;
    p.age+=dt;
    if (k==='cell') {
      const outer=mods.spreadsheet===1&&p.dist>=h.sheetCount;
      const a=(outer?-angle:angle)+tau*p.dist/(mods.spreadsheet===1?h.sheetCount:cells);
      const radiusOfOrbit=h.sheetRadius*(outer?1.65:1)/pixels;
      p.dx=Math.sin(a); p.dz=Math.cos(a);
      p.x=h.x+p.dx*radiusOfOrbit; p.z=h.z+p.dz*radiusOfOrbit;
      radius=h.pivotTable?16:11; damage=h.sheetDamage; delay=mods.spreadsheet===2?.24:.45;
    } else if (k==='remote') {
      p.dist+=520/pixels*dt*(p.back?-1.15:1);
      if (p.dist<=0 && p.back) {p.kind='';return;}
      if (p.dist>=h.remoteRange/pixels) p.back=true;
      p.x=h.x+p.dx*p.dist; p.z=h.z+p.dz*p.dist;
      radius=h.smartTv?18:12; damage=h.remoteDamage*(p.back&&mods.remote===2?2:1); delay=.35;
    } else {
      const pod=k==='pod', speed=pod?480:coffee.speed;
      const travel=Math.min(speed*dt,(pod?480*1.3:h.range)-p.dist)/pixels;
      p.x+=p.dx*travel; p.z+=p.dz*travel; p.dist+=travel*pixels;
      radius=pod?14:coffee.size; damage=pod?h.podDamage:h.damage; delay=10;
    }
    for (let i=0;i<bills.length;i++) {
      const b=bills[i], dx=p.x-b.x,dz=p.z-b.z;
      const r=radius/pixels+(k==='coffee'?b.radius:b.size*OFFICE.bill.size/(2*pixels));
      if (b.dying || b.ghost || dx*dx+dz*dz>r*r) continue;
      const id=b.weaponSlot;
      if (p.until[id]>now && p.born[id]===b.born) continue;
      p.born[id]=b.born; p.until[id]=now+delay;
      hit(b,k,damage,p.back?-p.dx:p.dx,p.back?-p.dz:p.dz);
      if ((k==='coffee' && ++p.hits>=(mods.coffee===2?6:h.coldBrew?3:1))||(k==='pod' && ++p.hits>=h.pierce*(mods.podcast===2?2:1))) {p.kind='';return;}
    }
    room.furniture?.contact(k,p.x,p.z,radius/pixels,p.x,p.z,p.x-oldX,p.z-oldZ);
    const wall=walls.length && wallAt(p.x,p.z,radius/pixels);
    if (wall && !(p.wallUntil>now)) {
      fx.hit(k,p.x,p.z,-p.dx,-p.dz);
      const peak=effects.encore?.impact(k,p.x,p.z);
      if(peak!=='evolved')effects.combat?.impact(k,peak);
      strike(wall,damage,k);
      p.wallUntil=now+(k==='coffee'?0:delay);
      if (k==='coffee'||k==='pod') {p.kind='';return;}
      if (k==='remote') p.back=true;
    }
    if ((k==='coffee' && p.dist>=h.range)||(k==='pod' && p.age>=1.3)) p.kind='';
  }
  // Dec 15: the seven loadout weapons from the 2D game (weapons-more.js).
  const more=createMoreWeapons(room,h,bills,reserve.length,hit,effects);
  function tick(dt,target,disabled) {
    fx.tick(dt);
    pips?.tick(dt);
    if (jokes) jokes.tick();
    if (disabled) {
      for (let i=0;i<pool.length;i++) pool[i].kind='';
      cells=0;
      return;
    }
    more.tick(dt,target);
    now+=dt; angle+=(mods.spreadsheet===2?5.8:3.4)*dt;
    if (angle>=tau) {
      angle-=tau;
      if (cells) fx.fire('cell');
    }
    fire(dt,target);
    for (let i=0;i<pool.length;i++) if (pool[i].kind) step(pool[i],dt);
  }
  // Step 7. Retry reuses the projectile and rendering pools.
  function reset() {
    tick(10,null,true);
    echo=now=angle=brew=0; heading=Math.PI/2;
    joke=h.dadJoke ? .8 : 0; no=h.wordNo ? 1.22 : 0;
    remote=h.remote ? .22 : 0; podcast=h.podcast ? .48 : 0;
    more.reset(); if (jokes) jokes.reset();
  }
  const names={wordNo:'no',dadJoke:'joke',spreadsheet:'cell',podcast:'pod'};
  const looks={casserole:'no',phones:'no',chair:'remote',replyAll:'no',ooo:'no',sticky:'no',thermo:'no'};
  room.specials?.arm((b,key,amount,dx,dz)=>{
    const kind=names[key]||key;
    hit(b,kind,amount,dx,dz,looks[kind]||kind);
  });
  return {tick,reset,absorb:more.absorb,draw:()=>{fx.draw(pool);more.draw();fx.end();pips?.draw();}};
};
