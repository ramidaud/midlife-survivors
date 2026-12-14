/* Skinless Bill motion for Three.js r128. Units: metres, +Y up, +Z forward. */
(function(root){
'use strict';
const TAU=Math.PI*2;
// 84 px/s at 80 px/m. Each stance lasts 0.25 s and sweeps back 21 px.
const SETTINGS={walk:{duration:.5,duty:.5,stride:.2625,lift:.032,crouch:-.011,bob:.005,roll:3.5*Math.PI/180,arm:12*Math.PI/180,pitch:.13},
 stomp:{duration:1.20,duty:.72,stride:.040,lift:.030,crouch:-.0185,bob:.008,roll:5*Math.PI/180,arm:18*Math.PI/180,pitch:.19}};
const glsl=`
attribute float aBillPhase;
uniform float uBillTime;
uniform float uBillMode;
const float BILL_TAU=6.28318530718;
vec3 billRX(vec3 p,float a){float c=cos(a),s=sin(a);return vec3(p.x,c*p.y-s*p.z,s*p.y+c*p.z);}
vec3 billRZ(vec3 p,float a){float c=cos(a),s=sin(a);return vec3(c*p.x-s*p.y,s*p.x+c*p.y,p.z);}
vec4 billSettings(){return uBillMode>1.5?vec4(1.20,.72,.040,.030):vec4(${SETTINGS.walk.duration},${SETTINGS.walk.duty},${SETTINGS.walk.stride},${SETTINGS.walk.lift});}
vec3 billFoot(float phase){
 vec4 q=billSettings();float p=fract(phase);float z;float lift=0.;
 if(p<q.y){z=q.z*(.5-p/q.y);}else{
  float s=(p-q.y)/(1.-q.y);float s2=s*s;float s3=s2*s;
  float m=-q.z*(1.-q.y)/q.y;
  z=(2.*s3-3.*s2+1.)*(-q.z*.5)+(-2.*s3+3.*s2)*(q.z*.5)+(2.*s3-3.*s2+s)*m;
  if(uBillMode>1.5){lift=q.w*smoothstep(0.,.28,s)*(1.-smoothstep(.60,1.,s));}
  else{lift=q.w*pow(max(0.,sin(3.14159265359*s)),1.3);}
 }
 float pitch=-(uBillMode>1.5?.19:.13)*lift/q.w;
 return vec3(z,lift,pitch);
}
vec3 billBody(vec3 p,float phase,bool normalOnly){
 float s=sin(BILL_TAU*phase);float roll=-(uBillMode>1.5?.0872664626:.0610865238)*s;
 if(normalOnly)return billRZ(p,roll);
 vec3 pivot=vec3(0.,.088,0.);
 vec3 r=billRZ(p-pivot,roll)+pivot;
 r.y+=(uBillMode>1.5?-.0185:-.011)+(uBillMode>1.5?.008:.005)*s*s;
 return r;
}
vec3 billDeform(vec3 p,vec2 mask,bool normalOnly){
 if(uBillMode<.5)return p;
 float phase=uBillTime/billSettings().x+aBillPhase;
 float part=floor(mask.x+.5);float w=clamp(mask.y,0.,1.);
 vec3 result=billBody(p,phase,normalOnly);
 if(part>.5&&part<2.5){
  float side=part<1.5?1.:-1.;
  vec3 stepPose=billFoot(phase+(side<0.?.5:0.));
  vec3 ankle=vec3(side*.070,.029,.003+side*.006);
  vec3 distal=normalOnly?billRX(p,stepPose.z):billRX(p-ankle,stepPose.z)+ankle+vec3(0.,stepPose.y,stepPose.x-side*.006);
  result=mix(result,distal,w);
 }else if(part>2.5&&part<4.5){
  float side=part<3.5?1.:-1.;float angle=side*(uBillMode>1.5?.314159265:.209439510)*cos(BILL_TAU*phase)*w;
  vec3 shoulder=vec3(side*.119,.225,-.002);
  vec3 local=normalOnly?billRX(p,angle):billRX(p-shoulder,angle)+shoulder;
  result=billBody(local,phase,normalOnly);
 }
 return result;
}
`;
function smooth(a,b,x){const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)}
function rx(p,a){const c=Math.cos(a),s=Math.sin(a);return[p[0],c*p[1]-s*p[2],s*p[1]+c*p[2]]}
function rz(p,a){const c=Math.cos(a),s=Math.sin(a);return[c*p[0]-s*p[1],s*p[0]+c*p[1],p[2]]}
function foot(phase,mode){const q=mode===2?SETTINGS.stomp:SETTINGS.walk,p=((phase%1)+1)%1;let z,lift=0;
 if(p<q.duty)z=q.stride*(.5-p/q.duty);else{const s=(p-q.duty)/(1-q.duty),s2=s*s,s3=s2*s,m=-q.stride*(1-q.duty)/q.duty;
 z=(2*s3-3*s2+1)*(-q.stride*.5)+(-2*s3+3*s2)*(q.stride*.5)+(2*s3-3*s2+s)*m;
 lift=mode===2?q.lift*smooth(0,.28,s)*(1-smooth(.60,1,s)):q.lift*Math.pow(Math.max(0,Math.sin(Math.PI*s)),1.3)}
 return[z,lift,-q.pitch*lift/q.lift]}
function body(p,phase,mode,normalOnly=false){const q=mode===2?SETTINGS.stomp:SETTINGS.walk,s=Math.sin(TAU*phase),r=rz(normalOnly?p:[p[0],p[1]-.088,p[2]],-q.roll*s);
 if(!normalOnly)r[1]+=.088+q.crouch+q.bob*s*s;return r}
function evaluateVertex(p,mask,time,mode=1,phaseOffset=0,normalOnly=false){if(mode===0)return p.slice();const q=mode===2?SETTINGS.stomp:SETTINGS.walk,phase=time/q.duration+phaseOffset,part=Math.round(mask[0]),w=Math.max(0,Math.min(1,mask[1]));let result=body(p,phase,mode,normalOnly);
 if(part===1||part===2){const side=part===1?1:-1,step=foot(phase+(side<0?.5:0),mode),ankle=[side*.070,.029,.003+side*.006];let d=normalOnly?rx(p,step[2]):rx(p.map((x,i)=>x-ankle[i]),step[2]);if(!normalOnly)d=d.map((x,i)=>x+ankle[i]+([0,step[1],step[0]-side*.006][i]));result=result.map((x,i)=>x*(1-w)+d[i]*w)}
 else if(part===3||part===4){const side=part===3?1:-1,angle=side*q.arm*Math.cos(TAU*phase)*w,shoulder=[side*.119,.225,-.002];let d=normalOnly?rx(p,angle):rx(p.map((x,i)=>x-shoulder[i]),angle);if(!normalOnly)d=d.map((x,i)=>x+shoulder[i]);result=body(d,phase,mode,normalOnly)}return result}
function makeMaterial(THREE,baseMaterial,uniforms){const material=baseMaterial.clone();material.vertexColors=true;material.onBeforeCompile=shader=>{
 shader.uniforms.uBillTime=uniforms.time;shader.uniforms.uBillMode=uniforms.mode;
 shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\n'+glsl)
 .replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nobjectNormal=normalize(billDeform(objectNormal,uv,true));')
 .replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed=billDeform(transformed,uv,false);');
 };material.customProgramCacheKey=()=> 'bill-swarm-walk-stomp-r128-v2';return material}
const api={settings:SETTINGS,glsl,foot,evaluateVertex,makeMaterial};root.BillSwarmMotion=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
