/* Count the Bugs! The game's own screens and rules. The Fun Friday engine (js/ff-engine.js) gives the sounds, the tactile
   buttons, the flying star, the round stamps, the cheer line, the narrator and the bell sound; this file only calls
   them by name: $, i, easy, sound, done, calm, unit, SFX, bell, flyStar, say, stamps, speak, hush, showOpen, opened.
   Review pass 1 (12/01): no confetti and no game-show win (they flicker and dim the screen; nothing may flash, blink or dim the whole screen), counting
   notes on a major scale, the choices are read aloud, teacher buttons need a press-and-hold.
   How a round teaches (docs/DESIGN.md has the research behind each step):
     1. Count: he touches each bug once. Each touch says the next number, puts it over the bug and rings one note higher.
        A bug already counted only wiggles (one touch, one number).
     2. How many?: three numbers, far apart. Only his first pick can earn a star. A wrong pick: the game counts the bugs
        with him again, then the right number glows and he picks it (he always ends on the right answer).
     Level 3 turns it around: catch just the right number of bugs into the box, then touch Done.
   Level 1 (counting core, 12/02): sets of 1 to 3 first (band A), then up to 5 (band B). A problem is right only when
   the count and the how-many pick are both right; only then the jingle and the star. A touch on a bug already counted
   is a plain wrong sign (wiggle, soft "uh-oh", "You counted that one."). Every touch is recorded (js/store.js). */
const Q=new URLSearchParams(location.search);
const TOTAL=6;                                   /* rounds in a level: round 1 is "Do it together", then 5 scored */
const GOAL=4;                                    /* party only for 4 of 5 right on the first try (80%) */
const IDLE_COUNT=7000, IDLE_ASK=10000, STEP=760, LOCK=350, FAST=1500;
const LEVELS=[
  {name:'Level 1',cap:5, rows:1,kind:'count',dots:true, lastGlow:true, together:3, pool:[1,2,3,4,5]},
  {name:'Level 2',cap:10,rows:2,kind:'count',dots:false,lastGlow:false,together:6, pool:[6,7,8,9,10]},
  {name:'Level 3',cap:10,rows:2,kind:'catch',dots:false,lastGlow:false,together:4, pool:[3,5,6,7,8,9]}
];
const VDUR=(window.WARMUP_VOICE&&window.WARMUP_VOICE.dur)||{};
/* counting notes go up a major scale (C D E F G A B C D E), so 8 lands on the home note */
const SCALE=[523,587,659,698,784,880,988,1047,1175,1319];
function tone(n){if(!sound)return;const f=SCALE[Math.max(0,Math.min(9,n-1))];try{bell(f,0,.2);bell(f*2,.05,.05)}catch(e){}}
function jingle(){if(!sound)return;try{[523,659,784,1047].forEach((f,k)=>bell(f,k*.11,.18));bell(1319,.48,.12)}catch(e){}}
function dur(id){return Math.round(((VDUR[id]||(LINES[id]||'').length*.075+.5))*1000)}
/* say a few lines one after another */
let chainT=[];
/* the pause between two spoken phrases (teacher 12/02: "a beat longer"; was 0.25 s) */
const GAP=650;
function chain(ids,first){chainT.forEach(clearTimeout);chainT=[];let t=first||0;ids.forEach(id=>{chainT.push(setTimeout(()=>speak(id),t));t+=dur(id)+GAP});return t}

/* random numbers: ?seed=3 gives the same game every time (for tests) */
let seed=Number(Q.get('seed'))||0;
function rnd(){if(!seed)return Math.random();seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}
const shuffle=a=>{a=a.slice();for(let k=a.length-1;k>0;k--){const j=Math.floor(rnd()*(k+1));[a[k],a[j]]=[a[j],a[k]]}return a};

/* ---------- state ---------- */
let LV=0, plan=[], R=null, timers=[], fastWrong=0, lastPos=[], skipped=new Set();
const later=(f,ms)=>{const t=setTimeout(f,ms);timers.push(t);return t};
function clearTimers(){timers.forEach(clearTimeout);timers=[];chainT.forEach(clearTimeout);chainT=[]}

function screen(name){['pick','game','done','scores'].forEach(s=>$(s).hidden=s!==name);document.body.dataset.screen=name;fit()}
/* every screen sits inside the background's pale play patch; when a screen is too tall for it (a classroom TV, Level 2's
   two rows), the whole layout scales down a little so nothing scrolls. Screens that fit are left exactly as they are. */
const probe=document.createElement('div');probe.style.cssText='position:absolute;visibility:hidden;width:calc(var(--u)*100);height:0';document.body.appendChild(probe);
function fit(){const de=document.documentElement;de.style.removeProperty('--u');const base=probe.offsetWidth/100;let u=base;
  for(let k=0;k<5;k++){const r=de.scrollHeight/innerHeight;if(r<=1.001)break;u=u/r*.995;de.style.setProperty('--u',u+'px')}}
