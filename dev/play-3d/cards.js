// Step 4. Self-contained subset of src/data/upgrades.js. Keep pixel rounding
// between ranks, then convert only at the physics boundary.
window.createDeck=function(hero,params,meta,practiceKit) {
  const s=hero, round=Math.round;
  Object.assign(s,{boundariesPulse:0,range:OFFICE.coffee.range,magnet:OFFICE.gem.radius,cd:1,
    jokeMs:2200,jokeRadius:130,jokeDamage:2,noRadius:140,noPush:110,noDamage:1,
    remoteMs:1900,remoteRange:300,remoteDamage:2,remoteCount:1,
    sheetCount:2,sheetRadius:78,sheetDamage:1,podMs:1400,podDamage:2,pierce:3});
  // Dec 15: the seven loadout weapons, starting numbers in data.js (OFFICE.loadout).
  const L=OFFICE.loadout;
  Object.assign(s,{casMs:L.casserole.every,casRadius:L.casserole.radius,casDamage:L.casserole.damage,casLife:L.casserole.life/1000,
    phonesMs:L.headphones.recharge,phonesPopRadius:L.headphones.popRadius,phonesPopDamage:L.headphones.popDamage,
    chairMs:L.chair.every,chairSpeed:L.chair.speed,chairDamage:L.chair.damage,
    replyMs:L.replyAll.every,replyChains:L.replyAll.chains,replyDamage:L.replyAll.damage,
    oooRadius:L.ooo.radius,oooSlow:L.ooo.slow,
    stickyEveryMs:L.sticky.every,stickyCount:L.sticky.count,stickyMs:L.sticky.stick,stickyDamage:L.sticky.damage,
    thermoMs:L.thermo.every,thermoRadius:L.thermo.radius,thermoFreezeMs:L.thermo.freeze,thermoDamage:L.thermo.damage,
    coolMs:L.cooler.every,coolRadius:L.cooler.radius,coolDamage:L.cooler.damage,coolLife:L.cooler.life/1000,coolGush:L.cooler.gushDamage,coolHp:L.cooler.hp,
    tonerMs:L.toner.every,tonerRadius:L.toner.radius,tonerDamage:L.toner.damage,tonerLife:L.toner.life/1000});
  if(meta)applyBenefits(s,meta);
  const pool=[], ranks=Object.create(null), weapons=Object.create(null);
  function card(id,name,text,max,needs,apply) {
    ranks[id]=0;
    const c={id,name,text,max,needs,apply};
    pool.push(c);
    return c;
  }
  function unlock(key,id,title,text) {
    // The title preview and punch-in share a hero. Clear preview ownership
    // before checking the six-slot limit on the new deck.
    delete s[key];
    weapons[key]=card(id,title,text,1,null,()=>{s[key]=true; if (key==='dadJoke') s.jokeAnnounce=true;});
  }
  card('extraShot','Extra Shot','Coffee fires 18% faster.',4,null,()=>s.interval=Math.max(160,round(s.interval*.82)));
  card('darkRoast','Dark Roast','Coffee deals +1 damage per splash.',4,null,()=>s.damage++);
  card('longPour','Long Pour','Coffee flies 25% farther.',3,null,()=>s.range=round(s.range*1.25));
  unlock('dadJoke','unlockJoke','Dad Joke','Blast nearby Bills with a punchline and make them stagger.');
  card('louderGroan','Louder Groan','Dad Joke hits a wider crowd 8% sooner for +1 damage.',4,'dadJoke',()=>{
    s.jokeRadius=round(s.jokeRadius*1.2); s.jokeMs=Math.max(1000,round(s.jokeMs*.92)); s.jokeDamage++; s.jokeAnnounce=true;
  });
  unlock('wordNo','unlockNo','The Word “No.”','A teal shockwave shoves nearby Bills away and deals light damage.');
  card('firmBoundaries','Firm Boundaries','Shove harder and farther. Ranks 2 and 4 add +1 damage.',4,'wordNo',r=>{
    s.noRadius=round(s.noRadius*1.22); s.noPush=round(s.noPush*1.35); if (!(r%2)) s.noDamage++;
  });
  const ben=s.who==='coldWarCowboy';
  unlock('remote','unlockRemote',ben?'The Floppy Disk':'The TV Remote','Throw at the nearest Bill. Hits on the way out and back.');
  card('universalRemote',ben?'Bigger Disk Drive':'Universal Remote',ben?'+1 damage and 15% more range. Throw faster at ranks 1 and 3. Add a floppy at 2 and 4.':'+1 damage and 15% more range. Throw faster at ranks 1 and 3. Add a remote at 2 and 4.',4,'remote',r=>{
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
  // Dec 15: the loadout weapons (src/data/loadout.js).
  const mult=(v,k,min=0)=>Math.max(min,round(v*k));
  unlock('casserole','unlockCasserole',"Mom’s Spaghetti",'Drops a bowl of spaghetti. It burns Bills that walk in, and standing in it heals you.');
  card('secondHelping','Second Helping','A bigger bowl, +1 damage, and it comes out 10% sooner.',4,'casserole',()=>{
    s.casRadius=mult(s.casRadius,1.15); s.casDamage++; s.casMs=mult(s.casMs,.9,2000);
  });
  unlock('phones','unlockPhones','Noise-Cancelling Headphones','A bubble blocks the next hit, then pops in a wave that hurts everything nearby. It recharges.');
  card('activeNoise','Active Noise Cancelling','Recharges 15% faster. The pop is wider and hits +2 harder.',4,'phones',()=>{
    s.phonesMs=mult(s.phonesMs,.85,4000); s.phonesPopRadius=mult(s.phonesPopRadius,1.12); s.phonesPopDamage+=2;
  });
  unlock('chair','unlockChair','Rolling Office Chair','Launches a chair at the nearest Bill. It bowls through everything in its path.');
  card('wd40','WD-40 the Wheels','The chair rolls 20% faster and farther, +1 damage, and launches 8% sooner.',4,'chair',()=>{
    s.chairSpeed=mult(s.chairSpeed,1.2); s.chairDamage++; s.chairMs=mult(s.chairMs,.92,900);
  });
  unlock('replyAll','unlockReplyAll','Reply-All Storm','An email zaps the nearest Bill, then jumps to 3 more.');
  card('ccEveryone','CC Everyone','Jumps to 1 more Bill, +1 damage, and sends 8% sooner.',4,'replyAll',()=>{
    s.replyChains++; s.replyDamage++; s.replyMs=mult(s.replyMs,.92,800);
  });
  unlock('ooo','unlockOoo','Out-of-Office Reply','An “Away” field around you. Bills inside move at about half speed.');
  card('extendedLeave','Extended Leave','The field is 15% wider and slows a little more.',4,'ooo',()=>{
    s.oooRadius=mult(s.oooRadius,1.15); s.oooSlow=Math.max(.3,s.oooSlow-.05);
  });
  unlock('sticky','unlockSticky','Sticky Notes','Leaves notes on the floor. A Bill that steps on one gets stuck, then it pops.');
  card('bulkPack','Bulk Pack','One more note per drop, +1 damage, and notes hold Bills longer.',4,'sticky',()=>{
    s.stickyCount++; s.stickyDamage++; s.stickyMs=mult(s.stickyMs,1.15);
  });
  unlock('thermo','unlockThermo','Thermostat Wars','Someone cranked the AC. A cold snap freezes everything near you.');
  card('crankAc','Crank It to 62','The cold snap is 15% wider, freezes 20% longer, and comes 8% sooner.',4,'thermo',()=>{
    s.thermoRadius=mult(s.thermoRadius,1.15); s.thermoFreezeMs=mult(s.thermoFreezeMs,1.2); s.thermoMs=mult(s.thermoMs,.92,3000);
  });
  unlock('cooler','unlockCooler','Water Cooler Talk','Plants a water cooler. Bills wander over to gossip, slow down and get soaked. It gushes when the break is over. A speech bubble over a Bill means it is stuck gossiping.');
  card('bigJug','Bigger Jug','The gossip circle is 15% wider and lasts 15% longer. It has more HP, +1 damage, and a new cooler 8% sooner.',4,'cooler',()=>{
    s.coolRadius=mult(s.coolRadius,1.15); s.coolLife*=1.15; s.coolHp+=6; s.coolDamage++; s.coolGush++; s.coolMs=mult(s.coolMs,.92,3000);
  });
  unlock('toner','unlockToner','Toner Cartridge','Lobs a cartridge that bursts into a black cloud. Bills inside stumble around it, slow down, and leave little black footprints everywhere. An ink drop over a Bill means it is stained.');
  card('extraCapacity','High-Yield Cartridge','The cloud is 15% wider and lingers 15% longer. +1 damage, and you lob one 8% sooner.',4,'toner',()=>{
    s.tonerRadius=mult(s.tonerRadius,1.15); s.tonerLife*=1.15; s.tonerDamage++; s.tonerMs=mult(s.tonerMs,.92,2500);
  });
  const late=new Set(pool.slice(pool.findIndex(c=>c.id==='unlockCasserole')).map(c=>c.id));
  card('comfyShoes','Comfortable Shoes','Move 14% faster with arch support.',3,null,()=>s.speed=round(s.speed*1.14));
  card('goodSleep',"Good Night’s Sleep",'All weapons fire 14% faster.',3,null,()=>s.cd*=.86);
  card('readingGlasses','Reading Glasses','Pull in gems from 35% farther away.',3,null,()=>s.magnet=round(s.magnet*1.35));

  const tuning=OFFICE.balance;
  Object.assign(s,{regen:0,regenAt:0,foodMult:1,cardigan:0,shieldAt:0,armor:0,dodge:0,crit:0});
  function passive(id,name,text,max,apply){
    late.add(id);
    card(id,name,text,max,null,apply);
  }
  passive('multivitamin','Multivitamin','Recover 1 HP every 20, 15 or 10 seconds.',3,r=>{
    s.regen=tuning.regen[r-1];s.regenAt=(s.clock||0)+s.regen;
  });
  passive('mealPrep','Meal Prep Sunday','Meals heal 50% more per rank.',3,r=>s.foodMult=1+tuning.meal*r);
  passive('cardigan','Cardigan','Block a hit every 30, 25 or 20 seconds.',3,r=>s.cardigan=tuning.cardigan[r-1]);
  passive('lumbar','Lumbar Support','Take 1 less damage per hit, down to 1.',2,r=>s.armor=r);
  passive('fitnessTracker','Fitness Tracker','Add an 8% chance to dodge.',3,r=>s.dodge=tuning.chance*r);
  passive('bifocals','Bifocals','Add an 8% chance to deal double damage.',3,r=>s.crit=tuning.chance*r);

  // Hands full (src/data/loadout.js weaponSlots): Coffee plus five more, so a run can't hold them all.
  const slotsMax=L.slots;
  const custom=Array.isArray(practiceKit)&&practiceKit.length===6&&
    new Set(practiceKit.map(p=>p.key)).size===6&&practiceKit.every(p=>p.key==='coffee'||weapons[p.key]);
  if(custom&&!practiceKit.some(p=>p.key==='coffee'))s.skipCoffee=true;
  else delete s.skipCoffee;
  const held=()=>Number(!s.skipCoffee)+Object.keys(weapons).filter(k=>s[k]).length;
  const isUnlock=c=>c.max===1&&!c.needs&&Object.values(weapons).includes(c);
  const passives=pool.slice(pool.findIndex(c=>c.id==='comfyShoes'));
  // The 2D cards own the unlock checks, numbers and names. Translate the
  // handful of different stat names here. Two upgrades exclude the unlock.
  const recipes={
    evoColdBrew:   ['coffee','coffeeRank','goodSleep','hasSleep','coldBrew'],
    evoPunStorm:   ['dadJoke','jokeRank','readingGlasses','hasGlasses','punStorm'],
    evoBoundaries: ['wordNo','noRank','comfyShoes','hasShoes','healthyBoundaries'],
    evoSmartTv:    ['remote','remoteRank','comfyShoes','hasShoes','smartTv'],
    evoPivotTable: ['spreadsheet','sheetRank','readingGlasses','hasGlasses','pivotTable'],
    evoBingeMode:  ['podcast','podRank','goodSleep','hasSleep','bingeMode'],
    evoPotluck:    ['casserole','casRank','mealPrep','hasMealPrep','potluck'],
    evoDnd:        ['phones','phonesRank','cardigan','hasCardigan','dnd'],
    evoSwivel:     ['chair','chairRank','comfyShoes','hasShoes','swivel'],
    evoMemo:       ['replyAll','replyRank','bifocals','hasBifocals','memo'],
    evoSabbatical: ['ooo','oooRank','lumbar','hasLumbar','sabbatical'],
    evoPostItWall: ['sticky','stickyRank','fitnessTracker','hasTracker','postItWall'],
    evoPolarVortex:['thermo','thermoRank','multivitamin','hasVitamin','polarVortex'],
    evoGossip:['cooler','coolRank','mealPrep','hasMealPrep','officeGossip'],
    evoBlackout:['toner','tonerRank','bifocals','hasBifocals','blackout']
  };
  const aliases={fireEveryMs:'interval',jokeEveryMs:'jokeMs',remoteEveryMs:'remoteMs',
    podPierce:'pierce',phonesRechargeMs:'phonesMs'};
  const evos=new Map();
  // These weapons only exist in the 3D office. Keep the shared 2D deck untouched.
  const local=[
    {id:'evoGossip',isEvolution:true,name:'EVOLVE: Office Gossip',
      text:'A bigger crowd gets pulled in. A broken jug leaves a puddle you can electrify.',
      when:s=>s.cooler&&s.coolRank>=2&&s.hasMealPrep&&!s.officeGossip,
      apply:s=>{s.officeGossip=true;}},
    {id:'evoBlackout',isEvolution:true,name:'EVOLVE: Blackout',
      text:'The blast blinds Bills. Their ink trails burst again after they leave the cloud.',
      when:s=>s.toner&&s.tonerRank>=2&&s.hasBifocals&&!s.blackout,
      apply:s=>{s.blackout=true;}}
  ];
  for(const def of (window.UPGRADES||[]).concat(local)){
    if(!def.isEvolution)continue;
    const [key,counter,passive,has,flag]=recipes[def.id];
    delete s[flag];
    const upgrades=key==='coffee'?pool.slice(0,3):pool.filter(c=>c.needs===key&&!c.evolution);
    const count=()=>upgrades.reduce((sum,c)=>sum+ranks[c.id],0);
    const ready=()=>def.when({[key]:s[key],sheet:s.spreadsheet,[counter]:count(),
      [has]:!!ranks[passive],[flag]:!!s[flag]});
    const description=def.text.split(': ').at(-1);
    const c=card(def.id,def.name.slice('EVOLVE: '.length),description[0].toUpperCase()+description.slice(1),1,key,()=>{
      // Isolate 2D bookkeeping. The 3D deck owns its own perk ranks.
      const stats=Object.create(s);
      stats.perkRanks={};
      for(const [src,dst] of Object.entries(aliases))stats[src]=s[dst];
      def.apply(stats);
      for(const [k,value] of Object.entries(stats))if(k!=='perkRanks')s[aliases[k]||k]=value;
    });
    Object.assign(c,{evolution:def,flag,ready,count,passive});
    evos.set(key,c);
    late.add(c.id);
  }
  function eligible(c) {
    if(c.evolution)return !ranks[c.id]&&c.ready();
    if(!ranks[c.id] && passives.includes(c) && passives.filter(p=>ranks[p.id]).length>=L.passiveSlots)return false;
    return ranks[c.id]<c.max && (!c.needs || s[c.needs]) && !(isUnlock(c) && held()>=slotsMax && !allowAll);}
  function take(c) {if (eligible(c)) c.apply(++ranks[c.id]);}
  // Weapon level 1 is the unlock. Coffee has three independent tracks.
  function give(key,n) {
    if (!(n>=1)) return;
    if (key==='sheet') key='spreadsheet';
    const first=weapons[key];
    if (first) take(first);
    for (const c of pool) {
      const target=c.id===key ? n : first && c.needs===key && !c.evolution ? n-1 :
        (key==='coffeeSplash'||key==='coffee') && pool.indexOf(c)<3 ? n-1 : 0;
      while (ranks[c.id]<target && eligible(c)) take(c);
    }
  }
  // ?weapons=all is a dev switch and ignores the six-slot limit. ?diag=1 keeps the original
  // five, so the iPhone gate still compares like with like.
  let allowAll=params.get('weapons')==='all';
  if (allowAll||params.get('diag')==='1') {
    give('coffeeSplash',5);
    for (const key of allowAll?Object.keys(weapons):['dadJoke','wordNo','remote','spreadsheet','podcast']) give(key,5);
  }
  allowAll=false;
  // Same ranks and passives on both sides of a lab comparison.
  // Only the evolution and its mutation change. Never patch a live hero.
  if(custom){
    for(const {key} of practiceKit){
      if(key==='coffee'){give('darkRoast',2);give('extraShot',2);}
      else give(key,3);
      give(evos.get(key).passive,1);
    }
    for(const {key,evolved} of practiceKit)if(evolved)give(evos.get(key).id,1);
  }else for (const item of (params.get('give')||'').split(',')) {
    const [id,n='1']=item.split(':');
    give(id,Math.floor(Number(n)));
  }
  // Step 6: repeatable local rewards after the final ranked card.
  s.score=0;
  const rewards=[
    {name:'Desk Salad',text:'Recover 2 HP.',apply:()=>s.hp=Math.min(s.maxHp||OFFICE.player.hp,s.hp+2)},
    {name:'Signing Bonus',text:'Bank 500 bonus points this run.',apply:()=>s.score+=500}
  ];
  // Permanent room for small improvements to owned equipment after the last rank.
  const overtime=[
    {name:'Dark Roast',text:'Coffee deals 1 more damage.',apply:()=>s.damage++},
    {name:'Long Pour',text:'Add 8 pixels to coffee range.',apply:()=>s.range+=8},
    {name:'Reading Glasses',text:'Pull gems from 5 pixels farther.',apply:()=>s.magnet+=5}
  ];
  function extended(){
    return overtime.filter((c,i)=>i<2||ranks.readingGlasses);
  }
  function bonusChoices(){
    const own=pool.filter(c=>eligible(c)&&!isUnlock(c)&&(c.needs||ranks[c.id]||pool.indexOf(c)<3));
    return own.length?own.sort((a,b)=>Number(!!b.evolution)-Number(!!a.evolution)):extended();
  }
  const picks=[];
  let savedPicks;
  function save(out,choosing){
    out.ranks=ranks;
    out.picks=choosing?picks.map(c=>c.id||c.name):[];
  }
  function validRanks(ranks){
    // Cards added later (Dec 15 loadout weapons) are simply unranked in an older save.
    return pool.every(c=>ranks[c.id]===undefined&&late.has(c.id)||Number.isInteger(ranks[c.id])&&ranks[c.id]>=0&&ranks[c.id]<=c.max);
  }
  function restore(s){
    for(const c of pool)ranks[c.id]=s.ranks[c.id]||0;
    // Damage and cooldowns have already been saved. Never apply them twice.
    for(const c of evos.values())if(ranks[c.id])hero[c.flag]=true;
    savedPicks=s.picks;
  }
  // Dec 16: each hero's favorite weapons (data.js heroStyles) come up more often. Coffee means Coffee's own three upgrades.
  function favorite(c){
    const fav=(OFFICE.heroStyles[s.who]||{}).favorites||[];
    return fav.some(k=>k==='coffee'?pool.indexOf(c)<3:c===weapons[k]||c.needs===k);
  }
  function weighted(list){
    const w=OFFICE.heroStyles.favoriteWeight||1, weight=c=>favorite(c)?w:1;
    let r=Math.random()*list.reduce((t,c)=>t+weight(c),0);
    for(const c of list)if((r-=weight(c))<0)return c;
    return list[list.length-1];
  }
  function deal(buttons,reroll=false) {
    const choices=pool.filter(eligible);
    const maxed=!choices.length;
    if (maxed) choices.push(...extended(),...rewards);
    else if(choices.length<buttons.length){
      // Offer the last ranked cards first. Only fill spare seats, never displace a rank.
      const spare=[...rewards,...extended()].filter(c=>!choices.some(p=>p.name===c.name));
      choices.push(...spare.slice(0,buttons.length-choices.length));
    }
    if(reroll){
      const fresh=choices.filter(c=>c.evolution||!picks.includes(c));
      if(fresh.length>=3)choices.splice(0,choices.length,...fresh);
    }
    // Good first pick: a damage weapon, not a shield, slow or healing one.
    const starter=c=>isUnlock(c) && !['wordNo','phones','ooo','thermo','casserole','cooler','toner'].some(k=>c===weapons[k]);
    const first=!Object.keys(weapons).some(key=>s[key]) && choices.some(starter);
    picks.length=0;
    buttons.forEach((button,i)=>{
      button.disabled=button.hidden=!choices.length;
      if (!choices.length) return;
      const ranked=choices.filter(c=>c.id);
      const ready=ranked.filter(c=>c.evolution);
      const options=first && !i ? choices.filter(starter) : ready.length ? ready : ranked.length ? ranked : choices;
      const prior=savedPicks?.[i];
      const c=(prior&&choices.find(c=>(c.id||c.name)===prior))||weighted(options);
      choices.splice(choices.indexOf(c),1); picks.push(c);
      button.classList?.toggle('evolution',!!c.evolution);
      button.firstChild.textContent=c.name;
      button.querySelector('small').textContent=c.evolution?'EVOLVE · '+c.text:!c.id ? c.text : (c.max===1 ? first&&!i?'Good first pick':'New weapon' :
        'Rank '+(ranks[c.id]+1)+'/'+c.max)+' · '+c.text;
    });
    savedPicks=null;
    return picks.length;
  }
  const track=c=>c.needs||Object.keys(weapons).find(k=>weapons[k]===c)||
    (passives.includes(c)?c.id:'coffee');
  // Only a player choice makes music. Rebuilding a save or equipping a
  // starting loadout silently restores the same final-rank impact effects.
  const tracks=new Map();
  for(const c of pool)if(c.max>1&&!passives.includes(c)){
    const k=track(c);
    if(!tracks.has(k))tracks.set(k,[]);
    tracks.get(k).push(c);
  }
  const evolved=k=>{const c=evos.get(k);return c&&ranks[c.id]?c.name:null;};
  const maxed=k=>!!evolved(k)||tracks.get(k)?.some(c=>ranks[c.id]===c.max)||false;
  function recipe(k){
    const c=evos.get(k);
    if(!c)return '';
    if(evolved(k))return c.name+' · Evolved';
    if(eligible(c))return c.name+' · Ready';
    const missing=[];
    if(c.count()<2)missing.push((2-c.count())+' more upgrade'+(c.count()?'':'s'));
    if(!ranks[c.passive])missing.push(passives.find(p=>p.id===c.passive).name);
    return c.name+' · Needs '+missing.join(' + ');
  }
  let onUpgrade;
  function choose(c){
    if(!c.id)return c.apply();
    if(!eligible(c))return;
    take(c);
    if(!passives.includes(c))onUpgrade?.(track(c),c.max>1&&ranks[c.id]===c.max,c.evolution?.name);
  }
  function loadout(){
    const levels=s.skipCoffee?{}:{coffee:1};
    for(const c of pool)if(ranks[c.id]&&!c.evolution){
      const k=track(c);
      levels[k]=(levels[k]||0)+ranks[c.id];
    }
    return {levels,passives:passives.filter(c=>ranks[c.id])};
  }
  // Describe a possible choice without applying it, rolling a new hand or
  // touching the save. Unlocks do not count as the two weapon upgrades.
  function previewAt(i){
    const c=picks[i];
    if(!c)return null;
    const key=track(c),passive=passives.includes(c),unlock=isUnlock(c);
    const type=c.evolution?'Evolution':!c.id?'Bonus':unlock?'New weapon':passive?'Passive':'Upgrade';
    const rank=c.max>1?' · '+(ranks[c.id]+1)+'/'+c.max:'';
    const result={key,id:c.id,title:c.name,text:c.text,type,rank,hint:''};
    if(c.evolution)result.hint='Evolves '+(weapons[key]?.name||'Coffee Splash')+' this shift.';
    else if(c.id){
      const links=[];
      for(const [weapon,evo] of evos){
        if(evolved(weapon))continue;
        if(passive?evo.passive!==c.id||(weapon!=='coffee'&&!s[weapon]):weapon!==key)continue;
        const need=Math.max(0,2-evo.count()-(passive||unlock?0:1));
        const missing=[];
        if(need)missing.push(need+' upgrade'+(need===1?'':'s'));
        if(!passive&&!ranks[evo.passive])missing.push(passives.find(p=>p.id===evo.passive).name);
        links.push({name:evo.name,missing});
      }
      const next=links.sort((a,b)=>a.missing.length-b.missing.length)[0];
      if(next)result.hint=next.name+' · '+(next.missing.length?'Still needs '+next.missing.join(' + '):'Ready to evolve');
    }
    return result;
  }
  return {loadout,maxed,evolved,recipe,previewAt,listen(fn){onUpgrade=fn;},iconAt:i=>track(picks[i]),bonusChoices,redeem:choose,save,restore,validRanks,clearPicks(){picks.length=0;},deal,give,pick:i=>choose(picks[i])};
};
