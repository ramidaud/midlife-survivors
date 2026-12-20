// The Office regulars and the Holiday Party guests share an instanced pose system.
// One textured mesh and one draw per villain type, toon-shaded like the rest of the crowd.
// Their wobble lives in VillainMotion.js (Codex): each villain picks its own move per frame.
// Default to the approved roster. Keep an independent list for comparisons.
// ?villains=all includes the event cast, ?villains=old turns them all off.
window.VILLAINS_3D = {
  on: ['lateFee','calendarInvite','backTwinge','officeGossip','threeAmThought','groupChat','mathWorksheet','partyGuest'],
  all: ['lateFee','calendarInvite','backTwinge','officeGossip','threeAmThought','groupChat','mathWorksheet','partyGuest']
};
window.villainKinds3D = function(params) {
  const pick = params.get('villains');
  if (pick === 'old') return [];
  if (pick === 'all') return VILLAINS_3D.all.slice();
  if (pick) return pick.split(',').filter(k => VILLAINS_3D.all.includes(k));
  return VILLAINS_3D.on.slice();
};
// Load one tier: {kind: {geometry, map, height}}.
window.loadVillains3D = async function(loader, kinds, q) {
  const tier = q === 'high' ? 'high' : 'phone', out = {};
  await Promise.all(kinds.map(async kind => {
    const glb = await loader.loadAsync('models/villains/' + tier + '/' + kind + '.glb?v=445');
    const mesh = glb.scene.getObjectByProperty('isMesh', true);
    mesh.geometry.userData.kind = kind;
    const box = new THREE.Box3().setFromBufferAttribute(mesh.geometry.attributes.position);
    // Fit the bigger of width and height to the Bill-sized box, so a wide envelope isn't twice a Bill's size.
    const fit = Math.max(box.max.x - box.min.x, box.max.y - box.min.y);
    out[kind] = {geometry: mesh.geometry, map: mesh.material.map, fit, floor: box.min.y};
  }));
  return out;
};
window.createVillainCrowd = function(room, models, capacity) {
  const T = THREE, {scene, patchCleanFinish, toonSteps} = room;
  const BILL_H = OFFICE.body.bill, group = new T.Group(), kinds = {};
  const transform = new T.Matrix4(), tint = new T.Color(), white = new T.Color(1,1,1), hit = new T.Color(1,.55,.48);
  let clock = 0;
  for (const [kind, model] of Object.entries(models)) {
    const geo = model.geometry;
    const modes = new T.InstancedBufferAttribute(new Float32Array(capacity), 1).setUsage(T.DynamicDrawUsage);
    const starts = new T.InstancedBufferAttribute(new Float32Array(capacity), 1).setUsage(T.DynamicDrawUsage);
    geo.setAttribute('aVillainMode', modes);
    geo.setAttribute('aVillainStart', starts);
    const mat = patchCleanFinish(new T.MeshToonMaterial({map: model.map, gradientMap: toonSteps}), {rim: true, key: 'villain-' + kind});
    const mesh = new T.InstancedMesh(geo, mat, capacity);
    mesh.customDepthMaterial = new T.MeshDepthMaterial({depthPacking: T.RGBADepthPacking});
    const motion = VillainMotion(mesh, kind);
    // The shadow follows the same wobble.
    const shadow = VillainMotion({material: mesh.customDepthMaterial, geometry: geo}, kind);
    mesh.castShadow = true;
    mesh.frustumCulled = false;
    mesh.setColorAt(0, white);
    mesh.instanceColor.setUsage(T.DynamicDrawUsage);
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    group.add(mesh);
    room.reactions?.register(kind,mesh,BILL_H/model.fit);
    kinds[kind] = {mesh, motion, shadow, modes, starts, model, count: 0};
  }
  scene.add(group);
  // Which move each villain plays right now: 0 rest, 1 travel, 2 signature.
  // Back Twinge and 3 AM Thought loop their signature on the same clock as their gameplay
  // (lunge 0.52 s + rest 0.48 s; solid 1.8 s + ghost 1.5 s), so the start follows b.life.
  function move(b, hero) {
    const life = (b.life || 0) / 1000;
    if (b.hold > 0 && b.holdBorn === b.born) return [0, 0];
    switch (b.kind) {
      case 'partyGuest':
        // Keep the line dancing even when the boss stops. Stagger the kicks.
        return [1, b.born + (b.conga ? (b.danceDelay || 0) : 0)];
      case 'leafPile':
      case 'gutterClog':
      case 'taxNotice':
      case 'haggler':
      case 'lawnMower':
        // Travel already advances phase. Sample one complete cycle per wrap.
        return [1, clock - (b.phase + 1) % 1];
      case 'lateFee': {
        const close = (hero.x-b.px)**2 + (hero.z-b.pz)**2 < 1.6;
        if (close && !b.stampAt) b.stampAt = clock;
        if (!close) b.stampAt = 0;
        return close ? [2, b.stampAt] : [1, b.born - b.phase*2];
      }
      case 'calendarInvite': return b.charge ? [2, b.born] : [1, b.born - b.phase*2];
      case 'backTwinge': return [2, clock - life];
      case 'threeAmThought': return [2, clock - life];
      case 'groupChat':
        if (b.typing && !b.typeAt) b.typeAt = clock;
        if (!b.typing) b.typeAt = 0;
        return b.typing ? [2, b.typeAt] : [1, b.born - b.phase*2];
      case 'mathWorksheet': return b.orbit > 0 ? [2, b.born] : [1, b.born - b.phase*2];
      default: return [1, b.born - b.phase*2];
    }
  }
  function has(kind) { return !!kinds[kind]; }
  function begin() { for (const k in kinds) kinds[k].count = 0; }
  // The intact model is replaced by its cut surface on the payoff frame.
  function pose(b, hero) {
    const v = kinds[b.kind], slot = v.count++, m = v.model;
    let scale = BILL_H * (b.size || 1) / m.fit;
    tint.copy(!room.reactions&&b.flash > 0 ? hit : white);
    if (!room.reactions&&b.dying) {
      const {pop, swell} = OFFICE.mix;
      const rise = T.MathUtils.clamp((b.t-swell)/(pop-swell), 0, 1);
      scale *= 1 + .32*rise;
      tint.setScalar(1 + 11*rise);
    }
    if (b.stageTint) tint.multiplyScalar(b.stageTint);
    const c = Math.cos(b.face)*scale, s = Math.sin(b.face)*scale;
    transform.set(c,0,s,b.px, 0,scale,0,-m.floor*scale, -s,0,c,b.pz, 0,0,0,1);
    room.reactions?.pose(b,transform,tint);
    v.mesh.setMatrixAt(slot, transform);
    v.mesh.setColorAt(slot, tint);
    const [mode, start] = b.dying ? [0, 0] : move(b, hero);
    v.modes.array[slot] = mode;
    v.starts.array[slot] = start;
  }
  function end() {
    for (const k in kinds) {
      const v = kinds[k], n = v.count;
      v.mesh.count = n;
      v.mesh.visible = n > 0;
      v.motion.set(1, clock);
      v.shadow.set(1, clock);
      if (!n) continue;
      v.modes.updateRange.count = v.starts.updateRange.count = n;
      v.modes.needsUpdate = v.starts.needsUpdate = true;
      v.mesh.instanceMatrix.needsUpdate = v.mesh.instanceColor.needsUpdate = true;
    }
  }
  // Keep the wobble on game time, so pause and slow-mo hold it too.
  function tick(dt) { clock += dt; }
  // Quality switch: same instanced buffers, new geometry and texture.
  function setModels(next) {
    for (const k in kinds) {
      const v = kinds[k], m = next[k];
      if (!m) continue;
      for (const [name, attr] of Object.entries(v.mesh.geometry.attributes))
        if (attr.isInstancedBufferAttribute) m.geometry.setAttribute(name, attr);
      v.mesh.geometry = m.geometry;
      v.mesh.material.map = m.map;
      v.mesh.material.needsUpdate = true;
      v.model = m;
      room.reactions?.register(k,v.mesh,BILL_H/m.fit);
    }
  }
  return {mesh: group, has, begin, pose, end, tick, setModels};
};