addEventListener('resize',()=>fit());

/* Level 1 set sizes by band. A: 5 problems of 1, 2 or 3 bugs, each size at least once; together round 2 bugs.
   B: 5 problems of 1 to 5 bugs, at least 3 of them with 4 or 5; together round 4 bugs. Never the same size twice in a row. */
function bandPlan(band){
  const sizes=band==='B'?[1,2,3,4,5]:[1,2,3];
  const ok=a=>a.every((v,k)=>!k||v!==a[k-1])&&(band==='B'?a.filter(v=>v>=4).length>=3:sizes.every(v=>a.includes(v)));
  let nums;do{nums=[...Array(5)].map(()=>sizes[Math.floor(rnd()*sizes.length)])}while(!ok(nums));
  return [band==='B'?4:2].concat(nums);
}
let BAND='A',prevKind='';
function newLevel(l){
  LV=l;const L=LEVELS[l];
  if(l===0){const b=STORE.band();BAND=b.band;plan=bandPlan(BAND);done=new Set();skipped=new Set();i=0;fastWrong=0;lastPos=[];prevKind='';
    STORE.start(l,{band:BAND,sitting_no:b.sittings+1});return}
  /* 5 scored numbers: every number of the level once where it can be, never the same twice in a row */
  let nums=shuffle(L.pool).slice(0,5);while(nums.length<5)nums.push(L.pool[Math.floor(rnd()*L.pool.length)]);
  plan=[L.together].concat(nums);for(let k=1;k<plan.length;k++)if(plan[k]===plan[k-1]){const j=(k+1)%plan.length||1;[plan[k],plan[j]]=[plan[j],plan[k]]}
  done=new Set();skipped=new Set();i=0;fastWrong=0;lastPos=[];
  STORE.start(l);
}
function startLevel(l){STORE.setReadonly(false);STORE.setBandOverride(null);newLevel(l);screen('game');renderRound();SFX.whoosh()}

/* ---------- a round ---------- */
function renderRound(){
  clearTimers();hush();const L=LEVELS[LV],n=plan[i],together=i===0;
  let kind=BUGS.KINDS[(i+Math.floor(rnd()*4))%4];
  if(LV===0){const ks=BUGS.KINDS.filter(k=>k!==prevKind);kind=ks[Math.floor(rnd()*ks.length)];prevKind=kind}   /* Level 1: the kind changes every problem */
  R={n,together,count:0,ph:L.kind,helped:false,wrongDone:false,prompts:0,t0:Date.now(),tAsk:0,kind,picks:[],why:'',lastTap:0,lastCatch:0,last:null,easyUsed:false,
     touches:[],repeats:0,countPrompts:0,cardGlowed:false,saidCountedAt:0};
  $('lvl').textContent=L.name;$('together').hidden=!together;
  $('next').hidden=true;$('donebtn').hidden=true;$('donebtn').classList.remove('glow');
  easy=false;$('easy').setAttribute('aria-pressed','false');
  say('');stamps();
  const m=$('main');m.className='l'+(LV+1)+(together?' together-on':'');
  if(L.kind==='count')renderCount(m,L,n);else renderCatch(m,L,n);
  m.classList.remove('enter');void m.offsetWidth;m.classList.add('enter');fit();
}
function bugHTML(k){return `<button class="bug" data-k="${k}" aria-label="bug"><span class="bug-body">${BUGS.art(R.kind)}</span><span class="badge" aria-hidden="true"></span></button>`}

/* ----- Levels 1 and 2: count, then how many ----- */
function renderCount(m,L,n){
  let slots='';for(let k=0;k<L.cap;k++)slots+=`<div class="slot" style="--i:${k}">${k<n?bugHTML(k):''}</div>`;
  m.innerHTML=`<h1 id="q">Count the <b>bugs</b>!</h1>
    <div class="field"><div class="frame rows${L.rows}">${slots}</div></div>
    <div class="answers" id="answers" aria-label="How many?"></div>`;
  m.querySelectorAll('.bug').forEach((b,k)=>{b.style.setProperty('--d',(k*.37%1.9)+'s');b.onclick=()=>tapCount(b)});
  later(()=>speak(R.together?'together':'count'),300);
  if(R.together)later(()=>{speak('count');guide()},300+dur('together')+GAP);
  else guide();
  idle(IDLE_COUNT,promptCount);
}
function bugs(){return [...$('main').querySelectorAll('.field .bug')]}
function nextBug(){return bugs().find(b=>!b.classList.contains('counted'))}
/* the next bug to touch glows softly: always in "Do it together", after a long wait, or with Easier */
function guide(){bugs().forEach(b=>b.classList.remove('guide'));if(R.ph!=='count')return;
  if(R.together||easy||R.guideOn){const b=nextBug();if(b)b.classList.add('guide')}}
