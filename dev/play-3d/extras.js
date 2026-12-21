// Office discoveries use the run clock. Nothing here advances under a sheet.
window.createOfficeExtras=function({room,run,hero,bills,bosses,crowd,loader,loot,bits,effects,params,drop,prefs,off}){
  const T=THREE,E=OFFICE.extras,{scene,camera,plan,P}=room,$=s=>document.querySelector(s);
  const mini=$('#mini'),props=room.breakables,near=([x,z],r)=>Math.hypot(hero.x-x,hero.z-z)<r;
  const seen=new Set(), point=new T.Vector3();
  let found=false,nextMap=0,held=0,tripped=false,outage=0,lastLine=-10,nextHit=0;
  const lights=room.officeLights.map(light=>({light,intensity:light.intensity,color:light.color.clone()}));
  const gates=room.gates.filter(g=>g.toDistrict==='closet');

  // Reuse the lobby evacuation poster. Draw the campus from actual collision coordinates.
  const posterTex=new T.TextureLoader().load('../../assets/stage/props/evac-map-v1.png');
  posterTex.encoding=T.sRGBEncoding;posterTex.magFilter=T.NearestFilter;
  const poster=new T.Sprite(new T.SpriteMaterial({map:posterTex,alphaTest:.3}));
  poster.scale.set(1.08,1.44,1);poster.position.set(E.map[0],.72,E.map[1]);scene.add(poster);
  const style=getComputedStyle(document.documentElement);
  const color=k=>style.getPropertyValue('--ms-'+k).trim();
  const ink=Object.fromEntries(['surface','line','text','danger','ok','paper','raised','border'].map(k=>[k,color(k)]));
  function paint(canvas,large){
    const c=canvas.getContext('2d'),{width:w,height:h}=canvas;
    const b=plan.bounds, scale=large?Math.min((w-28)/(b.x1-b.x0),(h-28)/(b.z1-b.z0)):w/30;
    c.setTransform(1,0,0,1,0,0);c.fillStyle=ink.surface;c.fillRect(0,0,w,h);
    c.translate(w/2,h/2);
    if(!large)c.rotate(Math.PI/4);
    c.scale(scale,scale);
    c.translate(large?-(b.x1+b.x0)/2:-hero.x,large?-(b.z1+b.z0)/2:-hero.z);
    for(const f of plan.floorRects){
      if(f.secret&&!gates[0].open)continue;
      c.fillStyle=seen.has(f.district)?ink.line:ink.raised;
      c.fillRect(f.x0,f.z0,f.w,f.d);
    }
    for(const s of plan.solids){
      if(s.open)continue;
      c.fillStyle=s.tag==='wall'?ink.surface:ink.raised;
      c.fillRect(s.x-s.w/2,s.z-s.d/2,s.w,s.d);
    }
    for(const g of room.gates){
      if(g.toDistrict==='closet'&&!g.open)continue;
      c.fillStyle=g.open?ink.ok:ink.danger;
      const x=Math.max(g.w,.85),z=Math.max(g.d,.85);
      c.fillRect(g.x-x/2,g.z-z/2,x,z);
    }
    if(large){
      c.font='bold 3.15px "Atkinson Hyperlegible", sans-serif';c.textAlign='center';c.fillStyle=ink.text;
      for(const a of plan.areas)if(seen.has(a.id))c.fillText(a.shortName,a.x/OFFICE.pixels,a.y/OFFICE.pixels+4,18);
    }
    const dot=(p,r,fill)=>{
      c.fillStyle=fill;c.beginPath();c.arc(p.x,p.z,r,0,Math.PI*2);c.fill();
    };
    for(const p of loot.floor)dot(p,.34,ink.paper);
    const boss=bosses.boss;
    if(boss){c.save();c.translate(boss.x,boss.z);c.rotate(Math.PI/4);c.fillStyle=ink.danger;c.fillRect(-.8,-.8,1.6,1.6);c.restore();}
    dot(hero,1.35,ink.surface);dot(hero,1,ink.text);
  }
  function discover(){
    if(!found&&near(E.map,1)){
      found=true;poster.visible=false;mini.hidden=false;effects.ding();
      run.router.story('YOU ARE HERE','Tap the map or press M for the whole office.',run.seconds);
    }
    if(run.seconds<nextMap)return;
    nextMap=run.seconds+.15;
    for(const f of plan.floorRects)if(hero.x>=f.x0&&hero.x<=f.x1&&hero.z>=f.z0&&hero.z<=f.z1)seen.add(f.district);
    if(found)paint(mini.firstElementChild,false);
  }

  // A short band in the story slot. Attack warnings have priority on compact screens.
  const feature=$('#feature');
  let until=0;
  // The 2D sheets use exact magenta as transparency (src/art-sheets.js).
  const portraits=new Map();
  function portrait(url){
    if(!portraits.has(url)){
      const img=new Image();img.src='../../'+url;
      portraits.set(url,img.decode().then(()=>{
        const c=document.createElement('canvas');c.width=img.width;c.height=img.height;
        const ctx=c.getContext('2d');ctx.drawImage(img,0,0);
        const data=ctx.getImageData(0,0,c.width,c.height),p=data.data;
        for(let i=0;i<p.length;i+=4)if(p[i]===255&&p[i+1]===0&&p[i+2]===255)p[i+3]=0;
        ctx.putImageData(data,0,0);return c.toDataURL();
      }).catch(()=>null));
    }
    return portraits.get(url);
  }
  run.router.feature=(type,key)=>{
    const boss=type==='boss',d=boss?SPOTLIGHT.bosses[key]:SPOTLIGHT.rooms[key];
    if(!d||off||(!boss&&bosses.active))return false;
    const art=boss?d.art:'assets/stage/coworkers/portraits/coworker-'+d.cast+'-on-break-v1.png';
    feature.className=boss?'arrival':'promotion';
    const icon=feature.firstElementChild;
    icon.hidden=true;icon.dataset.art=art||'';
    if(art)portrait(art).then(url=>{
      if(url&&icon.dataset.art===art){icon.style.backgroundImage='url('+url+')';icon.hidden=false;}
    });
    feature.querySelector('small').textContent=d.kicker;
    feature.querySelector('b').textContent=d.name;
    feature.querySelector('span').textContent=key==='server'?d.line+' Try the badge reader.':d.line;
    feature.hidden=false;until=run.seconds+(boss?SPOTLIGHT.bossMs:SPOTLIGHT.durationMs)/1000;
    if(!prefs.motion)feature.animate([{transform:'translateX(-105%)'},{transform:'translateX(0)'}],{duration:290});
    return true;
  };
  feature.onclick=()=>feature.hidden=true;

  // Physical markers are anchored to the rack, floor and reader, never to the HUD.
  function label(text,bg,fg){
    const canvas=document.createElement('canvas');canvas.width=512;canvas.height=128;
    const c=canvas.getContext('2d');c.fillStyle=bg;c.fillRect(0,0,512,128);
    c.strokeStyle=fg;c.lineWidth=7;c.strokeRect(6,6,500,116);c.fillStyle=fg;
    c.font='bold 52px "Atkinson Hyperlegible", sans-serif';c.textAlign='center';
    if(text==='signal'){
      c.fillStyle='#fff1ca';
      for(let i=0;i<4;i++)c.fillRect(201+30*i,88-18*i,21,15+18*i);
      c.strokeStyle='#ff6852';c.lineWidth=13;c.beginPath();c.moveTo(192,14);c.lineTo(316,114);c.stroke();
    }else c.fillText(text,256,81,472);
    const t=new T.CanvasTexture(canvas);t.encoding=T.sRGBEncoding;return t;
  }
  function floorTag(tex,x,z,width){
    const m=new T.Mesh(new T.PlaneGeometry(width,width/4),new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false}));
    m.rotation.order='YXZ';m.rotation.x=-Math.PI/2;m.rotation.y=-Math.PI/4;m.position.set(x,.045,z);scene.add(m);return m;
  }
  const lost=label(params.get('phoneCue')==='text'?'CAN YOU HEAR ME NOW?':'signal',ink.surface,ink.text);
  const stamps=Array.from({length:room.incidents?1:4},()=>{const m=floorTag(lost,0,0,room.incidents?2.85:3.8);m.visible=false;return m;});
  let cursor=0;
  function disconnected(b){
    if(off)return;
    // One stamp per group. Keep the player's feet and danger lanes clear.
    if(room.incidents&&(stamps[0].end>run.seconds-.6||Math.hypot(b.x-hero.x,b.z-hero.z)<1.45))return;
    const m=stamps[cursor++%stamps.length];
    m.position.set(b.x,.06,b.z);m.end=run.seconds+(room.incidents?1:1.5);
  }
  const reader=floorTag(label('HOLD '+E.hold+'s',ink.surface,ink.paper),...E.plate,1.65);
  const progress=new T.Mesh(new T.RingGeometry(.67,.76,48),new T.MeshBasicMaterial({color:P.sage}));
  progress.rotation.x=-Math.PI/2;progress.position.set(E.plate[0],.04,E.plate[1]);scene.add(progress);
  const note=new T.Sprite(new T.SpriteMaterial({map:label('DO NOT UNPLUG',ink.paper,ink.surface)}));
  note.position.set(E.cable[0]-.4,1.2,E.cable[1]-.65);note.scale.set(1.48,.43,1);note.material.rotation=.13;scene.add(note);
  const [x,z]=E.cable;
  const path=new T.CatmullRomCurve3([new T.Vector3(x,.07,z-.9),new T.Vector3(x-.48,.07,z-.23),
    new T.Vector3(x,.07,z),new T.Vector3(x+.72,.07,z+.32)]);
  const cord=new T.Mesh(new T.TubeGeometry(path,18,.055,6),new T.MeshBasicMaterial({color:P.cream}));
  scene.add(cord);
  function power(k){
    for(const {light,color,intensity} of lights){
      light.intensity=intensity*(1-.72*k);light.color.copy(color).lerp(emergency,k*.65);
    }
  }
  const emergency=new T.Color(P.russet);
  const pushTex=label('PUSH HERE',ink.surface,ink.paper);
  const prompts=room.gates.filter(g=>g.breach).map(g=>({g,m:floorTag(pushTex,g.x,g.z,1.8)}));
  for(const {m} of prompts)m.visible=false;
  function server(dt){
    for(const {g,m} of prompts){
      m.visible=!g.open&&Math.hypot(hero.x-g.x,hero.z-g.z)<4;
      if(m.visible)m.position.z=g.z+(hero.z<g.z?-1:1)*(.54+g.d/2);
    }
    if(!gates[0].open&&!gates[0]._opening){
      held=near(E.plate,.72)&&!hero.walking?held+dt:0;
      progress.geometry.setDrawRange(0,held?Math.ceil(48*held/E.hold)*6:288);
      progress.material.color.setHex(held?P.sage:P.russet);
      if(held>=E.hold){
        for(const g of gates)room.openGate(g.id);
        effects.ding();run.router.story('BADGE ACCEPTED',"Please don't tell IT.",run.seconds);
      }
    }
    reader.visible=progress.visible=!gates[0].open;
    if(!tripped&&near(E.cable,.66)){
      tripped=true;outage=E.blackout;note.visible=false;effects.whoomp();
      run.router.story('ELI FROM IT','There was a NOTE. It was YELLOW.',run.seconds);
      for(const b of bills){
        if(b.dying||b.isBoss||b.conga)continue;
        point.set(b.x,.65,b.z).project(camera);
        if(Math.abs(point.x)<1&&Math.abs(point.y)<1)b.reboot=E.reboot;
      }
    }
    if(outage>0||room.director){
      outage=Math.max(0,outage-dt);
      power(Math.max(Math.min(1,outage),room.director?.dim||0));
    }
  }

  // Collision and the enemy route grid change together. Never rebuild on top of someone.
  function occupied(p,a,r){
    return Math.abs(a.x-p.x)<p.w/2+r && Math.abs(a.z-p.z)<p.d/2+r;
  }
  // Rigged props play baked clips (intact, hit, crack, break, regrow). Props without a rig squash instead.
  function state(p){return p.open?'broken':p.hp<=BREAKABLES.props[p.id].hp/2?'cracked':'intact';}
  function sync(p,animate){
    if(p.rigs)for(const r of p.rigs)r.show(state(p),animate);
    else for(const v of p.views)v.scale.y=p.open?.08:p.hp<=BREAKABLES.props[p.id].hp/2?.72:1;
    crowd.refreshArea(p.x-p.w/2,p.z-p.d/2,p.x+p.w/2,p.z+p.d/2);
  }
  // Air pressure uses the existing break/repair and navigation path. No
  // extra loot rolls, stories or score from an incidental boss shockwave.
  room.smash=(p,n,shock=false,kind)=>{
    if((off&&!shock)||p.open)return;
    const def=BREAKABLES.props[p.id];
    p.hp-=n;
    if(!shock)for(let i=0;i<(p.hp>0?2:8);i++)bits.emit(p.id==='plant'?'leaf':'paper',p.x,.65,p.z,Math.random()*3-1.5,2,Math.random()*3-1.5);
    if(p.hp>0){
      if(p.rigs){
        if(state(p)!==p.rigs[0].state)sync(p,true);
        else for(const r of p.rigs)r.hit();
      }else if(p.hp<=def.hp/2)for(const v of p.views)v.scale.y=.72;
      return;
    }
    p.open=true;p.back=run.seconds+BREAKABLES.regrowMs/1000;sync(p,true);
    room.personality?.wreck?.(kind);
    if(shock)return;
    room.fallout?.salvage(p);
    if(p.id==='water_cooler')room.incidents?.cooler(p);
    if(p.id==='printer')room.furniture?.printer(p);
    effects.pop(2);
    const s={x:p.x,z:p.z,t:OFFICE.mix.gem},L=def.loot;
    for(let i=0;i<(L.coins||0);i++)drop(s,0,1,24*i-10);
    for(let i=0;i<(L.gems||0);i++)drop(s,0,0,-16*i);
    if(Math.random()<L.pizza)loot.spawn('pizza',p.x,p.z);
    if(Math.random()<L.item)loot.spawn(['pack','pto','jolt'][Math.floor(Math.random()*3)],p.x,p.z);
    if(run.seconds-lastLine>BREAKABLES.linesEveryMs/1000){
      lastLine=run.seconds;const lines=BREAKABLES.lines[p.id];
      run.router.story('SMASHED',lines[Math.floor(Math.random()*lines.length)],run.seconds);
    }
  };
  function breakables(){
    for(const p of props){
      if(p.open){
        if(run.seconds<p.back||occupied(p,hero,.42)||bills.some(b=>occupied(p,b,b.radius+.1)))continue;
        p.open=false;p.hp=BREAKABLES.props[p.id].hp;sync(p,true);
      }else if(hero.pushing&&run.seconds>=nextHit&&occupied(p,hero,OFFICE.body.heroRadius+E.reach)){
        const dot=(p.x-hero.x)*hero.pushX+(p.z-hero.z)*hero.pushZ;
        if(dot>0){room.smash(p,E.shove);nextHit=run.seconds+E.knock;}
      }
    }
  }

  // Load the lighter rigs only as the player approaches. These coworkers don't take enemy slots.
  const actors=E.actors.map(a=>({...a}));
  async function hire(a){
    a.loading=true;
    const g=await loader.loadAsync('models/heroes/phone/'+a.model+'.glb');
    const body=g.scene,root=new T.Group();
    applyArtieLook(body);body.updateMatrixWorld(true);
    if(room.phone)body.traverse(o=>{if(o.isMesh)room.fitTexture(o.material.map,512);});
    const box=new T.Box3().setFromObject(body),scale=1.58/(box.max.y-box.min.y);
    body.scale.setScalar(scale);body.position.y=-box.min.y*scale;

    root.add(body);root.position.set(a.x,0,a.z);root.visible=false;scene.add(root);
    a.root=root;a.mixer=new T.AnimationMixer(body);
    a.mixer.clipAction(T.AnimationClip.findByName(g.animations,a.clip)).play();
  }
  async function warm(){
    if(off)return;
    await Promise.all(actors.filter(a=>Math.hypot(hero.x-a.x,hero.z-a.z)<15)
      .map(a=>hire(a).catch(e=>console.warn('Coworker unavailable',e))));
    coworkers(0);
  }
  function coworkers(dt){
    for(const a of actors){
      const close=Math.hypot(hero.x-a.x,hero.z-a.z)<15;
      if(close&&!a.loading)hire(a).catch(e=>console.warn('Coworker unavailable',e));
      if(!a.root)continue;
      point.set(a.x,.85,a.z).project(camera);
      a.root.visible=close&&Math.abs(point.x)<1.22&&Math.abs(point.y)<1.22;
      if(!a.root.visible)continue;
      const t=run.seconds;
      a.mixer.update(dt*(a.act==='treadmill'?1.7:1));
      a.root.rotation.y=a.act==='spin'?t*3:-.8+.6*Math.sin(t*3);
      if(a.act==='disco')a.root.position.x=a.x+.52*Math.sin(t*3);
    }
  }
  function save(){
    return {personality:room.personality?.save(),living:room.living?.save(),paths:room.paths?.save(),director:room.director?.save(),mutations:room.legendary?.save(),chaos:room.chaos?.save(),incidents:room.incidents?.save(),found,seen:[...seen],tripped,furniture:room.furniture?.save(),props:props.map(p=>[p.hp,p.back||0])};
  }
  function restore(s){
    room.furniture?.restore(s?.furniture);
    room.incidents?.reset(s?.incidents);
    room.chaos?.reset(s?.chaos);
    room.legendary?.reset(s?.mutations);
    room.director?.reset(s?.director);
    room.paths?.reset(s?.paths);room.living?.reset(s?.living);room.personality?.reset(s?.personality);
    found=!!s?.found;mini.hidden=!found;poster.visible=!found&&!off;
    seen.clear();for(const id of s?.seen||[])seen.add(id);
    tripped=!!s?.tripped;note.visible=!tripped&&!off;
    held=outage=until=nextMap=nextHit=0;lastLine=-10;power(0);
    feature.hidden=true;
    for(const a of actors)if(a.root)a.root.visible=false;
    for(const m of stamps){m.end=0;m.visible=false;}
    props.forEach((p,i)=>{
      const old=s?.props?.[i],hp=Number.isFinite(old?.[0])?old[0]:BREAKABLES.props[p.id].hp;
      if(p.hp===hp&&!p.open)return;
      p.hp=hp;p.back=old?.[1]||0;p.open=hp<=0;sync(p);
    });
  }
  function tick(dt){
    if(off)return;
    if(run.seconds>=until)feature.hidden=true;
    for(const m of stamps){
      m.visible=m.end>run.seconds&&!document.body.classList.contains('incoming');
      if(m.visible)m.material.opacity=Math.min(1,(m.end-run.seconds)*2);
    }
    room.furniture?.tick(dt);
    discover();server(dt);breakables();coworkers(dt);
    room.living?.tick(dt);room.chaos?.tick(dt);
    room.incidents?.tick(dt);
    room.paths?.tick(dt);
  }
  reader.visible=progress.visible=cord.visible=!off;
  restore(null);
  room.extras={save,restore,trip(seconds){outage=Math.max(outage,seconds);}};
  return {tick,warm,reset:()=>restore(null),disconnected,interrupt(){held=0;},
    expand:()=>paint($('#floorplan canvas'),true),get hasMap(){return found;}};
};
