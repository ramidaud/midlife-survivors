// Regular combat. Match each evolved attack to its actual footprint. These
// contacts don't spend pierce or change the timing of a returning projectile.
const floorStyles={
  coffee:   ['coffee',     0xffbf78,3,'ceramic',['tinkle','drawer']],
  remote:   ['remote',     0x78edff,4,'short',  ['glass','wheel']],
  cell:     ['spreadsheet',0x74ffbe,6,'snap',   ['drawer']],
  pod:      ['podcast',    0xb197ff,1,'drawer', ['wheel','glass']],
  joke:     ['dadJoke',    0xffdb63,0,'snap',   ['wheel','tinkle']],
  replyAll: ['replyAll',   0x88caff,4,'short',  ['glass','tinkle']],
  no:       ['wordNo',     0x6fffd4,6,'timber', ['wheel']],
  chair:    ['chair',      0xb9cbe2,1,'wheel',  ['drawer','wheel']],
  casserole:['casserole',  0xff9170,3,'timber', ['tinkle']],
  phones:   ['phones',     0xa8ffcd,5,'glass',  ['tinkle']],
  ooo:      ['ooo',        0xe8bcff,0,'air',    ['glass']],
  sticky:   ['sticky',     0xffec90,3,'snap',   ['drawer','tinkle']],
  cooler:   ['cooler',     0x88efdc,3,'glass', ['tinkle']],
  toner:    ['toner',      0x9b88c3,0,'snap',  ['drawer']],
  thermo:   ['thermo',     0xacf2ff,4,'glass',  ['glass','wheel']]
};

