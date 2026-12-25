// 3D leaderboard. Its own Supabase table (scores_3d), separate from the 2D boards.
// Plain fetch(), no library. Scores that don't post wait on this device and retry next visit.
window.officeBoard=(()=>{
  const TABLE='scores_3d',NAME_KEY='ms-player-name',PENDING_KEY='ms3d-board-pending-v1',MINE_KEY='ms3d-board-last-v1';
  let loading=null;
  function script(src){
    return new Promise((ok,fail)=>{
      const s=document.createElement('script');
      s.onload=ok;s.onerror=fail;s.src=src;document.head.append(s);
    });
  }
  // The 2D game's public config and name filter. Both are tiny data files.
  async function ready(){
    loading||=(async()=>{
      if(!window.LEADERBOARD)await script('../../src/data/leaderboard.js?v=496');
      if(!window.nameOk)await script('../../src/data/name-filter.js?v=496').catch(()=>{});
    })().catch(e=>{loading=null;throw e;});
    return loading;
  }
  const headers=()=>{
    const k=LEADERBOARD.supabaseAnonKey,h={apikey:k,'Content-Type':'application/json'};
    if(!String(k).startsWith('sb_'))h.Authorization='Bearer '+k;
    return h;
  };
  const json=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key)||'')??fallback;}catch{return fallback;}};
  const save=(key,value)=>{try{localStorage.setItem(key,JSON.stringify(value));}catch{}};
  const clean=raw=>String(raw||'').replace(/[<>"'`\\]/g,'').replace(/\s+/g,' ').trim().slice(0,16);
  const savedName=()=>{try{return localStorage.getItem(NAME_KEY)||'';}catch{return '';}};
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const shown=name=>!window.nameOk||window.nameOk(name)?name:(window.NAME_FILTER?.replacement||'Anonymous');

  async function post(entry){
    try{
      const res=await fetch(LEADERBOARD.supabaseUrl+'/rest/v1/'+TABLE,{
        method:'POST',headers:{...headers(),Prefer:'return=minimal'},
        body:JSON.stringify({name:entry.name,score:entry.score,age:entry.age,start_age:40,character:'officeWorker',version:'3D'})
      });
      return {ok:res.ok,offline:false};
    }catch{return {ok:false,offline:true};}
  }
  // Post one finished shift. Resolves to {ok, reason}. A refused or offline score is kept for a retry.
  async function submit(name,score,age){
    name=clean(name);
    if(!name)return {ok:false,reason:'Type a name first.'};
    if(window.nameOk&&!window.nameOk(name))return {ok:false,reason:'Pick a different name.'};
    score=Math.round(score);age=+(+age).toFixed(1);
    if(!(score>=0&&score<=5e6&&age>=40&&age<=200))return {ok:false,reason:'This score cannot be posted.'};
    try{localStorage.setItem(NAME_KEY,name);}catch{}
    try{await ready();}catch{return {ok:false,reason:'Offline. Try again in a moment.'};}
    const res=await post({name,score,age});
    if(res.ok){save(MINE_KEY,{name,score});return {ok:true};}
    if(res.offline){
      const list=json(PENDING_KEY,[]);
      if(!list.some(p=>p.name===name&&p.score===score))list.push({name,score,age});
      save(PENDING_KEY,list.slice(-10));
    }
    return {ok:false,reason:res.offline?'Offline. Try again in a moment.':'The board turned this score away.'};
  }
  // Quietly re-send anything that went offline.
  async function retry(){
    const list=json(PENDING_KEY,[]);
    if(!list.length)return;
    try{await ready();}catch{return;}
    const keep=[];
    for(const p of list){const res=await post(p);if(!res.ok&&res.offline)keep.push(p);}
    save(PENDING_KEY,keep);
  }
  setTimeout(retry,8000);

  async function top(){
    await ready();
    const url=LEADERBOARD.supabaseUrl+'/rest/v1/'+TABLE+'?select=name,score,age,created_at&order=score.desc&limit=300';
    const res=await fetch(url,{headers:headers(),cache:'no-store'});
    if(!res.ok)throw new Error('HTTP '+res.status);
    const seen=new Set();
    return (await res.json()).filter(r=>{
      const key=String(r.name||'').trim().toLowerCase();
      if(seen.has(key))return false;
      seen.add(key);return true;
    });
  }
  // Draw the board into an element. Rows matching the last posted score are marked.
  async function render(el,best){
    el.innerHTML='<p class="board-note">Loading scores…</p>';
    let rows;
    try{rows=await top();}
    catch{
      el.innerHTML='<p class="board-note">Couldn’t load the scores just now.</p><button class="btn secondary" type="button">Try again</button>';
      el.querySelector('button').onclick=()=>render(el,best);return;
    }
    const mine=json(MINE_KEY,null);
    const body=rows.length?rows.slice(0,100).map((r,i)=>{
      const me=mine&&r.name===mine.name&&Number(r.score)===Number(mine.score);
      return `<div class="stub-row${me?' total':''}" role="row"><span>${i+1}. ${esc(shown(r.name))}</span><b>${Number(r.score).toLocaleString()} · ${Number(r.age).toFixed(1)}</b></div>`;
    }).join(''):'<p class="board-note">No scores yet. Be the first.</p>';
    el.innerHTML=`<p class="board-note">Office shifts, each player’s best. Score · age.${best?' Your best here: '+Number(best).toLocaleString()+'.':''}</p>${body}`;
  }
  return {submit,render,savedName,clean};
})();
