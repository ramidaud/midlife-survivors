// One shared career (Dec 25, Rami's OK; plan docs/plans/shared-career.md). The first time a device opens 3D,
// both saves are backed up, merged by src/data/career-merge.js, and from then on 3D reads and writes the 2D save file.
const SAVE_SHARED=false;
// The switch will decide what happens to a 2D shift in progress. Never load it here.
const ACTIVE_SHIFT_KEY='midlife_survivors_3d_active_run_v1';
function shiftTracking(params){
  return !['diag','meter','dev','payoff'].some(k=>params.get(k)==='1') &&
    params.get('save')!=='fresh' && !['give','gift','loot','drink','power'].some(k=>params.has(k)) && params.get('weapons')!=='all';
}
const WIRED_ACHIEVEMENTS=new Set([
  'firstCoffee','sugarSidestep','overduePro','sockRisk','replyAll','solidAdvice','declineMeeting','muteFailed',
  'showYourWork','hybridSchedule','remoteWorker','pluggedIn','gaussianSplatting','requiredReading',
  'middleManagement','retired','vested','taxSeason','shopRat',
  'coldBrewed','punStorm','boundaries','smartTv','pivot','binge','allEvos'
]);
// The 3D walking milestone still pays coins. All employees can jog.
// Rami picked 10,000 steps across shifts (card, Dec 14). STEP_MILESTONE is the one number to tune.
const STEP_MILESTONE=10000, METERS_PER_STEP=.75;
window.ACHIEVEMENTS_3D_ONLY=['gettingYourStepsIn'];
ACHIEVEMENTS.push({id:'gettingYourStepsIn',name:'Getting Your Steps In',
  desc:'Walk '+STEP_MILESTONE.toLocaleString('en-US')+' steps across your shifts.',reward:3,on:'steps',
  test:(d,run,life)=>(life.steps||0)>=STEP_MILESTONE,
  endLine:'You earned a coffee break.'});
