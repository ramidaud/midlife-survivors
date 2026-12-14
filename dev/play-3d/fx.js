// Step 4. Three outlined solid batches plus one shared sprite sheet.
// All geometry, texture, hit records and transform scratch live for the run.
window.createWeaponFX=function(room,rig,h) {
  const T=THREE, {scene,camera,col,toonSteps}=room, tau=Math.PI*2;
  const mug=rig.root.getObjectByName('MugSocket'), hand=new T.Vector3();
  const dummy=new T.Object3D(), mat=new T.Matrix4();
  const ink=0x10142a, cream=0xfff0cf, orange=0xef9347, mint=0x6fd9c4;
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
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    g.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    const solid=batch(g,new T.MeshToonMaterial({vertexColors:true,gradientMap:toonSteps}),n);
    const rim=batch(g,new T.MeshBasicMaterial({color:col(ink),side:T.BackSide}),n);
    return function(x,y,z,a,tilt,w,l) {
      dummy.position.set(x,y,z); dummy.quaternion.copy(camera.quaternion);
      dummy.rotateZ(a); dummy.rotateX(tilt);
      dummy.scale.set(w,l,1); dummy.updateMatrix(); solid.setMatrixAt(solid.count++,dummy.matrix);
      dummy.scale.multiplyScalar(1.12); dummy.updateMatrix(); rim.setMatrixAt(rim.count++,dummy.matrix);
    };
  }
  const drop=model([[orange,0,0,0,.34,.25,.26,true],[cream,-.04,.058,.101,.125,.055,.04,true]],20);
  const remote=model([[0x303750,0,0,0,.255,.55,.09],[0xc45c4b,-.055,.19,.05,.068,.066,.02],
    [cream,0,.075,.05,.155,.064,.02], [mint,0,-.18,.05,.16,.04,.02],
    ...Array.from({length:6},(_,i)=>[0xb8c0d4,(i%3-1)*.068,-.02-.077*Math.floor(i/3),.05,.042,.042,.02])],8);
  const cell=model([[0x3e7775,0,0,0,.39,.32,.05],[mint,0,.105,.03,.34,.055,.02],
    ...Array.from({length:4},(_,i)=>[i===3?mint:cream,i%2?.087:-.087,i<2?.01:-.087,.03,.145,.07,.02])],6);

  const sheet=document.createElement('canvas'), ctx=sheet.getContext('2d');
  sheet.width=sheet.height=1024;
  const palette=['#ef9347','#e6c84f','#6fd9c4','#b8c0d4','#83d6a8','#b499ff'];
  const coffee=0,joke=1,no=2,tv=3,grid=4,pod=5,ha=6,word=7,wave=8,star=9,chip=10,bean=11;
  const ids={coffee,joke,no,remote:tv,cell:grid,pod};
  const dark='#10142a', paper='#fff0cf';
  function stroke(color,width) {ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();}
  function fill(color) {ctx.fillStyle=color;ctx.fill();}
  for (let i=0;i<12;i++) {
    ctx.save(); ctx.translate(128+256*(i%4),128+256*Math.floor(i/4));
    ctx.lineJoin=ctx.lineCap='round';
    if (i<6) {
      ctx.beginPath(); ctx.arc(0,0,110,0,tau); stroke(dark,17); stroke(palette[i],12);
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
    } else {
      ctx.beginPath();
      if (i===chip) ctx.rect(-92,-92,184,184);
      else ctx.ellipse(0,0,102,75,0,0,tau);
      stroke(dark,23); fill(i===chip?palette[grid]:palette[coffee]);
      ctx.beginPath();ctx.moveTo(-57,-34);ctx.lineTo(1,-43);stroke(paper,21);
    }
    ctx.restore();
  }
  const texture=new T.CanvasTexture(sheet);
  const capacity=512, plane=new T.PlaneGeometry(1,1);
  const tile=new T.InstancedBufferAttribute(new Float32Array(capacity*3),3).setUsage(T.DynamicDrawUsage);
  plane.setAttribute('tile',tile);
  const sprites=batch(plane,new T.ShaderMaterial({
    uniforms:{atlas:{value:texture}},transparent:true,depthWrite:false,
    vertexShader:`attribute vec3 tile;
      varying vec3 st;
      void main(){
        st=vec3((tile.xy+0.02+uv*0.96)*0.25,tile.z);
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
  function sprite(id,x,y,z,size,a=0,alpha=1,floor=false) {
    const i=sprites.count;
    if (i>=capacity) return;
    tile.setXYZ(i,id%4,3-Math.floor(id/4),alpha);
    if (floor) mat.makeRotationX(-Math.PI/2);
    else mat.makeRotationFromQuaternion(camera.quaternion);
    if (a) mat.multiply(dummy.matrix.makeRotationZ(a));
    mat.scale(dummy.scale.set(size,size,1)); mat.setPosition(x,y,z);
    sprites.setMatrixAt(i,mat); sprites.count++;
  }
  const pool=Array.from({length:240},()=>({id:0,x:0,y:0,z:0,vx:0,vy:0,vz:0,t:0,life:0,size:0,a:0}));
  let cursor=0,time=0,words=0;
  function emit(id,x,y,z,size,life,vx=0,vy=0,vz=0,a=0) {
    const p=pool[cursor]; cursor=(cursor+1)%pool.length;
    p.id=id;p.x=x;p.y=y;p.z=z;p.size=size;p.life=life;p.t=0;
    p.vx=vx;p.vy=vy;p.vz=vz;p.a=a;
  }
  // Reserve pulse records independently of the confetti budget.
  const big=[{t:1,id:joke},{t:1,id:no}];
  function fire(kind,radius) {
    const id=ids[kind];
    emit(id,0,0,0,.82,.21); emit(star,0,0,0,.58,.15);
    if (!radius) return;
    if (id===joke) words=3; // 2D blast.has: keep lettering sparse in a crowd.
    const b=big[id-1];
    b.x=h.x;b.z=h.z;b.r=radius;b.t=0;
  }
  function hit(kind,x,z,dx,dz) {
    const id=ids[kind];
    if (id===joke && words>0) {
      words--;
      emit(ha,x,1,z,.88,.44,dx*.65,1.5,dz*.65,(Math.random()-.5)*.65);
    }
    else if (id===no || id===pod || id===joke) {
      emit(id,x,.7,z,1.03,.28);
      if (id===pod) emit(id,x,.7,z,.65,.35);
    } else {
      for (let i=0;i<5;i++) {
        const a=i*tau/5+time, v=1.1+Math.random();
        emit(id===coffee?bean:id===grid?chip:star,x,.73,z,.16+Math.random()*.14,.23+Math.random()*.14,
          dx*.45+v*Math.cos(a),.85+Math.random()*1.7,dz*.45+v*Math.sin(a),a);
      }
    }
  }
  function tick(dt) {
    time+=dt;
    for (let i=0;i<pool.length;i++) if (pool[i].t<pool[i].life) pool[i].t+=dt;
    big[0].t+=dt; big[1].t+=dt;
  }
  function blast(b) {
    if (b.t>=.52) return;
    const t=Math.min(1,b.t/.34),d=2.22*b.r*(1-(1-t)**3);
    sprite(b.id,b.x,.18,b.z,d,0,1-t*t,true);
    sprite(b.id,b.x,.23,b.z,d*.87,0,.65*(1-t),true);
    // Camera-facing punch centred on Artie, without moving the camera.
    if (b.t<.17) sprite(b.id,b.x,1,b.z,.95+11*b.t,0,.85*(1-b.t/.17));
    if (b.id===joke) {
      for (let i=0;i<12;i++) {
        const a=i*tau/12;
        sprite(star,b.x+Math.cos(a)*d*.41,.52,b.z+Math.sin(a)*d*.41,.32*(1-t),a);
      }
    }
    sprite(b.id===joke?ha:word,b.x,1.95+b.t*.92,b.z,1.22+.18*Math.sin(t*Math.PI),b.id===joke?.22:-.1,Math.min(1,(.52-b.t)*6));
  }
  let cold=true;
  function draw(shots) {
    for (let i=0;i<batches.length;i++) batches[i].count=0;
    // Warm the real batches on the first behind-curtain draw.
    if (cold) {
      cold=false;
      drop(0,0,0,0,0,1,1); remote(0,0,0,0,0,1,1); cell(0,0,0,0,0,1,1);
      sprite(star,0,0,0,1);
    }
    mug.getWorldPosition(hand);
    // Lift the firing spark towards the lens so it clears the cup rim.
    hand.addScaledVector(dummy.position.setFromMatrixColumn(camera.matrixWorld,2),.32);
    for (let i=0;i<pool.length;i++) {
      const p=pool[i],t=p.t;
      if (t>=p.life) continue;
      const f=t/p.life;
      if (!p.y) sprite(p.id,hand.x,hand.y+.12,hand.z,p.size*(p.id===star?1-f:.4+f),t*5,1-f*f);
      else if (p.id<6) sprite(p.id,p.x,p.y,p.z,p.size*(.25+f),0,1-f);
      else {
        const text=p.id===ha;
        sprite(p.id,p.x+p.vx*t,p.y+p.vy*t-(text?0:6*t*t),p.z+p.vz*t,
          p.size*(text?1+.2*Math.sin(f*Math.PI):1-f*f),p.a+(text?0:t*9),Math.min(1,3-3*f));
      }
    }
    blast(big[0]); blast(big[1]);
    for (let i=0;i<shots.length;i++) {
      const p=shots[i],k=p.kind;
      if (!k) continue;
      const a=Math.atan2((p.dx-p.dz)*.643,p.dx+p.dz), t=p.age;
      const y=.78+.065*Math.sin(t*12+i);
      if (k==='cell') {
        const size=Math.min(1,t*9);
        cell(p.x,y,p.z,.16*Math.sin(t*5+i),.24*Math.cos(t*6+i),size,size);
        sprite(chip,p.x-p.dz*.24,y,p.z+p.dx*.24,.13,3*t,.63);
      } else if (k==='remote') {
        remote(p.x,y,p.z,14*t,.37*Math.sin(8*t),1,1);
        const d=p.back?1:-1;
        sprite(tv,p.x+d*p.dx*.21,y,p.z+d*p.dz*.21,.31,0,.65);
        sprite(star,p.x+d*p.dx*.4,y,p.z+d*p.dz*.4,.17,t*4);
      } else if (k==='pod') {
        for (let j=2;j>=0;j--) sprite(wave,p.x-j*p.dx*.28,y,p.z-j*p.dz*.28,
          .84+.09*Math.sin(20*t)-.16*j,a,1-.34*j);
      } else {
        const stretch=.12*Math.sin(t*23);
        drop(p.x,y,p.z,a,0,1.12+stretch,1-stretch);
        for (let j=1;j<=3;j++) sprite(bean,p.x-j*p.dx*.17,y+.045*j,p.z-j*p.dz*.17,.28-.058*j,a);
      }
    }
    tile.needsUpdate=true;
    for (let i=0;i<batches.length;i++) {
      const m=batches[i];m.visible=m.count>0;
      if (m.visible) m.instanceMatrix.needsUpdate=true;
    }
  }
  return {fire,hit,tick,draw};
};
