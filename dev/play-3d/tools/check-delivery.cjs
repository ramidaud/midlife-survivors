const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {officeRead,officeLoader}=vm.runInNewContext(fs.readFileSync(require.resolve('../delivery'),'utf8')+
  '\n({officeRead,officeLoader})',{TypeError});
(async()=>{
  const reads=[],waits=[];
  const out=await officeRead('model.glb?v=42',async path=>{
    reads.push(path);
    if(reads.length===1)throw {target:{status:503}};
    if(reads.length===2)throw new TypeError('offline');
    return 'ok';
  },n=>waits.push(n));
  assert.equal(out,'ok');assert.deepEqual(waits,[280,960]);
  assert.deepEqual(reads,['model.glb?v=42','model.glb?v=42&retry=1','model.glb?v=42&retry=2']);
  for(const [e,n] of [[{status:404},1],[new SyntaxError('broken file'),1],[{status:408},3],[{type:'error'},3]]){
    let calls=0;
    await assert.rejects(officeRead('x',async()=>{calls++;throw e;},()=>{}),cause=>cause===e);
    assert.equal(calls,n);
  }
  const model=officeLoader({name:'scene',async loadAsync(path,f){return this.name+f(path);}});
  assert.equal(await model.loadAsync('a',s=>' '+s),'scene a');
  let active=0,peak=0;
  const mobile=officeLoader({async loadAsync(id){
    peak=Math.max(peak,++active);
    await new Promise(setImmediate);active--;
    if(id==='bad')throw {status:404};
    return id;
  }},3);
  const models=await Promise.allSettled(['a','b','bad','c','d','e','f'].map(id=>mobile.loadAsync(id)));
  assert.equal(peak,3);assert.equal(active,0);
  assert.equal(models[2].status,'rejected');
  assert.equal(models.at(-1).value,'f','failed downloads release the next slot');
  console.log('Transient failures retried twice, permanent failures surfaced and loader binding preserved.');
})().catch(e=>{console.error(e);process.exitCode=1;});
