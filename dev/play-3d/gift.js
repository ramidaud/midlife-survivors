// Gift card (Dec 25, Rami): no choosing. A slot machine pulls one, three or (very rarely) five upgrades
// for perks you already own, and the sheet says why you got it. Upgrades apply when the reels land.
window.createGiftSheet=function({hero,show,run,effects,prefs,slots,saves}){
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
  function reel(name,filler){
    const li=document.createElement('li'),win=document.createElement('div'),strip=document.createElement('div');
    win.className='window';strip.className='strip';
    const names=[];
    for(let i=0;i<8;i++)names.push(filler[Math.floor(Math.random()*filler.length)]);
    names.push(name);
    for(const n of names){const s=document.createElement('span');s.textContent=n;strip.append(s);}
    win.append(strip);li.append(win);reels.append(li);
    return {li,strip,rows:names.length};
  }
  function land(item,c){
    item.li.classList.add('landed');
    if(c.evolution)item.li.classList.add('evolution');
    const note=document.createElement('p');
    note.textContent=c.text;item.li.append(note);
    effects.ding();
  }
  cash.onclick=()=>{if(!cash.disabled){cash.disabled=true;slots();show('run');}};
  return function gift(tier,current,revealed=false,why){
    const mine=++token;
    const picks=roll(current,tier);
    $('#gift-heading').textContent='HOLIDAY BONUS';
    $('#gift-why').textContent=reason(why);
    $('#gift-tier').textContent=L.gifts[tier].name.toUpperCase()+' · '+tier+(tier===1?' UPGRADE':' UPGRADES');
    $('#fine').textContent='';
    reels.replaceChildren();
    cash.disabled=true;
    const filler=current.bonusChoices().concat(picks).map(c=>c.name);
    const items=picks.map(c=>reel(c.name,filler));
    show('gift');
    const before=hero.hp;
    hero.hp=Math.min(hero.maxHp,before+L.bonus.heal);
    const coins=run.ledger.gift(L.gifts[tier].coins,run.age);
    saves.choice(false,0,true); // paid now: a reload mid-spin resumes the run without paying twice
    function finish(){
      if(mine!==token)return;
      $('#fine').textContent=(hero.hp===before?'Full health':'+'+(hero.hp-before)+' HP')+' · +$'+coins+'k in your 401(k). '+L.gifts[tier].fine;
      cash.disabled=false;cash.focus();
    }
    const step=prefs.motion?0:L.reelMs;
    items.forEach((item,i)=>{
      const h=item.strip.firstElementChild.offsetHeight||48;
      const delay=prefs.motion?0:i*L.reelStagger,last=i===items.length-1;
      const done=()=>{if(mine!==token)return;land(item,picks[i]);if(last)finish();};
      if(!step){item.strip.style.transform='translateY(-'+(item.rows-1)*h+'px)';done();return;}
      item.strip.animate([{transform:'none'},{transform:'translateY(-'+(item.rows-1)*h+'px)'}],
        {duration:step+delay,easing:'cubic-bezier(.2,.8,.2,1)',fill:'forwards',delay:300}).onfinish=done;
    });
  };
};
