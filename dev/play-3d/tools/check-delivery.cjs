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
  console.log('Transient failures retried twice, permanent failures surfaced and loader binding preserved.');
})().catch(e=>{console.error(e);process.exitCode=1;});
