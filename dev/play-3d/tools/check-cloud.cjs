// Exercise save decisions without sending a player file or using a network.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync(require.resolve('../office-cloud.js'),'utf8');
const meta='midlife_survivors_3d_save_v1',link='ms3d.sync.1',shift='midlife_survivors_3d_active_run_v1';
let remote,requests=0,user='one';
const db={
  auth:{getSession:async()=>({data:{session:{user:{id:user}}}})},
  from(table){
    assert.equal(table,'office_saves');
    let patch,insert=false;
    const where={};
    return {select(){return this;},eq(k,v){where[k]=v;return this;},
      update(v){patch=v;return this;},insert(v){insert=true;patch=v;return this;},
      async maybeSingle(){
        requests++;
        if(patch){
          if(insert&&remote||!insert&&where.revision!==remote.revision)return {data:null};
          remote=JSON.parse(JSON.stringify({...patch,updated_at:new Date().toISOString()}));
        }
        return {data:remote};
      }};
  }
};
function device(coins){
  const store=new Map(),get=k=>JSON.parse(store.get(k)||'null'),put=(k,v)=>store.set(k,JSON.stringify(v));
  put(meta,{runsPlayed:1,coins,ranks:{},achievements:{},unlockedDecades:[40],settings3d:{coins}});
  const mock={localStorage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)},
    location:{reload(){}},setTimeout:()=>1,clearTimeout(){},document:{addEventListener(){}},window:{addEventListener(){}}};
  const c=vm.runInNewContext(source+'\nofficeCloud',mock)(async()=>db);
  c.start(s=>!!s.hero,()=>{});
  async function review(){
    const controls={};
    await c.review({isConnected:true},db,{id:user},()=>{},(label,act)=>{controls[label]=act;return {};},()=>{});
    return controls;
  }
  return {store,get,put,review,dirty:mock.window.officeDirty,flush:c.flush,status:c.status,retry:c.retry};
}
(async()=>{
  const mac=device(42),phone=device(5);
  mac.put(shift,{hero:{level:7}});mac.put('ms3d.fusion.v1.roast',1);
  mac.dirty();await mac.flush();assert.equal(requests,0);
  await (await mac.review())['Turn on backup']();
  assert.equal(remote.revision,1);
  assert.equal(mac.status().linked,true);
  assert.equal(mac.status().retry,false);
  const auth=db.auth.getSession;
  db.auth.getSession=async()=>{throw Error('offline');};
  mac.dirty();
  await mac.flush();
  assert.equal(mac.status().retry,true);
  assert.equal(remote.revision,1);
  db.auth.getSession=auth;
  await mac.retry();
  assert.equal(mac.status().retry,false);
  assert.equal(remote.revision,2);
  assert.equal(remote.snapshot.career.settings3d,undefined);
  const download=(await phone.review())['Continue from cloud'];
  await download();assert.equal(phone.get(meta).coins,5);
  await download();assert.equal(phone.get(meta).coins,42);
  assert.equal(phone.get(meta).settings3d.coins,5);
  assert.equal(phone.get(shift).hero.level,7);
  assert.equal(phone.get('ms3d.fusion.v1.roast'),1);
  mac.store.delete(shift);mac.dirty();await mac.flush();assert.equal(remote.revision,3);
  phone.dirty();await phone.flush();assert.equal(phone.get(link).dirty,true);
  assert.equal(remote.snapshot.run,null);
  assert.equal(phone.status().retry,false);
  await phone.retry();assert.equal(remote.revision,3);
  user='two';mac.dirty();await mac.flush();assert.equal(remote.revision,3);
  assert.equal(mac.status().retry,false);
  assert.equal(mac.get(link).dirty,true);
  console.log('Cloud opt-in, restore, conflict, account isolation and device preferences passed.');
})().catch(e=>{console.error(e);process.exitCode=1;});
