// The 3D desk mix. Keep the mute switch downstream of both the room and
// the foreground. Only actual HP loss gets the foreground, never a dodge.
window.createCombatAudio = function(ac, output, prefs) {
  const room = ac.createGain();
  room.connect(output);
  const files = SFX_FILES.files, samples = {}, next = {}, last = {}, playing = new Set();
  let lastHurt = -Infinity, take = 0, chain = 0, previousGem = -Infinity;

  // Make three short desk knocks and one soft electric-piano pickup once per
  // context. No network delay on the first hit, and no game RNG consumed.
  function toneBuffer(duration,sample){
    const b=ac.createBuffer(1,Math.ceil(ac.sampleRate*duration),ac.sampleRate);
    const data=b.getChannelData(0);
    for(let i=0;i<data.length;i++){
      const t=i/ac.sampleRate;
      data[i]=sample(t)*Math.min(1,t/.001,(duration-t)/.01);
    }
    return b;
  }
  const {sin,exp,PI}=Math;
  const knocks=[1,.91,1.07].map((pitch,k)=>{
    let seed=23+k,low=0;
    return toneBuffer(.19,t=>{
      seed=(1664525*seed+1013904223)>>>0;
      const noise=seed/2147483648-1;
      low+=.33*(noise-low);
      const p=2*PI*t*pitch;
      const wood=(sin(217*p)+.54*sin(364*p)+.29*sin(733*p))*exp(-42*t);
      const scuff=low*(1.6*exp(-80*t)+.53*exp(-65*Math.abs(t-.036)));
      return .63*Math.tanh(wood+scuff);
    });
  });
  const tine=toneBuffer(.22,t=>{
    const p=2*PI*440*t;
    return .72*sin(p+.62*sin(2*p)*exp(-40*t))*exp(-21*t)+.2*sin(4.02*p)*exp(-50*t);
  });

  // Decode once per audio context. Never replay a late hit when a file arrives.
  for (const name of ['hit','billPaid','coin']) {
    const spec = files[name];
    if (!spec.on) continue;
    const paths = [spec.file].flat();
    samples[name] = [];
    paths.forEach(async (path,i) => {
      try {
        const response = await fetch('../../'+path+'?v='+SFX_FILES.ver);
        if (!response.ok) return;
        const data = await response.arrayBuffer();
        samples[name][i] = await new Promise((ok,fail)=>ac.decodeAudioData(data,ok,fail));
      } catch { /* Missing audio must never prevent a shift. */ }
    });
  }

  function enabled() {
    return prefs.combat && prefs.sound && ac.state==='running' && !document.hidden;
  }

  // One sound per family per subdivision. Also cap arrivals in real time
  // while a song loads or the beat clock resets at a loop boundary.
  function book(name, gap) {
    const now = ac.currentTime;
    if (now < (next[name] ?? 0)) return null;
    const t = Beat.when(name,now);
    if (t==null || t <= (last[name] ?? -Infinity)+.01) return null;
    next[name] = now+gap;
    last[name] = t;
    return t;
  }

  function play(buffer, out, t, volume, rate) {
    const src = ac.createBufferSource(), gain = ac.createGain();
    src.buffer = buffer;
    src.playbackRate.value = rate;
    gain.gain.value = volume;
    src.connect(gain).connect(out);
    playing.add(src);
    src.onended = ()=>{ playing.delete(src); gain.disconnect(); };
    src.start(t);
  }

  // Very short pitch bends, like a splash leaving the mug or a low thud.
  function bend(out,t,from,to,peak,len) {
    const osc=ac.createOscillator(), g=ac.createGain();
    osc.frequency.setValueAtTime(from,t);
    osc.frequency.exponentialRampToValueAtTime(to,t+len*.8);
    g.gain.setValueAtTime(0,t);
    g.gain.linearRampToValueAtTime(peak,t+.004);
    g.gain.exponentialRampToValueAtTime(.0001,t+len);
    osc.connect(g).connect(out);
    playing.add(osc);
    osc.onended=()=>{playing.delete(osc);g.disconnect();};
    osc.start(t);osc.stop(t+len);
  }

  function hurt() {
    if (!enabled()) return;
    const t=Beat.when('hurt',ac.currentTime); // immediate, even between beats
    const g=room.gain;
    g.cancelScheduledValues(t);
    g.setValueAtTime(1,t);
    const repeat=t-lastHurt<1.1, dip=repeat?.79:.61;
    g.linearRampToValueAtTime(dip,t+.009);
    g.setValueAtTime(dip,t+.068);
    g.linearRampToValueAtTime(1,t+.21);
    bend(output,t,175,56,repeat?.14:.19,.16);
    play(knocks[take++%knocks.length],output,t,repeat?.18:.32,1);
    lastHurt=t;
  }

  function shot() {
    if (!enabled()) return;
    const t=book('shoot',.13);
    if (t==null) return;
    bend(room,t,270,735,.055,.067);
    bend(room,t+.022,460,190,.032,.065);
  }
  function impact(kind,peak=false) {
    if (!enabled()) return;
    // Leave space for the band after the first hit of a sustained volley.
    const volume=ac.currentTime-(last.hit??-Infinity)<.4 ? .4 : 1;
    const t=book('hit',.15);
    if (t==null) return;
    if(peak)bend(room,t,185,68,.105*volume,.13);
    const clip=samples.hit?.[0];
    const rate=kind==='cell'?1.24:kind==='remote' ? .82 : kind==='coffee' ? 1.04 : .94;
    if (clip) play(clip,room,t,files.hit.vol*volume,rate);
    else bend(room,t,360,90,.09*volume,.07);
  }
  // The Review's double clack is a gameplay warning, in either combat mix.
  function stamp(t){
    const tap=samples.hit?.[0],paper=samples.billPaid?.[0];
    if(tap)play(tap,room,t,.24,.76);
    if(paper)play(paper,room,t+.018,.13,2.15);
  }
  function tear(count) {
    const clip=samples.billPaid?.[0];
    if (!enabled() || !clip) return false;
    const volume=ac.currentTime-(last.billPaid??-Infinity)<.5 ? .34 : 1;
    const t=book('billPaid',.25);
    if (t!=null) {
      play(clip,room,t,files.billPaid.vol*volume*(count>1?1.28:1),count>1 ? .89 : 1.06);
      if (count>1) bend(room,t,210,68,.12*volume,.13);
    }
    return true;
  }
  function collect(coin) {
    if (!enabled()) return false;
    const name=coin?'coin':'gem', clip=coin?samples.coin?.[0]:tine;
    if (!clip) return false;
    // Dense runs can have a continuous stream of XP. Give the setlist melody
    // some space while keeping the first gem and every coin distinct.
    const melody=prefs.music==='band'&&(prefs.arrangement==='auto'||!!MUSIC.band.setlist[prefs.arrangement]);
    const t=book(name,coin ? .16 : melody ? .19 : .125);
    if (t!=null) {
      if (!coin) {
        chain=t-previousGem<OFFICE.mix.streak?Math.min(5,chain+1):0;
        previousGem=t;
      }
      const root=coin?MUSIC.roots.coin[0]:69;
      let note=Beat.note(0);
      while (note<(coin?root-9:root)) note+=12;
      note+=Beat.note(coin?0:chain)-Beat.note(0);
      const volume=coin?files.coin.vol:chain?(melody?.048:.065):.095;
      play(clip,room,t,volume,2**((note-root)/12));
    }
    return true;
  }
  function reset() {
    const t=ac.currentTime;
    for (const src of playing) src.stop(t);
    room.gain.cancelScheduledValues(t);
    room.gain.setValueAtTime(1,t);
    for (const key in next) {delete next[key];delete last[key];}
    lastHurt=previousGem=-Infinity;
  }
  return {room,hurt,shot,impact,stamp,tear,collect,reset};
};
