// Retry only the game's local asset reads. A fresh URL bypasses a cached
// gateway response as well as a failed entry in the three.js loader cache.
async function officeRead(url,read,wait=ms=>new Promise(r=>setTimeout(r,ms))){
  for(let n=0;;n++){
    const path=n?url+(url.includes('?')?'&':'?')+'retry='+n:url;
    try{return await read(path);}
    catch(e){
      const status=e?.target?.status??e?.status;
      const transient=status===0||status===408||status===429||status>=500||
        !status&&(e?.type==='error'||e instanceof TypeError);
      if(n>=2||!transient)throw e;
      await wait(n===0?280:960);
    }
  }
}
function officeLoader(loader,limit=Infinity){
  const load=loader.loadAsync.bind(loader);
  // Bound simultaneous GLB downloads and decodes. Hand the slot directly
  // to the next caller so large crowds cannot starve the active hero.
  const queue=[];
  let running=0;
  loader.loadAsync=async(url,onProgress)=>{
    if(running>=limit)await new Promise(resolve=>queue.push(resolve));
    else running++;
    try{return await officeRead(url,path=>load(path,onProgress));}
    finally{if(queue.length)queue.shift()();else running--;}
  };
  return loader;
}
function officeFetch(url){
  return officeRead(url,async path=>{
    const response=await fetch(path);
    if(!response.ok)throw Object.assign(new Error('Office asset '+response.status),{status:response.status});
    return response;
  });
}
