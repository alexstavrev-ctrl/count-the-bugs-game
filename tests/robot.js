// Robot player: plays whole levels with different strategies and checks the rules.
//   node tests/robot.js [PORT]
// Rules checked: tapping the asked kind puts one bug in the box per tap; another kind never does; a right first pick
// earns a star; a wrong pick never does and always ends on the right answer; a palm/double touch counts once;
// Level 3 Done wins only with exactly n; button mashing never reaches the party.
const {chromium}=require('playwright');
const PORT=process.argv[2]||'8811';
let fails=0;const ok=(c,m)=>{if(!c){fails++;console.log('FAIL',m)}else console.log('ok  ',m)};
const st=p=>p.evaluate(()=>({ph:R.ph,n:R.n,kind:R.kind,box:document.querySelectorAll('#inside .bug:not(.leaving)').length,i,done:[...done],screen:document.body.dataset.screen}));
async function waitPh(p,ph,ms=20000){const t=Date.now();while(Date.now()-t<ms){const s=await st(p);if(ph.includes(s.ph)||s.screen!=='game')return s;await p.waitForTimeout(100)}throw new Error('timeout waiting '+ph)}
const src=(p,kind)=>p.$(`.src[data-kind="${kind}"]`);
async function catchN(p,n,gap=330){const s=await st(p);for(let k=0;k<n;k++){await (await src(p,s.kind)).click();await p.waitForTimeout(gap)}}
async function askRound(p,how){
  const s=await st(p);
  if(how==='otherkind'){const o=await p.$(`.src:not([data-kind="${s.kind}"])`);if(o){await o.click();await p.waitForTimeout(400);ok((await st(p)).box===0,'another kind of bug does not go in the box')}}
  if(how==='palm'){await p.evaluate(k=>{const b=document.querySelector('.src[data-kind="'+k+'"]');b.click();b.click()},s.kind);ok((await st(p)).box===1,'two touches at once catch one bug');await p.waitForTimeout(330);await catchN(p,s.n-1)}
  else await catchN(p,s.n);
  await waitPh(p,['ask']);await p.waitForTimeout(450);
  if(how==='wrong'){const w=await p.$(`.ans:not([data-v="${s.n}"])`);await w.click();await waitPh(p,['ask'],30000);await p.waitForTimeout(100)}
  await (await p.$(`.ans[data-v="${s.n}"]`)).click();
  await p.waitForTimeout(100);return st(p);
}
const nextRound=async p=>{await p.evaluate(()=>go(i+1));await p.waitForTimeout(300)};
async function playLevel(p,lv,how){
  await p.goto(`http://localhost:${PORT}/index.html?level=${lv}&round=1&seed=${7+lv}`);await p.waitForTimeout(500);
  for(let k=0;k<6;k++){const h=typeof how==='function'?how(k):how;await askRound(p,h);await p.waitForTimeout(200);await nextRound(p)}
  const s=await st(p);const met=await p.evaluate(()=>document.getElementById('done').classList.contains('met'));
  return {s,met,stars:s.done.filter(k=>k>0).length};
}
async function mashLevel(p,lv,seconds){
  await p.goto(`http://localhost:${PORT}/index.html?level=${lv}&round=2&seed=${3+lv}`);await p.waitForTimeout(500);
  const t=Date.now();let taps=0;
  while(Date.now()-t<seconds*1000){const s=await st(p);if(s.screen!=='game')break;
    const els=await p.$$('.src,.ans,#inside .bug,#donebtn:not([hidden])');if(els.length){const e=els[Math.floor(Math.random()*els.length)];try{await e.click({timeout:200,force:true});taps++}catch(_){}}
    await p.waitForTimeout(30)}
  return {taps,stats:await p.evaluate(()=>{const s=STORE.sessions()[0];return s?s.rounds.map(r=>r.out):[]})};
}
(async()=>{const br=await chromium.launch();const p=await (await br.newContext({viewport:{width:1366,height:1024}})).newPage();
  const errs=[];p.on('pageerror',e=>errs.push(e.message));
  for(const lv of [1,2]){
    let r=await playLevel(p,lv,'right');ok(r.stars===5&&r.met,`L${lv} all right first try: 5 stars + party (${r.stars}, met=${r.met})`);
    r=await playLevel(p,lv,k=>k===0?'right':k<3?'wrong':'right');ok(r.stars===3&&!r.met,`L${lv} two wrong: 3 stars, calm ending (${r.stars}, met=${r.met})`);
    r=await playLevel(p,lv,k=>k===1?'palm':k===2&&lv>1?'otherkind':'right');ok(r.stars===5,`L${lv} palm touch and other kinds do not break counting (${r.stars})`);
  }
  // the box stops at n in Levels 1-2: extra taps do nothing
  await p.goto(`http://localhost:${PORT}/index.html?level=2&round=2&seed=2`);await p.waitForTimeout(500);
  {const s=await st(p);await catchN(p,s.n+2);ok((await st(p)).box===s.n,`L2 box stops at ${s.n}`);await waitPh(p,['ask']);
   ok(await p.evaluate(()=>[...document.querySelectorAll('#inside .bug')].every(b=>b.classList.contains('fade'))),'L2 numbers on the bugs fade at the question')}
  // teacher Skip is a plain tap
  {const before=(await st(p)).i;await p.click('#skip');await p.waitForTimeout(300);ok((await st(p)).i===before+1,'a tap on Skip skips')}
  // drag a bug into the box catches it; a drop on the grass does not
  await p.goto(`http://localhost:${PORT}/index.html?level=2&round=3&seed=4`);await p.waitForTimeout(500);
  {const s=await st(p);const a=await (await src(p,s.kind)).boundingBox(),c=await (await p.$('#catcher')).boundingBox();
   const drag=async(x,y)=>{await p.mouse.move(a.x+a.width/2,a.y+a.height/2);await p.mouse.down();await p.mouse.move(a.x+a.width/2+30,a.y+a.height/2,{steps:3});await p.mouse.move(x,y,{steps:8});await p.mouse.up();await p.waitForTimeout(450)};
   await drag(c.x+c.width/2,c.y+c.height*.7);ok((await st(p)).box===1,'a bug dragged into the box is caught');
   await drag(a.x+a.width/2+5,a.y-40);ok((await st(p)).box===1,'a bug dropped on the grass is not caught')}
  // Level 3: catch exactly n, then Done
  await p.goto(`http://localhost:${PORT}/index.html?level=3&round=1&seed=9`);await p.waitForTimeout(500);
  for(let k=0;k<6;k++){const s=await waitPh(p,['catch']);
    if(k===2){await catchN(p,s.n+1);await p.waitForTimeout(400);await p.click('#donebtn');await p.waitForTimeout(300);
      ok((await st(p)).ph!=='won','L3 too many: Done does not win');await waitPh(p,['catch'],30000);
      const box=await p.$$('#inside .bug');await box[box.length-1].click();await p.waitForTimeout(600)}
    else await catchN(p,s.n);
    await p.waitForTimeout(400);
    ok((await st(p)).box===s.n,`L3 round ${k+1}: box holds ${s.n}`);
    await p.click('#donebtn');await p.waitForTimeout(150);ok((await st(p)).ph==='won',`L3 round ${k+1}: Done wins`);await nextRound(p)}
  const outs=await p.evaluate(()=>STORE.sessions()[0].rounds.map(r=>r.out));
  ok(JSON.stringify(outs)===JSON.stringify(['together','first','fixed','first','first','first']),'L3 outcomes '+outs.join(','));
  // mashing
  for(const lv of [1,2,3]){let parties=0;for(let t=0;t<3;t++){await p.evaluate(()=>localStorage.clear());const m=await mashLevel(p,lv,25);
      if(await p.evaluate(()=>document.getElementById('done').classList.contains('met')))parties++;
      console.log(`     L${lv} mash ${t+1}: ${m.taps} taps, outcomes ${m.stats.join(',')}`)}
    ok(parties===0,`L${lv} mashing never reaches the party`)}
  ok(errs.length===0,'no page errors '+errs.join(' | '));
  await br.close();console.log(fails?fails+' FAILED':'ALL PASSED');process.exit(fails?1:0)})();
