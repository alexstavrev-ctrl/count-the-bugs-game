/* Opening page: the title words over a grass hill. Two bugs stand on the grass and two fly just above it, each with its
   shadow on the ground under it (same viewpoint as the game: from the front, a little above). A tap on a bug makes it
   hop and ring. Slow, soft motion only (no flashing: the student's seizure plan). Calm mode keeps everything still. */
const TFX=(()=>{
  /* [kind, x%, y% of the feet / of the ground under a flying bug, flying?] */
  const SPOTS=[['ladybug',13,80,0],['bee',35,72,1],['butterfly',66,72,1],['beetle',87,80,0]];
  let built=false;
  function build(){
    const o=$('open'),f=document.createElement('div');f.className='ttl';f.setAttribute('aria-hidden','true');
    f.innerHTML=`<div class="ttl-ground"></div><div class="ttl-words">Count the <span>Bugs!</span></div>`+SPOTS.map(([kd,x,y,fly],k)=>`<span class="tbug ${fly?'fly':'stand'}" style="left:${x}%;top:${y}%;--k:${k}"><span class="tb">${BUGS.art(kd)}</span></span>`).join('');
    o.insertBefore(f,o.firstChild);
    f.querySelectorAll('.tbug').forEach((b,k)=>b.addEventListener('pointerdown',()=>{b.classList.remove('boop');void b.offsetWidth;b.classList.add('boop');try{SFX.found(1+k%8)}catch(e){}}));
    built=true;
  }
  return {show(){if(!built)build()},hide(){}};
})();
