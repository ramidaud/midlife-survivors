(async () => {
  'use strict';
  const T=THREE, $=s=>document.querySelector(s), all=s=>Array.from(document.querySelectorAll(s));
  const {pixels,player,coffee,gem,level,boost,spawn,body,view,mix,timing}=OFFICE;
  const params=new URLSearchParams(location.search);
  const start=campusStart(params);
  const touch=navigator.maxTouchPoints>0 || matchMedia('(pointer: coarse)').matches;
  let quality=['phone','high'].includes(params.get('q')) ? params.get('q') :
    touch || innerWidth<1024 ? 'phone' : 'high';
  const meter=$('#meter'), stage=$('#stage'), hint=$('#hint'), sheet=$('dialog');
  meter.hidden=params.get('meter')!=='1';
  const test=meter.hidden ? 0 : T.MathUtils.clamp(parseInt(params.get('bills'),10)||0,0,spawn.max);
  const preview=params.get('payoff')==='1';
  const mode=$('#mode'), pay=$('#pay');
  document.body.classList.toggle('touch',touch);
  document.body.classList.toggle('preview',preview);
  $('#trial').hidden=!preview;
  mode.textContent=preview?'Back to office':'Try payoffs';
  mode.onclick=()=>{
    const url=new URL(location.href);
    if (preview) url.searchParams.delete('payoff');
    else url.searchParams.set('payoff','1');
    location.href=url;
  };
  const room=createOffice(stage,quality);
  const {scene,camera,renderer,bounds}=room;
  const loader=new T.GLTFLoader();
  const [game,swarm]=await Promise.all([loader.loadAsync('models/artie-game.glb'),
    loader.loadAsync('models/bill-swarm.glb'),room.load(),document.fonts.load('16px Silkscreen')]);
  const hero={...start,hp:player.hp,speed:player.speed,interval:coffee.every,damage:coffee.damage,
    walking:false,xp:0,level:1,need:level.first,mercy:0};
  const bills=[], gems=[], shots=[];
  const rig=createArtie(room,game), effects=createDefeats(room), crowd=createCrowd(room,swarm.scene,hero,bills);
  let elapsed=0, cooldown=0, playing=false, celebration=0;
  const clamp=T.MathUtils.clamp, S=Math.SQRT1_2;
  const elevation=view.elevation*Math.PI/180, sin=Math.sin(elevation), cos=Math.cos(elevation);
  let cx=start.x, cz=start.z, zoom='close';
  // Diagnostic switches (diag.js, ?diag=1). All off in normal play.
  const D={ratio:0, noEvents:false, blank:false}, empty=new T.Scene();
  function resize() {
    const w=stage.clientWidth,h=stage.clientHeight;
    if (!w || !h) return;
    // Match office-sample on Phone. Keep projection and HUD in CSS pixels.
    const native=devicePixelRatio || 1;
    const ratio=D.ratio || (quality==='phone' ? Math.min(native,OFFICE.phonePixelRatio) : native);
    const canvas=renderer.domElement;
    if (canvas.width!==Math.floor(w*ratio) || canvas.height!==Math.floor(h*ratio) ||
        renderer.getPixelRatio()!==ratio) {
      renderer.setDrawingBufferSize(w,h,ratio);
      canvas.style.width=w+'px';
      canvas.style.height=h+'px';
    }
    const unit=view[zoom]/Math.sqrt(w*h);
    camera.right=w*unit/2; camera.left=-camera.right;
    camera.top=h*unit/2; camera.bottom=-camera.top;
    camera.updateProjectionMatrix();
  }
  function aim(dt) {
    // Project the four viewport corners onto the floor. Stop tracking at the walls,
    // yielding just enough at cutaway corners to keep Artie clear of the HUD.
    const margin=S*(camera.right+camera.top/sin);
    const mx=Math.min(margin,(bounds.x1-bounds.x0)/2);
    const mz=Math.min(margin,(bounds.z1-bounds.z0)/2);
    const dx=clamp(hero.x,bounds.x0+mx,bounds.x1-mx)-hero.x;
    const dz=clamp(hero.z,bounds.z0+mz,bounds.z1-mz)-hero.z;
    const side=clamp((dx+dz)*S,-camera.right*.62,camera.right*.62);
    const limit=Math.max(0,camera.top*.62-body.hero*.42)/sin;
    const depth=clamp((dz-dx)*S,-limit,limit);
    const k=1-Math.exp(-dt/view.follow);
    cx+=(hero.x+S*(side-depth)-cx)*k;
    cz+=(hero.z+S*(side+depth)-cz)*k;
    const y=body.hero*.44;
    camera.position.set(cx-60*cos*S,y+60*sin,cz+60*cos*S);
    camera.lookAt(cx,y,cz);
    room.updateSkyParallax(cx);
    room.follow(hero.x,hero.z);
  }
  function pressed(attr,value) {
    for (const b of all('[data-'+attr+']')) b.setAttribute('aria-pressed',b.dataset[attr]===value);
  }
  pressed('quality',quality);
  for (const b of all('[data-quality]')) b.onclick=async()=>{
    const q=b.dataset.quality;
    if (!playing || quality===q) return;
    playing=false;
    $('#curtain').hidden=false;
    try {
      await room.setQuality(q);
      quality=q;
      resize();
      pressed('quality',q);
      const url=new URL(location.href);
      url.searchParams.set('q',q);
      history.replaceState(null,'',url);
      renderer.compile(scene,camera);
      draw(); await frame(); draw(); await frame();
    } catch (error) {
      console.error(error);
      hint.hidden=false;hint.textContent="Could not switch quality. Check your connection.";
    } finally {
      last=performance.now();
      $('#curtain').hidden=true; playing=true;
    }
  };
  for (const b of all('[data-zoom]')) b.onclick=()=>{
    zoom=b.dataset.zoom; pressed('zoom',zoom); resize();
  };
  addEventListener('resize',resize);
  resize(); aim(10);


  // Touch-zone stick (Ben's playtest, Dec 14): catch either thumb anywhere in
  // the lower 70%. Direction is thumb vs. the stick's own base, and the base
  // trails the thumb past the rim so turning around is instant.
  const keys=new Set(), stick=$('#stick'), knob=$('#stick i'), rest=$('#rest');
  let pointer=null, ox,oy,sx=0,sy=0, padLatch=false;
  function release() { pointer=null; sx=sy=0; stick.hidden=true; rest.classList.remove('steering'); }
  stage.onpointerdown=e=>{
    if (preview || !playing || pointer!==null || e.clientY<innerHeight*.3) return;
    pointer=e.pointerId; stage.setPointerCapture(pointer);
    ox=e.clientX; oy=e.clientY;
    stick.style.left=ox+'px'; stick.style.top=oy+'px';
    knob.style.left=knob.style.top='50%'; stick.hidden=false;
    rest.classList.add('steering');
  };
  stage.onpointermove=e=>{
    if (pointer!==e.pointerId) return;
    let x=e.clientX-ox,y=e.clientY-oy;
    const d=Math.hypot(x,y),r=view.stick;
    if (d>r) {
      ox=e.clientX-x/d*r; oy=e.clientY-y/d*r; x=x/d*r; y=y/d*r;
      stick.style.left=ox+'px'; stick.style.top=oy+'px';
    }
    sx=x/r; sy=y/r;
    knob.style.left=50+50*sx+'%'; knob.style.top=50+50*sy+'%';
  };
  stage.onlostpointercapture=stage.onpointercancel=stage.onpointerup=e=>{if(pointer===e.pointerId) release();};
  addEventListener('blur',()=>{keys.clear();release();});
  addEventListener('pointerdown',effects.audioInit,{once:true});
  addEventListener('keydown',effects.audioInit,{once:true});
  const cards=all('#cards button'), again=$('#again');
  const descriptions=all('small');
  descriptions[0].textContent=Math.round((1-boost.interval)*100)+'% less wait';
  descriptions[1].textContent='+'+boost.damage+' damage';
  descriptions[2].textContent='+'+Math.round((boost.walk-1)*100)+'% speed';
  function showChoices(ended,killer) {
    release(); keys.clear();
    if (ended) run.result(killer); // Step 3 terminal sheet
    else $('h1').textContent='Level '+hero.level;
    $('#cards').hidden=ended; again.hidden=!ended;
    sheet.showModal();
    cards[0].disabled=hero.interval<=boost.minimum;
    if (cards[0].disabled) descriptions[0].textContent='Max speed';
    (ended?again:cards.find(b=>!b.disabled)).focus();
  }
  sheet.oncancel=e=>e.preventDefault();
  cards.forEach((button,i)=>button.onclick=()=>{
    if (i===0) hero.interval=Math.max(boost.minimum,Math.round(hero.interval*boost.interval));
    if (i===1) hero.damage+=boost.damage;
    if (i===2) hero.speed=Math.round(hero.speed*boost.walk);
    sheet.close(); stage.focus();
  });
  function select(dir) {
    const available=cards.filter(b=>!b.disabled);
    if (again.hidden) available[(available.indexOf(document.activeElement)+dir+available.length)%available.length].focus();
  }
  addEventListener('keydown',e=>{
    const key=e.key.toLowerCase();
    if (sheet.open) {
      if (e.repeat) {e.preventDefault();return;}
      if (key.startsWith('arrow')) {e.preventDefault();select(['arrowup','arrowleft'].includes(key)?-1:1);}
      if (again.hidden && /^[123]$/.test(key)) cards[+key-1].click();
    } else if (key.startsWith('arrow') || ['w','a','s','d'].includes(key)) {
      e.preventDefault();keys.add(key);
    }
  });
  addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
  function input(dt) {
    let x=+ (keys.has('d')||keys.has('arrowright')) - (keys.has('a')||keys.has('arrowleft'));
    let y=+ (keys.has('s')||keys.has('arrowdown')) - (keys.has('w')||keys.has('arrowup'));
    if (pointer!==null) {x=sx;y=sy;}
    const pads=navigator.getGamepads?.();
    for(let i=0;pads && i<pads.length;i++) {
      const g=pads[i]; if (!g) continue;
      const ax=g.axes[0]||0,ay=g.axes[1]||0, press=g.buttons[0]?.pressed;
      const left=g.buttons[14]?.pressed||g.buttons[12]?.pressed||ax<-.6||ay<-.6;
      const right=g.buttons[15]?.pressed||g.buttons[13]?.pressed||ax>.6||ay>.6;
      if (sheet.open && !padLatch) {
        if (press) document.activeElement.click();
        else if (left||right) select(left?-1:1);
      }
      padLatch=left||right||press;
      if (Math.hypot(ax,ay)>view.deadZone) {x=ax;y=ay;}
      break;
    }
    if (sheet.open || celebration>0) return;
    const length=Math.hypot(x,y), px=hero.x,pz=hero.z;
    if (length>view.deadZone) {
      const step=hero.speed/pixels*dt*S/Math.max(1,length);
      room.move(hero,body.heroRadius,(x-y)*step,(x+y)*step);
    }
    hero.walking=hero.x!==px||hero.z!==pz;
    if (hero.walking) hero.face=Math.atan2(hero.x-px,hero.z-pz);
  }

  // Reuse slots for the entire run. At capacity, bank additional XP in an existing gem.
  const reserve=Array.from({length:spawn.max},()=>({}));
  // Step 3 uses the same pooled slots for Bills and Late Fees.
  const run=createRun({params,hero,bills,reserve,room,test});
  const spareGems=Array.from({length:spawn.max},()=>({}));
  const spareShots=Array.from({length:Math.ceil(coffee.range/coffee.speed*1000/boost.minimum)+1},()=>({}));
  function instances(shape,color,capacity) {
    const mesh=new T.InstancedMesh(shape,new T.MeshToonMaterial({color:room.col(color),
      gradientMap:room.toonSteps,emissive:room.col(color),emissiveIntensity:.55}),capacity);
    mesh.frustumCulled=false; mesh.count=0;
    scene.add(mesh); return mesh;
  }
  const stones=instances(new T.OctahedronGeometry(gem.size/pixels),gem.color,spawn.max);
  // r128 sizes lazy color buffers from the current draw count, initially zero.
  stones.instanceColor=new T.InstancedBufferAttribute(new Float32Array(spawn.max*3),3).setUsage(T.DynamicDrawUsage);
  const splashes=instances(new T.IcosahedronGeometry(coffee.size/pixels,1),0xef9347,spareShots.length*3);
  const dummy=new T.Object3D();
  const glint=new T.Color(4,4,4), blue=new T.Color(1,1,1);
  function drawLoot() {
    let visible=0;
    for (let i=0;i<gems.length;i++) {
      const g=gems[i];
      if (g.age<0) continue;
      const jump=Math.sin(Math.PI*Math.min(1,g.age/mix.jump));
      dummy.position.set(g.x,.21+.035*Math.sin(elapsed*5+i)+jump*.48,g.z);
      dummy.rotation.set(0,elapsed*2+i,0);
      dummy.scale.set(1,1.4,1).multiplyScalar(1+.65*jump);
      stones.setColorAt(visible,g.age<mix.flash ? glint : blue);
      dummy.updateMatrix();stones.setMatrixAt(visible++,dummy.matrix);
    }
    stones.count=visible; stones.instanceColor.needsUpdate=true; stones.instanceMatrix.needsUpdate=true;
    for (let i=0;i<shots.length;i++) {
      const s=shots[i];
      for (let j=0;j<3;j++) {
        dummy.position.set(s.x-j*s.dx*.18,.65+.08*j,s.z-j*s.dz*.18);
        dummy.scale.setScalar(1-.32*j);
        dummy.updateMatrix(); splashes.setMatrixAt(i*3+j,dummy.matrix);
      }
    }
    splashes.count=shots.length*3; splashes.instanceMatrix.needsUpdate=true;
  }
  function spawnBill(visible) {
    const b=reserve.pop();
    if (!b) return;
    // Pick a point just outside one screen edge, then invert the iso projection.
    const pad=visible ? -body.bill/2 : body.bill;
    for (let n=0;n<100;n++) {
      let u=Math.random()*2-1,v=Math.random()*2-1;
      if (!visible) {
        if (Math.random()<.5) u=Math.sign(u); else v=Math.sign(v);
      }
      u*=camera.right+pad;
      v=(v*(camera.top+pad)-body.hero*.44*cos)/sin;
      b.x=cx+(u-v)*S; b.z=cz+(u+v)*S;
      if (b.x<bounds.x0 || b.x>bounds.x1 || b.z<bounds.z0 || b.z>bounds.z1 || !crowd.reachable(b)) continue;
      run.spawn(b);
      b.face=Math.atan2(hero.x-b.x,hero.z-b.z);
      bills.push(b); return;
    }
    reserve.push(b);
  }
  function remove(list,i,pool) {
    pool.push(list[i]);
    list[i]=list[list.length-1];list.pop();
  }
  function payoffs(dt) {
    let popped=0;
    for (const b of bills) {
      if (!b.dying) continue;
      b.t+=dt;
      if (b.kx||b.kz) {
        room.move(b,b.radius,b.kx*dt,b.kz*dt);
        b.px=b.x; b.pz=b.z;
        const fade=Math.exp(-dt*6); b.kx*=fade; b.kz*=fade;
      }
      if (b.t>=b.popAt) popped++;
    }
    if (!popped) return;
    effects.pop(popped);
    for (let i=bills.length-1;i>=0;i--) {
      const b=bills[i];
      if (!b.dying || b.t<b.popAt) continue;
      effects.finish(b,popped);
      const g=spareGems.pop();
      if (g) {
        g.x=b.x; g.z=b.z; g.value=gem.xp; g.pulled=false;
        g.age=b.t-mix.gem-dt;
        gems.push(g);
      } else gems[0].value+=gem.xp;
      remove(bills,i,reserve);
    }
  }
  function combat(dt) {
    cooldown-=dt; hero.mercy-=dt;
    payoffs(dt);
    let nearest=null, distance=coffee.range/pixels;
    for(let i=bills.length-1;i>=0;i--) {
      const b=bills[i];
      if (b.dying) continue;
      const d=Math.hypot(hero.x-b.x,hero.z-b.z);
      if (d<=distance) {nearest=b;distance=d;}
      if (d<body.heroRadius+b.radius && hero.mercy<=0) {
        if (!test) hero.hp=Math.max(0,hero.hp-run.damage(b));
        hero.mercy=player.mercy/1000;
        rig.play('Hurt');
        if (hero.hp<=0) {showChoices(true,b.kind);return;}
      }
    }
    if (nearest && cooldown<=0 && !D.noEvents) {
      const s=spareShots.pop();
      s.x=hero.x; s.z=hero.z; s.left=coffee.range/pixels;
      s.dx=(nearest.x-hero.x)/(distance||1); s.dz=(nearest.z-hero.z)/(distance||1);
      shots.push(s); cooldown=hero.interval/1000+Math.max(-dt,cooldown);
    }
    for (let i=shots.length-1;i>=0;i--) {
      const s=shots[i],step=Math.min(s.left,dt*coffee.speed/pixels);
      s.x+=s.dx*step;s.z+=s.dz*step;s.left-=step;
      for (const b of bills) {
        if (b.dying || Math.hypot(s.x-b.x,s.z-b.z)>b.radius+coffee.size/pixels) continue;
        s.left=0; b.flash=mix.flash;
        b.hp-=hero.damage;
        // Keep hit Bills moving: a small shove on every splash, and a slide
        // away from the coffee while the payoff plays, so nothing stops dead.
        if (b.hp<=0) {run.pay(b);effects.defeat(b);b.kx=s.dx*2.2;b.kz=s.dz*2.2;}
        else room.move(b,b.radius,s.dx*.12,s.dz*.12);
        break;
      }
      if (s.left<=0) remove(shots,i,spareShots);
    }
    collect(dt);
  }
  function collect(dt) {
    for (let i=gems.length-1;i>=0;i--) {
      const g=gems[i], dx=hero.x-g.x,dz=hero.z-g.z,d=Math.hypot(dx,dz);
      g.age+=dt;
      if (g.age<mix.flash) continue;
      if (preview ? g.age>=mix.pull : d<gem.radius/pixels) g.pulled=true;
      if (!g.pulled) continue;
      const step=dt*gem.speed/pixels;
      if (d>Math.max(step,player.size/(2*pixels))) {g.x+=dx*step/d;g.z+=dz*step/d;continue;}
      effects.ding();
      if (!test && !preview) hero.xp+=g.value;
      remove(gems,i,spareGems);
      if (hero.xp>=hero.need) {
        hero.xp-=hero.need;hero.level++;
        hero.need=Math.round(hero.need*level.growth)+level.step;
        hero.walking=false;hero.face=-Math.PI/4;
        rig.play('Level-up');celebration=rig.duration;
        break;
      }
    }
  }
  // A separate practice run uses the exact same lethal hit, pools and gem paths.
  // Arrange the crowd in screen-space rows around Artie, skipping furniture.
  let group=1, trialTime=-1;
  function arrange(n) {
    group=n;
    pressed('size',String(n));
    while (bills.length) reserve.push(bills.pop());
    while (gems.length) spareGems.push(gems.pop());
    const positions=[];
    const hx=(hero.x-cx+hero.z-cz)*S, hz=(hero.z-cz-hero.x+cx)*S;
    for (let spacing=.83;positions.length<n;spacing*=.85) {
      positions.length=0;
      for(let row=-12;row<=12;row++) for(let col=-12;col<=12;col++) {
        const u=(col+.5*(row%2))*spacing, v=row*spacing;
        if (Math.abs(u+hx)>camera.right-.45 || Math.abs((v+hz)*sin+.22)>camera.top*.77-.38) continue;
        if (Math.hypot(u,v*.65)<.96) continue;
        const x=hero.x+(u-v)*S, z=hero.z+(u+v)*S;
        if (x<bounds.x0 || x>bounds.x1 || z<bounds.z0 || z>bounds.z1 || !room.free(x,z,body.billRadius)) continue;
        positions.push({x,z,score:u*u+v*v*.62});
      }
      if (spacing<.3) break;
    }
    positions.sort((a,b)=>a.score-b.score);
    for (const {x,z} of positions.slice(0,n)) {
      const b=reserve.pop();
      b.x=x; b.z=z; b.face=-Math.PI/4+(hero.x-x)*.13;
      run.init(b,'bill');
      bills.push(b);
    }
    pay.textContent='Pay off '+bills.length;
    for (const button of all('[data-size]')) button.disabled=false;
    pay.disabled=false;
    trialTime=-1;
  }
  for(const btn of all('[data-size]')) btn.onclick=()=>arrange(+btn.dataset.size);
  pay.onclick=()=>{
    if(!playing || trialTime>=0) return;
    effects.audioInit();
    for (const b of bills) effects.defeat(b);
    trialTime=0;
    for (const button of all('[data-size]')) button.disabled=true;
    pay.disabled=true;
    pay.textContent=bills.length+' paid!';
  };
  if (preview) {
    addEventListener('resize',()=>{aim(10);if(trialTime<0) arrange(group);});
    addEventListener('keydown',e=>{
      if(e.code==='Space' && !e.repeat) {e.preventDefault();pay.click();}
    });
  }
  function simulate(dt,activeSeconds) {
    if (preview) {
      elapsed+=dt;
      if (trialTime>=0) {
        trialTime+=dt;
        payoffs(dt); collect(dt);
        if (trialTime>=mix.reset) arrange(group);
      }
      effects.tick(dt); room.tick(dt); rig.tick(hero,dt,false);
      return;
    }
    input(dt);
    if (sheet.open) return;
    if (celebration>0) {
      rig.tick(hero,dt,true);
      celebration-=dt;
      if (celebration<=0) showChoices(false);
      return;
    }
    elapsed+=dt;
    aim(dt);
    // Step 3 clock uses active wall time, independent of the physics step cap.
    if (run.tick(activeSeconds,spawnBill)) {showChoices(true);return;}
    crowd.chase(dt); combat(dt);
    if (test && bills.length<test) spawnBill(true);
    effects.tick(dt);room.tick(dt);
    rig.tick(hero,dt,celebration>0);
  }
  function draw() {
    crowd.draw();drawLoot();
    renderer.render(D.blank?empty:scene,camera);
  }
  const hp=$('#hp'), lvl=$('#level'), count=$('#count'), bar=$('#xp i');
  let oldHp,oldLevel,oldCount,oldXp;
  const areaLabel=$("#area");
  let area,until=0;
  function locationCue() {
    const a=OFFICE_LAYOUT.departments.find(d=>Math.abs(hero.x*pixels-d.x)<=d.width/2 && Math.abs(hero.z*pixels-d.y)<=d.height/2);
    if(a!==area){
      area=a;
      if(a){
        areaLabel.replaceChildren();
        const b=document.createElement('b');
        b.textContent=a.name;
        areaLabel.append(b,' · ',a.joke);
        areaLabel.hidden=false;until=elapsed+4;
      }
    }
    if(elapsed>until && !areaLabel.hidden)areaLabel.hidden=true;
  }
  function hud() {
    run.displayAge();
    if(!test && !preview) locationCue();
    if (oldHp!==hero.hp) {oldHp=hero.hp;hp.textContent='HP '+hero.hp+'/'+player.hp;}
    if (oldLevel!==hero.level) {oldLevel=hero.level;lvl.textContent='Lv '+hero.level;}
    if (oldCount!==bills.length) {oldCount=bills.length;count.textContent=bills.length+' Bills';}
    if (oldXp!==hero.xp) {oldXp=hero.xp;bar.style.transform='scaleX('+hero.xp/hero.need+')';}
    if (!hint.hidden && (hero.walking || elapsed>5 || test)) hint.hidden=true;
  }
  const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
  // Upload every render path and sample every clip behind the curtain.
  for (let i=0;i<spawn.max;i++) spawnBill(true);
  gems.push({x:0,z:0,age:0}); shots.push({x:0,z:0,dx:1,dz:0});
  renderer.compile(scene,camera);
  for (const name of ['Idle','Walking','Hurt','Level-up','Idle']) {
    hero.walking=name==='Walking'||name==='Hurt';
    rig.play(name);
    rig.tick(hero,1/60,name==='Level-up');
    draw(); await frame();
  }
  gems.pop(); shots.pop();
  // Exercise the real chase and collision loop during the existing settle period.
  // Discard practice positions so a new run starts with fresh, undamaged Bills.
  const settle=performance.now();
  while (performance.now()-settle<timing.settle) {
    crowd.chase(1/60);
    rig.tick(hero,1/60,false); room.tick(1/60);
    draw(); await frame();
  }
  while (bills.length) reserve.push(bills.pop());
  if (!preview) for (let i=0;i<test;i++) spawnBill(true);
  draw();
  await frame();
  hint.textContent=touch?'Drag anywhere low on the screen to walk. Coffee fires automatically.':'Move with WASD, arrows or a stick. Coffee fires automatically.';
  let last=await frame(), since=last,frames=0,hitches=0,worst=0;
  if (preview) {hint.hidden=true;arrange(1);}
  playing=true; hud(); $('#curtain').hidden=true;
  document.addEventListener('visibilitychange',()=>{last=since=performance.now();frames=0;});
  function loop(now) {
    const ms=Math.max(0,now-last);last=now;
    if (playing && !document.hidden) {
      const t0=performance.now();
      simulate(Math.min(timing.maxStep,ms/1000),ms/1000);
      const t1=performance.now();
      draw();
      const t2=performance.now();
      hud();
      if (window.PLAY_FRAME) window.PLAY_FRAME(now,ms,t1-t0,t2-t1,t0-now);
      if (!meter.hidden) {
        if (ms>timing.hitch) hitches++;
        worst=Math.max(ms,worst);frames++;
        if (now-since>=1000) {
          const info=renderer.info.render;
          meter.textContent=(test?'Test · ':'')+Math.round(frames*1000/(now-since))+' fps · '+hitches+
            ' hitches · worst '+worst.toFixed(1)+' ms · '+info.calls+' calls · '+info.triangles+' tris';
          since=now;frames=0;
        }
      }
    }
    // Frames while paused (loading, a sheet) still reach the diagnostic, flagged, so no time goes unseen.
    else if (window.PLAY_FRAME) window.PLAY_FRAME(now,ms,0,0,-1);
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
  window.PLAY={get age(){return run.age;},room,hero,aim,renderer,scene,camera,crowd,D,resize,get bills(){return bills.length;},quality:()=>quality};
  if (params.get('diag')==='1' && window.runDiagnostic) window.runDiagnostic();
})().catch(error=>{
  console.error(error);
  document.querySelector('#curtain').textContent='Could not load the office. Reload to retry.';
});
