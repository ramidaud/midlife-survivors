import {closeRig,villains} from './opening-rigs.js?v=441';
// Five-second camera proof. Coordinates are metres relative to the title rug.
const T=THREE, {smoothstep:S,lerp:mix}=T.MathUtils;

function reflection(root){
  const c=document.createElement('canvas');c.width=512;c.height=256;
  const g=c.getContext('2d');
  g.beginPath();g.moveTo(24,12);g.lineTo(488,12);g.lineTo(450,232);
  g.lineTo(56,232);g.closePath();g.clip();
  const wash=g.createLinearGradient(0,0,40,240);
  wash.addColorStop(0,'#a0ffed90');wash.addColorStop(.55,'#73b8ce18');wash.addColorStop(1,'#60acbf66');
  g.fillStyle=wash;g.fillRect(0,0,512,256);
  g.fillStyle='#092132ce';g.fillRect(0,17,512,125);
  g.transform(1,0,-.42,1,90,0);g.fillStyle='#dcfffb80';
  for(const [x,w] of [[14,40],[64,10],[365,19]])g.fillRect(x,0,w,256);
  g.resetTransform();g.fillStyle='#c1fff4';g.textAlign='center';
  g.font='bold 133px monospace';g.fillText('4:59',256,125);
  for(let y=0;y<256;y+=10)g.clearRect(0,y,512,.45);
  const map=new T.CanvasTexture(c),geo=new T.PlaneGeometry(.09,.049);
  const mat=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false});
  const pair=new T.Group();
  for(const side of [-1,1]){
    const mesh=new T.Mesh(geo,mat);
    mesh.position.set(side*.065,0,0);mesh.rotation.y=side*.085;pair.add(mesh);
  }
  root.add(pair);
  return {pair,mat,dispose(){root.remove(pair);map.dispose();geo.dispose();mat.dispose();}};
}

