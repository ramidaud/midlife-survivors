// The two games share the same Supabase login. Only 2D owns the cloud
// row. Importing reads its career fields and never loads an active run.
window.officeTransfer=(()=>{
  let code=null,clientPromise;
  if(location.hash.startsWith('#office=')){
    code=new URLSearchParams(location.hash.slice(1)).get('office');
    history.replaceState(null,'',location.pathname+location.search);
  }
  function script(src){
    return new Promise((resolve,reject)=>{
      const s=document.createElement('script');
      s.onload=resolve;s.onerror=reject;s.src=src;document.head.append(s);
    });
  }
  async function client(){
    if(!clientPromise)clientPromise=(async()=>{
      if(!window.ACCOUNT)await script('../../src/data/account.js?v=496');
      if(!window.LEADERBOARD)await script('../../src/data/leaderboard.js?v=496');
      if(!window.supabase)await script(ACCOUNT.lib);
      return supabase.createClient(LEADERBOARD.supabaseUrl,LEADERBOARD.supabaseAnonKey,{
        auth:{flowType:'pkce',storageKey:'ms-auth',persistSession:true,autoRefreshToken:true,detectSessionInUrl:false}
      });
    })().catch(e=>{clientPromise=null;throw e;});
    return clientPromise;
  }
  const backup=window.officeCloud?.(client);
  function open(body,career,refresh,sync=false){
    if(!career?.canTransfer)return;
    if(code)try{sync=sessionStorage.getItem('ms3d-target')==='cloud';sessionStorage.removeItem('ms3d-target');}catch{}
    if(sync)document.querySelector('#sheet-h').textContent='3D cloud save';
    const local=!sync&&career.local2d();
    let returningPlayer=false;
    try{returningPlayer=!!localStorage.getItem('ms-auth');}catch{}
    const add=(tag,text,style='')=>{
      const el=document.createElement(tag);
      el.textContent=text;el.className=style;body.append(el);return el;
    };
    function button(text,act,style='secondary'){
      const el=add('button',text,'btn '+style);
      el.onclick=async()=>{
        if(el.disabled)return;
        el.disabled=true;
        try{await act();}catch(e){failed(e);}
        finally{el.disabled=false;}
      };
      return el;
    }
    function status(text){
      body.replaceChildren();
      add('p',text).setAttribute('role','status');
    }
    function failed(e){
      if(!body.isConnected)return;
      if(e.message==='owner')return status('This 3D career already has a different 2D account. Use the original account or another browser profile.');
      if(e.message==='storage')return status('Could not save on this device. Check available storage and try again.');
      home('Could not open that file. Check your connection or sign in again.');
    }
    function preview(data,user){
      if(!body.isConnected)return;
      if(!data||typeof data!=='object'||Array.isArray(data)||!Object.keys(data).length)
        return home('No 2D career found. Open the original game on the device you played on and check your save.');
      const before=career.latest(),after=career.transfer(data,user?.id);
      if(!after)throw Error('storage');
      status(user?'2D cloud file · '+(user.email||'Signed in'):'2D file on this device');
      const table=add('table','');
      const rows=[
        ['Career','Now','After'],
        ['401(k)',m=>m.coins.toLocaleString()+'k'],
        ['Shop ranks',m=>META_SHOP.reduce((n,i)=>n+(m.ranks[i.id]||0),0)],
        ['Achievements',m=>Object.keys(m.achievements.unlocked).length],
        ['Best score',m=>m.bestScore.toLocaleString()],
        ['Oldest age',m=>Math.floor(m.bestAge)],
        ['Shifts',m=>m.runsPlayed]
      ];
      for(const [label,get,last] of rows){
        const row=table.insertRow();
        for(const value of last?[label,get,last]:[label,get(before),get(after)])row.insertCell().textContent=value;
      }
      add('p','Keep higher records and unlocks. Balances never add together. Both saved shifts stay separate. Turn on 3D backup separately in File.');
      button('Import to 3D',async()=>{
        if(user){
          const {data}=await (await client()).auth.getSession();
          if(data.session?.user.id!==user.id)throw Error('changed');
        }
        if(!body.isConnected)return;
        if(JSON.stringify(before)!==JSON.stringify(career.latest()))return home('Your 3D file changed. Review it again.');
        try{if(!career.transfer(data,user?.id,true))throw Error('storage');}
        catch(e){throw Error(e.message==='owner'?'owner':'storage');}
        refresh();
        status('Progress imported. Your 2D save is unchanged. Close this file to play.');
        button('Done',()=>document.querySelector('#sheet-close').click(),'primary');
      },'primary');
      button('Back',()=>home());
    }
    async function cloud(returning=false){
      status('Checking your Google sign-in…');
      const db=await client();
      if(!body.isConnected)return;
      if(returning&&code){
        const token=code;code=null;
        if(token==='cancelled')return home('Sign-in cancelled.');
        const {error}=await db.auth.exchangeCodeForSession(token);
        if(error)throw error;
      }
      const {data:{session},error}=await db.auth.getSession();
      if(error)throw error;
      if(!body.isConnected)return;
      if(!session){
        if(returning||returningPlayer){
          returningPlayer=false;
          return home('Sign in again in the same browser.');
        }
        if(!ACCOUNT.providers.google)throw Error('disabled');
        sessionStorage.setItem('ms3d-target',sync?'cloud':'import');
        sessionStorage.setItem('ms3d-google-return',String(Date.now()+600000));
        const {error}=await db.auth.signInWithOAuth({provider:'google',options:{redirectTo:location.origin+'/'}});
        if(error){sessionStorage.removeItem('ms3d-google-return');throw error;}
        return;
      }
      const result=await db.auth.getUser();
      if(result.error||!result.data.user)throw Error('session');
      const user=result.data.user;
      if(!body.isConnected)return;
      if(sync)return backup.review(body,db,user,add,button,status);
      const file=await db.from(ACCOUNT.table).select('meta').eq('user_id',user.id).maybeSingle();
      if(file.error)throw file.error;
      if(body.isConnected)preview(file.data?.meta?.save,user);
    }
    function home(msg){
      status(msg||(sync?'Take your career, weapon mastery and active shift to another device.':'Bring your 2D achievements, shop upgrades, 401(k) and best records into this browser.'));
      button(returningPlayer?'Review Google save':'Continue with Google',()=>cloud(),'primary');
      if(local)button('Review this device’s 2D file',()=>preview(local));
      if(sync)return add('p','Your original 2D cloud file stays separate.','foot');
      add('p','Use the same Google account as the original game. You can review the changes before importing. Your 2D save stays intact.','foot');
    }
    if(code)cloud(true).catch(failed);
    else if(sync&&returningPlayer)cloud().catch(failed);
    else home();
  }
  return ()=>({open,backup});
})();
