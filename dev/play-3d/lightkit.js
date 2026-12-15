// LightKit (Claude, Dec 14): shared, phone-safe lamp lighting for the 3D levels.
//
// The sun stays the only shadow caster. On top of it, a FIXED pool of unshadowed point lights is
// handed to the lamp "anchors" nearest the focus point (usually Artie). The pool size never changes
// while playing, so three.js never has to recompile shaders mid-run (the classic hitch).
// Only applyQuality-style moments (behind a curtain) may resize the pool, then call renderer.compile.
//
//   const kit = LightKit.create(THREE, scene, anchors, { pool: 3 });
//   kit.update(dt, focusX, focusZ);      // every frame
//   kit.setPool(8);                       // only behind a curtain, then renderer.compile(scene, camera)
//
// Anchor: { x, y, z, color, intensity, distance, flicker: 0..1, kind: 'lamp'|'fire'|'screen'|'window' }
// three.js r128 legacy light units (physicallyCorrectLights off): intensity * (1 - d/distance)^decay.
(function () {
  function create(T, scene, anchors, opts) {
    opts = opts || {};
    const decay = opts.decay || 2;
    const fade = opts.fade || 4;          // weight change per second (0.25 s swap)
    const pickEvery = opts.pickEvery || 0.3;
    const intensityScale = opts.intensityScale != null ? opts.intensityScale : 1;
    const distanceScale = opts.distanceScale != null ? opts.distanceScale : 1;
    const slots = [];
    let pickT = 0, time = 0;
    const chosen = new Set();
    const order = anchors.map((a, i) => i);
    const dist2 = new Float32Array(anchors.length);

    function makeSlot() {
      const l = new T.PointLight(0xffffff, 0, 1, decay);
      l.castShadow = false;
      scene.add(l);
      return { light: l, anchor: -1, w: 0 };
    }
    function setPool(n) {
      n = Math.max(0, Math.min(n, anchors.length));
      while (slots.length > n) { const s = slots.pop(); scene.remove(s.light); s.light.dispose && s.light.dispose(); }
      while (slots.length < n) slots.push(makeSlot());
      pickT = pickEvery; // re-pick on the next update
    }
    function pick(fx, fz) {
      for (let i = 0; i < anchors.length; i++) {
        const dx = anchors[i].x - fx, dz = anchors[i].z - fz;
        dist2[i] = dx * dx + dz * dz;
      }
      order.sort((a, b) => dist2[a] - dist2[b]);
      chosen.clear();
      for (let i = 0; i < slots.length; i++) chosen.add(order[i]);
      // Slots whose anchor is no longer chosen fade out; free slots pick up unassigned chosen anchors.
      const held = new Set();
      for (const s of slots) if (chosen.has(s.anchor)) held.add(s.anchor);
      for (const s of slots) {
        if (s.anchor >= 0 && chosen.has(s.anchor)) continue;
        if (s.w > 0.001 && s.anchor >= 0) continue; // still fading out
        for (const a of chosen) if (!held.has(a)) { s.anchor = a; held.add(a); break; }
      }
    }
    function update(dt, fx, fz) {
      time += dt;
      pickT += dt;
      if (pickT >= pickEvery) { pickT = 0; pick(fx, fz); }
      for (const s of slots) {
        const l = s.light;
        if (s.anchor < 0) { l.intensity = 0; continue; }
        const a = anchors[s.anchor];
        const want = chosen.has(s.anchor) ? 1 : 0;
        s.w += Math.max(-fade * dt, Math.min(fade * dt, want - s.w));
        if (s.w <= 0.001 && !want) { s.w = 0; s.anchor = -1; l.intensity = 0; continue; }
        l.position.set(a.x, a.y, a.z);
        l.color.setHex(a.color);
        l.distance = a.distance * distanceScale;
        let k = 1;
        if (a.flicker) {
          const f = Math.sin(time * 9.1 + a.x) * 0.5 + Math.sin(time * 23.7 + a.z) * 0.3 + Math.sin(time * 3.3) * 0.2;
          k = 1 + f * 0.18 * a.flicker;
        }
        l.intensity = a.intensity * intensityScale * s.w * k;
      }
    }
    setPool(opts.pool != null ? opts.pool : 3); // pool 0 is valid (?lights=off)
    return { update, setPool, get size() { return slots.length; }, anchors };
  }
  window.LightKit = { create };
})();
