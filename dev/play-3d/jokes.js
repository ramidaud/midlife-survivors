// Dad Joke lines in 3D (Dec 15, Rami: "add dad jokes back into the game").
// Same rules as the 2D game (fireDadJoke in src/main.js): a joke is told right after
// you unlock or upgrade Dad Joke, plus a bonus joke at most every WEAPONS.dadJoke.bonusEveryMs.
// The lines come from src/data/weapons.js, and the hero's own recorded voice reads them
// (src/voice-lines.js, clips in assets/audio/voice/). A line with no clip only shows the bubble.
window.createJokes=function(hero,run,effects){
  const J=window.WEAPONS&&WEAPONS.dadJoke, el=document.getElementById('joke');
  const show=(J&&J.bubbleMs||3400)/1000, every=(J&&J.bonusEveryMs||50000)/1000;
  let last=-Infinity, until=0, recent=[];
  function lines(){
    const custom=OFFICE.heroStyles[hero.who]?.jokes;
    // Dec 25: a hero's own new jokes have no recorded clips yet (the Grad Student fell silent).
    // Mix in the recorded jokes so their voice still works until the new lines are recorded.
    if(custom?.length){
      const who=hero.who||'officeWorker';
      if(custom.some(l=>window.VoiceLines?.clipFor(who,l)))return custom;
      const office=(J.linesByStage&&J.linesByStage.office)||[];
      return custom.concat(office.concat(J.lines).filter(l=>window.VoiceLines?.clipFor(who,l)));
    }
    const office=(J.linesByStage&&J.linesByStage.office)||[];
    const base=run.age>=80&&J.seniorLines ? J.seniorLines.concat(J.lines) : J.lines;
    return office.concat(base);
  }
  function tell(){
    const all=lines(), fresh=all.filter(l=>!recent.includes(l)), pool=fresh.length?fresh:all;
    const line=pool[Math.floor(Math.random()*pool.length)];
    recent.push(line); if(recent.length>8)recent.shift();
    el.textContent=line; el.hidden=false; el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop');
    until=run.seconds+show; last=run.seconds;
    const url=window.VoiceLines&&VoiceLines.clipFor(hero.who||'officeWorker',line); // Dec 16: each hero reads in their own voice
    if(url)effects.clip('../../'+url+'?v='+(window.VOICE_VER||1));
    return line;
  }
  // Called by weapons.js every time the punchline blast goes off.
  function pulse(){
    if(!J||!el)return;
    if(hero.jokeAnnounce||run.seconds-last>=every){hero.jokeAnnounce=false;tell();}
  }
  function tick(){
    if(el&&!el.hidden&&run.seconds>=until)el.hidden=true;
  }
  function reset(){
    last=-Infinity;until=0;recent=[];hero.jokeAnnounce=false;
    if(el)el.hidden=true;
    effects.hush();
  }
  return {pulse,tick,reset,tell,hush(){effects.hush();if(el)el.hidden=true;}};
};
