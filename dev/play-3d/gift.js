// Gift card (Dec 25, Rami): no choosing. A scratch-off lottery ticket pays one, three or (very rarely) five
// upgrades for perks you already own, and the sheet says why you got it. Upgrades apply when the ticket opens.
window.createGiftSheet=function({hero,show,run,effects,prefs,slots,saves,badge}){
  const L=OFFICE.loot,$=s=>document.querySelector(s);
  const cash=$('#cash'),reels=$('#reels');
  let token=0;
  function reason(why){
    const r=L.reasons;
    return r[why]||r.any[Math.floor(Math.random()*r.any.length)];
  }
  // Roll the upgrades one at a time so a card that just hit its max rank drops out of the next roll.
  function roll(deck,count){
    const out=[];
    for(let i=0;i<count;i++){
      const all=deck.bonusChoices(),fresh=all.filter(c=>!out.includes(c));
      const options=fresh.length?fresh:all,evo=options.filter(c=>c.evolution);
      const list=evo.length?evo:options;
      const c=list[Math.floor(Math.random()*list.length)];
      deck.redeem(c);out.push(c);
    }
    return out;
  }
  // One scratch cell: the prize (the perk's own picture, its name and what it does) sits under a foil panel.
  function cell(c){
    const li=document.createElement('li'),prize=document.createElement('div'),words=document.createElement('div');
    prize.className='prize';
    const art=badge?badge({id:c.id,title:c.name,key:c.needs||c.id}):null;
    if(art)prize.append(art);
    const name=document.createElement('b'),text=document.createElement('p');
    name.textContent=c.name;text.textContent=c.text;
    words.append(name,text);prize.append(words);
    const foil=document.createElement('div'),label=document.createElement('span'),coin=document.createElement('i');
    foil.className='foil';foil.setAttribute('aria-hidden','true');
    label.textContent='SCRATCH';coin.className='coin';
    foil.append(label);
    li.append(prize,foil,coin);reels.append(li);
    if(c.evolution)li.classList.add('evolution');
    return {li,foil,coin};
  }
  // The foil is clipped away along a jagged edge that sweeps back and forth, the way a coin scratches it.
  const SWEEP=[-12,38,16,64,44,112];
  function edge(x){
    const d=7;
    return 'polygon('+x+'% 0,'+(x+d)+'% 20%,'+(x-d)+'% 40%,'+(x+d)+'% 60%,'+(x-d)+'% 80%,'+x+'% 100%,100% 100%,100% 0)';
  }
  // Shavings fly off the foil. They are plain page elements, removed when their animation ends.
  function shavings(item,n,far){
    for(let i=0;i<n;i++){
      const bit=document.createElement('i'),angle=(i/n)*Math.PI*2+Math.random()*.4,dist=far*(.6+Math.random()*.6);
      bit.className='spark';
      bit.style.setProperty('--dx',Math.cos(angle)*dist+'rem');
      bit.style.setProperty('--dy',Math.sin(angle)*dist*.7+'rem');
      item.li.append(bit);
      bit.onanimationend=()=>bit.remove();
    }
  }
  function confetti(box){
    const colors=['var(--ms-accent)','var(--ms-paper)','var(--ms-ok)','var(--ms-text)'];
    for(let i=0;i<28;i++){
      const bit=document.createElement('i');
      bit.className='confetto';
      bit.style.setProperty('--x',(Math.random()*100)+'%');
      bit.style.setProperty('--sway',(Math.random()*6-3)+'rem');
      bit.style.setProperty('--spin',(Math.random()*720-360)+'deg');
      bit.style.setProperty('--wait',(Math.random()*500)+'ms');
      bit.style.setProperty('--fall',(1500+Math.random()*1200)+'ms');
      bit.style.background=colors[i%colors.length];
      box.append(bit);
      bit.onanimationend=()=>bit.remove();
    }
  }
  function countUp(el,total,ms,mine){
    const t0=performance.now();
    (function tick(now){
      if(mine!==token)return;
      const k=Math.min(1,(now-t0)/ms);
      el.textContent='$'+Math.round(total*(1-Math.pow(1-k,3)))+'k';
      if(k<1)requestAnimationFrame(tick);
    })(t0);
  }
  cash.onclick=()=>{if(!cash.disabled){cash.disabled=true;slots();show('run');}};
  const WIN={1:'WINNER!',3:'TRIPLE WIN!',5:'MEGA JACKPOT!'};
  return function gift(tier,current,revealed=false,why){
    const mine=++token;
    const picks=roll(current,tier);
    const ticket=$('#ticket'),stamp=$('#stamp'),payout=$('#payout-n');
    $('#gift-heading').textContent='HOLIDAY BONUS';
    $('#gift-why').textContent=reason(why);
    $('#gift-tier').textContent=L.gifts[tier].name.toUpperCase()+' · '+tier+(tier===1?' UPGRADE':' UPGRADES');
    $('#fine').textContent='';
    reels.replaceChildren();
    ticket.dataset.tier=tier;ticket.classList.remove('won');
    ticket.querySelectorAll('.confetto').forEach(e=>e.remove());
    stamp.textContent='SCRATCH & WIN';payout.textContent='$0k';
    cash.disabled=true;
    const items=picks.map(cell);
    $('#gift').classList.remove('jackpot');
    show('gift');
    const before=hero.hp;
    hero.hp=Math.min(hero.maxHp,before+L.bonus.heal);
    const coins=run.ledger.gift(L.gifts[tier].coins,run.age);
    saves.choice(false,0,true); // paid now: a reload mid-spin resumes the run without paying twice
    const live=[];
    function finish(){
      if(mine!==token)return;
      $('#fine').textContent=(hero.hp===before?'Full health':'+'+(hero.hp-before)+' HP')+' · '+L.gifts[tier].fine;
      cash.disabled=false;cash.focus();
    }
    function win(){
      if(mine!==token)return;
      stamp.textContent=WIN[tier]||'WINNER!';
      ticket.classList.add('won');
      if(prefs.motion){payout.textContent='$'+coins+'k';finish();return;}
      if(tier>1)$('#gift').classList.add('jackpot');
      confetti(ticket);
      effects.ding();
      countUp(payout,coins,900,mine);
      setTimeout(finish,950);
    }
    ticket.onclick=()=>live.forEach(a=>{try{a.finish();}catch(e){}}); // tap the ticket to skip ahead
    let left=items.length;
    const landed=(item,c)=>{
      if(mine!==token)return;
      item.foil.remove();item.coin.remove();
      item.li.classList.add('landed');
      if(!prefs.motion){shavings(item,tier>1?14:10,4);effects.ding();}
      if(--left===0)win();
    };
    if(prefs.motion){
      items.forEach((item,i)=>landed(item,picks[i]));
      return;
    }
    items.forEach((item,i)=>{
      const keys=SWEEP.map((x,k)=>({clipPath:edge(x),offset:k/(SWEEP.length-1)}));
      const opts={duration:L.scratchMs,delay:350+i*L.scratchStagger,easing:'ease-in-out',fill:'both'};
      const a=item.foil.animate(keys,opts);
      const ride=item.coin.animate(SWEEP.map((x,k)=>({left:x+'%',top:(k%2?'72%':'22%'),offset:k/(SWEEP.length-1)})),opts);
      live.push(a,ride);
      a.onfinish=()=>landed(item,picks[i]);
    });
  };
};
