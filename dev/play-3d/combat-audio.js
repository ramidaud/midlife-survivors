// The 3D desk mix. Keep the mute switch downstream of both the room and
// the foreground. Damage, weapon previews and boss finales use the foreground.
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

  function play(buffer, out, t, volume, rate, pan=0) {
    const src = ac.createBufferSource(), gain = ac.createGain();
    src.buffer = buffer;
    src.playbackRate.value = rate;
    gain.gain.value = volume;
    const stereo=pan&&ac.createStereoPanner?ac.createStereoPanner():null;
    src.connect(gain);
    if(stereo){stereo.pan.value=pan;gain.connect(stereo).connect(out);}
    else gain.connect(out);
    playing.add(src);
    src.onended = ()=>{ playing.delete(src); gain.disconnect();stereo?.disconnect(); };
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
  const finales=new Map();
  let highlightUntil=0;
  function bossCue(kind,beat){
    if(!enabled())return false;
    const key=kind+'-'+beat;
    if(!finales.has(key))finales.set(key,officeBossCue(ac,kind,beat));
    const now=ac.currentTime;
    highlightUntil=Math.max(highlightUntil,now+(beat===1?1.18:.65));
    play(finales.get(key),output,now,[.38,.46,.34][beat],1);
    return true;
  }
  // Collisions follow the picture rather than the beat grid. A cluster of
  // chairs landing together should sound like one heavy, rattling impact.
  const debris={};
  const levels={air:.27,wheel:.31,ceramic:.24,snap:.24,timber:.31,short:.27,drawer:.34,glass:.26,tinkle:.135};
  function wreck(kind,seed=.5,pan=0,scale=1){
    if(!enabled())return false;
    const now=ac.currentTime,key='wreck-'+kind;
    if(now<(next[key]??0))return false;
    next[key]=now+(kind==='air'?.45:kind==='tinkle'?.3:.16);
    if(!debris[kind]){
      let state=5923,low=0;
      debris[kind]=toneBuffer(.46,t=>{
        state=(1664525*state+1013904223)>>>0;
        const n=state/2147483648-1;
        low+=.36*(n-low);
        const p=2*PI*t;
        if(kind==='air'){
          const flutter=.5+.35*sin(23*p)+.15*sin(41*p);
          return (.54*low+.23*(n-low)*flutter)*sin(PI*t/.46)*(1+.56*sin(9*p));
        }
        if(kind==='wheel'){
          const knock=.85*sin(101*p+4*sin(8*p)*exp(-42*t))*exp(-26*t);
          const chatter=exp(-97*t)+.56*exp(-74*Math.abs(t-.061))+.27*exp(-65*Math.abs(t-.139));
          return Math.tanh(knock+chatter*(.77*low+.32*sin(362*p)+.14*sin(1237*p)));
        }
        // A dry joint failure, a hollow cabinet slam and the staggered
        // grain of a splitting board occupy different parts of the mix.
        if(kind==='snap'||kind==='timber'||kind==='drawer'){
          const wood=kind==='timber',pin=kind==='snap',hz=wood?94:pin?318:142;
          const body=sin(p*hz+1.8*sin(p*9)*exp(-18*t))+.52*sin(p*hz*1.74)+.34*sin(p*hz*2.83);
          const crack=exp(-90*t)+.63*exp(-131*Math.abs(t-.039))+.39*exp(-105*Math.abs(t-.072));
          const thump=exp(-(wood?16:pin?51:25)*t);
          const rail=sin(752*p)*exp(-45*Math.abs(t-.108));
          return Math.tanh(body*thump*.81+crack*(low*1.9+n*(wood?.53:.28))+
            (wood?low*exp(-10*t)*Math.sin(23*p):pin?.21*sin(1088*p)*thump:.34*rail));
        }
        if(kind==='short'){
          const zap=sin(p*(1222-2040*t)+2.4*sin(71*p))*exp(-18*t);
          const sizzle=(n-low)*(.4+.6*Math.abs(sin(49*p)))*exp(-10*t);
          return Math.tanh(zap*.66+sizzle+.37*sin(117*p)*exp(-15*t));
        }
        if(kind==='glass'||kind==='tinkle'){
          const shatter=kind==='glass';
          let sum=shatter?(.7*sin(172*p)+.7*low)*exp(-31*t):0;
          for(let j=0;j<6;j++){
            const a=t-.009*j-.003*j*j;
            if(a>0)sum+=(.31*sin((shatter?2270:2950)*(1+.21*(j*7%5))*p)+.32*n)*exp(-a*(35+4*j));
          }
          return Math.tanh(sum);
        }
        const ring=.43*sin(1557*p)+.26*sin(2251*p)+.21*sin(3690*p);
        return Math.tanh(ring*(exp(-15*t)+.5*exp(-38*Math.abs(t-.075)))+.6*n*exp(-102*t));
      });
    }
    play(debris[kind],output,now,levels[kind]*scale,.91+.18*seed,pan);
    return true;
  }
  // The quick charge leads the copier's radial hit by half a second.
  // Cache one short mono source per incident, then place it in the stereo field.
  const incidents={},incidentLevels={scuff:.175,fan:.125,roller:.205,hinge:.38,laminate:.34,pedal:.34,static:.145,creak:.22,spill:.26,roll:.16,clack:.23,charge:.20,copier:.38,zap:.205,ice:.32,fire:.24,current:.24,rush:.29,ceremony:.21,pane:.23,water:.31,topple:.28,signal:.29,outage:.28,arrival:.26,liquidation:.32,dirty:.31,brain:.27,toxic:.33,thunderbrew:.34,blackIce:.29,roast:.35,turbine:.27,fuse:.29,lockdown:.32,shatter:.33,overtime:.28,release:.26,stamp:.29,promotion:.3,mail:.26,voltage:.2,chill:.25,cash:.22};
  function incident(kind,seed=.5,pan=0,scale=1,depth=0){
    if(!enabled()||!incidentLevels[kind])return false;
    const t=ac.currentTime,key='incident-'+kind;
    if(t<(next[key]??0))return false;
    next[key]=t+(kind==='roll'?.32:kind==='copier'?.24:.15);
    if(!incidents[kind]){
      let state=925,lo=0;
      incidents[kind]=toneBuffer(kind==='copier'?.76:.54,s=>{
        state=(state*1664525+1013904223)>>>0;
        const noise=state/2147483648-1,p=2*PI*s;
        lo+=.29*(noise-lo);
        let v=0;
        if(kind==='scuff'){
          // A leather heel and a paper scrape, in a single short voice.
          for(const a of [s,s-.135])if(a>=0){
            v+=(.75*sin(2*PI*a*(211-610*a))+1.2*lo)*exp(-41*a);
            v+=.76*(noise-lo)*exp(-56*Math.abs(a-.046));
          }
        }
        if(kind==='fan'){
          v=(sin(93*p)*.47+lo*1.44+.17*sin(186*p))*(.82+.18*sin(14*p))*sin(PI*s/.54);
        }
        if(kind==='roller'){
          v=(.63*sin(p*126+sin(p*16))+.33*sin(p*253)+lo)*sin(PI*s/.54);
          v+=(noise-lo)*exp(-50*(s%.082))*sin(PI*s/.54);
        }
        if(kind==='hinge'){
          // Rail tears free, followed by the padded panel hitting the floor.
          v=(lo+.39*sin(p*(688-600*s)))*exp(-13*s);
          const a=s-.437;
          if(a>=0)v+=(sin(a*2*PI*(103-410*a))+lo*1.45)*exp(-34*a);
        }
        if(kind==='laminate'){
          v=(lo+sin(116*p))*exp(-26*s);
          for(let j=0;j<8;j++){
            const a=s-j*j*.006;
            if(a>=0)v+=(.72*(noise-lo)+.51*sin(p*(1183+351*j)))*exp(-35*a);
          }
        }
        if(kind==='pedal'){
          // Heel thump, brass pawl and the lighter spring return.
          v=(sin(p*77+4*(1-exp(-55*s)))+lo*1.6)*exp(-31*s);
          for(const d of [.012,.184]){
            const a=s-d;
            if(a>=0)v+=(d<.1?1:.51)*((noise-lo)*exp(-96*a)+
              (.53*sin(p*817)+.26*sin(p*1447))*exp(-46*a));
          }
        }
        if(kind==='stamp'){
          for(const a of [s,s-.075])if(a>=0)v=(lo*1.7+sin(a*2*PI*(174-380*a)))*exp(-29*a);
        }
        if(kind==='mail'||kind==='promotion'||kind==='cash'){
          const notes=kind==='mail'?[880,659]:kind==='cash'?[1175,1568]:[392,494,587,784];
          for(let i=0;i<notes.length;i++){
            const a=s-i*(kind==='mail'?.145:.079),f=notes[i]*2*PI;
            if(a>=0)v+=(sin(a*f)+.34*sin(a*f*2.01)+.16*noise)*exp(-12*a);
          }
        }
        if(kind==='voltage')v=(noise+.78*sin(p*(723-1310*s)+4*sin(69*p)))*exp(-14*s);
        if(kind==='chill')v=(lo*2.3+sin(p*1397)*.53+sin(p*1760)*.35)*exp(-8*s);
        if(kind==='lockdown'){
          const a=s%.27;
          v=(sin(p*196+1.7*sin(p*4))+.42*sin(p*293.66)+lo*.47)*exp(-8*a);
        }
        if(kind==='shatter'){
          v=(2*lo+sin(p*(118-112*s)))*exp(-8*s);
          for(let i=0;i<8;i++){
            const a=s-i*.038;
            if(a>=0)v+=(noise+.55*sin(p*(1550+413*i)))*exp(-32*a);
          }
        }
        if(kind==='overtime'){
          for(const a of [s,s-.105,s-.315])if(a>=0)v+=(sin(a*2*PI*(146-151*a))+lo)*exp(-13*a);
        }
        if(kind==='release'){
          for(const [i,hz] of [392,494,587,784].entries()){
            const a=s-i*.081;
            if(a>=0)v+=.7*sin(a*2*PI*hz)*exp(-12*a);
          }
        }
        if(kind==='liquidation'){
          v=(lo*2+sin(p*(110+287*s)))*exp(-7*s);
          for(const d of [.065,.138,.22])if(s>d)v+=(noise-lo+sin(p*730))*exp(-38*(s-d));
        }
        if(kind==='dirty'){
          const a=s%.143;
          v=(sin(p*(163-137*s))+lo*2.4)*(.18+exp(-26*a))*exp(-3*s);
        }
        if(kind==='brain'){
          for(let i=0;i<4;i++){
            const a=s-.081*i;
            if(a>=0)v+=(sin(p*[1760,1319,1047,880][i])+.44*sin(p*2794)+lo)*exp(-21*a);
          }
        }
        if(kind==='toxic'){
          v=lo*1.3*sin(PI*s/.54);
          for(const d of [0,.124,.207,.33]){
            const a=s-d;
            if(a>=0)v+=sin(2*PI*a*(119+340*d+1070*a))*exp(-18*a);
          }
        }
        if(kind==='thunderbrew'){
          v=(sin(p*(128-113*s)+1.6*sin(35*p))+lo)*exp(-6*s);
          for(const a of [s,s-.09,s-.17])if(a>=0)v+=noise*exp(-52*a);
        }
        if(kind==='blackIce'){
          for(let i=0;i<5;i++){
            const a=s-i*.065;
            if(a>=0)v+=(sin(2*PI*a*(587+i*147))+.43*sin(2*PI*a*2349)+lo)*exp(-19*a);
          }
        }
        if(kind==='roast'){
          for(const a of [s,s-.18])if(a>=0)v+=(sin(2*PI*a*(191/(1+11*a)))+1.7*lo)*exp(-8*a);
        }
        if(kind==='turbine')v=(lo*1.6+.45*sin(p*(78+163*s)))*sin(s*PI/.54)*(.78+.22*sin(18*p));
        if(kind==='fuse'){
          const a=s%.16;
          v=sin(p*(s<.16?659:s<.32?880:1175))*exp(-23*a);
        }
        if(kind==='signal'){
          const a=s<.19?s:s-.19;
          v=sin(2*PI*(s<.19?588:784)*a)*exp(-16*a)+.15*lo*exp(-9*s);
        }
        if(kind==='arrival')v=(sin((146-44*s)*p)+.53*sin(220*p)+lo*.46)*exp(-6*s);
        if(kind==='outage')v=(sin(p*(290-277*s))*.67+.42*sin(p*61)+lo)*exp(-3*s);
        if(kind==='water'){
          v=1.4*lo*exp(-5*s)+.45*(noise-lo)*exp(-10*s);
          for(let i=0;i<6;i++){
            const a=s-i*.071;
            if(a>=0)v+=.65*sin(2*PI*a*(301+i*61+811*a))*exp(-30*a);
          }
        }
        if(kind==='topple'){
          for(const a of [s,s-.12,s-.23,s-.28])if(a>=0)v+=(sin(a*2*PI*(144-175*a))+lo)*exp(-24*a);
        }
        if(kind==='pane'){
          v=noise*exp(-27*s);
          for(let i=0;i<12;i++){
            const a=s-i*.023;
            if(a>0)v+=.45*sin(a*2*PI*(2303+i*378))*exp(-26*a);
          }
        }
        if(kind==='ice'){
          v=(noise-lo)*1.32*exp(-24*s);
          for(let i=0;i<8;i++){
            const a=s-i*.013;
            if(a>0)v+=.42*sin((1724+i*387)*p)*exp(-24*a);
          }
        }
        if(kind==='fire')v=lo*(.92+.62*sin(p*6))*sin(s*PI/.54)+noise*exp(-42*s);
        if(kind==='current')v=(sin(p*(340+640*s)+3.1*sin(39*p))*.58+.56*lo)*exp(-7*s);
        if(kind==='rush')v=(sin(p*(126-180*s))+.54*lo)*exp(-7*s)+.32*lo*sin(s*PI/.54);
        if(kind==='ceremony')v=(sin(880*p)+.45*sin(1320*p)+.23*sin(2210*p))*exp(-9*s);
        if(kind==='static')v=(noise-lo+.42*sin(p*1812))*exp(-14*s)*(.6+.4*sin(p*62));
        if(kind==='creak')v=(sin(222*p+3*sin(p*13))+.34*sin(p*691)+lo)*exp(-6*s)*(.65+.35*sin(p*34));
        if(kind==='spill'){
          v=lo*1.6*exp(-6*s);
          for(let j=0;j<5;j++){
            const a=s-.017*j*(j+1);
            if(a>0)v+=.52*sin(a*2*PI*(421+92*j+991*a))*exp(-26*a);
          }
        }
        if(kind==='roll'||kind==='clack'){
          const chatter=exp(-4*s)*(1+sin(p*(19-10*s)));
          v=kind==='roll'?chatter*(lo+.38*sin(115*p)+.21*sin(571*p)):
            (sin(127*p)+.46*sin(749*p)+lo)*exp(-26*s);
        }
        if(kind==='charge')v=(sin(p*(170+552*s)+1.3*sin(52*p))+.38*lo)*sin(PI*s/.54);
        if(kind==='copier'){
          const tear=(noise-lo)*(.44+.36*sin(25*p))*exp(-4*s);
          const thud=sin(61*p+6*(1-exp(-48*s)))*exp(-8*s);
          v=thud+tear+lo*exp(-7*s)*2.3;
          for(let j=0;j<4;j++){
            const a=s-.068*j;
            if(a>0)v+=(.38*sin((274-33*j)*p)+lo)*exp(-36*a);
          }
        }
        if(kind==='zap')v=(sin(p*(1660-4010*s)+2.7*sin(119*p))+.85*noise)*exp(-17*s);
        return Math.tanh(v);
      });
    }
    const physical=kind==='scuff'||kind==='roller'||kind==='fan';
    const pitch=physical?.99+Math.max(-.08,Math.min(.08,depth*.021))+.035*seed:.92+seed*.16;
    play(incidents[kind],physical?room:output,t,incidentLevels[kind]*scale,pitch,pan);
    if(['liquidation','dirty','brain','toxic','thunderbrew','blackIce','roast'].includes(kind))highlightUntil=Math.max(highlightUntil,t+.39);
    if(kind==='copier')highlightUntil=Math.max(highlightUntil,t+.28);
    return true;
  }
  // Flavour the actual material break with its evolved weapon. Hold this
  // transient on the collision frame even if another beat is already booked.
  function furniture(key,material,seed,pan){
    if(!enabled()||!impacts[key])return false;
    const t=ac.currentTime;
    if(t<(next.furniture??0))return false;
    next.furniture=t+.08;
    // Make space for the leading edge. Leave the stronger damage and
    // preview envelopes alone, and don't pump the band during a volley.
    if(t-lastHurt>.24&&t>previewUntil&&t>=(next.deskDip??0)){
      const g=room.gain;
      g.setValueAtTime(g.value,t);
      g.linearRampToValueAtTime(.63,t+.014);
      g.setValueAtTime(.63,t+.12);
      g.linearRampToValueAtTime(1,t+.34);
      next.deskDip=t+.56;
    }
    play(impacts[key],output,t,.37,.76+.28*seed,pan);
    wreck(material,seed,pan,1.14);
    // A low joint failure gives the desk weight beneath glass and paper.
    // Stagger the rattle to follow the travelling wave or electrical chain.
    if(material!=='wheel'){
      const delay=key==='thermo'?.24:key==='podcast'?.15:key==='sticky'?.22:.024;
      play(knocks[Math.floor(seed*3)%3],output,t+delay,.29,.48+.18*seed,pan);
      if(key==='replyAll'||key==='spreadsheet'||key==='dadJoke'){
        const gap=key==='replyAll'?.067:key==='spreadsheet'?.1:.39;
        play(debris[material],output,t+gap,.16,key==='dadJoke'?.69:1.31,-pan*.6);
      }
    }
    return true;
  }
  // Short answers to a stream of collected gems. Use the active song key.
  function cascade(rare){
    if(!enabled())return false;
    const t=ac.currentTime;
    if(!rare&&t<(next.cascade??0))return false;
    next.cascade=t+(rare?.86:.54);
    const at=Beat.next(t,16),step=Beat.info()?.step||.125;
    for(const [i,n] of (rare?[0,2,4,5]:[2,4]).entries()){
      play(tine,output,at+i*step*.5,rare?.155:.068,2**((Beat.note(n)+12-69)/12));
    }
    return true;
  }
  // One mono recording per mechanism, created on first use. Each sequence
  // runs in a single source so a flurry of valves can't crowd out a warning.
  const mechanisms=Object.create(null);
  // Resonance, pitch excursion, seconds between clicks, number, friction.
  const hardware={
    coffee:[710,184,.055,3,.52],chair:[315,-103,.043,5,.79],
    replyAll:[935,-360,.045,3,.71],thermo:[1560,0,.075,3,.09],
    cooler:[330,850,.141,2,.07],toner:[228,-113,.19,2,.74],
    casserole:[514,-244,.062,3,.31],dadJoke:[176,-82,.115,2,.48],
    remote:[1080,-883,.039,4,.12],spreadsheet:[745,153,.077,2,.5],
    podcast:[502,372,.095,2,.08],phones:[689,-282,.046,4,.11],
    wordNo:[275,-205,.034,2,.7],ooo:[963,654,.116,2,.15],
    sticky:[1120,-560,.05,2,1.15]
  };
  function mechanism(key,warning){
    if(!enabled()||!Object.hasOwn(hardware,key)||ac.currentTime<(next.gear||0))return false;
    next.gear=ac.currentTime+.36;
    if(!mechanisms[key]){
      const [base,sweep,step,count,grit]=hardware[key];
      let seed=base,low=0;
      mechanisms[key]=toneBuffer((count-1)*step+.108,t=>{
        const i=Math.min(count-1,Math.floor(t/step)),u=t-step*i;
        seed=(1664525*seed+1013904223)>>>0;
        const air=seed/2147483648-1;
        low+=.25*(air-low);
        const phase=2*PI*(base*(1+.084*i)*u+sweep*(u-(1-exp(-36*u))/36));
        const p=2*PI*u;
        let body=(sin(phase)+.27*sin(2.41*phase))*exp(-(grit>.3?55:33)*u);
        // Give the six rehearsal tools their material sound. Follow the
        // strokes of the animated assemblies on the same relative clock.
        if(key==='coffee')body=.59*body+low*2.1*exp(-19*u)+.41*sin(214*p)*exp(-85*u);
        if(key==='chair')body=(sin(phase)+.63*sin(p*811))*exp(-113*u)+low*1.23*exp(-26*u);
        if(key==='replyAll')body=.14*body+(.73*air+.86*low)*sin(PI*Math.min(1,u/.038));
        if(key==='thermo'){
          const chime=p*base*(1+.25*i);
          body=(.6*sin(chime)+.19*sin(chime*2.69))*exp(-26*u);
        }
        if(key==='toner')body+=.65*sin(418*p)*exp(-68*u)+1.6*low*exp(-35*u)
          +(.48*sin(p*1190)+air)*exp(-165*Math.abs(u-.022));
        const edge=Math.min(1,u*850,(i===count-1?1:step-u)*500);
        return edge*(.88-.11*i)*Math.tanh(body+grit*(air-low)*exp(-58*u));
      });
    }
    play(mechanisms[key],room,ac.currentTime,warning?.12:.255,1,-.16);
    return true;
  }
  function reset() {
    const t=ac.currentTime;
    for (const src of playing) src.stop(t);
    room.gain.cancelScheduledValues(t);
    room.gain.setValueAtTime(1,t);
    for (const key in next) {delete next[key];delete last[key];}
    lastHurt=previousGem=-Infinity;previewUntil=highlightUntil=0;
  }
  return {room,hurt,shot,weapon,impact,stamp,tear,collect,reset,bossCue,wreck,furniture,incident,cascade,mechanism,
    get highlighting(){return enabled()&&ac.currentTime<highlightUntil;}};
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
  strike('cooler',[ // bottle gulp rising into two glass plinks
    [0,.14,109,281,.74],[.047,.096,161,423,.52],[.104,.17,795,943,.4,'glass'],[.162,.11,1260,1351,.25]]);
  strike('toner',[ // latch, compressed powder, muted drum
    [0,.043,1087,390,.53,'spring'],[.018,.24,3850,186,.68,'air'],[.038,.175,179,52,.77,'reed']]);
  strike('thermo',[ // ice fracture and three glass shards
    [0,.111,6300,2600,.66,'air'],[0,.22,1319,1319,.36,'glass'],[.036,.24,1760,1760,.29,'glass'],[.076,.24,2217,2217,.19,'glass']]);
  return kit;
};

