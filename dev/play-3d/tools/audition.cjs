// Run from dev/play-3d with a local repo server. Requires Playwright and Chrome.
const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
  for(const style of ['snap','beat','wave']){
   const page=await browser.newPage({viewport:{width:640,height:540}});
   const errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
   await page.route(/supabase|goatcounter|gc\.zgo/,r=>r.abort());
   await page.addInitScript(()=>{
     const raf=window.requestAnimationFrame.bind(window);
     window.requestAnimationFrame=cb=>{
       if(cb.name==='loop'&&window.PLAY){window.stepOffice=cb;return 1}
       return raf(cb);
     };
   });
   await page.goto((process.env.OFFICE_URL||'http://127.0.0.1:8347/dev/play-3d/')+'?lab=1&hero=artie&q=phone&seed=1216&nostats=1&save=fresh&title=0&bosses=0&pack='+style);
   await page.waitForFunction(()=>window.stepOffice);
   const dir=(process.env.TMPDIR||'/tmp')+'/office-'+style;
   fs.mkdirSync(dir,{recursive:true});
   for(let i=0;i<48;i++){
     const jpg=await page.evaluate(i=>{
       if(!i){window.time=performance.now();PLAY.D.noEvents=true;PLAY.hero.need=1000;PLAY.rehearsal.replay(6)}
       stepOffice(time+=1000/30);
       return PLAY.renderer.domElement.toDataURL('image/jpeg',.95).split(',')[1];
     },i);
     fs.writeFileSync(dir+'/'+i+'.jpg',Buffer.from(jpg,'base64'));
   }
   const result=await page.evaluate(()=>[PLAY.hero.xp,PLAY.rehearsal.events.filter(e=>e.type==='bank').length,PLAY.seconds]);
   console.log(style,dir,result,errors);assert.deepEqual(errors,[]);assert.deepEqual(result.slice(0,2),[6,6]);
   const crowded=await page.evaluate(()=>{
     const before=PLAY.hero.xp;
     PLAY.rehearsal.replay(180);
     for(let i=0;i<68;i++){if(i===7)PLAY.rehearsal.replay(12);stepOffice(time+=1000/30)}
     return PLAY.hero.xp-before;
   });
   console.log('repeated pack',crowded);assert.equal(crowded,192);
   const overflow=await page.evaluate(()=>{
     const before=PLAY.hero.xp;
     PLAY.hero.need=1e5;
     PLAY.rehearsal.replay(OFFICE.spawn.max+37);
     for(let i=0;i<50;i++)stepOffice(time+=1000/30);
     return [PLAY.hero.xp-before,OFFICE.spawn.max+37];
   });
   console.log('at capacity',overflow);assert.equal(overflow[0],overflow[1]);
   assert.deepEqual(errors,[]);await page.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
