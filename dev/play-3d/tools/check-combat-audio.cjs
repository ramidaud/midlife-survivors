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
const ctx={sampleRate:44100,createBuffer:(channels,n,rate)=>{
  const data=Array.from({length:channels},()=>new Float32Array(n));
  return {getChannelData:i=>data[i],sampleRate:rate};
},currentTime:.031,state:'running',createGain:node,createBufferSource:node,createOscillator:node,
  decodeAudioData:(data,ok)=>ok(data)};
const prefs={sound:true,combat:true};
global.fetch=async url=>({ok:true,arrayBuffer:async()=>url.split('/').pop().split('?')[0]});
(async()=>{
  Beat.set(0,120,MUSIC.tracks.busy.key);
  const mix=createCombatAudio(ctx,node(),prefs);
  assert.equal(mix.collect(true),false,'use the existing chime until decoding finishes');
  await new Promise(setImmediate);
  assert.equal(started.length,0,'loading must never replay an old sound');
  for(let i=0;i<300;i++){
    mix.shot();mix.impact('coffee');mix.tear(300);mix.collect(false);mix.collect(true);
  }
  const clips=()=>started.filter(s=>s.file);
  assert.deepEqual(clips().map(s=>typeof s.file==='string'?s.file:'tine'),['sfx-hit.mp3','sfx-paper-rip.mp3','tine','sfx-coin.mp3']);
  assert.deepEqual(clips().map(s=>s.t),[.125,.125,.125,.25]);
  assert.equal(started.length,7,'one splash, impact, mass defeat and pickup pair');
  mix.hurt();
  const first=clips().at(-1).file;
  assert.ok(first.getChannelData(0).some(s=>Math.abs(s)>.1));
  assert.ok(!clips().some(s=>s.file==='sfx-hurt.mp3'));
  assert.equal(clips().at(-1).t,ctx.currentTime);
  assert.deepEqual(mix.room.gain.ramp,[1,ctx.currentTime+.21]);
  ctx.currentTime+=.55;
  const n=started.length;
  mix.hurt();
  assert.equal(started.length,n+2,'knock and thud');
  assert.notEqual(clips().at(-1).file,first);
  assert.equal(started.at(-1).t,ctx.currentTime);
  mix.reset();
  assert.ok(stopped.length>=started.length);
  assert.equal(mix.room.gain.value,1);
  for(const disabled of ['combat','sound']){
    prefs[disabled]=false;
    mix.hurt();mix.impact('remote');mix.shot();
    assert.equal(mix.furniture('coffee','ceramic',.5,0),false);
    assert.equal(mix.incident('copier'),false);
    assert.equal(mix.tear(1),false);assert.equal(mix.collect(true),false);
    assert.equal(started.length,n+2);
    prefs[disabled]=true;
  }
  Beat.clear();ctx.currentTime+=2;
  mix.impact('cell');mix.impact('cell');
  assert.equal(started.length,n+3);
  assert.equal(started.at(-1).t,ctx.currentTime);
  const voices=createWeaponImpacts(ctx), signatures=new Set();
  assert.equal(Object.keys(voices).length,15);
  for(const [key,b] of Object.entries(voices)){
    const data=b.getChannelData(0);
    assert.ok(data.every(x=>Number.isFinite(x)&&Math.abs(x)<=.9));
    signatures.add(Buffer.from(data.buffer).toString('base64'));
    ctx.currentTime+=.45;
    assert.equal(mix.weapon(key,0,true),true);
    assert.equal(started.at(-1).t,ctx.currentTime);
    assert.equal(mix.weapon(key,ctx.currentTime+.03),false);
  }
  assert.equal(signatures.size,15);
  for(const key of Object.keys(voices)){
    ctx.currentTime+=.7;
    const first=started.length;
    assert.ok(mix.furniture(key,'snap',.35,-.4));
    assert.equal(started[first].t,ctx.currentTime);
    assert.ok(started.length>=first+3,'weapon, material and joint');
    assert.equal(mix.furniture(key,'snap',.35,-.4),false);
  }
  mix.reset();
  assert.ok(mix.furniture('coffee','ceramic',.8,.5));
  const sounds=new Set();
  for(const event of ['scuff','roller','fan','static','creak','spill','roll','clack','charge','copier','zap','current','ice','fire','rush','ceremony','signal','outage','water','topple','pane','arrival','thunderbrew','blackIce','roast','hinge','laminate','liquidation','dirty','brain','toxic','turbine','fuse','lockdown','shatter','overtime','release','stamp','promotion','mail','voltage','chill','cash']){
    ctx.currentTime+=.7;
    assert.ok(mix.incident(event,.7,-.3));
    assert.equal(mix.incident(event),false);
    const wave=started.at(-1).file.getChannelData(0);
    assert.ok(wave.every(v=>Number.isFinite(v)&&Math.abs(v)<=1));
    assert.ok(wave.some(v=>Math.abs(v)>.2));
    sounds.add(Buffer.from(wave.buffer).toString('base64'));
  }
  assert.equal(sounds.size,43);
  const base=started.length;
  assert.ok(mix.cascade(false));
  assert.equal(started.length,base+2);
  assert.equal(mix.cascade(false),false);
  assert.ok(mix.cascade(true));
  assert.equal(started.length,base+6);
  assert.ok(started.at(-1).t>ctx.currentTime);
  const cues=new Set();
  for(const kind of ['performanceReview','newBoss','holidayParty','theReorg','allHands','goldWatch']){
    for(let beat=0;beat<3;beat++){
      ctx.currentTime+=2;
      assert.equal(mix.highlighting,false);
      assert.ok(mix.bossCue(kind,beat));
      assert.equal(mix.highlighting,true);
      const {file,t}=started.at(-1);
      assert.equal(t,ctx.currentTime);
      const left=file.getChannelData(0),right=file.getChannelData(1);
      assert.ok(left.every(x=>Number.isFinite(x)&&Math.abs(x)<=1));
      assert.ok(right.every(x=>Number.isFinite(x)&&Math.abs(x)<=1));
      assert.ok(left.some((x,i)=>Math.abs(x-right[i])>.001));
      assert.ok(left.some(x=>Math.abs(x)>.12));
      cues.add(Buffer.from(left.buffer).toString('base64'));
    }
  }
  assert.equal(cues.size,18);
  for(const sound of ['air','wheel','ceramic','snap','timber','short','drawer','glass','tinkle']){
    assert.ok(mix.wreck(sound));
    const hit=started.at(-1);
    assert.equal(hit.t,ctx.currentTime);
    const samples=hit.file.getChannelData(0);
    assert.ok(samples.every(v=>Number.isFinite(v)&&Math.abs(v)<=1));
    assert.ok(samples.some(v=>Math.abs(v)>.12));
    assert.equal(mix.wreck(sound),false,'combine simultaneous impacts');
  }
  mix.reset();
  assert.equal(mix.highlighting,false);
  prefs.combat=false;
  assert.equal(mix.wreck('wheel'),false);
  assert.equal(mix.bossCue('goldWatch',0),false);
  prefs.combat=true;
  prefs.sound=false;
  assert.equal(mix.cascade(true),false);
  assert.equal(mix.wreck('ceramic'),false);
  assert.equal(mix.bossCue('newBoss',1),false);
  assert.equal(mix.weapon('coffee',0,true),false);
  assert.equal(mix.mechanism('chair'),false);
  prefs.sound=true;
  const gearSounds=new Set();
  for(const key of ['coffee','chair','replyAll','thermo','cooler','toner','ooo','dadJoke',
    'spreadsheet','podcast','phones','wordNo','casserole','remote','sticky']){
    ctx.currentTime++;
    const n=started.length;
    assert.equal(mix.mechanism(key),true);assert.equal(mix.mechanism(key),false);
    assert.equal(started.length,n+1);
    const wave=started.at(-1).file.getChannelData(0);
    assert.ok(wave.length<ctx.sampleRate*.31&&wave.every(v=>Number.isFinite(v)&&Math.abs(v)<1));
    gearSounds.add(Buffer.from(wave.buffer).toString("base64"));
  }
  assert.equal(gearSounds.size,15);
  document.hidden=true;ctx.currentTime++;assert.equal(mix.mechanism('chair'),false);
  console.log('Combat audio passed: timing, crowd caps, mute, classic, damage priority and reset.');
})().catch(error=>{console.error(error);process.exitCode=1;});