let idleT=0;
function idle(ms,f){clearTimeout(idleT);idleT=setTimeout(f,ms);timers.push(idleT)}
function promptCount(){if(R.ph!=='count')return;R.prompts++;R.countPrompts++;R.guideOn=true;guide();const b=nextBug();if(b){b.classList.remove('wig');void b.offsetWidth;b.classList.add('wig')}
  if(R.prompts<=3)speak('tap');idle(IDLE_COUNT,promptCount)}   /* said at most 3 times; after that the bug only glows and wiggles */
function hop(b){b.classList.remove('hopping');void b.offsetWidth;b.classList.add('hopping')}
function tapCount(b){
  if(R.ph!=='count')return;
  if(b.classList.contains('counted')){
    if(LV===0)return repeatTouch(b);
    b.classList.remove('wig');void b.offsetWidth;b.classList.add('wig');
    if(!R.saidCounted){R.saidCounted=true;speak('counted')}return}
  if(Date.now()-R.lastTap<250)return;                  /* a palm or a double touch (two touches within 0.25 s) counts once */
  R.lastTap=Date.now();R.last=b;
  R.touches.push({place:+b.dataset.k+1,repeat:false,s:(R.lastTap-R.t0)/1000});
  R.count++;b.classList.add('counted');b.querySelector('.badge').textContent=R.count;hop(b);
  tone(R.count);speak('n'+R.count);R.guideOn=false;guide();
  if(R.count>=R.n){R.ph='wait';clearTimeout(idleT);later(ask,900)}else idle(IDLE_COUNT,promptCount);
}
/* Level 1: a touch on a bug already counted is a plain wrong sign: wiggle, the soft "uh-oh", "You counted that one."
   (the voice at most once in 3 s); no new number. A second touch on the same bug within 0.25 s is the same touch. */
function repeatTouch(b){
  const now=Date.now();
  if(b===R.last&&now-R.lastTap<250)return;
  b.classList.remove('wig');void b.offsetWidth;b.classList.add('wig');
  try{SFX.oops()}catch(e){}
  if(now-R.saidCountedAt>=3000){R.saidCountedAt=now;speak('counted')}
  R.repeats++;R.touches.push({place:+b.dataset.k+1,repeat:true,s:(now-R.t0)/1000});
}
/* the Level 1 record of one problem */
function l1Fields(skip){
  const t=R.touches,after=[];t.forEach((x,k)=>{if(x.repeat){const nx=t.slice(k+1).find(()=>true);after.push(nx?!nx.repeat:null)}});
  const countRight=R.count>=R.n&&R.repeats===0,firstPick=!skip&&R.ph==='won'&&R.picks.length===0&&!R.cardGlowed;
  return {band:BAND,set_size:R.n,bug_kind:R.kind,touches:t.map(x=>({place:x.place,repeat:x.repeat,s:+x.s.toFixed(2)})),repeat_touches:R.repeats,
    count_prompts:R.countPrompts,count_right:countRight,first_pick_right:firstPick,easier_used:!!R.easyUsed,skipped:!!skip,
    problem_right:R.together?null:(!skip&&countRight&&firstPick&&!R.easyUsed),next_touch_after_wrong_touch_is_new:after};
}
function choices(n){
  const L=LEVELS[LV],lo=1,hi=L.cap;const all=[];for(let v=lo;v<=hi;v++)if(v!==n)all.push(v);
  const near=shuffle(all.filter(v=>Math.abs(v-n)===1)),far=shuffle(all.filter(v=>Math.abs(v-n)>=2));
  let pick=[];if(near.length&&far.length)pick=[near[0],far[0]];else pick=shuffle(all).slice(0,2);
  /* the right answer never in the same place more than twice in a row */
  let pos=Math.floor(rnd()*3);if(lastPos.length>=2&&lastPos[lastPos.length-1]===pos&&lastPos[lastPos.length-2]===pos)pos=(pos+1+Math.floor(rnd()*2))%3;
  lastPos.push(pos);const out=pick.slice();out.splice(pos,0,n);return out;
}
function dotsHTML(v){let s='';for(let k=0;k<5*Math.ceil(v/5);k++)s+=`<i class="${k<v?'on':''}"></i>`;return `<span class="dots${v>5?' two':''}" aria-hidden="true">${s}</span>`}
function numHTML(v){return `<span class="num${v===6||v===9?' ul':''}">${v}</span>`}
function ask(){
  const L=LEVELS[LV];R.ph='ask';
  $('q').innerHTML='How many <b>bugs</b>?';
  const box=$('answers');box.innerHTML=choices(R.n).map((v,k)=>`<button class="choice ans" data-v="${v}" style="--i:${k}" aria-label="${v}">${numHTML(v)}${L.dots||easy?dotsHTML(v):''}</button>`).join('');
  box.classList.add('show');
  if(L.lastGlow||easy||R.together)lastGlow();
  /* Level 2: the numbers over the bugs fade away, so he answers from the last number he heard, not by matching digits */
  else bugs().forEach(b=>b.classList.add('fade'));
  readChoices();
  if(R.together)later(()=>{R.cardGlowed=true;rightCard().classList.add('hintglow')},dur('howmany')+300);
  R.tAsk=Date.now();
  box.querySelectorAll('.ans').forEach(c=>c.onclick=()=>pick(c));fit();
  idle(IDLE_ASK,promptAsk);
}
/* the question, then each number read aloud while its card lights up softly */
function readChoices(){let t=dur('howmany')+GAP;speak('howmany');
  [...$('answers').querySelectorAll('.ans')].forEach(c=>{later(()=>{if(R.ph!=='ask')return;c.classList.add('reading');speak('n'+c.dataset.v);later(()=>c.classList.remove('reading'),dur('n'+c.dataset.v)+150)},t);t+=dur('n'+c.dataset.v)+GAP});return t}
