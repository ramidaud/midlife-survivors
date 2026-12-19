// Three.js r128. Call once per shared material, then set(mode, seconds).
// Model space is one unit high, Y up. Mode 0 rests, 1 travels, 2 performs the signature move.
(function(root){
const ids=['','lateFee','calendarInvite','backTwinge','officeGossip','threeAmThought','groupChat','mathWorksheet',
 'partyGuest','leafPile','gutterClog','lawnMower','taxNotice','haggler']
const labels=[null,['Scurry','Stamp'],['Flutter','Charge'],['Hover','Lunge'],['Waddle','Chain'],['Drift','Ghost'],['Waddle','Typing'],['Stomp','Spiral'],
 ['Conga','Kick'],['Rustle','Shake'],['Trudge','Drip'],['Rev','Rattle'],['March','Collect'],['Hustle','Bid']]
const motions=[
'',
`float a=t*15.708;float s=sin(a);float j=sin(t*5.236);
 if(special){float h=pow(max(j,0.),2.);p.y+=.20*h;p.z+=.10*h;turn=-.16*h;tilt=.08*sin(t*5.236);}
 else{stepFeet(p,a,.104,.058);tilt=.086*s;turn=.10+.06*cos(a*2.);p.z+=.042*smoothstep(.5,1.,p.y)*s;}`,
`float a=t*(special?27.:17.);float wing=_walk.x>=5.?_walk.y:0.;
 vec2 v=vec2(abs(p.x)-.265,p.y-.65);v=rot(v,wing*(.23+.67*sin(a)));p.x=sign(p.x)*(v.x+.265);p.y=v.y+.65;
 p.y+=.062+.052*sin(a-1.);tilt=.052*cos(.5*a);turn=special?.29:.07;
 if(special)p.z+=.18*sin(4.6*t);`,
`float u=fract(t);float q=smoothstep(.03,.23,u)*(1.-smoothstep(.37,.7,u));
 if(_walk.x>=3.)p.z+=(_walk.x==3.?1.:-1.)*_walk.y*(.09*q-.026);
 p.y+=.075;
 if(special){turn=.42*q-.13*(1.-q);tilt=.18*sin(6.283*u);p.z+=.34*q-.10;p.y+=.12*q; p.x+=.016*sin(65.*u)*q;}
 else{p.y+=.071*sin(6.283*t);tilt=.13*sin(6.283*t);}`,
`float a=t*10.47;stepFeet(p,a,.065,.045);tilt=.065*sin(a);
 if(_walk.x==5.)p.x+=.05*_walk.y*cos(a-.55);
 if(special){float w=5.*t; p.y+=.064*sin(w);p.z+=.085*cos(w);tilt=.105*sin(w-.6);}`,
`float a=t*5.02655;p.x+=.103*sin(a);p.y+=.105+.063*cos(a);tilt=-.085*sin(a);
 if(_walk.x==6.)p.x+=.095*sin(a-4.*p.y)*_walk.y;
 if(_walk.x==5.)p.y+=.095*p.x*cos(a-.4)*_walk.y;`,
`if(special){
 float u=mod(t,2.6);float dz=_walk.x==6.?_walk.y:0.;
 if(_walk.x==5.)p.y+=.024*sin(15.*u)*_walk.y;
 float b=clamp(1.-abs(u-(.22+.21*floor((p.x+.25)/.17)))/.19,0.,1.);
 p.y+=.042*dz*b;p.z+=.021*b*dz;float kick=smoothstep(.79,.86,u)*(1.-smoothstep(.86,1.13,u));turn=-.16*kick;p.z-=.095*kick;
 }else{stepFeet(p,t*9.5,.055,.044);tilt=.072*sin(t*9.5);}`,
`float a=t*(special?13.:7.85);stepFeet(p,a,.095,.103);tilt=.105*sin(a);
 if(special){p.x+=.115*sin(1.6*t);turn=.14+.048*cos(a);tilt+=.15*cos(1.6*t);}
 else{p.y+=.014*(1.-cos(2.*a));turn=.056*sin(a*2.);}`,
// The hat follows the hip sway a beat late. The fists pump above the sweater.
`float a=t*8.25,s=sin(a);
 float side=(_walk.x==1.||_walk.x==3.)?1.:-1.;
 p.x+=.038*s;tilt=.11*s;
 if(_walk.x==1.||_walk.x==2.){
   p.z+=.078*s*side*_walk.y;
   p.y+=.056*max(0.,s*side)*_walk.y;
 }else if(_walk.x==3.||_walk.x==4.)p.y+=.055*side*s*_walk.y;
 else if(_walk.x==5.)p.x+=.043*cos(a+.5)*_walk.y;`,
// Maple Hollow and Clean Out Your Desk are available in the local art review.
`float a=t*6.2831853;stepFeet(p,a,.09,.052);tilt=.083*sin(a);
 if(_walk.x>=5.)p.xy+=(_walk.x==5.?1.:-1.)*_walk.y*vec2(.021*sin(a*2.),.025*cos(a*2.));`,
`float a=t*6.2831853;stepFeet(p,a,.067,.038);tilt=.046*sin(a);
 if(_walk.x==5.)p.y-=.027*_walk.y*(1.-cos(2.*a));`,
`float a=t*6.2831853;
 if(_walk.x==1.||_walk.x==2.){
   vec2 axle=vec2(.137,_walk.x==1.?.293:-.208);
   p.yz=axle+rot(p.yz-axle,a);
 }else{
   tilt=.014*sin(a);p.y+=.005*sin(4.*a);
   if(_walk.x==5.)p.z+=.023*_walk.y*sin(a*3.);
 }`,
`float a=t*6.2831853;stepFeet(p,a,.092,.048);tilt=.05*sin(a);turn=.03*cos(2.*a);`,
`float a=t*6.2831853;stepFeet(p,a,.112,.067);tilt=.086*sin(a);
 if(_walk.x==3.)p.y+=.045*_walk.y*abs(sin(a));
 if(_walk.x==5.)p.x+=.047*_walk.y*cos(a+.5);`]
function install(mesh,id){
 const k=ids.indexOf(id);if(k<1||!mesh)return
 const mat=mesh.material,prior=mat.onBeforeCompile,clock={value:0},mode={value:0}
 const has=n=>!!mesh.geometry.getAttribute(n)
 const per=has('aVillainMode'), timed=has('aVillainStart')
 const glsl=`
 #ifdef USE_INSTANCING
 ${per?'attribute float aVillainMode;':''}
 ${timed?'attribute float aVillainStart;':''}
 #endif
 ${k===5?'varying float vCoverage;':''}
 // _walk.x selects a moving part. _walk.y blends it into the body at the seam.
 attribute vec2 _walk;
 uniform float uVillainTime;
 uniform float uVillainMode;
 vec2 rot(vec2 v,float r){float c=cos(r),s=sin(r);return vec2(c*v.x-s*v.y,s*v.x+c*v.y);}
 void stepFeet(inout vec3 p,float a,float stride,float lift){
   float id=_walk.x,side=(id==1.||id==3.)?1.:-1.;
   float swing=stride*side*cos(a)*_walk.y;
   if(id==1.||id==2.){
     float up=max(0.,side*sin(a));
     p.y+=lift*up*up*_walk.y;
     p.z+=swing;
   }else if(id==3.||id==4.)p.z-=.52*swing;
 }
 vec3 crowdPose(vec3 p){
 float action=uVillainMode,t=uVillainTime;
 #ifdef USE_INSTANCING
 ${per?'action=aVillainMode;':''}
 ${timed?'t=max(0.,t-aVillainStart);':'if(action<1.5)t+=fract(float(gl_InstanceID)*.618034)*2.;'}
 #endif
 ${k===5?'float g=mod(t,3.3);vCoverage=action>1.5?1.-.66*smoothstep(1.72,1.90,g)*(1.-smoothstep(3.12,3.30,g)):1.;':''}
 if(action<.5)return p;
 bool special=action>1.5;float tilt=0.,turn=0.;
 ${motions[k]}
 float anchor=smoothstep(.04,.32,p.y);p.y-=.5;
 p.xy=rot(p.xy,tilt*anchor);p.yz=rot(p.yz,turn*anchor);p.y+=.5;return p;
 }`
 mat.customProgramCacheKey=()=> 'officeVillainV4-'+id+per+timed
 mat.onBeforeCompile=function(shader,renderer){
  if(prior)prior.call(this,shader,renderer)
  Object.assign(shader.uniforms,{uVillainTime:clock,uVillainMode:mode})
  shader.vertexShader=glsl+'\n'+shader.vertexShader.replace('#include <begin_vertex>','vec3 transformed=crowdPose(position);')
  if(k===5)shader.fragmentShader=`varying float vCoverage;
 float screenRank(vec2 p){return 2.*p.x+3.*p.y-4.*p.x*p.y;}
 `+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 if(vCoverage<1.){
 vec2 cell=mod(floor(gl_FragCoord.xy),4.);
 float rank=4.*screenRank(mod(cell,2.))+screenRank(floor(cell*.5));
 if(vCoverage*16.<rank+.5)discard;
 }`)
 }
 if(k===5){mat.transparent=false;mat.depthWrite=true;mat.opacity=1}
 mat.needsUpdate=true
 return {labels:labels[k],set(m,t){mode.value=m;clock.value=t}}
}
root.VillainMotion=install
})(globalThis)
