// Last Meeting. The Workshop exports rigid pieces in their resting poses,
// with a local pivot per node. Bind each vertex to exactly one bone so a
// whole material family (including repeated chairs) costs one colour draw.
function meetingBatch(T,room,scene,id,copies,quality){
  const pieces=scene.children;
  let count=0,indices=0;
  for(const p of pieces){
    count+=p.geometry.attributes.position.count;
    indices+=p.geometry.index.count;
  }
  const geo=new T.BufferGeometry();
  for(const [name,size] of [['position',3],['normal',3],['uv',2],['skinWeight',4],['skinIndex',4]]){
    const Store=name==='skinIndex'?Uint16Array:Float32Array;
    geo.setAttribute(name,new T.BufferAttribute(new Store(count*copies*size),size));
  }
  const Index=count*copies>65535?Uint32Array:Uint16Array;
  const idx=new Index(indices*copies),bones=[],slots=[];
  let vertex=0,offset=0;
  for(let i=0;i<copies;i++){
    const slot=[];
    for(const p of pieces){
      const src=p.geometry,n=src.attributes.position.count;
      for(const k of ['position','normal','uv']){
        const a=src.attributes[k];
        geo.attributes[k].array.set(a.array,vertex*a.itemSize);
      }
      for(let j=0;j<n;j++){
        geo.attributes.skinIndex.setX(vertex+j,bones.length);
        geo.attributes.skinWeight.setX(vertex+j,1);
      }
      for(const j of src.index.array)idx[offset++]=j+vertex;
      vertex+=n;
      const bone=new T.Bone();
      bone.name=p.name;bones.push(bone);
      src.computeBoundingBox();
      const extent=src.boundingBox.getSize(new T.Vector3()).multiplyScalar(.5);
      slot.push({name:p.name,home:p.position.clone(),bone,extent});
    }
    slots.push(slot);
  }
  geo.setIndex(new T.BufferAttribute(idx,1));
  const map=pieces[0].material.map;
  map.encoding=T.sRGBEncoding;map.anisotropy=4;
  const mat=new T.MeshToonMaterial({map,skinning:true,side:T.DoubleSide,gradientMap:room.toonSteps});
  room.patchCleanFinish(mat,{key:'fracture',rim:true});
  const mesh=new T.SkinnedMesh(geo,mat);
  mesh.name='Fracture '+id;mesh.add(...bones);
  mesh.bind(new T.Skeleton(bones));
  mesh.castShadow=quality==='high';mesh.receiveShadow=true;mesh.frustumCulled=false;
  function reset(){
    mesh.visible=false;
    geo.setDrawRange(0,0);
  }
  reset();
  return {mesh,reset,take(){
    const slot=slots[geo.drawRange.count/indices];
    if(!slot)return null;
    geo.drawRange.count+=indices;mesh.visible=true;return slot;
  }};
}

