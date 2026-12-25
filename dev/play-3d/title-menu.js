// Step 8. Only 3D progress belongs here. Step 9: counters come from the 3D career file
// (a copy seeded once from the 2D save, Rami's pick Dec 14). Never write the 2D save here.
function titleMenu(app, stage, prefs) {
  const $=s=>app.querySelector(s), all=s=>Array.from(app.querySelectorAll(s));
  const transfer=window.officeTransfer?.();
  const fmt=n=>Number(n).toLocaleString('en-US');
  const sheet=$('#sheet'), scrim=$('#scrim'), punch=$('#punch');
  // What's new (Dec 15, Rami): read the shared changelog (src/data/version.js),
  // newest first, so the title always says what changed most recently.
  const notes=(window.GAME_VERSION&&GAME_VERSION.changelog)||[], latestNote=notes[0]||{};
  const esc=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
  const shortVer=v=>String(v||'').replace(/^V\. /,'V');
  {const line=document.querySelector('#ver-line');if(line&&latestNote.ver)line.textContent=shortVer(latestNote.ver)+' · '+(latestNote.title||'What’s new');}
  const row=(title,line,id,icon='star')=>`<button class="row" ${id?'data-sheet="'+id+'"':'disabled'}>
    <span class="r-ico ${icon}"></span><span class="r-text"><b>${title}</b><small>${line}</small></span>
    ${id?'<span class="chev"></span>':''}</button>`;
  let shifts=0,oldest=40,best=0,coins=0,earned=0,source,employee=0,career=null;
  let saves,saved;
  // Life Dial (Dec 16). Only play the age preview while its sheet is open.
  const dial=window.titleDial?titleDial(app,stage,prefs,()=>!sheet.hidden&&!$('#dial').hidden&&app.classList.contains('on')):null;
  dial?.init();
  function refresh(){
    saved=saves?.read();
    const label=saved?'Age '+Math.floor(saved.run.age)+' · Level '+saved.hero.level:'No saved shift';
    $('#continue').hidden=$('#continue').disabled=!saved;
    $('#continue').className='btn '+(saved?'primary':'secondary');
    punch.className='btn '+(saved?'secondary':'primary');
    punch.querySelector('.punch-label').textContent=saved?'NEW SHIFT':'PUNCH IN';
    const sync=career?.canTransfer&&transfer?.backup?.status();
    $('#continue small').textContent=saved&&sync?.linked?'Lv '+saved.hero.level+' · '+(sync.busy?'Saving…':sync.retry?'Sync pending':sync.text.startsWith('Saved')?'Cloud saved':'Check File'):label;
    if(career){
      const m=career.latest();
      shifts=m.runsPlayed;oldest=Math.floor(m.bestAge);best=m.bestScore;coins=m.coins;
      earned=ACHIEVEMENTS.filter(a=>m.achievements.unlocked[a.id]).length;
      $('#f-coins').textContent=fmt(coins)+'k';
      shopOffer($('#career-shop'),m);
      // The dot means something is affordable right now.
      $('#shop-dot').hidden=!META_SHOP.some(i=>!shopItemLocked(i,m)&&(m.ranks[i.id]||0)<i.maxRank&&shopPrice(i,m)<=coins);
    } else $('#shop-dot').hidden=true;
    if(career)showKit();
    if(career&&window.retirementAge)dial?.setMax(retirementAge(career.latest()));
    $('#f-badge').textContent=oldest;
    $('#f-hello').textContent=saved||shifts||best?'Welcome back.':'Welcome, new hire.';
    $('#f-sub').textContent=saved?label:shifts?shifts+' shifts · best '+fmt(best):'Employee file';
    $('#file-panel .file-body').innerHTML=`<p class="hello">${$('#f-hello').textContent}</p>
      ${career?.canTransfer?row('3D CLOUD SAVE',esc(transfer?.backup?.label()||'Save on another device'),'cloud','cloud'):''}
      ${career?.canTransfer?row('BRING OVER 2D PROGRESS','Google sign-in or this device','transfer','cloud'):''}
      <ul class="feed">${saved?'<li><span class="ft">SAVED</span>'+label+'</li>':''}<li class="news"><span class="ft">NEWS</span><button class="link" data-sheet="news">${esc(latestNote.teaser||'')}</button></li>
      <li class="todo"><span class="ft">TO-DO</span>Survive to retirement at ${career&&window.retirementAge?retirementAge(career.latest()):65}.</li></ul>
      <div class="stats"><div><b>${oldest}</b>oldest age</div><div><b>${fmt(best)}</b>best score</div>
      <div><b>${career?fmt(coins)+'k':'—'}</b>401(k)</div><button data-sheet="ach"><b>${career?earned:'—'}</b>achievements</button></div>
      <p class="foot">${shifts} career shifts</p>`;
  }
  function records(){
    const unlocked=career.latest().achievements.unlocked;
    const date=new Intl.DateTimeFormat(undefined,{dateStyle:'medium'});
    const rows=ACHIEVEMENTS.map(a=>{
      const at=unlocked[a.id],coming=!WIRED_ACHIEVEMENTS.has(a.id);
      const status=at?'Earned'+(typeof at==='number'?' · '+date.format(at):''):
        coming?'COMING TO 3D':'Locked';
      return `<div class="row record" tabindex="0">
        <span class="row-text"><b>${a.name}</b><small>${achievementDescription(a)}</small>
          <small class="${at?'earned':coming?'future':''}">${status}</small></span>
        <strong>+${a.reward}k</strong></div>`;
    });
    return ['HR','Achievements',`<p>${ACHIEVEMENTS.filter(a=>unlocked[a.id]).length} of ${rows.length} earned</p><div id="records">${rows.join('')}</div>`];
  }
  function challenges(){
    const links=OFFICE_HEADS.map(head=>{
      const match=officeChallenge(new URLSearchParams({rival:head.id}));
      const detail=match.best?'Best '+(match.best.ms/1000).toFixed(2)+'s':head.tip;
      return '<a class="row" href="'+rivalryLink(head,prefs.noir)+'"><span class="r-text"><b>'+head.dept+' · '+head.name+'</b><small>'+detail+'</small></span><span class="chev"></span></a>';
    });
    return ['OFFICE RIVALRIES','Choose a boss','<p>Race the clock as Artie with six weapons. Your saved shift stays here.</p>'+links.join('')];
  }
  const sheets={
    rivals:challenges,
    cloud:()=>['EMPLOYEE FILE','3D cloud save','<div id="transfer-body"></div>'],
    transfer:()=>['EMPLOYEE FILE','2D progress','<div id="transfer-body"></div>'],
    file:()=>['HR','Your employee file',$('#file-panel .file-body').innerHTML],
    scores:()=>['HR','Leaderboard','<div id="board-body"></div>'],
    extras:()=>['HR','Extras',
      // Floor 40 rotation: one Watch intro row per opening film.
      '<button class="row" data-replay="desk-codex">Watch intro</button>'+
      row('Achievements','Performance record','ach')+row('What’s new',esc(latestNote.title||''),'news')+row('Devlog','Latest memo','memo','memo')+
      '<a class="row" target="_blank" rel="noopener" href="https://discord.gg/E6N9j5tZe">Discord</a><a class="row" target="_blank" rel="noopener" href="https://ko-fi.com/ramidaud">Buy the dev a coffee</a>'+row('Credits','Behind the game','credits')+'<button class="row" data-go="help">How to play</button>'],
    credits:()=>['HR','Credits','Midlife Survivors by Rami Daud · 3D rendering with Three.js'],
    ach:records,
    shift:()=>['THE OFFICE','Preview your shift','<p>Drag the timeline to see what’s coming. A new shift always starts at 40.</p><p>'+benefitList(career.latest())+'</p>'],
    memo:()=>['DEVLOG','Memo 14','<p>Achievement Unlocked · Gaussian Splatting</p><p>'+$('.memo-sum').textContent+'</p><a class="btn primary wide" target="_blank" rel="noopener" href="/devlog/?post=14-achievement-unlocked-gaussian-splatting">READ IT</a>'],
    news:()=>['WHAT’S NEW',shortVer(latestNote.ver),notes.slice(0,8).map(n=>`<div class="note">
      <p class="note-tag">${esc(shortVer(n.ver))} · ${esc((n.date||'').replace(/, \d{4}$/,'').toUpperCase())}${n.where?' · '+esc(n.where.toUpperCase()):''}</p>
      <p class="note-head">${esc(n.teaser||'')}</p>
      <ul>${(n.highlights||[]).map(h=>'<li>'+esc(h)+'</li>').join('')}</ul></div>`).join('')],
    restart:()=>['HR','Choose a shift',`<p>Starting a new run replaces your save at age ${Math.floor(saved.run.age)}.</p>
      <div class="actions"><button class="btn secondary" id="replace-shift">Start New Run</button>
      <button class="btn primary" id="keep-shift">Continue Last Game</button></div>`],
    preview:()=>['HR','Still on the way in','This employee is still badging in. Check your connection, then try again.']
  };
  function open(id,from){
    if(sheet.hidden)source=from;
    const [tag,name,body]=sheets[id]();
    $('#sheet-tag').textContent=tag;$('#sheet-h').textContent=name;$('#sheet-body').innerHTML=body;
    if(id==='transfer'||id==='cloud')transfer?.open($('#transfer-body'),career,refresh,id==='cloud');
    if(id==='scores')window.officeBoard?.render($('#board-body'),best);
    $('#dial').hidden=id!=='shift';
    sheet.classList.toggle('records',id==='ach');
    sheet.hidden=scrim.hidden=false;
    $('#sheet-body').scrollTop=0;
    $('#sheet-close').hidden=id==='restart';
    ((id==='shift'?dial?.el:id==='rivals'?$('#sheet-body a'):null)||$('#keep-shift')||$('#records .record')||$('#sheet-close')).focus({preventScroll:true});sheet.scrollTop=0;
  }
  function close(){
    if(sheet.hidden)return;
    if($('#transfer-body'))$('#transfer-body').remove();
    if(!$('#dial').hidden)dial?.reset();
    sheet.hidden=scrim.hidden=true;source?.focus({preventScroll:true});
  }
  const crew={
    officeWorker:['The 9-to-5er','Coffee Splash','Finish errands faster. Stand still to steady your aim.','Faster errands'],
    photographer:['The Soccer Dad','Dad Joke','Run straight to gain speed and knock small Bills aside.','Charge through Bills'],
    gradStudent:['The Grad Student','The Word “No”','Choose from four cards at every promotion.','Four perk choices'],
    coldWarCowboy:['The Cold War Cowboy','Floppy Disk','Move slower, keep gadgets longer and revive once.','One extra life']
  };
  function showKit(){
    const id=HEROES_3D[employee].id,m=career?.meta,hire=OFFICE.bill.newHire;
    const hp=OFFICE.player.hp+OFFICE.heroStyles[id].hpAdd+2*(m?.ranks.compoundInterest||0)+
      ((m?.runsPlayed||0)<hire.runs?hire.bonusMaxHp:0);
    $('#h-kit').textContent=crew[id][1]+' · '+hp+' HP';
  }
  const dots=HEROES_3D.map(()=>document.createElement('i'));
  $('#picker .dots').replaceChildren(...dots);
  let request=0;
  function pick(dir){
    if(dir)dial?.reset(); // Return from the age preview to the selected employee.
    const count=HEROES_3D.length;
    employee=(employee+dir+count)%count;
    const [name,,line,brief]=crew[HEROES_3D[employee].id];
    $('#h-code').textContent=(employee+1)+' OF '+count;
    showKit();
    $('#h-name').textContent=name;$('#h-line').textContent=line;
    $('#h-line').dataset.brief=brief;
    dots.forEach((dot,i)=>dot.classList.toggle('on',employee===i));
    const id=++request;
    const picker=$('#picker');
    if(dir)picker.setAttribute('aria-busy','true');
    return stage.pick(employee,dir).then(ok=>{
      if(id===request){
        picker.removeAttribute('aria-busy');
        if(!ok)$('#h-code').textContent='UNAVAILABLE';
      }
      return ok;
    });
  }
  let start;
  app.addEventListener('pointerdown',e=>{
    start=sheet.hidden&&!e.target.closest('button,a,#file-panel,#dial')?e:null;
  });
  app.addEventListener('pointermove',e=>{
    if(!start||start.pointerId!==e.pointerId||stage.busy)return;
    const dx=e.clientX-start.clientX,dy=e.clientY-start.clientY;
    if(Math.abs(dx)>Math.max(6,Math.abs(dy)))stage.drag(dx);
  });
  function cancelSwipe(){if(start){start=null;stage.drag(0);}}
  app.addEventListener('pointercancel',cancelSwipe);
  app.addEventListener('pointerleave',cancelSwipe);
  app.addEventListener('pointerup',e=>{
    if(!start||start.pointerId!==e.pointerId||stage.busy)return cancelSwipe();
    const dx=e.clientX-start.clientX,dy=e.clientY-start.clientY;start=null;
    if(Math.abs(dx)>Math.max(40,Math.abs(dy)))pick(dx<0?1:-1);
    else stage.drag(0);
    if(Math.hypot(dx,dy)<9&&stage.hit(e.clientX,e.clientY)){
      stage.cheer();if(prefs.haptics)document.querySelector('#hapt').click();
    }
  });
  app.addEventListener('click',e=>{
    if(stage.busy){stage.skip();e.stopPropagation();return;}
    const b=e.target.closest('button');
    if(e.target===scrim||b===$('#sheet-close'))close();
    if(!b)return;
    if(b.dataset.go)close();
    else if(b.dataset.sheet)open(b.dataset.sheet,b);
    else if(b.dataset.replay){close();stage.replay(b.dataset.replay);} // Floor 40 rotation
    else if(b.id==='replay'){close();stage.replay();}
    else if((b.id==='continue'||b.id==='keep-shift')&&saved){
      if(b.id==='keep-shift')close();
      // Resume with the hero who worked the shift (older saves: The 9-to-5er).
      const who=Math.max(0,HEROES_3D.findIndex(h=>h.id===saved.hero.who));
      pick(who-employee).then(ok=>ok?stage.punch(saved):open('preview',b));
    }
    else if(b.id==='replace-shift'){close();stage.punch();}
    else if(b.matches('.arrow'))pick(b.matches('.prev')?-1:1);
    else if(b===punch)!stage.ready(employee)?open('preview',b):saved?open('restart',b):stage.punch();
  });
  function control(key){
    if(stage.busy){stage.skip();return;}
    if(key==='back')return close();
    if(key==='accept'){
      const current=document.activeElement;
      if(!app.contains(current))return (sheet.hidden?($('#continue').disabled?punch:$('#continue')):$('#sheet-close')).click();
      return current.click();
    }
    // Left and right turn the dial while it has focus, otherwise they change the employee.
    if(document.activeElement===dial?.el&&Math.abs(key)===2)return dial.step(Math.sign(key));
    if(sheet.hidden&&Math.abs(key)===2)return pick(Math.sign(key));
    const list=all((sheet.hidden?':is(button:not(:disabled),a)':'#sheet :is(button:not(:disabled),a,.record,#dial)')).filter(b=>b.getClientRects().length&&getComputedStyle(b).visibility!=='hidden');
    list[(list.indexOf(document.activeElement)+Math.sign(key)+list.length)%list.length]?.focus();
  }
  return {control,refresh,close,backup:transfer?.backup,importFile(){if(career?.canTransfer)open('transfer',$('.file-chip'));},reset(){close();dial?.reset();pick(stage.current-employee);},
    useCareer(c,store){
      career=c;saves=store;refresh();
      if(c.canTransfer)try{
        transfer?.backup?.start(s=>store.valid(s),()=>{
          if(app.classList.contains('on'))refresh();
          document.dispatchEvent(new Event('office-sync'));
        });
      }catch{}
    }};
}
