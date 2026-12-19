// Studio links stage the miniatures once, then let the usual wave schedule take over.
const regulars=[
  ['officeGossip',-2.92,-2.67],['calendarInvite',-1.85,-2.88],['threeAmThought',-.58,-2.8],
  ['groupChat',1.39,-2.88],['mathWorksheet',2.52,-2.68],['spamCall',3.44,-1.98],
  ['backTwinge',-2.53,-1.21],['bill',-1.15,-1.38],['snackAttack',1.25,-1.45],['lateFee',2.42,-1.06]
];
const guests=[
  ['gutterClog',-2.77,-2.4],['partyGuest',-1.28,-2.83],['taxNotice',1.32,-2.77],
  ['haggler',1.14,-1.44],['leafPile',-1.03,-1.51],['lawnMower',2.91,-2.33]
];

export async function prepareSwarmVisit(group) {
  const row=group==='guests'?guests:regulars;
  if (row===guests) {
    await import('../../src/data/enemies.js?v=445');
    for (const [kind] of guests) {
      if (kind==='partyGuest') continue;
      const enemy=window.ENEMIES[kind];
      OFFICE[kind]={...enemy,tint:enemy.color};
      VILLAINS_3D.on.push(kind);
    }
  }
  // Fit the outer characters on narrow screens and the back row in landscape.
  const aspect=innerWidth/innerHeight;
  OFFICE.view.close=Math.max(row===guests?6.8:7.05,(row===guests?7.4:8.1)/Math.sqrt(aspect),5.15*Math.sqrt(aspect));
  return (run,{x,z},bills,test)=>{
    if (test) {
      bills.forEach((bill,i)=>run.init(bill,row[i%row.length][0]));
      return;
    }
    for (const [kind,u,v] of row)
      run.spawnBill(x,z,true,kind,x+(u-v)*Math.SQRT1_2,z+(u+v)*Math.SQRT1_2);
  };
}
