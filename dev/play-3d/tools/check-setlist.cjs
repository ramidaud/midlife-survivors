// Drive the game's own audio scheduler. No speakers, browser or wall-clock waits.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
global.window=global;
global.document={hidden:false,getElementById:()=>null};
for(const file of ['../../../src/data/music','../../../src/beat','../enemy-band','../music'])require(file);

const timers=new Map(),requested=[],started=[],accents=[];
let fill=false,reward,clear=false,rise=0;
const fallout={},living={clock:0,hazards:[]},personality={takeSolo(){const answer=reward;reward=null;return answer;}};
const specials={},notes=[];
const rhythm={dodgeAge:5,intensity:0,rest:false},chaos={momentum:0},parts=new Set();
global.setInterval=(fn,ms)=>timers.set(ms,fn);
global.fetch=async url=>{
  const file=url.split('?')[0].slice(6);
  requested.push(file);
  assert.ok(fs.existsSync(path.join(__dirname,'../../..',file)),file);
  return {ok:!file.includes('quarterly-apocalypse')||!offline,arrayBuffer:async()=>file};
};
const param=()=>({value:1,setValueAtTime(x){this.value=x;},exponentialRampToValueAtTime(){},
  linearRampToValueAtTime(){},setTargetAtTime(x){this.value=x;},cancelScheduledValues(){}});
const node=()=>({connect(n){return n;},gain:param(),frequency:param(),playbackRate:param(),
  start(t){if(this.buffer?.file?.endsWith('sfx-phone-chime.mp3'))notes.push(Math.round(12*Math.log2(this.playbackRate.value)+69));parts.add(this.playbackRate.value);if(this.playbackRate.value===1.7)accents.push(t);if(this.loop){this.began=t;started.push(this);}},stop(t){this.stopped=t;}});
let shelf,mutes=0;
const ac={createBiquadFilter:()=>{
  const filter=node();
  Object.defineProperty(filter,'type',{set(kind){
    if(kind==='highshelf')shelf=filter;
    if(kind==='bandpass')mutes++;
    this.kind=kind;
  },get(){return this.kind;}});
  return filter;
},currentTime:0,state:'running',createGain:node,createOscillator:node,
  createBufferSource:node,decodeAudioData:(file,done)=>done({file,duration:32})};
