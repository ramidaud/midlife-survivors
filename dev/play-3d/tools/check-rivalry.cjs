const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const store=new Map();
const env={URLSearchParams,GAME_VERSION:{build:491},
  localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)}};
const {officeChallenge,rivalryLink,OFFICE_HEADS}=vm.runInNewContext(
  ['living','rivalry'].map(id=>fs.readFileSync(require.resolve('../'+id),'utf8')).join('\n')+
  '\n;({officeChallenge,rivalryLink,OFFICE_HEADS})',env);
const from=query=>officeChallenge(new URLSearchParams(query));
assert.equal(from('wing=it'),null);
assert.equal(from('rival=unknown'),null);
const cfg=new URLSearchParams('rival=accounts&speed=10&hero=coach&age=64&risk=1&save=career&rush=1');
const match=officeChallenge(cfg);
assert.equal(cfg.get('hero'),'artie');
assert.equal(cfg.get('save'),'fresh');
assert.equal(cfg.get('kit'),'afterdark');
for(const key of ['rush','risk','age','speed'])assert.ok(!cfg.has(key));
function simulate(m,fps){
  m.reset();
  const wave=[],draw=Array.from({length:16},()=>m.random());
  m.ready=true;
  for(let i=0;i<=fps*55;i++)m.waves(i/fps,(...b)=>wave.push(b));
  assert.ok(wave.length>=100);
  return {draw,wave};
}
for(const head of OFFICE_HEADS){
  const link=rivalryLink(head,true,11320),m=from(link);
  assert.equal(m.target,11320);
  assert.equal(m.head.id,head.id);
  assert.deepEqual(simulate(m,30),simulate(m,60));
  assert.deepEqual(simulate(from(link),120),simulate(m,30));
}
assert.notDeepEqual(simulate(match,30),simulate(from('rival=it'),30));
const run={seconds:12.34,dealt:1300,taken:4};
assert.equal(match.finish(false,run).song,null);
assert.equal(store.size,0);
function clear(r,labels=[]){
  match.reset();
  for(const label of labels)match.traps.add(label);
  return match.finish(true,r);
}
assert.equal(clear(run,['rack','rack']).song,'clear');
assert.equal(clear({...run,seconds:11}).song,'record');
assert.equal(clear(run,['rack','spill']).song,'double');
assert.equal(clear({...run,taken:0}).song,'perfect');
assert.equal(match.best.ms,11000);
assert.equal(match.finish(true,{seconds:1}).ms,12340);
assert.equal(from('rival=accounts').best.ms,11000);
assert.equal(from('rival=it').best,undefined);
env.localStorage.setItem=env.localStorage.getItem=()=>{throw Error('unavailable');};
const blocked=from('rival=hr');
assert.equal(blocked.finish(true,run).record,true);
assert.equal(blocked.temporary,true);
assert.equal(blocked.best.dealt,1300);
console.log('Rival links, seeded waves, badges, bests, retries, interrupted runs and blocked storage passed.');
