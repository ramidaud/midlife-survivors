// Opt-in, local Office rehearsals. Never open an existing career in this mode.
function officeLab(params){
  if(!['127.0.0.1','localhost','[::1]'].includes(location.hostname)||params.get('lab')!=='1')return;
  params.set('save','fresh');
  const fx=OFFICE.pack;
  const tune=(key,min,max,target=fx)=>{
    const v=Number(params.get(key));
    if(params.has(key)&&Number.isFinite(v))target[key]=Math.min(max,Math.max(min,v));
  };
  tune('height',.1,2);tune('burst',0,6);
  for(const id of ['beat','snap','wave'])tune('rise',.04,1,fx[id]);
  if(/^#[0-9a-f]{6}$/i.test(params.get('spark')))fx.spark=parseInt(params.get('spark').slice(1),16);
  const seed=Number(params.get('seed'))||1216;
  let state=seed>>>0;
  Math.random=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
  const events=[],ids=new WeakMap();
  let next=1,areas=params.has('areas');
  const point=new THREE.Vector3();
  function trace(type,data){
    if(events.length>=600)events.shift();
    events.push({type,t:window.PLAY?.seconds||0,...data});
  }
  function damage(b,h,boss,camera,before){
    const src=b.source||(b.x!=null?b:boss||h);
    if(!ids.has(src))ids.set(src,next++);
    point.set(src.x,.6,src.z).project(camera);
    const hit={kind:b.kind,id:ids.get(src),reason:b.reason||'contact',x:src.x,z:src.z,hx:h.x,hz:h.z,
      visible:Math.abs(point.x)<=1&&Math.abs(point.y)<=1,area:b.area||{radius:src.radius,hero:OFFICE.body.heroRadius},before,after:h.hp};
    trace('damage',hit);console.info('Office hit',events.at(-1));
  }
  function start({rig,renderer,camera,room,scene,hero,bills,gems,loot,drop,run,ui,mix}){
    if(params.has('studio'))return {studio:motionDesk({rig,renderer,camera,scene,hero})};
    const T=THREE,ring=new T.InstancedMesh(new T.RingGeometry(.92,1,32),new T.MeshBasicMaterial({color:0xff4567,depthTest:false,transparent:true,opacity:.8}),256);
    ring.renderOrder=100;ring.frustumCulled=false;ring.count=0;scene.add(ring);
    const m=new T.Object3D();m.rotation.x=-Math.PI/2;
    function circle(p,r){
      if(ring.count>=256)return;
      m.position.set(p.x,.06,p.z);m.scale.setScalar(r);m.updateMatrix();ring.setMatrixAt(ring.count++,m.matrix);
    }
    function replay(n=6){
      if(!ui.running)return;
      for(let i=0;i<n;i++){
        const a=i*2*Math.PI/n,r=2.3+i%4*.65;
        drop({x:hero.x+Math.cos(a)*r,z:hero.z+Math.sin(a)*r,t:mix.gem+1},0,0,0);
      }
      loot.spawn('pack',hero.x,hero.z,0,false,true);
    }
    const out=document.createElement('output');
    out.style.cssText='position:fixed;bottom:3px;left:4px;background:#122936;color:white;font:12px monospace;z-index:99;pointer-events:none';
    document.body.append(out);
    const keys={h:()=>areas=!areas,g:()=>replay(),b:()=>loot.spawn('jolt',hero.x,hero.z,0,false,true),
      r:()=>location.reload(),v:()=>console.table(events)};
    addEventListener('keydown',e=>{if(!e.repeat&&!e.metaKey&&!e.ctrlKey&&ui.running)keys[e.key.toLowerCase()]?.();});
    out.className='lab-info';
    let edge=params.has('edge');
    let auto=params.has('packAt'),last=-1;
    return {events,replay,get gems(){return gems},frame(){
      if(auto&&ui.running&&run.seconds>=Number(params.get('packAt'))){auto=false;replay();}
      if(auto===false&&params.has('phoneCue')&&!out.dataset.phone&&run.seconds>.5){
        out.dataset.phone=1;PLAY.extras.disconnected({x:hero.x-.95,z:hero.z+.95});
      }
      if(edge&&PLAY.bosses.boss){
        const b=PLAY.bosses.boss;
        if(room.free(3,2,b.radius)){b.x=3;b.z=2;}
        edge=false;
      }
      ring.count=0;
      if(areas){
        circle(hero,OFFICE.body.heroRadius);
        for(const b of bills)if(!b.ghost&&!b.dying&&!(b.reboot>0))circle(b,b.radius);
        for(const p of hero.pings||[])if(p.left>0)circle(p,.08);
        for(const p of hero.bossPapers)circle(p,.16);
        ring.instanceMatrix.needsUpdate=true;
      }
      if(last!==Math.floor(run.seconds)){
        last=Math.floor(run.seconds);
        trace('score',{score:run.score,...run.scoreParts(),kills:run.paid,hp:hero.hp,level:hero.level});
        out.textContent='LAB '+seed+' · '+(params.get('profile')==='sample'?'Sample upgrades':'Clean')+' · '+run.score+' pts · G pack · H hits · V log · R reset';
      }
    }};
  }
  return {start,trace,damage};
}

// Inspect the actual loaded game rig. The Office clock never starts while posing.
function motionDesk({rig,renderer,camera,scene,hero}){
  const T=THREE,root=rig.root,bar=document.createElement('div');
  document.querySelector('#hud').classList.remove('on');
  bar.style.cssText='position:fixed;bottom:0;left:0;right:0;z-index:100;padding:12px;background:#171c35;color:white;display:flex;gap:12px;flex-wrap:wrap;align-items:center;font:14px sans-serif';
  bar.innerHTML='<select aria-label="Clip"></select><button>Pause</button><label>Time <input type="range" max="1000" value="0"></label><label>Orbit <input type="range" max="360" value="15"></label><label>Zoom <input type="range" min="60" max="230" value="100"></label><label>Speed <select><option>1</option><option>0.5</option><option>0.25</option></select></label>'+['Bones','Grid','Contacts','Mug'].map(k=>'<label><input type="checkbox">'+k+'</label>').join('');
  document.body.append(bar);
  bar.onkeydown=e=>e.stopPropagation();
  const [clip,speed]=bar.querySelectorAll('select'),pause=bar.querySelector('button');
  const [time,orbit,zoom,bones,grid,contacts,mug]=bar.querySelectorAll('input');
  const clips=rig.clips;
  for(const name of Object.keys(clips))if(name!=='Hurt')clip.add(new Option(name,name));
  clip.value='Idle';grid.checked=mug.checked=true;
  const skeleton=new T.SkeletonHelper(root),floor=new T.GridHelper(5,25);
  skeleton.material.depthTest=false;skeleton.renderOrder=50;
  floor.position.set(hero.x,.035,hero.z);scene.add(floor,skeleton);
  const markers=[];
  root.traverse(o=>{
    if(!/Foot$|ToeBase$|Hand$|MugSocket$/.test(o.name))return;
    const dot=new T.Mesh(new T.SphereGeometry(.027,8,8),new T.MeshBasicMaterial({color:0x3ddbc2,depthTest:false}));
    dot.renderOrder=51;scene.add(dot);markers.push({o,dot});
  });
  const cup=root.getObjectByName('Mug'),carry=carryMug(root);
  let playing=true,phase=0,act;
  function change(){
    act=clips[clip.value];act.getMixer().stopAllAction();act.reset().play();phase=0;
  }
  change();clip.onchange=change;
  function toggle(on){playing=on;pause.textContent=playing?'Pause':'Play'}
  pause.onclick=()=>toggle(!playing);
  time.oninput=()=>{toggle(false);phase=time.value/1000};
  const cam=new T.OrthographicCamera();
  return dt=>{
    const dur=act.getClip().duration;
    if(playing)phase=(phase+dt*speed.value/dur)%1;
    act.time=phase*dur;act.getMixer().update(0);time.value=phase*1000;
    root.position.set(hero.x,0,hero.z);root.rotation.set(0,0,0);
    if(/Idle|Walking|Sprint|Jog/.test(clip.value))rig.plant();
    carry(hero);if(cup)cup.visible=mug.checked;
    skeleton.visible=bones.checked;floor.visible=grid.checked;
    for(const {o,dot} of markers){dot.visible=contacts.checked;if(dot.visible)o.getWorldPosition(dot.position)}
    const a=orbit.value*Math.PI/180;
    cam.position.set(hero.x+Math.sin(a)*5,1.4,hero.z+Math.cos(a)*5);
    cam.lookAt(hero.x,.56,hero.z);cam.near=.1;cam.far=12;
    cam.top=142/zoom.value;cam.right=cam.top*innerWidth/innerHeight;cam.bottom=-cam.top;cam.left=-cam.right;
    cam.zoom=1;cam.updateProjectionMatrix();renderer.render(scene,cam);
  };
}
