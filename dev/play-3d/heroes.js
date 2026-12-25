// The Office keeps save IDs independent of the selected model and detail level.
window.HEROES_3D = [
  // Only playable employees have save slots.
  {id:'officeWorker', slug:null, label:''},
  {id:'photographer', slug:'coach', label:'COACH'},
  {id:'gradStudent', slug:'grad-student', label:'AT 45'},
  {id:'coldWarCowboy', slug:'ben', label:'BEN'}
];
// Retain all earlier models for comparison and rollback.
window.heroSlug3D = function(entry, params) {
  if (entry.id !== 'officeWorker') return entry.slug;
  return params.get('hero') === 'classic' || params.get('artie') === 'classic' ? null : 'artie';
};

const studioModels = {artie:'artie10', coach:'coach-08c', ben:'ben-08c',
  'grad-student':'grad15'};
window.studioHero3D = function(slug, params) {
  const flag = slug === 'grad-student' ? 'grad' : slug;
  return !!studioModels[slug] && !['old','master'].includes(params.get(flag));
};
window.heroModel3D = function(slug, quality, params) {
  const flag = slug === 'grad-student' ? 'grad' : slug;
  const file = studioHero3D(slug,params) ? studioModels[slug] :
    params.get(flag) === 'old' ? slug : slug + '-master';
  return 'models/heroes/' + quality + '/' + file + '.glb';
};

