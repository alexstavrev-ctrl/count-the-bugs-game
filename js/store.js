/* Scores: kept on this device only (browser storage), never sent anywhere. One row per round played.
   Outcome words: first = right on the first pick with no help;
   fixed = right after he fixed it himself (Level 3); help = right after the game counted with him or showed the answer;
   together = the "Do it together" round (not scored); skip = skipped by the teacher.
   Level 1 also keeps, per problem: band, set size, every touch on a bug, repeat touches, "Touch a bug" reminders,
   count right, first pick right, problem right (a star only for a whole right problem); and, for the level, the band
   (sets of 1 to 3, or up to 5), the sittings in a row at the mark, and the dates band B opened and mastery was reached. */
const STORE=(()=>{
  const KEY='countbugs.v1',BKEY='countbugs.l1band.v1';
  let readonly=false;                                  /* the review views (#screen=S..) save nothing */
  function load(){try{return JSON.parse(localStorage.getItem(KEY)||'[]')}catch(e){return []}}
  function save(a){if(readonly)return;try{localStorage.setItem(KEY,JSON.stringify(a.slice(-400)))}catch(e){}}
  let cur=null;
  function start(level,extra){cur=Object.assign({id:Date.now(),at:new Date().toISOString(),level:level+1,rounds:[]},extra||{});}
  function put(){if(!cur)return;const all=load().filter(s=>s.id!==cur.id);all.push(cur);save(all)}
  function round(r){if(!cur)return;cur.rounds.push(r);put()}
  function sessions(){return load().slice().reverse()}
  /* Level 1 rounds carry problem_right: only a whole right problem counts as right */
  function sum(s){const sc=s.rounds.filter(r=>r.out!=='together'&&r.out!=='skip');
    const l1=s.rounds.some(r=>'problem_right' in r);
    return l1?{first:s.rounds.filter(r=>r.problem_right===true).length,n:s.rounds.filter(r=>r.out!=='together').length}
      :{first:sc.filter(r=>r.out==='first').length,n:sc.length}}

  /* ---------- Level 1 band and run ---------- */
  const B0={band:'A',run:0,sittings:0,bOpened:null,mastered:null};
  let bandOverride=null;
  function band(){if(bandOverride)return Object.assign({},B0,{band:bandOverride});
    try{return Object.assign({},B0,JSON.parse(localStorage.getItem(BKEY)||'{}'))}catch(e){return Object.assign({},B0)}}
  function saveBand(b){if(readonly)return;try{localStorage.setItem(BKEY,JSON.stringify(b))}catch(e){}}
  /* a finished Level 1 sitting (the together round + all 5 scored problems): mark, run, step up, mastered */
  function sitting(right){
    const b=band(),met=right>=4,at=new Date().toISOString();
    b.sittings++;
    const was={band:b.band,run:b.run};
    b.run=met?b.run+1:0;
    let step='';
    if(b.run>=3&&b.band==='A'){b.band='B';b.run=0;b.bOpened=b.bOpened||at;step='band B opens'}
    else if(b.run>=3&&b.band==='B'&&!b.mastered){b.mastered=at;step='mastered up to 5'}
    saveBand(b);
    if(cur){cur.complete=true;cur.right=right;cur.met=met;cur.run_after=b.run;cur.step=step;cur.band_before=was.band;put()}
    return {met,b,step};
  }

  function csv(){
    const head=['date','time','level','round','number','outcome','help by','his picks','seconds','prompts',
      'band','sitting_no','bug_kind','repeat_touches','count_prompts','count_right','first_pick_right','easier_used','skipped','problem_right',
      'next_touch_after_wrong_touch_is_new','motion','touches'];
    const yn=v=>v===true?'yes':v===false?'no':'';
    const rows=[head],log=[['date','time','sitting_no','round','bug place','new or repeat','seconds']];
    load().forEach(s=>{const d=new Date(s.at),dd=d.toLocaleDateString(),tt=d.toLocaleTimeString();s.rounds.forEach(r=>{
      const l1='problem_right' in r;
      rows.push([dd,tt,s.level,r.k+1,r.n,r.out,r.why||'',(r.picks||[]).join(' '),(r.ms/1000).toFixed(1),r.prompts||0].concat(l1?[
        r.band==='B'?'up to 5':'1-3',s.sitting_no||'',r.bug_kind||'',r.repeat_touches,r.count_prompts,yn(r.count_right),yn(r.first_pick_right),
        yn(r.easier_used),yn(r.skipped),yn(r.problem_right),(r.next_touch_after_wrong_touch_is_new||[]).map(yn).join(' '),r.motion||'',
        (r.touches||[]).map(t=>t.place+(t.repeat?' repeat ':' new ')+t.s.toFixed(1)+'s').join('; ')]:[]));
      (r.touches||[]).forEach(t=>log.push([dd,tt,s.sitting_no||'',r.k+1,t.place,t.repeat?'repeat':'new',t.s.toFixed(1)]))})});
    const b=band(),day=v=>v?new Date(v).toLocaleDateString():'not yet';
    const top=[['Level 1 now',b.band==='B'?'sets up to 5':'sets of 1 to 3'],['sittings in a row at the mark',b.run],
      ['date sets up to 5 opened',day(b.bOpened)],['date mastered up to 5',day(b.mastered)],[]];
    const q=v=>{v=String(v==null?'':v);return /[",;\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v};
    return top.concat(rows,[[],['touch log']],log).map(r=>r.map(q).join(',')).join('\n');
  }
  return {start,round,sessions,sum,csv,band,sitting,
    setReadonly(v){readonly=!!v},get readonly(){return readonly},setBandOverride(v){bandOverride=v||null}};
})();
