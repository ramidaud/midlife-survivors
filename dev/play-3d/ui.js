// Show an actual next rank, priced from the same wallet as the shop.
function shopOffer(button,m){
  const choices=META_SHOP.filter(i=>!shopItemLocked(i,m)&&(m.ranks[i.id]||0)<i.maxRank);
  const item=choices.find(i=>shopPrice(i,m)<=m.coins)||choices.sort((a,b)=>shopPrice(a,m)-shopPrice(b,m))[0];
  const cost=item&&shopPrice(item,m),ready=!!item&&cost<=m.coins;
  button.dataset.ready=ready;
  button.dataset.offer=item?.id||'';
  button.querySelector('small').textContent=!item?'All available ranks owned':
    button.id==='report-shop'?m.coins+'k saved · '+item.name+' · '+cost+'k · '+item.desc:
    ready?'Upgrade now · '+cost+'k':'From '+cost+'k · Earn on shifts';
}
// Step 7. The office owns simulation. This layer owns navigation and presentation.
function shiftPreferences(params,meta) {
  const prefs={sound:true,combat:true,haptics:true,motion:matchMedia('(prefers-reduced-motion: reduce)').matches,
    noir:false,lefty:false,stick:'zone',tilt:true,music:'band',arrangement:'auto'};
  Object.assign(prefs,meta.settings3d);
  if(params.has('noir'))prefs.noir=params.get('noir')==='1';
  if (params.has('tilt')) prefs.tilt=params.get('tilt')!=='0';
  if (params.get('diag')==='1' && !params.has('tilt')) prefs.tilt=true;
  return prefs;
}

// Store the original gate state before createRun applies an age override.
// Rewind leaves through the office's own slide code. Preserve ?gates=open.
function captureDoors(room) {
  const initial=room.gates.map(g=>g.open);
  const indicators=[];
  room.scene.traverse(o=>{
    if (o.isMesh && o.position.y===2.33 && o.parent &&
        room.gates.some(g=>g.x===o.parent.position.x && g.z===o.parent.position.z))
      indicators.push([o.material,o.material.color.clone()]);
  });
  return ()=>{
    room.gates.forEach((g,i)=>{
      g._routed=g.open=initial[i];g._anim=g.open?1:0;g._opening=true;if(g.breach)g.hp=g.open?0:g.maxHp;
    });
    room.tick(0);
    for (const g of room.gates) g._opening=false;
    for (const [mat,color] of indicators) mat.color.copy(color);
  };
}

// Use the body skin once more, drawing only grazing angles behind opaque geometry.
function crowdOutline(root,crowd,renderer) {
  const T=THREE;
  const suit=root.getObjectByName('Suit');
  let body=suit?.isSkinnedMesh?suit:null;
  if(!body)root.traverse(o=>{
    if (o.isSkinnedMesh && o.material.side===T.DoubleSide &&
        (!body || o.geometry.attributes.position.count>body.geometry.attributes.position.count)) body=o;
  });
  if (!body) return;
  const ink=new T.MeshBasicMaterial({color:getComputedStyle(document.body).getPropertyValue('--ms-accent').trim(),
    transparent:true,depthWrite:false,depthFunc:T.GreaterDepth,skinning:true,morphTargets:!!body.morphTargetInfluences});
  ink.onBeforeCompile=s=>{
    s.vertexShader='varying float rim;\n'+s.vertexShader.replace('#ifdef USE_ENVMAP','#if 1')
      .replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed+=normal*.022;')
      .replace('#include <project_vertex>','#include <project_vertex>\nrim=abs(normalize(normalMatrix*objectNormal).z);');
    s.fragmentShader='varying float rim;\n'+s.fragmentShader.replace('#include <clipping_planes_fragment>',
      '#include <clipping_planes_fragment>\nif(rim>.57)discard;');
  };
  // Where available, stencil isolates crowd pixels from the rig's own depth.
  if(renderer.getContext().getContextAttributes().stencil){
    const mark=ref=>o=>{
      if(o.isMesh)Object.assign(o.material,{stencilWrite:true,stencilRef:ref,stencilZPass:T.ReplaceStencilOp});
    };
    crowd.mesh.traverse(mark(1));
    if(crowd.villains)crowd.villains.traverse(mark(1));
    root.traverse(mark(0));
    Object.assign(ink,{stencilWrite:true,stencilRef:1,stencilFunc:T.EqualStencilFunc,stencilWriteMask:0});
  }
  const outline=new T.SkinnedMesh(body.geometry,ink);
  outline.bind(body.skeleton,body.bindMatrix);
  outline.morphTargetInfluences=body.morphTargetInfluences;
  outline.frustumCulled=false;
  outline.name='Crowd rim';
  body.add(outline);
  return outline;
}