// Raises the right arm (upper arm, then forearm) straight up, whatever pose the clip left it in.
// Bone names are matched loosely: three.js drops the colon from "mixamorig:RightArm".
window.fistPump = function(root) {
  const T = THREE, find = re => { let f; root.traverse(o => { if (!f && re.test(o.name)) f = o; }); return f; };
  const arm = find(/RightArm$/), fore = find(/RightForeArm$/), hand = find(/RightHand$/), left = find(/LeftArm$/);
  if (!arm || !fore || !hand || !left) return () => {};
  const a = new T.Vector3(), b = new T.Vector3(), cur = new T.Vector3(), out = new T.Vector3(), dir = new T.Vector3(),
    q = new T.Quaternion(), wq = new T.Quaternion(), pq = new T.Quaternion(), id = new T.Quaternion();
  function aim(bone, child, target, w) {
    bone.updateWorldMatrix(true, false); child.updateWorldMatrix(true, false);
    bone.getWorldPosition(a); child.getWorldPosition(b);
    cur.subVectors(b, a).normalize();
    q.setFromUnitVectors(cur, target); id.set(0, 0, 0, 1); id.slerp(q, w);
    bone.getWorldQuaternion(wq); wq.premultiply(id);
    bone.parent.getWorldQuaternion(pq);
    bone.quaternion.copy(pq.invert().multiply(wq));
    bone.updateMatrixWorld(true);
  }
  const thigh=find(/RightUpLeg$/),shin=find(/RightLeg$/),foot=find(/RightFoot$/);
  const elbow=find(/LeftForeArm$/),wrist=find(/LeftHand$/),front=new T.Vector3();
  const legL=[find(/LeftUpLeg$/),find(/LeftLeg$/),find(/LeftFoot$/)],legR=[thigh,shin,foot];
  const spine=find(/Spine2$/),head=find(/Head$/);
  // Add the plant over the current walk cycle. Undo it before sampling again.
  const bones=[...legL,...legR,arm,left,fore,elbow,spine,head].filter(Boolean);
  const rest=bones.map(b=>b.quaternion.clone());
  let applied=false;
  const pose=(w,who,face,slam=0,press=null) => {
    if(press){
      const t=press.age;
      if(!legL.every(Boolean)||!legR.every(Boolean))return;
      bones.forEach((b,i)=>rest[i].copy(b.quaternion));applied=true;
      arm.getWorldPosition(a);left.getWorldPosition(b);
      out.subVectors(a,b).setY(0).normalize();
      front.set(press.dx,0,press.dz);
      if(front.lengthSq()<.001)front.set(Math.sin(face),0,Math.cos(face));
      front.normalize();
      const side=press.side??=(out.dot(front)>0?1:-1);
      const [hip,knee,heel]=side===1?legR:legL;
      const ease=u=>{u=Math.max(0,Math.min(1,u));return u*u*(3-2*u);};
      const lift=Math.sin(Math.PI*Math.min(1,t/.16)),plant=ease(t/.07)*(1-ease((t-.22)/.19));
      const bend=ease((t-.125)/.085)*(1-ease((t-.21)/.18));
      spine?.rotateX(.22*bend-.11*lift);spine?.rotateZ(side*(.1*lift-.085*bend));
      head?.rotateX(.23*plant);
      aim(hip,knee,dir.copy(front).multiplyScalar(.54+.25*bend).setY(-.88+1.07*lift).normalize(),plant);
      aim(knee,heel,dir.copy(front).multiplyScalar(.24-.66*lift-.33*bend).setY(-1).normalize(),plant);
      aim(arm,fore,dir.copy(out).multiplyScalar(.76).addScaledVector(front,-side*.63).setY(-.62).normalize(),plant*.79);
      if(elbow)aim(left,elbow,dir.copy(out).multiplyScalar(-.76).addScaledVector(front,side*.63).setY(-.62).normalize(),plant*.79);
      return;
    }
    if (w <= .001 && !slam) return;
    front.set(Math.sin(face),0,Math.cos(face));
    if(slam){
      aim(arm,fore,dir.copy(front).setY(-.29).normalize(),slam);
      aim(fore,hand,dir.copy(front).setY(.22).normalize(),slam);
      return;
    }
    arm.getWorldPosition(a); left.getWorldPosition(b);
    out.subVectors(a, b); out.y = 0; out.normalize(); // the hero's right-hand side
    if(who==='officeWorker'&&thigh&&shin&&foot){
      // Knee leads, heel follows through, then fold back down to the clip.
      aim(thigh,shin,dir.copy(front).addScaledVector(out,.28).setY(.36).normalize(),Math.min(1,w*1.3));
      aim(shin,foot,dir.copy(front).addScaledVector(out,.19).normalize(),w*w);
    }
    if(elbow&&wrist&&who!=='officeWorker'){
      const v=who==='photographer'?.9:who==='gradStudent'?.08:-.33;
      aim(left,elbow,dir.copy(out).negate().setY(v).normalize(),w);
      aim(elbow,wrist,dir.copy(out).negate().setY(v*2).normalize(),w);
      if(who==='gradStudent'){
        aim(arm,fore,out,w);aim(fore,hand,out,w);return;
      }
      if(who==='coldWarCowboy'){
        aim(arm,fore,dir.copy(front).setY(.4).normalize(),w);
        aim(fore,hand,dir.copy(front).setY(.03).normalize(),w);return;
      }
    }
    aim(arm, fore, dir.set(0, 1, 0).multiplyScalar(.93).addScaledVector(out, .3).normalize(), w);
    aim(fore, hand, dir.set(0, 1, 0).multiplyScalar(.97).addScaledVector(out, .1).normalize(), w);
  };
  pose.restore=()=>{if(applied)bones.forEach((b,i)=>b.quaternion.copy(rest[i]));applied=false;};
  return pose;
};

