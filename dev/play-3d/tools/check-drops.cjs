// Isolate the existing early policies from kill rate. Feed both cases the
// same item positions and rolls per seed. No combat or save access.
const assert=require('node:assert/strict');
global.window=global;
require('../data');require('../loot');
const L=OFFICE.loot;
const base=JSON.parse(JSON.stringify(L));
function simulate(gated){
  L.earlyDrink=gated?base.earlyDrink:{...base.earlyDrink,seconds:0};
  L.meals=gated?base.meals:{...base.meals,cap:Infinity,spacing:0};
  let total=0,drinks=0,early=0,first=[];
  for(let seed=1216;seed<1316;seed++){
    let s=seed;
    const rnd=()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296);
    let found=false;
    const loot=createLoot({hero:{x:0,z:0,drink:0},bills:[],gems:[],desks:[]});
    const meals=[];
    for(let sec=0;sec<300;sec++){
      loot.tick(1);
      const x=1+rnd()*6,z=rnd()*6,roll=rnd();Math.random=()=>roll;
      if(sec%5===0&&loot.spawn(sec%10?'salad':'pizza',x,z)){
        total++;
        if(gated){
          const recent=meals.filter(m=>sec-m.sec<24);
          assert(recent.length<2&&recent.every(m=>Math.hypot(x-m.x,z-m.z)>=3.5));
        }
        meals.push({x,z,sec});
      }
      if(sec%20===0&&loot.spawn('jolt',x,z)){
        drinks++;if(sec+1<180){early++;if(gated)assert(Math.hypot(x,z)>=3.4);}
        if(!found){first.push(sec+1);found=true;}
      }
    }
  }
  return {mealsPerMinute:total/500,drinksPerRun:drinks/100,earlyPerRun:early/100,medianFirst:first.sort((a,b)=>a-b)[50]};
}
const control=simulate(false),office=simulate(true);
assert(office.earlyPerRun<control.earlyPerRun&&office.mealsPerMinute<control.mealsPerMinute);
console.log({control,office});
