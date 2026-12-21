// Flood out from the actual lobby lift after the evacuation doors open.
// Share one field for breadcrumbs and optional steering. All tests use
// the same swept footprint as movement, including closed desk islands.
function createLiftRoute(room,hero){
  const end={x:.8,z:-9.04},cell=.32,r=.305;
  const {x0,x1,z0,z1}=room.bounds;
  const width=Math.ceil((x1-x0)/cell)+1,height=Math.ceil((z1-z0)/cell)+1;
  const parent=new Int32Array(width*height),queue=new Int32Array(parent.length);
  const dx=[1,-1,width,-width],x=i=>x0+(i%width)*cell,z=i=>z0+Math.floor(i/width)*cell;
  const idx=p=>Math.round((p.x-x0)/cell)+Math.round((p.z-z0)/cell)*width;
  const path=[];
  function rebuild(){
    parent.fill(-1);
    const goal=idx(end);
    parent[goal]=goal;queue[0]=goal;
    let n=1;
    for(let j=0;j<n;j++){
      const from=queue[j];
      for(const d of dx){
        const k=from+d;
        if(parent[k]!==-1||Math.abs(k%width-from%width)>1)continue;
        const a=x(k),b=z(k);
        if(!room.free(a,b,r)){parent[k]=-2;continue;}
        if(!room.free((a+x(from))*.5,(b+z(from))*.5,r))continue;
        parent[k]=from;queue[n++]=k;
      }
    }
  }
  function clear(a,b,margin=r){
    const count=Math.ceil(Math.hypot(a.x-b.x,a.z-b.z)/.09);
    for(let i=1;i<=count;i++)
      if(!room.free(a.x+(b.x-a.x)*i/count,a.z+(b.z-a.z)*i/count,margin))return false;
    return true;
  }
  function trace(){
    path.length=0;
    const origin=idx(hero);
    let start=-1,dist=Infinity;
    for(let j=-3;j<=3;j++)for(let i=-3;i<=3;i++){
      const k=origin+j*width+i;
      if(!(parent[k]>=0))continue;
      const d=Math.hypot(x(k)-hero.x,z(k)-hero.z);
      if(d<dist&&clear(hero,{x:x(k),z:z(k)},.3)){dist=d;start=k;}
    }
    if(start<0)return false;
    let last=hero,k=start;
    while(k!==parent[k]){
      let far=k;
      for(let j=0;j<22&&far!==parent[far];j++)far=parent[far];
      while(far!==k&&!clear(last,{x:x(far),z:z(far)},.31)){
        let prev=k;
        while(parent[prev]!==far)prev=parent[prev];
        far=prev;
      }
      if(far===k){
        if(last!==hero||Math.hypot(x(k)-hero.x,z(k)-hero.z)<.05)far=parent[k];
      }
      last={x:x(far),z:z(far)};
      path.push(last);
      if(far===k&&path.length>1)return false;
      k=far;
    }
    path.push(end);
    return true;
  }
  function update(){
    while(path.length>1){
      const d=Math.hypot(path[0].x-hero.x,path[0].z-hero.z);
      if(d>.26||d>.01&&!clear(hero,path[1],.3))break;
      path.shift();
    }
    let total=0,p=hero;
    for(const q of path){total+=Math.hypot(p.x-q.x,p.z-q.z);p=q;}
    return total;
  }
  rebuild();trace();
  return {path,end,trace,update,rebuild,clear};
}
