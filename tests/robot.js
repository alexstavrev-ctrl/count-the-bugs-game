// Robot player: plays whole levels with different strategies and checks the rules.
//   node tests/robot.js [PORT]
// Rules checked: a right first pick earns a star; a wrong pick never does and always ends on the right answer;
// counting the same bug twice counts once (Level 1: a later touch on a counted bug is a wrong sign, tests/level1.js); button mashing never reaches the party; Level 3 mashing fails.
const {chromium}=require('playwright');
const PORT=process.argv[2]||'8811';
let fails=0;const ok=(c,m)=>{if(!c){fails++;console.log('FAIL',m)}else console.log('ok  ',m)};
const st=p=>p.evaluate(()=>({ph:R.ph,n:R.n,count:R.count,i,done:[...done],screen:document.body.dataset.screen}));
async function waitPh(p,ph,ms=20000){const t=Date.now();while(Date.now()-t<ms){const s=await st(p);if(ph.includes(s.ph)||s.screen!=='game')return s;await p.waitForTimeout(100)}throw new Error('timeout waiting '+ph)}
async function countRound(p,how){
  const s=await st(p);
  const bugs=await p.$$('.field .bug');
  if(how==='double'){const lv1=await p.evaluate(()=>LV===0);
    if(lv1){await bugs[0].dblclick();await p.waitForTimeout(500);ok((await st(p)).count===1&&await p.evaluate(()=>R.repeats===0),'L1 a double tap on one bug (within 0.25 s) is one touch, not a repeat')}
    else{await bugs[0].click();await p.waitForTimeout(500);await bugs[0].click();await p.waitForTimeout(500);ok((await st(p)).count===1,'same bug twice counts once')}}
  if(how==='palm'&&bugs.length>1){await bugs[0].click();await bugs[1].click();ok((await st(p)).count===1,'two touches at once count once');await p.waitForTimeout(300)}
  for(const b of bugs){if(await b.evaluate(x=>x.classList.contains('counted')))continue;await b.click();await p.waitForTimeout(300)}
  await waitPh(p,['ask']);await p.waitForTimeout(400);
  const cards=await p.$$('.ans');
  if(how==='wrong'){const w=await p.$(`.ans:not([data-v="${s.n}"])`);await w.click();await waitPh(p,['ask'],30000);await p.waitForTimeout(100)}
  await (await p.$(`.ans[data-v="${s.n}"]`)).click();
  await p.waitForTimeout(100);return st(p);
}
async function nextRound(p,k){await p.evaluate(()=>go(i+1));await p.waitForTimeout(300)}
async function playLevel(p,lv,how){
  await p.goto(`http://localhost:${PORT}/index.html?level=${lv}&round=1&seed=${7+lv}`);await p.waitForTimeout(500);
  for(let k=0;k<6;k++){const h=typeof how==='function'?how(k):how;await countRound(p,h);await p.waitForTimeout(200);await nextRound(p)}
  const s=await st(p);const met=await p.evaluate(()=>document.getElementById('done').classList.contains('met'));
  return {s,met,stars:s.done.filter(k=>k>0).length};
}
async function mashLevel(p,lv,seconds){
  await p.goto(`http://localhost:${PORT}/index.html?level=${lv}&round=2&seed=${3+lv}`);await p.waitForTimeout(500);
  const t=Date.now();let taps=0;
  while(Date.now()-t<seconds*1000){const s=await st(p);if(s.screen!=='game')break;
    const els=await p.$$('.bug,.ans,#donebtn:not([hidden])');if(els.length){const e=els[Math.floor(Math.random()*els.length)];try{await e.click({timeout:200,force:true});taps++}catch(_){}}
    await p.waitForTimeout(30)}
  return {taps,stats:await p.evaluate(()=>{const s=STORE.sessions()[0];return s?s.rounds.map(r=>r.out):[]})};
}
(async()=>{const br=await chromium.launch();const p=await (await br.newContext({viewport:{width:1366,height:1024}})).newPage();
  const errs=[];p.on('pageerror',e=>errs.push(e.message));
  for(const lv of [1,2]){
    let r=await playLevel(p,lv,'right');ok(r.stars===5&&r.met,`L${lv} all right first try: 5 stars + party (${r.stars}, met=${r.met})`);
    r=await playLevel(p,lv,k=>k===0?'right':k<3?'wrong':'right');ok(r.stars===3&&!r.met,`L${lv} two wrong: 3 stars, calm ending (${r.stars}, met=${r.met})`);
    r=await playLevel(p,lv,k=>k===1?'double':k===2?'palm':'right');ok(r.stars===5,`L${lv} double tap and palm touch do not break counting`);
  }
  // the big last number is the last bug touched, even when counting right to left
  await p.goto(`http://localhost:${PORT}/index.html?level=1&round=3&seed=2`);await p.waitForTimeout(500);
  {const bs=(await p.$$('.field .bug')).reverse();for(const b of bs){await b.click();await p.waitForTimeout(300)}await waitPh(p,['ask']);
   const last=await p.evaluate(()=>{const b=document.querySelector('.bug.last');return b&&b.querySelector('.badge').textContent});
   const n=(await st(p)).n;ok(last===String(n),`right-to-left counting: big number is ${last}, bugs ${n}`)}
  // Level 2: numbers over the bugs fade when the question comes
  await p.goto(`http://localhost:${PORT}/index.html?level=2&round=2&seed=2`);await p.waitForTimeout(500);
  {const bs=await p.$$('.field .bug');for(const b of bs){await b.click();await p.waitForTimeout(300)}await waitPh(p,['ask']);
   ok(await p.evaluate(()=>[...document.querySelectorAll('.field .bug')].every(b=>b.classList.contains('fade'))),'L2 badges fade at the question')}
  // teacher Skip needs a hold: a tap does nothing
  {const before=(await st(p)).i;await p.click('#skip');await p.waitForTimeout(300);ok((await st(p)).i===before,'a quick tap on Skip does nothing')}
  // Level 3: catch exactly n
  await p.goto(`http://localhost:${PORT}/index.html?level=3&round=1&seed=9`);await p.waitForTimeout(500);
  for(let k=0;k<6;k++){const s=await st(p);await waitPh(p,['catch']);
    if(k===2){const all=await p.$$('.meadow .bug');for(const b of all.slice(0,s.n+1)){await b.click();await p.waitForTimeout(30)}await p.waitForTimeout(400);await p.click('#donebtn');await waitPh(p,['catch'],30000);
      const box=await p.$$('.box .bug');await box[box.length-1].click();await p.waitForTimeout(400)}
    else{const all=await p.$$('.meadow .bug');for(const b of all.slice(0,s.n)){await b.click();await p.waitForTimeout(30)}await p.waitForTimeout(400)}
    ok((await p.$$('.box .bug')).length===s.n,`L3 round ${k+1}: box holds ${s.n}`);
    await p.click('#donebtn');await p.waitForTimeout(150);ok((await st(p)).ph==='won',`L3 round ${k+1}: Done wins`);await nextRound(p)}
  const outs=await p.evaluate(()=>STORE.sessions()[0].rounds.map(r=>r.out));
  ok(JSON.stringify(outs)===JSON.stringify(['together','first','fixed','first','first','first']),'L3 outcomes '+outs.join(','));
  // mashing
  for(const lv of [1,2,3]){let parties=0;for(let t=0;t<3;t++){await p.evaluate(()=>localStorage.clear());const m=await mashLevel(p,lv,25);
      const first=m.stats.filter(o=>o==='first').length;if(await p.evaluate(()=>document.getElementById('done').classList.contains('met')))parties++;
      console.log(`     L${lv} mash ${t+1}: ${m.taps} taps, outcomes ${m.stats.join(',')}`)}
    ok(parties===0,`L${lv} mashing never reaches the party`)}
  ok(errs.length===0,'no page errors '+errs.join(' | '));
  await br.close();console.log(fails?fails+' FAILED':'ALL PASSED');process.exit(fails?1:0)})();
