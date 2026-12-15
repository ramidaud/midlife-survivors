// Step 4. Self-contained subset of src/data/upgrades.js. Keep pixel rounding
// between ranks, then convert only at the physics boundary.
window.createDeck=function(hero,params,meta) {
  const s=hero, round=Math.round;
  Object.assign(s,{range:OFFICE.coffee.range,magnet:OFFICE.gem.radius,cd:1,
    jokeMs:2200,jokeRadius:130,jokeDamage:2,noRadius:140,noPush:110,noDamage:1,
    remoteMs:1900,remoteRange:300,remoteDamage:2,remoteCount:1,
    sheetCount:2,sheetRadius:78,sheetDamage:1,podMs:1400,podDamage:2,pierce:3});
  if(meta)applyBenefits(s,meta);
  const pool=[], ranks=Object.create(null), weapons=Object.create(null);
  function card(id,name,text,max,needs,apply) {
    ranks[id]=0;
    const c={id,name,text,max,needs,apply};
    pool.push(c);
    return c;
  }
  function unlock(key,id,title,text) {
    weapons[key]=card(id,title,text,1,null,()=>{s[key]=true;});
  }
  card('extraShot','Extra Shot','Coffee fires 18% faster.',4,null,()=>s.interval=Math.max(160,round(s.interval*.82)));
  card('darkRoast','Dark Roast','Coffee deals +1 damage per splash.',4,null,()=>s.damage++);
  card('longPour','Long Pour','Coffee flies 25% farther.',3,null,()=>s.range=round(s.range*1.25));
  unlock('dadJoke','unlockJoke','Dad Joke','Blast nearby Bills with a punchline and make them stagger.');
  card('louderGroan','Louder Groan','Dad Joke hits a wider crowd 8% sooner for +1 damage.',4,'dadJoke',()=>{
    s.jokeRadius=round(s.jokeRadius*1.2); s.jokeMs=Math.max(1000,round(s.jokeMs*.92)); s.jokeDamage++;
  });
  unlock('wordNo','unlockNo','The Word “No.”','A teal shockwave shoves nearby Bills away and deals light damage.');
  card('firmBoundaries','Firm Boundaries','Shove harder and farther. Ranks 2 and 4 add +1 damage.',4,'wordNo',r=>{
    s.noRadius=round(s.noRadius*1.22); s.noPush=round(s.noPush*1.35); if (!(r%2)) s.noDamage++;
  });
  unlock('remote','unlockRemote','The TV Remote','Throw at the nearest Bill. Hits on the way out and back.');
  card('universalRemote','Universal Remote','+1 damage and 15% more range. Throw faster at ranks 1 and 3. Add a remote at 2 and 4.',4,'remote',r=>{
    s.remoteDamage++; s.remoteRange=round(s.remoteRange*1.15);
    if (r%2) s.remoteMs=round(s.remoteMs*.95); else s.remoteCount++;
  });
  unlock('spreadsheet','unlockSheet','Spreadsheet','Orbiting cells damage every Bill they touch.');
  card('moreColumns','More Columns','Add a cell, +1 damage and a wider orbit.',4,'spreadsheet',()=>{
    s.sheetCount++; s.sheetDamage++; s.sheetRadius=round(s.sheetRadius*1.1);
  });
  unlock('podcast','unlockPodcast','Podcast at 2x','Fire a piercing wave in the direction you walk.');
  card('playbackSpeed','Playback Speed','Fire 15% faster for +1 damage and pierce one more Bill.',4,'podcast',()=>{
    s.podMs=Math.max(450,round(s.podMs*.85)); s.podDamage++; s.pierce++;
  });
  card('comfyShoes','Comfortable Shoes','Move 14% faster with arch support.',3,null,()=>s.speed=round(s.speed*1.14));
  card('goodSleep',"Good Night’s Sleep",'All weapons fire 14% faster.',3,null,()=>s.cd*=.86);
  card('readingGlasses','Reading Glasses','Pull in gems from 35% farther away.',3,null,()=>s.magnet=round(s.magnet*1.35));

  function eligible(c) {return ranks[c.id]<c.max && (!c.needs || s[c.needs]);}
  function take(c) {if (eligible(c)) c.apply(++ranks[c.id]);}
  // Weapon level 1 is the unlock. Coffee has three independent tracks.
  function give(key,n) {
    if (!(n>=1)) return;
    if (key==='sheet') key='spreadsheet';
    const first=weapons[key];
    if (first) take(first);
    for (const c of pool) {
      const target=c.id===key ? n : first && c.needs===key ? n-1 :
        (key==='coffeeSplash'||key==='coffee') && pool.indexOf(c)<3 ? n-1 : 0;
      while (ranks[c.id]<target && eligible(c)) take(c);
    }
  }
  if (params.get('weapons')==='all'||params.get('diag')==='1') {
    give('coffeeSplash',5);
    for (const key in weapons) give(key,5);
  }
  for (const item of (params.get('give')||'').split(',')) {
    const [id,n='1']=item.split(':');
    give(id,Math.floor(Number(n)));
  }
  // Step 6: repeatable local rewards after the final ranked card.
  s.score=0;
  const rewards=[
    {name:'Desk Salad',text:'Recover 2 HP.',apply:()=>s.hp=Math.min(s.maxHp||OFFICE.player.hp,s.hp+2)},
    {name:'Signing Bonus',text:'Bank 500 bonus points this run.',apply:()=>s.score+=500}
  ];
  const picks=[];
  let savedPicks;
  function save(out,choosing){
    out.ranks=ranks;
    out.picks=choosing?picks.map(c=>c.id||c.name):[];
  }
  function validRanks(ranks){
    return pool.every(c=>Number.isInteger(ranks[c.id])&&ranks[c.id]>=0&&ranks[c.id]<=c.max);
  }
  function restore(s){
    for(const c of pool)ranks[c.id]=s.ranks[c.id];
    savedPicks=s.picks;
  }
  function deal(buttons,reroll=false) {
    const choices=pool.filter(eligible);
    const maxed=!choices.length;
    if (maxed) choices.push(...rewards);
    if(reroll){
      const fresh=choices.filter(c=>!picks.includes(c));
      if(fresh.length>=3)choices.splice(0,choices.length,...fresh);
    }
    const starter=c=>c.max===1 && c!==weapons.wordNo;
    const first=!Object.keys(weapons).some(key=>s[key]) && choices.some(starter);
    picks.length=0;
    buttons.forEach((button,i)=>{
      button.disabled=button.hidden=!choices.length;
      if (!choices.length) return;
      const options=first && !i ? choices.filter(starter) : choices;
      const prior=savedPicks?.[i];
      const c=(prior&&choices.find(c=>(c.id||c.name)===prior))||options[Math.floor(Math.random()*options.length)];
      choices.splice(choices.indexOf(c),1); picks.push(c);
      button.firstChild.textContent=c.name;
      button.querySelector('small').textContent=maxed ? c.text : (c.max===1 ? first&&!i?'Good first pick':'New weapon' :
        'Rank '+(ranks[c.id]+1)+'/'+c.max)+' · '+c.text;
    });
    savedPicks=null;
    return picks.length;
  }
  function upgrade(){
    const choices=pool.filter(eligible);
    if(choices.length){
      const c=choices[Math.floor(Math.random()*choices.length)];
      take(c);
      return c.name+' · '+ranks[c.id]+'/'+c.max;
    }
    const bonuses=OFFICE.loot.seniority;
    const bonus=bonuses[Math.floor(Math.random()*bonuses.length)];
    if(bonus.damage)s.seniorityDmg=(s.seniorityDmg||1)*(1+bonus.damage);
    if(bonus.maxHp){
      s.maxHp+=bonus.maxHp;
      s.hp=Math.min(s.maxHp,s.hp+bonus.heal);
    }
    return bonus.name+' · Seniority';
  }
  return {save,restore,validRanks,clearPicks(){picks.length=0;},deal,upgrade,pick:i=>picks[i].id ? take(picks[i]) : picks[i].apply()};
};
