// 3D music (Dec 15, beat audio step 3). The same tracks as the 2D game, on the shared beat clock
// (../../src/beat.js), using the numbers in ../../src/data/music.js: tempo, first beat, loop length, key.
// Title music on the title screen, the office music by age during a shift (calm, busy at 50, chaos at 58),
// quieter while a sheet is open, silent on the results screen. Songs loop on whole bars and change on a bar line.
// It plays through the effects' own audio context, so the sound toggle mutes it with everything else.
window.createMusic3D=function({effects,ui,run}){
  const M=window.MUSIC, root='../../';
  if(!M||!window.Beat)return {tick(){}};
  const buf={},loading={},failed={},bytes={};
  // Browsers keep sound off until the first tap, but the files can download before it,
  // so the title song is ready the moment sound is allowed.
  for(const n of ['title','calm'])bytes[n]=fetch(root+M.tracks[n].file+'?v='+(M.ver||1)).then(r=>r.ok?r.arrayBuffer():null).catch(()=>null);
  let master=null,cur=null;
  const ctx=()=>{const c=effects.ac;return c&&c.state==='running'?c:null;};
  function load(name){
    const def=M.tracks[name],c=ctx();
    if(!def||!c||buf[name]||loading[name]||failed[name])return;
    const got=bytes[name]||fetch(root+def.file+'?v='+(M.ver||1)).then(r=>r.ok?r.arrayBuffer():null);
    delete bytes[name];
    loading[name]=got
      .then(a=>{if(!a)throw new Error('missing');return a;})
      .then(a=>new Promise((res,rej)=>c.decodeAudioData(a,res,rej)))
      .then(b=>{buf[name]=b;}).catch(()=>{failed[name]=true;}).finally(()=>{delete loading[name];});
  }
  function seg(c,name,when,fade,offset){
    const s=c.createBufferSource(),g=c.createGain(),v=M.tracks[name].vol??1;
    s.buffer=buf[name];s.connect(g).connect(master);
    g.gain.setValueAtTime(.0001,when);g.gain.exponentialRampToValueAtTime(v,when+Math.max(.02,fade));
    s.start(when,offset||0);
    return {s,g};
  }
  function fadeOut(c,sg,at,fade){
    try{
      sg.g.gain.cancelScheduledValues(at);sg.g.gain.setValueAtTime(Math.max(.0001,sg.g.gain.value),at);
      sg.g.gain.exponentialRampToValueAtTime(.0001,at+fade);sg.s.stop(at+fade+.1);
    }catch(e){}
  }
  const loopEnd=name=>{const t=M.tracks[name];return t.bpm&&t.loopBars?t.beat0+t.loopBars*240/t.bpm:buf[name].duration;};
  function play(c,name,at,fade,offset){
    const t=M.tracks[name],sg=seg(c,name,at,fade,offset);
    if(t.bpm)Beat.set(at-offset+t.beat0,t.bpm,t.key);
    return {name,segs:[sg],nextAt:at+loopEnd(name)-offset,began:at};
  }
  function desired(){
    const s=ui.screen;
    if(s==='title')return 'title';
    if(!s||s==='results')return null;
    const age=run.age||40;
    return age>=M.office.chaosAt?'chaos':age>=M.office.busyAt?'busy':'calm';
  }
  function tick(){
    const c=ctx();if(!c)return;
    if(!master){master=c.createGain();master.connect(effects.bus||c.destination);}
    const want=desired();
    if(want)load(want);
    if(want==='calm')load('busy');
    const s=ui.screen,level=document.hidden?0:(s==='run'||s==='title')?1:M.pauseLevel;
    master.gain.setTargetAtTime(level,c.currentTime,.15);
    const now=c.currentTime;
    if((cur?cur.name:null)!==want){
      if(want&&!buf[want]){if(!failed[want])return;}
      // A song that only just started (the title song when you clock in right away) changes on the next beat, not the next bar.
      const brief=cur&&now-cur.began<6;
      const bar=cur&&Beat.on?Beat.next(now+.05,brief?4:1):now+.05;
      if(cur){cur.segs.forEach(sg=>fadeOut(c,sg,bar,brief?.3:M.switchFade));cur=null;}
      Beat.clear();
      if(want&&buf[want]){
        const t=M.tracks[want],onBeat=bar>now+.06&&t.bpm;
        cur=play(c,want,bar,onBeat?.15:M.switchFade,onBeat?t.beat0:0);
      }
      return;
    }
    if(cur&&now>=cur.nextAt-.4){
      const at=Math.max(now+.05,cur.nextAt),old=cur.segs[cur.segs.length-1],t=M.tracks[cur.name];
      const nx=play(c,cur.name,at,M.loopFade,t.bpm?t.beat0:0);
      fadeOut(c,old,at,M.loopFade);
      cur=nx;
    }
  }
  // Sound-on chip on the title (Dec 15, Rami: "there's no start screen music"). Browsers only allow sound after a tap,
  // so while sound is still locked the title shows a SOUND ON chip. Any tap unlocks it; the chip just says so.
  const chip=document.getElementById('sound-chip');
  function chipTick(){
    if(!chip)return;
    const c=effects.ac,locked=!c||c.state!=='running';
    chip.hidden=!(locked&&ui.screen==='title'&&!effects.muted);
  }
  if(chip)chip.onclick=()=>{effects.audioInit();tick();chipTick();};
  setInterval(()=>{tick();chipTick();},250);
  return {tick,get now(){return cur?cur.name:null;}};
};
