// Room, desk footprints and lighting from office-sample. Both tiers share one collision map.
window.createOffice = function(stage, quality) {
  'use strict';
  const T = THREE;
  // Devlog palette (coffee orange stays with Artie's mug only)
  const P = {
    navy: 0x171c35,
    slate: 0x303750,
    slateLight: 0x526078,
    carpet: 0x456070,      // calm slate-teal carpet: clearly distinct from navy void, low-contrast for 300 Bills
    slabEdge: 0x6f8d96,    // lighter sage-slate top lip on the floor slab so the room silhouette pops
    teal: 0x3e7775,
    sage: 0x83a89a,
    oak: 0xa88b70,
    cream: 0xf2d7a1,
    paper: 0xfff0cf,
    russet: 0x874c3b,
    crt: 0x6fa87a,
    water: 0x5a9db8,
  };

  const ROOM = { x0: -10, x1: 10, z0: -7, z1: 7 }; // 20 x 14 m office
  const CORRIDOR = 2.6;                            // corridor behind the far-right wall
  const DOORS = [[-4.5, -2.5], [2.5, 4.5]];        // two 2.0 m doorways for a clean loop


  const yaw = -45;
  const uFinish = { value: 1.0 };   // Part C lighting finish uniform (1 = On, 0 = plain Soft)
  const uLoopTime = { value: 0.0 }; // Part D shared quiet-office animation clock (zero extra draw calls)
  let clockHandMesh = null;
  let sharedDecalMat = null;
  let deskExtras;
  const qualityGroups = { phone: null, high: null };
  // ---------------------------------------------------------------- collision layout (wide lanes >= 3m, min gap >= 1.5m)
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
  const bounds = { x0: ROOM.x0 + 0.4, x1: ROOM.x1 + CORRIDOR - 0.4, z0: ROOM.z0 + 0.4, z1: ROOM.z1 - 0.4 };

  function move(a, r, dx, dz) {
    if (dx && free(a.x + dx, a.z, r)) a.x += dx;
    if (dz && free(a.x, a.z + dz, r)) a.z += dz;
    if (a.x < bounds.x0) a.x = bounds.x0; else if (a.x > bounds.x1) a.x = bounds.x1;
    if (a.z < bounds.z0) a.z = bounds.z0; else if (a.z > bounds.z1) a.z = bounds.z1;
  }

  // Desk placements: local +Z is front (chair side), -Z is divider back
  const DESKS = [
    { x: -4.4, z: 4.5,   ry: 0,       hero: true },                 // Front-left hero 4:59 desk
    { x: -5.0, z: -0.38, ry: 0,       piles: true },                // Mid-left two-desk island (front: occupied)
    { x: -5.0, z: -1.22, ry: Math.PI, empty: true },                // Mid-left island back: empty desk with personality
    { x: -1.6, z: -6.15, ry: 0,       empty: true },                // Back-left window desk: empty desk with personality
    { x: 1.6,  z: -0.18, ry: 0,       piles: true },                // Center-right two-desk island
    { x: 1.6,  z: -1.02, ry: Math.PI },
    { x: 6.2,  z: 0.2,   ry: 0,       piles: true },                // Far-right desk (leaves >2 m lane to break area)
  ];

  // ---------------------------------------------------------------- three.js Soft Clean 3D setup
  let renderer, scene, camera, sun, hemi, ambient;

  // Three hard toon steps (exact Clean 3D gradient)
  const toonSteps = (() => {
    const d = new Uint8Array([108, 108, 108, 255, 192, 192, 192, 255, 255, 255, 255, 255]);
    const t = new T.DataTexture(d, 3, 1, T.RGBAFormat);
    t.minFilter = t.magFilter = T.NearestFilter;
    t.generateMipmaps = false;
    t.needsUpdate = true;
    return t;
  })();

  // Convert sRGB palette hex to linear for Three.js sRGBEncoding output (Soft shading, Rami's pick)
  const col = n => new T.Color(n).convertSRGBToLinear();

  // Named color table for Blender GLB materials -> merged into ONE vertex-colored opaque toon material!
  const MAT_COLORS = {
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

  // Part C lighting finish patch for MeshToonMaterial:
  // - Navy-tinted shadows instead of grey (when direct sun light is shadowed)
  // - Optional baked floor/crease darkening (aCrease vertex attribute on static room geometry)
  // - Optional faint warm rim light on characters (Artie + Swarm Bills)
  function patchCleanFinish(mat, opts = {}) {
    const prev = mat.onBeforeCompile;
    const tag = 'clean-finish-' + (opts.crease ? 'c' : '') + (opts.motion ? 'm' : '') + (opts.rim ? 'r' : '') + (opts.key || 'std');
    mat.onBeforeCompile = sh => {
      if (prev) prev(sh);
      sh.uniforms.uFinish = uFinish;
      if (opts.motion) sh.uniforms.uLoopTime = uLoopTime;
      if (opts.crease || opts.motion) {
        let vDecl = '';
        let vBody = '';
        if (opts.crease) {
          vDecl += 'attribute float aCrease;\nvarying float vCrease;\n';
          vBody += '\nvCrease = aCrease;';
        }
        if (opts.motion) {
          vDecl += 'attribute float aMotion;\nuniform float uLoopTime;\n';
          // aMotion == 1.0: jammed copier zigzag paper occasional subtle twitch
          // aMotion == 2.0: window venetian blinds gentle AC breeze sway
          vBody += `\nif (aMotion > 0.5 && aMotion < 1.5) {
            float burst = smoothstep(0.62, 0.96, sin(uLoopTime * 1.15));
            float tw = sin(uLoopTime * 19.0 + transformed.z * 10.0) * 0.011 * burst * smoothstep(0.04, 0.65, transformed.y);
            transformed.x += tw;
            transformed.y += tw * 0.45;
          } else if (aMotion > 1.5) {
            transformed.z += sin(uLoopTime * 1.25 + transformed.x * 0.52) * 0.016;
          }`;
        }
        sh.vertexShader = vDecl + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>' + vBody);
      }
      if (opts.crease) {
        sh.fragmentShader = 'uniform float uFinish;\nvarying float vCrease;\n' +
          sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= mix(1.0, vCrease, uFinish);');
      } else {
        sh.fragmentShader = 'uniform float uFinish;\n' + sh.fragmentShader;
      }
      // Shift shadowed toon fill toward deep devlog navy instead of flat grey (+ optional faint warm rim on characters)
      sh.fragmentShader = sh.fragmentShader.replace(
        '#include <lights_fragment_end>',
        `#include <lights_fragment_end>
        float msShadow = 1.0 - smoothstep(0.02, 0.22, dot(reflectedLight.directDiffuse, vec3(0.3333)));
        vec3 msNavyTint = vec3(0.56, 0.66, 1.12);
        reflectedLight.indirectDiffuse = mix(reflectedLight.indirectDiffuse, reflectedLight.indirectDiffuse * msNavyTint, msShadow * uFinish * 0.78);` +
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

  // Room material set (total = 10 materials including Part D loops, under the 12-material limit!)
  const solidRoomMat = patchCleanFinish(new T.MeshToonMaterial({ vertexColors: true, gradientMap: toonSteps }), { crease: true, motion: true, key: 'room' });
  const waterMat = new T.MeshToonMaterial({ color: col(P.water), gradientMap: toonSteps, transparent: true, opacity: 0.50 });
  const carpetMat = patchCleanFinish(new T.MeshToonMaterial({ color: col(P.carpet), gradientMap: toonSteps }), { key: 'carpet' });
  const edgeMat = new T.LineBasicMaterial({ color: col(P.navy) });

  function checkerTexture(a, b) {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d');
    g.fillStyle = a; g.fillRect(0, 0, 64, 64);
    g.fillStyle = b; g.fillRect(0, 0, 32, 32); g.fillRect(32, 32, 32, 32);
    const t = new T.CanvasTexture(c);
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.magFilter = T.NearestFilter;
    t.minFilter = T.LinearMipMapLinearFilter;
    t.encoding = T.sRGBEncoding;
    t.anisotropy = 4;
    return t;
  }

  // Static geometry merger: packs ALL opaque room/desk/landmark geometry into 1 vertex-colored draw call,
  // walk-through floor clutter (no outline, no shadow) into 1 draw call, water/glass into 1, and navy edge lines into 1.
  function makeMerger() {
    const opaqueP = [], opaqueN = [], opaqueC = [], opaqueA = [], opaqueM = [];
    const walkP = [], walkN = [], walkC = [], walkA = [], walkM = [];
    const waterP = [], waterN = [];
    const edgePos = [];
    const v = new T.Vector3(), n = new T.Vector3(), nm = new T.Matrix3();

    function creaseAt(vy, ny) {
      if (vy < -0.02) return 1.0; // floor slab plinth stays clean
      let ao = 1.0;
      if (vy < 0.32) {
        const t = Math.max(0, vy / 0.32);
        ao = 0.70 + 0.30 * (t * t * (3 - 2 * t));
      }
      if (ny < -0.35 && vy > 0.35 && vy < 0.78) ao *= 0.84; // recessed desk/counter undersides
      return ao;
    }

    function addGeo(geo, matKey, matrix, opts = {}) {
      const isWater = matKey === 'mat_water';
      const isWalk = !!opts.walkthrough;
      const motion = opts.motion || 0;
      const c = MAT_COLORS[matKey] || MAT_COLORS.mat_cream;
      const pos = geo.attributes.position;
      const nor = geo.attributes.normal;
      const idx = geo.index;
      nm.getNormalMatrix(matrix);

      const pushVert = i => {
        v.fromBufferAttribute(pos, i).applyMatrix4(matrix);
        n.fromBufferAttribute(nor, i).applyMatrix3(nm).normalize();
        if (isWater) {
          waterP.push(v.x, v.y, v.z);
          waterN.push(n.x, n.y, n.z);
        } else if (isWalk) {
          walkP.push(v.x, v.y, v.z);
          walkN.push(n.x, n.y, n.z);
          walkC.push(c.r, c.g, c.b);
          walkA.push(1.0);
          walkM.push(0.0);
        } else {
          opaqueP.push(v.x, v.y, v.z);
          opaqueN.push(n.x, n.y, n.z);
          opaqueC.push(c.r, c.g, c.b);
          opaqueA.push(creaseAt(v.y, n.y));
          opaqueM.push(motion);
        }
      };
      if (idx) {
        for (let k = 0; k < idx.count; k++) pushVert(idx.getX(k));
      } else {
        for (let i = 0; i < pos.count; i++) pushVert(i);
      }

      if (!isWalk && opts.outline !== false) {
        const eg = new T.EdgesGeometry(geo, opts.edgeAngle ?? 34);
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
        const mname = (o.material && o.material.name && (o.material.name === 'mat_water' || MAT_COLORS[o.material.name]))
          ? o.material.name : 'mat_cream';
        m.multiplyMatrices(placeMatrix, o.matrixWorld);
        addGeo(o.geometry, mname, m, {
          walkthrough: !!opts.walkthrough,
          motion: opts.motion || 0,
          outline: opts.outline !== false,
          edgeAngle: opts.edgeAngle ?? 34,
        });
      });
    }

    function finalize() {
      const group = new T.Group();
      let calls = 0, tris = 0;

      if (opaqueP.length) {
        const geo = new T.BufferGeometry();
        geo.setAttribute('position', new T.Float32BufferAttribute(opaqueP, 3));
        geo.setAttribute('normal', new T.Float32BufferAttribute(opaqueN, 3));
        geo.setAttribute('color', new T.Float32BufferAttribute(opaqueC, 3));
        geo.setAttribute('aCrease', new T.Float32BufferAttribute(opaqueA, 1));
        geo.setAttribute('aMotion', new T.Float32BufferAttribute(opaqueM, 1));
        const mesh = new T.Mesh(geo, solidRoomMat);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        group.add(mesh);
        calls++;
        tris += opaqueP.length / 9;
      }
      if (walkP.length) {
        // Walk-through world rule: flat on ground, NO outline, NO shadow cast
        const geo = new T.BufferGeometry();
        geo.setAttribute('position', new T.Float32BufferAttribute(walkP, 3));
        geo.setAttribute('normal', new T.Float32BufferAttribute(walkN, 3));
        geo.setAttribute('color', new T.Float32BufferAttribute(walkC, 3));
        geo.setAttribute('aCrease', new T.Float32BufferAttribute(walkA, 1));
        geo.setAttribute('aMotion', new T.Float32BufferAttribute(walkM, 1));
        const mesh = new T.Mesh(geo, solidRoomMat);
        mesh.castShadow = false;
        mesh.receiveShadow = true;
        group.add(mesh);
        calls++;
        tris += walkP.length / 9;
      }
      if (waterP.length) {
        const geo = new T.BufferGeometry();
        geo.setAttribute('position', new T.Float32BufferAttribute(waterP, 3));
        geo.setAttribute('normal', new T.Float32BufferAttribute(waterN, 3));
        const mesh = new T.Mesh(geo, waterMat);
        mesh.castShadow = false;
        mesh.receiveShadow = true;
        group.add(mesh);
        calls++;
        tris += waterP.length / 9;
      }
      if (edgePos.length) {
        const eGeo = new T.BufferGeometry();
        eGeo.setAttribute('position', new T.Float32BufferAttribute(edgePos, 3));
        const lines = new T.LineSegments(eGeo, edgeMat);
        lines.castShadow = false;
        lines.receiveShadow = false;
        group.add(lines);
        calls++;
      }
      return { group, calls, tris: Math.round(tris) };
    }

    return { addGeo, addBox, addObject, finalize };
  }

  // ---------------------------------------------------------------- shared sticker sheet (decal atlas: 1 draw call)
  // Top-down pixel rects inside textures/decal-atlas.png (1024x1024)
  const ATLAS = {
    wallClock:    [8,   8,   240, 240],
    deskClock:    [264, 8,   240, 112],
    crtScreen:    [264, 136, 240, 112],
    mugSign:      [520, 8,   240, 240],
    coffeeRing:   [776, 8,   240, 240],
    printSkyline: [8,   264, 496, 336],
    printMtn:     [520, 264, 496, 336],
    sticky1:      [8,   616, 240, 240],
    sticky2:      [264, 616, 240, 240],
    sticky3:      [520, 616, 240, 240],
    microSign:    [776, 616, 240, 240],
    floorMemo:    [8,   872, 240, 144],
    kbKeys:       [264, 872, 240, 144],
    notepadLines: [520, 872, 240, 144],
  };

  function makeDecalBuilder() {
    const pos = [], nor = [], uv = [];
    const mat4 = new T.Matrix4(), q = new T.Quaternion(), sc = new T.Vector3(1, 1, 1);
    const tv = new T.Vector3(), tn = new T.Vector3(), nm = new T.Matrix3();
    const euler = new T.Euler(0, 0, 0, 'YXZ');

    function addSticker(key, w, h, x, y, z, rx, ry, rz) {
      const r = ATLAS[key];
      const u0 = r[0] / 1024, u1 = (r[0] + r[2]) / 1024;
      const v1 = 1 - r[1] / 1024, v0 = 1 - (r[1] + r[3]) / 1024;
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
      const wx = desk.x + lx * c + lz * s;
      const wz = desk.z - lx * s + lz * c;
      addSticker(key, w, h, wx, ly, wz, lrx, desk.ry + lry, lrz);
    }

    function toMesh(mat) {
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

    return { addSticker, addDeskSticker, toMesh };
  }

  function buildDecals(decalTex) {
    decalTex.encoding = T.sRGBEncoding;
    decalTex.anisotropy = 4;
    decalTex.minFilter = T.LinearMipMapLinearFilter;
    decalTex.magFilter = T.LinearFilter;

    // Lifted off surfaces + polygonOffset guarantees zero z-fighting / zero flicker on iPhone
    // Part D: blink the CRT cursor sub-rect inside the shared decal shader (0 extra draw calls!)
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
        if (vUv.x > 0.277 && vUv.x < 0.306 && vUv.y > 0.774 && vUv.y < 0.792) {
          float blink = step(0.45, fract(uLoopTime * 0.85));
          diffuseColor.rgb = mix(vec3(0.025, 0.125, 0.088), diffuseColor.rgb, blink);
        }`
      );
    };
    sharedDecalMat.customProgramCacheKey = () => 'decal-atlas-crt-blink-v1';

    // Shared room decals (visible in BOTH Phone and High quality levels!)
    const b = makeDecalBuilder();
    for (let i = 0; i < DESKS.length; i++) {
      const d = DESKS[i];
      if (d.empty) {
        if (i === 3) b.addDeskSticker(d, 'sticky1', 0.28, 0.28, 0.44, 1.04, -0.34, 0, 0, -0.14);
        continue;
      }
      if (d.hero) {
        b.addDeskSticker(d, 'mugSign', 0.52, 0.50, 0.42, 1.06, -0.34, 0, 0, -0.04);
      } else if (i === 1) {
        b.addDeskSticker(d, 'sticky1', 0.28, 0.28, 0.44, 1.05, -0.34, 0, 0, 0.06);
      } else if (i === 4) {
        b.addDeskSticker(d, 'sticky2', 0.28, 0.28, 0.44, 1.05, -0.34, 0, 0, -0.07);
      } else if (i === 6) {
        b.addDeskSticker(d, 'sticky1', 0.28, 0.28, -0.54, 1.05, -0.34, 0, 0, -0.05);
      }
    }

    // Bold "JAM!" sticky note on the jammed copier (left face facing camera)
    b.addSticker('sticky3', 0.36, 0.36, 2.775, 0.68, 4.44, 0, -Math.PI / 2, -0.08);

    // HERO 4:59 WALL CLOCK + Break-area "PLEASE CLEAN MICRO!" sign
    b.addSticker('wallClock', 1.12, 1.12, 9.985, 2.02, -0.95, 0, -Math.PI / 2, 0);
    b.addSticker('microSign', 0.58, 0.58, 9.985, 1.76,  0.98, 0, -Math.PI / 2, 0);

    // Framed Hallway Prints
    b.addSticker('printSkyline', 1.24, 0.84, 9.985,  1.76, -5.72, 0, -Math.PI / 2, 0);
    b.addSticker('printSkyline', 1.72, 1.15, 12.585, 1.76,  0.0,  0, -Math.PI / 2, 0);
    b.addSticker('printMtn',     1.12, 0.76, 12.585, 1.76, -3.50, 0, -Math.PI / 2, 0);
    b.addSticker('printMtn',     1.12, 0.76, 12.585, 1.76,  3.50, 0, -Math.PI / 2, 0);

    // Walk-through floor memos near the jammed copier
    const memos = [
      [2.15, 5.45, 0.34, 0.23,  0.35],
      [3.92, 5.88, 0.32, 0.22, -0.55],
      [2.62, 6.18, 0.33, 0.22,  0.88],
      [-5.55, 5.38, 0.30, 0.20,  0.28],
    ];
    for (let i = 0; i < memos.length; i++) {
      const m = memos[i];
      b.addSticker('floorMemo', m[2], m[3], m[0], 0.012, m[1], -Math.PI / 2, 0, m[4]);
    }

    const res = b.toMesh(sharedDecalMat);
    scene.add(res.mesh);
    return { tris: res.tris };
  }

  // Phone-only desk detail stickers (keyboard keys, lined notepad, green CRT glow, 4:59 desk clock, coffee rings)
  // Shares the exact same decal-atlas.png and material (0 extra materials, hidden when High 28k desks are active)
  function buildPhoneDeskDecals() {
    const b = makeDecalBuilder();
    for (let i = 0; i < DESKS.length; i++) {
      const d = DESKS[i];
      if (d.empty) continue;
      // Green CRT screen glow (with blinking Part D cursor!)
      b.addDeskSticker(d, 'crtScreen',    0.36, 0.25, -0.10, 1.042, 0.089, 0, 0, 0);
      // Crisp retro mechanical keyboard keycap sticker on the angled keyboard wedge
      b.addDeskSticker(d, 'kbKeys',       0.40, 0.145, -0.10, 0.805, 0.20, -Math.PI / 2 + 0.07, 0.03, 0);
      // Lined legal notepad sticker on the desk clipboard
      b.addDeskSticker(d, 'notepadLines', 0.18, 0.23,   0.46, 0.788, 0.16, -Math.PI / 2, -0.16, 0);

      if (d.hero) {
        b.addDeskSticker(d, 'deskClock',  0.30, 0.16, -0.58, 0.90, -0.10, 0, 0.18, 0);
        b.addDeskSticker(d, 'coffeeRing', 0.32, 0.32,  0.64, 0.772, 0.18, -Math.PI / 2, 0, 0.4);
      } else if (i === 4) {
        b.addDeskSticker(d, 'coffeeRing', 0.30, 0.30,  0.62, 0.772, 0.18, -Math.PI / 2, 0, 1.1);
      }
    }
    const res = b.toMesh(sharedDecalMat);
    return res;
  }

  // ---------------------------------------------------------------- Part D: quiet office ambient loops
  // 1) Flickering fluorescent ceiling light patch on floor (1 draw call, 2 tris)
  // 2) Rising water cooler bubbles inside the 5-gallon jug (1 draw call, ~160 tris, GPU vertex loop)
  // 3) Wall clock second hand that ticks toward 5:00 and snaps back, forever stuck at 4:59 (1 draw call, 2 tris)
  function buildQuietLoops() {
    let calls = 0, tris = 0;

    // 1. Subtle flickering ceiling light patch on floor near center-right aisle
    const patchGeo = new T.PlaneGeometry(3.2, 1.9);
    patchGeo.rotateX(-Math.PI / 2);
    const patchMat = new T.ShaderMaterial({
      uniforms: { uLoopTime },
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform float uLoopTime; varying vec2 vUv;
        void main(){
          vec2 d = abs(vUv - 0.5) * 2.0;
          float edge = smoothstep(1.0, 0.55, max(d.x, d.y));
          float cyc = fract(uLoopTime * 0.16);
          float dip = (cyc > 0.86 && cyc < 0.89) || (cyc > 0.91 && cyc < 0.93) ? 0.35 : 1.0;
          float a = edge * 0.11 * dip;
          gl_FragColor = vec4(0.98, 0.96, 0.85, a);
        }`,
    });
    const patchMesh = new T.Mesh(patchGeo, patchMat);
    patchMesh.position.set(2.4, 0.011, 2.3);
    patchMesh.renderOrder = 1;
    scene.add(patchMesh);
    calls++; tris += 2;

    // 2. Water cooler bubbles rising slowly inside the translucent 5-gallon jug at (9.55, 1.08..1.52, -1.25)
    const bGeoSrc = new T.SphereGeometry(0.022, 6, 5);
    const bPos = [], bOff = [], bPhase = [];
    const bOffsets = [
      [0.03, 0.02, 0.00], [-0.04, -0.02, 0.22], [0.01, -0.04, 0.48],
      [-0.02, 0.04, 0.69], [0.04, -0.01, 0.85],
    ];
    const srcP = bGeoSrc.attributes.position, srcI = bGeoSrc.index;
    for (let bi = 0; bi < bOffsets.length; bi++) {
      const bo = bOffsets[bi];
      const sc = 0.75 + (bi % 3) * 0.22;
      for (let k = 0; k < srcI.count; k++) {
        const vi = srcI.getX(k);
        bPos.push(srcP.getX(vi) * sc, srcP.getY(vi) * sc, srcP.getZ(vi) * sc);
        bOff.push(bo[0], bo[1], 0);
        bPhase.push(bo[2]);
      }
    }
    bGeoSrc.dispose();
    const bubGeo = new T.BufferGeometry();
    bubGeo.setAttribute('position', new T.Float32BufferAttribute(bPos, 3));
    bubGeo.setAttribute('aOff', new T.Float32BufferAttribute(bOff, 3));
    bubGeo.setAttribute('aPhase', new T.Float32BufferAttribute(bPhase, 1));
    const bubMat = new T.ShaderMaterial({
      uniforms: { uLoopTime },
      transparent: true,
      depthWrite: false,
      vertexShader: `attribute vec3 aOff; attribute float aPhase; uniform float uLoopTime; varying float vFade;
        void main(){
          float t = fract(uLoopTime * 0.24 + aPhase);
          vFade = smoothstep(0.0, 0.15, t) * (1.0 - smoothstep(0.82, 1.0, t));
          vec3 p = position + vec3(aOff.x + sin(t * 6.283 + aPhase * 12.0) * 0.012, t * 0.42, aOff.y);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }`,
      fragmentShader: `varying float vFade; void main(){ gl_FragColor = vec4(0.96, 0.98, 0.94, 0.68 * vFade); }`,
    });
    const bubMesh = new T.Mesh(bubGeo, bubMat);
    bubMesh.position.set(9.55, 1.08, -1.25);
    bubMesh.renderOrder = 3;
    scene.add(bubMesh);
    calls++; tris += bPos.length / 9;

    // 3. Wall clock second hand pivoted at center of hero 4:59 wall clock (9.968, 2.02, -0.95)
    const handGeo = new T.PlaneGeometry(0.026, 0.42);
    handGeo.translate(0, 0.16, 0); // pivot near bottom end so tip reaches toward clock rim
    handGeo.rotateY(-Math.PI / 2); // face -X into the room
    const handMat = new T.MeshBasicMaterial({
      color: col(P.russet),
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
    });
    clockHandMesh = new T.Mesh(handGeo, handMat);
    clockHandMesh.position.set(9.968, 2.02, -0.95);
    clockHandMesh.renderOrder = 3;
    scene.add(clockHandMesh);
    calls++; tris += 2;

    return { calls, tris: Math.round(tris), materials: 3 };
  }

  // ---------------------------------------------------------------- 3-layer parallax city skyline outside left windows
  const skyLayers = []; // { uvAttr, v0, v1, spanU, factor, baseU }
  let lastParallaxKey = 99999;

  function buildSkyline(skyTex) {
    skyTex.encoding = T.sRGBEncoding;
    skyTex.wrapS = T.RepeatWrapping;
    skyTex.wrapT = T.ClampToEdgeWrapping;
    skyTex.minFilter = T.LinearMipMapLinearFilter;
    skyTex.magFilter = T.LinearFilter;
    skyTex.anisotropy = 4;

    // One shared material for all 3 flat cards (far, middle, near) = 1 material, 3 draw calls, 6 triangles
    const skyMat = new T.MeshBasicMaterial({
      map: skyTex,
      transparent: true,
      alphaTest: 0.08,
      depthWrite: true,
    });

    // 3 horizontal bands in skyline-layers.png (1024x1024):
    //   Band 0 (FAR):  v = 0.674 .. 0.996 (sky + clouds + distant silhouette)
    //   Band 1 (MID):  v = 0.338 .. 0.660 (mid-rise teal/slate office towers)
    //   Band 2 (NEAR): v = 0.004 .. 0.326 (near corporate rooftops + water tower)
    // Tucked snugly behind the window bay (x: -9.9..+9.9, y: 0.89..2.26) with staggered Z depth for clean clipping
    const specs = [
      { name: 'far',  z: -7.56, y0: 0.89, y1: 2.26, v0: 0.674, v1: 0.996, spanU: 1.55, factor: 0.06, baseU: 0.0,  ro: -3 },
      { name: 'mid',  z: -7.42, y0: 0.89, y1: 2.02, v0: 0.338, v1: 0.660, spanU: 1.75, factor: 0.22, baseU: 0.12, ro: -2 },
      { name: 'near', z: -7.29, y0: 0.89, y1: 1.78, v0: 0.004, v1: 0.326, spanU: 1.90, factor: 0.48, baseU: 0.04, ro: -1 },
    ];
    const w = (ROOM.x1 - ROOM.x0) - 0.16;

    for (let i = 0; i < specs.length; i++) {
      const s = specs[i];
      const h = s.y1 - s.y0;
      const geo = new T.PlaneGeometry(w, h);
      geo.translate(0, s.y0 + h * 0.5, s.z);
      const uvAttr = geo.attributes.uv;
      uvAttr.setXY(0, s.baseU,           s.v1);
      uvAttr.setXY(1, s.baseU + s.spanU, s.v1);
      uvAttr.setXY(2, s.baseU,           s.v0);
      uvAttr.setXY(3, s.baseU + s.spanU, s.v0);
      uvAttr.needsUpdate = true;
      const mesh = new T.Mesh(geo, skyMat);
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      mesh.renderOrder = s.ro;
      scene.add(mesh);
      skyLayers.push({ uvAttr, v0: s.v0, v1: s.v1, spanU: s.spanU, factor: s.factor, baseU: s.baseU });
    }
  }

  // Zero-allocation subtle parallax shift when camera turns or Artie walks along the window wall
  function updateSkyParallax(camX) {
    if (!skyLayers.length) return;
    // Combine camera turn (yaw relative to default -45 deg) + subtle camera X travel
    const shift = (yaw + 45) * 0.0045 + camX * 0.012;
    if (Math.abs(shift - lastParallaxKey) < 0.0002) return;
    lastParallaxKey = shift;
    for (let i = 0; i < skyLayers.length; i++) {
      const l = skyLayers[i];
      const u0 = l.baseU + shift * l.factor;
      const u1 = u0 + l.spanU;
      l.uvAttr.setXY(0, u0, l.v1);
      l.uvAttr.setXY(1, u1, l.v1);
      l.uvAttr.setXY(2, u0, l.v0);
      l.uvAttr.setXY(3, u1, l.v0);
      l.uvAttr.needsUpdate = true;
    }
  }

  // ---------------------------------------------------------------- base scene & room shell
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

    // Soft Clean 3D lighting (Rami's Dec 14 pick): warm sun from above, cool floor bounce, 2048 shadow map
    ambient = new T.AmbientLight(0xffffff, 0.22);
    scene.add(ambient);
    hemi = new T.HemisphereLight(col(P.paper), col(P.slateLight), 0.52);
    scene.add(hemi);

    const midX = (ROOM.x0 + ROOM.x1 + CORRIDOR) / 2;
    sun = new T.DirectionalLight(0xfff4e0, 0.85);
    sun.position.set(midX - 10, 24, -14);
    sun.target.position.set(midX, 0, 0);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.03;
    Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 15, bottom: -15, near: 6, far: 58 });
    scene.add(sun);
    scene.add(sun.target);

    // Distinct slate-teal carpet floor + side-by-side corridor checker floor (zero overlap, zero depth fighting)
    const W = ROOM.x1 - ROOM.x0, D = ROOM.z1 - ROOM.z0;
    const floorGeo = new T.PlaneGeometry(W, D);
    floorGeo.rotateX(-Math.PI / 2);
    const floor = new T.Mesh(floorGeo, carpetMat);
    floor.receiveShadow = true;
    floor.castShadow = false;
    scene.add(floor);

    const corGeo = new T.PlaneGeometry(CORRIDOR, D);
    corGeo.rotateX(-Math.PI / 2);
    corGeo.translate(ROOM.x1 + CORRIDOR / 2, 0, 0);
    const chk = checkerTexture('#83a89a', '#fff0cf');
    chk.repeat.set(CORRIDOR / 0.65, D / 0.65);
    const corMat = patchCleanFinish(new T.MeshToonMaterial({ map: chk, gradientMap: toonSteps }), { key: 'corridor' });
    const cor = new T.Mesh(corGeo, corMat);
    cor.receiveShadow = true;
    cor.castShadow = false;
    scene.add(cor);
  }

  function buildRoomShellAndProps(propsScene, decalTex, skyTex) {
    const merger = makeMerger();
    const W = ROOM.x1 - ROOM.x0, D = ROOM.z1 - ROOM.z0;
    const wallT = 0.24, wallH = 2.65;

    // Close the cutaway at every zoom. Back walls continue up as recessed
    // panels and the near walls continue down, all in the existing room batch.
    // Exclude extensions from the sun pass so the room keeps its window light.
    const trim = {walkthrough:true};
    const end = ROOM.x1 + CORRIDOR, left = ROOM.x0, back = ROOM.z0, front = ROOM.z1;
    const span = W + CORRIDOR;
    const depth = 48;
    merger.addBox(span + wallT, depth, wallT, CORRIDOR/2, wallH, back - wallT/2, 'mat_navy',trim);
    merger.addBox(wallT, depth, D+wallT, end+wallT/2, wallH, 0,'mat_navy',trim);
    merger.addBox(span+wallT,depth,wallT,CORRIDOR/2,-depth-.44,front+wallT/2,'mat_navy',trim);
    merger.addBox(wallT,depth,D+wallT,left-wallT/2,-depth-.44,0,'mat_navy',trim);
    for (let x=left;x<end;x+=2.5) {
      merger.addBox(.055,depth,.04,x,wallH,back,'mat_slate',trim);
      merger.addBox(.055,depth,.04,x,-depth-.44,front+wallT,'mat_slate',trim);
    }
    for (let z=back;z<front;z+=2.5) {
      merger.addBox(.04,depth,.055,end,wallH,z,'mat_slate',trim);
      merger.addBox(.04,depth,.055,left-wallT,-depth-.44,z,'mat_slate',trim);
    }

    // Corner returns at the two extreme ends of the projected floor.
    merger.addBox(depth,depth*2,wallT,left-depth/2,-depth,back-wallT/2,'mat_navy',trim);
    merger.addBox(wallT,depth*2,depth,end+wallT/2,-depth,front+depth/2,'mat_navy',trim);

    // 0. Floor slab plinth (well below y=0 so it never fights or shadows the floor) + lighter perimeter rim outside the walls
    const slabW = W + CORRIDOR + wallT * 2 + 0.24;
    const slabD = D + wallT * 2 + 0.24;
    const slabCX = CORRIDOR / 2;
    merger.addBox(slabW, 0.36, slabD, slabCX, -0.44, 0, 'mat_slate', { outline: true });
    // Lighter top edge border strips sitting strictly OUTSIDE the carpet/corridor footprint (zero overlap under y=0!)
    const rimT = 0.14, rimH = 0.08, rimY = -0.08;
    merger.addBox(slabW + 0.04, rimH, rimT, slabCX, rimY, ROOM.z1 + wallT + rimT * 0.5, 'mat_slab_edge', { outline: true });
    merger.addBox(slabW + 0.04, rimH, rimT, slabCX, rimY, ROOM.z0 - wallT - rimT * 0.5, 'mat_slab_edge', { outline: true });
    merger.addBox(rimT, rimH, D + wallT * 2, ROOM.x0 - wallT - rimT * 0.5, rimY, 0, 'mat_slab_edge', { outline: true });
    merger.addBox(rimT, rimH, D + wallT * 2, ROOM.x1 + CORRIDOR + wallT + rimT * 0.5, rimY, 0, 'mat_slab_edge', { outline: true });

    // 1. Far-left wall (z = -7): low sill, window bank with mullions, blinds, header beam
    merger.addBox(W + wallT, 0.88, wallT, 0, 0, ROOM.z0 - wallT / 2, 'mat_slate_light');
    merger.addBox(W + wallT, 0.06, wallT + 0.08, 0, 0.88, ROOM.z0 - wallT / 2, 'mat_oak');
    merger.addBox(W + wallT, wallH - 2.25, wallT, 0, 2.25, ROOM.z0 - wallT / 2, 'mat_slate_light');
    for (let x = ROOM.x0; x <= ROOM.x1 + 0.01; x += 2.5) {
      merger.addBox(0.14, 1.37, wallT + 0.02, x, 0.88, ROOM.z0 - wallT / 2, 'mat_slate_light');
    }
    // Tilted venetian blinds along top band of window bay (motion=2 for gentle Part D AC breeze sway)
    for (let y = 1.92; y < 2.22; y += 0.14) {
      merger.addBox(W - 0.16, 0.025, 0.05, 0, y, ROOM.z0 + 0.01, 'mat_cream', { outline: false, motion: 2 });
    }
    block(ROOM.x0 - 1, ROOM.x1 + CORRIDOR + 1, ROOM.z0 - 1, ROOM.z0);

    // 2. Far-right wall (x = +10): teal wainscot below, chair rail, cream plaster above, 2 doorways
    const segs = [[ROOM.z0, DOORS[0][0]], [DOORS[0][1], DOORS[1][0]], [DOORS[1][1], ROOM.z1]];
    for (const [a, b] of segs) {
      const len = b - a, mid = (a + b) / 2;
      merger.addBox(wallT, 1.02, len, ROOM.x1 + wallT / 2, 0, mid, 'mat_teal');
      merger.addBox(wallT + 0.04, 0.06, len, ROOM.x1 + wallT / 2, 1.02, mid, 'mat_slate_light');
      merger.addBox(wallT, wallH - 1.08, len, ROOM.x1 + wallT / 2, 1.08, mid, 'mat_cream');
      block(ROOM.x1, ROOM.x1 + wallT, a, b);
    }
    for (const [a, b] of DOORS) {
      const len = b - a, mid = (a + b) / 2;
      merger.addBox(wallT + 0.02, wallH - 2.18, len, ROOM.x1 + wallT / 2, 2.18, mid, 'mat_cream');
      merger.addBox(wallT + 0.06, 0.07, len + 0.14, ROOM.x1 + wallT / 2, 2.14, mid, 'mat_slate');
      merger.addBox(wallT + 0.06, 2.18, 0.07, ROOM.x1 + wallT / 2, 0, a + 0.035, 'mat_slate');
      merger.addBox(wallT + 0.06, 2.18, 0.07, ROOM.x1 + wallT / 2, 0, b - 0.035, 'mat_slate');
    }

    // 3. Corridor back & end walls + crisp low cut-away curbs along near edges (with lighter top cap)
    merger.addBox(wallT, 1.02, D + wallT * 2, ROOM.x1 + CORRIDOR + wallT / 2, 0, 0, 'mat_teal');
    merger.addBox(wallT + 0.04, 0.06, D + wallT * 2, ROOM.x1 + CORRIDOR + wallT / 2, 1.02, 0, 'mat_slate_light');
    merger.addBox(wallT, wallH - 1.08, D + wallT * 2, ROOM.x1 + CORRIDOR + wallT / 2, 1.08, 0, 'mat_cream');
    merger.addBox(CORRIDOR + wallT, 1.02, wallT, ROOM.x1 + CORRIDOR / 2, 0, ROOM.z0 - wallT / 2, 'mat_teal');
    merger.addBox(CORRIDOR + wallT, wallH - 1.02, wallT, ROOM.x1 + CORRIDOR / 2, 1.02, ROOM.z0 - wallT / 2, 'mat_cream');

    const curbH = 0.20;
    merger.addBox(W + CORRIDOR + wallT * 2, curbH, wallT, CORRIDOR / 2, 0, ROOM.z1 + wallT / 2, 'mat_slate_light');
    merger.addBox(W + CORRIDOR + wallT * 2, 0.04, wallT + 0.04, CORRIDOR / 2, curbH, ROOM.z1 + wallT / 2, 'mat_slab_edge');
    merger.addBox(wallT, curbH, D + wallT * 2, ROOM.x0 - wallT / 2, 0, 0, 'mat_slate_light');
    merger.addBox(wallT + 0.04, 0.04, D + wallT * 2, ROOM.x0 - wallT / 2, curbH, 0, 'mat_slab_edge');
    block(ROOM.x1 + CORRIDOR, ROOM.x1 + CORRIDOR + 1, ROOM.z0 - 1, ROOM.z1 + 1);

    // 4. Extract named modular prop groups from office-props.glb (order longest keys first so prefixes match cleanly!)
    const PROP_KEYS = [
      'landmark_copier_paper', 'landmark_copier', 'landmark_mailsorter', 'landmark_cooler',
      'prop_wilted_plant', 'prop_dead_plant', 'prop_plant',
      'prop_boxes_tall', 'prop_boxes',
      'prop_break_counter', 'prop_coat_rack', 'prop_paper_pile', 'prop_empty_desk', 'walk_cables',
    ];
    const propGroups = {};
    propsScene.traverse(o => {
      if (!o.isMesh) return;
      for (let i = 0; i < PROP_KEYS.length; i++) {
        const key = PROP_KEYS[i];
        if (o.name.startsWith(key)) {
          if (!propGroups[key]) propGroups[key] = new T.Group();
          propGroups[key].add(o.clone());
          break;
        }
      }
    });

    const mat4 = new T.Matrix4(), q = new T.Quaternion(), sc = new T.Vector3(1, 1, 1);
    const upAxis = new T.Vector3(0, 1, 0), posV = new T.Vector3();

    function placeProp(key, x, y, z, ry, fp, opts = {}) {
      const grp = propGroups[key];
      if (!grp) return;
      q.setFromAxisAngle(upAxis, ry);
      mat4.compose(posV.set(x, y, z), q, sc);
      merger.addObject(grp, mat4, Object.assign({ edgeAngle: 35 }, opts));
      if (fp) block(x - fp[0], x + fp[0], z - fp[1], z + fp[1]);
    }

    // 5. Place empty desks with personality + desk paper piles + floor cables + collision footprints for ALL 7 desks
    // (Occupied desks are mounted dynamically by ensureQuality() so Phone never downloads the 28k desk!)
    for (let i = 0; i < DESKS.length; i++) {
      const d = DESKS[i];
      if (Math.abs(d.ry) < 0.1) block(d.x - 0.92, d.x + 0.92, d.z - 0.44, d.z + 0.88);
      else block(d.x - 0.92, d.x + 0.92, d.z - 0.88, d.z + 0.44);

      if (d.empty && propGroups.prop_empty_desk) {
        q.setFromAxisAngle(upAxis, d.ry);
        mat4.compose(posV.set(d.x, 0, d.z), q, sc);
        merger.addObject(propGroups.prop_empty_desk, mat4, { edgeAngle: 35 });
      }
      if (d.hero || i === 1 || i === 4 || i === 6) {
        placeProp('walk_cables', d.x + 0.08, 0, d.z + 0.04, d.ry + i * 0.4, null, { walkthrough: true, outline: false });
      }
    }

    // 6. Place the 3 landmarks, messy break area, coat rack, archive stacks, plants & dead plant (World Rules!)
    deskExtras = propGroups;
    placeProp('landmark_copier',       3.2,  0,  4.4,  0,            [0.46, 0.42]);
    placeProp('landmark_copier_paper', 3.2,  0,  4.4,  0,            null, { motion: 1 });
    placeProp('landmark_mailsorter',  -8.35, 0, -6.35, 0,            [0.88, 0.36]);
    placeProp('landmark_cooler',       9.55, 0, -1.25, -Math.PI / 2, [0.30, 0.54]);

    // Messy break area (counter + coffee maker + microwave + tower of mugs) between the two doors
    placeProp('prop_break_counter',    9.52, 0,  0.65, -Math.PI / 2, [0.38, 0.82]);

    // Tall coat rack right beside the lower doorway (Wall rule: taller than Artie, outline + shadow + blocks)
    placeProp('prop_coat_rack',        9.42, 0,  5.25,  0.4,         [0.28, 0.28]);

    // Archive boxes stacked by the walls: tall Wall-rule stacks + low Breakable-rule stacks (cream lids)
    placeProp('prop_boxes_tall',      -4.85, 0, -6.52,  0,           [0.34, 0.34]);
    placeProp('prop_boxes_tall',       6.85, 0, -6.52,  0,           [0.34, 0.34]);
    placeProp('prop_boxes',            4.35, 0,  4.35, -0.15,        [0.28, 0.25]);
    placeProp('prop_boxes',            2.25, 0, -6.52,  0.12,        [0.28, 0.25]);
    placeProp('prop_boxes',            8.85, 0, -6.25, -0.25,        [0.28, 0.25]);

    // Dead floor plant + live potted plants (Breakable rule: cream pot rim highlight on top)
    placeProp('prop_dead_plant',       9.35, 0, -5.55,  0.6,         [0.26, 0.26]);
    placeProp('prop_plant',            9.35, 0,  6.25,  0.4,         [0.26, 0.26]);
    placeProp('prop_plant',           11.40, 0, -5.85,  0.2,         [0.26, 0.26]);
    placeProp('prop_plant',           11.40, 0,  5.85,  1.1,         [0.26, 0.26]);

    // Flat walk-through floor mats at the break area and copier (NO outline, NO shadow, never blocks!)
    merger.addBox(1.05, 0.008, 2.75, 8.65, 0.002, -0.25, 'mat_teal',  { walkthrough: true, outline: false });
    merger.addBox(1.25, 0.008, 1.45, 3.20, 0.002,  5.10, 'mat_slate', { walkthrough: true, outline: false });

    const built = merger.finalize();
    scene.add(built.group);

    // 7. Add shared sticker sheet (1 draw call), 3-layer parallax city skyline (3 draw calls), and Part D quiet loops (3 draw calls)
    buildDecals(decalTex);
    buildSkyline(skyTex);
    buildQuietLoops();

  }

  // Dynamically load Meshopt decoder ONLY if High quality is requested (Phone never downloads it!)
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

  // Lazy-build ONLY the active quality level's occupied desks (same layout, gaps, collisions)
  async function ensureQuality(q) {
    if (qualityGroups[q]) return qualityGroups[q];
    const mat4 = new T.Matrix4(), quat = new T.Quaternion(), sc = new T.Vector3(1, 1, 1);
    const upAxis = new T.Vector3(0, 1, 0), posV = new T.Vector3();

    if (q === 'phone') {
      const loader = new T.GLTFLoader();
      const gltf = await new Promise((ok, fail) => loader.load('models/desk-459-light.glb', ok, undefined, fail));
      const merger = makeMerger();
      for (let i = 0; i < DESKS.length; i++) {
        const d = DESKS[i];
        if (d.empty) continue;
        quat.setFromAxisAngle(upAxis, d.ry);
        mat4.compose(posV.set(d.x, 0, d.z), quat, sc);
        merger.addObject(gltf.scene, mat4, { edgeAngle: 35 });
        // The unscaled full desk has its own tabletop clutter.
        const prop = d.hero ? deskExtras.prop_wilted_plant : d.piles && deskExtras.prop_paper_pile;
        if (prop) {
          quat.setFromAxisAngle(upAxis, d.hero ? .3 : .12);
          mat4.compose(posV.set(d.x-(d.hero ? .72 : .56), .76, d.z+(d.hero ? .14 : -.12)),quat,sc);
          merger.addObject(prop, mat4, {edgeAngle:35});
        }
      }
      const built = merger.finalize();
      const decals = buildPhoneDeskDecals();
      built.group.add(decals.mesh);
      built.group.visible = false;
      scene.add(built.group);
      qualityGroups.phone = built.group;
      return built.group;
    } else {
      await loadMeshopt();
      const loader = new T.GLTFLoader();
      loader.setMeshoptDecoder(MeshoptDecoder);
      const gltf = await new Promise((ok, fail) => loader.load('models/desk-459.glb', ok, undefined, fail));
      gltf.scene.updateMatrixWorld(true);
      let srcMesh = null;
      gltf.scene.traverse(o => { if (o.isMesh && !srcMesh) srcMesh = o; });
      const dm = srcMesh.material;
      if (dm.map) dm.map.encoding = T.sRGBEncoding;
      const highMat = patchCleanFinish(toonOf(dm), { key: 'high-desk-28k' });

      // Clone gltf.scene per occupied desk so KHR_mesh_quantization node transforms stay 100% intact!
      const occupied = DESKS.filter(d => !d.empty);
      const grp = new T.Group();
      for (let i = 0; i < occupied.length; i++) {
        const d = occupied[i];
        const clone = gltf.scene.clone(true);
        const c = Math.cos(d.ry), s = Math.sin(d.ry);
        const shiftZ = 0.26;
        clone.position.set(d.x + shiftZ * s, 0, d.z + shiftZ * c);
        clone.rotation.y = d.ry;

        clone.traverse(o => {
          if (!o.isMesh) return;
          o.material = highMat;
          o.castShadow = true;
          o.receiveShadow = true;
        });
        grp.add(clone);
      }
      grp.visible = false;
      scene.add(grp);
      qualityGroups.high = grp;
      return grp;
    }
  }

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
    const textures = new T.TextureLoader();
    const [props, decals, sky] = await Promise.all([
      new T.GLTFLoader().loadAsync('models/office-props.glb'),
      textures.loadAsync('textures/decal-atlas.png'),
      textures.loadAsync('textures/skyline-layers.png'),
      // Desk stickers use the room atlas. Build the desks after the shell.
    ]);
    buildRoomShellAndProps(props.scene, decals, sky);
    (await ensureQuality(quality)).visible = true;
  }
  function tick(dt) {
    uLoopTime.value += dt;
    // Wall clock second hand: ticks 56s -> 57s -> 58s -> 59s, strains toward 12, then snaps back to 56s (never hits 5:00!)
    if (clockHandMesh) {
      const cyc = uLoopTime.value % 4.0;
      const stepSec = Math.floor(cyc);
      const frac = cyc - stepSec;
      let sec = 56 + stepSec;
      if (stepSec === 3) {
        // Strains slightly past 59 then recoils back toward 56
        sec = frac < 0.55 ? 59.0 + Math.sin(frac * 14.0) * 0.18 : 59.0 - ((frac - 0.55) / 0.45) * 3.0;
      } else {
        sec += Math.min(1, frac * 6.0) * 0.08;
      }
      // Rotate around X axis (since clock faces -X): 60s = 0 rad (straight up), 56s = +24 deg toward -Z
      clockHandMesh.rotation.x = (60.0 - sec) * (Math.PI / 30.0);
    }

  }
  async function setQuality(q) {
    const next = await ensureQuality(q);
    qualityGroups[quality].visible = false;
    next.visible = true;
    quality = q;
  }
  return {scene, camera, renderer, tick, load, setQuality, free, move, bounds, updateSkyParallax,
          toonSteps, patchCleanFinish, yaw, col, P};
};
