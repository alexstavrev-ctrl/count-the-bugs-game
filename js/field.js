/* Level 1: the bugs wander calmly around the five-frame until each one is caught.
   - They wander inside the pale play patch (a bug may reach up to half its size past the patch's edge), on the top
     layer, over the bars and buttons.
   - They steer away from the inside of the frame (at most a third of a bug over its edge), from the heading's words and
     from each other (always one bug width or more between two bugs).
   - Calm, steady motion: slow smooth curves, about 3 to 5 percent of the screen width per second, a tilt of at most
     6 degrees, the live bob on top. No sudden turns or stops.
   - A bug can be told to stand still (the bug with the halo), and with Reduce Motion every bug stands still.
   - A wandering bug is always wholly on the screen: its centre stays at least half a bug from every screen edge.
   - A caught bug belongs to its box: nothing here moves or sizes it again (not even a resize).
   - hit(x,y) finds the bug under a touch at the moment of the touch: its drawn size plus 30 percent all round.
   Uses the engine's `calm` (Reduce Motion) and the game's seeded rnd(). */
const FIELD=(()=>{
  let layer=null,items=[],raf=0,tPrev=0,frameEl=null,headEl=null,W0=0;
  const TURN=1.4;                                     /* the fastest a bug turns, radians per second: gentle */
  function patch(){const W=innerWidth,H=innerHeight,s=Math.max(W/1920,H/1080);
    return {l:Math.max(0,W/2-798*s),t:Math.max(0,H/2-378*s),r:Math.min(W,W/2+798*s),b:Math.min(H,H/2+378*s)}}
  /* where a bug's centre may be: the patch (so at most half a bug past its edge), and never closer than half a bug
     (tilted) to a screen edge, so the whole bug stays on the screen */
  function bounds(w){const P=patch(),h=w*.56;                    /* half a bug, plus the 6 degree tilt's corners */
    return {l:Math.max(P.l,h),t:Math.max(P.t,h),r:Math.min(P.r,innerWidth-h),b:Math.min(P.b,innerHeight-h)}}
  function grow(r,m){return {l:r.left-m,t:r.top-m,r:r.right+m,b:r.bottom+m}}
  function textRect(el){try{const g=document.createRange();g.selectNodeContents(el);const r=g.getBoundingClientRect();if(r.width)return r}catch(e){}return el.getBoundingClientRect()}
  /* the places a bug's centre may not be: the frame (grown so a bug overlaps its edge by at most a third of itself)
     and the heading's words (grown by half a bug, so a bug never covers them) */
  function zones(w){const z=[];if(frameEl)z.push(grow(frameEl.getBoundingClientRect(),w/6));if(headEl)z.push(grow(textRect(headEl),w/2+4));return z}
  function inZone(x,y,z){return x>z.l&&x<z.r&&y>z.t&&y<z.b}
  /* nearest way out of a zone */
  function pushOut(it,z){const d=[it.x-z.l,z.r-it.x,it.y-z.t,z.b-it.y],m=Math.min(...d);
    if(m===d[0])it.x=z.l;else if(m===d[1])it.x=z.r;else if(m===d[2])it.y=z.t;else it.y=z.b}
  function okPlace(x,y,w,P,Z,others){
    if(x<P.l+w*.1||x>P.r-w*.1||y<P.t+w*.1||y>P.b-w*.1)return false;
    if(Z.some(z=>x>z.l-w*.2&&x<z.r+w*.2&&y>z.t-w*.2&&y<z.b+w*.2))return false;
    return others.every(o=>Math.hypot(o.x-x,o.y-y)>=2.2*w);
  }
  function size(){const s=frameEl&&frameEl.querySelector('.slot');return s?s.getBoundingClientRect().width:100}
  function place(it){it.el.style.transform=`translate(${(it.x-it.w/2).toFixed(1)}px,${(it.y-it.w/2).toFixed(1)}px) rotate(${it.tilt.toFixed(2)}deg)`}
  function start(els,frame,head,rnd){
    stop();frameEl=frame;headEl=head;W0=innerWidth;
    if(!layer){layer=document.createElement('div');layer.className='wfield';layer.setAttribute('aria-hidden','true');document.body.appendChild(layer)}
    const w=size(),P=bounds(w),Z=zones(w);items=[];
    els.forEach((el,k)=>{
      let x=0,y=0,ok=false;
      for(let tries=0;tries<3000&&!ok;tries++){x=P.l+rnd()*(P.r-P.l);y=P.t+rnd()*(P.b-P.t);ok=okPlace(x,y,w,P,Z,items)}
      const it={el,k,x,y,w,a:rnd()*Math.PI*2,turn:0,tilt:0,v:innerWidth*(.03+rnd()*.02),still:false,flying:false,phase:rnd()*6};
      el.classList.add('wbug');el.style.width=el.style.height=w+'px';el.style.setProperty('--d',(k*.37%1.9)+'s');
      layer.appendChild(el);place(it);items.push(it);
    });
    tPrev=0;if(!calm)raf=requestAnimationFrame(step);
    addEventListener('resize',onResize);
  }
  function onResize(){if(!items.length)return;const w=size(),P=bounds(w),f=innerWidth/(W0||innerWidth);W0=innerWidth;
    items.filter(it=>!it.caught).forEach(it=>{it.x*=f;it.y=Math.min(P.b,Math.max(P.t,it.y));it.w=w;it.v*=f;it.el.style.width=it.el.style.height=w+'px';keepIn(it,P,zones(w));place(it)})}
  function keepIn(it,P,Z){it.x=Math.min(P.r,Math.max(P.l,it.x));it.y=Math.min(P.b,Math.max(P.t,it.y));Z.forEach(z=>{if(inZone(it.x,it.y,z))pushOut(it,z)});
    it.x=Math.min(P.r,Math.max(P.l,it.x));it.y=Math.min(P.b,Math.max(P.t,it.y))}  /* the screen wins */
  function step(t){
    raf=requestAnimationFrame(step);
    if(!tPrev){tPrev=t;return}
    const dt=Math.min(.05,(t-tPrev)/1000);tPrev=t;
    const live=items.filter(i=>!i.flying&&!i.caught);if(!live.length)return;
    const w=live[0].w,P=bounds(w),Z=zones(w),M=w*.9;
    live.forEach(it=>{
      if(it.still){it.tilt*=.9;keepIn(it,P,Z);place(it);return}
      /* a calm wander: the turn rate drifts slowly */
      it.turn+=(Math.random()-.5)*dt*2.2;it.turn*=1-dt*.6;
      /* steer away from what is near: the patch edges, the zones, the other bugs */
      let ax=0,ay=0;
      const edge=(d,nx,ny)=>{if(d<M){const k=1-d/M;ax+=nx*k;ay+=ny*k}};
      edge(it.x-P.l,1,0);edge(P.r-it.x,-1,0);edge(it.y-P.t,0,1);edge(P.b-it.y,0,-1);
      Z.forEach(z=>{const cx=Math.max(z.l,Math.min(it.x,z.r)),cy=Math.max(z.t,Math.min(it.y,z.b)),dx=it.x-cx,dy=it.y-cy,d=Math.hypot(dx,dy);
        if(d<M){const k=1-d/M;if(d>0.01){ax+=dx/d*k*1.5;ay+=dy/d*k*1.5}else{const zc=[(z.l+z.r)/2,(z.t+z.b)/2];ax+=Math.sign(it.x-zc[0])||1;ay+=Math.sign(it.y-zc[1])}}});
      live.forEach(o=>{if(o===it)return;const dx=it.x-o.x,dy=it.y-o.y,d=Math.hypot(dx,dy),R=2.2*w+M;if(d<R&&d>0.01){const k=1-d/R;ax+=dx/d*k*1.5;ay+=dy/d*k*1.5}});
      if(ax||ay){const dxw=Math.cos(it.a)+ax*2,dyw=Math.sin(it.a)+ay*2,want=Math.atan2(dyw,dxw);let d=want-it.a;d=Math.atan2(Math.sin(d),Math.cos(d));it.turn+=Math.max(-1,Math.min(1,d))*dt*4}
      it.turn=Math.max(-TURN,Math.min(TURN,it.turn));
      it.a+=it.turn*dt;
      it.x+=Math.cos(it.a)*it.v*dt;it.y+=Math.sin(it.a)*it.v*dt;
      keepIn(it,P,Z);
      /* never overlap: two bugs closer than one bug width apart are eased apart */
      live.forEach(o=>{if(o===it||o.flying)return;const dx=it.x-o.x,dy=it.y-o.y,d=Math.hypot(dx,dy),R=2*w;if(d<R&&d>0.01){const s=(R-d)/2;it.x+=dx/d*s;it.y+=dy/d*s;if(!o.still){o.x-=dx/d*s;o.y-=dy/d*s;keepIn(o,P,Z)}}});
      keepIn(it,P,Z);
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
  return {start,stop,hit,get,hold,wandering,items:()=>items};
})();