// Launch velocities are in metres per second. Wind, lift, return and
// spin act independently on each Workshop pivot after the first impulse.
function floorImpulse(room,p,hero,kind,vx=0,vz=0,x=hero.x,z=hero.z){
  // Area strikes radiate from the blast. Moving weapons supply the actual
  // direction of travel, including the return leg and ricochets.
  if(Math.hypot(vx,vz)<.001){vx=p.x-x;vz=p.z-z;}
  if(Math.hypot(vx,vz)<.001){vx=p.x-hero.x;vz=p.z-hero.z;}
  const len=Math.hypot(vx,vz),dx=len?vx/len:1,dz=len?vz/len:0;
  const offset=((x-p.x)*dz-(z-p.z)*dx)/Math.max(.3,.5*Math.hypot(p.w,p.d));
  const spin=Math.max(-1,Math.min(1,offset));
  let windX=0,windZ=0,wet=false;
  for(const t of room.chaos?.stations||[]){
    if(t.id!=='fan'||!(t.end>room.chaos.clock))continue;
    const ax=p.x-t.x,az=p.z-t.z,d=Math.hypot(ax,az);
    if(d>.01&&d<4.8){windX=ax/d;windZ=az/d;break;}
  }
  for(const q of room.chaos?.pools||[]){
    if((p.x-q.x)**2+(p.z-q.z)**2<q.r*q.r){wet=true;break;}
  }
  // Probe once on the break frame. Redirect light debris toward the
  // clearer aisle. The existing per-body collision solver handles contact.
  const reach=.5*(Math.abs(dx)*p.w+Math.abs(dz)*p.d)+.51;
  const blocked=room.free&&!room.free(p.x+reach*dx,p.z+reach*dz,.09);
  const deflect=blocked?(room.free(p.x+reach*dz,p.z-reach*dx,.09)?1:-1):0;
  return {dx,dz,spin,windX,windZ,wet,deflect,kind};
}
function floorMotion(kind,dx,dz,n,impact){
  const sign=n%2?1:-1;
  return {dx,dz,cues:floorStyles[kind][4],
    launch(o,seed,q,x,z){
      const along=x*dx+z*dz,side=x*dz-z*dx;
      const row=side>0?1:-1;
      const mass=(o.heavy||o.p.name==='pedestal'||o.p.name==='left-slab')?.65:1;
      const speed=mass*(.8+.46*seed);
      function kick(forward,lateral,lift){
        o.vx+=(dx*forward+dz*lateral)*speed;
        o.vz+=(dz*forward-dx*lateral)*speed;
        o.vy=lift*speed+q*.9;
      }
      switch(kind){
        case 'coffee': // Fan low across the floor. Lighter pieces ride the spray.
          kick(2.4,side*1.8,1.2+2.6*q);o.turn*=.62;break;
        case 'remote': // Twin transmissions ricochet and pull back.
          kick(3.9,row*2.2,3.65);o.spin+=row*8;break;
        case 'cell': // Shear in perpendicular lanes, then spin about the vertical axis.
          o.vx=o.vz=o.turn=0;kick(0,row*3.6,2.1);o.spin=row*11;break;
        case 'pod': // A travelling crest rolls through the row.
          o.wait=.17* Math.max(0,1+along);kick(2,0,4.2);o.turn=sign*7;break;
        case 'joke': // A spring-loaded punchline with a second bounce.
          kick(-.5,side,5.6);o.elasticity=.6;o.turn=sign*(6+seed*5);break;
        case 'replyAll': // Screen first. A short delay between links in the chain.
          o.wait=o.p.name==='face'?0:.07+.24*q;kick(1.2,row*.68,3.35);break;
        case 'no':kick(5,0,1.6);o.turn*=.28;break;
        case 'chair':kick(4.5,side*2,.64);o.spin=sign*15;o.wheel=true;break;
        case 'casserole':kick(.36,1.5,3+3*seed);o.gravity=12;break;
        case 'phones':kick(along*5,side*5,2.9);o.spin*=.4;break;
        case 'ooo':kick(.19,.12,1.7);o.gravity=5.5;o.spin*=.24;o.turn*=.24;break;
        case 'sticky':o.wait=.13+.28*seed;kick(-1.7,row*.9,4.3);break;
        case 'cooler':kick(1.2,row*1.8,4.6);o.gravity=15;o.spin*=.58;break;
        case 'toner':kick(-2.6,side*3.2,.76);o.spin+=row*12;o.gravity=23;break;
        case 'thermo':o.wait=.24;kick(along*4,side*4,2.1);o.gravity=22;break;
      }
      if(impact){
        const {spin,windX,windZ,wet,deflect}=impact;
        const push=mass*(1.3*spin+2.25*deflect);
        o.spin+=spin*7*mass;
        o.vx+=dz*push+windX*mass;o.vz+=-dx*push+windZ*mass;
        if(deflect){o.vy+=1.25*mass;o.vx*=.78;o.vz*=.78;}
        if(wet)o.slick=true;
      }
    },
    flight(o,dt){
      const t=o.age;
      if(kind==='remote'&&t<.55){o.vx-=dx*11*dt;o.vz-=dz*11*dt;}
      if(kind==='replyAll'&&t<.32){
        const kick=Math.sin(t*57)*dt*46;
        o.vx+=kick*dz;o.vz-=kick*dx;
      }
      if(kind==='casserole'||kind==='ooo'){
        const a=sign*dt*(kind==='ooo'?2:5),vx=o.vx;
        o.vx=vx*Math.cos(a)-o.vz*Math.sin(a);o.vz=vx*Math.sin(a)+o.vz*Math.cos(a);
      }
    }
  };
}

// Segment against a footprint, used for Reply-All links and solid barriers.
function floorIntersection(p,x,z,ex,ez,r){
  let lo=0,hi=1;
  for(const [d,v,s] of [[p.x-x,ex-x,p.w*.5+r],[p.z-z,ez-z,p.d*.5+r]]){
    if(Math.abs(v)<.00001){if(Math.abs(d)>s)return false;continue;}
    const a=(d-s)/v,b=(d+s)/v;
    lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b));
    if(lo>hi)return false;
  }
  return true;
}

