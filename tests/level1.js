// Level 1 counting core: set-size bands, a whole right problem, repeat touches, reminders, records, sittings and runs,
// the review views (#screen=S1..S11); the second revision: wandering bugs caught into the frame, who takes a touch,
// the plain gray wrong signs, the bug party, the corner buttons and the 0.5 s hold, 'motion' in the record, Reduce Motion.
// Revision 3: independent badges, silent cards, layout, steady help glow, party sounds and bouncing-ball dance (CH18-CH24).
//   node tests/level1.js [PORT]
const {chromium}=require('playwright');
const PORT=process.argv[2]||'8811',URL=`http://localhost:${PORT}/index.html`;
let fails=0;const ok=(c,m)=>{if(!c){fails++;console.log('FAIL',m)}else console.log('ok  ',m)};
const st=p=>p.evaluate(()=>({ph:R&&R.ph,n:R&&R.n,i,screen:document.body.dataset.screen}));
async function waitPh(p,ph,ms=30000){const t=Date.now();while(Date.now()-t<ms){const s=await st(p);if(ph.includes(s.ph)||s.screen!=='game')return s;await p.waitForTimeout(80)}throw new Error('timeout waiting '+ph)}
/* the bugs wander: touch each one where it is at that moment */
async function wanderAt(p,k){return p.evaluate(k=>{const w=FIELD.wandering();const it=k==null?w[0]:w.find(x=>x.k===k);if(!it)return null;const r=it.el.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2,k:it.k}},k)}
async function countAll(p,gap=320){for(let n=0;n<12;n++){const c=await wanderAt(p);if(!c)break;await p.mouse.click(c.x,c.y);await p.waitForTimeout(gap)}}
/* touch a bug in the frame at a point of it that no wandering bug's touch area covers (a wandering bug takes the touch first) */
async function tapFrameBug(p,k){const r=await p.evaluate(k=>{const b=document.querySelectorAll('.frame .bug')[k].getBoundingClientRect(),c={x:b.left+b.width/2,y:b.top+b.height/2};
  if(typeof FIELD==='undefined'||!FIELD.hit(c.x,c.y))return c;
  for(const fy of [.5,.35,.65,.2,.8,.1,.9])for(const fx of [.5,.3,.7,.15,.85]){const x=b.left+b.width*fx,y=b.top+b.height*fy;if(!FIELD.hit(x,y))return {x,y}}
  return c},k);await p.mouse.click(r.x,r.y)}
async function answer(p,right){await waitPh(p,['ask']);await p.waitForTimeout(400);const n=(await st(p)).n;
  if(!right){await (await p.$(`.ans:not([data-v="${n}"])`)).click();await waitPh(p,['ask']);await p.waitForTimeout(200)}
  await (await p.$(`.ans[data-v="${n}"]`)).click();await p.waitForTimeout(150)}
/* one sitting from the level pick page; right(k) says if scored problem k (1..5) is answered right first */
async function sitting(p,right){
  await p.evaluate(()=>startLevel(0));await p.waitForTimeout(300);
  for(let k=0;k<6;k++){await waitPh(p,['count']);await countAll(p);await answer(p,k===0||right(k));await p.evaluate(()=>go(i+1));await p.waitForTimeout(200)}
  return p.evaluate(()=>({band:STORE.band(),met:document.getElementById('done').classList.contains('met'),screen:document.body.dataset.screen}));
}
async function setRound(p,n){await p.evaluate(n=>{plan[1]=n;i=1;renderRound()},n);await p.waitForTimeout(300)}
// Measure the drawn antenna tips in the actual finished-hop pose; do not remove hopping or manufacture a bob.
async function restingGaps(p){return p.evaluate(()=>[...document.querySelectorAll('.frame .slot')].filter(s=>s.querySelector('.bug')).map(s=>{
  const badge=s.querySelector('.badge'),r=badge.getBoundingClientRect(),b=s.querySelector('.bug'),body=b.querySelector('.bug-body'),pose=[...body.querySelectorAll('.pose')].find(x=>+getComputedStyle(x).opacity>.5),tips=[...pose.querySelectorAll('svg circle[cy="6"]')];
  const top=Math.min(...tips.map(c=>{const m=c.getScreenCTM(),p=new DOMPoint(+c.getAttribute('cx'),6).matrixTransform(m);return p.y-(+c.getAttribute('r'))*Math.hypot(m.b,m.d)}));
  const u=parseFloat($('game').style.getPropertyValue('--play-u'));
  return {gap:top-r.bottom,wanted:innerWidth===1024&&innerHeight===768?22:3.8*u,hopping:b.classList.contains('hopping'),bodyTransform:getComputedStyle(body).transform,
    bugZ:+getComputedStyle(b).zIndex,badgeZ:+getComputedStyle(badge).zIndex,glowZ:s.querySelector('.party-glow')?+getComputedStyle(s.querySelector('.party-glow')).zIndex:1}}))}

