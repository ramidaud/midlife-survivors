// Step 4. Three outlined solid batches plus one shared sprite sheet.
// All geometry, texture, hit records and transform scratch live for the run.
window.createWeaponFX=function(room,rig,h,effects) {
  const T=THREE, {scene,camera,col,toonSteps}=room, tau=Math.PI*2;
  // Dec 16: the hero model can change on the title, so find the cup socket on the current one.
  let mugRoot=null, mugAt=null; const hand=new T.Vector3();
  const mug={getWorldPosition(v){if(mugRoot!==rig.root){mugRoot=rig.root;mugAt=rig.root.getObjectByName('MugSocket')||rig.root;}return mugAt.getWorldPosition(v);}};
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
    if (i<6) {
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
    } else {
      ctx.beginPath();
      if (i===chip) ctx.rect(-92,-92,184,184);
      else ctx.ellipse(0,0,102,75,0,0,tau);
      stroke(dark,23); fill(i===chip?palette[grid]:palette[coffee]);
      ctx.beginPath();ctx.moveTo(-57,-34);ctx.lineTo(1,-43);stroke(paper,21);
    }
    ctx.restore();
  }
  // Grown look is the default (Dec 15, Rami). ?fx=old shows the previous look.
  const grown=new URLSearchParams(location.search).get('fx')!=='old'
    ? createGrownFX(room,h,effects,ctx,sprite) : null;
  const texture=new T.CanvasTexture(sheet);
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
    emit(id,x,.78,z,.62,.17);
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
    if (t<1&&!(grown&&b.id===no)) {
      // A fixed dotted boundary shows the actual reach as the inner wave moves.
      sprite(b.id,b.x,.065,b.z,2.23*b.r,0,.8*(1-t*t),true);
      if(calm)return;
      sprite(b.id,b.x,.12,b.z,d,0,.42*(1-t),true);
      if(b.id===no){
        // Transparent rim above the floor mark leaves attack lanes readable.
        sprite(no,b.x,.78,b.z,d*.78,0,.42*(1-t*t));
      }
      for (let i=0;i<5;i++) {
        const a=i*tau/5;
        sprite(star,b.x+Math.cos(a)*d*.41,.52,b.z+Math.sin(a)*d*.41,.19*(1-t),a);
      }
    }
    if(grown&&b.id===no)return;
    sprite(b.id===joke?ha:word,b.x,1.93+b.t*.76,b.z,.68,0,Math.min(1,(.32-b.t)*7));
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
    if (grown) grown.draw(shots);
    mug.getWorldPosition(hand);
    // Lift the firing spark towards the lens so it clears the cup rim.
    hand.addScaledVector(dummy.position.setFromMatrixColumn(camera.matrixWorld,2),.32);
    const calm=document.body.classList.contains('calm');
    if(!calm&&time-fired<.095){
      const t=(time-fired)/.095,dx=Math.sin(direction),dz=Math.cos(direction);
      const a=Math.atan2((dx-dz)*.643,dx+dz);
      sprite(star,hand.x+dx*.15,hand.y+.04,hand.z+dz*.15,.45+.23*t,a,1-t,false,.33);
    }
    for (let i=0;i<pool.length;i++) {
      const p=pool[i],t=p.t;
      if (t>=p.life) continue;
      const f=t/p.life;
      if (!p.y) sprite(p.id,hand.x,hand.y+.12,hand.z,p.size*(.55+.5*f),0,1-f*f);
      else sprite(p.id,p.x,p.y,p.z,p.size*(.25+f),0,1-f);
    }
    for(const p of h.bossPapers||[]){
      sprite(chip,p.x,.82,p.z,.55,p.age*5);
      sprite(star,p.x-p.dx*.055,.82,p.z-p.dz*.055,.29);
    }
    // Group Chat shares the existing atlas and sprite draw.
    for (let i=0;i<h.pings.length;i++) {
      const p=h.pings[i];
      if (p.left>0) sprite(chip,p.x,.82,p.z,.44);
    }
    blast(big[0]); blast(big[1]);
    for (let i=0;i<shots.length;i++) {
      const p=shots[i],k=p.kind;
      if (!k || (grown && (k==='coffee'||k==='cell'))) continue;
      const a=Math.atan2((p.dx-p.dz)*.643,p.dx+p.dz), t=p.age;
      let y=.78+.032*Math.sin(t*12+i);
      // Drops start at the cup rim and settle to flight height in 0.15 s.
      if (p.y0 && t<.15) y+=(p.y0-.78)*(1-t/.15)**2;
      if (k==='cell') {
        const size=(h.pivotTable?1.35:1)*(.5+.5*Math.min(1,t*9));
        cell(p.x,y,p.z,.16*Math.sin(t*5+i),.24*Math.cos(t*6+i),size,size);
        sprite(chip,p.x-p.dz*.24,y,p.z+p.dx*.24,.13,3*t,.63);
      } else if (k==='remote') {
        const size=h.smartTv?1.4:1;
        remote(p.x,y,p.z,14*t,.37*Math.sin(8*t),size,size);
        const d=p.back?1:-1;
        if(!calm)for(let j=1;j<=(h.smartTv?3:1);j++)
          sprite(tv,p.x+d*p.dx*.23*j,y,p.z+d*p.dz*.23*j,.31-j*.024,a,.73-.16*j,false,.45-.06*j);
      } else if (k==='pod') {
        for (let j=calm?0:2;j>=0;j--) sprite(wave,p.x-j*p.dx*.28,y,p.z-j*p.dz*.28,
          (h.bingeMode?.87:.72)+.045*Math.sin(20*t)-.17*j,a,1-.34*j);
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
  return {fire,hit,tick,draw};
};
