// Exercise the real 3D deck, upgrade cues, boss warnings and motion/mute settings.
const assert=require('node:assert/strict');
global.window=global;
for(const file of ['upgrades','loadout'])require('node:vm').runInThisContext(require('node:fs').readFileSync(__dirname+'/../../../src/data/'+file+'.js','utf8'));
global.document={hidden:false,querySelector:()=>null};
for(const file of ['../../../src/data/music','../../../src/beat','../data','../cards','../encore'])require(file);
const B=MUSIC.band;
Beat.set(0,B.bpm,B.key);
const notes=[],rings=[],bits=[],stamps=[];
const param=()=>({setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(v){this.v=v;}});
const ac={state:'running',currentTime:0,createGain:()=>({gain:param(),connect(){}}),
  createOscillator:()=>({frequency:param(),connect(g){return g;},stop(){},start(t){notes.push([t,this.frequency.v]);}})};
const heard=[];
const effects={ac,combat:{room:{},weapon(k,t){heard.push([k,t]);return true;},stamp(t){stamps.push(t);}},fragment(){}};
const prefs={sound:true,motion:false,combat:true},hero={clock:1,interval:650,damage:1},bosses={};
let deck;
const encore=createOfficeEncore({hero,bosses,prefs,effects,getDeck:()=>deck,
  power:{pulse(...p){rings.push(p);}},bits:{emit(...p){bits.push(p);}}});
function play(){
  for(let i=0;i<60;i++){encore.tick();ac.currentTime+=1/60;}
}
const weapons=['coffee','dadJoke','wordNo','remote','spreadsheet','podcast','casserole','phones','chair','replyAll','ooo','sticky','thermo','cooler','toner'];
const riffs=new Set();
for(const key of weapons){
  notes.length=rings.length=bits.length=0;
  encore.reset();
  // A real gift card takes the last rank of this weapon.
  const give=key==='coffee'?'darkRoast:3':key+':4';
  deck=createDeck({interval:650,damage:1},new URLSearchParams({give}));
  const card=deck.bonusChoices().find(c=>key==='coffee'?c.id==='darkRoast':c.needs===key);
  assert.ok(card,key);
  deck.listen(encore.upgrade);
  assert.equal(deck.maxed(key),false);
  deck.redeem(card);play();
  assert.equal(deck.maxed(key),true);
  assert.equal(notes.length,10,key);
  assert.equal(rings.length,2);
  assert.equal(bits.length,12);
  riffs.add(notes.map(n=>n[1]).join(','));
  const save={};deck.save(save,false);
  deck=createDeck({},new URLSearchParams());
  deck.restore(save);
  assert.equal(deck.maxed(key),true);
  for(let i=0;i<300;i++)assert.ok(encore.impact(key,1,2));
  assert.equal(rings.length,3,'one contact pulse for an entire volley');
}
assert.equal(riffs.size,weapons.length);
const partners=['goodSleep','readingGlasses','comfyShoes','comfyShoes','readingGlasses','goodSleep','mealPrep','cardigan','comfyShoes','bifocals','lumbar','fitnessTracker','multivitamin','mealPrep','bifocals'];
const evos=new Set();
for(const [i,key] of weapons.entries()){
  encore.reset();notes.length=0;
  const give=key==='coffee'?'extraShot,darkRoast':key+':3';
  deck=createDeck({interval:650,speed:230,damage:1},new URLSearchParams({give}));
  assert.equal(deck.bonusChoices().some(c=>c.evolution),false);
  deck.give(partners[i],1);
  const card=deck.bonusChoices()[0];
  assert.equal(card.needs,key);
  assert.ok(card.evolution);
  const buttons=Array.from({length:3},()=>({firstChild:{},querySelector(){return {};}}));
  for(const reroll of [false,true]){
    deck.deal(buttons,reroll);
    assert.ok(buttons.some(b=>b.firstChild.textContent===card.name));
  }
  deck.listen(encore.upgrade);
  deck.redeem(card);play();play();
  assert.equal(deck.evolved(key),card.name);
  assert.equal(notes.length,15,key+' plays seven paired notes and a bass accent');
  evos.add(card.id);
  deck.redeem(card);play();
  assert.equal(notes.length,15,'no double redemption');
  for(let j=0;j<300;j++)encore.impact(key,1,2);
  assert.equal(heard.length,i+1,'one sound per volley');
  assert.equal(heard.at(-1)[0],key);
  effects.voice={until:ac.currentTime+4};play();play();encore.impact(key,1,2);
  assert.equal(heard.length,i+1,'voice has priority');
  effects.voice=null;
}
assert.equal(evos.size,UPGRADES.filter(c=>c.isEvolution).length+2);
encore.reset();
deck=createDeck({interval:650,damage:1},new URLSearchParams({give:'extraShot,darkRoast,goodSleep,evoColdBrew,phones:3,cardigan,evoDnd,podcast:3,evoBingeMode'}));
heard.length=0;
for(let j=0;j<200;j++)for(const k of ['coffee','phones','pod'])encore.impact(k,1,2);
assert.deepEqual(heard.map(h=>h[0]),['coffee','phones'],'a shield can cut through a volley, capped at two');
play();
encore.impact('pod',1,2);
assert.equal(heard.at(-1)[0],'podcast');
encore.reset();
notes.length=0;
bosses.active='performanceReview';
bosses.telegraph={state:'telegraph',t:0,dur:.65};
for(let i=0;i<40;i++){
  bosses.telegraph.t=i/60;encore.tick();ac.currentTime+=1/60;
}
assert.equal(stamps.length,4);
assert.equal(notes.length,8);
notes.length=0;
bosses.active='goldWatch';
bosses.telegraph={state:'telegraph',kind:'minuteHand',t:0,dur:.8};
for(let i=0;i<48;i++){
  bosses.telegraph.t=i/60;encore.tick();ac.currentTime+=1/60;
}
assert.equal(notes.length,10);
assert.ok(notes[8][0]-notes[6][0]<notes[2][0]-notes[0][0]);
notes.length=0;
Object.assign(bosses,{active:'holidayParty',boss:{},style:{shielded:true},telegraph:null});
play();bosses.style.shielded=false;play();play();
assert.equal(notes.length,8,'one four-note response when the shield breaks');
notes.length=rings.length=bits.length=0;
prefs.motion=true;prefs.sound=false;
encore.upgrade('coffee',true);play();
prefs.sound=true;play();
assert.equal(notes.length+rings.length+bits.length,0);
encore.upgrade('coffee',false);play();
assert.equal(notes.length,2);
assert.equal(rings.length,0);
console.log('15 evolutions, distinct final ranks, saved ranks, crowd impact limit, stamps, watch, shield, mute and reduced motion passed.');
