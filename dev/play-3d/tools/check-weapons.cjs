// Run with node from any directory. Compare each legal pick with the live 2D
// card data without loading Phaser or a renderer.
const assert=require('node:assert/strict');
const path=require('node:path');
const vm=require('node:vm');
const fs=require('node:fs');
const env=vm.createContext({window:{},THREE:{Vector3:class {}}});
// Dec 15: loadout.js adds the seven loadout weapons' cards to the 2D pool.
for (const file of ['../data','../cards','../weapons','../../../src/data/weapons','../../../src/data/upgrades','../../../src/data/loadout']) {
  vm.runInContext(fs.readFileSync(path.join(__dirname,file+'.js'),'utf8'),env);
}
const {createDeck,createWeapons,WEAPONS:w,UPGRADES,LOADOUT,loadoutResetStats}=env.window;
env.OFFICE=env.window.OFFICE;env.WEAPONS=w;
const newHero=()=>({speed:230,interval:650,damage:1,x:0,z:0});
const buttons=Array.from({length:3},()=>({firstChild:{},querySelector(){return this;}}));
const names={interval:'fireEveryMs',jokeMs:'jokeEveryMs',remoteMs:'remoteEveryMs',
  podMs:'podEveryMs',pierce:'podPierce',cd:'cooldownMult',magnet:'magnetRadius',spreadsheet:'sheet',
  casMs:'casEveryMs',phonesMs:'phonesRechargeMs',chairMs:'chairEveryMs',replyMs:'replyEveryMs',
  thermoMs:'thermoEveryMs',thermoFreezeMs:'thermoFreezeMs'};
// 3D-only bookkeeping, not a card stat.
const skip=new Set(['boundariesPulse','casLife','jokeAnnounce','regenAt','shieldAt','regen','cardigan']);
// The 16 original cards plus each loadout weapon's unlock and upgrade plus the shared evolution cards.
const loadoutCards=['unlockCasserole','secondHelping','unlockPhones','activeNoise','unlockChair','wd40',
  'unlockReplyAll','ccEveryone','unlockOoo','extendedLeave','unlockSticky','bulkPack','unlockThermo','crankAc','multivitamin','mealPrep','cardigan','lumbar','fitnessTracker','bifocals'];
const cards=UPGRADES.slice(0,16).concat(loadoutCards.map(id=>UPGRADES.find(c=>c.id===id)),UPGRADES.filter(c=>c.isEvolution));
// The 3D office adds two exclusive tracks. Extend the reference deck only
// here so the shared weapons are still checked against actual 2D values.
for(const [key,unlock,name,id,upgrade] of [
  ['cooler','unlockCooler','Water Cooler Talk','bigJug','Bigger Jug'],
  ['toner','unlockToner','Toner Cartridge','extraCapacity','High-Yield Cartridge']
]){
  cards.push({id:unlock,maxRank:1,name,when:s=>!s[key],apply:s=>{s[key]=true;}});
  cards.push({id,maxRank:4,name:upgrade,when:s=>s[key]&&!(s[id]>=4),apply:s=>{
    s[id]=(s[id]||0)+1;
    const prefix=key==='cooler'?'cool':key;
    s[prefix+'Radius']=Math.round(s[prefix+'Radius']*1.15);
    s[prefix+'Life']*=1.15;s[prefix+'Damage']++;
    s[prefix+'Ms']=Math.round(s[prefix+'Ms']*.92);
    if(key==='cooler'){s.coolHp+=6;s.coolGush++;}
  }});
}
cards.push({id:'evoGossip',name:'EVOLVE: Office Gossip',isEvolution:true,
  when:s=>s.cooler&&s.bigJug>=2&&s.hasMealPrep&&!s.officeGossip,apply:s=>{s.officeGossip=true;}},
  {id:'evoBlackout',name:'EVOLVE: Blackout',isEvolution:true,
  when:s=>s.toner&&s.extraCapacity>=2&&s.hasBifocals&&!s.blackout,apply:s=>{s.blackout=true;}});
