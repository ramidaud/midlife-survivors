// Short-lived reactions live on the existing crowd slots. Only shift totals
// cross a checkpoint. No renderer or audio objects go into the save.
const SHIFT_TOOLS={
  cooler:['Office Gossip',0x59ebd4],toner:['Blackout',0xaa91de],
  coffee:['Cold Brew',0x66e4ff],chair:['Executive Swivel',0xffb650],replyAll:['Company-Wide Memo',0x84ffbc],
  casserole:['Potluck',0xff7751],thermo:['Polar Vortex',0xa5caff],dadJoke:['Pun Storm',0xff96cb],
  remote:['Smart TV',0xff8065],podcast:['Binge Mode',0xbda4ff],spreadsheet:['Pivot Table',0x86e7c4],
  wordNo:['Boundaries',0xff6e64],phones:['Do Not Disturb',0xac96ff],ooo:['Out of Office',0x61eac0],sticky:['Post-it Wall',0xffdc69]
};
const toolKey=k=>({joke:'dadJoke',no:'wordNo',cell:'spreadsheet',pod:'podcast'})[k]||k;
function createPersonality({room,hero,run,bills,spawnBill,effects,prefs,rig,demo}){
  const strip=document.querySelector('#dispatch'),film=document.querySelector('#signoff');
  const bits=[],unit={},mods=room.legendary.mods;
  const tone=id=>window.PLAY?.music?.accent?.(id);
  const employee=()=>({officeWorker:'Artie',photographer:'Coach',gradStudent:'Grad Student',coldWarCowboy:'Ben'})[hero.who]||'Employee';
  // One pose, at most six real pursuers, and one pending phrase at a time.
  // All three are transient, even when a checkpoint restores the scorecard.
  const followers=new Map();
  let echo,phrase,nextBreak,accentAt;
  function clearStage(){
    followers.clear();echo=phrase=null;nextBreak=accentAt=0;
  }
  function bait(origin){
    const {x,z,margin}=origin;
    if(Number.isFinite(margin)){
      const ms=Math.max(1,Math.round(margin*1000));
      stats.closest=Math.min(ms,stats.closest??Infinity);
    }
    followers.clear();
    echo={x,z,until:clock+1.45};
    rig?.react(hero,origin,true);
    effects?.officeCue?.('slip',margin);
    accentAt=clock+.8;
    phrase={kind:'dodge',ready:clock+.25,until:clock+1.55};
    for(const b of bills){
      if(b.dying||b.kind!=='bill'||b.lead||b.elite||b.isBoss||b.role==='chief'||b.charge||b.conga)continue;
      if((x-b.x)**2+(z-b.z)**2>16||room.chaos?.clearPath(x,z,b)===false)continue;
      followers.set(b,b.born);
      if(followers.size===6)break;
    }
    return followers.size;
  }
  function chain(n){
    stats.peak=Math.max(n,stats.peak);
    if(n<4||clock<nextBreak||phrase?.until>clock)return;
    nextBreak=clock+3.6;
    phrase={kind:'chain',ready:clock,until:clock+1.45};
  }
  function takeSolo(){
    if(!phrase||clock<phrase.ready)return;
    const q=phrase;phrase=null;
    if(clock<q.until)return q.kind;
  }
  // A single queued announcement, even when several goals land together.
  let pendingStamp,stampAt;
  function checkStamp(key){
    if(typeof OFFICE_STAMPS==='undefined'||!OFFICE_STAMPS[key]||stats.completed[key])return;
    if(stampCount(stats,key)<OFFICE_STAMPS[key][2])return;
    stats.completed[key]=true;
    if(!window.PLAY?.career?.meta?.stamps?.[key])pendingStamp=key;
  }
  let target=null,stats,until,priority,slow,finish,showAt,pack,shout,scene,clock,quiet;
  function reset(data){
    clearStage();
    pendingStamp=null;stampAt=0;
    stats={peak:0,closest:null,wrecks:0,boss:0,catches:0,scares:0,heavy:0,lastBoss:'',mail:0,
      meeting:0,lures:0,prints:0,...data,completed:{...data?.completed},uses:{...data?.uses},hits:{...data?.hits},broken:{...data?.broken}};
    bits.length=0;until=priority=slow=finish=pack=clock=0;
    shout=quiet=-10;scene=false;showAt=Infinity;target=null;
    strip.hidden=film.hidden=true;
  }
  reset();
  function notice(label,line,kind='mail',rank=1,length=2.55){
    if(clock<until&&rank<priority)return;
    until=clock+length;priority=rank;strip.dataset.type=kind;
    strip.children[1].textContent=label;strip.children[2].textContent=line;
    strip.hidden=false;
    if(kind!=='win')tone(kind==='boss'?'pa':kind);
  }
  // Heavy auditors anchor pairs of quick clerks. New-hire softness still applies.
  function hire(b,role){
    if(b.kind!=='bill'||b.isBoss||b.lead||b.elite)return;
    if(!role&&hero.newHire&&run.age<OFFICE.bill.newHire.billHpUntilAge)return;
    const r=role||(++pack%7===1?'chief':pack%7<4&&pack%7>1?'clerk':'');
    b.role=r;
    if(!r)return;
    const heavy=r==='chief',size=heavy?1.32:.84;
    if(!room.free(b.x,b.z,b.radius*size)){b.role='';return;}
    b.size*=size;b.radius*=size;b.speed=b.stride=b.speed*(heavy?.79:1.09);
    b.hp=heavy?Math.ceil(b.hp*1.7)+1:Math.max(1,Math.round(b.hp*.85));
  }
  function scare(p,r){
    if(clock-shout<.46)return;
    let n=0;
    for(const b of bills){
      if(b.isBoss||b.dying||b.lead||b.elite||b.kind!=='bill'||b===p||b.role==='chief')continue;
      const x=b.x-p.x,z=b.z-p.z,d=Math.hypot(x,z);
      if(d>r||d<.02)continue;
      b.flee=clock+.58;b.panicX=x/d;b.panicZ=z/d;
      if(++n===9)break;
    }
    if(n){stats.scares+=n;shout=clock;tone('panic');}
  }
  function steer(b,dx,dz){
    if(b.isBoss||b.lead||b.elite||b.kind!=='bill')return;
    if(b.flee>clock){
      unit.dx=b.panicX;unit.dz=b.panicZ;unit.speed=b.speed*1.62;return unit;
    }
    if(echo&&followers.has(b)&&followers.get(b)===b.born&&!b.charge&&b.role!=='chief'){
      const x=echo.x-b.x,z=echo.z-b.z,d=Math.hypot(x,z)||1;
      unit.dx=x/d;unit.dz=z/d;unit.speed=d<.25?0:b.speed*1.35;return unit;
    }
    if(room.director.warning&&b.press){unit.dx=dx;unit.dz=dz;unit.speed=b.speed*b.press;return unit;}
    if(b.order>clock){
      // Two clerks split to either side, then close at the same time.
      const arc=Math.max(0,Math.min(1,(b.order-clock-.44)/.91));
      const k=b.flank*Math.sin(arc*2.86)*1.12;
      unit.dx=dx-dz*k;unit.dz=dz+dx*k;unit.speed=b.speed*(1.32-.37*arc);return unit;
    }
  }
  function muster(b){
    let count=0,left,right;
    for(const other of bills){
      if(other.role!=='clerk'||other.dying||other.lead||other.elite||other.isBoss||
         other.order>clock||other.flee>clock||Math.hypot(other.x-b.x,other.z-b.z)>3.6)continue;
      if(count)right=other;else left=other;
      other.flank=count?1:-1;other.order=clock+1.35;
      if(++count===2)break;
    }
    if((demo||run.age>=44)&&room.incidents?.form?.(b,left,right)){
      b.flag=clock+1.1;
      left.order=right.order=0;
    }
    b.call=clock+3.8;
    if(count){b.flag=clock+.56;if(clock-quiet>3){tone('order');quiet=clock;}}
  }
  function fire(key){
    key=toolKey(key);
    if(scene||!SHIFT_TOOLS[key])return;
    stats.uses[key]=(stats.uses[key]||0)+1;
    checkStamp(key);
    if(!mods[key])return;
    const old=bits.find(p=>p.key===key);
    if(old||bits.length>=3)return;
    const slot=[-1,1,0].find(i=>!bits.some(p=>p.slot===i));
    bits.push({key,at:clock,slot,mode:mods[key],ink:SHIFT_TOOLS[key][1]});
  }
  function paid(b,kind){
    const k=toolKey(kind);
    if(k&&SHIFT_TOOLS[k]){
      stats.hits[k]=(stats.hits[k]||0)+1;
      if(k==='chair'&&b.luredBy&&b.lureBorn===b.born)stats.meeting++;
      checkStamp(k);
    }
    const heavy=b.role==='chief'||b.elite&&b.elite.id!=='infected';
    const major=b.isBoss||b.lead==='department';
    if(heavy||major)room.fallout?.impact(b);
    if(major||clock>=accentAt&&(heavy||k&&mods[k]&&Math.hypot(b.x-hero.x,b.z-hero.z)<4)){
      accentAt=clock+(major?1.5:1.2);
      rig?.react(hero,b,false);
      effects?.officeCue?.(major?'seal':'snap',heavy?1:0);
    }
    if(b.role==='chief'&&!b.lead&&!b.isBoss){room.incidents?.disband(b);stats.heavy++;scare(b,3.7);}
    if(b.isBoss||b.lead==='department'){
      const name=b.isBoss?OFFICE.bosses[b.kind]?.name:room.living.fight?.def.name;
      stats.boss++;stats.lastBoss=name||'Management';
      scare(b,6);slow=prefs.motion?0:.74;tone('win');
      if(b.isBoss)notice('MANAGEMENT UPDATE',stats.lastBoss+' clocked out.','win',4,2.6);
    }
  }
  function win(def,amount,risk){
    const next=room.living.transfer?.next;
    if(room.rush)notice(def.dept+' cleared  /  '+(next?'Next up · '+OFFICE_HEADS[next].dept:'4 of 4'),
      def.perk+'   ·   '+(next===3?'+12% damage':def.bonus),'win',5,2.7);
    else notice(def.name+'  /  Cleared','+'+amount+' coins'+(risk?'   ·   '+def.bonus:'   ·   Shortcut unlocked'),'win',5,3.4);
    if(demo&&!next&&!room.rush)showAt=clock+1.85;
  }
  function caught(name,hp,hits,treat){
    stats.catches++;
    notice(name+'  /  Caught',(hp?'+'+hp+' HP   ·   ':'')+hits+' shield hits   ·   Grab '+treat,'reward',4,3.8);
  }
  // Stage positions are the waiting actors. Once a boss enters, the normal
  // boss marker follows its actual location instead.
  const stages={performanceReview:[4.9,-6.92],newBoss:[25.05,-5.2],holidayParty:[-21.7,2.17],
    theReorg:[6.8,-25.10],allHands:[49.7,24.37],goldWatch:[49.66,-25.08]};
  function incoming(kind){
    target=stages[kind];
    if(!target)return;
    notice('UP NEXT  /  '+OFFICE.bosses[kind].name,'Follow the arrow toward the entrance.','boss',3,3);
  }
  function direct(){
    if(!target||strip.dataset.type!=='boss'||strip.hidden)return;
    if(!room.director.warning){strip.hidden=true;target=null;return;}
    const x=target[0]-hero.x,z=target[1]-hero.z;
    strip.firstElementChild.style.setProperty('--heading',Math.atan2((z-x)*.64,x+z)+'rad');
    if(Math.hypot(x,z)<2)return;
    for(const b of bills){
      if(b.isBoss||b.dying||b.elite||b.lead||b.kind!=='bill')continue;
      // The front eases off and the rear advances. Collision and escape lanes remain intact.
      b.press=(b.x-hero.x)*x+(b.z-hero.z)*z>0?.78:1.16;
    }
  }
  function tick(dt){
    direct();
    clock+=dt;
    if(echo&&clock>=echo.until){echo=null;followers.clear();}
    if(clock>=until)strip.hidden=true;
    if(pendingStamp&&clock>=until&&clock>=stampAt&&!scene&&!room.director?.alert){
      notice(demo?'PRACTICE STAMP':'ASSIGNMENT COMPLETE',OFFICE_STAMPS[pendingStamp][0],'win',1,1.75);
      effects?.menuCue?.('stamp');
      pendingStamp=null;stampAt=clock+6;
    }
    for(let i=bits.length-1;i>=0;i--)if(clock-bits[i].at>.62)bits.splice(i,1);
    const f=room.living.fight;
    if(f&&!f.staffed){
      f.staffed=true;
      const lines=['The password is still “password”.','This meeting could have been a trap.','Your receipts have been weaponized.','Please remain disposable.'];
      notice('PA  /  '+f.def.dept,lines[f.index],'pa',2);
      if(demo){
        // Stage real, flammable sheets within reach of Accounting's rollers.
        if(room.afterdark&&f.def.id==='accounts'){
          const shred=room.specials.traps.find(p=>p.id===2);
          if(shred)room.combos.paper(shred.x,shred.z);
        }
        for(let i=0;i<6;i++){
          const a=(i<3?1.69:3.34)+[0,-.21,.21][i%3],d=i%3?2.88:3.54;
          const b=spawnBill(true,'bill',hero.x+Math.cos(a)*d,hero.z+Math.sin(a)*d,.08);
          if(b){hire(b,i%3?'clerk':'chief');b.hp+=i%3?18:26;}
        }
      }
    }
    for(const b of bills)if(b.role==='chief'&&!b.lead&&!b.elite&&!b.isBoss&&!b.dying&&b.call<=clock&&
      Math.abs(b.x-hero.x)+Math.abs(b.z-hero.z)<9)muster(b);
    if(f?.second&&!f.sent){
      f.sent=true;
      notice(f.def.dept+'  /  '+f.phase[0],f.phase[1],'pa',4,2.15);
    }
    if(!f&&clock>until&&!room.director.alert&&!run.hold&&run.seconds>15+stats.mail*36){
      const mail=[['FACILITIES','The sprinklers work. So does electricity.'],['IT','Please return the mouse. It has a family.'],['PAYROLL','Overtime now counts as a hobby.'],['HR','The exit interview is mandatory. So is the exit.']];
      if(stats.mail<mail.length){const [label,line]=mail[stats.mail++];notice('INBOX  /  '+label,line);}
    }
  }
  function report(){
    const score=k=>(stats.hits[k]||0)+(stats.broken[k]||0);
    const k=Object.keys({...stats.hits,...stats.broken}).sort((a,b)=>score(b)-score(a))[0];
    const title=stats.boss?'Management material':stats.catches?'Intern wrangler':stats.heavy?'Debt collector':'On the payroll';
    const name=k&&(room.legendary.owned().includes(k)?SHIFT_TOOLS[k][0]:k.replace(/([A-Z])/g,' $1').replace(/^./,c=>c.toUpperCase()));
    const top=k?'Most finishes & props · '+[name,stats.hits[k]&&stats.hits[k]+(stats.hits[k]===1?' finish':' finishes'),
      stats.broken[k]&&stats.broken[k]+(stats.broken[k]===1?' prop':' props')].filter(Boolean).join(' · '):'Bills paid · '+run.paid;
    const e=room.finale?.escape;
    if(e?.done)return [e.won?'Escaped with '+e.remaining.toFixed(1)+'s left':'Missed the lift',top,
      '4/4 bosses   ·   '+room.finale.dodges+(room.finale.dodges===1?' perfect dodge':' perfect dodges')+'   ·   '+room.fallout.files+(room.fallout.files===1?' gold file':' gold files')];
    if(room.rush)return [room.living.cleared===4?'All departments cleared':'Rush interrupted',top,
      room.living.cleared+'/4 bosses   ·   '+room.fallout.count+(room.fallout.count===1?' pickup':' pickups')+'   ·   '+room.fallout.files+(room.fallout.files===1?' gold file':' gold files')];
    return [employee()+'  /  '+title,top,
      [stats.lastBoss&&stats.lastBoss+' down',stats.catches&&stats.catches+(stats.catches===1?' catch':' catches'),stats.scares&&stats.scares+(stats.scares===1?' panic reaction':' panic reactions')].filter(Boolean).join('   ·   ')||'Reached age '+Math.floor(run.age)];
  }
  function close(dt){
    if(!scene){
      scene=true;strip.hidden=true;bits.length=0;
      const [title,b]=report();
      film.querySelector('small').textContent=room.rush?'DEPARTMENT RUSH  /  '+room.living.cleared+' OF 4':demo?'RETIREMENT PREVIEW':'LAST DAY  /  AGE '+Math.floor(run.age);
      film.querySelector('strong').textContent=room.rush?title:employee()+' clocked out.';
      film.querySelector('span').textContent=b;
      if(room.rival){
        const r=room.rival.result;
        film.querySelector('small').textContent='OFFICE RIVALRIES  /  '+room.rival.head.dept;
        film.querySelector('strong').textContent=r.won?(r.taken?'Contract cleared':'Flawless!'):'Contract lost';
        film.querySelector('span').textContent=(r.ms/1000).toFixed(2)+'s   ·   '+r.dealt+' damage   ·   '+r.taken+' HP lost';
      }
      film.hidden=false;
      if(!room.rival)tone(room.finale?.escape?.won===false?'panic':'retire');
    }
    finish+=dt;
    return finish>3.35;
  }
  return {demo,incoming,hire,steer,paid,scare,fire,win,caught,tick,notice,reset,close,report,bits,
    skim(source){
      if(clock<accentAt||scene)return;
      accentAt=clock+1.1;rig?.react(hero,source,true);effects?.officeCue?.('slip',.2);
    },
    lure(){stats.lures++;checkStamp('cooler');},print(){stats.prints++;checkStamp('toner');},
    bait,chain,takeSolo,get echo(){return echo;},
    wreck(kind){
      stats.wrecks++;
      const k=toolKey(kind);
      if(k&&SHIFT_TOOLS[k])stats.broken[k]=(stats.broken[k]||0)+1;
    },
    get bestChain(){return stats.peak;},get closest(){return stats.closest;},
    highlights(){return [['Best chain',stats.peak?'×'+stats.peak:'—'],
      ['Closest dodge',stats.closest==null?'—':'~'+stats.closest+' ms'],
      ['Props broken',String(stats.wrecks)]];},
    arrive(){clearStage();strip.hidden=true;priority=until=0;target=null;bits.length=0;},
    escaped(ok){
      notice(ok?'GOING DOWN':'TIME’S UP',ok?'Everyone out!':'The lift has left',ok?'win':'panic',6,1.25);
      showAt=clock+1.25;
    },
    expired(def){notice(def.name+'  /  Contract lost',room.rival?'Rematch when you’re ready.':'Rush ended. Try again.','boss',5,2);showAt=clock+1.85;},
    save:()=>({...stats,completed:{...stats.completed},uses:{...stats.uses},hits:{...stats.hits},broken:{...stats.broken}}),get clock(){return clock;},
    get closing(){return scene||clock>=showAt;},get scene(){return scene;},get elapsed(){return finish;},
    scale(dt){slow=Math.max(0,slow-dt);return slow&&!prefs.motion?.24+.76*(1-slow/.74)**2:1;}};
}
