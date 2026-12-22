const assert=require('node:assert/strict');
global.window=global;
for(const file of ['upgrades','loadout'])require('node:vm').runInThisContext(require('node:fs').readFileSync(__dirname+'/../../../src/data/'+file+'.js','utf8'));
for(const f of ['data','cards','benefits'])require('../'+f);
let last=[],empty=0,narrow=0;
for(let seed=1;seed<=100;seed++){
  let s=seed;
  Math.random=()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296);
  const hero={hp:12,maxHp:12,interval:650,speed:230,damage:1};
  const deck=createDeck(hero,new URLSearchParams());
  const cards=Array.from({length:3},()=>({firstChild:{},querySelector(){return {}}}));
  let final=0;
  for(let level=2;level<=80;level++){
    const n=deck.deal(cards);
    if(!n)empty++;
    if(level<=60&&n<3)narrow++;
    const state={};deck.save(state,true);
    const i=Math.floor(Math.random()*n);
    if(state.picks[i] in state.ranks)final=level;
    deck.pick(i);deck.clearPicks();
  }
  last.push(final);
}
assert.equal(empty,0);assert.equal(narrow,0);
let need=OFFICE.level.first,total=0;
for(let i=1;i<60;i++){total+=need;need=Math.round(need*OFFICE.level.growth)+OFFICE.level.step}
console.log({seeds:100,empty,narrow,lastRanked:[Math.min(...last),Math.max(...last)],xpTo60:total});

// A preview explains the proposed rank, without applying it. Saved draws
// make the assertions independent of the weights in the live deck.
function preview(give,id){
  const hero={hp:12,maxHp:12,interval:650,speed:230,damage:1};
  const deck=createDeck(hero,new URLSearchParams({give}));
  const snapshot={};deck.save(snapshot,true);snapshot.picks=[id];
  deck.restore(snapshot);
  const button={firstChild:{},querySelector:()=>({})};
  deck.deal([button]);
  const before=JSON.stringify([hero,snapshot.ranks]);
  const offer=deck.previewAt(0);
  assert.equal(offer.id,id);
  assert.equal(button.firstChild.textContent,offer.title);
  assert.equal(JSON.stringify([hero,snapshot.ranks]),before);
  assert.equal(deck.previewAt(1),null);
  return offer;
}
assert.match(preview('','unlockChair').hint,/2 upgrades.*Comfortable Shoes/);
assert.match(preview('chair:2,comfyShoes','wd40').hint,/Ready to evolve/);
assert.match(preview('chair:3','comfyShoes').hint,/Executive Swivel.*Ready to evolve/);
assert.match(preview('chair:3,comfyShoes','evoSwivel').hint,/Rolling Office Chair/);
assert.match(preview('darkRoast','darkRoast').rank,/2\/4/);
assert.equal(preview('','goodSleep').type,'Passive');
assert.equal(preview('','unlockToner').type,'New weapon');
