// An evolution unlocks one decision. Keep the fork separate from saved base
// stats so reloading a shift never applies a multiplier twice.
function createLegendaryMutations({getDeck,demo}){
  const catalog={
    coffee:['Bottomless','Five cups in a fan','Espresso','Three tight shots pierce six Bills'],
    dadJoke:['Open mic','A wider wave catches the back row','Encore','A second wave hits after 0.45s'],
    wordNo:['Personal space','Double the shove','Sick leave','Heal on every pulse'],
    remote:['Channel surf','Two extra remotes','Rewind','Returning remotes hit twice as hard'],
    spreadsheet:['Outer orbit','A second, wider orbit','Fast track','Faster spins and repeat hits'],
    podcast:['Surround','Also fire backward','Deep dive','Double the pierce limit'],
    casserole:['Buffet','Three bowls over a wider area','Takeout','One bowl follows you'],
    phones:['Quiet hours','Recharge twice as fast','Feedback','A larger blast freezes Bills'],
    chair:['Motor pool','Five chairs fan out','Return trip','Chairs rebound and hit again'],
    replyAll:['Forward','Three more jumps per chain','BCC','An extra chain starts nearby'],
    ooo:['Long weekend','A wider slow field','Time off','Freeze nearby Bills on each tick'],
    sticky:['Paper trail','Lay a second ring of traps','Fine print','Each trap roots nearby Bills'],
    cooler:['Open invite','Draw Bills from farther away','Water main','Puddles last twice as long'],
    toner:['Double shift','Blind Bills for longer','Ink spill','Wider aftershocks from inky footsteps'],
    thermo:['Cold front','Wider freeze radius','Deep freeze','Freeze Bills twice as long']
  };
  const mods={},keys=Object.keys(catalog);
  const owned=()=>keys.filter(k=>getDeck()?.evolved(k));
  function reset(saved){
    for(const k of keys){
      delete mods[k];
      if(saved?.[k]===1||saved?.[k]===2)mods[k]=saved[k];
    }
  }
  function apply(picks){
    for(const k of owned())if((demo||!mods[k])&&(picks[k]===1||picks[k]===2))mods[k]=picks[k];
  }
  return {mods,catalog,owned,reset,apply,demo,save:()=>({...mods}),pending:()=>keys.some(k=>!mods[k]&&getDeck()?.evolved(k))};
}
