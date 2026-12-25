// A reaction is a render pose only. The simulation still owns hit tests, push,
// the payoff clock and the instant a recycled enemy becomes available.
window.createGrownReactions=function(room,prefs){
  const T=THREE;
  // id, light, lean, compression, lift, forward velocity, spin, scatter
  const styles={
    plain:      [0,0xffdc98,.24,.17,.06,1.3, 8,1.8],
    coffee:     [1,0xff923b,.39,.24,.05,2.3, 6,1.5],
    joke:       [2,0xffc855,.12,-.2,.26,.5, 12,2.5],
    no:         [3,0x4ff6cd,.44,.38,.01,3.6, 4,1.2],
    remote:     [4,0xa7c7ff,.32,.05,.11,1.4,18,2.2],
    cell:       [5,0x4ff1b4,.16,-.12,.08,.8, 3,2],
    pod:        [6,0xc6a0ff,.18,.32,.14,2.4,10,1.7],
    casserole:  [7,0xff7635,.12,.38,.13,.3, 6,1.5],
    phones:     [8,0x6ff9f8,.46,-.1,.17,2.5,11,2.8],
    chair:      [9,0xffbf73,.88,.21,.23,4.4,16,1.1],
    replyAll:   [10,0xffe986,.28,.09,.15,1,13,2.3],
    ooo:        [11,0xb4acff,.06,-.25,.3,.22,8,1.5],
    sticky:     [12,0xffd24f,.19,.29,.08,.45,6,2.3],
    cooler:     [11,0x66eddd,.38,-.14,.23,1.6,7,1.9],
    toner:      [12,0x998bbb,.24,.32,.08,.9,10,2.2],
    thermo:     [13,0x76dbff,.02,.03,.02,.85,12,2.6]
  };
  // Dec 25: defeats hop and twirl before they burst (?defeat=old brings the quick pop back).
  const twirl=new URLSearchParams(location.search).get('defeat')!=='old';
  room.defeatTwirl=twirl;
  const aliases={dadJoke:'joke',wordNo:'no',spreadsheet:'cell',podcast:'pod'};
  const style=k=>styles[aliases[k]||k]||styles.plain;
  const breaks=makeBreaks(room,prefs,style,pose);
  const mat=new T.Matrix4(),turn=new T.Matrix4(),axis=new T.Vector3(),tint=new T.Color();
  const stain=new T.Color(1,.53,.23),ice=new T.Color(.36,1.18,1.85);
  const lights=Object.values(styles).map(s=>room.col(s[1]));
  let clock=0;
  function reset(b){
    b.wear=0;b.hitX=b.hitZ=0;b.hitKind=b.finisher=null;
    b.struck=b.soaked=-Infinity;
  }
  function hit(b,dx,dz,kind){
    b.wear=Math.min(3,(b.wear||0)+1);
    const len=Math.hypot(dx,dz);
    b.hitX=len?dx/len:-Math.sin(b.face||0);
    b.hitZ=len?dz/len:-Math.cos(b.face||0);
    b.hitKind=kind;b.struck=clock;
    if(kind==='coffee')b.soaked=clock;
  }
  // Apply the same physical response to the textured cast and the base batches.
  function pose(b,m,color){
    const frozen=b.holdKind==='frost'&&b.hold>0&&b.holdBorn===b.born;
    const age=clock-b.struck;
    if(frozen)color.multiply(ice);
    else if(clock-b.soaked<.65)color.lerp(stain,.79*(1-(clock-b.soaked)/.65));
    const tumble=!prefs.motion&&!b.dying&&room.combos?.tumble?.(b);
    if(tumble){
      const e=m.elements,x=e[12],y=e[13],z=e[14];
      m.multiply(turn.makeRotationY(tumble.spin));
      m.premultiply(turn.makeRotationAxis(axis.set(tumble.dz,0,-tumble.dx),tumble.tip));
      m.setPosition(x,y+tumble.lift,z);
    }
    if(!(age<.24||b.dying))return;
    const s=style(b.dying?b.finisher:b.hitKind),id=s[0];
    const f=b.dying?Math.min(1,b.t/b.popAt):Math.min(1,age/.24);
    const buckle=b.dying?Math.sin(Math.PI*Math.min(1,f/.69)):0;
    const push=b.dying?.42+.64*f:Math.sin(Math.PI*Math.sqrt(f))*(1-f)*1.5;
    const force=prefs.motion?.12:1;
    const phase=push*force;
    const e=m.elements,x=e[12],y=e[13],z=e[14];
    const dx=b.hitX||0,dz=b.hitZ||0;
    const flip=id===4||id===10?Math.cos(f*14):id===6?Math.cos(f*9):1;
    const compress=s[3]*phase*(id===6?flip:1)+force*(.24*buckle-(b.dying?.11*f*f:0));
    m.scale(axis.set(1+compress*.46,1-compress,1+compress*.36));
    if(dx||dz)m.premultiply(turn.makeRotationAxis(axis.set(dz,0,-dx),s[2]*phase*flip));
    if(id===9||id===11||id===2)m.premultiply(turn.makeRotationY(phase*(id===9?.78:id===11?-.66:.24)));
    const travel=phase*(id===9?.38:id===3?.16:.055);
    let hop=0;
    if(b.dying&&twirl&&!b.isBoss&&!b.lead){
      // A little hop, a quarter-turn flutter, then flat as it bursts.
      m.premultiply(turn.makeRotationY((dx>=0?1:-1)*f*f*(prefs.motion?.5:3.4)));
      hop=Math.sin(Math.PI*Math.min(1,f*1.15))*.26*(prefs.motion?.2:1);
    }
    m.setPosition(x+dx*travel,y+hop+phase*s[4]+(b.dying?force*.14*f**3:0),z+dz*travel);
    const light=lights[id],hot=(b.dying?.8:Math.max(0,1-f*3))*(prefs.motion?.25:1);
    color.r+=light.r*hot;color.g+=light.g*hot;color.b+=light.b*hot;
  }
  function draw(mesh,i,b,scale){
    mat.makeRotationY(b.face);
    if(b.roll&&!b.dying)mat.multiply(turn.makeRotationZ(b.roll));
    mat.scale(axis.setScalar(scale));mat.setPosition(b.px,0,b.pz);
    tint.setScalar(b.stageTint??1);
    if(b.elite)tint.setHex(b.elite.ink);
    if(b.lead)tint.setHex(b.lead==='audit'?0xc9a3ff:0xff926e);
    pose(b,mat,tint);
    mesh.setMatrixAt(i,mat);mesh.setColorAt(i,tint);
    const signal=b.dying?0:b.ghost?1:b.typing?2:b.ringing?3:
      b.elite||b.lead?0:b.role==='chief'?4:b.role==='clerk'?5:0;
    const attr=mesh.geometry.attributes.aReaction;
    attr.setXYZW(i,b.wear||0,(stylesIndex[b.kind]||0),signal,Math.max(0,1-(clock-b.soaked)/1.2)||0);
    if(!i)attr.needsUpdate=true;
  }
  const cream=0xfff0cf, paper=0xf2d7a1, sage=0x83a89a, teal=0x3e7775,
    slate=0x526078, navy=0x303750, russet=0x874c3b, red=0xc45c4b;
  const palette={
    bill:           [cream, teal],
    lateFee:        [paper, red],
    calendarInvite: [cream, russet],
    mathWorksheet:  [cream, slate],
    officeGossip:   [cream, sage],
    groupChat:      [cream, teal],
    backTwinge:     [paper, russet],
    threeAmThought: [sage,  navy],
    spamCall:       [navy,  sage],
    snackAttack:    [paper, russet]
  };
  const stock=[],accents=[],stylesIndex={};
  for(const [kind,[base,accent]] of Object.entries(palette)) {
    stylesIndex[kind]=stock.length;
    stock.push(room.col(base));accents.push(room.col(accent));
  }
  // Work in undeformed model coordinates so worn ink follows the page.
  const varyings=`
    varying vec4 vReaction;
    varying vec4 vStock;
    varying vec3 vAccent,vContact;
    varying vec3 vPrint;`;
  const print=`
    float wear=vReaction.x, kind=vReaction.y, signal=vReaction.z;
    vec2 p=vPrint.xy;
    vec3 paint=diffuseColor.rgb;
    float luma=dot(paint,vec3(.30,.56,.14));
    vec3 ink=vec3(.009,.012,.036);
    if(signal==1.){
      float fade=.25;
      if(fract(dot(floor(gl_FragCoord.xy),vec2(.25,.5)))<fade)discard;
    }
  `;
  const paperPrint=`
    #ifndef MEDICAL_BILL
    if(luma>.45) paint=vStock.rgb*(.90+.10*luma);
    else if(luma>.12) paint=vAccent;
    // Printed header or index tab. The same ink is visible on the back.
    if(vPrint.z<.5) {
      bool tab=p.y>.385 && p.x<-.043;
      if(kind==${stylesIndex.calendarInvite}.)tab=p.y>.408;
      if(kind==${stylesIndex.mathWorksheet}.)tab=p.x<-.09 && p.y<.20;
      if(kind==${stylesIndex.officeGossip}.)tab=p.y<.126;
      if(kind==${stylesIndex.groupChat}.)tab=p.x>.075 && p.y>.36;
      if(kind==${stylesIndex.backTwinge}.)tab=abs(p.y-.132-.36*p.x)<.015;
      if(kind==${stylesIndex.threeAmThought}.)tab=abs(p.x)<.06 && p.y>.398;
      if(tab && luma>.12)paint=vAccent;
      if(signal==2. && p.y>.382 && abs(p.x)<.09){
        paint=vec3(.03,.13,.13);
        if(length(vec2(mod(p.x+.03,.06)-.03,p.y-.415))<.015)paint=vec3(1.,.87,.62);
      }
      if(signal==1. && p.y>.397)paint=ink;
    }
    #endif
    // Print role marks into the paper itself. The foil stripe flexes with
    // the existing walk mesh and leaves the face and silhouette intact.
    if(signal>=4. && luma>.12){
      bool chief=signal==4.;
      vec3 dye=chief?vec3(.62,.145,.053):vec3(.033,.30,.28);
      paint*=chief?vec3(1.,.82,.64):vec3(.69,1.,.95);
      float band=p.y+.075*p.x;
      if(band>.389 || (chief && band>.362 && band<.374)){
        paint=dye;
        if(band>.405 && abs(p.x+.066)<.05 && mod(p.x+.12,.034)<.016)
          paint=chief?vec3(1.,.66,.20):vec3(.79,.91,.74);
      }
    }
    `;
  // Phone and donut already carry the final paint in their texture.
  const smudges=`
    if(vReaction.w>0.){
      vec2 stain=(p-vec2(.032,.28))*vec2(1.,.78);
      float edge=length(stain)+.012*sin(95.*p.x)*sin(85.*p.y);
      paint=mix(paint,paint*vec3(.73,.29,.09),vReaction.w*(1.-smoothstep(.09,.103,edge)));
    }
    if(wear>0.){
      vec2 a=p-vec2(-.076,.178), b=p-vec2(.073,.307), c=p-vec2(.019,.131);
      float d=length(vec2(a.x,a.y*1.4+.45*a.x));
      d=min(d,length(a+vec2(-.045,.022))+.024);
      if(wear>1.)d=min(d,length(vec2(b.x*1.1,b.y-.35*b.x)));
      if(wear>2.)d=min(d,length(vec2(c.x*.85,c.y*1.45)));
      paint=mix(paint,luma>.16?ink:vec3(.23,.39,.32),.81*(1.-smoothstep(.029,.039,d)));
    }
    diffuseColor.rgb=paint*vContact;`;
  function bind(meshes) {
    meshes.forEach((mesh,index)=>{
      const attr=new T.InstancedBufferAttribute(new Float32Array(mesh.count*4),4);
      mesh.geometry.setAttribute('aReaction',attr.setUsage(T.DynamicDrawUsage));
      for(const mat of [mesh.material,mesh.customDepthMaterial]) {
        const previous=mat.onBeforeCompile,key=mat.customProgramCacheKey();
        mat.customProgramCacheKey=()=>key+'-reactions-'+index;
        mat.onBeforeCompile=shader=>{
          previous(shader);
          if(mat.isMeshDepthMaterial)return;
          shader.vertexShader='attribute vec4 aReaction;\n'+shader.vertexShader;
          shader.uniforms.uStock={value:stock};
          shader.uniforms.uAccent={value:accents};
          shader.vertexShader=varyings+'uniform vec3 uStock[10], uAccent[10];\n'+shader.vertexShader
            .replace('#include <color_vertex>',`#include <color_vertex>
              vReaction=aReaction;vContact=instanceColor;
              vStock=vec4(uStock[int(aReaction.y)],instanceColor.r);
              vAccent=uAccent[int(aReaction.y)];
              vPrint=vec3(position.xy,uv.x);
              ${mat.map?'vColor.rgb=vec3(1.);':'vColor.rgb=color.rgb;'}`);
          shader.fragmentShader=varyings+shader.fragmentShader.replace('#include <color_fragment>',
            '#include <color_fragment>\n'+print+(index===0?paperPrint:'')+smudges);
        };
      }
    });
  }
  // One isolated audition on the existing canvas. Never spawn a live target,
  // change the speed of the fight or advance the real effects clock.
  let source,unit,previewScene,active;
  function register(key,mesh,scale){
    breaks.register(key,mesh,scale);
    if(key!=='bill')return;
    source=mesh;unit=scale;
    if(previewScene)previewScene.rebind();
  }
  function createPreview(){
    const scene=new T.Scene(),camera=new T.OrthographicCamera(-1.98,1.98,1.2,-1.2,.1,18);
    const demo=makeBreaks({scene},prefs,style,pose);
    const actor=new T.Mesh(source.geometry,new T.MeshPhongMaterial({side:T.DoubleSide}));
    actor.matrixAutoUpdate=false;
    const key=new T.DirectionalLight(0xffe4bf,1.25);
    key.position.set(-2,4,3);
    const floor=new T.Mesh(new T.PlaneGeometry(24,24),new T.ShaderMaterial({
      vertexShader:`varying vec2 xy;
        void main(){xy=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`varying vec2 xy;
        void main(){
          vec2 grid=abs(fract(xy+.5)-.5);
          float line=1.-smoothstep(.002,.017,min(grid.x,grid.y));
          vec3 c=vec3(.065,.09,.16)+vec3(.1,.2,.25)*exp(-.21*dot(xy,xy));
          c+=.045*line;
          gl_FragColor=vec4(c*(1.-.6*exp(-6.*dot(xy,xy))),1.);
        }`
    }));
    floor.rotation.x=-Math.PI/2;
    scene.add(actor,floor,key,new T.HemisphereLight(0xe0faff,0x9c9caf,1.05));
    function rebind(){
      actor.geometry=source.geometry;
      actor.material.map=source.material.map;
      actor.material.vertexColors=!actor.material.map;
      actor.material.needsUpdate=true;
      demo.register('bill',source,unit);
    }
    rebind();
    return {scene,camera,demo,actor,rebind,dim:new T.Vector2(),viewport:new T.Vector4(),scissor:new T.Vector4()};
  }
  function preview(key){
    const frame=document.getElementById('impact-view');
    if(!source)return;
    frame.classList.add('active');
    if(!frame.offsetWidth)return;
    previewScene??=createPreview();
    const {actor,demo,camera}=previewScene;
    const id=style(key)[0],high=id===11||id===2;
    // Leave headroom for launches and lead the chair's much longer throw.
    const x=id===9?.74:.23,y=high?1.06:.67;
    camera.position.set(x-2.03,y+1.88,5);
    camera.lookAt(x,y,0);camera.zoom=high?.84:1;
    camera.updateProjectionMatrix();
    demo.tick(2);
    actor.visible=true;
    const target={kind:'bill',px:0,pz:0,face:-.2,size:1,t:0,popAt:.08,dying:true,
      finisher:key,hitX:.96,hitZ:.28,soaked:key==='coffee'?clock:-Infinity};
    active={target,start:performance.now(),frame};
  }
  function drawPreview(){
    if(!active)return;
    const {target,start,frame}=active,rect=frame.getBoundingClientRect();
    if(!rect.width){active=null;return;}
    const {scene,camera,demo,actor,dim,viewport,scissor}=previewScene;
    const t=(performance.now()-start)*.00034;
    demo.tick(t-target.t);target.t=t;
    if(t<target.popAt){
      actor.matrix.makeRotationY(target.face).scale(axis.setScalar(unit));
      pose(target,actor.matrix,actor.material.color.setScalar(1));
      actor.matrixWorldNeedsUpdate=true;
    }else if(actor.visible){
      actor.visible=false;
      demo.burst(target);
      demo.tick(t-target.popAt);
    }
    const r=room.renderer,canvas=r.domElement.getBoundingClientRect();
    r.getSize(dim);r.getViewport(viewport);r.getScissor(scissor);
    const sx=dim.x/canvas.width,sy=dim.y/canvas.height;
    const x=Math.round((rect.left-canvas.left)*sx),y=Math.round((canvas.bottom-rect.bottom)*sy);
    const w=Math.round(rect.width*sx),h=Math.round(rect.height*sy);
    const test=r.getScissorTest(),auto=r.info.autoReset;
    r.setScissorTest(true);r.setScissor(x,y,w,h);r.setViewport(x,y,w,h);
    r.info.autoReset=false;
    r.render(scene,camera);
    r.setViewport(viewport);r.setScissor(scissor);r.setScissorTest(test);
    r.info.autoReset=auto;
  }
  return {hit,reset,bind,draw,pose,register,preview,drawPreview,finish:breaks.burst,spill:breaks.spill,
    tick(dt){clock+=dt;breaks.tick(dt);}};
};

// Split the actual painted surface into panels. Interpolate UVs and normals at
// every seam so no triangle stretches between pieces. Done once per model tier.
function fractureSurface(T,source,scale){
  const {position:p,normal:n,uv,color}=source.attributes;
  const box=new T.Box3().setFromBufferAttribute(p),idx=source.index;
  const w=Math.max(.01,(box.max.x-box.min.x)*scale),h=(box.max.y-box.min.y)*scale;
  const points=[],normals=[],coords=[],parts=[],colors=[];
  // r128 getX/Y return the stored integers. The GPU would normally decode
  // normalized GLB attributes at fetch, but the cuts now carry float UVs.
  const uvUnit=uv?.normalized?1/(2**(8*uv.array.BYTES_PER_ELEMENT)-1):1;
  const vertices=Array.from({length:p.count},(_,i)=>[
    p.getX(i)*scale,(p.getY(i)-box.min.y)*scale,p.getZ(i)*scale,
    n.getX(i),n.getY(i),n.getZ(i),uv?uv.getX(i)*uvUnit:0,uv?uv.getY(i)*uvUnit:0,
    color?color.getX(i):1,color?color.getY(i):1,color?color.getZ(i):1]);
  // Two oblique cuts across the sheet and two down the sheet.
  const planes=[[1,.12,-.145*w+.06*h],[1,-.08,.16*w-.04*h],[-.09,1,h*.34],[.13,1,h*.69]];
  function clip(poly,k,col,row){
    if(k===4){
      for(let j=2;j<poly.length;j++){
        for(const v of [poly[0],poly[j-1],poly[j]]){
          points.push(v[0],v[1],v[2]);normals.push(v[3],v[4],v[5]);coords.push(v[6],v[7]);
          parts.push((col-1)*w/3,(row+.5)*h/3,col+row*3);
          colors.push(v[8],v[9],v[10]);
        }
      }
      return;
    }
    const [a,b,c]=planes[k];
    const dist=v=>v[0]*a+v[1]*b-c;
    const hiCol=col+(k<2?1:0),hiRow=row+(k<2?0:1);
    let above=false,below=false;
    for(const v of poly){if(dist(v)>0)above=true;else below=true;}
    if(!above)return clip(poly,k+1,col,row);
    if(!below)return clip(poly,k+1,hiCol,hiRow);
    const low=[],high=[];
    let u=poly[poly.length-1],du=dist(u);
    for(const v of poly){
      const dv=dist(v);
      if((du>0)!==(dv>0)){
        const f=du/(du-dv),cut=u.map((x,i)=>x+(v[i]-x)*f);
        low.push(cut);high.push(cut);
      }
      (dv>0?high:low).push(v);
      u=v;du=dv;
    }
    clip(low,k+1,col,row);clip(high,k+1,hiCol,hiRow);
  }
  const get=i=>vertices[idx?idx.getX(i):i];
  for(let i=0;i<(idx?idx.count:p.count);i+=3)clip([get(i),get(i+1),get(i+2)],0,0,0);
  const g=new T.InstancedBufferGeometry();
  for(const [key,data,size] of [['position',points,3],['normal',normals,3],['uv',coords,2],['panel',parts,3],['paint',colors,3]]){
    g.setAttribute(key,new T.Float32BufferAttribute(data,size));
  }
  return g;
}

function makeBreaks(room,prefs,style,pose){
  const T=THREE,clock={value:0},sets=new Map(),events=[];
  // Bounded GPU pools. The last hit owns the breakup, independent of how
  // quickly the simulation reuses an enemy. Never consume gameplay randomness.
  let sequence=0;
  const common=`
    attribute vec4 origin,impulse,finish,energy;
    uniform float now;
    varying vec2 vUv;
    varying vec3 vTint,vNormal,vPaint;
    varying float vAge,vId,vSeed,vLife;
    mat2 spin(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
    float hash(float x){return fract(sin(x*53.18+7.572)*1539.217);}
    void main(){
      float t=now-origin.w,life=finish.w,id=energy.w;
      if(t<0.||t>=life){gl_Position=vec4(2.,2.,2.,1.);return;}
      float u=t/life;
      vUv=uv;vTint=finish.xyz;vAge=t;vId=id;vSeed=impulse.w;vLife=u;
      vec3 p=origin.xyz;
      vec2 dir=impulse.xy;
      float power=energy.x,twist=energy.y,fan=energy.z;
  `;
  const frag=`
    varying vec2 vUv;
    varying vec3 vTint,vNormal,vPaint;
    varying float vAge,vId,vSeed,vLife;
  `;
  function batch(name,geo,limit,vs,fs,transparent=false,map=null){
    const g=geo.isInstancedBufferGeometry?geo:new T.InstancedBufferGeometry().copy(geo);
    const fields=['origin','impulse','finish','energy'];
    if(g.attributes.panel)fields.push('rowX','rowY','rowZ');
    const attrs=fields.map(key=>{
      const a=new T.InstancedBufferAttribute(new Float32Array(limit*4),4);
      g.setAttribute(key,a.setUsage(T.DynamicDrawUsage));
      return a;
    });
    const material=new T.ShaderMaterial({
      uniforms:{now:clock,skin:{value:map}},vertexShader:vs,fragmentShader:fs,
      side:T.DoubleSide,transparent,depthWrite:!transparent
    });
    const mesh=new T.Mesh(g,material);
    mesh.name='Impact '+name;mesh.frustumCulled=false;mesh.visible=false;
    mesh.renderOrder=transparent?9:2;
    room.scene.add(mesh);
    g.instanceCount=0;
    const list={mesh,attrs,limit,head:0,end:0,dirty:false};
    events.push(list);
    return list;
  }
  function put(list,x,y,z,life,dx,dz,size,seed,c,s,rise,spin,spread){
    const [pos,vel,ink,energy]=list.attrs,i=list.head;
    pos.setXYZW(i,x,y,z,clock.value);
    vel.setXYZW(i,dx,dz,size,seed);
    ink.setXYZW(i,c.r,c.g,c.b,life);
    energy.setXYZW(i,rise,spin,spread,s[0]);
    list.end=Math.max(list.end,clock.value+life);
    list.mesh.geometry.instanceCount=Math.max(list.mesh.geometry.instanceCount,i+1);
    list.head=(i+1)%list.limit;list.dirty=true;
  }
  const bodyVS=`attribute vec3 panel,paint;
    attribute vec4 rowX,rowY,rowZ;
    vec3 contact(vec3 v,float w){
      vec4 p=vec4(v,w);
      return vec3(dot(rowX,p),dot(rowY,p),dot(rowZ,p));
    }`+common+`
    float seed=panel.z+impulse.w*13.;
    float r=hash(seed),q=hash(seed+3.);
    float col=mod(panel.z,3.)-1.,row=floor(panel.z/3.)-1.;
    vec3 pivot=vec3(panel.xy,0.);
    vec3 local=contact(position-pivot,0.);
    vec3 n=normalize(contact(normal,0.));
    float a=t*twist*(r>.5?1.:-1.)*(.48+q);
    float b=t*twist*(q-.52)*1.9;
    float travel=(1.-exp(-4.*t))*.32;
    float lift=1.15+r*2.1;
    vec2 spread=vec2(col+q-.5,row+r-.5);
    if(id==1.){lift*=.52;spread.y*=.52;local.y*=.68;}
    if(id==2.){lift+=1.3;spread*=1.12;}
    if(id==3.){lift=.36+q;local.y*=.42;}
    if(id==4.){spread*=1.4;lift=.3+3.*q;}
    if(id==5.){a*=.09;b*=.09;spread=vec2(col,row)*1.7;lift=1.2+row*1.65;}
    if(id==6.){spread*=sin(10.*t)*1.3;lift=.8+q;}
    if(id==7.){lift=1.+3.8*q;spread*=.8;}
    if(id==8.){spread*=1.25;lift+=.5;}
    if(id==9.){a=t*twist;lift=1.9+q;}
    if(id==10.){spread.y*=.5;local.x*=.55;lift=2.+row;}
    if(id==11.){lift+=2.2;spread=spin(t*10.)*spread;}
    if(id==12.){a*=.48;lift+=1.3*abs(row);}
    if(id==13.){spread*=1.3;lift=.85+2.5*q;}
    vec3 center=contact(pivot,1.);
    local.xy=spin(b)*local.xy;local.yz=spin(a)*local.yz;
    n.xy=spin(b)*n.xy;n.yz=spin(a)*n.yz;
    local*=1.-smoothstep(.36+.24*r,1.,u);
    vec3 piece=center+local;
    p.y=0.;
    vec2 across=id==5.?vec2(1.,0.):vec2(-dir.y,dir.x);
    if(id==5.)dir=vec2(0.,1.);
    p.xz+=piece.xz+travel*(power*dir+fan*(across*spread.x+dir*spread.y*.54));
    float y=piece.y+lift*t-12.*t*t;
    p.y=max(.036,y)+.094*max(0.,sin(-y*4.))*step(y,0.)*(1.-u);
    vNormal=n;vPaint=paint;
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  }`;
  const bodyFS=frag+`
    uniform sampler2D skin;
    void main(){
      vec3 n=normalize(vNormal)*(gl_FrontFacing?1.:-1.);
      vec3 paint=TEXTURE;
      float key=dot(n,normalize(vec3(-.53,.84,.34)));
      float rim=pow(1.-abs(dot(n,normalize(vec3(-.54,.64,.54)))),3.);
      float heat=.4*exp(-vAge*16.);
      vec3 rgb=paint*(.79+.29*key);
      if(vId==1.)rgb*=vec3(.88,.49,.26);
      if(vId==13.){
        rgb=mix(rgb,vec3(.29,.64,.82)+vec3(.33,.29,.24)*key,.67);
        rgb+=.52*pow(max(0.,key),10.)+.26*rim;
      }
      gl_FragColor=vec4(rgb+vTint*(heat+.23*rim),1.);
    }`;
  function register(key,mesh,scale){
    const old=sets.get(key);
    if(old){
      room.scene.remove(old.mesh);
      old.mesh.geometry.dispose();old.mesh.material.dispose();
      events.splice(events.indexOf(old),1);
    }
    const m=mesh.material,geo=fractureSurface(T,mesh.geometry,scale);
    const skin=m.map?'texture2D(skin,vUv).rgb':'pow(max(vPaint,vec3(0.)),vec3(.455))';
    sets.set(key,batch(key,geo,8,bodyVS,bodyFS.replace('TEXTURE',skin),false,m.map));
  }
  // Solid fragments and sparks use a single small batch regardless of species.
  const chipVS=common+`
    float r=hash(impulse.w),q=hash(impulse.w+7.);
    vec3 size=vec3(1.,.48,.12);
    if(id==1.||id==7.)size=vec3(.7+.29*position.y,1.25,.7+.29*position.y);
    if(id==4.||id==5.||id==12.)size=vec3(1.,.88,.13);
    if(id==6.||id==10.)size=vec3(.21,1.65,.12);
    if(id==9.)size=vec3(1.7,.24,.26);
    if(id==11.)size=vec3(1.22,.63,.08);
    if(id==13.)size=vec3(.47,1.68,.54);
    float a=twist*t+q*6.;
    float floorTime=(power+sqrt(power*power+48.*p.y))/24.;
    float land=max(0.,t-floorTime);
    float fly=min(t,floorTime)+.31*land;
    p.xz+=dir*(1.-exp(-3.2*fly))*.3125;
    p.y=land>0.?.034+max(0.,land*(1.28-9.*land)) : max(.034,p.y+t*(power-12.*t));
    vec3 v=position*size*impulse.z*(1.-smoothstep(.64,1.,u));
    if(id==9.)v.yz*=position.x>0.?.14:1.;
    if(id==13.){v.xz*=position.y>.0?.10:1.;v.x+=v.y*(q-.5)*.44;}
    float b=land>0.?1.57:a*.73;
    v.xy=spin(a)*v.xy;v.yz=spin(b)*v.yz;
    vec3 n=normal;n.xy=spin(a)*n.xy;n.yz=spin(b)*n.yz;
    vNormal=n;
    gl_Position=projectionMatrix*viewMatrix*vec4(p+v,1.);
  }`;
  const chipFS=frag+`
    void main(){
      vec3 n=normalize(vNormal);
      float key=.8+.32*dot(n,normalize(vec3(-.52,1.,.43)));
      vec3 color=vTint*key;
      if(vId==5.||vId==12.){
        if(vUv.y>.76)color*=.5;
        else if(vUv.x>.18&&vUv.x<.82&&fract(vUv.y*5.)<.19)color*=.73;
      }
      if(vId==9.)color*=.89+.11*cos(34.*vUv.y+sin(vUv.x*5.));
      if(vId==4.)color=mix(color,vec3(.14,.31,.44),.42*step(.5,fract(vUv.y*4.)));
      if(vId==4.||vId==10.)color+=vec3(.33,.4,.44)*exp(-5.*vAge);
      if(vId==13.){
        color=mix(vec3(.09,.35,.59),vTint,smoothstep(.43,1.1,key));
        color+=.46*smoothstep(.83,.97,vUv.y)+.29*exp(-11.*vAge);
      }
      if(vId==1.||vId==7.){
        vec3 eye=mat3(viewMatrix)*n;
        float rim=pow(1.-abs(eye.z),2.);
        float glint=pow(max(0.,dot(eye,normalize(vec3(-.26,.54,.82)))),18.);
        color*=.84+.52*eye.y;
        color+=vec3(1.,.56,.17)*(.6*rim+.31*smoothstep(.46,.93,eye.y));
        color+=vec3(1.,.98,.8)*glint;
      }
      gl_FragColor=vec4(color,1.);
    }`;
  const chips=batch('debris',new T.BoxGeometry(1,1,1),340,chipVS,chipFS);
  const spray=batch('splash',new T.SphereGeometry(.5,8,6),164,chipVS,chipFS);
  const marks=batch('residue',new T.PlaneGeometry(1,1),60,common+`
    vec2 v=position.xy*impulse.z*(.62+.38*smoothstep(0.,.086,t));
    p.xz+=spin(impulse.w)*v;
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  }`,frag+`
    void main(){
      vec2 v=vUv*2.-1.;
      float r=length(v),a=atan(v.y,v.x)+vSeed;
      float f=1.-smoothstep(.47,1.,vLife);
      float noise=sin(7.*a+2.*sin(4.*a))*.115+cos(13.*a)*.061+sin(26.*a)*.035;
      float liquid=1.-smoothstep(.54+noise,.58+noise,r);
      float alpha=.48*exp(-5.5*r*r);
      vec3 c=vec3(.09,.07,.14);
      if(vId==1.||vId==7.){
        float fleck=length(vec2((r-.76-.12*cos(9.*a))*1.7,fract(2.23*a)-.5));
        alpha=max(alpha,.75*max(liquid,1.-smoothstep(.048,.07,fleck)));
        c=mix(vec3(.21,.085,.046),vTint,.13+.26*liquid+.13*sin(a));
        c+=.28*liquid*smoothstep(.46+noise,.54+noise,r)*max(0.,sin(a));
      }else if(vId==13.||vId==4.||vId==10.){
        float vein=abs(sin(4.5*a+sin(r*19.)*.27+r*1.6));
        alpha+=.72*(1.-smoothstep(.015,.095,vein))*(1.-smoothstep(.25,.84+noise,r));
        c=mix(c,vTint,.78);
      }else if(vId==9.){
        float scrape=abs(sin(23.*v.y+v.x*.82));
        alpha+=.5*exp(-scrape*5.)*(1.-smoothstep(.07,.34,abs(v.y)))*(1.-smoothstep(.35,1.,abs(v.x)));
      }else if(vId==3.||vId==5.||vId==12.){
        float d=max(abs(v.x),abs(v.y)*1.48);
        float edge=1.-smoothstep(.03,.055,abs(d-.62));
        float lines=1.-smoothstep(.02,.035,abs(fract(v.x*5.)-.5));
        alpha+=.61*edge+(d<.6?.35*lines:0.);
        c=vTint*.46;
      }
      if(alpha*f<.02)discard;
      gl_FragColor=vec4(c,alpha*f);
    }`,true);
  // A short luminous core and directional filaments. Keep the centre clear
  // after the strike so warning telegraphs and the next target remain visible.
  const flare=batch('spark',new T.PlaneGeometry(1,1),80,common+`
    vec4 eye=viewMatrix*vec4(p,1.);
    eye.xy+=spin(impulse.w)*position.xy*impulse.z*(.51+.49*smoothstep(0.,.48,u));
    eye.z+=.12;
    gl_Position=projectionMatrix*eye;
  }`,frag+`
    void main(){
      vec2 v=vUv*2.-1.;
      float d=length(v),a=atan(v.y,v.x);
      float core=exp(-d*d*32.);
      float fall=1.-smoothstep(.08,1.,vLife);
      float l=exp(-d*d*5.)*.32;
      if(vId==10.||vId==4.){
        float bolt=sin(3.5*a+3.*d+sin(31.*d+vSeed)*.47+sin(71.*d)*.12);
        l+=1.5*exp(-abs(bolt)*(8.+d*17.))*(1.-smoothstep(.4,.92,d));
      }else if(vId==6.||vId==8.||vId==11.){
        l+=.78*exp(-abs(d-.35-.46*vLife)*49.);
        l+=.39*exp(-abs(d-.17-.43*vLife)*43.);
      }else if(vId==5.||vId==3.){
        l+=exp(-abs(v.y)*52.)*(1.-smoothstep(.14,.92,abs(v.x)));
      }else{
        float streak=abs(sin(a*3.+sin(5.*a+vSeed)*.26));
        l+=exp(-streak*(7.+d*31.))*(1.-smoothstep(.1,.57+.25*sin(a*4.),d));
      }
      gl_FragColor=vec4(mix(vTint,vec3(1.,.98,.89),core),clamp((l+core)*fall,0.,1.));
    }`,true);
  flare.mesh.material.blending=T.AdditiveBlending;
  const contactMatrix=new T.Matrix4(),scaleAxis=new T.Vector3();
  const ink=new T.Color(),white=new T.Color(1,.92,.77);
  const swatches={bill:0xf5deb2,spamCall:0x344666,snackAttack:0xff92af,lateFee:0xd76853,
    backTwinge:0xefb079,officeGossip:0x54a38c,threeAmThought:0xb695cf,mathWorksheet:0xffffff,
    calendarInvite:0xe79378,groupChat:0x62e3c2,partyGuest:0x6a83aa};
  const hue=new T.Color();
  let frameCount=0;
  function burst(b,count=1,boss=false){
    const frozen=b.holdKind==='frost'&&b.hold>0&&b.holdBorn===b.born;
    const s=style(b.finisher),id=s[0],c=hue.setHex(s[1]);
    const x=b.px??b.x,z=b.pz??b.z,size=boss?1.75:Math.min(1.45,b.size||1);
    const seq=++sequence,angle=seq*2.39996;
    const dx=b.hitX||b.hitZ?b.hitX:Math.sin(angle),dz=b.hitX||b.hitZ?b.hitZ:Math.cos(angle);
    const body=sets.get(b.kind)||sets.get('bill');
    const tier=room.particleTier||0,quiet=prefs.motion,lean=room.phone&&(room.lightPhone||tier>0);
    // Preserve each finisher but keep shreds off the player's feet while
    // a boss has the floor. This also bounds particles on a mass clear.
    const focus=!boss&&room.living?.focus;
    const small=++frameCount>(focus?1:tier===2?1:lean?2:room.phone?4:7);
    const wet=id===1||id===7;
    if(!boss&&!quiet&&!small&&body){
      // Carry the final lean, squish, yaw and recoil into every cut piece.
      contactMatrix.makeRotationY(b.face||0).scale(scaleAxis.setScalar(size));
      pose(b,contactMatrix,ink.setScalar(1));
      const m=contactMatrix.elements;
      for(let j=0;j<3;j++)body.attrs[4+j].setXYZW(body.head,m[j],m[j+4],m[j+8],m[j+12]);
      put(body,x,0,z,id===11?.62:id===3?.31:.45,dx,dz,size,seq%83,c,s,s[5],s[6],s[7]);
    }
    if(!focus&&(!small||wet))put(marks,x,.028+.0003*(seq%12),z,wet?1.18:.57,dx,dz,(wet?1.68:1.31)*size,id===9?Math.atan2(dz,dx):angle%6.28,c,s,0,0,0);
    if(!focus&&!quiet&&!small)put(flare,x,.62*size,z,id===10||id===4?.24:.154,dx,dz,(id===10?2.45:1.75)*size,angle%6.28,c,s,0,0,0);
    const total=focus?(small?1:3):quiet?3:tier===2?(boss?14:small?1:4):small?(lean?1:4):boss?28:lean?6:count>8?7:id===13||wet?15:10;
    for(let i=0;i<total;i++){
      const k=seq*17+i,a=k*2.39996,r=.5+.5*Math.sin(k*83.3),q=.5+.5*Math.cos(k*37.7);
      const speed=(quiet?.55:1)*(1.2+r*1.9)*s[7];
      const push=quiet?0:s[5]*(id===9?1.5:.84);
      let vx=speed*Math.cos(a),vz=speed*Math.sin(a);
      if(id===5||id===10){vx=(i%3-1)*3.3;vz=(Math.floor(i/3)%3-1)*3.3;}
      if(id===11){vx=-Math.sin(a)*2.4;vz=Math.cos(a)*2.4;}
      if(id===9){vx*=.47;vz*=.47;}
      const vy=quiet?.3:id===3?.48+q:1.1+q*3.35+(id===7||id===11?1.3:0);
      const length=(quiet?.28:.47)+.23*r;
      const scale=(small?.78:1)*size*(.072+.125*q)*(id===13?1.15:1);
      ink.setHex(swatches[b.kind]||0xf5dbb0);
      if(wet)ink.setHex(i%3===0?0xffbf70:id===1?0x75321c:0xbc422e);
      else if(id===12)ink.setHex(i%3===0?0xffab85:0xffeb64);
      else if(frozen||id===13)ink.setHex(i%3===0?0xe8ffff:0x75cfff);
      else if(i%4!==0)ink.copy(i%3?c:white);
      const crystal=frozen&&!wet&&i%2===0;
      put(wet?spray:chips,x+.19*size*Math.cos(a),(.23+.53*r)*size,z+.19*size*Math.sin(a),
        length,vx+dx*push,vz+dz*push,scale,k%811,ink,crystal?style('thermo'):s,vy,(i%2?1:-1)*(9+q*13),0);
    }
  }
  function tick(dt){
    clock.value+=dt;frameCount=0;
    for(const b of events){
      b.mesh.visible=b.end>clock.value;
      if(!b.mesh.visible)b.head=b.mesh.geometry.instanceCount=0;
      if(!b.dirty)continue;
      for(const a of b.attrs)a.needsUpdate=true;
      b.dirty=false;
    }
  }
  // Match the same lit liquid and irregular floor print as Cold Brew,
  // without the weapon flash or a second enemy defeat.
  function spill(x,y,z,dx,dz,landed,paint=true){
    const s=style('coffee'),seq=++sequence;
    if(landed&&paint)put(marks,x,.029+.0004*(seq%7),z,5.6,dx,dz,1.17,seq%6,hue.setHex(s[1]),s,0,0,0);
    for(let j=0;j<(landed?12:4);j++){
      const k=seq*13+j,a=k*2.39996,r=.54+.46*Math.cos(k*31);
      ink.setHex(j%4?0x703018:0xef9347);
      put(spray,x,y,z,landed?.47:.64,dx+Math.cos(a)*(1+r*2),dz+Math.sin(a)*(1+r*2),
        .048+r*.079,k%811,ink,s,landed?1.2+1.9*r:.5+r,12+r*6,0);
    }
  }
  return {register,burst,spill,tick};
}
