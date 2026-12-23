// One small checkpoint for the current shift. Transient objects (crowds,
// projectiles, pings, drops and render data) never cross this boundary.
const SHIFT_STATS=('x z face hp maxHp speed interval damage range magnet cd '+
  'jokeMs jokeRadius jokeDamage noRadius noPush noDamage remoteMs remoteRange remoteDamage remoteCount '+
  'sheetCount sheetRadius sheetDamage podMs podDamage pierce level xp xpFrac xpMult need coinMult '+
  'rerolls revives score clock clean still unhit showGap drink').split(' ');
const SHIFT_WEAPONS=['dadJoke','wordNo','remote','spreadsheet','podcast'];
// Dec 15: the loadout weapons. Optional, so a shift saved before them still resumes.
const SHIFT_MORE=('regen regenAt foodMult cardigan shieldAt armor dodge crit benefits casserole phones chair replyAll ooo sticky thermo casMs casRadius casDamage phonesMs phonesPopRadius '+
  'phonesPopDamage chairMs chairSpeed chairDamage replyMs replyChains replyDamage oooRadius oooSlow stickyEveryMs '+
  'stickyCount stickyMs stickyDamage thermoMs thermoRadius thermoFreezeMs thermoDamage boundariesPulse cooler coolMs coolRadius coolDamage coolLife coolGush coolHp toner tonerMs tonerRadius tonerDamage tonerLife').split(' ');
function validShift(s){
  const numbers=(obj,keys)=>keys.every(k=>Number.isFinite(obj?.[k]));
  const age=n=>Number.isInteger(n)&&n>=40&&n<=110;
  const strings=a=>Array.isArray(a)&&a.every(v=>typeof v==='string');
  const r=s?.run,h=s?.hero;
  return s?.v===1&&numbers(h,SHIFT_STATS)&&h.hp>0&&h.hp<=h.maxHp&&h.level>=1&&h.need>0&&
    Number.isFinite(h.seniorityDmg)&&SHIFT_WEAPONS.every(k=>typeof h[k]==='boolean')&&
    Array.isArray(h.kills)&&h.kills.every(Number.isFinite)&&
    numbers(r,['start','age','endAge','seconds','elapsed','paid','next','wave','year','yearPaid','points','slowUntil','nextBirthday','nextEvent'])&&
    r.start>=40&&r.start<=r.age&&r.age<r.endAge&&r.endAge<=100&&r.seconds>=0&&age(r.nextBirthday)&&Number.isInteger(r.wave)&&!!OFFICE.spawn.waves[r.wave]&&
    numbers(r.ledger,['paycheck','hustle','drops','bonus','dividends','total','tapered','fraction','next','distance','checkAt'])&&
    age(r.ledger.next)&&strings(r.ledger.areas)&&numbers(r.doors,['next','until'])&&strings(r.doors.open)&&strings(r.doors.queue)&&
    age(r.doors.next)&&Array.isArray(r.swarms)&&r.swarms.every(e=>Number.isFinite(e?.end)&&typeof e.id==='string')&&
    numbers(s.shift,['bills','steps','splits'])&&strings(s.shift.newly)&&s.shift.kinds&&typeof s.shift.kinds==='object'&&
    Object.values(s.shift.kinds).every(Number.isFinite)&&numbers(s.loot,['clock','dry','pizzaAt','count'])&&
    Array.isArray(s.loot.eaten)&&s.loot.eaten.every(Number.isFinite)&&
    strings(s.deck?.picks)&&s.deck.ranks&&Object.keys(s.deck.ranks).length>0&&
    Object.values(s.deck.ranks).every(n=>Number.isInteger(n)&&n>=0)&&
    typeof s.promoting==='boolean'&&[0,1,2,3,4,5].includes(s.gift);
}

function createShiftSave({params,hero,run,career,loot,getDeck,storage}){
  const enabled=shiftTracking(params);
  const out={v:1,hero:{},run:{ledger:{},doors:{}},shift:{},deck:{},loot:{},promoting:false,gift:0};
  let active=false,last='',due=0;
  function read(){
    if(!enabled)return null;
    try{
      const text=(storage||localStorage).getItem(ACTIVE_SHIFT_KEY);
      const s=text&&JSON.parse(text);
      return validShift(s)&&getDeck().validRanks(s.deck.ranks)?s:null;
    }catch{return null;}
  }
  function clear(){
    active=false;last='';
    if(enabled)try{(storage||localStorage).removeItem(ACTIVE_SHIFT_KEY);globalThis.officeDirty?.(true);}catch{}
  }
  function start(saved){
    if(!enabled)return;
    out.revealed=!!saved?.revealed;out.gift=saved?.gift||0;out.promoting=!!saved?.promoting;
    if(!saved)clear();
    else{
      run.restore(saved.run);career.restoreShift(saved.shift);loot.restore(saved.loot);
      const h=saved.hero;
      for(const k of SHIFT_STATS)hero[k]=h[k];
      for(const k of SHIFT_WEAPONS)hero[k]=h[k];
      for(const k of SHIFT_MORE)if(typeof h[k]==='boolean'||Number.isFinite(h[k]))hero[k]=h[k];
      hero.seniorityDmg=h.seniorityDmg;
      hero.kills.length=0;
      for(const t of h.kills)hero.kills.push(t);
      hero.mercy=2; // 3D resume grace, independent of the normal hit cooldown.
      getDeck().restore(saved.deck);
    }
    active=true;due=run.seconds+3;
  }
  function write(){
    if(!active)return false;
    const h=out.hero;
    for(const k of SHIFT_STATS)h[k]=hero[k];
    if(hero.steady)h.cd=hero.cd/OFFICE.heroStyles.officeWorker.steadyCd; // Clocked In's steady hands aren't saved
    for(const k of SHIFT_WEAPONS)h[k]=!!hero[k];
    for(const k of SHIFT_MORE)h[k]=typeof hero[k]==='number'?hero[k]:!!hero[k];
    h.seniorityDmg=hero.seniorityDmg||1;h.kills=hero.kills;
    h.who=hero.who; // Dec 16: which hero worked this shift (optional, older saves resume as The 9-to-5er)
    run.save(out.run);career.saveShift(out.shift);loot.save(out.loot);
    getDeck().save(out.deck,out.promoting);
    try{
      const text=JSON.stringify(out);
      if(text!==last){
        (storage||localStorage).setItem(ACTIVE_SHIFT_KEY,text);globalThis.officeDirty?.();
        career.checkpoint(run.age);
      }
      last=text;due=run.seconds+3;
      return true;
    }catch{return false;}
  }
  function frame(ms,work){
    if(active&&run.seconds>=due&&(run.seconds>=due+2||ms<OFFICE.timing.hitch&&work<OFFICE.timing.hitch-1)){
      if(!write())due=run.seconds+3;
    }
  }
  // A pending choice is kept even during the promotion animation. Scratching
  // pays once. Each chosen rank and remaining pick count are saved together.
  function choice(promoting=false,gift=0,revealed=false){
    out.revealed=gift>0&&revealed;
    out.promoting=promoting;out.gift=gift;
    write();
  }
  function quit(){
    if(!write())return false;
    active=false;globalThis.officeDirty?.(true);
    return true;
  }
  return {enabled,read,start,frame,write,choice,clear,quit,valid:s=>validShift(s)&&getDeck().validRanks(s.deck.ranks)};
}
