/* Opening page: the title words with bugs floating slowly around them. A tap on a bug makes it hop and ring.
   Slow, soft motion only (no flashing: the student's seizure plan). Calm mode (reduced motion) keeps everything still. */
const TFX=(()=>{
  const SPOTS=[[10,16,-8],[88,14,10],[34,14,6],[64,16,-6],[8,64,6],[92,62,-6],[26,68,-10],[74,68,8],[50,66,0]];
  let built=false;
  function build(){
    const o=$('open'),f=document.createElement('div');f.className='ttl';f.setAttribute('aria-hidden','true');
    f.innerHTML=`<div class="ttl-words">Count the <span>Bugs!</span></div>`+SPOTS.map(([x,y,a],k)=>`<span class="tbug" style="left:${x}%;top:${y}%;--a:${a}deg;--k:${k}">${BUGS.art(BUGS.KINDS[k%4])}</span>`).join('');
    o.insertBefore(f,o.firstChild);
    f.querySelectorAll('.tbug').forEach((b,k)=>b.addEventListener('pointerdown',()=>{b.classList.remove('boop');void b.offsetWidth;b.classList.add('boop');try{SFX.found(1+k%8)}catch(e){}}));
    built=true;
  }
  return {show(){if(!built)build()},hide(){}};
})();
