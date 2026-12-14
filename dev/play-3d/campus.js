// Pixel centers are relative to the atrium. All distances below are metres.
window.planCampus = function(layout, px) {
  const areas = layout.departments, chunks = [], solids = [];
  const X = layout.width/(2*px), Z = layout.height/(2*px);
  const box = (x,z,w,d) => solids.push({x,z,w,d});
  const byId = {};
  for (const a of areas) {
    const c = {id:a.id, props:[], desks:[], bridges:[]};
    byId[c.id]=c;
    chunks.push(c);
    for (const [u,v,style] of a.desks) {
      const x=u/px, z=v/px;
      c.desks.push({x,z,style,ry:0,hero:style==='y2009_1'});
      if (c.desks.some(d=>d.x===x-2 && d.z===z)) c.bridges.push([x-1,z]);
    }
    // Close the 20 cm slots between adjoining desks. Leave 1.22 m between rows.
    for (const d of c.desks) {
      if (c.desks.some(p=>p.x===d.x-2 && p.z===d.z)) continue;
      let end=d.x;
      while(c.desks.some(p=>p.x===end+2 && p.z===d.z)) end+=2;
      box((d.x+end)/2,d.z,end-d.x+1.8,1.18);
    }
  }
  function place(id,key,x,z,w=0,d=0,ry=0,y=0,scale=1) {
    byId[id].props.push({key,x,z,ry,y,scale,flat:key==='welcome'||key==='yoga'||key==='walk_cables'});
    if (w) box(x,z,w,d);
  }
  for (const a of areas) {
    const x=a.propAt[0]/px, z=a.propAt[1]/px;
    const add=(...args)=>place(a.id,...args);
    switch(a.id) {
      case 'atrium':
        add('welcome',0,.475);
        add('palm',x,z,.74,.74);
        break;
      case 'accounts':
        // Printer and cabinet form a closed extension of the first desk bank.
        add('landmark_copier',x,-7.83,0,0,Math.PI);
        add('landmark_copier_paper',x,-7.83,0,0,Math.PI);
        add('tower',-11.99,-7.84,0,0,0,1.32,.62);
        add('landmark_mailsorter',-12.79,-7.83,0,0,0,0,.43);
        box(-12.39,-7.85,1.62,.92);
        break;
      case 'quiet':
        add('printer',11.77,z);
        add('files',11.71,-6.92);
        box(11.77,-7.19,.94,1.64);
        break;
      case 'breakroom':
        add('cooler',x,5.11,.6,.64);
        add('fridge',-8.96,4.12,.88,.94);
        add('prop_break_counter',-9,7.44,.84,1.66,-Math.PI/2);
        add('pizza',-9,7.75,0,0,0,1.02);
        break;
      case 'wellness':
        add('fern',x,5.12,.66,.66);
        add('yoga',8.24,5.76); add('yoga',9.31,5.76);
        break;
      case 'archives':
        add('landmark_copier',x,z,.94,.9);
        add('landmark_copier_paper',x,z);
        add('shelf',-18.9,-2.2,0,0,Math.PI/2);
        add('shelf',-18.9,.2,0,0,Math.PI/2);
        add('files',-18.9,-1,0,0,Math.PI/2);
        box(-18.9,-1,.6,3.9);
        add('files',-15.99,2.48,.62,.54);
        break;
      case 'meeting':
        // Tuck chairs under the table. Stand the presentation against the east wall.
        add('table',16.4,.3,0,0,0,0,.82);
        for (const sign of [-1,1]) for (const side of [-1,1])
          add('chair',16.4+.61*sign,.3+.35*side,0,0,-sign*Math.PI/2,0,.88);
        box(16.4,.3,1.72,1.4);
        add('screen',18.935,.26,.53,1.55,-Math.PI/2);
        add('prop_plant',x-.72,z+.8,.46,.48,0,0,.83);
        break;
    }
  }
  // Cabinets are part of the archive and accounts banks. Snap nearby pots
  // to their host islands so small art gaps never become pathfinding traps.
  for (const p of layout.environmentProps) {
    if (p.id!=='plant') continue;
    const x=p.x/px,z=p.y/px;
    if (x>15) {
      place('meeting','prop_plant',17.54,z<0?-2.2:2.8,.48,.48);
    } else if(x>5) {
      place('wellness','prop_plant',x>10?12.32:5.26,x>10?4.55:7.4,.48,.48);
    } else {
      place(x< -4?'accounts':'atrium','prop_plant',x< -4?-5.29:x,z,.48,.48);
    }
  }
  return {areas,chunks,solids,X,Z};
};

// One shared carpet. Paint only flat markings here, never obstacles.
window.campusFloor = function(T,layout) {
  const canvas=document.createElement('canvas');
  canvas.width=layout.width;canvas.height=layout.height;
  const ctx=canvas.getContext('2d');
  ctx.translate(canvas.width/2,canvas.height/2);
  ctx.fillStyle='#456070';
  ctx.fillRect(-layout.width/2,-layout.height/2,layout.width,layout.height);
  for (const a of layout.departments){
    ctx.fillStyle='#'+a.color.toString(16).padStart(6,'0')+'52';
    ctx.fillRect(a.x-a.width/2,a.y-a.height/2,a.width,a.height);
  }
  for(const c of layout.corridors){
    ctx.fillStyle='#506D79';
    ctx.fillRect(c.x-c.width/2,c.y-c.height/2,c.width,c.height);
  }
  for(const a of layout.departments){
    ctx.save();
    ctx.translate(a.x,a.y);
    if(a.id==='archives'||a.id==='meeting')ctx.rotate(Math.PI/2);
    const y=a.id==='atrium'?151:a.id==='meeting'?183:a.id==='archives'?-72:a.id==='wellness'?210:0;
    ctx.fillStyle='#BDD0BF';
    ctx.font='24px Silkscreen';
    ctx.textAlign='center';
    ctx.fillText(a.name,0,y,330);
    for(const side of [-1,1])ctx.fillRect(side*191-11,y-12,22,4);
    ctx.restore();
  }
  // A discovery is ink on the carpet, with no reward or collision in this step.
  for(const d of layout.discoveries){
    ctx.save();
    ctx.translate(d.x,d.y);
    ctx.rotate(-.2);
    ctx.fillStyle='#FFF0CF';
    ctx.fillRect(-15,-14,30,28);
    ctx.fillStyle='#874C3B';
    ctx.textAlign='center';
    ctx.font='bold 22px sans-serif';
    ctx.fillText(d.glyph,0,8);
    ctx.restore();
  }
  const map=new T.CanvasTexture(canvas);
  map.encoding=T.sRGBEncoding;
  map.anisotropy=4;
  return map;
};

window.campusStart = function(params) {
  const id=params.get('spot') || (params.get('diag')==='1'?'busy':'atrium');
  const a=OFFICE_LAYOUT.departments.find(d=>d.id===id);
  // Close portrait scan, 25 cm spacing. Records looks into the Accounts desk bank.
  const [x,z]=id==='busy'?[-1400,-160]:a?.tour||OFFICE_LAYOUT.spawn;
  return {x:x/OFFICE.pixels,z:z/OFFICE.pixels,face:OFFICE.start.face};
};
