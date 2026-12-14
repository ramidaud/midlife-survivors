// Shared by the lockstep review and the optional Route 1 gameplay model.
window.applyArtieLook = function (root) {
  const T = THREE;
  const ramp = new T.DataTexture(new Uint8Array([48, 156, 255]), 3, 1, T.LuminanceFormat);
  ramp.minFilter = ramp.magFilter = T.NearestFilter;
  ramp.needsUpdate = true;
  const meshes = [];
  root.traverse(o => { if (o.isMesh) meshes.push(o); });
  for (const mesh of meshes) {
    const { map, color, vertexColors } = mesh.material;
    const skinning = !!mesh.isSkinnedMesh;
    const morphTargets = !!mesh.morphTargetInfluences;
    mesh.frustumCulled = false;
    mesh.castShadow = true;
    mesh.material = new T.MeshToonMaterial({ color, map, vertexColors, skinning, morphTargets,
      gradientMap: ramp, side: T.DoubleSide });
    // Route 1 draws directly to a linear canvas. Encode the GLB colors locally.
    mesh.material.onBeforeCompile = shader => {
      shader.fragmentShader = shader.fragmentShader.replace('#include <encodings_fragment>',
        'gl_FragColor = LinearTosRGB(gl_FragColor);');
    };
    // Skip small internal face pieces on the original rig.
    if (mesh.geometry.attributes.position.count < 1000 && mesh.name !== 'Mug') continue;
    const ink = new T.MeshBasicMaterial({ color: 0x171c35, side: T.BackSide, skinning, morphTargets });
    // The gameplay lids and lips share the body mesh. A full silhouette
    // stroke here would poke through the closing eyelids and mouth corners.
    const width = morphTargets ? `mix(.006, .0003,
      (1. - smoothstep(.092, .12, abs(position.x))) *
      smoothstep(1.45, 1.48, position.y) * (1. - smoothstep(1.59, 1.61, position.y)) *
      smoothstep(.088, .11, position.z) * (1. - smoothstep(.155, .165, position.z)))` : '.006';
    ink.customProgramCacheKey = () => width;
    ink.onBeforeCompile = shader => {
      shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\ntransformed += normal * ' + width + ';');
    };
    const Outline = skinning ? T.SkinnedMesh : T.Mesh;
    const outline = new Outline(mesh.geometry, ink);
    if (skinning) outline.bind(mesh.skeleton, mesh.bindMatrix);
    if (morphTargets) outline.morphTargetInfluences = mesh.morphTargetInfluences;
    outline.frustumCulled = false;
    mesh.add(outline);
  }
};
