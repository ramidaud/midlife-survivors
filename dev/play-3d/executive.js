// Corner office. All cabinetry sits on the existing prop footprints.
// The city, mullions and inner safety glass are separate depth layers.
function dressExecutive({chunk,merge,sky,high}){
  const T=THREE,pi=Math.PI;
  const box=(x,y,z,w,h,d,key)=>merge.addBox(w,h,d,x,y,z,key,{outline:false});
  const brass='mat_brass',oak='mat_oak',ink='mat_navy',walnut='mat_walnut';
  const windows=[];
  for(const east of [false,true]){
    const span=east?12.24:8.92,mid=east?-21.93:49.77;
    const at=(u,y,v,w,h,d,mat)=>east?
      box(54.18-v,y,mid+u,d,h,w,mat):box(mid+u,y,-28.04+v,w,h,d,mat);
    const geometry=new T.PlaneGeometry(span,3.04);
    const uv=geometry.attributes.uv;
    for(let i=0;i<4;i++)uv.setY(i,uv.getY(i)*.87+(east?.054:.075));
    const view=new T.Mesh(geometry,east?sky.clone():sky);
    if(east)view.material.color.setRGB(.78,.9,1);
    view.name=east?'East river':'Midtown';
    view.position.set(east?54.18:mid,1.92,east?mid:-28.04);
    if(east)view.rotation.y=-pi/2;
    windows.push({east,uv});chunk.add(view);
    at(0,0,.018,span,.48,.18,walnut);
    at(0,.445,.056,span,.086,.26,brass);
    at(0,3.36,0,span,.16,.24,ink);
    at(0,3.327,.108,span,.04,.065,brass);
    for(let n=0;n<=6;n++){
      const u=span*(n/6-.5);
      at(u,.46,.047,.086,2.935,.106,ink);
      at(u,.46,.108,.026,2.91,.022,brass);
      if(n%3===0){
        at(u,.03,.12,.29,3.44,.22,walnut);
        for(const j of [-1,1])at(u+j*.098,.05,.238,.03,3.39,.036,brass);
        at(u,1.84,.246,.17,.69,.115,ink);
        at(u,1.92,.309,.115,.52,.077,'mat_cream');
      }
    }
  }
  // The original leather pad and phone stay on the desk. Brass reveals,
  // ribbed walnut front and corner protectors fit underneath the watch.
  const x=49.8,z=-24.975;
  box(x,.09,z+.438,2.27,.71,.07,walnut);
  for(let n=-10;n<=10;n++)box(x+n*.105,.126,z+.484,.036,.68,.044,n%5?oak:brass);
  for(const y of [.09,.786])box(x,y,z+.49,2.32,.05,.07,brass);
  box(x,.305,z+.517,.83,.326,.058,ink);
  for(const j of [-1,0,1])box(x+j*.14,.36,z+.55,.091,j?.135:.218,.02,brass);
  for(const j of [-1,1]){
    box(x+1.137*j,.1,z,.04,.69,.892,walnut);
    box(x+1.142*j,.773,z,.056,.05,.916,brass);
  }
  // Leather and gilt writing surface in the outer suite.
  for(const y of [.12,.78])box(32,y,-26.945,3.84,.036,.055,brass);
  // Woven double-key border with fan corners. The pale centre stays clear
  // for telegraphs. Reuse one surface for the entire floor inlay.
  const tile=document.createElement('canvas'),s=high?1024:512;
  tile.width=tile.height=s;
  const c=tile.getContext('2d');c.scale(s/1024,s/1024);
  const wash=c.createRadialGradient(512,430,80,512,476,690);
  wash.addColorStop(0,'#386674');wash.addColorStop(.71,'#254556');wash.addColorStop(1,'#192937');
  c.fillStyle=wash;c.fillRect(0,0,1024,1024);
  for(let i=0;i<1024;i+=5){c.fillStyle='#04172816';c.fillRect(0,i,1024,1);}
  function line(color,width,...coords){
    c.beginPath();c.strokeStyle=color;c.lineWidth=width;
    for(let i=0;i<coords.length;i+=2)c.lineTo(coords[i],coords[i+1]);c.stroke();
  }
  for(const [a,w] of [[7,10],[25,3],[60,4],[70,2]]){
    c.strokeStyle='#dbb87a';c.lineWidth=w;c.strokeRect(a,a,1024-2*a,1024-2*a);
  }
  for(let i=0;i<4;i++){
    c.save();c.translate(512,512);c.rotate(i*pi/2);c.translate(-512,-512);
    for(const j of [0,17,34])line('#e8c88d',4,34+j,194-j,34+j,113-j,113-j,34+j,194-j,34+j);
    for(let j=0;j<9;j++)line('#e6c58e',3,96,96,96+90*Math.sin(j*pi/16),96+90*Math.cos(j*pi/16));
    for(let j=0;j<7;j++){const x=392+40*j;line('#d6b688',4,x-14,42,x,33,x+14,42,x,51,x-14,42);}
    c.restore();
  }
  // Bake the low afternoon light and the shadows from the window bays
  // into this surface. It stays below all hit markers even on Phone.
  c.save();
  c.transform(1,0,-.49,1,0,0);
  const sun=c.createLinearGradient(0,0,0,730);
  sun.addColorStop(0,'#ffe1a946');sun.addColorStop(.43,'#ffe9ba26');sun.addColorStop(1,'#ffdfae00');
  c.fillStyle=sun;
  for(let i=0;i<8;i++)c.fillRect(i*186,0,163,740);
  c.restore();
  const shadow=c.createRadialGradient(511,78,25,511,78,220);
  shadow.addColorStop(0,'#090e22b5');shadow.addColorStop(1,'#090e2200');
  c.fillStyle=shadow;c.fillRect(0,0,1024,320);
  c.translate(512,512);c.scale(.8,1);
  for(let i=0;i<36;i++){
    c.rotate(pi/18);line('#d8c59624',3,0,-145,20,-178,0,-230,-20,-178,0,-145);
  }
  for(const j of [-1,0,1]){c.fillStyle='#ecdbac33';c.fillRect(j*57-21,j?-44:-98,42,j?112:166);}
  const textile=new T.CanvasTexture(tile);textile.encoding=T.sRGBEncoding;textile.anisotropy=2;
  const rug=new T.Mesh(new T.PlaneGeometry(7.55,6.34),new T.MeshBasicMaterial({map:textile}));
  rug.position.set(49.81,.029,-22.34);rug.rotation.x=-pi/2;chunk.add(rug);
  return (x,z,calm)=>{
    for(const {east,uv} of windows){
      const shift=calm?0:Math.max(-.021,Math.min(.021,((east?z+22:x-50)*.005)));
      const left=(east?.935:.025)+shift;
      if(Math.abs(uv.getX(0)-left)<.0001)continue;
      for(let i=0;i<4;i++)uv.setX(i,left+(i%2)*(east?-.69:.944));
      uv.needsUpdate=true;
    }
  };
}
