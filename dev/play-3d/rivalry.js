// A match is a department, a fixed loadout and a versioned wave schedule.
// No player identity, saved career, inputs or replay data in a challenge.
function officeChallenge(params){
  const index=OFFICE_HEADS.findIndex(h=>h.id===params.get('rival'));
  if(index<0)return null;
  const head=OFFICE_HEADS[index],mark=Number(params.get('mark'));
  const keep=new URLSearchParams({nostats:'1',save:'fresh',title:'0',hero:'artie',soundcheck:'personality',
    set:'auto',kit:'afterdark',wing:head.id,rival:head.id});
  for(const name of ['noir','quality','motion'])if(params.has(name))keep.set(name,params.get(name));
  for(const name of [...params.keys()])params.delete(name);
  keep.forEach((v,k)=>params.set(k,v));
  const key='ms3d.rival.v1.'+head.id;
  let seed,wave,best,temporary=false;
  const traps=new Set();
  try{
    const row=JSON.parse(localStorage.getItem(key));
    if(row&&['ms','dealt','taken'].every(k=>Number.isSafeInteger(row[k])&&row[k]>=0)&&row.ms>0&&row.ms<=60000)best=row;
  }catch{}
  const target=Number.isInteger(mark)&&mark>0&&mark<=60000?Math.round(mark/10)*10:0;
  const match={head,index,target,traps,
    get best(){return best;},get temporary(){return temporary;},
    reset(){
      seed=491+index*101;wave=0;traps.clear();match.result=null;
      match.ready=false;
    },
    // Keep rendering and audio out of the gameplay draw.
    random(){
      seed=(Math.imul(1664525,seed)+1013904223)>>>0;
      return seed/4294967296;
    },
    waves(seconds,spawn){
      if(!match.ready||match.result||seconds<1.5+wave*2.5)return;
      const angle=(wave*5+index*2)*Math.PI/8;
      const amount=4+Math.min(4,Math.floor(wave/3));
      wave++;
      for(let i=0;i<amount;i++){
        const a=angle+(i-amount/2)*.18;
        spawn(i===0&&wave%3===0?'snackAttack':'bill',Math.cos(a)*5,Math.sin(a)*5);
      }
    },
    finish(won,run){
      if(match.result)return match.result;
      const ms=Math.max(10,Math.round(run.seconds*100)*10);
      const previous=best;
      const record=won&&(!previous||ms<previous.ms);
      const row={ms,dealt:run.dealt,taken:run.taken};
      if(record){
        best=row;
        try{localStorage.setItem(key,JSON.stringify(row));}catch{temporary=true;}
      }
      return match.result={...row,won,previous,record,traps:traps.size,
        song:!won?null:!row.taken?'perfect':traps.size>=2?'double':record&&previous?'record':'clear'};
    }
  };
  match.reset();
  return match;
}
function rivalryLink(head,noir,ms){
  const query=new URLSearchParams({nostats:1,save:'fresh',rival:head.id,noir:noir?1:0,v:GAME_VERSION.build});
  if(ms)query.set('mark',ms);
  return location.pathname+'?'+query;
}