function rightCard(){return $('answers').querySelector(`.ans[data-v="${R.n}"]`)}
/* the big number sits on the bug he touched last (that number tells how many), whatever order he counted in */
function lastGlow(){const b=R.last||bugs().filter(x=>x.classList.contains('counted')).pop();if(b){b.classList.remove('fade');b.classList.add('last')}}
function promptAsk(){if(R.ph!=='ask')return;R.prompts++;
  if(!R.asked2){R.asked2=true;readChoices();idle(IDLE_ASK+4000,promptAsk);return}
  R.helped=true;R.why=R.why||'idle';lastGlow();R.cardGlowed=true;rightCard().classList.add('hintglow');speak('howmany')}
function pick(c){
  if(R.ph!=='ask'||c.classList.contains('no'))return;
  if(Date.now()-R.tAsk<LOCK)return;                      /* a card that just appeared under a finger does not count */
  const v=+c.dataset.v;
  if(v===R.n)return win(c);
  /* wrong: say so kindly, count again with him, then the right number glows */
  R.picks.push(v);R.helped=true;R.why=R.why||'wrong';c.classList.add('no');try{SFX.oops()}catch(e){}say("Let's count again.",true);
  const slow=!R.together&&Date.now()-R.tAsk<FAST&&++fastWrong>=3;if(slow){fastWrong=0;slowDown()}
  R.ph='model';clearTimeout(idleT);clearTimers();
  /* "You picked 7. Let's count again." Then the game counts with him, left to right, and the last number stays big */
  const t0=chain((slow?['slow']:[]).concat(['picked'+v,'again']))+100;
  const bs=bugs();later(()=>bs.forEach(b=>{b.classList.remove('counted','last','fade');b.querySelector('.badge').textContent=''}),t0-600);
  bs.forEach((b,k)=>later(()=>{b.classList.add('counted');b.querySelector('.badge').textContent=k+1;hop(b);tone(k+1);speak('n'+(k+1))},t0+k*STEP));
  later(()=>{R.last=bs[bs.length-1];lastGlow();R.ph='ask';R.tAsk=Date.now();
    $('answers').querySelectorAll('.ans').forEach(x=>{if(+x.dataset.v!==R.n)x.classList.add('soft')});
    R.cardGlowed=true;rightCard().classList.add('hintglow');speak('howmany')},t0+bs.length*STEP+300);
}
function outcome(){if(R.easyUsed)R.why=R.why||'easier';return R.together?'together':R.helped||R.easyUsed?'help':R.wrongDone?'fixed':'first'}
function win(c){
  R.ph='won';clearTimeout(idleT);const out=outcome();
  if(c){c.classList.remove('hintglow');c.classList.add('yes')}
  $('answers')&&$('answers').querySelectorAll('.ans').forEach(x=>{if(x!==c)x.classList.add('rest')});
  const l1=LV===0?l1Fields(false):null;
  STORE.round(Object.assign({k:i,n:R.n,out,ms:Date.now()-R.t0,prompts:R.prompts,picks:R.picks,why:out==='help'?R.why:''},l1||{}));
  speak('y'+R.n);
  /* the star and the jingle only for a whole right problem (Level 1: the count and the first pick both right) */
  if(l1?l1.problem_right:out==='first'){done.add(i);say('Yes! '+R.n+(R.n===1?' bug!':' bugs!'));jingle();flyStar(c||$('target')||$('main'),i)}
  else{try{bell(784,0,.14)}catch(e){}say(R.together?'We did it together!':'That\'s it! '+R.n+(R.n===1?' bug.':' bugs.'));stamps()}
  /* the bugs do a little wave, one note each, going up */
  const bs=bugs().concat([...$('main').querySelectorAll('.box .bug')]);
  bs.forEach((b,k)=>later(()=>{b.classList.add('happy');hop(b)},500+k*110));
  const t=Math.max(2600,dur('y'+R.n)+900,700+bs.length*110+900);
  $('next').hidden=false;later(()=>go(i+1),t+600);
}
function slowDown(){const s=$('slow');$('slowbug').innerHTML=BUGS.art(R.kind);s.hidden=false;
  setTimeout(()=>{s.hidden=true},3200)}

