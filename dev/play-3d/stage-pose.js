// Common bind-space controls for the two humanoid boss entrances.
function officeStagePose(){
  const T=THREE,tmp=new T.Quaternion(),direction=new T.Vector3();
  // Store each bind direction before the mixer plays. Poses are authored in the
  // actor's own axes, so swivelling the chair never changes finger placement.
  function prepare(r){
    r.mixer.stopAllAction();r.current=null;
    const root=r.root;root.position.set(0,0,0);root.rotation.set(0,0,0);root.updateMatrixWorld(true);
    if(!r.stageBones){
      const bones={};
      root.traverse(o=>{
        if(!o.isBone)return;
        const key=o.name.replace(/^mixamorig_?/,''),parent=o.parent.getWorldQuaternion(new T.Quaternion());
        bones[key]={o,base:o.quaternion.clone(),inv:parent.clone().invert(),parent,
          point:o.getWorldPosition(new T.Vector3())};
      });
      for(const [key,b] of Object.entries(bones)){
        const child=bones[key+'Index1']||Object.values(bones).find(c=>c.o.parent===b.o);
        if(child)b.dir=child.point.clone().sub(b.point).normalize();
      }
      r.stageBones=bones;
    }
    for(const m of r.meshes)m.material.emissive.setScalar(0);
    root.visible=true;
  }
  function restore(actor){
    if(!actor)return;
    actor.mixer.stopAllAction();actor.current=null;
    for(const b of Object.values(actor.stageBones))b.o.quaternion.copy(b.base);
    for(const m of actor.meshes)m.morphTargetInfluences?.fill(0);
    actor.root.visible=false;actor.root.position.y=0;
  }
  const euler=new T.Euler(),rot=new T.Quaternion();
  function bend(b,rx,ry,rz){
    rot.setFromEuler(euler.set(rx,ry,rz));
    b.o.quaternion.copy(b.inv).multiply(rot).multiply(b.parent).multiply(b.base);
  }
  function aim(b,parent,dx,dy,dz){
    direction.set(dx,dy,dz).normalize();
    tmp.setFromUnitVectors(b.dir,direction);
    b.o.quaternion.copy(b.inv);
    if(parent)b.o.quaternion.multiply(parent.inverse);
    b.o.quaternion.multiply(tmp).multiply(b.parent).multiply(b.base);
    (b.inverse ||= new T.Quaternion()).copy(tmp).invert();
  }
  return {prepare,restore,aim,bend,rot,euler};
}
// Unpitched prop sounds follow the game's audio and mute controls.
function stageNoise(effects,length,hz,gain){
    const ac=effects.ac;if(!ac||effects.muted||ac.state!=='running')return;
    const buf=ac.createBuffer(1,Math.ceil(ac.sampleRate*length),ac.sampleRate),a=buf.getChannelData(0);
    for(let i=0;i<a.length;i++)a[i]=(Math.random()*2-1)*(.64+.36*Math.sin(i/ac.sampleRate*167));
    const sound=ac.createBufferSource(),filter=ac.createBiquadFilter(),level=ac.createGain(),now=ac.currentTime;
    sound.buffer=buf;filter.type='bandpass';filter.frequency.value=hz;filter.frequency.exponentialRampToValueAtTime(hz*.42,now+length);
    level.gain.value=gain;level.gain.exponentialRampToValueAtTime(.001,now+length);
    sound.connect(filter);filter.connect(level);level.connect(effects.bus||ac.destination);sound.start();
  }