function createShiftUI({soundcheck,perkPreview,title,room,rig,crowd,bills,run,hero,look,prefs,quality,changeQuality,params,effects,camera:lens,
                         extras,keys,release,retry,career,punchIn,loot,saves,aim,stage,preview,test,resetTime}) {
  const $=s=>document.querySelector(s),all=s=>Array.from(document.querySelectorAll(s));
  const screen=$('#screen'),marker=$('#marker'),age=$('#age'),clock=$('#clock'),
    total=$('#damage-total'),score=$('#score'),xp=$('#xpfill'),xpLevel=$('#xp-level'),hint=$('#hint'),hpText=$('#hp'),hpMax=$('#hpmax'),hpRead=$('#hpread');
  const {camera}=room,point=new THREE.Vector3(),diag=params.get('diag')==='1';
  // Retain one rim per cached employee, including quality and title swaps.
  const rims=new WeakMap();
  let outline;
  function fitOutline(root){
    if(!rims.has(root)){
      root.traverse(o=>{
        if(o.isMesh&&['Suit','Face','Hands'].includes(o.name))o.material.userData.playerLight=room.clearView;
      });
      rims.set(root,crowdOutline(root,crowd,room.renderer));
    }
    outline=rims.get(root);
    if(outline){
      outline.visible=!marker.hidden;
      outline.material.color.setHex(0x65ffda);
    }
  }
  fitOutline(rig.root);
  rig.onSwap((old,next)=>fitOutline(next.root));
  let surrounded=false;
  function locateHero(){
    let count=0;
    for(const b of bills){
      if(b.dying||b.offscreen)continue;
      const dx=b.x-hero.x,dz=b.z-hero.z;
      if(dx*dx+dz*dz<5.76&&++count===4)break;
    }
    // Different entry and exit thresholds avoid flickering at the boundary.
    // The six-weapon barrage can obscure the player even with only one boss.
    const busy=!!room.living?.fight||!!window.PLAY?.bosses.active||count>=(surrounded?2:4);
    if(busy!==surrounded){
      surrounded=busy;
      marker.classList.toggle('surrounded',busy);
    }
    if(outline)outline.material.opacity=busy?1:.76;
  }
  const cards=all('#cards button'),pick=$('#pick'),skip=$('#skip'),end=$('#endshift');
  const formatter=new Intl.NumberFormat('en-US');
  const weapons=[
    ['coffee','Coffee Splash','M4 7h13v9l-3 4H7l-3-4z M17 9h4v5h-4 M8 2v2m5-2v2'],
    ['dadJoke','Dad Joke','M3 3h18v13H11l-5 5v-5H3z M7 9q5 8 10 0'],
    ['wordNo','The Word “No.”','M12 2a10 10 0 1 1-.01 0 M5 5l14 14'],
    ['remote','TV Remote','M6 2h12v20H6z M9 6h2m2 0h2m-6 5h6m-6 5h6'],
    ['spreadsheet','Spreadsheet','M2 3h20v18H2z M2 9h20M2 15h20M9 3v18M16 3v18'],
    ['podcast','Podcast at 2x','M9 4q3-4 6 0v8q-3 4-6 0z M5 10q0 15 14 0M12 18v4'],
    // Dec 15: the loadout weapons (weapons-more.js)
    ['casserole','Mom’s Spaghetti','M3 11h18q0 8-9 8t-9-8z M8 8q1-3 0-5m4 5q1-3 0-5m4 5q1-3 0-5'],
    ['phones','Noise-Cancelling Headphones','M4 15v-3a8 8 0 0 1 16 0v3 M3 14h4v7H3z M17 14h4v7h-4z'],
    ['chair','Rolling Office Chair','M7 3h10v9H7z M5 12h14v3H5z M12 15v4 M6 21l6-2 6 2'],
    ['replyAll','Reply-All Storm','M2 5h20v14H2z M2 5l10 8 10-8'],
    ['ooo','Out-of-Office Reply','M3 13l18-7-5 14-4-6z M12 14l9-8'],
    ['sticky','Sticky Notes','M4 4h16v11l-5 5H4z M15 20v-5h5 M8 9h8'],
    ['thermo','Thermostat Wars','M12 2v20 M3 7l18 10 M3 17l18-10 M9 4l3 3 3-3 M9 20l3-3 3 3'],
    ['cooler','Water Cooler Talk','M8 2h8l1 6H7z M6 8h12v14H6z M10 13h4 M14 18h4v3h-4'],
    ['toner','Toner Cartridge','M7 3h10v4H7z M5 7h14v14H5z M9 12h6 M9 16h6 M12 12v4']
  ];
  // Ben throws a floppy disk in place of the remote (hero is read when shown, so it follows who is playing)
  {const r=weapons.find(w=>w[0]==='remote'),fl=()=>hero.who==='coldWarCowboy';
   Object.defineProperty(r,1,{get:()=>fl()?'Floppy Disk':'TV Remote'});
   Object.defineProperty(r,2,{get:()=>fl()?'M3 3h15l3 3v15H3z M7 3v6h9V3 M7 21v-7h10v7':'M6 2h12v20H6z M9 6h2m2 0h2m-6 5h6m-6 5h6'});}
  const passiveIcons={
    comfyShoes:'M3 6h6l1 6 10 3 1 4H3z M4 16h16',
    goodSleep:'M16 3A9 9 0 1 0 21 16 9 9 0 0 1 16 3',
    readingGlasses:'M2 9h8v6H2z M14 9h8v6h-8z M10 11h4 M2 9l2-4m18 4-2-4',
    multivitamin:'M8 4h8v5h5v6h-5v5H8v-5H3V9h5z',
    mealPrep:'M3 8h18l-2 12H5z M7 8V5h10v3 M12 9v10',
    cardigan:'M3 6l6-3 3 6 3-6 6 3v10h-4v5H7v-5H3z M12 9v12',
    lumbar:'M8 2l2 7-2 6 3 7 M14 3l2 6-2 6 3 6 M8 14h7 M10 9h6',
    fitnessTracker:'M7 3h10v18H7z M2 12h6l2-4 3 8 2-4h7',
    bifocals:'M2 8h8v9H2z M14 8h8v9h-8z M10 10h4 M2 13h8m4 0h8'
  };
  // Each evolution's own picture: [sheet, cell] by weapon. Shown on the card and on the slot after you evolve.
  const evoArt={coffee:['starter',22],dadJoke:['starter',23],wordNo:['starter',24],remote:['starter',6],
    spreadsheet:['starter',7],podcast:['starter',8],casserole:['loadout',2],phones:['loadout',5],chair:['loadout',8],
    replyAll:['loadout',11],ooo:['loadout',14],sticky:['loadout',17],thermo:['loadout',20],cooler:['evo',0],toner:['evo',1]};
  function icon(path) {
    return '<svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" fill="none"><path d="'+path+'"/></svg>';
  }
  // Keep the opened recipe list above the sticky Resume control.
  $('#kit').addEventListener('toggle',event=>{
    const list=event.target;
    if(!list.open)return;
    const sheet=$('#pause .sheet'),bounds=list.getBoundingClientRect();
    const overlap=bounds.bottom-$('#pause .actions').getBoundingClientRect().top+12;
    if(overlap>0)sheet.scrollTop+=Math.max(0,Math.min(overlap,bounds.top-sheet.getBoundingClientRect().top-12));
  },true);
  let finalTraining;
  const training=()=>room.personality&&shiftMastery(run,room.personality.save(),hero,career.meta.mastery,career.meta.stamps);
  let viewedTraining;
  function showTraining(rows,collection=false){
    viewedTraining=rows;
    const toggle=$('#stamp-file'),stamps=career.meta.stamps||{};
    toggle.setAttribute('aria-pressed',collection);
    toggle.textContent=collection?'Back to equipped weapons':'Stamp collection · '+Object.keys(stamps).length+'/15';
    $('#master-title').textContent=collection?'Stamp collection':'Weapon mastery';
    const names=Object.fromEntries(weapons.map(([k,n])=>[k,n]));
    if(collection){
      $('#master-note').textContent=saves.enabled?'Complete each assignment in one shift. Clock out to file it.':'Practice only. Stamps are filed in career shifts.';
      $('#master-list').innerHTML=Object.entries(OFFICE_STAMPS).map(([key,[name,,goal,task]])=>{
        const done=stamps[key]||rows[key]?.earned;
        return '<li><b>'+names[key]+'</b><strong>'+(stamps[key]?'Filed':done?'Complete':'Open')+'</strong>'+
          '<div class="assignment" data-earned="'+!!done+'"><b>'+name+'</b> '+goal+' '+task+'</div></li>';
      }).join('');
      $('#master-list').scrollTop=0;
      return;
    }
    $('#master-note').textContent=saves.enabled?'This shift’s stats and career goals. Earn permanent trim on each weapon.':'Practice only. Unlocks are saved in career shifts.';
    $('#master-note').textContent+=' Earn each stamp in one shift.';
    const peeled=room.incidents?.diverted;
    if(peeled)$('#master-note').textContent+=' The cooler drew '+peeled+(peeled===1?' Bill':' Bills')+' out of formation.';
    $('#master-list').innerHTML=masteryRows(rows,names);
    $('#master-list').scrollTop=0;
  }
  function slots(){
    const {levels,passives}=deck?.loadout()||{levels:{coffee:1},passives:[]};
    function slot(k,name,path,listen=false){
      const peak=deck?.maxed(k),evo=deck?.evolved(k),lv=levels[k]||1;
      const label=name+' · '+(evo?evo+' evolved':'Level '+lv+(peak?' · Max rank reached':''));
      if(listen&&evo)return '<button class="slot evolved" data-weapon="'+k+'" aria-label="Preview '+evo+'" title="Preview '+evo+'">'+(evoIcon(k)||icon(path))+'<small>★</small></button>';
      return '<span class="slot'+(evo?' evolved':peak?' peak':'')+'" data-weapon="'+k+'" role="img" aria-label="'+label+'" title="'+label+'">'+(evo&&evoIcon(k)||icon(path))+'<small>'+(evo?'★':lv)+'</small></span>';
    }
    const owned=weapons.filter(([k])=>k==='coffee'?!hero.skipCoffee:hero[k]);
    const active=owned.map(args=>slot(...args)).join('');
    const passive=passives.map(c=>slot(c.id,c.name,passiveIcons[c.id])).join('');
    const kitNames=owned.map(([k,name])=>deck?.evolved(k)||name).join(' · ');
    $('.slots').innerHTML=soundcheck?owned.map(args=>slot(...args,true)).join(''):active;
    for(const el of all('.slots [data-weapon]')){
      const k=el.dataset.weapon;
      if(OFFICE_TASKS[k])el.dataset.rank=masteryRank(k,career.meta.mastery?.[k]);
    }
    room.furniture?.labels();
    const recipes=owned.map(([k,name,path])=>{
      const info=deck?.recipe(k);
      return info?'<li>'+icon(path)+'<span><b>'+name+'</b> · '+info+'</span></li>':'';
    }).join('');
    const legendary=room.legendary;
    const equipped=legendary?.owned().filter(k=>legendary.mods[k])||[];
    $('#remix').hidden=!!room.rival||!legendary?.demo||!equipped.length;
    const choices=equipped.map(k=>{
      const i=(legendary.mods[k]-1)*2,row=legendary.catalog[k];
      const special=room.specials&&OFFICE_SPECIALS[k];
      return '<li><span><b>'+row[i]+'</b> · '+row[i+1]+
        (special?'<br><b>'+special[0]+'</b> · '+special[1]:'')+'</span></li>';
    }).join('');
    $('#kit').innerHTML='<div>'+active+'</div>'+(passive?'<div class="passives">'+passive+'</div>':'')+
      '<details><summary>Loadout · '+owned.length+(owned.length===1?' weapon':' weapons')+'</summary><ul><li>'+kitNames+'</li>'+
      passives.map(c=>'<li><span><b>'+c.name+'</b> · '+c.text+'</span></li>').join('')+'</ul></details>'+
      (choices?'<details><summary>Legendary mutations</summary><ul>'+choices+'</ul></details>':'')+
      (recipes?'<details><summary>Weapon evolutions</summary><ul>'+recipes+'</ul></details>':'')+
      (room.chaos?'<button class="row" data-go="notebook" id="open-book">Fusion files</button>':'')+
      (room.personality?'<button class="row" data-go="mastery" id="open-mastery">Weapon mastery</button>':'');
  }
  function bookLabel(button){
    if(!button)return;
    button.hidden=!room.chaos;
    if(!room.chaos)return;
    const rows=room.chaos.recipes(),count=rows.filter(r=>r.known).length,n=rows.filter(r=>r.fresh).length;
    button.textContent='Fusion files · '+count+'/'+rows.length+(n?' · '+n+' new':'');
  }
  function notebook(){
    const rows=room.chaos.recipes().sort((a,b)=>Number(b.fresh)-Number(a.fresh)||Number(b.known)-Number(a.known)||Number(b.active)-Number(a.active));
    $('#book-count').textContent=rows.filter(r=>r.known).length+' / '+rows.length;
    const list=$('#file-list');
    list.innerHTML=rows.map(r=>{
      const tag=r.fresh?'New':r.known?r.active?'Equipped':'Filed':r.active?'Ready':'Clue';
      const pair=r.keys.map(k=>icon(weapons.find(w=>w[0]===k)[2])).join('<i>+</i>');
      return '<li class="'+(r.known?'filed':'sealed')+'"><div class="file-pair" aria-hidden="true">'+pair+'</div>'+
        '<div><small>'+tag+'</small><b>'+(r.known?r.name:r.active?'Field test':'Undiscovered')+'</b>'+
        (r.known?'<strong>'+r.pair+'</strong>'+r.move:r.clue)+'</div></li>';
    }).join('');
    list.scrollTop=0;
  }
  let state='',parent='title',dirty=true,promoting=false,chosen=-1,deck,armedAt=0,confirmUntil=0;
  let pull=0,old={},hintUntil=0,padHeld=false;
  let controller=false;
  function tickHaptic(){
    if(navigator.vibrate)navigator.vibrate(8);else $('#hapt').click();
  }
  career.listen(def=>run.router.reward(def,()=>{if(prefs.haptics)tickHaptic();}));
  let seen=career.meta.walked3d||career.meta.runsPlayed>0;
  const reroll=$('#reroll');
  const best=()=>career.latest().bestScore; // Step 9: the 3D career file
  const pad={x:0,y:0};
  const info={
    shift:['The Office','The 9-to-5er · Ages 40 to {age}\n\nStarts with Coffee Splash. Stay on your feet until retirement.'],
    help:['How to play','Drag low on the screen, hold the mouse to follow the ring, or move with WASD, arrow keys or a controller stick. Coffee fires by itself. Step on a lit pedal to fire a machine. Let the lights refill, then step back on. Bump a copier to overload it. Pair two matching evolutions to fire a bonus attack. Pause for recipes.\n\nPause with Space, Esc, P or Start. Look around with IJKL or the right stick. Zoom with C, the wheel or Y. Find the lobby map, then tap the minimap or use M or View. Tap a destination to trace a route through open doors. Menus: arrows or d-pad, then Enter or A. Back: Esc or B.\n\nCollect gems to level up. Choose a perk, then confirm. Two upgrades and a matching passive unlock an evolution card. Pause to see your recipes. SKIP heals 2 HP. Survive to age {age}.']
  };
  // The practice shop is a separate quote sheet. No career writes or buffs.
  let trial,quote,featured;
  function shop(focus,message){
    const m=trial||career.latest(),list=$('#benefits'),unavailable=!trial&&!career.canTransfer;
    if(unavailable)message='Purchases paused. Check device storage. No coins spent.';
    $('#shop-type').textContent=trial?'Practice · No saves':'Permanent stat upgrades';
    $('#shop .balance').textContent=formatter.format(m.coins)+'k';
    $('#shop .shop-help').textContent=message||(trial?'Practice coins only. Career purchases improve every new shift.':'Keep every rank. Bonuses start on your next new shift. Tap to review.');
    list.innerHTML=META_SHOP.map(item=>{
      const rank=m.ranks[item.id]||0,locked=shopItemLocked(item,m),maxed=rank>=item.maxRank;
      const cost=shopPrice(item,m),disabled=unavailable||locked||maxed||cost>m.coins;
      const pips=Array.from({length:item.maxRank},(_,i)=>'<i class="'+(i<rank?'on':'')+'"></i>').join('');
      const ready=quote===item.id&&!disabled;
      return `<button class="row" data-shop="${item.id}" data-price="${cost}" aria-disabled="${disabled}" aria-pressed="${ready}">
        <span class="row-text"><b>${item.name}</b>
          <span class="pips" role="img" aria-label="Level ${rank} of ${item.maxRank}">${pips}</span>
          <small>${locked?item.lockedDesc:item.desc}</small></span>
        <span class="price">${locked?'Locked':maxed?'Max':cost+'k<br>'+(ready?'Buy':unavailable?'Paused':disabled?'Need '+(cost-m.coins)+'k':'Review')}</span></button>`;
    }).join('');
    if(featured){
      const row=list.querySelector('[data-shop="'+featured+'"]');
      if(row)list.prepend(row);
    }
    if(focus)list.querySelector('[data-shop="'+focus+'"]').focus({preventScroll:true});
    else list.scrollTop=0;
  }
  function purchase(b){
    const item=META_SHOP.find(i=>i.id===b.dataset.shop),cost=Number(b.dataset.price);
    const m=trial||career.latest(),rank=m.ranks[item.id]||0;
    if(shopItemLocked(item,m)||cost!==shopPrice(item,m)||rank>=item.maxRank||m.coins<cost){
      quote=null;return shop(item.id,'Your balance or price changed. Review the new amounts.');
    }
    if(quote!==item.id){
      quote=item.id;effects.menuCue('pin');
      return shop(item.id,'Tap Buy for rank '+(rank+1)+' · '+(m.coins-cost)+'k left after purchase.');
    }
    quote=null;
    if(trial){trial.coins-=cost;trial.ranks[item.id]=rank+1;}
    else if(!career.buy(item,cost))return shop(item.id,career.canTransfer?
      'Purchase canceled. Review the updated price.':'Could not save. No coins spent. Check device storage.');
    else {
      title.menu.refresh();
      if(parent==='results'){
        const m=career.latest();
        $('#balance').textContent=formatter.format(m.coins)+'k';
        shopOffer($('#report-shop'),m);
      }
    }
    effects.menuCue('buy');
    shop(item.id,item.name+' · Rank '+(rank+1)+(trial?' tried.':' purchased.'));
  }
  // The Lounge cart (lounge-cart.js): a sheet that pauses the run, like Level-up.
  let cartCfg=null;
  function renderCart(focus){
    const m=career.latest();
    $('#cartshop .balance').textContent=formatter.format(m.coins)+'k';
    $('#cartshop-help').textContent=cartCfg.help(m.coins);
    $('#cartitems').innerHTML=cartCfg.items().map(it=>`<button class="row" data-cart="${it.id}" aria-disabled="${!!it.reason}">
        <span class="row-text"><b>${it.name}</b><small>${it.text}</small></span>
        <span class="price">${it.reason||it.price+'k<br>BUY'}</span></button>`).join('');
    const f=focus&&$('#cartitems [data-cart="'+focus+'"]');
    (f||$('#cart-leave')).focus({preventScroll:true});
  }
  function openCart(cfg){
    if(state!=='run')return false;
    cartCfg=cfg;show('cartshop');renderCart();return true;
  }
  function closeCart(){
    const c=cartCfg;cartCfg=null;show('run');c?.onClose?.();
  }
  // The comparison button only appears on listening visits. Settings works in every run.
  const compare=$('#compare-mix');
  compare.hidden=params.get('compare')!=='1';
  function flipMix(){
    prefs.combat=!prefs.combat;
    effects.combat?.reset();
    save('combat');
    if(state==='run')stage.focus({preventScroll:true});
  }
  const setlist=$('#setlist'),songButton=$('#band-song'),songs=window.MUSIC.band.setlist;
  const autoTest=soundcheck&&params.get('set')==='auto';
  const ids=Object.keys(songs),buttons=[];
  const name=id=>id==='auto'?'Auto':songs[id]?.name||'Original';
  setlist.classList.toggle('live-set',!!autoTest);
  let lastStatus='';
  if(soundcheck&&!autoTest)ids.forEach((id,i)=>{
    const b=document.createElement('button');
    b.dataset.song=id;
    b.title=name(id)+' ('+(i+1)+')';
    b.setAttribute('aria-label',name(id));
    b.setAttribute('aria-keyshortcuts',String(i+1));
    b.innerHTML='<b>'+(i+1)+'</b><span>'+name(id)+'</span>';
    setlist.firstElementChild.append(b);buttons.push(b);
  });
  function setlistStatus(active,id,failed){
    const status=failed?'Unavailable':active!==id?'Next bar':'Playing';
    const auto=prefs.arrangement==='auto';
    const label=(auto?'Auto · ':'')+status+' · '+name(id);
    if(lastStatus===label&&setlist.dataset.active===active)return;
    lastStatus=label;
    setlist.dataset.active=active;
    setlist.querySelector('output').textContent=status==='Playing'?(auto?'Auto · ':'')+name(id):label;
    songButton.querySelector('.row-text span').textContent=label;
    buttons.forEach(b=>{
      b.setAttribute('aria-pressed',String(b.dataset.song===active));
      b.classList.toggle('queued',status==='Next bar'&&b.dataset.song===id);
      b.classList.toggle('unavailable',failed&&b.dataset.song===id);
    });
  }
  function selectSong(id){
    prefs.arrangement=id;
    if(!soundcheck)career.settings({arrangement:id});
    if(id==='auto'){
      lastStatus='';
      songButton.querySelector('.row-text span').textContent='Auto';
    }else setlistStatus(setlist.dataset.active||'original',id,false);
    if(state==='run')stage.focus({preventScroll:true});
  }
  function settings(){
    setlist.hidden=!soundcheck||prefs.music!=='band';
    songButton.hidden=prefs.music!=='band';
    if(!lastStatus)songButton.querySelector('.row-text span').textContent=name(prefs.arrangement);
    compare.textContent=prefs.combat?'NEW MIX':'CLASSIC';
    compare.setAttribute('aria-pressed',String(prefs.combat));
    document.body.classList.toggle('calm',prefs.motion);
    screen.classList.toggle('lefty',prefs.lefty);
    screen.classList.toggle('fixed',prefs.stick==='fixed');
    for(const b of all('[data-toggle]')){
      const on=prefs[b.dataset.toggle];
      b.setAttribute('aria-pressed',on);b.querySelector('.switch').classList.toggle('on',on);
    }
    for(const b of all('.seg button')){
      const key=b.parentElement.dataset.setting;
      const now=key==='quality'?quality:key==='camera'?lens.get():prefs[key];
      const on=now===b.textContent.toLowerCase();
      b.setAttribute('aria-pressed',on);b.classList.toggle('on',on);
    }
  }
  function save(key){
    career.settings({[key]:prefs[key]});
    settings();
  }
  function setCamera(value){prefs.camera=value;lens.set(value);save('camera');}
  function toggleCamera(){setCamera(lens.get()==='wide'?'close':'wide');}
  // Confirm: the focused button, or the screen's one primary button.
  function activate(){
    const f=document.activeElement;

    if(f?.matches('.mystery,#earned-lines p,textarea'))return;
    if(f&&f.matches('.layer.on button:not(:disabled),.layer.on #kit summary'))return f.click();
    all('.layer.on .primary:not(:disabled)').find(b=>!b.hidden&&b.offsetParent)?.click();
  }
  async function setQuality(value){
    if (value===quality || await changeQuality(value)){
      prefs.quality=quality=value;save('quality');
    } else $('#settings h2').textContent='Could not load quality';
  }
  settings();
  $('#tools').hidden=params.get('dev')!=='1'||diag;
  function disarm(){
    confirmUntil=0;end.classList.remove('armed');$('#endshift-help').textContent='Clock out now.';
  }
  function show(next){
    release();keys.clear();disarm();
    const prior=state;
    state=screen.dataset.screen=next;
    if(prior&&prior!==next&&prefs.sound){
      if(next==='results'&&prior!=='feedback')effects.menuCue('stamp');
      else if(['pause','shop','floorplan','feedback','settings','info','mutations','levelup','notebook','mastery'].includes(next))effects.menuCue('open');
      else if(['pause','shop','floorplan','settings','info'].includes(prior))effects.menuCue('close');
    }
    if(next!=='run')screen.classList.remove('combat-focus','combat-fade');
    run.router.screen(next);
    if(state==='title'){
      const age=retirementAge(career.latest());
      for(const el of all('.retirement'))el.textContent=age;
    }
    const running=state==='run';
    for (const el of all('.layer')) el.classList.toggle('on',el.id===(running?'hud':state));
    screen.classList.remove('hurt');
    marker.hidden=!running||preview||promoting;
    if (outline) outline.visible=running;
    dirty=true;
    if (running) {
      old.hp=undefined;stage.focus({preventScroll:true});resetTime();
    } else {
      const layer=$('#'+state);
      const focus=state==='levelup'?cards[0]:state==='shop'?layer.querySelector('[data-shop]'):layer.querySelector('.primary');
      const paper=layer.querySelector('.sheet');
      if(paper&&prior!==next&&!prefs.motion&&['pause','shop','floorplan','settings','info','feedback','mutations','pathpick','levelup'].includes(next)){
        paper.animate([{transform:'translateY(10px) rotate(-.55deg)'},{transform:'none'}],{duration:165,easing:'ease-out'});
      }
      layer.scrollTop=0;
      focus?.focus({preventScroll:true});
      if(next==='pause')$('#pause .sheet').scrollTop=0;
    }
  }
  $('#save-quit').hidden=!saves.enabled;
  const rival=room.rival;
  const seconds=ms=>(ms/1000).toFixed(2)+'s';
  const practice=head=>location.pathname+'?nostats=1&save=fresh&title=0&hero=artie&soundcheck=personality&kit=afterdark&set=auto&wing='+head.id+'&noir='+(prefs.noir?1:0)+'&v='+GAME_VERSION.build;
  function syncCard(){
    const box=$('#sync-card'),sync=title.menu.backup?.status();
    box.hidden=!saves.enabled||!$('#save-error').hidden;
    if(box.hidden)return;
    const text=career.canTransfer&&sync?sync.text:'Backup unavailable';
    $('#sync-card span').textContent='Checkpoint · '+time(Math.floor(run.seconds))+' on device. '+text;
    $('#sync-now').hidden=!career.canTransfer||!sync?.retry;
    $('#sync-now').textContent=text==='Save pending'?'Sync now':'Retry sync';
  }
  document.addEventListener('office-sync',()=>{if(state==='pause')syncCard();});
  function pause(){
    if(state!=='run'||preview)return;
    bookLabel($('#open-book'));
    $('#pause h2').textContent='Shift paused';
    $('#pause-map').hidden=!extras.hasMap;
    $('#pause-lab').hidden=!labEnabled;
    $('#trial-shop').hidden=!soundcheck||!!rival;
    $('#ranks').hidden=!hero.benefits;
    $('#ranks').textContent=benefitList(career.latest());
    const detail=$('#path-detail'),path=room.paths;
    detail.hidden=!path?.current;
    if(!detail.hidden)detail.textContent=path.current.name+' · '+path.line()+' · '+path.current.effect;
    if(room.living?.report){
      if(detail.hidden)detail.textContent='';
      detail.hidden=false;detail.textContent+=(path?.current?' · ':'')+room.living.report;
    }
    $('#p-damage').textContent=formatter.format(run.dealt)+' damage points · '+run.taken+' HP lost';
    $('#p-age').textContent=Math.floor(run.age);
    $('#p-paid').textContent=run.paid;$('#p-level').textContent=hero.level;
    $('#save-error').hidden=!saves.enabled||saves.write();
    syncCard();
    show('pause');
  }
  function begin(saved=null,rematch=false){
    window.PLAY?.music?.cutCoda?.();
    controller=false;
    if(!test&&!diag&&!preview)deck=punchIn(saved);
    if(!test&&!diag&&!preview)window.msCount?.(saved?'3d/run-resume':'3d/run-start');
    if(!saved&&!seen&&!diag&&!test&&!preview){
      hint.textContent=document.body.classList.contains('touch')?
        (prefs.stick==='fixed'?'Drag the ring to walk.':'Drag anywhere low to walk.'):'Hold the mouse, use WASD or a stick.';
      hint.hidden=false;hintUntil=run.seconds+5;seen=true;
    }
    if(hero.newHire&&!saved&&run.age<OFFICE.bill.newHire.billHpUntilAge)run.router.story('NEW HIRE ORIENTATION','+'+OFFICE.bill.newHire.bonusMaxHp+' health and softer Bills until '+OFFICE.bill.newHire.billHpUntilAge+'. HR says it gets harder.',run.seconds);
    camera.zoom=1;look.project();aim(10);slots();show('run');
    if(saved?.promoting){promoting=true;promote(deck);}
    else if(saved?.gift)gift(saved.gift,deck,saved.revealed===true);
    else if(!saved)loot.start(params);
    // Explicit standalone perk rehearsal. Never inject a card into a
    // career, Rivalry, or an in-progress saved choice.
    if(!saved&&perkPreview){
      hero.rerolls=Math.max(2,hero.rerolls||0);
      promoting=true;promote(deck);return;
    }
    if(rival){
      if(rematch)room.living.start(0);
      else contract();
    }
  }
  function navigate(to,reverse=true){
    if(to==='back') to=state==='pause'?'run':parent;
    if(to==='pause')return state==='run'?pause():show('pause');
    if(to==='run')return state==='title'?begin():show('run');
    if(to==='title'&&state==='results'&&reverse&&soundcheck){
      location.href=location.pathname+'?nostats=1&intro=0&v='+GAME_VERSION.build;return;
    }
    if(to==='title'&&state==='results') {
      promoting=false;
      retry();old={};hint.hidden=true;
      camera.zoom=1;look.project();aim(10);
      if(reverse){show('title');return title.open(begin,best(),'back');} // Step 8
    }
    if(to==='mastery'){parent=state;showTraining(state==='results'?finalTraining:training());}
    if(to==='notebook'){parent=state;notebook();}
    if(to==='shop'){
      parent=state;quote=null;
      trial=!saves.enabled?{coins:100,ranks:{}}:null;
      featured=!trial&&$('#career-shop').dataset.offer;
      shop();
    }
    if(to==='settings'||info[to]||to==='scores'){
      parent=state;
      if(to!=='settings'){
        const [title,text]=info[to]||['Scores','Best on this device · '+formatter.format(career.latest().bestScore)];
        $('#info h2').textContent=title;$('#detail').textContent=text.replace('{age}',retirementAge(career.meta));to='info';
      }
    }
    show(to);
  }
  const time=n=>String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');
  // Leaderboard: one post per finished shift.
  function postForm(on,score,age){
    const form=$('#post-score');
    form.hidden=!on||!window.officeBoard;
    const seeAll=$('#see-scores');
    seeAll.hidden=!on||!window.officeBoard;seeAll.open=false;
    seeAll.ontoggle=()=>{if(seeAll.open)officeBoard.render($('#post-board'),best());};
    if(form.hidden)return;
    const name=$('#post-name'),note=$('#post-note'),go=form.querySelector('button');
    name.value=officeBoard.savedName();go.disabled=false;go.textContent='POST SCORE';note.textContent='';
    form.onsubmit=async e=>{
      e.preventDefault();go.disabled=true;note.textContent='Posting…';
      const r=await officeBoard.submit(name.value,score,age);
      if(r.ok){go.textContent='POSTED';note.textContent='You are on the board.';seeAll.open=true;}
      else{go.disabled=false;note.textContent=r.reason;}
    };
  }
  function matchResults(r){
    const {previous,won,traps,ms}=r;
    const diff=rival.target-ms;
    $('#results .kicker').textContent='OFFICE RIVALRIES  /  '+rival.head.dept;
    $('.death').textContent=won?rival.head.name+' down':'Contract unfinished';
    $('.joke').textContent=won&&rival.target?(diff===0?'Dead heat!':seconds(Math.abs(diff))+(diff>0?' ahead of target':' behind target')):
      won?'Send your time to a friend.':'Same floor. Same six weapons. One more go?';
    $('#match-record').textContent=r.record?(previous?'New personal best':'First clear'):'Match report';
    $('#match-time').textContent=seconds(ms);
    $('#match-damage').textContent=formatter.format(r.dealt);
    $('#match-hurt').textContent=r.taken;
    const lines=[];
    if(previous)lines.push('Prior best · '+seconds(previous.ms)+' · '+formatter.format(previous.dealt)+' damage · '+previous.taken+' HP lost');
    if(won&&previous)lines.push(ms===previous.ms?'Matched your best':seconds(Math.abs(ms-previous.ms))+(r.record?' faster':' slower'));
    if(rival.temporary)lines.push('Best kept for this session');
    $('#match-compare').textContent=lines.join(' · ');
    $('#match-perfect').textContent=won&&!r.taken?'Earned':'Missed';
    $('#match-traps').textContent=won&&traps>=2?'Earned':traps+' / 2';
    $('#again').textContent='REMATCH';
    $('#share-run').textContent='CHALLENGE';
    $('#results [data-go="title"]').textContent='PRACTICE';
    window.PLAY?.music?.victory?.(rival.index,r.song);
  }
  // One previous scorecard per comparable mode. Practice uses tab memory
  // only. No combat log, coordinates or feedback are kept here.
  const recent=new Map();
  let practiceRisk=0;
  function printHighlights(rows){
    const panel=$('#highlights'),p=room.personality;
    panel.replaceChildren();panel.hidden=!p;
    if(!p)return;
    const best=rows.find(row=>row.id!=='office');
    const item=best&&weapons.find(w=>w[0]===toolKey(best.id));
    const winner=item&&(deck.evolved(item[0])||item[1]);
    const tag=document.createElement('small'),headline=document.createElement('strong');
    tag.textContent=winner?'Top weapon':'Shift highlights';
    headline.textContent=winner?winner+' · '+formatter.format(best.points)+' dmg':run.paid+' Bills paid';
    const marks=document.createElement('div');
    for(const [label,value] of p.highlights()){
      const cell=document.createElement('span'),num=document.createElement('b');
      num.textContent=value;cell.append(num,label);marks.append(cell);
    }
    const wing=OFFICE_HEADS.find(h=>h.id===params.get('wing'))?.id||'it';
    const kit=['afterdark','midnight'].includes(params.get('kit'))?params.get('kit'):'standard';
    const mode=rival?'rival.'+rival.head.id:soundcheck?[soundcheck,room.rush?'rush':wing,kit,practiceRisk].join('.'):'office';
    const key='ms3d.last.v1.'+hero.who+'.'+mode;
    const current={damage:run.dealt,chain:p.bestChain,close:p.closest};
    let prior=recent.get(key);
    try{
      const store=saves.enabled?localStorage:sessionStorage;
      prior??=JSON.parse(store.getItem(key));
      store.setItem(key,JSON.stringify(current));
    }catch{}
    recent.set(key,current);
    const compare=document.createElement('p');
    if(prior&&Number.isFinite(prior.damage)&&Number.isFinite(prior.chain)){
      const delta=n=>(n>0?'+':'')+formatter.format(n);
      const diff=['Damage '+delta(current.damage-prior.damage),'Chain '+delta(current.chain-prior.chain)];
      if(Number.isFinite(current.close)&&Number.isFinite(prior.close))
        diff.push('Dodge '+delta(current.close-prior.close)+' ms');
      compare.textContent='Vs last shift · '+diff.join(' · ');
    }else compare.textContent='Play again to compare this shift.';
    panel.append(tag,headline,marks,compare);
  }
  function incidentReport(fatal){
    const block=$('#incident-report'),hits=run.recentHits;
    block.replaceChildren();block.hidden=!hits.length;block.open=!!fatal;
    if(!hits.length)return;
    function cause(hit){
      const id=hit.department,head=OFFICE_HEADS[id];
      if(head&&hit.kind==='department'){
        if(hit.phase<0)return [head.name+' · Contact','Give the boss room. Circle the outside of the desk.'];
        const name=hit.phase===2?'Last call':hit.phase===1?OFFICE_PHASES[id][0]:['Circuit','Meeting','Stamp','Cross'][id];
        const tip=hit.phase===2?['Step between two beams.','Move into the gap between the rings.','Keep moving past the stamp line.','Slip between two spokes.'][id]:
          hit.phase===1?OFFICE_PHASES[id][1]:head.tip;
        return [head.name+' · '+name,tip];
      }
      const tip={
        calendarInvite:['Calendar Invite','Step through a gap between the charging invites.'],
        officeGossip:['Reply-All Chain','This one takes several hits. Circle it to keep firing.'],
        backTwinge:['Back Twinge','Pass while it pauses between lunges.'],
        threeAmThought:['3 AM Thought','Leave space for it to turn solid again.'],
        groupChat:['Group Chat','Circle around the chat before it fires.'],
        mathWorksheet:['Math Homework','Cross the orbit before it tightens.'],
        spamCall:['Spam Likely','Move sideways when the phone stops ringing.'],
        charge:['Spam Likely · Charge','Wait for the ring, then sidestep the lane.'],
        blast:['Office explosion','Leave the red circle before it fills.'],
        bubble:['Group Chat · Message','Cut across the message path, then turn.'],
        bill:['Bill · Contact','Leave a gap behind you before the pack closes in.'],
        lateFee:['Late Fee','Pay off Bills before they split into Late Fees.'],
        snackAttack:['Late-Night Donut','Turn early. A snack hit slows your escape.']
      }[hit.kind];
      return tip||[OFFICE.bosses?.[hit.kind]?.name||OFFICE[hit.kind]?.name||'Office hazard',
        'Keep moving toward open floor before the next attack.'];
    }
    const summary=document.createElement('summary'),latest=hits[hits.length-1];
    const [source,advice]=cause(latest);
    summary.textContent=(fatal?'Clocked out by ':'Last hit · ')+source;
    block.append(summary);
    for(let i=hits.length-1;i>=0;i--){
      const hit=hits[i],line=document.createElement('div'),amount=document.createElement('b');
      amount.textContent='−'+hit.hp+' HP';
      line.append(time(hit.at)+'  '+cause(hit)[0],amount);block.append(line);
    }
    const tip=document.createElement('p');tip.textContent=advice;block.append(tip);
  }
  function damageReport(){
    const chart=$('#damage-report'),rows=run.breakdown();
    printHighlights(rows);
    chart.replaceChildren();
    if(!rows.length){chart.textContent='No damage dealt this shift.';return;}
    const title=document.createElement('h3');
    title.textContent='Damage by source';
    const sum=document.createElement('b');sum.textContent=formatter.format(run.dealt)+' pts';
    title.append(sum);chart.append(title);
    for(const {id,points} of rows){
      const key=({joke:'dadJoke',no:'wordNo',pod:'podcast',cell:'spreadsheet'})[id]||id;
      const weapon=weapons.find(w=>w[0]===key);
      const row=document.createElement('div'),n=document.createElement('b'),meter=document.createElement('i');
      n.textContent=formatter.format(points);
      meter.style.setProperty('--share',points/rows[0].points);
      const name=weapon?(deck.evolved(key)||weapon[1]):'Office & other';
      const count=room.combos?.relays?.[id];
      row.append(count?name+' · '+count+(id==='cooler'?' surge'+(count===1?'':'s'):' flash'+(count===1?'':'es')):name,n,meter);
      chart.append(row);
    }
  }
  function finish(killer){
    if(state==='results'||state==='feedback')return;
    finalTraining=training();
    const button=$('#report-mastery');
    button.hidden=!finalTraining;
    const earned=finalTraining&&Object.entries(finalTraining).filter(([k,r])=>masteryRank(k,r.total)>r.old).length;
    button.textContent='Weapon mastery'+(earned?' · '+earned+(saves.enabled?' new':' preview'):'');
    const stamps=finalTraining&&Object.values(finalTraining).filter(r=>r.earned&&!r.filed).length;
    if(stamps)button.textContent+=' · '+stamps+(stamps===1?' stamp':' stamps');
    saves.clear();
    $('#feedback-text').value='';
    $('#results .stub').scrollTop=0;
    $('#match-card').hidden=!rival;
    $('#rival-new').hidden=!!rival;
    $('#standard-card').hidden=!!rival;
    $('#r-damage').textContent=formatter.format(run.dealt);
    bookLabel($('#report-book'));
    damageReport();
    incidentReport(killer&&killer!=='quit'&&hero.hp<=0);
    $('#r-hurt').textContent=run.taken;
    const retired=!killer,L=run.ledger;
    window.PLAY_PERF_END?.(killer==='quit'?'quit':killer?'died':'retired');
    if(!test&&!diag&&!preview)window.msCount?.('3d/run-end-'+(killer==='quit'?'quit':killer?'died':'retired'));
    $('#share-note').hidden=true;
    L.settle(run.age);
    const points=formatter.format(run.score);
    $('#results .kicker').textContent=retired?'RETIREMENT':'END OF SHIFT';
    $('.death').textContent=points+' points · Age '+Math.floor(run.age);
    $('.joke').textContent=run.result(killer);
    $('#r-score').textContent=points;$('#r-age').textContent=run.age.toFixed(1);
    $('#r-paid').textContent=run.paid;$('#r-level').textContent=hero.level;
    $('#r-time').textContent=time(Math.floor(run.seconds));
    const m=!test&&!diag&&!preview?career.finish(run,killer,controller,room.paths?.promotion,finalTraining):career.meta;
    postForm(!test&&!diag&&!preview&&!rival&&killer!=='quit'&&!room.personality?.demo,run.score,run.age);
    const rows=[['Paycheck',L.paycheck],['Coins (enemy drops)',L.drops],
      ['Coins (elite/bonus)',L.bonus],['Birthday dividends',L.dividends],['Hustle Bonus',L.hustle],
      ['Achievements',L.newly?.reduce((sum,a)=>sum+a.reward,0)]];
    $('#earned-lines').innerHTML=(L.newly||[]).map(a=>{
      const line=a.id==='retired'?'You earned 10k for reaching retirement. Full Life is coming to 3D.':
        ACH_END_LINES[a.id]||a.endLine||a.desc;
      return `<p tabindex="0"><b>${a.name}</b> ${line}</p>`;
    }).join('');
    if(room.paths?.current){
      const line=document.createElement('p'),id=room.paths.promotion;
      line.tabIndex=0;
      line.textContent=room.paths.report()+(id&&m.departments?.[id]?' · Rank '+m.departments[id]+'/3':'');
      $('#earned-lines').prepend(line);
    }
    if(room.living?.report){
      const line=document.createElement('p');line.tabIndex=0;
      line.textContent='Contract perks · '+room.living.report;
      $('#earned-lines').prepend(line);
    }
    if(room.personality){
      const [title,top,line]=room.personality.report();
      const report=document.createElement('p'),name=document.createElement('b');
      name.textContent=title;
      report.className='shift-report';report.tabIndex=0;
      report.append(name,top);
      report.append(document.createElement('br'),line);
      $('#earned-lines').prepend(report);
      if(room.rush){
        const tally=document.createElement('span');
        const [ice,brew,heat]=room.combos.links;
        tally.textContent='Ice ×'+ice+'   ·   Espresso ×'+brew+'   ·   Pressure ×'+heat+'   ·   Routes '+room.living.routes+'/4';
        report.append(document.createElement('br'),tally);
        const perks=room.finale.perks.map((n,i)=>n&&['Overtime','Quick feet','Counteroffer'][i]+(n>1?' ×'+n:'')).filter(Boolean);
        if(perks.length)report.append(document.createElement('br'),perks.join('   ·   '));
      }
      if(room.personality.demo){
        $('.joke').textContent='Rehearsal only. Your regular shift is safe.';
        $('#results .kicker').textContent=room.rush?'DEPARTMENT RUSH  /  '+room.living.cleared+' OF 4':'SIX WEAPONS  /  REHEARSAL';
      }
    }
    $('#earnings').innerHTML=rows.filter(([,n],i)=>i<2||n).map(([label,n])=>
      `<div class="stub-row"><span>${label}</span><b>+${n}k</b></div>`).join('');
    $('#balance').textContent=formatter.format(m.coins)+'k';
    const counter=$('#report-shop');
    counter.hidden=!!rival||!saves.enabled&&!soundcheck;
    if(saves.enabled)shopOffer(counter,m);
    else if(soundcheck){
      counter.querySelector('b').textContent='Try the 401(k) shop';
      counter.querySelector('small').textContent='Practice here. Career upgrades boost every new shift.';
    }
    title.menu.refresh(); // Step 9: title counters come from the career file
    if(rival)matchResults(rival.finish(false,run));
    const mode=rival?rival.head.dept+' rivalry':room.rush?'Boss Rush':soundcheck?'Rehearsal':'Office';
    const duration=rival?seconds(rival.result.ms):$('#r-time').textContent;
    $('#feedback-context').textContent=['Midlife Survivors 3D #'+GAME_VERSION.build,mode,quality,prefs.noir?'Noir':'Color',
      duration,formatter.format(run.dealt)+' damage',run.taken+' HP lost'].join(' · ');
    pull=0;show('results');
  }
  // Share (Dec 16, Rami wants to see who shares the 3D game): the phone's share sheet, or copy the link.
  // The link carries ?ref=3d-share so GoatCounter shows visits that came from a shared link.
  function shareRun(){
    const r=rival?.result;
    const url=rival?new URL(rivalryLink(rival.head,prefs.noir,r.won?r.ms:0),location.href).href:
      'https://midlifesurvivors.com/dev/play-3d/?ref=3d-share';
    const text=rival?(r.won?'I cleared '+rival.head.dept+' in '+seconds(r.ms)+' with '+r.dealt+' damage. Can you beat my time?':'Try the '+rival.head.dept+' six-weapon challenge!'):'I made it to age '+Math.floor(run.age)+' in Midlife Survivors 3D. How far can you get?';
    const note=$('#share-note'),done=msg=>{note.textContent=msg;note.hidden=false;};
    window.msCount?.('3d/share');
    if(navigator.share){
      navigator.share({title:'Midlife Survivors 3D',text,url})
        .then(()=>{window.msCount?.('3d/share-sent');done('Shared. Thanks for spreading the word.');}).catch(()=>{});
      return;
    }
    (navigator.clipboard?navigator.clipboard.writeText(text+' '+url):Promise.reject())
      .then(()=>{window.msCount?.('3d/share-sent');done('Link copied. Paste it anywhere.');})
      .catch(()=>done('Copy this link: '+url));
  }
  // The two transparent inventory atlases are shared with the original game.
  // Only the promotion sheet loads them. 3D-only items use their HUD glyph.
  const perkTiles=[
    'unlockRemote universalRemote unlockSheet moreColumns unlockPodcast playbackSpeed evoSmartTv evoPivotTable evoBingeMode extraShot darkRoast longPour unlockJoke louderGroan unlockNo firmBoundaries comfyShoes goodSleep - readingGlasses - - evoColdBrew evoPunStorm evoBoundaries'.split(' '),
    'unlockCasserole secondHelping evoPotluck unlockPhones activeNoise evoDnd unlockChair wd40 evoSwivel unlockReplyAll ccEveryone evoMemo unlockOoo extendedLeave evoSabbatical unlockSticky bulkPack evoPostItWall unlockThermo crankAc evoPolarVortex multivitamin mealPrep cardigan lumbar fitnessTracker bifocals'.split(' ')
  ];
  function evoIcon(key){
    const a=evoArt[key];
    return a?'<i class="evo-art '+a[0]+'" aria-hidden="true" style="background-position:'+(a[1]%8*100/7)+'% '+Math.floor(a[1]/8)*25+'%"></i>':null;
  }
  function perkBadge(offer){
    const badge=document.createElement('span');
    badge.className='perk-badge';badge.setAttribute('aria-hidden','true');
    const tile=offer.id||({'Dark Roast':'darkRoast','Long Pour':'longPour','Reading Glasses':'readingGlasses',
      'Desk Salad':'multivitamin','Signing Bonus':'unlockSheet'})[offer.title];
    const sheet=perkTiles.findIndex(ids=>ids.includes(tile));
    const own=evoArt[({evoGossip:'cooler',evoBlackout:'toner'})[offer.id]];
    if(own||sheet>=0){
      const cell=own?own[1]:perkTiles[sheet].indexOf(tile);
      const art=document.createElement('i');
      art.className=own?own[0]:sheet?'loadout':'starter';
      art.style.backgroundPosition=(cell%8*100/7)+'% '+Math.floor(cell/8)*25+'%';
      badge.append(art);
    }else{
      const path=passiveIcons[offer.key]||weapons.find(([id])=>id===offer.key)?.[2];
      if(path)badge.innerHTML=icon(path);
    }
    return badge;
  }
  function promote(d,swap=false){
    deck=d;chosen=-1;pick.disabled=true;
    for(const card of cards){
      card.querySelector('.perk-badge')?.remove();
      card.querySelector('.perk-type')?.remove();
      card.classList.remove('sel');card.setAttribute('aria-pressed',false);
    }
    // Office Hours (Dec 16): the Grad Student sees four cards, everyone else three.
    const shown=cards.slice(0,hero.cards||3);
    for(const card of cards.slice(shown.length))card.hidden=true;
    $('#cards').classList.toggle('four',shown.length>3);
    deck.deal(shown,swap);
    reroll.hidden=!hero.rerolls;
    reroll.textContent='Reroll · '+hero.rerolls;
    reroll.setAttribute('aria-label','Reroll. Sleep on it. '+hero.rerolls+' left.');
    for(const card of cards){
      if(card.hidden)continue;
      const i=shown.indexOf(card),offer=deck.previewAt(i);
      const tag=document.createElement('span');
      tag.className='perk-type';tag.textContent=offer.type+offer.rank;
      const pair=offer.type!=='Bonus'&&room.chaos?.pairing(offer.key);
      card.querySelector('small').textContent=offer.text;
      if(pair){
        const partner=weapons.find(w=>w[0]===pair.other)[1];
        const hint=document.createElement('em');
        hint.textContent=pair.known?pair.name:'Pairs with '+partner;
        card.querySelector('small').append(hint);
      }
      card.prepend(perkBadge(offer),tag);
      card.dataset.kind=offer.type;
      card.setAttribute('aria-keyshortcuts',String(i+1));
    }
    const healing=Math.max(0,Math.min(2,hero.maxHp-hero.hp));
    skip.textContent=healing?'Skip · +'+healing+' HP':'Skip';
    pick.textContent='Confirm';
    $('#cards').scrollTop=0;
    $('#perk-preview').textContent='Select a perk to preview it.';
    $('#levelup .kicker').textContent=perkPreview&&hero.level===1?'PERK PREVIEW':'PROMOTION · LEVEL '+hero.level;
    armedAt=performance.now()+450;
    $('#levelup').classList.remove('armed');
    setTimeout(()=>$('#levelup').classList.add('armed'),450);
    show('levelup');saves.choice(true);
  }
  function resumePerk(){
    deck.clearPicks();
    promoting=false;camera.zoom=1;look.project();aim(10);slots();show('run');saves.choice();
  }
  let selections;
  const forkList=$('#fork-list'),forkLabel=$('#mutations .kicker');
  function mutationScrollCue(){
    if(state!=='mutations')return;
    const more=forkList.scrollHeight-forkList.clientHeight-forkList.scrollTop>2;
    const label=more?'↓ Scroll for more weapons':'RESEARCH & DEVELOPMENT';
    if(forkLabel.textContent!==label)forkLabel.textContent=label;
  }
  forkList.addEventListener('scroll',mutationScrollCue,{passive:true});
  if(window.ResizeObserver)new ResizeObserver(mutationScrollCue).observe(forkList);
  function contract(){
    const h=room.living.pending,quote=n=>run.ledger.quote(n,run.age);
    $('#contractpick .kicker').textContent=h.dept+' · Optional assignment';
    $('#contract-name').textContent=h.name;
    $('#brief').textContent=h.tip+' Win before time runs out. Leaving the fight forfeits the bonus.';
    $('#contractpick .primary small').textContent=quote(10)+' coins · Regular health';
    $('#contractpick [data-risk="1"] small').textContent=quote(20)+' coins · 35% tougher · '+h.bonus+' this shift';
    const tour=$('#tour');tour.hidden=!room.living.demo;
    const url='?nostats=1&save=fresh&title=0&soundcheck='+encodeURIComponent(soundcheck)+
      '&set=auto&v='+GAME_VERSION.build+'&noir='+(prefs.noir?1:0)+
      (room.afterdark?'&kit=afterdark':'')+(params.has('hero')?'&hero='+encodeURIComponent(params.get('hero')):'');
    if(!tour.hidden){
      tour.replaceChildren();
      for(const x of OFFICE_HEADS)if(x!==h){
        const link=document.createElement('a');
        link.href=url+'&wing='+x.id;link.textContent=x.dept;tour.append(link);
      }
    }
    if(room.personality?.demo){
      if(room.rush){
        $('#contractpick .kicker').textContent='Six weapons  /  Boss rush';
        $('#contract-name').textContent='Department Rush';
        $('#brief').textContent='Dodge just before impact for bonus damage. Choose a perk after each of the first three bosses, then race to the lift in 30 seconds.';
        $('#contractpick .primary small').textContent='Per boss · Earn a perk every round';
        $('#contractpick [data-risk="1"] small').textContent='Per boss · 35% tougher · Double pay';
        $('#contractpick [data-risk="-1"]').hidden=true;
        tour.replaceChildren();
      }
      if(room.practiceKit&&!room.rush)$('#brief').textContent=h.tip+' '+room.practiceKit.filter(p=>p.evolved).length+' of 6 evolved. Finish before time runs out.';
      else if(room.afterdark&&!room.rush)
        $('#brief').textContent=h.tip+' Move to the mint ring. Reply All ignites toner and charges coolers. Finish before time runs out.';
      const link=document.createElement('a');
      link.href=url+(room.rush?'':'&rush=1');
      link.textContent=room.rush?'Single fights':'Boss rush';
      tour.append(link);
    }
    $('#brief-lab').hidden=!labEnabled;
    $('#rival-start').hidden=!room.personality?.demo||room.rush||!!rival;
    if(rival){
      $('#contractpick .kicker').textContent='OFFICE RIVALRIES  /  '+h.dept;
      $('#brief').textContent=h.tip+' Beat the clock. For Flawless, lose no HP. For Double Trap, bait the boss into two different traps.';
      $('#contractpick .primary b').textContent='Start challenge · 55s';
      const marks=[];
      if(rival.target)marks.push('Target '+seconds(rival.target));
      if(rival.best)marks.push('My best '+seconds(rival.best.ms));
      $('#contractpick .primary small').textContent=marks.join(' · ')||'Artie · Six weapons · Standard';
      $('#contractpick [data-risk="1"]').hidden=true;
      $('#contractpick [data-risk="-1"]').textContent='Back to practice';
      tour.replaceChildren();
      for(const x of OFFICE_HEADS)if(x!==h){
        const link=document.createElement('a');
        link.href=rivalryLink(x,prefs.noir);link.textContent=x.dept;tour.append(link);
      }
    }
    show('contractpick');
    if(labEnabled&&params.get('bench')==='1'){params.delete('bench');openLab();}
  }
  function department(){
    const path=room.paths,promoted=path.current;
    $('#pathpick .kicker').textContent=promoted?promoted.name+' · Promotion':soundcheck?'Six weapons':'New assignment';
    $('#path-heading').textContent=promoted?'Pick your perk':'Choose a department';
    $('#path-hint').textContent=promoted?
      (saves.enabled?'Choose one for this shift. Bank a rank at clock-out to charge faster next time.':'Choose one for this shift. Practice leaves your career untouched.'):
      'Your ability fires automatically. Trigger it '+path.target+' times for a promotion.';
    $('#departments').innerHTML=path.offers().map((o,i)=>{
      const top='<svg class="ic" aria-hidden="true" viewBox="0 0 24 24"><path d="'+o.icon+'"/></svg><small>'+o.tag+'</small><b>'+o.name+'</b>';
      const more=o.kind==='perk'?
        '<dl class="delta"><dt>'+o.facts[0]+'</dt><dd><i>'+o.facts[1]+'</i><em>'+o.facts[2]+'</em></dd></dl>':
        '<em class="chg">'+o.charge+'</em><em class="promo">Promotion: '+o.promo+'</em>';
      return '<button type="button" class="'+(i?'':'primary')+'" style="--ink:'+o.ink+'" data-path="'+i+'">'+top+
        '<span>'+o.desc+'</span>'+o.sketch+more+'</button>';
    }).join('');
    show('pathpick');
  }
  function mutations(){
    const f=room.legendary;
    selections={};
    $('#fork-hint').textContent=f.demo?'Pick one per weapon. Change your picks from Pause.':'Pick one per weapon for the rest of this shift.';
    $('#fork-list').innerHTML=f.owned().filter(k=>f.demo||!f.mods[k]).map(k=>{
      const row=f.catalog[k],title=deck.evolved(k),path=weapons.find(w=>w[0]===k)[2];
      selections[k]=f.mods[k]||1;
      return '<div class="fork-row" role="group" aria-label="'+title+'"><strong>'+icon(path)+title+'</strong>'+
        [1,2].map((n,i)=>'<button type="button" data-fork="'+k+'" data-pick="'+n+'" aria-pressed="'+(selections[k]===n)+'"><b>'+
          row[i*2]+'</b><span>'+row[i*2+1]+'</span></button>').join('')+'</div>';
    }).join('');
    show('mutations');
    $('#fork-list button')?.focus({preventScroll:true});
    forkList.scrollTop=0;mutationScrollCue();
  }
  function closeFeedback(){
    show('results');
    $('#leave-feedback').focus();
  }
  async function sendNote(share){
    const input=$('#feedback-text'),status=$('#feedback-status');
    const note=input.value.trim();
    if(!note){status.textContent='Write a note first.';input.focus();return;}
    const text=note+'\n\n'+$('#feedback-context').textContent;
    try{
      if(share&&navigator.share){
        await navigator.share({title:'Midlife Survivors feedback',text});
        status.textContent='Share sheet closed.';
      }else{
        await navigator.clipboard.writeText(text);
        status.textContent='Copied. Paste your note into a message to Rami.';
      }
    }catch(error){
      if(error.name==='AbortError'){status.textContent='Sharing canceled. Your note is still here.';return;}
      input.focus();input.select();
      status.textContent='Your note is selected. Copy it and paste into a message.';
    }
  }
  const labEnabled=!!(room.afterdark&&!rival&&soundcheck&&!saves.enabled);
  let draft;
  function openLab(){
    parent=state;
    draft=new Map(weapons.filter(([k])=>k==='coffee'?!hero.skipCoffee:hero[k])
      .map(([k])=>[k,!!deck.evolved(k)]));
    $('#lab-list').innerHTML=weapons.slice().sort(([a],[b])=>Number(draft.has(b))-Number(draft.has(a))).map(([k,label,path])=>
      '<div class="lab-tool"><button data-tool="'+k+'">'+icon(path)+'<span>'+label+'</span></button>'+
      '<button data-mode="base" aria-label="'+label+' base">Base</button>'+
      '<button data-mode="evo" aria-label="'+label+' evolved">Evolved</button></div>').join('');
    $('#lab-help').textContent='Pick six. Tap Base or Evolved to hear each hit.';
    $('#lab-list').scrollTop=0;
    $('#apply-kit').textContent=parent==='pause'?(room.rush?'Restart rush':'Restart fight'):'Equip six';
    updateLab();show('weapon-lab');
  }
  function updateLab(){
    for(const row of all('.lab-tool')){
      const [tool,base,evo]=row.children,key=tool.dataset.tool,on=draft.has(key);
      tool.setAttribute('aria-pressed',on);
      tool.disabled=!on&&draft.size===6;
      base.disabled=evo.disabled=!on;
      base.setAttribute('aria-pressed',on&&!draft.get(key));
      evo.setAttribute('aria-pressed',on&&draft.get(key));
      row.classList.toggle('equipped',on);
    }
    $('#apply-kit').disabled=draft.size!==6;
    $('#lab-count').textContent=draft.size+'/6 · '+(draft.size===6?'Deselect a weapon to swap it.':'Choose '+(6-draft.size)+' more.');
  }
  function editLab(b){
    if(b.id==='apply-kit'&&draft.size===6){
      room.practiceKit=Array.from(draft,([key,evolved])=>({key,evolved}));
      // Use the normal rematch reset. This clears live projectiles, collisions
      // and timers without reloading WebGL, models, or the sound bank.
      retry();old={};hint.hidden=true;promoting=false;
      begin();
      if(parent==='pause')room.living.start(practiceRisk);
      else contract();
      effects.menuCue('buy');
      return;
    }
    if(b.dataset.go)return navigate('back');
    if(b.dataset.tool){
      const key=b.dataset.tool;
      if(draft.has(key))draft.delete(key);
      else if(draft.size<6)draft.set(key,true);
      effects.menuCue('pin');
    }else if(b.dataset.mode){
      const key=b.parentElement.firstElementChild.dataset.tool,evolved=b.dataset.mode==='evo';
      draft.set(key,evolved);
      const label=weapons.find(([k])=>k===key)[1];
      $('#lab-help').textContent=(evolved?SHIFT_TOOLS[key][0]:label)+' · '+(!prefs.combat||!prefs.sound?'Enable combat audio in Settings':'Hit preview');
      if(evolved)effects.combat?.weapon(key,0,true);
      else effects.combat?.impact(key);
    }else if(b.id==='base-kit'||b.id==='evo-kit'){
      for(const k of draft.keys())draft.set(k,b.id==='evo-kit');
      $('#lab-help').textContent=b.id==='evo-kit'?'Evolved · Mutations on':'Base · Same ranks and passives';
      effects.menuCue('pin');
    }
    updateLab();
  }
  function tap(e){
    const b=e.target.closest('button');
    if(!b||b.disabled||!$('#curtain').hidden)return;
    if(state==='gift')return;
    if(b.id==='stamp-file')return showTraining(viewedTraining,b.getAttribute('aria-pressed')!=='true');
    if(b.id==='launch-lab'){
      location.href=practice(OFFICE_HEADS[2])+'&bench=1';return;
    }
    if(labEnabled&&(b.id==='brief-lab'||b.id==='pause-lab'))return openLab();
    if(state==='weapon-lab')return editLab(b);
    if(state==='feedback'){
      if(b.id==='feedback-back')return closeFeedback();
      return sendNote(b.id==='share-note-button');
    }
    if(state==='results'&&b.id==='leave-feedback'){
      $('#feedback-status').textContent='';
      $('#feedback .sheet').scrollTop=0;
      $('#share-note-button').hidden=!navigator.share;
      $('#copy-note').className='btn '+(navigator.share?'secondary':'primary');
      show('feedback');$('#feedback-text').focus();return;
    }
    if(state==='results'&&rival&&b.dataset.go==='title'){location.href=practice(rival.head);return;}
    if(b.id==='rival-start'||b.id==='rival-new'){
      const head=room.living?.pending||OFFICE_HEADS.find(h=>h.id===params.get('wing'))||OFFICE_HEADS[2];
      location.href=rivalryLink(head,prefs.noir);return;
    }
    if(state==='run'&&b.id==='contract')return room.living.request();
    if(state==='rushpick'){
      if(room.finale.choose(Number(b.dataset.bonus)))show('run');
      return;
    }
    if(state==='contractpick'){
      if(rival&&b.dataset.risk==='-1'){location.href=practice(rival.head);return;}
      if(room.living.start(Number(b.dataset.risk))){
        practiceRisk=Number(b.dataset.risk);show('run');saves.write();
      }
      return;
    }
    if(state==='pathpick'){
      if(room.paths.pick(Number(b.dataset.path))){show('run');saves.write();}
      return;
    }
    if(state==='levelup'&&performance.now()<armedAt)return;
    if(b.getAttribute('aria-disabled')==='true')return;
    if(e.detail&&(prefs.haptics||b.dataset.toggle==='haptics')){
      tickHaptic();
    }
    if(state==='pause'&&!rival&&b.id==='remix')return mutations();
    if(state==='mutations'){
      if(b.dataset.fork){
        selections[b.dataset.fork]=Number(b.dataset.pick);
        for(const item of b.parentNode.querySelectorAll('button'))item.setAttribute('aria-pressed',String(item===b));
        effects.ding();
      }else if(b.id==='apply-forks'){
        room.legendary.apply(selections);slots();effects.combat?.incident('ceremony');
        show('run');saves.write();
      }
      return;
    }
    if(state==='run'&&b.id==='operate')return room.chaos?.use();
    if(state==='run'&&b.id==='floor-effects')return room.furniture.toggle();
    if(state==='run'&&b.id==='restore-desks')return room.furniture.rebuild();
    if(soundcheck&&state==='run'&&b.dataset.weapon){
      const key=b.dataset.weapon;
      if(deck?.evolved(key)){
        if(room.furniture?.focus(key))return;
        effects.combat?.weapon(key,0,true);
        const output=$('#audition');
        output.querySelector('span').textContent=deck.evolved(key);
        output.hidden=false;
        room.reactions?.preview(key);
        clearTimeout(output.timer);
        output.timer=setTimeout(()=>{output.hidden=true;},1850);
        if(!prefs.motion)b.animate([{transform:'scale(.87)'},{transform:'scale(1)'}],{duration:180});
      }
      return;
    }
    if(b.id==='share-run')return shareRun();
    if(b.id==='sync-now'&&state==='pause'){
      title.menu.backup.retry().finally(syncCard);return;
    }
    if(b.id==='save-quit'){
      if(!saves.quit()){$('#save-error').hidden=false;return;}
      window.PLAY_PERF_END?.('saved');
      retry();old={};hint.hidden=true;promoting=false;
      camera.zoom=1;look.project();aim(10);
      show('title');title.open(begin,best(),'back');return;
    }
    if(b.id==='cart-leave')return closeCart();
    if(b.dataset.cart){cartCfg?.buy(b.dataset.cart);return renderCart(b.dataset.cart);}
    if(b.dataset.shop)return purchase(b);
    if(b===reroll&&hero.rerolls>0){hero.rerolls--;return promote(deck,true);}
    if(b.dataset.go)return navigate(b.dataset.go);
    if(b.dataset.song)return selectSong(b.dataset.song);
    if(b===songButton){
      const list=soundcheck&&!autoTest?['original',...ids]:['auto','original',...ids];
      return selectSong(list[(list.indexOf(prefs.arrangement)+1)%list.length]);
    }
    if(b===compare||b.dataset.toggle==='combat')return flipMix();
    if(b.dataset.toggle){
      const k=b.dataset.toggle;prefs[k]=!prefs[k];
      if(k==='sound')effects.sound(prefs.sound);
      if(k==='noir'){look.setNoir(prefs.noir);dirty=true;}
      if(k==='tilt'){look.setTilt(prefs.tilt);dirty=true;}
      save(k);
    } else if(b.closest('.seg')){
      const value=b.textContent.toLowerCase();
      const key=b.parentElement.dataset.setting;
      if(key==='quality')return setQuality(value);
      if(key==='camera')return setCamera(value);
      prefs[key]=value;save(key);
    } else if(cards.includes(b)){
      chosen=cards.indexOf(b);
      cards.forEach((c,i)=>{c.classList.toggle('sel',i===chosen);c.setAttribute('aria-pressed',i===chosen);});
      effects.menuCue('pin');
      const offer=deck.previewAt(chosen);
      const pair=offer.type!=='Bonus'&&room.chaos?.pairing(offer.key);
      $('#perk-preview').textContent=(offer.hint||offer.title+' · '+offer.type)+(pair?.known?' · '+pair.pair:'');
      pick.textContent=offer.type==='Evolution'?'Evolve':offer.type==='New weapon'?'Equip':'Confirm';
      pick.disabled=false;
      if(!e.detail)pick.focus();
    } else if(b===pick&&chosen>=0){
      deck.pick(chosen);resumePerk();
    } else if(b===skip){
      hero.hp=Math.min(hero.maxHp||OFFICE.player.hp,hero.hp+2);resumePerk();
    } else if(b===end){
      if(performance.now()<confirmUntil)return finish('quit');
      confirmUntil=performance.now()+3000;end.classList.add('armed');
      $('#endshift-help').textContent='Tap again to clock out.';
      setTimeout(()=>{if(performance.now()>=confirmUntil)disarm();},3010);
    } else if(b.id==='again'){
      navigate('title',false);begin(null,!!rival);
    }
  }
  screen.addEventListener('click',tap);
  function suspend(){
    if(state==='run')pause();else saves.write();
    if(saves.enabled&&document.hidden)title.menu.backup?.flush();
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend();});
  addEventListener('pagehide',suspend);
  document.addEventListener('freeze',suspend);
  addEventListener('pointerdown',()=>screen.classList.remove('nav'));
  // Mouse wheel: scroll in for Close, out for Wide (during a shift).
  addEventListener('wheel',e=>{
    if(state!=='run'||!e.deltaY)return;
    const want=e.deltaY<0?'close':'wide';
    if(lens.get()!==want)setCamera(want);
  },{passive:true});
  function move(dir){
    const buttons=all('.layer.on button:not(:disabled),.layer.on #kit summary,.layer.on .mystery,.layer.on #earned-lines p,.layer.on textarea').filter(b=>!b.hidden&&b.offsetParent);
    const index=buttons.indexOf(document.activeElement);
    buttons[(index+dir+buttons.length)%buttons.length]?.focus();
  }
  function map(){
    if(state==='floorplan')return show(mapParent);
    if(state!=='run'&&state!=='pause')return;
    mapParent=state;
    $('#map-return').textContent=state==='pause'?'Back to pause':'Back to work';
    if(!extras.hasMap)return run.router.story('OFFICE MAP','Find the map by reception.',run.seconds);
    extras.expand();show('floorplan');
  }
  let mapParent='run';
  $('#mini').onclick=$('#pause-map').onclick=$('#map-return').onclick=map;
  function back(){
    if(state==='feedback')return closeFeedback();
    if(state==='contractpick')return $(room.rush?'#tour a':'#contractpick .quiet').click();
    if(state==='floorplan')return map();
    if(state==='run')pause();
    else if(state==='cartshop')closeCart();
    else if(['info','settings','pause','shop','notebook','mastery','weapon-lab'].includes(state))navigate('back');
  }
  addEventListener('keydown',e=>{
    if(!state||preview||!$('#curtain').hidden)return;
    const k=e.key.toLowerCase();
    if(state==='feedback'&&e.target.matches?.('textarea,a')){
      if(k==='escape'){e.preventDefault();closeFeedback();}
      return;
    }
    if(state==='title'){
      screen.classList.add('nav');
      // PR 79. Any key consumes the opening, including unmapped keys.
      if(title.intro){e.preventDefault();title.menu.control('back');return;}
      const key={a:-2,d:2,w:-1,s:1,arrowleft:-2,arrowright:2,arrowup:-1,arrowdown:1,escape:'back',enter:'accept',' ':'accept',tab:e.shiftKey?-1:1}[k];
      if(key){e.preventDefault();if(!e.repeat)title.menu.control(key);}
      return;
    }
    if(k==='m'&&(state==='run'||state==='floorplan'||state==='pause'&&extras.hasMap)){if(!e.repeat)map();e.preventDefault();return;}
    if(k===' '&&state==='pause'&&e.target.matches?.('#kit summary'))return;
    if(k===' '&&(state==='run'||state==='pause')&&!e.altKey&&!e.metaKey){
      if(!e.repeat)back();e.preventDefault();return;
    }
    if(k==='escape'||k==='p'){if(!e.repeat)back();e.preventDefault();return;}
    if(state==='run'){
      if(k.startsWith('arrow')||['w','a','s','d','i','j','k','l'].includes(k)){keys.add(k);e.preventDefault();}
      if(k==='q'&&!e.repeat&&!e.metaKey&&!e.ctrlKey&&!e.altKey)room.living?.request();
      if(k==='e'&&!e.repeat&&!e.metaKey&&!e.ctrlKey&&!e.altKey)room.chaos?.use();
      if(k==='n'&&!e.repeat&&!e.metaKey&&!e.ctrlKey&&!e.altKey){
        prefs.noir=!prefs.noir;look.setNoir(prefs.noir);save('noir');dirty=true;
      }
      if(k==='c'&&!e.repeat)toggleCamera();
      if(!autoTest&&!setlist.hidden&&/^[1-9]$/.test(k)&&ids[Number(k)-1]&&!e.repeat&&!e.metaKey&&!e.ctrlKey&&!e.altKey)selectSong(ids[Number(k)-1]);
      if(k==='f'&&!compare.hidden&&!e.repeat&&!e.metaKey&&!e.ctrlKey&&!e.altKey)flipMix();
      return;
    }
    screen.classList.add('nav');
    if(e.repeat){e.preventDefault();return;}
    if(k.startsWith('arrow')||['w','a','s','d'].includes(k)){move(['arrowleft','arrowup','a','w'].includes(k)?-1:1);e.preventDefault();}
    if(k==='enter'||k===' '){activate();e.preventDefault();}
    if(state==='rushpick'&&/^[123]$/.test(k))all('#rushpick button')[+k-1].click();
    if(state==='pathpick'&&/^[123]$/.test(k))$('#departments').children[+k-1]?.click();
    if(state==='levelup'&&k==='r')reroll.click();
    if(state==='levelup'&&/^[1234]$/.test(k)&&!cards[+k-1].hidden)cards[+k-1].click();
  });
  function poll(){
    if(state==='run'&&room.finale?.choosing){
      const [a,b,c]=room.finale.perks;
      const next=room.living.transfer.next;
      $('#rushpick .kicker').textContent=next+' / 4 cleared   ·   Next up '+OFFICE_HEADS[next].dept;
      const lines=['+'+15*(a+1)+'% damage on all six weapons',
        '+'+12*(b+1)+'% speed · '+(.43+.08*b).toFixed(2)+'s dodge window',
        'Perfect dodge grants +'+(60+25*c)+'% damage for '+(3.5+c)+'s'];
      all('#rushpick small').forEach((el,i)=>el.textContent=lines[i]);
      show('rushpick');
    }else if(state==='run'&&!promoting&&room.living?.pending)contract();
    else if(state==='run'&&!promoting&&room.paths?.pending)department();
    else if(state==='run'&&!promoting&&room.legendary?.pending())mutations();
    const pads=navigator.getGamepads?.();
    pad.x=pad.y=pad.rx=pad.ry=0;
    for(let i=0;pads&&i<pads.length;i++){
      const g=pads[i];if(!g)continue;
      const hit=i=>g.buttons[i]?.pressed;
      const ps=/dualshock|dualsense|playstation|054c|wireless controller.*sony/i.test(g.id);
      if(room.psPad!==ps){
        room.psPad=ps;old.contract=null;
        for(const el of document.querySelectorAll('.actions .kicker, #settings small')){
          el.dataset.base??=el.innerHTML;
          el.innerHTML=ps?el.dataset.base.replaceAll(' / A',' / ×').replaceAll(' / B',' / ○').replace('or Y.','or △.'):el.dataset.base;
        }
      }
      if(!controller&&(state==='run'||state==='pause'||state==='levelup')&&
        (g.buttons.some(b=>b?.pressed)||g.axes.some(a=>Math.abs(a)>.5)))controller=true;
      // Left stick or d-pad walks. Standard mapping: 0 A, 1 B, 3 Y, 9 Start.
      pad.rx=g.axes[2]||0;pad.ry=g.axes[3]||0;
      pad.x=g.axes[0]||0;pad.y=g.axes[1]||0;
      if(state==='run'&&Math.hypot(pad.x,pad.y)<OFFICE.view.deadZone){
        pad.x=+!!hit(15)-+!!hit(14);pad.y=+!!hit(13)-+!!hit(12);
      }
      const prev=hit(14)||hit(12)||pad.x<-.6||pad.y<-.6;
      const next=hit(15)||hit(13)||pad.x>.6||pad.y>.6;
      // PR 79. Include triggers, shoulders and stick buttons during the intro.
      const skipIntro=state==='title'&&title.intro&&g.buttons.some(b=>b.pressed);
      const bandStep=state==='run'&&!autoTest&&!setlist.hidden&&(hit(4)||hit(5));
      const held=bandStep||skipIntro||((state==='run'||state==='floorplan')&&hit(8))||(state!=='run'&&(prev||next))||((state==='levelup'||state==='run')&&hit(2))||hit(0)||hit(1)||hit(3)||hit(9);
      if(held&&!padHeld){
        if(skipIntro)title.menu.control('back');
        else if(hit(8)&&(state==='run'||state==='floorplan'))map();
        else if(state==='run'){
          if(hit(9))back();else if(hit(3))toggleCamera();else if(hit(2))room.living?.request();else if(hit(0))room.chaos?.use();
          else if(bandStep)selectSong(ids[(ids.indexOf(prefs.arrangement)+(hit(4)?-1:1)+ids.length)%ids.length]);
        } else {
          screen.classList.add('nav');
          if(state==='title'&&!hit(3))title.menu.control(hit(1)?'back':hit(9)||hit(0)?'accept':
          (prev?-1:1)*(hit(14)||hit(15)||Math.abs(pad.x)>.6?2:1));
          else if(state==='levelup'&&hit(2))reroll.click();
          else if(hit(0))activate();
          else if(hit(9)||hit(1))back();
          else if(prev||next)move(prev?-1:1);
        }
      }
      padHeld=held;break;
    }
  }
  // Step 8. Run the title timeline on the existing frame loop.
  const angle=OFFICE.view.elevation*Math.PI/180;
  function frame(zoom,lift,slide=0){
    camera.zoom=zoom;look.project();
    look.follow(hero.x+slide,lift,hero.z+slide,Math.sin(angle),Math.cos(angle));
    room.follow(hero.x,hero.z);
  }
  function push(t){
    const k=prefs.motion?1:1-(1-t)**3;
    frame(1+.32*k,OFFICE.body.hero*.44-k*camera.top*.44);
  }
  function animate(dt){
    const update=dirty;dirty=false;
    if(state==='title')return title.animate(dt); // Step 8
    if(state==='results'&&(pull<1||update)){
      pull=prefs.motion?1:Math.min(1,pull+dt/1.2);
      frame(.72+.28*(1-pull)**3,.46);
      return true;
    }
    if(state==='levelup'&&update)push(1);
    return update;
  }
  function route(){
    if(run.doors.speaking||test)return;
    let here;
    for(const d of OFFICE_LAYOUT.departments){
      if(Math.abs(hero.x*OFFICE.pixels-d.x)<=d.width/2&&Math.abs(hero.z*OFFICE.pixels-d.y)<=d.height/2){here=d;break;}
    }
    run.router.location(here,run.seconds);
  }
  const meter=$('#path-meter');
  function pathHud(){
    const path=room.paths,p=path.current;
    if(!p){meter.hidden=true;return;}
    if(meter.hidden||old.department!==p){
      meter.hidden=false;meter.style.color=p.ink;
      meter.children[0].textContent=p.name;old.department=p;
    }
    const line=path.line(),message=path.message;
    if(line!==old.pathLine)meter.children[1].textContent=old.pathLine=line;
    if(message!==old.pathMessage)meter.children[2].textContent=old.pathMessage=message;
  }
  function hud(){
    if(preview||(state!=='run'&&!$('#hud').classList.contains('landing'))){dirty=false;return;}
    const shot=state==='run'&&room.cinema?.frame.shot;
    screen.classList.toggle('combat-fade',!!shot?.fade);
    screen.classList.toggle('combat-focus',!!shot?.quiet);
    if(room.paths)pathHud();
    if(room.living){
      const index=room.living.spot(),button=$('#contract');
      if(index!==old.contract||controller!==old.padContract){
        button.hidden=index<0;
        if(index>=0)button.textContent=(controller?(room.psPad?'□ · ':'X · '):document.body.classList.contains('touch')?'':'Q · ')+OFFICE_HEADS[index].dept+' contract';
        old.contract=index;old.padContract=controller;
      }
      // Dec 25: nobody looks for a button in a game with none. Stay in a district
      // head's room for a few seconds and the contract simply starts (regular risk).
      if(state==='run'&&index>=0&&!room.rush&&!rival){
        old.contractAt??=performance.now();
        if(performance.now()-old.contractAt>3000){
          old.contractAt=null;room.living.request();
          if(room.living.start(0)){practiceRisk=0;saves.write();}
        }
      }else old.contractAt=null;
    }
    const year=Math.floor(run.age),second=Math.floor(run.seconds),points=run.score;
    if(year!==old.age)age.textContent=old.age=year;
    if(second!==old.second){clock.textContent=time(second);old.second=second;}
    if(run.dealt!==old.dealt&&(!old.damageAt||run.seconds>=old.damageAt)){
      total.textContent=formatter.format(old.dealt=run.dealt)+' DMG';
      old.damageAt=run.seconds+.2;
    }
    if(points!==old.score)score.textContent=formatter.format(old.score=points);
    if(hero.level!==old.level){xpLevel.textContent='LV '+hero.level;old.level=hero.level;}
    if(hero.xp!==old.xp||hero.need!==old.need){
      const fraction=Math.min(1,hero.xp/hero.need);
      xp.style.transform='scaleX('+fraction+')';
      xp.parentElement.classList.toggle('near',fraction>=.85&&fraction<1);
      old.xp=hero.xp;old.need=hero.need;
    }
    if(hero.hp!==old.hp||hero.maxHp!==old.maxHp){
      const max=hero.maxHp||OFFICE.player.hp,f=hero.hp/max,lost=old.hp!==undefined&&hero.hp<old.hp;
      hpRead.style.setProperty('--health',Math.max(0,Math.min(1,f)));
      old.hp=hero.hp;
      screen.classList.toggle('hurt',f<.35);hpRead.classList.toggle('low',f<.35);
      hpText.textContent=Math.ceil(hero.hp);
      if(max!==old.maxHp){
        old.maxHp=max;hpMax.textContent='/'+max;
      }
      // Gemini review: a hit was easy to miss on a busy phone. A short red edge pulse (off with Reduce Motion).
      if(lost){screen.classList.remove('hit');void screen.offsetWidth;screen.classList.add('hit');}
    }
    if(!hint.hidden&&(hero.walking||run.seconds>hintUntil||!$("#feature").hidden))hint.hidden=true;
    route();
    point.set(hero.x,0,hero.z).project(camera);
    const x=Math.round((point.x+1)*innerWidth/2),y=Math.round((1-point.y)*innerHeight/2);
    if(x!==old.x||y!==old.y){marker.style.transform='translate('+x+'px,'+y+'px)';old.x=x;old.y=y;}
    locateHero();
    const diameter=Math.round(innerWidth*.49*camera.zoom/camera.right);
    if(diameter!==old.diameter){
      marker.style.setProperty('--diameter',diameter+'px');
      marker.style.setProperty('--locator',Math.max(38,Math.round(diameter*1.15))+'px');
      marker.style.setProperty('--head',Math.round(diameter*1.23+10)+'px');
      old.diameter=diameter;
    }
  }
  const gift=createGiftSheet({hero,show,run,effects,prefs,slots,saves,badge:perkBadge});
  return {gift,start(){
      if(diag||preview||test||params.has('gift')||params.has('loot')||params.has('drink')||params.has('power')||params.has('boss')||params.get('title')==='0'&&!saves.read())begin();
      else {show('title');title.open(begin,best());}
    },
    diagnoseTitle(key){
      if(key==='title'||key==='punch'){show('title');title.open(begin,best(),key);}
      else if(title.active){title.leave();begin();}
    },quality:setQuality,
    get running(){return state==='run';},get screen(){return state;},get x(){return pad.x;},get y(){return pad.y;},
    get panX(){return keys.has('l')-keys.has('j')||(Math.abs(pad.rx)>.2?pad.rx:0);},
    get panY(){return keys.has('k')-keys.has('i')||(Math.abs(pad.ry)>.2?pad.ry:0);},
    get padMoving(){return Math.hypot(pad.x,pad.y)>OFFICE.view.deadZone;},
    get gamepad(){return controller;},setlistStatus,openCart,closeCart,beginPromotion(){promoting=true;saves.choice(true);marker.hidden=true;release();keys.clear();},push,promote,finish,
    invalidate(){dirty=true;},poll,hud,animate,suspend};
}