/* ----- Level 3: catch just the right number ----- */
function renderCatch(m,L,n){
  const spots=[];for(let k=0;k<10;k++)spots.push(k);
  m.innerHTML=`<div class="catchtop"><div class="target" id="target" aria-label="Catch ${n}">${numHTML(n)}<span class="tdots"></span></div>
      <h1 id="q">Catch <b>${n}</b> ${n===1?'bug':'bugs'}!</h1></div>
    <div class="catchrow"><div class="meadow">${spots.map(k=>`<div class="spot" style="--jx:${(rnd()-.5).toFixed(2)};--jy:${(rnd()-.5).toFixed(2)}">${bugHTML(k)}</div>`).join('')}</div>
    <div class="box" aria-label="Bug box">${spots.map(k=>`<div class="bslot"><span class="bn">${k+1}</span></div>`).join('')}</div></div>`;
  m.querySelectorAll('.bug').forEach((b,k)=>{b.style.setProperty('--d',(k*.37%1.9)+'s');b.onclick=()=>tapCatch(b)});
  R.ph='catch';
  later(()=>chain(R.together?['together','c'+n,'catchtap']:['c'+n,'catchtap']),300);
  guideCatch();idle(IDLE_ASK,promptCatch);
}
function boxBugs(){return [...$('main').querySelectorAll('.box .bug')]}
function meadowBugs(){return [...$('main').querySelectorAll('.meadow .bug')]}
function guideCatch(){$('main').querySelectorAll('.bug').forEach(b=>b.classList.remove('guide','extra'));$('donebtn').classList.remove('glow');
  if(R.ph!=='catch')return;const c=boxBugs().length;
  $('donebtn').hidden=c===0;                 /* Done shows once a bug is in the box, so a stray touch on an empty box can't count */
  if(R.together||R.guideOn){if(c<R.n){const b=meadowBugs()[0];if(b)b.classList.add('guide')}else if(c===R.n)$('donebtn').classList.add('glow')}
  if(R.wrongDone&&c>R.n)boxBugs().slice(R.n).forEach(b=>b.classList.add('extra'));
  /* Easier: the box shows how far to fill */
  $('main').querySelectorAll('.bslot').forEach((s,k)=>s.classList.toggle('goal',(easy||R.together)&&k<R.n));
  $('target').querySelector('.tdots').innerHTML=easy||R.together?dotsHTML(R.n):'';fit();
}
/* a long wait: first the goal is said again (no help); the next long wait guides him (logged "with help") */
function promptCatch(){if(R.ph!=='catch')return;R.prompts++;
  if(R.prompts>=2){R.guideOn=true;R.helped=true;R.why=R.why||'idle';guideCatch()}
  chain(R.prompts>=2&&boxBugs().length===R.n?['done']:['c'+R.n]);idle(IDLE_ASK+4000,promptCatch)}
/* move a bug between its spot and the box, with a little flight (FLIP) */
function fly(b,to){
  const a=b.getBoundingClientRect();to.appendChild(b);const z=b.getBoundingClientRect();
  if(calm||!b.animate)return;
  b.animate([{transform:`translate(${a.left-z.left}px,${a.top-z.top}px) scale(${a.width/z.width})`},{transform:`translate(${(a.left-z.left)/2}px,${(a.top-z.top)/2-unit()*8}px) scale(1.1)`},{transform:'none'}],{duration:420,easing:'cubic-bezier(.3,.7,.3,1)'});
}
function tapCatch(b){
  if(R.ph!=='catch')return;R.guideOn=false;
  if(b.closest('.box')){const home=$('main').querySelectorAll('.meadow .spot')[+b.dataset.k];fly(b,home);b.classList.remove('counted');
    R.lastCatch=Date.now();const c=boxBugs().length;try{SFX.plop()}catch(e){}if(c)speak('n'+c);else hush();relabel();guideCatch();idle(IDLE_ASK,promptCatch);return}
  const slot=[...$('main').querySelectorAll('.bslot')].find(s=>!s.querySelector('.bug'));if(!slot)return;
  fly(b,slot);b.classList.add('counted');R.lastCatch=Date.now();const c=boxBugs().length;relabel();hop(b);
  tone(c);speak('n'+c);guideCatch();idle(IDLE_ASK,promptCatch);
}
/* box bugs always fill from the first slot, so the box reads like a ten-frame */
function relabel(){const slots=[...$('main').querySelectorAll('.bslot')],bs=boxBugs();
  bs.forEach((b,k)=>{if(b.parentNode!==slots[k])slots[k].appendChild(b);b.querySelector('.badge').textContent=k+1})}
