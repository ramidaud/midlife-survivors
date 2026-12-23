// Each tool has a different job. Support tools can progress without kills.
const OFFICE_TASKS={
  coffee:['damage',180],dadJoke:['uses',12],wordNo:['uses',15],remote:['finishes',16],
  spreadsheet:['damage',200],podcast:['damage',160],casserole:['finishes',18],
  phones:['uses',4],chair:['props',4],replyAll:['damage',240],ooo:['uses',18],
  sticky:['uses',9],thermo:['uses',6],cooler:['lures',24],toner:['prints',32]
};
function masteryRank(key,totals){
  const [metric,goal]=OFFICE_TASKS[key],n=totals?.[metric]||0;
  return n>=8*goal?3:n>=3*goal?2:n>=goal?1:0;
}
// A stamp needs one real shift. Existing mastery totals can span many.
const OFFICE_STAMPS={
  coffee:['Morning rush','hits',8,'coffee finishes'],
  dadJoke:['Full house','uses',6,'jokes told'],
  wordNo:['Hard pass','uses',7,'waves of No'],
  remote:['Channel surfer','hits',5,'remote finishes'],
  spreadsheet:['Balanced books','hits',6,'spreadsheet finishes'],
  podcast:['On air','hits',4,'podcast finishes'],
  casserole:['Dinner rush','hits',5,'spaghetti finishes'],
  phones:['Quiet hours','uses',2,'hits absorbed'],
  chair:['Chair meeting','meeting',1,'chair finish on a Bill lured by a cooler'],
  replyAll:['Inbox zero','hits',6,'Reply-All finishes'],
  ooo:['Long weekend','uses',10,'away pulses'],
  sticky:['Paper trail','uses',4,'trap volleys'],
  thermo:['Cold snap','uses',3,'freezing blasts'],
  cooler:['Office gossip','lures',8,'Bills drawn in'],
  toner:['Carbon copy','prints',12,'inky footprints']
};
function stampCount(stats,key){
  const metric=OFFICE_STAMPS[key][1];
  return (typeof stats[metric]==='number'?stats[metric]:stats[metric]?.[key])||0;
}
function shiftMastery(run,stats,hero,bank,stamps){
  const points={};
  for(const row of run.breakdown())points[toolKey(row.id)]=row.points;
  const results={};
  for(const key of Object.keys(OFFICE_TASKS)){
    if(key==='coffee'&&hero.skipCoffee)continue;
    if(key!=='coffee'&&!hero[key]&&!points[key]&&!stats.hits[key]&&!stats.uses?.[key])continue;
    const fresh={damage:points[key]||0,finishes:stats.hits[key]||0,props:stats.broken[key]||0,
      uses:stats.uses?.[key]||0,lures:key==='cooler'?stats.lures||0:0,prints:key==='toner'?stats.prints||0:0};
    const total={};
    for(const k in fresh)total[k]=(bank?.[key]?.[k]||0)+fresh[k];
    const count=stampCount(stats,key);
    results[key]={total,fresh,count,earned:count>=OFFICE_STAMPS[key][2],filed:!!stamps?.[key],old:masteryRank(key,bank?.[key])};
  }
  return results;
}
function masteryRows(rows,names){
  const badges=['Trainee','Copper','Silver','Gold'];
  const metrics={damage:'damage',uses:'activations',finishes:'finishes',props:'props smashed',lures:'Bills lured',prints:'ink trails'};
  return Object.entries(rows).sort(([,a],[,b])=>b.fresh.damage-a.fresh.damage).map(([key,r])=>{
    const [metric,step]=OFFICE_TASKS[key],rank=masteryRank(key,r.total);
    const cap=[1,3,8,8][rank]*step,n=r.total[metric]||0;
    const amount=v=>Number(v||0).toLocaleString('en-US');
    const [title,,goal,task]=OFFICE_STAMPS[key];
    const stamp=rank>r.old?'New · ':'';
    return '<li data-rank="'+rank+'"><b>'+names[key]+'</b><strong>'+stamp+badges[rank]+'</strong>'+
      '<div>'+amount(r.fresh.damage)+' damage · '+amount(r.fresh.finishes)+(r.fresh.finishes===1?' finish':' finishes')+' · '+amount(r.fresh.props)+(r.fresh.props===1?' prop':' props')+'</div>'+
      '<div class="track"><i style="width:'+Math.min(100,n/cap*100)+'%"></i></div>'+
      '<small>'+amount(n)+(rank===3?'':' / '+amount(cap))+' '+metrics[metric]+' · '+(rank===3?'Gold trim unlocked':badges[rank+1]+' trim')+'</small>'+
      '<div class="assignment" data-earned="'+(r.filed||r.earned)+'"><b>'+
      (r.filed?'Filed · ':r.earned?'Complete · ':'')+title+'</b> '+Math.min(goal,r.count)+'/'+goal+' '+task+'</div></li>';
  }).join('');
}
