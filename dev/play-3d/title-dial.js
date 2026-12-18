// Life Dial (Dec 16, Rami's pick from dev/start-options, option A).
// Drag the years from 40 to retirement: the swarm grows and the camera pulls back.
// It is a preview only. Punch In still starts at 40.
function titleDial(app, stage, prefs, idle){
  const $=s=>app.querySelector(s), all=s=>Array.from(app.querySelectorAll(s));
  const root=$('#dial'), track=$('#dial-track'), MIN=40;
  if(!root)return null;
  const B=OFFICE.bosses||{ages:{},built:[]};
  // Bosses come from boss-data.js, so a new arrival age shows up here by itself.
  const story=[
    [40,'The grind begins.','A few emails. Manageable.'],
    [42,'Bills arrive in pairs.','They always did. You just noticed.'],
    [47,'Spam Likely has your number.','It has always had your number.'],
    [54,'The 2 a.m. donuts.','Nobody saw. Everybody knows.']
  ];
  let max=65,beats=[],age=MIN,lastBeat=-1,lastWhole=MIN;
  function build(){
    // Follow the same retirement-dependent arrival as bosses.ageOf.
    const bosses=B.built.filter(id=>B.ages[id]&&B[id]).map(id=>{
      const boss=B[id],attack=boss.attack;
      const arrival=id==='goldWatch' ? max-(max>OFFICE.endAge+.01 ?
        attack.lateArrivesYearsBeforeEnd : attack.arrivesYearsBeforeEnd) : B.ages[id];
      return [arrival,'BOSS: '+boss.name+'.',boss.intro,'boss',boss.label];
    });
    beats=[...story,...bosses].filter(b=>b[0]<max).sort((a,b)=>a[0]-b[0]);
    beats.push([max,'RETIRE.','Clock out for good. If you can get there.','end']);
    const x=a=>(a-MIN)/(max-MIN)*100+'%';
    let html='';
    for(let a=MIN;a<=max;a++){
      html+=`<i class="tk${a%5?'':' five'}" style="left:${x(a)}"></i>`;
      if(a%5===0&&max-a>2||a===max)html+=`<span class="yr${a%10&&a!==max?'':' big'}" style="left:${x(a)}">${a}</span>`;
    }
    beats.filter(b=>b[3]).forEach(([a,,,kind,label])=>{
      html+=`<span class="pin-age ${kind}" data-age="${a}" style="left:${x(a)}"><span>${kind==='end'?'RETIRE':label}</span></span>`;
    });
    track.innerHTML=html;fitLabels();lastBeat=-1;set(age,true);
  }
  // A short shift can squeeze a third pin into the final few years.
  // Keep diamonds at the exact ages and slide only the text in its own row.
  function fitLabels(){
    const labels=all('.pin-age span').reverse();
    for(const label of labels)label.style.transform='';
    const boxes=labels.map(label=>label.getBoundingClientRect());
    const gap=parseFloat(getComputedStyle(root).getPropertyValue('--ms-space-1'));
    const edge=[Infinity,Infinity];
    boxes.forEach(({left,right},i)=>{
      const shift=Math.min(0,edge[i%2]-right);
      if(shift)labels[i].style.transform='translateX('+shift+'px)';
      edge[i%2]=left+shift-gap;
    });
  }
  new ResizeObserver(fitLabels).observe(track);
  document.fonts.ready.then(fitLabels);
  function set(a,quiet){
    age=Math.max(MIN,Math.min(max,a));
    const f=(age-MIN)/(max-MIN),whole=Math.floor(age);
    $('#needle').style.left=f*100+'%';$('#dial-fill').style.width=f*100+'%';
    $('#needle-tag').textContent=whole;
    root.setAttribute('aria-valuenow',whole);root.setAttribute('aria-valuetext','Age '+whole);
    // The swarm builds slowly, then becomes absurd.
    const n=stage.age(f);
    $('#dial-count').textContent=n+' after you';
    let bi=0;beats.forEach((b,i)=>{if(age>=b[0])bi=i;});
    if(bi!==lastBeat){
      lastBeat=bi;const b=beats[bi];
      $('#dial-what').innerHTML=`<b>${b[1]}</b> ${b[2]}`;
      root.classList.toggle('boss',b[3]==='boss'&&whole===Math.floor(b[0]));
      if(!quiet&&b[3]==='end'&&!auto)stage.cheer();
    }
    if(whole!==lastWhole){
      const tag=$('#needle-tag');tag.classList.remove('bump');void tag.offsetWidth;tag.classList.add('bump');lastWhole=whole;
    }
    all('#dial-track .pin-age').forEach(p=>p.classList.toggle('passed',+p.dataset.age<whole));
  }
  // Left alone, the dial plays a life slowly, then rewinds. Any touch takes over.
  let auto=false,dir=1,hold=0,still=0,last=performance.now();
  requestAnimationFrame(function tick(now){
    const dt=Math.min(.25,(now-last)/1000);last=now;
    if(prefs.motion||!idle()||stage.busy){still=0;auto=false;}
    else if((still+=dt)>7){
      auto=true;
      if(hold>0)hold-=dt;
      else{
        set(age+dir*dt*(dir>0?1.4:8),true);
        if(age>=max){dir=-1;hold=2.6;}
        if(age<=MIN){dir=1;hold=5;}
      }
    }
    requestAnimationFrame(tick);
  });
  const wake=()=>{still=0;auto=false;dir=1;hold=0;};
  app.addEventListener('pointerdown',wake,true);
  addEventListener('keydown',wake,true);
  const ageAt=e=>{const r=track.getBoundingClientRect();return MIN+(e.clientX-r.left)/r.width*(max-MIN);};
  root.addEventListener('pointerdown',e=>{root.setPointerCapture(e.pointerId);set(ageAt(e));});
  root.addEventListener('pointermove',e=>{if(root.hasPointerCapture(e.pointerId))set(ageAt(e));});
  return {
    el:root,
    step(d){wake();set(Math.floor(age)+d);},
    setMax(m){if(m!==max){max=m;root.setAttribute('aria-valuemax',m);build();}},
    reset(){wake();set(MIN,true);},
    init:build
  };
}
