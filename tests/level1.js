// Level 1 counting core: set-size bands, a whole right problem, repeat touches, reminders, records, sittings and runs,
// the review views (#screen=S1..S11); round 3 (the row of numbers, the question spoken once, the rubber-ball dance and
// the wings, bugs never seated in a box before they are counted); the second revision: wandering bugs caught into the frame, who takes a touch,
// the plain gray wrong signs, the bug party, the corner buttons and the 0.5 s hold, 'motion' in the record, Reduce Motion.
//   node tests/level1.js [PORT]
const {chromium}=require('playwright');
const PORT=process.argv[2]||'8811',URL=`http://localhost:${PORT}/index.html`;
let fails=0;const ok=(c,m)=>{if(!c){fails++;console.log('FAIL',m)}else console.log('ok  ',m)};
const st=p=>p.evaluate(()=>({ph:R&&R.ph,n:R&&R.n,i,screen:document.body.dataset.screen}));
async function waitPh(p,ph,ms=30000){const t=Date.now();while(Date.now()-t<ms){const s=await st(p);if(ph.includes(s.ph)||s.screen!=='game')return s;await p.waitForTimeout(80)}throw new Error('timeout waiting '+ph)}
/* the bugs wander: touch each one where it is at that moment */
async function wanderAt(p,k){return p.evaluate(k=>{const w=FIELD.wandering();const it=k==null?w[0]:w.find(x=>x.k===k);if(!it)return null;const r=it.el.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2,k:it.k}},k)}
async function countAll(p,gap=320){for(let n=0;n<12;n++){const c=await wanderAt(p);if(!c)break;await p.mouse.click(c.x,c.y);await p.waitForTimeout(gap)}}
async function tapFrameBug(p,k){const r=await p.evaluate(k=>{const b=document.querySelectorAll('.frame .bug')[k].getBoundingClientRect();return {x:b.left+b.width/2,y:b.top+b.height/2}},k);await p.mouse.click(r.x,r.y)}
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
   const r=await p.evaluate(()=>({rep:R.repeats,count:R.count,oops:__o,counted:__s.filter(x=>x==='counted').length,wig:document.querySelector('.frame .bug').classList.contains('wig'),gray:document.querySelector('.frame .bug').classList.contains('wgray'),
     filt:getComputedStyle(document.querySelector('.frame .bug')).filter,inFrame:document.querySelectorAll('.frame .bug').length,badge:document.querySelector('.frame .bug .badge').textContent}));
   ok(r.rep===2&&r.count===1&&r.badge==='1'&&r.inFrame===1,'repeat touch on a bug in the frame while bugs are left: recorded, no new number, it stays in the frame (repeats '+r.rep+')');
   ok(r.oops===2&&!r.wig&&r.gray,'every repeat touch: soft uh-oh, no wiggle, the bug and its badge go gray ('+r.oops+', '+r.filt+')');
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
   await p.waitForTimeout(5200);const pg=await p.evaluate(()=>({glow:document.querySelectorAll('.frame .bug.pglow').length,dance:document.querySelectorAll('.frame .bug.dance').length,said:__s.filter(x=>/^praise/.test(x))}));
   ok(pg.glow===3&&pg.dance===3&&pg.said.length===1,'bug party after a first-try right: praise line, every bug glows and dances ('+JSON.stringify(pg)+')')
   // round 3: the dance is a rubber ball (js/dance.js), the numbers stand still, the glow is its own layer
   const d=await p.evaluate(()=>{clearTimers();const nbr=()=>[...document.querySelectorAll('.brow .nb')].map(e=>{const r=e.getBoundingClientRect();return Math.round(r.left)+','+Math.round(r.bottom)}).join(';');
     const bug=document.querySelector('.frame .bug'),body=bug.querySelector('.bug-body'),o={run:DANCE.running(),gl:document.querySelectorAll('.glayer .gl.on').length,nb0:nbr(),sq:[],top:0,same:true,wide:0,flat:0,kind:R.kind,
       after:getComputedStyle(bug,'::after').content,org:''};
     for(let P=0;P<=80;P++){DANCE.at(P);const m=new DOMMatrix(getComputedStyle(body).transform),lift=-new DOMMatrix(getComputedStyle(bug).transform).f;
       o.sq.push(lift<.5&&m.a>1.05?1:0);if(m.a>o.wide){o.wide=m.a;o.flat=m.d}o.top=Math.max(o.top,lift/bug.getBoundingClientRect().width*21.2);if(nbr()!==o.nb0)o.same=false}
     DANCE.at(1);o.org=getComputedStyle(body).transformOrigin;o.h=body.getBoundingClientRect().height;
     o.pose=getComputedStyle(bug.querySelector('.pose.sit')).opacity+getComputedStyle(bug.querySelector('.pose.hop')).opacity;return o});
   const runs=d.sq.join('').split('0').filter(x=>x).map(x=>x.length);
   ok(d.run&&d.gl===3,'party: the dance runs and each bug has its glow in the layer under the bugs ('+d.gl+')');
   ok(runs.length>=5&&runs.every(n=>n>=3),'dance: at every landing the bug is on the floor, squashed, for 3 pictures or more ('+runs.join(',')+' pictures at 24 a second)');
   ok(d.wide>=1.3&&d.flat<=.78&&Math.abs(d.wide*d.flat-1)<.02,'dance: the deepest squash is wide and flat and keeps the bug\'s size ('+d.wide.toFixed(2)+' x '+d.flat.toFixed(2)+')');
   ok(d.top>16&&d.top<20,'dance: the high bounce lifts the bug about 18 units ('+d.top.toFixed(1)+')');
   ok(d.same,'dance: the numbers do not move while the bugs dance');
   // the wings swing only for bugs that have wings drawn, about the place they join the body, one picture up, one down
   const wg=await p.evaluate(()=>{const o={};for(const kind of BUGS.KINDS){plan[1]=2;i=1;for(let t=0;t<300;t++){renderRound();if(R.kind===kind)break}clearTimers();
       const els=FIELD.items().map(x=>x.el),sl=[...document.querySelectorAll('.frame .slot')];els.forEach((e,k)=>{FIELD.items()[k].caught=true;e.classList.remove('wbug');e.style.cssText='';sl[k].appendChild(e)});
       DANCE.start(els,kind,null,5);const tr=P=>{DANCE.at(P);const w=els[0].querySelector('.pose.dnc .wl');return w?w.getAttribute('transform')||'':'none'};
       o[kind]=[tr(4),tr(5),tr(6),tr(7)];DANCE.stop();o[kind].push(els[0].classList.contains('dance')?'still dancing':'rest')}FIELD.stop();return o});
   ok(/^rotate\(52 46 33\)$/.test(wg.bee[0])&&/^rotate\(-26 46 33\)$/.test(wg.bee[1])&&wg.bee[2]===wg.bee[0]&&wg.bee[3]===wg.bee[1],'wings (bee): up 52 degrees, then down 26, turning about (46,33) where the wing joins the body, every picture ('+wg.bee.slice(0,2).join(' / ')+')');
   ok(/^rotate\(38 43 47\)$/.test(wg.butterfly[0])&&/^rotate\(-34 43 47\)$/.test(wg.butterfly[1]),'wings (butterfly): up 38 degrees, then down 34, about (43,47) ('+wg.butterfly.slice(0,2).join(' / ')+')');
   ok(wg.ladybug[0]==='none'&&wg.beetle[0]==='none'&&[wg.bee,wg.butterfly,wg.ladybug,wg.beetle].every(a=>a[4]==='rest'),'ladybug and beetle have no wings drawn and get none; when the dance stops every bug is at rest')}
  // round 3: the row of numbers. Each number has its own fixed place above its box, twice the old size; the last one is
  // big and yellow; the bug's hop does not move it; and "How many bugs?" is spoken one time only
  await setRound(p,3);
  {await p.evaluate(()=>{__s.length=0});const c=await wanderAt(p);await p.mouse.click(c.x,c.y);await p.waitForTimeout(120);
   const a=await p.evaluate(()=>{const e=document.querySelector('.brow .nb');const r=e.getBoundingClientRect();return {n:document.querySelectorAll('.brow .nb').length,t:e.textContent,x:r.left+r.width/2,flying:FIELD.items().some(x=>x.flying)}});
   ok(a.n===1&&a.t==='1','the number 1 takes its place above box 1 at the touch, while the bug is still flying there ('+a.flying+')');
   await p.waitForTimeout(450);const hop=await p.evaluate(()=>{const e=document.querySelector('.brow .nb').getBoundingClientRect(),b=document.querySelector('.frame .bug');return {y:e.bottom,hopping:b.classList.contains('hopping'),badge:getComputedStyle(b.querySelector('.badge')).display}});
   await p.waitForTimeout(1200);
   const g=await p.evaluate(()=>{const e=document.querySelector('.brow .nb'),r=e.getBoundingClientRect(),s=document.querySelector('.frame .slot').getBoundingClientRect(),u=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--u'))||document.querySelector('.frame').getBoundingClientRect().width/118,
       art=document.querySelector('.frame .bug .pose.sit svg,.frame .bug .pose.sit img').getBoundingClientRect();
     return {y:r.bottom,cx:r.left+r.width/2,sx:s.left+s.width/2,fs:parseFloat(getComputedStyle(e).fontSize),u:document.querySelector('.frame').getBoundingClientRect().width/118,above:s.top-r.bottom,z:getComputedStyle(e.parentNode).zIndex+'<'+getComputedStyle(document.querySelector('.frame .slot')).zIndex}});
   ok(Math.abs(g.cx-g.sx)<1&&g.above>0,'the number is centred above its box, clear of the frame ('+g.above.toFixed(1)+' px above the frame\'s box)');
   ok(Math.abs(g.fs/g.u-8.4)<.1,'the numbers are twice the old size (8.4 units, was 4.2: '+(g.fs/g.u).toFixed(2)+')');
   ok(Math.abs(hop.y-g.y)<.6&&hop.badge==='none','the bug\'s hop does not move its number; the old badge on the bug is not shown ('+hop.y.toFixed(1)+' / '+g.y.toFixed(1)+')');
   ok(g.z==='1<2','every bug is drawn above every number (layers '+g.z+')');
   await countAll(p);await waitPh(p,['ask']);await p.waitForTimeout(700);
   const l=await p.evaluate(()=>{const ns=[...document.querySelectorAll('.brow .nb')];const e=ns.find(x=>x.classList.contains('last'));const bs=ns.map(x=>Math.round(x.getBoundingClientRect().left+x.getBoundingClientRect().width/2));
     const sl=[...document.querySelectorAll('.frame .slot')].map(x=>Math.round(x.getBoundingClientRect().left+x.getBoundingClientRect().width/2));
     return {t:ns.map(x=>x.textContent).join(''),last:e&&e.textContent,lasts:ns.filter(x=>x.classList.contains('last')).length,bg:e&&getComputedStyle(e).backgroundColor,fs:e&&parseFloat(getComputedStyle(e).fontSize)/(document.querySelector('.frame').getBoundingClientRect().width/118),ok:bs.every((v,k)=>Math.abs(v-sl[+ns[k].dataset.k])<=1)}});
   ok(l.t.split('').sort().join('')==='123'&&l.ok,'three numbers, each above its own box');
   ok(l.lasts===1&&l.last==='3'&&Math.abs(l.fs-12.8)<.1&&l.bg==='rgb(255, 198, 46)','the last number said is the big yellow one (12.8 units, '+l.bg+')');
   // the question is spoken once: nothing at 10 s, the right card's glow at 24 s is silent, and the recount ends silent
   await p.evaluate(()=>{promptAsk();promptAsk()});await p.waitForTimeout(300);
   const q1=await p.evaluate(()=>({n:__s.filter(x=>x==='howmany').length,glow:document.querySelectorAll('.ans.hintglow').length}));
   ok(q1.n===1&&q1.glow===1,'"How many bugs?" is spoken one time: not again at 10 s, and at 24 s the right card glows without a word ('+q1.n+')');
   await (await p.$('.ans:not([data-v="3"]):not(.no)')).click();await p.waitForTimeout(700);
   const gr=await p.evaluate(()=>[...document.querySelectorAll('.brow .nb')].map(e=>getComputedStyle(e).filter).join(' '));
   ok(/saturate\(0\.25\)/.test(gr)&&!/none/.test(gr),'wrong pick: the numbers go gray with the bugs ('+gr+')');
   await waitPh(p,['ask'],20000);await p.waitForTimeout(400);
   const q2=await p.evaluate(()=>({n:__s.filter(x=>x==='howmany').length,nb:[...document.querySelectorAll('.brow .nb')].map(e=>e.textContent).join(''),last:document.querySelector('.brow .nb.last').textContent,words:__s.filter(x=>/^n\d/.test(x)).slice(-3).join(',')}));
   ok(q2.n===1&&q2.nb==='123'&&q2.last==='3'&&q2.words==='n1,n2,n3','after the recount (one word for each bug: '+q2.words+') the numbers are back and the question is not said again ('+q2.n+')')}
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
  // the wandering bugs keep apart, off the heading, inside the play patch, may fly over the frame, and stay mostly in the core oval
  await p.evaluate(()=>{localStorage.clear();STORE.setBandOverride('B');startLevel(0);STORE.setBandOverride('B')});await p.evaluate(()=>{plan[1]=5;i=1;renderRound()});
  {let worst={near:1e9,frame:0,head:0,out:0},inCore=0,seen=0;
   for(let t=0;t<40;t++){await p.waitForTimeout(200);const m=await p.evaluate(()=>{const it=FIELD.wandering(),w=it[0].w,f=document.querySelector('.frame').getBoundingClientRect(),g=document.createRange();g.selectNodeContents($('q'));const h=g.getBoundingClientRect();
       const W=innerWidth,H=innerHeight,s=Math.max(W/1920,H/1080),P={l:W/2-798*s,t:H/2-378*s,r:W/2+798*s,b:H/2+378*s};let near=1e9,frame=0,head=0,out=0;
       it.forEach((a,k)=>{it.forEach((b,j)=>{if(j>k)near=Math.min(near,Math.hypot(a.x-b.x,a.y-b.y)/w)});
         const ox=Math.min(a.x+w/2,f.right)-Math.max(a.x-w/2,f.left),oy=Math.min(a.y+w/2,f.bottom)-Math.max(a.y-w/2,f.top);if(ox>0&&oy>0)frame=Math.max(frame,Math.min(ox,oy)/w);
         const hx=Math.min(a.x+w/2,h.right)-Math.max(a.x-w/2,h.left),hy=Math.min(a.y+w/2,h.bottom)-Math.max(a.y-w/2,h.top);if(hx>0&&hy>0)head=Math.max(head,Math.min(hx,hy)/w);
         out=Math.max(out,(P.l-a.x)/w,(a.x-P.r)/w,(P.t-a.y)/w,(a.y-P.b)/w)});const E=FIELD.oval();return {near,frame,head,out,n:it.length,core:it.filter(a=>FIELD.rho(a.x,a.y,E)<1).length}});
     inCore+=m.core;seen+=m.n;
     worst={near:Math.min(worst.near,m.near),frame:Math.max(worst.frame,m.frame),head:Math.max(worst.head,m.head),out:Math.max(worst.out,m.out)}}
   ok(worst.near>=1.95,'5 wandering bugs never closer than one bug width apart (closest centres '+worst.near.toFixed(2)+' bug widths)');
   ok(inCore/seen>=0.45,'5 wandering bugs are in the core oval about half the time or more, the most room allows ('+Math.round(100*inCore/seen)+'%; the frame overlap seen: '+worst.frame.toFixed(2)+' of a bug)');
   ok(worst.head===0,'a wandering bug never covers the heading ('+worst.head.toFixed(2)+')');
   ok(worst.out<=0.01,'wandering bugs stay in the play patch, at most half a bug past its edge ('+worst.out.toFixed(2)+')')}
  // round 3: a bug that is not counted yet never looks counted: it is never seated in a box (over the frame it rides a
  // dividing line), and it is eased away from the counted bugs at a calm speed
  {const m=()=>p.evaluate(()=>{const B=[...document.querySelectorAll('.frame .slot')].map(e=>{const r=e.getBoundingClientRect();return [(r.left+r.right)/2,(r.top+r.bottom)/2]}),its=FIELD.items(),w=its[0].w,n=its.filter(x=>x.caught).length;
      let seat=9,counted=9;FIELD.wandering().forEach(it=>B.forEach((c,j)=>{const d=Math.hypot(c[0]-it.x,c[1]-it.y)/w;if(j<n)counted=Math.min(counted,d);else seat=Math.min(seat,d)}));return {seat,counted}});
   let seat=9,counted=9;
   for(let c=0;c<3;c++){for(let t=0;t<26;t++){await p.waitForTimeout(100);const r=await m();seat=Math.min(seat,r.seat);if(t>=22)counted=Math.min(counted,r.counted)}
     const w=await wanderAt(p);await p.mouse.click(w.x,w.y)}
   ok(seat>=.43,'a bug that is not counted is never seated in a box: its centre stays '+seat.toFixed(2)+' of a bug or more from every open box\'s centre');
   ok(counted>=1.25,'2.2 s after a catch the wandering bugs are clear of the counted bugs (nearest centres '+counted.toFixed(2)+' bug lengths; they are eased toward 2)')}
  await p.evaluate(()=>{STORE.setBandOverride(null);go(-1)});
  // where the bugs start, over 120 rounds at the iPad size (1024 x 768): never closer than 2 bug lengths, never on the
  // heading, wholly on the screen, mostly in the core oval, and often one bug almost dead centre
  {const c5=await br.newContext({viewport:{width:1024,height:768}});const q=await c5.newPage();q.on('pageerror',e=>errs.push('1024 spawn: '+e.message));
   await q.goto(URL+'?screen=pick&seed=5');await q.evaluate(()=>{localStorage.clear();STORE.setBandOverride('B');startLevel(0)});
   let near=1e9,head=0,off=0,inC=0,tot=0,mid=0,rounds=0;
   for(let r=0;r<120;r++){const n=[2,3,4,5][r%4];
     const m=await q.evaluate(n=>{plan[1]=n;i=1;renderRound();const it=FIELD.wandering(),w=it[0].w,E=FIELD.oval(),g=document.createRange();g.selectNodeContents($('q'));const h=g.getBoundingClientRect();
       let nr=1e9,hd=0,o=0,c=0,md=1e9;it.forEach((a,k)=>{it.forEach((b,j)=>{if(j>k)nr=Math.min(nr,Math.hypot(a.x-b.x,a.y-b.y)/w)});
         const hx=Math.min(a.x+w/2,h.right)-Math.max(a.x-w/2,h.left),hy=Math.min(a.y+w/2,h.bottom)-Math.max(a.y-w/2,h.top);if(hx>0&&hy>0)hd=Math.max(hd,Math.min(hx,hy)/w);
         o=Math.max(o,w*.5-a.x,w*.5-a.y,a.x+w*.5-innerWidth,a.y+w*.5-innerHeight);if(FIELD.rho(a.x,a.y,E)<1)c++;md=Math.min(md,Math.hypot(a.x-innerWidth/2,a.y-innerHeight/2)/innerWidth)});
       return {nr,hd,o,c,n:it.length,md}},n);
     near=Math.min(near,m.nr);head=Math.max(head,m.hd);off=Math.max(off,m.o);inC+=m.c;tot+=m.n;rounds++;if(m.md<.09)mid++}
   ok(near>=1.999,'spawn: bugs start at least 2 bug lengths apart, centre to centre (closest '+near.toFixed(2)+')');
   ok(head===0,'spawn: no bug starts on the heading ('+head.toFixed(2)+')');
   ok(off<=0.5,'spawn: every bug starts wholly on the screen ('+off.toFixed(1)+' px)');
   ok(inC/tot>=0.5,'spawn: most bugs start in the core oval ('+Math.round(100*inC/tot)+'% over 2 to 5 bugs)');
   ok(mid/rounds>=0.25,'spawn: often one bug starts almost dead centre, on a dividing line of the frame, never seated in a box ('+mid+' of '+rounds+' rounds)');
   await c5.close()}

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
      return {worst:Math.round(worst),n,even:Math.max(...ws)-Math.min(...ws)<=1,ws:ws.map(Math.round).join('/')}});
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
    const a=await inBoxes(q);await q.setViewportSize({width:W2,height:H2});await q.waitForTimeout(400);const b=await inBoxes(q);
    await q.setViewportSize({width:W,height:H});await q.waitForTimeout(400);const d=await inBoxes(q);
    ok(a.n===2&&b.n===2&&d.n===2&&a.worst<=1&&b.worst<=1&&d.worst<=1&&a.even&&b.even&&d.even,W+'x'+H+': after a resize ('+W2+'x'+H2+' and back) each caught bug stays inside its box and the 5 boxes stay even ('+[a,b,d].map(x=>x.worst+'px '+x.ws).join(' | ')+')');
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
   await countAll(q);await answer(q,true);await q.waitForTimeout(5500);
   const r=await q.evaluate(()=>({glow:document.querySelectorAll('.frame .bug.pglow').length,dance:document.querySelectorAll('.frame .bug.dance').length,tune:__tune,motion:STORE.sessions()[0].rounds.slice(-1)[0].motion}));
   ok(r.glow===3&&r.dance===0&&r.tune===1&&r.motion==='still','Reduce Motion party: glows on and stay, no dance, the tune plays; motion recorded "still" ('+JSON.stringify(r)+')');
   await c2.close()}

  ok(errs.length===0,'no page errors '+errs.join(' | '));
  await br.close();console.log(fails?fails+' FAILED':'ALL PASSED');process.exit(fails?1:0)})();
