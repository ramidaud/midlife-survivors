// The fight is the conductor. Read the same windup and shield that drive the
// floor warnings. Never run a second attack timer that could drift during PTO.
window.createOfficeEncore=function({hero,bosses,power,bits,effects,prefs,getDeck}){
  // Name of the HUD weapon, floor ink, scale degrees for its last rank.
  const solos={
    coffee:      ['orange', [0,2,3,5,8]],
    dadJoke:     ['blue',   [5,3,1,4,0]],
    wordNo:      ['teal',   [3,0,3,0,5]],
    remote:      ['navy',   [0,4,7,4,0]],
    spreadsheet: ['sage',   [0,3,5,8,10]],
    podcast:     ['blue',   [2,5,2,5,9]],
    casserole:   ['orange', [1,3,4,6,5]],
    phones:      ['teal',   [8,5,3,0,5]],
    chair:       ['slate',  [0,1,2,3,5]],
    replyAll:    ['blue',   [5,8,6,9,10]],
    ooo:         ['sage',   [3,5,4,3,0]],
    sticky:      ['orange', [1,4,1,5,8]],
    cooler:      ['teal',   [0,4,2,5,9]],
    toner:       ['slate',  [8,6,3,1,0]],
    thermo:      ['blue',   [10,8,9,6,5]]
  };
  // First note is urgent. Further notes follow the animation, including when
  // time slows. A clock hand ticks faster as the edge approaches.
  const calls={
    performanceReview:[0,0,3,5],newBoss:[8,6,3],mistletoe:[8,5,8],hug:[3,5,8,10],
    restructure:[0,2,4,5],orgChart:[4,2,0],
    barChart:[1,3,5],pieChart:[5,3,1],lineGraph:[1,5,8,10],qa:[8,3],
    minuteHand:[8,5,8,5,10],hourHand:[5,3,5,3,8],alarm:[5,9,5,9],gears:[3,1,4]
  };
  const alias={joke:'dadJoke',no:'wordNo',pod:'podcast',cell:'spreadsheet'};
  let call='',index=-1,guard=false,open=false,previous=-1,lastHit=-1,duck=0;
  const pending=new Map();
  let phrase=null;
  function pluck(t,d,v,len,bend=1,type='triangle'){
    const c=effects.ac, hz=440*2**((Beat.note(d)-69)/12);
    const o=c.createOscillator(),g=c.createGain();
    o.type=type;
    o.frequency.setValueAtTime(hz*bend,t);
    o.frequency.exponentialRampToValueAtTime(hz,t+Math.min(.04,len*.4));
    g.gain.setValueAtTime(0,t);
    g.gain.linearRampToValueAtTime(v,t+.004);
    g.gain.exponentialRampToValueAtTime(.0001,t+len);
    o.connect(g).connect(effects.combat.room);
    o.start(t);o.stop(t+len+.01);
  }
  function warn(key,progress){
    if(key!==call||progress<previous){index=-1;call=key;}
    previous=progress;
    const notes=calls[key];
    if(!notes)return;
    const clock=key==='minuteHand'||key==='hourHand';
    const i=clock ? (progress>=.88?4:progress>=.75?3:progress>=.56?2:progress>=.31?1:0)
      : Math.min(notes.length-1,Math.floor(progress*notes.length));
    if(i<=index)return;
    index=i;
    const c=effects.ac;
    if(!audible())return;
    const t=Beat.when('bossWarning',c.currentTime);
    if(t==null)return;
    const d=notes[i];
    if(key==='performanceReview'){
      // A stack of forms hits the desk, then the metal head snaps back.
      effects.combat.stamp(t);
      pluck(t,d,.19,.095,1.9);
      pluck(t+.022,d+7,.09,.055,1.4);
    }else if(clock){
      pluck(t,d,.15,.08,1.35);
      pluck(t,d+5,.075,.052,1,'sine');
    }else{
      pluck(t,d,.14,.19,key==='newBoss'?1.35:.94);
      pluck(t,d+3,.048,.13);
    }
  }
  function audible(){
    return prefs.sound&&!document.hidden&&effects.ac?.state==='running'&&effects.combat;
  }
  function upgrade(key,final,evolution){
    if(solos[key])pending.set(key,Math.max(evolution?2:final?1:0,pending.get(key)||0));
  }
  function celebrate(key,tier){
    const final=tier>0,evolved=tier===2;
    const [ink,notes]=solos[key];
    if(!prefs.motion){
      power.pulse(hero.x,hero.z,final?2.3:1.35,.52,ink,.85);
      if(final){
        power.pulse(hero.x,hero.z,1.7,.48,'teal',.78,.125);
        for(let i=0;i<12;i++){
          const a=i*Math.PI/6;
          const x=Math.cos(a),z=Math.sin(a);
          bits.emit('ribbon',hero.x+x*.38,.85,hero.z+z*.38,x*3,2+i%3,z*3,a);
          effects.fragment(key,hero.x,hero.z,2.8*x,2.8*z,i/12);
        }
      }
      document.querySelector('.slots [data-weapon="'+key+'"]')?.animate(
        [{transform:'scale(1)'},{transform:'scale(1.28)'},{transform:'scale(1)'}],{duration:420});
    }
    if(audible()){
      phrase={notes:evolved?[...notes,8,10]:final?notes:notes.slice(0,2),i:0,final,evolved};
    }
  }
  function tick(){
    const a=bosses.telegraph;
    const key=a&&(a.kind||a.move||bosses.style?.slide||bosses.active);
    warn(key||'',a?a.t/(a.state==='qa' ? .5 : a.dur):0);
    const party=bosses.active==='holidayParty'&&!bosses.boss.dying;
    const shield=party&&bosses.style?.shielded;
    if(party&&guard&&!shield)open=true;
    if(!party||shield)open=false;
    guard=shield;
    const c=effects.ac;
    if(call){
      if(audible())duck=c.currentTime+.12;
      return;
    }
    if(open){
      open=false;
      if(audible())phrase={notes:[3,6,8,10],i:0,final:true};
    }
    // Gift cards can grant several upgrades together. Let each play in turn
    // once the sheet closes. Never replay a backlog of notes after a stall.
    if(!phrase&&pending.size){
      const [weapon,tier]=pending.entries().next().value;
      pending.delete(weapon);celebrate(weapon,tier);
    }
    if(!phrase)return;
    if(!audible()){phrase=null;return;}
    const now=c.currentTime;
    if(phrase.after>now)return;
    const t=Beat.when('weaponUpgrade',now);
    if(t==null)return;
    const d=phrase.notes[phrase.i++];
    pluck(t,d,.12,.3,1.025);
    if(phrase.final)pluck(t,d+3,.055,.35,1,'sine');
    if(phrase.evolved&&phrase.i===phrase.notes.length)pluck(t,0,.12,.66,1);
    duck=t+.2;
    phrase.after=t+(Beat.info()?.step||.125)*.55;
    if(phrase.i===phrase.notes.length)phrase=null;
  }
  // Reserve one extra voice for a rare hit when a fast weapon owns the beat.
  // Keep the same precedence for boss warnings, voices and upgrade music.
  const answered=new Map();
  let nextAnswer=0,nextAccent=0;
  function impact(kind,x,z){
    const k=alias[kind]||kind;
    if(!solos[k]||!getDeck().maxed(k))return false;
    const now=effects.ac?.currentTime;
    const evolved=getDeck().evolved?.(k),last=answered.get(k)??-Infinity;
    const accent=now<nextAnswer;
    if(evolved&&!call&&!phrase&&prefs.combat&&now-last>=.64&&
       (!accent||(now>=nextAccent&&now-last>=1.6))&&audible()&&!(effects.voice?.until>now)){
      const t=Beat.when('evolvedHit',now);
      if(t!=null&&effects.combat.weapon(k,t)){
        if(accent)nextAccent=t+.38;
        else nextAnswer=t+.125;
        answered.set(k,t);
      }
    }
    if(!prefs.motion&&hero.clock>=lastHit+.14){
      lastHit=hero.clock;
      power.pulse(x,z,.64,.24,solos[k][0],.72);
      for(let i=0;i<3;i++){
        const a=i*Math.PI*2/3+hero.clock;
        bits.emit('ribbon',x,.48,z,2*Math.cos(a),1.5,2*Math.sin(a),a);
      }
    }
    return evolved?'evolved':true;
  }
  function reset(){
    pending.clear();answered.clear();nextAnswer=nextAccent=0;phrase=null;call='';guard=open=false;
    previous=index=lastHit=-1;duck=0;
  }
  return {tick,impact,upgrade,reset,get warning(){return !!call;},
    get ducking(){return effects.ac?.currentTime<duck;}};
};
