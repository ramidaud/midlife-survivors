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
    const eq = (a, b) => Math.abs(a - b) < 0.01;
    const PITCH = 2.4; // 1.2x game-scale desks (2.16 m wide, 0.24 m closed bridge)
    for (const [u,v,style] of a.desks) {
      const x=u/px, z=v/px;
      c.desks.push({x,z,style,ry:0,hero:style==='y2009_1'});
      if (c.desks.some(d=>eq(d.x,x-PITCH) && eq(d.z,z))) c.bridges.push([x-PITCH/2,z]);
    }
    // Close the 24 cm slots between adjoining 1.2x desks (2.16 x 1.44 m). Leave >= 1.36 m between rows.
    for (const d of c.desks) {
      if (c.desks.some(p=>eq(p.x,d.x-PITCH) && eq(p.z,d.z))) continue;
      let end=d.x;
      while(c.desks.some(p=>eq(p.x,end+PITCH) && eq(p.z,d.z))) end+=PITCH;
      box((d.x+end)/2,d.z,end-d.x+2.16,1.44);
    }
  }
  function place(id,key,x,z,w=0,d=0,ry=0,y=0,scale=1,extra={}) {
    const flat = extra.flat ?? (key==='welcome'||key==='yoga'||key==='walk_cables');
    byId[id].props.push({key,x,z,ry,y,scale,sx:extra.sx,sy:extra.sy,sz:extra.sz,flat,tall:!!extra.tall});
    if (w) box(x,z,w,d);
  }
  for (const a of areas) {
    const x=a.propAt[0]/px, z=a.propAt[1]/px;
    const add=(...args)=>place(a.id,...args);
    switch(a.id) {
      case 'atrium':
        add('welcome',0,.475);
        add('palm',x,z,.74,.74,0,0,1,{tall:true});
        // Coat rack flush west of the NW atrium plant (-2.0, -1.6)
        add('prop_coat_rack',-2.52,-1.60,.56,.56,.3,0,1,{tall:true});
        // Archive box cluster framing the SW atrium corner (wide 3 m spine stays open)
        add('prop_boxes_tall',-2.15,1.75,0,0,.08,0,1,{tall:true});
        add('prop_boxes',-2.68,1.75,0,0,-.12);
        box(-2.42,1.75,1.08,.58);
        // Low cream-topped box flush east of SE atrium plant (2.0, 1.6)
        add('prop_boxes',2.48,1.60,.48,.48,.15);
        // Flat walk-through floor clutter (no outline, no shadow)
        add('walk_cables',0,-1.65,0,0,0,0,1.1,{flat:true});
        add('prop_paper_pile',-1.45,1.95,0,0,.4,0,.62,{flat:true});
        break;
      case 'accounts':
        // Printer and mail sorter form a closed extension flush against the west end of the 1.2x north desk bank.
        add('landmark_copier',-12.90,-7.66,0,0,Math.PI);
        add('landmark_copier_paper',-12.90,-7.66,0,0,Math.PI);
        add('tower',-12.90,-7.67,0,0,0,1.32,.62);
        add('landmark_mailsorter',-13.72,-7.66,0,0,0,0,.43,{tall:true});
        box(-13.31,-7.66,1.66,.92);
        // South bank west end: archive box + dead plant flush to desk edge (-12.48)
        add('prop_boxes',-12.74,-4.86,0,0,.06);
        add('prop_dead_plant',-12.80,-4.34,0,0,.35);
        box(-12.78,-4.60,.60,1.08);
        // South bank east end: coat rack flush to desk edge (-5.52)
        add('prop_coat_rack',-5.24,-4.60,.56,.56,-.25,0,1,{tall:true});
        // Archive boxes stacked against the north window wall (flush to z = -12.80)
        add('prop_boxes_tall',-11.40,-12.50,0,0,.04,0,1,{tall:true});
        add('prop_boxes',-10.86,-12.54,0,0,-.08);
        box(-11.13,-12.50,1.12,.60);
        add('prop_boxes',-6.40,-12.52,.56,.56,.1);
        // Flat copier cable mat
        add('walk_cables',-13.20,-6.95,0,0,.2,0,1.0,{flat:true});
        break;
      case 'quiet':
        // Loudest printer + archive stack cleanly east of the 1.2x north bank (z=-7.40 leaves 1.26 m to south bank).
        add('printer',13.05,-7.80);
        add('files',12.99,-7.13);
        box(13.05,-7.40,.94,1.64);
        // Empty desk with personality #1 flush east of south Quiet Zone bank (x=11.28..13.44, gap 1.26 m to printer)
        add('prop_empty_desk',12.36,-4.60,2.16,1.44,0,0,1,{sx:1.2,sy:1.2,sz:1.0});
        // Tall archive stack + low box flush west of north bank (x=4.32)
        add('prop_boxes_tall',4.04,-7.68,0,0,.05,0,1,{tall:true});
        add('prop_boxes',4.04,-7.12,0,0,-.1);
        box(4.04,-7.40,.56,1.12);
        // Dead plant flush west of south bank (x=4.32)
        add('prop_dead_plant',4.02,-4.60,.60,.56,.5);
        // Archive boxes stacked along north wall (flush to z = -12.80)
        add('prop_boxes_tall',5.40,-12.50,0,0,-.06,0,1,{tall:true});
        add('prop_boxes',5.94,-12.54,0,0,.1);
        box(5.67,-12.50,1.12,.60);
        add('prop_boxes',9.80,-12.52,.56,.56,-.08);
        // Flat cable bundle under loud printer
        add('walk_cables',13.05,-6.40,0,0,Math.PI/2,0,.9,{flat:true});
        break;
      case 'breakroom':
        // Coat rack + fridge + water cooler paired cleanly on the north break island.
        add('prop_coat_rack',-9.20,3.18,0,0,.2,0,1,{tall:true});
        add('fridge',-9.20,3.88,0,0,0,0,1,{tall:true});
        add('cooler',-9.20,4.66,0,0,0,0,1,{tall:true});
        box(-9.20,3.96,.88,2.12);
        // Messy break counter with coffee maker, microwave, mug tower, pizza & napkins + box flush south
        add('prop_break_counter',-9.20,7.52,0,0,-Math.PI/2);
        add('pizza',-9.20,7.83,0,0,0,1.02);
        add('tower',-9.18,7.02,0,0,.2,1.02,.42);
        add('prop_paper_pile',-9.22,7.38,0,0,.35,1.02,.52);
        add('prop_boxes',-9.20,8.60,0,0,-.08);
        box(-9.20,7.77,.84,2.16);
        // Dead plant flush west of SW lunch desk (-13.08), archive box flush east of SE lunch desk (-5.32)
        add('prop_dead_plant',-13.38,7.60,.60,.56,-.4);
        add('prop_boxes',-5.07,7.60,.50,.50,.12);
        // Archive boxes along south wall (flush to z = 12.80)
        add('prop_boxes_tall',-11.60,12.50,0,0,.08,0,1,{tall:true});
        add('prop_boxes',-11.06,12.54,0,0,-.05);
        box(-11.33,12.50,1.12,.60);
        add('prop_boxes',-7.00,12.52,.56,.56,.06);
        // Flat floor spills / cable near counter
        add('walk_cables',-9.20,5.85,0,0,Math.PI/2,0,.9,{flat:true});
        add('prop_paper_pile',-8.35,7.95,0,0,.7,0,.58,{flat:true});
        break;
      case 'wellness':
        // Emotional-support fern paired flush with an ironic dead plant on its north face
        add('fern',8.90,4.00,0,0);
        add('prop_dead_plant',8.90,3.40,0,0,.3);
        box(8.90,3.73,.66,1.20);
        add('yoga',8.30,5.80); add('yoga',9.40,5.80);
        // Water cooler flush west of NW Wellness desk (x=5.12)
        add('landmark_cooler',4.86,4.00,.52,.88,Math.PI/2,0,1,{tall:true});
        // Coat rack flush east of SE Wellness desk (x=12.68)
        add('prop_coat_rack',12.96,7.60,.56,.56,-.3,0,1,{tall:true});
        // Archive boxes along south wall (flush to z = 12.80)
        add('prop_boxes_tall',6.20,12.50,0,0,-.05,0,1,{tall:true});
        add('prop_boxes',6.74,12.54,0,0,.1);
        box(6.47,12.50,1.12,.60);
        add('prop_boxes',11.40,12.52,.56,.56,.08);
        break;
      case 'archives':
        // Copier hub with coat rack flush north, archive box flush west, dead plant flush east
        add('landmark_copier',x,z,0,0);
        add('landmark_copier_paper',x,z);
        add('prop_coat_rack',x,z-.74,0,0,.25,0,1,{tall:true});
        add('prop_boxes',x-.72,z,0,0,.1);
        add('prop_dead_plant',x+.74,z,0,0,-.3);
        box(x,z-.28,1.98,1.46);
        // West wall archive vault (flush to x = -19.20): 3 tall 2.2 m shelves + files + tall/low archive boxes
        add('shelf',-18.9,-2.2,0,0,Math.PI/2,0,1,{tall:true});
        add('files',-18.9,-1.0,0,0,Math.PI/2);
        add('shelf',-18.9,.2,0,0,Math.PI/2,0,1,{tall:true});
        add('shelf',-18.9,1.85,0,0,Math.PI/2,0,1,{tall:true});
        add('prop_boxes_tall',-18.9,2.95,0,0,.05,0,1,{tall:true});
        add('prop_boxes',-18.9,3.50,0,0,-.1);
        box(-18.9,.45,.60,6.80);
        // Freestanding 2.2 m shelf island in Records Annex (creates authentic aisle + tall-occluder fade test!)
        add('prop_boxes_tall',-15.50,.85,0,0,.08,0,1,{tall:true});
        add('shelf',-15.50,1.90,0,0,Math.PI/2,0,1,{tall:true});
        add('files',-15.50,2.95,0,0,0);
        box(-15.50,1.90,.62,2.75);
        // Empty desk with personality #2 tucked flush against west wall north of archive shelves
        add('prop_empty_desk',-18.48,-6.20,1.44,2.16,Math.PI/2,0,1,{sx:1.2,sy:1.2,sz:1.0});
        // Flat floor cables & spilled papers in the annex aisle
        add('walk_cables',-17.4,-1.2,0,0,Math.PI/2,0,1.1,{flat:true});
        add('prop_paper_pile',-17.3,2.3,0,0,.45,0,.62,{flat:true});
        break;
      case 'meeting':
        // 1.2x game-scale meeting table and chairs; presentation screen against the east wall.
        add('table',16.2,.3,0,0,0,0,.984);
        add('prop_paper_pile',16.15,.55,0,0,.22,.91,.62);
        add('prop_wilted_plant',16.25,-.12,0,0,.4,.91,.78);
        for (const sign of [-1,1]) for (const side of [-1,1])
          add('chair',16.2+.73*sign,.3+.42*side,0,0,-sign*Math.PI/2,0,1.056);
        box(16.2,.3,2.06,1.68);
        add('screen',18.935,.26,.53,1.55,-Math.PI/2,0,1,{tall:true});
        add('prop_plant',15.08,-3.00,.48,.48,0,0,.88);
        // Coat rack flush west of south Meeting Wing desk (16.4 - 1.08 = 15.32)
        add('prop_coat_rack',15.04,3.60,.56,.56,.18,0,1,{tall:true});
        // Archive stacks along east wall cleanly clear of Meeting desks (flush to x = 19.20)
        add('prop_boxes_tall',18.92,-5.45,0,0,-.06,0,1,{tall:true});
        add('prop_boxes',18.92,-6.00,0,0,.1);
        box(18.92,-5.72,.56,1.12);
        add('prop_boxes_tall',18.92,6.05,0,0,.05,0,1,{tall:true});
        add('prop_boxes',18.92,6.60,0,0,-.12);
        box(18.92,6.32,.56,1.12);
        // Flat floor cables under meeting table
        add('walk_cables',16.2,.3,0,0,Math.PI/2,0,1.15,{flat:true});
        break;
    }
  }
  // Cabinets are part of the archive and accounts banks. Snap nearby pots
  // to their host islands so small art gaps never become pathfinding traps.
  for (const p of layout.environmentProps) {
    if (p.id!=='plant') continue;
    const x=p.x/px,z=p.y/px;
    if (x>15) {
      place('meeting','prop_plant',17.72,z<0?-3.00:3.60,.48,.48);
    } else if(x>5) {
      place('wellness','prop_plant',x>10?12.92:4.88,x>10?4.00:7.60,.48,.48);
    } else {
      place(x< -4?'accounts':'atrium','prop_plant',x< -4?-5.28:x,x< -4?-7.40:z,.48,.48);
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
