// Simulate a foreground interruption and a normal Safari background eviction.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const code=fs.readFileSync(require.resolve('../crashlog'),'utf8');
function previous(hidden=false,shiftSecs=18,quality='phone',end=null){
  class GL{
    bindBuffer(){} bufferData(){} deleteBuffer(){}
    bindTexture(){} texStorage2D(){} deleteTexture(){}
  }
  const window={WebGLRenderingContext:GL},events={};
  const log=JSON.stringify([{hidden,end,now:{quality,shiftSecs}}]);
  const document={hidden:false,addEventListener(name,fn){(events[name]??=[]).push(fn);}};
  vm.runInNewContext(code,{window,WebGLRenderingContext:GL,document,addEventListener(){},setInterval(){},
    matchMedia:()=>({matches:false}),navigator:{userAgent:''},innerWidth:390,innerHeight:844,
    devicePixelRatio:3,location:{search:''},URLSearchParams,
    localStorage:{getItem:()=>log,setItem(){}}});
  return {log:window.FLIGHT,gl:new GL(),lose:()=>events.webglcontextlost.forEach(fn=>fn())};
}
const {log,gl,lose}=previous();
assert.equal(log.interruptedPlay,true);
assert.equal(previous(true).log.interruptedPlay,false);
assert.equal(previous(false,3).log.interruptedPlay,false);
assert.equal(previous(false,30,'high').log.interruptedPlay,false);
assert.equal(previous(false,18,'phone','left').log.interruptedPlay,false);
const a={},b={},mb=1024*1024;
gl.bindBuffer(1,a);gl.bufferData(1,3*mb);gl.bufferData(1,4*mb);
gl.bindBuffer(1,b);gl.bufferData(1,2*mb);
assert.equal(log.sample().meshMB,6);
gl.deleteBuffer(a);gl.deleteBuffer(a);assert.equal(log.sample().meshMB,2);
gl.bindTexture(2,a);gl.texStorage2D(2,1,0,1024,1024);
assert.equal(log.sample().textureMB,4);
lose();assert.equal(log.sample().meshMB+log.sample().textureMB,0);
gl.bindBuffer(1,b);gl.bufferData(1,3*mb);assert.equal(log.sample().meshMB,3);
console.log('Phone history, interrupted runs and graphics accounting passed.');
