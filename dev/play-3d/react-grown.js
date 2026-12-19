// Appearance only. Instance color carries the shade, independent of the
// original model's vertex paint. Each row is [stock, accent, width, height].
window.createGrownReactions=function(room) {
  const T=THREE, cream=0xfff0cf, paper=0xf2d7a1, sage=0x83a89a, teal=0x3e7775,
    slate=0x526078, navy=0x303750, russet=0x874c3b, red=0xc45c4b;
  const palette={
    bill:           [cream, teal,   1,    1],
    lateFee:        [paper, red,    .96,  .95],
    calendarInvite: [cream, russet, 1.12, .89],
    mathWorksheet:  [cream, slate,  .92,  1.04],
    officeGossip:   [cream, sage,   1.08, .98],
    groupChat:      [cream, teal,   1.11, .93],
    backTwinge:     [paper, russet, .94,  1],
    threeAmThought: [sage,  navy,   .95,  1.03],
    spamCall:       [navy,  sage,   1,    1],
    snackAttack:    [paper, russet, 1,    1]
  };
  const stock=[],accents=[],styles={};
  for(const [kind,[base,accent,w,h]] of Object.entries(palette)) {
    styles[kind]={index:stock.length,w,h};
    stock.push(room.col(base));accents.push(room.col(accent));
  }
  const step=t=>Math.floor(t*12+1e-6);
  const mat=new T.Matrix4(),rot=new T.Matrix4(),axis=new T.Vector3(),tint=new T.Color();
  let cursor=0;
  // The simulation reclaims the slot at 80 or 160 ms. Hold only the drawing
  // fields needed to finish the fold. No enemy references survive recycling.
  const tails=Array.from({length:48},()=>({until:-1,dying:true,lunge:0,flash:0}));
  function reset(b) {
    b.wear=0;b.hitX=b.hitZ=0;
  }
  function hit(b,dx,dz) {
    b.wear=Math.min(3,b.wear+1);
    b.hitX=dx;b.hitZ=dz;
  }
  function finish(b) {
    const tail=tails[cursor++%tails.length];
    tail.kind=b.kind;tail.size=b.size;tail.phase=b.phase;tail.face=b.face;
    tail.px=b.px;tail.pz=b.pz;tail.wear=b.wear;tail.hitX=b.hitX;tail.hitZ=b.hitZ;
    tail.t=b.t;tail.popAt=b.popAt;tail.pending=true;
    const solid=b.kind==='spamCall'||b.kind==='snackAttack';
    tail.until=solid?.58:.25;
    return !solid && b.kind!=='threeAmThought';
  }
  function tick(dt) {
    for(const b of tails) {
      if(b.t>=b.until)continue;
      if(!b.pending || dt>1)b.t+=dt;
      b.pending=false;
    }
  }
  function draw(mesh,i,b,scale) {
    const style=styles[b.kind] || styles.bill;
    const phone=b.kind==='spamCall',donut=b.kind==='snackAttack',thought=b.kind==='threeAmThought';
    const frame=b.dying?step(b.t):b.wear?step(OFFICE.mix.flash-b.flash):4;
    const phase=b.dying?Math.min(1,frame/3):0;
    const lean=frame===0?.175:frame===1?.105:frame===2?-.035:0;
    const squeeze=frame===0?.85:frame===1?.94:frame===2?1.025:1;
    const width=1+(1-squeeze)*.52;
    let lift=0;
    mat.makeRotationY(b.face);
    if(b.roll && !b.dying)mat.multiply(rot.makeRotationZ(b.roll));
    if(lean && (b.hitX||b.hitZ)) {
      axis.set(b.hitZ,0,-b.hitX).normalize();
      mat.premultiply(rot.makeRotationAxis(axis,lean));
    }
    if(phase && (phone||donut)) {
      // +Z is the screen normal. Let the donut fall the other way, icing up.
      mat.multiply(rot.makeRotationX(phase*(phone?1.42:-Math.PI/2)));
      lift=scale*phase*(phone?.064:.085);
    }
    mat.scale(axis.set(style.w*width,style.h*squeeze,width).multiplyScalar(scale));
    mat.setPosition(b.px,lift,b.pz);
    mesh.setMatrixAt(i,mat);
    const shade=(b.stageTint??1)*(frame<2?.93:1);
    mesh.setColorAt(i,tint.setScalar(shade));
    const signal=b.dying?0:b.ghost?1:b.typing?2:b.ringing?3:0;
    const attr=mesh.geometry.attributes.aReaction;
    attr.setXYZW(i,b.wear||0,style.index,signal,thought?-phase:phase);
    if (!i)attr.needsUpdate=true;
  }

  // Work in undeformed model coordinates so worn ink follows the page.
  const varyings=`
    varying vec4 vReaction;
    varying vec4 vStock;
    varying vec3 vAccent;
    varying vec3 vPrint;`;
  const fold=`
    if(aReaction.w>0.){
      float f=aReaction.w;
      vec3 p=position;
      // A concertina bend across the sheet. Tuck in the arms and feet
      // first. The puff pool takes over with a faceted wad at 250 ms.
      float ridge=abs(fract((p.y-.08)*5.+p.x*.58)-.5)*2.;
      float tuck=min(1.,f*1.5);
      vec3 folded=vec3(p.x*(1.-.6*tuck),.064+p.y*.18,
        p.z+.113*(ridge-.5));
      #ifdef MEDICAL_BILL
      if(_walk.x>.5)
      #else
      if(uv.x>.5)
      #endif
      folded*=vec3(.54,.85,.56);
      transformed=mix(transformed,folded,tuck);
      transformed.y+=.02*tuck*abs(p.x)*5.;
    }`;
  const print=`
    float wear=vReaction.x, kind=vReaction.y, signal=vReaction.z;
    vec2 p=vPrint.xy;
    vec3 paint=diffuseColor.rgb;
    float luma=dot(paint,vec3(.30,.56,.14));
    vec3 ink=vec3(.009,.012,.036);
    if(signal==1. || vReaction.w<0.){
      float fade=signal==1.?.25:-vReaction.w;
      if(fract(dot(floor(gl_FragCoord.xy),vec2(.25,.5)))<fade)discard;
    }
  `;
  const paperPrint=`
    #ifndef MEDICAL_BILL
    if(luma>.45) paint=vStock.rgb*(.90+.10*luma);
    else if(luma>.12) paint=vAccent;
    // Printed header or index tab. The same ink is visible on the back.
    if(vPrint.z<.5) {
      bool tab=p.y>.385 && p.x<-.043;
      if(kind==${styles.calendarInvite.index}.)tab=p.y>.408;
      if(kind==${styles.mathWorksheet.index}.)tab=p.x<-.09 && p.y<.20;
      if(kind==${styles.officeGossip.index}.)tab=p.y<.126;
      if(kind==${styles.groupChat.index}.)tab=p.x>.075 && p.y>.36;
      if(kind==${styles.backTwinge.index}.)tab=abs(p.y-.132-.36*p.x)<.015;
      if(kind==${styles.threeAmThought.index}.)tab=abs(p.x)<.06 && p.y>.398;
      if(tab && luma>.12)paint=vAccent;
      if(signal==2. && p.y>.382 && abs(p.x)<.09){
        paint=vec3(.03,.13,.13);
        if(length(vec2(mod(p.x+.03,.06)-.03,p.y-.415))<.015)paint=vec3(1.,.87,.62);
      }
      if(signal==1. && p.y>.397)paint=ink;
    }
    #endif
    if(vReaction.w>0.){
      float facet=abs(fract((p.y-.08)*5.+p.x*.58)-.5);
      paint=mix(paint,vec3(1.,.87,.62)*(.36+facet*1.32),vReaction.w);
    }`;
  const phonePrint=`
    if(luma<.1)paint=mix(ink,vStock.rgb,smoothstep(.008,.042,luma));
    else if(luma>.44)paint=vec3(.89,.68,.36);
    else paint=vAccent;
    if(signal==3. && p.y>.35 && abs(p.x)<.074)paint=vec3(1.,.87,.62);`;
  // The donut keeps the model's own paint: pink icing, sprinkles, golden dough
  // (Dec 15, Rami: "why is the donut no longer pink?"). Wear smudges still apply.
  const donutPrint=`
    paint=vColor.rgb;`;
  const smudges=`
    if(wear>0. && vReaction.w<1.){
      vec2 a=p-vec2(-.076,.178), b=p-vec2(.073,.307), c=p-vec2(.019,.131);
      float d=length(vec2(a.x,a.y*1.4+.45*a.x));
      d=min(d,length(a+vec2(-.045,.022))+.024);
      if(wear>1.)d=min(d,length(vec2(b.x*1.1,b.y-.35*b.x)));
      if(wear>2.)d=min(d,length(vec2(c.x*.85,c.y*1.45)));
      paint=mix(paint,luma>.16?ink:vec3(.23,.39,.32),.81*(1.-smoothstep(.029,.039,d)));
    }
    diffuseColor.rgb=paint*vStock.a;`;
  function bind(meshes) {
    meshes.forEach((mesh,index)=>{
      const attr=new T.InstancedBufferAttribute(new Float32Array(mesh.count*4),4);
      mesh.geometry.setAttribute('aReaction',attr.setUsage(T.DynamicDrawUsage));
      for(const mat of [mesh.material,mesh.customDepthMaterial]) {
        const previous=mat.onBeforeCompile,key=mat.customProgramCacheKey();
        mat.customProgramCacheKey=()=>key+'-reactions-'+index;
        mat.onBeforeCompile=shader=>{
          previous(shader);
          const depth=mat.isMeshDepthMaterial;
          shader.vertexShader='attribute vec4 aReaction;\n'+shader.vertexShader
            .replace('#include <project_vertex>',(index===0?fold:'')+'\n#include <project_vertex>');
          if(depth)return;
          shader.uniforms.uStock={value:stock};
          shader.uniforms.uAccent={value:accents};
          shader.vertexShader=varyings+'uniform vec3 uStock[10], uAccent[10];\n'+shader.vertexShader
            .replace('#include <color_vertex>',`#include <color_vertex>
              vReaction=aReaction;
              vStock=vec4(uStock[int(aReaction.y)],instanceColor.r);
              vAccent=uAccent[int(aReaction.y)];
              vPrint=vec3(position.xy,uv.x);
              #ifdef MEDICAL_BILL
              vColor.rgb=vec3(1.);
              #else
              vColor.rgb=color.rgb;
              #endif`);
          shader.fragmentShader=varyings+shader.fragmentShader.replace('#include <color_fragment>',
            '#include <color_fragment>\n'+print+[paperPrint,phonePrint,donutPrint][index]+smudges);
        };
      }
    });
  }
  // Reuse the dust draw. Dent the paper once, keeping shared edges together.
  function wadGeometry() {
    const g=new T.IcosahedronGeometry(1,1), pos=g.attributes.position;
    for(let i=0;i<pos.count;i++) {
      axis.fromBufferAttribute(pos,i);
      const dent=.88+.17*Math.sin(axis.x*22+axis.z*13+axis.y*9);
      pos.setXYZ(i,axis.x*dent,axis.y*dent,axis.z*dent);
    }
    g.computeVertexNormals();
    return g;
  }
  return {hit,reset,finish,tick,tails,active:b=>b.t<b.until,draw,bind,wadGeometry};
};
