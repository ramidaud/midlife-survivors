// Time in seconds, height and distance in metres. Keep the XP on the original pooled gem.
OFFICE.pack={
  default:'beat',
  snap:{rise:.09,hold:.04,fly:.28,spread:0},
  beat:{rise:.19,hold:.24,fly:.38,spread:0},
  wave:{rise:.16,hold:.09,fly:.38,spread:.44},
  height:1.28,burst:3
};
function liftPack(gems,hero,style){
  const a=OFFICE.pack[style];
  for(const g of gems){
    g.pulled=true;
    if(g.coin||g.flight)continue;
    const d=Math.hypot(g.x-hero.x,g.z-hero.z);
    g.flight={a,t:-a.spread*Math.min(1,d/6),x:g.x,z:g.z};
  }
}
function flyGem(g,h,dt,calm){
  const f=g.flight,{rise,hold,fly}=f.a;
  f.t+=dt;
  const r=Math.min(1,Math.max(0,f.t/rise)),k=Math.min(1,Math.max(0,(f.t-rise-hold)/fly));
  g.lift=(calm ? .22 : OFFICE.pack.height)*r*(2-r)*(1-k*k);
  g.x=f.x+(h.x-f.x)*k*k;
  g.z=f.z+(h.z-f.z)*k*k;
  return k===1;
}
