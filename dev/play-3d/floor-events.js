// Powered desk islands. Timers use the shift clock, including slow motion.
// Lasting rubble is derived from the saved openings. Live discharges and
// moving chairs end on reload, so a saved kill can never be paid twice.
function createFloorEvents({room,hero,bills,crowd,effects,prefs,run,power,getQuality,floorTest,off,fixtures,barriers,occupied,loader}){
  const pods=room.plan.solids.filter(p=>p.podCopier);
  const hazards=[],arcs=[],blasts=[];

  let on=!off,now=0,art=null,kit=null,seed=0;
  const visible=(x,z,tx,tz)=>!barriers.some(p=>!p.open&&floorIntersection(p,x,z,tx,tz,0));
  const clear=p=>!occupied(p,hero,.42)&&!bills.some(b=>occupied(p,b,b.radius+.1));
  const usable=b=>!b.dying&&!b.ghost&&!b.conga&&!b.isBoss&&!b.unbeatable&&!b.offscreen&&b.hp>0;
  const near=(x,z,r)=>Math.abs(hero.x-x)<r&&Math.abs(hero.z-z)<r;
  // Listen from the player, not the moving camera. +X and +Z both
  // project to screen right in the office. Keep warnings audible in mono.
  const priority=new Set(['signal','charge','fuse','outage','lockdown','arrival','overtime']);
  let scan=0,stepAt=0,motorAt=0;
  function sound(key,x,z,level=1){
    if(!near(x,z,10)||!effects.combat)return;
    const dx=x-hero.x,dz=z-hero.z,r=Math.hypot(dx,dz),urgent=priority.has(key);
    const across=(dx+dz)*Math.SQRT1_2,depth=(dz-dx)*Math.SQRT1_2;
    const pan=Math.max(-.89,Math.min(.89,across/(1.05+.67*r)));
    let gain=1/(1+.033*Math.max(0,r-1.2)**2);
    if(urgent)gain=Math.max(.86,gain);
    else if(r>1.4&&!visible(hero.x,hero.z,x,z))gain*=.53;
    const pitch=(seed*.618+now*.137)%1;
    effects.combat.incident(key,pitch,pan,level*gain,depth);
  }
  // Only the nearest closing flank gets footsteps. Re-sample running
  // machinery rather than sustaining audio nodes across pause or travel.
  function listen(){
    if(now<scan||!effects.combat?.incident||!prefs.sound||!prefs.combat)return;
    scan=now+(room.phone?.18:.13);
    if(now>=motorAt){
      let motor=null,key,range=36;
      const offer=(p,k)=>{
        const d=(p.x-hero.x)**2+(p.z-hero.z)**2;
        if(d<range){range=d;motor=p;key=k;}
      };
      for(const p of room.chaos?.stations||[]){
        if(p.end>room.chaos.clock&&p.id==='fan')offer(p,'fan');
      }
      for(const p of room.specials?.traps||[]){
        const t=room.specials.time-p.start;
        if(p.id===2&&t>.48&&t<1.68)offer(p,'roller');
      }
      if(motor){
        sound(key,motor.x,motor.z,.84);
        motorAt=now+.46;
      }
    }
    if(now<stepAt||effects.combat.highlighting||room.director?.warning||
       room.living?.hazards?.some(h=>!h.fired&&h.at-room.living.clock<.39))return;
    let best=null,score=0;
    for(const b of bills){
      if(!usable(b)||b.lead||b.reboot>0||b.hold>0&&b.holdBorn===b.born||b.stagger>0&&b.staggerBorn===b.born)continue;
      const dx=b.x-hero.x,dz=b.z-hero.z,d2=dx*dx+dz*dz;
      const change=b.heardRange-d2,known=b.heardBorn===b.born&&now>b.heardAt&&now-b.heardAt<1.3;
      b.heardBorn=b.born;b.heardRange=d2;b.heardAt=now;
      if(!known||d2>23||d2<.96||change<.12)continue;
      const weight=Math.abs(dx+dz)/(1+d2);
      if(weight>score){score=weight;best=b;}
    }
    if(best&&visible(hero.x,hero.z,best.x,best.z)){
      sound('scuff',best.x,best.z);
      stepAt=now+(room.phone?.72:.56);
    }
  }
  function pose(p,open,animate=false){
    const changed=!!p.open!==open;
    p.open=open;p.disabled=!on;
    if(p.rigs)for(const r of p.rigs)r.show(open?'broken':'intact',animate&&!prefs.motion);
    else for(const v of p.views)v.scale.y=open?.08:1;
    if(changed)crowd.refreshArea(p.x-p.w/2,p.z-p.d/2,p.x+p.w/2,p.z+p.d/2);
  }
  function tilt(f,value){
    if(!!f.buckled===value)return;
    f.buckled=value;
    for(const fn of f.draw)fn();
  }
  function reset(data){
    hazards.length=arcs.length=blasts.length=0;now=seed=scan=stepAt=motorAt=0;
    if(art)art.hide();
    for(const {fixture:f} of fixtures){tilt(f,false);f.looseAt=f.brokeAt=-3;}
    for(const p of pods){
      p.trip=0;p.back=data?.[p.x+'/'+p.z]||0;
      pose(p,!on||p.back>run.seconds||!clear(p));
    }
  }
  function save(){
    const state={};
    for(const p of pods)if(p.open&&p.back>run.seconds)state[p.x+'/'+p.z]=p.back;
    return state;
  }
  function arc(x,y,z,tx,ty,tz,duration){
    if(prefs.motion||arcs.length>=12)return;
    arcs.push({x,y,z,tx,ty,tz,start:now,end:now+duration});
  }
  function strike(b,damage,x,z,force,kind){
    if(!usable(b))return;
    const d=Math.hypot(b.x-x,b.z-z)||1,dx=(b.x-x)/d,dz=(b.z-z)/d;
    const before=b.hp;
    b.hp-=damage;
    const held=b.hp<=0&&room.finale?.hold(b);
    run.recordHit?.(before,b.hp);
    b.flash=OFFICE.mix.flash;
    if(held)return;
    if(b.hp<=0){
      run.pay(b,kind);effects.defeat(b);b.kx=dx*force;b.kz=dz*force;
    }else if(force){
      b.stagger=.16;b.staggerBorn=b.born;b.sx=dx*force;b.sz=dz*force;
    }
  }
  function closest(x,z,r){
    let target=null,best=r*r;
    for(const b of bills){
      if(!usable(b))continue;
      const d=(x-b.x)**2+(z-b.z)**2;
      if(d<best&&visible(x,z,b.x,b.z)){best=d;target=b;}
    }
    return target;
  }
  function damage(f,before){
    if(!on||f.kind!=='desk')return;
    if(before>12&&f.hp<=12){
      sound('static',f.x,f.z,.65);
      arc(f.x-.4,1.35,f.z,f.x+.16,1.03,f.z+.23,.24);
    }
    if(before>8&&f.hp<=8)f.looseAt=now;
    if(before>4&&f.hp<=4)sound('creak',f.x,f.z);
  }
  function hazard(kind,x,z,life){
    if(hazards.length>=24)hazards.shift();
    const h={kind,x,z,start:now,end:now+life,next:now+.3,seed:++seed};
    hazards.push(h);return h;
  }
  function desk(f,dx,dz){
    if(!on||f.kind!=='desk')return false;
    tilt(f,false);f.brokeAt=now;
    const {x,z}=f;
    // The falling mug splashes into the aisle, where feet actually land.
    hazard('coffee',x+.38,z+.35,5.6);
    room.chaos?.spill?.(x+.38,z+.35,true);
    hazard('socket',x-.33,z-.16,3.6);
    sound('spill',x,z);
    const chair=hazard('chair',x,z+.26,1.72);
    const b=closest(x,z,6.4);
    const a=b?Math.atan2(b.z-chair.z,b.x-x):Math.atan2(dz,dx);
    chair.vx=5.6*Math.cos(a);chair.vz=5.6*Math.sin(a);
    chair.hits=new Map();chair.next=now+.12;
    // A short travels along a row, then the copier blows its fuse.
    for(const p of pods){
      if(p.open||p.trip||Math.abs(p.z-z)>.25||Math.abs(p.x-x)>4.35||!visible(x,z,p.x,p.z))continue;
      p.trip=now+.55;
      arc(x,.45,z,p.x,1.1,p.z,.55);
      sound('charge',p.x,p.z);
    }
    room.combos?.desk(f);
    return true;
  }
  function printer(p){
    if(!on)return;
    const {x,z}=p;
    // One radial hit per printer. Reuse the normal payoff and drop path.
    let count=0;
    for(const b of bills){
      if(!usable(b)||(b.x-x)**2+(b.z-z)**2>3.75**2||!visible(x,z,b.x,b.z))continue;
      strike(b,5,x,z,3.4);
      if(++count===24)break;
    }
    sound('copier',x,z);
    room.combos?.paper(x,z,true);
    if(!prefs.motion){
      power.pulse(x,z,3.75,.36,'teal',.91);
      power.pulse(x,z,2.7,.48,'navy',.72,.06);
    }
    if(blasts.length>=4)blasts.shift();
    blasts.push({x,z,start:now,seed:++seed});
    hazard('socket',x,z,2.8);
  }
  function roll(h,dt){
    if(h.next<=now){sound('roll',h.x,h.z,.74);h.next=now+.48;}
    const steps=Math.ceil(dt*70);
    for(let i=0;i<steps;i++){
      const s=dt/steps,x=h.x+h.vx*s,z=h.z+h.vz*s;
      if(room.free(x,h.z,.18))h.x=x;else h.vx*=-.62;
      if(room.free(h.x,z,.18))h.z=z;else h.vz*=-.62;
      for(const b of bills){
        if(!usable(b)||(h.hits.has(b)&&h.hits.get(b)===b.born)||(h.x-b.x)**2+(h.z-b.z)**2>(.37+b.radius)**2)continue;
        if(!visible(h.x,h.z,b.x,b.z))continue;
        h.hits.set(b,b.born);
        const bonus=room.combos?.hit(b,'chair',h.vx,h.vz)||0;
        strike(b,3+bonus,h.x,h.z,4.2);sound('clack',h.x,h.z);
        if(h.hits.size>=4){h.end=now;return;}
      }
    }
    const drag=Math.exp(-.83*dt);h.vx*=drag;h.vz*=drag;
  }
  function tick(dt){
    if(!on)return;
    now+=dt;listen();
    room.combos?.tick(dt);
    for(const p of pods){
      if(p.trip&&now>=p.trip){
        p.trip=0;p.back=run.seconds+(floorTest?24:BREAKABLES.regrowMs/1000);
        pose(p,true,true);printer(p);
      }else if(p.open&&run.seconds>=p.back&&clear(p))pose(p,false,true);
    }
    for(let i=hazards.length-1;i>=0;i--){
      const h=hazards[i];
      if(h.end<=now){hazards.splice(i,1);continue;}
      if(h.kind==='chair')roll(h,dt);
      else if(h.kind==='coffee'){
        for(const b of bills){
          if(!usable(b)||(b.x-h.x)**2+(b.z-h.z)**2>1.1**2||!visible(h.x,h.z,b.x,b.z))continue;
          if(!(b.slowBorn===b.born&&b.slowT>0&&b.slow<.47)){
            b.slow=.47;b.slowT=.16;b.slowBorn=b.born;
          }
        }
      }else if(now>=h.next){
        room.chaos?.conduct?.(h.x,h.z,h.x,h.z);
        const target=closest(h.x,h.z,2.85);
        h.next=now+.78;
        if(target){
          arc(h.x,.19,h.z,target.x,.53,target.z,.21);
          room.combos?.conduct(h.x,h.z,target.x,target.z);
          strike(target,2,h.x,h.z,0);
          sound('zap',h.x,h.z);
        }else arc(h.x,.12,h.z,h.x+.18,.54,h.z-.18,.16);
      }
    }
    for(let i=arcs.length-1;i>=0;i--)if(arcs[i].end<=now)arcs.splice(i,1);
    for(let i=blasts.length-1;i>=0;i--)if(now-blasts[i].start>2.3)blasts.splice(i,1);
    if(!room.looseKit)return;
    if(!hazards.length&&!arcs.length&&!blasts.length&&
       !fixtures.some(p=>p.open||p.fixture.kind==='desk'&&p.fixture.hp<=12)){
      if(art)art.hide();
      return;
    }
    if(kit!==room.looseKit){
      if(art)art.hide();
      kit=room.looseKit;
      art=kit.floorArt??=officeDamageArt(room,kit,getQuality(),prefs,loader);
    }
    art.begin(now);
    for(const p of fixtures){
      const f=p.fixture;
      if(!near(f.x,f.z,13))continue;
      if(p.open)art.ruins(f);
      else if(f.kind==='desk'&&f.hp<=12)tilt(f,art.wear(f));
    }
    for(const h of hazards)art.hazard(h);
    for(const a of arcs)art.arc(a);
    for(const b of blasts)art.blast(b);
    art.end();
  }
  function overload(p){
    if(!on||p.open||p.trip||!pods.includes(p))return false;
    p.trip=now+.55;sound('charge',p.x,p.z);
    return true;
  }
  const world={overload,hazards,hazard,visible,arc,usable,strike,sound,fixtures,active:()=>on};
  room.combos?.connect(world);room.incidents?.connect(world);room.chaos?.connect(world);room.director?.connect(world);room.paths?.connect(world);room.living?.connect(world);
  return {reset,tick,save,desk,printer,damage,get enabled(){return on;},
    toggle(){on=!on;}};
}

