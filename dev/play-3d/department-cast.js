// One rigid skin per animated miniature, with a pivot per moving part.
// The combat slot, pathfinding, telegraphs and rewards stay in living.js.
function createDepartmentCast(room,loader,hero,prefs,quality){
  const T=THREE,{sin,cos,PI}=Math,clamp=x=>Math.max(0,Math.min(1,x));
  const names=['firewall','mediator','controller','chair'];
  const group=new T.Group();group.name='Department cast';room.scene.add(group);
  const shadow=officeContactShadows(T,group),contact=new T.Object3D();
  const material=new T.MeshToonMaterial({vertexColors:true,skinning:true,gradientMap:room.toonSteps});
  room.patchCleanFinish(material,{key:'department-cast',rim:true});
  function rig(scene){
    const xyz=[],norm=[],rgb=[],idx=[],weights=[],joint=[],bones=[],parts={};
    scene.updateMatrixWorld(true);
    const v=new T.Vector3();
    scene.traverse(m=>{
      if(!m.isMesh)return;
      const g=m.geometry,{position,normal,color}=g.attributes;
      const unit=color.normalized?1/(2**(8*color.array.BYTES_PER_ELEMENT)-1):1;
      const base=xyz.length/3,bone=new T.Bone(),slot=bones.length;
      bone.name=m.name;
      bone.position.setFromMatrixPosition(m.matrixWorld);
      bone.userData.rest=bone.position.clone();
      bones.push(bone);parts[m.name]=bone;
      for(let i=0;i<position.count;i++){
        v.fromBufferAttribute(position,i).applyMatrix4(m.matrixWorld);
        xyz.push(v.x,v.y,v.z);
        v.fromBufferAttribute(normal,i).transformDirection(m.matrixWorld);
        norm.push(v.x,v.y,v.z);
        const j=i*color.itemSize;
        rgb.push(color.array[j]*unit,color.array[j+1]*unit,color.array[j+2]*unit);
        joint.push(slot,0,0,0);weights.push(1,0,0,0);
      }
      for(let i=0;i<g.index.count;i++)idx.push(base+g.index.getX(i));
    });
    for(const id of ['Hull','Expression','Arm0','Arm2','Foot0','Foot2','Wing0','Wing2'])
      if(!parts[id])throw new Error('Missing department pivot '+id);
    const geo=new T.BufferGeometry();
    for(const [key,a] of [['position',xyz],['normal',norm],['color',rgb],['skinWeight',weights]])
      geo.setAttribute(key,new T.Float32BufferAttribute(a,key==='skinWeight'?4:3));
    geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(joint,4));
    geo.setIndex(idx);
    const mesh=new T.SkinnedMesh(geo,material);
    mesh.name='Department miniature';mesh.frustumCulled=false;
    mesh.receiveShadow=true;mesh.visible=false;
    for(const b of bones)mesh.add(b);
    mesh.bind(new T.Skeleton(bones));group.add(mesh);
    return {mesh,bones,parts};
  }
  const cache=new Map();
  // Release the old context's GPU handles while that context is lost.
  // Keep the CPU arrays so the restored renderer can immediately re-upload.
  function releaseBuffers(mesh){
    mesh.geometry.dispose();
    mesh.skeleton.boneTexture?.dispose();
    mesh.skeleton.boneTexture=null;
  }
  room.renderer?.domElement.addEventListener('webglcontextlost',()=>{
    for(const item of cache.values())if(item.model)releaseBuffers(item.model.mesh);
  });
  function prepare(index){
    const tier=quality(),id=names[index]+'-'+tier;
    if(cache.has(id))return cache.get(id).promise;
    // Keep at most the current actor and the next one during a transfer.
    for(const [key,item] of cache){
      if(cache.size<2)break;
      if(item===active)continue;
      cache.delete(key);
      if(item.model){
        const mesh=item.model.mesh;group.remove(mesh);
        releaseBuffers(mesh);
      }
    }
    const item={index,tier};
    cache.set(id,item);
    item.promise=loader.loadAsync('models/department/'+id+'.glb?v=479').then(g=>{
      if(cache.get(id)===item)item.model=rig(g.scene);
    }).catch(e=>console.warn('Department model unavailable',id,e));
    return item.promise;
  }
  let active=null,previous=null,step=0,lastX=0,lastZ=0,stride=0,priorTime=0;
  const sideNames=['0','2'],tilt=new T.Quaternion(),up=new T.Vector3(1,0,0);
  function draw(){
    const l=room.living,f=l.fight,d=room.finale?.blast||l.departure;
    if(active?.model)active.model.mesh.visible=false;
    shadow.visible=false;
    const i=f?.index??d?.index;
    if(i==null){
      if(l.transfer)prepare(l.transfer.next);
      else if(l.pending)prepare(OFFICE_HEADS.indexOf(l.pending));
      previous=null;
      return;
    }
    const b=f?.b,x=b?.px??d?.x,z=b?.pz??d?.z;
    if(!Number.isFinite(x+z))return;
    const tier=quality();
    prepare(i);
    const current=cache.get(names[i]+'-'+tier);
    if(current?.model)active=current;
    if(!active?.model||active.index!==i)return;
    const {mesh,bones,parts:p}=active.model;
    mesh.visible=true;mesh.castShadow=tier==='high'&&!room.particleTier;
    const age=l.clock-(f||d).at,calm=prefs.motion,t=calm?0:age;
    if(f&&previous!==f){previous=f;step=stride=0;lastX=x;lastZ=z;priorTime=l.clock;}
    const dt=l.clock-priorTime;
    if(f&&dt>0&&!calm){
      const distance=Math.min(.2,Math.hypot(x-lastX,z-lastZ));
      step+=distance*6;
      stride+=(clamp(distance/dt)-stride)*(1-Math.exp(-dt*15));
    }
    priorTime=l.clock;lastX=x;lastZ=z;
    const phase=f?.second?(calm?1:clamp((l.clock-f.changed)/.48)):0;
    let wind=0,impact=0;
    if(f&&!calm)for(const h of l.hazards){
      if(l.clock<h.start)continue;
      if(h.fired)impact=Math.max(impact,1-clamp((l.clock-h.at)/.22));
      else wind=Math.max(wind,clamp((l.clock-h.start)/(h.at-h.start)));
    }
    const s=calm?0:sin(step)*stride,idle=sin(t*[3.4,5.2,4.1,2.65][i]),turn=calm?0:sin(t*2.9)*.063;
    const fall=!f?clamp(age/1.24):0;
    const entry=calm||!f?1:clamp(age/.34);
    const hit=!calm&&b?.flash>0?.05:0;
    const size=[.92,.89,.88,1.02][i]*(1+.055*phase);
    mesh.position.set(x,0,z);
    mesh.rotation.y=-PI/4+turn+(f&&!calm?.22*Math.tanh((hero.x-x+hero.z-z)*.59):0);
    mesh.scale.setScalar(size);
    const bob=calm?0:.036*idle+.052*Math.abs(s)-.12*wind+.07*impact;
    // Tilt the faces up towards the overhead camera without tipping the feet.
    const pitch=-[.42,.36,.32,.32][i]-.18*wind+.21*impact-hit;
    const center=p.Hull.userData.rest;
    tilt.setFromAxisAngle(up,pitch);
    for(const bone of bones){
      bone.position.copy(bone.userData.rest);bone.rotation.set(0,0,0,'YXZ');bone.scale.setScalar(1);
      if(bone.name.startsWith('Foot'))continue;
      bone.position.sub(center).applyQuaternion(tilt).add(center);
      bone.position.y+=bob;bone.quaternion.copy(tilt);
    }
    const face=p.Expression;
    const blink=calm?1:1-.74*Math.max(0,1-Math.abs((t+i*.52)%3.4-3.18)/.106);
    face.scale.y=blink*(1-.19*wind+.14*impact);
    if(!calm)face.position.x+=.037*sin(t*2.4);
    for(let j=0;j<2;j++){
      const k=2*j-1,n=sideNames[j],arm=p['Arm'+n],foot=p['Foot'+n],fin=p['Wing'+n];
      if(i!==3){
        foot.position.y+=Math.max(0,k*s)*.14;
        foot.position.z+=k*.17*cos(step)*(calm?0:stride);
        foot.rotation.x=k*.19*s;
      }
      if(i===0){
        // Firewall braces, draws both plugs back, then punches out on discharge.
        arm.position.z+=.38*impact-.136*wind;
        arm.rotation.x+=-.35*wind+.41*impact+.14*s*k;
        fin.rotation.z=-k*phase*(.72+.12*idle);
        fin.position.y+=phase*.46;
        fin.position.x+=phase*.21*k;
      }else if(i===1){
        // The Mediator cups both horns before sending a meeting call.
        arm.position.y+=.115*k*idle+.41*wind;
        arm.rotation.y=k*(.31*phase-.66*wind+.41*impact);
        fin.rotation.z=k*(.17*idle+.33*phase);
        fin.position.x+=k*(.12*phase+.22*impact);
        fin.position.y+=phase*(.11+.066*idle);
      }else if(i===2){
        // Alternate rubber stamps. Fold the two receipt strips open at half HP.
        arm.position.y+=.15*(1+sin(t*6+k*PI/2))+.48*wind-.42*impact;
        arm.rotation.z=k*(.31*wind-.13*impact);
        fin.rotation.z=-k*(.12*idle+.73*phase);
        fin.scale.y+=phase*.72;
      }else{
        // Executive swivels above the caster assembly and flings its arms wide.
        foot.rotation.y=calm?0:step*.47;
        arm.position.x+=k*(.28*wind+.14*phase);
        arm.rotation.x-=.68*wind;
        fin.rotation.z=-k*(.49*phase+.18*wind);
        fin.position.x+=k*phase*.11;
      }
    }
    if(i===3)mesh.rotation.y+=.17*idle+wind*.52-impact*.34;
    if(!calm&&entry<1){
      const jump=sin(PI*entry);
      mesh.position.y+=jump*[.32,.46,.17,.09][i];
      mesh.rotation.y+=(1-entry)*[-.45,.64,-.27,1.22][i];
    }
    if(!f)breakApart(i,fall,bones,mesh,calm);
    const hot=f?.last&&!calm?.092*(1+sin(17*t)):0;
    material.emissive.setRGB(hot+hit*2,hit+wind*.034,hit+.035*phase);
    contact.position.set(x,.031,z);contact.rotation.x=-PI/2;
    contact.scale.set(2.9*(1-fall),1.73*(1-fall),1);contact.updateMatrix();
    shadow.setMatrixAt(0,contact.matrix);shadow.count=1;shadow.visible=fall<.92;
    shadow.instanceMatrix.needsUpdate=true;
    mesh.userData.state=!f?'break':f.last?'last':f.second?'second':'first';
    mesh.userData.department=names[i];
  }
  function breakApart(i,u,bones,mesh,calm){
    if(calm){mesh.visible=u<.1;return;}
    // The CRT implodes, the phone springs apart, the adding machine
    // stamps flat and the leather chair spins off its casters.
    const launch=clamp((u-.14)/.86),ease=1-(1-launch)**2;
    mesh.rotation.y+=i===3?ease*PI*2.8:i===1?-.39*ease:0;
    for(const b of bones){
      const wing=b.name.startsWith('Wing'),foot=b.name.startsWith('Foot');
      const core=b.name==='Hull'||b.name==='Expression';
      const k=Math.sign(b.userData.rest.x),sign=k||1;
      if(b.name==='Expression'){
        b.scale.setScalar(Math.max(.001,1-7*u));
        continue;
      }
      const v=clamp((launch-(wing&&i===2?.17:0))*(wing&&i===2?1.21:1));
      const dist=1-(1-v)**2;
      if(i===0){
        b.position.x*=1-.47*sin(PI*clamp(u/.24));
        b.position.x+=k*dist*(wing?1.53:.98);
      }else if(i===1){
        b.position.x+=k*dist*(wing?1.36:foot?.56:1.94);
        b.position.z+=(wing?-1:1)*dist*.64;
      }else if(i===2){
        if(!wing){b.position.y*=1-.64*clamp(u/.19);b.scale.y*=1-.64*clamp(u/.19);}
        b.position.x+=k*dist*(wing?.77:1.17);
      }else{
        b.position.x+=k*dist*(foot?1.84:1);
        b.position.z+=dist*(foot?.64:-.29);
      }
      const height=i===0?(wing?1.71:.83):i===1?(core?1.16:1.58):i===2?(wing?2.21:.43):foot?.65:1.53;
      b.position.y=Math.max(.09,b.position.y*(1-v)+4*height*v*(1-v)-.37*v*v);
      b.rotation.z+=sign*v*(core?1.26:wing?4.92:3.6);
      b.rotation.x+=v*(i===1?4.4:1.3);
      b.scale.multiplyScalar(Math.max(.001,1-clamp((v-.58)/.41)));
    }
  }
  return {prepare,draw,replaces(b){
    return b.lead==='department'&&!!active?.model?.mesh.visible;
  }};
}