WIRED_ACHIEVEMENTS.add('gettingYourStepsIn');
function achievementDescription(def){
  return def.id==='retired'?'Reach your Retirement Party in Midlife. Full Life is coming to 3D.':def.desc;
}
function openCareer(params) {
  const enabled=shiftTracking(params);
  const listeners=new Map();
  for(const def of ACHIEVEMENTS){
    if(!WIRED_ACHIEVEMENTS.has(def.id))continue;
    if(!listeners.has(def.on))listeners.set(def.on,[]);
    listeners.get(def.on).push(def);
  }
  let shift,notify;
  const pending={splits:0,plants:0,evos:{}};
  function addPending(life){
    life.splits+=pending.splits;
    life.plants+=pending.plants;
    Object.assign(life.evos,pending.evos);
  }
  const original='midlife_survivors_save_v1';
  const own='midlife_survivors_3d_save_v1';
  let key=SAVE_SHARED?original:own;
  let memory=params.get('save')==='fresh'||['gift','loot','drink','power'].some(k=>params.has(k)), current;
  function read(k){
    if(memory)return null;
    try{return localStorage.getItem(k);}catch{memory=true;return null;}
  }
  function parse(raw){
    try{
      const data=JSON.parse(raw);
      if(data && typeof data==='object'&&!Array.isArray(data))return data;
    }catch{}
    return {};
  }
  function normalize(raw){
    const m=parse(raw);
    const ranks={...m.ranks};
    for(const item of META_SHOP){
      if(item.id in ranks)ranks[item.id]=Math.min(item.maxRank,Math.max(0,ranks[item.id]|0));
    }
    const achievements={...m.achievements};
    achievements.unlocked={...achievements.unlocked};
    achievements.life={splits:0,plants:0,...achievements.life,evos:{...achievements.life?.evos}};
    addPending(achievements.life);
    const unlockedChars={...(m.unlockedChars||{officeWorker:true})};
    if(achievements.unlocked?.requiredReading)unlockedChars.coldWarCowboy=true;
    return Object.assign({selectedChar:'officeWorker',unlockedDecades:[40],startDecade:40,
      selectedStage:'auto',tipsOff:false,runMode:'midlife',fullLifeUnlocked:false,taxBracket:0,
      lastRun:null,played:{},settings3d:{}},m,{
      ranks,achievements,unlockedChars,controls:{...DEFAULT_CONTROLS,...m.controls},
      accessibility:{...DEFAULT_ACCESSIBILITY,...m.accessibility},
      coins:Math.max(0,Number(m.coins)||0),bestScore:Number(m.bestScore)||0,
      bestAge:Number(m.bestAge)||40,runsPlayed:Number(m.runsPlayed)||0
    });
  }
  function persist(){
    if(!memory)try{if(shared)current.mergedAt=current.mergedAt||Date.now();localStorage.setItem(key,JSON.stringify(current));if(shared)markCloudDirty();globalThis.officeDirty?.();}catch{memory=true;}
    pending.splits=pending.plants=0;
    pending.evos={};
    return current;
  }
  function latest(){
    const raw=read(key);
    if(!memory)current=normalize(raw);
    return current;
  }
  // Shared career. Runs once per device. Anything that fails leaves both saves exactly as they were.
  let shared=false;
  function markCloudDirty(){
    try{
      const s=JSON.parse(localStorage.getItem('ms-cloud-sync')||'null');
      if(s&&s.uid){s.dirty=true;localStorage.setItem('ms-cloud-sync',JSON.stringify(s));}
    }catch{}
  }
  function joinShared(){
    if(memory||!enabled||SAVE_SHARED||!window.CareerMerge||params.get('transfer')==='1')return;
    const raw3=read(own),raw2=read(original);
    if(memory)return;
    const s3=parse(raw3),s2=parse(raw2);
    if(s3.joinedShared){key=original;shared=true;return;}
    if(!raw3&&!raw2){key=original;shared=true;return;} // brand new player: 3D simply starts the shared file
    if(!raw3){ // 2D player who never opened 3D: nothing to merge, just share the file
      try{
        CareerMerge.backupBoth(localStorage,original,own);
        localStorage.setItem(original,JSON.stringify(Object.assign({},s2,{mergedAt:Date.now()})));
      }catch{return;}
      markCloudDirty();key=original;shared=true;return;
    }
    try{
      CareerMerge.backupBoth(localStorage,original,own);
      const res=CareerMerge.mergeCareers(s2,s3);
      const out=res.save;
      out.settings3d={...s2.settings3d,...s3.settings3d};
      for(const k of ['selectedChar','selectedStage','startDecade','runMode','taxBracket','tipsOff','lastRun','shopInflationPaid'])
        if(!(k in s2)&&k in s3)out[k]=s3[k];
      // Write the shared file first. If the second write fails, 3D simply tries again next time.
      localStorage.setItem(original,JSON.stringify(out));
      try{localStorage.setItem(own,JSON.stringify(Object.assign({},res.s3d,{joinedShared:true})));}
      catch(e){ // put the 2D file back exactly as it was, so both saves stay as they were
        try{if(raw2==null)localStorage.removeItem(original);else localStorage.setItem(original,raw2);}catch{}
        throw e;
      }
    }catch{return;}
    markCloudDirty();key=original;shared=true;
  }
  joinShared();
  const raw=read(key);
  // A direct transfer link starts with a preview, even on a new device.
  const seed=!raw&&!SAVE_SHARED&&!shared&&params.get('transfer')!=='1'&&read(original);
  current=normalize(raw||seed);
  if(memory&&params.get('lab')==='1'&&params.get('profile')==='sample'&&typeof location!=='undefined'&&['localhost','127.0.0.1','[::1]'].includes(location.hostname)){
    current.ranks={compoundInterest:3,espressoMachine:2,pensionPlan:2,taxWriteOff:1};
    current.runsPlayed=3;
  }
  if(!enabled)memory=true; // Test shifts may read existing preferences but never bank a result.
  if(!raw&&!memory){
    if(seed)current.importedCoins2d=current.coins;
    current.settings3d={...parse(read('midlife.3d.settings')),...current.settings3d};
    current.bestScore=Math.max(current.bestScore,+read('midlife.3d.best')||0);
    current.runsPlayed=Math.max(current.runsPlayed,+read('midlife.3d.shifts')||0);
    current.bestAge=Math.max(current.bestAge,+read('midlife.3d.oldest')||40);
    current.walked3d=!!(current.walked3d||read('midlife.3d.walked'));
    persist();
  }
  // A transfer is a snapshot. Never add totals from two copies of one
  // career, re-award achievement coins or refill a spent wallet on replay.
  function transfer(data,uid,commit=false){
    if(memory||!enabled||!data||typeof data!=='object'||Array.isArray(data))return null;
    const m=normalize(read(key));
    if(memory)return null;
    const linked=parse(read('ms3d.sync.1')).uid;
    if((linked&&linked!==uid)||(m.importOwner2d&&m.importOwner2d!==uid))throw Error('owner');
    const valid=n=>Number.isFinite(n)&&n>=0&&n<=Number.MAX_SAFE_INTEGER?n:0;
    const higher=(dst,src,field,cap=Number.MAX_SAFE_INTEGER)=>{
      const value=Math.min(cap,valid(src?.[field]));
      if(value>valid(dst[field]))dst[field]=value;
    };
    for(const key of ['runsPlayed','bestScore','shopInflationPaid'])higher(m,data,key);
    higher(m,data,'bestAge',100);
    const balance=Math.floor(valid(data.coins));
    if(balance>valid(m.importedCoins2d)){
      m.coins=Math.max(m.coins,balance);
      m.importedCoins2d=balance;
    }
    if(uid)m.importOwner2d=uid;
    for(const item of META_SHOP){
      const rank=data.ranks?.[item.id];
      if(Number.isInteger(rank))higher(m.ranks,data.ranks,item.id,item.maxRank);
    }
    for(const id of ['officeWorker','photographer','gradStudent','coldWarCowboy']){
      if(data.unlockedChars?.[id]===true)m.unlockedChars[id]=true;
    }
    if(Array.isArray(data.unlockedDecades)){
      for(const n of [40,50,60,70,80,90,100]){
        if(data.unlockedDecades.includes(n)&&!m.unlockedDecades.includes(n))m.unlockedDecades.push(n);
      }
    }
    if(data.fullLifeUnlocked===true)m.fullLifeUnlocked=true;
    const earned=m.achievements.unlocked,life=m.achievements.life,src=data.achievements;
    for(const {id} of ACHIEVEMENTS){
      const at=src?.unlocked?.[id];
      if(!earned[id]&&!window.ACHIEVEMENTS_3D_ONLY.includes(id)&&(at===true||valid(at)&&at<=8640000000000000))earned[id]=at;
    }
    if(earned.requiredReading)m.unlockedChars.coldWarCowboy=true;
    for(const k of ['splits','plants'])higher(life,src?.life,k);
    for(const [k,v] of Object.entries(src?.life?.evos||{})){
      if(v&&k.length<96&&!(k in Object.prototype))life.evos[k]=1;
    }
    for(const k of ['desktop','phone','tablet','controller'])higher(m.played,data.played,k);
    if(commit){
      // Write once, before swapping the in-memory file. No partial import
      // if storage is full or disabled on this device.
      localStorage.setItem(key,JSON.stringify(m));globalThis.officeDirty?.(true);
      current=m;pending.splits=pending.plants=0;pending.evos={};
    }
    return m;
  }
  function bankSteps(m){
    if(!shift||!shift.steps)return;
    m.achievements.life.steps=Math.floor((m.achievements.life.steps||0)+shift.steps);
    shift.steps=0;
  }
  // Batch life counters until the next save. Reapply them when settings or
  // another tab cause us to refresh the file between events.
  function achieve(on,data={},settling=false){
    if(!enabled)return;
    if(on==='kill'){
      if(!shift)return;
      shift.kinds[data.kind]=(shift.kinds[data.kind]||0)+1;
      if(data.kind==='bill')shift.bills++;
    }
    const {life,unlocked}=current.achievements;
    if(on==='split'){life.splits++;pending.splits++;}
    if(on==='plant'){life.plants++;pending.plants++;}
    if(on==='evolve')life.evos[data.name]=pending.evos[data.name]=1;
    data.char='officeWorker';
    for(const def of listeners.get(on)||[]){
      if(unlocked[def.id]||!def.test(data,shift,life))continue;
      const m=settling?current:latest();
      if(m.achievements.unlocked[def.id])continue;
      m.achievements.unlocked[def.id]=Date.now();
      m.coins+=def.reward;
      if(def.id==='requiredReading')m.unlockedChars.coldWarCowboy=true;
      if(shift)shift.newly.push(def);
      if(!settling)persist();
      notify?.(def);
    }
    // Seven evolutions have no individual trophy. Keep their lifetime
    // credit even when the player saves and quits before the shift ends.
    if(on==='evolve'&&pending.evos[data.name]){latest();persist();}
  }
  return {
    achieve,
    listen(fn){
      notify=fn;
      if(!enabled)return;
      let slugs;
      try{slugs=JSON.parse(read('devlog-read'));}catch{return;}
      if(Array.isArray(slugs)&&slugs.length)achieve('devlog',{read:slugs.length,slugs});
    },
    begin(){shift={bills:0,kinds:{},newly:[],steps:0};},
    checkpoint(age){
      if(!enabled)return;
      const decade=Math.min(80,Math.floor(age/10)*10);
      if(age<=current.bestAge&&current.unlockedDecades.includes(decade))return;
      const m=latest();
      m.bestAge=Math.max(m.bestAge,age);
      for(let d=40;d<=decade;d+=10){
        if(!m.unlockedDecades.includes(d))m.unlockedDecades.push(d);
      }
      persist();
    },
    saveShift(out){
      out.bills=shift.bills;out.steps=shift.steps;out.kinds=shift.kinds;
      out.newly=shift.newly.map(a=>a.id);
      out.splits=current.achievements.life.splits;
    },
    restoreShift(s){
      shift={bills:s.bills,steps:s.steps,kinds:s.kinds,
        newly:s.newly.map(id=>ACHIEVEMENTS.find(a=>a.id===id)).filter(Boolean)};
      // A later shop or achievement write may have banked these already.
      const life=current.achievements.life;
      pending.splits+=Math.max(0,s.splits-life.splits);
      life.splits=Math.max(life.splits,s.splits);
    },
    unlocked(id){return !!current.achievements.unlocked[id];},
    // Lifetime steps (3D only). Banked at the end of a shift, or as soon as
    // the total reaches the milestone so the achievement can fire mid-shift.
    walk(meters){
      if(!enabled||!shift)return;
      shift.steps+=meters/METERS_PER_STEP;
      const {life,unlocked}=current.achievements;
      if(!unlocked.gettingYourStepsIn&&(life.steps||0)+shift.steps>=STEP_MILESTONE){
        bankSteps(latest());persist();
        achieve('steps');
      }
    },
    latest,get meta(){return current;},
    get canTransfer(){return enabled&&!memory&&!shared;},get shared(){return shared;},
    local2d(){
      if(!enabled||memory||shared||current.importOwner2d||read('ms3d.sync.1'))return null;
      const raw=read(original);return raw&&!memory?parse(raw):null;
    },
    transfer,
    settings(patch){
      const m=latest();
      m.settings3d={...m.settings3d,...patch};
      persist();
    },
    buy(item,quoted){
      const m=latest(),rank=m.ranks[item.id]||0,cost=shopPrice(item,m);
      if(enabled&&memory||shopItemLocked(item,m)||rank>=item.maxRank||cost!==quoted||m.coins<cost)return false;
      const before=enabled&&JSON.stringify(m);
      m.coins-=cost;
      m.shopInflationPaid=(m.shopInflationPaid||0)+Math.max(0,cost-item.baseCost*(rank+1));
      m.ranks[item.id]=rank+1;
      if(rank+1===item.maxRank)achieve('shopMax',{id:item.id},true);
      persist();
      // A failed device write cannot buy a permanent rank.
      if(enabled&&memory){current=JSON.parse(before);return false;}
      return true;
    },
    // The Lounge cart (Dec 17): spends banked 401(k) coins during a run, same wallet as the shop.
    spend(cost){
      const m=latest();
      if(!(cost>=0)||m.coins<cost)return false;
      m.coins-=cost;persist();return true;
    },
    finish(run,killer,controller=false,department=null,training=null){
      const m=latest();
      bankSteps(m);
      if(enabled){
        if(department){
          m.departments={...m.departments};
          m.departments[department]=Math.min(3,Math.max(0,m.departments[department]|0)+1);
        }
        if(killer)achieve('death',{killer},true);
        else achieve('clear',{mode:'midlife',age:run.age,taxBracket:0},true);
        const form=navigator.maxTouchPoints>1?(Math.min(screen.width,screen.height)>=700?'tablet':'phone'):'desktop';
        const played=m.played ||= {};
        played[form]=(played[form]||0)+1;
        if(controller)played.controller=(played.controller||0)+1;
        achieve('devices',{...played},true);
      }
      run.ledger.newly=shift?.newly||[];
      shift=null;
      if(enabled&&training){
        m.mastery||={};
        for(const [key,r] of Object.entries(training)){
          if(r.earned)(m.stamps||={})[key]=true;
          const saved=m.mastery[key]||={};
          for(const [stat,value] of Object.entries(r.fresh))saved[stat]=(saved[stat]||0)+value;
        }
      }
      m.coins+=run.ledger.total;
      m.bestScore=Math.max(m.bestScore,run.score);
      m.bestAge=Math.max(m.bestAge,run.age);
      m.runsPlayed++;
      m.walked3d=true;
      m.lastRun={age:+run.age.toFixed(1),score:run.score,killer:OFFICE[killer]?.name||killer||null,
        win:!killer,char:'officeWorker',at:Date.now()};
      return persist();
    }
  };
}