// A light additive pass on the animated skeleton. Restore the sampled
// quaternions before the mixer runs again, even for unkeyed bones.
function shiftActing(root,slug){
  const spine=root.getObjectByName('Spine2'),head=root.getObjectByName('Head');
  if(!spine||!head)return null;
  const back=spine.quaternion.clone(),look=head.quaternion.clone();
  const weight=({coach:1.18,ben:.76,'grad-student':1.09})[slug]||1;
  let applied=false,last=null,bank=0,lean=0,nod=1,flinch=1,side=0;
  let gesture=1,evade=false,turnSide=1;
  function restore(){
    if(applied){spine.quaternion.copy(back);head.quaternion.copy(look);applied=false;}
  }
  function tick(h,dt,skip){
    if(skip||!dt){
      last=null;bank=lean=0;gesture=flinch=nod=1;return;
    }
    const heading=h.face||0;
    const turn=last==null?0:Math.atan2(Math.sin(heading-last),Math.cos(heading-last));
    last=heading;
    bank=bank*Math.exp(-8*dt)+(h.walking?turn*.18:0);
    bank=Math.max(-.21,Math.min(.21,bank));
    lean+=((h.walking?(h.jogging?.066:.037):0)-lean)*(1-Math.exp(-10*dt));
    nod+=dt;flinch+=dt;
    const recoil=flinch<.37?Math.sin(flinch*14)*Math.exp(-6*flinch):0;
    const sip=nod<.31?Math.sin(nod*Math.PI/.31):0;
    const breath=h.walking?0:.016*Math.sin((h.clock||0)*3.1*weight);
    back.copy(spine.quaternion);look.copy(head.quaternion);applied=true;
    // Duck away from the impact, then look back. A finish turns the
    // shoulders into the strike and lifts the chin on the recovery.
    gesture+=dt;
    if(gesture<.48&&flinch>.37){
      const t=gesture/.48,hit=Math.sin(Math.PI*Math.sqrt(t))*(1-t)*1.55;
      const recovery=Math.sin(Math.PI*t);
      spine.rotateY(turnSide*hit*(evade?-.19:.29));
      spine.rotateZ(turnSide*hit*(evade?.32:-.11));
      spine.rotateX(hit*(evade?.29:.11)-.09*recovery);
      head.rotateY(turnSide*recovery*(evade?.34:.18));
      head.rotateX(-.15*recovery);
    }
    spine.rotateZ(weight*bank+.24*side*recoil);
    spine.rotateX(weight*(lean+breath)-.21*recoil);
    head.rotateY(bank*1.36);
    head.rotateZ(-.5*bank);
    head.rotateX(.095*sip-breath+.11*recoil);
  }
  return {tick,restore,react(h,source,dodge){
      if(!dodge&&gesture<.48)return;
      turnSide=Math.sign((source.x-h.x)*Math.cos(h.face)-(source.z-h.z)*Math.sin(h.face))||1;
      gesture=0;evade=dodge;
    },collect(){if(nod>.48)nod=0;},
    hit(h,src){
      const x=(src?.x??h.x)-h.x,z=(src?.z??h.z)-h.z;
      side=Math.sign(x*Math.cos(h.face)-z*Math.sin(h.face));gesture=1;flinch=0;
    }};
}

// One stable rig object for the whole session. use() swaps the model behind it.
window.createHeroRig = function(scene,prefs) {
  let acting=null;
  let inner = null, slug = null;
  const swaps = [], fits = new WeakMap(), soles = new WeakMap();
  // PTO Day (Dec 16, Rami): the hero hops with a fist pumped high. powerups.js writes jump (metres) and
  // pump (0..1) in real seconds; every rig is raised the same way, so no hero needs its own clip.
  const fist = {jump: 0, pump: 0};
  return {
    fist,
    collect(){acting?.collect();},
    flinch(h,src){acting?.hit(h,src);},
    react(h,src,dodge){if(!prefs?.motion)acting?.react(h,src,dodge);},
    get root() { return inner.root; },
    plant(){
      if(!soles.has(inner.root))soles.set(inner.root,shoeContact(inner.root));
      soles.get(inner.root)();
    },
    get clips() { return inner.actions; },
    get duration() { return inner.duration; },
    get pose() { return inner.pose; },
    get classic() { return !slug; },        // the classic rig has the mug IK, show-offs and task clips
    get fullClock() { return !!inner.fullClock; },
    get slug() { return slug; },
    play(name) { return inner.play(name); },
    tick(hero, dt, celebrating, cameraLift=1) {
      fits.get(inner?.root)?.restore?.();acting?.restore();
      const out = inner.tick(hero, dt, celebrating, cameraLift);
      acting?.tick(hero,dt,prefs?.motion||celebrating||hero.showOff||hero.task||hero.slam>0||
        fist.jump>0||fist.pump>0||/^Show|Level/.test(inner.pose));
      if(!celebrating&&!hero.showOff&&!/^Show|Level/.test(inner.pose))this.plant();
      if(hero.stand>.002&&!celebrating){inner.root.position.y+=hero.stand;inner.after?.(hero);}
      if(hero.press&&!prefs?.motion&&!celebrating&&!hero.task&&!hero.showOff&&
        fist.jump<=0&&fist.pump<=0&&!(hero.slam>0)){
        if(!fits.has(inner.root))fits.set(inner.root,fistPump(inner.root));
        fits.get(inner.root)(0,hero.who,hero.face,0,hero.press);
        const t=hero.press.age;
        inner.root.position.y+=hero.pedalLift*.46+.14*Math.min(1,t/.08,(.41-t)/.15)
          -.084*Math.max(0,1-Math.abs(t-.21)/.065);
        inner.after?.(hero);
      }
      if (fist.jump > 0 || fist.pump > 0 || hero.slam>0) {
        if (!fits.has(inner.root)) fits.set(inner.root, fistPump(inner.root));
        inner.root.position.y += fist.jump;
        fits.get(inner.root)(fist.pump,hero.who,hero.face,hero.slam||0);
        inner.after?.(hero); // the mug follows the raised hand
      }
      return out;
    },
    use(next, nextSlug) {
      if (next === inner) return;
      const old = inner;
      fits.get(inner?.root)?.restore?.();acting?.restore();
      inner = next; slug = nextSlug || null;
      acting=slug?shiftActing(next.root,slug):null;
      if (old) {
        next.root.visible = old.root.visible;
        scene.remove(old.root);
      }
      if (!next.root.parent) scene.add(next.root);
      for (const f of swaps) f(old, next);
    },
    onSwap(f) { swaps.push(f); }
  };
};

