// A scratch reveals choices. Save the remaining picks after each selection.
window.createGiftSheet=function({hero,show,run,effects,prefs,slots,saves}){
  const L=OFFICE.loot,$=s=>document.querySelector(s);
  const card=$('#plastic'),foil=$('#foil'),cash=$('#cash'),list=$('#payout');
  let remaining,deck,drag;
  function choices(){
    list.replaceChildren();
    $('#fine').textContent='Choose an upgrade · '+remaining+' left';
    for(const c of deck.bonusChoices()){
      const row=document.createElement('li'), button=document.createElement('button');
      button.className=c.evolution?'btn evolution':'btn';
      button.textContent=c.evolution?'EVOLVE · '+c.name:c.name;
      if(c.evolution){
        const desc=document.createElement('small');
        desc.textContent=c.text;button.append(desc);
      }
      button.title=c.text;
      button.onclick=()=>{
        if(!remaining||!list.contains(button))return;
        deck.redeem(c);
        effects.ding();
        saves.choice(false,--remaining,true);
        if(remaining)return choices();
        list.replaceChildren();
        $('#fine').textContent='Approved by Payroll. Enjoy it while it lasts.';
        cash.disabled=false;cash.focus();
      };
      row.append(button);list.append(row);
    }
    list.querySelector('button').focus();
  }
  function scratch(){
    if(foil.hidden||!remaining)return;
    drag=null;foil.hidden=true;
    const before=hero.hp;
    hero.hp=Math.min(hero.maxHp,before+L.bonus.heal);
    const coins=run.ledger.gift(L.gifts[remaining].coins,run.age);
    $('#plastic span').textContent=(hero.hp===before?'Full health':'+'+(hero.hp-before)+' HP')+' · +$'+coins+'k in your 401(k)';
    effects.ding();
    saves.choice(false,remaining,true);
    choices();
  }
  foil.onpointerdown=e=>{drag=e.clientX;foil.setPointerCapture(e.pointerId);};
  foil.onpointermove=e=>{
    if(drag==null)return;
    const distance=Math.abs(e.clientX-drag);
    foil.style.clipPath='inset(0 0 0 '+distance+'px)';
    if(distance>foil.clientWidth/3)scratch();
  };
  foil.onpointercancel=()=>{drag=null;foil.style.clipPath='';};
  foil.onclick=scratch;
  cash.onclick=()=>{if(!remaining){cash.disabled=true;slots();show('run');}};
  return function gift(tier,current,revealed=false){
    remaining=tier;deck=current;
    card.dataset.tier=tier;
    $('#gift-heading').textContent='HOLIDAY BONUS';
    $('#plastic b').textContent=L.gifts[tier].name.toUpperCase();
    $('#plastic strong').textContent=tier+'×';
    $('#plastic span').textContent=revealed?'Paid by Payroll':'Choose your upgrades · +'+L.bonus.heal+' HP';
    $('#fine').textContent=L.gifts[tier].fine;
    list.replaceChildren();list.style.setProperty('--rows',2);
    cash.disabled=true;foil.hidden=revealed;foil.style.clipPath='';
    show('gift');
    if(!prefs.motion)card.animate([{transform:'rotateY(85deg) scale(.65)'},{transform:'rotateY(-12deg) scale(1.06)'},{transform:'none'}],{duration:L.countMs});
    if(revealed)choices();
    else {foil.focus();saves.choice(false,tier);}
  };
};
