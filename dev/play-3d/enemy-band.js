// Office Band. One line per kind in the room, irrespective of the number of actors.
// Patterns use the band's sixteenths and Beat.note scale degrees. Negative degrees go below middle A.
window.createEnemyBand=function(c,out,B,samples,hit){
  // Each instrument has a harmonic fingerprint, attack and decay in seconds, and a short pitch bend.
  // Only build a wavetable once, when that musician first plays.
  const voices={
    tine:  [[1,.27,.04,.19],.005,.42,1],
    wood:  [[1,.05,.25,.04,.1],.003,.19,1.08],
    reed:  [[1,.07,.32,.05,.13],.025,.49,.98],
    brass: [[1,.57,.3,.18,.1,.07],.018,.38,.94],
    drop:  [[1,.17,.06],.005,.26,1.55],
    glass: [[1,.04,.07,.31,.02,.12],.004,.72,1],
    motor: [[1,.38,.25,.16,.06],.01,.28,1.04],
    air:   [[1,.28,.06],.09,.98,1.01]
  };
  const waves={};
  function play(voice,d,t,level){
    const [harmonics,attack,len,bend]=voices[voice];
    const midi=Beat.note(d+B.key.length)-12,hz=440*2**((midi-69)/12);
    const o=c.createOscillator(),g=c.createGain();
    waves[voice]??=c.createPeriodicWave(new Float32Array(harmonics.length+1),new Float32Array([0,...harmonics]));
    o.setPeriodicWave(waves[voice]);
    o.frequency.setValueAtTime(hz*bend,t);
    if(bend!==1)o.frequency.exponentialRampToValueAtTime(hz,t+.055);
    g.gain.setValueAtTime(.0001,t);
    g.gain.linearRampToValueAtTime(level,t+attack);
    g.gain.exponentialRampToValueAtTime(level*.22,t+len*.46);
    g.gain.exponentialRampToValueAtTime(.0001,t+len);
    o.connect(g).connect(out);
    o.start(t);o.stop(t+len+.01);
  }
  // Two syncopated notes per bar, plus a signature last note. Even with the whole
  // studio cast on stage, at most two regulars share any one slot.
  // kind             voice   first step, pitch, second step, pitch, exit, desk percussion
  const parts={
    bill:           ['wood',  4,0, 12, 3,-2,'snare'],
    lateFee:        ['tine',  6,5,  7, 8,10,'hats'],
    spamCall:       ['reed',  1,4,  3, 4, 2,'buzz'],
    snackAttack:    ['drop',  5,3, 10, 0, 5],
    calendarInvite: ['glass', 2,8,  8, 5, 3,'chime'],
    backTwinge:     ['brass',11,1, 14,-1,-5],
    officeGossip:   ['wood',  9,6, 13, 4, 1,'snare'],
    threeAmThought: ['air',   0,3, 10, 4, 8],
    groupChat:      ['tine', 14,7, 15, 8, 5,'hats'],
    mathWorksheet:  ['tine',  3,2, 11, 6, 0],
    partyGuest:     ['drop',  6,0, 13,-2, 3,'kick'],
    gutterClog:     ['drop',  2,5,  7, 2,-1],
    taxNotice:      ['brass', 0,-2, 8, 0, 1,'snare'],
    haggler:        ['reed',  5,2, 12, 6, 4],
    leafPile:       ['wood',  1,8,  9, 7, 4,'hats'],
    lawnMower:      ['motor', 4,-5,15,-2,-4,'buzz']
  };
  // Bosses get two bars of call and response and their own ending. Stacked notes are chords.
  // The Gold Watch ends when retirement begins, while the hands are stopping at five.
  const leads={
    performanceReview:['brass','snare',
      {0:[-5,0],3:0,6:1,8:-2,12:[-5,0],16:[-4,1],19:1,22:3,24:2,28:0,30:-2},
      {0:3,2:1,4:0,6:[-5,0]}],
    newBoss:['reed','buzz',
      {0:5,1:6,3:8,6:5,9:4,11:5,14:3,16:5,17:6,19:8,22:9,25:8,27:6,30:4},
      {0:8,1:6,2:5,3:4,5:0}],
    holidayParty:['glass','hats',
      {0:5,3:8,6:10,7:9,10:8,12:5,16:6,19:5,22:3,23:4,26:5,28:8,30:9},
      {0:5,3:8,6:[8,10]}],
    theReorg:['motor','kick',
      {0:-5,3:-2,5:0,7:1,10:-2,13:0,15:3,18:-5,21:-2,23:0,25:1,28:3,31:4},
      {0:4,2:3,3:1,5:0,7:-5}],
    allHands:['brass','buzz',
      {0:[0,3],4:[1,4],7:5,10:6,12:[3,5],16:[0,3],20:[1,4],23:8,26:6,28:[3,5],31:4},
      {0:[1,4],3:[3,6],6:[5,8]}],
    goldWatch:['glass','hats',
      {0:8,6:5,10:3,14:4,16:5,22:3,26:4,30:5},
      {0:8,2:6,4:5,6:3,8:[0,5]}]
  };
  function accent(sample,d,t,v){
    if(!sample)return;
    const root=B.roots[sample],rate=root?2**((Beat.note(d)-root)/12):sample==='snare'?1.85:1.25;
    hit(c,out,samples[sample],t,rate,v,sample==='chime'?.18:.085);
  }
  let lead=null,start=0,ending=false;
  let active=new Set(),live=new Set();
  const cues=new Map();
  // One second of live headcounts. A fast clear leaves three beats of space,
  // then the office picks up again. A steady crowd can never stack more drums.
  const counts=new Uint16Array(8);
  let last=-1,quietUntil=-1,energy=0;
  function rhythm(n,count){
    if(n!==last+1){counts.fill(0);quietUntil=-1;energy=0;}
    last=n;
    const high=Math.max(...counts);
    counts[n%8]=count;
    if(high-count>=8 && (count<=high*.55||high-count>=20)){
      quietUntil=n+12;counts.fill(0);
    }
    // Different entry and exit counts avoid chatter near a threshold.
    if(count>=20)energy=2;
    else if(count<6)energy=0;
    else if((count>=8&&energy===0)||(count<16&&energy===2))energy=1;
  }
  // Return true while the lead needs space in the house arrangement.
  return function step(n,t,bills,retired,mix={}){
    live.clear();
    let boss=null,count=0,shield=false;
    for(const b of bills){
      if(b.dying||retired)continue;
      if(b.isBoss){
        if(leads[b.kind])boss=b.kind;
        if(b.kind==='holidayParty')shield=!!b.guard;
      }else if(parts[b.kind]){live.add(b.kind);count++;}
    }
    rhythm(n,count);
    mix.quiet=(mix.rest||n<quietUntil)&&!retired;
    if(boss==='holidayParty'&&!shield)live.delete('partyGuest');
    if(boss && (boss!==lead||ending)){
      lead=boss;ending=false;start=n;
    }else if(!boss && lead && !ending){
      ending=true;start=n;
    }
    if(ending && n-start>8){lead=null;ending=false;}
    const s=n%16;
    if(!mix.warning&&!mix.quiet&&!retired){
      // Offbeat shaker, then a syncopated desk kick. Leave the lead room.
      const v=lead ? .55 : 1;
      if(energy>=1&&s%4===2)accent('hats',s===6?9:7,t,.21*v);
      if(energy===2&&(s===3||s===11||s===14))accent('kick',0,t,.38*v);
      if(energy===2&&(s===5||s===13))accent('snare',0,t,.19*v);
      if(shield&&(s===0||s===3||s===10||s===12))play('drop',s===3||s===12?2:-2,t,.14);
    }
    if(lead&&(!mix.warning||ending)){
      const [voice,sample,riff,finish]=leads[lead],s=(n-start)%32;
      const note=(ending?finish:riff)[s];
      if(note!=null){
        const chord=Array.isArray(note)?note:[note];
        for(const d of chord)play(voice,d,t,(ending ? .235 : .18)/Math.sqrt(chord.length));
        if(s%8===0)accent(sample,chord[0],t,.28);
      }
      if(lead==='goldWatch'&&!ending&&s%4===0)play('wood',s%8?6:9,t,.16);
    }
    // One pickup or send-off per step. Expire a mass clear within half a beat.
    for(const k of live)if(!active.has(k))cues.set(k,n);
    for(const k of active)if(!live.has(k))cues.set(k,n);
    [active,live]=[live,active];
    if(retired){cues.clear();return true;}
    if(mix.quiet||mix.warning){cues.clear();return !!lead;}
    const level=.16*(lead ? .52 : 1)/Math.sqrt(Math.max(1,active.size/2));
    for(const k of active){
      const [voice,a,p,b,q]=parts[k];
      if(s!==a&&s!==b)continue;
      const d=s===a?p:q;
      play(voice,d,t,level);
      if(s===a)accent(parts[k][6],d,t,level*1.6);
      cues.delete(k);
    }
    for(const [k,at] of cues){
      cues.delete(k);
      if(n-at>2)continue;
      const [voice,,first,,,last]=parts[k];
      play(voice,active.has(k)?first:last,t,level);
      break;
    }
    return !!lead;
  };
};
