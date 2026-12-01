// Screenshots of every screen at several sizes, and a check that no page scrolls: node tests/shots.js OUTDIR [PORT]
const {chromium}=require('playwright');
const OUT=process.argv[2]||'shots',PORT=process.argv[3]||'8811';
const SIZES=[['tv',1920,1080],['desktop',1440,900],['ipad-land',1366,1024],['ipad-port',1024,1366],['phone-port',390,844],['phone-land',844,390]];
async function catchK(p,k){const kind=await p.evaluate(()=>R.kind);for(let j=0;j<k;j++){await p.click('.src[data-kind="'+kind+'"]');await p.waitForTimeout(330)}}
async function countAll(p){await catchK(p,await p.evaluate(()=>R.n));await p.waitForTimeout(1800)}
const PAGES=[['open',''],['pick','?screen=pick'],['l1catch','?level=1&round=2&seed=4',p=>catchK(p,2)],['l1ask','?level=1&round=2&seed=4',countAll],
 ['l2catch','?level=2&round=3&seed=5',p=>catchK(p,3)],['l2ask','?level=2&round=3&seed=5',countAll],
 ['l3','?level=3&round=2&seed=6',p=>catchK(p,4)],
 ['l4catch','?level=4&round=2&seed=11',async p=>{const a=await p.evaluate(()=>R.a);await catchK(p,a);await p.waitForTimeout(400);await catchK(p,2)}],
 ['l4ask','?level=4&round=2&seed=11',async p=>{const a=await p.evaluate(()=>R.a);await catchK(p,a);await p.waitForTimeout(400);await catchK(p,await p.evaluate(()=>R.b));await p.waitForTimeout(1800)}]];
(async()=>{const br=await chromium.launch();const errs=[];
  for(const [sn,w,h] of SIZES){const ctx=await br.newContext({viewport:{width:w,height:h},deviceScaleFactor:1});
    for(const [pn,q,act] of PAGES){const p=await ctx.newPage();p.on('pageerror',e=>errs.push(sn+' '+pn+': '+e.message));
      await p.goto('http://localhost:'+PORT+'/index.html'+q);await p.waitForTimeout(700);if(act)await act(p);await p.waitForTimeout(500);
      const ov=await p.evaluate(()=>({sw:document.documentElement.scrollWidth,sh:document.documentElement.scrollHeight,w:innerWidth,h:innerHeight}));
      if(ov.sw>ov.w+1||ov.sh>ov.h+1)errs.push(`${sn} ${pn}: page scrolls ${ov.sw}x${ov.sh} in ${ov.w}x${ov.h}`);
      await p.screenshot({path:`${OUT}/${sn}-${pn}.png`});await p.close()}
    await ctx.close()}
  await br.close();console.log(errs.length?errs.join('\n'):'no errors, no scrolling');})();
