// node dev/play-3d/tools/check-enemy-band.cjs
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
global.window=global;
for(const f of ['../../../src/data/music','../../../src/beat','../data','../boss-data','../villains','../enemy-band'])require(f);
const ui={matchMedia:()=>({matches:false})};
vm.runInNewContext(fs.readFileSync(__dirname+'/../ui.js','utf8'),ui);
const prefs=settings3d=>ui.shiftPreferences(new URLSearchParams(),{settings3d});
assert.equal(prefs({}).music,'band');
assert.equal(prefs({music:'songs'}).music,'songs');

const B=MUSIC.band,st=60/B.bpm/4;
Beat.set(0,B.bpm,B.key);
const guests=['leafPile','gutterClog','lawnMower','taxNotice','haggler'];
const regulars=[...new Set([...OFFICE.spawn.waves.flatMap(w=>w.mix.map(([k])=>k)),...VILLAINS_3D.all,...guests])];
function take(cast,retire=false){
  const notes=[],accents=[],quiet=[],mix={};
  const param=()=>({setValueAtTime(v){this.v=v;},exponentialRampToValueAtTime(v){this.v=v;},linearRampToValueAtTime(){}});
  const ctx={createPeriodicWave:(_,wave)=>Array.from(wave),createGain:()=>({gain:param(),connect(){}}),
    createOscillator:()=>({frequency:param(),setPeriodicWave(w){this.wave=w;},connect(g){return g;},
      start(t){notes.push([t/st,this.frequency.v,this.wave]);},stop(t){assert.ok(Number.isFinite(t));}})};
  const step=createEnemyBand(ctx,{},B,B.files,(_,out,file,t,r)=>{assert.ok(file&&r>0);accents.push([t/st,file,r]);});
  for(let n=0;n<64;n++){
    const live=n<32;
    const lead=step(n,n*st,live||retire?cast:cast.map(b=>({...b,dying:true})),retire&&!live,mix);
    if(mix.quiet)quiet.push(n);
    if(live)assert.equal(lead,cast.some(b=>b.isBoss));
  }
  assert(notes.every(([n,hz])=>Number.isInteger(n)&&n<=40&&hz>0&&Number.isFinite(hz)));
  return {riff:notes.filter(([n])=>n<32),end:notes.filter(([n])=>n>=32),accents,quiet};
}
for(const [kinds,isBoss] of [[regulars,false],[OFFICE.bosses.built,true]]){
  const riffs=new Set(),endings=new Set();
  for(const kind of kinds){
    const {riff,end}=take([{kind,isBoss}],kind==='goldWatch');
    assert.ok(riff.length>=4&&end.length>0,kind);
    riffs.add(JSON.stringify(riff));endings.add(JSON.stringify(end));
  }
  assert.equal(riffs.size,kinds.length);
  assert.equal(endings.size,kinds.length);
}
const crowd=n=>take(Array.from({length:n},()=>({kind:'bill'})));
assert.deepEqual(crowd(1).riff,crowd(300).riff,'one Bill melody at every size');
assert.ok(crowd(8).accents.length>crowd(7).accents.length);
assert.ok(crowd(20).accents.length>crowd(19).accents.length);
assert.deepEqual(crowd(20),crowd(300),'percussion is capped');
assert.deepEqual(crowd(7).quiet,[]);
assert.deepEqual(crowd(20).quiet,Array.from({length:12},(_,i)=>32+i));
const party=guard=>take([{kind:'holidayParty',isBoss:true,guard},{kind:'partyGuest'}]);
assert.ok(party(.25).riff.length>party(0).riff.length,'conga follows the shield');
const full=take(regulars.map(kind=>({kind})));
for(let n=0;n<32;n++)assert.ok(full.riff.filter(([i])=>i===n).length<=3);
assert.ok(full.end.length<=3);
console.log('Office Band:',regulars.length,'minor parts,',OFFICE.bosses.built.length,'boss leads, distinct endings and bounded crowd voices.');
