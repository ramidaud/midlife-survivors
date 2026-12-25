// Office discoveries use the run clock. Nothing here advances under a sheet.
window.createOfficeExtras=function({room,run,hero,bills,bosses,crowd,loader,loot,bits,effects,params,drop,prefs,errands,practice,off}){
  const T=THREE,E=OFFICE.extras,{scene,camera,plan,P}=room,$=s=>document.querySelector(s);
  const mini=$('#mini'),props=room.breakables,near=([x,z],r)=>Math.hypot(hero.x-x,hero.z-z)<r;
  const seen=new Set(), point=new T.Vector3();
  let found=false,nextMap=0,held=0,tripped=false,outage=0,lastLine=-10,nextHit=0;
  const lights=room.officeLights.map(light=>({light,intensity:light.intensity,color:light.color.clone()}));
  const gates=room.gates.filter(g=>g.toDistrict==='closet');

  // Reuse the lobby evacuation poster. Draw the campus from actual collision coordinates.
  const posterTex=new T.TextureLoader().load('../../assets/stage/props/evac-map-v1.png');
  posterTex.encoding=T.sRGBEncoding;posterTex.magFilter=T.NearestFilter;posterTex.repeat.set(.5,1); // the sheet holds two frames (plain, glowing); show one
  const poster=new T.Sprite(new T.SpriteMaterial({map:posterTex,alphaTest:.3}));
  poster.scale.set(1.08,1.44,1);poster.position.set(E.map[0],.72,E.map[1]);scene.add(poster);
  const style=getComputedStyle(document.documentElement);
  const color=k=>style.getPropertyValue('--ms-'+k).trim();
  const ink=Object.fromEntries(['surface','line','text','danger','ok','paper','raised','border'].map(k=>[k,color(k)]));
  const full=$('#floorplan canvas'),noteMap=$('#map-note'),target=$('#map-target');
  const bounds=plan.bounds,midX=(bounds.x0+bounds.x1)/2,midZ=(bounds.z0+bounds.z1)/2;
  const span=bounds.x1-bounds.x0+bounds.z1-bounds.z0;
  // Screen right is +x,+z. Screen down is -x,+z, as in the movement code.
  const sx=(full.width-56)/span,sy=(full.height-56)/span;
  let route=null,grid,nearest,goal=null,search=null,checkAt=0;
  const stops=$('#map-stops'),labels=[];
  const distance=p=>Math.hypot(hero.x-p.x,hero.z-p.z);
  function clearRoute(){
    route=goal=search=null;checkAt=0;
  }
  function pin(x,z,label='Pinned spot',source=null){
    // A map tap is paused. Consume the full search here, but slice any
    // subsequent course corrections across active frames.
    search=null;
    const path=officeRoute(room,hero,x,z,grid||(grid={}));
    if(!path){
      noteMap.textContent='No clear route. Try another destination.';
      return;
    }
    if(path.length===1){noteMap.textContent='You’re already here.';return;}
    goal={x,z,label,source,ready:source?.ready};route=path;checkAt=0;
    effects.menuCue('pin');expand();
  }
  function track(){
    if(!goal)return;
    const task=goal.label==='Assignment';
    if(task&&goal.source===room.chaos?.mission&&(goal.source.x!==goal.x||goal.source.z!==goal.z)){
      goal.x=goal.source.x;goal.z=goal.source.z;
      search=officeSearch(room,hero,goal.x,goal.z,grid);
    }
    if(task&&goal.source!==room.chaos?.mission||goal.label==='Errand'&&goal.source!==errands.active?.at||
       !task&&distance(goal)<.64||goal.source?.ready>goal.ready||
       goal.label==='Pickup'&&!loot.floor.includes(goal.source)){
      clearRoute();return;
    }
    if(search){
      const result=search.next();
      if(result.done){
        search=null;route=result.value;
        if(!route||route.length<2)clearRoute();
        checkAt=run.seconds+.65;
      }
      return;
    }
    if(run.seconds<checkAt||!route)return;
    checkAt=run.seconds+.45;
    // Trim passed corners. Check only the next few metres for a new
    // obstacle. Taking a shortcut or missing a turn requests a new route.
    while(route.length>2&&distance(route[1])<.58)route.shift();
    const a=route[0],b=route[1],dx=b.x-a.x,dz=b.z-a.z;
    if(!dx&&!dz){search=officeSearch(room,hero,goal.x,goal.z,grid);return;}
    const u=Math.max(0,Math.min(1,((hero.x-a.x)*dx+(hero.z-a.z)*dz)/(dx*dx+dz*dz)));
    a.x+=u*dx;a.z+=u*dz;
    let blocked=distance(a)>1.05;
    const len=distance(b);
    for(let s=.22;s<Math.min(len,4)&&!blocked;s+=.22)
      blocked=!room.free(hero.x+(b.x-hero.x)*s/len,hero.z+(b.z-hero.z)*s/len,OFFICE.body.heroRadius);
    if(blocked)search=officeSearch(room,hero,goal.x,goal.z,grid);
  }
  function redraw(){paint(full,true);paint(mini.firstElementChild,false);}
  function areaHere(){
    return plan.areas.find(a=>Math.abs(hero.x*OFFICE.pixels-a.x)<=a.width/2&&Math.abs(hero.z*OFFICE.pixels-a.y)<=a.height/2);
  }
  function expand(){
    const area=areaHere();
    $('#map-here').textContent=area?.shortName||'Hallway';
    nearest=null;
    for(const p of loot.floor)if(!nearest||distance(p)<distance(nearest))nearest=p;
    labels.length=0;stops.replaceChildren();
    const offer=(point,label)=>{
      if(!point)return;
      const button=document.createElement('button'),index=labels.push({point,label});
      button.type='button';button.textContent=index+' · '+label;
      button.setAttribute('aria-pressed',goal?.label===label);
      button.onclick=()=>{pin(point.x,point.z,label,point);stops.children[index-1]?.focus({preventScroll:true});};
      stops.append(button);
    };
    const closest=list=>list?.sort((a,b)=>distance(a)-distance(b))[0];
    const trap=closest(room.specials?.traps.filter(p=>p.ready<=room.specials.time&&distance(p)<14));
    const station=closest(room.chaos?.stations.filter(p=>!p.p&&p.ready<=room.chaos.clock));
    if(room.finale?.escape)offer({x:.8,z:-9.04},'Lobby lift');
    else if(room.chaos?.mission&&!room.living?.active)offer(room.chaos.mission,'Assignment');
    else if(errands.active&&errands.active.suspendedAt==null)offer(errands.active.at,'Errand');
    else if(trap)offer(trap,trap.label);
    else offer({x:E.plate[0],z:E.plate[1]},'Badge reader');
    if(station)offer(station,station.id==='fan'?'Floor fan':'Sprinkler');
    target.textContent=route?'Clear route':nearest?'Find pickup':'Reception';
    noteMap.textContent=route?goal.label+' · Follow the gold line.':'Tap the floor or choose a landmark.';
    redraw();
  }
  full.onclick=e=>{
    // Account for the letterbox when the phone is turned sideways.
    const r=full.getBoundingClientRect(),k=Math.min(r.width/full.width,r.height/full.height);
    const u=(e.clientX-r.left-r.width/2)/k/sx,v=(e.clientY-r.top-r.height/2)/k/sy;
    for(const {point:p,label} of labels){
      const dx=(p.x-midX+p.z-midZ-u)*sx,dz=(p.z-midZ-p.x+midX-v)*sy;
      if(Math.hypot(dx,dz)<28||Math.hypot(dx+(p.x+p.z<hero.x+hero.z?-39:39),dz+37)<34)return pin(p.x,p.z,label,p);
    }
    pin(midX+(u-v)/2,midZ+(u+v)/2);
  };
  target.onclick=()=>{
    if(route){clearRoute();effects.menuCue('pin');expand();}
    else if(nearest)pin(nearest.x,nearest.z,'Pickup',nearest);
    else pin(...E.map,'Reception');
  };
  function paint(canvas,large){
    const c=canvas.getContext('2d'),{width:w,height:h}=canvas;
    const view=goal?Math.min(38,Math.max(12,distance(goal)*3.3)):38;
    const a=large?sx:w/view,b=large?sy:h/view,x=large?midX:hero.x,z=large?midZ:hero.z;
    const ox=w/2-a*(x+z),oy=h/2-b*(z-x);
    c.setTransform(1,0,0,1,0,0);c.fillStyle='#10162a';c.fillRect(0,0,w,h);
    if(large){
      c.fillStyle='#2b3850';
      for(let u=12;u<w;u+=24)for(let v=12;v<h;v+=24)c.fillRect(u,v,2,2);
    }
    c.setTransform(a,-b,a,b,ox,oy);
    for(const f of plan.floorRects){
      if(f.secret&&!gates[0]?.open)continue;
      c.fillStyle=seen.has(f.district)?'#447071':'#334660';
      c.fillRect(f.x0,f.z0,f.w,f.d);
    }
    for(const s of plan.solids){
      if(s.open||!large&&(Math.abs(s.x-x)>21||Math.abs(s.z-z)>21))continue;
      c.fillStyle=s.tag==='wall'?'#99b4bd':'#1b283f';
      c.fillRect(s.x-s.w/2,s.z-s.d/2,s.w,s.d);
    }
    for(const g of room.gates){
      if(g.toDistrict==='closet'&&!g.open)continue;
      c.fillStyle=g.open?ink.ok:ink.danger;
      const dx=Math.max(g.w,.75),dz=Math.max(g.d,.75);
      c.fillRect(g.x-dx/2,g.z-dz/2,dx,dz);
    }
    c.setTransform(1,0,0,1,0,0);
    const X=(u,v)=>ox+a*(u+v),Y=(u,v)=>oy+b*(v-u);
    const boss=bosses.boss||bills.find(p=>p.lead==='department'&&p.hp>0);
    if(large){
      c.font='bold 39px "Atkinson Hyperlegible",sans-serif';c.textAlign='center';
      for(const area of plan.areas){
        if(area.id==='closet'&&!gates[0]?.open)continue;
        const u=area.x/OFFICE.pixels,v=area.y/OFFICE.pixels;
        const px=X(u,v);
        let py=Y(u,v)-18;
        for(const p of [hero,boss]){
          if(!p||Math.abs(px-X(p.x,p.z))>120)continue;
          const y=Y(p.x,p.z);
          if(y>py-55&&y<py+30)py=y>py-12?y-34:y+63;
        }
        c.strokeStyle='#10162a';c.lineWidth=9;c.lineJoin='round';
        c.strokeText(area.shortName,px,py,222);c.fillStyle=ink.text;
        c.fillText(area.shortName,px,py,222);
      }
    }
    if(route){
      const end=route[route.length-1];
      c.beginPath();
      for(const p of route)c.lineTo(X(p.x,p.z),Y(p.x,p.z));
      c.strokeStyle='#10162a';c.lineWidth=large?12:10;c.lineJoin='round';c.stroke();
      c.strokeStyle='#ffbb50';c.lineWidth=large?7:6;c.stroke();
      const r=large?12:9;c.fillStyle='#ffbb50';
      c.fillRect(X(end.x,end.z)-r,Y(end.x,end.z)-r,2*r,2*r);
    }
    function dot(p,r,fill){
      c.fillStyle=fill;c.beginPath();c.arc(X(p.x,p.z),Y(p.x,p.z),r,0,Math.PI*2);c.fill();
    }
    for(const p of loot.floor)dot(p,large?7:4,ink.paper);
    if(boss){
      c.save();c.translate(X(boss.x,boss.z),Y(boss.x,boss.z));c.rotate(Math.PI/4);
      const r=large?18:10;c.fillStyle=ink.danger;c.fillRect(-r,-r,r*2,r*2);c.restore();
    }
    for(const g of room.gates)if(!g.open&&g.toDistrict!=='closet'){
      const u=X(g.x,g.z),v=Y(g.x,g.z),r=large?9:5;
      c.beginPath();c.moveTo(u-r,v-r);c.lineTo(u+r,v+r);c.moveTo(u-r,v+r);c.lineTo(u+r,v-r);
      c.lineWidth=large?10:6;c.strokeStyle=ink.surface;c.stroke();
      c.lineWidth=large?6:3;c.strokeStyle=ink.danger;c.stroke();
    }
    if(large){
      c.font='bold 33px "Atkinson Hyperlegible",sans-serif';
      labels.forEach(({point:p},i)=>{
        const u=X(p.x,p.z),v=Y(p.x,p.z);
        // Offset the numbered tab from the real switch, with a leader
        // ending on its footprint. Keep the player and room name clear.
        const dx=u<X(hero.x,hero.z)?-39:39,dy=37;
        c.strokeStyle='#ffbf58';c.lineWidth=5;c.beginPath();c.moveTo(u,v);c.lineTo(u+dx,v+dy);c.stroke();
        c.beginPath();c.arc(u+dx,v+dy,22,0,Math.PI*2);c.fillStyle='#ffbf58';c.fill();
        c.fillStyle='#10162a';c.fillText(i+1,u+dx,v+dy+11);
      });
    }
    dot(hero,large?21:14,ink.surface);dot(hero,large?16:10,ink.text);dot(hero,large?8:5,'#217a83');
  }
  function discover(){
    if(!found&&near(E.map,1)){
      found=true;poster.visible=false;mini.hidden=false;effects.ding();
      run.router.story('YOU ARE HERE','Tap the map or press M for the whole office.',run.seconds);
    }
    if(run.seconds<nextMap)return;
    nextMap=run.seconds+.15;
    const area=areaHere()?.id||'';
    if(area!==wing){
      wing=area;visit=0;
      chimeAt=Math.max(lastChime+1.5,run.seconds+.22);
    }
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
  // type 'card' takes a ready-made card {kicker,name,line,cast|art,tone}: enemy intros and IT messages (Dec 25).
  const shown=new Set();
  run.router.feature=(type,key)=>{
    const boss=type==='boss',card=type==='card';
    const d=card?key:boss?SPOTLIGHT.bosses[key]:SPOTLIGHT.rooms[key];
    if(!d||off||(!boss&&bosses.active))return false;
    if(card){if(shown.has(d.name))return false;shown.add(d.name);}
    const art=card?(d.art||(d.cast?'assets/stage/coworkers/portraits/coworker-'+d.cast+'-on-break-v1.png':'')):boss?d.art:'assets/stage/coworkers/portraits/coworker-'+d.cast+'-on-break-v1.png';
    feature.className=boss||d?.tone==='danger'?'arrival':'promotion';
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
  // Key and sky borrow the current wing's palette. The emergency circuit
  // retains final say during outages, director events and boss arrivals.
  const palettes={
    lobby:[0xffebbe,0xb5dbee],bullpen:[0xffd893,0x74d6ba],
    parking:[0xffa768,0x889ec9],breakroom:[0xffbb80,0xffd79e],
    server:[0x95eaff,0x6ba9ff],conference:[0xffb4da,0xc9a0ff],
    executive:[0xffb259,0xd08767],wellness:[0xcaffb3,0x75e8cf]
  };
  for(const pair of Object.values(palettes))for(let i=0;i<2;i++)pair[i]=new T.Color(pair[i]);
  for(const l of lights)l.current=l.color.clone();
  const drift=off?null:officeDraft(room,hero,prefs);
  const stageColors=[0x47e5ff,0xff82b6,0xffd076,0xff7941].map(hex=>new T.Color(hex));
  let wing='',chimeAt=0,visit=0,lastChime=-2;
  function atmosphere(dt){
    const blend=1-Math.exp(-dt*3.5);
    for(let i=0;i<2;i++){
      const l=lights[i],f=room.living?.fight;
      const change=f?.second&&(f.last||room.living.clock-f.changed<1.23);
      const tint=change&&!i?stageColors[f.index]:palettes[wing]?.[i]||l.color;
      l.current.lerp(tint,blend);
    }
    if(wing&&run.seconds>=chimeAt&&!room.living?.danger&&!document.body.classList.contains('incoming')&&
       !room.living?.hazards.some(h=>!h.fired&&h.at-room.living.clock<.45)){
      effects.officeCue(wing,visit++);lastChime=run.seconds;
      chimeAt=run.seconds+4.6+.5*(visit%3);
    }
  }
  function power(k){
    for(const {light,color,current,intensity} of lights){
      light.intensity=intensity*(1-.72*k);light.color.copy(color).lerp(current,light.isHemisphereLight?.65:.44).lerp(emergency,k*.65);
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
        effects.ding();if(!run.router.feature('card',{kicker:'BADGE READER',name:'ELI FROM IT',cast:'intern',line:"Badge accepted. Please don't tell IT. (I am IT.)"}))run.router.story('BADGE ACCEPTED',"Please don't tell IT.",run.seconds);
      }
    }
    reader.visible=progress.visible=!gates[0].open;
    if(!tripped&&near(E.cable,.66)){
      tripped=true;outage=E.blackout;note.visible=false;effects.whoomp();
      if(!run.router.feature('card',{kicker:'IT TICKET CLOSED',name:'ELI FROM IT',cast:'intern',line:'There was a NOTE. It was YELLOW.'}))run.router.story('ELI FROM IT','There was a NOTE. It was YELLOW.',run.seconds);
      for(const b of bills){
        if(b.dying||b.isBoss||b.conga)continue;
        point.set(b.x,.65,b.z).project(camera);
        if(Math.abs(point.x)<1&&Math.abs(point.y)<1)b.reboot=E.reboot;
      }
    }
    outage=Math.max(0,outage-dt);
    const dim=Math.max(Math.min(1,outage),room.director?.dim||0);
    power(dim);drift?.(wing,run.seconds,dim);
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
    clearRoute();found=!!s?.found||!!practice;mini.hidden=!found;poster.visible=!found&&!off;
    seen.clear();for(const id of s?.seen||[])seen.add(id);
    tripped=!!s?.tripped;note.visible=!tripped&&!off;
    for(const l of lights)l.current.copy(l.color);
    wing='';visit=chimeAt=0;lastChime=-2;drift?.('',0,0);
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
    track();discover();atmosphere(dt);server(dt);breakables();coworkers(dt);
    room.living?.tick(dt);room.chaos?.tick(dt);
    room.incidents?.tick(dt);
    room.paths?.tick(dt);
  }
  reader.visible=progress.visible=cord.visible=!off;
  restore(null);
  room.extras={save,restore,trip(seconds){outage=Math.max(outage,seconds);}};
  return {tick,warm,reset:()=>restore(null),disconnected,interrupt(){held=0;},
    expand,get hasMap(){return found;}};
};

// A bounded breadth-first search, shared by paused taps and live detours.
// Align the search grid to the player's feet so the first step is walkable.
function officeRoute(room,hero,x,z,grid){
  const job=officeSearch(room,hero,x,z,grid);
  let result;
  do{result=job.next();}while(!result.done);
  return result.value;
}
function* officeSearch(room,hero,x,z,grid){
  const step=.45,r=OFFICE.body.heroRadius,b=room.plan.bounds;
  const w=Math.ceil((b.x1-b.x0)/step)+2,h=Math.ceil((b.z1-b.z0)/step)+2;
  if(w*h>40000||!Number.isFinite(x+z))return null;
  if(!grid.queue){grid.queue=new Uint16Array(w*h);grid.prev=new Int32Array(w*h);}
  const {queue,prev}=grid;
  const {x:hx,z:hz}=hero;
  const ix=Math.ceil((hx-b.x0)/step),iz=Math.ceil((hz-b.z0)/step),start=iz*w+ix;
  const X=i=>hx+(i%w-ix)*step,Z=i=>hz+(Math.floor(i/w)-iz)*step;
  let head=0,tail=1,goal=-1,best=1.35;
  prev.fill(-1);prev[start]=start;queue[0]=start;
  const dirs=[1,-1,w,-w];
  while(head<tail){
    if(head&&head%320===0)yield;
    const i=queue[head++],u=X(i),v=Z(i),d=Math.hypot(x-u,z-v);
    if(d<best){best=d;goal=i;if(d<step*.72)break;}
    for(const dir of dirs){
      const j=i+dir;
      if(prev[j]!==-1||Math.abs(i%w-j%w)>1)continue;
      const a=X(j),b=Z(j);
      if(!room.free(a,b,r)){prev[j]=-2;continue;}
      if(!room.free((u+a)/2,(v+b)/2,r))continue;
      prev[j]=i;queue[tail++]=j;
    }
  }
  if(goal===-1)return null;
  const line=[];
  let next=goal;
  for(let i=goal;;i=prev[i]){
    // Retain the actual corner, where entering and leaving directions differ.
    if(i===goal||i===start||next-i!==i-prev[i])line.push({x:X(i),z:Z(i)});
    if(i===start)break;
    next=i;
  }
  return line.reverse();
}

// One small stationery sheet, one shared draw. Each draft is anchored in
// world space until the slip falls or the vapour rises out of sight.
function officeDraft(room,hero,prefs){
  const T=THREE,cap=10,canvas=document.createElement('canvas');
  canvas.width=256;canvas.height=64;
  const g=canvas.getContext('2d');
  g.fillStyle='#fff2cc';g.fillRect(11,4,42,56);
  g.fillStyle='#315165';g.fillRect(16,10,23,6);
  for(let i=0;i<4;i++)g.fillRect(16,21+i*6,30-i*3,2);
  g.strokeStyle='#d65a36';g.lineWidth=3;g.strokeRect(32,42,15,10);
  g.fillStyle='#72ecff';g.fillRect(90,9,12,17);g.fillRect(90,32,12,7);
  g.fillStyle='#e7ffff';g.fillRect(90,46,12,6);
  g.fillStyle='#b1cf72';g.beginPath();g.moveTo(137,59);g.quadraticCurveTo(123,18,183,6);
  g.quadraticCurveTo(180,58,137,59);g.fill();
  g.strokeStyle='#457955';g.beginPath();g.moveTo(134,62);g.lineTo(173,19);g.stroke();
  const glow=g.createRadialGradient(224,32,0,224,32,30);
  glow.addColorStop(0,'#fffce5ae');glow.addColorStop(1,'#fffce500');g.fillStyle=glow;g.fillRect(192,0,64,64);
  const texture=new T.CanvasTexture(canvas);
  texture.encoding=T.sRGBEncoding;texture.repeat.x=.25;
  const mat=new T.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false,side:T.DoubleSide});
  const group=new T.InstancedMesh(new T.PlaneGeometry(1,1),mat,cap);
  group.frustumCulled=false;group.visible=false;group.name='Office drafts';
  room.scene.add(group);
  const pose=new T.Object3D(),seeds=Array.from({length:cap},()=>({cycle:-1}));
  let last=-1;
  return function drift(id,t,dim){
    group.visible=!!id&&!room.living?.focus&&!prefs.motion&&!room.lightPhone&&room.particleTier!==2&&dim<.75;
    if(!group.visible){last=-1;return;}
    const mode=id==='server'?1:id==='parking'||id==='wellness'?2:id==='breakroom'||id==='executive'?3:0;
    if(last!==mode){last=mode;texture.offset.x=mode/4;for(const p of seeds)p.cycle=-1;}
    group.count=room.phone?4:cap;
    mat.opacity=(mode===3?.52:.88)*(1-dim);
    for(let i=0;i<group.count;i++){
      const p=seeds[i],life=t/(mode===1?1.6:3.8)+i*.618,cycle=Math.floor(life),u=life-cycle;
      if(p.cycle!==cycle){
        const angle=i*2.4+cycle*1.72,d=2.15+(i%4)*.82;
        p.x=hero.x+Math.sin(angle)*d;p.z=hero.z+Math.cos(angle)*d;p.cycle=cycle;
      }
      const a=i*3.7+u*6.28,swirl=mode===1?0:Math.sin(a)*.39;
      pose.position.set(p.x+swirl,mode===1||mode===3?.3+1.65*u:2.15-2.1*u,p.z+(mode===1?0:u-.5));
      pose.rotation.set(mode===1?-.55:a*.77,-.785+swirl,mode===1?0:Math.cos(a)*.83);
      const size=Math.min(1,u*6,(1-u)*5)*(mode===3?.22+.38*u:mode===1?.2:.29);
      pose.scale.setScalar(size);pose.updateMatrix();group.setMatrixAt(i,pose.matrix);
    }
    group.instanceMatrix.needsUpdate=true;
  };
}
