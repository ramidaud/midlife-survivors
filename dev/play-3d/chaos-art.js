// The same toon ramp and paper palette as the office. Instanced
// batches cover switches, elite accessories, job props and fusion effects.
function officeChaosArt({room,hero,bills,prefs,stations,pools,blasts,waves,jobs,quote}){
  const T=THREE,pi=Math.PI,pose=new T.Object3D(),color=new T.Color(),group=new T.Group();
  group.name='Office machinery';room.scene.add(group);
  const batches=[];
  function batch(geometry,capacity,material){
    const m=new T.InstancedMesh(geometry,material,capacity);
    // r128 allocates setColorAt's default buffer from the current draw
    // count, which is zero before the first burst.
    m.instanceColor=new T.InstancedBufferAttribute(new Float32Array(capacity*3),3).setUsage(T.DynamicDrawUsage);
    m.frustumCulled=false;m.count=0;m.instanceMatrix.setUsage(T.DynamicDrawUsage);
    batches.push(m);group.add(m);return m;
  }
  const lit=new T.MeshToonMaterial({gradientMap:room.toonSteps});
  const chip=batch(new T.OctahedronGeometry(1),216,lit);
  const book=batch(new T.BoxGeometry(1,1,1),260,lit);
  const pool=batch(new T.CircleGeometry(1,24).rotateX(-pi/2),72,
    new T.MeshBasicMaterial({transparent:true,depthWrite:false,opacity:.28,alphaMap:floorInk.wash(T)}));
  const tide=batch(new T.RingGeometry(.984,1,48).rotateX(-pi/2),84,
    new T.MeshBasicMaterial({transparent:true,depthWrite:false,opacity:.52}));
  room.patchCleanFinish(lit,{key:'hardware',rim:true});
  const contacts=officeContactShadows(T,group);
  function shade(x,z,w,d){
    if(contacts.count>=contacts.instanceMatrix.count)return;
    pose.position.set(x,.023,z);pose.scale.set(w,d,1);
    pose.rotation.set(-pi/2,0,0);pose.updateMatrix();
    contacts.setMatrixAt(contacts.count++,pose.matrix);
  }
  const trim=createOfficeTrim({room,batch,put,lit,prefs,shade});
  function put(m,x,y,z,w,h,d,ink,rx=0,ry=0,rz=0){
    if(m.count>=m.instanceMatrix.count)return;
    pose.position.set(x,y,z);pose.scale.set(w,h,d);pose.rotation.set(rx,ry,rz,m===trim.rim||m===trim.dome||m.userData.workshop?'YXZ':'XYZ');pose.updateMatrix();
    color.setHex(ink);
    if(m===book||m===trim.rim||m===trim.dome||m.userData.workshop)color.convertSRGBToLinear();
    m.setColorAt(m.count,color);m.setMatrixAt(m.count++,pose.matrix);
  }
  const button=document.querySelector('#operate'),card=document.querySelector('#assignment'),toast=document.querySelector('#fusion');
  const navy=0x293850,cream=0xffedbd,blue=0x5bd8ff,mint=0x69ffce,gold=0xffbc4a,red=0xff5343;
  const cos=Math.cos,sin=Math.sin,tau=pi*2;
  let clock,job,chosen;
  const near=p=>Math.abs(p.x-hero.x)+Math.abs(p.z-hero.z)<15;
  function ring(p,r,ink,y=.063){put(tide,p.x,y,p.z,r,1,r,ink);}
  function machine(p,t){
    const {x,z,id}=p,on=p.end>clock,ready=p.ready<=clock,fan=id==='fan';
    if(chosen===p)ring(p,.79,cream,.13);
    if(id==='copier'){
      if(p.p.trip)ring(p,.94,red);
      return;
    }
    trim.pad(p,fan?4:5,fan?gold:blue,on,ready,chosen===p,t,1-(p.ready-clock)/room.chaos.cooldown);
    if(fan&&!prefs.motion){
      if(on)for(const desk of p.drafts||[]){
        const dx=desk.x-x,dz=desk.z-z,d=Math.hypot(dx,dz)||1;
        for(let i=0;i<(room.phone?2:4);i++){
          const k=(clock-p.pressed-.16-i*.13-d*.055)/1.35;
          if(k<0||k>1)continue;
          const drift=sin(k*6+i)*.43;
          put(book,desk.x+(dx*k*2.25-dz*drift)/d,.89*(1-k)+1.45*sin(pi*k),
            desk.z+(dz*k*2.25+dx*drift)/d,.21,.012,.28,i%3?cream:gold,k*7,i+k*4,k*3);
        }
      }
      if(on)for(let i=0;i<(room.particleTier?8:room.phone?14:24);i++){
        const k=(t*1.24+i*.71)%1,a=i*2.4+k*2,r=.45+k*3.2;
        put(book,x+r*cos(a),.25+sin(pi*k)*1.12,z+r*sin(a),.12,.02,.18,i%2?cream:gold,a,a,k*5);
      }
    }else if(on&&!prefs.motion){
      for(let i=0;i<8;i++){
        const a=i*pi*.75,k=(t*1.45+i*.37)%1;
        put(trim.dome,x+.59+cos(a)*k*1.64,1.17*(1-k)+3.7*k*(1-k),z-.59+sin(a)*k*1.64,.068,.12,.068,i%2?blue:cream);
      }
    }
  }
  function water(p,t){
    const hot=p.hot>clock,ink=hot?gold:blue;
    if(!p.spill){
      put(pool,p.x,.042,p.z,p.r,1,p.r,0x40b4ec);
      const rain=prefs.motion?0:room.living?.focus?2:room.particleTier===2?3:room.particleTier?5:p.emergency?(room.phone?7:14):room.phone?10:22;
      for(let i=0;i<rain;i++){
        const a=i*2.4,r=p.r*Math.sqrt((i+.5)/rain),k=(i*.31+t*1.75)%1;
        put(book,p.x+r*cos(a),.12+1.46*(1-k),p.z+r*sin(a),.023,.13,.023,0x98e4ff,0,a,.23);
      }
    }
    if(p.brew){
      // Blown crema and a broken gold edge sit on the existing coffee decal.
      const color=hot?0xffcf62:p.spark?0x8cfaff:0xffdea4;
      for(let j=0;j<4;j++){
        const a=j*1.61+.52,r=.69+.13*(j%2);
        put(trim.rim,p.x+cos(a)*r,.062,p.z+sin(a)*r,.13,.04,.085,color,0,-a);
      }
    }else if(hot||p.spark)ring(p,p.r,ink);
    if(p.emergency&&bright){
      const glow=hot?0xffda68:p.spark?0xff5532:0x5aeaff;

      for(let j=0;j<4;j++){
        const a=j*pi/2+t*.95;
        put(bright,p.x+cos(a)*p.r,.092,p.z+sin(a)*p.r,.097,.048,.38,glow,0,-a);
      }
    }
    if(hot)for(let i=0;i<(room.living?.focus?2:room.particleTier?5:10);i++){
      const a=i*2.4+Math.floor(t*10),r=p.r*(.35+i*.059);
      put(book,p.x+r*cos(a),.1,p.z+r*sin(a),.31,.04,.064,gold,0,a,.25);
    }
  }
  function surge(p,t){
    const {id,x,z}=p,u=(clock-p.at)/(p.end-p.at),f=prefs.motion?.68:u;
    if(id==='liquidation'||id==='dirty'||id==='brain'||id==='toxic'){
      const water=id==='liquidation',swirl=id==='dirty',frost=id==='brain';
      const ink=water?0x66ffe4:swirl?0xba83ff:frost?0xb2ecff:0xbeeb57;
      const n=room.living?.focus?4:room.particleTier?8:room.phone?12:24;
      const split=Math.max(0,(f-.59)/.41),k=Math.min(1,f*5);
      const r=p.r*(water?1-(1-f)**3:k);
      if(!water&&!frost)put(pool,x,.072,z,r,1,r,0x231430);
      if(!water)ring(p,r,ink,.11);
      for(let i=0;i<n;i++){
        const a=i*2*pi/n+(swirl?f*8:water?f:.09*sin(i));
        const h=(i*.618)%1;
        if(swirl){
          const d=r*(.31+.68*(i%4)/3),y=.22+.88*sin(pi*f)*h;
          put(book,x+d*cos(a),y,z+d*sin(a),.14,.095,1.15*(1-f),i%2?0x241936:ink,.18,-a);
        }else if(frost){
          const d=r*(.86+.09*h+.27*split),size=k*(1-split);
          put(chip,x+d*cos(a),.17+size*.43+sin(pi*split),z+d*sin(a),.16*size,
            (.55+h*.5)*size,.14*size,i%3?ink:cream,0,-a,-.23-split);
        }else{
          const v=water?f:(f*3+h)%1,d=water?r:r*(.28+.69*h);
          const size=(water?.19:.26)*(1-v);
          put(chip,x+d*cos(a),.13+(water?sin(pi*v)*(1+h):v*1.26),z+d*sin(a),
            size,size*(water?3:1.1),size,i%3?ink:water?cream:0x322038,v,a,v);
        }
      }
      return;
    }
    if(id==='takeover'){
      const r=p.r*(1-(1-f)**3);
      ring(p,r,gold,.15);
      if(!prefs.motion)for(let i=0;i<(room.particleTier?12:room.phone?24:54);i++){
        const a=i*2.4+f*.43,d=r*(.48+.54*(i%8)/7);
        const h=.12+Math.max(0,f*(4.5+i%7)-10*f*f),size=Math.min(1,(1-f)*5);
        put(i%3?book:bright,x+d*cos(a),h,z+d*sin(a),.22*size,.034*size,.13*size,
          i%3?i%2?cream:mint:gold,f*9,a,f*13);
      }
      return;
    }
    const fire=id==='roast',ice=id==='blackIce',zap=id==='thunderbrew';
    const ink=fire||id==='blast'?0xff833f:ice?0xa1fff3:zap?gold:0xadef58;
    const r=p.r*(fire?Math.min(1,f*6):.18+.82*Math.sin(f*pi/2));
    ring(p,r,ink,.12);
    if(fire)put(pool,x,.05,z,r,1,r,0xca4c27);
    for(let i=0;i<(zap?7:24);i++){
      const a=i*2.4+(ice?f*2.7:0),k=fire?(i*.42+t*2.8)%1:f;
      const h=fire?.76*(1-k):ice?.35+.53*sin(pi*k):.22+sin(pi*k);
      const d=fire?r*(.46+.54*(i%7)/6):r;
      put(chip,x+d*cos(a),h*.62,z+d*sin(a),ice?.16:.095,h*.76,.11,
        i%3?ink:cream,0,-a,ice?-.75:fire?-.2:-.55);
    }
  }
  function objective(m,t){
    const {x,z,id}=m;
    ring(m,m.r,mint,.11);

    if(id===0&&trim.model('lost_found',x,.035,z,1.48,0,-.42)){
      shade(x,z,2.1,1.75);
      trim.model('paper_drift',x-.39,.038,z+.34,1.24,0,.35);
    }else if(id<=1){
      const vault=id===1;
      put(book,x,.39,z,.9,.68,.72,vault?navy:0xbc7341);
      put(book,x,.77,z,.98,.13,.78,vault?0x6b8494:gold);
      for(const s of [-1,1])put(book,x+.28*s,.45,z,.084,.83,.8,cream);
      if(vault){
        put(book,x,.42,z+.38,.35,.36,.08,0x869dac);
        put(chip,x,.43,z+.47,.17,.16,.1,gold,0,t);
      }else{
        put(book,x,.85,z,.43,.045,.11,navy);put(book,x,.85,z,.12,.045,.43,navy);
      }
    }else for(let i=0;i<8;i++){
      const a=i*pi/4;
      put(book,x+m.r*cos(a),.12,z+m.r*sin(a),.16,.18,.39,mint,0,-a);
    }
    for(const s of [-1,1])put(book,x+.12*s,1.36+.06*sin(t*4),z,.36,.105,.1,mint,0,0,s*.58);
  }
  // Paper fires, scorch marks and shards stay on the same depth-tested plane
  // as the machines. One unlit batch keeps the sparks visible during outages.
  const bright=room.director&&batch(new T.BoxGeometry(1,1,1),216,new T.MeshBasicMaterial());
  const desks=room.director&&room.plan.chunks.flatMap(c=>c.desks);
  function flames(){
    const g=new T.ConeGeometry(1,1,7,6,1,true),v=g.attributes.position;
    const rgb=new T.BufferAttribute(new Float32Array(v.count*3),3);
    // A bowed tip, hot base and cooler orange edge. Each tongue tumbles
    // independently and shares the same instanced mesh.
    for(let i=0;i<v.count;i++){
      const u=v.getY(i)+.5,bend=.27*sin(u*6.28)+u*u*.82;
      v.setX(i,v.getX(i)*(1+.33*sin(5*u))+bend);
      rgb.setXYZ(i,1,.08+.76*(1-u)**1.5,.015+.34*(1-u)**3);
    }
    g.setAttribute('color',rgb);
    return batch(g,144,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));
  }
  const flame=room.director&&flames();
  // A CRT loses vertical sync and loose forms lift off the desktop.
  // Respect both desk meshes and yield the entire screen to a red alert.
  function aftershock(){
    const pulse=room.cinema?.rhythm;
    if(!pulse?.moving||prefs.motion||room.particleTier===2||!desks)return;
    const high=!room.phone;
    let left=high?6:2;
    for(const p of desks){
      if(!near(p)||p.obstacle?.open||p.obstacle?.fixture?.buckled)continue;
      const k=pulse.shake(p),lift=Math.abs(k);
      if(lift<.05)continue;
      const {x,z}=p;
      if(!room.director.alert){
        const mx=x-(high?.25:.12),my=high?1.17:1.236,mz=z-(high?.135:.155);
        put(bright,mx,my,mz,high?.36:.412,.285,.021,lift>.36?0x101c29:0x19414a);
        put(bright,mx,my+.115*k,mz+.014,high?.34:.39,.024+.046*lift,.008,0x80ffce);
      }
      for(let j=0;j<(high?3:1);j++){
        const a=k*(1.1+.37*j);
        put(book,x+.15+j*.12+.42*k,.88+.011*j+lift*(.82+j*.13),z+.23+lift*.3,
          .244,.012,.31,j===1?0xffce7c:cream,a,.17*j+a,.78*a);
      }
      if(!--left)break;
    }
  }
  function emergency(d,t){
    for(const p of d.marks){
      if(!near(p))continue;
      put(pool,p.x,.031,p.z,p.r,1,p.r*.87,0x332735);
      for(let i=0;i<6;i++){
        const a=i*2.4;
        put(book,p.x+.57*cos(a),.04,p.z+.51*sin(a),.22,.014,.13,i%2?0x50383b:0x997765,0,a);
      }
    }
    for(const p of d.fires){
      if(!near(p))continue;
      const k=Math.min(1,(p.end-d.time)*2),r=p.r*k;
      put(pool,p.x,.055,p.z,r,1,r,0xf2521f);
      for(let i=0;i<14;i++){
        const a=i*2.4,u=(t*1.68+i*.277)%1;
        const x=p.x+r*cos(a)*(.3+.06*(i%10)),z=p.z+r*sin(a)*(.24+.15*(i%5));
        const h=(.76+.22*sin(10*t+a)+.23*cos(7*t+i*4))*k;
        put(flame,x,.055+h*.5,z,.2*k,h,.185*k,i%2?0xffdb94:0xffad68,0,a+sin(t*3+i),-.08);
        put(flame,x+.06,.047+h*.31,z+.06,.117*k,h*.62,.125*k,0xfffddc,0,a,.16);
        if(!prefs.motion)put(bright,x+.24*u,.42+u*1.13,z,.058*(1-u),.13*(1-u),.053,0xffc471,u*7,a,.25);
      }
    }
    if(d.alert){
      for(const p of desks){
        if(p.obstacle?.open||p.obstacle?.fixture?.buckled||!near(p))continue;
        const {x,z}=p,high=d.getQuality()==='high';
        // High and Phone use different 4:59 monitor meshes.
        const mx=x-(high?.25:.12),my=high?1.17:1.236,mz=z-(high?.135:.155);
        const active=prefs.motion||sin(t*4.3+x*.38)>.04;
        put(bright,mx,my,mz,high?.36:.412,.285,.021,active?0xf83b42:0x9f1726);
        put(bright,mx,my+.04,mz+.019,.046,.12,.019,cream);
        put(bright,mx,my-.076,mz+.019,.047,.04,.019,cream);
        put(pool,x,.07,z+.77,1.25,1,.65,0xde3540);
      }
    }
    for(const p of d.impacts){
      const u=(d.time-p.at)/1.12;
      ring(p,p.r*(prefs.motion?1:.15+.85*(1-(1-u)**3)),p.ink,.18);
      if(prefs.motion)continue;
      const glass=d.entry?.at===p.at&&d.entry.kind==='performanceReview';
      for(let i=0;i<36;i++){
        const a=i*2.4,r=(.32+i%7*.1)*p.r*(1-(1-u)**2);
        const x=p.x+r*cos(a),z=p.z+r*sin(a);
        const y=(.2+i%5*.29)+(2+i%6*.53)*u-6.8*u*u;
        if(y<0)continue;
        if(glass)put(chip,x,y,z,.06,.085,.28,i%3?0x85c7d2:cream,u*12+a,a,u*5);
        else put(book,x,y,z,.17,.025,.24,i%4?cream:p.ink,a,u*11,a+u*5);
      }
    }
  }
  function departmentArt(paths,t){
    const mail=paths.delivery,b=paths.burst;
    if(mail&&near(mail)){
      const {x,z}=mail,y=1.1+.085*sin(t*4);
      ring(mail,1,gold);ring(mail,mail.left/12,cream,.085);
      put(pool,x,.06,z,1,1,1,gold);
      // Envelope, folded flap and red wax seal, facing the gameplay camera.
      const a=-pi/4;
      put(book,x,y,z,.93,.59,.14,navy,0,a);
      put(bright,x-.05,y,z+.05,.84,.50,.04,gold,0,a);
      for(const side of [-1,1]){
        put(bright,x-.082+side*.135,y+.09,z+.082+side*.135,.485,.042,.047,cream,0,a,side*.55);
      }
      put(bright,x-.105,y-.022,z+.105,.134,.134,.06,red,0,a,pi/4);
      if(!prefs.motion)for(let j=0;j<5;j++){
        const u=(t*.67+j*.2)%1,v=j*2.4+t;
        put(chip,x+cos(v)*.65,.18+u*1.43,z+sin(v)*.65,.048,.092,.048,cream,0,t);
      }
    }
    if(!b||prefs.motion)return;
    const u=1-b.life/.55,ink=[gold,blue,mint][b.i],r=b.i===2?b.r*(1-u):b.r*u;
    ring(b,r,ink,.105);
    for(let i=0;i<12;i++){
      const a=i*tau/12,x=b.x+r*cos(a),z=b.z+r*sin(a),h=Math.sin(u*pi);
      if(b.i===1)put(chip,x,.1+.28*h,z,.085,.41*h,.085,blue,.3,-a);
      else put(bright,x,.16+h*.6,z,.072*h,.034*h,b.i?.18:.45,ink,u*4,pi/2-a);
    }
  }
  const glass=batch(new T.BoxGeometry(1,1,1),8,
    new T.MeshBasicMaterial({transparent:true,opacity:.29,depthWrite:false}));
  const living=room.living&&livingOfficeArt({trim,room,hero,prefs,book,chip,bright,pool,glass,put,ring,near});
  const fallout=room.fallout&&createFalloutArt({trim,shade,room,put,book,chip,bright,ring,near,prefs});
  const specials=room.specials&&createSpecialArt({trim,room,hero,put,book,chip,bright,ring,near,prefs});
  const staff=room.personality&&createStaffArt({trim,room,hero,bills,prefs,near,book,chip,bright,put,ring});
  function draw(now,m,p,label,message,gamepad){
    clock=now;job=m;chosen=p;
    const t=prefs.motion?0:now;
    group.visible=true;
    contacts.count=0;
    for(const mesh of batches)mesh.count=0;
    const echo=room.personality?.echo;
    if(echo){
      // Two small shoe prints stay readable even with the skinned echo off.
      const ink=prefs.noir?0xff2642:0x8effe6;
      for(let foot=-1;foot<=1;foot+=2){
        const x=echo.x+foot*.105,z=echo.z+foot*.066;
        put(pool,x,.051,z,.125,1,.22,ink);
        put(bright,x,.057,z,.115,.012,.15,ink,0,.17*foot);
        put(bright,x,.057,z-.14,.09,.012,.066,ink);
      }
    }
    if(m)missionCard(m);
    const head=room.living?.fight;
    if(!!head!==document.body.classList.contains('department-fight'))document.body.classList.toggle('department-fight',!!head);
    const open=head&&room.living.exposed?.(head.b);
    card.classList.toggle('exposed',!!open);
    if(head){
      write(card.children[0],(room.rush?(head.index+1)+'/4 · ':'')+head.def.name+' · '+Math.ceil(head.left)+'s');
      const surge=pools.some(p=>p.emergency&&p.hot>now);
      const status=open?'Open +25%':head.second?head.phase[0]:surge?'Live water':head.risk?'Double':'';
      write(card.children[1],head.last?'Last call':(status?status+' · ':'')+Math.ceil(head.b.hp)+' HP');
      card.children[2].style.transform='scaleX('+Math.max(0,head.b.hp/head.max)+')';
    }
    const escape=room.finale?.escape;
    if(escape?.route){
      write(card.children[0],'Lobby lift  ·  '+Math.ceil(escape.remaining)+'s');
      write(card.children[1],escape.done?(escape.won?'Safe':'Closed'):escape.metres?Math.ceil(escape.metres)+' m':'Find aisle');
      card.children[2].style.transform='scaleX('+escape.remaining/30+')';
    }
    card.hidden=!m&&!head&&!escape?.route;
    button.hidden=!escape?.route||!p;
    if(!button.hidden)write(button,(gamepad?(room.psPad?'×  ·  ':'A  ·  '):document.body.classList.contains('touch')?'':'E  ·  ')+label);
    // Keep the warning on the boss readout and the charge lane clear.
    const parent=head?card:card.parentNode;
    if(toast.parentNode!==parent)parent.appendChild(toast);
    toast.hidden=!message||!!room.director?.alert;
    if(message)write(toast,message);
    if(m&&near(m))objective(m,t);

    for(const b of bills){
      if(!b.elite||b.dying||!near(b))continue;
      const {id,ink,plates,at}=b.elite;
      if(id==='shield'&&plates){
        trim.shield(b,b.face,ink);
      }else if(id==='armor'){
        trim.armor(b,plates,ink);
        const c=(now-b.elite.born)%3.1<.55?cream:ink;
        for(const sign of [-1,1]){
          const dx=.43*sign*cos(b.face),dz=-.43*sign*sin(b.face);
          put(trim.dome,b.px+dx,.86,b.pz+dz,.21,.17,.22,c,0,b.face);
        }
      }else if(id==='virus'||id==='explosive'){
        const bomb=id==='explosive',x=b.px+.33,z=b.pz+.33,y=.81+.038*sin(t*7);
        if(!bomb&&at-now<.96)ring(b,3*Math.max(.1,1-(at-now)),ink);
        if(!prefs.motion&&!room.particleTier){
          if(bomb)put(chip,x+.086,y+.29,z,.048,.092+.04*sin(t*28),.048,0xffcc56);
          else for(let i=0;i<2;i++){
            const a=t*3+i*pi;
            put(chip,x+.3*cos(a),y+.21*sin(a),z+.25*sin(a),.065,.086,.065,ink,0,a);
          }
        }
        room.workshopArt.put(bomb?'bomb':'spore',x,y,z,.49,-.48,-.785,0,t*7);
      }
    }
    // Reserve the first instances for collision shapes and the boss silhouette.
    living?.draw(room.living,t);
    for(const q of stations)if(near(q))machine(q,t);
    for(const q of pools)if(near(q))water(q,t);
    for(const q of waves)if(near(q))surge(q,t);
    fallout?.draw();specials?.draw(chosen);staff?.draw();
    if(room.paths)departmentArt(room.paths,t);
    if(room.director)emergency(room.director,t);
    aftershock();
    contacts.visible=contacts.count>0;
    if(contacts.visible)contacts.instanceMatrix.needsUpdate=true;
    for(const mesh of batches){
      mesh.visible=mesh.count>0;
      if(mesh.visible)mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=true;
    }
  }
  function write(node,text){if(node.textContent!==text)node.textContent=text;}
  function missionCard(m){
    const d=Math.hypot(m.x-hero.x,m.z-hero.z),need=m.id===3?8:2;
    const task=['Grab crate','Stand still 2s','Exit '+(m.stage+1)+'/2','Hold 8s'][m.id];
    write(card.children[0],jobs[m.id]+' · '+Math.ceil(m.left)+'s');
    write(card.children[1],task+' · '+quote(m.id)+' coins');
    card.children[2].style.transform='scaleX('+Math.min(1,m.progress?m.progress/need:d<m.r?1:0)+')';
  }
  function overlay(c,project,w,h){
    if(!group.visible)return;
    c.save();c.font='bold 14px system-ui';c.textAlign='center';c.textBaseline='middle';
    const dark='#221e34';
    // Show a single timer down by the nearest used pedal. Never cover
    // the avatar, put the threat overlays above the timer.
    let closest,seconds,radius=2.75;
    function timer(p,now){
      if(p.ready<=now||p.id==='copier')return;
      const d=Math.hypot(hero.x-p.x,hero.z-p.z);
      if(d<radius){closest=p;seconds=Math.ceil(p.ready-now);radius=d;}
    }
    for(const p of stations)timer(p,clock);
    if(room.specials)for(const p of room.specials.traps)timer(p,room.specials.time);
    if(closest){
      const [x,y]=project(closest.x,closest.z,.08);
      const [hx,hy]=project(hero.x,hero.z,.42);
      const left=x<hx?-1:1;
      const tx=x+(Math.abs(x-hx)<39&&y<hy+14?left*44:0),ty=y+22;
      c.save();c.font='bold 12px system-ui';c.fillStyle='#191c33ec';
      c.beginPath();c.roundRect(tx-17,ty-9,34,18,8);c.fill();
      c.fillStyle='#ffda97';c.fillText(seconds+'s',tx,ty);c.restore();
    }
    for(const b of bills){
      if(!b.elite||b.dying||!near(b))continue;
      const {id,ink,plates}=b.elite;
      if((id==='armor'||id==='shield')&&!plates)continue;
      const [x,y]=project(b.px,b.pz,id==='infected'?1.14:1.56),r=id==='infected'?6:11;
      c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=dark;c.fill();
      c.strokeStyle='#'+ink.toString(16);c.lineWidth=2;c.stroke();c.fillStyle=c.strokeStyle;
      c.fillText(id==='explosive'?'!':id==='shield'?'◆':id==='armor'?plates:'+',x,y);
    }
    // Keep the danger boundary legible through paper, ice and large crowds.
    for(const q of blasts){
      if(!near(q))continue;
      const inside=Math.hypot(hero.x-q.x,hero.z-q.z)<q.r;
      floorInk.circle(c,project,q.x,q.z,q.r,0,1-(q.end-clock)/1.18,false,inside);
    }
    living?.overlay(room.living,c,project);
    const mail=room.paths?.delivery,goal=job||mail;
    if(goal){
      const ink=job?'#69ffce':'#ffbc4a';
      const [x,y]=project(goal.x,goal.z,job?1.4:1.78);
      const dx=x-w/2,dy=y-h/2;
      const f=Math.min(1,(w*.5-23)/Math.abs(dx),(h*.5-62)/Math.abs(dy));
      if(f>=1)floorInk.tip(c,x,y-8,pi/2,5,ink);
      else floorInk.tip(c,w/2+dx*f,h/2+dy*f,Math.atan2(dy,dx),8,ink);
    }
    c.restore();
  }
  function hide(){specials?.hide();document.body.classList.remove('department-fight');group.visible=false;button.hidden=card.hidden=toast.hidden=true;}
  return {draw,overlay,hide};
}