function retirementAge(m){
  return OFFICE.endAge+(m.ranks.delayedRetirement||0)*OFFICE.overtimeYearsPerRank;
}
function applyBenefits(s,m){
  const r=m.ranks,espresso=r.espressoMachine||0;
  s.hp=s.maxHp=OFFICE.player.hp+2*(r.compoundInterest||0);
  s.speed=Math.round(s.speed*(1+espresso*.10));
  s.cd*=.92**espresso;
  s.magnet=Math.round(s.magnet*(1+(r.taxWriteOff||0)*.25));
  for(const stat of ['damage','jokeDamage','noDamage','remoteDamage','sheetDamage','podDamage',
    'casDamage','phonesPopDamage','chairDamage','replyDamage','stickyDamage','thermoDamage','coolDamage','tonerDamage'])
    s[stat]+=r.pensionPlan||0;
  s.xpMult=1+(r.continuingEd||0)*.08;
  s.xpFrac=0;
  s.coinMult=1+(r.sideHustle||0)*.15;
  s.revives=r.secondOpinion||0;
  s.rerolls=shopItemLocked(META_SHOP.find(i=>i.id==='sleepOnIt'),m)?0:r.sleepOnIt||0;
}

// Only drops and birthday dividends share the fractional bank and taper.
window.createLedger=function(start,hero){
  const E=COIN_ECONOMY,C=OFFICE.coin,H=OFFICE.hustle;
  const areas=new Set();
  let fraction=0,distance=0,checkAt=0,next=(Math.floor(start/5)+1)*5;
  const ledger={paycheck:0,hustle:0,drops:0,bonus:0,dividends:0,total:0,tapered:0};
  function value(age){
    let n=C.value;
    for(const tier of C.compoundTiers)if(age>=tier.minAge)n=tier.value;
    return n;
  }
  const rate=age=>Math.max(E.taperFloor,1-E.taperPerYear*Math.max(0,age-E.taperStartAge));
  const gross=amount=>amount*C.bankMult*(hero.coinMult||1);
  // Quote the same rounded bank change the player would get right now.
  ledger.quote=(mult,age)=>Math.floor(fraction+gross(value(age)*mult)*rate(age));
  function bank(source,amount,age){
    const raw=gross(amount),t=rate(age);
    ledger.tapered+=raw*(1-t);
    fraction+=raw*t;
    const n=Math.floor(fraction);
    fraction-=n;
    ledger[source]+=n;
    ledger.total+=n;
  }
  // 2D boss chest pays the full compound value, subject only to late-run taper.
  ledger.gift=(mult,age)=>{
    const raw=value(age)*mult;
    const payout=Math.round(raw*rate(age));
    ledger.tapered+=raw-payout;
    ledger.bonus+=payout;ledger.total+=payout;
    return payout;
  };
  ledger.collect=(mult,age)=>bank(mult>1?'bonus':'drops',value(age)*mult,age);
  ledger.walk=step=>{if(step>.6&&step<100)distance+=step;};
  ledger.tick=(age,seconds)=>{
    if(age<H.bonusUntilAge&&seconds>=checkAt){
      checkAt=seconds+.5;
      const x=hero.x*OFFICE.pixels,y=hero.z*OFFICE.pixels;
      for(const f of OFFICE_LAYOUT.floors){
        if(x>=f.x&&x<=f.x+f.width&&y>=f.y&&y<=f.y+f.height){areas.add(f.district);break;}
      }
    }
    while(age>=next){
      bank('dividends',2+2*((next-40)/5)+value(next),next);
      next+=5;
    }
  };
  const columns=Object.keys(ledger).filter(k=>typeof ledger[k]==='number');
  ledger.save=out=>{
    for(const k of columns)out[k]=ledger[k];
    out.fraction=fraction;out.next=next;out.distance=distance;out.checkAt=checkAt;out.areas=Array.from(areas);
  };
  ledger.restore=s=>{
    for(const k of columns)ledger[k]=s[k];
    ({fraction,next,distance,checkAt}=s);
    areas.clear();for(const a of s.areas)areas.add(a);
  };
  ledger.settle=age=>{
    ledger.paycheck=Math.round(E.paycheckPerYear*Math.max(0,age-start));
    ledger.hustle=Math.min(H.bonusCap,Math.floor(distance/H.pxPerCoin)+areas.size*H.perNewArea);
    ledger.total=ledger.paycheck+ledger.hustle+ledger.drops+ledger.bonus+ledger.dividends;
  };
  return ledger;
};

function benefitList(m){
  return META_SHOP.filter(i=>m.ranks[i.id]>0).map(i=>i.name+' ×'+m.ranks[i.id]).join(' · ')||'No permanent upgrades';
}
