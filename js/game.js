/* Count the Bugs! The game's own screens and rules. The Fun Friday engine (js/ff-engine.js) gives the sounds, the tactile
   buttons, the flying star, the round stamps, the cheer line, the narrator and the bell sound; this file only calls
   them by name: $, i, easy, sound, done, calm, unit, SFX, bell, flyStar, say, stamps, speak, hush, showOpen, opened.
   Review pass 1 (12/01): no confetti and no game-show win (they flicker and dim the screen; nothing may flash, blink or dim the whole screen), counting
   notes on a major scale, answer choices stay silent, teacher buttons need a press-and-hold.
   How a round teaches (docs/DESIGN.md has the research behind each step):
     1. Count: he touches each bug once. Each touch says the next number, puts it over the bug and rings one note higher.
        A bug already counted only wiggles (one touch, one number).
     2. How many?: three numbers, far apart. Only his first pick can earn a star. A wrong pick: the game counts the bugs
        with him again, then the right number glows and he picks it (he always ends on the right answer).
     Level 3 turns it around: catch just the right number of bugs into the box, then touch Done.
   Level 1 (counting core, 12/02): sets of 1 to 3 first (band A), then up to 5 (band B). A problem is right only when
   the count and the how-many pick are both right; only then the jingle and the star. A touch on a bug already counted
   is a plain wrong sign. Every touch is recorded (js/store.js).
   Level 1 (12/02, second revision): the bugs wander calmly around the empty five-frame (js/field.js); a touch catches a
   bug (number, note, voice at once) and it darts into the next box. Wrong is plain and still: the soft "uh-oh" and gray,
   nothing shakes or turns red. A problem right on the first try ends with a bug party: a praise line, the bugs light up
   and dance to a short bell tune. */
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
let LV=0, plan=[], R=null, timers=[], fastWrong=0, lastPos=[], skipped=new Set(),stopDance=()=>{};
const later=(f,ms)=>{const t=setTimeout(f,ms);timers.push(t);return t};
function clearTimers(){stopDance();stopDance=()=>{};timers.forEach(clearTimeout);timers=[];chainT.forEach(clearTimeout);chainT=[]}

function screen(name){['pick','game','done','scores'].forEach(s=>$(s).hidden=s!==name);document.body.dataset.screen=name;if(name!=='game')FIELD.stop();fit()}
/* every screen sits inside the background's pale play patch; when a screen is too tall for it (a classroom TV, Level 2's
   two rows), the whole layout scales down a little so nothing scrolls. Screens that fit are left exactly as they are. */
const probe=document.createElement('div');probe.style.cssText='position:absolute;visibility:hidden;width:calc(var(--u)*100);height:0';document.body.appendChild(probe);
function fit(){const de=document.documentElement;de.style.removeProperty('--u');if(!$('game').hidden&&LV===0){fitLevel1();return}const base=probe.offsetWidth/100;let u=base;
  for(let k=0;k<5;k++){const r=de.scrollHeight/innerHeight;if(r<=1.001)break;u=u/r*.995;de.style.setProperty('--u',u+'px')}}
