// The office keeps a reference to its original camera for chunk culling.
// Share the render lens's matrices with it, including after a zoom or rotation.
window.createRunLook=function(room,params) {
  const T=THREE, {renderer:r,camera:original}=room;
  // Grown look is the default (Dec 15, Rami). ?look=old compares.
  const grown=params.get('look')!=='old';
  const G=grown && OFFICE.lookGrown ? OFFICE.lookGrown : null;
  const lens=params.get('lens');
  const distance=lens==='long'?64:lens==='longer'?112:(G?G.lensDistance:60);
  if (distance!==60) {
    const c=room.camera=new T.PerspectiveCamera(10,1,distance-42,distance+70);
    original.matrixAutoUpdate=false;
    original.matrix=c.matrix;
    original.projectionMatrix=c.projectionMatrix;
  }
  const camera=room.camera;
  function project() {
    if (camera!==original) {
      camera.aspect=camera.right/camera.top;
      camera.fov=2*Math.atan(camera.top/distance)*180/Math.PI;
    }
    camera.updateProjectionMatrix();
  }
  function follow(x,y,z,sin,cos) {
    const side=distance*cos*Math.SQRT1_2;
    camera.position.set(x-side,y+distance*sin,z+side);
    camera.lookAt(x,y,z);
    if (camera!==original) {
      camera.updateMatrixWorld();
      original.matrixWorldNeedsUpdate=true;
    }
  }

  // Keep the original antialiased canvas and its display RGB. No depth
  // capture, second scene render or multisampled offscreen framebuffer.
  let enabled=params.get('tilt')!=='0', checked=false;
  const origin=new T.Vector2();
  const sharp=new T.DataTexture(null,1,1,T.RGBFormat,T.UnsignedByteType);
  sharp.minFilter=sharp.magFilter=T.LinearFilter;
  const soft=new T.WebGLRenderTarget(1,1,{type:T.UnsignedByteType,depthBuffer:false});
  // Grown miniature (Dec 15, Rami: "go even further with the tilt shift"): a second,
  // quarter-size blur of the half-size one gives a much wider falloff for 1/16 of
  // the pixels. The band in focus is narrower, and the frame gets a toy-like pop.
  const softer=new T.WebGLRenderTarget(1,1,{type:T.UnsignedByteType,depthBuffer:false});
  const wideUniforms={sharp:{value:soft.texture},stepUV:{value:new T.Vector2()}};
  const focus=new T.Vector3(), screen=new T.Camera(), quad=new T.PlaneGeometry(2,2);
  // A restrained ink punch on a major impact, with no white flash or
  // game-time pause. Expire by wall time even if a sheet opens on impact.
  let hitAt=-Infinity;
  room.inkHit=()=>{
    const now=performance.now();
    if(uniforms.inkMode.value&&now-hitAt>850)hitAt=now;
  };
  const uniforms={inkPunch:{value:0},inkMode:{value:false},sharp:{value:sharp},soft:{value:soft.texture},
    stepUV:{value:new T.Vector2()},center:{value:.5},strength:{value:OFFICE.tiltStrength},
    gradeLift:{value:new T.Vector3(...(G?G.gradeLift:[0,0,0]))},
    gradeContrast:{value:G?G.gradeContrast:0},
    softer:{value:softer.texture},
    band:{value:new T.Vector3(G?G.tiltInner:.145,G?G.tiltOuter:.28,G?G.tiltWide:0)},
    pop:{value:G?G.tiltPop:0},
    vignette:{value:new T.Vector3(G?G.vignetteInner:1,G?G.vignetteOuter:2,G?G.vignetteStrength:0)}};
  function pass(fragmentShader,own=uniforms) {
    const scene=new T.Scene();
    const mesh=new T.Mesh(quad,new T.ShaderMaterial({uniforms:own,depthTest:false,depthWrite:false,
      vertexShader:'varying vec2 v; void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader:'varying vec2 v;\n'+fragmentShader}));
    mesh.frustumCulled=false;
    scene.add(mesh);
    return scene;
  }
  const blur=pass(`
    uniform sampler2D sharp;
    uniform vec2 stepUV;
    void main(){
      vec2 a=stepUV, b=vec2(a.x,-a.y);
      vec3 s=texture2D(sharp,v).rgb*2.;
      s+=texture2D(sharp,v+a).rgb+texture2D(sharp,v-a).rgb;
      s+=texture2D(sharp,v+b).rgb+texture2D(sharp,v-b).rgb;
      gl_FragColor=vec4(s/6.,1.);
    }`);
  const wideBlur=pass(`
    uniform sampler2D sharp;
    uniform vec2 stepUV;
    void main(){
      vec2 a=stepUV, b=vec2(a.x,-a.y);
      vec3 s=texture2D(sharp,v).rgb*2.;
      s+=texture2D(sharp,v+a).rgb+texture2D(sharp,v-a).rgb;
      s+=texture2D(sharp,v+b).rgb+texture2D(sharp,v-b).rgb;
      gl_FragColor=vec4(s/6.,1.);
    }`,wideUniforms);
  // Work in display RGB after the office lighting. Hold the bright centre of
  // a warning stroke, including against dark carpet. Static grain never flashes.
  const print=`
    uniform bool inkMode;
    uniform float inkPunch;
    vec3 noir(vec3 c){
      if(!inkMode)return c;
      float y=dot(c,vec3(.275,.61,.115));
      float l=mix(y,smoothstep(.095,.93,y),.68);
      float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))-.5;
      float paper=mix(l,floor(l*11.+.5)/11.,.28)+grain*.033;
      vec3 bw=mix(vec3(.022,.021,.026),vec3(.995,.989,.976),paper);
      float red=smoothstep(.13,.35,c.r-max(c.g,c.b))*smoothstep(.36,.71,c.r)
          *(1.-smoothstep(.40,.70,c.g));
      vec3 vermilion=vec3(.37+.68*c.r,.018+.12*y,.043+.115*y);
      bw=mix(bw,smoothstep(vec3(.31),vec3(.86),bw)*.86,inkPunch*.73);
      // Keep hot warning lines red even over bright carpeting.
      float signal=smoothstep(.16,.39,c.r-c.g)*smoothstep(.61,.86,c.r);
      return mix(bw,vermilion,max(red,signal)*(1.-smoothstep(.085,.23,c.g-c.b)));
    }
  `;
  const plain=pass(print+`
    uniform sampler2D sharp;
    void main(){gl_FragColor=vec4(noir(texture2D(sharp,v).rgb),1.);}
  `);
  const composite=pass(print+(G ? `
    uniform sampler2D sharp,soft,softer;
    uniform float center,strength,gradeContrast,pop;
    uniform vec3 gradeLift,vignette,band;
    void main(){
      float edge=v.y<center ? center : 1.-center;
      float dy=abs(v.y-center);
      float amount=strength*smoothstep(band.x,band.y,dy);
      float wide=strength*band.z*smoothstep(band.y*.8,max(band.y+.12,edge),dy);
      vec3 c=mix(texture2D(sharp,v).rgb,texture2D(soft,v).rgb,amount);
      c=mix(c,texture2D(softer,v).rgb,wide);
      float l=dot(c,vec3(.299,.587,.114));
      c=clamp(mix(vec3(l),c,1.+pop),0.,1.);
      vec3 s=c*c*(3.-2.*c);
      c=mix(c,s,gradeContrast);
      vec2 d=(v-vec2(.5,center))*vec2(1.,.9);
      float vig=smoothstep(vignette.x,vignette.y,length(d));
      c*=1.-vig*vignette.z;
      c=gradeLift+c*(1.-gradeLift);
      gl_FragColor=vec4(noir(c),1.);
    }` : `
    uniform sampler2D sharp,soft;
    uniform float center,strength;
    void main(){
      float edge=v.y<center ? center : 1.-center;
      float amount=strength*smoothstep(.145,max(.28,edge),abs(v.y-center));
      gl_FragColor=vec4(noir(mix(texture2D(sharp,v).rgb,texture2D(soft,v).rgb,amount)),1.);
    }`));
  // An inactive phone tab can surrender the colour copy and both blur
  // targets. Three recreates them from the live canvas on the next draw.
  function trimTargets(){
    if(soft.width>1||soft.height>1)soft.setSize(1,1);
    if(softer.width>1||softer.height>1)softer.setSize(1,1);
  }
  function releaseTargets(){
    trimTargets();
    sharp.dispose();checked=false;
  }
  // A restored renderer must never dispose a previous context's framebuffer.
  r.domElement.addEventListener('webglcontextlost',releaseTargets);
  document.addEventListener('visibilitychange',()=>{if(room.phone&&document.hidden)releaseTargets();});
  function render(scene,hero,D,camera=D.titleCamera||room.camera) {
    uniforms.inkPunch.value=room.reduceInk||D.titleCamera?0:Math.max(0,1-(performance.now()-hitAt)/158);
    uniforms.strength.value=OFFICE.tiltStrength*(D.titleTilt??1)*(D.titleCamera?1:1-.79*(D.focusAction||0));
    D.tilt=enabled&&!D.noTilt&&!(room.phone&&D.lightPhone);
    const simple=!D.tilt||D.titleTilt===0;
    if(room.phone&&D.lightPhone)trimTargets();
    if (D.blank||unavailable||(simple&&!uniforms.inkMode.value))return r.render(scene,camera);
    const {width:w,height:h}=r.domElement;
    sharp.image.width=w; sharp.image.height=h;
    if(!simple)soft.setSize(Math.ceil(w/2),Math.ceil(h/2));
    if (G&&!simple) softer.setSize(Math.ceil(w/4),Math.ceil(h/4));
    const radius=Math.max(1.4,h*.00165);
    uniforms.stepUV.value.set(radius/w,radius/h);
    focus.set(hero.x,OFFICE.body.hero*.44,hero.z).project(camera);
    uniforms.center.value=.5+.5*focus.y;
    r.render(scene,camera);
    r.copyFramebufferToTexture(origin,sharp);
    // Check the first copy behind the curtain only. If a driver rejects
    // the canvas format, leave the original frame intact and flag the test.
    if (!checked) {
      checked=true;
      const gl=r.getContext();
      if (gl.getError()!==gl.NO_ERROR) {
        console.warn('Tilt disabled: RGB canvas copy unavailable.');
        D.tilt=enabled=false;unavailable=true;
        return;
      }
    }
    // Keep the scene counters in the meter across both fullscreen draws.
    r.info.autoReset=false;
    if(simple){r.render(plain,screen);r.info.autoReset=true;return;}
    r.setRenderTarget(soft);
    r.render(blur,screen);
    if (G) {
      const wr=radius*G.tiltRadius;
      wideUniforms.stepUV.value.set(wr/Math.ceil(w/2),wr/Math.ceil(h/2));
      r.setRenderTarget(softer);
      r.render(wideBlur,screen);
    }
    r.setRenderTarget(null);
    r.render(composite,screen);
    r.info.autoReset=true;
  }
  let unavailable=false;
  function setNoir(on){
    uniforms.inkMode.value=!!on;
    document.body.classList.toggle('noir',!!on);
  }
  r.domElement.addEventListener('webglcontextrestored',()=>{checked=unavailable=false;});
  return {project,follow,render,setNoir,setTilt(on){enabled=on;checked=unavailable=false;}};
};
