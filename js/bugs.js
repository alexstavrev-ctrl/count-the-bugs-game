/* The bugs. Each kind has two pictures: "sit" (resting) and "hop" (happy, wings up), drawn by Astra and kept in
   classroom-assets (group count-bugs). Until a kind's pictures are in assets/bugs/, a simple drawing made here stands in.
   BUG_ART lists the kinds whose pictures are published. */
window.BUG_ART=window.BUG_ART||[];
const BUGS=(()=>{
  const KINDS=['ladybug','bee','beetle','butterfly'];
  const COL={ladybug:['#E8473B','#2B2B3A'],bee:['#FFC62E','#3A2E28'],beetle:['#3FB27F','#1F5E48'],butterfly:['#B77BEA','#5B3B8C']};
  /* stand-in drawing: round body, big friendly eyes, smile (no fine detail, no flicker) */
  function svg(kind,pose){
    const [c,d]=COL[kind]||COL.ladybug,wsit=pose==='dance',up=pose==='hop'||wsit;
    /* the wings, each in its own group (wl, wr) so that the party dance can turn them about their roots; the shapes are
       unchanged. wsit: the dance pose keeps the wings as drawn at rest. */
    const wu=up&&!wsit;
    const wl=kind==='bee'?`<ellipse cx="34" cy="${wu?22:30}" rx="15" ry="11" fill="#fff" opacity=".85" stroke="${d}" stroke-width="2"/>`
      :kind==='butterfly'?`<ellipse cx="${wu?24:28}" cy="44" rx="${wu?22:18}" ry="20" fill="${c}" stroke="${d}" stroke-width="2.5"/><circle cx="${wu?22:26}" cy="44" r="6" fill="#FFE27A"/>`:'';
    const wr=kind==='bee'?`<ellipse cx="66" cy="${wu?22:30}" rx="15" ry="11" fill="#fff" opacity=".85" stroke="${d}" stroke-width="2"/>`
      :kind==='butterfly'?`<ellipse cx="${wu?76:72}" cy="44" rx="${wu?22:18}" ry="20" fill="${c}" stroke="${d}" stroke-width="2.5"/><circle cx="${wu?78:74}" cy="44" r="6" fill="#FFE27A"/>`:'';
    const wings=wl?`<g class="wl">${wl}</g><g class="wr">${wr}</g>`:'';
    const body=kind==='butterfly'?`<ellipse cx="50" cy="56" rx="9" ry="22" fill="${d}"/>`
      :`<ellipse cx="50" cy="58" rx="32" ry="27" fill="${c}" stroke="${d}" stroke-width="3"/>`;
    const marks=kind==='ladybug'?`<line x1="50" y1="34" x2="50" y2="85" stroke="${d}" stroke-width="3"/><circle cx="34" cy="60" r="6" fill="${d}"/><circle cx="66" cy="60" r="6" fill="${d}"/><circle cx="40" cy="76" r="4.5" fill="${d}"/><circle cx="60" cy="76" r="4.5" fill="${d}"/>`
      :kind==='bee'?`<path d="M24 56 Q50 50 76 56" stroke="${d}" stroke-width="7" fill="none"/><path d="M26 72 Q50 66 74 72" stroke="${d}" stroke-width="7" fill="none"/>`
      :kind==='beetle'?`<line x1="50" y1="36" x2="50" y2="85" stroke="${d}" stroke-width="3"/><ellipse cx="38" cy="58" rx="6" ry="9" fill="#8EE0B5" opacity=".6"/>`:'';
    const head=`<circle cx="50" cy="32" r="18" fill="${kind==='bee'?'#3A2E28':d}"/>
      <path d="M42 17 Q36 4 30 6" stroke="${d}" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="30" cy="6" r="3.5" fill="${d}"/>
      <path d="M58 17 Q64 4 70 6" stroke="${d}" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="70" cy="6" r="3.5" fill="${d}"/>
      <circle cx="43" cy="30" r="6.5" fill="#fff"/><circle cx="57" cy="30" r="6.5" fill="#fff"/>
      <circle cx="44" cy="31" r="3.4" fill="#12305C"/><circle cx="58" cy="31" r="3.4" fill="#12305C"/>
      <circle cx="45.3" cy="29.4" r="1.2" fill="#fff"/><circle cx="59.3" cy="29.4" r="1.2" fill="#fff"/>
      <path d="M${up?42:44} 39 Q50 ${up?47:44} ${up?58:56} 39" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round"/>
      <circle cx="37" cy="37" r="3" fill="#FF9FB0" opacity=".8"/><circle cx="63" cy="37" r="3" fill="#FF9FB0" opacity=".8"/>`;
    return `<svg viewBox="0 0 100 100" aria-hidden="true"${wsit?' style="overflow:visible"':''}>${wings}${body}${marks}${head}</svg>`;
  }
  function art(kind){
    if(BUG_ART.includes(kind))return `<img class="pose sit" src="assets/bugs/${kind}-sit.webp" alt="" draggable="false"><img class="pose hop" src="assets/bugs/${kind}-hop.webp" alt="" draggable="false">`;
    return `<span class="pose sit">${svg(kind,'sit')}</span><span class="pose hop">${svg(kind,'hop')}</span>`;
  }
  /* the party dance pose (Level 1): the happy face with the wings as drawn at rest, each wing in its own group */
  function danceArt(kind){
    if(BUG_ART.includes(kind))return '';
    return `<span class="pose dnc">${svg(kind,'dance')}</span>`;
  }
  return {KINDS,art,danceArt};
})();
