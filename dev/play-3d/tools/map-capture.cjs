// Full campus map capture for markup (Dec 15). Dev-only, changes nothing in the game.
// Usage (from repo root, with a static server on :8123 and three r128 at $THREE):
//   THREE=/path/three.min.js OUT=/path/out node dev/play-3d/tools/map-capture.cjs
// Writes top.png (north up, orthographic) and iso.png (game camera angle, whole campus)
// plus meta.json (world-to-pixel mapping for the label/grid overlay).
const {chromium}=require('playwright');
const fs=require('fs'), path=require('path');
const OUT=process.env.OUT||'.', THREE=process.env.THREE, PPM=+(process.env.PPM||40);
(async()=>{
  const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const page=await browser.newPage({viewport:{width:1600,height:1000},deviceScaleFactor:1});
  const errs=[];
  page.on('pageerror',e=>errs.push(String(e)));
  page.on('console',m=>{if(m.type()==='error')errs.push(m.text());});
  if (THREE) await page.route(/cdnjs\.cloudflare\.com.*three\.min\.js/,r=>r.fulfill({path:THREE,contentType:'text/javascript'}));
  await page.goto('http://localhost:8123/dev/play-3d/?q=high&tilt=0&title=0&zoom=wide',{waitUntil:'load'});
  await page.waitForFunction(()=>window.PLAY && window.PLAY.room,null,{timeout:180000});
  await page.waitForTimeout(4000);
  const shots=await page.evaluate(async(PPM)=>{
    const T=THREE, P=window.PLAY, room=P.room, r=room.renderer, scene=room.scene, cam=room.camera;
    for (const g of room.gates) room.openGate(g.id);
    for (let i=0;i<5;i++) room.tick(0.2);
    const pb=room.plan.bounds; // meters
    const cx=(pb.x0+pb.x1)/2, cz=(pb.z0+pb.z1)/2, W=pb.x1-pb.x0, H=pb.z1-pb.z0;
    // Hide anything that is not part of the room (hero, crowd, loot, fx).
    const hidden=[];
    const roomRoots=new Set();
    let sun=null;
    scene.traverse(o=>{ if(o.isDirectionalLight && o.castShadow) sun=o; });
    // Hide the crowd, gems and weapon pools so the map shows only the building (Artie stays as a start marker).
    if (P.crowd?.mesh) P.crowd.mesh.visible=false;
    scene.traverse(o=>{ if(o.isInstancedMesh && o.visible){ o.visible=false; hidden.push(o);} });
    const saved={l:cam.left,r:cam.right,t:cam.top,b:cam.bottom,near:cam.near,far:cam.far,pos:cam.position.clone(),q:cam.quaternion.clone(),up:cam.up.clone(),
      w:r.domElement.width,h:r.domElement.height,ratio:r.getPixelRatio(),
      shadow:sun&&{l:sun.shadow.camera.left,r:sun.shadow.camera.right,t:sun.shadow.camera.top,b:sun.shadow.camera.bottom,far:sun.shadow.camera.far,size:sun.shadow.mapSize.x}};
    const dir=new T.Vector3(); cam.getWorldDirection(dir);
    const shots={};
    function fit(corners) {
      cam.updateMatrixWorld();
      const inv=cam.matrixWorldInverse;
      let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;
      for (const c of corners){const v=c.clone().applyMatrix4(inv);x0=Math.min(x0,v.x);x1=Math.max(x1,v.x);y0=Math.min(y0,v.y);y1=Math.max(y1,v.y);}
      cam.left=x0;cam.right=x1;cam.bottom=y0;cam.top=y1;cam.near=1;cam.far=400;cam.updateProjectionMatrix();
      return {w:x1-x0,h:y1-y0};
    }
    const corners=[];
    for (const x of [pb.x0,pb.x1]) for (const z of [pb.z0,pb.z1]) for (const y of [0,3.6]) corners.push(new T.Vector3(x,y,z));
    function shoot(name,setup) {
      const size=setup();
      const pw=Math.round(size.w*PPM), ph=Math.round(size.h*PPM);
      r.setPixelRatio(1); r.setSize(pw,ph,false);
      room.follow(9999,9999); // culling from this camera; walls fade only near the far-away hero
      if (sun){
        sun.position.set(cx-12*3,26*3,cz-16*3); sun.target.position.set(cx,0,cz); sun.target.updateMatrixWorld();
        Object.assign(sun.shadow.camera,{left:-62,right:62,top:62,bottom:-62,near:1,far:260});
        sun.shadow.camera.updateProjectionMatrix();
        if (sun.shadow.mapSize.x!==8192){sun.shadow.mapSize.set(8192,8192); sun.shadow.map?.dispose(); sun.shadow.map=null;}
      }
      // Hero and crowd off-screen anyway (hero far away is only for the fade uniform); hide non-room meshes near start.
      r.render(scene,cam);
      shots[name]={data:r.domElement.toDataURL('image/png'),w:pw,h:ph,left:cam.left,top:cam.top};
    }
    shoot('top',()=>{
      cam.up.set(0,0,-1); cam.position.set(cx,120,cz); cam.lookAt(cx,0,cz);
      cam.left=-W/2;cam.right=W/2;cam.top=H/2;cam.bottom=-H/2;cam.near=1;cam.far=300;cam.updateProjectionMatrix();
      return {w:W,h:H};
    });
    shoot('iso',()=>{
      cam.up.copy(saved.up); cam.quaternion.copy(saved.q);
      cam.position.set(cx,0,cz).addScaledVector(dir,-150);
      return fit(corners);
    });
    // Restore the live game.
    Object.assign(cam,{left:saved.l,right:saved.r,top:saved.t,bottom:saved.b,near:saved.near,far:saved.far});
    cam.position.copy(saved.pos);cam.quaternion.copy(saved.q);cam.up.copy(saved.up);cam.updateProjectionMatrix();
    r.setPixelRatio(saved.ratio); P.resize();
    return {shots,bounds:pb,gates:room.gates.map(g=>({id:g.id,x:g.x,z:g.z,open:g.open||g._opening}))};
  },PPM);
  fs.mkdirSync(OUT,{recursive:true});
  for (const [k,s] of Object.entries(shots.shots)) {
    fs.writeFileSync(path.join(OUT,k+'.png'),Buffer.from(s.data.split(',')[1],'base64'));
    delete s.data;
  }
  fs.writeFileSync(path.join(OUT,'meta.json'),JSON.stringify({ppm:PPM,bounds:shots.bounds,gates:shots.gates,shots:shots.shots},null,1));
  console.log(JSON.stringify({gates:shots.gates,shots:shots.shots,errs:errs.slice(0,8)},null,1));
  await browser.close();
})();
