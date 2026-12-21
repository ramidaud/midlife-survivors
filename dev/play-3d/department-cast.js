// One weighted skin per animated miniature, with a pivot per moving part.
// The combat slot, pathfinding, telegraphs and rewards stay in living.js.
function createDepartmentCast(room,loader,hero,prefs,quality,minor=false){
  const T=THREE,{sin,cos,PI}=Math,clamp=x=>Math.max(0,Math.min(1,x));
  const names=['firewall','mediator','controller','chair','audit','collect'];
  const group=new T.Group();group.name=minor?'Incident cast':'Department cast';room.scene.add(group);
  const shadow=officeContactShadows(T,group),contact=new T.Object3D();
  function rig(scene){
    let mesh;
    scene.traverse(m=>{if(m.isSkinnedMesh)mesh=m;});
    const {bones}=mesh.skeleton,parts={};
    for(const b of bones){
      parts[b.name]=b;b.userData.rest=b.position.clone();
      mesh.add(b);
    }
    const map=mesh.material.map;
    mesh.material.dispose();
    mesh.material=new T.MeshToonMaterial({map,skinning:true,gradientMap:room.toonSteps,side:T.DoubleSide});
    room.patchCleanFinish(mesh.material,{key:'department-cast',rim:true});
    mesh.frustumCulled=false;mesh.receiveShadow=true;mesh.visible=false;
    group.add(mesh);mesh.updateMatrixWorld(true);
    mesh.bind(mesh.skeleton);
    return {mesh,bones,parts,body:mesh.geometry};
  }
  // Seam triangles would stretch across the room when the joints separate.
  // Split at the dominant joint only on defeat. Reuse the UV and vertex arrays.
  function fragments(body){
    const geo=new T.BufferGeometry(),a=body.attributes;
    for(const key of ['position','normal','uv'])geo.setAttribute(key,a[key]);
    const count=a.position.count,joints=new Uint8Array(4*count),weights=new Uint8Array(4*count);
    for(let j=0;j<4*count;j+=4){
      joints[j]=a.skinWeight.array[j]>=128?a.skinIndex.array[j]:0;
      weights[j]=255;
    }
    geo.setAttribute('skinIndex',new T.BufferAttribute(joints,4));
    geo.setAttribute('skinWeight',new T.BufferAttribute(weights,4,true));
    const ix=body.index.array,cut=new Uint16Array(ix.length);
    let n=0;
    for(let j=0;j<ix.length;j+=3){
      const b=joints[ix[j]*4];
      if(b===joints[ix[j+1]*4]&&b===joints[ix[j+2]*4]){
        cut[n++]=ix[j];cut[n++]=ix[j+1];cut[n++]=ix[j+2];
      }
    }
    geo.setIndex(new T.BufferAttribute(cut.subarray(0,n),1));
    return geo;
  }
  const cache=new Map();
  // Release the old context's GPU handles while that context is lost.
  // Keep the CPU arrays so the restored renderer can immediately re-upload.
  function releaseBuffers({mesh,body,cut}){
    body.dispose();cut?.dispose();
    mesh.material.map.dispose();mesh.material.dispose();
    mesh.skeleton.boneTexture?.dispose();
    mesh.skeleton.boneTexture=null;
  }
  room.renderer?.domElement.addEventListener('webglcontextlost',()=>{
    for(const item of cache.values())if(item.model)releaseBuffers(item.model);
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
        releaseBuffers(item.model);
      }
    }
    const item={index,tier};
    cache.set(id,item);
    item.promise=loader.loadAsync('models/department/'+id+'.glb?v=481').then(g=>{
      if(cache.get(id)===item)item.model=rig(g.scene);
    }).catch(e=>console.warn('Department model unavailable',id,e));
    return item.promise;
  }
  let active=null,previous=null,step=0,lastX=0,lastZ=0,stride=0,priorTime=0;
  const sideNames=['0','2'],tilt=new T.Quaternion(),up=new T.Vector3(1,0,0);
  function select(current){
    if(active===current)return;
    active=current;
    if(!room.phone)return;
    // Never remove the on-screen boss while its successor is loading.
    // Once the new actor is on stage, the last rig can leave GPU memory.
    for(const [key,item] of cache){
      if(item===active||!item.model)continue;
      group.remove(item.model.mesh);
      releaseBuffers(item.model);cache.delete(key);
    }
  }
  function drawLeader(){
    const inc=room.incidents,b=inc.leader;
    if(active?.model)active.model.mesh.visible=false;
    shadow.visible=false;
    if(!b||b.dying||!['audit','collect'].includes(b.lead)){previous=null;return;}
    const audit=b.lead==='audit',i=audit?4:5,tier=quality();
    prepare(i);
    const current=cache.get(names[i]+'-'+tier);
    if(current?.model)select(current);
    if(!active?.model||active.index!==i)return;
    const {mesh,parts:p,bones}=active.model,x=b.px,z=b.pz,calm=prefs.motion;
    if(previous!==b){step=0;lastX=x;lastZ=z;previous=b;}
    if(!calm)step+=Math.hypot(x-lastX,z-lastZ)*(audit?5.3:3.55);
    lastX=x;lastZ=z;
    const t=calm?0:inc.clock,wind=calm?0:inc.winding,s=sin(step);
    mesh.visible=true;mesh.castShadow=tier==='high'&&!room.particleTier;
    mesh.userData.department=names[i];
    mesh.position.set(x,.01,z);
    mesh.rotation.set(-.17-.16*wind,-PI/4+.12*sin(3*t),audit?.045*s:.04*sin(8*t),'YXZ');
    mesh.scale.setScalar(audit?.92:.89);
    for(const bone of bones){
      bone.position.copy(bone.userData.rest);bone.rotation.set(0,0,0);
      if(!bone.name.startsWith('Foot'))bone.position.y+=audit?.043*Math.abs(s):.012*sin(9*t);
    }
    p.Expression.rotation.z=audit?.12*sin(t*3)+wind*.24:0;
    p.Expression.position.z+=wind*.048;
    for(const j of [-1,1]){
      const arm=p['Arm'+(j+1)],foot=p['Foot'+(j+1)];
      arm.rotation.x=-wind*1.02+(audit?.36:.19)*s*j;
      arm.rotation.z=j*wind*.32;
      if(audit){foot.position.y+=Math.max(0,j*s)*.095;foot.position.z+=.134*j*cos(step)*(calm?0:1);}
      else foot.rotation.x=step;
    }
    mesh.material.emissive.setRGB(!calm&&b.flash>0?.16:0,.042*wind,.012*wind);
    contact.position.set(x,.032,z);contact.rotation.x=-PI/2;
    contact.scale.set(1.71,1.09,1);contact.updateMatrix();
    shadow.setMatrixAt(0,contact.matrix);shadow.count=1;shadow.visible=true;
    shadow.instanceMatrix.needsUpdate=true;
  }
  function draw(){
    if(minor)return drawLeader();
    const l=room.living,f=l?.fight,d=room.finale?.blast||l?.departure;
    if(active?.model)active.model.mesh.visible=false;
    shadow.visible=false;
    const i=f?.index??d?.index;
    if(i==null){
      if(l?.transfer)prepare(l.transfer.next);
      else if(l?.pending)prepare(OFFICE_HEADS.indexOf(l.pending));
      previous=null;
      return;
    }
    const b=f?.b,x=b?.px??d?.x,z=b?.pz??d?.z;
    if(!Number.isFinite(x+z))return;
    const tier=quality();
    prepare(i);
    const current=cache.get(names[i]+'-'+tier);
    if(current?.model)select(current);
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
    const aim=wind&&f?f.aimX-x+f.aimZ-z:hero.x-x+hero.z-z;
    mesh.rotation.y=-PI/4+turn+(f&&!calm?.29*Math.tanh(aim*.59):0);
    mesh.scale.setScalar(size);
    const left=f?l.exposed?.(b)||0:0;
    const buckle=calm?0:clamp((1.35-left)*9)*clamp(left*3.8);
    const bob=calm?0:.036*idle+.052*Math.abs(s)-.12*wind+.07*impact-.14*buckle;
    // Tilt the faces up towards the overhead camera without tipping the feet.
    const pitch=-[.42,.36,.32,.32][i]-.18*wind+.21*impact-hit+.24*buckle;
    const center=p.Hull.userData.rest;
    tilt.setFromAxisAngle(up,pitch);
    for(const bone of bones){
      bone.position.copy(bone.userData.rest);bone.rotation.set(0,0,0,'YXZ');bone.scale.setScalar(1);
      if(bone.name.startsWith('Foot'))continue;
      bone.position.sub(center).applyQuaternion(tilt).add(center);
      bone.position.y+=bob;bone.quaternion.copy(tilt);
    }
    const face=p.Expression;
    const blink=calm?1:1-.31*Math.max(0,1-Math.abs((t+i*.52)%3.4-3.18)/.106);
    face.scale.y=blink*(1-.19*wind+.14*impact);
    if(!calm)face.position.x+=.011*sin(t*2.4);
    for(let j=0;j<2;j++){
      const k=2*j-1,n=sideNames[j],arm=p['Arm'+n],foot=p['Foot'+n],fin=p['Wing'+n];
      if(i!==3){
        foot.position.y+=Math.max(0,k*s)*.087;
        foot.position.z+=k*.09*cos(step)*(calm?0:stride);
        foot.rotation.x=k*.19*s;
      }
      if(i===0){
        // Firewall braces, draws both plugs back, then punches out on discharge.
        arm.position.z+=.19*impact-.073*wind;
        arm.rotation.x+=-.35*wind+.41*impact+.14*s*k;
        fin.rotation.z=-k*phase*(.25+.08*idle);
        fin.position.y+=phase*.115;
        fin.position.x+=phase*.066*k;
      }else if(i===1){
        // The Mediator cups both horns before sending a meeting call.
        arm.position.y+=.03*k*idle+.126*wind;
        arm.rotation.y=k*(.12*phase-.26*wind+.16*impact);
        fin.rotation.z=k*(.17*idle+.33*phase);
        fin.position.x+=k*(.05*phase+.07*impact);
        fin.position.y+=phase*(.11+.066*idle);
      }else if(i===2){
        // Alternate rubber stamps. Fold the two receipt strips open at half HP.
        arm.position.y+=.048*(1+sin(t*6+k*PI/2))+.19*wind-.17*impact;
        arm.rotation.z=k*(.31*wind-.13*impact);
        fin.rotation.z=-k*(.045*idle+.26*phase);
        fin.scale.y+=phase*.19;
      }else{
        // Executive swivels above the caster assembly and flings its arms wide.
        foot.rotation.y=calm?0:sin(step)*.15;
        arm.position.x+=k*(.069*wind+.039*phase);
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
    mesh.geometry=f||calm?active.model.body:(active.model.cut??=fragments(active.model.body));
    if(!f)breakApart(i,fall,bones,mesh,calm);
    const hot=f?.last&&!calm?.092*(1+sin(17*t)):0;
    const warm=left?clamp(left*4):0;
    mesh.material.emissive.setRGB(hot+hit*2+.19*warm,hit+wind*.034+.073*warm,hit+.035*phase);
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
    return (minor?b===room.incidents.leader:b.lead==='department')&&!!active?.model?.mesh.visible;
  }};
}
