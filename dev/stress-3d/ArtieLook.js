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
    mesh.frustumCulled = false;
    mesh.castShadow = true;
    mesh.material = new T.MeshToonMaterial({ color, map, vertexColors, skinning,
      gradientMap: ramp, side: T.DoubleSide });
    // Route 1 draws directly to a linear canvas. Encode the GLB colors locally.
    mesh.material.onBeforeCompile = shader => {
      shader.fragmentShader = shader.fragmentShader.replace('#include <encodings_fragment>',
        'gl_FragColor = LinearTosRGB(gl_FragColor);');
    };
    // Skip small internal face pieces on the original rig.
    if (mesh.geometry.attributes.position.count < 1000 && mesh.name !== 'Mug') continue;
    const ink = new T.MeshBasicMaterial({ color: 0x171c35, side: T.BackSide, skinning });
    ink.onBeforeCompile = shader => {
      shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\ntransformed += normal * 0.006;');
    };
    const Outline = skinning ? T.SkinnedMesh : T.Mesh;
    const outline = new Outline(mesh.geometry, ink);
    if (skinning) outline.bind(mesh.skeleton, mesh.bindMatrix);
    outline.frustumCulled = false;
    mesh.add(outline);
  }
};
