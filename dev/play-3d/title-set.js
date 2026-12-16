// The set shares the campus floor, shadow map and lights. All removable scenery
// is local to the employee's actual spawn (including the tour/diagnostic spots).
function titleSet(room,loader,start,params){
  const T=THREE, root=new T.Group(), scenery=new T.Group();
  root.position.set(start.x,0,start.z);
  room.scene.add(root);root.add(scenery);root.visible=false;
  const toon=options=>new T.MeshToonMaterial({gradientMap:room.toonSteps,...options});
  function put(parent,geometry,material,x,y,z){
    const m=new T.Mesh(geometry,material);
    m.position.set(x,y,z);parent.add(m);return m;
  }
  function canvas(w,h){
    const c=document.createElement('canvas');c.width=w;c.height=h;
    const map=new T.CanvasTexture(c);map.encoding=T.sRGBEncoding;
    map.anisotropy=4;
    return [c.getContext('2d'),map];
  }
  const navy='#171c35',paper='#fff0cf',teal='#3e7775';
  // Vinyl wall, clerestory windows, mullions, pinboard and a night skyline.
  const [g,wall]=canvas(3072,1024);
  const rect=(color,...args)=>{g.fillStyle=color;g.fillRect(...args);};
  rect('#303950',0,0,3072,1024);
  for(let x=0;x<3072;x+=256){
    rect('#212a43',x,0,4,1024);rect('#45506b',x+5,0,2,1024);
  }
  rect(navy,0,130,3072,318);
  const sky=g.createLinearGradient(0,155,0,420);
  sky.addColorStop(0,'#31446a');sky.addColorStop(1,'#82adae');
  rect(sky,0,146,3072,282);
  for(let i=0;i<62;i++){
    const y=246+Math.sin(i*23)*55+i%5*22;
    rect(i%2?'#364963':'#25334d',i*50,y,56,430-y);
    for(let j=0;j<24;j++)if((j*17+i*7)%9<3&&y+16+Math.floor(j/3)*21<425)
      rect((j+i)%4?'#718e99':'#edd59f',i*50+6+j%3*15,y+10+Math.floor(j/3)*21,8,6);
  }
  for(let x=0;x<3072;x+=256)rect(navy,x,140,15,304);
  rect('#72839a',0,448,3072,6);rect(navy,0,966,3072,58);
  rect('#637388',0,966,3072,6);
  rect(navy,1100,533,350,92);rect(teal,1105,538,340,78);
  g.fillStyle=paper;g.font='bold 38px monospace';g.fillText('04 / OFFICE',1144,590);
  for(let i=0;i<6;i++){
    g.save();g.translate(1670+i*42,766+(i%3)*27);g.rotate(Math.sin(i*4)*.2);
    rect([paper,'#8eb3ac','#e9ba86'][i%3],0,0,60,74);
    for(let j=0;j<4;j++)rect('#485773',9,18+j*9,32+j%2*10,2);
    rect(navy,27,3,6,6);g.restore();
  }
  put(scenery,new T.PlaneGeometry(12,4),new T.MeshBasicMaterial({map:wall}),0,2,-3.35);
  const [dial,face]=canvas(512,512);
  dial.translate(256,256);
  function circle(r,color){
    dial.fillStyle=color;dial.beginPath();dial.arc(0,0,r,0,Math.PI*2);dial.fill();
  }
  circle(256,navy);circle(242,'#83979e');circle(234,navy);circle(220,paper);
  dial.fillStyle=navy;dial.font='bold 42px monospace';dial.textAlign='center';
  for(let i=0;i<60;i++){
    dial.fillRect(i%5?-2:-5,-210,i%5?4:10,i%5?10:24);
    dial.rotate(Math.PI/30);
  }
  for(let i=1;i<=12;i++)dial.fillText(i,154*Math.sin(i*Math.PI/6),14-154*Math.cos(i*Math.PI/6));
  dial.font='bold 16px monospace';dial.fillText('P E N D E L T O N',0,-70);
  // Enamel case with an inset dial, rolled lip and glass highlights.
  const clock=put(scenery,new T.CircleGeometry(.49,96),new T.MeshBasicMaterial({map:face}),1.02,1.51,-3.215);
  const housing=put(clock,new T.CylinderGeometry(.5,.49,.12,80),toon({color:navy}),0,0,-.065);
  housing.rotation.x=Math.PI/2;
  put(clock,new T.TorusGeometry(.478,.022,10,96),toon({color:0x7f989f}),0,0,.014);
  put(clock,new T.TorusGeometry(.444,.012,8,96),toon({color:navy}),0,0,.018);
  put(clock,new T.CircleGeometry(.51,96),new T.MeshBasicMaterial({color:0x161e36}),.023,-.038,-.13);
  const glass=new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.38,depthWrite:false});
  put(clock,new T.RingGeometry(.389,.397,48,1,.52,.63),glass,0,0,.05);
  put(clock,new T.RingGeometry(.39,.397,48,1,1.2,.12),glass,0,0,.05);
  function hand(len,width,color,z){
    const geo=new T.BoxGeometry(width,len,.008);geo.translate(0,len*.4,0);
    return put(clock,geo,new T.MeshBasicMaterial({color}),0,0,z);
  }
  const minute=hand(.43,.022,navy,.028),hour=hand(.285,.044,navy,.015);
  put(clock,new T.CircleGeometry(.037,32),new T.MeshBasicMaterial({color:navy}),0,0,.037);
  put(clock,new T.CircleGeometry(.025,20),new T.MeshBasicMaterial({color:0xa84634}),0,0,.04);
  const [fabric,rug]=canvas(512,512);
  fabric.translate(256,256);
  for(const [r,color] of [[256,navy],[249,teal],[235,paper],[231,teal],[211,'#79a69d'],[208,teal]]){
    fabric.fillStyle=color;fabric.beginPath();fabric.arc(0,0,r,0,7);fabric.fill();
  }
  for(let i=0;i<96;i++){
    fabric.rotate(Math.PI/48);fabric.fillStyle=paper;fabric.fillRect(-2,216,4,i%4?4:10);
  }
  const mat=put(root,new T.CircleGeometry(1.34,96),toon({map:rug,transparent:true}),0,.036,0);
  mat.rotation.x=-Math.PI/2;mat.receiveShadow=true;
  const [crt,screen]=canvas(320,240);
  const display=new T.Mesh(new T.PlaneGeometry(.315,.233),new T.MeshBasicMaterial({map:screen}));
  let last;
  function time(t,k){
    minute.rotation.z=(1-k)*(Math.PI/30+(Math.sin(t*9)>.93?-.023:0));
    hour.rotation.z=-5*Math.PI/6+(1-k)*Math.PI/360;
    if(last===(k>.5))return;
    last=k>.5;
    crt.fillStyle='#133840';crt.fillRect(0,0,320,240);
    crt.fillStyle='#afffdc';crt.font='bold 104px monospace';crt.textAlign='center';
    crt.fillText(last?'5:00':'4:59',160,149);
    crt.font='22px monospace';crt.fillText('END OF SHIFT',160,197);
    for(let i=0;i<240;i+=5){crt.fillStyle='#17294744';crt.fillRect(0,i,320,2);}
    screen.needsUpdate=true;
  }
  const [card,board]=canvas(256,512);
  // A tight contact ellipse keeps the shoes grounded within the sun's
  // much larger campus shadow footprint.
  const [ink,contact]=canvas(128,128);
  const shade=ink.createRadialGradient(64,64,0,64,64,64);
  shade.addColorStop(0,'#10142a99');shade.addColorStop(1,'#10142a00');
  ink.fillStyle=shade;ink.fillRect(0,0,128,128);
  const shadow=put(root,new T.PlaneGeometry(1.35,.76),
    new T.MeshBasicMaterial({map:contact,transparent:true,depthWrite:false}),0,.041,0);
  shadow.rotation.x=-Math.PI/2;
  const stand=put(root,new T.BoxGeometry(.86,1.72,.05),toon({map:board}),0,.87,0);
  stand.visible=false;stand.castShadow=true;
  function pick(label){
    stand.visible=!!label;
    if(!label)return;
    card.fillStyle='#bd9368';card.fillRect(0,0,256,512);
    card.fillStyle=navy;card.beginPath();card.arc(128,123,58,0,7);card.fill();
    card.beginPath();card.ellipse(128,370,92,175,0,0,7);card.fill();
    card.fillStyle=paper;card.fillRect(16,390,224,92);
    card.font='bold 30px monospace';card.textAlign='center';card.fillStyle=navy;
    card.fillText(label,128,432);card.font='20px monospace';card.fillText('ON THE WAY',128,462);
    board.needsUpdate=true;
  }
  // Dissolve the set in place. Keep the glass highlights translucent.
  let opacity=1;
  function reveal(value){
    if(value===opacity)return;
    opacity=value;
    scenery.visible=value>0;
    scenery.traverse(o=>{
      if(!o.isMesh)return;
      o.material.opacity=value*(o.material===glass ? .38 : 1);
      o.castShadow=o.userData.titleShadow&&value>.5;
    });
  }
  const sets=new Map();
  let props;
  async function load(q){
    if(!sets.has(q)){
      const high=q==='high',group=new T.Group();
      props ||= loader.loadAsync('models/office-props.glb');
      const [desk,kit,office]=await Promise.all([
        loader.loadAsync('models/desk-459'+(high?'':'-light')+'.glb'),
        params.get('paint')==='0'?null:loader.loadAsync('models/office-kit-1-'+q+'.glb'),props]);
      function place(o,x,z,yaw=0){
        const m=o.clone();
        m.position.set(x,0,z);m.rotation.y=yaw;
        m.traverse(n=>{
          if(!n.isMesh)return;
          const {map,color}=n.material;
          n.material=toon({map,color,vertexColors:!!n.geometry.attributes.color});
          n.castShadow=n.receiveShadow=true;
        });
        group.add(m);return m;
      }
      const d=place(desk.scene,-.91,-2.32,.27);
      if(high)d.scale.setScalar(1.28);
      d.updateMatrix();
      const panel=display.clone();
      panel.position.set(...(high?[-.21,.786,-.148]:[-.102,1.01,.078])).applyMatrix4(d.matrix);
      panel.rotation.y=.27;
      if(high)panel.scale.set(1.16,1.02,1);
      group.add(panel);
      if(kit){
        for(const [name,x,z,yaw] of [['shelf',-2.9,-2.94,.12],['plant',-2.1,-2,.2],
          ['water_cooler',2.32,-2.86,-.28],['prop_boxes_tall',3.2,-2.5,.3],['prop_coat_rack',-3.9,-1.5,0]]){
          const m=kit.scene.getObjectByName(name);if(m)place(m,x,z,yaw);
        }
      }
      for(const o of office.scene.children)if(o.name.startsWith('prop_wilted_plant_mat'))place(o,1.57,-2.6,-.3);
      scenery.add(group);sets.set(q,group);
      scenery.traverse(o=>{
        if(!o.isMesh)return;
        o.material.transparent=true;
        o.userData.titleShadow??=o.castShadow;
      });
    }
    sets.forEach((group,key)=>group.visible=key===q);
  }
  return {load,root,reveal,stand,pick,time,mat,shadow};
}