// Dec 16: every hero gets Artie's coffee mug (the game's one coffee-orange prop) on their MugSocket,
// the right-hand socket Codex left in each Meshy model. Same size in the world as Artie's.
window.attachMug = function(root, source) {
  const T = THREE, socket = root.getObjectByName('MugSocket'), src = source.scene;
  const mug = src.getObjectByName('Mug');
  if (!socket || !mug || socket.getObjectByName('Mug')) return;
  // Artie's mug height in metres, with Artie scaled to the 1.75 m game rule.
  src.updateMatrixWorld(true);
  const body = new T.Box3().setFromObject(src.getObjectByName('Artie') || src);
  const artieScale = OFFICE.body.hero / Math.max(.01, body.max.y - body.min.y);
  const want = new T.Box3().setFromObject(mug).getSize(new T.Vector3()).multiplyScalar(artieScale);
  const cup = new T.Mesh(mug.geometry.clone(), mug.material.clone());
  cup.name = 'Mug';
  cup.geometry.computeBoundingBox();
  cup.geometry.translate(...cup.geometry.boundingBox.getCenter(new T.Vector3()).negate().toArray()); // sit on the socket
  applyArtieLook(cup); // toon steps and the ink outline, like Artie's
  socket.add(cup);
  root.updateMatrixWorld(true);
  const got = new T.Box3().setFromObject(cup).getSize(new T.Vector3());
  cup.scale.multiplyScalar(Math.max(want.x, want.y, want.z) / Math.max(.001, got.x, got.y, got.z));
};

// The Meshy clips weren't made with a mug, so the hand turns every which way. Each frame the cup
// is set upright in the world (rim level, like Artie's), held by its handle, with the handle toward the body.
// Artie's mug: height on its Y axis, handle on its -Z side, about 11 cm from the middle of the cup.
window.carryMug = function(root) {
  const T = THREE, socket = root.getObjectByName('MugSocket'), cup = socket && socket.getObjectByName('Mug');
  if (!cup) return () => {};
  // Locate the handle at the first knuckle. Hand lengths vary by rig.
  const knuckle=socket.parent.children.find(c=>/RightHandMiddle1$/.test(c.name));
  if(knuckle)socket.position.copy(knuckle.position);
  const scale=socket.getWorldScale(new T.Vector3()).x;
  const reach=(cup.userData.bottle ? .042 : .089)/scale;
  const qs = new T.Quaternion(), want = new T.Quaternion(), ps = new T.Vector3(), dir = new T.Vector3(), up = new T.Vector3(0, 1, 0);
  return hero => {
    socket.updateWorldMatrix(true, false);
    socket.getWorldQuaternion(qs); socket.getWorldPosition(ps);
    let ox = ps.x - root.position.x, oz = ps.z - root.position.z;
    const l = Math.hypot(ox, oz);
    if (l < 1e-4) { ox = Math.sin(hero.face); oz = Math.cos(hero.face); } else { ox /= l; oz /= l; }
    want.setFromAxisAngle(up, Math.atan2(ox, oz)); // handle (-Z) points back toward the body
    qs.invert();
    cup.quaternion.copy(qs).multiply(want);
    dir.set(ox, 0, oz).applyQuaternion(qs);
    cup.position.copy(dir).multiplyScalar(reach); // the hand holds the handle, the cup sits outside it
  };
};

