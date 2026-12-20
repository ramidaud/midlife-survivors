// No browser or speakers needed. Drive the actual clock and mixer with a fake audio graph.
const assert=require('node:assert/strict');
global.window=global;
global.document={hidden:false};
for(const f of ['../../../src/data/music','../../../src/data/sfx-files','../../../src/beat','../data','../combat-audio'])require(f);
const started=[],stopped=[];
const param=()=>({value:1,setValueAtTime(v){this.value=v;},cancelScheduledValues(){},
  linearRampToValueAtTime(v,t){this.ramp=[v,t];},exponentialRampToValueAtTime(){}});
const node=()=>({connect(n){return n;},disconnect(){},gain:param(),frequency:param(),playbackRate:param(),
  start(t){started.push({t,file:this.buffer,rate:this.playbackRate.value});},stop(t){stopped.push(t);}});
const ctx={currentTime:.031,state:'running',createGain:node,createBufferSource:node,createOscillator:node,
  decodeAudioData:(data,ok)=>ok(data)};
const prefs={sound:true,combat:true};
global.fetch=async url=>({ok:true,arrayBuffer:async()=>url.split('/').pop().split('?')[0]});
(async()=>{
  Beat.set(0,120,MUSIC.tracks.busy.key);
  const mix=createCombatAudio(ctx,node(),prefs);
  assert.equal(mix.collect(false),false,'use the existing chime until decoding finishes');
  await new Promise(setImmediate);
  assert.equal(started.length,0,'loading must never replay an old sound');
  for(let i=0;i<300;i++){
    mix.shot();mix.impact('coffee');mix.tear(300);mix.collect(false);mix.collect(true);
  }
  const clips=()=>started.filter(s=>s.file);
  assert.deepEqual(clips().map(s=>s.file),['sfx-hit.mp3','sfx-paper-rip.mp3','sfx-xp-gem-2.mp3','sfx-coin.mp3']);
  assert.deepEqual(clips().map(s=>s.t),[.125,.125,.125,.25]);
  assert.equal(started.length,7,'one splash, impact, mass defeat and pickup pair');
  mix.hurt();
  assert.equal(clips().at(-1).file,'sfx-hurt.mp3');
  assert.equal(clips().at(-1).t,ctx.currentTime);
  assert.deepEqual(mix.room.gain.ramp,[1,ctx.currentTime+.29]);
  ctx.currentTime+=.55;
  const n=started.length;
  mix.hurt();
  assert.equal(started.length,n+1,'a quick second hit gets the thud alone');
  assert.equal(started.at(-1).t,ctx.currentTime);
  mix.reset();
  assert.ok(stopped.length>=started.length);
  assert.equal(mix.room.gain.value,1);
  for(const disabled of ['combat','sound']){
    prefs[disabled]=false;
    mix.hurt();mix.impact('remote');mix.shot();
    assert.equal(mix.tear(1),false);assert.equal(mix.collect(true),false);
    assert.equal(started.length,n+1);
    prefs[disabled]=true;
  }
  Beat.clear();ctx.currentTime+=2;
  mix.impact('cell');mix.impact('cell');
  assert.equal(started.length,n+2);
  assert.equal(started.at(-1).t,ctx.currentTime);
  console.log('Combat audio passed: timing, crowd caps, mute, classic, damage priority and reset.');
})().catch(error=>{console.error(error);process.exitCode=1;});
