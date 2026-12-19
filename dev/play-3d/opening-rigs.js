// Local supplements to the loaded GLBs. Never modify cached buffers or the run batches.
const T=THREE,{smoothstep:S}=T.MathUtils;

export function closeRig(model){
  const get=name=>model.getObjectByName(name);
  const mesh=get('Artie_RigidBody'),source=mesh.skeleton,geo=mesh.geometry;
  const bones=source.bones.slice(),inverse=source.boneInverses.slice(),added=[];
  const attr=geo.attributes,indices=attr.skinIndex.clone(),weights=attr.skinWeight.clone();
  const attrOriginal={indices:attr.skinIndex,weights:attr.skinWeight};
  geo.setAttribute('skinIndex',indices);geo.setAttribute('skinWeight',weights);
  function joint(name,parent,bind){
    const bone=new T.Bone();bone.name=name;
    const local=inverse[parent].clone().multiply(bind);
    local.decompose(bone.position,bone.quaternion,bone.scale);
    bones[parent].add(bone);added.push(bone);inverse.push(bind.clone().invert());
    return bones.push(bone)-1;
  }
  const index=name=>bones.indexOf(get('mixamorig'+name));
  const hair=joint('Forelock',index('Head'),new T.Matrix4().makeTranslation(0,1.69,.04));
  const tie=joint('Tie',index('Spine2'),new T.Matrix4().makeTranslation(0,1.31,.18));
  // v07 binds all four fingers to Middle. Offset three matching chains along
  // the knuckle line, retaining the authored curl, thumb and wrist weights.
  const hands=['Left','Right'].map(side=>{
    const name=side+'Hand',middle=index(name+'Middle1');
    const chains=['Pinky','Ring','Middle','Index'].map((digit,lane)=>{
      if(lane===2)return [middle,middle+1,middle+2];
      const chain=[];
      let parent=index(name);
      for(let k=0;k<3;k++){
        const bind=inverse[middle+k].clone().invert();bind.elements[14]+=(lane-2)*.038;
        parent=joint('mixamorig'+name+digit+(k+1),parent,bind);
        chain.push(parent);
      }
      return chain;
    });
    return {middle,chains};
  });
  const p=new T.Vector3();
  for(let i=0;i<attr.position.count;i++){
    p.fromBufferAttribute(attr.position,i);
    const {x,y,z}=p;
    const {middle,chains}=hands[x>0?0:1];
    const lane=T.MathUtils.clamp(Math.round(2+(z-.085+(y-.74)*.26)/.038),0,3);
    for(let k=4*i;k<4*i+4;k++){
      const j=indices.array[k]-middle;
      if(j>=0&&j<3)indices.array[k]=chains[lane][j];
    }
    const lock=S(y,1.69,1.8);
    const cloth=(1-S(Math.abs(x),.036,.061))*S(z,.162,.19)*S(y,.91,.97)*(1-S(y,1.18,1.3));
    if(lock||cloth){
      const w=lock||cloth;
      indices.setXYZW(i,lock?hair:tie,indices.getX(i),0,0);
      weights.setXYZW(i,w,1-w,0,0);
    }
  }
  mesh.skeleton=new T.Skeleton(bones,inverse);
  // ArtieLook's ink shell shares the skin.
  mesh.children.forEach(o=>{if(o.isSkinnedMesh)o.skeleton=mesh.skeleton;});
  const face=get('Artie_FaceSkin'),morph=face.geometry.morphAttributes.position;
  const cheek=morph[0].clone();cheek.name='cheekPuff';
  for(let i=0;i<cheek.count;i++){
    p.fromBufferAttribute(face.geometry.attributes.position,i);
    const r=Math.hypot((Math.abs(p.x)-.085)/.056,(p.y-1.51)/.049);
    const w=(1-S(r,0,1))*S(p.z,.05,.105);
    cheek.setXYZ(i,.008*w*Math.sign(p.x),.004*w,.012*w);
  }
  face.morphTargetDictionary.cheekPuff=morph.push(cheek)-1;
  face.morphTargetInfluences.push(0);
  // Speech poses share the authored deformation on lips, teeth cavity and skin.
  // Blend one vowel at a time to leave r128 morph slots free for expression.
  const speech=[],vowels={
    AA:[.85,0,0],EE:[.16,0,.62],IH:[.34,.08,.24],OH:[.58,.72,0],OO:[.18,1,0]
  };
  model.traverse(o=>{
    const keys=o.morphTargetDictionary;
    if(keys?.jawOpen===undefined||!o.isSkinnedMesh)return;
    const list=o.geometry.morphAttributes.position;
    for(const [name,[jaw,pucker,smile]] of Object.entries(vowels)){
      const delta=list[keys.jawOpen].clone();delta.name='say'+name;
      for(let i=0;i<delta.array.length;i++){
        const at=k=>list[keys[k]]?.array[i]||0;
        delta.array[i]=jaw*delta.array[i]+pucker*at('mouthPucker')+
          smile*(at('mouthSmileLeft')+at('mouthSmileRight'));
      }
      keys[delta.name]=list.push(delta)-1;
      o.morphTargetInfluences.push(0);
    }
    speech.push(o);
  });
  const eyes=[get('EyeAim_L'),get('EyeAim_R')];
  return {
    pose(t,glance,sigh){
      for(const eye of eyes)eye.rotateY(-.31*glance);
      const follow=Math.sin((t-2.25)*8)*Math.exp(-3*Math.abs(t-2.45));
      bones[hair].rotation.x=.054*follow;
      bones[tie].rotation.x=-.068*Math.abs(sigh)+.025*follow;
      bones[tie].rotation.z=.052*glance+.033*follow;
      for(const {chains} of hands)for(const chain of chains){
        for(const j of chain)if(added.includes(bones[j])){
          const b=bones[j];b.quaternion.copy(b.userData.rest??=b.quaternion.clone());
          b.rotateX(.025*sigh);
        }
      }
    },
    dispose(){
      for(const o of speech)for(const name of Object.keys(vowels)){
        o.geometry.morphAttributes.position.pop();o.morphTargetInfluences.pop();
        delete o.morphTargetDictionary['say'+name];
      }
      mesh.skeleton.dispose();
      for(const o of [mesh,...mesh.children])if(o.isSkinnedMesh)o.skeleton=source;
      for(const b of added)b.parent.remove(b);
      geo.setAttribute('skinIndex',attrOriginal.indices);geo.setAttribute('skinWeight',attrOriginal.weights);
      morph.pop();face.morphTargetInfluences.pop();delete face.morphTargetDictionary.cheekPuff;
    }
  };
}