// Meshy hero rig, from Codex's V5 playtest (studio/heroes-v5-playtest/dev/play-3d/v5.js).
// Jog and Sprint reuse Running, the show-off is the Celebrate clip, tasks use the lean fallback.
// The graduate assistant's two-tone insulated bottle, in metres.
function attachBottle(root){
  const T=THREE,socket=root.getObjectByName('MugSocket');
  if(!socket)return;
  const bottle=new T.Group();bottle.name='Mug';bottle.userData.bottle=true;
  socket.add(bottle);
  const scale=socket.getWorldScale(new T.Vector3()).x;
  bottle.scale.setScalar(1/scale);
  const piece=(g,c,y)=>{
    const part=new T.Mesh(g,new T.MeshToonMaterial({color:c}));
    part.position.y=y;bottle.add(part);return part;
  };
  piece(new T.LatheGeometry([[0,-.145],[.042,-.145],[.052,-.136],[.052,.065],[.042,.082],[.042,.094],[0,.094]].map(([x,y])=>new T.Vector2(x,y)),12),0x69bab3,0);
  piece(new T.CylinderGeometry(.053,.053,.043,12),0x584670,.108);
  piece(new T.BoxGeometry(.057,.033,.054),0xefd6b1,.143).position.z=.012;
  piece(new T.TorusGeometry(.042,.009,5,12,Math.PI),0xb985c9,.124).rotation.y=Math.PI/2;
  applyArtieLook(bottle);
}
window.createMeshyHero = function(game, mugSource, slug) {
  const T = THREE, root = game.scene;
  applyArtieLook(root);
  // Same 1.75 m game rule as Artie, measured on the whole model in its rest pose.
  root.updateMatrixWorld(true);
  const box = new T.Box3().setFromObject(root);
  const rawH = box.max.y - box.min.y;
  if (rawH > 0.1) root.scale.setScalar(OFFICE.body.hero / rawH); // the rig adds it to the scene on use()
  const grad=slug==='grad-student';
  if(grad)attachBottle(root);
  else if (mugSource) attachMug(root, mugSource);
  const carry = carryMug(root);
  const mixer = new T.AnimationMixer(root);
  const clip = name => T.AnimationClip.findByName(game.animations, name);
  // Upper body only, as an overlay on the current stride.
  const flinch = clip('Hurt').clone();
  flinch.tracks = flinch.tracks.filter(track => !/Hips|Leg|Foot|Toe/.test(track.name));
  T.AnimationUtils.makeClipAdditive(flinch, 0);
  const actions = {
    Idle: mixer.clipAction(clip('Idle')),
    Walking: mixer.clipAction(clip('Walking')),
    Hurt: mixer.clipAction(flinch),
    // Celebrate and Level-up are the same reaction with face tracks. Use one only.
    'Level-up': mixer.clipAction(clip('Level-up') || clip('Celebrate'))
  };
  actions.Hurt.setLoop(T.LoopOnce, 1);
  actions['Level-up'].setLoop(T.LoopOnce, 1);
  for (const [name, speed] of [['Jog', 1.12], ['Sprint', 1.38]]) {
    const c = clip('Running').clone(); c.name = name;
    actions[name] = mixer.clipAction(c); actions[name].timeScale = speed;
  }
  if(grad){
    // Match the stride cadence to her travel speed.
    actions.Walking.timeScale=1.14;
    actions.Jog.timeScale=1.08;
  }
  const cheer = clip('Celebrate').clone(); cheer.name = 'Show-Cheer';
  actions.Show = mixer.clipAction(cheer);
  actions.Show.setLoop(T.LoopOnce, 1); actions.Show.clampWhenFinished = true;
  const level = actions['Level-up'], show = actions.Show;
  const strides = {Walking: 1, Jog: 1, Sprint: 1};
  let current, taskTime = 0, tilt = 0;
  root.rotation.order = 'YXZ'; // lean in the hero's own frame, then turn
  function play(name) {
    if (name === 'Hurt') {
      if (current === 'Show') play('Idle'); // a hit breaks the show-off
      return actions.Hurt.reset().play();
    }
    if (name === current) return;
    if (strides[name] && strides[current]) {
      // Keep the foot phase through the swap so the planted foot doesn't skate.
      const from = actions[current], to = actions[name];
      const phase = from.time / from.getClip().duration % 1;
      to.reset().play();
      to.time = phase * to.getClip().duration;
      to.crossFadeFrom(from, .2, true);
      current = name;
      return;
    }
    if (name === 'Level-up' || current === 'Level-up') mixer.stopAllAction();
    else if (current) actions[current].fadeOut(.15);
    actions[name].reset().play();
    if (current && current !== 'Level-up' && name !== 'Level-up') actions[name].fadeIn(.15);
    current = name;
  }
  function tick(hero, dt, celebrating) {
    const showing = current === 'Show' && show.time < show.getClip().duration - .15;
    const wantShow = hero.showOff && current === 'Idle';
    if (hero.showOff && (wantShow || hero.walking || celebrating)) hero.showOff = false;
    play(celebrating && level.isRunning() ? 'Level-up' : hero.walking && !celebrating ?
      (hero.drink > 0 ? 'Sprint' : hero.jogging ? 'Jog' : 'Walking') : showing || wantShow ? 'Show' : 'Idle');
    root.position.set(hero.x, 0, hero.z);
    root.rotation.y = hero.face;
    // Errands and wall pounding: lean into the work on a beat until hero task clips exist.
    taskTime = hero.task ? taskTime + dt : 0;
    const lean = hero.slam>0 ? .31*hero.slam : !hero.task || hero.walking ? (current==='Sprint'?.16:current==='Jog'?.065:0) : hero.task === 'pound' ?
      -.09 * Math.sin(taskTime * 1.6 * Math.PI) ** 2 :
      .1 + .05 * Math.sin(taskTime * 1.6 * 2 * Math.PI);
    tilt += (lean - tilt) * Math.min(1, dt * 18);
    root.rotation.x = tilt;
    root.position.x += Math.sin(hero.face) * tilt * .35;
    root.position.z += Math.cos(hero.face) * tilt * .35;
    mixer.update(dt);
    carry(hero);
  }
  return {actions,play, tick, root, fullClock: true, after: hero => carry(hero), get duration() { return level.getClip().duration; },
    get pose() { return current === 'Show' ? 'Show-Cheer' : current; }};
};