const prefs={music:'band',arrangement:'original'};
let offline=false,status;
const ui={screen:'run',setlistStatus(...args){status=args;}};
const run={age:59.86,seconds:0},bosses={active:null,lastDefeat:-Infinity};
const start=soundcheck=>createMusic3D({effects:{ac,chaos,rhythm,specials,personality,living,fallout,bus:node(),combos:{get rise(){return rise;},takeClear(){const pending=clear;clear=false;return pending;},takeFill(){const pending=fill;fill=false;return pending;}}},params:new URLSearchParams(),run,bosses,prefs,ui,soundcheck});
async function advance(seconds){
  const end=ac.currentTime+seconds;
  for(;ac.currentTime<end;ac.currentTime+=.025){
    timers.get(250)();
    await new Promise(setImmediate);
    timers.get(25)();
  }
}
(async()=>{
  const music=start(false);
  await advance(.5);
  assert.equal(music.arrangement,'original');
  const songs=MUSIC.band.setlist;
  assert.ok(!requested.some(f=>Object.values(songs).some(s=>s.file===f)));
  const clock=Beat.info();
  prefs.arrangement='fun';
  await advance(.5);
  assert.equal(started.length,0);
  prefs.arrangement='coffee';
  await advance(1.3);
  assert.equal(music.arrangement,'coffee');
  assert.equal(started.length,1,'a change of mind cancels the pending song');
  assert.equal(started[0].buffer.file,songs.coffee.file);
  prefs.arrangement='rock';
  await advance(2);
  assert.equal(music.arrangement,'rock');
  assert.equal(started[0].stopped,started[1].began+.1);
  prefs.arrangement='fun';
  await advance(2);
  assert.equal(music.arrangement,'fun');
  assert.deepEqual(Beat.info(),clock);
  for(const s of started){
    assert.equal(s.loopEnd,32);
    assert.ok(Math.abs(Beat.next(s.began,1)-s.began)<.0001,'bar-aligned start');
  }
  prefs.arrangement='original';
  await advance(2);
  assert.ok(started.every(s=>s.stopped));
  assert.equal(music.arrangement,'original');
  offline=true;
  prefs.arrangement='rock';
  const check=start(true);
  await advance(2.5);
  assert.equal(check.arrangement,'original','a missing audio file keeps the original backing');
  assert.deepEqual(status,['original','rock',true]);
  prefs.arrangement='coffee';
  await advance(2);
  assert.equal(check.arrangement,'coffee');
  prefs.music='songs';
  await advance(.5);
  assert.equal(check.now,'chaos');
  assert.ok(started.at(-1).stopped,'no looping source left playing after leaving Band');
  offline=false;
  prefs.music='band';
  prefs.arrangement='auto';
  const auto=start(false);
  await advance(2.5);
  const origin=Beat.info();
  assert.equal(auto.arrangement,'fun');
  async function expect(id){
    await advance(2.1);
    assert.equal(auto.arrangement,id);
    assert.deepEqual(Beat.info(),origin);
    assert.equal(started.at(-1).buffer.file,songs[id].file);
  }
  const plays=started.length;
  prefs.noir=true;
  await advance(2.1);
  assert.ok(mutes>0,'Noir brass call');
  assert.equal(shelf.type,'highshelf');
  assert.equal(shelf.frequency.value,1750);
  assert.equal(shelf.gain.value,-8);
  assert.ok(parts.has(.65)&&parts.has(.76),'late brushed snare and hats');
  prefs.noir=false;
  await advance(.1);
  assert.equal(shelf.gain.value,0);
  assert.equal(started.length,plays,'Noir never restarts a backing loop');
  assert.deepEqual(Beat.info(),origin);
  run.seconds=11;
  run.age=42;
  await expect('fun');
  run.swarmActive=true;
  await expect('rock');
  run.swarmActive=false;
  run.age=59;
  await expect('afterHours');
  bosses.active='allHands';
  await expect('rock');
  bosses.active=null;
  bosses.lastDefeat=run.seconds;
  await expect('coffee');
  ui.screen='pause';
  await advance(18);
  assert.equal(auto.arrangement,'coffee');
  ui.screen='run';
  run.seconds+=16;
  await expect('afterHours');
  prefs.arrangement='fun';
  bosses.active='goldWatch';
  await expect('fun');
  prefs.arrangement='auto';
  await expect('rock');
  bosses.active=null;
  MUSIC.band.setlist={rock:songs.rock,afterHours:songs.afterHours};
  prefs.music='band';
  prefs.arrangement='afterHours';
  requested.length=0;
  const demo=start(true);
  await advance(2.5);
  assert.equal(demo.arrangement,'afterHours');
  assert.equal(started.at(-1).buffer.file,songs.afterHours.file);
  assert.ok(!requested.includes(songs.fun.file)&&!requested.includes(songs.coffee.file));
  const groove=Beat.info();
  for(const id of ['rock','afterHours']){
    prefs.arrangement=id;
    await advance(2);
    assert.equal(demo.arrangement,id);
    assert.equal(started.at(-1).loopEnd,32);
    assert.deepEqual(Beat.info(),groove);
  }
  const cues=new Set();
  for(let index=0;index<4;index++){
    fallout.curtain={index};fallout.finale=true;notes.length=0;
    await advance(1.4);
    assert.ok(notes.length>0,'missing department exit');
    cues.add(notes.join(','));const played=notes.length;
    await advance(.6);assert.equal(notes.length,played,'exit plays once');
    assert.deepEqual(Beat.info(),groove);
  }
  assert.equal(cues.size,4);
  fallout.curtain=null;fallout.finale=false;
  rise=3;parts.clear();await advance(2);
  assert.ok(parts.has(1.125),'combo builds even without a dodge');
  rise=0;clear=true;notes.length=0;
  await advance(1.5);
  assert.deepEqual(notes,[4,6,7,9].map(d=>Beat.note(d)),'one four-note clear on the current key');
  assert.deepEqual(Beat.info(),groove);
  accents.length=0;fill=true;
  await advance(1.4);
  assert.equal(accents.length,5,'one streak gets one drum fill');
  for(let i=1;i<accents.length;i++)assert.ok(Math.abs(accents[i]-accents[i-1]-60/MUSIC.band.bpm/4)<.0001);
  assert.deepEqual(Beat.info(),groove);
  for(const [stage,rate] of [[1,1.24],[2,1.23],[3,1.14]]){
    parts.clear();chaos.momentum=stage;await advance(2);
    assert.ok(parts.has(rate),'missing Office Band part '+stage);
    assert.deepEqual(Beat.info(),groove);
  }
  rhythm.intensity=3;parts.clear();notes.length=0;await advance(2.5);
  assert.ok(parts.has(1.125)&&notes.includes(79),'peak replaces the momentum ostinato');
  assert.ok(!parts.has(1.14));
  rhythm.rest=true;notes.length=0;parts.clear();await advance(2.5);
  assert.ok(!parts.has(1.125)&&!notes.includes(79),'room for the payoff');
  rhythm.rest=false;rhythm.intensity=0;notes.length=0;
  demo.accent('dodge');assert.ok(notes.includes(81));
  assert.deepEqual(Beat.info(),groove);
  ui.screen='pause';parts.clear();await advance(1);
  assert.ok(!parts.has(1.14)&&!parts.has(1.23)&&!parts.has(1.24));
  ui.screen='run';chaos.momentum=0;
  MUSIC.band.setlist=songs;
  requested.length=0;prefs.quality='phone';prefs.arrangement='auto';
  run.seconds=2;run.age=40;bosses.lastDefeat=-Infinity;
  const phone=start(true);await advance(2.5);
  assert.equal(phone.arrangement,'fun');
  assert.ok(!requested.includes(songs.afterHours.file)&&!requested.includes(songs.coffee.file));
  bosses.active='allHands';await advance(2.5);assert.equal(phone.arrangement,'rock');
  bosses.active=null;bosses.lastDefeat=run.seconds;await advance(2.5);assert.equal(phone.arrangement,'coffee');
  for(const [key,expected] of Object.entries({
    coffee:[57,64,69],chair:[57,60,57],replyAll:[76,79,81],
    thermo:[88,83,81],cooler:[64,60,67],toner:[69,63,60]
  })){
    notes.length=0;specials.current={key};await advance(1);
    assert.deepEqual(notes,expected,key+' plays once per special');
  }
  const finishes=require('node:vm').runInNewContext(fs.readFileSync(require.resolve('../specials'),'utf8')+'\nOFFICE_FINISH');
  const phrases=new Set();
  for(const [key,[,,,,first,last]] of Object.entries(finishes)){
    specials.current={key};await advance(.52);
    notes.length=0;specials.current.finish={first,last};await advance(.6);
    assert.deepEqual(notes,[first,last],key+' ends on its own two notes');
    phrases.add(notes.join('/'));
  }
  assert.equal(phrases.size,15);
  const before=mutes;
  living.hazards.push({at:.21});reward='dodge';await advance(.6);
  assert.equal(reward,'dodge');assert.equal(mutes,before);
  living.hazards.length=0;await advance(1.4);
  assert.equal(mutes-before,6,'one brass lick per dodge');
  reward='chain';await advance(1.4);assert.equal(reward,null);
  assert.equal(mutes-before,6,'bass does not trigger the brass');
  reward='dodge';await advance(.3);living.hazards.push({at:.1});
  const stopped=mutes;await advance(1.4);
  assert.equal(mutes,stopped,'warnings interrupt the solo');
  living.hazards.length=0;
  const patterns=new Set();
  for(let index=0;index<4;index++){
    notes.length=0;
    living.clock=2;
    const call={at:2};
    living.fight={index,call,b:{hp:100},max:100};
    await advance(.26);assert.equal(phone.duel,'call');
    await advance(.42);assert.equal(phone.duel,null);
    if(index===0||index===2)assert.equal(notes.length,3);
    patterns.add(notes.join('/'));
    living.clock=call.answer=3.25;
    const previous=mutes;await advance(.34);assert.equal(phone.duel,'reply');
    await advance(1.1);assert.ok(mutes>=previous+5);
    const once=mutes;await advance(.55);assert.equal(mutes,once);
  }
  assert.equal(patterns.size,3); // two different chime calls and two non-chime instruments
  living.fight=null;
  ui.screen='results';
  for(const [i,style] of ['clear','record','double','perfect'].entries()){
    notes.length=0;parts.clear();
    assert.equal(phone.victory(i,style),style);
    assert.equal(notes.length>0,style==='record'||style==='perfect');
    assert.equal(parts.has(1.14),style==='double');
    phone.cutCoda();
  }
  assert.equal(phone.victory(0,null),undefined);
  ui.screen='run';
  document.hidden=true;
  assert.equal(phone.victory(0,'perfect'),undefined);
  notes.length=0;specials.current={key:'coffee',finish:{first:69,last:76}};await advance(1);
  assert.deepEqual(notes,[],'no reveal in background');
  console.log('Six Office Band responses and silent background passed.');
  console.log('Three tracks, After Hours comparison, bar changes, queue replacement, original, fallback and Songs passed.');
})().catch(e=>{console.error(e);process.exitCode=1;});