/* The same browser checks as above, with page-state instrumentation for the quiet cards and the new party. */
async function revision3(br,errs){
  const cx=await br.newContext({viewport:{width:1024,height:768}}),p=await cx.newPage();p.on('pageerror',e=>errs.push('revision 3: '+e.message));
  await p.goto(URL+'?screen=pick&seed=17');await p.evaluate(()=>{localStorage.clear();startLevel(0)});await setRound(p,3);
  // CH18: the badge is reserved at the touch, before landing, and keeps its lower edge still during the dart and hop.
  const a=await wanderAt(p);await p.mouse.click(a.x,a.y);await p.waitForTimeout(30);
  const first=await p.evaluate(()=>{const b=document.querySelector('.frame .badge'),r=b.getBoundingClientRect();return {text:b.textContent,parent:b.parentNode.className,nested:!!b.closest('.bug'),bottom:r.bottom,x:r.left+r.width/2,flying:FIELD.items().filter(x=>x.flying).length,count:R.count}});
  ok(first.text==='1'&&first.parent.includes('slot')&&!first.nested&&first.flying===1&&first.count===1,'CH18: independent blue 1 exists in its reserved box while the first bug is still flying');
  await p.waitForTimeout(240);const b=await wanderAt(p);await p.mouse.click(b.x,b.y);await p.waitForTimeout(40);
  const quick=await p.evaluate(()=>({numbers:[...document.querySelectorAll('.frame .slot>.badge')].map(x=>x.textContent).join(''),places:[...document.querySelectorAll('.frame .slot')].map(s=>s.querySelector('.bug')?.dataset.k||'-'),count:R.count}));
  ok(quick.numbers==='12'&&quick.places[0]===String(a.k)&&quick.places[1]===String(b.k)&&quick.count===2,'CH18: two catches 0.25 s apart reserve distinct boxes and numbers in touch order');
  await p.waitForTimeout(850);
  const landed=await p.evaluate(()=>{const r=document.querySelector('.frame .badge').getBoundingClientRect();return {bottom:r.bottom,x:r.left+r.width/2}});
  ok(Math.abs(first.bottom-landed.bottom)<.5&&Math.abs(first.x-landed.x)<.5,'CH18/CH23a: badge lower edge and horizontal centre stay fixed through pop-in, dart and hop');
  await p.evaluate(()=>{FIELD.wandering().forEach(it=>{it.still=true;it.x=innerWidth-100;it.y=innerHeight-180;it.el.style.transform=`translate(${it.x-it.w/2}px,${it.y-it.w/2}px)`})});
  const quiet=await p.evaluate(()=>({t:R.touches.length,count:R.count}));await p.mouse.click(landed.x,landed.bottom-30);await p.waitForTimeout(60);
  ok(await p.evaluate(x=>R.count===x.count&&R.touches.length===x.t,quiet),'CH18: a bare badge takes no touch and writes no touch record');
  // Debug 1: capture the actual first question and recount transition after blue badgein has finished.
  await p.evaluate(()=>{window.__growth=[];window.__lastGlow=lastGlow;lastGlow=function(){
    const b=badgeFor(R.last),rect=()=>{const r=b.getBoundingClientRect();return {w:r.width,h:r.height,bottom:r.bottom,x:(r.left+r.right)/2}},blue=rect();__lastGlow();
    const animations=b.getAnimations(),a=animations.find(x=>x.animationName&&x.animationName!=='badgein'&&x.animationName!=='badgepulse'),pulse=animations.find(x=>x.animationName==='badgepulse');
    if(!a){__growth.push({blue,missing:true});return}
    const timing=a.effect.getTiming(),easing=getComputedStyle(b).animationTimingFunction,pulseDelay=pulse?.effect.getTiming().delay;a.pause();if(pulse){pulse.pause();pulse.currentTime=0}
    a.currentTime=0;const start=rect();a.currentTime=timing.duration*.1;const during=rect();a.currentTime=timing.duration;const end=rect();
    __growth.push({blue,start,during,end,name:a.animationName,duration:timing.duration,easing,pulseDelay});
    a.currentTime=0;a.play();if(pulse)pulse.play();
  }});
  // CH23c: a wandering bug placed over that badge receives the tap, not the badge.
  await p.evaluate(pos=>{const it=FIELD.wandering()[0];it.still=true;it.x=pos.x;it.y=pos.bottom-30;it.el.style.transform=`translate(${it.x-it.w/2}px,${it.y-it.w/2}px)`},landed);
  await p.mouse.click(landed.x,landed.bottom-30);await p.waitForTimeout(60);
  ok(await p.evaluate(()=>R.count===3&&!document.querySelector('.frame .badge.last')),'CH23c/CH18: a bug over a badge is caught; the last badge remains blue during its dart');
  await waitPh(p,['ask']);await p.waitForTimeout(600);
  ok(await p.evaluate(()=>document.querySelector('.frame .badge.last')?.textContent==='3'&&document.querySelectorAll('.ans').length===3),'CH18: last badge becomes yellow with the question and three cards');
  await (await p.$(`.ans:not([data-v="3"])`)).click();await waitPh(p,['ask']);
  const growth=await p.evaluate(()=>{lastGlow=__lastGlow;return __growth});
  ok(growth.length===2&&growth.every(x=>!x.missing&&x.duration>=380&&x.duration<=450&&x.easing.replace(/\s/g,'').startsWith('cubic-bezier(0.3,1.7,0.5,1)')&&x.pulseDelay>=x.duration),
    'Debug 1: first question and real wrong-pick recount each start their own ~0.4 s growth with live easing before the pulse');
  ok(growth.length===2&&growth.every(x=>!x.missing&&Math.abs(x.start.w-x.blue.w)<.6&&Math.abs(x.start.h-x.blue.h)<.6&&Math.abs(x.start.w/x.end.w-8.4/12.8)<.01&&Math.abs(x.during.w-x.start.w)>1&&[x.start,x.during,x.end].every(r=>Math.abs(r.bottom-x.blue.bottom)<.6&&Math.abs(r.x-x.blue.x)<.6)),
    'Debug 1: yellow starts at the blue disc size, grows visibly in place, and keeps its lower edge and centre fixed in both routes');
  // CH20: inspect the existing functions without waiting 24 seconds. These are the timers actually scheduled by ask/promptAsk.
  for(const lv of [0,1]){
    await p.evaluate(lv=>{startLevel(lv);i=1;renderRound();clearTimers();hush();window.__voice=[];window.__scheduled=[];window.__reads=[];
      window.__oldSpeak=speak;window.__oldIdle=idle;window.__oldTimeout=window.setTimeout;
      speak=id=>__voice.push(id);idle=(ms,f)=>{__scheduled.push(ms);return __oldIdle(ms,f)};
      ask();window.setTimeout=(f,ms,...args)=>{__reads.push(ms);return __oldTimeout(f,ms,...args)};readChoices();window.setTimeout=__oldTimeout;
      promptAsk();promptAsk();clearTimers()},lv);
    const r=await p.evaluate(()=>({voice:__voice,schedule:__scheduled,reads:__reads,reading:document.querySelectorAll('.ans.reading').length,glow:document.querySelectorAll('.ans.hintglow').length}));
    ok(r.voice.length===4&&r.voice.every(x=>x==='howmany')&&r.reads.length===0&&r.reading===0,'CH20 L'+(lv+1)+': question only at reveal, re-ask and help; no card-number clips or sequential card lighting');
    ok(r.schedule[0]===10000&&r.schedule[1]===14000&&r.glow===1,'CH20 L'+(lv+1)+': re-ask at 10 s and help at 24 s from card appearance');
    await p.evaluate(()=>{speak=__oldSpeak;idle=__oldIdle;window.setTimeout=__oldTimeout});
  }
  // Moving to another level must discard Level 1's inline stamp and Next anchors.
  for(const lv of [1,2]){const r=await p.evaluate(lv=>{startLevel(0);countAllNow();fit();startLevel(lv);
    const left=document.querySelector('#game .corner.tl').getBoundingClientRect(),right=document.querySelector('#game .corner.tr').getBoundingClientRect();
    return {l1:$('game').classList.contains('l1-layout'),stampStyle:$('stamps').style.cssText,stampPosition:getComputedStyle($('stamps')).position,mainPosition:getComputedStyle($('main')).position,
      nextLeft:$('next').style.marginLeft,nextTop:$('next').style.marginTop,left:left.left,right:innerWidth-right.right}},lv);
    ok(!r.l1&&!r.stampStyle&&r.stampPosition==='static'&&r.mainPosition==='static'&&!r.nextLeft&&!r.nextTop&&Math.abs(r.left-1024*.015)<.5&&Math.abs(r.right-1024*.015)<.5,'L1 to L'+(lv+1)+': live stamp/menu/Next geometry restored without inline layout leakage')}
  // CH22/CH23: measured DOM geometry at the two target iPads first, then the wider tablets.
  for(const [W,H] of [[1024,768],[1080,810],[1180,820],[1366,1024],[1133,744]]){
    await p.setViewportSize({width:W,height:H});await p.goto(URL+'?seed='+W+'#screen=S4');await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(600);
    const together=await p.evaluate(()=>{const r=$('stamps').getBoundingClientRect();return {left:r.left,top:r.top}});
    await p.evaluate(()=>{i=1;plan[1]=5;renderRound();countAllNow();say('We did it together!');$('next').hidden=false;fit()});await p.waitForTimeout(800);
    const g=await p.evaluate(()=>{const rect=x=>{const r=x.getBoundingClientRect();return {l:r.left,t:r.top,r:r.right,b:r.bottom,w:r.width,h:r.height,cx:(r.left+r.right)/2,cy:(r.top+r.bottom)/2}},head=document.createRange();head.selectNodeContents($('q'));
      const h=head.getBoundingClientRect(),fr=rect(document.querySelector('.frame')),cards=[...document.querySelectorAll('.ans')].map(rect),badges=[...document.querySelectorAll('.frame .badge')].map(rect),st=rect($('stamps')),tl=rect(document.querySelector('#game .corner.tl')),tr=rect(document.querySelector('#game .corner.tr')),nx=rect($('next')),pill=rect($('cheer')),back=rect($('back'));
      const base=Math.min(innerHeight*.01,innerWidth*.005625),scale=+$('game').dataset.playScale||1,u=parseFloat($('game').style.getPropertyValue('--play-u')),cs=getComputedStyle($('cheer'));
      return {fr,cards,badges,badgeFonts:[...document.querySelectorAll('.frame .badge')].map(x=>parseFloat(getComputedStyle(x).fontSize)),st,tl,tr,nx,pill,back,u,base,scale,head:{top:h.top,bottom:h.bottom},pillBg:cs.backgroundColor,pillAnim:cs.animationName,stampWidth:$('stamps').children[0].getBoundingClientRect().width,
        scroll:document.documentElement.scrollHeight>innerHeight+1||document.documentElement.scrollWidth>innerWidth+1}});
    const overlap=(a,b)=>a.l<b.r-.5&&a.r>b.l+.5&&a.t<b.b-.5&&a.b>b.t+.5;
    ok(!g.scroll&&Math.abs(g.cards[0].w/g.u-27.5)<.4&&g.cards[1].l-g.cards[0].r>=12*g.u-1,W+'x'+H+' CH22: cards 1.25 times live, live space or more between, no page scrolling');
    ok(Math.abs(g.st.l-together.left)<.5&&Math.abs(g.st.t-together.top)<.5&&Math.abs(g.st.cy-g.tl.cy)<1,W+'x'+H+' CH22a: stamps on the pills line, fixed when together pill leaves');
    ok(g.st.l-g.tl.r>=16*g.base/5.76-.8&&g.tr.l-g.st.r>=16*g.base/5.76-.8&&g.stampWidth>=4*g.base-.5,W+'x'+H+' CH22a: stamps at least live size, clear of pills and teacher buttons');
    ok(g.badgeFonts.slice(0,-1).every(f=>Math.abs(f-Math.max(28,Math.min(120,8.4*g.u)))<.1)&&Math.abs(g.badgeFonts.at(-1)-Math.max(36,Math.min(184,12.8*g.u)))<.1,W+'x'+H+' CH18: blue and yellow numerals use exactly doubled sizes and clamps');
    ok(g.badges.every(x=>x.t>g.head.bottom)&&g.badges.every((x,k)=>!k||x.l>=g.badges[k-1].r-.5),W+'x'+H+' CH23a: badges clear the heading and each other');
    ok(H-g.nx.b>=35.5&&!g.cards.some(x=>overlap(x,g.pill)||overlap(x,g.nx))&&!overlap(g.pill,g.nx)&&!overlap(g.back,g.pill)&&!overlap(g.back,g.nx),W+'x'+H+' CH22/CH23f: cards, pill, Next and Back stay separate; Next at least 36 px above bottom');
    ok(g.pillBg==='rgb(255, 255, 255)'&&g.pillAnim==='none',W+'x'+H+' CH23e: text sits on a white pill with no animation of its own');
    ok(W/H<=4/3+.001?Math.abs(g.scale-1)<.001:g.scale<1,W+'x'+H+' CH23f: '+(W/H<=4/3+.001?'4:3 play layout stays full size':'wider play layout scales together')+' ('+g.scale+')');
    const gap=await restingGaps(p),minGap=W===1024&&H===768?22:3.8*g.u;
    ok(gap.every(x=>x.hopping&&x.bodyTransform==='none'&&x.gap>=minGap-.6&&x.gap<=minGap+1.5&&x.bugZ>x.badgeZ&&x.badgeZ>x.glowZ)&&Math.abs(gap.at(-1).gap-minGap)<.6,W+'x'+H+' CH23a/c: finished-hop rest stays '+minGap.toFixed(2)+' px below badge; bugs above badges above glows ('+gap.map(x=>x.gap.toFixed(2)).join('/')+')');
    console.log('     geometry '+W+'x'+H+' '+JSON.stringify(g));
  }
  // CH23a/d: seek the existing pulse, so the full peak is measured rather than guessed from wall-clock timing.
  await p.setViewportSize({width:1024,height:768});await p.goto(URL+'#screen=S6');await p.waitForTimeout(800);
  const pulse=await p.evaluate(()=>{const b=document.querySelector('.frame .badge.last'),a=b.getAnimations().find(x=>x.animationName==='badgepulse');if(!a)return null;
    a.pause();const delay=a.effect.getTiming().delay;const measure=()=>{const r=b.getBoundingClientRect();return {bottom:r.bottom,x:(r.left+r.right)/2,w:r.width,top:r.top}};
    a.currentTime=delay;const low=measure();a.currentTime=delay+800;const high=measure();a.play();return {low,high,origin:getComputedStyle(b).transformOrigin}});
  ok(pulse&&Math.abs(pulse.low.bottom-pulse.high.bottom)<.5&&Math.abs(pulse.low.x-pulse.high.x)<.5&&Math.abs(pulse.high.w/pulse.low.w-1.15)<.01,'CH23a: full yellow pulse grows upward to 115%, keeping lower edge and centre fixed');
  await p.evaluate(()=>{R.tAsk=0;pick(rightCard());clearTimers()});
  ok(await p.evaluate(()=>document.querySelector('.frame .badge.last').getAnimations().some(x=>x.animationName==='badgepulse')),'CH23d: yellow number keeps pulsing after a right pick');
  // CH19: use real taps to unlock audio; successful audio scheduling is recorded by the party, not inferred from its classes.
  await p.goto(URL+'?screen=pick&seed=17');await p.evaluate(()=>{localStorage.clear();startLevel(0);window.__noise=0;window.__oldPartyNoise=SFX.party;SFX.party=()=>__noise++});let previous=null;
  for(const n of [1,5]){
    await setRound(p,n);await countAll(p);
    await p.evaluate(()=>{window.__glowIn=[];window.__glowObserver=new MutationObserver(ms=>ms.forEach(m=>{const g=m.target;if(!g.matches('.party-glow.on')||g.dataset.fadeChecked)return;g.dataset.fadeChecked='1';
      const a=g.getAnimations().find(x=>x.transitionProperty==='opacity'),first=+getComputedStyle(g).opacity;
      if(!a){__glowIn.push({first,missing:true});return}
      const timing=a.effect.getTiming(),easing=getComputedStyle(g).transitionTimingFunction,at=a.currentTime;a.pause();a.currentTime=0;const start=+getComputedStyle(g).opacity;a.currentTime=150;const middle=+getComputedStyle(g).opacity;a.currentTime=300;const end=+getComputedStyle(g).opacity;
      __glowIn.push({first,start,middle,end,duration:timing.duration,easing});a.currentTime=at;a.play();
    }));__glowObserver.observe($('main'),{subtree:true,attributes:true,attributeFilter:['class']})});
    await answer(p,true);
    await p.waitForFunction(()=>document.querySelectorAll('.party-glow.on').length===R.n);await p.waitForTimeout(180);
    const fadeIn=await p.evaluate(()=>{__glowObserver.disconnect();return __glowIn});
    ok(fadeIn.length===n&&fadeIn.every(x=>!x.missing&&Math.abs(x.duration-300)<1&&x.easing==='ease'&&x.first<.1&&x.start<.01&&x.middle>.01&&x.middle<.99&&x.end>.99),'Debug 1 '+n+' bugs: each actual glow fades in through intermediate opacity over 0.3 s');
    const glowing=await p.evaluate(()=>{window.__partyPlan=R.party;return [...document.querySelectorAll('.party-glow.on')].map(g=>{const c=getComputedStyle(g,'::before'),b=g.parentNode.querySelector('.bug');return {ratio:g.getBoundingClientRect().width/b.getBoundingClientRect().width,opacity:+c.opacity,duration:c.animationDuration,layer:+getComputedStyle(g).zIndex,badge:+getComputedStyle(g.parentNode.querySelector('.badge')).zIndex,body:getComputedStyle(b.querySelector('.bug-body')).transform}})});
    ok(glowing.length===n&&glowing.every(x=>Math.abs(x.ratio-2.16)<.03&&x.opacity>=.69&&x.opacity<=1&&parseFloat(x.duration)>=1.4&&x.layer<x.badge),'CH19 '+n+' bugs: radius 1.5 times live, glow never dark, 1.5 s swell, behind badges');
    await p.waitForFunction(()=>__partyPlan.events.some(x=>x.name==='shimmer'));const events=await p.evaluate(()=>({plan:__partyPlan,noise:__noise}));
    const e=events.plan.events,tings=e.filter(x=>x.name==='ting'),tune=e.filter(x=>x.name==='tune'),shimmer=e.filter(x=>x.name==='shimmer'),voices=e.filter(x=>x.name==='voice');
    ok(tings.length===n&&tings.every((x,k)=>!k||(x.frequency>tings[k-1].frequency&&Math.abs(x.at-tings[k-1].at-.15)<.08)),'CH19 '+n+' bugs: exactly one ascending bell ting per glow, 0.15 s apart');
    const notes=tune.concat(tings,shimmer),key=events.plan.base;
    ok((tune.length===8||tune.length===9)&&(shimmer.length===3||shimmer.length===4)&&notes.every(x=>{const s=12*Math.log2(x.frequency/key);return Math.abs(s-Math.round(s))<.001})&&shimmer.every((x,k)=>!k||x.frequency>shimmer[k-1].frequency),'CH19: tune, tings and 3-4 ascending shimmer notes share the selected key');
    ok(e.filter(x=>x.name==='jingle').length===5&&voices.some(x=>x.id==='y'+n)&&voices.filter(x=>/^praise/.test(x.id)).length===1&&events.noise===0,'CH19: jingle and recorded reward lines scheduled; engine noise/clapping party unused');
    const jingle=e.filter(x=>x.name==='jingle');
    ok(voices.every(x=>x.gain===1)&&jingle.every((x,k)=>x.gain===(k===4?.12:.18))&&tune.every(x=>x.gain===.15),'Debug 1: both recorded reward lines, live jingle and live party tune keep their original gains');
    ok(tings.concat(shimmer).every(x=>x.gain===.118),'Debug 1: only the new ting and shimmer notes use the bounded .118 gain');
    ok(!previous||previous.tune!==events.plan.tune&&previous.shimmer!==events.plan.shimmer,'CH19: tune and shimmer do not repeat on consecutive parties');previous=events.plan;
    await p.waitForTimeout(660);
    const faded=await p.evaluate(()=>({glows:[...document.querySelectorAll('.party-glow')].map(x=>({opacity:+getComputedStyle(x).opacity,duration:getComputedStyle(x).transitionDuration})),dancing:document.querySelectorAll('.bug.dancing').length,ph:R.ph}));
    ok(faded.ph==='won'&&faded.dancing===0&&faded.glows.every(x=>x.opacity<.01&&Math.abs(parseFloat(x.duration)-.6)<.01),'CH19/CH24: 0.6 s fade completes and every bug lands/settles before the next problem');
  }
  await p.evaluate(()=>SFX.party=__oldPartyNoise);
  // Render the real new-note helper, not a sum of non-overlapping rewards, at both usual device sample rates.
  const newGain=previous.events.find(x=>x.name==='ting').gain;
  const peaks=await p.evaluate(async gain=>{clearTimers();hush();const oldAc=ac,oldParty=R.party,out=[];
    try{for(const rate of [44100,48000]){let low=Infinity,high=0;
      for(const base of KEYS)for(const step of [7,12,14,16,17,19,24]){const c=new OfflineAudioContext(1,rate,rate);ac=()=>c;R.party={events:[]};rewardBell('ting',base*Math.pow(2,step/12),0,gain);
        const data=(await c.startRendering()).getChannelData(0);let peak=0;for(const sample of data)peak=Math.max(peak,Math.abs(sample));low=Math.min(low,peak);high=Math.max(high,peak)}
      out.push({rate,low,high})}
    }finally{ac=oldAc;R.party=oldParty}return out},newGain);
  ok(peaks.every(x=>x.low>=.14&&x.high<=.15501),'Debug 1: every new-note frequency peaks near half the measured .31-.35 counting bell, never above .155 ('+JSON.stringify(peaks)+'); device listening still required');
  // CH24: exact frame keys and the independent tracks, including the permitted interpolation rounding to 1.01.
  const dance=await p.evaluate(()=>{const sample=f=>BUGS.dancePose(f,0),keys=[0,.999,1,8,13,14,15,19,22,23,27,30,38,60,61,62,63].map(f=>({f,...sample(f)}));
    let low=2,high=0;for(let k=0;k<5;k++)for(let f=0;f<=76;f+=.025){const p=BUGS.dancePose(f,k);low=Math.min(low,p.sx*p.sy);high=Math.max(high,p.sx*p.sy)}
    return {keys,low,high,start:[0,1,2,3,4].map(k=>({before:BUGS.dancePose(4*k-.001,k),at:BUGS.dancePose(4*k,k)})),
      end:[60,64,60,72,60].map((f,k)=>({land:BUGS.dancePose(f,k),one:BUGS.dancePose(f+1,k),two:BUGS.dancePose(f+2,k),done:BUGS.dancePose(f+3,k)})),
      odd:[9,17,28,58].map(f=>BUGS.dancePose(f,1)),wings:[0,.99,1,1.99,2].map(f=>sample(f).wing),
      groups:BUGS.KINDS.map(k=>{const d=document.createElement('div');d.innerHTML=BUGS.art(k);return {kind:k,count:d.querySelectorAll('.wing').length,roots:[...d.querySelectorAll('.pose.hop .wing')].map(w=>w.dataset.root)}})}});
  const close=(a,b)=>Math.abs(a-b)<.0001,pose=(f,lift,sx,sy,tilt=0)=>{const p=dance.keys.find(x=>x.f===f);return p&&close(p.lift,lift)&&close(p.sx,sx)&&close(p.sy,sy)&&close(p.tilt,tilt)};
  ok(pose(0,0,1.10,.91)&&pose(.999,0,1.10,.91)&&pose(1,2,.87,1.15)&&pose(8,18,1,1,12)&&pose(13,3,.92,1.09)&&pose(14,0,1.25,.8),'CH24a-c: H contact lasts exactly one frame, immediate stretch, 18u apex, impact stretch and wide landing');
  ok(pose(15,1.5,.92,1.09)&&pose(19,9,1,1)&&pose(22,0,1.16,.86)&&pose(23,1,.94,1.06)&&pose(27,5,1,1)&&pose(30,0,1.10,.91),'CH24a-c: L1 and L2 use their 8-frame keys, 9u/5u peaks and fall-specific contact squash');
  ok(pose(38,18,1,1,-12)&&dance.odd.map(x=>x.lift).join(',')==='9,5,18,18'&&dance.odd[2].tilt===-12&&dance.odd[3].tilt===12,'CH24a/d: odd neighbours use L1/L2/H, and H tilt flips on the second phrase');
  ok(dance.low>=.995&&dance.high<=1.01,'CH24b: interpolated area stays in the approved rounding range ('+dance.low+' to '+dance.high+')');
  ok(dance.start.every(x=>!x.before.active&&x.at.active&&x.at.lift===0)&&dance.end.every(x=>x.land.active&&x.land.lift===0&&close(x.one.sx,.95)&&close(x.one.sy,1.05)&&close(x.two.sx,1.02)&&close(x.two.sy,.98)&&x.done.finished&&!x.done.active),'CH24d: starts at 4k frames; last landings 60/64/60/72/60, settle ends 63/67/63/75/63; no new bounce at fade');
  ok(dance.wings.join(',')==='up,up,down,down,up'&&dance.groups.every(x=>x.count===(['bee','butterfly'].includes(x.kind)?4:0)),'CH24e: wings switch every single frame; only bees and butterflies have separate wing groups');
  ok(dance.groups.find(x=>x.kind==='bee').roots.join('|')==='44 30|56 30'&&dance.groups.find(x=>x.kind==='butterfly').roots.join('|')==='41 44|59 44','CH24e: W1 wings turn about the approved flat roots');
  // CH21 and CH18: all three help routes have a visible steady ring with Reduce Motion.
  const calmCtx=await br.newContext({viewport:{width:1024,height:768},reducedMotion:'reduce'}),q=await calmCtx.newPage();q.on('pageerror',e=>errs.push('revision 3 calm: '+e.message));
  for(const id of ['S4','S7','S6']){await q.goto(URL+'#screen='+id);await q.waitForTimeout(400);if(id==='S6')await q.evaluate(()=>{promptAsk();promptAsk()});
    const r=await q.evaluate(()=>{const c=rightCard(),s=getComputedStyle(c),b=document.querySelector('.frame .badge.last');return {shadow:s.boxShadow,animation:s.animationName,badge:getComputedStyle(b).transform,animations:b.getAnimations().length}});
    ok(r.animation==='none'&&r.shadow!=='none'&&/31, 163, 91/.test(r.shadow)&&r.animations===0,'CH21 '+id+': steady green help ring and still yellow number under Reduce Motion ('+r.shadow+')')}
  await calmCtx.close();await cx.close();
}
(async()=>{const br=await chromium.launch();const ctx=await br.newContext({viewport:{width:1366,height:1024}});const p=await ctx.newPage();
  const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.goto(URL+'?screen=pick&seed=11');await p.evaluate(()=>localStorage.clear());await p.waitForTimeout(300);

  // CH1: band plans
  const plans=await p.evaluate(()=>{const o={A:[],B:[]};for(let k=0;k<400;k++){o.A.push(bandPlan('A'));o.B.push(bandPlan('B'))}return o});
  const noTwice=a=>a.every((v,k)=>!k||v!==a[k-1]);
  ok(plans.A.every(a=>a[0]===2&&a.length===6&&a.slice(1).every(v=>v>=1&&v<=3)&&[1,2,3].every(v=>a.slice(1).includes(v))&&noTwice(a.slice(1))),'band A: together 2 bugs; 5 problems of 1-3, each size at least once, never twice in a row');
  ok(plans.B.every(a=>a[0]===4&&a.length===6&&a.slice(1).every(v=>v>=1&&v<=5)&&a.slice(1).filter(v=>v>=4).length>=3&&noTwice(a.slice(1))),'band B: together 4 bugs; 5 problems of 1-5, at least 3 with 4 or 5, never twice in a row');

  // one kind per problem, and it changes between problems
  await p.evaluate(()=>startLevel(0));await p.waitForTimeout(300);
  {const ks=[];for(let k=0;k<6;k++){ks.push(await p.evaluate(()=>R.kind));await p.evaluate(()=>go(i+1));await p.waitForTimeout(150)}
   ok(ks.every((v,k)=>!k||v!==ks[k-1]),'the bug kind changes every problem: '+ks.join(','))}

  // CH4 + CH3 + CH5: a repeat touch is a wrong sign, recorded, and the problem earns no star
  await p.evaluate(()=>{startLevel(0);localStorage.removeItem('countbugs.v1');window.__s=[];const sp=speak;speak=function(id,d){__s.push(id);return sp(id,d)};
    window.__o=0;const oo=SFX.oops;SFX.oops=function(){__o++;return oo.apply(this,arguments)}});
  await setRound(p,3);
  {const c=await wanderAt(p);await p.mouse.click(c.x,c.y);await p.waitForTimeout(700);await tapFrameBug(p,0);await p.waitForTimeout(400);await tapFrameBug(p,0);await p.waitForTimeout(100);
   const r=await p.evaluate(()=>({rep:R.repeats,count:R.count,oops:__o,counted:__s.filter(x=>x==='counted').length,wig:document.querySelector('.frame .bug').classList.contains('wig'),gray:document.querySelector('.frame .bug').classList.contains('wgray'),badgeGray:document.querySelector('.frame .badge').classList.contains('wgray'),
     filt:getComputedStyle(document.querySelector('.frame .bug')).filter,inFrame:document.querySelectorAll('.frame .bug').length,badge:document.querySelector('.frame .badge').textContent}));
   ok(r.rep===2&&r.count===1&&r.badge==='1'&&r.inFrame===1,'repeat touch on a bug in the frame while bugs are left: recorded, no new number, it stays in the frame (repeats '+r.rep+')');
   ok(r.oops===2&&!r.wig&&r.gray&&r.badgeGray,'every repeat touch: soft uh-oh, no wiggle, the bug and its badge go gray ('+r.oops+', '+r.filt+')');
   await p.waitForTimeout(1700);ok(!(await p.evaluate(()=>document.querySelector('.frame .bug').classList.contains('wgray'))),'the colour comes back after the gray');
   ok(r.counted===1,'"You counted that one." at most once in 3 s ('+r.counted+')');
   await countAll(p);await answer(p,true);
   const w=await p.evaluate(()=>({star:done.has(1),rec:STORE.sessions()[0].rounds.slice(-1)[0],cheer:$('cheer').textContent}));
   ok(!w.star&&w.rec.problem_right===false&&w.rec.count_right===false&&w.rec.first_pick_right===true,'right pick after a repeat touch: no star, count_right no, problem_right no');
   ok(/That's it/.test(w.cheer),'the help ending text: '+w.cheer);
   ok(JSON.stringify(w.rec.next_touch_after_wrong_touch_is_new)==='[false,true]','next touch after each repeat recorded ('+JSON.stringify(w.rec.next_touch_after_wrong_touch_is_new)+')');
   ok(w.rec.touches.length===5&&w.rec.touches.every(t=>'place' in t&&'repeat' in t&&'s' in t)&&w.rec.band==='A'&&w.rec.set_size===3,'every touch recorded with place, new/repeat, seconds')}

  // a double tap on the same bug within 0.25 s is one touch
  await setRound(p,3);
  {const c=await wanderAt(p);await p.mouse.dblclick(c.x,c.y);await p.waitForTimeout(300);ok(await p.evaluate(()=>R.repeats===0&&R.count===1&&R.touches.length===1),'double tap: the second touch lands on the flying bug, does nothing, is not recorded')}

  // a whole right problem: star + jingle path; a "Touch a bug" reminder does not take it away and is recorded
  await setRound(p,2);
  {await p.waitForTimeout(7600);const cp=await p.evaluate(()=>R.countPrompts);ok(cp===1,'7 s stop: one "Touch a bug" reminder ('+cp+')');
   await countAll(p);await answer(p,true);const w=await p.evaluate(()=>({star:done.has(1),rec:STORE.sessions()[0].rounds.slice(-1)[0]}));
   ok(w.star&&w.rec.problem_right===true&&w.rec.count_prompts===1,'right count + right first pick after a reminder: star, problem right, reminder recorded')}

  // the right card glowed before the pick: not first_pick_right
  await setRound(p,2);
  {await countAll(p);await waitPh(p,['ask']);await p.evaluate(()=>{promptAsk();promptAsk()});await p.waitForTimeout(400);await (await p.$(`.ans[data-v="2"]`)).click();await p.waitForTimeout(150);
   const r=await p.evaluate(()=>STORE.sessions()[0].rounds.slice(-1)[0]);ok(r.first_pick_right===false&&r.problem_right===false,'pick after the right card glowed: not first pick right')}

  // Easier used: not right
  await setRound(p,2);
  {await p.evaluate(()=>setEasy(true));await countAll(p);await answer(p,true);await p.evaluate(()=>setEasy(false));
   const r=await p.evaluate(()=>STORE.sessions()[0].rounds.slice(-1)[0]);ok(r.easier_used===true&&r.problem_right===false,'Easier used: problem not right')}

  // a skipped problem is not right
  await setRound(p,2);
  {await p.evaluate(()=>go(i+1));const r=await p.evaluate(()=>STORE.sessions()[0].rounds.filter(x=>x.k===1).slice(-1)[0]);ok(r.out==='skip'&&r.skipped===true&&r.problem_right===false,'skipped problem: not right')}

  // CH2: sittings, runs, bands
  await p.evaluate(()=>localStorage.clear());
  {let r=await sitting(p,()=>true);ok(r.met&&r.band.run===1&&r.band.band==='A','sitting 1 at the mark: run 1, band A, party');
   // a sitting left early does not count and does not break the run
   await p.evaluate(()=>startLevel(0));await p.waitForTimeout(200);await p.evaluate(()=>{go(1);go(2);showPick()});
   ok(await p.evaluate(()=>STORE.band().run===1&&STORE.band().sittings===1),'a sitting left early does not count and does not break the run');
   r=await sitting(p,k=>k!==2&&k!==4);ok(!r.met&&r.band.run===0,'3 of 5 right: below the mark, run back to 0, no party');
   for(let k=0;k<3;k++)r=await sitting(p,k=>k!==3);
   ok(r.band.band==='B'&&r.band.run===0&&!!r.band.bOpened,'3 sittings in a row at 4 of 5 in band A: band B opens (date kept), run 0');
   await p.evaluate(()=>startLevel(0));await p.waitForTimeout(300);
   const pl=await p.evaluate(()=>plan.slice());ok(pl[0]===4&&pl.slice(1).filter(v=>v>=4).length>=3,'next sitting is band B: '+pl.join(','));
   for(let k=0;k<3;k++)r=await sitting(p,()=>true);
   ok(r.band.band==='B'&&!!r.band.mastered,'3 sittings in a row at the mark in band B: mastered up to 5 recorded with the date');
   r=await sitting(p,()=>true);ok(r.band.band==='B','play goes on in band B')}

  // CH8: Scores page and CSV
  await p.evaluate(()=>showScores());await p.waitForTimeout(200);
  {const t=await p.evaluate(()=>({note:$('snote').textContent,head:$('sdetail').rows[0].textContent,rows:$('sdetail').rows.length,csv:STORE.csv()}));
   ok(/sets up to 5/.test(t.note)&&/Mastered up to 5: \d/.test(t.note)&&/opened: \d/.test(t.note),'Scores: band, run, opened and mastered dates');
   ok(/Repeat touches/.test(t.head)&&/Touch a bug/.test(t.head)&&/Problem right/.test(t.head)&&t.rows===7,'Scores: problem table of the newest sitting');
   ok(/repeat_touches/.test(t.csv)&&/count_prompts/.test(t.csv)&&/problem_right/.test(t.csv)&&/touch log/.test(t.csv)&&/bug place/.test(t.csv),'CSV carries the new fields and the touch log')}

  // Levels 2 and 3 do not touch band or run
  {const before=await p.evaluate(()=>JSON.stringify(STORE.band()));await p.evaluate(()=>{startLevel(1);for(let k=1;k<=6;k++)go(k)});await p.waitForTimeout(200);
   ok(before===await p.evaluate(()=>JSON.stringify(STORE.band())),'Level 2 leaves band and run as they are')}

  // ---------- second revision ----------
  // a touch on a wandering bug is tested where the bug is at that moment
  await p.evaluate(()=>{localStorage.clear();startLevel(0)});await setRound(p,3);
  {const a=await wanderAt(p);await p.waitForTimeout(2500);const b=await wanderAt(p,a.k);const moved=Math.hypot(a.x-b.x,a.y-b.y);
   const w=await p.evaluate(()=>FIELD.items()[0].w);
   if(moved>w*1.7){await p.mouse.click(a.x,a.y);await p.waitForTimeout(100);ok(await p.evaluate(()=>R.count===0),'a touch where the bug was 2.5 s ago (it moved '+moved.toFixed(0)+' px) catches nothing')}
   else ok(moved>w*.2,'the bugs wander ('+moved.toFixed(0)+' px in 2.5 s)');
   const c=await wanderAt(p,a.k);await p.mouse.click(c.x,c.y);await p.waitForTimeout(60);
   ok(await p.evaluate(k=>R.count===1&&FIELD.items().find(x=>x.k===k).caught,a.k),'a touch where the bug is now catches it');
   // a touch on a flying bug does nothing and is not recorded
   const f=await p.evaluate(()=>{const b=document.querySelector('.frame .bug');const r=b.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2,anim:b.getAnimations().length}});
   await p.mouse.click(f.x,f.y);await p.waitForTimeout(50);
   ok(f.anim>0&&await p.evaluate(()=>R.repeats===0&&R.touches.length===1),'a touch on a bug in flight does nothing and is not recorded');
   await p.waitForTimeout(600);ok(await p.evaluate(()=>document.querySelector('.frame .slot').querySelector('.bug')!==null),'the caught bug lands in the first box');
   // after the last bug is touched, bug touches do nothing
   await countAll(p,30);await p.waitForTimeout(50);const before=await p.evaluate(()=>({t:R.touches.length,rep:R.repeats}));
   await tapFrameBug(p,0);await p.waitForTimeout(800);await tapFrameBug(p,1);await waitPh(p,['ask']);await p.waitForTimeout(400);await tapFrameBug(p,2);await p.waitForTimeout(100);
   const after=await p.evaluate(()=>({t:R.touches.length,rep:R.repeats,gray:document.querySelectorAll('.frame .bug.wgray').length}));
   ok(after.t===before.t&&after.rep===0&&after.gray===0,'bug touches after the last bug is caught: no sign, not recorded');
   await answer(p,true);await p.waitForTimeout(100);
   const r=await p.evaluate(()=>STORE.sessions()[0].rounds.slice(-1)[0]);ok(r.problem_right===true&&r.count_right===true&&r.motion==='moving','count right; "motion" recorded: '+r.motion);
   // the party, only after a problem right on the first try
   await p.waitForFunction(()=>document.querySelectorAll('.party-glow.on').length===R.n);await p.waitForTimeout(800);const pg=await p.evaluate(()=>({glow:document.querySelectorAll('.frame .bug.pglow').length,dance:document.querySelectorAll('.frame .bug.dancing').length,said:R.party.events.filter(x=>x.name==='voice'&&/^praise/.test(x.id))}));
   ok(pg.glow===3&&pg.dance===3&&pg.said.length===1,'bug party after a first-try right: praise line, every bug glows and dances ('+JSON.stringify(pg)+')')}
  // no party after a help ending, and no wave
  await setRound(p,2);
  {await countAll(p);await answer(p,false);await waitPh(p,['ask']);await p.waitForTimeout(300);await answer(p,true);await p.waitForTimeout(3000);
   const h=await p.evaluate(()=>({glow:document.querySelectorAll('.frame .bug.pglow').length,happy:document.querySelectorAll('.frame .bug.happy').length,cheer:$('cheer').textContent}));
   ok(h.glow===0&&h.happy===0&&/That's it/.test(h.cheer),'help ending: no party, no wave ('+JSON.stringify(h)+')')}
  // the wrong pick: plain and still
  await setRound(p,3);
  {await countAll(p);await waitPh(p,['ask']);await p.waitForTimeout(400);const n=(await st(p)).n;await (await p.$(`.ans:not([data-v="${n}"])`)).click();await p.waitForTimeout(600);
   const g=await p.evaluate(()=>{const c=document.querySelector('.ans.no');const cs=getComputedStyle(c);return {frame:document.querySelector('.frame').classList.contains('wgray'),anim:cs.animationName,border:cs.borderTopColor,dim:$('cheer').classList.contains('dim'),col:getComputedStyle($('cheer')).color,others:[...document.querySelectorAll('.ans:not(.no)')].map(x=>getComputedStyle(x).filter)}});
   ok(g.frame&&g.anim==='none'&&g.border==='rgb(154, 163, 174)'&&g.dim&&g.col==='rgb(94, 102, 114)'&&g.others.every(f=>f==='none'),'wrong pick: card gray with a gray line, no shake, bugs gray, dark gray text, the other cards keep their colour');
   await waitPh(p,['ask'],20000);await p.waitForTimeout(200);
   const e=await p.evaluate(()=>({frame:document.querySelector('.frame').classList.contains('wgray'),badges:[...document.querySelectorAll('.frame .badge')].map(b=>b.textContent).join(''),soft:document.querySelectorAll('.ans.soft').length,glow:document.querySelectorAll('.ans.hintglow').length,picked:document.querySelector('.ans.no')&&!document.querySelector('.ans.no').classList.contains('soft')}));
   ok(!e.frame&&e.badges==='123'&&e.soft===1&&e.glow===1&&e.picked,'recount: colour back, badges 1 2 3, the other wrong card fades, the right card glows, the picked card stays gray')}
  // a wandering bug over a corner button takes the touch; the hold does not start
  await setRound(p,3);
  {const sk=await p.evaluate(()=>{const r=$('skip').getBoundingClientRect();const it=FIELD.wandering()[0];it.still=true;it.x=r.left+r.width/2;it.y=r.top+r.height/2;it.el.style.transform=`translate(${it.x-it.w/2}px,${it.y-it.w/2}px)`;return {x:it.x,y:it.y,i}});
   await p.mouse.move(sk.x,sk.y);await p.mouse.down();await p.waitForTimeout(50);const hold=await p.evaluate(()=>$('skip').classList.contains('holding'));await p.waitForTimeout(700);await p.mouse.up();
   ok(!hold&&await p.evaluate(k=>i===k&&R.count===1,sk.i),'a wandering bug over Skip takes the touch: caught, and Skip does not start its hold')}
  // the hold: 0.5 s; let go early and nothing happens
  {const r=await p.evaluate(()=>{const b=$('skip').getBoundingClientRect();return {x:b.left+b.width/2,y:b.top+b.height/2,i}});
   await p.evaluate(()=>FIELD.stop());
   await p.mouse.move(r.x,r.y);await p.mouse.down();await p.waitForTimeout(60);const fill=await p.evaluate(()=>$('skip').classList.contains('holding'));await p.waitForTimeout(240);await p.mouse.up();await p.waitForTimeout(400);
   ok(fill&&await p.evaluate(k=>i===k&&!$('skip').classList.contains('holding'),r.i),'Skip let go at 0.3 s: the fill rose and sank back, nothing happened');
   await p.mouse.down();await p.waitForTimeout(600);await p.mouse.up();await p.waitForTimeout(200);
   ok(await p.evaluate(k=>i===k+1,r.i),'Skip held 0.5 s: it acts')}
  // the corner buttons sit 1.5 percent of the width from the edges
  {const c=await p.evaluate(()=>{const W=innerWidth,H=innerHeight,a=document.querySelector('#game .corner.tl').getBoundingClientRect(),b=document.querySelector('#game .corner.tr').getBoundingClientRect(),d=document.querySelector('#game .corner.bl').getBoundingClientRect();
     return [a.left,a.top,W-b.right,b.top,d.left,H-d.bottom].map(v=>Math.round(v))});
   ok(c.every(v=>Math.abs(v-Math.round(1366*.015))<=1),'pills and teacher buttons at the corners, 1.5% of the width from the edges: '+c.join(','))}
  // CSV and Scores carry "motion"
  {const t=await p.evaluate(()=>{showScores();return {csv:STORE.csv(),head:$('sdetail').rows[0].textContent}});ok(/,motion,/.test(t.csv)&&/,moving,/.test(t.csv)&&/Motion/.test(t.head),'"motion" on the Scores page and in the CSV')}
  // the wandering bugs keep apart, off the frame's inside and the heading, inside the play patch
  await p.evaluate(()=>{localStorage.clear();STORE.setBandOverride('B');startLevel(0);STORE.setBandOverride('B')});await p.evaluate(()=>{plan[1]=5;i=1;renderRound()});
  {let worst={near:1e9,frame:0,head:0,out:0};
   for(let t=0;t<40;t++){await p.waitForTimeout(200);const m=await p.evaluate(()=>{const it=FIELD.wandering(),w=it[0].w,f=document.querySelector('.frame').getBoundingClientRect(),g=document.createRange();g.selectNodeContents($('q'));const h=g.getBoundingClientRect();
       const W=innerWidth,H=innerHeight,s=Math.max(W/1920,H/1080),P={l:W/2-798*s,t:H/2-378*s,r:W/2+798*s,b:H/2+378*s};let near=1e9,frame=0,head=0,out=0;
       it.forEach((a,k)=>{it.forEach((b,j)=>{if(j>k)near=Math.min(near,Math.hypot(a.x-b.x,a.y-b.y)/w)});
         const ox=Math.min(a.x+w/2,f.right)-Math.max(a.x-w/2,f.left),oy=Math.min(a.y+w/2,f.bottom)-Math.max(a.y-w/2,f.top);if(ox>0&&oy>0)frame=Math.max(frame,Math.min(ox,oy)/w);
         const hx=Math.min(a.x+w/2,h.right)-Math.max(a.x-w/2,h.left),hy=Math.min(a.y+w/2,h.bottom)-Math.max(a.y-w/2,h.top);if(hx>0&&hy>0)head=Math.max(head,Math.min(hx,hy)/w);
         out=Math.max(out,(P.l-a.x)/w,(a.x-P.r)/w,(P.t-a.y)/w,(a.y-P.b)/w)});return {near,frame,head,out,n:it.length}});
     worst={near:Math.min(worst.near,m.near),frame:Math.max(worst.frame,m.frame),head:Math.max(worst.head,m.head),out:Math.max(worst.out,m.out)}}
   ok(worst.near>=1.95,'5 wandering bugs never closer than one bug width apart (closest centres '+worst.near.toFixed(2)+' bug widths)');
   ok(worst.frame<=0.34,'a wandering bug overlaps the frame by at most a third of itself ('+worst.frame.toFixed(2)+')');
   ok(worst.head===0,'a wandering bug never covers the heading ('+worst.head.toFixed(2)+')');
   ok(worst.out<=0.01,'wandering bugs stay in the play patch, at most half a bug past its edge ('+worst.out.toFixed(2)+')')}
  await p.evaluate(()=>{STORE.setBandOverride(null);go(-1)});

  // review views: every screen opens on its own and saves nothing
  {const before=await p.evaluate(()=>JSON.stringify(localStorage));
   for(const id of ['S1','S2','S3','S4','S5','S6','S7','S8','S9','S10','S11']){await p.goto(URL+'#screen='+id);await p.waitForTimeout(500);
     const s=await p.evaluate(()=>({scr:document.body.dataset.screen,open:!document.getElementById('open').hidden,slow:!document.getElementById('slow').hidden}));
     const want={S1:s.open,S2:s.scr==='pick'&&!s.open,S10:s.scr==='done',S11:s.scr==='scores',S9:s.slow}[id];ok(want===undefined?s.scr==='game':want,id+' opens ('+s.scr+')')}
   await p.goto(URL+'#screen=S9');await p.waitForTimeout(300);
   ok(await p.evaluate(()=>getComputedStyle(document.getElementById('slow')).backgroundColor==='rgba(0, 0, 0, 0)'),'"Slow down" card has no wash over the whole screen');
   await p.goto(URL+'#screen=S3&band=B');await p.waitForTimeout(400);ok((await p.$$('.wfield .bug')).length===4,'band B together round has 4 bugs');
   await p.goto(URL+'#screen=S7');await p.waitForTimeout(500);ok(await p.evaluate(()=>document.querySelectorAll('.ans.hintglow').length===1&&document.querySelectorAll('.ans.no').length===1),'S7 opens with the recount finished and the right card glowing');
   await p.goto(URL+'#screen=S8');await p.waitForTimeout(500);ok(await p.evaluate(()=>document.querySelectorAll('.frame .bug.pglow').length===R.n&&R.n>0),'S8 opens on the party with every glow on');
   await p.goto(URL+'#screen=S9');await p.waitForTimeout(500);ok(await p.evaluate(()=>!$('slow').hidden&&document.querySelector('.frame').classList.contains('wgray')),'S9 opens with the pause card over the gray wrong pick');
   ok(before===await p.evaluate(()=>JSON.stringify(localStorage)),'review views save nothing')}

  // tablet sizes: a wandering bug is always wholly on the screen; a resize after a catch leaves caught bugs in their boxes
  {const onScreen=q=>q.evaluate(()=>{const W=innerWidth,H=innerHeight;let out=0;FIELD.wandering().forEach(it=>{const r=it.el.getBoundingClientRect();
      out=Math.max(out,-r.left,-r.top,r.right-W,r.bottom-H)});return out});
   const inBoxes=q=>q.evaluate(()=>{const sl=[...document.querySelectorAll('.frame .slot')],ws=sl.map(x=>x.getBoundingClientRect().width);let worst=0,n=0;
      sl.forEach(x=>{const b=x.querySelector('.bug');if(!b)return;n++;const r=b.getBoundingClientRect(),o=x.getBoundingClientRect();
        worst=Math.max(worst,o.left-r.left,o.top-r.top,r.right-o.right,r.bottom-o.bottom)});
      const badges=sl.every(x=>{const b=x.querySelector('.bug'),badge=x.querySelector('.badge');if(!b)return !badge||!badge.textContent;const r=badge.getBoundingClientRect(),o=x.getBoundingClientRect();return !!badge.textContent&&Math.abs((r.left+r.right-o.left-o.right)/2)<1});
      return {worst:Math.round(worst),n,badges,even:Math.max(...ws)-Math.min(...ws)<=1,ws:ws.map(Math.round).join('/')}});
   for(const [W,H,W2,H2] of [[1024,768,1180,820],[1180,820,1024,768]]){
    const c3=await br.newContext({viewport:{width:W,height:H}});const q=await c3.newPage();q.on('pageerror',e=>errs.push(W+': '+e.message));
    await q.goto(URL+'?screen=pick&seed=3');await q.evaluate(()=>localStorage.clear());
    let start=0;
    for(let seed=1;seed<=12;seed++){await q.evaluate(sd=>{localStorage.clear();STORE.setBandOverride('B');startLevel(0);STORE.setBandOverride('B');plan[1]=1+sd%5;i=sd%2;renderRound()},seed);await q.waitForTimeout(60);start=Math.max(start,await onScreen(q))}
    ok(start<=0.5,W+'x'+H+': every wandering bug (the halo bug too) is wholly on the screen when placed, 12 problems ('+start.toFixed(1)+' px out)');
    await q.evaluate(()=>{plan[1]=5;i=1;renderRound()});await q.waitForTimeout(300);
    let worst=await onScreen(q);for(let t=0;t<40;t++){await q.waitForTimeout(200);worst=Math.max(worst,await onScreen(q))}
    ok(worst<=0.5,W+'x'+H+': 5 wandering bugs stay wholly on the screen over 8 s ('+worst.toFixed(1)+' px out)');
    for(let k=0;k<2;k++){const c=await wanderAt(q);await q.mouse.click(c.x,c.y);await q.waitForTimeout(700)}
    await q.waitForTimeout(900);const gapsA=await restingGaps(q);
    const a=await inBoxes(q);await q.setViewportSize({width:W2,height:H2});await q.waitForTimeout(400);const b=await inBoxes(q),gapsB=await restingGaps(q);
    await q.setViewportSize({width:W,height:H});await q.waitForTimeout(400);const d=await inBoxes(q),gapsD=await restingGaps(q);
    ok([gapsA,gapsB,gapsD].every(gs=>gs.length===2&&gs.every(x=>x.hopping&&x.bodyTransform==='none'&&x.gap>=x.wanted-.6&&x.gap<=x.wanted+1.5)),W+'x'+H+' Debug 1: after two catches the actual resting-art gap is correct before resize, at '+W2+'x'+H2+', and back');
    ok(a.n===2&&b.n===2&&d.n===2&&a.worst<=1&&b.worst<=1&&d.worst<=1&&a.even&&b.even&&d.even&&a.badges&&b.badges&&d.badges,W+'x'+H+': after a resize ('+W2+'x'+H2+' and back) each caught bug stays inside its box and the 5 boxes stay even ('+[a,b,d].map(x=>x.worst+'px '+x.ws).join(' | ')+')');
    let after=0;for(let t=0;t<10;t++){await q.waitForTimeout(200);after=Math.max(after,await onScreen(q))}
    ok(after<=0.5,W+'x'+H+': after the resize the wandering bugs are still wholly on the screen ('+after.toFixed(1)+' px out)');
    await countAll(q);await answer(q,true);await q.waitForTimeout(200);
    ok(await q.evaluate(()=>STORE.sessions()[0].rounds.slice(-1)[0].first_pick_right===true),W+'x'+H+': after the resize a tap on the right card counts');
    await c3.close()}}

  // Reduce Motion: still bugs, instant dart, glows stay, no dance (the tune plays)
  {const c2=await br.newContext({viewport:{width:1366,height:1024},reducedMotion:'reduce'});const q=await c2.newPage();q.on('pageerror',e=>errs.push('calm: '+e.message));
   await q.goto(URL+'?screen=pick&seed=5');await q.evaluate(()=>{localStorage.clear();startLevel(0);plan[1]=3;i=1;renderRound();window.__tune=0;const pt=partyTune;partyTune=function(){__tune++;return pt()}});await q.waitForTimeout(300);
   const a=await q.evaluate(()=>FIELD.wandering().map(x=>[Math.round(x.x),Math.round(x.y)]).join(';'));await q.waitForTimeout(1500);
   const b=await q.evaluate(()=>FIELD.wandering().map(x=>[Math.round(x.x),Math.round(x.y)]).join(';'));
   ok(a===b,'Reduce Motion: the bugs stand still at scattered places');
   const c=await wanderAt(q);await q.mouse.click(c.x,c.y);await q.waitForTimeout(30);
   ok(await q.evaluate(()=>document.querySelector('.frame .slot .bug')!==null&&document.querySelector('.frame .slot .bug').getAnimations().length===0),'Reduce Motion: the dart is instant');
   await countAll(q);await answer(q,true);await q.waitForFunction(()=>document.querySelectorAll('.party-glow.on').length===R.n);await q.waitForTimeout(500);
   const r=await q.evaluate(()=>({glow:document.querySelectorAll('.frame .bug.pglow').length,dance:document.querySelectorAll('.frame .bug.dancing').length,tune:__tune,tings:R.party.events.filter(x=>x.name==='ting').length,glowMotion:[...document.querySelectorAll('.party-glow')].every(x=>getComputedStyle(x,'::before').animationName==='none'),motion:STORE.sessions()[0].rounds.slice(-1)[0].motion}));
   ok(r.glow===3&&r.dance===0&&r.tune===1&&r.tings===3&&r.glowMotion&&r.motion==='still','Reduce Motion party: glows on and stay, no dance, the tune plays; motion recorded "still" ('+JSON.stringify(r)+')');
   await q.waitForFunction(()=>R.party.events.some(x=>x.name==='shimmer'));
   ok(await q.evaluate(()=>document.querySelectorAll('.bug.dancing,.wing[transform]').length===0&&R.party.events.filter(x=>x.name==='shimmer').length>=3),'CH19 Reduce Motion: shimmer still plays, no dance or wing buzz');
   await c2.close()}

  await revision3(br,errs);
  ok(errs.length===0,'no page errors '+errs.join(' | '));
  await br.close();console.log(fails?fails+' FAILED':'ALL PASSED');process.exit(fails?1:0)})();
