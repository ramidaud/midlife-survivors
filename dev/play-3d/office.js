// Real 93.2 x 62.8 m 3D office campus (eight districts, six animated age-gated doors, Supply Closet).
// Chunked by district so Phone stays under ~30 room draw calls everywhere on campus.
window.createOffice = function(stage, quality, rush) {
  'use strict';
  const T = THREE;
  const urlParams = new URLSearchParams(location.search);

  // Rigged breakables (Workshop smash-* GLBs, Dec 16): one skeleton per prop, baked clips
  // intact / hit / crack / cracked / break / broken / regrow. ?rigs=0 falls back to the old squash.
  const useRigs = urlParams.get('rigs') !== '0';
  const activeRigs = new Set();
  function cloneSkinned(src) {
    const clone = src.clone(true), a = [], b = [];
    src.traverse(o => a.push(o)); clone.traverse(o => b.push(o));
    for (let i = 0; i < a.length; i++) {
      if (!a[i].isSkinnedMesh) continue;
      const bones = a[i].skeleton.bones.map(bone => b[a.indexOf(bone)]);
      b[i].bind(new THREE.Skeleton(bones, a[i].skeleton.boneInverses), a[i].bindMatrix);
    }
    return clone;
  }
  function makeRig(gltf) {
    const root = cloneSkinned(gltf.scene), mixer = new THREE.AnimationMixer(root), acts = {};
    for (const clip of gltf.animations) {
      acts[clip.name] = mixer.clipAction(clip);
      acts[clip.name].setLoop(THREE.LoopOnce, 1);
      acts[clip.name].clampWhenFinished = true;
    }
    let cur = 'intact', left = 0, then = null;
    const rig = {
      root, get state() { return cur; },
      hold(name) {
        mixer.stopAllAction(); acts[name].reset().play(); mixer.update(0);
        cur = name; left = 0; then = null; activeRigs.delete(rig);
      },
      once(name, next) {
        mixer.stopAllAction(); acts[name].reset().play();
        left = acts[name].getClip().duration; then = next; activeRigs.add(rig);
      },
      // Move to a state. With animate, play the matching clip on the way.
      show(state, animate) {
        if (!animate || state === cur) { rig.hold(state); return; }
        if (state === 'broken') rig.once('break', 'broken');
        else if (state === 'intact' && cur === 'broken') rig.once('regrow', 'intact');
        else if (state === 'cracked' && cur === 'intact') rig.once('crack', 'cracked');
        else rig.hold(state);
        if (activeRigs.has(rig)) cur = state;
      },
      hit() { if (cur !== 'broken') rig.once('hit', cur); },
      update(dt) {
        mixer.update(dt); left -= dt;
        if (left <= 0) rig.hold(then || cur);
      },
    };
    rig.hold('intact');
    return rig;
  }

  // Glowing props (Workshop Stop 2, Dec 16): the space heater and the CRT stack carry a material
  // named "pulse". The GLBs hold the loop as a KHR_animation_pointer track that the pinned r128 loader
  // cannot play, so the loop is baked into models/glow/pulse.json (30 fps emissiveFactor) and sampled
  // here. ?glow=0 keeps the old static heater and skips the CRT.
  const useGlow = urlParams.get('glow') !== '0';
  const glowFrames = {}, glowMats = [], glowSrc = {};
  let pulseTime = 0;
  const glowInk = new THREE.MeshBasicMaterial({ color: 0x171c35, side: THREE.BackSide });
  glowInk.onBeforeCompile = sh => {
    sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed += normal * .008;');
  };
  glowInk.customProgramCacheKey = () => 'glow-ink';
  // Drop the animation block from a GLB (the pointer track crashes the r128 loader), keep the geometry.
  async function loadGlow(loader, url) {
    const buf = await (await officeFetch(url)).arrayBuffer(), view = new DataView(buf);
    const jsonLen = view.getUint32(12, true);
    const json = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, jsonLen)));
    delete json.animations;
    json.extensionsUsed = (json.extensionsUsed || []).filter(e => e !== 'KHR_animation_pointer');
    const text = new TextEncoder().encode(JSON.stringify(json));
    const padded = new Uint8Array(Math.ceil(text.length / 4) * 4).fill(32);
    padded.set(text);
    const tail = new Uint8Array(buf, 20 + jsonLen);
    const out = new Uint8Array(20 + padded.length + tail.length), dv = new DataView(out.buffer);
    out.set(new Uint8Array(buf, 0, 12)); // magic, version
    dv.setUint32(8, out.length, true);
    dv.setUint32(12, padded.length, true);
    out.set(new Uint8Array(buf, 16, 4), 16); // chunk type JSON
    out.set(padded, 20);
    out.set(tail, 20 + padded.length);
    return new Promise((ok, no) => loader.parse(out.buffer, '', ok, no));
  }
  function tickGlow(dt) {
    if (!glowMats.length) return;
    pulseTime += dt;
    for (const g of glowMats) {
      const f = glowFrames[g.key], v = f[Math.floor(pulseTime * 30 + g.phase) % f.length];
      g.mat.emissive.setRGB(v[0], v[1], v[2]);
    }
  }

  // Devlog palette (coffee orange stays with Artie's mug and weapons only)
  const P = {
    navy:       0x171c35,
    slate:      0x303750,
    slateLight: 0x526078,
    carpet:     0x456070,
    slabEdge:   0x6f8d96,
    teal:       0x3e7775,
    sage:       0x83a89a,
    oak:        0xa88b70,
    cream:      0xf2d7a1,
    paper:      0xfff0cf,
    russet:     0x874c3b,
    crt:        0x6fa87a,
    water:      0x5a9db8,
  };

  const plan = planCampus(OFFICE_LAYOUT, OFFICE.pixels);
  if(typeof planLivingOffice==='function')planLivingOffice(plan,rush);
  const bounds = {
    x0: plan.bounds.x0 + 0.35,
    x1: plan.bounds.x1 - 0.35,
    z0: plan.bounds.z0 + 0.35,
    z1: plan.bounds.z1 - 0.35,
  };
  const yaw = -45;
  const uFinish = { value: 1.0 };
  const uLoopTime = { value: 0.0 };
  const uHeroPos = { value: new T.Vector3(0, 0.90, 0) };

  let sharedDecalMat = null;
  let richSignsMat = { phone: null, high: null };
  const city={};
  let execSkylineMat = { phone: null, high: null };
  let catalog = {};
  const qualityGroups = { phone: null, high: null };
  const gateVisuals = new Map();

  // ---------------------------------------------------------------- fast spatial-hashed collision + dynamic gates
  const CELL = 4.0;
  const gridX0 = plan.bounds.x0 - 2.0, gridZ0 = plan.bounds.z0 - 2.0;
  const gridW = Math.ceil((plan.bounds.x1 - plan.bounds.x0 + 4.0) / CELL) + 1;
  const gridH = Math.ceil((plan.bounds.z1 - plan.bounds.z0 + 4.0) / CELL) + 1;
  const buckets = Array.from({ length: gridW * gridH }, () => []);
  const sx0 = [], sx1 = [], sz0 = [], sz1 = [];

  for (let i = 0; i < plan.solids.length; i++) {
    const s = plan.solids[i];
    const x0 = s.x - s.w * 0.5, x1 = s.x + s.w * 0.5;
    const z0 = s.z - s.d * 0.5, z1 = s.z + s.d * 0.5;
    sx0.push(x0); sx1.push(x1); sz0.push(z0); sz1.push(z1);
    const cx0 = Math.max(0, Math.floor((x0 - 1.0 - gridX0) / CELL));
    const cx1 = Math.min(gridW - 1, Math.floor((x1 + 1.0 - gridX0) / CELL));
    const cz0 = Math.max(0, Math.floor((z0 - 1.0 - gridZ0) / CELL));
    const cz1 = Math.min(gridH - 1, Math.floor((z1 + 1.0 - gridZ0) / CELL));
    for (let cz = cz0; cz <= cz1; cz++) {
      for (let cx = cx0; cx <= cx1; cx++) buckets[cx + cz * gridW].push(i);
    }
  }

  // Exported gates list + animated openGate(id) hook for Claude's age clock
  const gates = plan.gates.map(g => ({
    id: g.id,
    name: g.name,
    sign: g.sign,
    age: g.age,
    x: g.x,
    z: g.z,
    w: g.w,
    d: g.d,
    fromDistrict: g.fromDistrict,
    toDistrict: g.toDistrict,
    open: g.open,
    breach: !!g.breach, hp: g.hp, maxHp: g.maxHp,
    _anim: g.open ? 1 : 0,
    _opening: false,
  }));

  const fRects = plan.floorRects;
  function inFloor(x, z) {
    for (let i = 0, len = fRects.length; i < len; i++) {
      const f = fRects[i];
      if (x >= f.x0 - 0.08 && x <= f.x1 + 0.08 && z >= f.z0 - 0.08 && z <= f.z1 + 0.08) return true;
    }
    return false;
  }

  function free(x, z, r) {
    if (!inFloor(x, z)) return false;
    // Check 6 age-gated doors first (closed doors block until open animation completes)
    for (let i = 0, len = gates.length; i < len; i++) {
      const g = gates[i];
      if (!g.open && x + r > g.x - g.w * 0.5 && x - r < g.x + g.w * 0.5 &&
          z + r > g.z - g.d * 0.5 && z - r < g.z + g.d * 0.5) return false;
    }
    const cx = Math.floor((x - gridX0) / CELL);
    const cz = Math.floor((z - gridZ0) / CELL);
    if (cx < 0 || cx >= gridW || cz < 0 || cz >= gridH) return false;
    const list = buckets[cx + cz * gridW];
    for (let k = 0, len = list.length; k < len; k++) {
      const i = list[k];
      if(plan.solids[i].open)continue;
      if (x + r > sx0[i] && x - r < sx1[i] && z + r > sz0[i] && z - r < sz1[i]) return false;
    }
    return true;
  }

  function move(a, r, dx, dz) {
    if (dx && free(a.x + dx, a.z, r)) a.x += dx;
    if (dz && free(a.x, a.z + dz, r)) a.z += dz;
    if (a.x < bounds.x0) a.x = bounds.x0; else if (a.x > bounds.x1) a.x = bounds.x1;
    if (a.z < bounds.z0) a.z = bounds.z0; else if (a.z > bounds.z1) a.z = bounds.z1;
  }

  function openGate(id) {
    const g = gates.find(item => item.id === id);
    if (!g || g.open || g._opening) return false;
    if (g.breach) g.hp = 0; // restoring a saved run: it was already smashed
    g._opening = true;
    return true;
  }

  // ---------------------------------------------------------------- three.js Soft Clean 3D setup
  let renderer, scene, camera, sun, hemi, ambient, floorMesh, lamps = null;
  const lampsOff = urlParams.get('lights') === 'off';
  let lampsEnabled = !lampsOff;
  let focusX = 0, focusZ = 0;

  const surfaces = urlParams.get('surfaces') !== '0';
  const decor = urlParams.get('decor') !== '0';
  const mood = urlParams.get('mood') !== '0';
  const grownLook = urlParams.get('look') !== 'old' && window.OFFICE && window.OFFICE.lookGrown ? window.OFFICE.lookGrown : null;

  // Kit 3 placements hug existing boundaries. No addition to plan.solids.
  // [mesh, x, z, yaw, height above floor, scale]
  const dressing = {
    lobby: [['lost', 5.2,-10.19], ['balloon',5.76,-10.19], ['recycle',-6.2,-10.19],
      ['plant_dead',-9.19,-2.4], ['moving',-4.1,8.59], ['trash',10.8,4.19]],
    bullpen: [['whiteboard',21,-12.59], ['moving',22,-12.59], ['monitors',22.65,-12.59],
      ['heater',21.9,9.99], ['recycle',33.3,9.99], ['balloon',49,-10.19],
      ['trash',51.99,-3.6,-1.57], ['moving',45,6.19], ['plant_dead',45.6,6.19]],
    parking: [['cones',-37.59,-22.7,-1.57], ['cones',-37.59,-12.2,-1.57], ['trash',-37.59,-10.4]],
    breakroom: [['notes',-16.35,-.295,0,.42], ['mop',-19,-1.39], ['trash',-19.55,-1.39],
      ['recycle',-32.9,-1.39], ['balloon',-28.4,20.19], ['moving',-14,20.19]],
    server: [['crt_stack',-2.5,-27.79], ['fan',-1.14,-27.68,1.17], ['monitors',-4.5,-27.79], ['moving',-3.87,-27.79]],
    conference: [['pizza',41.8,12.01], ['pizza',42.39,12.01,.08], ['balloon',42.93,12.01],
      ['whiteboard',53.99,16.5,-1.57], ['trash',53.99,27.9,-1.57], ['recycle',31,31.39],
      ['moving',49.6,31.39], ['plant_dead',31.6,14.41]],
    executive: [['clubs',49.4,-27.79], ['heater',53.99,-19.4,-1.57], ['plant_dead',47.6,-27.79]],
    wellness: [['beanbag',15.55,21.8,0,0,.87]],
  };
  const districts = Object.keys(dressing);
  const tileOf = c => Math.max(0, districts.indexOf(c.id));
  const sheet = { value: null }, ink = { value: null }, lighting = { value: null };
  const { x0, z0, x1, z1 } = plan.bounds;
  const campusUV = new T.Vector4(x0, z0, 1 / (x1 - x0), 1 / (z1 - z0));

  function canvasLayer(width) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = Math.round(width * (z1 - z0) / (x1 - x0));
    return canvas;
  }

  function worldContext(canvas) {
    const ctx = canvas.getContext('2d');
    ctx.scale(canvas.width / (x1 - x0), canvas.height / (z1 - z0));
    ctx.translate(-x0, -z0);
    return ctx;
  }

  function pool(ctx, x, z, w, d, color) {
    ctx.save();
    ctx.translate(x,z);
    ctx.scale(w,d);
    const g = ctx.createRadialGradient(0,0,0,0,0,1);
    g.addColorStop(0, color);
    g.addColorStop(1, color.slice(0,7)+'00');
    ctx.fillStyle = g;
    ctx.fillRect(-1,-1,2,2);
    ctx.restore();
  }

  // Static RGB light map. R stores contact darkening, G warm and B cool light.
  // Sample the same projection on desktops, without the floor occlusion.
  function bakeLight() {
    const canvas = canvasLayer(1024);
    const ctx = worldContext(canvas);
    ctx.fillStyle = '#000';
    ctx.fillRect(x0,z0,x1-x0,z1-z0);
    ctx.globalCompositeOperation = 'lighter';
    const wallAO = grownLook ? grownLook.wallAO : '#540000';
    const propAOInner = grownLook ? grownLook.propAOInner : '#ff0000';
    const propAOOuter = grownLook ? grownLook.propAOOuter : '#860000';
    const windowBeam = grownLook ? grownLook.windowBeam : '#0091bb';
    const lampHalo = grownLook ? grownLook.lampPoolHalo : '#00ac00';
    const lampCore = grownLook ? grownLook.lampPoolCore : '#006d00';
    const coolPool = grownLook ? grownLook.coolPool : '#000083';
    for (const c of plan.chunks) {
      for (const w of c.walls) {
        for (let s = -.5; s < .5; s += .4 / Math.max(w.w,w.d)) {
          pool(ctx,w.x + (w.w>w.d ? s*w.w : 0),w.z + (w.d>w.w ? s*w.d : 0),1,1,wallAO);
        }
      }
      for (const p of [...c.props,...c.desks]) {
        if (p.flat) continue;
        const foot = plan.solids.find(a => Math.abs(a.x-p.x)+Math.abs(a.z-p.z)<.02);
        const w = p.style ? 1.5 : (foot?.w || .65)*.76+.41;
        const d = p.style ? 1 : (foot?.d || .65)*.73+.34;
        pool(ctx,p.x,p.z,w,d,propAOInner);
        pool(ctx,p.x,p.z,w*1.35,d*1.35,propAOOuter);
      }
      if (decor) for (const [key,x,z] of dressing[c.id] || []) {
        if (key !== 'notes') pool(ctx,x,z,.75,.66,propAOInner);
      }
    }
    for (const a of buildCampusLightAnchors()) {
      if (a.kind === 'window') {
        ctx.save();
        ctx.translate(a.x,a.z);
        // Project along the sun. Start inside the east window reveal.
        if (a.x > 53) ctx.translate(-1.6,-1);
        ctx.rotate(-Math.atan2(12,16));
        for (let i=0;i<3;i++) {
          const g = ctx.createLinearGradient(0,0,0,4);
          g.addColorStop(0,windowBeam);
          g.addColorStop(1,'#000000');
          ctx.fillStyle = g;
          ctx.fillRect(i*.78-1.14,0,.72,4);
        }
        ctx.restore();
      } else {
        const warm = a.kind === 'lamp' || a.color === 0xffd49a;
        pool(ctx,a.x,a.z,1.86,1.86,warm ? lampHalo : coolPool);
        if (warm) pool(ctx,a.x,a.z,.94,.94,lampCore);
      }
    }
    lighting.value = new T.CanvasTexture(canvas);
    lighting.value.flipY = false;
  }

  function flatDetail(ctx, key, x, z, angle) {
    ctx.save();
    ctx.translate(x,z);
    ctx.rotate(angle);
    const navy = '#222c43', cream = '#f1dfb9';
    function rect(color,x,y,w,h) {
      ctx.fillStyle=color;
      ctx.fillRect(x,y,w,h);
    }
    function arc(color,r,start,end,width) {
      ctx.beginPath();
      ctx.arc(0,0,r,start,end);
      ctx.lineWidth=width;
      ctx.strokeStyle=color;
      ctx.stroke();
    }
    if (key === 'paper') {
      for (let i=0;i<3;i++) {
        ctx.translate(.16,.08);
        ctx.rotate(.43);
        rect(i===1?'#91b4ae':cream,-.15,-.2,.3,.4);
        for (let j=0;j<3;j++) rect('#677685',-.1,-.14+j*.066,.18,.026);
      }
    } else if (key === 'lanyard') {
      ctx.scale(.54,1);
      arc('#983f54',.29,0,6.29,.069);
      rect(cream,-.22,.25,.44,.28);
      rect('#40767e',-.2,.29,.4,.07);
    } else if (key === 'cable') {
      for (let j=0;j<2;j++) {
        ctx.beginPath();
        ctx.moveTo(-1.14,0);
        ctx.bezierCurveTo(-.3,.51,.19,-.38,1.14,.14);
        ctx.strokeStyle=j?navy:'#394e5c';
        ctx.lineWidth=.057;
        ctx.stroke();
        ctx.translate(0,.079);
      }
      for (const i of [-.74,.68]) rect('#b0b4ad',i,-.23,.168,.346);
    } else if (key === 'wet') {
      arc('#c7dfdaac',.67,.15,6.14,.044);
      rect('#d5bf75',-.54,-.14,1.08,.28);
      ctx.fillStyle=navy;
      ctx.textAlign='center';
      ctx.font='bold .17px monospace';
      ctx.fillText('WET FLOOR',0,.06);
    } else if (key === 'sticker') {
      arc('#e5ce959a',.26,0,6.29,.054);
      ctx.rotate(.75);
      rect(cream,-.12,-.12,.24,.064);
      rect(cream,.06,-.12,.06,.24);
    } else if (key === 'rug') {
      rect('#385961',-1.41,-.81,2.82,1.62);
      rect('#acb5a1',-1.33,-.73,2.66,1.46);
      rect('#477878',-1.26,-.66,2.52,1.32);
      for (const i of [-1,1]) rect('#9bb5a0',i*1.08,-.64,.046,1.28);
    } else {
      for (let i=0;i<4;i++) arc('#212b423d',.46+i*.059,i*.9,i*.9+1.15,.043);
    }
    ctx.restore();
  }

  // Wayfinding (Dec 15, Rami): cream floor tape leads into every doorway and
  // breakable hall, so you can read where the routes go. Painted into the floor
  // ink, so it costs no draw calls. ?tape=0 hides it.
  const tapeOn = urlParams.get('tape') !== '0';
  function onFloor(x, z) {
    for (const f of plan.floorRects) if (x > f.x0 + .2 && x < f.x1 - .2 && z > f.z0 + .2 && z < f.z1 - .2) return true;
    return false;
  }
  function wayfinding(ctx) {
    if (!tapeOn) return;
    ctx.save();
    ctx.lineCap = 'square';
    for (const g of gates) {
      const alongX = g.w < g.d;              // passage direction
      const half = Math.max(g.w, g.d) / 2 - .32;  // tape inset from the jambs
      const ax = alongX ? 1 : 0, az = alongX ? 0 : 1;   // along the passage
      const cx = alongX ? 0 : 1, cz = alongX ? 1 : 0;   // across it
      const at = (s, d, c) => [g.x + ax * s * d + cx * c, g.z + az * s * d + cz * c];
      for (const s of [-1, 1]) {
        // Two edge lines run up to the doorway.
        ctx.strokeStyle = '#f2d7a18c';
        ctx.lineWidth = .09;
        for (const c of [-half, half]) {
          const [x0, z0] = at(s, 1.15, c), [x1, z1] = at(s, 4.1, c);
          if (!onFloor(x0, z0) || !onFloor(x1, z1)) continue;
          ctx.beginPath(); ctx.moveTo(x0, z0); ctx.lineTo(x1, z1); ctx.stroke();
        }
        // Chevrons point into the doorway from both rooms.
        for (const d of [1.6, 2.5, 3.4]) {
          const [x, z] = at(s, d, 0);
          if (!onFloor(x, z)) continue;
          const arm = .55, back = .42;
          const tip = [x - ax * s * back / 2, z - az * s * back / 2];
          ctx.beginPath();
          ctx.moveTo(tip[0] + ax * s * back + cx * arm, tip[1] + az * s * back + cz * arm);
          ctx.lineTo(tip[0], tip[1]);
          ctx.lineTo(tip[0] + ax * s * back - cx * arm, tip[1] + az * s * back - cz * arm);
          // A soft navy edge keeps the cream readable on the pale Lobby floor.
          ctx.strokeStyle = '#171c3547'; ctx.lineWidth = .24; ctx.stroke();
          ctx.strokeStyle = '#fff0cfb8'; ctx.lineWidth = .14; ctx.stroke();
        }
      }
      if (g.breach) {
        // Caution hatching around a breakable wall.
        const hw = g.w / 2 - .1;
        ctx.save();
        ctx.beginPath(); ctx.rect(g.x - hw, g.z - 1.05, hw * 2, 2.1); ctx.clip();
        ctx.strokeStyle = '#f2d7a147';
        ctx.lineWidth = .16;
        for (let t = -3; t < 3; t += .42) {
          ctx.beginPath(); ctx.moveTo(g.x + t - 1.2, g.z - 1.2); ctx.lineTo(g.x + t + 1.2, g.z + 1.2); ctx.stroke();
        }
        ctx.restore();
      }
    }
    ctx.restore();
  }

  function floorArt(high) {
    const original = surfaces ? null : campusFloor(T, OFFICE_LAYOUT, high);
    if (original && !decor) return original;
    const canvas = original?.image || canvasLayer(high ? 4096 : 2048);
    const ctx = worldContext(canvas);
    if (surfaces) {
      for (const d of OFFICE_LAYOUT.floorDecor) {
        const x=d.x/80, z=d.y/80, w=d.width/80, h=d.height/80;
        ctx.lineWidth=.058;
        ctx.strokeStyle='#f7e6bc80';
        if (decor && (d.kind==='team-rug' || (d.kind==='rug' && w>5 && w<10))) {
          ctx.fillStyle = x>45 ? '#7a42438c' : '#24455464';
          ctx.fillRect(x+.14,z+.14,w-.28,h-.28);
          ctx.strokeRect(x+.24,z+.24,w-.48,h-.48);
          ctx.strokeStyle='#faf0cc46';
          ctx.strokeRect(x+.37,z+.37,w-.74,h-.74);
        }
        if (d.kind.endsWith('bay')) ctx.strokeRect(x,z,w,h);
        if (d.kind==='crosswalk' || d.kind==='road-dashes' || d.kind==='circuit-tape') {
          ctx.fillStyle='#f7e6bc60';
          const n=d.kind==='crosswalk'?6:1;
          for (let i=0;i<n;i++) ctx.fillRect(x+i*w/n,z,w/(n===1?1:2*n),h);
        }
      }
      for (const g of gates) if (!g.breach) pool(ctx,g.x,g.z,g.w+2,g.d+2,'#f5deac4d');
      for (const f of plan.floorRects) {
        const horizontal=f.w>f.d;
        pool(ctx,f.cx,f.cz,horizontal?f.w*.62:1.65,horizontal?1.65:f.d*.62,'#e8c99632');
      }
      for (const c of plan.chunks) for (const p of c.props) {
        if (/printer|coffee|vending/.test(p.key)) {
          pool(ctx,p.x+Math.sin(p.ry),p.z+Math.cos(p.ry),1.25,1.08,'#e6c89b68');
        }
      }
    }
    if (decor) {
      // Seeded spacing leaves the fighting centres quiet. All marks are
      // composited into floor ink, with no geometry or shadow pass.
      let seed=459;
      const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
      for (const c of plan.chunks) {
        const area=plan.areas.find(a=>a.id===c.id);
        if (!area) continue;
        const marks=['scuff','paper','scuff','sticker','lanyard','scuff',
          c.id==='server'?'cable':'paper', 'scuff', c.id==='parking'?'sticker':'scuff'];
        for (const f of c.floors) {
          for (let i=0;i<Math.floor(f.w/2.6);i++) for (let j=0;j<Math.floor(f.d/2.6);j++) {
            const x=f.x0+(i+.32+random()*.36)*f.w/Math.floor(f.w/2.6);
            const z=f.z0+(j+.32+random()*.36)*f.d/Math.floor(f.d/2.6);
            if (Math.hypot(x-area.tour[0]/80,z-area.tour[1]/80)<2.8 || !free(x,z,.54)) continue;
            flatDetail(ctx,marks[Math.floor(random()*marks.length)],x,z,random()*6);
          }
        }
        for (const d of c.desks) flatDetail(ctx,'scuff',d.x,d.z+.85,random()*4);
      }
      for (const [key,x,z,a=0] of [
        ['rug',-3.46,-4.67],['rug',8,13.87],['rug',40,20],
        ['wet',-19.1,.02],['wet',-21.6,7.6],['paper',28.9,-10.79],
        ['cable',-.94,-27.12,.18],['cable',5.5,-26.6],['lanyard',1.4,-4.4],['cable',22,-12.17],['paper',41.7,12.77],
      ]) flatDetail(ctx,key,x,z,a);
    }
    wayfinding(ctx);
    if (original) return original;
    ctx.textAlign='center';
    ctx.textBaseline='middle';
    ctx.fillStyle='#fff0cfc2';
    ctx.font='700 .49px Silkscreen, monospace';
    for (const a of plan.areas) ctx.fillText(a.shortName.toUpperCase(),a.tour[0]/80,(a.tour[1]+125)/80);
    ctx.font='700 .30px Silkscreen, monospace';
    for (const l of OFFICE_LAYOUT.labels) ctx.fillText(l.text.replace(/\n/g,' '),l.x/80,l.y/80);
    const tex=new T.CanvasTexture(canvas);
    tex.flipY=false;
    return tex;
  }

  async function refreshFloor(q) {
    if (!surfaces) {
      carpetMat.map?.dispose();
      carpetMat.map = floorArt(q === 'high');
      carpetMat.needsUpdate = true;
      return;
    }
    const tex = await officeLoader(new T.TextureLoader()).loadAsync('textures/office-surfaces-' + q + '.jpg');
    tex.flipY = false;
    sheet.value?.dispose();
    sheet.value = tex;
    ink.value?.dispose();
    ink.value = floorArt(q === 'high');
  }

  function finishRoom(sh, opts) {
    const room = surfaces && opts.key === 'room';
    const light = mood && (opts.tallFade || opts.key === 'high-desk-28k' || opts.key === 'carpet');
    if (!room && !light) return;
    sh.uniforms.uCampus = { value: campusUV };
    let decl = 'varying vec3 vRoomPos; uniform vec4 uCampus;\n';
    let body = 'vRoomPos = (modelMatrix * vec4(transformed,1.)).xyz;';
    if (room) {
      decl += 'varying vec3 vTile;\n';
      sh.vertexShader = 'attribute vec3 aTile;\n' + sh.vertexShader;
      body += 'vTile = aTile;';
      sh.uniforms.uSheet = sheet;
      sh.uniforms.uInk = ink;
      sh.fragmentShader = 'uniform sampler2D uSheet, uInk;\n' + sh.fragmentShader;
    }
    sh.vertexShader = decl + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n'+body);
    let code = 'vec2 roomUV = (vRoomPos.xz-uCampus.xy)*uCampus.zw;';
    if (room) code += `
      if (vTile.z > .5) {
        float id = floor(vTile.z-.5);
        vec2 origin = vec2(mod(id,4.),floor(id/4.))*512.;
        vec2 span = vec2(480.,id<8.?480.:336.);
        vec2 pad = vec2(16.);
        if (id>=16.) {
          // Baseboard, chair rail, metal frame and five wall inserts.
          float cell = id<19. ? 8. : id-11.;
          origin = vec2(mod(cell,4.),floor(cell/4.))*512.;
          pad = vec2(id==16.?12.:id==17.?140.:id==18.?396.:268.,380.);
          span = vec2(104.,120.);
        }
        vec2 st = (origin+pad+fract(vTile.xy)*span)/2048.;
        #if __VERSION__ >= 300
          vec3 paint = textureGrad(uSheet, st, dFdx(vTile.xy)*span/2048., dFdy(vTile.xy)*span/2048.).rgb;
        #else
          vec3 paint = texture2D(uSheet, st).rgb;
        #endif
        if (id<8.) {` + (grownLook ? `
          float fl = dot(paint, vec3(0.299, 0.587, 0.114));
          paint = mix(vec3(fl), paint, ${grownLook.floorSat.toFixed(3)}) * ${grownLook.floorLuma.toFixed(3)};` : '') + `
          vec4 ink = texture2D(uInk,roomUV);
          paint = mix(paint,` + (grownLook ? `min(vec3(1.0), ink.rgb * ${grownLook.floorInkBoost.toFixed(3)})` : 'ink.rgb') + `,ink.a);
        }
        diffuseColor.rgb = sRGBToLinear(vec4(paint,1.)).rgb;
        ` + (mood ? `
        float zone = mod(id,8.);
        vec3 tint = zone==0. ? vec3(1.13,1.13,1.11) :
                    zone==1. ? vec3(1.09,1.,.94) :
                    zone==4. ? vec3(.62,.88,.86) :
                    zone==6. ? vec3(1.13,1.,.95) :
                    zone==7. ? vec3(1.04,1.09,1.08) : vec3(1.);
        if (id<16.) diffuseColor.rgb *= mix(vec3(1.),tint,uFinish);` : '') + '\n}';
    if (grownLook && opts.key === 'carpet') {
      code += `
        diffuseColor.rgb *= ${(grownLook.floorLuma * grownLook.floorLuma).toFixed(3)};`;
    }
    if (light) {
      sh.uniforms.uLightPaint = lighting;
      sh.fragmentShader = 'uniform sampler2D uLightPaint;\n' + sh.fragmentShader;
      const ws = grownLook ? grownLook.bakedWarmSpill : [0.32, 0.177, 0.061];
      const cs = grownLook ? grownLook.bakedCoolSpill : [0.025, 0.126, 0.177];
      const cd = grownLook ? grownLook.contactDark : 0.58;
      code += `
        vec3 pools = texture2D(uLightPaint,roomUV).rgb*uFinish;
        float ground = 1.-smoothstep(.01,.26,vRoomPos.y);
        // Keep the shadow side of the desk and dark chair legs dark.
        float receiver = ground + .52*smoothstep(.68,.86,vRoomPos.y)*(1.-smoothstep(.96,1.25,vRoomPos.y));
        vec3 spill = pools.g*vec3(${ws[0]},${ws[1]},${ws[2]}) + pools.b*vec3(${cs[0]},${cs[1]},${cs[2]});
        diffuseColor.rgb += spill*receiver*(.24+min(vec3(.55),diffuseColor.rgb*1.6));
        diffuseColor.rgb *= 1.-${cd}*ground*pools.r;`;
    }
    sh.fragmentShader = decl + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n'+code);
  }

  // Clip the layout rectangles to their union. Districts own the threshold
  // where a corridor extends into a room, even when the two share a height.
  function floorPieces(c) {
    const pieces = [];
    for (const f of c.floors) {
      let pending = [f];
      for (const other of plan.floorRects) {
        if (other === f) continue;
        if (other.district !== f.district && c.id !== 'corridors') continue;
        if (other.district === f.district && c.floors.indexOf(other) > c.floors.indexOf(f)) continue;
        pending = pending.flatMap(r => {
          const l=Math.max(r.x0,other.x0), t=Math.max(r.z0,other.z0);
          const h=Math.min(r.x1,other.x1), b=Math.min(r.z1,other.z1);
          if (h<=l || b<=t) return [r];
          return [{...r,x1:l},{...r,x0:h},{x0:l,x1:h,z0:r.z0,z1:t},{x0:l,x1:h,z0:b,z1:r.z1}]
            .filter(a=>a.x1-a.x0>.001 && a.z1-a.z0>.001);
        });
      }
      pieces.push(...pending);
    }
    return pieces;
  }

  // Painted walls in one global order, so exactly one wall builds each corner post.
  const PAINTED_WALLS = plan.chunks.flatMap(c => c.walls).filter(w => w.style !== 'glass' && w.style !== 'lift');
  const wallH = w => (w.side === 's' || w.side === 'w') ? .36 : 2.65;
  const wallRect = (w, grow = 0) => [w.x - w.w/2 - grow, w.x + w.w/2 + grow, w.z - w.d/2 - grow, w.z + w.d/2 + grow];
  function endRect(w, horizontal, span, side, grow = .02) {
    const t = horizontal ? w.d : w.w, e = side * span * .5;
    return horizontal
      ? [w.x + e - (side > 0 ? t : 0) - grow, w.x + e + (side < 0 ? t : 0) + grow, w.z - w.d/2 - grow, w.z + w.d/2 + grow]
      : [w.x - w.w/2 - grow, w.x + w.w/2 + grow, w.z + e - (side > 0 ? t : 0) - grow, w.z + e + (side < 0 ? t : 0) + grow];
  }
  const meet = (a, b) => {
    const r = [Math.max(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.min(a[3], b[3])];
    return r[1] - r[0] > .01 && r[3] - r[2] > .01 ? r : null;
  };
  function wallCorner(w, horizontal, span, side) {
    const mine = endRect(w, horizontal, span, side);
    let hit = null;
    for (const o of PAINTED_WALLS) {
      if (o === w) continue;
      const r = meet(mine, wallRect(o, .02));
      if (r) { hit = { o, r }; break; }
    }
    if (!hit) return null;
    // Owner = lowest-index wall that ENDS inside this corner (an L has two, a T has one).
    const box = hit.r, me = PAINTED_WALLS.indexOf(w);
    let owner = me, h = Math.max(wallH(w), wallH(hit.o));
    for (const o of PAINTED_WALLS) {
      if (o === w || !meet(box, wallRect(o))) continue;
      h = Math.max(h, wallH(o));
      const oh = o.w >= o.d, os = oh ? o.w : o.d;
      const ends = meet(box, endRect(o, oh, os, -1)) || meet(box, endRect(o, oh, os, 1));
      if (ends) owner = Math.min(owner, PAINTED_WALLS.indexOf(o));
    }
    const m = .045; // wider than the baseboard (.0325) and rail (.026) lips
    const r = [box[0] + .02, box[1] - .02, box[2] + .02, box[3] - .02];
    return { emit: owner === me, x: (r[0] + r[1]) / 2, z: (r[2] + r[3]) / 2,
      w: Math.max(.12, r[1] - r[0]) + 2*m, d: Math.max(.12, r[3] - r[2]) + 2*m, h: h + .014 };
  }

  function paintedWall(merge,w,id,index) {
    const cut = w.side === 's' || w.side === 'w';
    const h = cut ? .36 : 2.65, horizontal = w.w >= w.d;
    const span = horizontal ? w.w : w.d;
    const strip = (at,height,extra,tile) => merge.addBox(w.w+extra,height,w.d+extra,
      w.x,at,w.z,'mat_paper',{tile,tall:!cut});
    strip(0,h,0,8+id);
    strip(0,.148,.065,16);
    strip(cut ? h : .96,.079,.052,17);
    // Wall ends (Dec 15, Rami: "these corners flicker like crazy"). Two walls used to
    // meet flush, so their faces, end posts and outlines sat in the same planes and
    // z-fought. Now a free end gets a post that pokes out a few mm, and a corner or
    // T gets ONE chunky post that swallows every overlapping strip and edge.
    for (const side of [-1,1]) {
      const corner = wallCorner(w, horizontal, span, side);
      if (corner) {
        if (corner.emit) merge.addBox(corner.w, corner.h, corner.d, corner.x, 0, corner.z,
          'mat_slate', {tile:18, tall:corner.h > 1});
        continue;
      }
      const u = side*(span-.085)*.5;
      merge.addBox(horizontal ? .097 : w.w+.07,h+.012,horizontal?w.d+.07:.097,
        w.x+(horizontal?u:0),0,w.z+(horizontal?0:u),'mat_slate',{tile:18,tall:!cut});
    }
    if (cut || span<2) return;
    for (let u=1;u<span-.6;u+=3.6) {
      const detail=(index+Math.floor(u/3.6))%5;
      const size=[.19,.21,.35,.29,.48][detail];
      const dx=horizontal?u-span/2:-w.w/2-.018;
      const dz=horizontal?w.d/2+.018:u-span/2;
      merge.addBox(horizontal?size:.032,size,horizontal ? .032 : size,w.x+dx,
        [.28,1.14,1.54,1.26,1.98][detail],w.z+dz,'mat_paper',{tile:19+detail,tall:true,outline:false});
    }
  }

  // Build LightKit anchors automatically from the placed campus props, desks, windows, and gates
  function buildCampusLightAnchors() {
    const anchors = [];
    const warm = 0xffd49a, parkWarm = 0xffdfad, screen = 0x9fcfff;
    const serverCol = 0x68d8e8, fridgeCol = 0xd4f0ff, day = 0xdfeaff;
    // Use the existing light pool. Only add practicals where the cast is present.
    for (const [name,dx,dz,color,intensity] of [
      ['Inez',.18,.62,screen,.86],['Walt',.83,.42,day,.68],['Dee',-.33,.77,warm,.82]
    ]) {
      const seat=window.officeCast?.find(name);
      if(seat)anchors.push({kind:'lamp',x:seat.x+dx,y:1.68,z:seat.z+dz,color,intensity,distance:2.7,flicker:0});
    }
    const vendTeal = 0x7ce6d4, vendCoral = 0xffb48a;

    for (const c of plan.chunks) {
      // Bullpen desks: warm desk lamp at shade (+0.58, 1.38, -0.22) + alternating cool CRT screen faces
      for (let i = 0; i < c.desks.length; i++) {
        const d = c.desks[i];
        anchors.push({ kind: 'lamp', x: d.x + 0.58, y: 1.38, z: d.z - 0.22, color: warm, intensity: 1.75, distance: 4.5, flicker: 0 });
        if (i % 2 === 0) {
          anchors.push({ kind: 'screen', x: d.x - 0.10, y: 1.24, z: d.z + 0.22, color: screen, intensity: 1.45, distance: 3.8, flicker: 0.30 });
        }
      }

      // Placed district props
      for (const p of c.props) {
        const k = p.key;
        if (k === 'wellness_sad_lamp' || k === 'offline_lamp') {
          anchors.push({ kind: 'lamp', x: p.x, y: 1.65, z: p.z, color: warm, intensity: 1.9, distance: 4.8, flicker: 0 });
        } else if (k === 'parking_light') {
          anchors.push({ kind: 'lamp', x: p.x, y: 2.35, z: p.z, color: parkWarm, intensity: 2.0, distance: 5.2, flicker: 0 });
        } else if (k === 'executive_desk' || k === 'reception_counter' || k === 'ticket_booth') {
          anchors.push({ kind: 'lamp', x: p.x + 0.48, y: 1.45, z: p.z + 0.18, color: warm, intensity: 1.85, distance: 4.6, flicker: 0 });
        } else if (k === 'projector_screen') {
          anchors.push({ kind: 'screen', x: p.x, y: 1.65, z: p.z + 0.55, color: screen, intensity: 1.85, distance: 5.0, flicker: 0.25 });
        } else if (k === 'server_crash_cart') {
          anchors.push({ kind: 'screen', x: p.x, y: 1.25, z: p.z + 0.35, color: screen, intensity: 1.5, distance: 3.8, flicker: 0.35 });
        } else if (k === 'vending_machine') {
          const fx = p.x + Math.sin(p.ry || 0) * 0.52;
          const fz = p.z + Math.cos(p.ry || 0) * 0.52;
          const colHex = (p.variant % 2 === 1) ? vendCoral : vendTeal;
          anchors.push({ kind: 'vending', x: fx, y: 1.32, z: fz, color: colHex, intensity: 1.75, distance: 4.4, flicker: 0.12 });
        } else if (k === 'server_rack') {
          anchors.push({ kind: 'server', x: p.x, y: 1.45, z: p.z + 0.45, color: serverCol, intensity: 1.75, distance: 4.4, flicker: 0.25 });
        } else if (k === 'fridge_note') {
          anchors.push({ kind: 'breakroom', x: p.x, y: 1.35, z: p.z + 0.55, color: fridgeCol, intensity: 1.65, distance: 4.2, flicker: 0 });
        } else if (k === 'kitchen_counter' || k === 'coffee_cart' || (k === 'table_round' && c.id === 'breakroom')) {
          anchors.push({ kind: 'breakroom', x: p.x, y: 2.25, z: p.z, color: warm, intensity: 1.85, distance: 4.8, flicker: 0 });
        }
      }

      // Wall-mounted skyline windows
      for (const dec of c.decals || []) {
        if (dec.prop === 'skyline_window') {
          anchors.push({ kind: 'window', x: dec.x, y: 1.60, z: dec.z + 0.55, color: day, intensity: 1.65, distance: 5.0, flicker: 0 });
        }
      }
    }

    // Executive Corner Office panoramic windows (north & east)
    anchors.push({ kind: 'window', x: 50.60, y: 1.60, z: -27.45, color: day, intensity: 1.75, distance: 5.2, flicker: 0 });
    anchors.push({ kind: 'window', x: 53.55, y: 1.60, z: -18.20, color: day, intensity: 1.75, distance: 5.2, flicker: 0 });

    // Six age-gated doorway light spills
    for (const g of gates) {
      if (g.breach) continue;
      anchors.push({ kind: 'window', x: g.x, y: 1.85, z: g.z, color: day, intensity: 1.50, distance: 4.6, flicker: 0 });
    }
    return anchors;
  }

  const toonSteps = (() => {
    const d = new Uint8Array([108, 108, 108, 255, 192, 192, 192, 255, 255, 255, 255, 255]);
    const t = new T.DataTexture(d, 3, 1, T.RGBAFormat);
    t.minFilter = t.magFilter = T.NearestFilter;
    t.generateMipmaps = false;
    t.needsUpdate = true;
    return t;
  })();

  const col = n => new T.Color(n).convertSRGBToLinear();

  const MAT_COLORS = {
    mat_brass: col(0xe8bc6d), mat_walnut: col(0x643a39),
    mat_oak:         col(P.oak),
    mat_sage:        col(P.sage),
    mat_teal:        col(P.teal),
    mat_navy:        col(P.navy),
    mat_slate:       col(P.slate),
    mat_slate_light: col(P.slateLight),
    mat_slab_edge:   col(P.slabEdge),
    mat_cream:       col(P.cream),
    mat_paper:       col(P.paper),
    mat_russet:      col(P.russet),
    mat_crt:         col(P.crt),
  };

  // Use the same camera-space opening for wall faces and outlines.
  // The low curb stays intact so the collision boundary remains legible.
  const fadeHeader = `uniform vec3 uHeroPos;\nvarying float vTall;\nvarying vec3 vWPos;\n
        float msBayer4(vec2 p) {
          vec2 m = mod(floor(p), 4.0);
          float x = m.x, y = m.y;
          float b = (y < 0.5) ? (x < 0.5 ? 0.0 : x < 1.5 ? 8.0 : x < 2.5 ? 2.0 : 10.0)
                  : (y < 1.5) ? (x < 0.5 ? 12.0 : x < 1.5 ? 4.0 : x < 2.5 ? 14.0 : 6.0)
                  : (y < 2.5) ? (x < 0.5 ? 3.0 : x < 1.5 ? 11.0 : x < 2.5 ? 1.0 : 9.0)
                              : (x < 0.5 ? 15.0 : x < 1.5 ? 7.0 : x < 2.5 ? 13.0 : 5.0);
          return (b + 0.5) / 16.0;
        }\n`;
  const fadeBody = `
    if (vTall > 0.5 && vWPos.y > 0.15) {
      vec3 toEye = mat3(viewMatrix) * (vWPos - uHeroPos);
      if (toEye.z > 0.03 && toEye.z < 6.5) {
        float radius = length(toEye.xy / vec2(1.56, 1.37));
        if (radius < 1.0) {
          float keep = mix(0.06, 1.0, smoothstep(0.48, 1.0, radius));
          if (msBayer4(gl_FragCoord.xy) > keep) discard;
        }
      }
    }`;

  // Keep the dither on foreground surfaces only. Do this after skinning
  // and instancing so a rolling chair uses its rendered position. Work
  // in view metres, independent of resolution, camera framing and zoom.
  const clearView={value:0};
  const revealKeys=new Set(['hardware','loose-office','high-desk-28k','meeting-desk',
    'workshop-enamel','miniature-enamel','fracture','department-cast']);
  function reveal(sh,tall){
    sh.uniforms.uClearView=clearView;
    sh.uniforms.uHeroPos=uHeroPos;
    sh.vertexShader='uniform vec3 uHeroPos; varying vec3 vCover;\n'+sh.vertexShader.replace(
      '#include <project_vertex>', '#include <project_vertex>\nvCover=mvPosition.xyz-(viewMatrix*vec4(uHeroPos,1.)).xyz;');
    sh.fragmentShader='uniform float uClearView; varying vec3 vCover;\n'+sh.fragmentShader.replace(
      '#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
      if(uClearView>0. && vCover.z>.075 && vCover.z<5.5 ${tall?'&& vTall<.5 && vWPos.y>.15':''}){
        vec2 p=vec2(vCover.x*1.53,(vCover.y-.13)*1.07);
        float r=dot(p,p);
        if(r<1.){
          float grain=fract(dot(floor(gl_FragCoord.xy),vec2(.7548777,.5698403)));
          if(grain>mix(.14,1.,smoothstep(.19,1.,r)))discard;
        }
      }`);
  }
  function patchCleanFinish(mat, opts = {}) {
    const prev = mat.onBeforeCompile;
    const tag = 'clean-real-' + (opts.crease ? 'c' : '') + (opts.motion ? 'm' : '') + (opts.tallFade ? 't' : '') + (opts.rim ? 'r' : '') + (opts.key || 'std');
    mat.onBeforeCompile = sh => {
      if (prev) prev(sh);
      finishRoom(sh, opts);
      if(opts.tallFade||revealKeys.has(opts.key))reveal(sh,opts.tallFade);
      sh.uniforms.uFinish = uFinish;
      if (opts.motion) sh.uniforms.uLoopTime = uLoopTime;
      if (opts.tallFade) sh.uniforms.uHeroPos = uHeroPos;
      if (opts.crease || opts.motion || opts.tallFade) {
        let vDecl = '';
        let vBody = '';
        if (opts.crease) {
          vDecl += 'attribute float aCrease;\nvarying float vCrease;\n';
          vBody += '\nvCrease = aCrease;';
        }
        if (opts.tallFade) {
          vDecl += 'attribute float aTall;\nvarying float vTall;\nvarying vec3 vWPos;\n';
          vBody += '\nvTall = aTall;\nvWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;';
        }
        if (opts.motion) {
          vDecl += 'attribute float aMotion;\nvarying float vMotion;\nuniform float uLoopTime;\n';
          vBody += `\nvMotion = aMotion;
          if (aMotion > 0.5 && aMotion < 1.5) {
            float burst = smoothstep(0.62, 0.96, sin(uLoopTime * 1.15));
            float tw = sin(uLoopTime * 19.0 + transformed.z * 10.0) * 0.011 * burst * smoothstep(0.04, 0.65, transformed.y);
            transformed.x += tw;
            transformed.y += tw * 0.45;
          } else if (aMotion > 1.5 && aMotion < 2.5) {
            transformed.z += sin(uLoopTime * 1.25 + transformed.x * 0.52) * 0.016;
          }`;
        }
        sh.vertexShader = vDecl + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>' + vBody);
      }
      let fDecl = 'uniform float uFinish;\n';
      let fColor = '';
      if (opts.crease) {
        fDecl += 'varying float vCrease;\n';
        fColor += '\ndiffuseColor.rgb *= mix(1.0, vCrease, uFinish);';
      }
      if (opts.motion) {
        fDecl += 'uniform float uLoopTime;\nvarying float vMotion;\n';
      }
      if (opts.tallFade) {
        fDecl += fadeHeader;
        fColor += fadeBody;
      }
      sh.fragmentShader = fDecl + (fColor
        ? sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>' + fColor)
        : sh.fragmentShader);
      const sn = grownLook ? grownLook.shadowNavy : [0.56, 0.66, 1.12];
      const sm = grownLook ? grownLook.shadowTintMix : 0.78;
      sh.fragmentShader = sh.fragmentShader.replace(
        '#include <lights_fragment_end>',
        `#include <lights_fragment_end>
        float msShadow = 1.0 - smoothstep(0.02, 0.22, dot(reflectedLight.directDiffuse, vec3(0.3333)));
        vec3 msNavyTint = vec3(${sn[0]}, ${sn[1]}, ${sn[2]});
        reflectedLight.indirectDiffuse = mix(reflectedLight.indirectDiffuse, reflectedLight.indirectDiffuse * msNavyTint, msShadow * uFinish * ${sm});` +
        (opts.motion && opts.tallFade
          ? `\n        if (vMotion > 2.5) {
            float blink = step(0.45, fract(uLoopTime * 1.45 + vWPos.x * 1.7 + vWPos.y * 4.3 + vWPos.z * 1.3));
            reflectedLight.directDiffuse += mix(vec3(0.08, 0.22, 0.18), vec3(0.36, 0.88, 0.72), blink);
          }` : '') +
        (opts.rim
          ? `\n        float msNdv = clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0);
        float msRim = smoothstep(0.45, 0.78, 1.0 - msNdv) * smoothstep(-0.15, 0.55, normal.y + 0.35);
        reflectedLight.directDiffuse += vec3(0.95, 0.88, 0.68) * msRim * 0.26 * uFinish;`
          : '')
      );
    };
    mat.customProgramCacheKey = () => tag;
    return mat;
  }

  // Shared materials (kept tiny for Phone's <= 12 materials budget)
  const solidRoomMat = patchCleanFinish(new T.MeshToonMaterial({ vertexColors: true, gradientMap: toonSteps }), { crease: true, motion: true, tallFade: true, key: 'room' });
  const waterMat = new T.MeshToonMaterial({ color: col(P.water), gradientMap: toonSteps, transparent: true, opacity: 0.50 });
  const glassMat = new T.MeshToonMaterial({ color: col(P.sage), gradientMap: toonSteps, transparent: true, opacity: 0.30, depthWrite: false, side: T.DoubleSide });
  const carpetMat = patchCleanFinish(new T.MeshToonMaterial({ color: 0xffffff, gradientMap: toonSteps }), { key: 'carpet' });
  const edgeMat = new T.LineBasicMaterial({ color: col(P.navy) });
  edgeMat.onBeforeCompile = sh => {
    sh.uniforms.uHeroPos = uHeroPos;
    sh.vertexShader = 'attribute float aTall;\nvarying float vTall;\nvarying vec3 vWPos;\n' +
      sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvTall = aTall;\nvWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = fadeHeader + sh.fragmentShader.replace(
      '#include <color_fragment>', '#include <color_fragment>' + fadeBody);
  };
  edgeMat.customProgramCacheKey = () => 'edge-tall-fade-real';

  // Keep merged Phone geometry, desktop stories, decals and bridging strips
  // in the same draw calls. Collapse just the affected span on break and
  // restore its exact positions on repair, including the shadow geometry.
  function spanTracker(arrays){
    const spans=[];
    function begin(...owners){
      owners=owners.filter(Boolean);
      if(!owners.length)return ()=>{};
      const starts=arrays.map(a=>a.length);
      return ()=>arrays.forEach((a,i)=>{
        if(a.length>starts[i])spans.push({i,owners,start:starts[i],end:a.length});
      });
    }
    function bind(i,geo){
      const attr=geo.attributes.position;
      for(const span of spans){
        if(span.i!==i)continue;
        const {owners,start,end}=span;
        let saved;
        function update(){
          if(owners.some(p=>p.open||p.fixture.buckled)){
            if(saved)return;
            saved=attr.array.slice(start,end);
            attr.array.fill(0,start,end);
          }else{
            if(!saved)return;
            attr.array.set(saved,start);saved=null;
          }
          attr.needsUpdate=true;
        }
        for(const p of owners)p.fixture.draw.push(update);
        update();
      }
    }
    return {begin,bind};
  }

  function makeMerger(paintMat) {
    const paintBounds = [];
    const paintedP = [], paintedN = [], paintedUV = [], paintedT = [], paintedKit = [], paintedMotion = [];
    const tiles = [], opaqueP = [], opaqueN = [], opaqueC = [], opaqueA = [], opaqueM = [], opaqueT = [];
    const walkP = [], walkN = [], walkC = [], walkA = [], walkM = [], walkT = [];
    const waterP = [], waterN = [];
    const glassP = [], glassN = [];
    const edgePos = [], edgeTall = [];
    const spans=spanTracker([paintedP,opaqueP,walkP,edgePos]);
    const v = new T.Vector3(), n = new T.Vector3(), nm = new T.Matrix3();

    function creaseAt(vy, ny) {
      if (vy < -0.02) return 1.0;
      let ao = 1.0;
      if (vy < 0.32) {
        const t = Math.max(0, vy / 0.32);
        ao = 0.72 + 0.28 * (t * t * (3 - 2 * t));
      }
      if (ny < -0.35 && vy > 0.35 && vy < 0.78) ao *= 0.85;
      return ao;
    }

    function addGeo(geo, matKey, matrix, opts = {}) {
      const isWater = matKey === 'mat_water';
      const isGlass = matKey === 'mat_glass';
      const isWalk = !!opts.walkthrough;
      const motion = opts.motion || 0;
      const tall = opts.tall ? 1.0 : 0.0;
      const c = MAT_COLORS[matKey] || MAT_COLORS.mat_cream;
      const pos = geo.attributes.position;
      const nor = geo.attributes.normal;
      const idx = geo.index;
      nm.getNormalMatrix(matrix);
      if (opts.painted) {
        // One broad district sphere can intersect the camera even when every
        // prop misses it. Keep small world boxes, padded for the sun shadow.
        if (!geo.boundingBox) geo.computeBoundingBox();
        const box = geo.boundingBox.clone().applyMatrix4(matrix);
        box.min.y = Math.min(box.min.y, 0);
        paintBounds.push(box.expandByScalar(2.5));
      }

      const pushVert = i => {
        v.fromBufferAttribute(pos, i).applyMatrix4(matrix);
        n.fromBufferAttribute(nor, i).applyMatrix3(nm).normalize();
        if (opts.painted) {
          paintedP.push(v.x, v.y, v.z);
          paintedN.push(n.x, n.y, n.z);
          const shift = opts.panelUV && i >= opts.panelStart ? opts.panelUV : null;
          paintedUV.push(geo.attributes.uv.getX(i) + (shift ? shift[0] : 0),
            geo.attributes.uv.getY(i) + (shift ? shift[1] : 0));
          paintedT.push(tall);
          paintedKit.push(opts.atlas || 0);
          // The rack status lens and the offline lamp diffuser use the existing LED pulse.
          const status = opts.rack && pos.getZ(i) > 0.377 && pos.getX(i) > 0.16 &&
            Math.abs(pos.getY(i) - 1.45) < 0.025;
          paintedMotion.push(status || (opts.offline && pos.getY(i) > 1.53) ? 3 : 0);
        } else if (isWater) {
          waterP.push(v.x, v.y, v.z); waterN.push(n.x, n.y, n.z);
        } else if (isGlass) {
          glassP.push(v.x, v.y, v.z); glassN.push(n.x, n.y, n.z);
        } else if (isWalk) {
          walkP.push(v.x, v.y, v.z); walkN.push(n.x, n.y, n.z);
          walkC.push(c.r, c.g, c.b); walkA.push(1.0); walkM.push(0.0); walkT.push(0.0);
        } else {
          if (surfaces) {
            const tile = opts.tile ?? -1;
            const u = Math.abs(n.x) > .5 ? v.z : v.x;
            const uv = geo.attributes.uv;
            if (tile < 8) tiles.push(v.x/3.6,v.z/3.6,tile+1);
            else if (tile < 16) tiles.push(u/3.6,.998-v.y*.375,tile+1);
            else if (tile < 19) tiles.push(u,.995-uv.getY(i)*.99,tile+1);
            else tiles.push(.005+uv.getX(i)*.99,.995-uv.getY(i)*.99,tile+1);
          }
          opaqueP.push(v.x, v.y, v.z); opaqueN.push(n.x, n.y, n.z);
          opaqueC.push(c.r, c.g, c.b); opaqueA.push(creaseAt(v.y, n.y));
          opaqueM.push(motion); opaqueT.push(tall);
        }
      };
      if (idx) {
        for (let k = 0; k < idx.count; k++) pushVert(idx.getX(k));
      } else {
        for (let i = 0; i < pos.count; i++) pushVert(i);
      }

      if (!isWalk && !isGlass && opts.outline !== false) {
        const eg = new T.EdgesGeometry(geo, opts.edgeAngle ?? 34);
        const ep = eg.attributes.position;
        for (let i = 0; i < ep.count; i++) {
          v.fromBufferAttribute(ep, i).applyMatrix4(matrix);
          edgePos.push(v.x, v.y, v.z);
          edgeTall.push(tall);
        }
        eg.dispose();
      }
    }

    function addBox(w, h, d, x, y, z, matKey, opts = {}) {
      const g = new T.BoxGeometry(w, h, d);
      const m = new T.Matrix4();
      if (opts.ry) m.makeRotationY(opts.ry);
      m.setPosition(x, y + h * 0.5, z);
      addGeo(g, matKey, m, opts);
      g.dispose();
    }

    function addLocalBox(parentMat, w, h, d, lx, ly, lz, matKey, opts = {}) {
      const g = new T.BoxGeometry(w, h, d);
      const local = new T.Matrix4().makeTranslation(lx, ly + h * 0.5, lz);
      const m = new T.Matrix4().multiplyMatrices(parentMat, local);
      addGeo(g, matKey, m, opts);
      g.dispose();
    }

    function addObject(root, placeMatrix, opts = {}) {
      if (!root) return;
      root.updateMatrixWorld(true);
      const m = new T.Matrix4();
      const remap = opts.remap;
      root.traverse(o => {
        if (!o.isMesh) return;
        const rawName = (o.material && o.material.name ? o.material.name : '').replace(/\.\d+$/, '');
        let mname = (rawName === 'mat_water' || rawName === 'mat_glass' || MAT_COLORS[rawName])
          ? rawName : 'mat_cream';
        if (remap && remap[mname]) mname = remap[mname];
        const ledMotion = opts.ledBlink && mname === 'mat_crt' ? 3 : (opts.motion || 0);
        m.multiplyMatrices(placeMatrix, o.matrixWorld);
        addGeo(o.geometry, mname, m, {
          painted: opts.painted,
          atlas: o.userData.atlas,
          panelStart: o.userData.panelStart,
          panelUV: o.userData.panelUV?.[opts.style],
          rack: opts.rack,
          offline: opts.offline,
          walkthrough: !!opts.walkthrough,
          motion: ledMotion,
          tall: !!opts.tall,
          outline: opts.outline !== false,
          edgeAngle: opts.edgeAngle ?? 34,
        });
      });
    }

    function finalize() {
      const group = new T.Group();
      let calls = 0, tris = 0;

      if (paintedP.length) {
        const geo = new T.BufferGeometry();
        geo.setAttribute('position', new T.Float32BufferAttribute(paintedP, 3));
        geo.setAttribute('normal', new T.Float32BufferAttribute(paintedN, 3));
        geo.setAttribute('uv', new T.Float32BufferAttribute(paintedUV, 2));
        geo.setAttribute('aTall', new T.Float32BufferAttribute(paintedT, 1));
        geo.setAttribute('aKit', new T.Uint8BufferAttribute(paintedKit, 1));
        geo.setAttribute('aMotion', new T.Uint8BufferAttribute(paintedMotion, 1));
        const mesh = new T.Mesh(geo, paintMat);
        spans.bind(0,geo);
        mesh.name = 'painted-office';
        mesh.userData.bounds = paintBounds;
        mesh.castShadow = mesh.receiveShadow = true;
        group.add(mesh);
        calls++; tris += paintedP.length / 9;
      }
      if (opaqueP.length) {
        const geo = new T.BufferGeometry();
        geo.setAttribute('position', new T.Float32BufferAttribute(opaqueP, 3));
        geo.setAttribute('normal', new T.Float32BufferAttribute(opaqueN, 3));
        if (surfaces) geo.setAttribute('aTile', new T.Float32BufferAttribute(tiles, 3));
        geo.setAttribute('color', new T.Float32BufferAttribute(opaqueC, 3));
        geo.setAttribute('aCrease', new T.Float32BufferAttribute(opaqueA, 1));
        geo.setAttribute('aMotion', new T.Float32BufferAttribute(opaqueM, 1));
        geo.setAttribute('aTall', new T.Float32BufferAttribute(opaqueT, 1));
        spans.bind(1,geo);
        const mesh = new T.Mesh(geo, solidRoomMat);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        group.add(mesh);
        calls++; tris += opaqueP.length / 9;
      }
      if (walkP.length) {
        const geo = new T.BufferGeometry();
        geo.setAttribute('position', new T.Float32BufferAttribute(walkP, 3));
        geo.setAttribute('normal', new T.Float32BufferAttribute(walkN, 3));
        if (surfaces) geo.setAttribute('aTile', new T.BufferAttribute(new Float32Array(walkP.length), 3));
        geo.setAttribute('color', new T.Float32BufferAttribute(walkC, 3));
        geo.setAttribute('aCrease', new T.Float32BufferAttribute(walkA, 1));
        geo.setAttribute('aMotion', new T.Float32BufferAttribute(walkM, 1));
        geo.setAttribute('aTall', new T.Float32BufferAttribute(walkT, 1));
        spans.bind(2,geo);
        const mesh = new T.Mesh(geo, solidRoomMat);
        mesh.castShadow = false;
        mesh.receiveShadow = true;
        group.add(mesh);
        calls++; tris += walkP.length / 9;
      }
      if (waterP.length) {
        const geo = new T.BufferGeometry();
        geo.setAttribute('position', new T.Float32BufferAttribute(waterP, 3));
        geo.setAttribute('normal', new T.Float32BufferAttribute(waterN, 3));
        const mesh = new T.Mesh(geo, waterMat);
        mesh.castShadow = false;
        mesh.receiveShadow = true;
        group.add(mesh);
        calls++; tris += waterP.length / 9;
      }
      if (glassP.length) {
        const geo = new T.BufferGeometry();
        geo.setAttribute('position', new T.Float32BufferAttribute(glassP, 3));
        geo.setAttribute('normal', new T.Float32BufferAttribute(glassN, 3));
        const mesh = new T.Mesh(geo, glassMat);
        mesh.castShadow = false;
        mesh.receiveShadow = false;
        mesh.renderOrder = 3;
        group.add(mesh);
        calls++; tris += glassP.length / 9;
      }
      if (edgePos.length) {
        const eGeo = new T.BufferGeometry();
        eGeo.setAttribute('position', new T.Float32BufferAttribute(edgePos, 3));
        spans.bind(3,eGeo);
        eGeo.setAttribute('aTall', new T.Float32BufferAttribute(edgeTall, 1));
        const lines = new T.LineSegments(eGeo, edgeMat);
        lines.castShadow = false;
        lines.receiveShadow = false;
        group.add(lines);
        calls++;
      }
      return { group, calls, tris: Math.round(tris) };
    }

    return { addGeo, addBox, addLocalBox, addObject, finalize, begin:spans.begin };
  }

  // ---------------------------------------------------------------- shared sticker atlas (2048x2048)
  const ATLAS = {
    wallClock:     [8,    8,    240, 240],
    deskClock:     [264,  8,    240, 112],
    crtScreen:     [264,  136,  240, 112],
    mugSign:       [520,  8,    240, 240],
    coffeeRing:    [776,  8,    240, 240],
    printSkyline:  [8,    264,  496, 336],
    printMtn:      [520,  264,  496, 336],
    sticky1:       [8,    616,  240, 240],
    sticky2:       [264,  616,  240, 240],
    sticky3:       [520,  616,  240, 240],
    microSign:     [776,  616,  240, 240],
    floorMemo:     [8,    872,  240, 144],
    kbKeys:        [264,  872,  240, 144],
    notepadLines:  [520,  872,  240, 144],
    signAtrium:    [1032, 8,    496, 240],
    signAccounts:  [1544, 8,    496, 240],
    signQuiet:     [1032, 264,  496, 240],
    signBreakroom: [1544, 264,  496, 240],
    signWellness:  [1032, 520,  496, 240],
    signArchives:  [1544, 520,  496, 240],
    signMeeting:   [1032, 776,  496, 240],
    signClub:      [1544, 776,  496, 240],
    familyPhoto:   [8,    1032, 240, 240],
    jokeUrgent:    [264,  1032, 240, 240],
    jokeShhh:      [520,  1032, 240, 240],
    jokePizza:     [776,  1032, 240, 240],
    jokeFern:      [1032, 1032, 240, 240],
    jokeLost:      [1288, 1032, 240, 240],
    jokeRoom404:   [1544, 1032, 240, 240],
    jokeCalendar:  [1800, 1032, 240, 240],
    jokeOkMug:     [8,    1288, 240, 240],
    jokeNoFish:    [264,  1288, 240, 240],
    floorScuff:    [520,  1288, 496, 240],
  };

  // 8x8 grid coordinates inside rich-signs-{phone,high}.png (Nano Banana 3 grown-up miniature signs)
  const RICH_ATLAS = {
    // Rows 0–1: original 16 tiles preserved
    nbHangCat:        [0,    0,    512, 512],
    nbMandatoryFun:   [512,  0,    512, 512],
    nbFounder:        [1024, 0,    512, 512],
    nbNoFish:         [1536, 0,    512, 512],
    nbServerScreen:   [2048, 0,    512, 512],
    nbSynergySlide:   [2560, 0,    512, 512],
    nbMoraleGauge:    [3072, 0,    512, 512],
    nbMugSign:        [3584, 0,    512, 512],
    nbWallClock:      [0,    512,  512, 512],
    nbLobbyCrest:     [512,  512,  512, 512],
    nbLabelFood:      [1024, 512,  512, 512],
    nbCouldBeEmail:   [1536, 512,  512, 512],
    nbSupplyCloset:   [2048, 512,  512, 512],
    nbTicketBooth:    [2560, 512,  512, 512],
    nbExecSuite:      [3072, 512,  512, 512],
    nbOutOfOrder:     [3584, 512,  512, 512],
    // Row 2: Lobby + Bullpen
    sgEmpMonth:       [0,    1024, 512, 512],
    sgVisitorBoard:   [512,  1024, 512, 512],
    sgWaitIgnored:    [1024, 1024, 512, 512],
    sgPlantMemorial:  [1536, 1024, 512, 512],
    sgGuestWifi:      [2048, 1024, 512, 512],
    sgReceptionHours: [2560, 1024, 512, 512],
    sgReplyAll:       [3072, 1024, 512, 512],
    sgPcLoadLetter:   [3584, 1024, 512, 512],
    // Row 3: Bullpen + Break Room
    sgBirthdayCard:   [0,    1536, 512, 512],
    sgPerLastEmail:   [512,  1536, 512, 512],
    sgOutMentally:    [1024, 1536, 512, 512],
    sgQuietZone:      [1536, 1536, 512, 512],
    sgThrowFriday:    [2048, 1536, 512, 512],
    sgSinkCupboard:   [2560, 1536, 512, 512],
    sgFridgeChain:    [3072, 1536, 512, 512],
    sgDecafLie:       [3584, 1536, 512, 512],
    // Row 4: Break Room + Server Room + Conference
    sgFreeDonuts:     [0,    2048, 512, 512],
    sgDishwasher:     [512,  2048, 512, 512],
    sgDoNotUnplug:    [1024, 2048, 512, 512],
    sgTurnOffOn:      [1536, 2048, 512, 512],
    sgRackProd1:      [2048, 2048, 512, 512],
    sgRackProd2:      [2560, 2048, 512, 512],
    sgTempFix:        [3072, 2048, 512, 512],
    sgQ3Roadmap:      [3584, 2048, 512, 512],
    // Row 5: Conference + Executive
    sgCameraOff:      [0,    2560, 512, 512],
    sgSynergyRow:     [512,  2560, 512, 512],
    sgBookedRetire:   [1024, 2560, 512, 512],
    sgHardStop:       [1536, 2560, 512, 512],
    sgOnMute:         [2048, 2560, 512, 512],
    sgVisionMtn:      [2560, 2560, 512, 512],
    sgDisruptSelf:    [3072, 2560, 512, 512],
    sgHandshake:      [3584, 2560, 512, 512],
    // Row 6: Executive + Wellness + Parking
    sgChiefVibes:     [0,    3072, 512, 512],
    sgCornerGoals:    [512,  3072, 512, 512],
    sgSelfCare:       [1024, 3072, 512, 512],
    sgBreatheOwnTime: [1536, 3072, 512, 512],
    sgYogaSchedule:   [2048, 3072, 512, 512],
    sgMindfulKpi:     [2560, 3072, 512, 512],
    sgResSynergy:     [3072, 3072, 512, 512],
    sgCompactLol:     [3584, 3072, 512, 512],
    // Row 7: Bullpen Desk Stickers + Parking
    sgDesk459:        [0,    3584, 512, 512],
    sgDeskWfh:        [512,  3584, 512, 512],
    sgDesk401k:       [1024, 3584, 512, 512],
    sgDeskReorg:      [1536, 3584, 512, 512],
    sgParkValid:      [2048, 3584, 512, 512],
    sgExtWarranty:    [2560, 3584, 512, 512],
    sgSpeedLimit:     [3072, 3584, 512, 512],
    sgTowZone:        [3584, 3584, 512, 512],
  };

  function makeDecalBuilder(atlasMap = ATLAS, size = 2048) {
    const pos = [], nor = [], uv = [];
    const spans=spanTracker([pos]);
    const mat4 = new T.Matrix4(), q = new T.Quaternion(), sc = new T.Vector3(1, 1, 1);
    const tv = new T.Vector3(), tn = new T.Vector3(), nm = new T.Matrix3();
    const euler = new T.Euler(0, 0, 0, 'YXZ');

    function addSticker(key, w, h, x, y, z, rx, ry, rz) {
      const r = atlasMap[key];
      if (!r) return;
      const u0 = r[0] / size, u1 = (r[0] + r[2]) / size;
      const v1 = 1 - r[1] / size, v0 = 1 - (r[1] + r[3]) / size;
      const hw = w * 0.5, hh = h * 0.5;
      euler.set(rx, ry, rz, 'YXZ');
      q.setFromEuler(euler);
      mat4.compose(tv.set(x, y, z), q, sc);
      nm.getNormalMatrix(mat4);
      tn.set(0, 0, 1).applyMatrix3(nm).normalize();
      const corners = [
        [-hw, -hh, u0, v0],
        [ hw, -hh, u1, v0],
        [ hw,  hh, u1, v1],
        [-hw,  hh, u0, v1],
      ];
      const order = [0, 1, 2, 0, 2, 3];
      for (let i = 0; i < 6; i++) {
        const c = corners[order[i]];
        tv.set(c[0], c[1], 0).applyMatrix4(mat4);
        pos.push(tv.x, tv.y, tv.z);
        nor.push(tn.x, tn.y, tn.z);
        uv.push(c[2], c[3]);
      }
    }

    function addDeskSticker(desk, key, w, h, lx, ly, lz, lrx, lry, lrz) {
      const c = Math.cos(desk.ry), s = Math.sin(desk.ry);
      const S = 1.2, SZ = 1.06;
      const sx = lx * S, sy = ly * S, sz = (lz - 0.245) * SZ;
      const wx = desk.x + sx * c + sz * s;
      const wz = desk.z - sx * s + sz * c;
      const done=spans.begin(desk.obstacle);
      addSticker(key, w * S, (lrx ? h * SZ : h * S), wx, sy, wz, lrx, desk.ry + lry, lrz);
      done();
    }

    function toMesh(mat) {
      const geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
      geo.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
      geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
      spans.bind(0,geo);
      const mesh = new T.Mesh(geo, mat);
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      mesh.renderOrder = 2;
      return { mesh, tris: pos.length / 9 };
    }

    return { addSticker, addDeskSticker, toMesh };
  }

  // Downsample only secondary atlases and background actors. Their UVs stay
  // normalized. The player and the high-detail office keep their originals.
  function fitTexture(tex,limit){
    const src=tex?.image;
    if(!src||Math.max(src.width,src.height)<=limit)return;
    const scale=limit/Math.max(src.width,src.height),sheet=document.createElement('canvas');
    sheet.width=Math.round(src.width*scale);sheet.height=Math.round(src.height*scale);
    const ctx=sheet.getContext('2d');
    if(!ctx)return;
    ctx.imageSmoothingQuality='high';ctx.drawImage(src,0,0,sheet.width,sheet.height);
    tex.image=sheet;tex.needsUpdate=true;
  }
  function setupDecalMaterial(decalTex) {
    decalTex.encoding = T.sRGBEncoding;
    decalTex.anisotropy = 4;
    decalTex.minFilter = T.LinearMipMapLinearFilter;
    decalTex.magFilter = T.LinearFilter;
    sharedDecalMat = new T.MeshBasicMaterial({
      map: decalTex,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    sharedDecalMat.onBeforeCompile = sh => {
      sh.uniforms.uLoopTime = uLoopTime;
      sh.fragmentShader = 'uniform float uLoopTime;\n' + sh.fragmentShader.replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        if (vUv.x > 0.1385 && vUv.x < 0.153 && vUv.y > 0.887 && vUv.y < 0.896) {
          float blink = step(0.45, fract(uLoopTime * 0.85));
          diffuseColor.rgb = mix(vec3(0.025, 0.125, 0.088), diffuseColor.rgb, blink);
        }`
      );
    };
    sharedDecalMat.customProgramCacheKey = () => 'decal-atlas-crt-blink-real';
  }

  // ---------------------------------------------------------------- breakable construction barriers (breaches.js)
  // Hero-height cracked partition with a cream top (a Breakable, per the world rules).
  // Cracks deepen at 2/3 and 1/3 health; smashed, it leaves flat walk-over rubble.
  const breachVisuals = new Map();
  function buildBreaches() {
    for (const g of gates) {
      if (!g.breach) continue;
      const group = new T.Group();
      group.position.set(g.x, 0, g.z);
      const W = g.w, H = 1.42, D = 0.26;
      const wall = makeMerger();
      // Boarded passage with ballasted feet, bolts and a striped safety rail.
      for(const j of [-1,1]){
        wall.addBox(.39,.106,.47,j*W*.41,0,0,'mat_navy',{tall:true});
        wall.addBox(.136,H,.12,j*W*.41,.07,0,'mat_slate',{tall:true});
        wall.addBox(.179,.12,.175,j*W*.41,H,0,'mat_cream',{tall:true});
      }
      for(let i=0;i<3;i++){
        const h=.17+i*.438;
        wall.addBox(W,.282,D,0,h,0,i===1?'mat_russet':'mat_oak',{tall:true});
        for(const j of [-1,1])for(const sign of [-1,1])
          wall.addBox(.068,.068,.024,j*W*.41,h+.105,sign*.139,'mat_navy',{outline:false});
      }
      for(const sign of [-1,1])for(let i=-3;i<=3;i++){
        wall.addBox(W*.053,.272,.018,i*W*.105,.612,sign*.14,'mat_cream',{outline:false});
      }
      const panel = wall.finalize().group;
      const crackSet = (seed) => {
        const m = makeMerger();
        for (let i = 0; i < 5; i++) {
          const x = (((seed * 7 + i * 13) % 10) / 10 - 0.45) * W * 0.8;
          const y = 0.25 + (((seed * 3 + i * 7) % 10) / 10) * (H - 0.5);
          const len = 0.22 + ((seed + i) % 4) * 0.09;
          for (const s of [-1, 1]) m.addBox(len, 0.025, 0.02, x, y, s * (D / 2 + 0.006), 'mat_navy', { outline: false, ry: 0, });
          for (const s of [-1, 1]) m.addBox(0.025, len * 0.7, 0.02, x + len / 2, y - len * 0.35, s * (D / 2 + 0.006), 'mat_navy', { outline: false });
        }
        const grp = m.finalize().group; grp.visible = false; return grp;
      };
      const cracks = [crackSet(1), crackSet(4)];
      const holeM = makeMerger();
      for (const s of [-1, 1]) holeM.addBox(0.42, 0.34, 0.02, -W * 0.18, 0.58, s * (D / 2 + 0.008), 'mat_slate', { outline: false });
      holeM.addBox(0.07, 0.40, D * 0.6, -W * 0.18, 0.55, 0, 'mat_oak', { outline: false });
      const hole = holeM.finalize().group; hole.visible = false;
      panel.add(...cracks, hole);
      const rubbleM = makeMerger();
      for (let i = 0; i < 14; i++) {
        const x = ((i * 37) % 100 / 100 - 0.5) * W * 0.95, z = ((i * 53) % 100 / 100 - 0.5) * 1.5;
        const s = 0.14 + (i % 4) * 0.06;
        rubbleM.addBox(s * 1.4, 0.05 + (i % 3) * 0.02, s, x, 0.005, z, i % 3 ? 'mat_oak' : 'mat_russet', { outline: false, ry: i * 0.7 });
      }
      rubbleM.addBox(W * 0.7, 0.03, 0.10, W * 0.1, 0.005, 0.35, 'mat_cream', { outline: false, ry: 0.25 });
      const rubble = rubbleM.finalize().group; rubble.visible = false;
      rubble.traverse(o => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = true; } });
      group.add(panel, rubble);
      scene.add(group);
      breachVisuals.set(g.id, { group, panel, cracks, hole, rubble, shake: 0, shown: -1 });
    }
  }
  // Returns true on the blow that breaks it.
  function damageBreach(g, amount) {
    if (!g || !g.breach || g.open || g._opening || g.hp <= 0) return false;
    g.hp -= amount;
    const vis = breachVisuals.get(g.id);
    if (vis) { vis.shake = 0.16; if (amount >= 2) vis.bump = 0.2; } // a fist knock also dents it in
    if (g.hp > 0) return false;
    g.hp = 0;
    g._opening = true;
    g._fresh = true;
    return true;
  }
  function syncBreach(g, dt) {
    const vis = breachVisuals.get(g.id);
    if (!vis) return;
    // A retry closes the gate again: heal the panel.
    if (!g.open && !g._opening && g.hp <= 0) g.hp = g.maxHp;
    const broken = g.open || g._opening;
    const stage = broken ? 3 : g.hp > g.maxHp * 2 / 3 ? 0 : g.hp > g.maxHp / 3 ? 1 : 2;
    if (stage !== vis.shown) {
      vis.shown = stage;
      vis.panel.visible = !broken;
      vis.rubble.visible = broken;
      vis.cracks[0].visible = stage >= 1;
      vis.cracks[1].visible = stage >= 2;
      vis.hole.visible = stage >= 2;
    }
    vis.shake = Math.max(0, vis.shake - dt);
    vis.panel.position.x = vis.shake > 0 ? Math.sin(vis.shake * 140) * 0.035 : 0;
    vis.bump = Math.max(0, (vis.bump || 0) - dt);
    vis.panel.position.z = vis.bump > 0 ? Math.sin(vis.bump / 0.2 * Math.PI) * 0.125 * (g._knockSide || 1) : 0;
    vis.panel.scale.y = 1 - (vis.bump > 0.12 ? 0.025 : 0);
  }

  // ---------------------------------------------------------------- build 6 real animated age-gated doors
  function makeGateSignCanvas(label, age) {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 176;
    const ctx = c.getContext('2d');
    // Layered riveted enamel gate header with caution stripes & bold age badge
    ctx.fillStyle = '#171C35';
    ctx.fillRect(0, 0, 512, 176);
    // Caution stripe trim along top & bottom
    ctx.fillStyle = '#303750';
    ctx.fillRect(8, 8, 496, 160);
    ctx.save();
    ctx.beginPath(); ctx.rect(12, 12, 488, 16); ctx.clip();
    ctx.fillStyle = '#F2D7A1';
    for (let x = -24; x < 530; x += 28) {
      ctx.beginPath(); ctx.moveTo(x, 28); ctx.lineTo(x + 14, 28); ctx.lineTo(x + 24, 12); ctx.lineTo(x + 10, 12); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
    // Main teal header + cream title panel
    ctx.fillStyle = '#3E7775';
    ctx.fillRect(14, 30, 484, 46);
    ctx.fillStyle = '#FFF0CF';
    ctx.fillRect(14, 80, 484, 82);
    // Crisp dark navy rules & thick outer frame
    ctx.strokeStyle = '#171C35';
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, 504, 168);
    ctx.strokeStyle = '#F2D7A1';
    ctx.lineWidth = 4;
    ctx.strokeRect(10, 10, 492, 156);
    // Corner rivets
    for (const [rx, ry] of [[24, 46], [488, 46], [24, 148], [488, 148]]) {
      ctx.fillStyle = '#171C35'; ctx.beginPath(); ctx.arc(rx, ry, 7, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#F2D7A1'; ctx.beginPath(); ctx.arc(rx - 1, ry - 1, 3, 0, Math.PI * 2); ctx.fill();
    }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#FFF0CF';
    ctx.font = '700 28px Silkscreen, monospace';
    ctx.fillText(Number.isFinite(age)?`AGE ${age} SECURITY DOOR`:'BADGE READER', 256, 54);
    ctx.fillStyle = '#171C35';
    ctx.font = '700 46px Silkscreen, monospace';
    ctx.fillText(label, 256, 123, 456);
    const tex = new T.CanvasTexture(c);
    tex.encoding = T.sRGBEncoding;
    return tex;
  }

  // Open doorways glow softly on the floor (Dec 15 wayfinding). Locked doors
  // stay dark, so a lit doorway always means "you can go this way".
  const doorGlows = [];
  let glowTime = 0;
  function buildDoorGlows() {
    if (!tapeOn) return;
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const ctx = c.getContext('2d');
    const grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    grad.addColorStop(0, 'rgba(255,240,207,1)');
    grad.addColorStop(.45, 'rgba(255,240,207,.45)');
    grad.addColorStop(1, 'rgba(255,240,207,0)');
    ctx.fillStyle = grad; ctx.fillRect(0, 0, 128, 128);
    const tex = new T.CanvasTexture(c);
    for (const g of gates) {
      const alongX = g.w < g.d, across = Math.max(g.w, g.d) + .6;
      const mat = new T.MeshBasicMaterial({ map: tex, color: col(P.sage), transparent: true, opacity: 0,
        blending: T.AdditiveBlending, depthWrite: false });
      const mesh = new T.Mesh(new T.PlaneGeometry(alongX ? 6.4 : across, alongX ? across : 6.4), mat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.set(g.x, .03, g.z);
      mesh.renderOrder = 1;
      mesh.visible = false;
      scene.add(mesh);
      doorGlows.push({ g, mesh, since: -1 });
    }
  }
  function tickDoorGlows(dt) {
    glowTime += dt;
    for (const d of doorGlows) {
      if (!d.g.open) { d.since = -1; d.mesh.material.opacity = 0; continue; }
      if (d.since < 0) d.since = glowTime;
      const age = glowTime - d.since;
      // A fresh opening pulses for 8 s, then settles to a steady soft glow.
      const pulse = age < 8 ? .14 * (1 - age / 8) * (.5 + .5 * Math.sin(age * 4.2)) : 0;
      d.mesh.material.opacity = Math.min(1, age * 2) * (.34 + pulse);
    }
  }

  function buildGateDoors() {
    buildBreaches();
    buildDoorGlows();
    for (const g of gates) {
      if (g.breach) continue;
      const group = new T.Group();
      group.position.set(g.x, 0, g.z);
      const frameMerge = makeMerger();
      // Door jambs on north & south of the 2.80 m corridor + overhead transom header
      const halfD = g.d * 0.5;
      frameMerge.addBox(0.32, 2.72, 0.24, 0, 0, -halfD + 0.12, 'mat_slate', { tall: true });
      frameMerge.addBox(0.32, 2.72, 0.24, 0, 0,  halfD - 0.12, 'mat_slate', { tall: true });
      frameMerge.addBox(0.40, 0.44, g.d,  0, 2.28, 0, 'mat_navy', { tall: true });
      frameMerge.addBox(0.44, 0.08, g.d + 0.04, 0, 2.70, 0, 'mat_cream', { tall: true });
      group.add(frameMerge.finalize().group);

      // Two sliding security door leaves (north leaf slides -Z, south leaf slides +Z on openGate)
      const leafW = 0.16, leafH = 2.26, leafD = (g.d - 0.50) * 0.5;
      const makeLeaf = (sign) => {
        const lm = makeMerger();
        lm.addBox(leafW, leafH, leafD, 0, 0, 0, 'mat_slate_light', { tall: true });
        lm.addBox(leafW + 0.03, 0.72, leafD * 0.65, 0, 1.24, 0, 'mat_glass', { outline: false });
        lm.addBox(leafW + 0.04, 0.14, leafD - 0.08, 0, 0.04, 0, 'mat_slate', { tall: true });
        lm.addBox(leafW + 0.05, 0.34, 0.07, 0, 0.96, -sign * (leafD * 0.38), 'mat_cream', { tall: true });
        const grp = lm.finalize().group;
        grp.position.z = sign * (leafD * 0.5 + (g.open ? leafD * 0.88 : 0));
        return grp;
      };
      const northLeaf = makeLeaf(-1);
      const southLeaf = makeLeaf(+1);
      group.add(northLeaf, southLeaf);

      // Status strip on header (russet locked -> sage unlocked)
      const statusMat = new T.MeshBasicMaterial({ color: g.open ? P.sage : P.russet });
      const statusBar = new T.Mesh(new T.BoxGeometry(0.46, 0.10, 1.50), statusMat);
      statusBar.position.set(0, 2.33, 0);
      group.add(statusBar);

      // Bold overhead sign readable from both sides of the doorway
      const signTex = makeGateSignCanvas(g.sign, g.age);
      const signMat = new T.MeshBasicMaterial({ map: signTex, side: T.DoubleSide });
      const signBoard = new T.Mesh(new T.PlaneGeometry(1.90, 0.60), signMat);
      signBoard.position.set(0, 2.98, 0);
      signBoard.rotation.y = -Math.PI / 2;
      group.add(signBoard);

      scene.add(group);
      gateVisuals.set(g.id, { group, northLeaf, southLeaf, leafD, statusMat });
    }
  }

  // ---------------------------------------------------------------- build walls & kit props inside chunk merger
  const WALL_PALETTE = {
    office:    { base: 'mat_teal',       top: 'mat_cream',       cap: 'mat_slate_light' },
    parking:   { base: 'mat_slate',      top: 'mat_slate_light', cap: 'mat_cream' },
    kitchen:   { base: 'mat_teal',       top: 'mat_paper',       cap: 'mat_oak' },
    server:    { base: 'mat_navy',       top: 'mat_slate',       cap: 'mat_sage' },
    executive: { base: 'mat_russet',     top: 'mat_oak',         cap: 'mat_cream' },
    wellness:  { base: 'mat_sage',       top: 'mat_cream',       cap: 'mat_oak' },
    lift:      { base: 'mat_slate',      top: 'mat_slate_light', cap: 'mat_cream' },
  };

  function addWallToMerger(merge, w, id, index) {
    if (w.style === 'glass') {
      const h = 2.40;
      const longX = w.w >= w.d;
      const span = longX ? w.w : w.d;
      const t = 0.10;
      // Glass pane + bottom rail + top rail + vertical mullions
      merge.addBox(longX ? span : t, h - 0.30, longX ? t : span, w.x, 0.20, w.z, 'mat_glass', { outline: false });
      merge.addBox(w.w, 0.20, w.d, w.x, 0, w.z, 'mat_slate', { tile: surfaces ? 18 : -1, tall: false });
      merge.addBox(w.w, 0.12, w.d, w.x, h - 0.12, w.z, 'mat_slate', { tile: surfaces ? 18 : -1, tall: true });
      const posts = Math.max(2, Math.round(span / 1.4) + 1);
      for (let i = 0; i < posts; i++) {
        const u = -span * 0.5 + (span * i) / (posts - 1);
        merge.addBox(0.09, h, 0.09, w.x + (longX ? u : 0), 0, w.z + (longX ? 0 : u), 'mat_slate', { tile: surfaces ? 18 : -1, tall: true });
      }
      return;
    }

    if (w.style === 'lift') {
      // Twin metallic elevator doors on Lobby north wall
      merge.addBox(w.w, 2.65, w.d, w.x, 0, w.z, 'mat_slate', { tile: surfaces ? 18 : -1, tall: true });
      for (const offset of [-1.4, 1.4]) {
        merge.addBox(1.50, 2.20, 0.08, w.x + offset, 0, w.z + w.d * 0.5 + 0.02, 'mat_slate_light', { tall: true });
        merge.addBox(0.05, 2.20, 0.10, w.x + offset, 0, w.z + w.d * 0.5 + 0.03, 'mat_navy', { tall: true });
        merge.addBox(0.50, 0.16, 0.09, w.x + offset, 2.32, w.z + w.d * 0.5 + 0.03, 'mat_cream', { tall: true });
      }
      return;
    }

    if (surfaces) return paintedWall(merge,w,id,index);
    const pal = WALL_PALETTE[w.style] || WALL_PALETTE.office;
    const isNearCutaway = w.side === 's' || w.side === 'w';
    if (isNearCutaway) {
      // Clean architectural cutaway curb on south/west walls so rooms never block camera view
      merge.addBox(w.w, 0.36, w.d, w.x, 0, w.z, pal.base, { tall: false });
      merge.addBox(w.w + 0.04, 0.07, w.d + 0.04, w.x, 0.36, w.z, pal.cap, { tall: false });
    } else {
      // Full 2.65 m north/east walls with two-tone wainscoting + rail + baseboard
      const interiorTall = true;
      merge.addBox(w.w, 0.96, w.d, w.x, 0, w.z, pal.base, { tall: interiorTall });
      merge.addBox(w.w + 0.04, 0.07, w.d + 0.04, w.x, 0.96, w.z, pal.cap, { tall: interiorTall });
      merge.addBox(w.w, 1.62, w.d, w.x, 1.03, w.z, pal.top, { tall: interiorTall });
    }
  }

  // Handcrafted procedural Clean 3D fallback for every district prop (upgraded automatically when Workshop GLBs load!)
  const CAR_COLORS = ['mat_teal', 'mat_russet', 'mat_sage', 'mat_slate_light', 'mat_oak'];
  function addProceduralProp(merge, p, mat) {
    const B = (w, h, d, lx, ly, lz, m, o = {}) => merge.addLocalBox(mat, w, h, d, lx, ly, lz, m, { tall: p.tall, walkthrough: p.flat, ...o });
    switch (p.key) {
      case 'curb_island':
        B(1, 0.72, 1, 0, 0, 0, 'mat_slate_light');
        B(0.86, 0.30, 0.78, 0, 0.72, 0, 'mat_sage');
        break;
      case 'server_rack':
        B(0.82, 2.08, 0.70, 0, 0, 0, 'mat_navy');
        B(0.76, 1.92, 0.06, 0, 0.08, 0.34, 'mat_slate');
        // Blinking LED rows (aMotion = 3.0 -> zero extra draw calls!)
        for (let y = 0.32; y <= 1.76; y += 0.36) {
          B(0.64, 0.14, 0.05, 0, y, 0.36, 'mat_slate_light');
          B(0.18, 0.05, 0.06, -0.18, y + 0.05, 0.37, 'mat_crt', { motion: 3, outline: false });
          B(0.12, 0.05, 0.06,  0.18, y + 0.05, 0.37, 'mat_sage', { motion: 3, outline: false });
        }
        B(0.86, 0.08, 0.74, 0, 2.08, 0, 'mat_slate_light');
        break;
      case 'cable_waterfall':
        B(1.18, 2.25, 0.38, 0, 0, 0, 'mat_slate');
        for (let i = -3; i <= 3; i++) {
          const cm = i === 0 ? 'mat_cream' : (i % 2 ? 'mat_teal' : 'mat_russet');
          B(0.08, 2.18, 0.12, i * 0.14, 0.04, 0.18, cm);
        }
        break;
      case 'server_crash_cart':
        B(0.82, 0.88, 0.56, 0, 0.08, 0, 'mat_slate_light');
        B(0.86, 0.06, 0.60, 0, 0.94, 0, 'mat_cream');
        B(0.46, 0.40, 0.38, 0, 1.00, -0.04, 'mat_paper');
        B(0.36, 0.26, 0.05, 0, 1.07, 0.14, 'mat_crt', { motion: 3, outline: false });
        break;
      case 'car_compact_campus': {
        const bodyMat = CAR_COLORS[p.variant % CAR_COLORS.length];
        B(1.42, 0.44, 0.82, 0, 0.22, 0, bodyMat);
        B(0.84, 0.38, 0.72, -0.06, 0.64, 0, bodyMat);
        B(0.88, 0.24, 0.66, -0.06, 0.70, 0, 'mat_navy');
        for (const wx of [-0.46, 0.46]) for (const wz of [-0.38, 0.38]) B(0.28, 0.28, 0.12, wx, 0, wz, 'mat_navy');
        B(0.08, 0.12, 0.18, 0.70, 0.36, -0.24, 'mat_paper', { outline: false });
        B(0.08, 0.12, 0.18, 0.70, 0.36,  0.24, 'mat_paper', { outline: false });
        break;
      }
      case 'ticket_booth':
        B(1.12, 2.15, 1.05, 0, 0, 0, 'mat_slate');
        B(1.06, 0.82, 0.98, 0, 1.05, 0, 'mat_glass', { outline: false });
        B(1.36, 0.16, 1.28, 0, 2.14, 0, 'mat_teal');
        B(1.40, 0.06, 1.32, 0, 2.30, 0, 'mat_cream');
        // Striped barrier arm extending across parking lane edge
        B(0.16, 0.95, 0.16, 0.66, 0, 0.42, 'mat_russet');
        B(0.09, 0.09, 1.45, 0.66, 0.84, 1.15, 'mat_paper');
        break;
      case 'parking_light':
        B(0.24, 0.32, 0.24, 0, 0, 0, 'mat_slate');
        B(0.10, 2.45, 0.10, 0, 0.32, 0, 'mat_slate_light');
        B(0.55, 0.10, 0.24, 0.22, 2.72, 0, 'mat_cream');
        break;
      case 'cart_corral':
        for (const side of [-0.48, 0.48]) B(0.08, 0.92, 1.15, side, 0, 0, 'mat_slate_light');
        B(1.02, 0.08, 0.08, 0, 0.88, -0.54, 'mat_cream');
        B(0.52, 0.62, 0.62, 0, 0.06, -0.10, 'mat_teal');
        break;
      case 'vending_machine':
        B(0.84, 1.88, 0.64, 0, 0, 0, p.variant % 2 ? 'mat_russet' : 'mat_teal');
        B(0.54, 1.12, 0.06, -0.09, 0.56, 0.31, 'mat_paper');
        B(0.16, 0.44, 0.06, 0.28, 0.94, 0.31, 'mat_navy');
        B(0.54, 0.24, 0.08, -0.09, 0.18, 0.31, 'mat_navy');
        B(0.86, 0.06, 0.66, 0, 1.88, 0, 'mat_cream');
        break;
      case 'executive_desk':
        B(2.20, 0.82, 0.92, 0, 0, 0, 'mat_russet');
        B(2.30, 0.08, 1.00, 0, 0.82, 0, 'mat_oak');
        B(0.95, 0.02, 0.54, 0, 0.90, 0.06, 'mat_navy');
        B(0.32, 0.14, 0.12, 0.66, 0.90, -0.22, 'mat_cream');
        B(0.68, 1.18, 0.64, 0, 0, -0.82, 'mat_russet');
        break;
      case 'exec_credenza':
        B(1.76, 0.82, 0.52, 0, 0, 0, 'mat_russet');
        B(1.82, 0.07, 0.56, 0, 0.82, 0, 'mat_oak');
        // Crystal butterscotch candy bowl + acrylic award stars
        B(0.24, 0.16, 0.24, -0.46, 0.89, 0, 'mat_cream');
        B(0.18, 0.34, 0.10, 0.42, 0.89, 0, 'mat_paper');
        B(0.14, 0.26, 0.10, 0.62, 0.89, 0.04, 'mat_sage');
        break;
      case 'reception_counter':
        B(3.10, 1.08, 0.78, 0, 0, 0, 'mat_oak');
        B(3.18, 0.08, 0.84, 0, 1.08, 0, 'mat_cream');
        B(0.46, 0.36, 0.34, -0.70, 1.16, -0.10, 'mat_paper');
        B(0.46, 0.36, 0.34,  0.55, 1.16, -0.10, 'mat_paper');
        B(0.16, 0.09, 0.16,  0.00, 1.16, 0.22, 'mat_cream');
        break;
      case 'conference_table':
        B(2.40, 0.76, 1.08, 0, 0, 0, 'mat_slate');
        B(2.54, 0.09, 1.18, 0, 0.76, 0, 'mat_oak');
        B(0.32, 0.06, 0.26, 0, 0.85, 0, 'mat_navy');
        for (const cx of [-0.82, 0, 0.82]) for (const cz of [-0.74, 0.74]) {
          B(0.46, 0.48, 0.44, cx, 0, cz, 'mat_slate');
          B(0.46, 0.42, 0.10, cx, 0.48, cz + (cz > 0 ? 0.18 : -0.18), 'mat_russet');
        }
        break;
      case 'projector_screen':
        B(2.40, 0.14, 0.14, 0, 2.36, 0, 'mat_slate');
        B(2.26, 1.24, 0.05, 0, 1.12, 0, 'mat_paper');
        B(2.30, 0.08, 0.08, 0, 1.06, 0, 'mat_navy');
        break;
      case 'coffee_cart':
        B(1.16, 0.86, 0.56, 0, 0.08, 0, 'mat_oak');
        B(1.20, 0.06, 0.60, 0, 0.94, 0, 'mat_cream');
        B(0.38, 0.42, 0.34, -0.32, 1.00, 0, 'mat_slate');
        B(0.28, 0.26, 0.28, 0.24, 1.00, 0, 'mat_paper');
        break;
      case 'kitchen_counter':
        B(2.15, 0.88, 0.62, 0, 0, 0, 'mat_teal');
        B(2.20, 0.07, 0.66, 0, 0.88, 0, 'mat_cream');
        B(0.58, 0.36, 0.42, -0.58, 0.95, 0, 'mat_paper');
        B(0.36, 0.42, 0.34, 0.48, 0.95, 0, 'mat_slate');
        break;
      case 'sofa':
        B(1.45, 0.44, 0.66, 0, 0, 0, 'mat_teal');
        B(1.45, 0.48, 0.18, 0, 0.44, -0.24, 'mat_sage');
        B(0.18, 0.28, 0.66, -0.64, 0.44, 0, 'mat_teal');
        B(0.18, 0.28, 0.66,  0.64, 0.44, 0, 'mat_teal');
        break;
      case 'table_round':
        B(0.24, 0.72, 0.24, 0, 0, 0, 'mat_slate');
        B(1.06, 0.08, 1.06, 0, 0.72, 0, 'mat_oak');
        break;
      case 'visitor_chair':
        B(0.56, 0.44, 0.52, 0, 0, 0, 'mat_russet');
        B(0.56, 0.44, 0.14, 0, 0.44, -0.20, 'mat_russet');
        B(0.58, 0.06, 0.54, 0, 0.44, 0, 'mat_cream');
        break;
      case 'wellness_quiet_pod':
        B(1.32, 2.02, 1.02, 0, 0, 0, 'mat_sage');
        B(1.16, 1.78, 0.88, 0, 0.08, 0.12, 'mat_navy');
        B(0.92, 0.44, 0.52, 0, 0.08, 0.06, 'mat_cream');
        B(1.36, 0.10, 1.06, 0, 2.02, 0, 'mat_oak');
        break;
      case 'wellness_massage_chair':
        B(0.84, 0.52, 0.96, 0, 0, 0, 'mat_slate');
        B(0.80, 0.68, 0.28, 0, 0.48, -0.34, 'mat_russet');
        B(0.74, 0.18, 0.42, 0, 0.30, 0.34, 'mat_cream');
        break;
      case 'wellness_puzzle_table':
        B(1.62, 0.74, 0.86, 0, 0, 0, 'mat_oak');
        B(1.36, 0.03, 0.64, 0, 0.75, 0, 'mat_paper');
        B(0.46, 0.04, 0.36, -0.18, 0.77, 0, 'mat_teal', { outline: false });
        B(0.32, 0.04, 0.26,  0.24, 0.77, 0.08, 'mat_sage', { outline: false });
        break;
      case 'wellness_nap_pod':
        B(1.68, 0.58, 0.82, 0, 0, 0, 'mat_paper');
        B(1.24, 0.54, 0.74, -0.16, 0.56, 0, 'mat_sage');
        B(0.42, 0.14, 0.58, 0.46, 0.58, 0, 'mat_russet');
        break;
      case 'wellness_zen_fountain':
        B(0.76, 0.42, 0.58, 0, 0, 0, 'mat_slate');
        B(0.66, 0.08, 0.48, 0, 0.40, 0, 'mat_water', { outline: false });
        B(0.38, 0.52, 0.26, 0, 0.42, -0.10, 'mat_slate_light');
        B(0.10, 0.32, 0.10, 0, 0.92, -0.10, 'mat_oak');
        break;
      case 'wellness_sad_lamp':
      case 'offline_lamp':
        B(0.32, 0.10, 0.32, 0, 0, 0, 'mat_slate');
        B(0.08, 1.48, 0.08, 0, 0.10, 0, 'mat_slate_light');
        B(0.34, 0.32, 0.18, 0, 1.56, 0, 'mat_paper', { motion: p.key === 'offline_lamp' ? 3 : 0 });
        break;
      case 'gate_hidden_cabinet':
        B(1.06, 1.88, 0.54, 0, 0, 0, 'mat_slate');
        for (let y = 0.18; y <= 1.44; y += 0.42) {
          B(0.92, 0.34, 0.06, 0, y, 0.26, 'mat_teal');
          B(0.24, 0.06, 0.08, 0, y + 0.14, 0.28, 'mat_cream');
        }
        break;
      case 'fruit_tree':
        B(0.24, 1.25, 0.24, 0, 0, 0, 'mat_russet');
        B(1.22, 0.95, 1.18, 0, 1.15, 0, 'mat_sage');
        B(0.86, 0.56, 0.84, 0.10, 1.98, 0.05, 'mat_crt');
        break;
      case 'trash_recycle':
        B(0.30, 0.54, 0.28, -0.16, 0, 0, 'mat_slate');
        B(0.30, 0.54, 0.28,  0.16, 0, 0, 'mat_teal');
        B(0.64, 0.05, 0.30,  0, 0.54, 0, 'mat_cream');
        break;
      case 'lost_found':
        B(0.72, 0.44, 0.42, 0, 0, 0, 'mat_oak');
        B(0.74, 0.06, 0.44, 0, 0.44, 0, 'mat_cream');
        break;
      case 'roadmap_whiteboard':
      case 'parking_whiteboard':
        B(1.32, 1.65, 0.10, 0, 0.36, 0, 'mat_slate');
        B(1.20, 0.96, 0.12, 0, 0.96, 0, 'mat_paper');
        B(0.10, 1.82, 0.44, -0.64, 0, 0, 'mat_slate_light');
        B(0.10, 1.82, 0.44,  0.64, 0, 0, 'mat_slate_light');
        break;
      case 'hard_stop':
        B(0.10, 1.25, 0.10, 0, 0, 0, 'mat_slate_light');
        B(0.54, 0.54, 0.08, 0, 1.22, 0, 'mat_russet');
        B(0.42, 0.12, 0.10, 0, 1.42, 0, 'mat_paper');
        break;
      case 'goal_dollies':
        B(1.18, 0.14, 0.64, 0, 0.08, 0, 'mat_oak');
        B(0.10, 1.25, 0.10, -0.50, 0.22, 0, 'mat_cream');
        B(0.10, 1.25, 0.10,  0.50, 0.22, 0, 'mat_cream');
        B(1.10, 0.10, 0.10,  0, 1.42, 0, 'mat_cream');
        break;
      case 'ocean_pot':
        B(0.64, 0.42, 0.64, 0, 0, 0, 'mat_slate');
        B(0.56, 0.08, 0.56, 0, 0.42, 0, 'mat_water', { outline: false });
        break;
      case 'cake_slice':
        B(0.28, 0.12, 0.24, 0, 0, 0, 'mat_paper');
        B(0.22, 0.10, 0.18, 0, 0.12, 0, 'mat_cream');
        break;
      case 'award_trophy':
        B(0.18, 0.08, 0.18, 0, 0, 0, 'mat_navy');
        B(0.14, 0.30, 0.08, 0, 0.08, 0, 'mat_cream');
        break;
      case 'wellness_yoga_mat':
        B(0.68, 0.02, 1.72, 0, 0, 0, 'mat_sage', { walkthrough: true, outline: false });
        break;
      case 'putting_mat':
        B(1.80, 0.02, 0.68, 0, 0, 0, 'mat_crt', { walkthrough: true, outline: false });
        B(0.14, 0.03, 0.14, 0.64, 0.01, 0, 'mat_navy', { walkthrough: true, outline: false });
        break;
      case 'paper_drift':
        B(0.42, 0.02, 0.32, 0, 0, 0, 'mat_paper', { walkthrough: true, outline: false });
        break;
      case 'baseball_base':
        B(0.44, 0.03, 0.44, 0, 0, 0, 'mat_paper', { walkthrough: true, outline: false });
        break;
      case 'wheel_boot':
        B(0.32, 0.28, 0.16, 0, 0, 0, 'mat_cream', { walkthrough: true, outline: false });
        break;
      case 'giant_logo':
        B(1.80, 0.02, 0.65, 0, 0, 0, 'mat_teal', { walkthrough: true, outline: false });
        break;
      default:
        B(0.50, 0.60, 0.50, 0, 0, 0, 'mat_cream');
        break;
    }
  }

  // Per-chunk decals: desk stickers (sharedDecalMat) + rich Nano Banana 3 signs/posters/screens (richSignsMat)
  function buildChunkDecals(chunk, high, paintedDesk) {
    const b = makeDecalBuilder(ATLAS, 2048);
    const r = makeDecalBuilder(RICH_ATLAS, 4096);

    // The painted Phone CRT, keys and desk stories already have surface art.
    for (let i = 0; !paintedDesk && i < chunk.desks.length; i++) {
      const d = chunk.desks[i];
      if (!high) {
        b.addDeskSticker(d, 'crtScreen',    0.36, 0.25, -0.10, 1.042, 0.089, 0, 0, 0);
        b.addDeskSticker(d, 'kbKeys',       0.40, 0.145, -0.10, 0.805, 0.20, -Math.PI / 2 + 0.07, 0.03, 0);
        b.addDeskSticker(d, 'notepadLines', 0.18, 0.23,   0.46, 0.788, 0.16, -Math.PI / 2, -0.16, 0);
      }
      if (d.hero) {
        r.addDeskSticker(d, 'nbMugSign',  0.54, 0.54,  0.44, 1.06, -0.34, 0, 0, -0.04);
        b.addDeskSticker(d, 'deskClock',  0.30, 0.16, -0.56, 0.90, -0.10, 0, 0.18, 0);
        b.addDeskSticker(d, 'coffeeRing', 0.30, 0.30,  0.62, 0.772, 0.18, -Math.PI / 2, 0, 0.4);
      } else if (d.style.startsWith('family')) {
        b.addDeskSticker(d, 'familyPhoto',  0.38, 0.38,  0.45, 1.04, -0.34, 0, 0, -0.04);
        b.addDeskSticker(d, 'jokeCalendar', 0.30, 0.30, -0.52, 1.04, -0.34, 0, 0,  0.04);
      } else if (d.style.startsWith('sticky')) {
        b.addDeskSticker(d, d.style === 'sticky_1' ? 'sticky2' : 'sticky1', 0.34, 0.34, 0.45, 1.04, -0.34, 0, 0, -0.06);
        b.addDeskSticker(d, 'deskClock', 0.28, 0.15, -0.54, 0.90, -0.10, 0, 0.14, 0);
      } else if (d.style === 'y2009_0' || d.style === 'paperwork') {
        b.addDeskSticker(d, 'jokeUrgent', 0.36, 0.36, 0.45, 1.04, -0.34, 0, 0, 0.05);
        b.addDeskSticker(d, 'coffeeRing', 0.30, 0.30, 0.60, 0.772, 0.18, -Math.PI / 2, 0, 1.1);
      } else if (d.style === 'lunch') {
        b.addDeskSticker(d, 'jokeOkMug',  0.36, 0.36, 0.45, 1.04, -0.34, 0, 0, -0.04);
      } else {
        b.addDeskSticker(d, (i % 2) ? 'sticky2' : 'sticky1', 0.32, 0.32, 0.45, 1.04, -0.34, 0, 0, 0.05);
      }
    }

    // Bullpen top-down desk stickers & cubicle-wall signs (both Phone & High, zero extra draw calls)
    const deskTopKeys = ['sgDesk459', 'sgDeskWfh', 'sgDesk401k', 'sgDeskReorg', 'sgPerLastEmail'];
    const deskWallKeys = ['sgOutMentally', 'sgBirthdayCard', 'sgPerLastEmail', 'sgReplyAll'];
    for (let i = 0; i < chunk.desks.length; i++) {
      const d = chunk.desks[i];
      const topKey = d.hero ? 'sgDesk459' : deskTopKeys[i % deskTopKeys.length];
      const tilt = ((i % 5) - 2) * 0.06;
      r.addDeskSticker(d, topKey, 0.46, 0.46, 0.42, 0.805, 0.16, -Math.PI / 2, tilt, 0);
      if (!d.hero && i % 2 === 0) {
        r.addDeskSticker(d, deskWallKeys[(i >> 1) % deskWallKeys.length], 0.48, 0.48, -0.46, 1.08, -0.32, 0, 0, tilt * 0.5);
      }
    }

    // Wall-mounted Nano Banana 3 grown-up miniature posters, screens, clocks & plaques
    for (const dec of chunk.decals || []) {
      const zFace = dec.z + 0.24;
      if (dec.prop === 'birthday_banner') {
        if (chunk.id === 'lobby') r.addSticker('sgEmpMonth', 1.56, 1.56, -5.80, 1.74, zFace, 0, 0, 0);
      } else if (dec.prop === 'hang_cat_high') {
        if (chunk.id === 'lobby') r.addSticker('sgWaitIgnored', 1.48, 1.48, 4.10, 1.74, zFace, 0, 0, 0);
        else if (chunk.id === 'breakroom') r.addSticker('sgSinkCupboard', 1.48, 1.48, dec.x, 1.72, zFace, 0, 0, 0);
        else r.addSticker('sgQuietZone', 1.48, 1.48, dec.x, 1.72, zFace, 0, 0, 0);
      } else if (dec.prop === 'kpi_frame') r.addSticker('nbMoraleGauge', 1.52, 1.52, dec.x, 1.74, zFace, 0, 0, 0);
      else if (dec.prop === 'gauge') r.addSticker('nbWallClock', 1.50, 1.50, dec.x, 1.76, zFace, 0, 0, 0);
      else if (dec.prop === 'founder_portrait') r.addSticker('nbFounder', 1.46, 1.46, dec.x, 1.74, zFace, 0, 0, 0);
      else if (dec.prop === 'wellness_fun_banner') r.addSticker('sgSelfCare', 1.62, 1.62, dec.x, 1.76, zFace, 0, 0, 0);
    }

    // Signature district grown-up miniature signage (bold, high-contrast, phone-readable, zero gate/floor overlap)
    if (chunk.id === 'lobby') {
      r.addSticker('sgVisitorBoard',   1.48, 1.48, -8.00, 1.74, -10.52, 0, 0, 0);
      r.addSticker('nbLobbyCrest',     1.54, 1.54,  6.40, 1.76, -10.52, 0, 0, 0);
      r.addSticker('nbWallClock',      1.48, 1.48,  9.00, 1.78, -10.52, 0, 0, 0);
      r.addSticker('sgReceptionHours', 1.36, 1.36, 12.10, 1.72,  -7.32, 0, 0, 0);
      r.addSticker('sgGuestWifi',      1.36, 1.36, 14.50, 1.72,  -7.32, 0, 0, 0);
      r.addSticker('sgPlantMemorial',  1.34, 1.34, -9.52, 1.68,  -5.60, 0, Math.PI / 2, 0);
      r.addSticker('nbSupplyCloset',   0.92, 0.92, -8.30, 1.48,   2.80, 0, Math.PI / 2, 0);
    } else if (chunk.id === 'bullpen') {
      r.addSticker('sgReplyAll',       1.48, 1.48, 19.80, 1.74, -12.92, 0, 0, 0);
      r.addSticker('sgQuietZone',      1.46, 1.46, 23.60, 1.74, -12.92, 0, 0, 0);
      r.addSticker('sgPcLoadLetter',   1.48, 1.48, 30.80, 1.74, -12.92, 0, 0, 0);
      r.addSticker('sgBirthdayCard',   1.48, 1.48, 39.40, 1.74, -12.92, 0, 0, 0);
      r.addSticker('sgOutMentally',    1.44, 1.44, 45.20, 1.74, -10.52, 0, 0, 0);
      r.addSticker('sgPerLastEmail',   1.44, 1.44, 49.40, 1.74, -10.52, 0, 0, 0);
      r.addSticker('nbWallClock',      1.52, 1.52, 52.32, 1.78,  -4.50, 0, -Math.PI / 2, 0);
      r.addSticker('sgReplyAll',       1.46, 1.46, 52.32, 1.74,  -1.00, 0, -Math.PI / 2, 0);
      r.addSticker('sgQuietZone',      1.46, 1.46, 52.32, 1.74,   2.60, 0, -Math.PI / 2, 0);
    } else if (chunk.id === 'parking') {
      r.addSticker('sgCompactLol',     1.48, 1.48, -34.00, 1.72, -28.12, 0, 0, 0);
      r.addSticker('sgTowZone',        1.46, 1.46, -29.20, 1.72, -28.12, 0, 0, 0);
      r.addSticker('sgResSynergy',     1.52, 1.52, -24.60, 1.72, -28.12, 0, 0, 0);
      r.addSticker('sgSpeedLimit',     1.46, 1.46, -19.60, 1.72, -28.12, 0, 0, 0);
      r.addSticker('sgExtWarranty',    1.46, 1.46, -14.80, 1.72, -28.12, 0, 0, 0);
      r.addSticker('sgParkValid',      1.22, 1.22, -14.10, 1.60,  -7.75, 0, 0, 0);
      r.addSticker('sgExtWarranty',    1.30, 1.30, -16.30, 1.44, -13.70, 0, 0, 0);
      r.addSticker('sgSpeedLimit',     1.38, 1.38, -15.68, 1.72, -16.80, 0, -Math.PI / 2, 0);
      r.addSticker('sgResSynergy',     1.46, 1.46, -37.92, 1.72, -23.00, 0,  Math.PI / 2, 0);
      r.addSticker('sgCompactLol',     1.46, 1.46, -37.92, 1.72, -13.00, 0,  Math.PI / 2, 0);
    } else if (chunk.id === 'breakroom') {
      r.addSticker('nbNoFish',         1.44, 1.44, -29.60, 1.74,  -1.72, 0, 0, 0);
      r.addSticker('sgDecafLie',       1.46, 1.46, -23.60, 1.74,  -1.72, 0, 0, 0);
      r.addSticker('sgDishwasher',     1.42, 1.42, -20.60, 1.74,  -1.72, 0, 0, 0);
      r.addSticker('sgThrowFriday',    1.48, 1.48, -17.60, 1.74,  -1.72, 0, 0, 0);
      r.addSticker('sgFridgeChain',    1.40, 1.40, -15.30, 1.72,  -1.72, 0, 0, 0);
      r.addSticker('sgFreeDonuts',     1.46, 1.46, -34.72, 1.74,   1.20, 0,  Math.PI / 2, 0);
      r.addSticker('sgDecafLie',       1.42, 1.42, -34.72, 1.74,   6.20, 0,  Math.PI / 2, 0);
      r.addSticker('nbLabelFood',      1.44, 1.44, -34.72, 1.74,  12.20, 0,  Math.PI / 2, 0);
      r.addSticker('nbWallClock',      1.42, 1.42, -14.48, 1.78,   1.80, 0, -Math.PI / 2, 0);
      r.addSticker('sgFreeDonuts',     1.42, 1.42, -14.48, 1.74,   9.80, 0, -Math.PI / 2, 0);
    } else if (chunk.id === 'server') {
      r.addSticker('sgDoNotUnplug',    1.50, 1.50,  -4.20, 1.74, -28.12, 0, 0, 0);
      r.addSticker('nbServerScreen',   1.64, 1.44,  -1.20, 1.72, -28.12, 0, 0, 0);
      r.addSticker('sgRackProd1',      1.40, 1.40,   2.00, 1.74, -28.12, 0, 0, 0);
      r.addSticker('nbWallClock',      1.44, 1.44,   5.00, 1.78, -28.12, 0, 0, 0);
      r.addSticker('sgTurnOffOn',      1.48, 1.48,   8.00, 1.74, -28.12, 0, 0, 0);
      r.addSticker('sgRackProd2',      1.40, 1.40,  11.20, 1.74, -28.12, 0, 0, 0);
      r.addSticker('nbServerScreen',   1.64, 1.44,  14.40, 1.72, -28.12, 0, 0, 0);
      r.addSticker('sgTempFix',        1.42, 1.42,  17.60, 1.74, -28.12, 0, 0, 0);
      r.addSticker('sgDoNotUnplug',    1.42, 1.42,  20.40, 1.74, -28.12, 0, 0, 0);
      r.addSticker('sgTurnOffOn',      1.42, 1.42,  -6.32, 1.74, -19.20, 0,  Math.PI / 2, 0);
      r.addSticker('sgTempFix',        1.38, 1.38,  15.12, 1.74, -19.20, 0, -Math.PI / 2, 0);
    } else if (chunk.id === 'conference') {
      // Three glass-pod projector screens + room-booking tablets beside each door
      r.addSticker('sgQ3Roadmap',      2.12, 1.28,  32.00, 1.74,  22.30, 0, 0, 0);
      r.addSticker('nbSynergySlide',   2.16, 1.20,  41.00, 1.74,  22.30, 0, 0, 0);
      r.addSticker('sgOnMute',         1.92, 1.28,  50.00, 1.74,  22.30, 0, 0, 0);
      for (const tx of [29.10, 38.05, 47.10]) {
        r.addSticker('sgBookedRetire', 1.08, 1.08, tx, 1.56, 22.24, 0, 0, 0);
      }
      r.addSticker('sgSynergyRow',     1.56, 1.56,  30.20, 1.76,  14.08, 0, 0, 0);
      r.addSticker('sgCameraOff',      1.50, 1.50,  34.40, 1.76,  14.08, 0, 0, 0);
      r.addSticker('sgHardStop',       1.50, 1.50,  41.20, 1.76,  11.68, 0, 0, 0);
      r.addSticker('sgOnMute',         1.52, 1.52,  45.40, 1.76,  11.68, 0, 0, 0);
      r.addSticker('sgSynergyRow',     1.56, 1.56,  50.20, 1.76,  11.68, 0, 0, 0);
      r.addSticker('nbWallClock',      1.52, 1.52,  54.32, 1.78,  17.50, 0, -Math.PI / 2, 0);
      r.addSticker('sgCameraOff',      1.46, 1.46,  54.32, 1.74,  26.80, 0, -Math.PI / 2, 0);
    } else if (chunk.id === 'executive') {
      r.addSticker('sgChiefVibes',     1.44, 1.44,  30.20, 1.74, -28.12, 0, 0, 0);
      r.addSticker('nbExecSuite',      1.42, 1.42,  33.40, 1.76, -28.12, 0, 0, 0);
      r.addSticker('sgVisionMtn',      1.56, 1.56,  36.80, 1.76, -28.12, 0, 0, 0);
      r.addSticker('sgDisruptSelf',    1.52, 1.52,  40.20, 1.76, -28.12, 0, 0, 0);
      r.addSticker('sgHandshake',      1.50, 1.50,  43.40, 1.76, -28.12, 0, 0, 0);
      r.addSticker('nbMoraleGauge',    1.46, 1.46,  28.08, 1.74, -20.50, 0,  Math.PI / 2, 0);
    } else if (chunk.id === 'wellness') {
      r.addSticker('sgYogaSchedule',   1.52, 1.52,   1.80, 1.74,  12.88, 0, 0, 0);
      r.addSticker('sgBreatheOwnTime', 1.50, 1.50,   5.20, 1.74,  12.88, 0, 0, 0);
      r.addSticker('sgMindfulKpi',     1.50, 1.50,  12.00, 1.74,  12.88, 0, 0, 0);
      r.addSticker('nbOutOfOrder',     1.30, 1.30,  15.20, 1.74,  12.88, 0, 0, 0);
      r.addSticker('sgBreatheOwnTime', 1.46, 1.46,  19.20, 1.74,  12.88, 0, 0, 0);
      r.addSticker('nbWallClock',      1.42, 1.42,  21.92, 1.78,  18.80, 0, -Math.PI / 2, 0);
      r.addSticker('sgYogaSchedule',   1.42, 1.42,  -1.12, 1.74,  19.60, 0,  Math.PI / 2, 0);
    }

    return {
      std: b.toMesh(sharedDecalMat),
      rich: r.toMesh(richSignsMat[high ? 'high' : 'phone']),
    };
  }

  // ---------------------------------------------------------------- base scene & lighting
  function buildBaseScene() {
    // Avoid a second multisampled framebuffer on phones. Keep the art pass.
    renderer = new T.WebGLRenderer({ antialias: quality==='high',
      powerPreference:quality==='phone'?'default':'high-performance' });
    renderer.setPixelRatio(1);
    renderer.outputEncoding = T.sRGBEncoding;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    stage.appendChild(renderer.domElement);

    scene = new T.Scene();
    scene.background = new T.Color(P.navy);

    camera = new T.OrthographicCamera(-1, 1, 1, -1, 15, 150);

    // Lower ambient and hemisphere slightly when lamps are active so lit areas stand out; ?light=old restores previous brightness
    const oldLight = urlParams.get('light') === 'old';
    const useGrown = grownLook && !oldLight;
    ambient = new T.AmbientLight(0xffffff, oldLight ? 0.22 : (useGrown ? grownLook.ambient : 0.145));
    scene.add(ambient);
    hemi = new T.HemisphereLight(
      useGrown ? grownLook.hemiSky : col(P.paper),
      useGrown ? grownLook.hemiGround : col(P.slateLight),
      oldLight ? 0.52 : (useGrown ? grownLook.hemi : 0.37)
    );
    scene.add(hemi);

    sun = new T.DirectionalLight(useGrown ? grownLook.sunColor : 0xfff4e0, oldLight ? 0.85 : (useGrown ? grownLook.sun : 0.72));
    sun.position.set(-10, 24, -14);
    sun.target.position.set(0, 0, 0);
    sun.castShadow = true;
    sun.shadow.mapSize.setScalar(quality==='phone'?1024:2048);
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.03;
    Object.assign(sun.shadow.camera, { left: -18, right: 18, top: 16, bottom: -16, near: 6, far: 64 });
    scene.add(sun);
    scene.add(sun.target);

    // Shared LightKit: fixed pool of unshadowed point lights (3 Phone, 8 High; 0 if ?lights=off)
    if (window.LightKit) {
      const anchors = buildCampusLightAnchors();
      lamps = LightKit.create(T, scene, anchors, {
        pool: lampsOff ? 0 : (quality === 'high' ? 8 : 3),
        intensityScale: useGrown ? grownLook.lampScale : 1,
        distanceScale: useGrown ? grownLook.lampRange : 1,
      });
    }

    if (surfaces) return;
    // Legacy comparison plane covering exact campus bounds (negative space is painted deep navy)
    const W = plan.bounds.x1 - plan.bounds.x0;
    const D = plan.bounds.z1 - plan.bounds.z0;
    const floorGeo = new T.PlaneGeometry(W, D);
    floorGeo.rotateX(-Math.PI / 2);
    floorMesh = new T.Mesh(floorGeo, carpetMat);
    floorMesh.position.set((plan.bounds.x0 + plan.bounds.x1) * 0.5, 0, (plan.bounds.z0 + plan.bounds.z1) * 0.5);
    floorMesh.receiveShadow = true;
    floorMesh.castShadow = false;
    scene.add(floorMesh);
  }

  function collect(src, keys) {
    const groups = {};
    if (!src) return groups;
    src.traverse(o => {
      if (!o.isMesh) return;
      const k = keys
        ? keys.find(k => o.name.startsWith(k + '_'))
        : o.name.replace(/_(navy|slate_light|slate|sage|teal|oak|paper|cream|russet|crt)(\.\d+)?$/, '');
      if (k) (groups[k] ||= new T.Group()).add(o.clone());
    });
    return groups;
  }

  function collectCampusKit(src) {
    const groups = {};
    if (!src) return groups;
    src.traverse(o => {
      if (!o.isMesh) return;
      const k = o.name.split('_')[0];
      if (k) (groups[k] ||= new T.Group()).add(o.clone());
    });
    return groups;
  }

  let meshoptPromise = null;
  function loadMeshopt() {
    if (meshoptPromise) return meshoptPromise;
    meshoptPromise = new Promise((ok, fail) => {
      if (window.MeshoptDecoder) return MeshoptDecoder.ready.then(ok, fail);
      const s = document.createElement('script');
      s.src = 'meshopt_decoder.js';
      s.onload = () => MeshoptDecoder.ready.then(ok, fail);
      s.onerror = () => fail(new Error('Could not load meshopt_decoder.js'));
      document.head.appendChild(s);
    });
    return meshoptPromise;
  }

  // Map START_AREA_LAYOUT prop names to GLB assets (Workshop GLBs override procedural fallbacks when present!)
  const PROP_ALIAS = {
    plant: 'prop_plant',
    coat_rack: 'prop_coat_rack',
    water_cooler: 'cooler',
    fridge_note: 'fridge',
    printer: 'landmark_copier',
    cabinet: 'files',
  };

  // The original desk packs its lamp into the same quantized mesh as the CRT.
  // Move those nine connected parts once, before cloning. Leave the foot on
  // the tabletop and extend the arm so the LightKit point sits in the shade.
  function alignDeskLamp(mesh) {
    const pos = mesh.geometry.attributes.position;
    if (pos.count !== 50727 || !(pos.array instanceof Uint16Array)) return;
    const scale = mesh.scale.x;
    const first = 45833, end = 46904;
    const worldY = i => (pos.getY(i) * scale + mesh.position.y) * 1.488;
    // Guard against a re-export with a different vertex order or scale.
    for (let i = first; i < end; i++) {
      const x = (pos.getX(i) * scale + mesh.position.x) * 1.2;
      const z = (pos.getZ(i) * scale + mesh.position.z) * 1.06 + 0.016;
      if (x < 0.72 || x > 0.95 || z < -0.56 || z > -0.34 || worldY(i) < 0.81) return;
    }
    for (let i = first; i < end; i++) {
      const lift = 0.052 * T.MathUtils.clamp((worldY(i) - 0.92) / 0.26, 0, 1);
      pos.setXYZ(i, pos.getX(i) - Math.round(0.281 / (scale * 1.2)),
        pos.getY(i) + Math.round(lift / (scale * 1.488)),
        pos.getZ(i) + Math.round(0.196 / (scale * 1.06)));
    }
    mesh.geometry.computeBoundingBox();
    mesh.geometry.computeBoundingSphere();
  }

  // All three atlases stay at their native resolution. The material selects a tile
  // per triangle, so a district can reuse kit 1 furniture without a second batch.
  async function loadPaint(loader, q) {
    const nodes = new Map();
    if (urlParams.get('paint') === '0') return { nodes };
    const maps = await Promise.all((decor ? [1, 2, 3] : [1, 2]).map(async id => {
      try {
        const kit = await loader.loadAsync('models/office-kit-' + id + '-' + q + '.glb');
        let map;
        for (const o of kit.scene.children) {
          if (!o.isMesh || !o.geometry.attributes.uv || !o.material.map) continue;
          map = o.material.map;
          o.userData.atlas = id - 1;
          nodes.set(id === 3 ? 'decor_' + o.name : o.name, o);
        }
        if (map) {
          map.encoding = T.sRGBEncoding;
          map.anisotropy = 4;
        }
        return map;
      } catch (error) {
        console.warn('Painted office kit ' + id + ' unavailable, using original props', error);
      }
    }));
    const map = maps[0] || maps[1];
    if (!map) return { nodes };
    const material = new T.MeshToonMaterial({ map, gradientMap: toonSteps });
    if (maps[1] || maps[2]) {
      material.onBeforeCompile = sh => {
        sh.uniforms.uKit2 = { value: maps[1] || map };
        if (maps[2]) sh.uniforms.uKit3 = { value: maps[2] };
        sh.vertexShader = 'attribute float aKit; varying float vKit;\n' +
          sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvKit = aKit;');
        sh.fragmentShader = (maps[2] ? 'uniform sampler2D uKit3; ' : '') + 'uniform sampler2D uKit2; varying float vKit;\n' +
          sh.fragmentShader.replace('#include <map_fragment>', `
            vec4 texel = vKit < .5 ? texture2D(map,vUv) : ${maps[2] ? 'vKit > 1.5 ? texture2D(uKit3,vUv) :' : ''} texture2D(uKit2,vUv);
            diffuseColor *= mapTexelToLinear(texel);`);
      };
    }
    patchCleanFinish(material, { tallFade: true, motion: true,
      key: 'painted-' + maps.map(Boolean).join('-') });
    return { nodes, material };
  }

  function paintedKey(p) {
    if (p.key === 'car_compact_campus') {
      const color = CAR_COLORS[p.variant % CAR_COLORS.length];
      return color === 'mat_teal' ? p.key : p.key + color.slice(3);
    }
    if (p.key === 'vending_machine' && p.variant % 2 === 1) return 'vending_machine_russet';
    if (p.key === 'visitor_chair') return 'chair';
    return p.key === 'cabinet' || p.key === 'coat_rack' ? PROP_ALIAS[p.key] : p.key;
  }

  async function ensureQuality(q) {
    if (qualityGroups[q]) return qualityGroups[q];
    const high = q === 'high';
    const loader = officeLoader(new T.GLTFLoader());
    if (high) { await loadMeshopt(); loader.setMeshoptDecoder(MeshoptDecoder); }

    const texLoader = officeLoader(new T.TextureLoader());
    const paint = loadPaint(loader, q);
    const [kit, desk, richTex, skyTex, painted] = await Promise.all([
      loader.loadAsync('models/campus-' + q + '.glb'),
      high ? loader.loadAsync('models/desk-459.glb') :
        paint.then(({ nodes }) => nodes.get('desk459') || loader.loadAsync('models/desk-459-light.glb')),
      texLoader.loadAsync('textures/rich-signs-' + q + '.png'),
      texLoader.loadAsync('textures/exec-skyline-' + q + '.jpg'),
      paint,
    ]);
    if(!high)fitTexture(richTex,1024);
    richTex.encoding = T.sRGBEncoding;
    richTex.anisotropy = 4;
    richSignsMat[q] = new T.MeshBasicMaterial({
      map: richTex,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    skyTex.encoding = T.sRGBEncoding;
    skyTex.anisotropy = 4;
    execSkylineMat[q] = new T.MeshBasicMaterial({ map: skyTex });

    // Optional Workshop hero props pack (built in Part B)
    let workshopProps = {};
    try {
      const ws = await loader.loadAsync('models/real-campus-' + q + '.glb');
      workshopProps = collect(ws.scene);
    } catch (_) {
      // Part A runs cleanly with procedural fallback until Part B exports real-campus-*.glb
    }

    const props = { ...catalog, ...collectCampusKit(kit.scene), ...workshopProps };
    // Rigged breakables. A missing file keeps the old merged, squashing prop.
    const rigSrc = {};
    if (useRigs && window.BREAKABLES) {
      await Promise.all(Object.keys(BREAKABLES.props).map(async id => {
        try {
          const g = await loader.loadAsync('models/breakables/' + q + '/' + id + '.glb');
          applyArtieLook(g.scene);
          rigSrc[id] = g;
        } catch (_) { /* no rig for this one yet */ }
      }));
    }
    // Glowing props. A missing file keeps the static kit heater.
    if (useGlow) {
      try {
        const frames = await (await officeFetch('models/glow/pulse.json')).json();
        Object.assign(glowFrames, frames);
        await Promise.all(Object.keys(frames).map(async key => {
          const g = await loadGlow(loader, 'models/glow/' + key + '-' + q + '.glb');
          const swap = new Map();
          const meshes = [];
          g.scene.traverse(o => { if (o.isMesh) meshes.push(o); });
          for (const o of meshes) {
            if (!swap.has(o.material)) {
              const m = o.material, t = patchCleanFinish(toonOf(m), { key: 'glow-' + key });
              if (t.map) t.map.encoding = T.sRGBEncoding;
              if (m.name === 'pulse') {
                t.emissive = new T.Color(0, 0, 0);
                glowMats.push({ key, mat: t, phase: key === 'heater' ? 0 : 37 });
              }
              swap.set(m, t);
            }
            o.material = swap.get(o.material);
            o.castShadow = o.receiveShadow = true;
            const ink = new T.Mesh(o.geometry, glowInk);
            o.add(ink);
          }
          glowSrc[key] = g.scene;
        }));
      } catch (_) { /* glow stays off; the static kit heater is used */ }
    }
    if (high) desk.scene.traverse(o => {
      if (!o.isMesh) return;
      if (painted.material) alignDeskLamp(o);
      if (o.material.map) o.material.map.encoding = T.sRGBEncoding;
      o.material = patchCleanFinish(toonOf(o.material), { key: 'high-desk-28k' });
      o.castShadow = o.receiveShadow = true;
    });

    const root = new T.Group();
    root.userData.looseKit=officeLooseKit(T,painted.nodes);
    if(root.userData.looseKit){
      const prop=high?desk.scene.clone(true):painted.nodes.get('desk459')?.clone();
      if(prop&&!high)prop.material=patchCleanFinish(toonOf(prop.material),{key:'meeting-desk'});
      root.userData.looseKit.desk=prop;
    }
    const transform = (x, y, z, ry, sx = 1, sy = sx, sz = sx) =>
      new T.Matrix4().makeRotationY(ry).scale(new T.Vector3(sx, sy, sz)).setPosition(x, y, z);

    // Painted floors live in their own campus-wide batch, outside the
    // quality group, so the title intro can lower the furniture without
    // dropping the floor out from under the cast.
    const floorMerge = surfaces ? makeMerger(painted.material) : null;
    for (const c of plan.chunks) {
      const merge = makeMerger(painted.material);
      const paintedDesk = !high && painted.nodes.has('desk459');
      const chunk = new T.Group();
      chunk.name = c.id;

      // 1. Floor triangles ride in the opaque room batch.
      if (surfaces) {
        for (const f of floorPieces(c)) {
          const g = new T.PlaneGeometry(f.x1-f.x0,f.z1-f.z0);
          g.rotateX(-Math.PI/2);
          floorMerge.addGeo(g,'mat_paper',transform((f.x0+f.x1)/2,0,(f.z0+f.z1)/2,0),
            {tile:tileOf(c),outline:false});
          g.dispose();
        }
      } else for (const f of c.floors) {
        merge.addBox(f.w + 0.36, 0.36, f.d + 0.36, f.cx, -0.44, f.cz, 'mat_slate', { outline: false });
      }

      // 2. Real merged walls + glass walls
      // Use the regular wall materials, with individual pivots for panes
      // and shelving. Both graphics tiers read the same collision state.
      function independent(p,build){
        const own=makeMerger(painted.material);
        build(own);
        const part=own.finalize().group;
        part.position.set(p.x,0,p.z);
        if(p.fragile==='shelf')part.rotation.y=Math.PI;
        else{
          // A little impact star runs across the actual plane. Keep its
          // position in the local frame so quality swaps restore the crack.
          const longX=p.w>p.d,points=[];
          function point(u,v){points.push(longX?u:0,1.12+v,longX?0:u);}
          for(let i=0;i<8;i++){
            const a=i*.785,r=.32+.26*Math.cos(i*5)**2;
            point(0,0);point(.16*Math.cos(a),.16*Math.sin(a));
            point(.16*Math.cos(a),.16*Math.sin(a));point(r*Math.cos(a+.21),r*Math.sin(a+.21));
          }
          const g=new T.BufferGeometry();
          g.setAttribute('position',new T.Float32BufferAttribute(points,3));
          const cracks=part.userData.cracks=new T.LineSegments(g,new T.LineBasicMaterial({color:0xffffff}));
          cracks.visible=p.hp<5;part.add(cracks);
        }
        part.visible=!p.open;
        chunk.add(part);p.parts.push(part);
      }
      c.walls.forEach((w,i)=>{
        if(w.pane)independent(w.pane,m=>addWallToMerger(m,{...w,x:0,z:0},tileOf(c),i));
        else addWallToMerger(merge,w,tileOf(c),i);
      });
      for(const p of c.archives||[])independent(p,m=>{
        const box=(w,h,d,x,y,z,mat)=>m.addBox(w,h,d,x,y,z,mat,{outline:false});
        box(1.52,1.63,.06,0,.08,.212,'mat_navy');
        for(const x of [-.74,.74])box(.08,1.74,.5,x,0,0,'mat_teal');
        const covers=['mat_sage','mat_russet','mat_teal','mat_slate_light','mat_cream'];
        for(let i=0;i<4;i++){
          const y=.08+.53*i;
          box(1.56,.064,.53,0,y,0,i===3?'mat_oak':'mat_slate');
          if(i===3)break;
          for(let j=0;j<8;j++){
            if(j===6&&i===1)continue;
            const x=-.6+j*.17,h=.31+.037*((j+i*2)%4),z=-.025*(j%3);
            box(.152,h,.35,x,y+.064,z,covers[(j*3+i)%5]);
            box(.104,.083,.012,x,y+.15,z-.18,'mat_paper');
            box(.048,.02,.014,x,y+.167,z-.188,'mat_navy');
          }
        }
        // A file someone left on top.
        box(.53,.068,.33,.29,1.735,0,'mat_paper');
        box(.55,.026,.34,.32,1.804,0,'mat_russet');
      });
      if (decor) for (const [key,x,z,yaw=0,y=0,scale=1] of dressing[c.id] || []) {
        if (glowSrc[key]) {
          const prop = glowSrc[key].clone(true);
          prop.position.set(x,y,z);prop.rotation.y=yaw;prop.scale.setScalar(scale);
          chunk.add(prop);
          continue;
        }
        const node = painted.nodes.get('decor_' + key);
        if (node?.userData.atlas === 2) {
          merge.addObject(node, transform(x,y,z,yaw,scale), {painted:true,tall:true});
        }
      }

      // 3. Server Room overhead cable trays. Off by default (Dec 14, Rami):
      // with no ceiling they read as floating beams that slice the room at the
      // game camera. ?trays=1 brings them back for comparison.
      for (const t of urlParams.get('trays') === '1' ? c.trays || [] : []) {
        merge.addBox(t.w, 0.08, t.d, t.x, t.y, t.z, 'mat_slate_light', { tall: true });
        merge.addBox(t.w - 0.12, 0.05, t.d * 0.45, t.x, t.y + 0.06, t.z, 'mat_teal', { tall: true, outline: false });
      }

      // 4. Painted district kit, Workshop, original GLBs, procedural.
      for (const p of c.props) {
        const sx = p.sx ?? p.scale ?? 1, sy = p.sy ?? p.scale ?? 1, sz = p.sz ?? p.scale ?? 1;
        const m = transform(p.x, p.y, p.z, p.ry, sx, sy, sz);
        // Smashables have independent transforms for recoil, collapse and repair.
        const rigGltf=p.smash&&rigSrc[p.smash.id];
        if(rigGltf){
          const rig=makeRig(rigGltf),wrap=new T.Group();
          wrap.position.set(p.x,p.y,p.z);wrap.rotation.y=p.ry;wrap.scale.set(sx,sy,sz);
          wrap.add(rig.root);
          wrap.userData.bounds=new T.Box3().setFromCenterAndSize(new T.Vector3(p.x,p.y+1,p.z),new T.Vector3(3,4,3));
          (chunk.userData.props ||= []).push(wrap);
          if(p.smash.podCopier){
            wrap.userData.copierOff=()=>p.smash.disabled;
            if(p.smash.open)rig.hold('broken');
          }
          chunk.add(wrap);p.smash.views.push(wrap);(p.smash.rigs ||= []).push(rig);
          continue;
        }
        const reception=p.key==='reception_counter'&&p.x===4.9&&p.z===-6.22;
        const batch=p.smash||p.rack||reception?makeMerger(painted.material):merge;
        const finishProp=batch.begin(p.obstacle);
        let tile = painted.nodes.get(paintedKey(p));
        // Clear the telephone, pens, writing mat and loose accessories under the presentation case.
        if(tile && p.key==='executive_desk' && urlParams.get('bosses')!=='0'){
          // Generated from connected components of these two kit meshes by trim.py.
          const cuts={
            1584:[[168,432],[540,576],[684,720],[864,900],[1368,1440],[1548,1584]],
            15504:[[0,36],[492,756],[2700,3804],[3912,4236],[4512,4788],[10896,11496],[13956,14280],[14556,15192],[15468,15504]]
          }[tile.geometry.index.count];
          if(cuts){
            tile=tile.clone();const g=tile.geometry=tile.geometry.clone();
            g.setIndex(Array.from(g.index.array).filter((_,i)=>!cuts.some(([a,b])=>i>=a&&i<b)));
          }
        }
        if (tile) {
          if (p.key === 'visitor_chair') {
            // Fit the kit 1 swivel chair into the original 0.58 x 0.88 x 0.54 visitor seat.
            m.multiply(transform(0, -0.0075, 0.0064, 0, 1.082, 0.843, 1.067));
          }
          batch.addObject(tile, m, { painted: true, walkthrough: p.flat, tall: p.tall,
            rack: p.key === 'server_rack', offline: p.key === 'offline_lamp' });
        } else {
        const directGlb = props[p.key];
        const aliasGlb = !directGlb && PROP_ALIAS[p.key] ? props[PROP_ALIAS[p.key]] : null;
        if (directGlb) {
          let remap = null;
          if (p.key === 'car_compact_campus') remap = { mat_teal: CAR_COLORS[p.variant % CAR_COLORS.length] };
          else if (p.key === 'vending_machine' && (p.variant % 2 === 1)) remap = { mat_teal: 'mat_russet' };
          batch.addObject(directGlb, m, { walkthrough: p.flat, tall: !!p.tall, ledBlink: p.key === 'server_rack', remap });
        } else if (aliasGlb) {
          batch.addObject(aliasGlb, m, { walkthrough: p.flat, tall: !!p.tall });
        } else {
          addProceduralProp(batch, p, m);
        }
        }
        // Tiny scenes in the prop's local frame, on the same merge range
        // as the host. Never give a cable or a dropped page a collision body.
        function detail(key,u,v,yaw,scale){
          const model=painted.nodes.get(key);
          if(!model)return;
          const at=m.clone().multiply(transform(u,.012,v,yaw,scale));
          batch.addObject(model,at,{painted:true,walkthrough:true});
        }
        if(p.key==='server_rack' && Math.round((p.x+.4)/2.4)%3===2){
          detail('walk_cables',-.13,.57,.06,1.23);
          detail('tower_pc',-.56,.17,-.32,1.15);
        }
        if(p.key==='table_round'){
          // A missed birthday in the break room, unclaimed belongings in reception.
          if(c.id==='breakroom'){
            detail('cake_slice',.56,.25,-.68,1.12);
            detail('paper_drift',.67,.58,.38,1);
          }else if(c.id==='lobby')detail('lost_found',-.55,.14,.36,.91);
        }
        if(p.key==='water_cooler'&&c.id==='conference'){
          detail('paper_drift',-.29,.55,.23,1.36);
          detail('top_family',.36,.39,-.35,1.16);
        }
        if(p.key==='printer'&&c.id==='bullpen'){
          detail('top_paperwork',-.39,.59,.28,1.05);
          detail('paper_drift',-.04,.87,-.44,1.4);
        }
        if(p.key==='exec_credenza'&&c.id==='executive'){
          detail('decor_clubs',-.6,.5,.45,1.03);
          detail('top_paperwork',-.21,.53,-.21,1);
        }
        finishProp();
        if(reception){
          const old=batch.finalize().group;
          (scene.userData.reception ||= []).push(old);
          chunk.add(old);
        }else if(p.rack){
          const part=batch.finalize().group;
          part.scale.y=p.rack.open?.075:1;
          chunk.add(part);p.rack.viewsRack.push(part);
        }else if(p.smash){
          const part=batch.finalize().group;
          part.scale.y=p.smash.open?.08:p.smash.hp<=BREAKABLES.props[p.smash.id].hp/2?.72:1;
          part.userData.bounds=new T.Box3().setFromObject(part);
          (chunk.userData.props ||= []).push(part);
          if(p.smash.podCopier)part.userData.copierOff=()=>p.smash.disabled;
          chunk.add(part);p.smash.views.push(part);
        }
      }

      // 5. Bullpen desk bridges & 1.2x desks (Phone merged light desk, High full 28k desk)
      for (const [bx, bz] of c.bridges) {
        const endBridge=merge.begin(...c.desks.filter(d=>Math.abs(d.z-bz)<.01&&Math.abs(d.x-bx)<1.21).map(d=>d.obstacle));
        merge.addBox(0.24, 0.888, 0.84, bx, 0, bz - 0.23, 'mat_slate_light');
        merge.addBox(0.25, 0.048, 0.86, bx, 0.888, bz - 0.23, 'mat_oak');
        endBridge();
      }
      for (const d of c.desks) {
        const finishDesk=merge.begin(d.obstacle);
        const style = d.style.split('_')[0];
        if (high) {
          const copy = desk.scene.clone(true);
          copy.scale.set(1.2, 1.488, 1.06);
          copy.position.set(d.x, 0, d.z + 0.016);
          if(d.obstacle){
            const show=()=>{copy.visible=!d.obstacle.open&&!d.obstacle.fixture.buckled;};
            d.obstacle.fixture.draw.push(show);show();
          }
          chunk.add(copy);
        } else {
          const m = transform(d.x, 0, d.z - 0.245 * 1.06, 0, 1.2, 1.2, 1.06);
          merge.addObject(paintedDesk ? desk : desk.scene, m, { painted: paintedDesk, style, edgeAngle: 35 });
        }
        const story = painted.nodes.get('top_' + style);
        if (story) {
          merge.addObject(story, transform(d.x - 0.77, high ? 0.872 : 0.924, d.z - (high ? 0.025 : 0.19), 0.12), { painted: true });
        } else {
          const dy = high ? 0.87 : 0.92;
          if (d.style === 'paperwork' || d.hero) {
            merge.addObject(props.prop_paper_pile, transform(d.x - 0.79, dy, d.z - 0.31, 0.12, 0.82));
          }
          if (d.style === 'lunch' && props.pizza) {
            merge.addObject(props.pizza, transform(d.x + 0.66, dy + 0.01, d.z - 0.15, -0.09, 0.75));
          }
          if ((d.style === 'tidy' || d.style === 'family_0') && props.prop_wilted_plant) {
            merge.addObject(props.prop_wilted_plant, transform(d.x - 0.72, dy, d.z - 0.22, 0.4, 0.85));
          }
        }
        const cable = painted.nodes.get('walk_cables');
        if (cable || props.walk_cables) {
          merge.addObject(cable || props.walk_cables, transform(d.x, 0, d.z + 0.06, ((d.x * 7 + d.z * 3) % 2) * 0.18, 1.15), { walkthrough: true, painted: !!cable });
        }
        finishDesk();
      }

      if(c.id==='executive')city[q]=dressExecutive({chunk,merge,sky:execSkylineMat[q],high});
      const merged = merge.finalize().group;
      chunk.add(merged);
      chunk.userData.paintBatch = merged.getObjectByName('painted-office');
      const chunkDecals = buildChunkDecals(c, high, paintedDesk);
      if (chunkDecals.std.tris > 0) chunk.add(chunkDecals.std.mesh);
      if (chunkDecals.rich.tris > 0) chunk.add(chunkDecals.rich.mesh);
      chunk.userData.box = new T.Box3().setFromObject(chunk);
      root.add(chunk);
    }

    root.visible = false;
    scene.add(root);
    if (floorMerge) {
      const floors = floorMerge.finalize().group;
      floors.name = 'floors-' + q;
      floors.visible = false;
      scene.add(floors);
      root.userData.floors = floors;
    }
    qualityGroups[q] = root;
    return root;
  }

  const frustum = new T.Frustum(), vp = new T.Matrix4(), padded = new T.Box3();
  const gateBox = new T.Box3();
  const inView = box => frustum.intersectsBox(box);
  function follow(x, z) {
    focusX = x; focusZ = z;
    uHeroPos.value.set(x, 0.90, z);
    const sx = Math.round(x * 64) / 64, sz = Math.round(z * 64) / 64;
    sun.position.set(sx - 12, 26, sz - 16);
    sun.target.position.set(sx, 0, sz);
    camera.updateMatrixWorld();
    frustum.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    const qg = qualityGroups[quality];
    if (qg?.userData.floors) qg.userData.floors.visible = qg.visible;
    if (qg) {
      for (const chunk of qg.children) {
        chunk.visible = frustum.intersectsBox(padded.copy(chunk.userData.box).expandByScalar(1.1));
        if(chunk.visible && chunk.userData.props){
          for(const part of chunk.userData.props)part.visible=!part.userData.copierOff?.()&&inView(part.userData.bounds);
        }
        const batch = chunk.userData.paintBatch;
        if (chunk.visible && batch) batch.visible = batch.userData.bounds.some(inView);
      }
    }
    for (const d of doorGlows) {
      gateBox.min.set(d.g.x - 3.4, 0, d.g.z - 3.4);
      gateBox.max.set(d.g.x + 3.4, .1, d.g.z + 3.4);
      d.mesh.visible = d.g.open && frustum.intersectsBox(gateBox);
    }
    for (const g of gates) {
      const vis = gateVisuals.get(g.id);
      if (!vis) continue;
      gateBox.min.set(g.x - 1.5, 0, g.z - 2.0);
      gateBox.max.set(g.x + 1.5, 3.4, g.z + 2.0);
      vis.group.visible = frustum.intersectsBox(gateBox);
    }
  }

  function updateSkyParallax(x,z,calm){city[quality]?.(x,z,calm);}

  function toonOf(m, extra = {}) {
    return new T.MeshToonMaterial(Object.assign({
      color: m.color ? m.color.clone() : new T.Color(1, 1, 1),
      map: m.map || null,
      gradientMap: toonSteps,
      vertexColors: !!m.vertexColors,
      side: m.side,
      transparent: !!m.transparent,
      opacity: m.opacity ?? 1,
    }, extra));
  }

  buildBaseScene();

  async function load() {
    const textures = officeLoader(new T.TextureLoader());
    const [props, decals] = await Promise.all([
      officeLoader(new T.GLTFLoader()).loadAsync('models/office-props.glb'),
      textures.loadAsync('textures/decal-atlas.png?v=2'),
      document.fonts.load('24px Silkscreen'),
    ]);
    if (mood) bakeLight();
    await refreshFloor(quality);
    catalog = collect(props.scene, [
      'landmark_copier_paper', 'landmark_copier', 'landmark_mailsorter', 'landmark_cooler',
      'prop_plant', 'prop_dead_plant', 'prop_wilted_plant', 'prop_paper_pile',
      'prop_break_counter', 'prop_boxes_tall', 'prop_boxes', 'prop_coat_rack',
      'prop_empty_desk', 'walk_cables',
    ]);
    if(quality==='phone')fitTexture(decals,1024);
    setupDecalMaterial(decals);
    buildGateDoors();
    (await ensureQuality(quality)).visible = true;
  }

  function tick(dt) {
    uLoopTime.value += dt;
    tickGlow(dt);
    for (const r of activeRigs) r.update(dt);
    tickDoorGlows(dt);
    if (lamps && lampsEnabled) lamps.update(dt, focusX, focusZ);
    // Animate any opening gate door over 320 ms (release collision after final frame)
    for (let i = 0; i < gates.length; i++) {
      const g = gates[i];
      if (g.breach) syncBreach(g, dt);
      if (!g._opening) continue;
      if (g.breach) { g._opening = false; if (g.hp <= 0) { g._anim = 1; g.open = true; } syncBreach(g, 0); continue; }
      g._anim = Math.min(1, g._anim + dt / 0.32);
      const vis = gateVisuals.get(g.id);
      if (vis) {
        const ease = 1 - Math.pow(1 - g._anim, 3);
        const shift = vis.leafD * 0.88 * ease;
        vis.northLeaf.position.z = -(vis.leafD * 0.5 + shift);
        vis.southLeaf.position.z =  (vis.leafD * 0.5 + shift);
        if (g._anim >= 1) vis.statusMat.color.setHex(P.sage);
      }
      if (g._anim >= 1) {
        g._opening = false;
        g.open = true;
      }
    }
  }

  function setLampsEnabled(on) {
    if (!lamps || lampsOff) return;
    const want = !!on;
    if (lampsEnabled === want) return;
    lampsEnabled = want;
    lamps.setPool(want ? (quality === 'high' ? 8 : 3) : 0);
    if (want) lamps.update(0.35, focusX, focusZ);
  }

  async function setQuality(q) {
    const next = await ensureQuality(q);
    qualityGroups[quality].visible = false;
    if (qualityGroups[quality].userData.floors) qualityGroups[quality].userData.floors.visible = false;
    next.visible = true;
    if (next.userData.floors) next.userData.floors.visible = true;
    quality = q;
    sun.shadow.map?.dispose();sun.shadow.map=null;
    sun.shadow.mapSize.setScalar(q==='phone'?1024:2048);
    if (lamps && lampsEnabled) {
      lamps.setPool(lampsOff ? 0 : (q === 'high' ? 8 : 3));
      lamps.update(0.35, focusX, focusZ);
    }
    await refreshFloor(q);
  }

  return {
    get looseKit(){return qualityGroups[quality]?.userData.looseKit;},
    get officeLights(){return [sun,hemi,ambient];},
    plan, gates, openGate, damageBreach, follow, scene, camera, renderer, tick, load, setQuality,
    clearView, heroFocus:uHeroPos, free, move, bounds, updateSkyParallax, toonSteps, patchCleanFinish, yaw, col, P,
    lamps, setLampsEnabled,fitTexture,get phone(){return quality==='phone';},
  };
};

// Keep the airborne props on the same atlas as the district kit. Bounds are
// the parts authored in Workshop/office_stories.py, in local metres, both tiers.
// Copy only complete faces, preserving baked grain, print, normals and UVs.
function officeLooseKit(T,nodes){
  const chair=nodes.get('chair'),counter=nodes.get('kitchen_counter'),stack=nodes.get('top_paperwork');
  if(!chair||!counter||!stack)return null;
  function piece(mesh,inside,x,y,z){
    const src=mesh.geometry,{position:p}=src.attributes;
    const keep=i=>inside(p.getX(i),p.getY(i),p.getZ(i));
    const idx=src.index,verts=[];
    for(let j=0;j<(idx?idx.count:p.count);j+=3){
      const a=idx?idx.getX(j):j,b=idx?idx.getX(j+1):j+1,c=idx?idx.getX(j+2):j+2;
      if(keep(a)&&keep(b)&&keep(c))verts.push(a,b,c);
    }
    if(!verts.length)return null;
    const g=new T.BufferGeometry();
    for(const name of ['position','normal','uv']){
      const a=src.attributes[name],n=a.itemSize,out=new a.array.constructor(verts.length*n);
      for(let i=0;i<verts.length;i++)for(let k=0;k<n;k++)out[i*n+k]=a.array[verts[i]*n+k];
      g.setAttribute(name,new T.BufferAttribute(out,n,a.normalized));
    }
    g.translate(-x,-y,-z);
    return g;
  }
  const cup=(x,z)=>piece(counter,(a,b,c)=>a>x-.061&&a<x+.092&&b>.949&&b<1.084&&Math.abs(c-z)<.061,x,1.016,z);
  const parts={
    chair:piece(chair,()=>true,0,.525,0),
    teal:cup(.825,.04),cream:cup(.44,.224),
    form:piece(stack,(x,y,z)=>y>.321&&Math.abs(x)<.122&&Math.abs(z)<.151,0,.332,0)
  };
  if(Object.values(parts).some(g=>!g))return null;
  // Dynamic props borrow the same atlas as the desks. Keep the optional
  // pieces separate from the wreckage pool and its required meshes.
  const props={...parts};
  for(const id of ['files','top_paperwork','top_lunch','cake_slice','lost_found','tower_pc','paper_drift',
    'roadmap_whiteboard','walk_cables','top_tidy']){
    const node=nodes.get(id);
    if(node&&node.material.map===chair.material.map)props[id]=node.geometry;
  }
  const maps={};
  for(const id of ['server_rack','award_trophy']){
    const node=nodes.get(id);
    if(node){props[id]=node.geometry;maps[id]=node.material.map;}
  }
  return {parts,props,maps,map:chair.material.map};
}

// Loose meeting furniture carries its own momentum. It can slide past Artie,
// but cannot open a shortcut, seal a doorway or change an attack's hit test.
function createOfficeWreckage({room,hero,effects,prefs,getQuality,loader}){
  const T=THREE,S=Math.SQRT1_2,tau=Math.PI*2,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  const group=new T.Group(),models={};
  group.name='Office aftermath';group.visible=false;room.scene.add(group);
  const trace=officeImpactDust(T,group,room.P,getQuality);
  const dummy=new T.Object3D(),scratch=new T.Vector3();
  let kit=null,items=[],seats=[],clock=0,when=-1,number=0,active=false;
  const floorShade=officeContactShadows(T,group);
  function prepare(){
    if(kit===room.looseKit)return;
    kit=room.looseKit;
    if(!kit)return;
    for(const [id,geo] of Object.entries(kit.parts)){
      let m=models[id];
      if(!m){
        const mat=new T.MeshToonMaterial({map:kit.map,gradientMap:room.toonSteps,side:T.DoubleSide});
        room.patchCleanFinish(mat,{key:'loose-office'});
        m=models[id]=new T.InstancedMesh(geo,mat,id==='form'?64:10);
        m.name='Loose '+id;m.instanceMatrix.setUsage(T.DynamicDrawUsage);
        m.frustumCulled=false;m.receiveShadow=true;m.count=0;m.visible=false;group.add(m);
      }
      m.castShadow=id!=='form'&&getQuality()==='high';
      m.geometry=geo;m.material.map=kit.map;
    }
  }
  prepare();
  const parts=createMeetingFragments({room,group,loader,effects,prefs,getQuality,trace,clearRay});
  const hash=i=>{const v=Math.sin(i*123.47+number*2.63)*6731.43;return v-Math.floor(v);};
  function clear(){
    items.length=seats.length=0;clock=0;when=-1;active=false;group.visible=false;trace.clear();parts.clear();
    for(const m of [floorShade,...Object.values(models)]){m.count=0;m.visible=false;}
  }
  function add(id,x,y,z,yaw,size){
    const i=items.length;
    const obj={id,x,y,z,yaw,size,i,seed:hash(i+33),vx:0,vy:0,vz:0,roll:0,pitch:0,spin:0,
      grounded:false,bounces:0,delay:0,tilt:0,cup:id==='teal'||id==='cream'};
    items.push(obj);return obj;
  }
  // Reject paths across walls and closed doors, including the narrow shortcuts.
  function clearRay(x,z,ex,ez,r,ignore){
    const n=Math.max(1,Math.ceil(Math.hypot(ex-x,ez-z)/.16));
    for(let j=1;j<=n;j++){
      const a=x+(ex-x)*j/n,b=z+(ez-z)*j/n;
      if(ignore&&Math.abs(a-ignore.x)<ignore.w/2+.04&&Math.abs(b-ignore.z)<ignore.d/2+.04)break;
      if(!room.free(a,b,r))return false;
    }
    return true;
  }
  function station(b,gather=false){
    if(!kit||prefs.motion)return;
    const count=getQuality()==='high'?4:3;
    const narrow=room.camera.right<3;
    // A chair on each side of the meeting. Find clear floor and roll into
    // position with a stack of forms and a mug perched on the cushion.
    const waiting=gather?seats.splice(0):[];
    for(let j=0;j<48&&seats.length<count;j++){
      const wings=narrow?[-1.05,4.19,1.1,2.04]:[-.42,3.56,.49,2.65];
      const angle=wings[j%4]+.49*Math.floor(j/4)+.24*(hash(j)-.5);
      const d=1.26+.48*hash(j+11),dx=S*(Math.cos(angle)-Math.sin(angle)),dz=S*(Math.sin(angle)+Math.cos(angle));
      const x=b.x+d*dx,z=b.z+d*dz;
      if(parts.atDesk(x,z)||!room.free(x,z,.38)||!clearRay(b.x,b.z,x,z,.085)||
         Math.hypot(hero.x-x,hero.z-z)<1.04||seats.some(s=>Math.hypot(s.homeX-x,s.homeZ-z)<1.06))continue;
      const yaw=Math.atan2(-dx,-dz)+hash(j+12)*.75-.38;
      if(waiting.length){
        // Pull each chair towards a different side of the windup. Never
        // teleport visible chairs when a boss moves across the room.
        const distance=s=>Math.hypot(s.x-x,s.z-z);
        waiting.sort((p,q)=>distance(p)-distance(q));
        const i=waiting.findIndex(s=>distance(s)<5.8&&clearRay(s.x,s.z,x,z,.29));
        if(i<0)continue;
        const [s]=waiting.splice(i,1);
        s.ox=s.x-x;s.oz=s.z-z;s.start=clock;s.angle=yaw;
        s.turn=Math.atan2(Math.sin(s.yaw-yaw),Math.cos(s.yaw-yaw));
        s.homeX=x;s.homeZ=z;seats.push(s);continue;
      }
      let lead=2.9;
      while(lead>.1&&!clearRay(x,z,x+lead*dx,z+lead*dz,.32))lead-=.3;
      const seat=add('chair',x,.525,z,yaw,1);
      seat.homeX=x;seat.homeZ=z;seat.ox=lead*dx;seat.oz=lead*dz;seat.start=clock;
      seat.stowed=[];seat.angle=yaw;seat.turn=1.35;seats.push(seat);
      const sheets=getQuality()==='high'?7:5;
      for(let n=0;n<sheets;n++){
        const leaf=add('form',x,0,z,yaw+.38*(hash(n+31)-.5),1.19);
        leaf.offset=-.096+.06*hash(n);leaf.stack=n;seat.stowed.push(leaf);
      }
      const cup=add(seats.length%2?'cream':'teal',x,0,z,yaw-1.2,1.85);
      cup.offset=.126;seat.stowed.push(cup);
    }
    seats.push(...waiting);
  }
  function rollIn(seat,dt){
    const u=clamp((clock-seat.start)/.84,0,1),remain=1-u*u*(3-2*u);
    seat.x=seat.homeX+seat.ox*remain;seat.z=seat.homeZ+seat.oz*remain;
    seat.yaw=seat.angle+remain*seat.turn;
    // Wheels yield to the player and do not change the navigation grid.
    const dx=seat.x-hero.x,dz=seat.z-hero.z,d=Math.hypot(dx,dz);
    if(d<.78&&d>.001){
      const f=Math.min(.78-d,dt*3)/d;
      if(room.free(seat.x+dx*f,seat.z+dz*f,.32)){
        seat.homeX+=dx*f;seat.homeZ+=dz*f;seat.x+=dx*f;seat.z+=dz*f;
      }
    }
    for(const p of seat.stowed){
      p.x=seat.x+Math.cos(seat.yaw)*p.offset;
      p.z=seat.z-Math.sin(seat.yaw)*p.offset;
      p.y=p.cup?.673:.546+.009*p.stack;
    }
  }
  function arrive(b){
    clear();prepare();number++;parts.warm();
    if(!kit||prefs.motion)return;
    station({x:b.x*.54+hero.x*.46,z:b.z*.54+hero.z*.46});
    active=true;
  }
  function prime(b){
    prepare();
    if(!kit||prefs.motion)return;
    // Bosses roam. Only replace a distant set after it has left the shot.
    if(seats.length&&seats.every(s=>{
      scratch.set(s.x,.55,s.z).project(room.camera);
      return Math.abs(scratch.x)>1.18||Math.abs(scratch.y)>1.23;
    })){items.length=seats.length=0;}
    parts.stage(b,number,clock,hero);
    station(b,true);active=true;
  }
  function launch(o,b,style){
    const dx=o.x-b.x,dz=o.z-b.z,d=Math.hypot(dx,dz);
    const r=o.seed,q=hash(o.i+17),chair=o.id==='chair',paper=o.id==='form';
    const a=Math.atan2(dz,dx)+(q-.5)*(paper?2.5:o.cup?1.55:.54)+(style===2?.36:0);
    const speed=(chair?1.55+r*1.62:paper?1.66+3.45*q:1.95+3.19*r)*clamp(1.39-d*.18,.52,1.08);
    o.vx=Math.cos(a)*speed;o.vz=Math.sin(a)*speed;
    // On portrait screens favour the long axis of the floor.
    const sideways=(o.vx+o.vz)*.5*clamp(1-room.camera.right/4.5,0,.68);
    o.vx-=sideways;o.vz-=sideways;
    o.vy=chair?4.9+1.62*q:paper?3.05+r*3.1:6.25+1.7*q;
    if(style===0)o.vy*=.88;
    if(style===2)o.vy*=1.1;
    o.spin=(r<.5?-1:1)*(chair?5+r*5:paper?4+q*7:9+q*6);
    o.tilt=(q<.5?1:-1)*(chair?5.7+q*3:paper?3+q*6:10+r*11);
    o.delay=.055*d+(paper?.175*r:0);
  }
  function blast(b,style){
    const still=prefs.motion;
    // Only existing breakables, never gates, task props or fixed desks.
    const near=(room.breakables||[]).filter(s=>!s.open&&Math.hypot(s.x-b.x,s.z-b.z)<=4.8)
      .sort((p,q)=>Math.hypot(p.x-b.x,p.z-b.z)-Math.hypot(q.x-b.x,q.z-b.z));
    let n=0;
    for(const s of near){
      if(n===3)break;
      if(!clearRay(b.x,b.z,s.x,s.z,.014,s))continue;
      room.smash(s,s.hp,true);n++;
      if(!still)trace.burst(s.x,.6,s.z,0,0,clock,2);
    }
    trace.mark(b.x,b.z,clock,style);
    active=true;when=clock;
    if(still||!kit){items.length=seats.length=0;return;}
    parts.hit(clock,style);
    // Files from desks and printer trays join the loose sheets.
    const sources=[];
    function tray(p){
      const dist=Math.hypot(p.x-b.x,p.z-b.z);
      if(dist>4.6)return;
      const foot=room.plan.solids.find(s=>Math.abs(s.x-p.x)+Math.abs(s.z-p.z)<.02);
      if(clearRay(b.x,b.z,p.x,p.z,.02,foot))sources.push({p,foot,dist});
    }
    for(const chunk of room.plan.chunks){
      for(const p of chunk.desks)if(!p.obstacle?.open)tray(p);
      for(const p of chunk.props)if(['printer','reception_counter','conference_table','cabinet'].includes(p.key))tray(p);
    }
    sources.sort((p,q)=>p.dist-q.dist);
    for(const {p,foot} of sources.slice(0,3))for(let i=0;i<6;i++){
      const x=p.x+(hash(i+1)-.5)*.41,z=p.z+(hash(i+8)-.5)*.28;
      const leaf=add('form',x,1.07+i*.022,z,hash(i)*tau,1.24);
      leaf.fromDesk=foot;
    }
    for(const o of items){
      if(Math.hypot(b.x-o.x,b.z-o.z)>6||(!o.fromDesk&&!clearRay(b.x,b.z,o.x,o.z,.02)))o.delay=Infinity;
      else launch(o,b,style);
    }
    trace.burst(b.x,.15,b.z,0,0,clock,0);
    effects.combat?.wreck('air');
  }
  function settle(o,dt,t){
    const chair=o.id==='chair',paper=o.id==='form',rate=paper?1.56:chair?.86:.52;
    const wasGrounded=o.grounded;
    const drag=Math.exp(-dt*(wasGrounded?5.2:rate));
    o.vx*=drag;o.vz*=drag;
    if(paper&&!wasGrounded){
      o.vx+=dt*3.85*Math.sin(6.2*t+o.i);o.vz+=dt*3.85*Math.cos(5.7*t+o.i);
    }
    // A file can fly over its source tray. Other solids and doors deflect it.
    const radius=chair?.21:.065;
    const x=o.x+o.vx*dt,z=o.z+o.vz*dt;
    const foot=o.fromDesk;
    if(foot&&room.free(o.x,o.z,radius))o.fromDesk=null;
    const overTray=o.fromDesk&&Math.abs(x-foot.x)<foot.w/2+radius&&Math.abs(z-foot.z)<foot.d/2+radius;
    if(overTray||room.free(x,o.z,radius))o.x=x;
    else{o.vx*=-.55;o.spin*=-.71;}
    if(overTray||room.free(o.x,z,radius))o.z=z;
    else{o.vz*=-.55;o.spin*=-.71;}
    o.yaw+=o.spin*dt;
    if(wasGrounded){
      o.spin*=drag;
      o.pitch+=(o.rest-o.pitch)*Math.min(1,dt*14);
      o.roll*=Math.exp(-12*dt);
    }else{
      o.vy-=dt*(paper?8.45:16.3);
      if(paper)o.vy=Math.max(-1.93,o.vy);
      o.y+=dt*o.vy;
      o.pitch+=dt*o.tilt;o.roll=.5*Math.sin(t*7+o.i);
      if(o.cup&&t>.16&&!o.poured){
        o.poured=true;room.reactions?.spill(o.x,o.y,o.z,.42*o.vx,.42*o.vz,false);
      }
    }
    // The stem shears near the top of the arc. Porcelain holds until contact.
    if(chair&&t>.29+.08*o.seed&&parts.breakLoose(o,clock)){o.broken=true;return;}
    const surface=o.fromDesk&&!o.fromDesk.open?.98:0;
    const height=paper?surface+.023+.006*(o.i%5):o.cup?.112:.28+.234*Math.abs(Math.cos(o.pitch));
    if(o.y<=height||wasGrounded){
      o.y=height;
      if(wasGrounded)return;
      if(!o.bounces&&!paper){
        const speed=Math.max(1,Math.hypot(o.vx,o.vz)),dx=o.vx/speed,dz=o.vz/speed;
        if(o.cup&&parts.breakLoose(o,clock)){o.broken=true;return;}
        trace.burst(o.x,.07,o.z,dx,dz,clock,chair?1:2);
        effects.combat?.wreck(chair?'wheel':'ceramic',o.seed);
        if(o.cup)room.reactions?.spill(o.x,.12,o.z,dx,dz,true);
      }
      if(!paper&&o.bounces++===0){
        o.vy=Math.abs(o.vy)*(chair?.32:.39);
        o.spin*=-.44;o.tilt*=.41;o.vx*=.65;o.vz*=.65;
      }else{
        o.grounded=true;
        const target=paper?0:Math.PI*.5;
        o.rest=target+Math.round((o.pitch-target)/Math.PI)*Math.PI;
      }
    }
  }
  function tick(dt){
    if(!active)return;
    prepare();clock+=dt;
    const t=when<0?-1:clock-when;
    if(t>7.6||(prefs.motion&&items.length)){clear();return;}
    group.visible=true;
    if(kit&&when<0)for(const s of seats)rollIn(s,dt);
    floorShade.count=0;
    for(const m of Object.values(models))m.count=0;
    if(kit)for(const o of items){
      if(o.broken)continue;
      const age=t-o.delay;
      if(age>0&&age<4.3){
        // Bound collision steps even when a browser misses a frame.
        const span=Math.min(dt,age),n=Math.ceil(span*90);
        for(let j=0;j<n&&!o.broken;j++)settle(o,span/n,age);
        if(o.broken)continue;
      }
      const chair=o.id==='chair',paper=o.id==='form';
      const scale=o.size*(1-clamp((t-5.42-o.seed*1.22)/.63,0,1));
      if(scale<=0)continue;
      const m=models[o.id];
      dummy.position.set(o.x,o.y,o.z);
      dummy.rotation.set(o.pitch,o.yaw,o.roll,'YXZ');
      dummy.scale.setScalar(scale);dummy.updateMatrix();
      m.setMatrixAt(m.count++,dummy.matrix);
      if(paper||(!chair&&age<0))continue;
      const width=(chair?1.09:.29)*(1+.24*o.y)*scale;
      dummy.position.set(o.x+.086*o.y,.023,o.z-.08*o.y);
      dummy.rotation.set(-Math.PI/2,0,0);dummy.scale.set(width,width*.77,1);dummy.updateMatrix();
      floorShade.setMatrixAt(floorShade.count++,dummy.matrix);
    }
    parts.tick(dt,clock,t,floorShade);
    for(const m of [floorShade,...Object.values(models)]){
      m.visible=m.count>0;
      if(m.visible)m.instanceMatrix.needsUpdate=true;
    }
    trace.tick(clock);
  }
  return {arrive,prime,blast,tick,clear,warm:parts.warm};
}

// One buffer for the pressure front and the smaller impacts that follow it.
// Only write the origins on contact. The GPU animates each chip and puff.
function officeImpactDust(T,group,P,getQuality){
  const now={value:0},capacity=2048;
  const geo=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1,1));
  const attr=()=>new T.InstancedBufferAttribute(new Float32Array(capacity*4),4).setUsage(T.DynamicDrawUsage);
  const origin=attr(),flow=attr();
  const surface=new T.InstancedBufferAttribute(new Float32Array(capacity),1).setUsage(T.DynamicDrawUsage);
  geo.setAttribute('surface',surface);
  geo.setAttribute('origin',origin);geo.setAttribute('flow',flow);
  const grit=new T.Mesh(geo,new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    uniforms:{tint:{value:new T.Color(1,1,1)},now,paper:{value:new T.Color(P.paper)},oak:{value:new T.Color(P.oak)},sage:{value:new T.Color(P.sage)}},
    vertexShader:`
      attribute vec4 origin,flow;
      attribute float surface;
      uniform float now;
      varying vec2 v;
      varying vec3 tone;
      uniform vec3 paper,oak,sage,tint;
      varying float alpha,dust;
      void main(){
        v=uv*2.-1.;
        float seed=flow.z, k=fract(seed*67.221);
        dust=step(.77,k)*(1.-step(3.5,surface));
        float t=max(0.,now-origin.w-seed*.065);
        float radius=flow.w;
        float life=(.19+seed*.27+dust*.35)*min(1.,.55+radius*.17);
        float u=clamp(t/life,0.,1.);
        float reach=radius*(.35+.8*fract(seed*125.))+dust*.14;
        vec3 dir=vec3(flow.x,0.,flow.y);
        vec3 pos=origin.xyz+dir*reach*u*(2.-u);
        float height=(.057+.46*fract(95.*seed))*min(1.,radius);
        pos.y+=4.*height*u*(1.-u)+dust*u*.35;
        if(surface>2.5)pos.y=max(.04,pos.y+height*u*1.52-7.5*t*t);
        vec4 eye=modelViewMatrix*vec4(pos,1.);
        vec3 slope=dir*reach*(2.-2.*u)+vec3(0.,height*4.*(1.-2.*u),0.);
        vec2 along=normalize((mat3(modelViewMatrix)*slope).xy+vec2(.0001));
        vec2 side=vec2(-along.y,along.x);
        float size=mix(.014+.012*seed,(.22+.48*u)*min(1.,radius),dust);
        float lengthScale=mix(2.+6.*k,1.28,dust);
        if(surface==3.&&dust<.5){size*=1.42;lengthScale=1.4+3.*seed;}
        if(surface==4.)lengthScale=3.+6.*seed;
        if(surface==5.)lengthScale=1.3;
        eye.xy+=size*(along*v.x*lengthScale+side*v.y);
        tone=mix(mix(sage,paper,step(.21,k)),mix(oak,paper,.48),dust);
        if(surface==3.)tone=mix(oak,paper,k);
        if(surface==4.)tone=mix(vec3(.08,.59,1.),vec3(.94,1.,1.),seed);
        if(surface==5.)tone=mix(vec3(.32,.63,.59),paper,step(.28,k));
        if(surface==6.)tone=mix(vec3(.39,.44,.52),paper,step(.71,k));
        tone*=tint;
        alpha=(1.-smoothstep(.24,1.,u))*smoothstep(0.,.06,u);
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader:`
      varying vec2 v;
      varying vec3 tone;
      varying float alpha,dust;
      void main(){
        float r=dot(v,v);
        float a=mix(1.-smoothstep(.48,1.,r+v.y*v.y*(1.-v.x)),.17*pow(max(0.,1.-r),2.),dust);
        gl_FragColor=vec4(tone,alpha*a);
      }`
  }));
  grit.name='Office dust';grit.frustumCulled=false;grit.renderOrder=12;group.add(grit);
  const skid=new T.Mesh(new T.PlaneGeometry(5.8,5.8),new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    uniforms:{ink:{value:new T.Color(P.navy)},now,start:{value:0},angle:{value:0}},
    vertexShader:`varying vec2 v;
      void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`
      varying vec2 v;
      uniform vec3 ink;
      uniform float now,start,angle;
      void main(){
        float a=atan(v.y,v.x)+angle,r=length(v);
        float rib=sin(11.*a)+.55*sin(27.*a)+.36*sin(47.*a);
        float scuff=1.-smoothstep(.09,.68+.16*rib,r);
        float lines=smoothstep(.91,1.,cos(36.*a+.31*sin(9.*a)))*scuff;
        gl_FragColor=vec4(ink,(.34*scuff+.24*lines)*(1.-smoothstep(4.,7.,now-start)));
      }`
  }));
  skid.name='Carpet scuff';skid.rotation.x=-Math.PI/2;skid.renderOrder=3;group.add(skid);
  let until=0;
  function clear(){grit.visible=skid.visible=false;geo.instanceCount=0;until=0;}
  clear();
  function burst(x,y,z,dx,dz,t,mode){
    const count=Math.round([248,48,44,92,112,38,42][mode]*(getQuality()==='high'?1:.45));
    const heading=Math.atan2(dz,dx),bias=dx||dz;
    for(let j=0;j<count&&geo.instanceCount<capacity;j++){
      const n=geo.instanceCount++,seed=(n*.618033989+.039)%1;
      const a=heading+(j/count-.5)*(bias&&j%3!==0?2.6:Math.PI*2);
      surface.setX(n,mode);origin.setXYZW(n,x,y,z,t);
      flow.setXYZW(n,Math.cos(a),Math.sin(a),seed,[3.35,1.05,.73,1.57,1.4,.62,.88][mode]);
    }
    origin.needsUpdate=flow.needsUpdate=surface.needsUpdate=true;
    grit.visible=true;until=t+.94;
  }
  function mark(x,z,t,style){
    skid.position.set(x,.018,z);skid.visible=true;
    skid.material.uniforms.start.value=t;skid.material.uniforms.angle.value=style;
  }
  function tick(t){
    now.value=t;
    if(t>until){grit.visible=false;geo.instanceCount=0;}
  }
  return {tick,clear,burst,mark,tint:grit.material.uniforms.tint.value};
}

function officeContactShadows(T,group){
  const floorShade=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`varying vec2 v;
      void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 v;
      void main(){gl_FragColor=vec4(.062,.047,.12,.48*exp(-4.4*dot(v,v)));}`
  }),80);
  floorShade.count=0;floorShade.visible=false;floorShade.renderOrder=4;floorShade.frustumCulled=false;
  group.add(floorShade);
  return floorShade;
}
