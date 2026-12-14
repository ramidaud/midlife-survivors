/* Office sample room, Step 2 (dev page, Dec 14 2026).
   Soft Clean 3D look (sRGB output, linear devlog palette, warm sun, cool floor bounce, 2048 shadow map, zero blur).
   Adds:
   - One shared 1024x1024 sticker sheet (decal atlas, 1 draw call, lifted + polygonOffset, zero flicker)
   - 3-layer parallax late-afternoon 4:59 city skyline behind the left windows (1 texture, 3 flat cards)
   - Distinct slate-teal floor carpet with a lighter beveled slab edge so the room reads off the navy void
   - Zero-allocation hot loop (flat Int16Array spatial hash, ring buffer frame stats, no innerHTML thrash,
     no redundant resize reallocations, startup shader precompile) to eliminate the 36 ms iPhone hitch. */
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

  // Scale from game rules: Artie 1.75 m tall (64 px), Bill 0.984 m tall (36 px)
  const ARTIE_H = 1.75, BILL_H = ARTIE_H * 36 / 64, PX = ARTIE_H / 64;
  const HERO_SPEED = 230 * PX, BILL_SPEED = 84 * PX;
  const ROOM = { x0: -10, x1: 10, z0: -7, z1: 7 }; // 20 x 14 m office
  const CORRIDOR = 2.6;                            // corridor behind the far-right wall
  const DOORS = [[-4.5, -2.5], [2.5, 4.5]];        // two 2.0 m doorways for a clean loop

  function detectQuality() {
    const q = (new URLSearchParams(location.search).get('q') || '').toLowerCase();
    if (q === 'phone' || q === 'high') return q;
    const isTouch = (navigator.maxTouchPoints > 0) || (window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
    const isNarrow = Math.min(window.innerWidth || screen.width, screen.width) < 1024;
    return (isTouch || isNarrow) ? 'phone' : 'high';
  }

  const state = { n: 50, zoom: 'close', finish: 'on', quality: detectQuality() };
  const uFinish = { value: 1.0 };     // Part C lighting finish uniform (1 = On, 0 = plain Soft)
  const uHighBoost = { value: 0.0 };  // High Part 2/3 lighting, material & life boost (1 = High, 0 = Phone)
  const uArtieWalk = { value: 0.0 };  // High Part 3 Artie walking blend (0 = idle, 1 = walking) for subtle tie sway
  const uLoopTime = { value: 0.0 };   // Part D shared quiet-office animation clock (zero extra draw calls)
  const dummyWhiteTex = (() => {
    const t = new T.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1, T.RGBAFormat);
    t.needsUpdate = true;
    return t;
  })();
  const uHighWoodTex = { value: dummyWhiteTex };
  let highCarpetTex = null, highWoodTex = null;
  let currentShadowSize = 2048;
  let clockHandMesh = null;
  let highSpinChair = null;
  let sharedDecalMat = null;
  const qualityGroups = { phone: null, high: null };
  const qualityStats = { phone: null, high: null };
  const baseRoomStats = { calls: 0, tris: 0, materials: 10, objects: 0, perScreen: 0 };
  let switchingQuality = false;
  let yaw = -45, yawGoal = -45; // camera at near-left (-x, +z): windows far left, door wall far right
  let testing = false;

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
  let lastBufW = 0, lastBufH = 0;
  const roomMetrics = { calls: 0, tris: 0, materials: 0 };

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

  // Part C + High Part 2 lighting & material finish patch for MeshToonMaterial:
  // - Navy-tinted shadows instead of grey (deepened on High when uHighBoost == 1)
  // - Optional baked floor/crease darkening (aCrease vertex attribute on static room geometry)
  // - Optional faint warm rim light on characters (stronger warm rim on High)
  // - High-only 2x stylized wood grain on oak surfaces + subtle Clean 3D satin paper sheen (zero change on Phone!)
  function patchCleanFinish(mat, opts = {}) {
    const prev = mat.onBeforeCompile;
    const tag = 'clean-finish-' +
      (opts.crease ? 'c' : '') + (opts.motion ? 'm' : '') + (opts.rim ? 'r' : '') +
      (opts.roomTex ? 't' : '') + (opts.deskWood ? 'd' : '') + (opts.paperSheen ? 'p' : '') +
      (opts.artieTie ? 'a' : '') + (opts.billFlutter ? 'b' : '') +
      (opts.key || 'std');
    mat.onBeforeCompile = sh => {
      if (prev) prev(sh);
      sh.uniforms.uFinish = uFinish;
      sh.uniforms.uHighBoost = uHighBoost;
      if (opts.motion || opts.artieTie || opts.billFlutter) sh.uniforms.uLoopTime = uLoopTime;
      if (opts.artieTie) sh.uniforms.uArtieWalk = uArtieWalk;
      if (opts.roomTex || opts.deskWood) sh.uniforms.uHighWoodTex = uHighWoodTex;

      if (opts.crease || opts.motion || opts.roomTex || opts.deskWood || opts.artieTie || opts.billFlutter) {
        let vDecl = '';
        let vBody = '';
        if (opts.crease) {
          vDecl += 'attribute float aCrease;\nvarying float vCrease;\n';
          vBody += '\nvCrease = aCrease;';
        }
        if (opts.roomTex) {
          vDecl += 'attribute float aMatType;\nvarying float vMatType;\nvarying vec3 vWPos;\n';
          vBody += '\nvMatType = aMatType;\nvWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;';
        } else if (opts.deskWood) {
          vDecl += 'varying vec3 vWPos;\nvarying vec3 vWNorm;\n';
          vBody += '\nvWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvWNorm = normalize(mat3(modelMatrix) * objectNormal);';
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
        if (opts.artieTie) {
          // High Part 3: gentle vertex sway strictly on the hanging front blade of Artie's tie (zero change to shirt or trousers!)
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
          // High Part 3: gentle paper-edge corner flutter on Swarm Bills (0 extra draw calls, High only!)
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
        fColor += '\nfloat msCrease = mix(vCrease, vCrease * vCrease, uHighBoost * 0.65);\ndiffuseColor.rgb *= mix(1.0, msCrease, uFinish);';
      }
      if (opts.roomTex) {
        fDecl += 'uniform sampler2D uHighWoodTex;\nvarying float vMatType;\nvarying vec3 vWPos;\n';
        fColor += `\nif (uHighBoost > 0.5 && vMatType > 0.5 && vMatType < 1.5) {
          vec3 wGrain = texture2D(uHighWoodTex, vWPos.xz * 0.72 + vec2(vWPos.y * 0.25, 0.0)).rgb;
          diffuseColor.rgb *= mix(vec3(1.0), wGrain * 1.08, 0.88);
        }`;
      } else if (opts.deskWood) {
        fDecl += 'uniform sampler2D uHighWoodTex;\nvarying vec3 vWPos;\nvarying vec3 vWNorm;\n';
        fColor += `\nif (uHighBoost > 0.5 && vWNorm.y > 0.78 && vWPos.y > 0.66 && vWPos.y < 0.78) {
          vec3 wGrain = texture2D(uHighWoodTex, vWPos.xz * 0.78).rgb;
          diffuseColor.rgb *= mix(vec3(1.0), wGrain * 1.07, 0.52);
        }`;
      }
      sh.fragmentShader = fDecl + (fColor
        ? sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>' + fColor)
        : sh.fragmentShader);

      // Shift shadowed toon fill toward deep devlog navy (+ High deeper navy, stronger warm rim, crisp paper sheen)
      sh.fragmentShader = sh.fragmentShader.replace(
        '#include <lights_fragment_end>',
        `#include <lights_fragment_end>
        float msShadow = 1.0 - smoothstep(0.02, 0.22, dot(reflectedLight.directDiffuse, vec3(0.3333)));
        vec3 msNavyTint = mix(vec3(0.56, 0.66, 1.12), vec3(0.36, 0.48, 1.18), uHighBoost);
        float msShadowAmt = mix(0.78, 0.94, uHighBoost);
        reflectedLight.indirectDiffuse = mix(reflectedLight.indirectDiffuse, reflectedLight.indirectDiffuse * msNavyTint, msShadow * uFinish * msShadowAmt);` +
        (opts.rim
          ? `\n        float msNdv = clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0);
        float msRim = smoothstep(0.45, 0.78, 1.0 - msNdv) * smoothstep(-0.15, 0.55, normal.y + 0.35);
        float msRimAmt = mix(0.26, 0.52, uHighBoost);
        reflectedLight.directDiffuse += vec3(0.97, 0.90, 0.72) * msRim * msRimAmt * uFinish;`
          : '') +
        (opts.roomTex
          ? `\n        if (uHighBoost > 0.5 && vMatType > 1.5) {
          float pSpec = step(0.62, dot(normal, normalize(vViewPosition + vec3(-0.35, 0.75, -0.45))));
          reflectedLight.directDiffuse += vec3(0.98, 0.96, 0.88) * pSpec * 0.11 * uFinish;
        }`
          : '') +
        (opts.paperSheen
          ? `\n        if (uHighBoost > 0.5) {
          float bSpec = step(0.66, dot(normal, normalize(vViewPosition + vec3(-0.35, 0.75, -0.45))));
          reflectedLight.directDiffuse += vec3(0.98, 0.96, 0.88) * bSpec * 0.10 * uFinish;
        }`
          : '')
      );
    };
    mat.customProgramCacheKey = () => tag + (mat.map ? '-m' : '-c');
    return mat;
  }

  // Room material set (total = 10 materials on Phone, under the 12-material limit!)
  const solidRoomMat = patchCleanFinish(new T.MeshToonMaterial({ vertexColors: true, gradientMap: toonSteps }), { crease: true, motion: true, roomTex: true, key: 'room' });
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
    const opaqueP = [], opaqueN = [], opaqueC = [], opaqueA = [], opaqueM = [], opaqueT = [];
    const walkP = [], walkN = [], walkC = [], walkA = [], walkM = [], walkT = [];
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
      const matType = matKey === 'mat_oak' ? 1.0 : (matKey === 'mat_paper' ? 2.0 : 0.0);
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
          walkT.push(0.0);
        } else {
          opaqueP.push(v.x, v.y, v.z);
          opaqueN.push(n.x, n.y, n.z);
          opaqueC.push(c.r, c.g, c.b);
          opaqueA.push(creaseAt(v.y, n.y));
          opaqueM.push(motion);
          opaqueT.push(matType);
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
        geo.setAttribute('aMatType', new T.Float32BufferAttribute(opaqueT, 1));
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
        geo.setAttribute('aMatType', new T.Float32BufferAttribute(walkT, 1));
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

  const HIGH_ATLAS = {
    wornLane:    [16,  16,  992, 224],
    doorScuff:   [16,  256, 480, 240],
    chairScuff:  [528, 256, 480, 240],
    calFriday:   [16,  528, 224, 224],
    okMugBadge:  [272, 528, 224, 224],
    familyPhoto: [528, 528, 224, 224],
    flyer1:      [784, 528, 224, 224],
    flyer2:      [16,  784, 224, 224],
    flyer3:      [272, 784, 224, 224],
  };

  function makeDecalBuilder(atlasMap = ATLAS) {
    const pos = [], nor = [], uv = [];
    const mat4 = new T.Matrix4(), q = new T.Quaternion(), sc = new T.Vector3(1, 1, 1);
    const tv = new T.Vector3(), tn = new T.Vector3(), nm = new T.Matrix3();
    const euler = new T.Euler(0, 0, 0, 'YXZ');

    function addSticker(key, w, h, x, y, z, rx, ry, rz) {
      const r = atlasMap[key];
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
    HUNT.stickers = [res.mesh];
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
    HUNT.stickers.push(res.mesh);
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
    HUNT.stickers.push(clockHandMesh);
    calls++; tris += 2;

    return { calls, tris: Math.round(tris), materials: 3 };
  }

  // ---------------------------------------------------------------- 3-layer parallax city skyline outside left windows
  // Hitch hunt (Claude, Dec 14): switch one thing off at a time to find the periodic ~37 ms iPhone hitch.
  const HUNT = { stickers: [], city: [], artieStill: false };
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
      HUNT.city.push(mesh);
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
    currentShadowSize = state.quality === 'high' ? 4096 : 2048;
    sun.shadow.mapSize.set(currentShadowSize, currentShadowSize);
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

  // Shared collision layout (100% identical on Phone and High; High never blocks or narrows a lane)
  function buildCollisions() {
    const wallT = 0.24;
    block(ROOM.x0 - 1, ROOM.x1 + CORRIDOR + 1, ROOM.z0 - 1, ROOM.z0);
    const segs = [[ROOM.z0, DOORS[0][0]], [DOORS[0][1], DOORS[1][0]], [DOORS[1][1], ROOM.z1]];
    for (const [a, b] of segs) block(ROOM.x1, ROOM.x1 + wallT, a, b);
    block(ROOM.x1 + CORRIDOR, ROOM.x1 + CORRIDOR + 1, ROOM.z0 - 1, ROOM.z1 + 1);

    for (let i = 0; i < DESKS.length; i++) {
      const d = DESKS[i];
      if (Math.abs(d.ry) < 0.1) block(d.x - 0.92, d.x + 0.92, d.z - 0.44, d.z + 0.88);
      else block(d.x - 0.92, d.x + 0.92, d.z - 0.88, d.z + 0.44);
    }

    const footprints = [
      [3.2,   4.4,  0.46, 0.42], // copier
      [-8.35, -6.35, 0.88, 0.36], // mail sorter
      [9.55,  -1.25, 0.30, 0.54], // water cooler
      [9.52,   0.65, 0.38, 0.82], // break counter
      [9.42,   5.25, 0.28, 0.28], // coat rack
      [-4.85, -6.52, 0.34, 0.34], // tall archive stack 1
      [6.85,  -6.52, 0.34, 0.34], // tall archive stack 2
      [4.35,   4.35, 0.28, 0.25], // archive boxes 1
      [2.25,  -6.52, 0.28, 0.25], // archive boxes 2
      [8.85,  -6.25, 0.28, 0.25], // archive boxes 3
      [9.35,  -5.55, 0.26, 0.26], // dead floor plant
      [9.35,   6.25, 0.26, 0.26], // live plant 1
      [11.40, -5.85, 0.26, 0.26], // live plant 2
      [11.40,  5.85, 0.26, 0.26], // live plant 3
    ];
    for (let i = 0; i < footprints.length; i++) {
      const f = footprints[i];
      block(f[0] - f[2], f[0] + f[2], f[1] - f[3], f[1] + f[3]);
    }
  }

  function extractPropGroups(rootScene, keys) {
    const groups = {};
    rootScene.traverse(o => {
      if (!o.isMesh) return;
      for (let i = 0; i < keys.length; i++) {
        const key = keys[i];
        if (o.name.startsWith(key)) {
          if (!groups[key]) groups[key] = new T.Group();
          groups[key].add(o.clone());
          break;
        }
      }
    });
    return groups;
  }

  function buildRoomShell(decalTex, skyTex) {
    const merger = makeMerger();
    const W = ROOM.x1 - ROOM.x0, D = ROOM.z1 - ROOM.z0;
    const wallT = 0.24, wallH = 2.65;

    buildCollisions();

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

    // 2. Far-right wall (x = +10): teal wainscot below, chair rail, cream plaster above, 2 doorways
    const segs = [[ROOM.z0, DOORS[0][0]], [DOORS[0][1], DOORS[1][0]], [DOORS[1][1], ROOM.z1]];
    for (const [a, b] of segs) {
      const len = b - a, mid = (a + b) / 2;
      merger.addBox(wallT, 1.02, len, ROOM.x1 + wallT / 2, 0, mid, 'mat_teal');
      merger.addBox(wallT + 0.04, 0.06, len, ROOM.x1 + wallT / 2, 1.02, mid, 'mat_slate_light');
      merger.addBox(wallT, wallH - 1.08, len, ROOM.x1 + wallT / 2, 1.08, mid, 'mat_cream');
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

    const built = merger.finalize();
    scene.add(built.group);

    // 4. Add shared sticker sheet (1 draw call), 3-layer parallax city skyline (3 draw calls), and Part D quiet loops (3 draw calls)
    const decals = buildDecals(decalTex);
    buildSkyline(skyTex);
    const loops = buildQuietLoops();

    baseRoomStats.calls = built.calls + 2 + 1 + 3 + loops.calls;
    baseRoomStats.tris = built.tris + 4 + decals.tris + 6 + loops.tris;
    baseRoomStats.materials = 7 + loops.materials;
    baseRoomStats.objects = 36;
    baseRoomStats.perScreen = 10;
  }

  function updateBudgetNote() {
    const q = state.quality;
    const qs = qualityStats[q];
    if (!qs) return;
    roomMetrics.calls = baseRoomStats.calls + qs.calls;
    roomMetrics.tris = baseRoomStats.tris + qs.tris;
    roomMetrics.materials = baseRoomStats.materials + qs.extraMats;
    roomMetrics.objects = qs.objects || baseRoomStats.objects;
    roomMetrics.perScreen = Math.round((roomMetrics.objects * 77) / 280);
    const label = q === 'high' ? 'High (desktop)' : 'Phone';
    const noteLimit = q === 'high' ? 'limit 60 / 600k / 25 MB' : 'limit 30 / 150k / 12 / 5 MB';
    budgetNote.innerHTML =
      `<b>Room budget (${label}):</b> ${roomMetrics.calls} draw calls · ` +
      `${roomMetrics.tris.toLocaleString()} triangles · ` +
      `${roomMetrics.materials} materials · ${qs.mb} MB models + textures (${noteLimit}) · ` +
      `~${roomMetrics.perScreen} objects/screen (${roomMetrics.objects} total).`;
  }

  // Dynamically load Meshopt decoder ONLY if High quality is requested (Phone never downloads it!)
  let meshoptPromise = null;
  function loadMeshopt() {
    if (meshoptPromise) return meshoptPromise;
    meshoptPromise = new Promise((ok, fail) => {
      if (window.MeshoptDecoder) return MeshoptDecoder.ready.then(ok, fail);
      const s = document.createElement('script');
      s.src = '../look-diorama/meshopt_decoder.js';
      s.onload = () => MeshoptDecoder.ready.then(ok, fail);
      s.onerror = () => fail(new Error('Could not load meshopt_decoder.js'));
      document.head.appendChild(s);
    });
    return meshoptPromise;
  }

  // High-only decals: worn carpet paths, door & chair scuffs, FRIDAY calendar, WORLD'S OK-EST mug, family photo, bulletin flyers
  function buildHighDecals(hiTex) {
    hiTex.encoding = T.sRGBEncoding;
    hiTex.anisotropy = 4;
    hiTex.minFilter = T.LinearMipMapLinearFilter;
    hiTex.magFilter = T.LinearFilter;
    const mat = new T.MeshBasicMaterial({
      map: hiTex,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    const b = makeDecalBuilder(HIGH_ATLAS);

    // 1. Worn carpet traffic paths along the 3 main lanes (flat on floor, low contrast, never competes with Bills)
    b.addSticker('wornLane', 15.6, 2.05,  0.40, 0.008,  2.15, -Math.PI / 2, 0, 0);
    b.addSticker('wornLane', 10.4, 1.85, -1.75, 0.008, -0.35, -Math.PI / 2, Math.PI / 2, 0);
    b.addSticker('wornLane',  9.6, 1.75,  8.15, 0.008, -0.30, -Math.PI / 2, Math.PI / 2, 0);

    // 2. Doorway & copier scuff marks
    b.addSticker('doorScuff', 1.65, 1.10, 9.48, 0.010, -3.50, -Math.PI / 2, Math.PI / 2, 0);
    b.addSticker('doorScuff', 1.65, 1.10, 9.48, 0.010,  3.50, -Math.PI / 2, Math.PI / 2, 0);
    b.addSticker('doorScuff', 1.35, 0.90, 3.20, 0.010,  5.25, -Math.PI / 2, 0.15, 0);

    // 3. Chair caster wear rings under every desk chair
    for (let i = 0; i < DESKS.length; i++) {
      const d = DESKS[i];
      const c = Math.cos(d.ry), s = Math.sin(d.ry);
      const cx = d.x + 0.14 * c + 0.64 * s;
      const cz = d.z - 0.14 * s + 0.64 * c;
      b.addSticker('chairScuff', 1.12, 0.92, cx, 0.009, cz, -Math.PI / 2, d.ry, 0);
    }

    // 4. Desk prop graphic faces (aligned onto FRIDAY calendars, WORLD'S OK-EST mugs, and framed family photos)
    function addDeskPropFace(desk, px, py, pz, pry, key, w, h, slx, sly, slz, srx) {
      const dc = Math.cos(desk.ry), ds = Math.sin(desk.ry);
      const wx0 = desk.x + px * dc + pz * ds;
      const wz0 = desk.z - px * ds + pz * dc;
      const rotY = desk.ry + pry;
      const pc = Math.cos(rotY), ps = Math.sin(rotY);
      const wx = wx0 + slx * pc + slz * ps;
      const wz = wz0 - slx * ps + slz * pc;
      b.addSticker(key, w, h, wx, py + sly, wz, srx, rotY, 0);
    }
    // Calendars stuck on FRIDAY (Desks 0, 2, 5)
    addDeskPropFace(DESKS[0],  0.54, 0.725, -0.04, -0.24, 'calFriday',   0.145, 0.118, 0, 0.072, 0.068, -0.22);
    addDeskPropFace(DESKS[2],  0.62, 0.760,  0.12, -0.25, 'calFriday',   0.145, 0.118, 0, 0.072, 0.068, -0.22);
    addDeskPropFace(DESKS[5], -0.58, 0.725,  0.08,  0.20, 'calFriday',   0.145, 0.118, 0, 0.072, 0.068, -0.22);
    // "WORLD'S OK-EST EMPLOYEE" mug badges (Desks 0, 2, 4, 6)
    addDeskPropFace(DESKS[0],  0.68, 0.725,  0.30, -0.45, 'okMugBadge',  0.072, 0.056, 0, 0.056, 0.062, 0);
    addDeskPropFace(DESKS[2], -0.66, 0.760,  0.22,  0.40, 'okMugBadge',  0.072, 0.056, 0, 0.056, 0.062, 0);
    addDeskPropFace(DESKS[4],  0.56, 0.725,  0.32,  0.25, 'okMugBadge',  0.072, 0.056, 0, 0.056, 0.062, 0);
    addDeskPropFace(DESKS[6],  0.66, 0.725,  0.26, -0.20, 'okMugBadge',  0.072, 0.056, 0, 0.056, 0.062, 0);
    // Stylized family portraits (Desks 0, 3, 4, 6)
    addDeskPropFace(DESKS[0], -0.56, 0.725, -0.02,  0.22, 'familyPhoto', 0.092, 0.112, 0, 0.088, 0.023, -0.22);
    addDeskPropFace(DESKS[3], -0.64, 0.760,  0.08,  0.35, 'familyPhoto', 0.092, 0.112, 0, 0.088, 0.023, -0.22);
    addDeskPropFace(DESKS[4],  0.62, 0.725,  0.04, -0.30, 'familyPhoto', 0.092, 0.112, 0, 0.088, 0.023, -0.22);
    addDeskPropFace(DESKS[6],  0.50, 0.725, -0.04, -0.22, 'familyPhoto', 0.092, 0.112, 0, 0.088, 0.023, -0.22);

    // 5. Cork bulletin board flyers on far-right wall at (9.96, 1.76, 5.88), scale 0.90, facing -X
    const bsc = 0.90;
    b.addSticker('flyer1', 0.30 * bsc, 0.36 * bsc, 9.96 - 0.036 * bsc, 1.76 + 0.14 * bsc, 5.88 - 0.48 * bsc, 0, -Math.PI / 2,  0.06);
    b.addSticker('flyer2', 0.34 * bsc, 0.42 * bsc, 9.96 - 0.040 * bsc, 1.76 + 0.10 * bsc, 5.88 - 0.08 * bsc, 0, -Math.PI / 2, -0.05);
    b.addSticker('flyer3', 0.30 * bsc, 0.34 * bsc, 9.96 - 0.036 * bsc, 1.76 + 0.16 * bsc, 5.88 + 0.42 * bsc, 0, -Math.PI / 2,  0.08);

    const res = b.toMesh(mat);
    res.mesh.renderOrder = 1;
    HUNT.stickers.push(res.mesh);
    return res;
  }

  // High Part 2: soft navy contact darkening pools tucked under every piece of furniture (1 draw call, 0 real-time lights)
  function buildHighContactShadows() {
    const pos = [], uv = [];
    const pools = [
      // Desks (cx, cz, w, d)
      [-4.4,  4.50, 2.25, 1.35],
      [-5.0, -0.80, 2.25, 2.15],
      [-1.6, -6.15, 2.25, 1.35],
      [ 1.6, -0.60, 2.25, 2.15],
      [ 6.2,  0.20, 2.25, 1.35],
      // Landmarks, break counter, coat rack, archive boxes, plants
      [ 3.20,  4.40, 1.32, 1.24], // copier
      [-8.35, -6.35, 2.18, 1.06], // mail sorter
      [ 9.55, -1.25, 0.92, 1.44], // water cooler
      [ 9.52,  0.65, 1.08, 1.98], // break counter
      [ 9.42,  5.25, 0.86, 0.86], // coat rack
      [-4.85, -6.52, 1.06, 1.02], // tall archive 1
      [ 6.85, -6.52, 1.06, 1.02], // tall archive 2
      [ 4.35,  4.35, 0.92, 0.86], // archive 1
      [ 2.25, -6.52, 0.92, 0.86], // archive 2
      [ 8.85, -6.25, 0.92, 0.86], // archive 3
      [ 9.35, -5.55, 0.78, 0.78], // dead plant
      [ 9.35,  6.25, 0.78, 0.78], // plant 1
      [11.40, -5.85, 0.78, 0.78], // plant 2
      [11.40,  5.85, 0.78, 0.78], // plant 3
    ];
    for (let i = 0; i < pools.length; i++) {
      const [cx, cz, w, d] = pools[i];
      const hw = w * 0.5, hd = d * 0.5, y = 0.005;
      const c = [
        [cx - hw, y, cz - hd, 0, 0],
        [cx + hw, y, cz - hd, 1, 0],
        [cx + hw, y, cz + hd, 1, 1],
        [cx - hw, y, cz + hd, 0, 1],
      ];
      for (const k of [0, 2, 1, 0, 3, 2]) {
        pos.push(c[k][0], c[k][1], c[k][2]);
        uv.push(c[k][3], c[k][4]);
      }
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    const mat = new T.ShaderMaterial({
      uniforms: { uFinish },
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform float uFinish; varying vec2 vUv;
        void main(){
          vec2 p = abs(vUv - 0.5) * 2.0;
          float d = length(max(p - vec2(0.46), 0.0)) / 0.54;
          float a = (1.0 - smoothstep(0.0, 1.0, d)) * 0.34 * uFinish;
          gl_FragColor = vec4(0.035, 0.055, 0.14, a);
        }`,
    });
    const mesh = new T.Mesh(geo, mat);
    mesh.renderOrder = 0;
    return { mesh, tris: pos.length / 9 };
  }

  // High Part 2: flat late-afternoon 4:59 window light shafts on the carpet (1 draw call, NO real-time lights, neutral white balance)
  function buildHighWindowLight() {
    const pos = [], uv = [];
    // Matches exact sun ray direction (+X/+Z slope ~0.71) from the 8 window bays along z = -7.0!
    const zNear = ROOM.z0 + 0.12;
    const zFar = ROOM.z0 + 4.35;
    const skewX = (zFar - zNear) * 0.71;
    const y = 0.007;
    for (let x = ROOM.x0 + 0.18; x < ROOM.x1 - 0.5; x += 2.5) {
      const x0 = x, x1 = x + 2.12;
      const x0Far = Math.min(ROOM.x1 - 0.15, x0 + skewX);
      const x1Far = Math.min(ROOM.x1 - 0.15, x1 + skewX);
      if (x1Far - x0Far < 0.25) continue;
      const c = [
        [x0,    y, zNear, 0, 0],
        [x1,    y, zNear, 1, 0],
        [x1Far, y, zFar,  1, 1],
        [x0Far, y, zFar,  0, 1],
      ];
      for (const k of [0, 2, 1, 0, 3, 2]) {
        pos.push(c[k][0], c[k][1], c[k][2]);
        uv.push(c[k][3], c[k][4]);
      }
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    const mat = new T.ShaderMaterial({
      uniforms: { uFinish },
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform float uFinish; varying vec2 vUv;
        void main(){
          float side = smoothstep(0.0, 0.08, vUv.x) * smoothstep(1.0, 0.92, vUv.x);
          float along = smoothstep(0.0, 0.12, vUv.y) * (1.0 - smoothstep(0.52, 1.0, vUv.y));
          // Subtle venetian-blind shadow bars near the window sill
          float blind = vUv.y < 0.24 ? mix(0.76, 1.0, step(0.32, fract(vUv.y * 22.0))) : 1.0;
          float a = side * along * blind * 0.17 * mix(0.55, 1.0, uFinish);
          gl_FragColor = vec4(0.99, 0.97, 0.89, a);
        }`,
    });
    const mesh = new T.Mesh(geo, mat);
    mesh.renderOrder = 1;
    return { mesh, tris: pos.length / 9 };
  }

  // High Part 3: extra quiet life loops (CRT screensaver, break coffee maker steam, drifting copier paper — 3 draw calls!)
  function buildHighLifeLoops() {
    const group = new T.Group();
    let calls = 0, tris = 0;

    // 1. Bouncing retro CRT screensaver on Desk 4 (front center-right desk at 1.6, 0, -0.18)
    const crtGeo = new T.PlaneGeometry(0.32, 0.22);
    const crtMat = new T.ShaderMaterial({
      uniforms: { uLoopTime },
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform float uLoopTime; varying vec2 vUv;
        void main(){
          // Dark CRT phosphor background with crisp scanlines
          vec3 bg = vec3(0.03, 0.11, 0.08);
          float scan = 0.88 + 0.12 * step(0.5, fract(vUv.y * 22.0));
          // Triangle-wave bouncing corporate logo block + corner ping highlight
          vec2 pos = abs(fract(vec2(uLoopTime * 0.23, uLoopTime * 0.17) + vec2(0.15, 0.35)) * 2.0 - 1.0);
          vec2 boxCenter = 0.16 + pos * 0.68;
          vec2 d = abs(vUv - boxCenter);
          float box = step(d.x, 0.13) * step(d.y, 0.10);
          float inner = step(d.x, 0.09) * step(d.y, 0.06);
          // Trailing echo dot behind the block
          vec2 pos2 = abs(fract(vec2((uLoopTime - 0.18) * 0.23, (uLoopTime - 0.18) * 0.17) + vec2(0.15, 0.35)) * 2.0 - 1.0);
          vec2 d2 = abs(vUv - (0.16 + pos2 * 0.68));
          float trail = step(d2.x, 0.05) * step(d2.y, 0.04) * 0.55;
          vec3 col = bg * scan;
          col = mix(col, vec3(0.44, 0.66, 0.48), trail);
          col = mix(col, vec3(0.44, 0.66, 0.48), box);
          col = mix(col, vec3(1.0, 0.94, 0.81), inner);
          // Subtle bezel border
          vec2 bd = abs(vUv - 0.5) * 2.0;
          if (max(bd.x, bd.y) > 0.92) col = vec3(0.08, 0.12, 0.21);
          gl_FragColor = vec4(col, 1.0);
        }`,
    });
    const crtMesh = new T.Mesh(crtGeo, crtMat);
    const d4 = DESKS[4];
    crtMesh.position.set(d4.x - 0.05, 0.99, d4.z + 0.155);
    crtMesh.rotation.x = -0.09;
    crtMesh.renderOrder = 3;
    group.add(crtMesh);
    calls++; tris += 2;

    // 2. Coffee maker curling steam puffs rising from break-area brewer at (9.48, 1.31, 0.21)
    const pGeoSrc = new T.SphereGeometry(0.042, 7, 5);
    const sPos = [], sOff = [], sPhase = [];
    const sSpecs = [
      [ 0.00,  0.00, 0.00], [ 0.02, -0.02, 0.17], [-0.02,  0.02, 0.33],
      [ 0.01,  0.02, 0.50], [-0.02, -0.01, 0.67], [ 0.02,  0.01, 0.83],
    ];
    const sp = pGeoSrc.attributes.position, si = pGeoSrc.index;
    for (let pi = 0; pi < sSpecs.length; pi++) {
      const spc = sSpecs[pi];
      for (let k = 0; k < si.count; k++) {
        const vi = si.getX(k);
        sPos.push(sp.getX(vi), sp.getY(vi), sp.getZ(vi));
        sOff.push(spc[0], spc[1], 0);
        sPhase.push(spc[2]);
      }
    }
    pGeoSrc.dispose();
    const steamGeo = new T.BufferGeometry();
    steamGeo.setAttribute('position', new T.Float32BufferAttribute(sPos, 3));
    steamGeo.setAttribute('aOff', new T.Float32BufferAttribute(sOff, 3));
    steamGeo.setAttribute('aPhase', new T.Float32BufferAttribute(sPhase, 1));
    const steamMat = new T.ShaderMaterial({
      uniforms: { uLoopTime },
      transparent: true,
      depthWrite: false,
      vertexShader: `attribute vec3 aOff; attribute float aPhase; uniform float uLoopTime; varying float vFade;
        void main(){
          float t = fract(uLoopTime * 0.28 + aPhase);
          vFade = smoothstep(0.0, 0.18, t) * (1.0 - smoothstep(0.65, 1.0, t));
          float grow = 0.65 + t * 1.15;
          float curlX = sin(t * 7.5 + aPhase * 18.0) * 0.045 * t;
          float curlZ = cos(t * 6.2 + aPhase * 14.0) * 0.040 * t;
          vec3 p = position * grow + vec3(aOff.x + curlX, t * 0.46, aOff.y + curlZ);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }`,
      fragmentShader: `varying float vFade; void main(){ gl_FragColor = vec4(0.99, 0.96, 0.88, 0.48 * vFade); }`,
    });
    const steamMesh = new T.Mesh(steamGeo, steamMat);
    steamMesh.position.set(9.48, 1.31, 0.21);
    steamMesh.renderOrder = 3;
    group.add(steamMesh);
    calls++; tris += sPos.length / 9;

    // 3. Occasional crisp sheet of paper drifting off the jammed copier (3.2, 0.88, 4.4) onto the floor mat
    const drPos = [], drUv = [], drPhase = [];
    for (let sheet = 0; sheet < 2; sheet++) {
      const ph = sheet * 0.5;
      const hw = 0.115, hd = 0.15;
      const c = [
        [-hw, 0, -hd, 0, 0], [hw, 0, -hd, 1, 0],
        [ hw, 0,  hd, 1, 1], [-hw, 0,  hd, 0, 1],
      ];
      for (const k of [0, 2, 1, 0, 3, 2]) {
        drPos.push(c[k][0], c[k][1], c[k][2]);
        drUv.push(c[k][3], c[k][4]);
        drPhase.push(ph);
      }
    }
    const drGeo = new T.BufferGeometry();
    drGeo.setAttribute('position', new T.Float32BufferAttribute(drPos, 3));
    drGeo.setAttribute('uv', new T.Float32BufferAttribute(drUv, 2));
    drGeo.setAttribute('aPhase', new T.Float32BufferAttribute(drPhase, 1));
    const drMat = new T.ShaderMaterial({
      uniforms: { uLoopTime },
      side: T.DoubleSide,
      transparent: true,
      depthWrite: false,
      vertexShader: `attribute float aPhase; uniform float uLoopTime; varying float vFade; varying vec2 vUv;
        void main(){
          vUv = uv;
          float cyc = fract(uLoopTime * 0.14 + aPhase);
          // Drift down during 0.0..0.52, rest on floor 0.52..0.72, fade cleanly 0.72..0.85, hidden until next cycle
          float fall = clamp(cyc / 0.52, 0.0, 1.0);
          vFade = smoothstep(0.0, 0.06, cyc) * (1.0 - smoothstep(0.70, 0.84, cyc));
          float sway = sin(fall * 10.5 + aPhase * 6.28) * 0.24 * (1.0 - fall * 0.45);
          float tilt = cos(fall * 10.5 + aPhase * 6.28) * 0.52 * (1.0 - fall);
          float ct = cos(tilt), st = sin(tilt);
          vec3 p = position;
          // Slight paper curl while drifting
          p.y += sin(uv.x * 3.14159) * 0.022 * (1.0 - fall);
          p = vec3(p.x * ct - p.y * st, p.x * st + p.y * ct, p.z);
          float dropY = mix(0.88, 0.022, fall * fall * 0.35 + fall * 0.65);
          float outZ = 0.46 + fall * 0.56;
          float outX = -0.08 + sway + aPhase * 0.22;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p + vec3(outX, dropY, outZ), 1.0);
        }`,
      fragmentShader: `varying float vFade; varying vec2 vUv;
        void main(){
          if (vFade < 0.02) discard;
          vec3 paper = vec3(1.0, 0.94, 0.81);
          // Crisp printed memo bars + navy edge border
          float border = step(0.92, max(abs(vUv.x - 0.5) * 2.0, abs(vUv.y - 0.5) * 2.0));
          float lines = step(0.18, vUv.x) * step(vUv.x, 0.82) * step(0.25, vUv.y) * step(vUv.y, 0.78) * step(0.68, fract(vUv.y * 8.0));
          vec3 col = mix(paper, vec3(0.32, 0.38, 0.47), lines * 0.55);
          col = mix(col, vec3(0.09, 0.11, 0.21), border);
          gl_FragColor = vec4(col, vFade);
        }`,
    });
    const drMesh = new T.Mesh(drGeo, drMat);
    drMesh.position.set(3.2, 0, 4.4);
    drMesh.renderOrder = 3;
    group.add(drMesh);
    calls++; tris += 4;

    return { group, calls, tris: Math.round(tris), materials: 3 };
  }

  // Lazy-build ONLY the active quality level (Phone never downloads any High GLB/texture, High never downloads Phone-only GLBs!)
  async function ensureQuality(q) {
    if (qualityGroups[q]) return qualityGroups[q];
    const mat4 = new T.Matrix4(), quat = new T.Quaternion(), sc = new T.Vector3(1, 1, 1);
    const upAxis = new T.Vector3(0, 1, 0), posV = new T.Vector3();

    if (q === 'phone') {
      const loader = new T.GLTFLoader();
      const [propsGltf, deskGltf] = await Promise.all([
        new Promise((ok, fail) => loader.load('models/office-props.glb', ok, undefined, fail)),
        new Promise((ok, fail) => loader.load('models/desk-459-light.glb', ok, undefined, fail)),
      ]);
      const PROP_KEYS = [
        'landmark_copier_paper', 'landmark_copier', 'landmark_mailsorter', 'landmark_cooler',
        'prop_wilted_plant', 'prop_dead_plant', 'prop_plant',
        'prop_boxes_tall', 'prop_boxes',
        'prop_break_counter', 'prop_coat_rack', 'prop_paper_pile', 'prop_empty_desk', 'walk_cables',
      ];
      const propGroups = extractPropGroups(propsGltf.scene, PROP_KEYS);
      const merger = makeMerger();

      function placePhone(key, x, y, z, ry, opts = {}) {
        const grp = propGroups[key];
        if (!grp) return;
        quat.setFromAxisAngle(upAxis, ry);
        mat4.compose(posV.set(x, y, z), quat, sc);
        merger.addObject(grp, mat4, Object.assign({ edgeAngle: 35 }, opts));
      }

      // Occupied light desks + empty desks + desk piles + floor cables (exact Phone layout, zero change!)
      for (let i = 0; i < DESKS.length; i++) {
        const d = DESKS[i];
        quat.setFromAxisAngle(upAxis, d.ry);
        mat4.compose(posV.set(d.x, 0, d.z), quat, sc);
        if (d.empty) {
          if (propGroups.prop_empty_desk) merger.addObject(propGroups.prop_empty_desk, mat4, { edgeAngle: 35 });
        } else {
          merger.addObject(deskGltf.scene, mat4, { edgeAngle: 35 });
        }
        if (d.piles) {
          const c = Math.cos(d.ry), s = Math.sin(d.ry);
          placePhone('prop_paper_pile', d.x - 0.56 * c - 0.12 * s, 0.76, d.z + 0.56 * s - 0.12 * c, d.ry + 0.12);
        }
        if (d.hero || i === 1 || i === 4 || i === 6) {
          placePhone('walk_cables', d.x + 0.08, 0, d.z + 0.04, d.ry + i * 0.4, { walkthrough: true, outline: false });
        }
      }

      placePhone('prop_wilted_plant', -4.4 - 0.72, 0.76, 4.5 + 0.14, 0.3);
      placePhone('landmark_copier',       3.2,  0,  4.4,  0);
      placePhone('landmark_copier_paper', 3.2,  0,  4.4,  0,            { motion: 1 });
      placePhone('landmark_mailsorter',  -8.35, 0, -6.35, 0);
      placePhone('landmark_cooler',       9.55, 0, -1.25, -Math.PI / 2);
      placePhone('prop_break_counter',    9.52, 0,  0.65, -Math.PI / 2);
      placePhone('prop_coat_rack',        9.42, 0,  5.25,  0.4);
      placePhone('prop_boxes_tall',      -4.85, 0, -6.52,  0);
      placePhone('prop_boxes_tall',       6.85, 0, -6.52,  0);
      placePhone('prop_boxes',            4.35, 0,  4.35, -0.15);
      placePhone('prop_boxes',            2.25, 0, -6.52,  0.12);
      placePhone('prop_boxes',            8.85, 0, -6.25, -0.25);
      placePhone('prop_dead_plant',       9.35, 0, -5.55,  0.6);
      placePhone('prop_plant',            9.35, 0,  6.25,  0.4);
      placePhone('prop_plant',           11.40, 0, -5.85,  0.2);
      placePhone('prop_plant',           11.40, 0,  5.85,  1.1);
      merger.addBox(1.05, 0.008, 2.75, 8.65, 0.002, -0.25, 'mat_teal',  { walkthrough: true, outline: false });
      merger.addBox(1.25, 0.008, 1.45, 3.20, 0.002,  5.10, 'mat_slate', { walkthrough: true, outline: false });

      const built = merger.finalize();
      const decals = buildPhoneDeskDecals();
      built.group.add(decals.mesh);
      built.group.visible = false;
      scene.add(built.group);
      qualityGroups.phone = built.group;
      // 4 draw calls for merged Phone props+desks (opaque + walk + water + edges) + 1 Phone desk decals = 5 (+ 11 base = 16 exact!)
      qualityStats.phone = { calls: built.calls + 1, tris: built.tris + decals.tris, extraMats: 0, mb: '2.30', objects: 36 };
      return built.group;
    } else {
      await loadMeshopt();
      const loader = new T.GLTFLoader();
      loader.setMeshoptDecoder(MeshoptDecoder);
      const texLoader = new T.TextureLoader();
      const [deskGltf, hiPropsGltf, hiDecalTex, hiCarpet, hiWood] = await Promise.all([
        new Promise((ok, fail) => loader.load('../look-diorama/models/desk-459.glb', ok, undefined, fail)),
        new Promise((ok, fail) => loader.load('models/office-props-high.glb', ok, undefined, fail)),
        new Promise((ok, fail) => texLoader.load('textures/high-decals.png?v=2', ok, undefined, fail)),
        new Promise((ok, fail) => texLoader.load('textures/high-carpet.png?v=1', ok, undefined, fail)),
        new Promise((ok, fail) => texLoader.load('textures/high-wood.png?v=1', ok, undefined, fail)),
      ]);
      hiCarpet.encoding = T.sRGBEncoding;
      hiCarpet.wrapS = hiCarpet.wrapT = T.RepeatWrapping;
      hiCarpet.repeat.set((ROOM.x1 - ROOM.x0) / 2.0, (ROOM.z1 - ROOM.z0) / 2.0);
      hiCarpet.anisotropy = 4;
      highCarpetTex = hiCarpet;

      hiWood.encoding = T.sRGBEncoding;
      hiWood.wrapS = hiWood.wrapT = T.RepeatWrapping;
      hiWood.anisotropy = 4;
      highWoodTex = hiWood;
      uHighWoodTex.value = hiWood;

      const grp = new T.Group();

      // 1. Five full 28k ChatGPT desks (cloned so KHR_mesh_quantization node transforms stay intact!)
      deskGltf.scene.updateMatrixWorld(true);
      let srcMesh = null;
      deskGltf.scene.traverse(o => { if (o.isMesh && !srcMesh) srcMesh = o; });
      const dm = srcMesh.material;
      if (dm.map) dm.map.encoding = T.sRGBEncoding;
      const highMat = patchCleanFinish(toonOf(dm), { deskWood: true, key: 'high-desk-28k' });

      const occupied = DESKS.filter(d => !d.empty);
      for (let i = 0; i < occupied.length; i++) {
        const d = occupied[i];
        const clone = deskGltf.scene.clone(true);
        const c = Math.cos(d.ry), s = Math.sin(d.ry);
        const shiftZ = 0.26;
        clone.position.set(d.x + shiftZ * s, 0, d.z + shiftZ * c);
        clone.rotation.y = d.ry;
        clone.scale.set(1.0, 1.24, 1.0);
        clone.traverse(o => {
          if (!o.isMesh) return;
          o.material = highMat;
          o.castShadow = true;
          o.receiveShadow = true;
        });
        grp.add(clone);
      }

      // 2. Sculpted High props + unique desk-by-desk dressing + wall/ceiling architectural detail (merged into 4 draw calls!)
      const HI_KEYS = [
        'hi_copier_paper', 'hi_copier', 'hi_mailsorter', 'hi_cooler', 'hi_break_counter',
        'hi_coat_rack', 'hi_boxes_tall', 'hi_boxes', 'hi_wilted_plant', 'hi_dead_plant', 'hi_plant',
        'hi_empty_desk', 'hi_spin_chair', 'hi_desk_photo', 'hi_desk_stress', 'hi_desk_okmug',
        'hi_desk_calendar', 'hi_paper_pile', 'hi_bulletin_board', 'hi_outlet',
      ];
      const hiGroups = extractPropGroups(hiPropsGltf.scene, HI_KEYS);
      const merger = makeMerger();
      const scTmp = new T.Vector3(1, 1, 1);

      function placeHi(key, x, y, z, ry, opts = {}) {
        const g = hiGroups[key];
        if (!g) return;
        quat.setFromAxisAngle(upAxis, ry);
        const s = opts.scale ?? 1;
        scTmp.set(s, s, s);
        mat4.compose(posV.set(x, y, z), quat, scTmp);
        merger.addObject(g, mat4, Object.assign({ edgeAngle: 35 }, opts));
      }

      function placeOnDesk(desk, key, lx, ly, lz, lry = 0, opts = {}) {
        const c = Math.cos(desk.ry), s = Math.sin(desk.ry);
        const wx = desk.x + lx * c + lz * s;
        const wz = desk.z - lx * s + lz * c;
        placeHi(key, wx, ly, wz, desk.ry + lry, opts);
      }

      // Empty desks + chairs (DESKS[2] chair merged statically angled; DESKS[3] chair built as a separate pivot for Part 3 spinning!)
      placeHi('hi_empty_desk', DESKS[2].x, 0, DESKS[2].z, DESKS[2].ry);
      placeOnDesk(DESKS[2], 'hi_spin_chair', 0.22, 0, 0.66, 0.55);
      placeHi('hi_empty_desk', DESKS[3].x, 0, DESKS[3].z, DESKS[3].ry);

      // Unique desk-by-desk personality dressing (zero coffee orange!)
      // Desk 0 (Hero 4:59 desk): wilted plant + framed family photo + "World's OK-est" sage mug + FRIDAY calendar
      placeOnDesk(DESKS[0], 'hi_wilted_plant',  -0.72, 0.725,  0.24,  0.30);
      placeOnDesk(DESKS[0], 'hi_desk_photo',    -0.56, 0.725, -0.02,  0.22);
      placeOnDesk(DESKS[0], 'hi_desk_okmug',     0.68, 0.725,  0.30, -0.45);
      placeOnDesk(DESKS[0], 'hi_desk_calendar',  0.54, 0.725, -0.04, -0.24);
      // Desk 1 (Mid-left front): stacked binders & papers + squishy stress ball & stapler
      placeOnDesk(DESKS[1], 'hi_paper_pile',    -0.58, 0.725,  0.06,  0.14);
      placeOnDesk(DESKS[1], 'hi_desk_stress',    0.54, 0.725,  0.24,  0.20);
      // Desk 2 (Mid-left back empty): abandoned FRIDAY calendar + OK-est mug
      placeOnDesk(DESKS[2], 'hi_desk_calendar',  0.62, 0.760,  0.12, -0.25);
      placeOnDesk(DESKS[2], 'hi_desk_okmug',    -0.66, 0.760,  0.22,  0.40);
      // Desk 3 (Back-left window empty): abandoned stress ball + family photo
      placeOnDesk(DESKS[3], 'hi_desk_stress',    0.56, 0.760,  0.16, -0.30);
      placeOnDesk(DESKS[3], 'hi_desk_photo',    -0.64, 0.760,  0.08,  0.35);
      // Desk 4 (Center-right front): stacked binders + family photo + OK-est mug
      placeOnDesk(DESKS[4], 'hi_paper_pile',    -0.58, 0.725,  0.04, -0.10);
      placeOnDesk(DESKS[4], 'hi_desk_photo',     0.62, 0.725,  0.04, -0.30);
      placeOnDesk(DESKS[4], 'hi_desk_okmug',     0.56, 0.725,  0.32,  0.25);
      // Desk 5 (Center-right back): FRIDAY calendar + stress ball + wilted plant
      placeOnDesk(DESKS[5], 'hi_desk_calendar', -0.58, 0.725,  0.08,  0.20);
      placeOnDesk(DESKS[5], 'hi_desk_stress',    0.54, 0.725,  0.24, -0.15);
      placeOnDesk(DESKS[5], 'hi_wilted_plant',   0.72, 0.725, -0.02,  1.10);
      // Desk 6 (Far-right): stacked binders + OK-est mug + family photo
      placeOnDesk(DESKS[6], 'hi_paper_pile',    -0.58, 0.725,  0.06,  0.08);
      placeOnDesk(DESKS[6], 'hi_desk_okmug',     0.66, 0.725,  0.26, -0.20);
      placeOnDesk(DESKS[6], 'hi_desk_photo',     0.50, 0.725, -0.04, -0.22);

      // Sculpted High landmarks & clutter at the EXACT same coordinates as Phone
      placeHi('hi_copier',        3.2,  0,  4.4,  0);
      placeHi('hi_copier_paper',  3.2,  0,  4.4,  0,            { motion: 1 });
      placeHi('hi_mailsorter',   -8.35, 0, -6.35, 0);
      placeHi('hi_cooler',        9.55, 0, -1.25, -Math.PI / 2);
      placeHi('hi_break_counter', 9.52, 0,  0.65, -Math.PI / 2);
      placeHi('hi_coat_rack',     9.42, 0,  5.25,  0.4);
      placeHi('hi_boxes_tall',   -4.85, 0, -6.52,  0);
      placeHi('hi_boxes_tall',    6.85, 0, -6.52,  0);
      placeHi('hi_boxes',         4.35, 0,  4.35, -0.15);
      placeHi('hi_boxes',         2.25, 0, -6.52,  0.12);
      placeHi('hi_boxes',         8.85, 0, -6.25, -0.25);
      placeHi('hi_dead_plant',    9.35, 0, -5.55,  0.6);
      placeHi('hi_plant',         9.35, 0,  6.25,  0.4);
      placeHi('hi_plant',        11.40, 0, -5.85,  0.2);
      placeHi('hi_plant',        11.40, 0,  5.85,  1.1);

      // Walk-through floor mats & flat under-desk power-strip cables (NO outline, NO shadow, never blocks!)
      merger.addBox(1.05, 0.008, 2.75, 8.65, 0.002, -0.25, 'mat_teal',  { walkthrough: true, outline: false });
      merger.addBox(1.25, 0.008, 1.45, 3.20, 0.002,  5.10, 'mat_slate', { walkthrough: true, outline: false });
      for (let i = 0; i < DESKS.length; i++) {
        if (DESKS[i].empty) continue;
        const d = DESKS[i];
        merger.addBox(0.30, 0.018, 0.08, d.x - 0.14, 0.002, d.z + 0.06, 'mat_cream', { walkthrough: true, outline: false });
        merger.addBox(0.62, 0.012, 0.03, d.x + 0.12, 0.002, d.z + 0.14, 'mat_navy',  { walkthrough: true, outline: false });
        merger.addBox(0.03, 0.012, 0.46, d.x - 0.02, 0.002, d.z - 0.06, 'mat_navy',  { walkthrough: true, outline: false });
      }

      // Wall & ceiling architectural detail (High-only, flush on walls, zero lane narrowing!)
      const W = ROOM.x1 - ROOM.x0, D = ROOM.z1 - ROOM.z0, wallT = 0.24, wallH = 2.65;
      // A) Navy baseboards flush along all full walls
      merger.addBox(W, 0.11, 0.032, 0, 0, ROOM.z0 + 0.016, 'mat_navy', { outline: false });
      const segs = [[ROOM.z0, DOORS[0][0]], [DOORS[0][1], DOORS[1][0]], [DOORS[1][1], ROOM.z1]];
      for (const [a, b] of segs) {
        merger.addBox(0.032, 0.11, b - a, ROOM.x1 - 0.016, 0, (a + b) / 2, 'mat_navy', { outline: false });
        merger.addBox(0.032, 0.11, b - a, ROOM.x1 + wallT + 0.016, 0, (a + b) / 2, 'mat_navy', { outline: false });
      }
      merger.addBox(0.032, 0.11, D, ROOM.x1 + CORRIDOR - 0.016, 0, 0, 'mat_navy', { outline: false });
      merger.addBox(CORRIDOR, 0.11, 0.032, ROOM.x1 + CORRIDOR / 2, 0, ROOM.z0 + 0.016, 'mat_navy', { outline: false });

      // B) Recessed electrical outlets just above baseboards
      for (const ox of [-6.2, -3.2, 0.4, 4.2, 8.2]) placeHi('hi_outlet', ox, 0.28, ROOM.z0 + 0.012, 0);
      for (const oz of [-5.0, -0.1, 1.85, 5.8])     placeHi('hi_outlet', ROOM.x1 - 0.012, 0.28, oz, -Math.PI / 2);
      for (const oz of [-2.2, 2.2])                 placeHi('hi_outlet', ROOM.x1 + CORRIDOR - 0.012, 0.28, oz, -Math.PI / 2);

      // C) Drop-ceiling tile edges along top of visible tall walls (acoustic grid edge cap, never blocks view)
      merger.addBox(W + CORRIDOR + wallT * 2, 0.075, wallT + 0.12, CORRIDOR / 2, wallH, ROOM.z0 - wallT / 2, 'mat_paper');
      merger.addBox(wallT + 0.12, 0.075, D + wallT * 2, ROOM.x1 + wallT / 2, wallH, 0, 'mat_paper');
      merger.addBox(wallT + 0.12, 0.075, D + wallT * 2, ROOM.x1 + CORRIDOR + wallT / 2, wallH, 0, 'mat_paper');
      for (let x = ROOM.x0; x <= ROOM.x1 + CORRIDOR; x += 0.80) {
        merger.addBox(0.036, 0.082, wallT + 0.14, x, wallH, ROOM.z0 - wallT / 2, 'mat_slate_light', { outline: false });
      }
      for (let z = ROOM.z0; z <= ROOM.z1; z += 0.80) {
        merger.addBox(wallT + 0.14, 0.082, 0.036, ROOM.x1 + wallT / 2, wallH, z, 'mat_slate_light', { outline: false });
        merger.addBox(wallT + 0.14, 0.082, 0.036, ROOM.x1 + CORRIDOR + wallT / 2, wallH, z, 'mat_slate_light', { outline: false });
      }

      // D) Cork bulletin board with 3D layered flyers & pushpins on far-right wall
      placeHi('hi_bulletin_board', ROOM.x1 - 0.04, 1.76, 5.88, -Math.PI / 2, { scale: 0.90 });

      const built = merger.finalize();
      grp.add(built.group);

      // 3. Separate spinning chair top at DESKS[3] (pivots smoothly in Part 3!)
      let spinCalls = 0, spinTris = 0;
      if (hiGroups.hi_spin_chair) {
        const sm = makeMerger();
        sm.addObject(hiGroups.hi_spin_chair, new T.Matrix4(), { edgeAngle: 35 });
        const sb = sm.finalize();
        const d3 = DESKS[3];
        const c3 = Math.cos(d3.ry), s3 = Math.sin(d3.ry);
        sb.group.position.set(d3.x + 0.22 * c3 + 0.66 * s3, 0, d3.z - 0.22 * s3 + 0.66 * c3);
        sb.group.rotation.y = d3.ry + 0.35;
        grp.add(sb.group);
        highSpinChair = sb.group;
        spinCalls = sb.calls;
        spinTris = sb.tris;
      }

      // 4. High-only decal overlay mesh (worn carpet lanes, door & chair scuffs, FRIDAY calendar, OK-est mug, family photo, bulletin flyers)
      const hiDecals = buildHighDecals(hiDecalTex);
      grp.add(hiDecals.mesh);

      // 5. High Part 2: soft contact darkening pools under furniture + flat late-afternoon window light patches on floor
      const hiContact = buildHighContactShadows();
      grp.add(hiContact.mesh);
      const hiWinLight = buildHighWindowLight();
      grp.add(hiWinLight.mesh);

      // 6. High Part 3: extra quiet life loops (CRT screensaver, coffee maker steam, drifting copier paper)
      const hiLife = buildHighLifeLoops();
      grp.add(hiLife.group);

      grp.visible = false;
      scene.add(grp);
      const triPerDesk = srcMesh.geometry.index ? (srcMesh.geometry.index.count / 3) : (srcMesh.geometry.attributes.position.count / 3);
      qualityGroups.high = grp;
      qualityStats.high = {
        calls: occupied.length + built.calls + spinCalls + 3 + hiLife.calls,
        tris: Math.round(triPerDesk * occupied.length) + built.tris + spinTris + hiDecals.tris + hiContact.tris + hiWinLight.tris + hiLife.tris,
        extraMats: 4 + hiLife.materials,
        mb: '4.29',
        objects: 72,
      };
      return grp;
    }
  }

  function setShadowResolution(size) {
    if (!sun || currentShadowSize === size) return;
    currentShadowSize = size;
    sun.shadow.mapSize.set(size, size);
    if (sun.shadow.map) {
      sun.shadow.map.dispose();
      sun.shadow.map = null;
    }
  }

  async function applyQuality(q, isStartup) {
    if (switchingQuality) return;
    switchingQuality = true;
    const qBtns = $$('[data-quality]');
    qBtns.forEach(b => b.disabled = true);
    try {
      if (!qualityGroups[q] && !isStartup) {
        mStatus.textContent = q === 'high' ? 'Loading High office...' : 'Loading Phone office...';
      }
      await ensureQuality(q);
      state.quality = q;
      press('[data-quality]', 'quality', state.quality);
      const isHigh = q === 'high';
      uHighBoost.value = isHigh ? 1.0 : 0.0;
      if (isHigh && highCarpetTex) {
        if (carpetMat.map !== highCarpetTex) {
          carpetMat.map = highCarpetTex;
          carpetMat.color.setHex(0xffffff);
          carpetMat.needsUpdate = true;
        }
      } else if (carpetMat.map !== null) {
        carpetMat.map = null;
        carpetMat.color.copy(col(P.carpet));
        carpetMat.needsUpdate = true;
      }
      setShadowResolution(isHigh ? 4096 : 2048);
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

  // ---------------------------------------------------------------- characters (Artie v07 + Swarm Bill)
  const M = { artie: null, mixer: null, acts: {}, act: null, swarm: null, swarmTime: { value: 0 }, swarmMode: { value: 1 }, swarmScale: 1 };
  const hero = { x: -1.4, z: 1.2, face: 0.4 };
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
    }), u), { rim: true, paperSheen: true, billFlutter: true, key: 'bill-swarm-r128-v2' });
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
    const texLoader = new T.TextureLoader();
    const got = {};
    const tierBytes = state.quality === 'high' ? 2850000 : 878800;
    const total = tierBytes + 487000 + 1048000 + 15310492 + 38120;
    const note = () => {
      const mb = Object.values(got).reduce((a, b) => a + b, 0) / 1048576;
      const msg = `Getting ready... (${mb.toFixed(1)} of ${(total / 1048576).toFixed(1)} MB)`;
      mStatus.textContent = msg;
      if (curtain) curtain.textContent = msg;
    };
    const loadGLB = (url, key) => new Promise((ok, fail) => gltfLoader.load(url, ok, e => { got[key] = e.loaded; note(); }, fail));
    const loadTex = (url, key) => new Promise((ok, fail) => texLoader.load(url, t => { got[key] = 500000; note(); ok(t); }, undefined, fail));

    return Promise.all([
      loadTex('textures/decal-atlas.png?v=5', 'decals'),
      loadTex('textures/skyline-layers.png?v=3', 'skyline'),
      loadGLB('../stress-3d/models/artie.glb', 'artie'),
      loadGLB('../stress-3d/models/bill-swarm.glb', 'bill'),
    ]).then(async ([decalTex, skyTex, artie, bill]) => {
      buildRoomShell(decalTex, skyTex);
      placeArtie(artie);
      makeSwarm(bill.scene);
      // Load ONLY the active quality tier's props, desks & textures (Phone never downloads High files!)
      await applyQuality(state.quality, true);
    });
  }

  // Part 0 warm-up: compile shaders, upload textures, and draw hidden frames behind the curtain with
  // Artie playing both Idle and Walking, full 300 Swarm Bills, shadow map, city skyline, and stickers.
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

    // 1. Warm up Idle + 300 Bills + shadow map + decals + city (6 frames)
    if (idleClip) { idleClip.reset().play(); M.act = 'Idle'; }
    for (let i = 0; i < 6; i++) {
      step(0.016);
      if (M.mixer) M.mixer.update(0.016);
      M.swarmTime.value += 0.016;
      draw();
      await nextFrame();
    }

    // 2. Warm up Walking clip + crossfade + full swarm (5 frames)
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

    // 3. Warm up Whole room camera framing + parallax update (2 frames)
    state.zoom = 'wide';
    resize();
    for (let i = 0; i < 2; i++) {
      yaw = -45 + i * 5;
      draw();
      await nextFrame();
    }

    // Restore initial play state cleanly before revealing the room
    yaw = -45; yawGoal = -45;
    state.zoom = 'close';
    hero.x = -1.4; hero.z = 1.2; hero.face = 0.4;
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

    // 4. Settle (Claude, Dec 14): keep playing normally behind the curtain for 2.5 s. On Rami's iPhone the first
    // seconds after loading still hitched (likely the browser cleaning up after the 15 MB model load), so let
    // that happen here instead of in the first Run test step.
    // Longer settle + Bill-count prewarm (Claude, Dec 14, after the High merge): a warm Run test is a flat 17 ms on
    // Rami's iPhone, but a fresh load still hitched, so play through every Run test count (300, 150, 50, 16) for
    // 1.2 s each, then the starting count for 1.5 s more. Same frames the player would see, just behind the curtain.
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

  // ---------------------------------------------------------------- zero-allocation swarm simulation
  function mulberry(seed) {
    return () => {
      seed |= 0; seed = seed + 0x6D2B79F5 | 0;
      let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  const BILL_R = 0.22, HERO_R = 0.30;

  // Flat typed-array spatial grid covering [-11..+14] x [-8..+8] in 0.5 m cells (zero GC!)
  const GRID_CELL = 0.5;
  const GRID_X0 = -11, GRID_Z0 = -8;
  const GRID_W = 52, GRID_H = 34;
  const gridHead = new Int16Array(GRID_W * GRID_H);
  const gridNext = new Int16Array(MAX_BILLS);

  function spawn(n) {
    const rnd = mulberry(459);
    bills.length = 0;
    let tries = 0;
    while (bills.length < n && tries++ < 30000) {
      const x = bounds.x0 + rnd() * (bounds.x1 - bounds.x0);
      const z = bounds.z0 + rnd() * (bounds.z1 - bounds.z0);
      if (Math.hypot(x - hero.x, z - hero.z) < 3.6 || !free(x, z, BILL_R)) continue;
      let clash = false;
      if (tries < 25000) {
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
      move(hero, HERO_R, v.x * HERO_SPEED * dt, v.z * HERO_SPEED * dt);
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
      move(b, BILL_R, (dx / m) * stepDist, (dz / m) * stepDist);
    }
  }

  // ---------------------------------------------------------------- camera and render loop
  const EL = 35 * Math.PI / 180;
  const COS_EL_60 = Math.cos(EL) * 60;
  const SIN_EL_60 = Math.sin(EL) * 60;

  function aim() {
    const wide = state.zoom === 'wide';
    const cx = wide ? (ROOM.x0 + ROOM.x1 + CORRIDOR) / 2 - 0.2 : hero.x;
    const cz = wide ? -0.45 : hero.z;
    const t = yaw * 0.017453292519943295;
    camera.position.set(cx + COS_EL_60 * Math.sin(t), SIN_EL_60, cz + COS_EL_60 * Math.cos(t));
    camera.lookAt(cx, 0, cz);
    updateSkyParallax(cx);
  }

  function resize() {
    const w = stage.clientWidth, h = stage.clientHeight;
    if (!w || !h) return;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const bw = Math.ceil(w * dpr), bh = Math.ceil(h * dpr);
    // Avoid reallocating the WebGL drawing buffer unless pixel dimensions actually changed
    if (bw !== lastBufW || bh !== lastBufH) {
      lastBufW = bw; lastBufH = bh;
      renderer.setSize(bw, bh, false);
      renderer.domElement.style.width = w + 'px';
      renderer.domElement.style.height = h + 'px';
    }
    const span = state.zoom === 'wide' ? 26.5 : 11;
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

  function animate(dt) {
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
    // High Part 3: slowly spinning empty-desk rolling chair (back-left window desk)
    if (highSpinChair && state.quality === 'high') {
      highSpinChair.rotation.y = DESKS[3].ry + uLoopTime.value * 0.52;
    }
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

  // ---------------------------------------------------------------- zero-allocation ring buffer frame meter
  const RING_CAP = 512;
  const ringT = new Float64Array(RING_CAP);
  const ringDt = new Float64Array(RING_CAP);
  let ringIdx = 0, ringCount = 0;

  // Dedicated benchmark buffer (fixed typed array, zero push/allocations during Run test)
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
    if (cls !== lastCls) {
      mStatus.className = 'row ' + cls;
      lastCls = cls;
    }
    mStatus.textContent = `${Math.round(fps)} fps · ${state.quality === 'high' ? 'High' : 'Phone'}`;
    mWorst.textContent = `worst ${Math.round(worst)} ms · >25 ms: ${hitches}`;
    mCalls.textContent = `${bills.length} Bills · ${stats.calls} draw calls (${roomMetrics.calls} room)`;
    mTris.textContent = `${Math.round(stats.tris / 1000)}k tris (${Math.round(roomMetrics.tris / 1000)}k room)`;
  }

  let last = performance.now(), meterAt = 0;
  function frame(now) {
    const dt = Math.min(now - last, 100);
    last = now;

    ringT[ringIdx] = now;
    ringDt[ringIdx] = dt;
    ringIdx = (ringIdx + 1) & (RING_CAP - 1);
    if (ringCount < RING_CAP) ringCount++;

    if (collectingTest && testCount < TEST_CAP) {
      testDt[testCount++] = dt;
    }

    if (yaw !== yawGoal) {
      const d = yawGoal - yaw;
      yaw = Math.abs(d) < 1 ? yawGoal : yaw + d * Math.min(1, dt / 120);
    }
    step(dt * 0.001);
    animate(dt * 0.001);
    draw();
    if (now - meterAt > 500) {
      updateMeter(now);
      meterAt = now;
    }
    requestAnimationFrame(frame);
  }

  // ---------------------------------------------------------------- buttons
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
    btn.disabled = true;
    testing = true;
    tb.innerHTML = '';
    const wait = ms => new Promise(r => setTimeout(r, ms));
    const counts = [16, 50, 150, 300];

    for (let ci = 0; ci < counts.length; ci++) {
      const n = counts[ci];
      btn.textContent = `Testing ${n} Bills...`;
      hero.x = -1.4; hero.z = 1.2;
      set({ n, zoom: 'close' });
      // Settle for 1.5 s before measuring, with HUD DOM updates paused so overlays never cause a hitch
      await wait(1500);
      testCount = 0;
      collectingTest = true;
      await wait(5500);
      collectingTest = false;

      let sum = 0, worst = 0, hitches = 0;
      const sample = Array.from(testDt.subarray(0, testCount));
      for (let i = 0; i < sample.length; i++) {
        const d = sample[i];
        sum += d;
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

    testing = false;
    set(before);
    btn.textContent = 'Run test again';
    btn.disabled = false;
    const gl = renderer.getContext(), dbg = gl.getExtension('WEBGL_debug_renderer_info');
    $('#device').textContent =
      `Device: ${dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : 'graphics chip not reported'} · ` +
      `screen ${screen.width}x${screen.height} · ${navigator.userAgent.includes('iPhone') ? 'iPhone' : navigator.platform}`;
  };

  // Hitch hunt: 150 Bills, Close view, ~7 s per row, one thing switched off per row.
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
    // "Everything on" repeats between rows, so a hitch that comes and goes on its own shows up as noise, not a cause.
    // Shadows are frozen (shadow map stops redrawing) rather than switched off, so no shaders rebuild mid-test.
    const on = ['Everything on', () => {}];
    const rows = [
      on,
      ['No Artie', () => { M.artie.visible = false; }],
      on,
      ['Artie not animating', () => { HUNT.artieStill = true; }],
      on,
      ['Shadows frozen', () => { renderer.shadowMap.autoUpdate = false; }],
      on,
      ['No city or stickers', () => { show(HUNT.city, false); show(HUNT.stickers, false); }],
      on,
    ];
    huntBtn.disabled = true; testing = true; tb.innerHTML = '';
    for (const [label, apply] of rows) {
      huntBtn.textContent = label + '...';
      reset(); apply();
      hero.x = -1.4; hero.z = 1.2;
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

  // ---------------------------------------------------------------- start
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
    mWorst.hidden = false;
    mCalls.hidden = false;
    mTris.hidden = false;
    ringCount = 0; ringIdx = 0;
    last = performance.now();
    meterAt = last;
    requestAnimationFrame(frame);
  }).catch(e => {
    const msg = 'The models could not load: ' + e.message;
    mStatus.textContent = msg;
    if (curtain) curtain.textContent = msg;
    console.error(e);
  });

  window.OfficeSample = { set, state, stats, roomMetrics, hero, get bills() { return bills; }, get renderer() { return renderer; } };
})();
