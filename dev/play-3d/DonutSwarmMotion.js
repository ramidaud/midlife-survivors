// The ring rolls around its own centre. Feet alternate beneath it.
// UV parts: dough 0, boots 1/2, mittens 3/4, icing 5, mouth 6.
window.createDonutMotion=function(T,geometry,capacity,quiet=false) {
  function buffer(name) {
    const attr=new T.InstancedBufferAttribute(new Float32Array(capacity*4),4);
    geometry.setAttribute(name,attr.setUsage(T.DynamicDrawUsage));
    return attr;
  }
  const roll=buffer('aRoll'), squash=buffer('aSquash'), action=buffer('aAction');
  function pose(i,b) {
    const beat=2*Math.PI*b.phase, wave=Math.sin(beat);
    const death=!quiet && b.dying?Math.min(1,b.t/b.popAt):0;
    const live=1-death;
    // Wind up once on approach. All translation stays inside the normal chase.
    const t=b.lunge;
    const wind=Math.max(0,1-Math.abs(t-.16)/.16)*live;
    const spring=Math.max(0,1-Math.abs(t-.36)/.12)*live;
    const hit=quiet?0:Math.max(0,b.flash/OFFICE.mix.flash)*live;
    const bob=Math.abs(wave), stride=live*(1-wind);
    const tilt=.25*wave*stride+.19*hit;
    roll.setXYZW(i,Math.cos(tilt),Math.sin(tilt),wave*stride,Math.cos(beat)*stride);
    const press=.085*(1-bob)*stride+.31*wind+.88*death;
    squash.setXYZW(i,1+.54*press-.22*hit,1-press+.12*hit+.08*spring,
      1+.32*press,(.024*bob+.065*spring)*stride);
    action.setXYZW(i,wind,spring,hit*Math.sin(hit*9)*.02,hit);
  }
  function upload(count) {
    for(const a of [roll,squash,action]) {
      a.updateRange.count=count*4;
      a.needsUpdate=true;
    }
  }
  const glsl=`
    attribute vec4 aRoll,aSquash,aAction;
    vec3 donutPose(vec3 p,vec2 mask,float point){
      float id=mask.x, side=(id==1.||id==3.)?1.:-1.;
      float wind=aAction.x, spring=aAction.y;
      if(id==1.||id==2.){
        p.y+=point*.043*max(0.,side*aRoll.z);
        p.z+=point*side*.046*aRoll.w;
      }else{
        if(id==6.)p.y+=point*wind*(.032*abs(p.x)/.021-.016);
        if(id==5.)p.x+=point*aAction.z*mask.y;
        if(id==3.||id==4.)p.z+=point*(.035*side*aRoll.w-.035*wind+.04*spring);
        p.y-=point*.26;
        p.xy=mat2(aRoll.x,aRoll.y,-aRoll.y,aRoll.x)*p.xy;
        p.y+=point*.26;
        p.z+=point*(spring*.035-wind*.017);
      }
      return point==0.?normalize(p/aSquash.xyz):p*aSquash.xyz+vec3(0.,aSquash.w,0.);
    }`;
  function material(mat) {
    mat.onBeforeCompile=sh=>{
      sh.vertexShader=glsl+'\n'+sh.vertexShader
        .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal=donutPose(objectNormal,uv,0.);')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed=donutPose(transformed,uv,1.);');
      if (!mat.isMeshDepthMaterial) {
        // Ink grazing edges in the existing toon pass, before output encoding.
        sh.fragmentShader=sh.fragmentShader.replace('#include <tonemapping_fragment>',`
          // Limit overlapping lamp pools without clipping each channel to white.
          float peak=max(gl_FragColor.r,max(gl_FragColor.g,gl_FragColor.b));
          gl_FragColor.rgb/=max(1.,peak);
          if(abs(dot(normal,normalize(vViewPosition)))<.19) gl_FragColor.rgb=vec3(.009,.012,.036);
          #include <tonemapping_fragment>`);
      }
    };
    mat.customProgramCacheKey=()=> 'donut-roll-v1';
    return mat;
  }
  return {pose,upload,material};
};
