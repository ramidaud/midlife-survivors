// Real 2D-to-3D office campus planner (93.2 x 62.8 m at 80 px = 1 m).
// Converts START_AREA_LAYOUT districts, walls, gates, structures, desks, and placements
// into 9 frustum-culled district chunks so Phone stays under ~30 room draw calls everywhere.

// Guard crowd.js Int16Array(w*h) limit (max 32,767 cells) on the 93.2 x 62.8 m floor
// without modifying crowd.js: 208 x 140 = 29,120 cells at 0.45 m cell size.
if (window.OFFICE && OFFICE.navigation && OFFICE.navigation.cell < 0.45) {
  OFFICE.navigation.cell = 0.45;
}

window.planCampus = function(layout, px) {
  const b = layout.bounds || { x: -layout.width / 2, y: -layout.height / 2, width: layout.width, height: layout.height };
  const x0 = b.x / px, x1 = (b.x + b.width) / px;
  const z0 = b.y / px, z1 = (b.y + b.height) / px;
  const areas = layout.departments || [];
  const solids = [];
  const floorRects = [];
  const gates = [];
  const chunks = [];
  const byId = {};

  for (const a of areas) {
    const c = { id: a.id, props: [], desks: [], bridges: [], walls: [], floors: [], decals: [], trays: [] };
    byId[c.id] = c;
    chunks.push(c);
  }
  const corrChunk = { id: 'corridors', props: [], desks: [], bridges: [], walls: [], floors: [], decals: [], trays: [] };
  byId.corridors = corrChunk;
  chunks.push(corrChunk);

  const box = (x, z, w, d, tag = 'prop') => {
    if (w > 0.01 && d > 0.01) solids.push({ x, z, w, d, tag });
  };

  function ownerOf(mx, mz, hint) {
    if (hint && byId[hint]) return hint;
    for (const a of areas) {
      const ax0 = (a.x - a.width / 2) / px - 0.8, ax1 = (a.x + a.width / 2) / px + 0.8;
      const az0 = (a.y - a.height / 2) / px - 0.8, az1 = (a.y + a.height / 2) / px + 0.8;
      if (mx >= ax0 && mx <= ax1 && mz >= az0 && mz <= az1) return a.id;
    }
    return 'corridors';
  }

  // 1. Real 31 floor rectangles (all walkable territory; outside is dark navy void)
  for (const f of layout.floors || []) {
    const fx0 = f.x / px, fz0 = f.y / px, fw = f.width / px, fd = f.height / px;
    const rect = { secret:!!f.secret, x0: fx0, z0: fz0, x1: fx0 + fw, z1: fz0 + fd, w: fw, d: fd, cx: fx0 + fw / 2, cz: fz0 + fd / 2, material: f.material, district: f.district || 'corridors' };
    floorRects.push(rect);
    (byId[rect.district] || corrChunk).floors.push(rect);
  }

  // 2. Real merged walls (north/east walls full height 2.65 m; south/west cutaway 0.42 m; glass 2.40 m)
  for (const w of layout.walls || []) {
    const wx = (w.x + w.width / 2) / px;
    const wz = (w.y + w.height / 2) / px;
    const ww = Math.max(0.18, w.width / px);
    const wd = Math.max(0.18, w.height / px);
    const chunkId = ownerOf(wx, wz, w.style === 'kitchen' ? 'breakroom' : w.style === 'parking' ? 'parking' : w.style === 'server' ? 'server' : w.style === 'executive' ? 'executive' : w.style === 'wellness' ? 'wellness' : null);
    const wallRec = { x: wx, z: wz, w: ww, d: wd, axis: w.axis, side: w.side, style: w.style || 'office' };
    byId[chunkId].walls.push(wallRec);
    box(wx, wz, ww, wd, 'wall');
  }

  // 2b. Bullpen Manager glass office & Lobby Elevator bank partitions
  for (const p of layout.partitions || []) {
    if (!p.glass && !p.lift) continue;
    const pw = p.w ?? p.width ?? 16, ph = p.h ?? p.height ?? 16;
    const wx = (p.x + pw / 2) / px;
    const wz = (p.y + ph / 2) / px;
    const ww = Math.max(0.18, pw / px);
    const wd = Math.max(0.18, ph / px);
    const chunkId = p.lift ? 'lobby' : 'bullpen';
    byId[chunkId].walls.push({ x: wx, z: wz, w: ww, d: wd, axis: ww >= wd ? 'x' : 'y', side: 'interior', style: p.lift ? 'lift' : 'glass' });
    box(wx, wz, ww, wd, 'wall');
    if(!p.lift){
      const pane=solids.at(-1);
      pane.fragile='glass';pane.parts=[];
      byId[chunkId].walls.at(-1).pane=pane;
    }
  }

  // 3. Structures (Parking Lot landscaped curb islands)
  for (const s of layout.structures || []) {
    const sx = (s.x + s.width / 2) / px;
    const sz = (s.y + s.height / 2) / px;
    const sw = s.width / px, sd = s.height / px;
    byId.parking.props.push({ key: 'curb_island', x: sx, z: sz, ry: 0, y: 0, sx: sw, sy: 0.22, sz: sd, flat: false, tall: false });
    box(sx, sz, sw, sd, 'structure');
  }

  // 4. Six age-gated doors (real closed blocking doors with overhead signs; ?gates=open unlocks all)
  const params = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
  const cast = !!window.officeCast;
  const forceOpen = params.get('gates') === 'open';
  for (const g of layout.gates || []) {
    const gx = (g.x + g.width / 2) / px;
    const gz = (g.y + g.height / 2) / px;
    const gw = g.width / px;
    const gd = g.height / px;
    gates.push({
      id: g.id,
      name: g.name,
      sign: g.sign,
      age: g.age,
      x: gx,
      z: gz,
      w: gw,
      d: gd,
      fromDistrict: g.fromDistrict,
      toDistrict: g.toDistrict,
      caption: g.caption || '',
      open: forceOpen,
    });
  }
  // 4b. Breakable drywall panels (breaches.js) ride the gate list so collision,
  // crowd re-routing, saves and retries all work like a door. They never open by age.
  const BR = window.OFFICE_BREACHES;
  for (const h of (BR && BR.halls) || []) {
    gates.push({
      id: h.id, name: h.name, sign: '', age: Infinity, breach: true,
      x: (h.x0 + h.x1) / 2, z: h.panelZ, w: h.x1 - h.x0, d: 0.34,
      fromDistrict: h.from, toDistrict: h.to, caption: '',
      open: false, hp: BR.hp, maxHp: BR.hp,
    });
  }

  // 5. Bullpen 1.2x desks (2.16 x 1.44 m footprint, 2.40 m pitch, 1.36 m clear row gap)
  const eq = (a, b) => Math.abs(a - b) < 0.01;
  const PITCH = 2.4;
  for (const a of areas) {
    const c = byId[a.id];
    for (const [u, v, style] of a.desks || []) {
      const x = u / px, z = v / px;
      c.desks.push({ x, z, style, ry: 0, hero: style === 'y2009_1' });
      if (c.desks.some(d => eq(d.x, x - PITCH) && eq(d.z, z))) c.bridges.push([x - PITCH / 2, z]);
    }
    // Split a continuous row at each seam. Include half the connecting
    // strip on each side to preserve the original navigation footprint.
    for (const d of c.desks) {
      const neighbor=dx=>c.desks.some(p=>eq(p.x,d.x+dx)&&eq(p.z,d.z));
      const left=neighbor(-PITCH)?.12:0,right=neighbor(PITCH)?.12:0;
      box(d.x+(right-left)/2,d.z,2.16+left+right,1.44,'desk');
      // The occupied workstation is replaced by a coworker vignette below.
      if(!d.hero)track(d,solids[solids.length-1],'desk');
    }
  }

  function track(prop,solid,kind){
    solid.fixture={kind,style:prop.style,x:prop.x,z:prop.z,ry:prop.ry,draw:[]};
    prop.obstacle=solid;
  }

  // Helper to place props cleanly into a district chunk
  function addProp(chunkId, key, x, z, w = 0, d = 0, ry = 0, y = 0, scale = 1, extra = {}) {
    const c = byId[chunkId] || corrChunk;
    const flat = !!extra.flat;
    const tall = !!extra.tall;
    c.props.push({ key, x, z, ry, y, scale, sx: extra.sx, sy: extra.sy, sz: extra.sz, flat, tall, variant: extra.variant || 0 });
    if (w > 0 && d > 0) {
      box(x,z,w,d,'prop');
      if(key==='visitor_chair')track(c.props[c.props.length-1],solids[solids.length-1],'chair');
      const id=window.OFFICE?.extras?.aliases[key]||key;
      // Keep the printer and cooler used by errands in service.
      if(window.BREAKABLES?.props[id] && !(id==='printer'&&chunkId==='bullpen') &&
          !(id==='water_cooler'&&chunkId==='lobby')){
        const s=solids[solids.length-1];
        s.id=id;s.views=[];s.hp=BREAKABLES.props[id].hp;
        c.props[c.props.length-1].smash=s;
      }
    }
  }

  const TALL_KEYS = new Set([
    'server_rack', 'vending_machine', 'fridge_note', 'coat_rack', 'parking_light',
    'fruit_tree', 'wellness_quiet_pod', 'cable_waterfall', 'gate_hidden_cabinet',
    'ticket_booth', 'cabinet', 'water_cooler', 'offline_lamp', 'wellness_sad_lamp',
    'prop_boxes_tall', 'prop_coat_rack', 'landmark_mailsorter', 'shelf', 'fridge',
  ]);
  const FLAT_KEYS = new Set([
    'paper_drift', 'wellness_yoga_mat', 'putting_mat', 'baseball_base', 'wheel_boot',
    'giant_logo', 'walk_cables', 'welcome', 'yoga',
  ]);
  const WALL_DECAL_KEYS = new Set([
    'birthday_banner', 'hang_cat_high', 'kpi_frame', 'gauge', 'skyline_window',
    'founder_portrait', 'wellness_fun_banner',
  ]);

  // 6. Convert all 208 placements from START_AREA_LAYOUT at 80 px = 1 m
  const specs = layout.assetSpecs || {};
  for (const p of layout.placements || []) {
    const mx = p.x / px, mz = p.y / px;
    // The authored scenes include their own tables. Keep their collision footprints
    // separate from breakable office furniture.
    if(cast && p.id==='conference_table-162'){box(41.07,27.42,.76,.76,'prop');continue;}
    if(cast && p.id==='table_round-104'){box(-28.4,3.595,1.14,1.14,'prop');continue;}
    const spec = specs[p.prop] || { solid: false, mount: 'floor', fp: [0, 0, 0] };
    const chunkId = ownerOf(mx, mz, p.district);
    const mount = p.mount || spec.mount || 'floor';

    // Wall-mounted posters/windows go into the chunk's decal list
    if (WALL_DECAL_KEYS.has(p.prop) || mount === 'wall') {
      byId[chunkId].decals.push({ prop: p.prop, x: mx, z: mz, variant: p.variant || 0 });
      continue;
    }

    // Tabletop ornaments sit elevated above their host table
    if (mount === 'tabletop') {
      const ty = p.prop === 'cake_slice' ? 0.88 : 0.92;
      addProp(chunkId, p.prop, mx, mz, 0, 0, (p.variant || 0) * 0.4, ty, 1, { flat: false, tall: false, variant: p.variant });
      continue;
    }

    const solid = p.solid !== undefined ? !!p.solid : !!spec.solid;
    const [fpW, fpBack, fpFront] = spec.fp || [0, 0, 0];
    let colW = solid ? fpW / px : 0;
    let colD = solid ? (fpBack + fpFront) / px : 0;
    const colZ = solid ? mz - (fpBack - fpFront) / (2 * px) : mz;

    // Orient props cleanly to match their district architecture
    let ry = 0;
    if (p.prop === 'car_compact_campus') {
      // Dave's famous diagonal car (#64 in 2D) is parked askew across two spaces!
      ry = p.id === 'car_compact_campus-64' ? 0.34 : (p.y < -1500 ? 0 : Math.PI);
    } else if (p.prop === 'sofa' && chunkId === 'lobby' && mx > -2.5) {
      ry = -Math.PI / 2;
    } else if (p.prop === 'exec_credenza') {
      ry = -Math.PI / 2;
    } else if (p.prop === 'cart_corral') {
      ry = Math.PI / 2;
    } else if (p.prop === 'vending_machine' && mx < -30) {
      ry = Math.PI / 2;
    } else if (p.prop === 'vending_machine' && mx > 40) {
      ry = -Math.PI / 2;
    }

    // Game-scale 1.2x on sit-at furniture (tables, sofas, chairs, desks)
    const sitAt = p.prop === 'conference_table' || p.prop === 'table_round' || p.prop === 'sofa' ||
      p.prop === 'visitor_chair' || p.prop === 'executive_desk' || p.prop === 'reception_counter';
    const scale = sitAt ? 1.12 : 1.0;

    // Keep collision footprints compact enough that all 2D-validated routes stay >= 1.2 m open
    if (solid) {
      colW = Math.min(colW, 2.8);
      colD = Math.min(colD, 1.45);
    }

    addProp(chunkId, p.prop, mx, colZ, colW, colD, ry, 0, scale, {
      flat: FLAT_KEYS.has(p.prop),
      tall: TALL_KEYS.has(p.prop),
      variant: p.variant || 0,
    });
    if(solid&&p.prop==='server_rack'&&mx>=1.9&&mx<7&&mz<-26){
      const rack=solids.at(-1);
      rack.rack=true;rack.viewsRack=[];
      byId[chunkId].props.at(-1).rack=rack;
    }
  }

  if(cast){
    // Keep the workstation collision calculated above, replace only the rendered desk.
    const bullpen=byId.bullpen;
    if(bullpen)bullpen.desks=bullpen.desks.filter(d=>!(eq(d.x,20.4)&&eq(d.z,-5.2)));
    box(-28.4,2.97,.82,.84,'coworker');
    box(40.30,27.02,.88,.87,'coworker');
  }
  if(params.get('bosses')!=='0' && params.get('diag')!=='1' &&
     !(params.get('meter')==='1' && Number(params.get('bills'))>0))
  {
    box(6.8,-24.51,1.56,.68,'planningCart');
    box(25.38,-5.38,1.84,1.57,'bullpenSeat');
    for(let j=0;j<3;j++)box(-21.32+.64*j,2.95+.354*j,.68,.65,'partySeat');
  }
  // 7. Signature architectural additions requested for each district:
  // Lobby Reception Desk (from officeLoop.workstations 'reception' at x=392, y=-498)
  addProp('lobby', 'reception_counter', 4.90, -6.22, 3.60, 0.90, 0, 0, 1.12, { tall: false });
  // Lobby welcome mat + Supply Closet accent boxes near hidden cabinet (-8.85, 2.80)
  addProp('lobby', 'welcome', 0.0, -3.70, 0, 0, 0, 0, 1.0, { flat: true });
  addProp('lobby', 'prop_coat_rack', -8.85, 1.65, 0.45, 0.45, 0.2, 0, 1.0, { tall: true });

  // Parking Lot fill (Dec 25 playtest): the lot read as empty. Maple Hollow's mall lot is packed in
  // rows with the same four car colors, so the lot gets the same treatment: a parallel row down the
  // west curb, the ends of the open rows, and gaps beside the curb islands. Routes stay wider than 2.8 m.
  // [x, z, variant, ry, w, d]; ry 0/PI keeps the nose-in rows, +-PI/2 is parallel parking.
  const LOT_CARS = [
    [-37.0, -26.2, 2, Math.PI / 2, 0.8, 1.5], [-37.0, -22.6, 3, Math.PI / 2, 0.8, 1.5],
    [-37.0, -17.8, 1, Math.PI / 2, 0.8, 1.5], [-37.0, -12.6, 4, Math.PI / 2, 0.8, 1.5],
    [-37.0, -10.2, 0, Math.PI / 2, 0.8, 1.5],
    [-18.4, -22.9, 4, 0, 1.5, 0.8], [-16.0, -22.9, 1, 0, 1.5, 0.8],
    [-18.4, -12.3, 3, Math.PI, 1.5, 0.8],
    [-26.8, -8.3, 2, Math.PI, 1.5, 0.8], [-25.0, -8.3, 0, Math.PI, 1.5, 0.8],
  ];
  for (const [cx, cz, variant, cry, cw, cd] of LOT_CARS) {
    addProp('parking', 'car_compact_campus', cx, cz, cw, cd, cry, 0, 1.0, { variant });
  }
  // Painted bay lines for the new cars (the layout list is shared with the floor painter).
  if (!layout.__lotBays) {
    layout.__lotBays = true;
    layout.floorDecor = layout.floorDecor || [];
    for (const [cx, cz, , cry] of LOT_CARS) {
      const para = Math.abs(Math.sin(cry)) > 0.5;
      const w = para ? 1.2 : 1.8, h = para ? 1.8 : 1.2;
      layout.floorDecor.push({ kind: 'parking-bay', x: (cx - w / 2) * px, y: (cz - (para ? h / 2 : 0.6)) * px,
        width: w * px, height: h * px });
    }
  }

  // Parking Lot Ticket Booth right inside the Parking entrance (clear of gate at -12.0, -9.0)
  addProp('parking', 'ticket_booth', -14.10, -8.35, 1.15, 1.15, Math.PI / 2, 0, 1.0, { tall: true });

  // Server Room overhead cable trays (non-blocking visual landmarks above the rack aisles!)
  byId.server.trays.push(
    { x: 5.5, z: -26.2, w: 22.0, d: 0.45, y: 2.30 },
    { x: 5.5, z: -22.2, w: 22.0, d: 0.45, y: 2.30 },
    { x: 5.5, z: -18.2, w: 18.0, d: 0.45, y: 2.30 },
    { x: 1.5, z: -22.2, w: 0.45, d: 9.2, y: 2.30 },
    { x: 11.5, z: -22.2, w: 0.45, d: 9.2, y: 2.30 }
  );

  // Conference Rooms: 3 mounted projector screens inside SYNERGY, BANDWIDTH, ALIGNMENT pods
  for (const pxCenter of [32.0, 41.0, 50.0]) {
    addProp('conference', 'projector_screen', pxCenter, 22.25, 0, 0, 0, 0, 1.0, { tall: true });
  }

  // Bullpen clutter: cable bundles under pods + archive stacks by north wall
  // Archive stacks sit west of the Executive shortcut (breaches.js A).
  addProp('bullpen', 'prop_boxes_tall', 23.0, -12.55, 0.56, 0.56, 0.06, 0, 1.0, { tall: true });
  addProp('bullpen', 'prop_boxes', 23.6, -12.55, 0.48, 0.48, -0.08, 0, 1.0);
  addProp('bullpen', 'prop_coat_rack', 17.0, -12.50, 0.52, 0.52, 0.3, 0, 1.0, { tall: true });

  // Local copiers share power with the desk islands. The original printer
  // stays first in the Bullpen for its errand. These never roll prop loot.
  for(const [x,z] of [[24.74,-5.2],[38.22,-8],[44.18,-5.2],[43,3.2]]){
    addProp('bullpen','printer',x,z,.86,.82,0,0,.88);
    const s=solids[solids.length-1];
    s.id='printer';s.podCopier=true;s.views=[];
    byId.bullpen.props.at(-1).smash=s;
  }

  // Append after the saved prop list, so older shifts keep their indices.
  addProp('bullpen','water_cooler',29.25,6.30,.68,.68,Math.PI,0,1,{tall:true});
  for(const [x,z] of [[25.75,6.37],[37.65,-9.98]]){
    box(x,z,1.56,.53,'archive');
    const unit=solids.at(-1);
    unit.fragile='shelf';unit.parts=[];
    (byId.bullpen.archives??=[]).push(unit);
  }

  // Break Room clutter: extra archive box & paper drift near kitchenette
  addProp('breakroom', 'prop_boxes', -26.0, -0.60, 0.50, 0.50, 0.1, 0, 1.0);

  return {
    areas,
    chunks,
    solids,
    floorRects,
    gates,
    bounds: { x0, x1, z0, z1 },
    X: Math.max(Math.abs(x0), Math.abs(x1)),
    Z: Math.max(Math.abs(z0), Math.abs(z1)),
  };
};

