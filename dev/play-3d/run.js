// Step 3. Keep the rolled slot separate from the model and its current behaviour.
window.createRun = function({params,hero,bills,reserve,room,test}) {
  const {secondsPerYear,spawn:{waves},body,overdue,deaths}=OFFICE;
  const models={bill:'bill',spamCall:'bill',snackAttack:'bill',calendarInvite:'bill',lateFee:'lateFee'};
  const requested=Number(params.get('age'));
  const start=test ? 44 : Number.isFinite(requested) ? Math.max(40,Math.min(45,requested)) : 40;
  const duration=(45-start)*secondsPerYear;
  let age=start, seconds=0, paid=0, next=0, wave=0;
  function updateWave() {
    while (waves[wave+1] && age>=waves[wave+1].minAge) wave++;
  }
  updateWave();
  function roll() {
    const {mix}=waves[wave];
    let ticket=Math.random()*mix.reduce((sum,pair)=>sum+pair[1],0);
    for (const [kind,weight] of mix) if ((ticket-=weight)<=0) return kind;
    return mix[0][0];
  }
  // src/main.js createEnemy and hurtPlayer, src/data/swarms.js INTENSITY.
  // Only the segments intersecting [40,45] are needed. Damage tracks age at contact.
  function init(b,slot) {
    b.slot=slot;
    b.kind=models[slot];
    const stats=OFFICE[b.kind], years=age-40;
    b.fee=b.kind==='lateFee';
    b.hp=Math.max(1,Math.round(stats.hp*(1+years*.09)*(1+(hero.level-1)*.10)));
    b.speed=Math.round(stats.speed*(1+Math.min(.8,years*.012)));
    b.size=stats.size/OFFICE.bill.size;
    b.radius=body.billRadius*b.size;
    b.px=b.x; b.pz=b.z; b.phase=Math.random();
    b.dying=false; b.t=0; b.flash=0; b.roll=0; b.kx=0; b.kz=0; b.born=seconds;
    b.popAt=b.fee ? .16 : OFFICE.mix.pop;
  }
  function spawn(b) {
    // Stagger invoices in fixed-count tests so every row sees a mixed crowd.
    init(b,test && bills.length%3===0 ? 'lateFee' : roll());
    if (test) b.born-=Math.random()*(b.fee ? 6 : overdue.overdueAfterMs/1000);
  }
  function split(b) {
    // At the live cap, wait for space. Fixed-count diagnostics recycle an
    // existing fee for the second child so the row stays at its target.
    const other=test ? (bills.find(a=>a.fee && !a.dying) ||
      bills.find(a=>a!==b && !a.dying)) : reserve.pop();
    if (!other) return;
    if (!test) bills.push(other);
    other.x=b.x; other.z=b.z; other.face=b.face;
    init(b,'lateFee'); init(other,'lateFee');
    // Pop along screen X. Slide at furniture edges, then let chase blend from the centre.
    const offset=.32;
    room.move(b,b.radius,-offset,-offset);
    room.move(other,other.radius,offset,offset);
  }
  function tick(dt,spawnBill) {
    seconds+=dt;
    if (!test) {
      age=Math.min(45,start+seconds/secondsPerYear);
      if (seconds>=duration || age===45) {age=45;return true;}
      updateWave();
    }
    // A Bill can reach the shorter deadline exactly on Artie's 43rd birthday.
    const birthday=Math.max(0,(overdue.overdueEarlyUntilAge-age)*secondsPerYear);
    for (let i=bills.length-1;i>=0;i--) {
      const b=bills[i];
      if (b.dying) continue;
      const life=seconds-b.born;
      if (b.fee) {
        if (test && life>=6) init(b,roll());
        continue;
      }
      const left=Math.min(overdue.overdueEarlyMs/1000-life,
        Math.max(birthday,overdue.overdueAfterMs/1000-life));
      if (left<=0) split(b);
      else if (left<.32) b.roll=.16*Math.sin(left*70);
    }
    if (test || seconds<next) return false;
    // src/main.js spawnBill and the blended wave timer. Pack size stays
    // below 1.5 until age 45. The drip cap grows from 70 at 40 to 120 at 50.
    const cur=waves[wave], after=waves[wave+1], levels=hero.level-1;
    const blend=(age-cur.minAge)/(after.minAge-cur.minAge);
    const delay=cur.everyMs+(after.everyMs-cur.everyMs)*blend;
    next=Math.max(next,seconds-dt)+Math.round(delay*Math.max(.45,1-levels*.028))/1000;
    const cap=Math.round(70+5*(age-40));
    const pack=1+Math.floor(levels*.35);
    for (let i=0;i<pack && bills.length<cap;i++) spawnBill(false);
    return false;
  }
  const label=document.querySelector('#age');
  let shown;
  function displayAge() {
    const tenths=Math.floor(age*10);
    if (shown!==tenths) {shown=tenths;label.textContent='Age '+(tenths/10).toFixed(1);}
  }
  function result(killer) {
    displayAge();
    document.querySelector('#result').hidden=false;
    const title=document.querySelector('dialog h1'), line=document.querySelector('#line');
    if (killer) {
      title.textContent='Overdue!';
      document.querySelector('#summary').textContent=label.textContent+' · '+(killer==='lateFee'?'Late Fee':'Bill');
      const jokes=deaths[killer];
      line.textContent=jokes[Math.floor(Math.random()*jokes.length)];
    } else {
      title.textContent='You made it to 45';
      const total=Math.round(duration);
      const time=Math.floor(total/60)+':'+String(total%60).padStart(2,'0');
      document.querySelector('#summary').textContent=time+' · Bills paid '+paid;
      line.textContent='The Annual Performance Review is next.';
    }
  }
  document.querySelector('#again').onclick=()=>{
    const url=new URL(location.href);
    url.searchParams.delete('age');
    location.assign(url);
  };
  return {tick,spawn,init,result,displayAge,get age(){return age;},
    damage:b=>OFFICE[b.kind].damage+Math.round((age-40)/8),
    pay(b){if (!b.fee) paid++;}};
};
