// 3D music (Dec 15, beat audio step 3). The same tracks as the 2D game, on the shared beat clock
// (../../src/beat.js), using the numbers in ../../src/data/music.js: tempo, first beat, loop length, key.
// Title music on the title screen, Office Band or age-based songs during a shift,
// quieter while a sheet is open, silent on the results screen. Songs loop on whole bars and change on a bar line.
// It plays through the effects' own audio context, so the sound toggle mutes it with everything else.
window.createMusic3D=function({effects,ui,run,prefs,params,bills=[],bosses,soundcheck}){
  const M=window.MUSIC, root='../../';
  if(!M||!window.Beat)return {tick(){}};
  const buf={},loading={},failed={},bytes={};
  const read=globalThis.officeFetch||fetch;
  const mobile=()=>globalThis.navigator?.maxTouchPoints>0||prefs.quality==='phone';
  // Browsers keep sound off until the first tap, but the files can download before it,
  // so the title song is ready the moment sound is allowed.
  // ?mix=classic plays the band the way it did before Dec 22: no rests, call-and-answer breaks, clear answers or curtain bows,
  // so the combat layer is only the enemy parts and fusion drive. For comparing by ear against the newer mix.
  const classic=params?.get('mix')==='classic';
  const useBand=()=>M.band&&!failed.band&&(params?.get('band')==='1'||prefs?.music==='band');
  if(!mobile()||params?.get('title')!=='0')for(const n of (useBand()?['title']:['title','calm']))bytes[n]=read(root+M.tracks[n].file+'?v='+(M.ver||1)).then(r=>r.ok?r.arrayBuffer():null).catch(()=>null);
  let master=null,cur=null,duckUntil=0,lastSting={};
  const ctx=()=>{const c=effects.ac;return c&&c.state==='running'?c:null;};
  // A three-minute song is about 63 MB once decoded. Phones decode the long ones at 32 kHz
  // (about 42 MB) to leave Safari more room. Short band loops and effects stay full rate.
  let small=null;
  function decoder(c,def){
    const Offline=globalThis.OfflineAudioContext;
    if(!mobile()||!Offline||!(def.loopBars>32))return c;
    try{return small||(small=new Offline(2,1,32000));}catch(e){return c;}
  }
  // Office Band (step 6): its five samples count as one "track" that is ready once all of them are decoded.
  function loadBand(){
    const c=ctx(),B=M.band;
    if(!c||!B||buf.band||loading.band||failed.band)return;
    loading.band=Promise.all(Object.entries(B.files).map(([k,f])=>read(root+f).then(r=>r.ok?r.arrayBuffer():Promise.reject(f))
      .then(a=>new Promise((res,rej)=>c.decodeAudioData(a,res,rej))).then(b=>[k,b])))
      .then(list=>{buf.band=Object.fromEntries(list);}).catch(()=>{failed.band=true;}).finally(()=>{delete loading.band;});
  }
  // Follow simulation time so a pause or a choice card cannot use up a break.
  const songs=M.band.setlist;
  const automatic=()=>prefs.arrangement==='auto';
  function choice(){
    if(!automatic())return Object.hasOwn(songs,prefs.arrangement)?prefs.arrangement:'original';
    if(bosses?.active||effects.living?.active||run.swarmActive||effects.chaos?.intense||effects.director?.surge)return 'rock';
    if(effects.director?.calm||effects.director?.warning||run.seconds-bosses?.lastDefeat<M.band.auto.breakSeconds)return 'coffee';
    if(run.seconds<M.band.auto.openingSeconds||run.age<M.office.busyAt)return 'fun';
    return 'afterHours';
  }
  if(soundcheck&&!mobile())for(const [id,song] of Object.entries(songs)){
    bytes[id]=read(root+song.file+'?v='+(M.ver||1)).then(r=>r.ok?r.arrayBuffer():null).catch(()=>null);
  }
  function load(name){
    if(name==='band')return loadBand();
    const def=name.startsWith('s_')?M.stings[name.slice(2)]:songs[name]||M.tracks[name],c=ctx();
    if(!def||!c||buf[name]||loading[name]||failed[name])return;
    const got=bytes[name]||read(root+def.file+'?v='+(M.ver||1)).then(r=>r.ok?r.arrayBuffer():null);
    delete bytes[name];
    loading[name]=got
      .then(a=>{if(!a)throw new Error('missing');return a;})
      .then(a=>new Promise((res,rej)=>decoder(c,def).decodeAudioData(a,res,rej)))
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
    if(name==='band'){   // no file: a gain the band player below plays into, from step 0 on this bar line
      const g=c.createGain(),groove=c.createGain();
      // The score passes through a high shelf. The enemy players, PA and
      // warning cues keep their full range and the beat clock never restarts.
      const tone=c.createBiquadFilter?.();
      if(tone){
        tone.type='highshelf';tone.frequency.value=1750;
        tone.gain.value=prefs.noir?-8:0;
        groove.connect(tone).connect(g);
      }else groove.connect(g);
      g.connect(master);
      g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(M.band.vol??.5,at+Math.max(.02,fade));
      Beat.set(at,M.band.bpm,M.band.key);
      const desk=c.createGain();
      desk.connect(groove);
      // Place earned notes on the same muted foreground as the dodge pick.
      // The busy room ducks for weapon impacts, which hid the bass on phones.
      const reward=c.createGain();
      reward.gain.value=.68;reward.connect(effects.bus||g);
      const band={name,nextAt:Infinity,began:at,step:0,liveStep:0,t0:at,groove,desk,reward,lead:g,tone,ink:!!prefs.noir,
        active:'original',mix:{},enemies:createEnemyBand(c,g,M.band,buf.band,hit)};
      band.segs=[{g,s:{stop(t){band.player?.stop(t);}}}];
      return band;
    }
    const t=M.tracks[name],sg=seg(c,name,at,fade,offset);
    if(t.bpm)Beat.set(at-offset+t.beat0,t.bpm,t.key);
    return {name,segs:[sg],nextAt:at+loopEnd(name)-offset,began:at};
  }
  function desired(){
    const s=ui.screen;
    if(s==='title')return 'title';
    if(!s||s==='results'||s==='feedback')return null;
    if(useBand())return 'band';   // Settings > Music > BAND
    const age=run.age||40;
    return age>=M.office.chaosAt?'chaos':age>=M.office.busyAt?'busy':'calm';
  }
  function tick(){
    const c=ctx();if(!c)return;
    if(mobile()&&document.hidden){
      master?.gain.setTargetAtTime(0,c.currentTime,.04);
      for(const id of Object.keys(songs))if(id!==cur?.active&&id!==cur?.change?.id)delete buf[id];
      return;
    }
    if(!master){master=c.createGain();master.connect(effects.combat?.room||effects.bus||c.destination);}
    const want=desired();
    load('s_levelUp');
    if(want)load(want);
    if(mobile()){
      // A decoded title track alone occupies several minutes of
      // stereo samples. A fading source retains its buffer until it ends.
      for(const id of Object.keys(M.tracks))if(id!==want&&id!==cur?.name)delete buf[id];
      const next=want==='band'?choice():null;
      for(const id of Object.keys(songs)){
        if(id===next||id===cur?.active||id===cur?.change?.id)continue;
        if(id!=='rock'||!next)delete buf[id];
      }
      if(next&&next!=='original')load(next);
      if(next&&automatic()&&buf[next])load('rock');
    }else if(useBand()){
      if(choice()!=='original')load(choice());
      if(soundcheck||(automatic()&&want==='band'))Object.keys(songs).forEach(load);
    }
    if(want==='title'&&useBand())loadBand();
    if(!mobile()&&want==='calm')load('busy');
    const s=ui.screen,v=effects.voice;
    let level=document.hidden?0:(s==='run'||s==='title')?1:M.pauseLevel;
    if(c.currentTime<duckUntil)level=Math.min(level,M.stingDuck);
    if(effects.encore?.ducking)level=Math.min(level,.55);
    if(effects.combat?.highlighting)level=Math.min(level,.34);
    const vd=Math.min(level,M.voiceDuck??.4);
    if(v&&c.currentTime>=v.from&&c.currentTime<v.until)level=vd;   // a Dad Joke is being told: dip under it
    master.gain.setTargetAtTime(level,c.currentTime,.15);
    if(v&&v.from>c.currentTime)master.gain.setTargetAtTime(vd,v.from,.08);   // one starts on the next beat: dip right then
    const now=c.currentTime;
    if((cur?cur.name:null)!==want){
      if(!cur&&want==='band'&&choice()!=='original'&&loading[choice()])return;
      if(want&&!buf[want]){if(!failed[want])return;}
      // A song that only just started (the title song when you clock in right away) changes on the next beat, not the next bar.
      const brief=cur&&now-cur.began<6;
      const bar=cur&&Beat.on?Beat.next(now+.05,brief?4:1):now+.05;
      if(cur){cur.segs.forEach(sg=>fadeOut(c,sg,bar,brief?.3:M.switchFade));cur=null;}
      Beat.clear();
      if(want&&buf[want]){
        const t=M.tracks[want]||{},onBeat=bar>now+.06&&t.bpm;
        cur=play(c,want,bar,onBeat?.15:M.switchFade,onBeat?t.beat0:0);
      }
      return;
    }
    if(cur&&now>=cur.nextAt-.4){
      const at=Math.max(now+.05,cur.nextAt),old=cur.segs[cur.segs.length-1],t=M.tracks[cur.name]||{};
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
  // The Office Band's player: every 25 ms, book the next notes on the beat clock.
  // A layer joins at each age in MUSIC.band.ages, so the song fills up as the office does.
  const rate=(from,to)=>2**((to-from)/12);
  function hit(c,out,b,when,rateV,vol,len){
    if(!b)return;
    const s=c.createBufferSource(),g=c.createGain();
    s.buffer=b;s.playbackRate.value=rateV;g.gain.value=vol;s.connect(g).connect(out);
    g.gain.setValueAtTime(vol,when+len*.7);g.gain.linearRampToValueAtTime(.0001,when+len);
    s.start(when);s.stop(when+len+.02);
  }
  function bass(c,out,hz,when,len,level=.5){
    const o=c.createOscillator(),g=c.createGain();
    o.type='triangle';o.frequency.value=hz;o.connect(g).connect(out);
    g.gain.setValueAtTime(.0001,when);g.gain.exponentialRampToValueAtTime(level,when+.01);g.gain.exponentialRampToValueAtTime(.0001,when+len);
    o.start(when);o.stop(when+len+.02);
  }
  // Finger pluck, resonant body and a short higher partial. A slight
  // pitch drop at the attack keeps the low string separate from the kick.
  function upright(c,out,hz,at,len){
    for(const [multiple,gain,life] of [[1,.3,1],[2,.14,.57],[3,.064,.22]]){
      const o=c.createOscillator(),g=c.createGain();
      o.type='sine';o.frequency.setValueAtTime(hz*multiple*1.033,at);
      o.frequency.exponentialRampToValueAtTime(hz*multiple,at+.04);
      g.gain.setValueAtTime(.0001,at);g.gain.linearRampToValueAtTime(gain,at+.009);
      g.gain.exponentialRampToValueAtTime(.0001,at+len*life);
      o.connect(g).connect(out);o.start(at);o.stop(at+len*life+.01);
    }
  }
  // Cup mute, scooped attack, late lip vibrato. Two bars of air between calls.
  function brass(c,out,note,at,len){
    const o=c.createOscillator(),g=c.createGain(),filter=c.createBiquadFilter();
    const hz=440*2**((note-69)/12);
    filter.type='bandpass';filter.frequency.value=1180;
    if(filter.Q)filter.Q.value=1.9;
    o.type='sawtooth';o.frequency.setValueAtTime(hz*.94,at);
    o.frequency.exponentialRampToValueAtTime(hz,at+.052);
    for(let t=.14;t<len;t+=.04)o.frequency.linearRampToValueAtTime(hz*(1+.007*Math.sin(34*t)),at+t);
    g.gain.setValueAtTime(.0001,at);g.gain.linearRampToValueAtTime(.32,at+.055);
    g.gain.linearRampToValueAtTime(.215,at+len*.65);
    g.gain.exponentialRampToValueAtTime(.0001,at+len);
    o.connect(filter).connect(g).connect(out);o.start(at);o.stop(at+len+.01);
  }
  // The wind-up and the counter share a contour. Four department
  // instruments, answered by the horn in the same minor pentatonic key.
  const calls=[[57,64,0,69],[72,0,67,64],[81,76,72,0],[52,57,0,48]];
  const replies=[[69,76,81,0,88,81,76],[64,67,72,0,76,79,72],
    [72,76,81,0,79,0,88],[60,0,69,72,76,0,69]];
  const breaks={dodge:[76,79,81,0,88,84,81],chain:[110,0,164.81,196,220,0,110]};
  const brassLine={2:[64,2],5:[67,3],11:[70,3],16:[69,6],26:[64,3]};
  // One brief answer, below boss warnings and the existing fusion phrase.
  const mechanisms={coffee:[57,64,69],chair:[57,60,57],replyAll:[76,79,81],
    thermo:[88,83,81],cooler:[64,60,67],toner:[69,63,60]};
  const duet={liquidation:[64,69,76],dirty:[69,63,57],brain:[81,76,72],toxic:[57,60,63]};
  // Four two-beat answers, played with the current band's own samples.
  const riffs=[
    [[0,69],[1,81],[3,76],[6,81]],
    [[0,72],[2,76],[4,79],[6,76]],
    [[0,81],[2,76],[3,72],[5,69],[7,64]],
    [[0,57],[3,64],[4,69],[6,72]]
  ];
  function phaseBand(c,out,head,n,when,kit,B){
    const id=head.index,s=n%8;
    for(const [step,pitch] of riffs[id])if(step===s){
      hit(c,out,kit.chime,when,rate(B.roots.chime,pitch),id===1?.49:.38,id===1?.38:.19);
      if(id===0)hit(c,out,kit.buzz,when,step?1.61:1.22,.31,.1);
      if(id===2)hit(c,out,kit.hats,when,1.21+step*.08,.43,.09);
      if(id===3)hit(c,out,kit.kick,when,step?1.3:1.04,.59,.24);
    }
  }
  function bandNote(c,out,n,when){
    const B=M.band,S=buf.band,s=n%16,bar=Math.floor(n/16),age=run.age||40,st=60/B.bpm/4;
    if(s===0||s===8||(s===10&&bar%2))hit(c,out,S.kick,when,1.6,.9,.22);
    if(s%2===0)bass(c,out,B.bass[(s+(bar%2)*8)%16]/2,when,st*1.8);
    if(age>=B.ages.snare&&(s===4||s===12))hit(c,out,S.snare,when,1.3,.7,.12);
    if(age>=B.ages.hats&&s%2===0)hit(c,out,S.hats,when,rate(B.roots.hats,93),s%4?.16:.24,.05);
    if(age>=B.ages.buzz&&(s===7||s===15))hit(c,out,S.buzz,when,1.2,.25,.07);
  }
  // Keep the cast, Beat and weapon music running across a change. Only commit a
  // request in the last 125 ms before the downbeat, so quick taps replace the queue.
  function setlist(c,band,now){
    if(band.change&&now>=band.change.at){
      band.active=band.change.id;
      band.change=null;
    }
    const id=choice(),at=Beat.next(now+.005,1);
    if(!band.change&&id!==band.active&&at<=now+.125&&(id==='original'||buf[id])){
      // Blend over one beat, with a quicker attack for a boss or swarm.
      const fade=automatic()&&band.player ? (id==='rock'?.125:60/M.band.bpm) : .09;
      if(band.player){
        const gain=band.volume.gain;
        gain.setValueAtTime(gain.value,at);
        gain.linearRampToValueAtTime(0,at+fade);
        band.player.stop(at+(fade+.01));
        band.player=null;
      }
      band.desk.gain.setTargetAtTime(id==='original'?1:0,at,.013);
      if(id!=='original'){
        const source=c.createBufferSource(),volume=c.createGain();
        source.buffer=buf[id];
        source.loop=true;
        source.loopEnd=M.band.setBars*240/M.band.bpm;
        volume.gain.setValueAtTime(0,at);
        volume.gain.linearRampToValueAtTime(songs[id].vol,at+(automatic()&&band.active!=='original'?fade:.012));
        source.connect(volume).connect(band.groove);
        source.start(at);
        band.player=source;
        band.volume=volume;
      }
      band.change={id,at};
    }
    ui.setlistStatus?.(band.active,id,!!failed[id]);
  }
  // Give the rhythm section a long buffer for slow frames. Check the cast closer to
  // each beat so an enemy can join or sign off without waiting for that buffer.
  setInterval(()=>{
    const c=ctx();
    if(!c||!cur||cur.name!=='band'||!buf.band)return;
    const B=M.band,st=60/B.bpm/4,now=c.currentTime;
    if(cur.ink!==!!prefs.noir){
      cur.ink=!!prefs.noir;
      cur.tone?.gain.setTargetAtTime(cur.ink?-8:0,now,.095);
    }
    setlist(c,cur,now);
    const first=Math.ceil((now-.01-cur.t0)/st); // skip missed beats after a background tab wakes
    cur.step=Math.max(first,cur.step);
    cur.liveStep=Math.max(first,cur.liveStep);
    while(cur.t0+cur.step*st<now+.4){
      if(cur.active==='original'||choice()==='original'||cur.step%16===0)bandNote(c,cur.desk,cur.step,cur.t0+cur.step*st);
      cur.step++;
    }
    while(cur.t0+cur.liveStep*st<now+.095){
      const n=cur.liveStep++,when=cur.t0+n*st,retired=run.age>=run.endAge;
      const live=ui.screen==='run'&&!document.hidden;
      cur.mix.warning=live&&effects.encore?.warning;
      const warning=live&&automatic()&&effects.director?.warning;
      if(warning){
        // Leave the bass exposed for the entrance without restarting the score.
        if(n%4===0)bass(c,master,B.bass[n%16]/2,when,st*2.6);
        if(n%8===6)hit(c,master,buf.band.kick,when,.92,.32,.26);
      }else if(live&&effects.director?.second&&n%8===6){
        hit(c,cur.groove,buf.band.snare,when,1.21,.24,.13);
      }
      const pulse=classic?null:effects.rhythm;
      const rest=live&&!retired&&pulse?.rest&&!effects.finale?.escape?.route;
      cur.mix.rest=!!rest;
      let solo=live&&cur.enemies(n,when,bills,retired,cur.mix);
      const quiet=live&&(cur.mix.quiet||rest);
      // One answer on the next eighth. Recheck the mix before each note
      // so a warning, voice or missed beat can cut the solo short.
      const free=live&&!retired&&!warning&&!cur.mix.warning&&!solo&&!(effects.voice?.until>now);
      const safe=!classic&&free&&!quiet&&!effects.muted&&!effects.fallout?.finale&&!effects.living?.hazards?.some(h=>!h.fired&&h.at-effects.living.clock<.38);
      const head=effects.living?.fight,call=head?.call;
      const elapsed=effects.living?.clock;
      // One short break on the existing band clock. The band keeps its
      // place underneath and never queues a catch-up fill after a pause.
      if(live&&head?.second&&cur.changeHead!==head){
        cur.changeHead=head;cur.changeAt=elapsed-head.changed<.4?n:-100;
      }
      const beat=n-cur.changeAt;
      const change=!classic&&live&&head===cur.changeHead&&head?.second&&!head.last&&beat<7&&!retired&&!warning&&!cur.mix.warning;
      if(change&&!(effects.voice?.until>now)&&!effects.living.danger){
        const part=buf.band,id=head.index;
        if(beat===0)hit(c,cur.reward,part.kick,when,1,.49,.22);
        if(beat%2===0){
          const note=[0,2,3,5][id]+(id===3?6-beat:beat);
          const hz=440*2**((Beat.note(note)-69)/12);
          if(id===0)hit(c,cur.reward,part.buzz,when,.81+.15*beat,.38,.14);
          if(id===1&&c.createBiquadFilter)brass(c,cur.reward,Beat.note(note),when,st*1.65);
          if(id===2)hit(c,cur.reward,part.snare,when,1.6-.12*beat,.41,.135);
          if(id===3)upright(c,cur.reward,hz/2,when,st*2.25);
        }
      }
      if(change||!safe||n!==cur.nextNote||cur.duel&&cur.duel!==call)cur.breakKey=null;
      // A hazard's last 380 ms are reserved for warnings. Never replay
      // a missed call after a pause, an interrupted tab or a late frame.
      if(safe&&!change&&call&&call!==cur.lastCall&&elapsed-call.at<.48){
        cur.lastCall=call;cur.duel=call;cur.breakKey='call';cur.breakAt=n;
      }
      if(safe&&!change&&!cur.breakKey&&n%2===0){
        const win=call&&call!==cur.lastWin&&elapsed-call.answer<1.35;
        const answer=effects.personality?.takeSolo?.();
        if(win&&(answer==='dodge'||!call.dodged)){
          cur.lastWin=call;cur.duel=call;cur.breakKey='reply';
        }else{cur.duel=null;cur.breakKey=answer;}
        cur.breakAt=n;
      }
      if(cur.breakKey){
        const i=n-cur.breakAt;
        const notes=cur.breakKey==='call'?calls[head.index]:cur.breakKey==='reply'?replies[head.index]:breaks[cur.breakKey];
        const pitch=notes[i];
        solo=true;
        if(pitch){
          const length=st*(i===6?2.45:notes[i+1]?1.17:1.83);
          if(cur.breakKey==='call'){
            if(head.index===3)upright(c,cur.reward,440*2**((pitch-69)/12),when,length);
            else if(head.index===1&&c.createBiquadFilter)brass(c,cur.reward,pitch,when,length);
            else{
              hit(c,cur.reward,buf.band.chime,when,rate(B.roots.chime,pitch),.52,length);
              hit(c,cur.reward,head.index===0?buf.band.buzz:buf.band.hats,when,head.index===0?1.35:1.08,.26,.083);
            }
          }else if(cur.breakKey==='chain')upright(c,cur.reward,pitch,when,length);
          else if(c.createBiquadFilter)brass(c,cur.reward,pitch,when,length);
          else hit(c,cur.lead,buf.band.chime,when,rate(B.roots.chime,pitch),.62,length);
        }
        cur.nextNote=n+1;
        if(i===notes.length-1)cur.breakKey=null;
      }
      const space=free&&!solo&&!change;
      // A crowd clear gets one short answer, starting on the next eighth.
      // Keep all four notes on the live clock and let warnings cut it off.
      const answerable=safe&&space&&!cur.breakKey&&!rest;
      if(answerable&&effects.combos?.takeClear?.()){
        cur.clearAt=n+n%2;cur.fillAt=-10;
      }
      const clearStep=n-cur.clearAt;
      const resolving=answerable&&clearStep>=0&&clearStep<=5;
      if(resolving){
        if(clearStep===0)hit(c,cur.reward,buf.band.kick,when,.89,.62,.28);
        if(clearStep===0||clearStep===1||clearStep===2||clearStep===4){
          const note=Beat.note(clearStep===0?4:clearStep===1?6:clearStep===2?7:9);
          hit(c,cur.reward,buf.band.chime,when,rate(B.roots.chime,note),clearStep===4?.61:.51,clearStep===4?.64:.22);
        }
      }else if(clearStep>=0)cur.clearAt=undefined;
      const build=answerable&&!resolving&&!(pulse?.dodgeAge<=.48)?
        Math.max(pulse?.intensity||0,effects.combos?.rise||0):0;
      // Trade the fusion ostinato for a rising answer from the rhythm
      // section. At most one extra sample per sixteenth, even at peak.
      if(build){
        const kit=buf.band,s=n%16;
        if(s===3||s===10)hit(c,cur.groove,kit.buzz,s===3?when+.009:when,.75+build*.125,.34,.18);
        else if(build>=2&&(s===6||s===12||s===14))
          hit(c,cur.groove,kit.snare,when,.78+(s-6)*.057,.26+build*.06,.14);
        else if(build===3&&(s===0||s===7||s===11||s===15)){
          const note=s===0?69:s===7?76:s===11?79:81;
          hit(c,cur.lead,kit.chime,when,rate(B.roots.chime,note),.47,.26);
        }
      }else if(rest&&space&&n%8===0){
        bass(c,cur.lead,B.bass[n%16]/2,when,st*5,.22);
      }
      // A low walking answer and a late brushed snare on the same clock
      // as every Office Band arrangement. Leave room for urgent cues.
      if(cur.ink&&build<2&&live&&!retired&&!warning&&!cur.mix.warning&&!solo&&!quiet&&
          !(effects.voice?.until>now)&&!effects.combat?.highlighting){
        const s=n%16,kit=buf.band;
        if(s===0||s===7||s===10||s===14){
          const root=B.bass[n%16]/2;
          upright(c,cur.groove,root*(s===7?1.5:s===14?.944:1),when,st*(s===0?4:2.35));
        }
        const call=brassLine[n%64];
        if(call&&c.createBiquadFilter)brass(c,cur.lead,call[0],when+.013,call[1]*st);
        if(s===4||s===12)hit(c,cur.groove,kit.snare,when+.014,.65,.19,.22);
        if(s===3||s===11||s===15)hit(c,cur.groove,kit.hats,when+.018,.76,.095,.105);
      }
      // Quantize each answer, rechecking priority on every note.
      const answer=live&&effects.chaos?.takeRiff?.();
      if(answer){cur.phrase=duet[answer];cur.answerAt=n+4;}
      const special=effects.specials?.current;
      if(special&&special!==cur.lastSpecial){
        cur.lastSpecial=special;cur.motif=mechanisms[special.key];cur.mountAt=n+1;
      }
      const offset=n-cur.answerAt;
      const strike=n-cur.mountAt;
      // Hand the accent to the band on its next sixteenth. Skip occupied
      // notes and discard the phrase when this particular move ends.
      const tail=special?.finish;
      if(tail&&tail!==cur.lastTail){cur.lastTail=tail;cur.tailAt=n;}
      const endBeat=n-cur.tailAt;
      if(tail&&(endBeat===0||endBeat===2)&&space&&!quiet&&!(offset>=0&&offset<3)&&
          !effects.living?.hazards?.some(h=>!h.fired&&h.at-effects.living.clock<.38)){
        const note=endBeat===0?tail.first:tail.last;
        hit(c,cur.lead,buf.band.chime,when,rate(B.roots.chime,note),endBeat?.49:.36,.2);
      }
      if(cur.motif&&special&&strike>=0&&strike<3&&!(offset>=0&&offset<3)&&
          live&&!retired&&!warning&&!cur.mix.warning&&!quiet&&!solo&&!(effects.voice?.until>now)){
        const kit=buf.band;
        if(strike===0)hit(c,cur.groove,kit.snare,when,.72,.12,.09);
        hit(c,cur.lead,kit.chime,when,rate(B.roots.chime,cur.motif[strike]),strike===2?.43:.29,.18);
      }
      if(cur.phrase&&offset>=0&&offset<3&&live&&!warning&&!retired&&!solo&&!quiet&&
          !cur.mix.warning&&!(effects.voice?.until>now)){
        hit(c,cur.lead,buf.band.chime,when,rate(B.roots.chime,cur.phrase[offset]),.64,.25);
      }
      // Answer one big chain with a single beat of live drums. Never move
      // the arrangement clock or compete with a boss warning or band solo.
      if(live&&effects.combos?.takeFill())cur.fillAt=Math.ceil(n/4)*4;
      const fill=n-cur.fillAt;
      if(answerable&&!resolving&&fill>=0&&fill<=4){
        const kit=buf.band;
        if(fill===0||fill===4)hit(c,cur.groove,kit.kick,when,1.3,.54,.21);
        if(fill===1||fill===3)hit(c,cur.groove,kit.snare,when,1.13+fill*.09,.36,.105);
        hit(c,cur.groove,kit.hats,when,1.7,.21,.07);
      }
      // On the same sixteenth-note clock as the backing track, each pair
      // adds a part. Leave space for the voice, warnings and solo breaks.
      const drive=space&&!quiet&&!resolving&&!build&&!(pulse?.dodgeAge<.48)?
        effects.chaos?.momentum:0;
      // The drummer doubles the subdivision as the health bar empties.
      // Resolve on the live band clock, leaving warning cues in the clear.
      if(live&&!retired&&!warning&&!cur.mix.warning&&!quiet&&effects.fallout){
        const kit=buf.band;
        const exit=effects.finale?.escape;
        if(exit?.route&&!exit.done){
          const s=n%16,urgent=exit.remaining<10;
          if(s%4===0||urgent&&s%4===2)hit(c,cur.groove,kit.kick,when,1.1,.58,.2);
          if(s%2||urgent)hit(c,cur.groove,kit.hats,when,1.42,.24,.075);
          if(s%2===0)hit(c,cur.groove,kit.chime,when,
            rate(B.roots.chime,[57,64,69,72,76,72,69,64][s>>1]+(urgent?12:0)),.36,.16);
        }
        const hp=head?head.b.hp/head.max:1;
        if(head?.second&&!solo&&!change)phaseBand(c,cur.groove,head,n,when,kit,B);
        if(!solo&&hp<.44&&n%(hp<.12?1:hp<.28?2:4)===0){
          hit(c,cur.groove,kit.snare,when,1.03+(.44-hp)*.56,.47-.67*hp,.13);
        }
        // Bring the defeated department's existing riff forward once,
        // on the same clock. Avoid layering it with the generic flourish.
        const bow=classic?null:effects.fallout.curtain;
        if(bow&&!solo&&!(effects.voice?.until>now)){
          if(cur.bow!==bow){cur.bow=bow;cur.bowAt=n+n%2;}
          const step=n-cur.bowAt;
          if(step>=0&&step<8)phaseBand(c,cur.reward,bow,step,when,kit,B);
        }else if(!bow&&effects.fallout.finale){
          if(cur.resolveAt==null)cur.resolveAt=n;
          const beat=n-cur.resolveAt;
          if(beat===0||beat===4)hit(c,cur.groove,kit.kick,when,1.16,.66,.22);
          if(beat<6)hit(c,cur.groove,kit.chime,when,
            rate(B.roots.chime,[57,64,69,72,76,81][beat]),.55,.41);
        }else cur.resolveAt=null;
      }
      if(drive){
        const s=n%16,kit=buf.band;
        if(s%4===2)hit(c,cur.groove,kit.hats,when,1.24,.34,.1);
        if(drive>=2&&[0,3,6,10,14].includes(s)){
          hit(c,cur.groove,kit.kick,when,1.23,.52,.18);
          hit(c,cur.groove,kit.buzz,when,s===14?1.51:1.01,.24,.09);
        }
        if(drive===3){
          if(s%4===0)hit(c,cur.groove,kit.snare,when,1.14,.48,.17);
          if(s%2===1)hit(c,cur.groove,kit.chime,when,
            rate(B.roots.chime,[69,76,81,84,88,84,81,76][s>>1]),.39,.28);
        }
      }
      const backing=cur.active!=='original';
      const level=retired ? 0 : warning ? .055 : change ? (beat<4?.19:.52) : !classic&&live&&effects.fallout?.curtain&&!quiet&&!solo ? .53 : cur.breakKey ? .58 : resolving ? .42 : rest ? .31 : quiet ? (backing ? .5 : .24) : solo ? (backing ? .88 : .76) : 1;
      if(level!==cur.level){
        cur.groove.gain.setTargetAtTime(level,when,rest?.12:cur.level===.31?.33:.06);
        cur.level=level;
      }
      // At 60, the house melody hands its spot to the boss. At five the clock rings alone.
      const d=B.melody[n%16];
      if(cur.active==='original'&&!solo&&!quiet&&run.age>=B.ages.melody&&d>=0)hit(c,cur.desk,buf.band.chime,when,rate(B.roots.chime,B.key[d]+12),.22,.3);
    }
  },25);
  effects.onVoice=tick;   // a Dad Joke was just booked: dip the music in time for it
  // Beat audio step 5: the 2D game's recorded level-up sting, on the next beat, with the music dipping under it.
  // Returns false when it is resting (at most every 20 s) or not loaded yet, so the caller can play a smaller sound.
  function sting(name){
    const c=ctx(),b=buf['s_'+name],def=M.stings&&M.stings[name];
    if(!c||!b||!def||effects.muted)return false;
    const nowMs=performance.now();
    if(def.minGapMs&&nowMs-(lastSting[name]??-1e9)<def.minGapMs)return false;
    lastSting[name]=nowMs;
    const s=c.createBufferSource(),g=c.createGain();
    s.buffer=b;g.gain.value=def.vol??1;
    s.connect(g).connect(effects.bus||c.destination);
    const at=Beat.when('sting',c.currentTime+.01)??c.currentTime;
    s.start(at);duckUntil=at+b.duration;
    return true;
  }
  // Short in-world motifs share the mixer's mute and pause path.
  function accent(id){
    const c=ctx();
    if(!c||effects.muted||document.hidden||c.state!=='running')return;
    const big=id==='retire',win=id==='win',bpm=M.band.bpm;
    const melody={dodge:[64,71,76,81],evacuate:[76,69,76,69],order:[55,62],panic:[80,74,68],pa:[76,71],mail:[72,79,76],
      reward:[72,76,79,84],win:[45,57,64,69,72,76],retire:[45,52,60,64,67,69,72,76,81]}[id];
    if(!melody)return;
    const at=big||win?Math.min(c.currentTime+.115,Beat.next(c.currentTime+.012,32)):c.currentTime+.014;
    if(win||big)duckUntil=at+(big?2.95:.88);
    if(id==='dodge')duckUntil=Math.max(duckUntil,at+.38);
    // A picked pickup on escape, then the band lands on the next eighth.
    const landing=!classic&&id==='dodge'&&cur?.name==='band'&&buf.band&&
      !effects.encore?.warning&&!effects.director?.warning&&!(effects.voice?.until>c.currentTime);
    const step=big?30/bpm:win?15/bpm:id==='panic'?.055:id==='dodge'?.062:.092;
    if(landing){
      const down=Beat.next(at+.19,8);
      hit(c,cur.lead,buf.band.kick,down,1.05,.65,.24);
      hit(c,cur.lead,buf.band.chime,down,rate(M.band.roots.chime,81),.66,.36);
    }
    for(const [i,n] of melody.entries()){
      const o=c.createOscillator(),g=c.createGain(),t=at+step*i;
      const len=big?1.22:win?.48:.225,hz=440*2**((n-69)/12);
      o.type=big||id==='mail'?'sine':'triangle';
      o.frequency.setValueAtTime(hz,t);
      if(id==='dodge'){
        o.type='sawtooth';
        o.frequency.setValueAtTime(hz*.89,t);
        o.frequency.exponentialRampToValueAtTime(hz,t+.045);
      }
      if(id==='panic')o.frequency.exponentialRampToValueAtTime(hz*.64,t+len);
      const level=big?.145:win?.17:id==='panic'||id==='order'?.048:.091;
      g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(level,t+.012);
      g.gain.exponentialRampToValueAtTime(.0001,t+len);
      o.connect(g);
      if(id==='dodge'){
        // The pick starts bright and closes down as the string rings.
        const filter=c.createBiquadFilter();
        filter.frequency.setValueAtTime(4300,t);
        filter.frequency.exponentialRampToValueAtTime(740,t+len);
        g.connect(filter).connect(effects.bus||c.destination);
      }else g.connect(effects.bus||c.destination);
      o.start(t);o.stop(t+len+.015);
    }
  }
  // Short button ending over the fading groove. Reuse the department reply
  // and the existing kit. No new decoded audio or persistent timers.
  let coda;
  function cutCoda(){
    if(coda){coda.gain.setTargetAtTime(0,effects.ac.currentTime,.018);coda=null;}
  }
  function victory(index,style){
    const c=ctx(),kit=buf.band;
    if(!style||!c||!kit||!useBand()||effects.muted||document.hidden)return;
    cutCoda();
    const out=coda=c.createGain(),t=c.currentTime+.04,st=style==='record'?.096:.126;
    out.gain.value=.52;out.connect(effects.bus||c.destination);
    const tune=replies[index];
    for(let i=0;i<8;i++){
      const at=t+i*st,n=tune[i];
      if(i===0||i===6)hit(c,out,kit.kick,at,1,.63,.28);
      if(style==='double'&&i%2)hit(c,out,kit.snare,at,1.14,.54,.16);
      if(style==='record'&&i<6)hit(c,out,kit.hats,at,1.24,.36,.11);
      if(!n)continue;
      const len=i===6?.72:.17;
      if(style==='perfect'||style==='record')hit(c,out,kit.chime,at,rate(M.band.roots.chime,n),.53,len);
      if(style==='perfect'||style==='double'||i%2===0)brass(c,out,n-12,at,len);
    }
    upright(c,out,110,t,.45);
    upright(c,out,style==='record'?220:110,t+6*st,.72);
    return style;
  }
  return {tick,sting,accent,victory,cutCoda,get changeover(){return cur?.changeAt;},get duel(){return cur?.breakKey;},get arrangement(){return cur?.active;},get now(){return cur?cur.name:null;}};
};
