// The 2D account owns player_saves. A 3D snapshot has its own revision,
// and only a title-screen decision may replace a local shift.
function officeCloud(client){
  const own='midlife_survivors_3d_save_v1',shift='midlife_survivors_3d_active_run_v1';
  const link='ms3d.sync.1',table='office_saves',prefix='ms3d.fusion.v1.';
  const ids=['thunderbrew','blackIce','roast','liquidation','dirty','brain','toxic'];
  // Once this device joined the shared career, the career lives in the 2D save file.
  const joined=()=>{try{return !!JSON.parse(localStorage.getItem(own)||'null')?.joinedShared;}catch{return false;}};
  const metaKey=()=>joined()?'midlife_survivors_save_v1':own;
  const read=k=>JSON.parse(localStorage.getItem(k)||'null');
  const put=(k,v)=>v==null?localStorage.removeItem(k):localStorage.setItem(k,JSON.stringify(v));
  let timer,busy=false,warn='',valid,notify=()=>{};
  function snapshot(){
    const career=read(metaKey()),run=read(shift);
    if(!career||run&&!valid(run))throw Error('invalid');
    // Sound, accessibility and device-specific controls belong to this device.
    for(const key of ['settings3d','controls','accessibility'])delete career[key];
    return {v:1,career,run,files:ids.filter(id=>localStorage.getItem(prefix+id)==='1')};
  }
  function label(){
    try{
      const l=read(link);
      return warn||(!l?'Back up or continue a shift':l.dirty?'Save pending':'Saved · '+new Date(l.at).toLocaleString());
    }catch{return 'Device storage unavailable';}
  }
  function status(){
    try{
      const l=read(link);
      if(!l)return {text:'Backup off · Turn it on in File'};
      const transient=warn===message({});
      return {linked:true,busy,retry:!busy&&(transient||!warn&&l.dirty),
        text:busy?'Saving…':warn||label()};
    }catch{return {text:'Device storage unavailable'};}
  }
  async function retry(){
    const state=status();
    if(!state.retry)return;
    // A failed read on a clean device must not turn into a write.
    const linked=read(link);
    warn='';
    if(linked?.dirty)return flush();
    if(linked)return checkRevision(linked);
  }
  function dirty(soon=false){
    try{
      const l=read(link);
      if(!l)return;
      l.dirty=true;l.change=(l.change||0)+1;put(link,l);
      if(soon){clearTimeout(timer);timer=null;}
      if(!timer&&!warn)timer=setTimeout(flush,soon?450:15000);
    }catch{warn='Device storage unavailable';}
  }
  function owner(uid){
    const l=read(link),m=read(metaKey());
    if(!uid||l&&l.uid!==uid||m?.importOwner2d&&m.importOwner2d!==uid)throw Error('identity');
    return l;
  }
  async function publish(db,uid,revision,snap){
    const before=owner(uid);
    const values={snapshot:snap,revision:revision+1};
    const query=revision?db.from(table).update(values).eq('user_id',uid).eq('revision',revision):
      db.from(table).insert({...values,user_id:uid});
    const {data,error}=await query.select('revision,updated_at').maybeSingle();
    if(error&&!['23505','PGRST116'].includes(error.code))throw error;
    if(!data||data.revision!==values.revision)throw Error('conflict');
    const next=owner(uid);
    if(before&&(!next||before.rev!==next.rev))throw Error('conflict');
    const changed=JSON.stringify(snapshot())!==JSON.stringify(snap);
    put(link,{uid,rev:data.revision,at:data.updated_at,dirty:changed});
    warn='';
    if(changed)dirty();
  }
  async function flush(){
    clearTimeout(timer);timer=null;
    if(busy||warn)return;
    busy=true;
    try{
      const l=read(link);
      if(!l?.dirty)return;
      notify();
      const db=await client();
      const {data}=await db.auth.getSession();
      if(data?.session?.user.id!==l.uid)throw Error('identity');
      const current=owner(l.uid);
      if(!current?.dirty||current.rev!==l.rev)return;
      await publish(db,l.uid,l.rev,snapshot());
    }catch(e){warn=message(e);}
    finally{busy=false;notify();}
  }
  function message(e){
    return e.message==='conflict'?'New cloud file · review before saving':
      e.message==='identity'?'Check your Google account':
      e.message==='invalid'?'This checkpoint needs a newer game':
      ['PGRST205','42P01'].includes(e.code)?'Cloud setup pending. Your local save is safe.':
      'Could not sync. Your local save is safe. Retry from File.';
  }
  function restore(row,uid){
    owner(uid);
    const s=row.snapshot,m=s?.career;
    if(s?.v!==1||!Array.isArray(s.files)||!m||!Number.isFinite(m.coins)||!m.ranks||
       !m.achievements||!Array.isArray(m.unlockedDecades)||s.run&&!valid(s.run)||
       m.importOwner2d&&m.importOwner2d!==uid)throw Error('invalid');
    const current=read(metaKey());
    // In the shared file a backup can only add ranks and unlocks. Coins stay as they are now, so spent coins can't come back.
    const career=joined()&&window.CareerMerge?{...CareerMerge.mergeCareers(current,{...m,importedCoins2d:undefined}).save,coins:current.coins}:m; // coins never come back from a backup
    const changes=[[metaKey(),{...career,settings3d:current.settings3d,accessibility:current.accessibility,controls:current.controls}],
      [shift,s.run],[link,{uid,rev:row.revision,at:row.updated_at,dirty:false}]];
    for(const id of ids)if(s.files.includes(id))changes.push([prefix+id,1]);
    const old=changes.map(([k])=>[k,localStorage.getItem(k)]);
    try{for(const [k,v] of changes)put(k,v);}
    catch(e){
      for(const [k] of changes)localStorage.removeItem(k);
      for(const [k,value] of old)if(value!=null)localStorage.setItem(k,value);
      throw e;
    }
    location.reload();
  }
  function start(check,refresh){
    valid=check;notify=refresh;
    window.officeDirty=dirty;
    window.addEventListener('online',retry);
    document.addEventListener('visibilitychange',()=>{if(document.hidden&&!busy)flush();});
    const linked=read(link);
    if(linked?.dirty)timer=setTimeout(flush,6000);
    else if(linked)setTimeout(()=>checkRevision(linked),3500);
  }
  async function checkRevision(linked){
    // Only check the revision. A network reply must never interrupt play.
    try{
      const db=await client(),{data}=await db.auth.getSession();
      if(data?.session?.user.id!==linked.uid)throw Error('identity');
      const result=await db.from(table).select('revision').eq('user_id',linked.uid).maybeSingle();
      if(result.error)throw result.error;
      const now=read(link);
      if(now?.uid===linked.uid&&result.data?.revision>now.rev)warn=message(Error('conflict'));
    }catch(e){
      const current=read(link);
      if(!warn&&current?.uid===linked.uid&&current.rev===linked.rev)warn=message(e);
    }
    notify();
  }
  async function review(body,db,user,add,button,status){
    if(busy)return status('Saving now. Reopen this file in a moment.');
    const uid=user.id;
    try{
      const l=owner(uid);
      const {data:row,error}=await db.from(table).select('revision,updated_at,snapshot').eq('user_id',uid).maybeSingle();
      if(error)throw error;
      if(!body.isConnected)return;
      const here=snapshot();
      const describe=s=>s.career.runsPlayed+(s.career.runsPlayed===1?' shift · ':' shifts · ')+s.career.coins+'k · '+
        (s.run?'Level '+s.run.hero.level+' · '+Math.floor((s.run.run?.seconds||0)/60)+'m '+Math.floor((s.run.run?.seconds||0)%60)+'s played':'No active shift');
      status('3D only · '+(user.email||'Google'));
      add('p','This device · '+describe(here));
      add('p',row?'Cloud · '+describe(row.snapshot)+' · '+new Date(row.updated_at).toLocaleString():'No 3D cloud file yet.');
      const replace=row&&l?.rev!==row.revision;
      add('p',replace?'These files differ. Choose which career and active shift to keep.':
        'Back up your career, discoveries and checkpoint. This browser will send changes automatically. Open Cloud on another device to continue.');
      const action=(name,pull,confirm)=>{
        const b=button(name,async()=>{
          if(confirm){confirm=false;b.textContent=pull?'Confirm replacing this device':'Confirm replacing cloud file';return;}
          if(busy)return status('A save is in progress. Reopen this file in a moment.');
          try{
            busy=true;
            const active=await db.auth.getSession();
            if(!body.isConnected)return;
            if(active.data?.session?.user.id!==uid)throw Error('identity');
            if(JSON.stringify(here)!==JSON.stringify(snapshot()))throw Error('conflict');
            if(pull){
              // A second device can finish its run between the preview and confirmation.
              const check=await db.from(table).select('revision').eq('user_id',uid).maybeSingle();
              if(!body.isConnected)return;
              if(check.error)throw check.error;
              if(check.data?.revision!==row.revision||JSON.stringify(here)!==JSON.stringify(snapshot()))throw Error('conflict');
              return restore(row,uid);
            }
            await publish(db,uid,row?.revision||0,here);
            status('3D saved. Automatic backup is on for this browser.');
            notify();
          }catch(e){status(warn=message(e));}
          finally{busy=false;}
        },pull===!!replace?'primary':'secondary');
      };
      // On a new phone the first action should be to take the existing file.
      if(row)action('Continue from cloud',true,true);
      action(row?'Save this device to cloud':'Turn on backup',false,!!replace);
      if(l)button('Stop automatic backup',()=>{
        if(busy)return;
        clearTimeout(timer);timer=null;put(link,null);warn='';notify();status('Automatic backup stopped. Both files are intact.');
      });
    }catch(e){if(body.isConnected)status(warn=message(e));}
  }
  return {start,label,review,flush,status,retry};
}
