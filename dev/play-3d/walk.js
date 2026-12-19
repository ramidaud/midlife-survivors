// Sample the approved BillSwarmMotion walk once. The same four vectors drive both
// the color and depth passes. Medical Bill carries continuous limb weights
// in _WALK so the stitched cloth and paper can use the texture coordinates.
window.createWalk = function(T,geometry,capacity) {
  const medical=!!geometry.attributes._walk;
  const walk=medical ? {stride:.114,duty:.5,roll:.058,arm:.31,crouch:-.005,bob:.005} : BillSwarmMotion.settings.walk;
  // One stance covers one stride. Ease the raised boot back to the same velocity at contact.
  function step(phase) {
    if (!medical) return BillSwarmMotion.foot(phase,1);
    const u=2*(phase%1)-1;
    if (u<0) return [walk.stride*(-.5-u),0,0];
    const lift=Math.sin(Math.PI*u)**1.5;
    return [walk.stride*(-.5-u+6*u*u-4*u*u*u),.022*lift,-.14*lift];
  }
  const samples=512;
  const names=['aTorso','aArm','aLeft','aRight'];
  const attributes=names.map(name=>{
    const attr=new T.InstancedBufferAttribute(new Float32Array(capacity*4),4);
    attr.setUsage(T.DynamicDrawUsage);
    geometry.setAttribute(name,attr);
    return attr;
  });
  const table=new Float32Array(samples*16);
  for(let i=0;i<samples;i++) {
    const phase=i/samples, wave=Math.sin(2*Math.PI*phase);
    const roll=-walk.roll*wave, arm=walk.arm*Math.cos(2*Math.PI*phase);
    table.set([Math.cos(roll),Math.sin(roll),walk.crouch+walk.bob*wave*wave,0,
      Math.cos(arm),Math.sin(arm),Math.cos(arm/2),Math.sin(arm/2)],i*16);
    for(let leg=0;leg<2;leg++) {
      const [z,y,pitch]=step(phase+leg*.5);
      table.set([Math.cos(pitch),Math.sin(pitch),z,y],i*16+8+leg*4);
    }
  }
  function pose(index,phase) {
    let k=(Math.round(phase*samples)&(samples-1))*16;
    for(let a=0;a<attributes.length;a++,k+=4) {
      attributes[a].setXYZW(index,table[k],table[k+1],table[k+2],table[k+3]);
    }
  }
  function upload(count) {
    if (!count) return;
    for (const attr of attributes) {
      attr.updateRange.count=count*4;
      attr.needsUpdate=true;
    }
  }
  const glsl=`
    attribute vec4 aTorso, aArm, aLeft, aRight;
    vec2 turnBill(vec2 v, vec2 cs) {
      return vec2(cs.x*v.x-cs.y*v.y,cs.y*v.x+cs.x*v.y);
    }
    #ifdef MEDICAL_BILL
    attribute vec2 _walk;
    #endif
    vec3 walkBill(vec3 p, vec2 part, float point) {
      #ifdef MEDICAL_BILL
      // Same five deforming bones as the Blender rig. A zero point rotates normals only.
      float side = part.x==1.0 || part.x==3.0 ? 1.0 : -1.0;
      vec3 body=p;
      if (part.x>2.5) {
        vec2 pivot=point*vec2(.244,-.024);
        vec2 swing=turnBill(p.yz-pivot,vec2(aArm.x,side*aArm.y))+pivot;
        body.yz=mix(p.yz,swing,part.y);
      }
      body.xy=turnBill(body.xy-vec2(0.,point*.109),aTorso.xy)+vec2(0.,point*(.109+aTorso.z));
      if (part.x>.5 && part.x<2.5) {
        vec4 foot=side>0. ? aLeft : aRight;
        vec2 ankle=point*vec2(.032,-.016);
        p.yz=turnBill(p.yz-ankle,foot.xy)+ankle+point*foot.wz;
        return mix(body,p,part.y);
      }
      return body;
      #else
      float side = part.x==1.0 || part.x==3.0 ? 1.0 : -1.0;
      if (part.x>2.5 && part.y>0.0) {
        vec2 arm = part.y>.75 ? aArm.xy : aArm.zw;
        vec2 pivot=point*vec2(.225,-.002);
        p.yz=turnBill(p.yz-pivot,vec2(arm.x,side*arm.y))+pivot;
      }
      vec3 body=p;
      body.xy=turnBill(p.xy-vec2(0.,point*.088),aTorso.xy)+vec2(0.,point*(.088+aTorso.z));
      if (part.x>.5 && part.x<2.5) {
        vec4 foot=side>0. ? aLeft : aRight;
        vec2 ankle=point*vec2(.029,.003+side*.006);
        p.yz=turnBill(p.yz-ankle,foot.xy)+ankle+point*vec2(foot.w,foot.z-side*.006);
        return mix(body,p,part.y);
      }
      return body;
      #endif
    }`;
  function material(mat) {
    if (medical) mat.defines={...mat.defines,MEDICAL_BILL:1};
    const mask=medical?'_walk':'uv';
    mat.onBeforeCompile=shader=>{
      shader.vertexShader=glsl+'\n'+shader.vertexShader
        .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal=normalize(walkBill(objectNormal,'+mask+',0.));')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed=walkBill(transformed,'+mask+',1.);');
    };
    mat.customProgramCacheKey=()=> medical?'medical-bill':'bill-table-walk';
    return mat;
  }
  return {pose,upload,material,cycle:walk.stride/walk.duty};
};
