/* Level 1: the bugs wander calmly around the five-frame until each one is caught.
   - They wander inside the pale play patch (a bug may reach up to half its size past the patch's edge), on the top
     layer, over the bars and buttons.
   - They stay near the middle of the screen and may fly over the five-frame (they are on the top layer). About 7 times
     in 10 a bug is inside the "core": an oval around the screen's centre reaching a third of the screen's width and
     height out from it (teacher's request, Dec 3). Where a bug starts is drawn from a soft density, not a box: each
     round the oval's centre shifts a little, it tilts a little and its shape breathes, the core has a lumpy edge, the 3 in 10 outside fall off with distance, and of several candidate places the one
     with the most room wins (so bugs spread out without lining up). In about 4 rounds in 10 one bug starts almost dead
     centre. While they wander, a gentle pull that grows with
     distance from the centre keeps them mostly in the core.
   - They steer away from the heading's words and from each other: never closer than 2 bug lengths, centre to
     centre (a whole bug's gap between two bugs), so they never overlap (teacher's choice, Dec 3: 2 bug lengths).
   - Calm, steady motion: slow smooth curves, about 3 to 5 percent of the screen width per second, a tilt of at most
     6 degrees, the live bob on top. No sudden turns or stops.
   - A bug can be told to stand still (the bug with the halo), and with Reduce Motion every bug stands still.
   - A wandering bug is always wholly on the screen: its centre stays at least half a bug from every screen edge.
   - A caught bug belongs to its box: nothing here moves or sizes it again (not even a resize).
   - Over the five-frame a bug that is not counted yet must never look counted (round 3): it never sits in the middle of
     a box (over the frame it rides a dividing line or the frame's edge), it keeps 2 bug lengths from the counted bugs
     in their boxes and stays off the next box to fill. A bug is eased out of those places at its own calm speed: no jump.
   - hit(x,y) finds the bug under a touch at the moment of the touch: its drawn size plus 30 percent all round.
   Uses the engine's `calm` (Reduce Motion) and the game's seeded rnd(). */
