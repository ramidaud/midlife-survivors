// One shared enamel atlas and one instance batch per rigid assembly.
// Mechanical pivots are authored in the same GLBs as the review models.
function createWorkshopArt(room,loader,getQuality,prefs){
  const T=THREE,PI=Math.PI,pose=new T.Object3D(),pivot=new T.Object3D();
  const mat=new T.Matrix4(),tint=new T.Color(),batches=new Map();
  const ready=loader.loadAsync('models/department/hardware.glb?v=481').then(g=>{
    for(const asset of g.scene.children){
      const list=[];
      for(const part of asset.children){
        if(!part.isMesh)continue;
        const paint=new T.MeshToonMaterial({map:part.material.map,gradientMap:room.toonSteps});
        room.patchCleanFinish(paint,{key:'workshop-enamel',rim:true});
        const capacity=asset.name==='drop'?144:48;
        const m=new T.InstancedMesh(part.geometry,paint,capacity);
        m.name='Workshop '+part.name;m.receiveShadow=true;m.frustumCulled=false;
        m.instanceMatrix.setUsage(T.DynamicDrawUsage);
        m.instanceColor=new T.InstancedBufferAttribute(new Float32Array(capacity*3),3).setUsage(T.DynamicDrawUsage);
        m.count=0;m.visible=false;room.scene.add(m);
        list.push({mesh:m,at:part.position,id:part.name.split('_')[1]});
      }
      if(list.length)batches.set(asset.name,list);
    }
  }).catch(e=>console.warn('Office hardware unavailable',e));
  function put(name,x,y,z,k,rx=-.72,ry=-PI/4,rz=0,motion=0,color=0xffffff){
    const list=batches.get(name);
    if(!list||list[0].mesh.count>=list[0].mesh.instanceMatrix.count)return false;
    pose.position.set(x,y,z);pose.rotation.set(rx,ry,rz,'YXZ');pose.scale.setScalar(k);
    pose.updateMatrix();tint.setHex(color).convertSRGBToLinear();
    for(const {mesh:m,at,id} of list){
      pivot.position.copy(at);pivot.rotation.set(0,0,0);
      if(id==='Treadle')pivot.rotation.x=.22*motion;
      if(id==='Roller')pivot.rotation.x=motion*2;
      if(id==='Feed')pivot.position.y-=.17*Math.abs(Math.sin(motion));
      if(id==='Rotor'||id==='Wheel'||id==='Spark')pivot.rotation.z=motion;
      pivot.updateMatrix();mat.multiplyMatrices(pose.matrix,pivot.matrix);
      m.setColorAt(m.count,tint);m.setMatrixAt(m.count++,mat);
    }
    return true;
  }
  // Keep the original workshop pieces as loading fallbacks. Only fetch a
  // miniature on first use, and retire its old buffers after a quality change.
  const loaded=new Map(),arm=new T.Object3D(),offset=new T.Matrix4();
  function discard(group){
    const maps=new Set();
    for(const {mesh} of group){
      room.scene.remove(mesh);
      mesh.geometry.dispose();mesh.dispose?.();
      if(mesh.material.map)maps.add(mesh.material.map);
      mesh.material.dispose();
    }
    for(const map of maps)map.dispose();
  }
  function request(name,tier){
    const entry={tier};
    loaded.set(name,entry);
    loader.loadAsync('models/workshop/'+name+'-'+tier+'.glb?v=482').then(g=>{
      const group=[];
      g.scene.traverse(o=>{
        if(!o.isMesh)return;
        const mat=new T.MeshToonMaterial({map:o.material.map,color:o.material.color,
          gradientMap:room.toonSteps,side:T.DoubleSide});
        if(o.name==='Jug'){
          mat.transparent=true;mat.opacity=.82;mat.side=T.FrontSide;
          mat.emissive.setHex(0x092b31);
        }
        room.patchCleanFinish(mat,{key:'miniature-enamel',rim:true});
        const mesh=new T.InstancedMesh(o.geometry,mat,18);
        mesh.name='Miniature '+name+' '+o.name;
        mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
        mesh.instanceColor=new T.InstancedBufferAttribute(new Float32Array(54),3).setUsage(T.DynamicDrawUsage);
        mesh.receiveShadow=true;mesh.frustumCulled=false;mesh.count=0;mesh.visible=false;
        group.push({mesh,id:o.name});
      });
      if(loaded.get(name)!==entry){discard(group);return;}
      for(const part of group)room.scene.add(part.mesh);
      if(group.length)batches.set('mini/'+name,group);
    }).catch(e=>console.warn('Using workshop fallback for '+name,e));
  }
  function warm(name){
    if(!loaded.has(name))request(name,getQuality());
  }
  function prop(name,x,y,z,size,angle,drive=0,color=0xffffff){
    const tier=getQuality();
    if(!loaded.has(name))request(name,tier);
    const list=batches.get('mini/'+name);
    if(!list||list[0].mesh.count>=18)return false;
    const motion=prefs.motion?0:drive;
    pose.position.set(x,y,z);pose.scale.setScalar(size);
    pose.rotation.set(0,angle,0,'YXZ');
    if(name==='toner'){
      pose.rotation.z=motion*PI*2;
      pose.rotation.y+=motion*PI;
    }
    pose.updateMatrix();
    if(name==='toner')pose.matrix.multiply(offset.makeTranslation(0,-.33,0));
    for(const {mesh:m,id} of list){
      arm.position.set(0,0,0);arm.rotation.set(0,0,0);arm.scale.setScalar(1);
      let cy=0,cz=0;
      if(id==='Rotor'){cy=.598;arm.rotation.z=-motion;}
      if(id==='Wheel'){cy=.497;arm.rotation.z=motion;}
      if(id==='Treadle'){cy=.307;cz=-.248;arm.rotation.x=.112*motion;}
      if(id==='Feed'){cy=.79;arm.scale.y=1-.94*Math.abs(Math.sin(motion));}
      if(id==='Strips'){cy=.522;arm.scale.y=1+.17*Math.sin(motion);arm.rotation.x=-.12*Math.abs(Math.sin(motion));}
      if(id==='Jug'&&motion){cy=.63;arm.scale.y=1+.024*Math.sin(motion*7);}
      arm.position.set(0,cy,cz);arm.updateMatrix();
      mat.multiplyMatrices(pose.matrix,arm.matrix).multiply(offset.makeTranslation(0,-cy,-cz));
      tint.setHex(color).convertSRGBToLinear();
      m.setColorAt(m.count,tint);m.setMatrixAt(m.count++,mat);
    }
    return true;
  }
  function update(start){
    if(start)for(const [name,entry] of loaded){
      if(entry.tier===getQuality())continue;
      const key='mini/'+name;
      if(batches.has(key))discard(batches.get(key));
      batches.delete(key);loaded.delete(name);
    }
    for(const list of batches.values())for(const {mesh:m} of list){
      if(start)m.count=0;
      else{
        m.visible=m.count>0;
        if(m.visible)m.instanceMatrix.needsUpdate=m.instanceColor.needsUpdate=true;
      }
    }
  }
  return {ready,put,prop,warm,begin:()=>update(true),end:()=>update(false)};
}