function checkDone(){
  if(R.ph!=='catch'||Date.now()-R.lastCatch<LOCK)return;const c=boxBugs().length;R.picks.push(c);
  if(c===R.n){$('donebtn').classList.remove('glow');return win(null)}
  try{SFX.oops()}catch(e){}
  if(R.wrongDone){R.helped=true;R.why=R.why||'wrong'}R.wrongDone=true;
  R.ph='model';clearTimeout(idleT);
  say(c>R.n?'Too many. We need '+R.n+'.':c===0?'Catch '+R.n+'.':'Not yet. We need '+R.n+'.',true);
  /* count the box with him, then say what we need */
  const bs=boxBugs();let t=0;
  if(c){bs.forEach((b,k)=>later(()=>{hop(b);tone(k+1);speak('n'+(k+1))},k*STEP));t=c*STEP+200;later(()=>chain(['have'+c,'need'+R.n]),t);t+=dur('have'+c)+dur('need'+R.n)+GAP+500}
  else{later(()=>speak('c'+R.n),0);t=dur('c'+R.n)+300}
  later(()=>{R.ph='catch';if(R.helped)R.guideOn=true;guideCatch();idle(IDLE_ASK,promptCatch)},t);
}

/* ---------- moving between rounds, the end of a level ---------- */
function go(k){
  clearTimers();hush();
  if(k<0){showPick();return}
  if(R&&R.ph!=='won'&&k>i){STORE.round(Object.assign({k:i,n:R.n,out:'skip',ms:Date.now()-R.t0,prompts:R.prompts,picks:R.picks},LV===0?l1Fields(true):{}));if(i>0)skipped.add(i)}
  if(k>=TOTAL){showDone();return}
  i=k;renderRound();SFX.whoosh();
}
/* the bug song: a short tune of our own, played on the engine's bell (the party: no confetti, no screen flash) */
function bugSong(){if(!sound)return;const N=[523,659,784,659,698,880,784,0,659,784,1047,988,880,784,1047];
  try{N.forEach((f,k)=>{if(f)bell(f,k*.2,.16)});[262,349,392,262].forEach((f,k)=>note(f,k*.8,.7,{type:'triangle',vol:.08}))}catch(e){}}
function showDone(){
  const L=LEVELS[LV];let first=0;for(let k=1;k<TOTAL;k++)if(done.has(k))first++;
  /* the goal is 80% of the scored rounds he played (a round the teacher skipped is left out), at least 4 rounds */
  let played=TOTAL-1-skipped.size,met=played>=4&&first>=Math.ceil(played*.8);
  /* Level 1: 4 or 5 of the 5 problems right meets the mark (a skipped problem is not right); the sitting is recorded */
  if(LV===0){played=TOTAL-1;met=first>=4;STORE.sitting(first)}
  screen('done');$('dtitle').textContent=L.name+' done!';
  let st='';for(let k=1;k<TOTAL;k++)st+=done.has(k)?`<img src="assets/star.png" alt="star" style="animation-delay:${k*.12}s">`:'<span class="nostar"></span>';
  $('dstars').innerHTML=st;
  const kinds=BUGS.KINDS;$('ddance').innerHTML=kinds.concat(kinds).map((kd,k)=>`<span class="dbug" style="--k:${k}">${BUGS.art(kd)}</span>`).join('');
  $('done').classList.toggle('met',met);
  $('drule').innerHTML=`<b>${first} of ${played}</b> right on the first try.`+(met?'<br>Bug party!':'<br>Good counting! Let\'s play again.');
  if(met){chain(['party','stars'+first],200);later(bugSong,dur('party')+400)}
  else{chain(['stars'+first,'good'],200);try{SFX.chime()}catch(e){}}
}
function showPick(){clearTimers();hush();screen('pick');later(()=>speak('pick'),250)}

/* ---------- Easier (teacher): more support this round; a round won with it is "with help" ---------- */
function setEasy(on){easy=on;$('easy').setAttribute('aria-pressed',String(on));if(!R)return;if(on)R.easyUsed=true;
  const L=LEVELS[LV];
  if(L.kind==='catch'){guideCatch();return}
  if(R.ph==='count'){R.guideOn=on;guide()}
  if(R.ph==='ask'){lastGlow();$('answers').querySelectorAll('.ans').forEach(c=>{if(!c.querySelector('.dots'))c.insertAdjacentHTML('beforeend',dotsHTML(+c.dataset.v))})}
}

