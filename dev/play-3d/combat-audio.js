// The 3D desk mix. Keep the mute switch downstream of both the room and
// the foreground. Only actual HP loss gets the foreground, never a dodge.
window.createCombatAudio = function(ac, output, prefs) {
  const room = ac.createGain();
  room.connect(output);
  const files = SFX_FILES.files, samples = {}, next = {}, last = {}, playing = new Set();
  let lastVoice = -Infinity, take = 0, chain = 0, previousGem = -Infinity;

  // Decode once per audio context. Never replay a late hit when a file arrives.
  for (const name of ['hurt','hit','billPaid','gem','coin']) {
    const spec = files[name];
    if (!spec.on) continue;
    const paths = [spec.file].flat();
    // Only load the lower gem take, leaving room for the ascending chain.
    samples[name] = [];
    paths.forEach(async (path,i) => {
      if (name==='gem' && i!==1) return;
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
    g.linearRampToValueAtTime(.48,t+.012);
    g.setValueAtTime(.48,t+.105);
    g.linearRampToValueAtTime(1,t+.29);
    // Keep sustained contact readable without repeating the grunt every half second.
    bend(output,t,195,54,.17,.15);
    const clip=samples.hurt?.[0];
    if (clip && t-lastVoice>2.6) {
      play(clip,output,t,files.hurt.vol*.9,[1,.94,1.045][take++%3]);
      lastVoice=t;
    }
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
    const name=coin?'coin':'gem', i=coin?0:1, clip=samples[name]?.[i];
    if (!clip) return false;
    // Dense runs can have a continuous stream of XP. Give the setlist melody
    // some space while keeping the first gem and every coin distinct.
    const melody=prefs.music==='band'&&!!MUSIC.band.setlist[prefs.arrangement];
    const t=book(name,coin ? .16 : melody ? .19 : .125);
    if (t!=null) {
      if (!coin) {
        chain=t-previousGem<OFFICE.mix.streak?Math.min(5,chain+1):0;
        previousGem=t;
      }
      const root=MUSIC.roots[name][i];
      let note=Beat.note(0);
      while (note<root-9) note+=12;
      note+=Beat.note(coin?0:chain)-Beat.note(0);
      play(clip,room,t,files[name].vol*(!coin&&chain ? (melody ? .38 : .65) : 1),2**((note-root)/12));
    }
    return true;
  }
  function reset() {
    const t=ac.currentTime;
    for (const src of playing) src.stop(t);
    room.gain.cancelScheduledValues(t);
    room.gain.setValueAtTime(1,t);
    for (const key in next) {delete next[key];delete last[key];}
    lastVoice=previousGem=-Infinity;
  }
  return {room,hurt,shot,impact,stamp,tear,collect,reset};
};