const FIELD=(()=>{
  let layer=null,items=[],raf=0,tPrev=0,frameEl=null,headEl=null,W0=0;
  const TURN=1.4;                                     /* the fastest a bug turns, radians per second: gentle */
  const CORE_SHARE=.7;                                /* about 7 in 10 bugs start inside the core oval */
  const CENTER_CHANCE=.4;                             /* about 4 rounds in 10, one bug starts almost dead centre */
  let O={dx:0,dy:0,rot:0,ax:1,ay:1};                  /* this round's oval: centre shift, tilt and shape */
  /* the core oval: centre, half-axes (a third of the screen each way, breathing a little) and tilt */
  function oval(){const W=innerWidth,H=innerHeight;return {cx:W/2+O.dx*W,cy:H/2+O.dy*H,a:W/3*O.ax,b:H/3*O.ay,rot:O.rot}}
  /* how far a point is from the centre in oval units: under 1 is inside the core */
  function rho(x,y,E){const dx=x-E.cx,dy=y-E.cy,c=Math.cos(-E.rot),s=Math.sin(-E.rot);return Math.hypot((dx*c-dy*s)/E.a,(dx*s+dy*c)/E.b)}
  /* one candidate place from the soft density */
  function sample(rnd,E,lump,core,mid){
    /* the centre bug: within about a tenth of the oval from dead centre; inside: anywhere from the centre out (a
       little fuller toward the centre than an even spread; the lumpy edge lets a few spill just past the oval); outside: falls off with distance */
    const r=mid?.11*Math.sqrt(rnd()):core?Math.pow(rnd(),.6):1+1.1*Math.pow(rnd(),1.7);
    let t=rnd()*Math.PI*2;t+=.3*Math.sin(2*t+lump.p);                  /* a little angular clumping */
    const rr=r*(1+lump.k*Math.sin(3*t+lump.q));                          /* a lumpy, not perfectly oval, edge */
    const u=Math.cos(t)*rr*E.a,v=Math.sin(t)*rr*E.b,c=Math.cos(E.rot),s=Math.sin(E.rot);
    return {x:E.cx+u*c-v*s,y:E.cy+u*s+v*c}}
  function patch(){const W=innerWidth,H=innerHeight,s=Math.max(W/1920,H/1080);
    return {l:Math.max(0,W/2-798*s),t:Math.max(0,H/2-378*s),r:Math.min(W,W/2+798*s),b:Math.min(H,H/2+378*s)}}
  /* where a bug's centre may be: the patch (so at most half a bug past its edge), and never closer than half a bug
     (tilted) to a screen edge, so the whole bug stays on the screen */
  function bounds(w){const P=patch(),h=w*.56;                    /* half a bug, plus the 6 degree tilt's corners */
    return {l:Math.max(P.l,h),t:Math.max(P.t,h),r:Math.min(P.r,innerWidth-h),b:Math.min(P.b,innerHeight-h)}}
  function grow(r,m){return {l:r.left-m,t:r.top-m,r:r.right+m,b:r.bottom+m}}
  function textRect(el){try{const g=document.createRange();g.selectNodeContents(el);const r=g.getBoundingClientRect();if(r.width)return r}catch(e){}return el.getBoundingClientRect()}
  /* the places a bug's centre may not be: the heading's words (grown by half a bug, so a bug never covers them).
     The frame is not one of them: bugs fly over it on the top layer. */
  function zones(w){const z=[];if(headEl)z.push(grow(textRect(headEl),w/2+4));return z}
  function inZone(x,y,z){return x>z.l&&x<z.r&&y>z.t&&y<z.b}
  /* nearest way out of a zone that stays inside the allowed area P (so the screen edge never pushes it back in) */
  function pushOut(it,z,P){const ways=[[it.x-z.l,'x',z.l],[z.r-it.x,'x',z.r],[it.y-z.t,'y',z.t],[z.b-it.y,'y',z.b]]
      .filter(([,a,v])=>!P||(a==='x'?v>=P.l&&v<=P.r:v>=P.t&&v<=P.b)).sort((p,q)=>p[0]-q[0]);
    if(ways.length)it[ways[0][1]]=ways[0][2];else{const d=[it.x-z.l,z.r-it.x,it.y-z.t,z.b-it.y],m=Math.min(...d);
      if(m===d[0])it.x=z.l;else if(m===d[1])it.x=z.r;else if(m===d[2])it.y=z.t;else it.y=z.b}}
  function okPlace(x,y,w,P,Z,others,gap){
    if(x<P.l+w*.1||x>P.r-w*.1||y<P.t+w*.1||y>P.b-w*.1)return false;
    if(Z.some(z=>x>z.l-w*.2&&x<z.r+w*.2&&y>z.t-w*.2&&y<z.b+w*.2))return false;
    return others.every(o=>Math.hypot(o.x-x,o.y-y)>=(gap||2)*w);   /* at least 2 bug lengths apart, centre to centre */
  }
  /* the boxes: their centres, the frame's box, how many are taken (they fill left to right from the touch) */
  function boxes(){if(!frameEl)return null;const ss=[...frameEl.querySelectorAll('.slot')];if(!ss.length)return null;
    const c=ss.map(e=>{const r=e.getBoundingClientRect();return {x:(r.left+r.right)/2,y:(r.top+r.bottom)/2}}),f=frameEl.getBoundingClientRect();
    return {c,f,n:items.filter(i=>i.caught).length}}
  /* how far a wandering bug's centre keeps from box j's centre: 2 bug lengths from a counted bug, a whole bug from the
     next box to fill, and far enough from any other box that it never sits in it */
  function keepOff(B,j,w){return j<B.n?2*w:j===B.n?w:.45*w}
  function offBoxes(x,y,w,B){return !B||B.c.every((c,j)=>Math.hypot(c.x-x,c.y-y)>=keepOff(B,j,w))}
  /* a starting place over the frame moves sideways onto the nearest dividing line */
  function onLine(c,B){if(!B||c.x<B.f.left||c.x>B.f.right||c.y<B.f.top||c.y>B.f.bottom)return c;
    let bx=c.x,bd=1e9;for(let j=1;j<B.c.length;j++){const lx=(B.c[j-1].x+B.c[j].x)/2,d=Math.abs(lx-c.x);if(d<bd){bd=d;bx=lx}}return {x:bx,y:c.y}}
  function size(){const s=frameEl&&frameEl.querySelector('.slot');return s?s.getBoundingClientRect().width:100}
  function place(it){it.el.style.transform=`translate(${(it.x-it.w/2).toFixed(1)}px,${(it.y-it.w/2).toFixed(1)}px) rotate(${it.tilt.toFixed(2)}deg)`}
  function start(els,frame,head,rnd){
    stop();frameEl=frame;headEl=head;W0=innerWidth;
    if(!layer){layer=document.createElement('div');layer.className='wfield';layer.setAttribute('aria-hidden','true');document.body.appendChild(layer)}
    const w=size(),P=bounds(w),Z=zones(w);items=[];const B=boxes();
    O={dx:(rnd()-.5)*.08,dy:(rnd()-.5)*.06,rot:(rnd()-.5)*.5,ax:.88+rnd()*.24,ay:.88+rnd()*.24};
    const E=oval(),lump={k:.06+rnd()*.08,p:rnd()*6.3,q:rnd()*6.3};
    /* in about 4 rounds in 10 one bug (any of them) starts almost dead centre, placed first so it gets the spot */
    const midK=rnd()<CENTER_CHANCE?Math.floor(rnd()*els.length):-1;
    const order=els.map((_,j)=>j);if(midK>0)order.unshift(...order.splice(midK,1));
    order.forEach(k=>{const el=els[k];
      let x=0,y=0,ok=false,best=null,bs=-1;
      /* first the draw: inside the core about 7 times in 10; then the best of 4 good candidates of that kind (room to
         the nearest bug counts only up to 3 bug widths, plus a little chance); if the core is full, the other kind */
      const mid=k===midK,want=mid||rnd()<CORE_SHARE;
      [want,!want].forEach(core=>{if(best)return;
        for(let tries=0,good=0;tries<400&&good<(mid?1:4);tries++){const c=onLine(sample(rnd,E,lump,core,mid&&core),B);if(!okPlace(c.x,c.y,w,P,Z,items)||!offBoxes(c.x,c.y,w,B))continue;good++;
          const room=items.reduce((m,o)=>Math.min(m,Math.hypot(o.x-c.x,o.y-c.y)),1e9);const sc=Math.min(room,3*w)+rnd()*.5*w;if(sc>bs){bs=sc;best=c}}});
      if(best){x=best.x;y=best.y;ok=true}
      /* last resort (a small screen with many bugs): anywhere in the patch, random tries and then a fine grid; of the
         places that keep the floor of 2 bug lengths and stay off the heading, the one with the most room wins. Only if
         none keeps the floor (no room at all) does the roomiest place off the heading win. Never the last one tried. */
      if(!ok){const room=(a,b)=>items.reduce((m,o)=>Math.min(m,Math.hypot(o.x-a,o.y-b)),1e9);let br=-1,bf=-1,fx=0,fy=0;
        const tryAt=(a,b)=>{if(!okPlace(a,b,w,P,Z,[],2)||!offBoxes(a,b,w,B))return;const r=room(a,b);if(r>=2*w&&r>br){br=r;x=a;y=b;ok=true}if(r>bf){bf=r;fx=a;fy=b}};
        for(let tries=0;tries<1500;tries++)tryAt(P.l+rnd()*(P.r-P.l),P.t+rnd()*(P.b-P.t));
        if(!ok)for(let gx=0;gx<=40;gx++)for(let gy=0;gy<=30;gy++)tryAt(P.l+(P.r-P.l)*gx/40,P.t+(P.b-P.t)*gy/30);
        if(!ok){x=fx;y=fy}}
      const it={el,k,x,y,w,a:rnd()*Math.PI*2,turn:0,tilt:0,v:innerWidth*(.03+rnd()*.02),still:false,flying:false,phase:rnd()*6};
      el.classList.add('wbug');el.style.width=el.style.height=w+'px';el.style.setProperty('--d',(k*.37%1.9)+'s');
      layer.appendChild(el);place(it);items.push(it);
    });
    items.sort((p,q)=>p.k-q.k);
    tPrev=0;if(!calm)raf=requestAnimationFrame(step);
    addEventListener('resize',onResize);
  }
  function onResize(){if(!items.length)return;const w=size(),P=bounds(w),f=innerWidth/(W0||innerWidth);W0=innerWidth;
    items.filter(it=>!it.caught).forEach(it=>{it.x*=f;it.y=Math.min(P.b,Math.max(P.t,it.y));it.w=w;it.v*=f;it.el.style.width=it.el.style.height=w+'px';keepIn(it,P,zones(w));place(it)})}
  function keepIn(it,P,Z){it.x=Math.min(P.r,Math.max(P.l,it.x));it.y=Math.min(P.b,Math.max(P.t,it.y));Z.forEach(z=>{if(inZone(it.x,it.y,z))pushOut(it,z,P)});
    it.x=Math.min(P.r,Math.max(P.l,it.x));it.y=Math.min(P.b,Math.max(P.t,it.y))}  /* the screen wins */
  function step(t){
    raf=requestAnimationFrame(step);
    if(!tPrev){tPrev=t;return}
    const dt=Math.min(.05,(t-tPrev)/1000);tPrev=t;
    const live=items.filter(i=>!i.flying&&!i.caught);if(!live.length)return;
    const w=live[0].w,P=bounds(w),Z=zones(w),M=w*.9,B=boxes();
    /* eased off the boxes at the bug's own speed (never a jump) */
    const ease=it=>{if(!B)return;let px=0,py=0;B.c.forEach((c,j)=>{const R=keepOff(B,j,w),dx=it.x-c.x,dy=it.y-c.y,d=Math.hypot(dx,dy);
      if(d<R){if(d>0.01){px+=dx/d*(R-d);py+=dy/d*(R-d)}else py+=R}});
      const m=Math.hypot(px,py),cap=it.v*dt*1.5;if(m>0.01){const s=Math.min(m,cap)/m;it.x+=px*s;it.y+=py*s}};
    live.forEach(it=>{
      if(it.still){it.tilt*=.9;ease(it);keepIn(it,P,Z);place(it);return}
      /* a calm wander: the turn rate drifts slowly */
      it.turn+=(Math.random()-.5)*dt*2.2;it.turn*=1-dt*.6;
      /* steer away from what is near: the patch edges, the zones, the other bugs */
      let ax=0,ay=0;
      const edge=(d,nx,ny)=>{if(d<M){const k=1-d/M;ax+=nx*k;ay+=ny*k}};
      edge(it.x-P.l,1,0);edge(P.r-it.x,-1,0);edge(it.y-P.t,0,1);edge(P.b-it.y,0,-1);
      /* the pull home: none deep in the core, growing gently from 6 tenths of the way out */
      {const E=oval(),r=rho(it.x,it.y,E);if(r>.6){const dx=E.cx-it.x,dy=E.cy-it.y,d=Math.hypot(dx,dy)||1,k=Math.min(2,(r-.6)*2.5);ax+=dx/d*k;ay+=dy/d*k}}
      Z.forEach(z=>{const cx=Math.max(z.l,Math.min(it.x,z.r)),cy=Math.max(z.t,Math.min(it.y,z.b)),dx=it.x-cx,dy=it.y-cy,d=Math.hypot(dx,dy);
        if(d<M){const k=1-d/M;if(d>0.01){ax+=dx/d*k*1.5;ay+=dy/d*k*1.5}else{const zc=[(z.l+z.r)/2,(z.t+z.b)/2];ax+=Math.sign(it.x-zc[0])||1;ay+=Math.sign(it.y-zc[1])}}});
      live.forEach(o=>{if(o===it)return;const dx=it.x-o.x,dy=it.y-o.y,d=Math.hypot(dx,dy),R=2*w+M;if(d<R&&d>0.01){const k=1-d/R;ax+=dx/d*k*1.8;ay+=dy/d*k*1.8}});
      if(B)B.c.forEach((c,j)=>{const R=keepOff(B,j,w)+(j<=B.n?M:M*.3),dx=it.x-c.x,dy=it.y-c.y,d=Math.hypot(dx,dy);if(d<R&&d>0.01){const k=1-d/R;ax+=dx/d*k*1.8;ay+=dy/d*k*1.8}});
      if(ax||ay){const dxw=Math.cos(it.a)+ax*2,dyw=Math.sin(it.a)+ay*2,want=Math.atan2(dyw,dxw);let d=want-it.a;d=Math.atan2(Math.sin(d),Math.cos(d));it.turn+=Math.max(-1,Math.min(1,d))*dt*4}
      it.turn=Math.max(-TURN,Math.min(TURN,it.turn));
      it.a+=it.turn*dt;
      it.x+=Math.cos(it.a)*it.v*dt;it.y+=Math.sin(it.a)*it.v*dt;
      keepIn(it,P,Z);
      /* never overlap: two bugs closer than one bug width apart are eased apart */
      live.forEach(o=>{if(o===it||o.flying)return;const dx=it.x-o.x,dy=it.y-o.y,d=Math.hypot(dx,dy),R=2*w;if(d<R&&d>0.01){const s=(R-d)/2;it.x+=dx/d*s;it.y+=dy/d*s;if(!o.still){o.x-=dx/d*s;o.y-=dy/d*s;keepIn(o,P,Z)}}});
      ease(it);keepIn(it,P,Z);
      it.tilt+=((Math.max(-6,Math.min(6,it.turn*6)))-it.tilt)*Math.min(1,dt*2);
      place(it);
    });
  }
  /* the bug under a touch, at the moment of the touch: its drawn size plus 30 percent all round; the nearest wins */
  function hit(x,y){let best=null,bd=1e9;
    items.forEach(it=>{if(it.caught&&!it.flying)return;const r=it.el.getBoundingClientRect(),m=r.width*.3;
      if(x>=r.left-m&&x<=r.right+m&&y>=r.top-m&&y<=r.bottom+m){const d=Math.hypot(x-(r.left+r.right)/2,y-(r.top+r.bottom)/2);if(d<bd){bd=d;best=it}}});
    return best}
  function get(el){return items.find(i=>i.el===el)}
  function hold(el,on){const it=get(el);if(it)it.still=!!on}
  function wandering(){return items.filter(i=>!i.caught&&!i.flying)}
  function stop(){cancelAnimationFrame(raf);raf=0;removeEventListener('resize',onResize);items.forEach(i=>{if(i.el.parentNode===layer)i.el.remove()});items=[]}
  return {start,stop,hit,get,hold,wandering,items:()=>items,oval,rho};
})();
