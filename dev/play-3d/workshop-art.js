// One shared enamel atlas and one instance batch per rigid assembly.
// Mechanical pivots are authored in the same GLBs as the review models.
function createWorkshopArt(room,loader){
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
  function update(start){
    for(const list of batches.values())for(const {mesh:m} of list){
      if(start)m.count=0;
      else{
        m.visible=m.count>0;
        if(m.visible)m.instanceMatrix.needsUpdate=m.instanceColor.needsUpdate=true;
      }
    }
  }
  return {ready,put,begin:()=>update(true),end:()=>update(false)};
}