/* Level 1 uses the approved patch-top layout. Only the play area scales on wider tablets. */
function fitLevel1(){
  const game=$('game'),m=$('main'),base=Math.min(innerHeight*.01,innerWidth*.005625),py=Math.max(0,innerHeight/2-378*Math.max(innerWidth/1920,innerHeight/1080));
  game.style.setProperty('--play-u',base+'px');
  const next=$('next'),wasHidden=next.hidden;next.hidden=false;
  const half=parseFloat(getComputedStyle(next).height)/2;next.hidden=wasHidden;
  const foot=.85*base+half*1.08*.95; /* live press sink, squash and the nudge's fullest size */
  const scale=innerWidth/innerHeight>4/3?Math.min(1,(innerHeight-36-py)/(103*base+foot)):1;
  const u=base*scale;game.style.setProperty('--play-u',u+'px');game.dataset.playScale=scale.toFixed(6);
  game.style.setProperty('--footer-y',Math.min(103*u,innerHeight-36-py-foot*scale)+'px');
  next.hidden=false;const ns=getComputedStyle(next);next.style.marginLeft=(-parseFloat(ns.width)/2)+'px';next.style.marginTop=(-parseFloat(ns.height)/2)+'px';next.hidden=wasHidden;
  const wander=document.querySelector('.wfield');if(wander)wander.style.setProperty('--u',u+'px');
  /* Reserve the together pill in every round, then place the stamps beside it at 1.3 times their live size. */
  const together=$('together'),hidden=together.hidden;together.hidden=false;
  const pill=together.getBoundingClientRect(),tr=game.querySelector('.corner.tr').getBoundingClientRect();together.hidden=hidden;
  const stampsEl=$('stamps'),live=Math.max(18,Math.min(52,base*4)),clear=base*16/5.76;
  const leftGap=Math.max(clear,base*3.2),factor=Math.min(1.3,(tr.left-clear-pill.right-leftGap)/(6*live+5*base));
  stampsEl.style.setProperty('--stamp-scale',Math.max(1,factor));stampsEl.style.left=(pill.right+leftGap)+'px';
  stampsEl.style.top=((pill.top+pill.bottom)/2)+'px';
  /* A caught bug keeps hopping after its hop ends, so its resting body has no bob or rotation.
     Use the divider-free fifth box for one common badge line; the other four have slightly more clearance. */
  const ss=slots();if(!ss.length)return;const r=ss[4].getBoundingClientRect(),st=getComputedStyle(ss[4]),pad=parseFloat(st.paddingLeft);
  const bw=(r.width-2*pad)*.88,bh=(r.height-2*pad)*.88,B=Math.min(bw,bh);
  const artTop=r.top+pad+(r.height-2*pad)*.06+bh/2-.475*B;
  const gap=innerWidth===1024&&innerHeight===768?22:3.8*u;
  m.style.setProperty('--badge-rise',(r.top-artTop+gap)+'px');
  ss.forEach(slot=>{const b=slot.querySelector('.bug'),g=slot.querySelector('.party-glow');if(!b||!g)return;
    const bs=getComputedStyle(b),ss=getComputedStyle(slot),w=parseFloat(bs.width),h=parseFloat(bs.height);
    g.style.width=w*2.16+'px';g.style.height=h*2.16+'px';
    g.style.left=(parseFloat(ss.paddingLeft)+w/2)+'px';g.style.top=(parseFloat(ss.paddingTop)+h/2)+'px'});
}
addEventListener('resize',()=>fit());
if(document.fonts)document.fonts.ready.then(()=>{if(LV===0&&!$('game').hidden)fit()});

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
  clearTimers();hush();FIELD.stop();const L=LEVELS[LV],n=plan[i],together=i===0;
  let kind=BUGS.KINDS[(i+Math.floor(rnd()*4))%4];
  if(LV===0){const ks=BUGS.KINDS.filter(k=>k!==prevKind);kind=ks[Math.floor(rnd()*ks.length)];prevKind=kind}   /* Level 1: the kind changes every problem */
  R={n,together,count:0,ph:L.kind,helped:false,wrongDone:false,prompts:0,t0:Date.now(),tAsk:0,kind,picks:[],why:'',lastTap:0,lastCatch:0,last:null,easyUsed:false,
     touches:[],repeats:0,countPrompts:0,cardGlowed:false,saidCountedAt:0};
  $('lvl').textContent=L.name;$('together').hidden=!together;
  $('next').hidden=true;$('donebtn').hidden=true;$('donebtn').classList.remove('glow');
  easy=false;$('easy').setAttribute('aria-pressed','false');
  $('game').classList.toggle('l1-layout',LV===0);
  if(LV!==0){$('stamps').removeAttribute('style');$('next').style.marginLeft='';$('next').style.marginTop=''}
  say('');$('cheer').classList.remove('dim');stamps();$('lvlph').textContent=L.name;
  const m=$('main');m.className='l'+(LV+1)+(together?' together-on':'');
  if(L.kind==='count')renderCount(m,L,n);else renderCatch(m,L,n);
  m.classList.remove('enter');void m.offsetWidth;m.classList.add('enter');fit();
}
function bugHTML(k){return `<button class="bug" data-k="${k}" aria-label="bug"><span class="bug-body">${BUGS.art(R.kind)}</span><span class="badge" aria-hidden="true"></span></button>`}

