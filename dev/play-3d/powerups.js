// Power-up moments (Dec 15, Rami): "quick and subtle but it should have a cool effect".
// PTO Day slows the world and clears the screen in waves. The Energy Drink makes Artie
// glow blue, leaves a blue streak where he runs, and nothing can hurt him while it lasts.
// Every ring and streak is one instanced draw, and only while something is showing.
window.createPowerFX=function(room,rig,prefs={},params=new URLSearchParams()){
  const pound=params.get('pto')==='pound'&&!prefs.motion;
  const T=THREE,P=room.P,F=OFFICE.loot.power,cap=66;
  const FULL_HP_SECONDS=2; // Infinity keeps the bar visible at full health.
  const marker=params.get('ring')!=='0';
  const tokens=getComputedStyle(document.documentElement);
  const color=name=>room.col(tokens.getPropertyValue('--ms-'+name).trim());
  const paper=color('paper'),healthy=color('ok'),danger=color('danger');
  const health={value:1};
  const geo=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2);
  // aTint: linear rgb plus strength. aKind: 0 pulse, 1 streak, 2 ground ring, 3 health.
  const tintA=new T.InstancedBufferAttribute(new Float32Array(cap*4),4),kindA=new T.InstancedBufferAttribute(new Float32Array(cap),1);
  for(const a of [tintA,kindA])a.setUsage(T.DynamicDrawUsage);
  geo.setAttribute('aTint',tintA);geo.setAttribute('aKind',kindA);
  const mesh=new T.InstancedMesh(geo,new T.ShaderMaterial({
    transparent:true,depthWrite:false,extensions:{derivatives:true},
    uniforms:{uTime:{value:0},uHealth:health,uInk:{value:color('bg')}},
    vertexShader:`attribute vec4 aTint; attribute float aKind; varying vec2 vUv; varying vec4 vTint; varying float vKind; varying float vSeed;
      void main(){vUv=uv;vTint=aTint;vKind=aKind;
        vSeed=fract(sin(dot(instanceMatrix[3].xz,vec2(12.9898,78.233)))*43758.5453)*6.2832; // each wave has its own phase
        gl_Position=projectionMatrix*viewMatrix*modelMatrix*instanceMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform float uTime,uHealth; uniform vec3 uInk; varying vec2 vUv; varying vec4 vTint; varying float vKind; varying float vSeed;
      void main(){
        float a;
        vec3 ink=vTint.rgb;
        if(vKind>2.5){
          vec2 p=abs(vUv-.5);
          float fill=1.-step(uHealth,clamp((vUv.x-.03)/.94,0.,1.));
          ink=mix(uInk,ink,fill*step(p.x,.47)*step(p.y,.31));
          a=1.;
        }else if(vKind>1.5){
          float d=abs(length(vUv-.5)-.44);
          float aa=max(fwidth(d),.001);
          ink=mix(ink,uInk,smoothstep(.012,.012+aa,d));
          a=1.-smoothstep(.026,.026+aa,d);
        }else if(vKind<.5){
          // Dec 16 (Rami): not a hard circle but energy: a soft band whose edge undulates, with a
          // second thinner wave behind it and a few motes drifting along the crest.
          vec2 p=(vUv-.5)*2.;
          float r=length(p),ang=atan(p.y,p.x),t=uTime+vSeed;
          float wob=.028*sin(ang*5.+t*2.4)+.016*sin(ang*9.-t*3.3)+.01*sin(ang*13.+t*4.1);
          float d1=(r+wob-.9)/.055, d2=(r-wob*.8-.79)/.04;
          a=exp(-d1*d1)*.85+exp(-d2*d2)*.4;
          float mote=smoothstep(.55,1.,sin(ang*17.+t*2.+sin(ang*3.)*4.))*smoothstep(.55,1.,sin(ang*11.-t*1.6));
          a+=mote*exp(-d1*d1*.35)*.7;
          a*=1.-smoothstep(.95,1.,r);
        }else{
          float u=abs(vUv.x*2.-1.);
          a=(1.-u*u)*(.55+.45*step(u,.35));
        }
        gl_FragColor=vec4(LinearTosRGB(vec4(ink,1.)).rgb,a*vTint.a);
      }`}),cap);
  const timeU=mesh.material.uniforms.uTime;
  mesh.frustumCulled=false;mesh.renderOrder=3;mesh.count=0;mesh.visible=false;
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  room.scene.add(mesh);
  // The office floor is light, so rings read as ink-like colour, not as added light.
  const colors={teal:room.col(P.teal),navy:room.col(P.navy),blue:room.col(P.water),sage:room.col(P.sage),slate:room.col(P.slateLight),orange:room.col(0xef9347)};
  const pose=new T.Object3D();

  // ------------------------------------------------------------ rings
  const pulses=[];
  function pulse(x,z,radius,seconds,color,strength,delay=0,linear=false){
    pulses.push({x,z,radius,seconds,color:colors[color],strength,t:-delay,linear});
  }

  // ------------------------------------------------------------ slow motion
  // Real seconds since the last slow started. scale() is what the world's clock runs at.
  let slowAt=Infinity;
  function scale(){
    if(slowAt<F.slowHold)return F.slow;
    const u=Math.min(1,(slowAt-F.slowHold)/F.slowEase);
    return F.slow+(1-F.slow)*u*u*(3-2*u);
  }
  // A soft navy edge while time is slow. A page element, so it costs no draw.
  const edge=document.createElement('div');
  edge.style.cssText='position:absolute;inset:0;pointer-events:none;opacity:0;'+
    'background:radial-gradient(ellipse at 50% 55%,transparent 52%,var(--ms-scrim) 100%)';
  (document.getElementById('stage')||document.body).appendChild(edge);

  // ------------------------------------------------------------ PTO sweep
  // Enemies on screen leave in waves, nearest first, as the ring passes them.
  let waves=[];
  function sweep(list,hero,hit){
    let far=0;
    for(const b of list)far=Math.max(far,Math.hypot(b.x-hero.x,b.z-hero.z));
    far=Math.max(far,1);
    waves=[];
    for(let k=0;k<F.waves;k++)waves.push({at:F.sweepDelay+F.sweep*(k+1)/F.waves,list:[]});
    for(const b of list){
      const k=Math.min(F.waves-1,Math.floor(Math.hypot(b.x-hero.x,b.z-hero.z)/far*F.waves));
      waves[k].list.push(b);
    }
    if(pound)for(const w of waves)w.at+=F.hop-F.sweepDelay-F.sweep/F.waves;
    waves.hit=hit;waves.t=0;
    slowAt=0;hop=0;
    pulse(hero.x,hero.z,1.1,.3,'teal',.7);
    const delay=pound?F.hop:F.sweepDelay;
    pulse(hero.x,hero.z,far*1.04,F.sweep,'teal',.62,delay,true);
    pulse(hero.x,hero.z,far*.98,F.sweep,'sage',.4,delay+.07,true);
  }

  // ------------------------------------------------------------ PTO hop
  // Real seconds, so the hop always fits the slow-mo window. heroes.js raises the right arm and lifts the root.
  let hop=Infinity;
  function celebrate(dt){
    if(hop===Infinity||prefs.motion){rig.fist.jump=rig.fist.pump=0;return;}
    hop+=dt;
    const u=hop/F.hop;
    if(u>=1&&pound&&auraHero)pulse(auraHero.x,auraHero.z,2,.22,'navy',.8);
    if(u>=1){hop=Infinity;rig.fist.jump=rig.fist.pump=0;return;}
    const ease=x=>x*x*(3-2*x);
    const phase=pound?(u<.7?.5*u/.7:.5+.5*(u-.7)/.3):u;
    rig.fist.jump=F.hopHeight*(pound?1.55:1)*4*phase*(1-phase);
    // Up fast, two small punches at the top, down just before landing.
    rig.fist.pump=ease(Math.min(1,u/.2))*(1-ease(Math.max(0,(u-.82)/.18)))*(.92+.08*Math.sin(u*Math.PI*4));
  }

  // ------------------------------------------------------------ energy drink glow
  // Artie's toon body gets a faint blue light and his ink outline turns blue.
  const bodies=[],inks=[];
  function collect(){
    bodies.length=inks.length=0;
    rig.root.traverse(m=>{
      if(!m.material)return;
      if(m.material.isMeshToonMaterial||m.material.isMeshStandardMaterial||m.material.isMeshPhongMaterial)bodies.push(m.material);
      else if(m.material.isMeshBasicMaterial&&m.material.side===T.BackSide)inks.push({m:m.material,c:m.material.color.clone()});
    });
  }
  collect();
  // Dec 16: a new hero model from the title lineup. Leave the old one unlit, light the new one.
  rig.onSwap?.(()=>{
    for(const m of bodies)m.emissive.setScalar(0);
    for(const o of inks)o.m.color.copy(o.c);
    collect();
  });
  const glowBlue=room.col(P.water),outlineBlue=new T.Color(P.water); // the ink outline has no colour encoding
  let glow=0,clock=0,wasDrinking=false;
  const trail=[];let sampleAt=0;
  function drink(hero,dt){
    const on=hero.drink>0;
    if(on&&!wasDrinking)pulse(hero.x,hero.z,1.5,.45,'blue',.6);
    wasDrinking=on;
    // The last seconds blink so the player can see it running out.
    const want=!on?0:hero.drink<F.warn&&clock*F.blinkHz%1<.35?.35:1;
    glow+=(want-glow)*Math.min(1,dt*14);
    const g=glow*(.88+.12*Math.sin(clock*7));
    for(const m of bodies)m.emissive.copy(glowBlue).multiplyScalar(F.glow*g);
    for(const o of inks)o.m.color.copy(o.c).lerp(outlineBlue,g);
    // Sample where his feet were. Old samples fade even after he stops.
    if(on&&hero.walking&&clock>=sampleAt){
      trail.push({x:hero.x,z:hero.z,t:clock});sampleAt=clock+1/30;
    }
    while(trail.length&&clock-trail[0].t>F.trail)trail.shift();
  }

  // ------------------------------------------------------------ per frame
  // Reuse the floor batch. Depth testing keeps actors and loot in front.
  let auraOn=false,auraHero=null,lastHP,fullSince=0,hitUntil=0;
  function setAura(on){
    if(on&&!auraOn){lastHP=undefined;fullSince=clock;hitUntil=0;}
    auraOn=on&&marker;
  }
  function drawMarker(h){
    const f=health.value=T.MathUtils.clamp(h.hp/(h.maxHp||OFFICE.player.hp),0,1);
    if(h.hp<lastHP&&!prefs.motion)hitUntil=clock+.14;
    lastHP=h.hp;
    if(f<1)fullSince=clock;
    // The single HUD locator stays visible even through foreground geometry.
    if(f<1||clock-fullSince<FULL_HP_SECONDS){
      // Camera-right is (+x,+z). Move the bar toward the camera on the floor.
      const offset=.77*Math.SQRT1_2;
      add(h.x-offset,h.z+offset,-Math.PI/4,.86,.17,3,clock<hitUntil?paper:f<.35?danger:healthy,1);
    }
  }
  function tick(dt,hero){
    auraHero=hero;
    clock+=dt;timeU.value=clock;
    celebrate(dt);
    if(slowAt<Infinity)slowAt+=dt;
    edge.style.opacity=slowAt<F.slowHold+F.slowEase?((1-scale())/(1-F.slow)*.55).toFixed(3):'0';
    if(waves.t!==undefined){
      waves.t+=dt;
      for(const w of waves){
        if(w.done||waves.t<w.at)continue;
        w.done=true;
        for(const b of w.list)waves.hit(b);
      }
      if(waves.every(w=>w.done))waves={};
    }
    for(let i=pulses.length-1;i>=0;i--){
      const p=pulses[i];p.t+=dt;
      if(p.t>=p.seconds)pulses.splice(i,1);
    }
    drink(hero,dt);
  }
  function add(x,z,angle,sx,sz,kind,c,strength){
    const i=mesh.count;
    if(i>=cap||strength<=.004)return;
    pose.position.set(x,.03+i*.0004,z);pose.rotation.set(0,angle,0);pose.scale.set(sx,1,sz);pose.updateMatrix();
    mesh.setMatrixAt(i,pose.matrix);tintA.setXYZW(i,c.r,c.g,c.b,strength);kindA.setX(i,kind);mesh.count++;
  }
  function draw(){
    mesh.count=0;
    if(auraOn&&auraHero)drawMarker(auraHero);
    for(const p of pulses){
      if(p.t<0)continue;
      const u=p.t/p.seconds,r=p.radius*(p.linear?u:1-(1-u)**3);
      add(p.x,p.z,0,r*2,r*2,0,p.color,p.strength*(room.crossfire?.27:.53)*(p.linear?1-u*u:(1-u)**1.5));
    }
    for(let i=1;i<trail.length;i++){
      const a=trail[i-1],b=trail[i],dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz);
      if(len<1e-4)continue;
      const fade=1-(clock-b.t)/F.trail;
      add((a.x+b.x)/2,(a.z+b.z)/2,Math.atan2(dx,dz),F.trailWidth*(.35+.65*fade),len+.02,1,colors.blue,.8*fade*glow);
    }
    mesh.visible=mesh.count>0;
    if(mesh.visible){
      mesh.instanceMatrix.needsUpdate=true;tintA.needsUpdate=true;kindA.needsUpdate=true;
    }
  }
  // Small rings for the quieter items.
  function taken(kind,hero){
    if(kind==='pack')pulse(hero.x,hero.z,F.packRing,.5,'slate',.5);
    else if(kind==='pizza'||kind==='salad'||kind==='cake')pulse(hero.x,hero.z,1.2,.4,'sage',.6);
  }
  function reset(){
    pulses.length=trail.length=0;waves={};slowAt=Infinity;hop=Infinity;rig.fist.jump=rig.fist.pump=0;glow=0;wasDrinking=false;edge.style.opacity='0';
    for(const m of bodies)m.emissive.setScalar(0);
    for(const o of inks)o.m.color.copy(o.c);
  }
  return {scale,sweep,tick,draw,taken,reset,pulse,setAura};
};