// Shared campus floor canvas: paints ONLY the 31 real floor rectangles with district-specific
// Clean 3D textures (vinyl, carpet, asphalt bays, kitchen tiles, server grid + circuit tape,
// oak parquet, cork) while leaving negative space between wings in deep devlog navy.
window.campusFloor = function(T, layout, high = false) {
  const b = layout.bounds;
  const cw = high ? 4096 : 2048;
  const ch = Math.round(cw * (b.height / b.width));
  const sx = cw / b.width;
  const sy = ch / b.height;

  const canvas = document.createElement('canvas');
  canvas.width = cw;
  canvas.height = ch;
  const ctx = canvas.getContext('2d');

  // Deep navy void outside floor polygons
  ctx.fillStyle = '#171C35';
  ctx.fillRect(0, 0, cw, ch);

  const tx = x => (x - b.x) * sx;
  const ty = y => (y - b.y) * sy;

  const MAT_FILL = {
    vinyl:      '#546D7A',
    carpet:     '#435D6C',
    asphalt:    '#2A3244',
    kitchen:    '#6A7D7B',
    server:     '#222E40',
    conference: '#396166',
    executive:  '#6A5342',
    wellness:   '#7F745C',
    wood:       '#7B6550',
  };

  // 1. Paint each of the 31 real floor rectangles + crisp subtle architectural tile grid
  for (const f of layout.floors || []) {
    const x = tx(f.x), y = ty(f.y), w = f.width * sx, h = f.height * sy;
    ctx.fillStyle = MAT_FILL[f.material] || '#456070';
    ctx.fillRect(x, y, w, h);

    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();

    if (f.material === 'kitchen') {
      // Subtle ceramic checkerboard
      const step = 48 * sx;
      ctx.fillStyle = 'rgba(242, 215, 161, 0.08)';
      for (let gx = x; gx < x + w; gx += step) {
        for (let gy = y; gy < y + h; gy += step) {
          if ((Math.floor((gx - x) / step) + Math.floor((gy - y) / step)) % 2 === 0) {
            ctx.fillRect(gx, gy, step, step);
          }
        }
      }
    } else if (f.material === 'server') {
      // Raised cool server floor tiles
      const step = 64 * sx;
      ctx.strokeStyle = 'rgba(131, 168, 154, 0.18)';
      ctx.lineWidth = Math.max(1, 1.5 * sx);
      for (let gx = x; gx < x + w; gx += step) {
        ctx.beginPath(); ctx.moveTo(gx, y); ctx.lineTo(gx, y + h); ctx.stroke();
      }
      for (let gy = y; gy < y + h; gy += step) {
        ctx.beginPath(); ctx.moveTo(x, gy); ctx.lineTo(x + w, gy); ctx.stroke();
      }
    } else if (f.material === 'executive' || f.material === 'wood') {
      // Warm oak plank lines
      const step = 36 * sy;
      ctx.strokeStyle = 'rgba(23, 28, 53, 0.16)';
      ctx.lineWidth = Math.max(1, 1.2 * sx);
      for (let gy = y; gy < y + h; gy += step) {
        ctx.beginPath(); ctx.moveTo(x, gy); ctx.lineTo(x + w, gy); ctx.stroke();
      }
    } else if (f.material === 'wellness') {
      // Warm cork tile speckles
      const step = 64 * sx;
      ctx.strokeStyle = 'rgba(242, 215, 161, 0.12)';
      ctx.lineWidth = Math.max(1, 1.2 * sx);
      for (let gx = x; gx < x + w; gx += step) {
        ctx.beginPath(); ctx.moveTo(gx, y); ctx.lineTo(gx, y + h); ctx.stroke();
      }
      for (let gy = y; gy < y + h; gy += step) {
        ctx.beginPath(); ctx.moveTo(x, gy); ctx.lineTo(x + w, gy); ctx.stroke();
      }
    } else if (f.material === 'vinyl' || f.material === 'carpet' || f.material === 'conference') {
      const step = 96 * sx;
      ctx.strokeStyle = 'rgba(255, 240, 207, 0.06)';
      ctx.lineWidth = Math.max(1, 1.2 * sx);
      for (let gx = x; gx < x + w; gx += step) {
        ctx.beginPath(); ctx.moveTo(gx, y); ctx.lineTo(gx, y + h); ctx.stroke();
      }
      for (let gy = y; gy < y + h; gy += step) {
        ctx.beginPath(); ctx.moveTo(x, gy); ctx.lineTo(x + w, gy); ctx.stroke();
      }
    }
    ctx.restore();
  }

  // 2. Paint all 135 floorDecor markings (parking bays, crosswalks, server circuit tape, rugs, etc.)
  for (const d of layout.floorDecor || []) {
    const x = tx(d.x), y = ty(d.y), w = (d.width || 64) * sx, h = (d.height || 64) * sy;
    if (d.kind === 'parking-bay' || d.kind === 'reserved-bay') {
      ctx.strokeStyle = d.kind === 'reserved-bay' ? '#F2D7A1' : 'rgba(255, 240, 207, 0.65)';
      ctx.lineWidth = Math.max(1.5, 4 * sx);
      ctx.strokeRect(x, y, w, h);
    } else if (d.kind === 'road-dashes') {
      ctx.fillStyle = 'rgba(242, 215, 161, 0.65)';
      ctx.fillRect(x, y, w, Math.max(2, h));
    } else if (d.kind === 'crosswalk') {
      ctx.fillStyle = 'rgba(255, 240, 207, 0.65)';
      const stripes = 6, sw = w / (stripes * 2);
      for (let i = 0; i < stripes; i++) ctx.fillRect(x + i * sw * 2, y, sw, h);
    } else if (d.kind === 'lane-arrow') {
      ctx.fillStyle = 'rgba(242, 215, 161, 0.55)';
      ctx.beginPath();
      ctx.moveTo(x, y + h * 0.5);
      ctx.lineTo(x + w * 0.65, y);
      ctx.lineTo(x + w * 0.65, y + h);
      ctx.closePath();
      ctx.fill();
    } else if (d.kind === 'circuit-tape' || d.kind === 'server-light') {
      ctx.fillStyle = d.kind === 'server-light' ? 'rgba(111, 168, 122, 0.42)' : 'rgba(131, 168, 154, 0.45)';
      ctx.fillRect(x, y, Math.max(2, w), Math.max(2, h));
    } else if (d.kind === 'rug' || d.kind === 'team-rug' || d.kind === 'welcome-rug' || d.kind === 'wellness-island') {
      ctx.fillStyle = d.kind === 'wellness-island' ? 'rgba(131, 168, 154, 0.35)' :
        d.kind === 'welcome-rug' ? 'rgba(48, 55, 80, 0.55)' : 'rgba(62, 119, 117, 0.32)';
      ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = 'rgba(242, 215, 161, 0.45)';
      ctx.lineWidth = Math.max(1.5, 3 * sx);
      ctx.strokeRect(x, y, w, h);
    } else if (d.kind === 'staff-tape' || d.kind === 'cable-cover' || d.kind === 'microwave-queue') {
      ctx.fillStyle = d.kind === 'staff-tape' ? 'rgba(242, 215, 161, 0.5)' : 'rgba(23, 28, 53, 0.42)';
      ctx.fillRect(x, y, Math.max(2, w), Math.max(2, h));
    } else if (d.kind === 'light-pool' || d.kind === 'window-shape') {
      ctx.fillStyle = 'rgba(255, 240, 207, 0.10)';
      ctx.fillRect(x, y, w, h);
    }
  }

  // Executive Corner Office plush russet rug + putting green strip
  ctx.fillStyle = 'rgba(135, 76, 59, 0.48)';
  ctx.fillRect(tx(3700), ty(-2150), 580 * sx, 680 * sy);
  ctx.strokeStyle = 'rgba(242, 215, 161, 0.55)';
  ctx.lineWidth = Math.max(2, 4 * sx);
  ctx.strokeRect(tx(3700), ty(-2150), 580 * sx, 680 * sy);

  // 3. Crisp painted district names on the floor (quiet sage-cream so Bills still pop on top)
  ctx.fillStyle = 'rgba(255, 240, 207, 0.55)';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const fontPx = Math.max(11, Math.round(34 * sx));
  ctx.font = `700 ${fontPx}px Silkscreen, monospace`;
  for (const a of layout.departments || []) {
    const cx = tx(a.tour ? a.tour[0] : a.x);
    const cy = ty((a.tour ? a.tour[1] : a.y) + 125);
    ctx.fillText(a.shortName.toUpperCase(), cx, cy);
  }

  // 4. Crisp short floor labels from layout.labels (e.g. ONE WAY?, SYNERGY, BANDWIDTH, ALIGNMENT, LIFTS)
  const smallPx = Math.max(8, Math.round(20 * sx));
  ctx.font = `700 ${smallPx}px Silkscreen, monospace`;
  ctx.fillStyle = 'rgba(242, 215, 161, 0.72)';
  for (const l of layout.labels || []) {
    const text = (l.text || '').replace(/\n/g, ' ');
    if (!text) continue;
    ctx.fillText(text, tx(l.x), ty(l.y));
  }

  const map = new T.CanvasTexture(canvas);
  map.encoding = T.sRGBEncoding;
  map.anisotropy = 4;
  return map;
};

window.campusStart = function(params) {
  const spot = params.get('spot') || (params.get('diag') === '1' ? 'busy' : 'lobby');
  const tour = OFFICE_LAYOUT.tour || {};
  let pt = tour[spot];
  if (!pt) {
    const d = (OFFICE_LAYOUT.departments || []).find(a => a.id === spot);
    pt = d ? d.tour : OFFICE_LAYOUT.spawn;
  }
  return { x: pt[0] / OFFICE.pixels, z: pt[1] / OFFICE.pixels, face: OFFICE.start.face };
};
