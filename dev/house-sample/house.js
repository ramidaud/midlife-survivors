/* Maple Hollow house downstairs (dev page, Dec 14 2026).
   Soft Clean 3D look matching dev/office-sample/:
   - Orthographic 45/35 iso camera (yaw = +45 deg: West fireplace/TV upper-left, North doors/kitchen upper-right)
   - Exact 20 x 14 m layout & collisions from sheets/00-layout.json, with the open 1.3 m living-room sofa corner
   - Nano Banana 3 oak floor, woven rugs, 4x4 decal sheet (05-manifest.json UVs), and 3-layer window parallax
   - Phone (<= 30 calls, <= 150k tris, <= 12 mats, <= 5 MB; downloads ONLY phone/oak.png, phone/decals.png & Phone GLB)
   - High (<= 60 calls, <= 600k tris, <= 25 MB; 4096 shadow map, woven rugs, fabric weave, window parallax, richer fire & clutter)
   - Tall hallway closet (10b) smoothly fades when hiding Artie
   - Full office warm-up including Claude's [300, 150, 50, 16] Bill-count prewarm behind "Getting ready..." */
(() => {
  'use strict';
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const stage = $('#stage'), budgetNote = $('#budget-note'), curtain = $('#curtain');
  const mStatus = $('#m-status'), mWorst = $('#m-worst'), mCalls = $('#m-calls'), mTris = $('#m-tris');
  if (!window.THREE) {
    mStatus.textContent = 'three.js could not load. Check the connection and reload.';
    if (curtain) curtain.textContent = mStatus.textContent;
    return;
  }
  const T = THREE;

  // Palette from sheets/03-materials.json & Clean 3D rules (coffee orange stays with Artie's mug ONLY!)
  const P = {
    navy:       0x171c35,
    slate:      0x303750,
    slateLight: 0x526078,
    metal:      0x8396a7,
    slabEdge:   0x6f8d96,
    teal:       0x3e7775,
    tealDark:   0x304f5c,
    sage:       0x83a89a,
    leafHi:     0xa9c7ac,
    oak:        0xa88b70,
    oakHi:      0xd3b78d,
    oakDark:    0x786b64,
    cream:      0xf2d7a1,
    paper:      0xfff0cf,
    white:      0xfffaee,
    russet:     0x874c3b,
    russetHi:   0xb7795e,
    leather:    0x6e473b,
    tile:       0xc4dad0,
    screen:     0x232d42,
    mirror:     0x9cb8b6,
    sofa:       0xf4e3bd,
    glass:      0xc8dde0,
  };

  // Scale from game rules: Artie 1.75 m tall (64 px), Bill 0.984 m tall (36 px)
  const ARTIE_H = 1.75, BILL_H = ARTIE_H * 36 / 64, PX = ARTIE_H / 64;
  const HERO_SPEED = 230 * PX, BILL_SPEED = 84 * PX;

  // Room extent from 00-layout.json: NW origin (0, 0), +x east (0..20), +z south (0..14), wall height 2.8 m
  const ROOM = { x0: 0, x1: 20, z0: 0, z1: 14, h: 2.8 };
  const DOORS = [
    { id: 'BACK',  x0: 1.6,  x1: 4.6,  cx: 3.1 },
    { id: 'FRONT', x0: 15.9, x1: 18.9, cx: 17.4 },
  ];

  // Solid & breakable collision boxes from 00-layout.json (shared identically on Phone and High!)
  // One approved plan change: open the living-room L corner by shortening 01a (east end -1.3m) and 01b (south end -1.3m)
  // so there is a real 1.30 m walk-through exit out to the south-east floor.
  const COLLIDERS = [
    { id: '01a', x: 1.80,  y: 13.00, w: 4.00, d: 1.00 }, // Shortened from w=5.30 to w=4.00 (-1.30 m on east end)
    { id: '01b', x: 7.10,  y: 9.00,  w: 1.00, d: 3.70 }, // Shortened from d=5.00 to d=3.70 (-1.30 m on south end so wall doesn't seal east exit)
    { id: '02',  x: 1.85,  y: 8.90,  w: 1.05, d: 1.15 },
    { id: '03',  x: 0.00,  y: 3.20,  w: 0.48, d: 2.80 },
    { id: '04',  x: 1.95,  y: 4.40,  w: 1.70, d: 0.80 },
    { id: '05',  x: 0.00,  y: 8.20,  w: 0.48, d: 2.60 },
    { id: '06',  x: 5.90,  y: 0.00,  w: 2.70, d: 1.35 },
    { id: '07',  x: 7.75,  y: 2.65,  w: 2.50, d: 2.50 },
    { id: '08',  x: 14.50, y: 0.00,  w: 0.95, d: 0.80 },
    { id: '09',  x: 10.50, y: 0.00,  w: 4.00, d: 0.80 },
    { id: '09b', x: 11.60, y: 2.50,  w: 2.90, d: 0.90 },
    { id: '10a', x: 19.45, y: 6.00,  w: 0.55, d: 1.80 },
    { id: '10b', x: 19.45, y: 7.80,  w: 0.55, d: 1.60 },
    { id: '11',  x: 4.25,  y: 9.70,  w: 1.40, d: 0.80 }, // Coffee table (breakable)
    { id: '12',  x: 0.00,  y: 10.80, w: 0.48, d: 0.48 }, // Floor lamp (breakable)
    { id: '13',  x: 8.60,  y: 0.00,  w: 0.65, d: 0.65 }, // Basket plant (breakable)
    { id: '14',  x: 0.00,  y: 13.00, w: 1.80, d: 1.00 }, // End tables + lamp (breakable)
  ];

  function detectQuality() {
    const q = (new URLSearchParams(location.search).get('q') || '').toLowerCase();
    if (q === 'phone' || q === 'high') return q;
    const isTouch = (navigator.maxTouchPoints > 0) || (window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
    const isNarrow = Math.min(window.innerWidth || screen.width, screen.width) < 1024;
    return (isTouch || isNarrow) ? 'phone' : 'high';
  }

  const state = { n: 50, zoom: 'close', finish: 'on', quality: detectQuality() };
  const uFinish = { value: 1.0 };
  const uHighBoost = { value: 0.0 };
  const uArtieWalk = { value: 0.0 };
  const uLoopTime = { value: 0.0 };
  const dummyWhiteTex = (() => {
    const t = new T.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1, T.RGBAFormat);
    t.needsUpdate = true;
    return t;
  })();
  const uHighFabricTex = { value: dummyWhiteTex };
  const uHighOakTex = { value: dummyWhiteTex };

  let phoneOakTex = null, highOakTex = null;
  let currentShadowSize = 2048;
  const qualityGroups = { phone: null, high: null };
  const qualityStats = { phone: null, high: null };
  const baseRoomStats = { calls: 0, tris: 0, materials: 7, objects: 44 };
  let switchingQuality = false;

  // Camera sits at SE (+x, +z) looking NW (-x, -z): West wall upper-left, North doors/kitchen upper-right!
  let yaw = 45, yawGoal = 45;
  let testing = false;

  // Tall closet (10b) smooth cutaway fade state (one per quality tier so both fade identically!)
  const closetRefs = { phone: null, high: null };
  let closetAlpha = 1.0;

  // ---------------------------------------------------------------- zero-allocation input
  const held = new Set();
  let dragActive = false, dragX = 0, dragY = 0, dragDx = 0, dragDy = 0;
  const inp = { x: 0, z: 0 };

  addEventListener('keydown', e => {
    const k = e.key.toLowerCase();
    if (k === 'w' || k === 'a' || k === 's' || k === 'd' || k === 'arrowup' || k === 'arrowdown' || k === 'arrowleft' || k === 'arrowright') {
      held.add(k);
      if (document.activeElement === stage) e.preventDefault();
    }
  });
  addEventListener('keyup', e => held.delete(e.key.toLowerCase()));
  addEventListener('blur', () => held.clear());
  stage.addEventListener('pointerdown', e => {
    dragActive = true; dragX = e.clientX; dragY = e.clientY; dragDx = 0; dragDy = 0;
    stage.setPointerCapture(e.pointerId);
    stage.focus();
  });
  stage.addEventListener('pointermove', e => {
    if (dragActive) { dragDx = e.clientX - dragX; dragDy = e.clientY - dragY; }
  });
  ['pointerup', 'pointercancel'].forEach(t => stage.addEventListener(t, () => { dragActive = false; }));

  function readInput() {
    let x = 0, y = 0;
    if (held.has('a') || held.has('arrowleft')) x--;
    if (held.has('d') || held.has('arrowright')) x++;
    if (held.has('w') || held.has('arrowup')) y--;
    if (held.has('s') || held.has('arrowdown')) y++;
    if (dragActive && (dragDx * dragDx + dragDy * dragDy) > 144) { x = dragDx; y = dragDy; }
    if (navigator.getGamepads) {
      const pads = navigator.getGamepads();
      for (let i = 0; i < pads.length; i++) {
        const g = pads[i];
        if (g && g.axes) {
          const ax = g.axes[0] || 0, ay = g.axes[1] || 0;
          if (ax * ax + ay * ay > 0.0625) { x = ax; y = ay; break; }
        }
      }
    }
    const m = Math.hypot(x, y);
    if (!m) { inp.x = 0; inp.z = 0; return inp; }
    x /= m; y /= m;
    const t = yaw * 0.017453292519943295;
    const ct = Math.cos(t), st = Math.sin(t);
    inp.x = x * ct + y * st;
    inp.z = -x * st + y * ct;
    return inp;
  }

  // ---------------------------------------------------------------- exact collision layout from 00-layout.json
  const blockerX0 = [], blockerX1 = [], blockerZ0 = [], blockerZ1 = [];
  function block(x0, x1, z0, z1) {
    blockerX0.push(x0); blockerX1.push(x1); blockerZ0.push(z0); blockerZ1.push(z1);
  }
  function free(x, z, r) {
    for (let i = 0, len = blockerX0.length; i < len; i++) {
      if (x + r > blockerX0[i] && x - r < blockerX1[i] && z + r > blockerZ0[i] && z - r < blockerZ1[i]) return false;
    }
    return true;
  }
  const bounds = { x0: ROOM.x0 + 0.35, x1: ROOM.x1 - 0.35, z0: ROOM.z0 - 1.2, z1: ROOM.z1 - 0.35 };

  function buildCollisions() {
    // North wall segments leaving the two 3 m openings clear (BACK 1.6..4.6, FRONT 15.9..18.9)
    block(-1.0, DOORS[0].x0, -1.0, 0.0);
    block(DOORS[0].x1, DOORS[1].x0, -1.0, 0.0);
    block(DOORS[1].x1, ROOM.x1 + 1.0, -1.0, 0.0);
    // West wall
    block(-1.0, 0.0, -1.0, ROOM.z1 + 1.0);
    // All 17 solid & breakable furniture boxes (shared identically on Phone and High)
    for (let i = 0; i < COLLIDERS.length; i++) {
      const b = COLLIDERS[i];
      block(b.x, b.x + b.w, b.y, b.y + b.d);
    }
  }

  function move(a, r, dx, dz, allowOutside) {
    if (dx && free(a.x + dx, a.z, r)) a.x += dx;
    if (dz && free(a.x, a.z + dz, r)) a.z += dz;
    if (a.x < bounds.x0) a.x = bounds.x0; else if (a.x > bounds.x1) a.x = bounds.x1;
    const minZ = allowOutside ? bounds.z0 : (ROOM.z0 + 0.35);
    if (a.z < minZ) a.z = minZ; else if (a.z > bounds.z1) a.z = bounds.z1;
  }

  // ---------------------------------------------------------------- three.js Soft Clean 3D setup
  let renderer, scene, camera, sun, hemi, ambient, lamps = null;
  const LAMPS_ON = !/[?&]lights=off/.test(location.search);
  // Codex living-room kit (Dec 14): painted Workshop props replace the old living-room set. ?kit=0 shows the old set.
  const KIT_ON = !/[?&]kit=0/.test(location.search);
  // House art pass (Dec 15, Antigravity): grown-up miniature photos, signs, fridge, mail & window view. ?art=old shows previous graphics.
  const ART_OLD = /[?&]art=old\b/i.test(location.search);
  const KIT_REPLACES = new Set(['01a_sofa_long', '01b_sofa_return', '02_recliner', '03_tv_console', '05_fireplace', '11_coffee_table', '12_floor_lamp', '14_end_tables']);
  let lastBufW = 0, lastBufH = 0;
  const roomMetrics = { calls: 0, tris: 0, materials: 0 };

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
    mat_navy:        col(P.navy),
    mat_slate:       col(P.slate),
    mat_slate_light: col(P.slateLight),
    mat_metal:       col(P.metal),
    mat_slab_edge:   col(P.slabEdge),
    mat_teal:        col(P.teal),
    mat_teal_dark:   col(P.tealDark),
    mat_sage:        col(P.sage),
    mat_leaf_hi:     col(P.leafHi),
    mat_oak:         col(P.oak),
    mat_oak_hi:      col(P.oakHi),
    mat_oak_dark:    col(P.oakDark),
    mat_cream:       col(P.cream),
    mat_paper:       col(P.paper),
    mat_white:       col(P.white),
    mat_russet:      col(P.russet),
    mat_russet_hi:   col(P.russetHi),
    mat_leather:     col(P.leather),
    mat_tile:        col(P.tile),
    mat_screen:      col(P.screen),
    mat_mirror:      col(P.mirror),
    mat_sofa:        col(P.sofa),
  };

  function patchCleanFinish(mat, opts = {}) {
    const prev = mat.onBeforeCompile;
    const tag = 'mh-clean-' +
      (opts.crease ? 'c' : '') + (opts.rim ? 'r' : '') + (opts.roomTex ? 't' : '') +
      (opts.paperSheen ? 'p' : '') + (opts.artieTie ? 'a' : '') + (opts.billFlutter ? 'b' : '') +
      (opts.key || 'std');
    mat.onBeforeCompile = sh => {
      if (prev) prev(sh);
      sh.uniforms.uFinish = uFinish;
      sh.uniforms.uHighBoost = uHighBoost;
      if (opts.artieTie || opts.billFlutter) sh.uniforms.uLoopTime = uLoopTime;
      if (opts.artieTie) sh.uniforms.uArtieWalk = uArtieWalk;
      if (opts.roomTex) {
        sh.uniforms.uHighFabricTex = uHighFabricTex;
        sh.uniforms.uHighOakTex = uHighOakTex;
      }

      if (opts.crease || opts.roomTex || opts.artieTie || opts.billFlutter) {
        let vDecl = '';
        let vBody = '';
        if (opts.crease) {
          vDecl += 'attribute float aCrease;\nvarying float vCrease;\n';
          vBody += '\nvCrease = aCrease;';
        }
        if (opts.roomTex) {
          vDecl += 'attribute float aMatType;\nvarying float vMatType;\nvarying vec3 vWPos;\n';
          vBody += '\nvMatType = aMatType;\nvWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;';
        }
        if (opts.artieTie) {
          vDecl += 'uniform float uLoopTime;\nuniform float uHighBoost;\nuniform float uArtieWalk;\n';
          vBody += `\nif (uHighBoost > 0.5) {
            float tieMask = smoothstep(0.068, 0.022, abs(position.x))
              * smoothstep(0.86, 0.96, position.y) * smoothstep(1.25, 1.02, position.y)
              * smoothstep(0.16, 0.20, position.z);
            float tieAmp = mix(0.011, 0.025, uArtieWalk);
            float tieFreq = mix(2.3, 6.4, uArtieWalk);
            transformed.x += sin(uLoopTime * tieFreq) * tieAmp * tieMask;
            transformed.z += (0.5 + 0.5 * cos(uLoopTime * tieFreq * 1.3)) * (tieAmp * 0.55) * tieMask;
          }`;
        }
        if (opts.billFlutter) {
          vDecl += 'uniform float uLoopTime;\nuniform float uHighBoost;\n';
          vBody += `\nif (uHighBoost > 0.5) {
            float edgeMask = smoothstep(0.08, 0.34, abs(position.x)) * smoothstep(0.15, 0.72, position.y);
            float fl = sin(uLoopTime * 9.5 + aBillPhase * 25.13 + position.x * 7.0 + position.y * 5.0);
            transformed.z += fl * 0.024 * edgeMask;
            transformed.y += abs(fl) * 0.008 * edgeMask;
          }`;
        }
        sh.vertexShader = vDecl + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>' + vBody);
      }

      let fDecl = 'uniform float uFinish;\nuniform float uHighBoost;\n';
      let fColor = '';
      if (opts.crease) {
        fDecl += 'varying float vCrease;\n';
        fColor += '\nfloat msCrease = mix(vCrease, vCrease * vCrease, uHighBoost * 0.60);\ndiffuseColor.rgb *= mix(1.0, msCrease, uFinish);';
      }
      if (opts.roomTex) {
        fDecl += 'uniform sampler2D uHighFabricTex;\nuniform sampler2D uHighOakTex;\nvarying float vMatType;\nvarying vec3 vWPos;\n';
        // aMatType == 1.0: sofa linen weave on High; aMatType == 2.0: wood grain on oak furniture on High
        fColor += `\nif (uHighBoost > 0.5 && vMatType > 0.5 && vMatType < 1.5) {
          vec3 fab = texture2D(uHighFabricTex, vWPos.xz * 1.35 + vec2(0.0, vWPos.y * 1.35)).rgb;
          diffuseColor.rgb *= mix(vec3(1.0), fab * 1.12, 0.72);
        } else if (uHighBoost > 0.5 && vMatType > 1.5) {
          vec3 wd = texture2D(uHighOakTex, vWPos.xz * 0.45 + vec2(vWPos.y * 0.2, 0.0)).rgb;
          diffuseColor.rgb *= mix(vec3(1.0), wd * 1.25, 0.45);
        }`;
      }
      sh.fragmentShader = fDecl + (fColor
        ? sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>' + fColor)
        : sh.fragmentShader);

      sh.fragmentShader = sh.fragmentShader.replace(
        '#include <lights_fragment_end>',
        `#include <lights_fragment_end>
        float msShadow = 1.0 - smoothstep(0.02, 0.22, dot(reflectedLight.directDiffuse, vec3(0.3333)));
        vec3 msNavyTint = mix(vec3(0.58, 0.68, 1.12), vec3(0.40, 0.52, 1.16), uHighBoost);
        float msShadowAmt = mix(0.76, 0.92, uHighBoost);
        reflectedLight.indirectDiffuse = mix(reflectedLight.indirectDiffuse, reflectedLight.indirectDiffuse * msNavyTint, msShadow * uFinish * msShadowAmt);` +
        (opts.rim
          ? `\n        float msNdv = clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0);
        float msRim = smoothstep(0.45, 0.78, 1.0 - msNdv) * smoothstep(-0.15, 0.55, normal.y + 0.35);
        float msRimAmt = mix(0.26, 0.50, uHighBoost);
        reflectedLight.directDiffuse += vec3(0.97, 0.90, 0.72) * msRim * msRimAmt * uFinish;`
          : '') +
        (opts.paperSheen
          ? `\n        if (uHighBoost > 0.5) {
          float bSpec = step(0.66, dot(normal, normalize(vViewPosition + vec3(0.35, 0.75, 0.45))));
          reflectedLight.directDiffuse += vec3(0.98, 0.96, 0.88) * bSpec * 0.10 * uFinish;
        }`
          : '')
      );
    };
    mat.customProgramCacheKey = () => tag + (mat.map ? '-m' : '-c');
    return mat;
  }

  const solidRoomMat = patchCleanFinish(new T.MeshToonMaterial({ vertexColors: true, gradientMap: toonSteps }), { crease: true, roomTex: true, key: 'room' });
  const floorMat = patchCleanFinish(new T.MeshToonMaterial({ color: 0xe4dcd2, gradientMap: toonSteps }), { key: 'oak-floor' });
  const edgeMat = new T.LineBasicMaterial({ color: col(P.navy) });

  function makeMerger(customSolidMat, customEdgeMat) {
    const sMat = customSolidMat || solidRoomMat;
    const eMat = customEdgeMat || edgeMat;
    const opaqueP = [], opaqueN = [], opaqueC = [], opaqueA = [], opaqueT = [];
    const edgePos = [];
    const v = new T.Vector3(), n = new T.Vector3(), nm = new T.Matrix3();

    function creaseAt(vy, ny) {
      if (vy < -0.02) return 1.0;
      let ao = 1.0;
      if (vy < 0.30) {
        const t = Math.max(0, vy / 0.30);
        ao = 0.74 + 0.26 * (t * t * (3 - 2 * t));
      }
      if (ny < -0.35 && vy > 0.35 && vy < 0.85) ao *= 0.86;
      return ao;
    }

    function addGeo(geo, matKey, matrix, opts = {}) {
      const c = MAT_COLORS[matKey] || MAT_COLORS.mat_cream;
      const matType = matKey === 'mat_sofa' ? 1.0 : ((matKey === 'mat_oak' || matKey === 'mat_oak_hi') ? 2.0 : 0.0);
      const pos = geo.attributes.position;
      const nor = geo.attributes.normal;
      const idx = geo.index;
      nm.getNormalMatrix(matrix);

      const pushVert = i => {
        v.fromBufferAttribute(pos, i).applyMatrix4(matrix);
        n.fromBufferAttribute(nor, i).applyMatrix3(nm).normalize();
        opaqueP.push(v.x, v.y, v.z);
        opaqueN.push(n.x, n.y, n.z);
        opaqueC.push(c.r, c.g, c.b);
        opaqueA.push(opts.noCrease ? 1.0 : creaseAt(v.y, n.y));
        opaqueT.push(matType);
      };
      if (idx) {
        for (let k = 0; k < idx.count; k++) pushVert(idx.getX(k));
      } else {
        for (let i = 0; i < pos.count; i++) pushVert(i);
      }

      if (opts.outline !== false) {
        const eg = new T.EdgesGeometry(geo, opts.edgeAngle ?? 35);
        const ep = eg.attributes.position;
        for (let i = 0; i < ep.count; i++) {
          v.fromBufferAttribute(ep, i).applyMatrix4(matrix);
          edgePos.push(v.x, v.y, v.z);
        }
        eg.dispose();
      }
    }

    function addBox(w, h, d, x, y, z, matKey, opts = {}) {
      const g = new T.BoxGeometry(w, h, d);
      const m = new T.Matrix4().makeTranslation(x, y + h / 2, z);
      addGeo(g, matKey, m, opts);
      g.dispose();
    }

    function addObject(root, placeMatrix, opts = {}) {
      root.updateMatrixWorld(true);
      const m = new T.Matrix4();
      root.traverse(o => {
        if (!o.isMesh) return;
        const rawName = (o.material && o.material.name) ? o.material.name.replace(/\.\d+$/, '') : '';
        const mname = MAT_COLORS[rawName] ? rawName : 'mat_cream';
        m.multiplyMatrices(placeMatrix, o.matrixWorld);
        addGeo(o.geometry, mname, m, {
          outline: opts.outline !== false,
          edgeAngle: opts.edgeAngle ?? 35,
          noCrease: !!opts.noCrease,
        });
      });
    }

    function finalize(castShadow = true) {
      const group = new T.Group();
      let calls = 0, tris = 0;
      if (opaqueP.length) {
        const geo = new T.BufferGeometry();
        geo.setAttribute('position', new T.Float32BufferAttribute(opaqueP, 3));
        geo.setAttribute('normal', new T.Float32BufferAttribute(opaqueN, 3));
        geo.setAttribute('color', new T.Float32BufferAttribute(opaqueC, 3));
        geo.setAttribute('aCrease', new T.Float32BufferAttribute(opaqueA, 1));
        geo.setAttribute('aMatType', new T.Float32BufferAttribute(opaqueT, 1));
        const mesh = new T.Mesh(geo, sMat);
        mesh.castShadow = castShadow;
        mesh.receiveShadow = true;
        group.add(mesh);
        calls++;
        tris += opaqueP.length / 9;
      }
      if (edgePos.length) {
        const eGeo = new T.BufferGeometry();
        eGeo.setAttribute('position', new T.Float32BufferAttribute(edgePos, 3));
        const lines = new T.LineSegments(eGeo, eMat);
        lines.castShadow = false;
        lines.receiveShadow = false;
        group.add(lines);
        calls++;
      }
      return { group, calls, tris: Math.round(tris) };
    }

    return { addGeo, addBox, addObject, finalize };
  }

  // ---------------------------------------------------------------- 4x4 Decal Atlas (EXACT 05-manifest.json UVs!)
  // Normalized top-left rects [u, vTop, w, h] in 4x4 grid (with 1.5% inset to prevent mipmap bleed!)
  const MANIFEST_UV = {
    'bricks':       [0.00, 0.00, 0.25, 0.25],
    'toy-car-ball': [0.25, 0.00, 0.25, 0.25],
    'homework':     [0.50, 0.00, 0.25, 0.25],
    'mail':         [0.75, 0.00, 0.25, 0.25],
    'fridge-notes': [0.00, 0.25, 0.25, 0.25],
    'frames':       [0.25, 0.25, 0.25, 0.25],
    'drawing':      [0.50, 0.25, 0.25, 0.25],
    'scuffs':       [0.75, 0.25, 0.25, 0.25],
    'teal-brick':   [0.00, 0.50, 0.25, 0.25],
    'red-brick':    [0.25, 0.50, 0.25, 0.25],
    'paper':        [0.50, 0.50, 0.25, 0.25],
    'envelope':     [0.75, 0.50, 0.25, 0.25],
    'frame':        [0.00, 0.75, 0.25, 0.25],
    'drawing-alt':  [0.25, 0.75, 0.25, 0.25],
    'magnet':       [0.50, 0.75, 0.25, 0.25],
    'scuff-alt':    [0.75, 0.75, 0.25, 0.25],
  };

  function buildDecalMesh(decalTex, isHigh) {
    decalTex.encoding = T.sRGBEncoding;
    decalTex.anisotropy = 4;
    decalTex.minFilter = T.LinearMipMapLinearFilter;
    decalTex.magFilter = T.LinearFilter;
    const mat = new T.MeshBasicMaterial({
      map: decalTex,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    const pos = [], nor = [], uv = [];
    const m4 = new T.Matrix4(), q = new T.Quaternion(), sc = new T.Vector3(1, 1, 1);
    const tv = new T.Vector3(), tn = new T.Vector3(), nm = new T.Matrix3();
    const euler = new T.Euler(0, 0, 0, 'YXZ');

    function add(key, w, h, x, y, z, rx, ry, rz) {
      const r = MANIFEST_UV[key];
      const pad = 0.006;
      const u0 = r[0] + pad, u1 = r[0] + r[2] - pad;
      const v1 = 1 - (r[1] + pad), v0 = 1 - (r[1] + r[3] - pad);
      const hw = w * 0.5, hh = h * 0.5;
      euler.set(rx, ry, rz, 'YXZ');
      q.setFromEuler(euler);
      m4.compose(tv.set(x, y, z), q, sc);
      nm.getNormalMatrix(m4);
      tn.set(0, 0, 1).applyMatrix3(nm).normalize();
      const corners = [[-hw, -hh, u0, v0], [hw, -hh, u1, v0], [hw, hh, u1, v1], [-hw, hh, u0, v1]];
      for (const k of [0, 1, 2, 0, 2, 3]) {
        const c = corners[k];
        tv.set(c[0], c[1], 0).applyMatrix4(m4);
        pos.push(tv.x, tv.y, tv.z);
        nor.push(tn.x, tn.y, tn.z);
        uv.push(c[2], c[3]);
      }
    }

    // 1. Walk-through scatter from 00-layout.json + warm lived-in SE floor clutter (NEVER blocks 300 Bills!)
    add('bricks',       0.78, 0.78,  8.95, 0.011, 10.95, -Math.PI/2, 0,  0.22); // item 18
    add('toy-car-ball', 0.84, 0.84, 11.45, 0.011, 12.15, -Math.PI/2, 0, -0.35); // SE toy car
    add('homework',     0.86, 0.86, 15.05, 0.011, 10.65, -Math.PI/2, 0,  0.18); // item 19
    add('mail',         0.76, 0.76, 16.45, 0.011, 11.45, -Math.PI/2, 0, -0.40); // SE mail
    add('drawing',      0.66, 0.66, 13.15, 0.011,  9.55, -Math.PI/2, 0,  0.32); // kids' abstract drawing
    add('bricks',       0.68, 0.68, 12.80, 0.011, 12.95, -Math.PI/2, 0,  1.25); // stray bricks near SE
    add('scuffs',       1.25, 0.85,  3.10, 0.009,  0.85, -Math.PI/2, 0,  0.10); // back door threshold scuff
    add('scuffs',       1.25, 0.85, 17.40, 0.009,  0.85, -Math.PI/2, 0, -0.15); // front door threshold scuff
    add('scuffs',       1.10, 0.78, 18.60, 0.009,  7.20, -Math.PI/2, 0,  1.20); // entry bench scuff

    // 2. Fridge notes & kids' abstract art on Fridge (08: x=14.5..15.45, front face at z=0.815!)
    if (!isHigh) {
      add('fridge-notes', 0.56, 0.56, 14.98, 1.48, 0.818, 0, 0,  0.02);
      add('drawing',      0.46, 0.46, 14.98, 0.94, 0.818, 0, 0, -0.04);
    }

    // 3. Framed abstract wall prints on North wall & West wall (matching 01-wide.png!)
    add('frames', 1.15, 0.85,  0.025, 1.72,  0.90, 0, Math.PI/2, 0); // West NW
    if (!isHigh) {
      add('frames', 1.05, 0.78,  9.75,  1.78,  0.025, 0, 0, 0);      // North between plant & kitchen (High puts LIVE LAUGH LAWN here!)
    }

    // 4. High-only extra scatter from rows 3 & 4 of 05-manifest.json
    if (isHigh) {
      add('teal-brick',  0.34, 0.34,  9.65, 0.012, 12.55, -Math.PI/2, 0,  0.55);
      add('red-brick',   0.34, 0.34, 10.25, 0.012, 11.75, -Math.PI/2, 0, -0.80);
      add('drawing-alt', 0.58, 0.58, 11.95, 0.012, 10.55, -Math.PI/2, 0, -0.50);
      add('frame',       0.56, 0.68,  0.025, 1.88,  2.85, 0, Math.PI/2, 0);
      add('scuff-alt',   1.15, 0.75,  6.45, 0.009, 13.15, -Math.PI/2, 0,  0.15); // open sofa corner traffic scuff
      add('scuff-alt',   1.10, 0.75, 13.05, 0.009,  4.10, -Math.PI/2, 0, -0.10);
    }

    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    const mesh = new T.Mesh(geo, mat);
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    mesh.renderOrder = 2;
    return { mesh, tris: pos.length / 9 };
  }

  // High-only bold Nano Banana 3 signs, fridge collage, chore chart, lunch menu, OVERDUE bills, calendar, Live Laugh Lawn, cereal mascot, toy label & welcome mats (1 draw call, 1 material!)
  const RICH_SIGN_UV = {
    'live-laugh-lawn': [0.00, 0.00, 0.25, 0.50],
    'fridge-collage':  [0.25, 0.00, 0.25, 0.50],
    'bills-overdue':   [0.50, 0.00, 0.25, 0.50],
    'family-calendar': [0.75, 0.00, 0.25, 0.50],
    'cereal-front':    [0.00, 0.50, 0.25, 0.50],
    'toys-label':      [0.25, 0.50, 0.25, 0.50],
    'welcome-mat':     [0.50, 0.50, 0.25, 0.50],
    'kids-wall-art':   [0.75, 0.50, 0.25, 0.50],
  };

  function buildHighRichSigns(richTex) {
    richTex.encoding = T.sRGBEncoding;
    richTex.anisotropy = 4;
    richTex.minFilter = T.LinearMipMapLinearFilter;
    richTex.magFilter = T.LinearFilter;
    const mat = new T.MeshBasicMaterial({
      map: richTex,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
    });
    const pos = [], nor = [], uv = [];
    const m4 = new T.Matrix4(), q = new T.Quaternion(), sc = new T.Vector3(1, 1, 1);
    const tv = new T.Vector3(), tn = new T.Vector3(), nm = new T.Matrix3();
    const euler = new T.Euler(0, 0, 0, 'YXZ');

    function add(key, w, h, x, y, z, rx, ry, rz) {
      const r = RICH_SIGN_UV[key];
      const pad = 0.005;
      const u0 = r[0] + pad, u1 = r[0] + r[2] - pad;
      const v1 = 1 - (r[1] + pad), v0 = 1 - (r[1] + r[3] - pad);
      const hw = w * 0.5, hh = h * 0.5;
      euler.set(rx, ry, rz, 'YXZ');
      q.setFromEuler(euler);
      m4.compose(tv.set(x, y, z), q, sc);
      nm.getNormalMatrix(m4);
      tn.set(0, 0, 1).applyMatrix3(nm).normalize();
      const corners = [[-hw, -hh, u0, v0], [hw, -hh, u1, v0], [hw, hh, u1, v1], [-hw, hh, u0, v1]];
      for (const k of [0, 1, 2, 0, 2, 3]) {
        const c = corners[k];
        tv.set(c[0], c[1], 0).applyMatrix4(m4);
        pos.push(tv.x, tv.y, tv.z);
        nor.push(tn.x, tn.y, tn.z);
        uv.push(c[2], c[3]);
      }
    }

    // Hero "LIVE LAUGH LAWN" framed wall sign on North wall between dining & kitchen!
    add('live-laugh-lawn', 1.15, 1.15,  9.68, 1.82, 0.032, 0, 0, 0);
    // Dense Fridge Art Collage (CHORES, LUNCH, dinosaur & house drawings) covering French doors!
    add('fridge-collage',  0.80, 0.80, 14.98, 1.44, 0.822, 0, 0, 0.01);
    // Jam-packed Family Calendar on North command-center wall beside desk!
    add('family-calendar', 0.88, 0.88,  5.28, 1.80, 0.032, 0, 0, 0);
    // Kids' crayon art taped to walls (North wall beside fridge + West wall beside TV!)
    add('kids-wall-art',   0.82, 0.66, 15.62, 1.66, 0.032, 0, 0, 0);
    add('kids-wall-art',   0.92, 0.72,  0.032, 1.56, 2.38, 0, Math.PI / 2, 0);
    // Bold "BILLS / OVERDUE" stacks on home-office desk, dining table & kitchen island!
    add('bills-overdue',   0.46, 0.46,  6.56, 0.818, 0.56, -Math.PI / 2, 0,  0.18);
    add('bills-overdue',   0.44, 0.44, 12.60, 0.952, 3.12, -Math.PI / 2, 0, -0.22);
    // Goofy owl "CRUNCHY O's" cereal box front facing South on the kitchen island 3D cereal box!
    add('cereal-front',    0.34, 0.38, 13.91, 1.11,  2.93,  0, 0, 0);
    // Bold "TOYS" banner label on the front of the SW wooden toy box!
    add('toys-label',      0.64, 0.36,  0.735, 0.24, 12.48, 0, Math.PI / 2, 0);
    // Woven "WELCOME" doormats inside Front Door & Back Door!
    add('welcome-mat',     1.50, 0.96, 17.40, 0.012, 0.72, -Math.PI / 2, 0, 0);
    add('welcome-mat',     1.36, 0.88,  3.10, 0.012, 0.72, -Math.PI / 2, 0, 0);

    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    const mesh = new T.Mesh(geo, mat);
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    mesh.renderOrder = 3;
    return { mesh, tris: pos.length / 9 };
  }

  // ---------------------------------------------------------------- Grown-up Miniature House Art Atlas (8x5, 40 slots)
  const HOUSE_ART_ORDER = [
    'photo-wedding', 'photo-school', 'photo-fishing', 'photo-bday40',
    'photo-pet', 'cert-dad', 'artie-25', 'artie-32',
    'artie-38', 'live-laugh-lawn', 'bless-this-mess', 'keys-go-here',
    'hang-in-there', 'kid-framed-art', 'fridge-drawings', 'chore-chart',
    'lunch-menu', 'takeout-menu', 'family-calendar', 'sticky-roofer',
    'bills-overdue', 'stmt-401k', 'hoa-notice', 'coupons',
    'light-switch', 'outlet-cover', 'growth-chart', 'welcome-mat',
    'cereal-front', 'toys-label', 'bricks', 'scuffs',
    'toy-car-ball', 'homework', 'drawing', 'teal-brick',
    'red-brick', 'drawing-alt', 'bricks-alt', 'scuffs-alt',
  ];
  const HOUSE_ART_UV = {};
  HOUSE_ART_ORDER.forEach((key, idx) => {
    const r = Math.floor(idx / 8), c = idx % 8;
    HOUSE_ART_UV[key] = [c / 8, r / 5, 1 / 8, 1 / 5];
  });

  function buildHouseArtMesh(artTex, isHigh) {
    artTex.encoding = T.sRGBEncoding;
    artTex.anisotropy = 4;
    artTex.minFilter = T.LinearMipMapLinearFilter;
    artTex.magFilter = T.LinearFilter;
    const mat = new T.MeshBasicMaterial({
      map: artTex,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    const pos = [], nor = [], uv = [], framed = [];
    const m4 = new T.Matrix4(), q = new T.Quaternion(), sc = new T.Vector3(1, 1, 1);
    const tv = new T.Vector3(), tn = new T.Vector3(), nm = new T.Matrix3();
    const euler = new T.Euler(0, 0, 0, 'YXZ');

    function add(key, w, h, x, y, z, rx, ry, rz, frameColor = null) {
      const r = HOUSE_ART_UV[key];
      const padX = 0.0028, padY = 0.0055;
      const u0 = r[0] + padX, u1 = r[0] + r[2] - padX;
      const v1 = 1 - (r[1] + padY), v0 = 1 - (r[1] + r[3] - padY);
      const hw = w * 0.5, hh = h * 0.5;
      // On High, nudge framed prints forward onto the 3D frame backing
      const zOff = (isHigh && frameColor) ? 0.022 : 0;
      const fx = x + (ry > 0.5 ? zOff : 0);
      const fz = z + (ry < 0.5 && rx === 0 ? zOff : 0);
      euler.set(rx, ry, rz, 'YXZ');
      q.setFromEuler(euler);
      m4.compose(tv.set(fx, y, fz), q, sc);
      nm.getNormalMatrix(m4);
      tn.set(0, 0, 1).applyMatrix3(nm).normalize();
      const corners = [[-hw, -hh, u0, v0], [hw, -hh, u1, v0], [hw, hh, u1, v1], [-hw, hh, u0, v1]];
      for (const k of [0, 1, 2, 0, 2, 3]) {
        const c = corners[k];
        tv.set(c[0], c[1], 0).applyMatrix4(m4);
        pos.push(tv.x, tv.y, tv.z);
        nor.push(tn.x, tn.y, tn.z);
        uv.push(c[2], c[3]);
      }
      if (isHigh && frameColor) {
        framed.push({ w, h, x, y, z, rx, ry, rz, color: frameColor });
      }
    }

    // 1. Dense Salon-Style Family Photo Gallery Cluster above Fireplace Mantel (West wall x=0.028, z=8.0..10.9)
    add('photo-wedding',   0.58, 0.66, 0.028, 2.08,  8.52, 0, Math.PI/2,  0.00, 0x1e2436);
    add('photo-bday40',    0.62, 0.70, 0.028, 2.08,  9.20, 0, Math.PI/2,  0.00, 0xb89a5a);
    add('photo-fishing',   0.58, 0.66, 0.028, 2.08,  9.88, 0, Math.PI/2,  0.00, 0x526078);
    add('photo-pet',       0.56, 0.64, 0.028, 2.06, 10.54, 0, Math.PI/2, -0.06, 0x26344d); // slightly crooked!
    add('photo-school',    0.50, 0.58, 0.028, 1.54,  8.30, 0, Math.PI/2,  0.03, 0x9a754c); // lower-left salon cluster

    // 2. NW Gallery Wall: Matched "Artie through the years" (below NW ledges) + Large Readable Signs above TV
    add('artie-25',        0.56, 0.64, 0.028, 1.38,  0.78, 0, Math.PI/2,  0.00, 0x1e2436);
    add('artie-32',        0.56, 0.64, 0.028, 1.38,  1.44, 0, Math.PI/2,  0.00, 0x3b4860);
    add('artie-38',        0.56, 0.64, 0.028, 1.37,  2.10, 0, Math.PI/2,  0.06, 0xb89a5a); // slightly crooked!
    add('cert-dad',        0.88, 1.04, 0.028, 1.82,  3.10, 0, Math.PI/2,  0.00, 0x1e2436);
    add('kid-framed-art',  0.94, 0.78, 0.028, 1.82,  4.28, 0, Math.PI/2,  0.00, 0x9a754c);
    add('hang-in-there',   0.88, 1.06, 0.028, 1.82,  5.42, 0, Math.PI/2,  0.00, 0x1e2436);
    add('light-switch',    0.15, 0.23, 0.026, 1.24,  5.96, 0, Math.PI/2,  0.00);
    add('outlet-cover',    0.14, 0.21, 0.026, 0.42,  4.85, 0, Math.PI/2,  0.00);

    // 3. SW Living Corner (Toy box label) + Front Entry ("Bless This Mess" scaled 1.65x)
    add('bless-this-mess', 1.12, 0.78, 19.42, 1.72, 0.028, 0, 0,          0.00, 0x7b968a);
    add('toys-label',      0.72, 0.40, 0.735, 0.24, 12.48, 0, Math.PI/2,  0.00);

    // 4. North Wall (Growth chart, 1.5-1.7x Scaled Calendar, Live Laugh Lawn, Keys Go Here, Switches)
    add('growth-chart',    0.28, 1.32,  1.34, 1.20, 0.028, 0, 0,  0.00);
    add('light-switch',    0.15, 0.23,  4.78, 1.20, 0.026, 0, 0,  0.00);
    add('family-calendar', 1.18, 1.18,  5.30, 1.74, 0.028, 0, 0,  0.00);
    add('live-laugh-lawn', 1.35, 1.52,  9.72, 1.76, 0.028, 0, 0,  0.00, 0x3e5464);
    add('outlet-cover',    0.14, 0.21, 11.45, 1.18, 0.026, 0, 0,  0.00);
    add('sticky-roofer',   0.36, 0.36, 13.88, 1.62, 0.028, 0, 0, -0.05);
    add('keys-go-here',    1.04, 0.66, 15.56, 1.56, 0.028, 0, 0,  0.00, 0x866748);
    add('light-switch',    0.15, 0.23, 15.68, 1.06, 0.026, 0, 0,  0.00);
    add('outlet-cover',    0.14, 0.21, 19.42, 0.42, 0.026, 0, 0,  0.00);

    // 5. Kitchen Fridge Front: Fewer, Bigger, Overlapping Papers (z=0.822..0.826)
    add('fridge-drawings', 0.62, 0.52, 14.78, 1.58, 0.822, 0, 0,  0.03);
    add('chore-chart',     0.58, 0.66, 15.18, 1.52, 0.824, 0, 0, -0.03);
    add('lunch-menu',      0.54, 0.62, 14.94, 1.00, 0.822, 0, 0, -0.03);
    add('sticky-roofer',   0.36, 0.36, 15.22, 1.18, 0.826, 0, 0,  0.06);

    // 6. Tabletops, Desk & Kitchen Island (Mail, 401k, HOA, Takeout, Coupons, Cereal Box)
    add('cereal-front',    0.36, 0.40, 13.91, 1.11,  2.93, 0, 0,  0.00);
    add('bills-overdue',   0.52, 0.52,  6.56, 0.818, 0.56, -Math.PI/2, 0,  0.18);
    add('stmt-401k',       0.46, 0.35,  7.22, 0.818, 0.62, -Math.PI/2, 0, -0.14);
    add('hoa-notice',      0.44, 0.50, 12.60, 0.952, 3.12, -Math.PI/2, 0, -0.22);
    add('takeout-menu',    0.42, 0.38, 13.28, 0.952, 3.16, -Math.PI/2, 0,  0.14);
    add('coupons',         0.42, 0.34, 12.95, 0.952, 2.74, -Math.PI/2, 0, -0.10);

    // 7. Restored Lived-In Floor Clutter + Scaled Doormats + Faint Doorway Scuffs (NEVER block Bills!)
    add('welcome-mat',     1.95, 1.24, 17.40, 0.012, 0.76, -Math.PI/2, 0,  0.00);
    add('welcome-mat',     1.80, 1.14,  3.10, 0.012, 0.76, -Math.PI/2, 0,  0.00);
    add('scuffs',          1.25, 0.85,  3.10, 0.009, 1.62, -Math.PI/2, 0,  0.10);
    add('scuffs',          1.18, 0.78, 17.40, 0.009, 1.62, -Math.PI/2, 0, -0.15);
    add('scuffs',          1.10, 0.78, 18.60, 0.009, 7.20, -Math.PI/2, 0,  1.20);
    add('bricks',          0.78, 0.78,  8.95, 0.011, 10.95, -Math.PI/2, 0,  0.22);
    add('toy-car-ball',    0.84, 0.84, 11.45, 0.011, 12.15, -Math.PI/2, 0, -0.35);
    add('homework',        0.86, 0.86, 15.05, 0.011, 10.65, -Math.PI/2, 0,  0.18);
    add('bills-overdue',   0.74, 0.74, 16.45, 0.011, 11.45, -Math.PI/2, 0, -0.40);
    add('drawing',         0.66, 0.66, 13.15, 0.011,  9.55, -Math.PI/2, 0,  0.32);
    add('bricks',          0.68, 0.68, 12.80, 0.011, 12.95, -Math.PI/2, 0,  1.25);
    if (isHigh) {
      add('teal-brick',    0.34, 0.34,  9.65, 0.012, 12.55, -Math.PI/2, 0,  0.55);
      add('red-brick',     0.34, 0.34, 10.25, 0.012, 11.75, -Math.PI/2, 0, -0.80);
      add('drawing-alt',   0.58, 0.58, 11.95, 0.012, 10.55, -Math.PI/2, 0, -0.50);
      add('scuffs',        1.15, 0.75,  6.45, 0.009, 13.15, -Math.PI/2, 0,  0.15);
      add('scuffs',        1.10, 0.75, 13.05, 0.009,  4.10, -Math.PI/2, 0, -0.10);
    }

    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    const mesh = new T.Mesh(geo, mat);
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    mesh.renderOrder = 3;
    return { mesh, tris: pos.length / 9, framed };
  }

  // High-only 3D picture-frame moulding backs & subtle diagonal glass highlights (2 draw calls total!)
  function buildHighFrameGeometry(framed) {
    const grp = new T.Group();
    const fPos = [], fNor = [], fCol = [];
    const gPos = [], gNor = [];
    const m4 = new T.Matrix4(), q = new T.Quaternion(), sc = new T.Vector3(1, 1, 1);
    const euler = new T.Euler(0, 0, 0, 'YXZ');
    const cTmp = new T.Color(), vTmp = new T.Vector3(), nTmp = new T.Vector3(), nm = new T.Matrix3();

    for (const f of framed) {
      cTmp.setHex(f.color).convertSRGBToLinear();
      // Extruded thin 3D box behind each framed print (real frame depth & shadow catch)
      const box = new T.BoxGeometry(f.w * 0.94, f.h * 0.94, 0.022);
      euler.set(f.rx, f.ry, f.rz, 'YXZ');
      q.setFromEuler(euler);
      const bx = f.x + (f.ry > 0.5 ? 0.009 : 0);
      const bz = f.z + (f.ry < 0.5 ? 0.009 : 0);
      m4.compose(vTmp.set(bx, f.y, bz), q, sc);
      box.applyMatrix4(m4);
      const nonIdx = box.index ? box.toNonIndexed() : box;
      const p = nonIdx.attributes.position, n = nonIdx.attributes.normal;
      for (let i = 0; i < p.count; i++) {
        fPos.push(p.getX(i), p.getY(i), p.getZ(i));
        fNor.push(n.getX(i), n.getY(i), n.getZ(i));
        fCol.push(cTmp.r, cTmp.g, cTmp.b);
      }
      box.dispose(); nonIdx.dispose();

      // Subtle diagonal glass highlight strip on the upper-left corner of framed prints
      const gx = f.x + (f.ry > 0.5 ? 0.025 : 0);
      const gz = f.z + (f.ry < 0.5 ? 0.025 : 0);
      m4.compose(vTmp.set(gx, f.y, gz), q, sc);
      nm.getNormalMatrix(m4);
      nTmp.set(0, 0, 1).applyMatrix3(nm).normalize();
      const hw = f.w * 0.36, hh = f.h * 0.36;
      const tri = [
        [-hw, hh * 0.15, 0],
        [-hw, hh, 0],
        [hw * 0.35, hh, 0],
      ];
      for (const pt of tri) {
        vTmp.set(pt[0], pt[1], pt[2]).applyMatrix4(m4);
        gPos.push(vTmp.x, vTmp.y, vTmp.z);
        gNor.push(nTmp.x, nTmp.y, nTmp.z);
      }
    }

    const fGeo = new T.BufferGeometry();
    fGeo.setAttribute('position', new T.Float32BufferAttribute(fPos, 3));
    fGeo.setAttribute('normal', new T.Float32BufferAttribute(fNor, 3));
    fGeo.setAttribute('color', new T.Float32BufferAttribute(fCol, 3));
    const fMat = new T.MeshToonMaterial({ vertexColors: true, gradientMap: toonSteps });
    const fMesh = new T.Mesh(fGeo, fMat);
    fMesh.castShadow = true;
    fMesh.receiveShadow = true;
    grp.add(fMesh);

    const gGeo = new T.BufferGeometry();
    gGeo.setAttribute('position', new T.Float32BufferAttribute(gPos, 3));
    gGeo.setAttribute('normal', new T.Float32BufferAttribute(gNor, 3));
    const gMat = new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.11, depthWrite: false });
    const gMesh = new T.Mesh(gGeo, gMat);
    gMesh.renderOrder = 4;
    grp.add(gMesh);

    return { group: grp, calls: 2, tris: (fPos.length + gPos.length) / 9, materials: 2 };
  }

  // ---------------------------------------------------------------- Fireplace shader fire (0 extra lights!)
  function buildFireplaceGlow(isHigh) {
    const grp = new T.Group();
    let calls = 0, tris = 0;

    // Firebox flame plane at (0.29, 0.44, 9.50), facing East (+X) into the living room
    const fGeo = new T.PlaneGeometry(0.86, 0.52);
    fGeo.rotateY(Math.PI / 2);
    const fMat = new T.ShaderMaterial({
      uniforms: { uLoopTime, uHigh: { value: isHigh ? 1.0 : 0.0 } },
      transparent: true,
      depthWrite: false,
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform float uLoopTime; uniform float uHigh; varying vec2 vUv;
        void main(){
          vec2 p = vUv;
          float t = uLoopTime * (uHigh > 0.5 ? 5.2 : 3.2);
          float sway = sin(t + p.x * 14.0 + p.y * 6.0) * 0.055 * p.y;
          float wave = sin(p.x * 12.5 + t * 1.1) * 0.14 + cos(p.x * 23.0 - t * 1.7) * 0.08 * uHigh;
          float arch = 1.0 - pow((p.x - 0.5) * 2.15, 2.0);
          float h = clamp(arch * (0.76 + wave), 0.0, 1.0);
          float d = p.y - h;
          float outer = 1.0 - smoothstep(-0.04, 0.03, d);
          float mid   = 1.0 - smoothstep(-0.04, 0.02, p.y - h * 0.66 + sway);
          float core  = 1.0 - smoothstep(-0.03, 0.02, p.y - h * 0.34);
          // Clean 3-step cel-shaded hearth fire (warm russet -> warm gold -> pale cream core)
          vec3 c = mix(vec3(0.76, 0.32, 0.16), vec3(0.95, 0.68, 0.28), mid);
          c = mix(c, vec3(1.0, 0.94, 0.78), core);
          float sparks = 0.0;
          if (uHigh > 0.5) {
            float sx = fract(p.x * 5.0 + sin(uLoopTime * 0.7) * 0.15);
            float sy = fract(p.y * 2.2 - uLoopTime * 0.85);
            sparks = step(0.88, 1.0 - length(vec2(sx - 0.5, sy - 0.5) * 2.4)) * step(0.35, p.y) * (1.0 - p.y);
            c = mix(c, vec3(1.0, 0.92, 0.70), sparks);
          }
          float alpha = clamp(outer * smoothstep(0.0, 0.14, p.y) + sparks * 0.85, 0.0, 1.0);
          if (alpha < 0.04) discard;
          gl_FragColor = vec4(c, alpha * 0.94);
        }`,
    });
    const flame = new T.Mesh(fGeo, fMat);
    flame.position.set(0.28, 0.44, 9.50);
    flame.renderOrder = 3;
    grp.add(flame);
    calls++; tris += 2;

    if (isHigh) {
      // Soft warm flickering hearth glow pool on the rug right in front of the fireplace (NO real-time light!)
      const gGeo = new T.PlaneGeometry(2.1, 2.3);
      gGeo.rotateX(-Math.PI / 2);
      const gMat = new T.ShaderMaterial({
        uniforms: { uLoopTime, uFinish },
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
        vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: `uniform float uLoopTime; uniform float uFinish; varying vec2 vUv;
          void main(){
            float d = length((vUv - vec2(0.05, 0.5)) * vec2(1.15, 1.55));
            float flick = 0.86 + 0.14 * sin(uLoopTime * 6.5) * cos(uLoopTime * 3.7);
            float a = (1.0 - smoothstep(0.0, 1.0, d)) * 0.22 * flick * uFinish;
            gl_FragColor = vec4(1.0, 0.82, 0.52, a);
          }`,
      });
      const glow = new T.Mesh(gGeo, gMat);
      glow.position.set(1.35, 0.012, 9.50);
      glow.renderOrder = 2;
      grp.add(glow);
      calls++; tris += 2;
    }

    return { group: grp, calls, tris, materials: isHigh ? 2 : 1 };
  }

  // ---------------------------------------------------------------- Window parallax (High: 3 Nano Banana layers; Phone: flat glass)
  const HUNT = { stickers: [], city: [], artieStill: false };
  const winLayers = [];
  let lastParallaxKey = 99999;

  function buildHighWindowParallax(farTex, streetTex, yardTex) {
    const grp = new T.Group();
    const prep = (t, alpha) => {
      t.encoding = T.sRGBEncoding;
      t.wrapS = T.RepeatWrapping;
      t.wrapT = T.ClampToEdgeWrapping;
      t.minFilter = T.LinearMipMapLinearFilter;
      t.magFilter = T.LinearFilter;
      t.anisotropy = 4;
      return new T.MeshBasicMaterial({ map: t, transparent: alpha, alphaTest: alpha ? 0.08 : 0, depthWrite: true });
    };
    const mats = [prep(farTex, false), prep(streetTex, true), prep(yardTex, true)];
    // Relative parallax factors from 04-atlas.png: 0.10 (far), 0.40 (street), 1.00 (near yard)
    const layers = [
      { mat: mats[0], off: 0.72, factor: 0.10, ro: -3 },
      { mat: mats[1], off: 0.52, factor: 0.40, ro: -2 },
      { mat: mats[2], off: 0.34, factor: 1.00, ro: -1 },
    ];
    // Mount cleanly behind both West windows (x < 0, spanning z=5.8..13.2) AND North desk window (z < 0, x=5.6..8.9)
    const banks = [
      { dir: 'W', w: 7.4, h: 1.55, cx: 0, cy: 1.60, cz: 9.50, spanU: 1.35 },
      { dir: 'N', w: 3.2, h: 1.55, cx: 7.25, cy: 1.60, cz: 0, spanU: 0.65 },
    ];
    let calls = 0, tris = 0;
    for (let li = 0; li < layers.length; li++) {
      const L = layers[li];
      for (let bi = 0; bi < banks.length; bi++) {
        const B = banks[bi];
        const geo = new T.PlaneGeometry(B.w, B.h);
        if (B.dir === 'W') {
          geo.rotateY(Math.PI / 2);
          geo.translate(-L.off, B.cy, B.cz);
        } else {
          geo.translate(B.cx, B.cy, -L.off);
        }
        const uvAttr = geo.attributes.uv;
        const baseU = bi * 0.35;
        uvAttr.setXY(0, baseU,           1);
        uvAttr.setXY(1, baseU + B.spanU, 1);
        uvAttr.setXY(2, baseU,           0);
        uvAttr.setXY(3, baseU + B.spanU, 0);
        uvAttr.needsUpdate = true;
        const m = new T.Mesh(geo, L.mat);
        m.renderOrder = L.ro;
        grp.add(m);
        HUNT.city.push(m);
        winLayers.push({ uvAttr, spanU: B.spanU, factor: L.factor, baseU });
        calls++; tris += 2;
      }
    }
    return { group: grp, calls, tris, materials: 3 };
  }

  // Calm neutral-white-balance Maple Hollow window panorama (2 draw calls, 1 material)
  function buildHighWindowPanorama(winTex) {
    const grp = new T.Group();
    winTex.encoding = T.sRGBEncoding;
    winTex.wrapS = T.RepeatWrapping;
    winTex.wrapT = T.ClampToEdgeWrapping;
    winTex.minFilter = T.LinearMipMapLinearFilter;
    winTex.magFilter = T.LinearFilter;
    winTex.anisotropy = 4;
    const mat = new T.MeshBasicMaterial({ map: winTex, depthWrite: true });
    const banks = [
      { dir: 'W', w: 7.4, h: 1.60, cx: 0, cy: 1.60, cz: 9.50, spanU: 1.35 },
      { dir: 'N', w: 3.2, h: 1.60, cx: 7.25, cy: 1.60, cz: 0, spanU: 0.65 },
    ];
    let calls = 0, tris = 0;
    for (let bi = 0; bi < banks.length; bi++) {
      const B = banks[bi];
      const geo = new T.PlaneGeometry(B.w, B.h);
      if (B.dir === 'W') {
        geo.rotateY(Math.PI / 2);
        geo.translate(-0.48, B.cy, B.cz);
      } else {
        geo.translate(B.cx, B.cy, -0.48);
      }
      const uvAttr = geo.attributes.uv;
      const baseU = bi * 0.30;
      uvAttr.setXY(0, baseU,           1);
      uvAttr.setXY(1, baseU + B.spanU, 1);
      uvAttr.setXY(2, baseU,           0);
      uvAttr.setXY(3, baseU + B.spanU, 0);
      uvAttr.needsUpdate = true;
      const m = new T.Mesh(geo, mat);
      m.renderOrder = -2;
      grp.add(m);
      HUNT.city.push(m);
      winLayers.push({ uvAttr, spanU: B.spanU, factor: 0.45, baseU });
      calls++; tris += 2;
    }
    return { group: grp, calls, tris, materials: 1 };
  }

  function updateWindowParallax(camX, camZ) {
    if (!winLayers.length) return;
    const shift = (yaw - 45) * 0.004 + (camX - 10) * 0.008 + (camZ - 7) * 0.006;
    if (Math.abs(shift - lastParallaxKey) < 0.0002) return;
    lastParallaxKey = shift;
    for (let i = 0; i < winLayers.length; i++) {
      const l = winLayers[i];
      const u0 = l.baseU + shift * l.factor * 0.35;
      const u1 = u0 + l.spanU;
      l.uvAttr.setXY(0, u0, 1);
      l.uvAttr.setXY(1, u1, 1);
      l.uvAttr.setXY(2, u0, 0);
      l.uvAttr.setXY(3, u1, 0);
      l.uvAttr.needsUpdate = true;
    }
  }

  // ---------------------------------------------------------------- Base scene & room shell
  function buildBaseScene() {
    renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(1);
    renderer.outputEncoding = T.sRGBEncoding;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    stage.appendChild(renderer.domElement);

    scene = new T.Scene();
    scene.background = new T.Color(P.navy);

    camera = new T.OrthographicCamera(-1, 1, 1, -1, 15, 130);

    // Exact Soft Clean 3D lighting from office: warm sun from above, cool floor bounce, 2048 Phone / 4096 High shadow map
    ambient = new T.AmbientLight(0xffffff, 0.22);
    scene.add(ambient);
    hemi = new T.HemisphereLight(col(P.paper), col(P.slateLight), 0.54);
    scene.add(hemi);

    const midX = 10, midZ = 7;
    sun = new T.DirectionalLight(0xfff4e0, 0.86);
    // Sun from West-North-West so crisp daytime sunlight streams through the west & north windows across the oak floor!
    sun.position.set(midX - 14, 24, midZ - 11);
    sun.target.position.set(midX, 0, midZ);
    sun.castShadow = true;
    currentShadowSize = state.quality === 'high' ? 4096 : 2048;
    sun.shadow.mapSize.set(currentShadowSize, currentShadowSize);
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.03;
    Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 16, bottom: -16, near: 6, far: 60 });
    scene.add(sun);
    scene.add(sun.target);

    // Lamp lighting (Claude, Dec 14, shared LightKit): a fixed pool of unshadowed point lights handed to the
    // lamps nearest Artie. Phone 3, High 8. The sun stays the only shadow caster. ?lights=off compares.
    if (LAMPS_ON && window.LightKit) {
      const warm = 0xffd49a, fire = 0xff8a3d, screen = 0x9fcfff, day = 0xdfeaff;
      lamps = LightKit.create(T, scene, [
        { kind: 'fire',   x: 0.75,  y: 0.55, z: 9.5,  color: fire,   intensity: 2.2, distance: 4.8, flicker: 1 },
        { kind: 'lamp',   x: 0.35,  y: 1.55, z: 11.05, color: warm,  intensity: 1.7, distance: 4.6 },
        { kind: 'lamp',   x: 0.9,   y: 1.05, z: 13.45, color: warm,  intensity: 1.4, distance: 3.6 },
        { kind: 'screen', x: 0.85,  y: 1.1,  z: 4.6,  color: screen, intensity: 1.3, distance: 3.6, flicker: 0.35 },
        { kind: 'screen', x: 7.25,  y: 1.15, z: 1.3,  color: screen, intensity: 1.1, distance: 3.0 },
        { kind: 'lamp',   x: 9.0,   y: 2.2,  z: 3.9,  color: warm,   intensity: 1.7, distance: 5.0 },
        { kind: 'lamp',   x: 13.05, y: 2.3,  z: 2.95, color: warm,   intensity: 1.7, distance: 5.0 },
        { kind: 'window', x: 3.1,   y: 1.6,  z: 0.7,  color: day,    intensity: 1.3, distance: 5.0 },
        { kind: 'window', x: 17.4,  y: 1.6,  z: 0.7,  color: day,    intensity: 1.3, distance: 5.0 },
      ], { pool: state.quality === 'high' ? 8 : 3 });
    }

    // Oak plank floor (20 x 14 m, repeating every 4 m per 04-atlas.png -> 5 x 3.5 repeats!)
    const floorGeo = new T.PlaneGeometry(ROOM.x1, ROOM.z1);
    floorGeo.rotateX(-Math.PI / 2);
    floorGeo.translate(ROOM.x1 * 0.5, 0, ROOM.z1 * 0.5);
    const floor = new T.Mesh(floorGeo, floorMat);
    floor.receiveShadow = true;
    floor.castShadow = false;
    scene.add(floor);
  }

  function buildRoomShell() {
    buildCollisions();
    const merger = makeMerger();
    const W = ROOM.x1, D = ROOM.z1, H = ROOM.h, wallT = 0.24;

    // 0. Floor slab plinth (well below y=0 so zero z-fighting!) + light perimeter rim strictly outside floor
    const slabW = W + wallT * 2 + 0.28;
    const slabD = D + wallT * 2 + 0.28;
    merger.addBox(slabW, 0.36, slabD, W * 0.5, -0.44, D * 0.5, 'mat_slate');
    const rimT = 0.14, rimH = 0.08, rimY = -0.08;
    merger.addBox(slabW + 0.04, rimH, rimT, W * 0.5, rimY, D + wallT + rimT * 0.5, 'mat_slab_edge');
    merger.addBox(slabW + 0.04, rimH, rimT, W * 0.5, rimY, -wallT - rimT * 0.5, 'mat_slab_edge');
    merger.addBox(rimT, rimH, D + wallT * 2, -wallT - rimT * 0.5, rimY, D * 0.5, 'mat_slab_edge');
    merger.addBox(rimT, rimH, D + wallT * 2, W + wallT + rimT * 0.5, rimY, D * 0.5, 'mat_slab_edge');

    // Outside porch doorstep pads at BACK (x=1.6..4.6) and FRONT (x=15.9..18.9) doors so Bills walk in cleanly!
    for (const d of DOORS) {
      merger.addBox(d.x1 - d.x0 + 0.4, 0.12, 1.45, d.cx, -0.12, -0.78, 'mat_slate_light');
      merger.addBox(d.x1 - d.x0 + 0.44, 0.04, 1.49, d.cx, -0.02, -0.78, 'mat_slab_edge', { outline: false });
    }

    // Helper: wall segment with warm cream plaster above, teal lower band (0..0.95 m), oak chair rail & baseboard!
    function addWallX(x0, x1, zCenter) {
      const len = x1 - x0, cx = (x0 + x1) * 0.5;
      merger.addBox(len, 0.11, wallT + 0.03, cx, 0, zCenter, 'mat_oak_dark', { outline: false });
      merger.addBox(len, 0.94, wallT, cx, 0, zCenter, 'mat_teal');
      merger.addBox(len, 0.06, wallT + 0.05, cx, 0.94, zCenter, 'mat_oak_hi');
      merger.addBox(len, H - 1.00, wallT, cx, 1.00, zCenter, 'mat_paper');
      merger.addBox(len, 0.07, wallT + 0.05, cx, H, zCenter, 'mat_oak_hi');
    }
    function addWallZ(z0, z1, xCenter) {
      const len = z1 - z0, cz = (z0 + z1) * 0.5;
      merger.addBox(wallT + 0.03, 0.11, len, xCenter, 0, cz, 'mat_oak_dark', { outline: false });
      merger.addBox(wallT, 0.94, len, xCenter, 0, cz, 'mat_teal');
      merger.addBox(wallT + 0.05, 0.06, len, xCenter, 0.94, cz, 'mat_oak_hi');
      merger.addBox(wallT, H - 1.00, len, xCenter, 1.00, cz, 'mat_paper');
      merger.addBox(wallT + 0.05, 0.07, len, xCenter, H, cz, 'mat_oak_hi');
    }

    // 1. NORTH WALL (z = 0, wall center at -wallT/2):
    //    Two 3 m door openings (BACK 1.6..4.6, FRONT 15.9..18.9, clear head 2.32 m) + Desk window (x=6.0..8.5, y=0.95..2.28)
    const nz = -wallT * 0.5;
    addWallX(-wallT, 1.6, nz);
    addWallX(4.6, 6.0, nz);
    // Desk window bay (x=6.0..8.5): sill below 0.95, header above 2.28, crisp mullions
    merger.addBox(2.5, 0.94, wallT, 7.25, 0, nz, 'mat_teal');
    merger.addBox(2.54, 0.06, wallT + 0.09, 7.25, 0.94, nz, 'mat_oak_hi');
    merger.addBox(2.5, H - 2.28, wallT, 7.25, 2.28, nz, 'mat_paper');
    merger.addBox(2.5, 0.07, wallT + 0.05, 7.25, H, nz, 'mat_oak_hi');
    merger.addBox(0.08, 1.28, wallT + 0.02, 7.25, 1.00, nz, 'mat_white', { outline: false });
    merger.addBox(2.48, 0.06, wallT + 0.02, 7.25, 1.62, nz, 'mat_white', { outline: false });
    addWallX(8.5, 15.9, nz);
    addWallX(18.9, W + wallT, nz);

    // Door frames (clear head 2.32 m) + open teal paneled doors swung outward so Bills stream through!
    for (const d of DOORS) {
      const len = d.x1 - d.x0;
      merger.addBox(len + 0.04, H - 2.32, wallT, d.cx, 2.32, nz, 'mat_paper');
      merger.addBox(len + 0.04, 0.07, wallT + 0.05, d.cx, H, nz, 'mat_oak_hi');
      merger.addBox(len + 0.16, 0.08, wallT + 0.06, d.cx, 2.28, nz, 'mat_oak');
      merger.addBox(0.08, 2.32, wallT + 0.06, d.x0 + 0.04, 0, nz, 'mat_oak');
      merger.addBox(0.08, 2.32, wallT + 0.06, d.x1 - 0.04, 0, nz, 'mat_oak');
      // Open teal door leaf swung cleanly outward beside west jamb (never blocks doorway!)
      merger.addBox(0.07, 2.26, 0.92, d.x0 + 0.06, 0.02, -0.62, 'mat_teal');
      merger.addBox(0.09, 0.68, 0.62, d.x0 + 0.06, 1.38, -0.62, 'mat_white', { outline: false });
    }

    // 2. WEST WALL (x = 0, wall center at -wallT/2):
    //    Two cozy living-room windows (z=6.2..7.9 and z=11.1..12.8, sill 0.95, head 2.28) flanking the fireplace!
    const wx = -wallT * 0.5;
    addWallZ(0.0, 6.2, wx);
    addWallZ(7.9, 11.1, wx);
    addWallZ(12.8, D + wallT, wx);
    for (const [za, zb] of [[6.2, 7.9], [11.1, 12.8]]) {
      const len = zb - za, cz = (za + zb) * 0.5;
      merger.addBox(wallT, 0.94, len, wx, 0, cz, 'mat_teal');
      merger.addBox(wallT + 0.09, 0.06, len + 0.04, wx, 0.94, cz, 'mat_oak_hi');
      merger.addBox(wallT, H - 2.28, len, wx, 2.28, cz, 'mat_paper');
      merger.addBox(wallT + 0.05, 0.07, len, wx, H, cz, 'mat_oak_hi');
      merger.addBox(wallT + 0.02, 1.28, 0.08, wx, 1.00, cz, 'mat_white', { outline: false });
      merger.addBox(wallT + 0.02, 0.06, len, wx, 1.62, cz, 'mat_white', { outline: false });
    }

    // 3. SOUTH & EAST CUTAWAY CURBS (near camera, low 0.20 m with light sage-slate cap)
    const curbH = 0.20;
    merger.addBox(W + wallT * 2, curbH, wallT, W * 0.5, 0, D + wallT * 0.5, 'mat_slate_light');
    merger.addBox(W + wallT * 2, 0.04, wallT + 0.04, W * 0.5, curbH, D + wallT * 0.5, 'mat_slab_edge');
    merger.addBox(wallT, curbH, D + wallT * 2, W + wallT * 0.5, 0, D * 0.5, 'mat_slate_light');
    merger.addBox(wallT + 0.04, 0.04, D + wallT * 2, W + wallT * 0.5, curbH, D * 0.5, 'mat_slab_edge');

    const built = merger.finalize(true);
    scene.add(built.group);

    // 1 floor + 2 shell (opaque+edges) = 3 base calls, 3 base materials (solidRoomMat, floorMat, edgeMat)
    baseRoomStats.calls = built.calls + 1;
    baseRoomStats.tris = built.tris + 2;
    baseRoomStats.materials = 3;
  }

  function extractGroups(root, keys) {
    const out = {};
    root.traverse(o => {
      if (!o.isMesh) return;
      for (let i = 0; i < keys.length; i++) {
        const k = keys[i];
        if (o.name.startsWith(k)) {
          if (!out[k]) out[k] = new T.Group();
          out[k].add(o.clone());
          break;
        }
      }
    });
    return out;
  }

  // Place all 17 furniture/breakable props + 3 extra plants + 3 photo ledges + 3 curtain sets at exact 00-layout.json coords!
  function populateProps(merger, groups, pfx) {
    const m4 = new T.Matrix4(), q = new T.Quaternion(), sc = new T.Vector3(1, 1, 1);
    const up = new T.Vector3(0, 1, 0), pv = new T.Vector3();
    function put(tag, x, y, z, ry, sx = 1, sy = 1, sz = 1) {
      const g = groups[pfx + '_' + tag];
      if (!g) return;
      if (KIT_ON && KIT_REPLACES.has(tag)) return;
      q.setFromAxisAngle(up, ry);
      sc.set(sx, sy, sz);
      m4.compose(pv.set(x, y, z), q, sc);
      merger.addObject(g, m4, { edgeAngle: 35 });
    }

    // 10 core props (+ 01b return, 09b island; 10b closet is mounted separately so it fades smoothly!)
    put('01a_sofa_long',   3.80,  0, 13.50, Math.PI);        // shortened x=1.8..5.8, faces North
    put('01b_sofa_return', 7.60,  0, 10.85, -Math.PI / 2);   // shortened z=9.0..12.7, faces West
    put('02_recliner',     2.375, 0,  9.475, Math.PI * 0.36);// angled inward toward coffee table
    put('03_tv_console',   0.24,  0,  4.60,  Math.PI / 2);   // West wall, faces East
    put('04_racing_rig',   2.80,  0,  4.80, -Math.PI / 2);   // faces West toward TV
    put('05_fireplace',    0.24,  0,  9.50,  Math.PI / 2);   // West wall, faces East
    put('06_desk_chair',   7.25,  0,  0.675, 0);             // North wall, faces South
    put('07_dining_set',   9.00,  0,  3.90,  0);             // Center north-mid
    put('08_fridge',      14.975, 0,  0.40,  0);             // North wall, faces South
    put('09_kitchen_run', 12.50,  0,  0.40,  0);             // North wall, faces South
    put('09b_island',     13.05,  0,  2.95,  0);             // Kitchen island
    put('10a_bench',      19.725, 0,  6.90, -Math.PI / 2);   // East wall, faces West

    // 4 breakables (11..14)
    put('11_coffee_table', 4.95,  0, 10.10,  0);
    put('12_floor_lamp',   0.24,  0, 11.04,  Math.PI / 2);
    put('13_basket_plant', 8.925, 0,  0.325, 0.4);
    put('14_end_tables',   0.90,  0, 13.50,  Math.PI);

    // Warmth of 01-wide.png (both tiers!): 3 extra potted plants + 3 photo ledges + curtains on all 3 windows!
    put('plant_med',   0.42, 0, 11.95, 0.6);
    put('plant_med',   0.44, 0,  2.55, 1.8);
    put('plant_med',   5.15, 0,  0.42, 2.5);
    put('photo_ledge', 0.10, 1.56,  0.85, Math.PI / 2);
    put('photo_ledge', 0.10, 1.98,  2.15, Math.PI / 2, 0.85, 1, 1);
    put('photo_ledge', 0.10, 1.62, 13.35, Math.PI / 2, 0.78, 1, 1);
    put('curtains',    0.04, 0.92,  7.05, Math.PI / 2, 0.92, 1, 1);
    put('curtains',    0.04, 0.92, 11.95, Math.PI / 2, 0.92, 1, 1);
    put('curtains',    7.25, 0.92,  0.04, 0,           1.28, 1, 1);
  }

  // Build fadeable tall hallway closet (10b at x=19.45..20.0, z=7.8..9.4, h=2.32) with its own fade material!
  function buildFadeCloset(groups, pfx) {
    const cMat = patchCleanFinish(new T.MeshToonMaterial({ vertexColors: true, gradientMap: toonSteps, transparent: false, opacity: 1.0 }), { crease: true, key: 'closet-' + pfx });
    const cEdge = new T.LineBasicMaterial({ color: col(P.navy), transparent: false, opacity: 1.0 });
    const cm = makeMerger(cMat, cEdge);
    const m4 = new T.Matrix4(), q = new T.Quaternion(), sc = new T.Vector3(1, 1, 1);
    q.setFromAxisAngle(new T.Vector3(0, 1, 0), -Math.PI / 2);
    m4.compose(new T.Vector3(19.725, 0, 8.60), q, sc);
    const g = groups[pfx + '_10b_closet'];
    if (g) cm.addObject(g, m4, { edgeAngle: 35 });
    const built = cm.finalize(true);
    return { group: built.group, mat: cMat, edgeMat: cEdge, calls: built.calls, tris: built.tris };
  }

  // Phone rugs: 1 merged vertex-colored mesh (0 extra textures, 1 draw call!) with crisp geometric inner border frames
  function buildPhoneRugs() {
    const m = makeMerger();
    // 15. Living rug (x=1.6..7.4, z=8.6..13.5) — teal base + sage border frame
    m.addBox(5.80, 0.006, 4.90, 4.50, 0.002, 11.05, 'mat_teal', { outline: false, noCrease: true });
    m.addBox(5.36, 0.004, 0.14, 4.50, 0.006,  8.86, 'mat_sage', { outline: false, noCrease: true });
    m.addBox(5.36, 0.004, 0.14, 4.50, 0.006, 13.24, 'mat_sage', { outline: false, noCrease: true });
    m.addBox(0.14, 0.004, 4.46, 1.86, 0.006, 11.05, 'mat_sage', { outline: false, noCrease: true });
    m.addBox(0.14, 0.004, 4.46, 7.14, 0.006, 11.05, 'mat_sage', { outline: false, noCrease: true });
    // 16. Dining rug (x=7.4..10.6, z=2.3..5.5) — warm khaki + cream border
    m.addBox(3.20, 0.006, 3.20, 9.00, 0.002, 3.90, 'mat_oak_hi', { outline: false, noCrease: true });
    m.addBox(2.86, 0.004, 0.10, 9.00, 0.006, 2.52, 'mat_paper',  { outline: false, noCrease: true });
    m.addBox(2.86, 0.004, 0.10, 9.00, 0.006, 5.28, 'mat_paper',  { outline: false, noCrease: true });
    m.addBox(0.10, 0.004, 2.86, 7.62, 0.006, 3.90, 'mat_paper',  { outline: false, noCrease: true });
    m.addBox(0.10, 0.004, 2.86,10.38, 0.006, 3.90, 'mat_paper',  { outline: false, noCrease: true });
    // 17. Kitchen runner (x=10.85..14.50, z=1.05..2.20) — cream + russet stripe border
    m.addBox(3.65, 0.006, 1.15, 12.675, 0.002, 1.625, 'mat_cream',  { outline: false, noCrease: true });
    m.addBox(3.38, 0.004, 0.07, 12.675, 0.006, 1.18,  'mat_russet', { outline: false, noCrease: true });
    m.addBox(3.38, 0.004, 0.07, 12.675, 0.006, 2.07,  'mat_russet', { outline: false, noCrease: true });
    return m.finalize(false);
  }

  // High rugs: 3 textured Nano Banana 3 seamless woven rug meshes (3 draw calls, 3 materials)
  function buildHighRugs(livTex, dinTex, runTex) {
    const grp = new T.Group();
    const specs = [
      { tex: livTex, x: 4.50,   z: 11.05, w: 5.80, d: 4.90, rx: 2.9, rz: 2.45 },
      { tex: dinTex, x: 9.00,   z: 3.90,  w: 3.20, d: 3.20, rx: 1.6, rz: 1.60 },
      { tex: runTex, x: 12.675, z: 1.625, w: 3.65, d: 1.15, rx: 1.85, rz: 0.60 },
    ];
    for (const s of specs) {
      s.tex.encoding = T.sRGBEncoding;
      s.tex.wrapS = s.tex.wrapT = T.RepeatWrapping;
      s.tex.repeat.set(s.rx, s.rz);
      s.tex.anisotropy = 4;
      const mat = patchCleanFinish(new T.MeshToonMaterial({ map: s.tex, gradientMap: toonSteps }), { key: 'hi-rug-' + s.w });
      const geo = new T.PlaneGeometry(s.w, s.d);
      geo.rotateX(-Math.PI / 2);
      const mesh = new T.Mesh(geo, mat);
      mesh.position.set(s.x, 0.005, s.z);
      mesh.receiveShadow = true;
      grp.add(mesh);
    }
    return { group: grp, calls: 3, tris: 6, materials: 3 };
  }

  // High Part E: soft navy contact-shadow pools under every prop + daytime window sunlight patches (2 draw calls, 0 lights!)
  function buildHighContactAndSun() {
    const grp = new T.Group();
    // 1. Contact pools + subtle geometric ceiling-light pendant ring shadows on the floor!
    const cPos = [], cUv = [];
    for (let i = 0; i < COLLIDERS.length; i++) {
      const b = COLLIDERS[i];
      const cx = b.x + b.w * 0.5, cz = b.y + b.d * 0.5;
      const hw = b.w * 0.5 + 0.22, hd = b.d * 0.5 + 0.22, y = 0.004;
      const pts = [[cx - hw, y, cz - hd, 0, 0], [cx + hw, y, cz - hd, 1, 0], [cx + hw, y, cz + hd, 1, 1], [cx - hw, y, cz + hd, 0, 1]];
      for (const k of [0, 2, 1, 0, 3, 2]) { cPos.push(pts[k][0], pts[k][1], pts[k][2]); cUv.push(pts[k][3], pts[k][4]); }
    }
    const cGeo = new T.BufferGeometry();
    cGeo.setAttribute('position', new T.Float32BufferAttribute(cPos, 3));
    cGeo.setAttribute('uv', new T.Float32BufferAttribute(cUv, 2));
    const cMat = new T.ShaderMaterial({
      uniforms: { uFinish },
      transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform float uFinish; varying vec2 vUv;
        void main(){
          vec2 p = abs(vUv - 0.5) * 2.0;
          float d = length(max(p - vec2(0.46), 0.0)) / 0.54;
          float a = (1.0 - smoothstep(0.0, 1.0, d)) * 0.28 * uFinish;
          gl_FragColor = vec4(0.04, 0.06, 0.15, a);
        }`,
    });
    const cMesh = new T.Mesh(cGeo, cMat);
    cMesh.renderOrder = 0;
    grp.add(cMesh);

    // 1b. Ceiling-light fixture shadow on the open floor (dining chandelier & SE living ceiling fan/pendant shadow, 1 call!)
    const ceilPos = [], ceilUv = [];
    for (const [cx, cz, rad] of [[13.2, 8.6, 2.3], [9.0, 4.4, 1.75]]) {
      const y = 0.006;
      const pts = [[cx - rad, y, cz - rad, 0, 0], [cx + rad, y, cz - rad, 1, 0], [cx + rad, y, cz + rad, 1, 1], [cx - rad, y, cz + rad, 0, 1]];
      for (const k of [0, 2, 1, 0, 3, 2]) { ceilPos.push(pts[k][0], pts[k][1], pts[k][2]); ceilUv.push(pts[k][3], pts[k][4]); }
    }
    const ceilGeo = new T.BufferGeometry();
    ceilGeo.setAttribute('position', new T.Float32BufferAttribute(ceilPos, 3));
    ceilGeo.setAttribute('uv', new T.Float32BufferAttribute(ceilUv, 2));
    const ceilMat = new T.ShaderMaterial({
      uniforms: { uFinish },
      transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform float uFinish; varying vec2 vUv;
        void main(){
          vec2 p = (vUv - 0.5) * 2.0;
          float r = length(p);
          // Crisp ring canopy + 4 soft spoke bars of an overhead ceiling light fixture
          float hub = 1.0 - smoothstep(0.14, 0.22, r);
          float ring = smoothstep(0.56, 0.62, r) * (1.0 - smoothstep(0.70, 0.78, r));
          float spoke = (1.0 - smoothstep(0.05, 0.10, min(abs(p.x), abs(p.y)))) * step(r, 0.68);
          float mask = clamp(hub * 0.65 + ring * 0.85 + spoke * 0.55, 0.0, 1.0);
          float a = mask * 0.13 * uFinish;
          gl_FragColor = vec4(0.06, 0.09, 0.20, a);
        }`,
    });
    const ceilMesh = new T.Mesh(ceilGeo, ceilMat);
    ceilMesh.renderOrder = 0;
    // Removed Dec 14 (Rami): with no fixture overhead, the ring read as a stain on the floor. Real lamp light comes from LightKit now.
    void ceilMesh;

    // 2. Flat daytime sunlight shafts streaming diagonally from the 2 West windows and 1 North window!
    const sPos = [], sUv = [];
    const addBeam = (x0, z0, x1, z1, dx, dz) => {
      const y = 0.008;
      const pts = [[x0, y, z0, 0, 0], [x1, y, z1, 1, 0], [x1 + dx, y, z1 + dz, 1, 1], [x0 + dx, y, z0 + dz, 0, 1]];
      for (const k of [0, 2, 1, 0, 3, 2]) { sPos.push(pts[k][0], pts[k][1], pts[k][2]); sUv.push(pts[k][3], pts[k][4]); }
    };
    addBeam(0.15, 6.25,  0.15, 7.85,  3.1, 2.3);  // West window 1 (between TV and fireplace)
    addBeam(0.15, 11.15, 0.15, 12.75, 2.9, 2.1);  // West window 2 (south of fireplace)
    addBeam(6.05, 0.15,  8.45, 0.15,  2.5, 2.9);  // North desk window
    const sGeo = new T.BufferGeometry();
    sGeo.setAttribute('position', new T.Float32BufferAttribute(sPos, 3));
    sGeo.setAttribute('uv', new T.Float32BufferAttribute(sUv, 2));
    const sMat = new T.ShaderMaterial({
      uniforms: { uFinish },
      transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform float uFinish; varying vec2 vUv;
        void main(){
          float side = smoothstep(0.0, 0.08, vUv.x) * smoothstep(1.0, 0.92, vUv.x);
          float along = smoothstep(0.0, 0.12, vUv.y) * (1.0 - smoothstep(0.55, 1.0, vUv.y));
          // Crisp mullion shadow cross in center of pane
          float mul = 1.0 - 0.35 * (step(0.47, vUv.x) * step(vUv.x, 0.53) + step(0.45, vUv.y) * step(vUv.y, 0.51));
          float a = side * along * max(0.4, mul) * 0.15 * mix(0.6, 1.0, uFinish);
          gl_FragColor = vec4(1.0, 0.98, 0.90, a);
        }`,
    });
    const sMesh = new T.Mesh(sGeo, sMat);
    sMesh.renderOrder = 1;
    grp.add(sMesh);

    return { group: grp, calls: 2, tris: (cPos.length + sPos.length) / 9, materials: 2 };
  }

  // Phone flat window glass (1 draw call, 0 textures!)
  function buildPhoneWindowGlass() {
    const pos = [];
    const addPane = (w, h, x, y, z, rotY) => {
      const g = new T.PlaneGeometry(w, h);
      if (rotY) g.rotateY(rotY);
      g.translate(x, y, z);
      const p = g.attributes.position, idx = g.index;
      for (let k = 0; k < idx.count; k++) { const i = idx.getX(k); pos.push(p.getX(i), p.getY(i), p.getZ(i)); }
      g.dispose();
    };
    addPane(1.70, 1.34, -0.14, 1.62,  7.05, Math.PI / 2);
    addPane(1.70, 1.34, -0.14, 1.62, 11.95, Math.PI / 2);
    addPane(2.50, 1.34,  7.25, 1.62, -0.14, 0);
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    const mat = new T.MeshBasicMaterial({ color: col(P.glass) });
    const mesh = new T.Mesh(geo, mat);
    return { mesh, calls: 1, tris: pos.length / 9, materials: 1 };
  }

  // ---------------------------------------------------------------- Lazy Phone / High tier builder (Phone NEVER loads High files!)
  const PROP_TAGS = [
    '01a_sofa_long', '01b_sofa_return', '02_recliner', '03_tv_console', '04_racing_rig',
    '05_fireplace', '06_desk_chair', '07_dining_set', '08_fridge', '09_kitchen_run', '09b_island',
    '10a_bench', '10b_closet', '11_coffee_table', '12_floor_lamp', '13_basket_plant', '14_end_tables',
    'plant_med', 'photo_ledge', 'curtains',
  ];

  // One painted mesh (one atlas, one material) + one navy outline pass for the whole living-room kit: 2 draw calls.
  function buildLivingRoomKit(gltf, key) {
    const pos = [], nor = [], uv = [], edges = [];
    const v = new T.Vector3(), n = new T.Vector3(), nm = new T.Matrix3();
    let atlas = null;
    gltf.scene.updateMatrixWorld(true);
    gltf.scene.traverse(o => {
      if (!o.isMesh) return;
      if (!atlas && o.material && o.material.map) atlas = o.material.map;
      const g = o.geometry, P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, I = g.index;
      nm.getNormalMatrix(o.matrixWorld);
      const cnt = I ? I.count : P.count;
      for (let k = 0; k < cnt; k++) {
        const i = I ? I.getX(k) : k;
        v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld); pos.push(v.x, v.y, v.z);
        n.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); nor.push(n.x, n.y, n.z);
        if (U) uv.push(U.getX(i), U.getY(i)); else uv.push(0, 0);
      }
      const eg = new T.EdgesGeometry(g, 35), ep = eg.attributes.position;
      for (let i = 0; i < ep.count; i++) { v.fromBufferAttribute(ep, i).applyMatrix4(o.matrixWorld); edges.push(v.x, v.y, v.z); }
      eg.dispose();
    });
    if (atlas) { atlas.encoding = T.sRGBEncoding; atlas.anisotropy = 4; }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    const mat = patchCleanFinish(new T.MeshToonMaterial({ map: atlas, gradientMap: toonSteps }), { key: 'lr-kit-' + key });
    const mesh = new T.Mesh(geo, mat);
    mesh.castShadow = true; mesh.receiveShadow = true;
    const eGeo = new T.BufferGeometry();
    eGeo.setAttribute('position', new T.Float32BufferAttribute(edges, 3));
    const lines = new T.LineSegments(eGeo, edgeMat);
    const group = new T.Group();
    group.add(mesh, lines);
    return { group, calls: 2, tris: Math.round(pos.length / 9), materials: 1 };
  }

  async function ensureQuality(q) {
    if (qualityGroups[q]) return qualityGroups[q];
    const loader = new T.GLTFLoader();
    const texLoader = new T.TextureLoader();
    const loadGLB = url => new Promise((ok, fail) => loader.load(url, ok, undefined, fail));
    const loadTex = url => new Promise((ok, fail) => texLoader.load(url, ok, undefined, fail));

    if (q === 'phone') {
      // Phone downloads ONLY 3 files (+ kit): house-props-phone.glb, phone/oak.png, phone/decals.png!
      const [propsGltf, oakTex, decalTex, kitGltf] = await Promise.all([
        loadGLB('models/house-props-phone.glb?v=2'),
        loadTex('textures/phone/oak.png?v=3'),
        loadTex(ART_OLD ? 'textures/phone/decals-old.png?v=3' : 'textures/phone/decals.png?v=5'),
        KIT_ON ? loadGLB('models/living-room-kit-phone.glb?v=1') : Promise.resolve(null),
      ]);
      oakTex.encoding = T.sRGBEncoding;
      oakTex.wrapS = oakTex.wrapT = T.RepeatWrapping;
      oakTex.repeat.set(ROOM.x1 / 4.0, ROOM.z1 / 4.0);
      oakTex.anisotropy = 4;
      phoneOakTex = oakTex;

      const grp = new T.Group();
      const keys = PROP_TAGS.map(k => 'ph_' + k);
      const groups = extractGroups(propsGltf.scene, keys);
      const merger = makeMerger();
      populateProps(merger, groups, 'ph');
      const built = merger.finalize(true);
      grp.add(built.group);

      const kit = kitGltf ? buildLivingRoomKit(kitGltf, 'ph') : { calls: 0, tris: 0, materials: 0 };
      if (kit.group) grp.add(kit.group);

      const closet = buildFadeCloset(groups, 'ph');
      grp.add(closet.group);
      closetRefs.phone = closet;

      const rugs = buildPhoneRugs();
      grp.add(rugs.group);

      const glass = buildPhoneWindowGlass();
      grp.add(glass.mesh);
      HUNT.city.push(glass.mesh);

      const decals = ART_OLD ? buildDecalMesh(decalTex, false) : buildHouseArtMesh(decalTex, false);
      grp.add(decals.mesh);
      HUNT.stickers.push(decals.mesh);

      const fire = buildFireplaceGlow(false);
      grp.add(fire.group);

      grp.visible = false;
      scene.add(grp);
      qualityGroups.phone = grp;
      qualityStats.phone = {
        calls: built.calls + kit.calls + closet.calls + rugs.calls + glass.calls + 1 + fire.calls,
        tris: built.tris + kit.tris + closet.tris + rugs.tris + glass.tris + decals.tris + fire.tris,
        extraMats: 2 + kit.materials + glass.materials + 1 + fire.materials, // unchanged: 0 extra draw calls or materials!
        mb: KIT_ON ? (ART_OLD ? '4.33' : '4.56') : (ART_OLD ? '1.70' : '2.05'),
        objects: ART_OLD ? 44 : 84,
      };
      return grp;
    } else {
      const [propsGltf, oakTex, livTex, dinTex, runTex, fabTex, decTex, richTex, farTex, strTex, yrdTex, kitGltf] = await Promise.all([
        loadGLB('models/house-props-high.glb?v=3'),
        loadTex('textures/high/oak.jpg?v=3'),
        loadTex('textures/high/living.jpg?v=3'),
        loadTex('textures/high/dining.jpg?v=3'),
        loadTex('textures/high/runner.jpg?v=3'),
        loadTex('textures/high/fabric.jpg?v=3'),
        ART_OLD ? loadTex('textures/high/decals.png?v=3') : loadTex('textures/high/house-art.png?v=2'),
        ART_OLD ? loadTex('textures/high/rich-signs.png?v=3') : Promise.resolve(null),
        loadTex('textures/high/far-trees-sky.png?v=1'),
        ART_OLD ? loadTex('textures/high/street.png?v=3') : loadTex('textures/high/window-street.png?v=1'),
        loadTex('textures/high/near-yard.png?v=3'),
        KIT_ON ? loadGLB('models/living-room-kit-high.glb?v=1') : Promise.resolve(null),
      ]);
      oakTex.encoding = T.sRGBEncoding;
      oakTex.wrapS = oakTex.wrapT = T.RepeatWrapping;
      oakTex.repeat.set(ROOM.x1 / 4.0, ROOM.z1 / 4.0);
      oakTex.anisotropy = 4;
      highOakTex = oakTex;
      uHighOakTex.value = oakTex;

      fabTex.encoding = T.sRGBEncoding;
      fabTex.wrapS = fabTex.wrapT = T.RepeatWrapping;
      fabTex.anisotropy = 4;
      uHighFabricTex.value = fabTex;

      const grp = new T.Group();
      const keys = PROP_TAGS.map(k => 'hi_' + k).concat(['hi_clutter_pack', 'hi_arch_trim']);
      const groups = extractGroups(propsGltf.scene, keys);
      const merger = makeMerger();
      populateProps(merger, groups, 'hi');
      const idM4 = new T.Matrix4();
      if (groups.hi_clutter_pack) merger.addObject(groups.hi_clutter_pack, idM4, { edgeAngle: 38 });
      if (groups.hi_arch_trim)    merger.addObject(groups.hi_arch_trim,    idM4, { edgeAngle: 38 });
      const built = merger.finalize(true);
      grp.add(built.group);

      const kit = kitGltf ? buildLivingRoomKit(kitGltf, 'hi') : { calls: 0, tris: 0, materials: 0 };
      if (kit.group) grp.add(kit.group);

      const closet = buildFadeCloset(groups, 'hi');
      grp.add(closet.group);
      closetRefs.high = closet;

      const rugs = buildHighRugs(livTex, dinTex, runTex);
      grp.add(rugs.group);

      const win = buildHighWindowParallax(farTex, strTex, yrdTex);
      grp.add(win.group);

      let artCalls = 0, artTris = 0, artMats = 0;
      if (ART_OLD) {
        const decals = buildDecalMesh(decTex, true);
        grp.add(decals.mesh);
        HUNT.stickers.push(decals.mesh);
        const richSigns = buildHighRichSigns(richTex);
        grp.add(richSigns.mesh);
        HUNT.stickers.push(richSigns.mesh);
        artCalls = 2; artTris = decals.tris + richSigns.tris; artMats = 2;
      } else {
        const art = buildHouseArtMesh(decTex, true);
        grp.add(art.mesh);
        HUNT.stickers.push(art.mesh);
        const frames = buildHighFrameGeometry(art.framed);
        grp.add(frames.group);
        HUNT.stickers.push(frames.group);
        artCalls = 1 + frames.calls;
        artTris = art.tris + frames.tris;
        artMats = 1 + frames.materials;
      }

      const fire = buildFireplaceGlow(true);
      grp.add(fire.group);

      const hiFX = buildHighContactAndSun();
      grp.add(hiFX.group);

      grp.visible = false;
      scene.add(grp);
      qualityGroups.high = grp;
      qualityStats.high = {
        calls: built.calls + kit.calls + closet.calls + rugs.calls + win.calls + artCalls + fire.calls + hiFX.calls,
        tris: built.tris + kit.tris + closet.tris + rugs.tris + win.tris + artTris + fire.tris + hiFX.tris,
        extraMats: 2 + kit.materials + rugs.materials + win.materials + artMats + fire.materials + hiFX.materials,
        mb: KIT_ON ? (ART_OLD ? '21.3' : '22.5') : (ART_OLD ? '10.2' : '11.8'),
        objects: ART_OLD ? 88 : 120,
      };
      return grp;
    }
  }

  function updateBudgetNote() {
    const q = state.quality;
    const qs = qualityStats[q];
    if (!qs) return;
    roomMetrics.calls = baseRoomStats.calls + qs.calls;
    roomMetrics.tris = baseRoomStats.tris + qs.tris;
    roomMetrics.materials = baseRoomStats.materials + qs.extraMats;
    roomMetrics.objects = qs.objects;
    const label = q === 'high' ? 'High (desktop)' : 'Phone';
    const lim = q === 'high' ? 'limit 60 / 600k / 25 MB' : 'limit 30 / 150k / 12 / 5 MB';
    budgetNote.innerHTML =
      `<b>Room budget (${label}):</b> ${roomMetrics.calls} draw calls · ` +
      `${roomMetrics.tris.toLocaleString()} triangles · ` +
      `${roomMetrics.materials} materials · ${qs.mb} MB room kit (${lim}).`;
  }

  function setShadowResolution(size) {
    if (!sun || currentShadowSize === size) return;
    currentShadowSize = size;
    sun.shadow.mapSize.set(size, size);
    if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
  }

  async function applyQuality(q, isStartup) {
    if (switchingQuality) return;
    switchingQuality = true;
    const qBtns = $$('[data-quality]');
    qBtns.forEach(b => b.disabled = true);
    try {
      if (!qualityGroups[q] && !isStartup) {
        mStatus.textContent = q === 'high' ? 'Loading High house...' : 'Loading Phone house...';
      }
      await ensureQuality(q);
      state.quality = q;
      press('[data-quality]', 'quality', state.quality);
      const isHigh = q === 'high';
      uHighBoost.value = isHigh ? 1.0 : 0.0;
      const wantOak = isHigh ? highOakTex : phoneOakTex;
      if (wantOak && floorMat.map !== wantOak) {
        floorMat.map = wantOak;
        floorMat.needsUpdate = true;
      }
      setShadowResolution(isHigh ? 4096 : 2048);
      if (lamps) lamps.setPool(isHigh ? 8 : 3); // light count changes only here, then compile below
      if (qualityGroups.phone) qualityGroups.phone.visible = !isHigh;
      if (qualityGroups.high)  qualityGroups.high.visible  = isHigh;
      updateBudgetNote();
      if (!isStartup) {
        renderer.compile(scene, camera);
        draw();
      }
    } finally {
      switchingQuality = false;
      qBtns.forEach(b => b.disabled = false);
    }
  }

  // ---------------------------------------------------------------- Characters (Artie v07 unchanged + Swarm Bill)
  const M = { artie: null, mixer: null, acts: {}, act: null, swarm: null, swarmTime: { value: 0 }, swarmMode: { value: 1 }, swarmScale: 1 };
  const hero = { x: 10.2, z: 7.4, face: 0.6 };
  const MAX_BILLS = 300;
  const bills = [];
  const dummy = new T.Object3D();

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

  function placeArtie(gltf) {
    const a = gltf.scene;
    const box = new T.Box3().setFromObject(a);
    a.scale.setScalar(ARTIE_H / (box.max.y - box.min.y));
    a.traverse(o => {
      if (!o.isMesh) return;
      o.castShadow = true;
      o.receiveShadow = false;
      o.frustumCulled = false;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      mats.forEach(m => { if (m.map) m.map.encoding = T.sRGBEncoding; });
      const isBody = o.name === 'Artie_RigidBody';
      const toon = mats.map((m, idx) => patchCleanFinish(toonOf(m, { skinning: !!o.isSkinnedMesh }), {
        rim: true,
        artieTie: isBody,
        key: 'artie-' + (isBody ? 'body-' : '') + (o.isSkinnedMesh ? 's' : 'r') + (m.map ? 'm' : 'c') + idx,
      }));
      o.material = Array.isArray(o.material) ? toon : toon[0];
    });
    scene.add(a);
    M.artie = a;
    M.mixer = new T.AnimationMixer(a);
    for (const c of gltf.animations) M.acts[c.name] = M.mixer.clipAction(c);
  }

  function makeSwarm(src) {
    let mesh = null;
    src.traverse(o => { if (o.isMesh && !mesh) mesh = o; });
    const geo = mesh.geometry.clone();
    const phase = new Float32Array(MAX_BILLS);
    for (let i = 0; i < MAX_BILLS; i++) phase[i] = Math.random();
    geo.setAttribute('aBillPhase', new T.InstancedBufferAttribute(phase, 1));
    const u = { time: M.swarmTime, mode: M.swarmMode };
    const mat = patchCleanFinish(BillSwarmMotion.makeMaterial(T, new T.MeshToonMaterial({
      vertexColors: true,
      side: T.DoubleSide,
      gradientMap: toonSteps,
    }), u), { rim: true, paperSheen: true, billFlutter: true, key: 'bill-swarm-mh-v1' });
    const im = new T.InstancedMesh(geo, mat, MAX_BILLS);
    im.customDepthMaterial = BillSwarmMotion.makeMaterial(T, new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }), u);
    const box = new T.Box3().setFromBufferAttribute(geo.attributes.position);
    M.swarmScale = BILL_H / (box.max.y - box.min.y);
    im.count = 0;
    im.castShadow = true;
    im.receiveShadow = false;
    im.frustumCulled = false;
    scene.add(im);
    M.swarm = im;
  }

  function loadModels() {
    const gltfLoader = new T.GLTFLoader();
    const got = {};
    const tierBytes = state.quality === 'high' ? 10200000 : 1200000;
    const total = tierBytes + 15310492 + 38120;
    const note = () => {
      const mb = Object.values(got).reduce((a, b) => a + b, 0) / 1048576;
      const msg = `Getting ready... (${mb.toFixed(1)} of ${(total / 1048576).toFixed(1)} MB)`;
      mStatus.textContent = msg;
      if (curtain) curtain.textContent = msg;
    };
    const loadGLB = (url, key) => new Promise((ok, fail) => gltfLoader.load(url, ok, e => { got[key] = e.loaded; note(); }, fail));

    return Promise.all([
      loadGLB('../stress-3d/models/artie.glb', 'artie'),
      loadGLB('../stress-3d/models/bill-swarm.glb', 'bill'),
    ]).then(async ([artie, bill]) => {
      buildRoomShell();
      placeArtie(artie);
      makeSwarm(bill.scene);
      await applyQuality(state.quality, true);
    });
  }

  // Exact office warm-up including Claude's newest [300, 150, 50, 16] Bill-count prewarm behind "Getting ready..."
  async function warmUp() {
    if (curtain) curtain.textContent = 'Getting ready...';
    mStatus.textContent = 'Getting ready...';
    const nextFrame = () => new Promise(r => requestAnimationFrame(r));

    resize();
    spawn(MAX_BILLS);
    aim();
    renderer.compile(scene, camera);

    const idleClip = M.acts.Idle || Object.values(M.acts)[0];
    const walkClip = M.acts.Walking || M.acts.Running || idleClip;

    if (idleClip) { idleClip.reset().play(); M.act = 'Idle'; }
    for (let i = 0; i < 6; i++) {
      step(0.016);
      if (M.mixer) M.mixer.update(0.016);
      M.swarmTime.value += 0.016;
      draw();
      await nextFrame();
    }

    if (walkClip && walkClip !== idleClip) {
      walkClip.reset().play();
      if (idleClip) idleClip.crossFadeTo(walkClip, 0.2, false);
      M.act = M.acts.Walking ? 'Walking' : 'Running';
    }
    for (let i = 0; i < 5; i++) {
      step(0.016);
      if (M.mixer) M.mixer.update(0.016);
      M.swarmTime.value += 0.016;
      draw();
      await nextFrame();
    }

    state.zoom = 'wide';
    resize();
    for (let i = 0; i < 2; i++) {
      yaw = 45 + i * 5;
      draw();
      await nextFrame();
    }

    yaw = 45; yawGoal = 45;
    state.zoom = 'close';
    hero.x = 10.2; hero.z = 7.4; hero.face = 0.6;
    if (idleClip) {
      if (M.mixer) M.mixer.stopAllAction();
      idleClip.reset().play();
      M.act = 'Idle';
      if (M.mixer) M.mixer.update(0.016);
    }
    spawn(state.n);
    resize();
    draw();
    await nextFrame();

    const settle = async ms => {
      const t0 = performance.now();
      while (performance.now() - t0 < ms) {
        step(1 / 60);
        animate(1 / 60);
        draw();
        await nextFrame();
      }
    };
    const startN = state.n;
    for (const n of [300, 150, 50, 16]) {
      spawn(n);
      await settle(1200);
    }
    spawn(startN);
    await settle(1500);
  }

  // ---------------------------------------------------------------- Zero-allocation swarm simulation
  function mulberry(seed) {
    return () => {
      seed |= 0; seed = seed + 0x6D2B79F5 | 0;
      let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  const BILL_R = 0.22, HERO_R = 0.30;

  // Flat typed-array spatial grid covering [-1..21] x [-2..15] in 0.5 m cells (zero GC!)
  const GRID_CELL = 0.5;
  const GRID_X0 = -1, GRID_Z0 = -2;
  const GRID_W = 46, GRID_H = 36;
  const gridHead = new Int16Array(GRID_W * GRID_H);
  const gridNext = new Int16Array(MAX_BILLS);

  function spawn(n) {
    const rnd = mulberry(459);
    bills.length = 0;
    // Seed initial wave pouring in from just outside the two 3 m north doors (x=3.1 and x=17.4) + room lanes
    let tries = 0;
    while (bills.length < n && tries++ < 30000) {
      let x, z;
      if (bills.length < Math.min(n, 28) && tries < 600) {
        const door = DOORS[bills.length & 1];
        x = door.cx + (rnd() - 0.5) * 2.2;
        z = -0.8 + rnd() * 2.8;
      } else {
        x = bounds.x0 + rnd() * (bounds.x1 - bounds.x0);
        z = 0.4 + rnd() * (bounds.z1 - 0.4);
      }
      if (Math.hypot(x - hero.x, z - hero.z) < 3.4 || !free(x, z, BILL_R)) continue;
      let clash = false;
      if (tries < 24000) {
        for (let i = 0; i < bills.length; i++) {
          if (Math.abs(bills[i].x - x) < 0.44 && Math.abs(bills[i].z - z) < 0.44) { clash = true; break; }
        }
      }
      if (clash) continue;
      bills.push({ x, z });
    }
    if (M.swarm) M.swarm.count = bills.length;
  }

  function step(dt) {
    const v = readInput();
    if (v.x || v.z) {
      move(hero, HERO_R, v.x * HERO_SPEED * dt, v.z * HERO_SPEED * dt, false);
      hero.face = Math.atan2(v.x, v.z);
    }
    const len = bills.length;
    if (!len) return;

    gridHead.fill(-1);
    for (let i = 0; i < len; i++) {
      const b = bills[i];
      let gx = ((b.x - GRID_X0) / GRID_CELL) | 0;
      let gz = ((b.z - GRID_Z0) / GRID_CELL) | 0;
      if (gx < 0) gx = 0; else if (gx >= GRID_W) gx = GRID_W - 1;
      if (gz < 0) gz = 0; else if (gz >= GRID_H) gz = GRID_H - 1;
      const cell = gz * GRID_W + gx;
      gridNext[i] = gridHead[cell];
      gridHead[cell] = i;
    }

    const stepDist = BILL_SPEED * dt;
    for (let i = 0; i < len; i++) {
      const b = bills[i];
      let dx = hero.x - b.x, dz = hero.z - b.z;
      const d = Math.hypot(dx, dz);
      if (d > 0.65) { dx /= d; dz /= d; } else { dx = 0; dz = 0; }

      let gx = ((b.x - GRID_X0) / GRID_CELL) | 0;
      let gz = ((b.z - GRID_Z0) / GRID_CELL) | 0;
      const xMin = gx > 0 ? gx - 1 : 0, xMax = gx < GRID_W - 1 ? gx + 1 : GRID_W - 1;
      const zMin = gz > 0 ? gz - 1 : 0, zMax = gz < GRID_H - 1 ? gz + 1 : GRID_H - 1;

      for (let cz = zMin; cz <= zMax; cz++) {
        const row = cz * GRID_W;
        for (let cx = xMin; cx <= xMax; cx++) {
          let j = gridHead[row + cx];
          while (j !== -1) {
            if (j !== i) {
              const o = bills[j];
              const ex = b.x - o.x, ez = b.z - o.z;
              const e2 = ex * ex + ez * ez;
              if (e2 > 1e-6 && e2 < 0.2025) {
                const inv = 0.8 / Math.sqrt(e2);
                dx += ex * inv;
                dz += ez * inv;
              }
            }
            j = gridNext[j];
          }
        }
      }
      const m = Math.hypot(dx, dz) || 1;
      move(b, BILL_R, (dx / m) * stepDist, (dz / m) * stepDist, true);
    }
  }

  // ---------------------------------------------------------------- Camera and render loop
  const EL = 35 * Math.PI / 180;
  const COS_EL_60 = Math.cos(EL) * 60;
  const SIN_EL_60 = Math.sin(EL) * 60;

  function aim() {
    const wide = state.zoom === 'wide';
    const cx = wide ? 10.0 : hero.x;
    const cz = wide ? 7.0  : hero.z;
    const t = yaw * 0.017453292519943295;
    camera.position.set(cx + COS_EL_60 * Math.sin(t), SIN_EL_60, cz + COS_EL_60 * Math.cos(t));
    camera.lookAt(cx, 0, cz);
    updateWindowParallax(cx, cz);
  }

  function resize() {
    const w = stage.clientWidth, h = stage.clientHeight;
    if (!w || !h) return;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const bw = Math.ceil(w * dpr), bh = Math.ceil(h * dpr);
    if (bw !== lastBufW || bh !== lastBufH) {
      lastBufW = bw; lastBufH = bh;
      renderer.setSize(bw, bh, false);
      renderer.domElement.style.width = w + 'px';
      renderer.domElement.style.height = h + 'px';
    }
    const span = state.zoom === 'wide' ? 25.5 : 11.2;
    const k = Math.min(w, h * 1.5);
    const halfW = span * w / k / 2;
    const halfH = span * h / k / 2;
    camera.left = -halfW; camera.right = halfW; camera.top = halfH; camera.bottom = -halfH;
    camera.updateProjectionMatrix();
  }

  function draw() {
    aim();
    if (M.artie) {
      M.artie.position.set(hero.x, 0, hero.z);
      M.artie.rotation.y = hero.face;
    }
    if (M.swarm) {
      const sc = M.swarmScale;
      for (let i = 0, len = bills.length; i < len; i++) {
        const b = bills[i];
        dummy.position.set(b.x, 0, b.z);
        dummy.rotation.set(0, Math.atan2(hero.x - b.x, hero.z - b.z), 0);
        dummy.scale.set(sc, sc, sc);
        dummy.updateMatrix();
        M.swarm.setMatrixAt(i, dummy.matrix);
      }
      M.swarm.instanceMatrix.needsUpdate = true;
    }
    renderer.render(scene, camera);
    stats.calls = renderer.info.render.calls;
    stats.tris = renderer.info.render.triangles;
  }

  // Smoothly fade tall hallway closet (10b at 19.725, 8.60) whenever it sits between Artie and the camera!
  function updateClosetFade(dt) {
    const t = yaw * 0.017453292519943295;
    const dirX = Math.sin(t), dirZ = Math.cos(t); // horizontal direction from Artie toward camera
    const vx = 19.725 - hero.x, vz = 8.60 - hero.z;
    const proj = vx * dirX + vz * dirZ;
    const perp = Math.abs(vx * dirZ - vz * dirX);
    const hiding = (proj > -0.4 && proj < 4.2 && perp < 1.35);
    const target = hiding ? 0.25 : 1.0;
    const next = closetAlpha + (target - closetAlpha) * Math.min(1, dt * 10.0);
    if (Math.abs(next - closetAlpha) < 0.002) return;
    closetAlpha = next;
    const isTrans = closetAlpha < 0.99;
    for (const k of ['phone', 'high']) {
      const ref = closetRefs[k];
      if (!ref) continue;
      if (ref.mat.transparent !== isTrans) {
        ref.mat.transparent = isTrans;
        ref.mat.depthWrite = !isTrans;
        ref.mat.needsUpdate = true;
      }
      ref.mat.opacity = closetAlpha;
      ref.edgeMat.transparent = isTrans;
      ref.edgeMat.opacity = closetAlpha;
    }
  }

  function animate(dt) {
    if (lamps) lamps.update(dt, hero.x, hero.z);
    if (!M.mixer) return;
    const want = (inp.x || inp.z) ? (M.acts.Walking ? 'Walking' : 'Running') : 'Idle';
    if (M.act !== want && M.acts[want]) {
      const next = M.acts[want].reset().play();
      if (M.act) M.acts[M.act].crossFadeTo(next, 0.2, false);
      M.act = want;
    }
    if (!HUNT.artieStill) M.mixer.update(dt);
    const walking = (inp.x || inp.z) ? 1.0 : 0.0;
    uArtieWalk.value += (walking - uArtieWalk.value) * Math.min(1, dt * 8.0);
    M.swarmTime.value += dt;
    uLoopTime.value += dt;
    updateClosetFade(dt);
  }

  // ---------------------------------------------------------------- Zero-allocation ring buffer frame meter
  const RING_CAP = 512;
  const ringT = new Float64Array(RING_CAP);
  const ringDt = new Float64Array(RING_CAP);
  let ringIdx = 0, ringCount = 0;

  const TEST_CAP = 1024;
  const testDt = new Float64Array(TEST_CAP);
  let testCount = 0, collectingTest = false;

  const stats = { calls: 0, tris: 0 };
  let ready = false;
  let lastCls = '';

  function updateMeter(now) {
    if (!ready || testing) return;
    let sum = 0, count = 0, worst = 0, hitches = 0;
    const total = ringCount < RING_CAP ? ringCount : RING_CAP;
    for (let i = 0; i < total; i++) {
      if (now - ringT[i] < 2000) {
        const d = ringDt[i];
        sum += d; count++;
        if (d > worst) worst = d;
        if (d > 25) hitches++;
      }
    }
    if (count < 2) return;
    const fps = 1000 / (sum / count);
    const cls = fps >= 55 ? 'ok' : fps >= 45 ? 'warn' : 'bad';
    if (cls !== lastCls) { mStatus.className = 'row ' + cls; lastCls = cls; }
    mStatus.textContent = `${Math.round(fps)} fps · ${state.quality === 'high' ? 'High' : 'Phone'}`;
    mWorst.textContent = `worst ${Math.round(worst)} ms · >25 ms: ${hitches}`;
    mCalls.textContent = `${bills.length} Bills · ${stats.calls} draw calls (${roomMetrics.calls} room)`;
    mTris.textContent = `${Math.round(stats.tris / 1000)}k tris (${Math.round(roomMetrics.tris / 1000)}k room)`;
  }

  let last = performance.now(), meterAt = 0;
  function frame(now) {
    const dt = Math.min(now - last, 100);
    last = now;
    ringT[ringIdx] = now; ringDt[ringIdx] = dt;
    ringIdx = (ringIdx + 1) & (RING_CAP - 1);
    if (ringCount < RING_CAP) ringCount++;
    if (collectingTest && testCount < TEST_CAP) testDt[testCount++] = dt;

    if (yaw !== yawGoal) {
      const d = yawGoal - yaw;
      yaw = Math.abs(d) < 1 ? yawGoal : yaw + d * Math.min(1, dt / 120);
    }
    step(dt * 0.001);
    animate(dt * 0.001);
    draw();
    if (now - meterAt > 500) { updateMeter(now); meterAt = now; }
    requestAnimationFrame(frame);
  }

  // ---------------------------------------------------------------- Buttons & tests
  const press = (sel, attr, val) => $$(sel).forEach(b => b.setAttribute('aria-pressed', String(b.dataset[attr] === String(val))));
  function set(opts) {
    const zoomChanged = opts.zoom !== undefined && opts.zoom !== state.zoom;
    Object.assign(state, opts);
    press('[data-n]', 'n', state.n);
    press('[data-zoom]', 'zoom', state.zoom);
    press('[data-finish]', 'finish', state.finish);
    press('[data-quality]', 'quality', state.quality);
    uFinish.value = state.finish === 'on' ? 1.0 : 0.0;
    if (opts.n !== undefined && ready) spawn(state.n);
    if (zoomChanged || !lastBufW) resize();
  }
  $$('[data-n]').forEach(b => b.onclick = () => set({ n: +b.dataset.n }));
  $$('[data-zoom]').forEach(b => b.onclick = () => set({ zoom: b.dataset.zoom }));
  $$('[data-finish]').forEach(b => b.onclick = () => set({ finish: b.dataset.finish }));
  $$('[data-quality]').forEach(b => b.onclick = () => { if (ready && !testing) applyQuality(b.dataset.quality, false); });
  $('#turn-l').onclick = () => { yawGoal -= 45; };
  $('#turn-r').onclick = () => { yawGoal += 45; };
  new ResizeObserver(() => renderer && resize()).observe(stage);

  $('#run-btn').onclick = async () => {
    const btn = $('#run-btn'), before = { n: state.n, zoom: state.zoom }, tb = $('#res tbody');
    btn.disabled = true; testing = true; tb.innerHTML = '';
    const wait = ms => new Promise(r => setTimeout(r, ms));
    const counts = [16, 50, 150, 300];
    for (let ci = 0; ci < counts.length; ci++) {
      const n = counts[ci];
      btn.textContent = `Testing ${n} Bills...`;
      hero.x = 10.2; hero.z = 7.4;
      set({ n, zoom: 'close' });
      await wait(1500);
      testCount = 0; collectingTest = true;
      await wait(5500);
      collectingTest = false;
      let sum = 0, worst = 0, hitches = 0;
      const sample = Array.from(testDt.subarray(0, testCount));
      for (let i = 0; i < sample.length; i++) {
        const d = sample[i]; sum += d;
        if (d > worst) worst = d;
        if (d > 25) hitches++;
      }
      sample.sort((a, b) => a - b);
      const avg = sample.length ? 1000 / (sum / sample.length) : 0;
      const p99 = sample[Math.floor(sample.length * 0.99)] || 0;
      tb.insertAdjacentHTML(
        'beforeend',
        `<tr><td>${n}</td><td>${Math.round(avg)} fps</td><td>${Math.round(worst)} ms (99% under ${Math.round(p99)} ms)</td><td>${hitches}</td><td>${stats.calls}</td><td>${Math.round(stats.tris / 1000)}k</td></tr>`
      );
    }
    testing = false; set(before);
    btn.textContent = 'Run test again'; btn.disabled = false;
    const gl = renderer.getContext(), dbg = gl.getExtension('WEBGL_debug_renderer_info');
    $('#device').textContent =
      `Device: ${dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : 'graphics chip not reported'} · ` +
      `screen ${screen.width}x${screen.height} · ${navigator.userAgent.includes('iPhone') ? 'iPhone' : navigator.platform}`;
  };

  const huntBtn = $('#hunt-btn');
  if (huntBtn) huntBtn.onclick = async () => {
    if (!ready || testing) return;
    const before = { n: state.n, zoom: state.zoom }, tb = $('#hunt tbody');
    const wait = ms => new Promise(r => setTimeout(r, ms));
    const show = (list, v) => list.forEach(o => { o.visible = v; });
    const reset = () => {
      M.artie.visible = true; HUNT.artieStill = false; renderer.shadowMap.autoUpdate = true;
      show(HUNT.city, true); show(HUNT.stickers, true);
    };
    const on = ['Everything on', () => {}];
    const rows = [
      on, ['No Artie', () => { M.artie.visible = false; }],
      on, ['Artie not animating', () => { HUNT.artieStill = true; }],
      on, ['Shadows frozen', () => { renderer.shadowMap.autoUpdate = false; }],
      on, ['No windows or decals', () => { show(HUNT.city, false); show(HUNT.stickers, false); }],
      on,
    ];
    huntBtn.disabled = true; testing = true; tb.innerHTML = '';
    for (const [label, apply] of rows) {
      huntBtn.textContent = label + '...';
      reset(); apply();
      hero.x = 10.2; hero.z = 7.4;
      set({ n: 150, zoom: 'close' });
      await wait(2000);
      testCount = 0; collectingTest = true;
      await wait(6000);
      collectingTest = false;
      let worst = 0, hitches = 0;
      for (let i = 0; i < testCount; i++) { const d = testDt[i]; if (d > worst) worst = d; if (d > 25) hitches++; }
      tb.insertAdjacentHTML('beforeend', `<tr><td>${label}</td><td>${hitches}</td><td>${Math.round(worst)} ms</td></tr>`);
    }
    reset(); testing = false; set(before);
    huntBtn.textContent = 'Hunt the hitch again'; huntBtn.disabled = false;
  };

  // ---------------------------------------------------------------- Start
  buildBaseScene();
  set({});
  loadModels().then(() => warmUp()).then(() => {
    ready = true;
    if (curtain) curtain.hidden = true;
    $('#run-btn').disabled = false;
    if (huntBtn) huntBtn.disabled = false;
    mStatus.className = 'row ok';
    mStatus.textContent = `60 fps · ${state.quality === 'high' ? 'High' : 'Phone'}`;
    mWorst.textContent = 'worst 16 ms · >25 ms: 0';
    mCalls.textContent = `${bills.length} Bills · ${stats.calls} draw calls (${roomMetrics.calls} room)`;
    mTris.textContent = `${Math.round(stats.tris / 1000)}k tris (${Math.round(roomMetrics.tris / 1000)}k room)`;
    mWorst.hidden = false; mCalls.hidden = false; mTris.hidden = false;
    ringCount = 0; ringIdx = 0;
    last = performance.now(); meterAt = last;
    requestAnimationFrame(frame);
  }).catch(e => {
    const msg = 'The models could not load: ' + e.message;
    mStatus.textContent = msg;
    if (curtain) curtain.textContent = msg;
    console.error(e);
  });

  window.HouseSample = { set, state, stats, roomMetrics, hero, get bills() { return bills; }, get renderer() { return renderer; } };
})();
