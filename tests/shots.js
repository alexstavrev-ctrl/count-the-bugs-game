// Screenshots of every screen at several sizes, and a check that no page scrolls: node tests/shots.js OUTDIR [PORT]
const {chromium}=require('playwright');
const OUT=process.argv[2]||'shots',PORT=process.argv[3]||'8811';
const SIZES=[['tv',1920,1080],['desktop',1440,900],['ipad-land',1366,1024],['tab-4x3',1024,768],['tab-1080',1080,810],['tab-1180',1180,820],['tab-1133',1133,744],['ipad-port',1024,1366],['phone-port',390,844],['phone-land',844,390]];
async function countAll(p){if(await p.evaluate(()=>typeof LV!=='undefined'&&LV===0)){await catchAll(p);await p.waitForTimeout(1800);return}const b=await p.$$('.field .bug');for(const x of b){await x.click();await p.waitForTimeout(300)}await p.waitForTimeout(1600)}
/* Level 1 bugs wander: touch each one where it is at that moment (a real finger does the same) */
async function wanderAt(p,k){return p.evaluate(k=>{const w=FIELD.wandering();const it=k==null?w[0]:w.find(x=>x.k===k);if(!it)return null;const r=it.el.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2,k:it.k}},k)}
async function catchAll(p,gap=320){for(let n=0;n<12;n++){const c=await wanderAt(p);if(!c)break;await p.mouse.click(c.x,c.y);await p.waitForTimeout(gap)}}
const PAGES=[['open',''],['pick','?screen=pick'],['l1count','?level=1&round=2&seed=4'],['l1ask','?level=1&round=2&seed=4',countAll],
 ['l1recount','#screen=S7'],['l1party','#screen=S8&band=B'],['l1together','#screen=S4'],
 ['l2ask','?level=2&round=3&seed=5',countAll],
 ['l3','?level=3&round=2&seed=6',async p=>{const b=await p.$$('.meadow .bug');for(const x of b.slice(0,4)){await x.click();await p.waitForTimeout(80)}}]];
(async()=>{const br=await chromium.launch();const errs=[];
  for(const [sn,w,h] of SIZES){const ctx=await br.newContext({viewport:{width:w,height:h},deviceScaleFactor:1});
    for(const [pn,q,act] of PAGES){const p=await ctx.newPage();p.on('pageerror',e=>errs.push(sn+' '+pn+': '+e.message));
      await p.goto('http://localhost:'+PORT+'/index.html'+q);await p.waitForTimeout(700);if(act)await act(p);await p.waitForTimeout(500);
      const ov=await p.evaluate(()=>({sw:document.documentElement.scrollWidth,sh:document.documentElement.scrollHeight,w:innerWidth,h:innerHeight}));
      if(ov.sw>ov.w+1||ov.sh>ov.h+1)errs.push(`${sn} ${pn}: page scrolls ${ov.sw}x${ov.sh} in ${ov.w}x${ov.h}`);
      await p.screenshot({path:`${OUT}/${sn}-${pn}.png`});await p.close()}
    await ctx.close()}
  await br.close();console.log(errs.length?errs.join('\n'):'no errors, no scrolling');})();
