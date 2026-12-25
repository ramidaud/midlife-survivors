// Department perks spend actions, never wall time. Keep the shuffled rosters in
// the active shift so a reload can't redraw an easier job or a different prize.
function createShiftPaths({room,run,hero,bills,gems,crowd,bosses,prefs,power,demo}){
  const paths=[
    {id:'sales',name:'Field Sales',ink:'#ffb756',unit:'m',cost:18,trial:9,
      icon:'M14 2 4 14h7l-1 8 10-12h-7z',verb:'Walk',effect:'Zap up to 3 Bills.',
      perks:[['Cold call','Chain lightning hits up to 6 Bills.',['Chain','3 Bills','6 Bills']],['Expenses paid','Gain 20% walking speed.',['Walking speed','normal','+20%']]]},
    {id:'collections',name:'Collections',ink:'#71daff',unit:'Bills',cost:10,trial:16,
      icon:'M12 2v20M3 7l18 10M3 17 21 7M9 4l3 3 3-3M9 20l3-3 3 3M3 11l4-2-1-4M18 19l-1-4 4-2M6 19l1-4-4-2M21 11l-4-2 1-4',verb:'Pay',effect:'Freeze nearby Bills for 2s.',
      perks:[['Deep freeze','Double the freeze radius to 6 m.',['Freeze radius','3 m','6 m']],['Liquid assets','Each freeze deals 5 extra damage.',['Freeze damage','1','6']]]},
    {id:'payroll',name:'Payroll',ink:'#7ef0bd',unit:'gems',cost:9,trial:4,
      icon:'M3 5h18v14H3zM7 5v3H3m14-3v3h4M7 19v-3H3m14 3v-3h4M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',verb:'Grab',effect:'Pull loot in and push Bills back.',
      perks:[['Direct deposit','Double the loot pull to 8 m.',['Loot pull','4 m','8 m']],['Health plan','Recover 1 HP per pulse.',['Healing','none','1 HP / pulse']]]}
  ];
  const mail=['Cash bonus','Sick leave','Express pass'];
  const target=demo?2:5;
  let world,s,ranks,burst;
  const path=()=>paths[s.index];
  const cost=i=>demo?paths[i].trial:paths[i].cost-ranks[i];
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
  const clear=(a,b)=>world.visible(a.x,a.z,b.x,b.z);
  const safe=()=>!room.living?.active&&!bosses.active&&!run.hold&&!run.doors.speaking&&!room.director?.alert;
  function deck(n){
    const a=Array.from({length:n},(_,i)=>i);
    for(let i=n-1;i>0;i--){
      const k=Math.floor(Math.random()*(i+1));
      [a[i],a[k]]=[a[k],a[i]];
    }
    return a;
  }
  function reset(data){
    burst=null;
    s=data&&Number.isInteger(data.index)&&data.index>=-1&&data.index<paths.length&&
      [0,1,2].includes(data.perk)&&['jobs','elites','scenes','prizes'].every(k=>Array.isArray(data[k]))?data:null;
  }
  function begin(meta,saved){
    ranks=paths.map(p=>Math.min(3,Math.max(0,meta.departments?.[p.id]|0)));
    if(!saved||!s)s={index:-1,perk:0,charge:0,casts:0,cool:0,mail:null,
      jobs:deck(4),elites:deck(4),scenes:deck(3),prizes:deck(3),sent:0,claimed:0,
      due:demo?4:13,boost:0,notice:'',left:0};
  }
  function ready(){
    return s&&(!path()||(!s.perk&&s.casts>=target&&safe()&&!run.swarmActive));
  }
  // Tiny top-down picture of what a department does: Artie in the middle, Bills as squares, gems as diamonds.
  function sketch(id,perk){
    const h='<circle cx="60" cy="24" r="4" class="me"/>';
    const bill=(x,y)=>'<rect x="'+(x-3)+'" y="'+(y-3)+'" width="6" height="6" rx="1"/>';
    let g='';
    if(id==='sales'){
      const pts=perk===1?[[88,10],[100,26],[84,38],[104,12],[112,30],[94,40]]:[[88,10],[100,26],[84,38]];
      let from=[60,24],d='';
      for(const p of pts){d+='M'+from[0]+' '+from[1]+'L'+p[0]+' '+p[1];from=p;}
      g='<path d="'+d+'" class="bolt"/>'+pts.map(p=>bill(p[0],p[1])).join('');
    }else if(id==='collections'){
      const r=perk===1?36:19;
      g='<circle cx="60" cy="24" r="'+r+'" class="zone"/>'+[[40,14],[78,30],[52,36],[76,12]].map(p=>bill(p[0],p[1])).join('');
    }else{
      const r=perk===1?36:19,dm=(x,y)=>'<path d="M'+x+' '+(y-4)+'l4 4-4 4-4-4z" class="gem"/>';
      g='<circle cx="60" cy="24" r="'+r+'" class="zone"/>'+dm(36,12)+dm(86,34)+dm(28,34)+bill(100,12)+'<path d="M45 18l6 3M75 30l-6-3M44 31l7-4" class="pull"/>';
    }
    return '<svg class="sk" viewBox="14 0 98 48" aria-hidden="true">'+g+h+'</svg>';
  }
  function offers(){
    const p=path();
    if(p)return p.perks.map(([name,desc,stat],i)=>({name,desc,ink:p.ink,icon:p.icon,tag:p.name,
      sketch:sketch(p.id,i+1),facts:[stat[0],stat[1],stat[2]],kind:'perk'}));
    return paths.map((item,i)=>({...item,tag:'Rank '+ranks[i]+' / 3',
      desc:item.verb+' '+cost(i)+' '+item.unit+'. '+item.effect,
      sketch:sketch(item.id,0),kind:'dept',
      charge:'Charges every '+cost(i)+' '+item.unit+(demo?'':ranks[i]?' (rank '+ranks[i]+' saves '+ranks[i]+')':''),
      promo:item.perks.map(x=>x[0]).join(' or ')}));
  }
  function pick(i){
    if(!ready()||!Number.isInteger(i)||i<0||i>=(path()?2:3))return false;
    if(!path())s.index=i;
    else s.perk=i+1;
    world.sound(s.perk?'promotion':'stamp',hero.x,hero.z);
    return true;
  }
  function add(i,n){
    if(s?.index===i)s.charge=Math.min(cost(i)*2,s.charge+n);
  }
  function zap(){
    let from=hero;
    const hit=new Set();
    for(let i=0;i<(s.perk===1?6:3);i++){
      let to,best=i?3.5:6;
      for(const b of bills){
        if(hit.has(b)||!world.usable(b))continue;
        const d=dist(from,b);
        if(d<best&&clear(from,b)){to=b;best=d;}
      }
      if(!to)break;
      hit.add(to);world.arc(from.x,1,from.z,to.x,.85,to.z,.28);
      world.strike(to,4,from.x,from.z,1.7);from=to;
    }
  }
  function cast(){
    const i=s.index,ice=i===1,r=ice&&s.perk===1?6:3;
    s.charge-=cost(i);s.casts++;s.cool=demo?5:4;
    burst={x:hero.x,z:hero.z,life:.55,i,r};
    world.sound(['voltage','chill','cash'][i],hero.x,hero.z);
    if(!prefs.motion)power.pulse(hero.x,hero.z,i?r:1.5,.39,['orange','blue','teal'][i],.85);
    if(i===0)return zap();
    if(!ice){
      for(const g of gems)if(dist(hero,g)<(s.perk===1?8:4)&&clear(hero,g))g.pulled=true;
      if(s.perk===2)hero.hp=Math.min(hero.maxHp,hero.hp+1);
    }
    for(const b of bills){
      if(!world.usable(b)||dist(hero,b)>r||!clear(hero,b))continue;
      if(ice&&!(b.holdBorn===b.born&&b.hold>2)){
        b.hold=2;b.holdBorn=b.born;b.holdKind='frost';
      }
      world.strike(b,ice&&s.perk===2?6:1,hero.x,hero.z,ice?0:7);
    }
  }
  function deliver(){
    for(let i=0;i<32;i++){
      const a=(demo?0:s.jobs[0]*1.57)+s.sent*2.1+i*2.4,r=(demo?3:4.6)-Math.floor(i/8)*.55;
      const p={x:hero.x+r*Math.cos(a),z:hero.z+r*Math.sin(a)};
      if(!room.free(p.x,p.z,.48)||!crowd.reachable(p,.48)||!clear(hero,p))continue;
      s.mail={...p,id:s.prizes[s.sent++%3],left:12};
      world.sound('mail',p.x,p.z);
      return;
    }
    s.due=2;
  }
  function tick(dt){
    if(!s||!path())return;
    if(burst&&(burst.life-=dt)<=0)burst=null;
    s.boost=Math.max(0,s.boost-dt);s.left=Math.max(0,s.left-dt);
    s.cool=Math.max(0,s.cool-dt);
    if(s.charge>=cost(s.index)&&!s.cool&&!run.hold)cast();
    const m=s.mail;
    if(!m){
      if(!safe()||room.chaos.mission||room.incidents.leader||room.incidents.event||run.swarmActive)return;
      if((s.due-=dt)<=0)deliver();
      return;
    }
    if(dist(hero,m)<1&&clear(hero,m)){
      const full=m.id===1&&hero.hp>=hero.maxHp;
      if(m.id===0||full){
        const before=run.ledger.total;
        run.ledger.collect(full?3:6,run.age);
        s.notice='+'+(run.ledger.total-before)+' coins';
      }else if(m.id===1){
        const heal=Math.min(3,hero.maxHp-hero.hp);
        hero.hp+=heal;s.notice='+'+heal+' HP';
      }else{
        s.boost=8;s.notice='Double speed · 8s';
      }
      s.left=2.5;s.claimed++;
      world.sound('promotion',m.x,m.z);
      if(!prefs.motion)power.pulse(m.x,m.z,1.6,.4,'orange',.9);
    }else if(!safe()||(m.left-=dt)>0)return;
    s.mail=null;s.due=demo?8:38;
  }
  function line(){
    const p=path();
    if(!p)return '';
    const goal=s.perk?p.perks[s.perk-1][0]:s.casts+'/'+target+' to promote';
    const n=cost(s.index);
    const progress=s.charge>=n&&s.cool>0?'Ready in '+Math.ceil(s.cool)+'s':Math.min(n,Math.floor(s.charge))+'/'+n+' '+p.unit;
    return goal+' · '+progress;
  }
  function report(){
    const p=path();
    if(!p)return '';
    return p.name+' · '+(s.perk?p.perks[s.perk-1][0]:'No promotion')+' · '+s.casts+' pulses · '+s.claimed+' deliveries';
  }
  return {begin,reset,tick,pick,offers,line,report,target,connect(w){world=w;},
    save:()=>s&&({...s,mail:s.mail&&{...s.mail}}),
    walk:d=>add(0,d),paid:()=>add(1,1),gem:()=>add(2,1),
    order:(key,n)=>s?.[key]?.[n]??n,
    get pending(){return ready();},get current(){return s&&path();},
    get promotion(){return s?.perk?path().id:null;},
    get speed(){
      if(s?.boost>0)return 2;
      return s?.index===0&&s.perk===2?1.2:1;
    },
    get burst(){return burst;},get delivery(){return s?.mail;},
    get message(){return s?.mail?mail[s.mail.id]+' · '+Math.ceil(s.mail.left)+'s':s?.left?s.notice:s?.boost?'Express · '+Math.ceil(s.boost)+'s':'';}
  };
}