/* ---------- scores page ---------- */
function showScores(sample){
  const ss=sample||STORE.sessions(),b=sample?{band:'A',run:0,bOpened:null,mastered:null}:STORE.band();
  const day=v=>v?new Date(v).toLocaleDateString():'not yet';
  $('snote').textContent=(sample?'Sample rows: nothing is saved on this device yet. ':'Saved on this device only. ')+
    `Level 1 now: ${b.band==='B'?'sets up to 5':'sets of 1 to 3'}. Sittings in a row at the mark (4 of 5 right): ${b.run} of 3. `+
    `Sets up to 5 opened: ${day(b.bOpened)}. Mastered up to 5: ${day(b.mastered)}.`;
  $('stable').innerHTML='<tr><th>Date</th><th>Level</th><th>First try</th><th>Rounds</th></tr>'+(ss.length?ss.slice(0,40).map(s=>{const d=new Date(s.at),m=STORE.sum(s);
    const rr=s.rounds.map(r=>`<span class="o ${r.out}" title="${r.out}">${r.n}</span>`).join('');
    return `<tr><td>${d.toLocaleDateString()} ${d.toLocaleTimeString([], {hour:'numeric',minute:'2-digit'})}</td><td>Level ${s.level}</td><td><b>${m.first}</b> of ${m.n}</td><td class="rr">${rr}</td></tr>`}).join(''):'<tr><td colspan="4">No games yet.</td></tr>');
  /* the newest Level 1 sitting, problem by problem (every "Touch a bug" reminder shows, right problems too) */
  const l1=ss.find(s=>s.level===1&&s.rounds.some(r=>'problem_right' in r)),yn=v=>v===true?'yes':v===false?'no':'-';
  const d=$('sdetail');d.hidden=!l1;
  if(l1)d.innerHTML='<tr><th>Round</th><th>Band</th><th>Bugs</th><th>Count right</th><th>Repeat touches</th><th>"Touch a bug" reminders</th><th>First pick</th><th>First pick right</th><th>Problem right</th><th>Outcome</th></tr>'+
    l1.rounds.map(r=>`<tr><td>${r.k+1}</td><td>${r.band==='B'?'up to 5':'1-3'}</td><td>${r.n}</td><td>${r.out==='together'?'-':yn(r.count_right)}</td><td>${r.repeat_touches}</td><td>${r.count_prompts}</td>`+
      `<td>${(r.picks&&r.picks.length?r.picks[0]:(r.out==='skip'?'-':r.n))}</td><td>${r.out==='together'?'-':yn(r.first_pick_right)}</td><td>${yn(r.problem_right)}</td><td><span class="o ${r.out}">${r.out}</span></td></tr>`).join('');
  screen('scores');
}
$('scsv').onclick=()=>{const b=new Blob([STORE.csv()],{type:'text/csv'}),a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='count-the-bugs-scores.csv';document.body.appendChild(a);a.click();a.remove()};

/* ---------- opening page ---------- */
$('startbtn').onclick=()=>{
  if(opened)return;opened=true;$('startbtn').disabled=true;const o=$('open');
  try{SFX.chime()}catch(e){}speak('open');
  showPick();o.classList.add('leave');
  setTimeout(()=>{o.hidden=true;o.classList.remove('leave');TFX.hide()},calm?0:220);
};

/* ---------- buttons and keys ---------- */
document.querySelectorAll('.lvcard').forEach(b=>b.onclick=()=>startLevel(+b.dataset.l));
document.querySelectorAll('.lvcard .art').forEach(a=>{const l=+a.dataset.art,kd=['ladybug','bee','butterfly'][l];
  a.innerHTML=l===0?`<span class="mini row">${[0,1,2].map(()=>`<span class="mb">${BUGS.art(kd)}</span>`).join('')}</span><span class="mnum">3</span>`
    :l===1?`<span class="mini ten">${[...Array(10)].map((_,k)=>`<span class="mb">${k<8?BUGS.art(kd):''}</span>`).join('')}</span><span class="mnum">8</span>`
    :`<span class="mini ten mbox">${[...Array(10)].map((_,k)=>`<span class="mb">${k<5?BUGS.art(kd):''}</span>`).join('')}</span><span class="mnum">5</span>`});
$('next').onclick=()=>go(i+1);
/* Teacher buttons (Easier, Skip, Sound, Back) work only with a press-and-hold of 0.8 s, so a stray touch by the student
   does nothing. A keyboard press works at once. */
function hold(el,fn){let t=0;const stop=()=>{clearTimeout(t);el.classList.remove('holding')};
  el.addEventListener('pointerdown',e=>{stop();void el.offsetWidth;el.classList.add('holding');t=setTimeout(()=>{stop();fn()},800)});
  ['pointerup','pointerleave','pointercancel'].forEach(ev=>el.addEventListener(ev,stop));
  el.addEventListener('click',e=>{if(e.detail===0)fn()})}
