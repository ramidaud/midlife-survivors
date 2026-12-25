// The run clock owns all lifetimes. Opening a sheet stops calls to tick.
window.createLoot=function({trace,hero,run,gems,bills,desks,visible,leave,sweep,taken,extraGem,achieve,pop,open}){
  const L=OFFICE.loot,  floor=[], spare=[];
  const weights=L.items.weights, kinds=Object.keys(weights);
  const total=kinds.reduce((n,k)=>n+weights[k],0);
  const names={pizza:'Leftover Pizza',salad:'Desk Salad',cake:'Birthday Cake',
    pack:'Fanny Pack',jolt:'Energy Drink',pto:'PTO Day'};
  const eaten=[],meals=[];
  let dry=0,pizzaAt=0,count=0,clock=0;
  function reset(){
    meals.length=eaten.length=0;
    while(floor.length)spare.push(floor.pop());
    hero.drink=hero.velocity=dry=pizzaAt=count=clock=0;
  }
  function spawn(kind,x,z,value=0,desk=false,preview=false){
    if(kind==='gift')return false;
    const early=L.earlyDrink;
    if(!preview && kind==='jolt' && clock<early.seconds &&
        (Math.hypot(hero.x-x,hero.z-z)<early.distance || Math.random()>=early.keep))return false;
    const item=!!weights[kind];
    if(!preview&&(item||kind==='salad')){
      let n=0;
      for(let i=0;i<floor.length;i++)if(item?weights[floor[i].kind]:floor[i].kind==='salad')n++;
      if(n>=(item?L.items.cap:L.salad.cap))return false;
    }
    if(!preview && (kind==='pizza'||kind==='salad')){
      const {window,cap,spacing}=L.meals;
      while(meals.length && clock-meals[0].at>=window)meals.shift();
      const near=p=>Math.hypot(p.x-x,p.z-z)<spacing;
      if(meals.length>=cap || meals.some(near) || floor.some(p=>(p.kind==='pizza'||p.kind==='salad')&&near(p)))return false;
      meals.push({x,z,at:clock});
    }
    const p=spare.pop()||{};
    p.x=x;p.z=z;p.kind=kind;p.value=value;p.desk=desk;p.born=clock;
    p.life=item?L.items.life:L[kind]?.life||Infinity;
    floor.push(p);
    trace?.('drop',{kind,x,z});
    return true;
  }
  function bonus(why){
    const roll=Math.random(), odds=L.bonus;
    open(roll<odds.five?5:roll<odds.five+odds.three?3:1,why);
  }
  function drop(b){
    if(b.isBoss||b.boss){
      if(b.bonusPaid)return;
      b.bonusPaid=true;
      bonus(b.kind);
      return;
    }
    if(b.kind==='bill'&&clock>=pizzaAt&&Math.random()<L.pizza.chance){
      spawn('pizza',b.x,b.z);pizzaAt=clock+L.pizza.cooldown;
    }
    if(b.kind==='lateFee'||b.kind==='officeGossip'){
      if(++dry>=L.salad.pity||Math.random()<L.salad.chance){
        dry=0;
        if(!spawn('salad',b.x,b.z))extraGem(b);
      }
    }
    if(Math.random()<L.items.chance){
      let roll=Math.random()*total;
      for(let i=0;i<kinds.length;i++){
        if((roll-=weights[kinds[i]])<0){spawn(kinds[i],b.x,b.z);break;}
      }
    }
  }
  function birthday(age){
    if(L.cakes[age]&&!eaten.includes(age)){
      let best=Infinity,desk;
      for(let i=0;i<desks.length;i++){
        const d=desks[i],dist=(d.x-hero.x)**2+(d.z-hero.z)**2;
        if(dist<best){best=dist;desk=d;}
      }
      if(desk)spawn('cake',desk.x,desk.z,age,true);
    }
  }
  function take(p){
    count++;pop(p.kind);
    let text;
    if(p.kind==='jolt'){
      hero.drink=L.drink.seconds;text='Nothing can touch you · '+hero.drink+'s';
    }else if(p.kind==='pack'){
      for(let i=0;i<gems.length;i++)gems[i].pulled=true;
      text='Every gem and coin is on its way.';
    }else if(p.kind==='pto'){
      // With sweep the screen clears in waves (powerups.js); leave is the instant fallback.
      const out=[];
      for(let i=bills.length-1;i>=0;i--){
        const b=bills[i];
        if(b.dying||b.isBoss||b.boss||!visible(b))continue;
        if(sweep)out.push(b);else leave(b,i);
      }
      if(sweep)sweep(out);
      text='Out of office.';
    }else{
      const max=hero.maxHp||OFFICE.player.hp;
      let amount=L.pizza.heal;
      if(p.kind==='pizza'){
        if(run.pizzaAfterSlow)achieve('pizzaAfterSlow');
      }else{
        if(p.kind==='cake')eaten.push(p.value);
        const cake=L.cakes[p.value];
        amount=Math.max(cake?cake[1]:L.salad.min,Math.floor(max*(cake?cake[0]:L.salad.fraction)));
      }
      if(p.kind!=='cake')amount=Math.round(amount*(hero.foodMult||1));
      const before=hero.hp;
      hero.hp=Math.min(max,before+amount);
      text=hero.hp>before?'+'+(hero.hp-before)+' HP':'Full already.';
    }
    if(taken)taken(p.kind);
    if(!run.doors.speaking)run.router.story(names[p.kind],text,run.seconds);
  }
  function tick(dt){
    if(dt<=0)return;
    clock+=dt;
    hero.drink=Math.max(0,hero.drink-dt);
    for(let i=floor.length-1;i>=0;i--){
      const p=floor[i];
      p.life-=dt;
      if(p.life>0&&Math.hypot(p.x-hero.x,p.z-hero.z)>(p.desk?L.deskReach:L.radius))continue;
      floor[i]=floor[floor.length-1];floor.pop();spare.push(p);
      if(p.life<=0)continue;
      take(p);
    }
  }
  function start(params){
    reset();
    if(params.get('loot')==='all'){
      // Three items together only for this contact sheet. Normal drops still obey the cap.
      ['pizza','salad','cake','pack','jolt','pto'].forEach((k,i)=>{
        const x=(i%3-1)*1.46,y=[-2.15,1.37,2.94][Math.floor(i/3)];
        spawn(k,hero.x+(x-y)*Math.SQRT1_2,hero.z+(x+y)*Math.SQRT1_2,
          k==='cake'?45:0,false,true);
      });
    }
    if(params.get('drink')==='1')hero.drink=L.drink.seconds;
    // ?power=pto|jolt|pack drops one item beside Artie to try the moment.
    const power=params.get('power');
    if(weights[power])spawn(power,hero.x+1.2,hero.z-1.2,0,false,true);
    const tier=Number(params.get('gift'));
    if(L.gifts[tier])open(tier);
  }
  function save(out){
    out.meals=meals;out.clock=clock;out.dry=dry;out.pizzaAt=pizzaAt;out.count=count;out.eaten=eaten;
  }
  function restore(s){
    reset();({clock,dry,pizzaAt,count}=s);
    if(Array.isArray(s.meals))meals.push(...s.meals.slice(-L.meals.cap));
    for(const age of s.eaten)eaten.push(age);
  }
  return {save,restore,floor,spawn,tick,bonus,birthday,drop,start,reset,get count(){return count;},get clock(){return clock;},
    get shield(){return hero.drink>0;}};
};