// v07 lacks a cup and cheer. Drive its matching joints from the equipped
// gameplay skeleton after IK. Keep the actual MugSocket, mug and action clock.
function titleDouble(rig,model){
  const T=THREE,body=rig.root.getObjectByName('ArtieBody'),smile=rig.root.getObjectByName('ArtieSmile');
  applyArtieLook(model);
  const joints=[],eyes=[];
  model.traverse(n=>{
    if(n.name.startsWith('EyeAim'))eyes.push([n,n.quaternion.clone()]);
    if(!n.isBone)return;
    const source=rig.root.getObjectByName(n.name);
    if(source)joints.push([n,source]);
  });
  const inverse=new T.Matrix4();
  return function pose(on,lift){
    body.visible=smile.visible=!on;model.visible=on;
    if(!on){if(model.parent)rig.root.remove(model);return;}
    if(!model.parent)rig.root.add(model);
    rig.root.updateMatrixWorld(true);
    for(const [joint,source] of joints){
      joint.updateWorldMatrix(true,false);
      inverse.copy(joint.parent.matrixWorld).invert().multiply(source.matrixWorld)
        .decompose(joint.position,joint.quaternion,joint.scale);
    }
    for(const [eye,rest] of eyes){eye.quaternion.copy(rest);eye.rotateX(.09*lift);}
  };
}
