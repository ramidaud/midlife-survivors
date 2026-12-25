// Step 4. Three outlined solid batches plus one shared sprite sheet.
// All geometry, texture, hit records and transform scratch live for the run.
window.createWeaponFX=function(room,rig,h,effects) {
  const pitch=Math.sin(OFFICE.view.elevation*Math.PI/180);
  const T=THREE, {scene,camera,col,toonSteps}=room, tau=Math.PI*2;
  // Dec 16: the hero model can change on the title, so find the cup socket on the current one.
  let mugRoot=null, mugAt=null; const hand=new T.Vector3();
  const mug={getWorldPosition(v){if(mugRoot!==rig.root){mugRoot=rig.root;mugAt=rig.root.getObjectByName('MugSocket')||rig.root;}return mugAt.getWorldPosition(v);}};
  const lighting=room.combatLight=createOfficeLightFX(room),{light}=lighting;
  const dummy=new T.Object3D(), mat=new T.Matrix4();
  const ink=0x10142a, cream=0xfff0cf, orange=0xef9347, mint=0x88bfaf;
  const batches=[];
  function batch(geo,material,n) {
    const m=new T.InstancedMesh(geo,material,n);
    m.instanceMatrix.setUsage(T.DynamicDrawUsage);
    m.name='Weapon FX'; m.frustumCulled=false; m.count=0;
    scene.add(m); batches.push(m);
    return m;
  }
  // Bake the buttons and grid lines into the face geometry once.
  function model(parts,n) {
    const vertices=[], normals=[], colors=[];
    for (const [color,x,y,z,w,l,d,round] of parts) {
      const g=round?new T.IcosahedronGeometry(.5,1):new T.BoxGeometry().toNonIndexed();
      g.scale(w,l,d); g.translate(x,y,z);
      vertices.push(...g.attributes.position.array); normals.push(...g.attributes.normal.array);
      const c=col(color);
      for (let i=0;i<g.attributes.position.count;i++) colors.push(c.r,c.g,c.b);
      g.dispose();
    }
    // Bake the 1.12x back-face outline into each solid. Same silhouette,
    // three fewer draws when coffee, remote and spreadsheet are all active.
    const edge=col(ink);
    for(let i=vertices.length-3;i>=0;i-=3){
      vertices.push(vertices[i]*1.12,vertices[i+1]*1.12,vertices[i+2]*1.12);
      normals.push(-normals[i],-normals[i+1],-normals[i+2]);
      colors.push(edge.r,edge.g,edge.b);
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    g.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    const solid=batch(g,new T.MeshToonMaterial({vertexColors:true,gradientMap:toonSteps}),n);
    return function(x,y,z,a,tilt,w,l) {
      dummy.position.set(x,y,z); dummy.quaternion.copy(camera.quaternion);
      dummy.rotateZ(a); dummy.rotateX(tilt);
      dummy.scale.set(w,l,1); dummy.updateMatrix(); solid.setMatrixAt(solid.count++,dummy.matrix);
    };
  }
  const drop=model([[orange,0,0,0,.34,.25,.26,true],[cream,-.04,.058,.101,.125,.055,.04,true]],OFFICE.projectileCap);
  const remote=model([[0x303750,0,0,0,.275,.56,.095],[0xc45c4b,-.055,.19,.05,.068,.066,.02],
    [0x69bab3,.052,.19,.05,.068,.066,.02],
    [cream,0,.071,.05,.17,.113,.02],[0x303750,0,.071,.065,.08,.052,.02],
    [mint,0,-.19,.05,.16,.04,.02],
    ...Array.from({length:6},(_,i)=>[0xb8c0d4,(i%3-1)*.068,-.04-.065*Math.floor(i/3),.05,.042,.042,.02])],24);
  const cell=model([[0x3e7775,0,0,0,.39,.32,.05],[mint,0,.105,.03,.34,.055,.02],
    ...Array.from({length:4},(_,i)=>[i===3?mint:cream,i%2?.087:-.087,i<2?.01:-.087,.03,.145,.07,.02])],12);

  const sheet=document.createElement('canvas'), ctx=sheet.getContext('2d');
  sheet.width=sheet.height=1024;
  const palette=['#e48d50','#dbc474','#88bfaf','#b8c0d4','#83b69e','#ab9ccc'];
  const coffee=0,joke=1,no=2,tv=3,grid=4,pod=5,ha=6,word=7,wave=8,star=9,chip=10,bean=11;
  const ids={coffee,joke,no,remote:tv,cell:grid,pod};
  const dark='#10142a', paper='#fff0cf';
  function stroke(color,width) {ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();}
  function fill(color) {ctx.fillStyle=color;ctx.fill();}
  for (let i=0;i<12;i++) {
    ctx.save(); ctx.translate(128+256*(i%4),128+256*Math.floor(i/4));
    ctx.lineJoin=ctx.lineCap='round';
    // The remote's old muzzle ring is unused in the grown renderer.
    if(i===tv&&new URLSearchParams(location.search).get('fx')!=='old'){
      ctx.beginPath();ctx.moveTo(-75,66);ctx.quadraticCurveTo(-108,66,-108,26);
      ctx.lineTo(-108,-42);ctx.quadraticCurveTo(-108,-87,-65,-87);
      ctx.lineTo(65,-87);ctx.quadraticCurveTo(108,-87,108,-42);
      ctx.lineTo(108,24);ctx.quadraticCurveTo(108,66,66,66);
      ctx.lineTo(1,66);ctx.lineTo(-52,104);ctx.lineTo(-49,66);ctx.closePath();
      const enamel=ctx.createLinearGradient(0,-87,0,68);
      enamel.addColorStop(0,'#ff9260');enamel.addColorStop(.37,'#e75539');enamel.addColorStop(1,'#a52c30');
      stroke(dark,23);fill(enamel);stroke(paper,7);
      ctx.beginPath();ctx.moveTo(-81,-49);ctx.quadraticCurveTo(-77,-67,-57,-67);ctx.lineTo(-15,-67);stroke('#ffd6a3',9);
      for(const x of [-56,0,56]){
        ctx.beginPath();ctx.arc(x,-2,18,0,tau);fill('#892536');
        ctx.beginPath();ctx.arc(x,-10,16,0,tau);fill(paper);
      }
    } else if (i<6) {
      if(i===joke)ctx.setLineDash([14,15]);
      ctx.beginPath(); ctx.arc(0,0,110,0,tau); stroke(dark,15); stroke(palette[i],9);
      ctx.setLineDash([]);
      ctx.beginPath(); ctx.arc(0,0,111,3.5,5.2); stroke(paper,4);
    } else if (i===ha||i===word) {
      ctx.font='100px Silkscreen'; ctx.textAlign='center'; ctx.textBaseline='middle';
      ctx.transform(1,0,-.12,1.36,0,0);
      const t=i===ha?'HA!':'NO.';
      ctx.lineWidth=21; ctx.strokeStyle=dark; ctx.strokeText(t,0,5,207);ctx.strokeText(t,0,0,207);
      ctx.fillStyle=i===ha?palette[joke]:palette[no];ctx.fillText(t,0,0,207);
    } else if (i===wave) {
      for (let j=0;j<3;j++) {
        ctx.beginPath(); ctx.arc(-113,0,65+j*65,-.58,.58);
        stroke(dark,36);stroke(palette[pod],24);stroke(paper,8);
      }
    } else if (i===star) {
      ctx.beginPath();
      for (let j=0;j<16;j++) {
        const r=j%2?37:j%4?78:111;
        ctx.lineTo(r*Math.cos(j*tau/16),r*Math.sin(j*tau/16));
      }
      ctx.closePath(); stroke(dark,16);fill(paper);
    } else if(i===chip){
      ctx.beginPath();ctx.moveTo(-80,-105);ctx.lineTo(32,-105);ctx.lineTo(82,-55);
      ctx.lineTo(82,106);ctx.lineTo(-80,106);ctx.closePath();stroke(dark,22);fill(paper);
      ctx.beginPath();ctx.moveTo(32,-104);ctx.lineTo(32,-55);ctx.lineTo(82,-55);
      stroke(dark,9);fill('#edab69');
      ctx.fillStyle=dark;ctx.fillRect(-58,-79,68,13);ctx.fillRect(-58,-52,48,9);
      ctx.beginPath();ctx.arc(15,31,58,0,tau);fill('#ed3825');stroke('#ac2c32',7);
      for(const j of [-1,1]){
        ctx.beginPath();ctx.moveTo(15-26*j,5);ctx.lineTo(15+26*j,57);stroke('#ffffff',19);
      }
    } else {
      ctx.beginPath();ctx.ellipse(0,0,102,75,0,0,tau);
      stroke(dark,23);fill(palette[coffee]);
      ctx.beginPath();ctx.moveTo(-57,-34);ctx.lineTo(1,-43);stroke(paper,21);
    }
    ctx.restore();
  }
  // Grown look is the default (Dec 15, Rami). ?fx=old shows the previous look.
  const grown=new URLSearchParams(location.search).get('fx')!=='old'
    ? createGrownFX(room,h,effects,ctx,sprite) : null;
  const texture=new T.CanvasTexture(sheet);
  // Ben's Floppy Disk (Dec 25). Painted into the last free atlas cell once the picture loads.
  const floppy=15,floppyArt=new Image();
  floppyArt.onload=()=>{ctx.save();ctx.clearRect(768,768,256,256);ctx.drawImage(floppyArt,768,768,256,256);ctx.restore();texture.needsUpdate=true;};
  floppyArt.src='../../assets/weapons/floppy-disk-'+(room.phone?'128':'256')+'-v1.png';
  // Allow two sprites per pickup (including glints), plus marks, flight and debris.
  const capacity=grown?4*OFFICE.spawn.max+1024:512, plane=new T.PlaneGeometry(1,1);
  const tile=new T.InstancedBufferAttribute(new Float32Array(capacity*3),3).setUsage(T.DynamicDrawUsage);
  plane.setAttribute('tile',tile);
  const sprites=batch(plane,new T.ShaderMaterial({
    uniforms:{atlas:{value:texture}},transparent:true,depthWrite:false,
    vertexShader:`attribute vec3 tile;
      varying vec3 st;
      void main(){
        st=vec3((tile.xy+0.02+uv*0.96)*0.25,tile.z);
        ${grown?'if(tile.x>=4.) st.xy=(tile.xy-vec2(4.,0.)+.04+uv*.92)*.125;':''}
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader:`uniform sampler2D atlas;
      varying vec3 st;
      void main(){
        vec4 c=texture2D(atlas,st.xy);
        gl_FragColor=vec4(c.rgb,c.a*st.z);
      }`
  }),capacity);
  sprites.renderOrder=12;
  function sprite(id,x,y,z,size,a=0,alpha=1,floor=false,height=size) {
    const i=sprites.count;
    if (i>=capacity) return;
    // x >= 4 flags half-size tiles. Their 8x8 coordinates start at (6,1).
    if (id>=16) tile.setXYZ(i,4+6+id%2,id<18?1:0,alpha);
    else tile.setXYZ(i,id%4,3-Math.floor(id/4),alpha);
    if (floor) mat.makeRotationX(-Math.PI/2);
    else mat.makeRotationFromQuaternion(camera.quaternion);
    if (a) mat.multiply(dummy.matrix.makeRotationZ(a));
    mat.scale(dummy.scale.set(size,height,1)); mat.setPosition(x,y,z);
    sprites.setMatrixAt(i,mat); sprites.count++;
  }
  const pool=Array.from({length:320},()=>({id:0,x:0,y:0,z:0,t:0,life:0,size:0}));
  let cursor=0,time=0;
  function emit(id,x,y,z,size,life) {
    const p=pool[cursor]; cursor=(cursor+1)%pool.length;
    p.id=id;p.x=x;p.y=y;p.z=z;p.size=size;p.life=life;p.t=0;
  }
  // One reserved word per pulse, independent of the number of contacts.
  const big=[{t:1,id:joke},{t:1,id:no}];
  let fired=-1,direction=0;
  function fire(kind,radius,aim) {
    if(kind==='coffee'){fired=time;direction=aim;}
    const id=ids[kind];
    if (grown && grown.fire(kind,radius) && kind!=='no') return;
    if (!radius) return emit(id,0,0,0,.49,.13);
    const b=big[id-1];
    b.x=h.x;b.z=h.z;b.r=radius;b.t=0;
  }
  function hit(kind,x,z,dx,dz) {
    const id=ids[kind];
    if (grown && grown.hit(kind,x,z,dx,dz)) return;
    if(id===tv){
      for(let j=0;j<3;j++)emit(star,x+.13*(j-1),.79+.12*(j%2),z,.23,.13+j*.025);
    }else emit(id,x,.78,z,.62,.17);
    if (id===joke || id===no || id===pod) return;
    const speed=id===coffee?.86:2.3;
    for (let i=0;i<3;i++) {
      const a=time+i*tau/3;
      effects.fragment(kind,x,z,dx*.35+speed*Math.cos(a),dz*.35+speed*Math.sin(a),i/3);
    }
  }
  function tick(dt) {
    time+=dt;
    if (grown) grown.tick(dt);
    for (let i=0;i<pool.length;i++) if (pool[i].t<pool[i].life) pool[i].t+=dt;
    big[0].t+=dt; big[1].t+=dt;
  }
  function blast(b) {
    if (b.t>=.32) return;
    const t=Math.min(1,b.t/.23),d=2.22*b.r*(1-(1-t)**3);
    const calm=document.body.classList.contains('calm');
    if(t<1){
      const size=b.r*2.16;
      light(b.id===joke?0:1,b.x,.08,b.z,size,size,0,t,(calm?.6:1)*(1-t*t),true);
    }
  }
  let cold=true;
  function draw(shots) {
    for (let i=0;i<batches.length;i++) batches[i].count=0;
    // Warm the real batches on the first behind-curtain draw.
    if (cold) {
      cold=false;
      drop(0,0,0,0,0,1,1); remote(0,0,0,0,0,1,1); cell(0,0,0,0,0,1,1);
      sprite(coffee,0,0,0,1);
    }
    lighting.begin();
    if (grown) grown.draw(shots);
    mug.getWorldPosition(hand);
    // Lift the firing spark towards the lens so it clears the cup rim.
    hand.addScaledVector(dummy.position.setFromMatrixColumn(camera.matrixWorld,2),.32);
    const calm=document.body.classList.contains('calm');
    if(!calm&&time-fired<.095){
      const t=(time-fired)/.095,dx=Math.sin(direction),dz=Math.cos(direction);
      const a=Math.atan2((dx-dz)*pitch,dx+dz);
      light(5,hand.x+dx*.15,hand.y+.04,hand.z+dz*.15,.99,.73,a,t,1-t);
    }
    for (let i=0;i<pool.length;i++) {
      const p=pool[i],t=p.t;
      if (t>=p.life) continue;
      const f=t/p.life;
      if(grown){
        if(p.y&&p.id!==joke)light(5,p.x,p.y,p.z,.68,.49,t,t,.7*(1-f));
        continue;
      }
      if (!p.y) sprite(p.id,hand.x,hand.y+.12,hand.z,p.size*(.55+.5*f),0,1-f*f);
      else sprite(p.id,p.x,p.y,p.z,p.size*(.25+f),0,1-f);
    }
    const office=room.living;
    // The four stamps reach the outer ends of the marked lanes on the hit frame.
    if(office?.fight?.index===3)for(const lane of office.hazards){
      if(office.clock<lane.start)continue;
      const t=calm?.68:Math.min(1,(office.clock-lane.start)/(lane.at-lane.start));
      const r=lane.w*(t-.5);
      sprite(grown?word:chip,lane.x+Math.cos(lane.angle)*r,.64,lane.z+Math.sin(lane.angle)*r,
        lane.fired?.68:.55,calm?0:.21*Math.sin(9*t));
    }
    for(const p of h.bossPapers||[]){
      sprite(chip,p.x,.82,p.z,.59,calm?0:.31*Math.sin(p.age*9));
      sprite(star,p.x-p.dx*.055,.82,p.z-p.dz*.055,.29);
    }
    // Group Chat shares the existing atlas and sprite draw.
    for (let i=0;i<h.pings.length;i++) {
      const p=h.pings[i];
      if(p.left<=0)continue;
      const a=Math.atan2((p.dx-p.dz)*pitch,p.dx+p.dz);
      if(!calm){
        const d=.19/(Math.hypot(p.dx,p.dz)||1);
        light(4,p.x-p.dx*d,.81,p.z-p.dz*d,.59,.19,a,0,.7,false,1);
      }
      const spin=calm?0:p.audit?.24*Math.sin(p.left*10):.12*Math.sin(a);
      if(!room.workshopArt.put(p.audit?'letter':'chat',p.x,.82,p.z,.54,-.76,-.785,spin))
        sprite(grown&&!p.audit?tv:chip,p.x,.82,p.z,.52,spin);
    }
    blast(big[0]); blast(big[1]);
    for (let i=0;i<shots.length;i++) {
      const p=shots[i],k=p.kind;
      if (!k || (grown && (k==='coffee'||k==='cell'))) continue;
      const a=Math.atan2((p.dx-p.dz)*pitch,p.dx+p.dz), t=p.age;
      let y=.78+.032*Math.sin(t*12+i);
      // Drops start at the cup rim and settle to flight height in 0.15 s.
      if (p.y0 && t<.15) y+=(p.y0-.78)*(1-t/.15)**2;
      if (k==='cell') {
        const size=(h.pivotTable?1.35:1)*(.5+.5*Math.min(1,t*9));
        cell(p.x,y,p.z,.16*Math.sin(t*5+i),.24*Math.cos(t*6+i),size,size);
        sprite(star,p.x-p.dz*.24,y,p.z+p.dx*.24,.13,3*t,.63);
      } else if (k==='remote') {
        const size=h.smartTv?1.34:1.04;
        const spin=calm?0:(p.back?-1:1)*t*7;
        if(h.who==='coldWarCowboy')sprite(floppy,p.x,y,p.z,.39*size,spin);
        else if(!room.workshopArt.put('remote',p.x,y,p.z,.56*size,-.72,-.785,spin))
          remote(p.x,y,p.z,spin,0,size,size);
        const d=p.back?1:-1;
        if(!calm)light(4,p.x+d*p.dx*.48,y,p.z+d*p.dz*.48,1.13,.36,a+(p.back?Math.PI:0),t,.94,false,1);
      } else if (k==='pod') {
        light(2,p.x,y,p.z,.78,h.bingeMode?1.36:1.05,a,t,.98);
      } else {
        const stretch=.06*Math.sin(t*23);
        drop(p.x,y,p.z,a,0,1.06+stretch,1-stretch);
        for (let j=1;j<=3;j++) sprite(bean,p.x-j*p.dx*.17,y+.045*j,p.z-j*p.dz*.17,.28-.058*j,a);
      }
    }
    tile.needsUpdate=true;
    for (let i=0;i<batches.length;i++) {
      const m=batches[i];m.visible=m.count>0;
      if (m.visible) m.instanceMatrix.needsUpdate=true;
    }
  }
  return {fire,hit,tick,draw,end:lighting.end};
};


// All translucent shot edges, arcs and reflections share one instanced draw.
// Work in eye space for signal waves and on the ground plane for range marks.
function createOfficeLightFX(room){
  const T=THREE,max=520,quad=new T.PlaneGeometry(1,1);
  const data=new T.InstancedBufferAttribute(new Float32Array(max*4),4).setUsage(T.DynamicDrawUsage);
  quad.setAttribute('effect',data);
  // Dec 25: softer rings (less hard outline, more haze). ?soft=0 brings the crisp rings back for comparison.
  const soft={value:new URLSearchParams(location.search).get('soft')==='0'?0:1};
  const mat=new T.ShaderMaterial({uniforms:{soft},transparent:true,depthWrite:false,vertexShader:`
    attribute vec4 effect;
    varying vec2 v;
    varying vec4 fx;
    void main(){
      v=uv*2.-1.;fx=effect;
      gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);
    }`,fragmentShader:`
    uniform float soft;
    varying vec2 v;
    varying vec4 fx;
    void main(){
      float id=fx.x,t=fx.y,r=length(v),a=atan(v.y,v.x);
      float line=0.,haze=0.;
      vec3 tint=vec3(.99,.56,.13);
      if(id<1.5){
        // Wavefront with a fine continuous edge, a soft inside and moving ticks.
        if(id>0.5)tint=vec3(.13,.96,.8);
        float d=abs(r-.926);
        float scallop=smoothstep(.53,.75,cos(a*6.));
        line=exp(-d*111.)*(.14+.55*scallop);
        haze=.17*exp(-d*20.);
      }else if(id<2.5){
        // Violet compression front. The gaps between lobes stay clear.
        tint=vec3(.65,.35,1.);
        float arc=v.x+v.y*v.y*.64;
        float edge=(1.-smoothstep(.34,1.,abs(v.y)))*(1.-smoothstep(.75,1.,abs(v.x)));
        float d=min(abs(arc-.64),min(abs(arc-.065),abs(arc+.50)));
        line=exp(-d*34.)*edge;
        haze=exp(-d*6.6)*edge*.79;
      }else if(id<3.5){
        // A hot wire connects the real contact points with a splitting strand.
        tint=vec3(1.,.71,.12);
        float l=max(0.,1.-v.x*v.x);
        float y=v.y+l*(.17*sin(13.*v.x+t*16.)+.105*sin(29.*v.x-t*9.)+.052*sin(61.*v.x));
        float fork=abs(y+.35*l+.1*sin(v.x*18.)*l);
        line=exp(-abs(y)*36.)+.67*exp(-fork*51.)*l;
        haze=.73*exp(-abs(y)*5.)+.32*exp(-abs(v.x+1.-2.*t)*6.)*l;
      }else if(id<4.5){
        // Thin wake, brightest at the head.
        tint=fx.w<.5?vec3(.98,.38,.06):fx.w<1.5?vec3(.31,.71,1.):vec3(.16,.92,.54);
        float taper=smoothstep(-1.,.95,v.x);
        line=exp(-abs(v.y)*16.)*taper;
        haze=exp(-abs(v.y)*4.)*taper*.85;
      }else if(id<5.5){
        tint=vec3(1.,.48,.08);
        line=exp(-r*r*21.)+.83*exp(-abs(v.y)*51.)*(1.-abs(v.x));
        haze=.81*exp(-r*r*5.);
      }else if(id<6.5){
        tint=vec3(.16,.86,1.);
        float rim=1.-smoothstep(.94,.995,r);
        line=exp(-abs(r-.91)*111.)+.52*exp(-abs(r-.758)*98.)*max(0.,sin(a*6.));
        haze=rim*(.04+.47*pow(min(1.,r),6.))+.53*exp(-length(v-vec2(-.4,.67))*7.);
      }else{
        tint=id<7.5?vec3(.26,.74,1.):id<8.5?vec3(.74,.42,1.):vec3(1.,.6,.21);
        // Friendly ranges read as six short enamel inlays, with a soft wash.
        float d=abs(r-.925);
        float segment=smoothstep(.49,.72,cos(a*6.));
        line=exp(-d*102.)*(.11+.61*segment);
        haze=.18*exp(-d*16.)+.043*(1.-smoothstep(.62,.91,r));
      }
      float ln=line*(1.-.58*soft);
      float alpha=fx.z*min(1.,ln+haze*(1.+.7*soft))*(1.-.15*soft);
      if(alpha<.01)discard;
      gl_FragColor=vec4(mix(tint,vec3(1.,.992,.94),min(1.,ln)),alpha);
    }`});
  const mesh=new T.InstancedMesh(quad,mat,max);
  mesh.name='Combat light';mesh.frustumCulled=false;mesh.renderOrder=13;mesh.count=0;
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);room.scene.add(mesh);
  const m=new T.Matrix4(),rot=new T.Matrix4(),size=new T.Vector3();
  function light(type,x,y,z,w,h,angle,t,opacity,floor=false,tone=0){
    if(opacity<=0||mesh.count===max)return;
    if(!floor&&type>=4&&room.clearView.value){
      const e=room.camera.matrixWorldInverse.elements,hero=room.heroFocus.value;
      const dx=x-hero.x,dy=y-hero.y,dz=z-hero.z;
      const u=e[0]*dx+e[4]*dy+e[8]*dz,v=e[1]*dx+e[5]*dy+e[9]*dz;
      if(e[2]*dx+e[6]*dy+e[10]*dz>0)opacity*=.18+.82*Math.min(1,u*u*1.8+v*v);
      if(room.particleTier===2&&type===4)return;
    }
    if(floor)m.makeRotationX(-Math.PI/2);
    else m.makeRotationFromQuaternion(room.camera.quaternion);
    if(angle)m.multiply(rot.makeRotationZ(angle));
    m.scale(size.set(w,h,1));m.setPosition(x,y,z);
    data.setXYZW(mesh.count,type,t,opacity,tone);
    mesh.setMatrixAt(mesh.count++,m);
  }
  // A smooth tapered body with a dark underside, amber transmissive edge and
  // two sharp studio reflections. The long axis follows the flight tangent.
  const geo=new T.SphereGeometry(1,14,10),pos=geo.attributes.position;
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),k=.61+.39*x;
    pos.setXYZ(i,x,pos.getY(i)*k,pos.getZ(i)*k);
  }
  geo.computeVertexNormals();
  const liquid=new T.ShaderMaterial({uniforms:{chilled:{value:0}},vertexShader:`
    varying vec3 n;
    void main(){
      mat3 m=mat3(instanceMatrix);
      vec3 nn=normal/vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2]));
      n=normalize(mat3(viewMatrix)*m*nn);
      gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);
    }`,fragmentShader:`
    varying vec3 n;
    uniform float chilled;
    void main(){
      vec3 N=normalize(n);
      float rim=pow(1.-clamp(N.z,0.,1.),2.);
      float light=smoothstep(-.73,.95,N.y-.23*N.x);
      vec3 c=mix(vec3(.22,.057,.02),vec3(.98,.51,.095),light);
      c+=rim*vec3(.74,.46,.07);
      // Cold Brew keeps an espresso centre inside a frosty turquoise lip.
      c=mix(c,mix(vec3(.055,.24,.3),vec3(.55,1.,.93),light),
            chilled*smoothstep(.055,.35,rim));
      float glint=pow(max(0.,dot(N,normalize(vec3(-.24,.66,.82)))),32.);
      glint+=.89*pow(max(0.,dot(N,normalize(vec3(.55,-.22,.8)))),45.);
      gl_FragColor=vec4(c+glint*vec3(1.1,1.02,.88),1.);
    }`});
  const drops=new T.InstancedMesh(geo,liquid,OFFICE.projectileCap*3);
  drops.frustumCulled=false;drops.name='Liquid coffee';drops.count=0;
  drops.instanceMatrix.setUsage(T.DynamicDrawUsage);room.scene.add(drops);
  const dir=new T.Vector3(),xAxis=new T.Vector3(1,0,0),q=new T.Quaternion();
  function coffee(p,hero,calm){
    liquid.uniforms.chilled.value=hero.coldBrew?1:0;
    const range=hero.range/OFFICE.pixels,dist=p.dist/OFFICE.pixels;
    const origin=(p.y0||.83)-.78,scale=hero.coldBrew?1.12:1;
    for(let j=0;j<(calm||room.particleTier===2?1:room.crossfire||room.particleTier?2:3);j++){
      const d=dist-[0,.28,.49][j];
      if(d<0)break;
      const t=Math.min(1,d/range),y=.78+origin*(1-t)**4+1.27*t*(1-t);
      const dy=(-4*origin*(1-t)**3+1.27*(1-2*t))/range;
      const x=p.x-p.dx*(dist-d),z=p.z-p.dz*(dist-d);
      // Let the spray grow as it clears the hand, so a point-blank fan
      // leaves the face readable. Collision and range use the original shot.
      const e=room.camera.matrixWorldInverse.elements;
      const dx=x-hero.x,dz=z-hero.z,dh=y-1.19;
      const u=e[0]*dx+e[4]*dh+e[8]*dz,v=e[1]*dx+e[5]*dh+e[9]*dz;
      const grow=Math.min(1,.18+u*u*1.32+v*v*.84);
      if(j&&grow<.94)continue;
      const radius=scale*(j===0?.128:j===1?.067:.04)*grow;
      q.setFromUnitVectors(xAxis,dir.set(p.dx,dy,p.dz).normalize());
      m.compose(dir.set(x,y,z),q,size.set(radius*(j?1.35:1.74),radius,radius));
      const roll=Math.atan2((p.dx-p.dz)*.68+dy,p.dx+p.dz)+Math.PI/2;
      if(j||!room.workshopArt.put('drop',x,y,z,3.45*radius,-.76,-.785,roll))
        drops.setMatrixAt(drops.count++,m);
      if(!calm&&room.particleTier!==2&&!j&&(!room.crossfire||dist>1.5)){
        const len=Math.min(d,.83);
        light(4,x-p.dx*len*.5,y-dy*len*.5,z-p.dz*len*.5,len,room.crossfire?.16:.26,Math.atan2((p.dx-p.dz)*Math.sin(OFFICE.view.elevation*Math.PI/180)+dy,p.dx+p.dz),0,.72);
      }
    }
  }
  function begin(){mesh.count=drops.count=0;}
  function end(){
    mesh.visible=mesh.count>0;drops.visible=drops.count>0;
    if(mesh.visible){mesh.instanceMatrix.needsUpdate=true;data.needsUpdate=true;}
    if(drops.visible)drops.instanceMatrix.needsUpdate=true;
  }
  return {light,coffee,begin,end};
}
