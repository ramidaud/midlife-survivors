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

  const plan = planCampus(OFFICE_LAYOUT, OFFICE.pixels);
  const ROOM = {x0:-plan.X, x1:plan.X, z0:-plan.Z, z1:plan.Z};
  const yaw = -45;
  const uFinish = { value: 1.0 };   // Part C lighting finish uniform (1 = On, 0 = plain Soft)
  const uLoopTime = { value: 0.0 }; // Part D shared quiet-office animation clock (zero extra draw calls)
  const uHeroPos = { value: new T.Vector3(0, 0.90, 0) }; // Part D hero position for tall-blocker dither fade
  let clockHandMesh = null;
  let sharedDecalMat = null;
  let catalog;
  const qualityGroups = { phone: null, high: null };
  // ---------------------------------------------------------------- campus collision, shared by both tiers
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
  const bounds = { x0: ROOM.x0 + 0.4, x1: ROOM.x1 - 0.4, z0: ROOM.z0 + 0.4, z1: ROOM.z1 - 0.4 };

  function move(a, r, dx, dz) {
    if (dx && free(a.x + dx, a.z, r)) a.x += dx;
    if (dz && free(a.x, a.z + dz, r)) a.z += dz;
    if (a.x < bounds.x0) a.x = bounds.x0; else if (a.x > bounds.x1) a.x = bounds.x1;
    if (a.z < bounds.z0) a.z = bounds.z0; else if (a.z > bounds.z1) a.z = bounds.z1;
  }

  for (const b of plan.solids) block(b.x-b.w/2,b.x+b.w/2,b.z-b.d/2,b.z+b.d/2);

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
    const tag = 'clean-finish-' + (opts.crease ? 'c' : '') + (opts.motion ? 'm' : '') + (opts.tallFade ? 't' : '') + (opts.rim ? 'r' : '') + (opts.key || 'std');
    mat.onBeforeCompile = sh => {
      if (prev) prev(sh);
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
      let fDecl = 'uniform float uFinish;\n';
      let fColor = '';
      if (opts.crease) {
        fDecl += 'varying float vCrease;\n';
        fColor += '\ndiffuseColor.rgb *= mix(1.0, vCrease, uFinish);';
      }
      if (opts.tallFade) {
        // Screen-door 4x4 Bayer dither fade (~28% opacity) whenever a tall piece sits between camera and Artie
        fDecl += `uniform vec3 uHeroPos;\nvarying float vTall;\nvarying vec3 vWPos;\n
        float msBayer4(vec2 p) {
          vec2 m = mod(floor(p), 4.0);
          float x = m.x, y = m.y;
          float b = (y < 0.5) ? (x < 0.5 ? 0.0 : x < 1.5 ? 8.0 : x < 2.5 ? 2.0 : 10.0)
                  : (y < 1.5) ? (x < 0.5 ? 12.0 : x < 1.5 ? 4.0 : x < 2.5 ? 14.0 : 6.0)
                  : (y < 2.5) ? (x < 0.5 ? 3.0 : x < 1.5 ? 11.0 : x < 2.5 ? 1.0 : 9.0)
                              : (x < 0.5 ? 15.0 : x < 1.5 ? 7.0 : x < 2.5 ? 13.0 : 5.0);
          return (b + 0.5) / 16.0;
        }\n`;
        fColor += `\nif (vTall > 0.5 && vWPos.y > 0.15) {
          vec3 msD = vWPos - uHeroPos;
          vec3 msV = vec3(-0.5792, 0.5736, 0.5792);
          float msAlong = dot(msD, msV);
          if (msAlong > 0.05 && msAlong < 6.5) {
            float msSX = abs(dot(msD, vec3(0.7071, 0.0, 0.7071)));
            float msSY = abs(dot(msD, vec3(0.4056, 0.8192, -0.4056)));
            float msDist = length(vec2(msSX / 1.15, msSY / 1.40));
            if (msDist < 1.0) {
              float msKeep = mix(0.28, 1.0, smoothstep(0.62, 1.0, msDist));
              if (msBayer4(gl_FragCoord.xy) > msKeep) discard;
            }
          }
        }`;
      }
      sh.fragmentShader = fDecl + (fColor
        ? sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>' + fColor)
        : sh.fragmentShader);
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

  // Share materials across areas and tiers.
  const solidRoomMat = patchCleanFinish(new T.MeshToonMaterial({ vertexColors: true, gradientMap: toonSteps }), { crease: true, motion: true, tallFade: true, key: 'room' });
  const waterMat = new T.MeshToonMaterial({ color: col(P.water), gradientMap: toonSteps, transparent: true, opacity: 0.50 });
  const carpetMat = patchCleanFinish(new T.MeshToonMaterial({ color: col(P.carpet), gradientMap: toonSteps }), { key: 'carpet' });
  const edgeMat = new T.LineBasicMaterial({ color: col(P.navy) });
  edgeMat.onBeforeCompile = sh => {
    sh.uniforms.uHeroPos = uHeroPos;
    sh.vertexShader = 'attribute float aTall;\nvarying float vTall;\nvarying vec3 vWPos;\n' +
      sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvTall = aTall;\nvWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = `uniform vec3 uHeroPos;\nvarying float vTall;\nvarying vec3 vWPos;\n
    float msBayer4(vec2 p) {
      vec2 m = mod(floor(p), 4.0);
      float x = m.x, y = m.y;
      float b = (y < 0.5) ? (x < 0.5 ? 0.0 : x < 1.5 ? 8.0 : x < 2.5 ? 2.0 : 10.0)
              : (y < 1.5) ? (x < 0.5 ? 12.0 : x < 1.5 ? 4.0 : x < 2.5 ? 14.0 : 6.0)
              : (y < 2.5) ? (x < 0.5 ? 3.0 : x < 1.5 ? 11.0 : x < 2.5 ? 1.0 : 9.0)
                          : (x < 0.5 ? 15.0 : x < 1.5 ? 7.0 : x < 2.5 ? 13.0 : 5.0);
      return (b + 0.5) / 16.0;
    }\n` + sh.fragmentShader.replace(
      '#include <color_fragment>',
      `#include <color_fragment>
      if (vTall > 0.5 && vWPos.y > 0.15) {
        vec3 msD = vWPos - uHeroPos;
        float msAlong = dot(msD, vec3(-0.5792, 0.5736, 0.5792));
        if (msAlong > 0.05 && msAlong < 6.5) {
          float msSX = abs(dot(msD, vec3(0.7071, 0.0, 0.7071)));
          float msSY = abs(dot(msD, vec3(0.4056, 0.8192, -0.4056)));
          float msDist = length(vec2(msSX / 1.15, msSY / 1.40));
          if (msDist < 1.0) {
            float msKeep = mix(0.28, 1.0, smoothstep(0.62, 1.0, msDist));
            if (msBayer4(gl_FragCoord.xy) > msKeep) discard;
          }
        }
      }`
    );
  };
  edgeMat.customProgramCacheKey = () => 'edge-tall-fade';

  function makeMerger() {
    const opaqueP = [], opaqueN = [], opaqueC = [], opaqueA = [], opaqueM = [], opaqueT = [];
    const walkP = [], walkN = [], walkC = [], walkA = [], walkM = [], walkT = [];
    const waterP = [], waterN = [];
    const edgePos = [], edgeTall = [];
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
      const tall = opts.tall ? 1.0 : 0.0;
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
          opaqueT.push(tall);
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
          edgeTall.push(tall);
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
          tall: !!opts.tall,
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
        geo.setAttribute('aTall', new T.Float32BufferAttribute(opaqueT, 1));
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
        geo.setAttribute('aTall', new T.Float32BufferAttribute(walkT, 1));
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
        eGeo.setAttribute('aTall', new T.Float32BufferAttribute(edgeTall, 1));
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

  // ---------------------------------------------------------------- shared sticker sheet (2048x2048 decal atlas: 1 material!)
  // Top-down pixel rects inside textures/decal-atlas.png (2048x2048)
  const ATLAS = {
    // Original sample-room stickers in top-left 1024x1024 quadrant
    wallClock:    [8,    8,    240, 240],
    deskClock:    [264,  8,    240, 112],
    crtScreen:    [264,  136,  240, 112],
    mugSign:      [520,  8,    240, 240],
    coffeeRing:   [776,  8,    240, 240],
    printSkyline: [8,    264,  496, 336],
    printMtn:     [520,  264,  496, 336],
    sticky1:      [8,    616,  240, 240],
    sticky2:      [264,  616,  240, 240],
    sticky3:      [520,  616,  240, 240],
    microSign:    [776,  616,  240, 240],
    floorMemo:    [8,    872,  240, 144],
    kbKeys:       [264,  872,  240, 144],
    notepadLines: [520,  872,  240, 144],
    // Campus wayfinding plaques (top-right quadrant)
    signAtrium:    [1032, 8,   496, 240],
    signAccounts:  [1544, 8,   496, 240],
    signQuiet:     [1032, 264, 496, 240],
    signBreakroom: [1544, 264, 496, 240],
    signWellness:  [1032, 520, 496, 240],
    signArchives:  [1544, 520, 496, 240],
    signMeeting:   [1032, 776, 496, 240],
    signClub:      [1544, 776, 496, 240],
    // Campus family photo + area joke badges + floor scuff (bottom half)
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

  function makeDecalBuilder() {
    const pos = [], nor = [], uv = [];
    const mat4 = new T.Matrix4(), q = new T.Quaternion(), sc = new T.Vector3(1, 1, 1);
    const tv = new T.Vector3(), tn = new T.Vector3(), nm = new T.Matrix3();
    const euler = new T.Euler(0, 0, 0, 'YXZ');

    function addSticker(key, w, h, x, y, z, rx, ry, rz) {
      const r = ATLAS[key];
      const u0 = r[0] / 2048, u1 = (r[0] + r[2]) / 2048;
      const v1 = 1 - r[1] / 2048, v0 = 1 - (r[1] + r[3]) / 2048;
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
      addSticker(key, w * S, (lrx ? h * SZ : h * S), wx, sy, wz, lrx, desk.ry + lry, lrz);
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
    // Blink the CRT cursor sub-rect inside the shared decal shader (0 extra draw calls!)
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
    sharedDecalMat.customProgramCacheKey = () => 'decal-atlas-crt-blink-v2';

    // Shared perimeter wall hero decals (visible from every chunk & wide view)
    const b = makeDecalBuilder();
    const east = ROOM.x1 - 0.015;
    const north = ROOM.z0 + 0.015;
    // HERO 4:59 WALL CLOCKS (big & readable even in Wide view!)
    b.addSticker('wallClock', 1.38, 1.38, east, 1.90, -2.4, 0, -Math.PI / 2, 0);
    b.addSticker('wallClock', 1.24, 1.24, east, 1.90,  5.6, 0, -Math.PI / 2, 0);
    // Framed hallway prints + perimeter area wayfinding plaques along East wall & North sill
    b.addSticker('printSkyline', 1.56, 1.05, east, 1.84, -9.8, 0, -Math.PI / 2, 0);
    b.addSticker('printMtn',     1.56, 1.05, east, 1.84, -5.8, 0, -Math.PI / 2, 0);
    b.addSticker('signMeeting',  1.42, 0.68, east, 2.02,  2.4, 0, -Math.PI / 2, 0);
    b.addSticker('printMtn',     1.56, 1.05, east, 1.84,  8.6, 0, -Math.PI / 2, 0);
    b.addSticker('signClub',     1.24, 0.60, east, 1.84, 11.2, 0, -Math.PI / 2, 0);
    // Bold area signs mounted low along the North window sill (below the 0.88 m oak sill, facing +Z into the room)
    b.addSticker('signAccounts', 1.36, 0.65, -9.0, 0.50, north, 0, 0, 0);
    b.addSticker('signAtrium',   1.36, 0.65,  0.0, 0.50, north, 0, 0, 0);
    b.addSticker('signQuiet',    1.36, 0.65,  7.8, 0.50, north, 0, 0, 0);
    const res = b.toMesh(sharedDecalMat);
    scene.add(res.mesh);
    return { tris: res.tris };
  }

  // Per-chunk decals (ONE merged mesh per area using sharedDecalMat -> culled off-screen, 0 extra materials!)
  function buildChunkDecals(chunk, high) {
    const b = makeDecalBuilder();
    const DESKS = chunk.desks;
    for (let i = 0; i < DESKS.length; i++) {
      const d = DESKS[i];
      if (!high) {
        // Phone light desk gets its crisp CRT glow (blinking cursor), keyboard keys, and notepad from the atlas
        b.addDeskSticker(d, 'crtScreen',    0.36, 0.25, -0.10, 1.042, 0.089, 0, 0, 0);
        b.addDeskSticker(d, 'kbKeys',       0.40, 0.145, -0.10, 0.805, 0.20, -Math.PI / 2 + 0.07, 0.03, 0);
        b.addDeskSticker(d, 'notepadLines', 0.18, 0.23,   0.46, 0.788, 0.16, -Math.PI / 2, -0.16, 0);
      }
      // Sample-room bold phone-readable desk stickers on BOTH Phone & High (mugs, family photos, desk clocks, stickies!)
      if (d.hero) {
        b.addDeskSticker(d, 'mugSign',    0.50, 0.48,  0.44, 1.05, -0.34, 0, 0, -0.04);
        b.addDeskSticker(d, 'deskClock',  0.30, 0.16, -0.56, 0.90, -0.10, 0, 0.18, 0);
        b.addDeskSticker(d, 'coffeeRing', 0.30, 0.30,  0.62, 0.772, 0.18, -Math.PI / 2, 0, 0.4);
      } else if (d.style.startsWith('family')) {
        b.addDeskSticker(d, 'familyPhoto', 0.38, 0.38, 0.45, 1.04, -0.34, 0, 0, d.style === 'family_0' ? -0.05 : 0.06);
        b.addDeskSticker(d, 'jokeCalendar', 0.30, 0.30, -0.52, 1.04, -0.34, 0, 0, 0.04);
      } else if (d.style.startsWith('sticky')) {
        b.addDeskSticker(d, d.style === 'sticky_1' ? 'sticky2' : 'sticky1', 0.34, 0.34, 0.45, 1.04, -0.34, 0, 0, -0.07);
        b.addDeskSticker(d, 'deskClock', 0.28, 0.15, -0.54, 0.90, -0.10, 0, 0.14, 0);
      } else if (d.style === 'y2009_0' || d.style === 'paperwork') {
        b.addDeskSticker(d, 'jokeUrgent', 0.36, 0.36, 0.45, 1.04, -0.34, 0, 0, 0.05);
        b.addDeskSticker(d, 'coffeeRing', 0.30, 0.30, 0.60, 0.772, 0.18, -Math.PI / 2, 0, 1.1);
      } else if (d.style === 'lunch') {
        b.addDeskSticker(d, 'jokeOkMug',  0.36, 0.36, 0.45, 1.04, -0.34, 0, 0, -0.04);
        b.addDeskSticker(d, 'coffeeRing', 0.30, 0.30, 0.58, 0.772, 0.18, -Math.PI / 2, 0, 0.7);
      } else {
        b.addDeskSticker(d, (i % 2) ? 'sticky2' : 'sticky1', 0.32, 0.32, 0.45, 1.04, -0.34, 0, 0, 0.05);
      }
    }

    // Area-matched wayfinding signs, sample-room jokes, floor memos & scuffs per chunk!
    switch (chunk.id) {
      case 'atrium':
        b.addSticker('signAtrium',  1.40, 0.68,  0.0,  0.015, -0.82, -Math.PI / 2, 0, 0);
        b.addSticker('floorScuff',  1.45, 0.85,  0.0,  0.013, -1.95, -Math.PI / 2, 0, 0.12);
        b.addSticker('floorMemo',   0.42, 0.28, -1.65, 0.015,  1.25, -Math.PI / 2, 0, 0.35);
        b.addSticker('floorMemo',   0.40, 0.26,  1.80, 0.015, -0.75, -Math.PI / 2, 0, -0.45);
        break;
      case 'accounts':
        b.addSticker('signAccounts', 1.36, 0.65, -9.0,  0.015, -6.00, -Math.PI / 2, 0, 0);
        b.addSticker('sticky3',      0.40, 0.40, -12.46, 0.76, -7.66, 0, Math.PI / 2, -0.06);
        b.addSticker('jokeUrgent',   0.44, 0.44, -12.90, 1.12, -7.19, 0, 0, 0.05);
        b.addSticker('floorMemo',    0.42, 0.28, -12.60, 0.015, -6.10, -Math.PI / 2, 0, 0.38);
        b.addSticker('floorMemo',    0.40, 0.26, -13.45, 0.015, -6.55, -Math.PI / 2, 0, -0.52);
        b.addSticker('floorScuff',   1.35, 0.80, -6.60, 0.013, -6.00, -Math.PI / 2, 0, 0);
        break;
      case 'quiet':
        b.addSticker('signQuiet',   1.36, 0.65,  7.8,  0.015, -6.00, -Math.PI / 2, 0, 0);
        b.addSticker('jokeShhh',    0.46, 0.46, 12.60, 0.82, -7.80, 0, -Math.PI / 2, -0.05);
        b.addSticker('sticky3',     0.38, 0.38, 13.05, 0.74, -7.42, 0, 0, 0.08);
        b.addSticker('floorMemo',   0.42, 0.28, 12.10, 0.015, -7.85, -Math.PI / 2, 0, 0.22);
        b.addSticker('floorMemo',   0.40, 0.26, 11.95, 0.015, -6.30, -Math.PI / 2, 0, -0.35);
        b.addSticker('floorScuff',  1.35, 0.80,  5.40, 0.013, -6.00, -Math.PI / 2, 0, 0);
        break;
      case 'breakroom':
        b.addSticker('signBreakroom', 1.38, 0.66, -10.85, 0.015, 5.80, -Math.PI / 2, 0, 0);
        // Fridge jokes (front face at z = 4.35, facing +Z, plus east face at x = -8.75)
        b.addSticker('mugSign',     0.46, 0.46, -9.20, 1.62, 4.35, 0, 0, -0.04);
        b.addSticker('jokePizza',   0.44, 0.44, -9.20, 1.06, 4.35, 0, 0, 0.06);
        b.addSticker('microSign',   0.52, 0.52, -8.75, 1.38, 3.88, 0, Math.PI / 2, 0);
        // Break counter signs ("PLEASE CLEAN MICRO!" & "NO FISH IN THE MICRO!")
        b.addSticker('jokeNoFish',  0.44, 0.44, -9.63, 0.62, 7.52, 0, -Math.PI / 2, -0.05);
        b.addSticker('microSign',   0.46, 0.46, -8.77, 0.62, 7.52, 0, Math.PI / 2, 0.04);
        b.addSticker('coffeeRing',  0.34, 0.34, -9.15, 0.855, 7.12, -Math.PI / 2, 0, 0.5);
        b.addSticker('floorScuff',  1.35, 0.80, -7.50, 0.013, 5.80, -Math.PI / 2, 0, 0.08);
        break;
      case 'wellness':
        b.addSticker('signWellness', 1.38, 0.66, 8.85, 0.015, 7.25, -Math.PI / 2, 0, 0);
        b.addSticker('jokeFern',    0.44, 0.44,  8.90, 0.016, 4.66, -Math.PI / 2, 0, -0.08);
        b.addSticker('floorMemo',   0.40, 0.26,  7.45, 0.015, 5.65, -Math.PI / 2, 0, 0.42);
        b.addSticker('floorScuff',  1.30, 0.78,  7.20, 0.013, 6.20, -Math.PI / 2, 0, 0);
        break;
      case 'archives':
        b.addSticker('signArchives', 1.38, 0.66, -17.05, 0.015, 0.15, -Math.PI / 2, Math.PI / 2, 0);
        b.addSticker('jokeLost',    0.48, 0.48, -18.58, 1.46, -2.20, 0, Math.PI / 2, -0.05);
        b.addSticker('jokeUrgent',  0.46, 0.46, -18.58, 1.46,  0.20, 0, Math.PI / 2, 0.06);
        b.addSticker('sticky3',     0.42, 0.42, -15.52, 0.74, -2.40, 0, Math.PI / 2, -0.08);
        b.addSticker('floorMemo',   0.42, 0.28, -16.20, 0.015, -1.25, -Math.PI / 2, 0, 0.55);
        b.addSticker('floorMemo',   0.40, 0.26, -17.35, 0.015,  1.65, -Math.PI / 2, 0, -0.40);
        b.addSticker('floorMemo',   0.40, 0.26, -15.05, 0.015,  2.15, -Math.PI / 2, 0, 0.20);
        b.addSticker('floorScuff',  1.35, 0.80, -17.05, 0.013, -1.60, -Math.PI / 2, Math.PI / 2, 0);
        break;
      case 'meeting':
        b.addSticker('signMeeting', 1.38, 0.66, 16.20, 0.015, -1.35, -Math.PI / 2, 0, 0);
        b.addSticker('jokeRoom404', 0.46, 0.46, 18.64, 1.44, 0.82, 0, -Math.PI / 2, -0.05);
        b.addSticker('sticky1',     0.36, 0.36, 18.64, 1.44, -0.34, 0, -Math.PI / 2, 0.08);
        b.addSticker('coffeeRing',  0.30, 0.30, 16.02, 0.815, 0.15, -Math.PI / 2, 0, 0.4);
        b.addSticker('floorMemo',   0.40, 0.26, 17.55, 0.015, 1.55, -Math.PI / 2, 0, -0.30);
        b.addSticker('floorScuff',  1.35, 0.80, 14.95, 0.013, 0.30, -Math.PI / 2, Math.PI / 2, 0);
        break;
    }

    const res = b.toMesh(sharedDecalMat);
    return res;
  }

  // ---------------------------------------------------------------- Part D: quiet office ambient loops
  // Wall clock second hand that ticks toward 5:00 and snaps back, forever stuck at 4:59 (1 draw call, 2 tris)
  function buildClock() {
    const handGeo = new T.PlaneGeometry(0.032, 0.52);
    handGeo.translate(0, 0.20, 0); // pivot near bottom end so tip reaches toward clock rim
    handGeo.rotateY(-Math.PI / 2); // face -X into the room
    const handMat = new T.MeshBasicMaterial({
      color: col(P.russet),
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
    });
    clockHandMesh = new T.Mesh(handGeo, handMat);
    clockHandMesh.position.set(ROOM.x1 - 0.032, 1.90, -2.4);
    clockHandMesh.renderOrder = 3;
    scene.add(clockHandMesh);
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
    // Stagger depth behind the full north window bank.
    const specs = [
      { name: 'far',  z: ROOM.z0-.56, y0: 0.89, y1: 2.26, v0: 0.674, v1: 0.996, spanU: 1.55, factor: 0.06, baseU: 0.0,  ro: -3 },
      { name: 'mid',  z: ROOM.z0-.42, y0: 0.89, y1: 2.02, v0: 0.338, v1: 0.660, spanU: 1.75, factor: 0.22, baseU: 0.12, ro: -2 },
      { name: 'near', z: ROOM.z0-.29, y0: 0.89, y1: 1.78, v0: 0.004, v1: 0.326, spanU: 1.90, factor: 0.48, baseU: 0.04, ro: -1 },
    ];
    const w = (ROOM.x1 - ROOM.x0) - 0.16;

    for (let i = 0; i < specs.length; i++) {
      const s = specs[i];
      s.spanU *= 1.92;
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

    const midX = (ROOM.x0 + ROOM.x1) / 2;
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

    // The carpet carries the walk-through lane markings.
    const W = ROOM.x1 - ROOM.x0, D = ROOM.z1 - ROOM.z0;
    const floorGeo = new T.PlaneGeometry(W, D);
    floorGeo.rotateX(-Math.PI / 2);

    carpetMat.color.setRGB(1,1,1);
    const floor = new T.Mesh(floorGeo, carpetMat);
    floor.receiveShadow = true;
    floor.castShadow = false;
    scene.add(floor);

  }

  function buildRoomShellAndProps(propsScene, decalTex, skyTex) {
    const merger = makeMerger();
    const W = ROOM.x1 - ROOM.x0, D = ROOM.z1 - ROOM.z0;
    const wallT = 0.24, wallH = 2.65;

    // Close the cutaway at every zoom. Back walls continue up as recessed
    // panels and the near walls continue down, all in the existing room batch.
    // Exclude extensions from the sun pass so the room keeps its window light.
    const trim = {walkthrough:true};
    const end = ROOM.x1, left = ROOM.x0, back = ROOM.z0, front = ROOM.z1;
    const span = W;
    const depth = 48;
    merger.addBox(span + wallT, depth, wallT, 0, wallH, back - wallT/2, 'mat_navy',trim);
    merger.addBox(wallT, depth, D+wallT, end+wallT/2, wallH, 0,'mat_navy',trim);
    merger.addBox(span+wallT,depth,wallT,0,-depth-.44,front+wallT/2,'mat_navy',trim);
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
    const slabW = W + wallT * 2 + 0.24;
    const slabD = D + wallT * 2 + 0.24;
    const slabCX = 0;
    merger.addBox(slabW, 0.36, slabD, slabCX, -0.44, 0, 'mat_slate', { outline: true });
    // Lighter top edge border strips sitting strictly OUTSIDE the carpet/corridor footprint (zero overlap under y=0!)
    const rimT = 0.14, rimH = 0.08, rimY = -0.08;
    merger.addBox(slabW + 0.04, rimH, rimT, slabCX, rimY, ROOM.z1 + wallT + rimT * 0.5, 'mat_slab_edge', { outline: true });
    merger.addBox(slabW + 0.04, rimH, rimT, slabCX, rimY, ROOM.z0 - wallT - rimT * 0.5, 'mat_slab_edge', { outline: true });
    merger.addBox(rimT, rimH, D + wallT * 2, ROOM.x0 - wallT - rimT * 0.5, rimY, 0, 'mat_slab_edge', { outline: true });
    merger.addBox(rimT, rimH, D + wallT * 2, ROOM.x1 + wallT + rimT * 0.5, rimY, 0, 'mat_slab_edge', { outline: true });

    // Far-left wall: low sill, window bank with mullions, blinds, header beam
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
    block(ROOM.x0 - 1, ROOM.x1 + 1, ROOM.z0 - 1, ROOM.z0);

    // The two near walls are cut away above the curb.
    merger.addBox(wallT,1.02,D,ROOM.x1+wallT/2,0,0,'mat_teal');
    merger.addBox(wallT+.04,.06,D,ROOM.x1+wallT/2,1.02,0,'mat_slate_light');
    merger.addBox(wallT,wallH-1.08,D,ROOM.x1+wallT/2,1.08,0,'mat_cream');
    const curbH = 0.20;
    merger.addBox(W + wallT * 2, curbH, wallT, 0, 0, ROOM.z1 + wallT / 2, 'mat_slate_light');
    merger.addBox(W + wallT * 2, 0.04, wallT + 0.04, 0, curbH, ROOM.z1 + wallT / 2, 'mat_slab_edge');
    merger.addBox(wallT, curbH, D + wallT * 2, ROOM.x0 - wallT / 2, 0, 0, 'mat_slate_light');
    merger.addBox(wallT + 0.04, 0.04, D + wallT * 2, ROOM.x0 - wallT / 2, curbH, 0, 'mat_slab_edge');
    block(ROOM.x1, ROOM.x1 + 1, ROOM.z0 - 1, ROOM.z1 + 1);

    scene.add(merger.finalize().group);
    catalog = collect(propsScene, [
      'landmark_copier_paper','landmark_copier','landmark_mailsorter','landmark_cooler',
      'prop_plant','prop_dead_plant','prop_wilted_plant','prop_paper_pile',
      'prop_break_counter','prop_boxes_tall','prop_boxes','prop_coat_rack',
      'prop_empty_desk','walk_cables',
    ]);
    buildDecals(decalTex);
    buildSkyline(skyTex);
    buildClock();
  }

  function collect(src,keys) {
    const groups={};
    src.traverse(o=>{
      if (!o.isMesh) return;
      const k=keys ? keys.find(k=>o.name.startsWith(k+'_')) : o.name.split('_')[0];
      if (k) (groups[k] ||= new T.Group()).add(o.clone());
    });
    return groups;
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

  // Keep each area together. Phone folds desks, trim and props into one
  // vertex-colored batch plus ink. High preserves the textured desk nodes.
  async function ensureQuality(q) {
    if (qualityGroups[q]) return qualityGroups[q];
    const high=q==='high',loader=new T.GLTFLoader();
    if(high){await loadMeshopt();loader.setMeshoptDecoder(MeshoptDecoder);}
    const [kit,desk]=await Promise.all([
      loader.loadAsync('models/campus-'+q+'.glb'),
      loader.loadAsync('models/desk-459'+(high?'':'-light')+'.glb')
    ]);
    const props={...catalog,...collect(kit.scene)};
    if(high) desk.scene.traverse(o=>{
      if(!o.isMesh) return;
      if(o.material.map) o.material.map.encoding=T.sRGBEncoding;
      o.material=patchCleanFinish(toonOf(o.material),{key:'high-desk-28k'});
      o.castShadow=o.receiveShadow=true;
    });
    const root=new T.Group();
    const transform=(x,y,z,ry,scale=1)=>new T.Matrix4().makeRotationY(ry)
      .scale(new T.Vector3(scale,scale,scale)).setPosition(x,y,z);
    for(const c of plan.chunks){
      const merge=makeMerger(),chunk=new T.Group();
      chunk.name=c.id;
      for(const p of c.props){
        const sx = p.sx ?? p.scale ?? 1, sy = p.sy ?? p.scale ?? 1, sz = p.sz ?? p.scale ?? 1;
        const m = new T.Matrix4().makeRotationY(p.ry).scale(new T.Vector3(sx, sy, sz)).setPosition(p.x, p.y, p.z);
        merge.addObject(props[p.key], m,
          {walkthrough:p.flat,tall:!!p.tall,motion:p.key==='landmark_copier_paper'?1:0});
      }
      for(const [x,z] of c.bridges){
        merge.addBox(.24,.888,.84,x,0,z-.23,'mat_slate_light');
        merge.addBox(.25,.048,.86,x,.888,z-.23,'mat_oak');
      }
      for(const d of c.desks){
        if(high){
          const copy=desk.scene.clone(true);
          // 1.2x game-scale desks matching Phone height (0.58 * 1.488 = 0.86 m desktop) and 2.16 x 1.44 m footprint
          copy.scale.set(1.2,1.488,1.06);
          copy.position.set(d.x,0,d.z+.016);
          chunk.add(copy);
        }else{
          const m=transform(d.x,0,d.z-.245*1.06,0).scale(new T.Vector3(1.2,1.2,1.06));
          merge.addObject(desk.scene,m,{edgeAngle:35});
        }
        const dy = high ? .87 : .92;
        if(d.style==='paperwork'||d.hero){
          merge.addObject(props.prop_paper_pile,transform(d.x-.79,dy,d.z-.31,.12,.82));
        }
        if(d.style==='lunch')merge.addObject(props.pizza,transform(d.x+.66,dy+.01,d.z-.15,-.09,.75));
        if(d.style==='tidy'||d.style==='family_0')merge.addObject(props.prop_wilted_plant,transform(d.x-.72,dy,d.z-.22,.4,.85));
        if(d.style==='sticky_0'||d.style==='sticky_1'||d.style==='sticky_2'){
          merge.addObject(props.prop_paper_pile,transform(d.x-.74,dy,d.z-.28,-.18,.78));
        }
        // Pin tiny accents to the rear divider, leaving the CRT and hands clear.
        if(high && (d.style.startsWith('family') || d.style.startsWith('sticky'))){
          const family=d.style.startsWith('family');
          const x=d.x+.56, z=d.z-.35;
          merge.addBox(.26,.20,.028,x,.92,z,family?'mat_oak':'mat_cream');
          merge.addBox(.22,.14,.012,x,.95,z+.018,family?'mat_sage':'mat_paper');
          merge.addBox(.07,.064,.01,x-.046,.98,z+.028,family?'mat_cream':'mat_russet');
          merge.addBox(.084,.044,.01,x+.042,.96,z+.028,'mat_teal');
        }
        if(d.style==='y2009_0')merge.addObject(props.prop_paper_pile,transform(d.x+.56,dy,d.z-.21,-.13,.84));
        // Flat cable bundle under every desk (walk-through, no outline/shadow per World Rules)
        merge.addObject(props.walk_cables,transform(d.x,0,d.z+.06,((d.x*7+d.z*3)%2)*0.18,1.15),{walkthrough:true});
      }
      chunk.add(merge.finalize().group);
      const chunkDecals = buildChunkDecals(c, high);
      if (chunkDecals.tris > 0) chunk.add(chunkDecals.mesh);
      chunk.userData.box=new T.Box3().setFromObject(chunk);
      root.add(chunk);
    }
    root.visible=false;
    scene.add(root);
    qualityGroups[q]=root;
    return root;
  }

  const frustum=new T.Frustum(),vp=new T.Matrix4(),padded=new T.Box3();
  function follow(x,z) {
    // Update hero torso world pos for Part D tall-blocker dither fade (zero allocations)
    uHeroPos.value.set(x, 0.90, z);
    // Snap the light to a fine grid to limit shadow crawl. Keep the sun
    // direction fixed. A padded caster test retains shadows across boundaries.
    const sx=Math.round(x*64)/64,sz=Math.round(z*64)/64;
    sun.position.set(sx-10,24,sz-14);
    sun.target.position.set(sx,0,sz);
    camera.updateMatrixWorld();
    frustum.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    for(const chunk of qualityGroups[quality].children){
      chunk.visible=frustum.intersectsBox(padded.copy(chunk.userData.box).expandByScalar(.85));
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
      textures.loadAsync('textures/decal-atlas.png?v=2'),
      textures.loadAsync('textures/skyline-layers.png'),
      document.fonts.load('24px Silkscreen'),
    ]);
    carpetMat.map = campusFloor(T, OFFICE_LAYOUT);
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
  return {plan, follow, scene, camera, renderer, tick, load, setQuality, free, move, bounds, updateSkyParallax,
          toonSteps, patchCleanFinish, yaw, col, P};
};