// Three independent cues per boss. The simulation triggers them as the pose,
// break and reward land, so slow motion never pulls sound ahead of the hit.
function officeBossCue(ac,kind,beat){
  const sr=24000,len=[.86,1.46,1.08][beat];
  const buf=ac.createBuffer(2,Math.ceil(sr*len),sr);
  const L=buf.getChannelData(0),R=buf.getChannelData(1),tau=2*Math.PI;
  let seed=3457+beat;
  const rng=()=>((seed=seed*16807%2147483647)/1073741824-1);
  function layer(at,duration,level,pan,fn,attack=.002){
    const start=Math.round(at*sr),end=Math.min(L.length,start+Math.floor(duration*sr));
    for(let i=start;i<end;i++){
      const t=(i-start)/sr,f=t/duration;
      const s=level*fn(t,f)*Math.min(1,t/attack,(end-i)/260);
      L[i]+=s*Math.sqrt(1-pan);R[i]+=s*Math.sqrt(1+pan);
    }
  }
  function bend(at,hz,to,duration,level,pan=0,fall=4){
    layer(at,duration,level,pan,(t,f)=>Math.sin(tau*t*(hz+(to-hz)*f*.5))*Math.exp(-fall*f));
  }
  function noise(at,duration,level,warm,pan=0,rise=false){
    let lo=0;
    layer(at,duration,level,pan,(t,f)=>{
      const n=rng();lo+=warm*(n-lo);
      return lo*(rise?f*f:Math.exp(-5*f));
    });
  }
  function bell(at,hz,volume,pan,d=.84){
    for(const [r,g,l] of [[1,1,1],[2.007,.5,.78],[2.73,.24,.44],[5.08,.16,.24]])
      bend(at,hz*r,hz*r*.998,l*d,g*volume,pan);
  }
  function clack(at,root,volume,pan=0){
    noise(at,.073,volume*.65,.9,pan);
    bend(at,root*2.7,root*1.3,.067,volume*.56,pan);
    bend(at,root,root*.62,.14,volume,pan);
  }
  if(beat===0){
    bend(0,140,37,.32,.41);
    noise(.08,.55,.33,.16,0,true);
  }
  if(beat===1){
    // Transient, pitch drop, low tail, then the room reflection.
    const k=kind==='goldWatch'?.55:1;
    bend(0,186,32,.136,.69*k);
    bend(.044,63,36,.83,.59*k,0,4);
    noise(.003,.48,.86*k,.47);
    noise(.065,1,.44*k,.1,-.52);noise(.11,1,.44*k,.085,.52);
  }
  if(kind==='performanceReview'){
    if(!beat){clack(0,290,.48,-.32);clack(.15,202,.55,.33);noise(.22,.48,.4,.74,0,true);}
    if(beat===1){
      clack(0,136,.85);clack(.091,202,.36);
      for(let i=0;i<29;i++)noise(.12+i*.021,.102,.39,.82,rng()*.76);
      bell(.46,1175,.2,.25);
    }
    if(beat===2){clack(0,192,.55);bell(.085,880,.35,-.13);bell(.18,1318.5,.24,.13);}
  }else if(kind==='newBoss'){
    if(!beat)for(let i=0;i<3;i++){
      const p=i===1?.82:-.82;
      bend(i*.19,310,1560,.17,.32,p,1.9);noise(i*.19,.17,.33,.6,p,true);
    }
    if(beat===1){
      for(let j=1;j<5;j++)bend(.03,337*j,29*j,.58,.43/j);
      for(let i=0;i<17;i++)bend(.04+i*.034,240+1950*(1-i/17),181,.072,.31,rng()*.8);
    }
    if(beat===2)[740,554,370].forEach((h,i)=>bell(.097*i,h,.32,i*.25-.25,.48));
  }else if(kind==='holidayParty'){
    if(!beat)for(let i=0;i<8;i++)clack(.077*i,305-i*18,.17+.038*i,Math.sin(i)*.6);
    if(beat===1){
      for(const p of [-.76,.76]){noise(.06+p*.06,.64,.8,.91,p);bend(.12+p*.075,1040,2380,.6,.14,p,1.7);}
      for(let i=0;i<22;i++)bell(.21+i*.042,[784,988,1175,1568][i%4],.085,rng()*.8,.26);
    }
    if(beat===2)[392,494,587,784].forEach((n,i)=>bell(i*.086,n,.26,i*.4-.6));
  }else if(kind==='theReorg'){
    if(!beat)for(let i=0;i<5;i++)clack(i*.117,383-i*55,.48,(i%2-.5)*1.4);
    if(beat===1)for(let i=0;i<12;i++){
      const p=rng()*.8,t=.032+i*.076;
      clack(t,179-9*i,.59-i*.023,p);noise(t,.27,.47,.26,p);
    }
    if(beat===2){clack(0,132,.68,-.4);clack(.113,90,.47,.4);bell(.24,523,.25,0);}
  }else if(kind==='allHands'){
    if(!beat){
      for(let i=0;i<4;i++)bend(.136*i,440*2**(i/4),440*2**(i/4),.18,.25,.3*i-.5);
      noise(.21,.46,.41,.85,0,true);
    }
    if(beat===1){
      bend(.02,1960,80,.33,.39);noise(.065,.46,.74,1);
      for(let i=0;i<19;i++)bell(.09+.031*i,810+1150*Math.abs(rng()),.118,rng()*.85,.5);
    }
    if(beat===2){bend(0,932,155,.27,.22);bell(.21,698,.32,-.3);bell(.32,1046,.31,.3);}
  }else if(kind==='goldWatch'){
    if(!beat)for(let i=0;i<5;i++)clack(i*.16,i%2?900:1370,.34,(i%2-.5)*.66);
    if(beat===1){
      for(const [i,n] of [329.63,493.88,659.26,830.61].entries())bell(.14*i,n,.48-i*.05,i*.32-.5,1.4);
    }
    if(beat===2){bell(0,659,.33,-.25);bell(.14,988,.26,.25);bell(.23,1318,.21,0);}
  }
  // A short stereo office echo. Keep headroom for the band and live attacks.
  for(let i=0;i<L.length;i++){
    const l=L[i]+(i>1920?R[i-1920]*.21:0),r=R[i]+(i>2860?L[i-2860]*.2:0);
    const edge=Math.min(1,(L.length-i)/970);
    L[i]=Math.tanh(l*1.43)*edge;R[i]=Math.tanh(r*1.43)*edge;
  }
  return buf;
}
