// CPU packs four vectors per phone. Both shadow and color vertices use the
// same pose. Only the screen has weight group 5, so the icons stay legible.
window.createSpamMotion=function(T,geometry,capacity,quiet=false) {
  const M=OFFICE.phoneMotion, S=OFFICE.spamCall;
  const [poseData,lean,feet,arms]=['aPhone','aLean','aSteps','aFists'].map(name=>{
    const attr=new T.InstancedBufferAttribute(new Float32Array(capacity*4),4);
    geometry.setAttribute(name,attr.setUsage(T.DynamicDrawUsage));
    return attr;
  });
  const attrs=[poseData,lean,feet,arms];
  function pose(i,b) {
    const death=b.dying ? b.t/b.popAt : 0;
    const ring=b.ringing && !b.dying, dash=b.charge && !b.dying;
    const t=ring ? (b.life-S.ringAfterMs)/S.ringPauseMs : 0;
    const wave=Math.sin(b.phase*Math.PI*2);
    const shake=ring ? Math.sin(t*M.rattles*2*Math.PI) : 0;
    const hop=ring ? Math.abs(Math.sin(t*M.hops*Math.PI)) : 0;
    const pitch=ring ? -.1 : dash ? M.dashLean : M.creepLean;
    const roll=ring ? shake*.105 : wave*.04;
    poseData.setXYZW(i,Math.cos(roll),Math.sin(roll),shake*.016,hop*M.hop);
    lean.setXYZW(i,Math.cos(pitch),Math.sin(pitch),ring ? 1+hop*.42 : 0,death);
    // A stance spans half the cycle. Cancel forward travel exactly until
    // toe-off, then return the lifted foot with a smooth cubic swing.
    const stride=(dash?M.dashCycle:M.creepCycle)*.5;
    for(let j=0;j<2;j++) {
      const p=2*((b.phase+j*.5+1)%1), s=Math.max(0,p-1);
      const z=stride*(.5-p+2*s*s*(3-2*s));
      const y=(dash?M.runLift:M.lift)*Math.sin(s*Math.PI);
      feet.array[4*i+2*j]=ring ? 0 : z;
      feet.array[4*i+2*j+1]=ring ? 0 : y;
    }
    const pump=-Math.cos(b.phase*2*Math.PI);
    arms.setXYZW(i,ring ? .046 : .003,ring ? 0 : pump*(dash ? .045 : .023),
      ring ? .013 : dash ? pump*.021 : 0,ring ? .016 : 0);
  }
  function upload(count) {
    if (!count) return;
    for(const attr of attrs) {attr.updateRange.count=count*4;attr.needsUpdate=true;}
  }
  const glsl=`
    attribute vec2 _walk;
    attribute vec4 aPhone,aLean,aSteps,aFists;
    varying vec4 vCase;
    varying float vScreen;
    vec2 phoneTurn(vec2 p,vec2 cs){return cs.x*p+cs.y*vec2(-p.y,p.x);}
    vec3 phonePose(vec3 p,vec2 mask,float point){
      float id=mask.x,w=mask.y;
      float side=(id==1.0||id==3.0)?1.0:-1.0;
      vec3 body=p;
      if(id==3.0||id==4.0){
        body+=point*w*vec3(side*aFists.z*sign(aLean.z),aFists.x+side*aFists.z*(1.-sign(aLean.z)),side*aFists.y+aFists.w);
      }
      body.y-=point*.085;
      body.yz=phoneTurn(body.yz,aLean.xy);
      body.xy=phoneTurn(body.xy,aPhone.xy);
      body.y+=point*.085;
      if(id==1.0||id==2.0){
        vec2 stepZY=side>0.0?aSteps.xy:aSteps.zw;
        p.zy+=point*stepZY;
        body=mix(body,p,w);
      }
      body.xy+=point*aPhone.zw;
      return body;
    }`;
  function material(mat) {
    mat.onBeforeCompile=sh=>{
      sh.vertexShader=glsl+'\n'+sh.vertexShader
        .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal=normalize(phonePose(objectNormal,_walk,0.));')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          transformed=phonePose(transformed,_walk,1.);
          vCase=vec4(position.xy,_walk.x,aLean.w);
          vScreen=_walk.x==5.0?_walk.y*aLean.z:0.0;`);
      if(!mat.isMeshDepthMaterial) sh.fragmentShader='varying vec4 vCase; varying float vScreen;\n'+sh.fragmentShader
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          totalEmissiveRadiance+=vScreen*vec3(.012,.36,.34);
          if(${quiet?'false':'true'} && vCase.w>0.0 && (vCase.z==0.0||vCase.z==5.0)){
            if(vCase.z==5.0)totalEmissiveRadiance+=vec3(1.,.96,.8)*(1.-smoothstep(.25,.85,vCase.w));
            float y=vCase.y;
            float seam=vCase.x-.34*(y-.23)-.036*abs(fract(y*11.)-.5)*2.;
            if(y>.075 && y<.43*vCase.w+.13 && (abs(seam)<.007 || abs(seam+abs(y-.24)*1.6)<.005)){
              diffuseColor.rgb=vec3(.004,.006,.02);
              totalEmissiveRadiance=vec3(0.);
            }
          }`);
    };
    mat.customProgramCacheKey=()=> 'spam-motion-v2';
    return mat;
  }
  return {pose,upload,material};
};