/* ----- Levels 1 and 2: count, then how many ----- */
function renderCount(m,L,n){
  if(LV===0)return renderCount1(m,L,n);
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
/* Level 1: the frame starts empty; the bugs drop in softly at scattered places around it and wander (js/field.js) */
function renderCount1(m,L,n){
  let slots='';for(let k=0;k<L.cap;k++)slots+=`<div class="slot" style="--i:${k}"></div>`;
  m.innerHTML=`<h1 id="q">Count the <b>bugs</b>!</h1>
    <div class="field"><div class="frame rows1">${slots}</div></div>
    <div class="answers" id="answers" aria-label="How many?"></div>`;
  fitLevel1();
  const els=[...Array(n)].map((_,k)=>{const d=document.createElement('div');d.innerHTML=bugHTML(k);d.querySelector('.badge').remove();return d.firstChild});
  FIELD.start(els,m.querySelector('.frame'),$('q'),rnd);fitLevel1();
  later(()=>speak(R.together?'together':'count'),300);
  if(R.together)later(()=>{speak('count');guide()},300+dur('together')+GAP);
  else guide();
  idle(IDLE_COUNT,promptCount);
}
function bugs(){return [...$('main').querySelectorAll('.field .bug')]}
function slots(){return [...$('main').querySelectorAll('.frame .slot')]}
function badgeFor(b){return LV===0?b.parentNode.querySelector('.badge'):b.querySelector('.badge')}
function nextSlot(){return slots().find(s=>!s.querySelector('.bug'))}
function nextBug(){if(LV===0){const g=FIELD.wandering().find(it=>it.el.classList.contains('guide'));return g&&g.el}
  return bugs().find(b=>!b.classList.contains('counted'))}
/* Level 1: the bug with the halo is the wandering bug nearest the frame's next empty box; it stands still and bobs */
function guideBug(){const s=nextSlot();if(!s)return null;const r=s.getBoundingClientRect(),cx=(r.left+r.right)/2,cy=(r.top+r.bottom)/2;
  let best=null,bd=1e9;FIELD.wandering().forEach(it=>{const d=Math.hypot(it.x-cx,it.y-cy);if(d<bd){bd=d;best=it}});return best}
/* the next bug to touch glows softly: always in "Do it together", after a long wait, or with Easier */
function guide(){
  if(LV===0){FIELD.items().forEach(it=>{it.el.classList.remove('guide');it.still=false});if(R.ph!=='count')return;
    if(R.together||easy||R.guideOn){const g=guideBug();if(g){g.el.classList.add('guide');g.still=true}}return}
  bugs().forEach(b=>b.classList.remove('guide'));if(R.ph!=='count')return;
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
/* Level 1: catching a bug. At the touch: the next number in a blue badge, the note one step higher, the number said;
   then the bug darts into the frame's first empty box (0.42 s, the Level 3 arc) and hops there. */
function catchBug(it){
  const now=Date.now();
  if(now-R.lastTap<250)return;                         /* a touch on a new bug within 0.25 s of the last counted touch counts once */
  const slot=nextSlot();if(!slot)return;
  const b=it.el;R.lastTap=now;R.last=b;R.count++;
  R.touches.push({place:R.count,repeat:false,s:(now-R.t0)/1000});
  b.classList.remove('guide','wig');b.classList.add('counted');
  const badge=document.createElement('span');badge.className='badge';badge.setAttribute('aria-hidden','true');badge.textContent=R.count;slot.appendChild(badge);
  tone(R.count);speak('n'+R.count);
  it.caught=true;it.flying=true;it.still=false;
  dart(b,slot,()=>{it.flying=false;hop(b)});
  R.guideOn=false;
  if(R.count>=R.n){R.ph='wait';clearTimeout(idleT);later(ask,(calm?0:420)+900)}else{guide();idle(IDLE_COUNT,promptCount)}
}
function dart(b,slot,end){
  const a=b.getBoundingClientRect();
  b.classList.remove('wbug');b.style.transform='';b.style.width='';b.style.height='';b.classList.add('caught');slot.appendChild(b);
  const z=b.getBoundingClientRect();
  if(calm||!b.animate||!z.width){end();return}
  const dx=a.left-z.left,dy=a.top-z.top;b.style.zIndex=6;
  const an=b.animate([{transform:`translate(${dx}px,${dy}px) scale(${a.width/z.width})`},{transform:`translate(${dx/2}px,${dy/2-innerHeight*.08}px) scale(1.1)`},{transform:'none'}],{duration:420,easing:'cubic-bezier(.3,.7,.3,1)'});
  an.onfinish=()=>{b.style.zIndex='';end()};
}
/* Level 1: a touch on a bug already in the frame while bugs are left is a plain wrong sign: no new number; the bug and
   its badge go gray and still for 1.2 s, then their colour comes back; the soft "uh-oh"; "You counted that one."
   (the voice at most once in 3 s). */
function repeatTouch(b){
  const now=Date.now();
  const badge=badgeFor(b);b.classList.add('wgray');badge.classList.add('wgray');clearTimeout(b._gray);
  b._gray=setTimeout(()=>{b.classList.remove('wgray');badge.classList.remove('wgray')},1500);
  try{SFX.oops()}catch(e){}
  if(now-R.saidCountedAt>=3000){R.saidCountedAt=now;speak('counted')}
  R.repeats++;R.touches.push({place:+(badgeFor(b).textContent)||0,repeat:true,s:(now-R.t0)/1000});
}
/* Level 1: who takes a touch. A wandering bug (its drawn size plus 30 percent, where it is at that moment) takes it
   over anything under it, a button too, and a hold does not start; a bug in flight takes it and nothing happens; a bug in
   the frame is hit on its drawn size only, and is a repeat touch only while bugs are left. After the last bug is
   touched, a touch on a bug does nothing. */
let swallowClick=0;
addEventListener('pointerdown',e=>{
  if(LV!==0||!R||$('game').hidden||!$('slow').hidden||!$('open').hidden)return;
  const x=e.clientX,y=e.clientY;let took=false;
  const it=FIELD.hit(x,y);
  if(it){took=true;if(!it.flying&&!it.caught&&R.ph==='count')catchBug(it)}
  else{const fb=bugs().find(b=>{if(b.classList.contains('caught')&&b.getAnimations&&b.getAnimations().length)return false;const r=b.getBoundingClientRect();return x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom});
    if(fb){took=true;if(R.ph==='count')repeatTouch(fb)}}
  if(took){e.preventDefault();e.stopImmediatePropagation();swallowClick=Date.now()+700}
},true);
addEventListener('click',e=>{if(swallowClick&&Date.now()<swallowClick){swallowClick=0;e.preventDefault();e.stopImmediatePropagation()}},true);
/* the Level 1 record of one problem */
function l1Fields(skip){
  const t=R.touches,after=[];t.forEach((x,k)=>{if(x.repeat){const nx=t.slice(k+1).find(()=>true);after.push(nx?!nx.repeat:null)}});
  const countRight=R.count>=R.n&&R.repeats===0,firstPick=!skip&&R.ph==='won'&&R.picks.length===0&&!R.cardGlowed;
  return {band:BAND,set_size:R.n,bug_kind:R.kind,touches:t.map(x=>({place:x.place,repeat:x.repeat,s:+x.s.toFixed(2)})),repeat_touches:R.repeats,
    count_prompts:R.countPrompts,count_right:countRight,first_pick_right:firstPick,easier_used:!!R.easyUsed,skipped:!!skip,
    problem_right:R.together?null:(!skip&&countRight&&firstPick&&!R.easyUsed),next_touch_after_wrong_touch_is_new:after,motion:calm?'still':'moving'};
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
/* Answer choices stay silent and appear together. The idle clock starts when the cards appear. */
function readChoices(){speak('howmany')}
function rightCard(){return $('answers').querySelector(`.ans[data-v="${R.n}"]`)}
/* the big number sits on the bug he touched last (that number tells how many), whatever order he counted in */
function lastGlow(){const b=R.last||bugs().filter(x=>x.classList.contains('counted')).pop();if(b){b.classList.remove('fade');b.classList.add('last');if(LV===0)badgeFor(b).classList.add('last')}}
function promptAsk(){if(R.ph!=='ask')return;R.prompts++;
  if(!R.asked2){R.asked2=true;readChoices();idle(IDLE_ASK+4000,promptAsk);return}
  R.helped=true;R.why=R.why||'idle';lastGlow();R.cardGlowed=true;rightCard().classList.add('hintglow');speak('howmany')}
function pick(c){
  if(R.ph!=='ask'||c.classList.contains('no'))return;
  if(Date.now()-R.tAsk<LOCK)return;                      /* a card that just appeared under a finger does not count */
  const v=+c.dataset.v;
  if(v===R.n)return win(c);
  if(LV===0)return wrong1(c,v);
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
/* Level 1 wrong pick: plain and still. The picked card turns gray and is out; the bugs and badges in the frame turn gray
   and stop (the last number stops pulsing); the soft "uh-oh"; "Let's count again." in dark gray; the voice says
   "You picked 2. Let's count again." The gray holds until that line has ended (1 s at least); then the colour comes
   back and the game counts the bugs in the frame left to right, badge and number word only; the last number pulses,
   the other wrong card fades, the right card glows and the question comes again. */
function wrong1(c,v){
  R.picks.push(v);R.helped=true;R.why=R.why||'wrong';c.classList.add('no');try{SFX.oops()}catch(e){}
  say("Let's count again.");$('cheer').classList.add('dim');
  const slow=!R.together&&Date.now()-R.tAsk<FAST&&++fastWrong>=3;if(slow){fastWrong=0;slowDown()}
  R.ph='model';clearTimeout(idleT);clearTimers();
  const fr=$('main').querySelector('.frame');fr.classList.add('wgray');
  const t0=Math.max(1000,chain((slow?['slow']:[]).concat(['picked'+v,'again']))-GAP+100);
  const bs=bugs();
  later(()=>{fr.classList.remove('wgray');bs.forEach(b=>{b.classList.remove('counted','last','fade');badgeFor(b).classList.remove('last');badgeFor(b).textContent=''})},t0);
  bs.forEach((b,k)=>later(()=>{b.classList.add('counted');badgeFor(b).textContent=k+1;speak('n'+(k+1))},t0+400+k*STEP));
  later(()=>recountEnd(bs),t0+400+bs.length*STEP+200);
}
function recountEnd(bs){R.last=bs[bs.length-1];lastGlow();R.ph='ask';R.tAsk=Date.now();
  $('answers').querySelectorAll('.ans').forEach(x=>{if(+x.dataset.v!==R.n&&!x.classList.contains('no'))x.classList.add('soft')});
  R.cardGlowed=true;rightCard().classList.add('hintglow');speak('howmany')}
function outcome(){if(R.easyUsed)R.why=R.why||'easier';return R.together?'together':R.helped||R.easyUsed?'help':R.wrongDone?'fixed':'first'}
function win(c){
  R.ph='won';clearTimeout(idleT);const out=outcome();
  if(c){c.classList.remove('hintglow');c.classList.add('yes')}
  $('answers')&&$('answers').querySelectorAll('.ans').forEach(x=>{if(x!==c)x.classList.add('rest')});
  const l1=LV===0?l1Fields(false):null;
  STORE.round(Object.assign({k:i,n:R.n,out,ms:Date.now()-R.t0,prompts:R.prompts,picks:R.picks,why:out==='help'?R.why:''},l1||{}));
  if(l1&&l1.problem_right){R.party=partyPlan();rewardVoice('y'+R.n)}else speak('y'+R.n);
  /* the star and the jingle only for a whole right problem (Level 1: the count and the first pick both right) */
  $('cheer').classList.remove('dim');
  if(l1?l1.problem_right:out==='first'){done.add(i);say('Yes! '+R.n+(R.n===1?' bug!':' bugs!'));if(l1)rewardJingle();else jingle();flyStar(c||$('target')||$('main'),i);if(l1)return party()}
  else{try{bell(784,0,.14)}catch(e){}say(R.together?'We did it together!':'That\'s it! '+R.n+(R.n===1?' bug.':' bugs.'));stamps()}
  /* Level 1 help ending: no wave, the bugs just bob */
  if(l1&&!R.together){$('next').hidden=false;later(()=>go(i+1),Math.max(2600,dur('y'+R.n)+900)+600);return}
  /* the bugs do a little wave, one note each, going up */
  const bs=bugs().concat([...$('main').querySelectorAll('.box .bug')]);
  bs.forEach((b,k)=>later(()=>{b.classList.add('happy');hop(b)},500+k*110));
  const t=Math.max(2600,dur('y'+R.n)+900,700+bs.length*110+900);
  $('next').hidden=false;later(()=>go(i+1),t+600);
}
/* Level 1 bug party, after every problem right on the first try: after "Yes! 3 bugs!" one praise line (never the same
   one twice in a row), then the bugs in the frame light up one after another (0.15 s apart, a steady warm glow) and
   dance in their boxes to a short bell tune (about 2.5 s). Then the glows fade, Next appears, and the next problem
   comes by itself about 1 s later. With Reduce Motion: the glows come on and stay, no dance, the tune plays. */
let lastPraise='',lastTune=-1,lastShimmer=-1;
const TUNES=[[0,4,7,12,7,4,7,12],[0,2,4,7,4,2,4,0,7],[7,4,0,4,7,9,7,12],[0,0,7,7,9,9,7,4,0]];
const KEYS=[523.25,587.33,659.25],SHIMMERS=[[12,16,19],[7,12,16,19],[12,14,19,24]];
function partyPlan(){let tune,shimmer;do{tune=Math.floor(Math.random()*TUNES.length)}while(tune===lastTune);
  do{shimmer=Math.floor(Math.random()*SHIMMERS.length)}while(shimmer===lastShimmer);
  lastTune=tune;lastShimmer=shimmer;return {base:KEYS[Math.floor(Math.random()*KEYS.length)],tune,shimmer,events:[]}}
/* Existing reward bells keep the live engine route, including its master, echo and compressor.
   Only the new tings and shimmer use direct partials at .118; their .146-.155 peaks are about half a counting note.
   Final output and speaker loudness still need the device play test. */
function rewardBell(name,f,at,gain){
  const c=ac();if(!c)return;const t=c.currentTime+at;
  try{if(name==='jingle'||name==='tune')bell(f,at,gain);
  else [[1,1,.9],[2,.35,.45],[3.01,.14,.25]].forEach(([ratio,v,len])=>{
    const osc=c.createOscillator(),g=c.createGain();osc.type='sine';osc.frequency.setValueAtTime(f*ratio,t);
    g.gain.setValueAtTime(.0000001,t);g.gain.exponentialRampToValueAtTime(gain*v,t+.012);g.gain.exponentialRampToValueAtTime(.0000001,t+len);
    osc.connect(g);g.connect(c.destination);osc.start(t);osc.stop(t+len+.05);
  });R.party.events.push({name,frequency:f,at:t,gain})}catch(e){}
}
function rewardVoice(id){
  hush();if(VOICE_OFF||!sound)return;const tok=vtok,c=ac(),p=R.party;
  const fallback=()=>{if(tok!==vtok)return;try{const u=new SpeechSynthesisUtterance(LINES[id]);if(bestVoice)u.voice=bestVoice;u.lang='en-US';u.rate=.9;u.volume=1;speechSynthesis.speak(u);p.events.push({name:'voice',id,gain:1,fallback:true})}catch(e){}};
  if(!c){fallback();return}
  vload(id).then(b=>{if(tok!==vtok)return;if(!b){fallback();return}
    const src=c.createBufferSource();src.buffer=b;src.connect(c.destination);src.start();vsrc=src;
    p.events.push({name:'voice',id,at:c.currentTime,gain:1});
  });
}
function rewardJingle(){[523,659,784,1047].forEach((f,k)=>rewardBell('jingle',f,k*.11,.18));rewardBell('jingle',1319,.48,.12)}
function partyTune(){const p=R.party,T=TUNES[p.tune];T.forEach((s,j)=>rewardBell('tune',p.base*Math.pow(2,s/12),j*2.4/T.length,.15));return 2400}
function partyGlows(bs){return bs.map(b=>{let g=b.parentNode.querySelector('.party-glow');if(!g){g=document.createElement('span');g.className='party-glow';g.setAttribute('aria-hidden','true');b.parentNode.prepend(g)}return g})}
function startParty(bs,allOn){
  const glows=partyGlows(bs);fitLevel1();
  if(!calm)stopDance=BUGS.dance(bs,()=>parseFloat(getComputedStyle($('main')).getPropertyValue('--u')),glows);
  bs.forEach((b,k)=>{const on=()=>{b.classList.add('pglow');glows[k].classList.add('on','lit');if(!allOn)rewardBell('ting',R.party.base*Math.pow(2,[12,14,16,17,19][k]/12),0,.118)};
    if(allOn||k===0)on();else later(on,k*150)});
}
function party(){
  const ps=['praise1','praise2','praise3'].filter(p=>p!==lastPraise),pr=ps[Math.floor(Math.random()*ps.length)];lastPraise=pr;
  const tp=dur('y'+R.n)+GAP;later(()=>rewardVoice(pr),tp);
  const ts=tp+dur(pr)+300,bs=bugs();
  later(()=>{partyTune();startParty(bs,false)},ts);
  later(()=>{bs.forEach(b=>{b.classList.remove('pglow');b.parentNode.querySelector('.party-glow').classList.remove('on')});
    SHIMMERS[R.party.shimmer].forEach((s,k)=>rewardBell('shimmer',R.party.base*Math.pow(2,s/12),k*.07,.118));$('next').hidden=false},ts+2500);
  /* Keep the live problem clock: next is 1 s after fade START (0.4 s after its 0.6 s fade). */
  later(()=>go(i+1),ts+3500);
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
  if(l1)d.innerHTML='<tr><th>Round</th><th>Band</th><th>Bugs</th><th>Motion</th><th>Count right</th><th>Repeat touches</th><th>"Touch a bug" reminders</th><th>First pick</th><th>First pick right</th><th>Problem right</th><th>Outcome</th></tr>'+
    l1.rounds.map(r=>`<tr><td>${r.k+1}</td><td>${r.band==='B'?'up to 5':'1-3'}</td><td>${r.n}</td><td>${r.motion||'-'}</td><td>${r.out==='together'?'-':yn(r.count_right)}</td><td>${r.repeat_touches}</td><td>${r.count_prompts}</td>`+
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
/* Teacher buttons (Easier, Skip, Sound, Back) work only with a press-and-hold of 0.5 s (a pale fill rises while held), so a stray touch by the student
   does nothing. A keyboard press works at once. */
function hold(el,fn){let t=0;const stop=()=>{clearTimeout(t);el.classList.remove('holding')};
  el.addEventListener('pointerdown',e=>{stop();void el.offsetWidth;el.classList.add('holding');t=setTimeout(()=>{stop();fn()},500)});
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
  const f=(k,n,o)=>r(k,n,Object.assign({out:'first',band:'A',set_size:n,touches:[],repeat_touches:0,count_prompts:0,count_right:true,first_pick_right:true,easier_used:false,skipped:false,problem_right:true,next_touch_after_wrong_touch_is_new:[],motion:'moving'},o));
  return [{id:1,at,level:1,band:'A',sitting_no:1,rounds:[f(0,2,{out:'together',first_pick_right:null,problem_right:null}),f(1,1),f(2,3,{out:'help',why:'wrong',picks:[2],first_pick_right:false,problem_right:false}),
    f(3,2,{count_prompts:1,prompts:1}),f(4,3,{count_prompts:2,prompts:2}),f(5,1)]}]};
function countAllNow(){
  if(LV===0){FIELD.wandering().slice().forEach(it=>{R.lastTap=0;catchBug(it)});FIELD.items().forEach(it=>{it.flying=false});
    bugs().forEach(b=>{b.getAnimations&&b.getAnimations().forEach(x=>x.finish())})}
  else bugs().forEach(b=>{R.lastTap=0;tapCount(b)});
  clearTimers();hush();ask();clearTimers();hush();R.tAsk=0}
/* S7: the recount finished, the right card glowing */
function recountNow(){clearTimers();hush();const fr=$('main').querySelector('.frame');fr.classList.remove('wgray');const bs=bugs();
  bs.forEach((b,k)=>{b.classList.remove('last');b.classList.add('counted');badgeFor(b).classList.remove('last');badgeFor(b).textContent=k+1});recountEnd(bs);clearTimers();hush()}
/* S8: the party with every glow on */
function partyNow(){clearTimers();hush();startParty(bugs(),true)}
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
    case 'S7':lv1(1);countAllNow();pick(wrongCard());recountNow();break;
    case 'S8':lv1(1);countAllNow();pick(rightCard());partyNow();break;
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