// Classify entire connected islands so a pupil, brow or shoe moves as one.
function puppetGeometry(original,id){
  const geo=new T.BufferGeometry();
  // The stitched minis each have a continuous surface. Preserve their limb
  // weights across every UV seam instead of classifying disconnected pieces.
  if (original.attributes._walk) {
    for (const k of ['position','normal','uv']) geo.setAttribute(k,original.attributes[k].clone());
    geo.setIndex(original.index.clone());
    const mask=original.attributes._walk;
    const skin=new T.Uint16BufferAttribute(new Uint16Array(mask.count*4),4);
    const weights=new T.Float32BufferAttribute(new Float32Array(mask.count*4),4);
    for(let i=0;i<mask.count;i++){
      // Screen paint moves with the case.
      skin.setXY(i,0,mask.getX(i)>4?0:mask.getX(i));
      weights.setXY(i,1-mask.getY(i),mask.getY(i));
    }
    geo.setAttribute('skinIndex',skin);geo.setAttribute('skinWeight',weights);
    const [hip,y,arm,h]=[[.059,.109,.13,.244],[.05,.082,.106,.217],[.067,.09,.15,.237]][id];
    return {geo,joints:[['Squash',0,0,0],['Leg',hip,y,-.016],['Leg',-hip,y,-.016],
      ['Arm',arm,h,-.024],['Arm',-arm,h,-.024]]};
  }
  for(const k of ['position','normal','color'])geo.setAttribute(k,original.attributes[k].clone());
  geo.setIndex(original.index.clone());
  const p=geo.attributes.position,idx=geo.index.array;
  const links=Array.from({length:p.count},(_,i)=>i);
  function root(i){while(i!==links[i])i=links[i];return i;}
  for(let i=0;i<idx.length;i+=3){
    const a=root(idx[i]);links[root(idx[i+1])]=a;links[root(idx[i+2])]=a;
  }
  const boxes=[],v=new T.Vector3(),size=new T.Vector3();
  for(let i=0;i<p.count;i++)(boxes[root(i)]??=new T.Box3()).expandByPoint(v.fromBufferAttribute(p,i));
  const joints=[['Squash',0,0,0]];
  for(const side of [-1,1]){
    joints.push(['Eye',side*[.045,.045,.054][id],[.34,.26,.157][id],[.01,.051,.09][id]]);
    if(!id)joints.push(['Brow',side*.048,.37,.01],['Arm',side*.116,.222,0],['Leg',side*.065,.085,0]);
  }
  if(!id)joints.push(['Mouth',0,.27,.008]);
  const parts=boxes.map(box=>{
    const {x,y,z}=box.getCenter(v);box.getSize(size);
    const a=Math.abs(x),side=x<0?1:2;
    if(id===1)return z>.049&&y>.228&&y<.31&&size.x<.08?side:0;
    if(id===2)return z>.084&&y>.135&&y<.19?side:0;
    const eye=x<0?1:5;
    if(a>.136&&y<.25)return eye+2;
    if(y<.071)return eye+3;
    if(z>.005&&y>.32&&y<.39&&a<.085)return eye+(y>.355?1:0);
    if(y>.25&&y<.29&&a<.01&&z>.005)return 9;
    return 0;
  });
  const skin=new T.Uint16BufferAttribute(new Uint16Array(p.count*4),4);
  const weights=new T.Float32BufferAttribute(new Float32Array(p.count*4),4);
  for(let i=0;i<p.count;i++){skin.setX(i,parts[root(i)]);weights.setX(i,1);}
  geo.setAttribute('skinIndex',skin);geo.setAttribute('skinWeight',weights);
  return {geo,joints};
}

