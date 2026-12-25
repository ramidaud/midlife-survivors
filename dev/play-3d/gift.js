// Gift card (Dec 25, Rami): no choosing. A slot machine pulls one, three or (very rarely) five upgrades
// for perks you already own, and the sheet says why you got it. Upgrades apply when the reels land.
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
  // Each row is the perk's own picture beside its name, the same badge the level-up cards use.
  function row(c){
    const el=document.createElement('span'),name=document.createElement('b');
    name.textContent=c.name;
    const art=badge?badge({id:c.id,title:c.name,key:c.needs||c.id}):null;
    if(art)el.append(art);
    el.append(name);
    return el;
  }
  function reel(c,filler){
    const li=document.createElement('li'),win=document.createElement('div'),strip=document.createElement('div');
    win.className='window';strip.className='strip';
    const rows=[];
    for(let i=0;i<9;i++)rows.push(filler[Math.floor(Math.random()*filler.length)]);
    rows.push(c);
    for(const r of rows)strip.append(row(r));
    win.append(strip);li.append(win);reels.append(li);
    return {li,strip,rows:rows.length};
  }
  // Sparks burst from the landed reel. They are plain page elements, a dozen per reel, removed when done.
  function burst(item,big){
    if(prefs.motion)return;
    const n=big?16:10;
    for(let i=0;i<n;i++){
      const spark=document.createElement('i'),angle=(i/n)*Math.PI*2+Math.random()*.4,far=3+Math.random()*3.5;
      spark.className='spark';
      spark.style.setProperty('--dx',Math.cos(angle)*far+'rem');
      spark.style.setProperty('--dy',Math.sin(angle)*far*.7+'rem');
      item.li.append(spark);
      spark.onanimationend=()=>spark.remove();
    }
  }
  function land(item,c,last){
    item.li.classList.add('landed');
    if(c.evolution)item.li.classList.add('evolution');
    const note=document.createElement('p'),title=document.createElement('strong');
    title.textContent=c.name+' ';note.append(title,c.text);
    item.li.append(note);
    burst(item,last);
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
    const filler=current.bonusChoices().concat(picks);
    const items=picks.map(c=>reel(c,filler));
    $('#gift').classList.remove('jackpot');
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
      const h=item.strip.firstElementChild.offsetHeight||72;
      const delay=prefs.motion?0:i*L.reelStagger,last=i===items.length-1;
      const done=()=>{if(mine!==token)return;land(item,picks[i],last);if(last){if(tier>1&&!prefs.motion)$('#gift').classList.add('jackpot');finish();}};
      if(!step){item.strip.style.transform='translateY(-'+(item.rows-1)*h+'px)';done();return;}
      item.strip.animate([{transform:'none'},{transform:'translateY(-'+(item.rows-1)*h+'px)'}],
        {duration:step+delay,easing:'cubic-bezier(.2,.85,.25,1.08)',fill:'forwards',delay:300}).onfinish=done;
    });
  };
};
