/* Level 1 bug party: the dance and the wing swing (teacher's requests, Dec 3-4).
   A rubber ball on a hard floor, on a clock of 24 pictures a second (1 f = 41.667 ms). Every landing is 3 pictures on the
   floor (hits, deepest squash, pushes off), then the time in the air: stretched as it leaves, round through a slow top,
   stretched again just before the floor. Width x height stays 1 (the bug changes shape, never size) and the drawing is
   scaled about its feet, so the feet stay on the floor of the box while it is squashed.
   Three bounces: H (high), L1 (low), L2 (lower); a harder fall squashes more. Bugs 1, 3, 5: H L1 L2 H L1; bugs 2, 4:
   L1 L2 H L1 H (never an even beat); each bug starts 4 pictures after the one before. No bounce starts once the glows
   begin to fade (picture 60 = 2.5 s); a bounce under way finishes, then a short settle.
   Wings (bee, butterfly): the wing as drawn at rest, turned as one flat rigid shape about the point where it joins the
   body (under the head), UP for one picture and DOWN for the next, nothing in between. Only the wings move: no colour,
   brightness or opacity changes with the buzz. With Reduce Motion there is no dance and no buzz (the game never starts it). */
const DANCE=(()=>{
  const F=1000/24,FADE=60;
  const KIND={ladybug:{feet:85,smax:1.38},bee:{feet:85,smax:1.38},beetle:{feet:85,smax:1.38},butterfly:{feet:78,smax:1.30}};
  /* n pictures; top in layout units (u); up = the picture at the top; last = the last picture in the air; l0, l1 = lift at
     the first and last picture in the air; s0, s1 = how tall it is stretched there; round = round again by this picture;
     pre = stretches again after this picture; d = how hard the landing that ends this bounce is */
  const BN={H:{n:16,top:18,up:9,last:15,l0:4,l1:4.4,s0:1.25,s1:1.22,round:8,pre:12,d:1},
            L1:{n:10,top:9,up:6,last:9,l0:2.4,l1:2.4,s0:1.16,s1:1.14,round:6,pre:7,d:.62},
            L2:{n:8,top:5,up:5,last:7,l0:1.6,l1:1.8,s0:1.11,s1:1.09,round:5,pre:6,d:.42}};
  const REST_D=.40,PROF=[.55,1,.5],SEQ=[['H','L1','L2','H','L1'],['L1','L2','H','L1','H']];
  /* wings: turning points in the drawing's 100 x 100 grid, degrees up and down */
  const WING={bee:{px:[46,54],py:33,up:52,down:-26},butterfly:{px:[43,57],py:47,up:38,down:-34}};
  function bframe(type,f,dPrev,smax,sign){const b=BN[type];
    if(f<3){const sx=1+(smax-1)*dPrev*PROF[f];return {lift:0,sx,sy:1/sx,tilt:0}}
    let lift,st=1,tilt=0;
    if(f<=b.up){const t=(f-3)/(b.up-3||1);lift=b.l0+(b.top-b.l0)*(1-Math.pow(1-t,2.6));
      if(f<b.round)st=b.s0+(1-b.s0)*((f-3)/(b.round-3));if(type==='H')tilt=12*sign*(1-Math.pow(1-t,2.2))}
    else{const t=(f-b.up)/(b.last-b.up);lift=b.top-(b.top-b.l1)*Math.pow(t,2.2);
      if(f>b.pre)st=1+(b.s1-1)*((f-b.pre)/(b.last-b.pre));if(type==='H')tilt=12*sign*(1-Math.pow(t,2.2))}
    return {lift,sx:1/st,sy:st,tilt}}
  /* bug k (0 = the first counted) at party picture P (0 = the first glow comes on) */
  function pose(k,P,kind){const smax=(KIND[kind]||KIND.bee).smax,seq=SEQ[k%2],f=P-4*k,REST={lift:0,sx:1,sy:1,tilt:0,wing:0,on:false};
    if(f<0)return REST;
    let t=0,d=REST_D,hs=0;const w=P%2?-1:1;
    for(let j=0;j<seq.length;j++){const b=BN[seq[j]];if(t+4*k>=FADE)break;
      if(seq[j]==='H')hs++;
      if(f<t+b.n){const r=bframe(seq[j],f-t,d,smax,(k%2?-1:1)*(hs%2?1:-1));r.wing=w;r.on=true;return r}
      t+=b.n;d=b.d}
    const s=f-t;
    if(s<3){const sx=1+(smax-1)*d*PROF[s];return {lift:0,sx,sy:1/sx,tilt:0,wing:w,on:true}}
    if(s===3)return {lift:0,sx:.96,sy:1.04,tilt:0,wing:w,on:true};
    if(s===4)return {lift:0,sx:1.02,sy:.98,tilt:0,wing:w,on:true};
    return REST}
  let raf=0,run=null;
  function draw(P){const R=run;if(!R)return false;let any=false;
    R.bugs.forEach((b,k)=>{const r=pose(k,P,R.kind),o=R.parts[k];if(r.on||P<4*k+3)any=true;
      const y=-r.lift*R.u;
      b.style.transform=r.on?`translateY(${y.toFixed(2)}px)`:'';
      o.body.style.transform=r.on?`rotate(${r.tilt.toFixed(2)}deg) scale(${r.sx.toFixed(4)},${r.sy.toFixed(4)})`:'';
      if(o.glow)o.glow.style.translate=r.on?`0 ${y.toFixed(2)}px`:'';
      const W=WING[R.kind];
      if(W&&o.wl){const a=r.on?(r.wing>0?W.up:W.down):0;
        if(a){o.wl.setAttribute('transform',`rotate(${a} ${W.px[0]} ${W.py})`);o.wr.setAttribute('transform',`rotate(${-a} ${W.px[1]} ${W.py})`)}
        else{o.wl.removeAttribute('transform');o.wr.removeAttribute('transform')}}
    });return any}
  function tick(now){if(!run)return;const P=Math.floor((now-run.t0)/F);
    if(P!==run.P){run.P=P;if(!draw(P)){stop();return}}
    raf=requestAnimationFrame(tick)}
  /* start: bugs = the bugs in the frame, left to right; glows = their glows; u = the layout unit in px */
  function start(bugs,kind,glows,u){stop();
    const parts=bugs.map((b,k)=>{const body=b.querySelector('.bug-body');body.style.setProperty('--feet',(KIND[kind]||KIND.bee).feet+'%');
      b.classList.add('dance');return {body,glow:glows&&glows[k],wl:b.querySelector('.pose.dnc .wl'),wr:b.querySelector('.pose.dnc .wr')}});
    run={bugs,kind,parts,u,t0:performance.now(),P:-1};raf=requestAnimationFrame(tick)}
  function stop(){cancelAnimationFrame(raf);raf=0;if(!run)return;const R=run;run=null;
    R.bugs.forEach((b,k)=>{b.classList.remove('dance');b.style.transform='';const o=R.parts[k];o.body.style.transform='';if(o.glow)o.glow.style.translate='';
      if(o.wl){o.wl.removeAttribute('transform');o.wr.removeAttribute('transform')}})}
  /* for the tests and the frame-by-frame check: put the running dance at picture P and hold it there */
  function at(P){if(!run)return false;cancelAnimationFrame(raf);raf=0;run.P=P;draw(P);return true}
  return {start,stop,at,pose,bframe,BN,KIND,WING,SEQ,F,FADE,running:()=>!!run};
})();