function createMeetingFragments({room,group,loader,effects,prefs,getQuality,trace,clearRay,field=false}){
  const T=THREE,S=Math.SQRT1_2,cache={},bodies=[],dummy=new T.Object3D(),screen=new T.Vector3();
  const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v));
  const jitter=i=>{const x=Math.sin(i*16.53+sequence*21.83)*8737.1;return x-Math.floor(x);};
  const ids={chair:'chair',cream:'mug-cream',teal:'mug',desk:'desk',monitor:'monitor'};
  let pool=null,sequence=0,table=null,brokeAt=-1,arcAt=-1,style=0;
  // Keep the light count stable. Toggling scene lights at the moment of a
  // hit makes Three recompile every lit material during the busiest frame.
  const light=room.impactLight??=new T.PointLight(0xffdf9d,0,3.8,2);
  if(!light.parent){light.name='Impact light';room.scene.add(light);}
  let reaction=null;
  const sources=room.fragmentSources??={};
  function warm(){
    if(prefs.motion||!loader||!room.looseKit)return;
    const q=getQuality();
    if(cache[q])return;
    const bank=cache[q]={};
    for(const [id,key] of Object.entries(ids)){
      const path='models/wreck-'+key+'-'+q+'.glb';
      const source=sources[path]??=loader.loadAsync(path);
      source.then(({scene})=>{
        const copies=field?1:id==='chair'?(q==='high'?4:3):id==='teal'||id==='cream'?2:1;
        const batch=meetingBatch(T,room,scene,id,copies,q);
        bank[id]=batch;group.add(batch.mesh);
      }).catch(e=>console.warn('Using intact '+key+' for this session',e));
    }
  }
  function clear(){
    if(pool)for(const batch of Object.values(pool))batch.reset();
    if(table)group.remove(table.model);
    bodies.length=0;table=pool=reaction=null;brokeAt=arcAt=-1;
    if(!field)light.intensity=0;
  }
  // Boss finales stage a separate workstation. Evolved weapons use the map.
  function atDesk(x,z){
    if(!table)return false;
    const dx=x-table.x,dz=z-table.z;
    return Math.abs((dx+dz)*S)<1.24*table.s&&Math.abs((dz-dx)*S-.19*table.s)<.9*table.s;
  }
  function stage(b,n,clock,hero){
    sequence=n;pool=cache[getQuality()];
    if(!pool?.desk||!pool.monitor||!room.looseKit.desk)return;
    const narrow=room.camera.right<3;
    const sign=n%2?1:-1;
    for(const s of narrow?[.91,.76]:[1.08,.89]){
      for(const [u,v] of [[-1.64,-1.67],[1.64,-1.67],[0,-2.12],[-2.18,-.56],[2.18,-.56],[-1.65,.8],[1.65,.8]]){
        const side=u*sign*(narrow?.69:1)*s,depth=v*s;
        const x=b.x+S*(side-depth),z=b.z+S*(side+depth);
        if(!clearRay(b.x,b.z,x,z,.07)||Math.hypot(x-hero.x,z-hero.z)<1.52*s)continue;
        let free=true;
        for(const a of [-.73,0,.73])for(const d of [-.22,.25,.66]){
          if(!room.free(x+S*(a-d)*s,z+S*(a+d)*s,.22*s))free=false;
        }
        if(!free)continue;
        const model=room.looseKit.desk;
        model.rotation.y=-Math.PI/4;
        model.scale.setScalar(s);model.position.set(x,0,z);
        model.visible=true;group.add(model);
        table={x,z,s,model,start:clock,direction:side<0?-1:1};
        return;
      }
    }
  }
  function hit(clock,id){
    style=id;brokeAt=clock;
    if(!table)return;
    const {x,z}=table;
    light.position.set(x,1.5,z);
    light.color.setHex(0xffdb9f);
  }
  function sound(kind,seed,x,z){
    const pan=clamp(screen.set(x,.5,z).project(room.camera).x,-.8,.8);
    effects.combat?.wreck(kind,seed,pan,field?.82:1);
  }
  function scatter(kind,x,y,z,yaw,size,vx,vz,vy){
    const slot=pool?.[kind]?.take();
    if(!slot)return false;
    const sn=Math.sin(yaw),cs=Math.cos(yaw);
    const desk=kind==='desk',crt=kind==='monitor',chair=kind==='chair';
    for(const p of slot){
      const {name,home,extent,bone}=p;
      const seed=jitter(bodies.length+17),q=jitter(bodies.length+54);
      const pinned=(!field&&(name==='pedestal'||name==='left-slab'))||name==='spill';
      const heavy=name==='right-slab'||name==='face'||name==='tilted-seat'||name==='vent-shell';
      const wheel=name.includes('wheel')||name.includes('caster')||name==='broken-star';
      const dx=home.x*cs+home.z*sn,dz=home.z*cs-home.x*sn;
      const a=Math.atan2(dz,dx)+(seed-.5)*.94;
      const speed=(name==='mug'?.35:heavy?.76:wheel?2.1:desk?1.68:crt?1.28:1.15)*(.58+.72*q);
      const h=(field&&name==='left-slab'?extent.y:home.y)*size+.018;
      const spread=pinned?1:desk?.76:crt?.31:.22;
      const xx=x+dx*size*spread,zz=z+dz*size*spread;
      const o={p,seed,pinned,heavy,wheel,h,size,age:0,ground:pinned,bounce:0,
        x:xx,z:zz,y:pinned?h:Math.max(h,y+(desk?home.y*.28:0)),
        vx:vx+Math.cos(a)*speed,vz:vz+Math.sin(a)*speed,
        vy:vy+(heavy?.75:1.75)+1.54*seed,
        yaw,spin:(seed-.5)*(heavy?4:13),turn:(q>.5?1:-1)*(heavy?1.33:4.3+q*4),
        pitch:0,roll:0,r:clamp(Math.min(extent.x,extent.z)*size,.032,.24)};
      if(!room.free(xx,zz,o.r)&&!pinned){o.x=x;o.z=z;}
      if(name==='face'){
        // Kick the screen clear of the collapsing top and let the broken
        // glass face the camera. The vent shell tumbles independently.
        o.vx-=.82;o.vz+=.82;o.spin*=.38;
      }
      if(name==='logic-board'){o.vx-=.94;o.vz+=.94;}
      if(name==='right-slab'){o.vy=2.85;o.spin*=.36;}
      if(name==='spill'){o.size*=1.35;o.y=.027;}
      if(reaction&&!pinned)reaction.launch(o,seed,q,dx,dz);
      bone.position.set(o.x,o.y,o.z);bone.rotation.set(0,yaw,0);bone.scale.setScalar(o.size);
      bodies.push(o);
    }
    return true;
  }
  function breakLoose(o,clock){
    const chair=o.id==='chair';
    const yaw=chair?-.68+(o.seed-.5)*1.57:o.yaw;
    if(!scatter(o.id,o.x,o.y,o.z,yaw,o.size,chair?o.vx*.57:o.vx*.19,chair?o.vz*.57:o.vz*.19,
      chair?o.vy*.29:-.39))return false;
    trace.burst(o.x,o.y,o.z,o.vx,o.vz,clock,chair?6:5);
    sound(chair?'snap':'ceramic',o.seed,o.x,o.z);
    if(o.cup)room.reactions?.spill(o.x,.1,o.z,o.vx*.3,o.vz*.3,true,false);
    return true;
  }
  function advance(o,dt,clock){
    if(o.pinned||o.age>3.45)return;
    if(o.wait>0){o.wait-=dt;return;}
    o.age+=dt;
    if(reaction&&!o.ground)reaction.flight(o,dt);
    const {bone,name,extent}=o.p;
    const drag=Math.exp(-dt*(o.ground?(o.slick?1.85:o.wheel?2.8:6.4):.7));
    o.vx*=drag;o.vz*=drag;
    const x=o.x+o.vx*dt,z=o.z+o.vz*dt;
    if(room.free(x,o.z,o.r))o.x=x;else o.vx*=-.45;
    if(room.free(o.x,z,o.r))o.z=z;else o.vz*=-.45;
    o.yaw+=dt*o.spin;
    if(o.ground){
      o.spin*=drag;
      o.pitch*=Math.exp(-16*dt);o.roll*=Math.exp(-16*dt);
    }else{
      o.vy-=dt*(o.gravity??16.3);o.y+=o.vy*dt;
      o.pitch+=dt*o.turn;o.roll+=dt*o.turn*(o.seed-.5);
    }
    // Project the rotating box onto the floor normal. At rest the exact
    // Workshop pivot height wins, so thin shards lie flush with the floor.
    const cp=Math.abs(Math.cos(o.pitch));
    const support=o.size*(Math.abs(Math.sin(o.pitch))*extent.z+
      cp*(Math.abs(Math.sin(o.roll))*extent.x+Math.abs(Math.cos(o.roll))*extent.y));
    const floor=o.h+Math.max(0,support-extent.y*o.size);
    if(o.ground)o.y=floor;
    else if(o.y<=floor&&o.vy<0){
      o.y=floor;
      if(o.bounce===0){
        let cue;
        if(name==='tilted-seat'||name==='broken-star')cue='wheel';
        if(name==='right-slab'||name==='pulled-drawer')cue='drawer';
        if(name==='face'||name==='vent-shell')cue='glass';
        if(name==='rim')cue='tinkle';
        if(cue&&(!field||reaction.cues.includes(cue))){
          sound(cue,o.seed,o.x,o.z);
          trace.burst(o.x,.06,o.z,o.vx,o.vz,clock,cue==='glass'?4:cue==='drawer'?3:cue==='wheel'?1:5);
        }
      }
      o.bounce++;
      if(o.bounce>=(o.wheel?3:2)||Math.abs(o.vy)<1.2){
        o.ground=true;
        o.pitch-=Math.round(o.pitch/(2*Math.PI))*2*Math.PI;
        o.roll-=Math.round(o.roll/(2*Math.PI))*2*Math.PI;
      }else{
        o.vy*=-(o.elasticity??(o.wheel?.45:o.heavy?.22:.34));o.turn*=-.42;
        o.vx*=.72;o.vz*=.72;o.spin*=-.56;
      }
    }
    bone.position.set(o.x,o.y,o.z);bone.rotation.set(o.pitch,o.yaw,o.roll,'YXZ');
  }
  function tick(dt,clock,t,shade){
    if(table){
      const {x,z,s,model,direction}=table;
      if(t<0){
        const f=clamp((clock-table.start)/.54,0,1);
        const lift=(1-f)**3;
        model.position.set(x,1.48*lift+.065*Math.sin(Math.PI*f*3)*(1-f),z);
        model.rotation.z=lift*direction*.24;
        model.scale.setScalar(s*(1-lift));
      }else if(brokeAt>=0){
        const age=clock-brokeAt;
        light.intensity=3.1*Math.exp(-Math.abs(age-.194)*14);
        if(age>=.194&&model.visible){
          model.visible=false;
          scatter('desk',x,.6*s,z,-Math.PI/4,s,0,0,.5);
          trace.burst(x,.78,z,0,0,clock,3);
          sound('timber',.32+style*.07,x,z);
        }
        if(age>=.35&&arcAt<0){
          arcAt=clock;
          const dx=-direction*S;
          scatter('monitor',x,1.2*s,z,-.39,s*1.24,dx*1.48-.65,dx*1.48+.65,1.53);
          light.position.set(x,1.43,z);light.color.setHex(0x87e4ff);
          trace.burst(x,1.38,z,0,0,clock,4);
          sound('short',.38+style*.05,x,z);
        }
        if(arcAt>=0)light.intensity=3.8*Math.exp(-(clock-arcAt)*12);
      }
    }
    const steps=Math.max(1,Math.ceil(dt*90));
    if(t>6.41){
      for(const batch of Object.values(pool||{}))batch.mesh.visible=false;
      return;
    }
    for(const o of bodies){
      const {bone,extent,name}=o.p;
      for(let j=0;j<steps;j++)advance(o,dt/steps,clock);
      const scale=o.size*(1-clamp((t-(field?2.05:5.65))/.76,0,1));
      bone.scale.setScalar(Math.max(.0001,scale));
      if(name==='spill'||scale<=0||Math.max(extent.x,extent.z)*scale<.08)continue;
      const w=Math.max(extent.x,extent.z)*scale*3.14;
      dummy.position.set(o.x,.024,o.z);
      dummy.rotation.set(-Math.PI/2,0,0);dummy.scale.set(w,w*.79,1);dummy.updateMatrix();
      shade.setMatrixAt(shade.count++,dummy.matrix);
    }
  }
  function fracture(prop,move,n){
    sequence=n;reaction=move;pool=cache[getQuality()];
    const {x,z,ry,kind}=prop;
    if(kind==='desk'){
      scatter('desk',x,.64,z,0,1.12,0,0,0);
      scatter('monitor',x-.1,1.2,z,0,1.13,0,0,0);
      const mug=n%2?'cream':'teal';
      scatter(mug,x+.65,.97,z+.05,.31,1.64,0,0,0);
      room.reactions?.spill(x+.65,.97,z+.05,move.dx,move.dz,false);
    }
    if((kind==='desk'&&!move.rolling)||kind==='chair'){
      scatter('chair',x,.48,z+(kind==='desk'?.54:0),kind==='desk'?Math.PI:ry,1.08,0,0,0);
    }
  }
  return {warm,stage,atDesk,hit,breakLoose,tick,clear,fracture};
}
