/* Scores: kept on this device only (browser storage), never sent anywhere. One row per round played.
   Outcome words: first = right on the first pick with no help (the only one that earns a star);
   fixed = right after he fixed it himself (Level 3); help = right after the game counted with him or showed the answer;
   together = the "Do it together" round (not scored); skip = skipped by the teacher. */
const STORE=(()=>{
  const KEY='countbugs.v1';
  function load(){try{return JSON.parse(localStorage.getItem(KEY)||'[]')}catch(e){return []}}
  function save(a){try{localStorage.setItem(KEY,JSON.stringify(a.slice(-400)))}catch(e){}}
  let cur=null;
  function start(level){cur={id:Date.now(),at:new Date().toISOString(),level:level+1,rounds:[]};}
  function round(r){if(!cur)return;cur.rounds.push(r);const all=load().filter(s=>s.id!==cur.id);all.push(cur);save(all)}
  function sessions(){return load().slice().reverse()}
  function sum(s){const sc=s.rounds.filter(r=>r.out!=='together'&&r.out!=='skip');return {first:sc.filter(r=>r.out==='first').length,n:sc.length}}
  function csv(){
    const rows=[['date','time','level','round','number','outcome','help by','his picks','seconds','prompts']];
    load().forEach(s=>{const d=new Date(s.at);s.rounds.forEach(r=>rows.push([d.toLocaleDateString(),d.toLocaleTimeString(),s.level,r.k+1,r.n,r.out,r.why||'',(r.picks||[]).join(' '),(r.ms/1000).toFixed(1),r.prompts||0]))});
    return rows.map(r=>r.join(',')).join('\n');
  }
  return {start,round,sessions,sum,csv};
})();