export function villains(room,crowd,cast){
  const templates=crowd.mesh.children.map((m,id)=>puppetGeometry(m.geometry,id));
  const actors=cast.map(({id,size})=>{
    const {geo,joints}=templates[id];
    const map=crowd.mesh.children[id].material.map||null;
    const mat=new T.MeshToonMaterial({skinning:true,map,vertexColors:!map,gradientMap:room.toonSteps,side:T.DoubleSide});
    room.patchCleanFinish(mat,{rim:true,key:'opening-cast'});
    const mesh=new T.SkinnedMesh(geo,mat);
    const bones=joints.map(([name,x,y,z])=>{
      const b=new T.Bone();b.name=name+(x<0?'R':x>0?'L':'');b.position.set(x,y,z);return b;
    });
    mesh.add(bones[0]);bones.slice(1).forEach(b=>bones[0].add(b));
    mesh.bind(new T.Skeleton(bones));mesh.castShadow=true;mesh.frustumCulled=false;
    const scale=OFFICE.body.bill*size/(id===1?.412:.45);
    mesh.scale.setScalar(scale);
    room.scene.add(mesh);
    return {mesh,bones};
  });
  return {
    show(on){for(const a of actors)a.mesh.visible=on;},
    pose(b,i,rock){
      const {mesh,bones}=actors[i];
      mesh.position.set(b.px,.031*Math.abs(rock),b.pz);mesh.rotation.set(0,b.face,b.roll,'YXZ');
      if(b.table){
        const bounce=Math.abs(rock),squash=b.id===2?.20*(1-bounce)**4:0;
        mesh.position.y=b.table+(b.id===2?.24:.055)*bounce;
        mesh.rotation.z+=b.id===2?.17*rock:.09*rock;
        mesh.rotation.x+=b.id===2?0:.13*Math.sin(b.phase*12.56);
        bones[0].scale.set(1+squash*.65,1-squash,1);
      }
      mesh.material.color.setScalar(b.stageTint);
      if(!b.table)bones[0].scale.set(1-.032*rock,1+.055*rock,1);
      for(const bone of bones){
        const side=Math.sign(bone.position.x);
        if(bone.name.startsWith('Eye'))bone.position.x=(b.id===2?.054:.045)*side-.005*Math.sign(b.x);
        if(bone.name.startsWith('Arm'))bone.rotation.z=side*(.35+.52*rock*side);
        if(bone.name.startsWith('Leg'))bone.rotation.x=.58*side*rock;
        if(bone.name.startsWith('Brow'))bone.rotation.z=side*.18*rock;
        if(bone.name==='Mouth')bone.scale.y=1+.28*rock;
      }
    },
    dispose(){
      for(const {mesh} of actors){room.scene.remove(mesh);mesh.skeleton.dispose();mesh.material.dispose();}
      templates.forEach(({geo})=>geo.dispose());
    }
  };
}