assert.ok(cards.every(Boolean));
// Six weapons in hand, Coffee included (LOADOUT.weaponSlots).
const held=s=>1+['dadJoke','wordNo','remote','sheet','podcast','casserole','phones','chair','replyAll','ooo','sticky','thermo','cooler','toner'].filter(k=>s[k]).length;
const unlocks=new Set(cards.filter(c=>c.maxRank===1&&!c.isEvolution).map(c=>c.id));
function title(c) {
  if(c.isEvolution)return c.name.slice(8);
  return c.id==='unlockNo'?'The Word “No.”':c.name.replace('Unlock: ','').replaceAll("'",'’');
}
for (let trial=0;trial<100;trial++) {
  const h=newHero(), d=createDeck(h,new URLSearchParams());
  const s={score:0,x:0,z:0,speed:230,fireEveryMs:w.coffeeSplash.fireEveryMs,damage:w.coffeeSplash.damage,
    range:w.coffeeSplash.range,jokeEveryMs:w.dadJoke.fireEveryMs,jokeRadius:w.dadJoke.radius,
    jokeDamage:w.dadJoke.damage,noRadius:w.wordNo.radius,noPush:w.wordNo.pushPx,noDamage:w.wordNo.damage,
    remoteEveryMs:w.remote.fireEveryMs,remoteRange:w.remote.range,remoteDamage:w.remote.damage,remoteCount:1,
    sheetCount:w.spreadsheet.count,sheetRadius:w.spreadsheet.radius,sheetDamage:w.spreadsheet.damage,
    podEveryMs:w.podcast.fireEveryMs,podDamage:w.podcast.damage,podPierce:w.podcast.pierce,cooldownMult:1,magnetRadius:110};
  loadoutResetStats(s,0);
  Object.assign(s,{coolMs:6500,coolRadius:125,coolDamage:1,coolLife:6,coolGush:3,coolHp:12,
    tonerMs:5800,tonerRadius:100,tonerDamage:1,tonerLife:4.5});
  let picks=0,evolved=0;
  while (picks<60 && d.deal(buttons)) {
    const legal=cards.filter(c=>c.when(s)&&!(unlocks.has(c.id)&&held(s)>=LOADOUT.weaponSlots));
    if(!legal.length)break;
    const shown=buttons.filter(b=>!b.disabled);
    assert.equal(shown.length,3);
    for(const b of shown.slice(legal.length))assert.match(b.firstChild.textContent,/^(Desk Salad|Signing Bonus)$/);
    const options=shown.slice(0,legal.length).map(b=>legal.find(c=>title(c)===b.firstChild.textContent));
    assert.equal(options.length,Math.min(3,legal.length));
    assert.ok(options.every(Boolean),JSON.stringify([picks,buttons.map(b=>b.firstChild.textContent),legal.map(title)]));
    assert.equal(new Set(options).size,options.length);
    if (!picks) assert.match(options[0].id,/^unlock(Joke|Sheet|Remote|Podcast|Chair|ReplyAll|Sticky)$/);
    const i=(trial+picks++)%options.length;
    if(legal.some(c=>c.isEvolution))assert.ok(options.some(c=>c.isEvolution));
    if(options[i].isEvolution)evolved++;
    options[i].apply(s);d.pick(i);
    assert.equal(h.regen*1000,s.regenMs);assert.equal(h.cardigan*1000,s.cardiganMs);
    for (const id of Object.keys(h)) if (!skip.has(id)) assert.equal(h[id],s[names[id]||id],id);
  }
  assert.ok(picks-evolved===53||picks-evolved===54); // Lumbar has two ranks. Other passives have three.
  for(let i=0;i<60;i++){
    assert.equal(d.deal(buttons),3);
    assert.ok(buttons.some(b=>['Reading Glasses','Long Pour','Dark Roast'].includes(b.firstChild.textContent)));
    d.pick(0);
  }
}