hold($('skip'),()=>go(i+1));
hold($('back'),()=>showPick());
hold($('easy'),()=>{setEasy(!easy);SFX.click()});
document.querySelectorAll('.snd').forEach(b=>hold(b,()=>{sound=!sound;document.querySelectorAll('.snd').forEach(x=>x.setAttribute('aria-pressed',String(sound)));if(!sound)hush();SFX.click()}));
$('donebtn').onclick=checkDone;
$('again').onclick=()=>startLevel(LV);
$('levels').onclick=()=>{showPick();SFX.whoosh()};
$('scoresbtn').onclick=()=>{showScores();SFX.click()};
$('scoresback').onclick=()=>{showPick();SFX.click()};
document.addEventListener('keydown',e=>{
  if(!$('open').hidden){if(e.key==='Enter'||e.key===' '){e.preventDefault();$('startbtn').click()}return}
  if($('game').hidden)return;
  if(e.key==='ArrowRight')go(i+1);
  if(e.key==='ArrowLeft')go(i-1);
});

/* ---------- start: the opening page, or straight to a level and round (?level=2&round=4, ?screen=pick) ---------- */
/* ---------- review hook: index.html#screen=S1 ... #screen=S11 opens that screen in its starting state (Level 1).
   Add &band=B for band B. These views save nothing; the student never sees this. ---------- */
const SAMPLE=()=>{const at=new Date(2027,0,1,9,30).toISOString(),r=(k,n,o)=>Object.assign({k,n,ms:9000,prompts:0,picks:[],why:''},o);
  const f=(k,n,o)=>r(k,n,Object.assign({out:'first',band:'A',set_size:n,touches:[],repeat_touches:0,count_prompts:0,count_right:true,first_pick_right:true,easier_used:false,skipped:false,problem_right:true,next_touch_after_wrong_touch_is_new:[]},o));
  return [{id:1,at,level:1,band:'A',sitting_no:1,rounds:[f(0,2,{out:'together',first_pick_right:null,problem_right:null}),f(1,1),f(2,3,{out:'help',why:'wrong',picks:[2],first_pick_right:false,problem_right:false}),
    f(3,2,{count_prompts:1,prompts:1}),f(4,3,{count_prompts:2,prompts:2}),f(5,1)]}]};
function countAllNow(){bugs().forEach(b=>{R.lastTap=0;tapCount(b)});clearTimers();hush();ask();clearTimers();hush();R.tAsk=0}
function hook(id,band){
  STORE.setReadonly(true);STORE.setBandOverride(band==='B'?'B':null);opened=true;
  const lv1=(round)=>{$('open').hidden=true;newLevel(0);screen('game');i=round;renderRound()};
  const wrongCard=()=>[...$('answers').querySelectorAll('.ans')].find(c=>+c.dataset.v!==R.n);
  switch(id){
    case 'S1':opened=false;screen('pick');showOpen();break;
    case 'S2':$('open').hidden=true;showPick();break;
    case 'S3':lv1(0);break;
    case 'S4':lv1(0);countAllNow();R.cardGlowed=true;rightCard().classList.add('hintglow');break;
    case 'S5':lv1(1);break;
    case 'S6':lv1(1);countAllNow();break;
    case 'S7':lv1(1);countAllNow();pick(wrongCard());break;
    case 'S8':lv1(1);countAllNow();pick(rightCard());break;
    case 'S9':lv1(1);countAllNow();fastWrong=2;R.tAsk=Date.now()-LOCK-50;pick(wrongCard());break;
    case 'S10':$('open').hidden=true;newLevel(0);i=TOTAL-1;R=null;[1,2,4,5].forEach(k=>done.add(k));showDone();break;
    case 'S11':$('open').hidden=true;{const ss=STORE.sessions();showScores(ss.length?null:SAMPLE())}break;
    default:return false}
  return true;
}
addEventListener('hashchange',()=>{if(/screen=S\d/.test(location.hash))location.reload()});
(function start(){
  const H=new URLSearchParams(location.hash.slice(1));
  if(H.get('screen')&&/^S\d+$/.test(H.get('screen'))&&hook(H.get('screen'),H.get('band')))return;
  const l=Number(Q.get('level')),r=Number(Q.get('round'));
  if(l>=1&&l<=3){opened=true;$('open').hidden=true;newLevel(l-1);screen('game');i=r>=1&&r<=TOTAL?r-1:0;renderRound();return}
  if(Q.get('screen')==='pick'){opened=true;$('open').hidden=true;showPick();return}
  if(Q.get('screen')==='scores'){opened=true;$('open').hidden=true;showScores();return}
  screen('pick');showOpen();
})();