// Reuse the Workshop's pivots and atlases. A drawer, a slab and a few
// sheets can stay until repair without keeping a live physics body each.
function officeDamageArt(room,kit,q,prefs,loader){
  const T=THREE,high=q==='high',group=new T.Group(),models={},dummy=new T.Object3D();
  group.name='Office damage';room.scene.add(group);
  const shade=officeContactShadows(T,group),pi=Math.PI;
  let now=0;
  function batch(name,geo,mat,max=24){
    const m=new T.InstancedMesh(geo,mat,max);
    m.frustumCulled=false;m.count=0;m.visible=false;
    m.name=name;m.instanceMatrix.setUsage(T.DynamicDrawUsage);
    m.receiveShadow=!!mat.isMeshToonMaterial;
    models[name]=m;group.add(m);return m;
  }
  function painted(map){
    const mat=new T.MeshToonMaterial({map,gradientMap:room.toonSteps,side:T.DoubleSide});
    return room.patchCleanFinish(mat,{key:'loose-office'});
  }
  const paper=painted(kit.map);
  batch('forms',kit.parts.form,paper,192);
  batch('rolling',kit.parts.chair,paper,20);
  const sources=room.fragmentSources??={};
  for(const [key,names] of Object.entries({
    desk:['pulled-drawer','broken-rail','splinter-1','right-slab'],
    chair:['broken-star','loose-caster'],monitor:['face','logic-board'],mug:['front-lip']
  })){
    const path='models/wreck-'+key+'-'+q+'.glb';
    const source=sources[path]??=loader.loadAsync(path);
    source.then(({scene})=>{
      const mat=painted(scene.children[0].material.map);
      mat.map.encoding=T.sRGBEncoding;
      for(const name of names){
        const m=scene.getObjectByName(name);
        if(m)batch(name,m.geometry,mat,48);
      }
    }).catch(()=>{}); // Keep forms and decals even if a model is unavailable.
  }
  // Bake a single collapsed variant per tier, independent of the boss
  // table transform. The right support folds inward. The top tips with it.
  if(kit.desk){
    const root=kit.desk.clone(true);
    root.position.set(0,0,high?.016:-.245*1.06);
    root.rotation.set(0,0,0);root.scale.set(1.2,high?1.488:1.2,1.06);
    root.updateMatrixWorld(true);
    root.traverse(m=>{
      if(!m.isMesh||models.bent)return;
      const g=m.geometry.clone(),p=g.attributes.position;
      const coords=new T.Float32BufferAttribute(new Float32Array(p.count*3),3);
      const v=new T.Vector3();
      for(let i=0;i<p.count;i++){
        v.fromBufferAttribute(p,i).applyMatrix4(m.matrixWorld);
        const {x,y,z}=v,seat=z>.25&&x>-.5&&x<.45&&y<1.21;
        const lean=seat?0:Math.min(1,y/.82);
        const fold=x>.52&&y<.82?.32*(1-lean):0;
        coords.setXYZ(i,x-fold+.16*Math.max(0,y-.82),y-.205*(x+1.08)*lean,z);
      }
      g.setAttribute('position',coords);g.deleteAttribute('normal');g.computeVertexNormals();g.computeBoundingSphere();
      batch('bent',g,m.material,20).castShadow=high;
    });
  }
  function decal(id,paint,w,h,ground=true){
    const canvas=document.createElement('canvas');
    canvas.width=256;canvas.height=256;
    const c=canvas.getContext('2d');paint(c);
    const map=new T.CanvasTexture(canvas);map.encoding=T.sRGBEncoding;
    const mat=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,side:T.DoubleSide});
    const g=new T.PlaneGeometry(w,h);
    if(ground)g.rotateX(-pi/2);
    batch(id,g,mat).renderOrder=ground?5:8;
  }
  decal('coffee',c=>{
    const drop=(x,y,r,color)=>{
      c.fillStyle=color;c.beginPath();c.ellipse(x,y,r,.86*r,.36,0,2*pi);c.fill();
    };
    for(const [r,col] of [[1,'#51271c'],[.93,'#a25127'],[.8,'#71351e']]){
      drop(128,127,95*r,col);
      for(let i=0;i<11;i++)drop(128+Math.sin(i*2.34)*81,127+Math.cos(i*2.34)*76,(18+i%4*5)*r,col);
    }
    for(let i=0;i<19;i++)drop(128+Math.sin(i*4.14)*118,126+Math.cos(i*4.14)*115,2+i%6,'#723823');
    for(const [x,y,r] of [[84,98,28],[143,72,19],[165,176,14]]){
      c.lineWidth=5;c.strokeStyle='#ffce87';c.beginPath();c.arc(x,y,r,3.35,4.82);c.stroke();
    }
  },2.26,1.96);
  decal('scuff',c=>{
    const ink=c.createRadialGradient(128,128,6,128,128,118);
    ink.addColorStop(0,'#352635aa');ink.addColorStop(.55,'#4b344677');ink.addColorStop(1,'#34273600');
    c.fillStyle=ink;c.fillRect(0,0,256,256);
    c.strokeStyle='#3823338a';
    for(let i=0;i<19;i++){
      c.lineWidth=2+i%4;c.beginPath();c.moveTo(96+i*3,112+i%3*14);
      c.lineTo(128+Math.sin(i*29)*111,128+Math.cos(i*29)*102);c.stroke();
    }
  },2.86,1.86);
  for(const [name,bg,fg] of [['flicker','#132c4e','#57ecfa'],['fault','#391e38','#ff9068']]){
    decal(name,c=>{
      c.fillStyle=bg;c.fillRect(0,0,256,256);
      c.fillStyle=fg;
      for(let i=0;i<30;i++)c.fillRect(4,4+8*i,248,i%7===0?5:1);
      c.fillRect(4,83,248,19);c.fillRect(42,151,87,8);
      c.lineWidth=7;c.strokeStyle='#fffae1';
      for(const pts of [[[12,243],[93,127],[112,164],[179,16]],[[93,127],[74,90],[113,34]],[[141,103],[229,75]]]){
        c.beginPath();for(const [x,y] of pts)c.lineTo(x,y);c.stroke();
      }
    },high?.42:.43,high?.255:.3,false);
  }
  const boltGeo=new T.BoxGeometry(1,1,1);
  for(const [id,color] of [['wire',0x157cdd],['core',0xb7faff]]){
    const mat=new T.MeshBasicMaterial({color});batch(id,boltGeo,mat,144);
  }
  function put(name,x,y,z,size=1,yaw=0,rx=0,rz=0){
    const m=models[name];
    if(!m||m.count>=m.instanceMatrix.count)return;
    dummy.position.set(x,y,z);dummy.rotation.set(rx,yaw,rz,'YXZ');dummy.scale.setScalar(size);
    dummy.updateMatrix();m.setMatrixAt(m.count++,dummy.matrix);
  }
  function shadow(x,z,w){
    if(shade.count>=shade.instanceMatrix.count)return;
    dummy.position.set(x,.026,z);dummy.rotation.set(-pi/2,0,0);
    dummy.scale.set(w,w*.66,1);dummy.updateMatrix();shade.setMatrixAt(shade.count++,dummy.matrix);
  }
  function wear(f){
    const {x,z,hp}=f,bent=hp<=4&&!!models.bent;
    const offset=high?-.26:-.1,crtY=high?1.193:1.25;
    if(bent)put('bent',x,0,z);
    const blink=!prefs.motion&&Math.sin(now*11+x)>.5;
    put(hp>8||blink?'flicker':'fault',x+offset+(bent?.06:0),crtY-(bent?.205*(1.08+offset):0),
      z+(high?-.137:.237),blink?1.04:1,0,0,bent?-.2:0);
    if(hp<=8){
      const t=prefs.motion?1:Math.min(1,(now-f.looseAt)/.48);
      const drop=Math.max(0,(t-.32)/.68);
      put('pulled-drawer',x-.77+.21*t,.57-.451*drop*drop,z+.2+.68*t,1.02,-.42*t,.26*Math.sin(drop*pi),.08);
      shadow(x-.55,z+.8,.91);
    }
    return bent;
  }
  function ruins(f){
    const {x,z}=f,side=Math.cos(x*13+z*7)>0?1:-1;
    put('scuff',x,.022,z,f.kind==='chair'?.51:1,side*.24);
    // Let the airborne fracture pass finish before leaving the low,
    // walkable pile. Keep the scuff even while the pieces are in flight.
    if(!prefs.motion&&now-f.brokeAt<1.82)return;
    if(f.kind==='desk'){
      put('right-slab',x+.57*side,.20,z-.13,.56,side*1.4+Math.cos(x),.24,-.32);
      put('broken-rail',x-.14,.052,z+.33,.96,side*.66);
      put('logic-board',x-.24*side,.086,z-.27,.86,x);
      put('pulled-drawer',x-.62,.097,z+.65,.96,-.46);
      put('front-lip',x+.54,.047,z+.45,1.43,x);
      for(let i=0;i<(f.style==='paperwork'?5:3);i++){
        const a=i*2.4+x+z;
        put('forms',x+.99*Math.cos(a),.033+i*.004,z+.76*Math.sin(a),1.18,a*.73);
      }
      for(let i=0;i<2;i++)put('splinter-1',x+side*(1.12-i*.48),.049,z+.39-i*.89,1.5,z+i);
      shadow(x+.49*side,z-.13,1.63);shadow(x-.62,z+.65,.94);
    }
    put('broken-star',x-.73*side,.098,z-.4,.82,x+z);
    put('loose-caster',x+.33,.065,z+.68,.95,z);
  }
  function hazard(h){
    const t=now-h.start,{x,z}=h;
    if(h.kind==='coffee'){
      put('coffee',x,.031,z,prefs.motion?1:Math.min(1,.42+3*t,(h.end-now)*3),h.seed*1.17);
    }else if(h.kind==='chair'){
      const s=Math.min(1,(h.end-now)*4);
      if(s<=0)return;
      put('rolling',x,.524*s,z,s,Math.atan2(h.vx,h.vz)+(prefs.motion?0:t*5),0,prefs.motion?0:.12*Math.sin(10*t));
      shadow(x,z,1.25*s);
    }else{
      put('face',x,.19,z,.78,h.seed,.04,.21);
      shadow(x,z,.95);
    }
  }
  const a=new T.Vector3(),b=new T.Vector3(),axis=new T.Vector3(0,0,1),dir=new T.Vector3();
  function arc(path){
    a.set(path.x,path.y,path.z);
    const n=9,k=Math.floor((now-path.start)*15);
    for(let i=1;i<=n;i++){
      const t=i/n,v=i===n?0:.105;
      b.set(path.x+(path.tx-path.x)*t+v*Math.sin(32*i+k),path.y+(path.ty-path.y)*t+
        .26*Math.sin(pi*t)+v*Math.sin(19*i+k),path.z+(path.tz-path.z)*t+v*Math.cos(12*i+k));
      dir.subVectors(b,a);const len=dir.length();dir.normalize();
      dummy.position.lerpVectors(a,b,.5);dummy.quaternion.setFromUnitVectors(axis,dir);
      for(const m of [models.wire,models.core]){
        const w=m===models.core?.024:.048;
        dummy.scale.set(w,w,len+.022);dummy.updateMatrix();
        m.setMatrixAt(m.count++,dummy.matrix);
        dummy.position.y+=.024;
      }
      a.copy(b);
    }
  }
  function blast(event){
    const age=now-event.start;
    for(let i=0;i<(high?22:14);i++){
      const t=prefs.motion?1.7:Math.max(0,age-i*.007),ang=2.4*i+event.seed;
      const r=(1-Math.exp(-2.4*t))*(.62+i%6*.52);
      const y=Math.max(.035,1+t*(2.1+i%4*.75)-4*t*t);
      put('forms',event.x+r*Math.cos(ang),y,event.z+r*Math.sin(ang),
        1.24*Math.min(1,(2.3-age)*1.45),ang+.86*t,Math.min(1,y-.035)*Math.sin(11*t+i));
    }
  }
  const hide=()=>{group.visible=false;};
  function begin(t){
    now=t;shade.count=0;
    for(const m of Object.values(models))m.count=0;
  }
  function end(){
    group.visible=false;
    for(const m of [shade,...Object.values(models)]){
      m.visible=m.count>0;
      if(m.visible){m.instanceMatrix.needsUpdate=true;group.visible=true;}
    }
  }
  return {begin,end,wear,ruins,hazard,arc,blast,hide};
}
