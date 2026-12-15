// Workshop palette meshes become one vertex-coloured geometry per type.
// Phone submits mixed piles together so even the whole preview costs one draw.
window.createLootArt=async function(room,loader,quality){
  const T=THREE,L=OFFICE.loot,cache={},pose=new T.Object3D(),matrix=new T.Matrix4();
  const types=['pizza','salad','cake','pack','jolt','pto','gift'];
  const material=new T.MeshToonMaterial({vertexColors:true,gradientMap:room.toonSteps,transparent:true});
  material.onBeforeCompile=s=>{
    s.vertexShader='attribute float fade; varying float alpha;\n'+s.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\nalpha=fade;');
    s.fragmentShader=s.fragmentShader.replace('#include <encodings_fragment>','gl_FragColor=LinearTosRGB(gl_FragColor);');
    s.fragmentShader='varying float alpha;\n'+s.fragmentShader.replace(
      '#include <color_fragment>','#include <color_fragment>\ndiffuseColor.a*=alpha; totalEmissiveRadiance+=diffuseColor.rgb*.12;');
  };
  const ink=room.col(room.P.navy),sage=room.col(room.P.sage),teal=room.col(room.P.teal);
  function geometry(pos,norm,color,fade){
    const g=new T.BufferGeometry();
    for(const [name,arr] of Object.entries({position:pos,normal:norm,color,fade}))
      g.setAttribute(name,new T.BufferAttribute(new Float32Array(arr),name==='fade'?1:3));
    return g;
  }
  function bake(root,tier){
    const pos=[],norm=[],color=[],fade=[];
    function vertex(x,y,z,nx,ny,nz,c,a){
      pos.push(x,y,z);norm.push(nx,ny,nz);color.push(c.r,c.g,c.b);fade.push(a);
    }
    root.traverse(m=>{
      if(!m.isMesh)return;
      const g=m.geometry.index?m.geometry.toNonIndexed():m.geometry;
      const {position:p,normal:n}=g.attributes;
      const key=m.material.name.slice(4);
      let c=room.col(room.P[key==='slate_light'?'slateLight':key]);
      if(tier&&m.material.name==='mat_sage')c=room.col(tier===1?room.P.sage:tier===3?room.P.teal:room.P.cream);
      if(tier&&tier!==5&&m.material.name==='mat_russet')c=tier===1?teal:sage;
      for(let i=0;i<p.count;i++)vertex(p.getX(i),p.getY(i),p.getZ(i),n.getX(i),n.getY(i),n.getZ(i),c,1);
      // Reversed shell, part of the same draw.
      for(let i=p.count-1;i>=0;i--)vertex(p.getX(i)*1.045,p.getY(i)*1.04-.012,p.getZ(i)*1.045,0,1,0,ink,1);
    });
    if(tier){
      const ring=new T.RingGeometry(.51,.64,32,2).rotateX(-Math.PI/2).toNonIndexed().attributes.position;
      for(let i=0;i<ring.count;i++){
        const x=ring.getX(i),z=ring.getZ(i);
        vertex(x,.026,z,0,1,0,sage,Math.max(0,.82-13*Math.abs(Math.hypot(x,z)-.575)));
      }
    }
    return geometry(pos,norm,color,fade);
  }
  const sets=[],limit=OFFICE.spawn.max;
  async function load(q){
    if(cache[q])return;
    const roots=await Promise.all(types.map(k=>loader.loadAsync('models/loot/loot-'+k+'-'+q+'.glb')));
    const group=new T.Group(),meshes={};
    function add(key,g){
      const m=new T.InstancedMesh(g,material,limit);
      m.opacity=new Float32Array(limit);
      m.frustumCulled=false;m.visible=false;m.count=0;
      meshes[key]=m;group.add(m);
    }
    types.forEach((k,i)=>{
      if(k==='gift')for(const tier of [1,3,5])add(tier,bake(roots[i].scene,tier));
      else add(k,bake(roots[i].scene));
    });
    const trail=new T.PlaneGeometry(L.drink.trailWidth,L.drink.trailLength).rotateX(-Math.PI/2).toNonIndexed();
    const p=trail.attributes.position;
    add('trail',geometry(p.array,trail.attributes.normal.array,Array(p.count).fill([teal.r,teal.g,teal.b]).flat(),
      Array.from({length:p.count},(_,i)=>p.getZ(i)>0?.95:0)));
    group.visible=false;room.scene.add(group);
    sets.push(group);cache[q]={group,meshes,list:Object.values(meshes)};
  }
  // r128 has no BatchedMesh. Flatten Phone instance matrices into a reusable
  // upload buffer only when more than one type is visible.
  const buffer=geometry(90000,90000,90000,30000);
  const batch=new T.Mesh(buffer,material);
  batch.visible=false;batch.frustumCulled=false;room.scene.add(batch);
  const v=new T.Vector3();
  function combine(list){
    const out=buffer.attributes;
    let offset=0;
    for(let k=0;k<list.length;k++){
      const m=list[k],a=m.geometry.attributes,n=a.position.count;
      if(!m.count)continue;
      if(offset+n*m.count>out.position.count)return false;
      for(let j=0;j<m.count;j++){
        m.getMatrixAt(j,matrix);
        for(let i=0;i<n;i++){
          v.fromBufferAttribute(a.position,i).applyMatrix4(matrix);
          out.position.setXYZ(offset+i,v.x,v.y,v.z);
          v.fromBufferAttribute(a.normal,i).transformDirection(matrix);
          out.normal.setXYZ(offset+i,v.x,v.y,v.z);
          out.fade.setX(offset+i,a.fade.getX(i)*m.opacity[j]);
        }
        out.color.array.set(a.color.array,offset*3);
        offset+=n;
      }
    }
    for(const key in out){
      out[key].updateRange.count=offset*out[key].itemSize;
      out[key].needsUpdate=true;
    }
    buffer.setDrawRange(0,offset);
    return true;
  }
  function place(m,x,y,z,angle,scale,opacity=1){
    pose.position.set(x,y,z);pose.rotation.y=angle;pose.scale.setScalar(scale);pose.updateMatrix();
    if(m.count<limit){
      m.opacity[m.count]=opacity;
      m.setMatrixAt(m.count++,pose.matrix);
    }
  }
  function draw(q,loot,hero){
    const {group,meshes,list}=cache[q];
    for(let i=0;i<sets.length;i++)sets[i].visible=false;
    for(let i=0;i<list.length;i++)list[i].count=0;
    const time=loot.clock;
    let fading=false;
    for(let i=0;i<loot.floor.length;i++){
      const p=loot.floor[i],gift=p.kind==='gift',m=meshes[gift?p.value:p.kind];
      if(p.kind==='pizza'&&p.life<L.pizza.blink&&time*L.blinkHz%1<.45)continue;
      const wilt=p.kind==='salad'?Math.min(1,p.life/L.salad.fade):1;
      if(wilt<1)fading=true;
      const age=time-p.born;
      const y=p.desk?L.deskHeight:gift?0:.07+.035*Math.sin(age*3);
      place(m,p.x,y-(1-wilt)*.42,p.z,gift?age*L.turn-.64:-.48,L.scale,wilt);
    }
    if(hero.drink>0&&hero.walking){
      const x=Math.sin(hero.face),z=Math.cos(hero.face),d=L.drink.trailLength/2;
      for(let i=-1;i<=1;i+=2)place(meshes.trail,hero.x-x*d+z*i*.12,.022,hero.z-z*d-x*i*.12,hero.face,1);
    }
    let active=0;
    for(let i=0;i<list.length;i++){
      const m=list[i];
      m.visible=m.count>0;
      if(m.visible){m.instanceMatrix.needsUpdate=true;active++;}
    }
    batch.visible=(fading||q==='phone'&&active>1)&&combine(list);
    group.visible=!batch.visible;
  }
  await load(quality);
  return {load,draw};
};