function simulate(give,targets,frames,walking=false,hidden=false,mods={}) {
  const h=newHero(),hits=[];
  createDeck(h,new URLSearchParams({give}));
  h.hp=8;h.maxHp=12;h.walking=walking; h.face=0;
  const bills=targets.map(([x,z])=>({x,z,isBoss:hidden,offscreen:hidden,born:0,radius:.22,size:1,hp:100}));
  env.createWeaponFX=()=>({fire(){},tick(){},hit(k){hits.push(k);}});
  env.createMoreWeapons=()=>({tick(){},draw(){},reset(){},absorb:()=>false});
  const sim=createWeapons({move(){},gates:[],legendary:{mods}},null,h,bills,bills.slice(),{},{});
  for (let i=0;i<frames;i++) sim.tick(1/60,bills[0],false);
  return {h,hits,bills};
}
assert.equal(simulate('dadJoke:2',[[1,0]],90,false,true).bills[0].hp,100,'offscreen boss resists even a direct hit');
const remote=simulate('dadJoke:2,remote:1',[[2,0]],100);
assert.equal(remote.h.jokeDamage,3);
assert.equal(remote.h.remoteDamage,2);
assert.equal(remote.h.remoteCount,1);
assert.equal(remote.hits.filter(k=>k==='remote').length,2);
const pod=simulate('podcast:1',[[1,0],[0,1],[0,2],[0,3],[0,4]],90,true);
assert.equal(pod.hits.filter(k=>k==='pod').length,3);
assert.equal(pod.bills[3].hp,98);
assert.equal(pod.bills[4].hp,100);
const joke=simulate('dadJoke:1',[[1,0],[2,0]],55);
assert.equal(joke.bills[0].stagger,.24);
assert.equal(joke.bills[0].sx,70/80);
assert.equal(joke.bills[1].stagger,0);
const brew=simulate('darkRoast:2,goodSleep,evoColdBrew',[[2,0],[2.7,0],[3.4,0],[4.1,0]],43);
assert.deepEqual(brew.bills.map(b=>b.hp),[96,96,96,100],'a single center shot pierces three targets');
const boundary=simulate('wordNo:3,comfyShoes,evoBoundaries',[],280);
assert.equal(boundary.h.hp,9,'second pulse heals');
const storm=simulate('dadJoke:3,readingGlasses,evoPunStorm',[[1,0]],55);
assert.equal(storm.bills[0].stagger,.32);
const binge=simulate('podcast:3,goodSleep,evoBingeMode',[[0,2],[.62,2],[-.62,2]],60,true);
assert.equal(binge.hits.filter(k=>k==='pod').length,3,'three lanes');
const espresso=simulate('darkRoast:2,goodSleep,evoColdBrew',[[2,0],[2.7,0],[3.4,0],[4.1,0]],43,false,false,{coffee:2});
assert.ok(espresso.bills.at(-1).hp<100,'Espresso pierces the fourth Bill');
const encore=simulate('dadJoke:3,readingGlasses,evoPunStorm',[[1,0]],91,false,false,{dadJoke:2});
assert.equal(encore.hits.filter(k=>k==='joke').length,2);
const sick=simulate('wordNo:3,comfyShoes,evoBoundaries',[],280,false,false,{wordNo:2});
assert.equal(sick.h.hp,10);
const surround=simulate('podcast:3,goodSleep,evoBingeMode',[[0,2],[0,-2]],60,true,false,{podcast:1});
assert.ok(surround.bills[1].hp<100);
console.log('100 full decks (with the loadout weapons and six-slot hands) match shared 2D cards and the two 3D tracks. Remote return, directed pierce and stagger passed.');

// Every weapon belongs in a legal six, including combinations without coffee.
const tools=['coffee','dadJoke','wordNo','remote','spreadsheet','podcast','casserole','phones',
  'chair','replyAll','ooo','sticky','thermo','cooler','toner'];
for(let offset=0;offset<tools.length;offset++){
  const six=Array.from({length:6},(_,i)=>tools[(i+offset)%tools.length]);
  const build=evolved=>{
    const h=newHero(),d=createDeck(h,new URLSearchParams('give=coffee:4,toner:4'),null,
      six.map(key=>({key,evolved})));
    for(const key of tools){
      assert.equal(key==='coffee'?!h.skipCoffee:!!h[key],six.includes(key),key);
      assert.equal(!!d.evolved(key),six.includes(key)&&evolved,key);
    }
    return d.loadout().levels;
  };
  assert.deepEqual(build(true),build(false));
}
