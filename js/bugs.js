/* The bugs. Each kind has two pictures: "sit" (resting) and "hop" (happy, wings up), drawn by Astra and kept in
   classroom-assets (group count-bugs). Until a kind's pictures are in assets/bugs/, a simple drawing made here stands in.
   BUG_ART lists the kinds whose pictures are published. */
window.BUG_ART=window.BUG_ART||[];
const BUGS=(()=>{
  const KINDS=['ladybug','bee','beetle','butterfly'];
  const COL={ladybug:['#E8473B','#2B2B3A'],bee:['#FFC62E','#3A2E28'],beetle:['#3FB27F','#1F5E48'],butterfly:['#B77BEA','#5B3B8C']};
  /* stand-in drawing: round body, big friendly eyes, smile (no fine detail, no flicker) */
  function svg(kind,pose){
    const [c,d]=COL[kind]||COL.ladybug,up=pose==='hop';
    const wings=kind==='bee'?`<g class="wing" data-side="left" data-root="44 30"><ellipse cx="34" cy="${up?22:30}" rx="15" ry="11" fill="#fff" opacity=".85" stroke="${d}" stroke-width="2"/></g><g class="wing" data-side="right" data-root="56 30"><ellipse cx="66" cy="${up?22:30}" rx="15" ry="11" fill="#fff" opacity=".85" stroke="${d}" stroke-width="2"/></g>`
      :kind==='butterfly'?`<g class="wing" data-side="left" data-root="41 44"><ellipse cx="${up?24:28}" cy="44" rx="${up?22:18}" ry="20" fill="${c}" stroke="${d}" stroke-width="2.5"/><circle cx="${up?22:26}" cy="44" r="6" fill="#FFE27A"/></g><g class="wing" data-side="right" data-root="59 44"><ellipse cx="${up?76:72}" cy="44" rx="${up?22:18}" ry="20" fill="${c}" stroke="${d}" stroke-width="2.5"/><circle cx="${up?78:74}" cy="44" r="6" fill="#FFE27A"/></g>`:'';
    const body=kind==='butterfly'?`<ellipse cx="50" cy="56" rx="9" ry="22" fill="${d}"/>`
      :`<ellipse cx="50" cy="58" rx="32" ry="27" fill="${c}" stroke="${d}" stroke-width="3"/>`;
    const marks=kind==='ladybug'?`<line x1="50" y1="34" x2="50" y2="85" stroke="${d}" stroke-width="3"/><circle cx="34" cy="60" r="6" fill="${d}"/><circle cx="66" cy="60" r="6" fill="${d}"/><circle cx="40" cy="76" r="4.5" fill="${d}"/><circle cx="60" cy="76" r="4.5" fill="${d}"/>`
      :kind==='bee'?`<path d="M24 56 Q50 50 76 56" stroke="${d}" stroke-width="7" fill="none"/><path d="M26 72 Q50 66 74 72" stroke="${d}" stroke-width="7" fill="none"/>`
      :kind==='beetle'?`<line x1="50" y1="36" x2="50" y2="85" stroke="${d}" stroke-width="3"/><ellipse cx="38" cy="58" rx="6" ry="9" fill="#8EE0B5" opacity=".6"/>`:'';
    const head=`<circle cx="50" cy="32" r="18" fill="${kind==='bee'?'#3A2E28':d}"/>
      <path d="M42 17 Q36 4 30 6" stroke="${d}" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="30" cy="6" r="3.5" fill="${d}"/>
      <path d="M58 17 Q64 4 70 6" stroke="${d}" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="70" cy="6" r="3.5" fill="${d}"/>
      <circle cx="43" cy="30" r="6.5" fill="#fff"/><circle cx="57" cy="30" r="6.5" fill="#fff"/>
      <circle cx="44" cy="31" r="3.4" fill="#12305C"/><circle cx="58" cy="31" r="3.4" fill="#12305C"/>
      <circle cx="45.3" cy="29.4" r="1.2" fill="#fff"/><circle cx="59.3" cy="29.4" r="1.2" fill="#fff"/>
      <path d="M${up?42:44} 39 Q50 ${up?47:44} ${up?58:56} 39" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round"/>
      <circle cx="37" cy="37" r="3" fill="#FF9FB0" opacity=".8"/><circle cx="63" cy="37" r="3" fill="#FF9FB0" opacity=".8"/>`;
    return `<svg viewBox="0 0 100 100" aria-hidden="true" data-kind="${kind}">${wings}${body}${marks}${head}</svg>`;
  }
  function art(kind){
    if(BUG_ART.includes(kind))return `<img class="pose sit" src="assets/bugs/${kind}-sit.webp" alt="" draggable="false"><img class="pose hop" src="assets/bugs/${kind}-hop.webp" alt="" draggable="false">`;
    return `<span class="pose sit">${svg(kind,'sit')}</span><span class="pose hop">${svg(kind,'hop')}</span>`;
  }
  /* Only the per-problem party uses these tracks. Frame numbers are on a 24 fps clock; the body is smooth,
     contact is held for one frame, and only the wing position is stepped. */
  const BOUNCES={
    H:{frames:14,lift:[[1,2],[8,18],[13,3],[14,0]],scale:[[1,.87,1.15],[5,1,1],[11,1,1],[13,.92,1.09]],squash:[1.25,.80]},
    L1:{frames:8,lift:[[1,1.5],[5,9],[7,2],[8,0]],scale:[[1,.92,1.09],[3,1,1],[6,1,1],[7,.95,1.05]],squash:[1.16,.86]},
    L2:{frames:8,lift:[[1,1],[5,5],[7,1.5],[8,0]],scale:[[1,.94,1.06],[3,1,1],[6,1,1],[7,.96,1.04]],squash:[1.10,.91]}
  };
  function ease(t,x1,y1,x2,y2){
    if(t<=0||t>=1)return Math.max(0,Math.min(1,t));
    const at=(a,b,p)=>3*(1-p)*(1-p)*p*a+3*(1-p)*p*p*b+p*p*p;
    let lo=0,hi=1;for(let i=0;i<20;i++){const p=(lo+hi)/2;if(at(x1,x2,p)<t)lo=p;else hi=p}
    return at(y1,y2,(lo+hi)/2);
  }
  const out=t=>ease(t,.25,.7,.4,1),into=t=>ease(t,.6,0,.9,.45);
  function scaleAt(keys,f){
    for(let j=1;j<keys.length;j++)if(f<keys[j][0]){const a=keys[j-1],b=keys[j],t=(f-a[0])/(b[0]-a[0]);return[a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]}
    return keys[keys.length-1].slice(1);
  }
  function dancePose(frame,k){
    const rest={lift:0,sx:1,sy:1,tilt:0,active:false,finished:false,wing:null};
    let start=k*4;if(frame<start)return rest;
    const order=k%2?['L1','L2','H']:['H','L1','L2'];let n=0,high=0,contact=[1.10,.91];
    while(start<60){
      const kind=order[n++%3],b=BOUNCES[kind],f=frame-start;
      if(f<b.frames){
        let lift=0,tilt=0,s=contact;
        if(f>=1){
          s=scaleAt(b.scale,f);
          const a=b.lift;
          if(f<a[1][0])lift=a[0][1]+(a[1][1]-a[0][1])*out((f-1)/(a[1][0]-1));
          else if(f<a[2][0])lift=a[1][1]+(a[2][1]-a[1][1])*into((f-a[1][0])/(a[2][0]-a[1][0]));
          else lift=a[2][1]*(1-(f-a[2][0])/(b.frames-a[2][0]));
          if(kind==='H'){const peak=(k%2?-12:12)*(high%2?-1:1);tilt=f<=8?peak*out((f-1)/7):f<13?peak*(1-into((f-8)/5)):0}
        }
        return {lift,sx:s[0],sy:s[1],tilt,active:true,finished:false,wing:Math.floor(frame)%2?'down':'up'};
      }
      start+=b.frames;contact=b.squash;if(kind==='H')high++;
    }
    const f=frame-start;if(f>=3)return Object.assign(rest,{finished:true});
    const s=f<1?contact:scaleAt([[1,.95,1.05],[2,1.02,.98],[3,1,1]],f);
    return {lift:0,sx:s[0],sy:s[1],tilt:0,active:true,finished:false,wing:Math.floor(frame)%2?'down':'up'};
  }
  function dance(bs,uGetter,glows){
    let raf=0,stopped=false;const t0=performance.now(),reduce=matchMedia('(prefers-reduced-motion: reduce)');
    const items=bs.map((b,k)=>{const body=b.querySelector('.bug-body'),pic=body.querySelector('svg'),img=body.querySelector('img');
      const kind=pic?pic.dataset.kind:img&&/butterfly-/.test(img.getAttribute('src'))?'butterfly':'';
      return {b,k,body,glow:glows&&glows[k],wings:[...body.querySelectorAll('.wing')],feet:kind==='butterfly'?78:86.5,
        happy:b.classList.contains('happy'),danced:b.classList.contains('danced'),transform:body.style.transform,origin:body.style.transformOrigin,
        glowTransform:glows&&glows[k]?glows[k].style.transform:'',started:false,ended:false};
    });
    function restore(it,settled){
      it.body.style.transform=it.transform;it.body.style.transformOrigin=it.origin;
      if(it.glow)it.glow.style.transform=it.glowTransform;
      it.wings.forEach(w=>w.removeAttribute('transform'));it.b.classList.remove('dancing');
      if(!it.happy)it.b.classList.remove('happy');
      if(settled)it.b.classList.add('danced');else if(!it.danced)it.b.classList.remove('danced');
    }
    function cancel(){stopped=true;cancelAnimationFrame(raf);items.forEach(it=>restore(it,false))}
    function draw(t){
      if(stopped)return;if(reduce.matches){cancel();return}
      const frame=Math.max(0,(t-t0)*24/1000),u=uGetter();let pending=false;
      items.forEach(it=>{
        const p=dancePose(frame,it.k);if(!p.finished)pending=true;
        if(p.finished){if(!it.ended){restore(it,true);it.ended=true}return}
        if(!p.active)return;
        if(!it.started){it.started=true;it.b.classList.add('dancing','happy')}
        const size=getComputedStyle(it.body),w=parseFloat(size.width),h=parseFloat(size.height);
        it.body.style.transformOrigin=`50% ${h/2+(it.feet/100-.5)*Math.min(w,h)}px`;
        it.body.style.transform=`translateY(${-p.lift*u}px) rotate(${p.tilt}deg) scale(${p.sx},${p.sy})`;
        if(it.glow)it.glow.style.transform=`translateY(${-p.lift*u}px)`;
        it.wings.forEach(w=>{const a=(p.wing==='up'?20:-12)*(w.dataset.side==='left'?1:-1);w.setAttribute('transform',`rotate(${a} ${w.dataset.root})`)});
      });
      if(pending)raf=requestAnimationFrame(draw);
    }
    draw(t0);return cancel;
  }
  return {KINDS,art,dancePose,dance};
})();