function createFloorDamage({room,hero,bills,crowd,effects,loader,prefs,run,floorTest,power,off,getQuality,getDeck}){
  const T=THREE,fixtures=room.plan.solids.filter(p=>p.fixture);
  const barriers=room.plan.solids.filter(p=>p.tag==='wall').concat(room.gates);
  const screen=new T.Vector3(),slots=[],recent=new Map();
  let clock=0,sequence=0,solo='',lastBreak=-1,pulse=0;
  // A single workstation absorbs a whole volley together. The six-weapon
  // comparison uses the same durability and contact window as a real shift.
  const deskHp=16,deskHitGap=.4;
  const lab=floorTest?document.querySelector('#floor-mix'):null;
  const events=power&&createFloorEvents({room,hero,bills,crowd,effects,prefs,run,power,getQuality,
    floorTest,off,fixtures,barriers,occupied,loader});
  // In the comparison, follow the weakest desk under fire so simultaneous
  // hits on different desks don't make one health readout jump back and forth.
  function showWear(){
    if(!lab)return;
    let hp=deskHp;
    for(const p of fixtures){
      const f=p.fixture;
      if(f.kind==='desk'&&!p.open&&clock-f.hitUntil<1.6)hp=Math.min(hp,f.hp);
    }
    lab.querySelector('output').textContent='Weakest desk · '+hp+'/'+deskHp+' HP';
  }
  // Scatter the same printed forms as the boss aftermath. Each kind of
  // desk has a different stack. Paper flutters after the heavy parts land.
  const paperPivot=new T.Object3D();
  function paperwork(s,age){
    const mesh=s.paper;
    mesh.count=0;
    for(let i=0;i<s.sheets;i++){
      const seed=(i*.618+s.seed)%1;
      const t=Math.max(0,age-seed*(s.kind==='replyAll'?.36:.14));
      const side=i%2?-1:1;
      const wave=s.kind==='pod',cut=s.kind==='cell',spin=s.kind==='casserole';
      const angle=cut?side*1.57:side*(.3+seed*(wave?.5:2.6))+(spin?4*t:0);
      const reach=(1-Math.exp(-2.3*t))*(.7+seed*1.75);
      const along=reach*Math.cos(angle),across=reach*(Math.sin(angle)+s.impact.deflect*.62);
      const sail=t*Math.min(1,t*3)*1.85;
      const lift=s.kind==='joke'||spin?4.3:s.kind==='coffee'?1:2.65;
      const y=Math.max(.04,.96+(lift+seed)*t-(2.8+seed*.9)*t*t);
      const flap=Math.min(1,(y-.04)*4)*Math.sin(15*t+i)*.7;
      paperPivot.position.set(s.x-.53+s.dx*along+s.dz*across+s.impact.windX*sail,y,s.z+s.dz*along-s.dx*across+s.impact.windZ*sail);
      paperPivot.rotation.set(flap,angle+side*Math.min(t,1.4)*2,flap*.5);
      paperPivot.scale.setScalar(1.26*Math.max(.001,Math.min(1,(2.48+seed*.21-age)*2.3)));
      paperPivot.updateMatrix();mesh.setMatrixAt(mesh.count++,paperPivot.matrix);
    }
    mesh.visible=!!mesh.count;
    if(mesh.visible)mesh.instanceMatrix.needsUpdate=true;
  }
  function newSlot(){
    const group=new T.Group();
    group.name='Weapon wreckage';group.visible=false;room.scene.add(group);
    const shade=officeContactShadows(T,group),trace=officeImpactDust(T,group,room.P,getQuality);
    const parts=createMeetingFragments({room,group,loader,effects,prefs,getQuality,trace,field:true});
    const kit=room.looseKit;
    const mat=new T.MeshToonMaterial({map:kit.map,gradientMap:room.toonSteps,side:T.DoubleSide});
    room.patchCleanFinish(mat,{key:'loose-office'});
    const paper=new T.InstancedMesh(kit.parts.form,mat,12);
    paper.name='Desk forms';paper.instanceMatrix.setUsage(T.DynamicDrawUsage);
    paper.frustumCulled=false;paper.receiveShadow=true;paper.visible=false;group.add(paper);
    const slot={parts,shade,trace,group,paper,start:-10};
    slots.push(slot);return slot;
  }
  function clear(s){
    s.group.visible=false;s.start=-10;s.trace.clear();s.parts.clear();s.shade.count=0;s.sheets=0;s.paper.visible=false;
  }
  function sync(p,open){
    p.open=open;
    for(const fn of p.fixture.draw)fn();
    crowd.refreshArea(p.x-p.w/2,p.z-p.d/2,p.x+p.w/2,p.z+p.d/2);
  }
  function occupied(p,a,r){
    return Math.abs(a.x-p.x)<p.w*.5+r&&Math.abs(a.z-p.z)<p.d*.5+r;
  }
  function repair(p){
    if(occupied(p,hero,.42)||bills.some(b=>occupied(p,b,b.radius+.1)))return false;
    sync(p,false);return true;
  }
  function burst(p,kind,impact=floorImpulse(room,p,hero,kind)){
    const [key,color,mode,sound]=floorStyles[kind],f=p.fixture||p;
    const {dx,dz}=impact;
    room.cinema?.rhythm.strike(f.x,f.z,2);
    const rolling=p.fixture&&events?.desk(f,dx,dz);
    const n=++sequence,seed=(n*.618)%1;
    const pan=Math.max(-.85,Math.min(.85,screen.set(f.x,.55,f.z).project(room.camera).x));
    effects.combat?.furniture(key,f.kind==='chair'?'wheel':sound,seed,pan);
    lastBreak=clock;
    // Leave room for slower attacks between constant volleys and orbit hits.
    recent.set(kind,clock+(solo?.44:1.32));
    if(lab){
      const what=f.kind||p.id.replaceAll('_',' ');
      lab.querySelector('output').textContent=solo?'Broke a '+what:(getDeck().evolved(key)||'Heavy impact')+' · '+what;
    }
    if(prefs.motion||!room.looseKit)return;
    prepare();
    const limit=getQuality()==='high'?3:2;
    const s=slots.find(s=>!s.group.visible)||slots.find(s=>!s.kind)||
      (slots.length<limit?newSlot():slots.reduce((a,b)=>a.start<b.start?a:b));
    clear(s);s.parts.warm();s.start=clock;s.group.visible=true;
    s.kind=kind;s.x=f.x;s.z=f.z;s.dx=dx;s.dz=dz;s.echo=false;
    s.seed=seed;
    if(f.kind==='desk'){
      const stack=f.style==='paperwork'?11:f.style==='tidy'?2:5;
      s.sheets=Math.ceil(stack*(getQuality()==='high'?1:.55));
    }
    s.impact=impact;
    const motion=floorMotion(kind,dx,dz,n,impact);
    motion.rolling=rolling;
    s.trace.tint.setHex(color);
    s.trace.burst(f.x,.78,f.z,dx,dz,0,mode);
    if(p.fixture)s.parts.fracture(f,motion,n);
    if(kind==='coffee')room.reactions?.spill(f.x,.86,f.z,dx,dz,true);
    if(!aftermath?.visible){
      const l=room.impactLight;
      l.position.set(f.x,1.32,f.z);l.color.setHex(color);pulse=clock+.28;
    }
  }
  function ready(kind){
    if(off||!floorStyles[kind]||clock-lastBreak<.37||(recent.get(kind)??0)>clock)return false;
    const key=floorStyles[kind][0];
    return (!solo||key===solo)&&getDeck()?.evolved(key);
  }
  // Existing breakables keep their authored rigs, damage and loot. Only
  // layer the finishing colour and sound on a real break.
  function secondary(p,kind){
    if(p.open&&ready(kind))burst(p,kind);
  }
  function contact(kind,x,z,r,fromX=x,fromZ=z,vx=x-fromX,vz=z-fromZ){
    if(!ready(kind))return;
    room.fallout?.contact(x,z,r,fromX,fromZ);
    room.incidents?.contact(x,z,r,fromX,fromZ);room.living?.contact(x,z,r,fromX,fromZ,kind,vx,vz);
    const area=fromX===x&&fromZ===z;
    let best=null,d2=Infinity;
    function consider(p){
      if(p.open)return;
      const a=Math.max(0,Math.abs(x-p.x)-p.w*.5),b=Math.max(0,Math.abs(z-p.z)-p.d*.5);
      if(area?a*a+b*b>r*r:!floorIntersection(p,x,z,fromX,fromZ,r))return;
      const d=(p.x-hero.x)**2+(p.z-hero.z)**2;
      if(d>=d2||d>81)return;
      if(barriers.some(g=>!g.open&&floorIntersection(g,hero.x,hero.z,p.x,p.z,0)))return;
      best=p;d2=d;
    }
    for(const p of fixtures)consider(p);
    // Original projectiles and pulses already hit ordinary smashables.
    if(['chair','phones','sticky','thermo','ooo','casserole','replyAll','cooler','toner'].includes(kind))
      for(const p of room.breakables)consider(p);
    if(!best)return;
    const p=best;
    recent.set(kind,clock+.21);
    if(!p.fixture){
      room.smash(p,2,false,kind);
      if(p.open)burst(p,kind,floorImpulse(room,p,hero,kind,vx,vz,x,z));
      return;
    }
    damage(p,kind,false,vx,vz,x,z);
  }
  // Heavy bodies still have to work through the desk's contact window.
  function slam(p,kind,vx,vz,x,z){
    if(off||!p.fixture||p.open||p.fixture.hitUntil>clock||clock-lastBreak<.37)return false;
    const key=floorStyles[kind]?.[0];
    if(solo&&key!==solo)return false;
    damage(p,kind,true,vx,vz,x,z);
    return true;
  }
  function damage(p,kind,body=false,vx,vz,x,z){
    const f=p.fixture;
    if(f.hitUntil>clock)return;
    f.hitUntil=clock+deskHitGap;
    const before=f.hp;
    f.hp-=body||kind==='chair'||kind==='thermo'||kind==='phones'||kind==='joke'?2:1;
    if(f.hp>0){
      if(body||before===deskHp)room.cinema?.rhythm.strike(f.x,f.z);
      events?.damage(f,before);
      if(lab&&clock-lastBreak>=1)showWear();
      // A double hit can skip over an exact threshold. Sound each only once.
      const loose=before>deskHp/2&&f.hp<=deskHp/2;
      const split=before>deskHp/4&&f.hp<=deskHp/4;
      if(loose||split){
        const pan=Math.max(-.85,Math.min(.85,screen.set(f.x,.8,f.z).project(room.camera).x));
        effects.combat?.wreck(loose?'drawer':'snap',loose?.28:.72,pan,loose?.62:.9);
      }else if(before===deskHp){
        const peak=effects.encore?.impact(kind,p.x,p.z);
        if(peak!=='evolved')effects.combat?.impact(kind,peak);
      }
      if(prefs.motion)return;
      const s=slots.find(s=>!s.group.visible)||slots.find(s=>!s.kind);
      if(s){
        clear(s);s.start=clock;s.group.visible=true;s.kind=null;
        s.trace.tint.setHex(floorStyles[kind][1]);
        s.trace.burst(f.x,1,f.z,0,0,0,split?3:loose?1:6);
      }
      return;
    }
    f.back=run.seconds+(floorTest?(events?.enabled?24:9):BREAKABLES.regrowMs/1000);
    sync(p,true);room.personality?.wreck?.(body?undefined:kind);burst(p,kind,floorImpulse(room,p,hero,kind,vx,vz,x,z));room.fallout?.salvage(p);
  }
  function maxHp(f){return f.kind==='chair'?1:deskHp;}
  function rebuild(){
    events?.reset();room.combos?.reset();
    recent.clear();
    for(const s of slots)clear(s);
    for(const p of fixtures){
      const f=p.fixture;
      f.hitUntil=0;f.back=0;
      if(!p.open||repair(p))f.hp=maxHp(f);
    }
    showWear();
  }
  function labels(){
    if(!lab)return;
    lab.hidden=false;
    lab.querySelector('b').textContent=solo?'Solo · '+getDeck().evolved(solo):'Desks · Tap a weapon to solo';
    for(const b of document.querySelectorAll('.slots button[data-weapon]')){
      const key=b.dataset.weapon;
      b.setAttribute('aria-pressed',String(key===solo));
      b.title=key===solo?'All furniture effects':'Solo '+getDeck().evolved(key)+' on furniture';
      b.setAttribute('aria-label',b.title);
    }
  }
  function focus(key){
    if(!lab)return false;
    solo=solo===key?'':key;rebuild();labels();return true;
  }
  function save(){
    const data={};
    for(const {fixture:f} of fixtures)
      if(f.hp!==maxHp(f))data[f.x+'/'+f.z]=[f.hp,f.back,maxHp(f)];
    if(events)data.copiers=events.save();
    if(room.combos)data.combos=room.combos.save();
    return data;
  }
  let prepared='',aftermath=null,lit=false;
  function prepare(){
    if(prefs.motion||!room.looseKit||prepared===getQuality())return;
    if(!floorTest&&(!fixtures.some(p=>occupied(p,hero,12))||
       !Object.values(floorStyles).some(([key])=>getDeck()?.evolved(key))))return;
    prepared=getQuality();
    while(slots.length<(prepared==='high'?3:2))newSlot();
    for(const s of slots){
      s.parts.warm();
      s.paper.geometry=room.looseKit.parts.form;s.paper.material.map=room.looseKit.map;
    }
    aftermath=room.scene.getObjectByName('Office aftermath');
  }
  function restore(data){
    events?.reset(data?.copiers);room.combos?.reset(data?.combos);
    for(const s of slots)clear(s);
    if((pulse||lit)&&room.impactLight&&!aftermath?.visible)room.impactLight.intensity=0;
    lit=false;clock=sequence=pulse=0;lastBreak=-1;recent.clear();solo='';
    for(const p of fixtures){
      const f=p.fixture,old=data?.[f.x+'/'+f.z];
      // Build 460 stored absolute HP without the maximum. Preserve the
      // remaining fraction of damaged desks and keep broken ones open.
      const max=maxHp(f),oldMax=old?.[2]??(f.kind==='chair'?1:3);
      f.hp=Number.isFinite(old?.[0])&&oldMax>0?Math.min(max,Math.ceil(old[0]*max/oldMax)):max;
      f.hitUntil=0;f.back=old?.[1]||0;
      if(!!p.open!==(f.hp<=0))sync(p,f.hp<=0);
    }
    if(lab){prepare();labels();showWear();}
  }
  function tick(dt){
    if(off)return;
    clock+=dt;prepare();
    for(const p of fixtures){
      if(p.open&&run.seconds>=p.fixture.back&&repair(p))p.fixture.hp=maxHp(p.fixture);
    }
    events?.tick(dt);
    if(pulse){
      if(aftermath?.visible)pulse=0;
      else{
        room.impactLight.intensity=prefs.motion?0:Math.max(0,pulse-clock)*9;
        if(clock>=pulse)pulse=0;
      }
    }
    const flash=room.combos?.flash,light=room.impactLight;
    if(!pulse&&light&&!aftermath?.visible){
      if(flash?.strength>0){
        lit=true;light.position.set(flash.x,1.45,flash.z);
        light.color.setHex(0xffdf9d);light.intensity=flash.strength;
      }else if(lit){light.intensity=0;lit=false;}
    }
    for(const s of slots){
      if(!s.group.visible)continue;
      const age=clock-s.start;
      if(prefs.motion||age>(s.kind?2.82:.94)){clear(s);continue;}
      if(s.kind&&!s.echo&&age>(s.kind==='thermo'?.24:s.kind==='joke'?.67:.18)){
        s.echo=true;
        const dir=s.kind==='remote'||s.kind==='sticky'?-1:1;
        s.trace.burst(s.x+s.dx*.53,.52,s.z+s.dz*.53,dir*s.dx,dir*s.dz,age,floorStyles[s.kind][2]);
      }
      if(s.sheets)paperwork(s,age);
      s.shade.count=0;
      s.parts.tick(dt,age,age,s.shade);s.trace.tick(age);
      s.shade.visible=!!s.shade.count;
      if(s.shade.visible)s.shade.instanceMatrix.needsUpdate=true;
    }
  }
  function toggle(){
    if(!lab||!events)return;
    if(room.combos?.comparison){room.combos.toggle();rebuild();return;}
    events.toggle();rebuild();
    const btn=lab.querySelector('#floor-effects');
    btn.setAttribute('aria-pressed',String(events.enabled));
    btn.textContent=events.enabled?'Chain reactions on':'Chain reactions off';
  }
  return {contact,secondary,tick,save,restore,rebuild,focus,labels,toggle,slam,printer:events?.printer};
}
