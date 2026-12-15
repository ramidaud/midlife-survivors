// Desk film test (?intro=desk-claude). A pre-rendered Blender film plays over
// the live title, then dissolves into it. Its last frame is the title framing.
const SRC='film/desk-claude-';

export function playFilm(done){
  const wide=innerWidth>innerHeight,name=SRC+(wide?'landscape':'portrait');
  const v=document.createElement('video');
  v.className='opening-film';
  v.muted=true;v.playsInline=true;v.preload='auto';v.poster=name+'.jpg';
  v.setAttribute('playsinline','');v.setAttribute('muted','');
  v.src=name+'.mp4';
  document.body.append(v);
  let over=false;
  function finish(){
    if(over)return;over=true;
    v.classList.add('out');
    setTimeout(()=>{v.pause();v.remove();},400);
    done();
  }
  v.addEventListener('ended',finish);
  v.addEventListener('error',finish);
  // Any tap skips. The film sits above the title, so taps never reach it.
  v.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();finish();});
  v.addEventListener('click',e=>e.stopPropagation());
  v.play().catch(finish);
  return {skip:finish,get playing(){return !over;}};
}
