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

  const impacts=createWeaponImpacts(ac);
  let previewUntil=0;
  function weapon(key,t,preview=false){
    if(!enabled()||!Object.hasOwn(impacts,key))return false;
    if(preview){
      t=ac.currentTime;
      if(t<previewUntil-.31)return false;
      previewUntil=t+.41;
      const g=room.gain;
      g.cancelScheduledValues(t);g.setValueAtTime(g.value,t);
      g.linearRampToValueAtTime(.23,t+.012);
      g.setValueAtTime(.23,t+.25);g.linearRampToValueAtTime(1,previewUntil);
    }else if(t<previewUntil)return false;
    play(impacts[key],preview?output:room,t,preview?.34:.195,1);
    return true;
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
    lastHurt=previousGem=-Infinity;previewUntil=0;
  }
  return {room,hurt,shot,weapon,impact,stamp,tear,collect,reset};
};

// Small mono one-shots, built once per audio context. The body, attack and
// movement of each sound are separate so each reads even under the same chord.
window.createWeaponImpacts=function(ac){
  const sr=24000,tau=2*Math.PI,kit={};
  let seed=455;
  function strike(key,events){
    const length=Math.max(...events.map(([at,len])=>at+len));
    const buffer=ac.createBuffer(1,Math.ceil(length*sr),sr),d=buffer.getChannelData(0);
    for(const [at,len,from,to,gain,type='tone'] of events){
      let phase=0,low=0;
      for(let i=0,n=Math.floor(len*sr),start=Math.floor(at*sr);i<n;i++){
        const f=i/n,t=i/sr;
        // An exponential pitch glide, or a moving cutoff for a rustle.
        const hz=from*(to/from)**(f*(2-f));
        phase+=tau*hz/sr;
        let x;
        if(type==='air'){
          seed=(1664525*seed+1013904223)>>>0;
          low+=Math.min(.95,tau*hz/sr)*(seed/2147483648-1-low);
          x=low;
        }else if(type==='glass')x=Math.sin(phase)+.42*Math.sin(phase*2.71)+.2*Math.sin(phase*4.13);
        else if(type==='reed')x=Math.tanh(2.8*Math.sin(phase+.45*Math.sin(phase*2)));
        else if(type==='spring')x=Math.sin(phase+2.6*Math.sin(phase*.49)*(1-f));
        else x=Math.sin(phase);
        const envelope=Math.min(1,t/.0015)*(1-f)**2*Math.exp(-2*f);
        d[start+i]+=x*gain*envelope;
      }
    }
    let peak=.001,power=0;
    for(const x of d){peak=Math.max(peak,Math.abs(x));power+=x*x;}
    // Match energy across durations, retaining headroom for the initial click.
    const scale=Math.min(.88/peak,Math.sqrt(.006*sr/power));
    for(let i=0;i<d.length;i++)d[i]*=scale;
    kit[key]=buffer;
  }
  // [start, duration, start Hz, end Hz, amplitude, texture]
  strike('coffee',[ // liquid slap, two rising bubbles
    [0,.087,2700,350,.6,'air'],[0,.126,196,510,.68],[.036,.102,350,880,.4],[.072,.103,550,1130,.26]]);
  strike('dadJoke',[ // rimshot and a short, sandy cymbal
    [0,.084,310,155,.8],[0,.076,6100,1500,.64,'air'],[.052,.081,425,301,.47,'spring'],[.092,.21,6900,5200,.47,'air']]);
  strike('wordNo',[ // rubber stamp and handle rebound
    [0,.18,142,52,1],[0,.059,2800,260,.84,'air'],[.012,.095,216,114,.48,'reed'],[.095,.066,304,180,.4]]);
  strike('remote',[ // button click and channel lock
    [0,.034,4200,1700,.64,'air'],[0,.081,1319,660,.38,'reed'],[.062,.109,880,880,.44,'reed']]);
  strike('spreadsheet',[ // mechanical key and adding-machine ratchet
    [0,.054,1610,485,.45,'glass'],[0,.06,5000,310,.62,'air'],[.033,.044,920,517,.55,'glass'],[.066,.07,544,322,.5,'glass']]);
  strike('podcast',[ // compressed bass hit and tape echo
    [0,.21,239,92,.84,'spring'],[.069,.145,239,100,.51,'spring'],[.139,.14,239,104,.24,'spring']]);
  strike('replyAll',[ // send swoosh and ascending mail notification
    [0,.119,490,4900,.82,'air'],[.013,.124,660,660,.52],[.075,.174,988,988,.42,'glass']]);
  strike('casserole',[ // ceramic dish and bubbling sauce
    [0,.198,481,434,.58,'glass'],[.024,.093,126,204,.6],[.076,.105,179,341,.51],[.116,.078,242,361,.32]]);
  strike('phones',[ // sealed cushion pop, low filtered tail
    [0,.078,1980,190,.39,'air'],[0,.187,628,93,.72],[.03,.213,147,73,.59]]);
  strike('chair',[ // heavy castors skipping over floor seams
    [0,.095,180,64,.92,'reed'],[.038,.071,940,417,.43,'spring'],[.081,.109,146,75,.68,'reed'],[.14,.084,152,67,.46]]);
  strike('ooo',[ // two descending, airy chimes
    [0,.237,784,784,.47],[0,.153,1569,1568,.23],[.106,.25,523,523,.43],[.106,.19,1050,1047,.19]]);
  strike('sticky',[ // peel and snap
    [0,.106,4800,6500,.8,'air'],[.017,.099,561,170,.55,'spring'],[.067,.072,3120,370,.82,'air'],[.067,.082,320,140,.61]]);
  strike('thermo',[ // ice fracture and three glass shards
    [0,.111,6300,2600,.66,'air'],[0,.22,1319,1319,.36,'glass'],[.036,.24,1760,1760,.29,'glass'],[.076,.24,2217,2217,.19,'glass']]);
  return kit;
};
