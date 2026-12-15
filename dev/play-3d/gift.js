// The same focused buttons serve touch, keyboard and the standard gamepad.
window.createGiftSheet=function({show,run,effects,prefs,slots,saves}){
  const L=OFFICE.loot,$=s=>document.querySelector(s);
  const card=$('#plastic'),foil=$('#foil'),cash=$('#cash'),list=$('#payout');
  const visits={};
  let pending,drag;
  function scratch(){
    if(!pending||!document.querySelector("#gift.on"))return;
    const {tier,deck}=pending;
    pending=drag=null;
    const {rewards,coins}=redeemGift(tier,deck,run);
    saves.choice();
    foil.hidden=true;
    const rows=rewards.map(name=>{
      const row=document.createElement('li');
      row.textContent=name;row.style.visibility='hidden';list.append(row);
      return row;
    });
    const sum=document.createElement('li');
    list.append(sum);
    const start=performance.now();
    let shown=0;
    function roll(now){
      const elapsed=prefs.motion?Infinity:now-start;
      while(shown<rows.length&&elapsed>=shown*L.rollMs){
        rows[shown++].style.visibility='visible';
        effects.ding();
      }
      const part=Math.min(1,elapsed/Math.max(L.countMs,rows.length*L.rollMs));
      sum.textContent='+$'+Math.floor(part*coins)+'k · 401(k)';
      if(part<1)return requestAnimationFrame(roll);
      cash.disabled=false;cash.focus();
    }
    roll(start);
  }
  foil.onpointerdown=e=>{
    drag=e.clientX;foil.setPointerCapture(e.pointerId);
  };
  foil.onpointermove=e=>{
    if(drag==null)return;
    const distance=Math.abs(e.clientX-drag);
    foil.style.clipPath='inset(0 0 0 '+distance+'px)';
    if(distance>foil.clientWidth/3)scratch();
  };
  foil.onpointercancel=()=>{drag=null;foil.style.clipPath='';};
  foil.onclick=scratch;
  cash.onclick=()=>{
    if(cash.disabled||pending)return;
    cash.disabled=true;slots();show('run');
  };
  return function gift(tier,deck){
    const g=L.gifts[tier];
    pending={tier,deck};
    const index=(visits[tier]||0)%(L.fine.length+1);
    visits[tier]=index+1;
    card.dataset.tier=tier;
    $('#plastic b').textContent=g.name.toUpperCase();
    $('#plastic strong').textContent='$'+g.price;
    $('#plastic span').textContent=g.tag;
    $('#fine').textContent=index?L.fine[index-1]:g.fine;
    list.replaceChildren();
    list.style.setProperty('--rows',tier+1);
    cash.disabled=true;foil.hidden=false;foil.style.clipPath='';
    show('gift');foil.focus();saves.choice(false,tier);
  };
};
