// Level 1 counting core: set-size bands, a whole right problem, repeat touches, reminders, records, sittings and runs,
// the review views (#screen=S1..S11).   node tests/level1.js [PORT]
const {chromium}=require('playwright');
const PORT=process.argv[2]||'8811',URL=`http://localhost:${PORT}/index.html`;
let fails=0;const ok=(c,m)=>{if(!c){fails++;console.log('FAIL',m)}else console.log('ok  ',m)};
const st=p=>p.evaluate(()=>({ph:R&&R.ph,n:R&&R.n,i,screen:document.body.dataset.screen}));
async function waitPh(p,ph,ms=30000){const t=Date.now();while(Date.now()-t<ms){const s=await st(p);if(ph.includes(s.ph)||s.screen!=='game')return s;await p.waitForTimeout(80)}throw new Error('timeout waiting '+ph)}
async function countAll(p){for(const b of await p.$$('.field .bug')){if(await b.evaluate(x=>x.classList.contains('counted')))continue;await b.click();await p.waitForTimeout(280)}}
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
  {const b=await p.$$('.field .bug');await b[0].click();await p.waitForTimeout(400);await b[0].click();await p.waitForTimeout(100);await b[0].click();await p.waitForTimeout(100);
   const r=await p.evaluate(()=>({rep:R.repeats,count:R.count,oops:__o,counted:__s.filter(x=>x==='counted').length,wig:document.querySelector('.field .bug').classList.contains('wig'),badge:document.querySelector('.field .bug .badge').textContent}));
   ok(r.rep===2&&r.count===1&&r.badge==='1','repeat touches recorded, no new number, badge stays (repeats '+r.rep+')');
   ok(r.oops===2&&r.wig,'every repeat touch wiggles and plays the soft uh-oh ('+r.oops+')');
   ok(r.counted===1,'"You counted that one." at most once in 3 s ('+r.counted+')');
   await countAll(p);await answer(p,true);
   const w=await p.evaluate(()=>({star:done.has(1),rec:STORE.sessions()[0].rounds.slice(-1)[0],cheer:$('cheer').textContent}));
   ok(!w.star&&w.rec.problem_right===false&&w.rec.count_right===false&&w.rec.first_pick_right===true,'right pick after a repeat touch: no star, count_right no, problem_right no');
   ok(/That's it/.test(w.cheer),'the help ending text: '+w.cheer);
   ok(JSON.stringify(w.rec.next_touch_after_wrong_touch_is_new)==='[false,true]','next touch after each repeat recorded ('+JSON.stringify(w.rec.next_touch_after_wrong_touch_is_new)+')');
   ok(w.rec.touches.length===5&&w.rec.touches.every(t=>'place' in t&&'repeat' in t&&'s' in t)&&w.rec.band==='A'&&w.rec.set_size===3,'every touch recorded with place, new/repeat, seconds')}

  // a double tap on the same bug within 0.25 s is one touch
  await setRound(p,3);
  {const b=await p.$$('.field .bug');await b[1].dblclick();await p.waitForTimeout(300);ok(await p.evaluate(()=>R.repeats===0&&R.count===1),'double tap within 0.25 s: one touch, no wrong sign')}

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

  // review views: every screen opens on its own and saves nothing
  {const before=await p.evaluate(()=>JSON.stringify(localStorage));
   for(const id of ['S1','S2','S3','S4','S5','S6','S7','S8','S9','S10','S11']){await p.goto(URL+'#screen='+id);await p.waitForTimeout(500);
     const s=await p.evaluate(()=>({scr:document.body.dataset.screen,open:!document.getElementById('open').hidden,slow:!document.getElementById('slow').hidden}));
     const want={S1:s.open,S2:s.scr==='pick'&&!s.open,S10:s.scr==='done',S11:s.scr==='scores',S9:s.slow}[id];ok(want===undefined?s.scr==='game':want,id+' opens ('+s.scr+')')}
   await p.goto(URL+'#screen=S9');await p.waitForTimeout(300);
   ok(await p.evaluate(()=>getComputedStyle(document.getElementById('slow')).backgroundColor==='rgba(0, 0, 0, 0)'),'"Slow down" card has no wash over the whole screen');
   await p.goto(URL+'#screen=S3&band=B');await p.waitForTimeout(400);ok((await p.$$('.field .bug')).length===4,'band B together round has 4 bugs');
   ok(before===await p.evaluate(()=>JSON.stringify(localStorage)),'review views save nothing')}

  ok(errs.length===0,'no page errors '+errs.join(' | '));
  await br.close();console.log(fails?fails+' FAILED':'ALL PASSED');process.exit(fails?1:0)})();