// Sample the sole along its length, so planting a toe and planting a heel
// work independently. Only a handful of skinned points need resampling.
function shoeContact(root){
  const T=THREE,points=new Map(),p=new T.Vector3();
  root.updateMatrixWorld(true);
  root.traverse(mesh=>{
    if(!mesh.isSkinnedMesh||mesh.material.side===T.BackSide)return;
    const {position,skinIndex}=mesh.geometry.attributes;
    const feet=mesh.skeleton.bones.map(b=>/(Foot|ToeBase|Toe_End)$/.test(b.name));
    if(!feet.some(Boolean))return;
    for(let i=0;i<position.count;i++){
      if(!feet[skinIndex.getX(i)])continue;
      p.fromBufferAttribute(position,i).applyMatrix4(mesh.matrixWorld);
      const key=Math.round(p.x*8)+','+Math.round(p.z*18);
      if(!points.has(key)||points.get(key).y>p.y)points.set(key,{mesh,i,y:p.y});
    }
  });
  return ()=>{
    if(!points.size)return;
    root.updateMatrixWorld(true);
    let low=Infinity;
    for(const {mesh,i} of points.values()){
      mesh.boneTransform(i,p);p.applyMatrix4(mesh.matrixWorld);low=Math.min(low,p.y);
    }
    if(Number.isFinite(low))root.position.y+=T.MathUtils.clamp(.008-low,-.14,.14);
  };
}
