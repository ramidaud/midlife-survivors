// Realtime approximation of the shared 08 cast clay and knit. Coordinates
// stay in rest space even while skinning, blinking and playing facial tracks.
function applyCastSurface(mesh,slug){
 const coach=slug==='coach', ben=slug==='ben';
 const mat=mesh.material, eye=!!mesh.geometry.attributes._iris, body=!!mesh.geometry.attributes._region && mesh.name!=='Neckline';
 const head=mesh.name==='Face',hand=mesh.name==='Hands',suit=mesh.name==='Suit',mug=mesh.name==='Mug';
 mat.customProgramCacheKey=()=> 'studio-'+slug+'-'+mesh.name;
 mat.onBeforeCompile=shader=>{
  let vary='',attrs='',send='',pigment='';
  if(eye){
   attrs='attribute vec3 _iris;';vary='varying vec3 irisCoord;';send='irisCoord=_iris;';
   pigment=`
    vec3 d=normalize(irisCoord);
    float r=length(d.xy),a=atan(d.y,d.x);
    float blur=clamp(.54*fwidth(r),.008,.115);
    vec3 white=vec3(.56,.495,.42);
    float pupil=${coach?'.115':ben?'.126':'.156'};
    float outerRadius=${coach?'.249':ben?'.267':'.312'};
    vec3 pigmentIn=${coach?'vec3(.155,.13,.085)':ben?'vec3(.33,.15,.032)':'vec3(.26,.109,.036)'};
    vec3 pigmentOut=${coach?'vec3(.115,.173,.199)':ben?'vec3(.148,.165,.054)':'vec3(.143,.048,.016)'};
    vec3 chestnut=mix(pigmentIn,pigmentOut,smoothstep(pupil,outerRadius,r));
    chestnut*=1.+.14*sin(a*39.)+.11*sin(a*27.+r*34.);
    chestnut*=1.-.78*smoothstep(outerRadius*.91-blur,outerRadius*.91+blur,r);
    chestnut=mix(vec3(.004,.002,.002),chestnut,smoothstep(pupil-blur,pupil+blur,r));
    diffuseColor.rgb=d.z>0.?mix(chestnut,white,smoothstep(outerRadius-blur,outerRadius+blur,r)):white;
    float glint=1.-smoothstep(.036,.071,length(d.xy-vec2(-.119,.139)));
    totalEmissiveRadiance+=.17*diffuseColor.rgb+vec3(glint*.9);
   `;
  } else if(body||head){
   attrs=body?'attribute vec2 _region;':'';
   vary='varying float vCastZoom; varying vec3 rest09;varying vec2 region09;';
   send='vCastZoom=projectionMatrix[1][1];rest09=position*'+(head&&!coach?(ben?'0.483':'0.53133'):'1.')+';region09='+(body?'_region':'vec2(1.,0.)')+';';
   pigment=`
    vec3 p=rest09;
    float skin=smoothstep(.18,.88,region09.x);
    vec3 base=diffuseColor.rgb;
    vec3 clay=${coach?'vec3(.60,.31,.22)':ben?'vec3(.60,.255,.17)':'vec3(.765,.406,.303)'};
    ${head?`
      float warm=smoothstep(.26,.62,base.r)*smoothstep(.022,.10,base.r-base.b);
      totalEmissiveRadiance+=warm*base*.115*(1.-smoothstep(.46,.73,vCastZoom));
      base=mix(base,base*vec3(.94,1.06,1.13)+vec3(.0,.038,.047),warm);
     `:hand?`
      vec3 palm=clamp(base*vec3(.97,1.54,2.05),vec3(.12),vec3(1.));
      base=mix(clay,palm,region09.y*.34);
     `:suit?`
      ${coach?`
      float knit=smoothstep(.02,.16,base.g-base.r*1.14);
      base=mix(base,vec3(.036,.144,.164),.84*knit);
      base=mix(base,vec3(.019,.077,.094),knit*region09.y);
      `:''}
      skin*=smoothstep(.07,.20,base.r-base.g)*smoothstep(.075,.145,abs(p.x));
      base=mix(base,mix(clay,base*vec3(1.13,1.26,1.48),.30),skin);
     `:mesh.name==='Polo'?`
      skin=0.;
      float w=max(fwidth(region09.y),.01);
      base=mix(base,vec3(.24,.44,.41),.7*(1.-smoothstep(.055,.10+w,abs(region09.y-6.85))));
      base=mix(base,vec3(.55,.62,.45),.7*(1.-smoothstep(.012,.04+w,abs(region09.y-6.53))));
     `:'base=clay;'}
    float grain=sin(dot(p,vec3(911.,576.,428.))+sin(dot(p,vec3(419.,716.,-119.)))*2.);
    float px=length(fwidth(p));
    float vis=1.-smoothstep(.002,.007,px);
    float rib=sin(680.*p.x+sin(111.*p.y+52.*p.z));
    float loop=sin(940.*p.y+1.5*rib+sin(p.z*104.));
    float textile=(rib*.043+loop*.057+rib*loop*.035)*(1.-skin);
    diffuseColor.rgb=base*(1.+vis*(textile+.018*grain));
   `;
  } else if(mug&&slug==='artie') pigment='diffuseColor.rgb=diffuseColor.rgb*vec3(1.,1.06,1.37)+vec3(.0,.012,.027);';
  shader.vertexShader=attrs+vary+'\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+send);
  shader.fragmentShader=vary+'\n'+shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+pigment)
   .replace('#include <encodings_fragment>',`
    vec3 l=gl_FragColor.rgb;
    l=mix(l,l/(1.+.27*max(l-.48,vec3(0.))),.84);
    gl_FragColor=LinearTosRGB(vec4(l,gl_FragColor.a));`);
 };
}