export function zoomTest({room,rig,crowd,start,run,prefs,D,camera,set,shutter,model,double}){
  const root=rig.root,head=root.getObjectByName('mixamorigHead');
  const body=root.getObjectByName('ArtieBody'),glass=reflection(room.scene);
  const eyes=new T.Vector3(),target=new T.Vector3(),bind=body.skeleton.boneInverses[body.skeleton.bones.indexOf(head)];
  const pose=new T.Matrix4(),home=new T.Vector3(start.x,.92,start.z);
  const cast=[[-1.07,-.5,0],[.99,-.47,0],[1.52,-1.68,1],[-1.64,-1.35,2],
    [-1.87,.36,1],[1.83,.38,2],[-2.46,-.62,0],[2.47,-.48,0],
    [-2.32,.97,2],[2.49,1,1],[-3.23,.2,0],[3.28,.16,0]].map(([x,z,id])=>{
    const b={x,z,id};run.init(b,['bill','spamCall','snackAttack'][id]);return b;
  });
  const hero=model&&closeRig(model),extras=model&&villains(room,crowd,cast);
  const controls=[],empty=[];
  const shade=document.createElement('style');
  shade.textContent=`#title.loading>*{transition:none!important}
    #title.loading #vignette{opacity:1;background:radial-gradient(ellipse at 50% 48%,transparent 20%,#0a13323b 56%,#080e25cc 100%)}`;
  document.head.append(shade);
  const wall=set.root.children[0].children[0].material,color=wall.color.clone();
  wall.color.multiplyScalar(.55);
  (model||body).traverse(o=>{if(o.morphTargetDictionary)controls.push(o);});
  function shape(name,value){
    for(const o of controls){
      const i=o.morphTargetDictionary[name];if(i!==undefined)o.morphTargetInfluences[i]=value;
    }
  }
  const shoulders=['Left','Right'].map(side=>root.getObjectByName('mixamorig'+side+'Shoulder'));
  const joints=[head,...shoulders],rests=joints.map(o=>o.quaternion.clone());
  let beat=-1;
  function frame(t,lights){
    const calm=prefs.motion,aspect=innerWidth/innerHeight;
    const a=calm?(t<2.6?1:4.2):t;
    // Repurpose the three title lamps. The CRT catches his glasses before
    // the camera clears his shoulder, then falls back onto the desk.
    const close=1-S(a,1.6,3.28),power=S(t,0,.4)*(1-S(t,4.65,5));
    const [key,rim,crt]=lights;
    if(key&&rim&&crt){
      key.position.x-=.6*close;key.intensity*=1-power*(.1+.22*close);
      rim.intensity+=power*1.28;rim.position.z+=power*.58;
      crt.position.lerp(target.set(start.x-.46,1.2,start.z+.43),close);
      crt.intensity=power*(2.45-1.58*close);
    }
    const blink=S(t,.91,1.005)-S(t,1.075,1.245);
    const glance=S(t,2.36,2.52)-.17*S(t,2.52,2.7);
    const sigh=S(t,1.52,1.92)-1.9*S(t,1.94,2.58)+.9*S(t,2.65,3.52);
    root.rotation.y=0;
    joints.forEach((o,i)=>rests[i].copy(o.quaternion));
    head.rotateX(-.035-.072*sigh);head.rotateY(-.24*(S(t,2.54,2.96)-.17*S(t,2.96,3.27)));
    shoulders.forEach((o,i)=>o.rotateZ((i?1:-1)*sigh*.105));
    double?.(true,0);
    for(const side of ['Left','Right']){
      shape('eyeBlink'+side,blink);
      shape('browOuterUp'+side,glance*(side==='Right' ? .75 : .23));
    }
    shape('Squeeze',blink);shape('sayOH',Math.max(0,-sigh)*.28);
    shape('cheekPuff',Math.max(0,sigh)*.65);
    hero?.pose(t,glance,sigh);
    root.updateMatrixWorld(true);
    pose.multiplyMatrices(head.matrixWorld,bind);
    eyes.set(0,1.577,.179).applyMatrix4(pose);
    glass.pair.position.copy(eyes);glass.pair.quaternion.setFromRotationMatrix(pose.extractRotation(pose));
    glass.mat.opacity=.92-.64*blink-.92*S(t,1.52,2.35);
    glass.pair.visible=glass.mat.opacity>0;

    // Spline in log image height gives the face and the room equal screen time.
    const u=S(a,1.56,4.24),lead=S(a,1.21,1.62)-S(a,1.62,2.06);
    const small=Math.max(.151,(model ? .288 : .324)/aspect);
    const large=Math.max(3.61,4.6/aspect);
    const height=small*Math.pow(large/small,u)*(1-.033*lead+.023*(S(a,3.84,4.2)-S(a,4.2,4.69)));
    const angle=mix(.035,.028,u)-.12*Math.sin(Math.PI*u),pitch=mix(.018,.35,u);
    const d=height/mix(.32,.66,u);
    target.copy(eyes).lerp(home,S(u,.23,1));
    camera.position.set(Math.sin(angle)*Math.cos(pitch),Math.sin(pitch),Math.cos(angle)*Math.cos(pitch))
      .multiplyScalar(d).add(target);
    camera.lookAt(target);camera.aspect=aspect;camera.near=.035;camera.far=d+4.7;
    camera.fov=2*Math.atan(height/(2*d))*180/Math.PI;camera.updateProjectionMatrix();
    D.titleCamera=camera;D.titleTilt=0;
    // The current effects bank has no clock. Keep the beat for sound design.
    const step=Math.floor(t-.2);
    if(step>beat){beat=step;window.dispatchEvent(new CustomEvent('opening-cue',{detail:'tick'}));}
    const f=calm?4.2:Math.min(t,4.2);
    cast.forEach((b,i)=>{
      const phase=f*1.15+i*.37,rock=Math.sin(phase*Math.PI*2);
      const creep=1.78-.78*S(f,2.42,4.33)+.014*rock;
      b.px=start.x+b.x*creep;b.pz=start.z+b.z*creep;
      b.face=-Math.sign(b.x)*(.49+.11*rock);b.roll=.07*rock;
      b.phase=phase%1;b.stageTint=(i<2 ? .68 : .39)*mix(.36,1,S(f,2.9,4.1));
      extras?.pose(b,i,rock);
    });
    D.titleCast=extras?empty:cast;
    shutter.style.opacity=Math.max(1-S(t,0,.48),S(t,4.76,5),calm?1-S(Math.abs(t-2.6),0,.43):0);
  }
  return {frame,restore(){joints.forEach((o,i)=>o.quaternion.copy(rests[i]));},dispose(){
    shade.remove();wall.color.copy(color);
    hero?.dispose();extras?.dispose();
    glass.dispose();joints.forEach((o,i)=>o.quaternion.copy(rests[i]));
    controls.forEach(o=>o.morphTargetInfluences.fill(0));
  }};
}
