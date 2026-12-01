/* Count the Bugs! The game's own screens and rules. The Fun Friday engine (js/ff-engine.js) gives the sounds, the tactile
   buttons, the flying star, the round stamps, the cheer line, the narrator and the bell sound; this file only calls
   them by name: $, i, easy, sound, done, calm, unit, SFX, bell, note, flyStar, say, stamps, speak, hush, showOpen, opened.
   No confetti and no game-show win (they flicker and dim the screen; the student's seizure plan).

   The round plays like N2Y's "Bug Catcher" (the game the student loved, 12/01/2026), made for his hands and his goal:
     "Catch 7 ladybugs." The number stays on the bug box's sign all round. Three kinds of bugs sit on the grass (Level 1:
     one kind). He TAPS a bug of the asked kind (no dragging) and one flies into the clear catcher; the voice says the
     count and it rings one note higher. Inside, the bugs line up in two rows of 5, so they are easy to count.
     A tap on another kind: that bug wiggles, "That's a bee. Catch the ladybugs."
   How a round ends (LEVELS[].end):
     'ask'  (Levels 1-2): like N2Y, the round stops by itself at the number. Then "How many bugs?" with 3 numbers: only his
            first pick earns a star. A wrong pick: the game counts the bugs in the catcher with him, then the right
            number glows and he picks it.
     'self' (Level 3): he touches Done when he thinks he has them all. Too many or too few:
            the game counts with him, "You have 8. We need 7." He can tap a bug in the catcher to let it go.
   docs/DESIGN.md has the research behind each step. */
const Q=new URLSearchParams(location.search);
/* names of the bugs, and where the 10 bugs stand in the box (from BUGS.BOX: feet x,y and size in the box's 640 x 460
   picture; back row 1-5 smaller, front row 6-10), as % of the box: [left, top, width] */
BUGS.name=(k,n)=>n===1?k:k==='butterfly'?'butterflies':k+'s';
BUGS.SPOTS=BUGS.BOX.spots.map(s=>[(s.x-.52*s.size)/6.4,(s.y-.9*s.size)/4.6,s.size/6.4]);
const SIGN=BUGS.BOX.sign;
$("yard").innerHTML=BUGS.scene();
const TOTAL=6;                                   /* rounds in a level: round 1 is "Do it together", then 5 scored */
const IDLE=9000, STEP=760, LOCK=350, FAST=1500;
const LEVELS=[
  {name:'Level 1',kinds:1,end:'ask', dots:true, together:3,pool:[1,2,3,4,5]},
  {name:'Level 2',kinds:3,end:'ask', dots:false,together:6,pool:[6,7,8,9,10,4,5]},
  {name:'Level 3',kinds:3,end:'self',dots:false,together:4,pool:[3,5,6,7,8,9]},
  /* Level 4, "Add the bugs" (an addition-to-20 goal): catch a bugs, then b more of another kind, "a plus b, how many in
     all?". Two bug boxes = two ten-frames. Sums 15 and 17 come up in every game (numbers still being learned). */
  {name:'Level 4',kinds:2,end:'ask',add:true,dots:false,together:[4,3],
   pool:[[8,7],[9,6],[10,5],[7,8],[6,9],[9,8],[10,7],[8,9],[6,4],[7,5],[9,3],[10,4],[8,5],[6,6],[5,7],[9,9],[10,6]]}
];
const ADDMAX=20;
const VDUR=(window.WARMUP_VOICE&&window.WARMUP_VOICE.dur)||{};
function dur(id){return Math.round(((VDUR[id]||(LINES[id]||'').length*.075+.5))*1000)}
/* say a few lines one after another */
let chainT=[];
function chain(ids,first){chainT.forEach(clearTimeout);chainT=[];let t=first||0;ids.forEach(id=>{chainT.push(setTimeout(()=>speak(id),t));t+=dur(id)+250});return t}
/* counting notes go up a major scale (C D E F G A B C D E), so 8 lands on the home note */
const SCALE=[523,587,659,698,784,880,988,1047,1175,1319];
/* 11-20 (Level 4, the second bug box) go up the same scale an octave lower */
function tone(n){if(!sound)return;const f=n>10?SCALE[Math.min(9,n-11)]/2:SCALE[Math.max(0,n-1)];try{bell(f,0,.2);bell(f*2,.05,.05)}catch(e){}}
function jingle(){if(!sound)return;try{[523,659,784,1047].forEach((f,k)=>bell(f,k*.11,.18));bell(1319,.48,.12)}catch(e){}}

/* random numbers: ?seed=3 gives the same game every time (for tests) */
let seed=Number(Q.get('seed'))||0;
function rnd(){if(!seed)return Math.random();seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}
const shuffle=a=>{a=a.slice();for(let k=a.length-1;k>0;k--){const j=Math.floor(rnd()*(k+1));[a[k],a[j]]=[a[j],a[k]]}return a};

/* ---------- state ---------- */
let LV=0, plan=[], R=null, timers=[], fastWrong=0, lastPos=[], skipped=new Set();
const later=(f,ms)=>{const t=setTimeout(f,ms);timers.push(t);return t};
function clearTimers(){timers.forEach(clearTimeout);timers=[];chainT.forEach(clearTimeout);chainT=[]}
function screen(name){['pick','game','done','scores'].forEach(s=>$(s).hidden=s!==name);document.body.dataset.screen=name}

function newLevel(l){
  LV=l;const L=LEVELS[l];
  /* 5 scored numbers, shuffled every game (N2Y's order never changes), never the same twice in a row */
  let nums=shuffle(L.pool).slice(0,5);
  if(L.add){const hard=shuffle(L.pool.filter(([a,b])=>a+b===15||a+b===17)),rest=shuffle(L.pool.filter(([a,b])=>a+b!==15&&a+b!==17));
    nums=shuffle([hard.find(([a,b])=>a+b===15),hard.find(([a,b])=>a+b===17)].concat(rest.slice(0,3)))}
  plan=[L.together].concat(nums);if(!L.add)for(let k=1;k<plan.length;k++)if(plan[k]===plan[k-1]){const j=(k+1)%plan.length||1;[plan[k],plan[j]]=[plan[j],plan[k]]}
  /* the kind to catch changes every round */
  let kinds=[];while(kinds.length<TOTAL)kinds=kinds.concat(shuffle(BUGS.KINDS));
  for(let k=1;k<TOTAL;k++)if(kinds[k]===kinds[k-1]){kinds[k]=BUGS.KINDS.find(x=>x!==kinds[k-1]&&x!==kinds[k+1])}
  plan=plan.map((n,k)=>Array.isArray(n)?{a:n[0],b:n[1],n:n[0]+n[1],kind:kinds[k],kind2:shuffle(BUGS.KINDS.filter(x=>x!==kinds[k]))[0]}:{n,kind:kinds[k]});
  done=new Set();skipped=new Set();i=0;fastWrong=0;lastPos=[];
  STORE.start(l);
}
function startLevel(l){newLevel(l);screen('game');renderRound();SFX.whoosh()}

/* ---------- a round ---------- */
function renderRound(){
  clearTimers();hush();const L=LEVELS[LV],{n,kind,a,b,kind2}=plan[i],together=i===0;
  R={n,kind,a,b,kind2,together,count:0,ph:'catch',helped:false,wrongDone:false,prompts:0,t0:Date.now(),tAsk:0,picks:[],why:'',wrongKind:0,lastTap:0,lastCatch:0,easyUsed:false,guideOn:false,saidKind:0};
  $('lvl').textContent=L.name;$('together').hidden=!together;
  $('next').hidden=true;$('donebtn').hidden=true;
  easy=false;$('easy').setAttribute('aria-pressed','false');
  say('');stamps();
  /* the bugs on the grass: the asked kind plus (Levels 2-3) two other kinds, in a new order every round */
  const others=L.add?[kind2]:shuffle(BUGS.KINDS.filter(k=>k!==kind)).slice(0,L.kinds-1);
  const srcs=shuffle([kind].concat(others));
  const m=$('main');m.className='l'+(LV+1)+(together?' together-on':'')+' kinds'+L.kinds;
  m.innerHTML=`<h1 id="q">${L.add?`<b>${a}</b> ${BUGS.name(kind,a)} + <b>${b}</b> ${BUGS.name(kind2,b)}`:`Catch <b>${n}</b> ${BUGS.name(kind,n)}!`}</h1>
    <div class="stage" id="stage">
      <div class="sources" id="sources">${srcs.map((k,j)=>`<button class="src grounded" data-kind="${k}" style="--i:${j}" aria-label="${BUGS.name(k,1)}"><span class="bug-body">${BUGS.art(k)}</span></button>`).join('')}</div>
      ${L.add?`<div class="catchers" id="catchers">${boxHTML(0,`${numHTML(a)}<i>+</i>${numHTML(b)}`)}${boxHTML(10,'')}</div>`:boxHTML(0,numHTML(n))}
      <div class="answers" id="answers" aria-label="How many?"></div>
    </div>`;
  m.querySelectorAll('.src').forEach(b=>{b.style.setProperty('--d',(Math.random()*1.9)+'s');b.onclick=()=>{if(b._dragged){b._dragged=false;return}tapSource(b)};dragOn(b)});
  $('donebtn').hidden=L.end!=='self';$('donebtn').onclick=closeLid;
  m.classList.remove('enter');void m.offsetWidth;m.classList.add('enter');
  later(()=>chain((together?['together']:[]).concat([goalLine()],L.end==='self'?['donesay']:[])),300);
  guide();idle(IDLE,prompt);
}
/* one bug box (a ten-frame); Level 4 has two. Spots are numbered from `from`+1. The first box holds the sign. */
function boxHTML(from,sign){return `<div class="catcher"${from?'':' id="catcher"'}>
        <div class="boxart" aria-hidden="true">${BUGS.box()}</div>
        <div class="inside"${from?'':' id="inside"'}>${BUGS.SPOTS.map((s,k)=>`<div class="fspot" style="left:${s[0]}%;top:${s[1]}%;width:${s[2]}%"><span class="bn">${from+k+1}</span></div>`).join('')}</div>
        <div class="boxfront" aria-hidden="true">${BUGS.boxFront()}</div>
        ${from?'':`<div class="sign${R.a?' sum':''}" id="sign" aria-label="Catch ${R.n}" style="left:${SIGN.x/6.4}%;top:${SIGN.y/4.6}%;width:${SIGN.w/6.4}%;height:${SIGN.h/4.6}%"><b>${sign}</b><span class="sdots"></span></div>`}
      </div>`}
function spots(){return [...$('stage').querySelectorAll('.inside .fspot')]}
function inside(){return [...$('stage').querySelectorAll('.inside .bug')]}
function dropZone(){return $('catchers')||$('catcher')}
/* what to catch now: "Catch six ladybugs." then (Level 4) "Now catch three bees." */
function goalLine(){return R.a?(inside().length<R.a?'c_'+R.kind+'_'+R.a:'now_'+R.kind2+'_'+R.b):'c_'+R.kind+'_'+R.n}
function askLine(){return R.a?['n'+R.a,'plus','n'+R.b,'inall']:['howmany']}
function srcOf(kind){return $('sources').querySelector(`.src[data-kind="${kind}"]`)}
/* glows: the bug to tap (Do it together, Easier, or after a long wait), Done when it is time (Level 3) */
function guide(){
  if(!$('sources'))return;
  $('sources').querySelectorAll('.src').forEach(b=>b.classList.remove('guide'));$('donebtn').classList.remove('glow');
  inside().forEach(b=>b.classList.remove('extra'));
  if(R.ph!=='catch')return;const L=LEVELS[LV],c=inside().length,on=R.together||easy||R.guideOn;
  if(on&&c<R.n)srcOf(R.kind).classList.add('guide');
  if(on&&c===R.n&&L.end==='self')$('donebtn').classList.add('glow');
  if(R.wrongDone&&c>R.n)inside().slice(R.n).forEach(b=>b.classList.add('extra'));
  /* Easier, or Do it together in Level 3: the catcher shows how far to fill, the sign shows dots */
  const show=(easy||R.together)&&L.end==='self';
  spots().forEach((s,k)=>s.classList.toggle('goal',show&&k<R.n));
  $('sign').querySelector('.sdots').innerHTML=show||(L.dots&&R.together)?dotsHTML(R.n):'';
}
let idleT=0;
function idle(ms,f){clearTimeout(idleT);idleT=setTimeout(f,ms);timers.push(idleT)}
/* a long wait: first the goal is said again (no help); the next long wait makes the bug (or Done) glow ("with help") */
function prompt(){if(R.ph!=='catch')return;R.prompts++;const L=LEVELS[LV],c=inside().length;
  if(R.prompts>=2&&!R.together){R.guideOn=true;if(L.end==='self'){R.helped=true;R.why=R.why||'idle'}}
  if(R.prompts<=4)chain(L.end==='self'&&c===R.n&&R.prompts>=2?['donesay']:[goalLine()]);
  guide();idle(IDLE+3000,prompt)}
function hop(b){b.classList.remove('hopping');void b.offsetWidth;b.classList.add('hopping')}
function wig(b){b.classList.remove('wig');void b.offsetWidth;b.classList.add('wig')}

/* drag a bug from the grass and drop it in the box (like N2Y); a plain tap works too. A drop outside the box: the
   bug goes home and nothing is counted. */
function dragOn(b){
  b.addEventListener('pointerdown',e=>{
    if(R.ph!=='catch'||e.button>0)return;
    const x0=e.clientX,y0=e.clientY,r=b.getBoundingClientRect();let g=null;
    try{b.setPointerCapture(e.pointerId)}catch(_){}
    const move=ev=>{const dx=ev.clientX-x0,dy=ev.clientY-y0;
      if(!g&&Math.hypot(dx,dy)<14)return;
      if(!g){g=document.createElement('div');g.className='dragbug grounded';g.innerHTML=b.querySelector('.bug-body').outerHTML;
        Object.assign(g.style,{left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px'});document.body.appendChild(g);b.classList.add('lifted')}
      g.style.transform=`translate(${dx}px,${dy}px) scale(1.08)`};
    const up=ev=>{b.removeEventListener('pointermove',move);b.removeEventListener('pointerup',up);b.removeEventListener('pointercancel',up);
      if(!g)return;b._dragged=true;setTimeout(()=>{b._dragged=false},400);b.classList.remove('lifted');
      const c=dropZone().getBoundingClientRect(),inBox=ev.type==='pointerup'&&ev.clientX>c.left&&ev.clientX<c.right&&ev.clientY>c.top&&ev.clientY<c.bottom;
      if(inBox){tapSource(b,g);g.remove()}
      else{if(calm||!g.animate){g.remove();return}const t=g.style.transform;g.animate([{transform:t},{transform:'none'}],{duration:300,easing:'ease-out'}).onfinish=()=>g.remove()}};
    b.addEventListener('pointermove',move);b.addEventListener('pointerup',up);b.addEventListener('pointercancel',up);
  });
}
/* a tap on a bug on the grass (or a bug dropped in the box) */
function tapSource(b,from){
  if(R.ph!=='catch')return;
  if(Date.now()-R.lastTap<250)return;                 /* a palm or a double touch (two touches within 0.25 s) counts once */
  R.lastTap=Date.now();
  const kind=b.dataset.kind;
  if(kind!==R.kind){R.wrongKind++;wig(b);try{SFX.click()}catch(e){}
    if(R.saidKind<3){R.saidKind++;chain(['is_'+kind,'want_'+R.kind])}else speak('want_'+R.kind);idle(IDLE,prompt);return}
  const L=LEVELS[LV],c=inside().length;
  if(c>=(L.add?ADDMAX:10)){wig(b);return}              /* a bug box holds 10 */
  if(L.end==='ask'&&c>=R.n)return;                     /* Levels 1-2: the round is already stopping */
  hop(b);
  const spot=spots()[c];
  const bug=document.createElement('button');bug.className='bug in';bug.setAttribute('aria-label',BUGS.name(kind,1)+' in the catcher');
  bug.innerHTML=`<span class="bug-body">${BUGS.art(kind)}</span><span class="badge" aria-hidden="true">${c+1}</span>`;
  bug.onclick=()=>letGo(bug);
  fly(bug,spot,from||b);R.lastCatch=Date.now();R.guideOn=false;
  tone(c+1);speak('n'+(c+1));
  if(L.end==='ask'&&c+1===R.n){R.ph='closing';clearTimeout(idleT);later(ask,1100);return}
  /* Level 4: the first group is in; now the other kind ("Now catch three bees."), the count keeps going */
  if(R.a&&c+1===R.a){R.kind=R.kind2;R.saidKind=0;later(()=>chain([goalLine()]),dur('n'+(c+1))+150)}
  guide();idle(IDLE,prompt);
}
/* the new bug flies from the grass into its place in the catcher */
function fly(bug,spot,from){
  spot.appendChild(bug);if(calm||!bug.animate||!from)return;
  const a=from.getBoundingClientRect(),z=bug.getBoundingClientRect();
  const dx=a.left+a.width/2-(z.left+z.width/2),dy=a.top+a.height/2-(z.top+z.height/2),k=a.width/Math.max(1,z.width);
  bug.animate([{transform:`translate(${dx}px,${dy}px) scale(${k})`},{transform:`translate(${dx/2}px,${dy/2-unit()*14}px) scale(${(k+1)/2*1.1})`},{transform:'none'}],{duration:520,easing:'cubic-bezier(.3,.7,.3,1)'});
}
/* Level 3: a bug in the catcher can be let go (it flies home); the others move up so the rows stay in order */
function letGo(bug){
  if(R.ph!=='catch'||LEVELS[LV].end!=='self')return;
  const kind=R.kind,src=srcOf(kind);
  if(!calm&&bug.animate&&src){const a=bug.getBoundingClientRect(),z=src.getBoundingClientRect();
    const an=bug.animate([{transform:'none',opacity:1},{transform:`translate(${z.left-a.left}px,${z.top-a.top}px) scale(.8)`,opacity:0}],{duration:420,easing:'ease-in'});
    an.onfinish=()=>{bug.remove();relabel()};bug.style.pointerEvents='none';bug.classList.add('leaving')}
  else{bug.remove()}
  R.lastCatch=Date.now();try{SFX.plop()}catch(e){}
  const c=inside().filter(b=>!b.classList.contains('leaving')).length;if(c)speak('n'+c);else hush();
  if(calm||!bug.animate)relabel();guide();idle(IDLE,prompt);
}
function relabel(){const sp=spots(),bs=inside();
  bs.forEach((b,k)=>{if(b.parentNode!==sp[k])sp[k].appendChild(b);b.querySelector('.badge').textContent=k+1});guide()}

/* Level 3: he touches Done when he thinks the box has the number (no lid, teacher 12/01) */
function closeLid(){
  if(R.ph!=='catch'||LEVELS[LV].end!=='self')return;
  if(Date.now()-R.lastCatch<LOCK)return;
  const c=inside().length;if(!c){wig($('catcher'));speak('c_'+R.kind+'_'+R.n);return}
  R.picks.push(c);
  if(c===R.n){$('donebtn').hidden=true;return win(null)}
  /* not the number: count the catcher with him, then say what we need; he fixes it */
  try{SFX.oops()}catch(e){}
  if(R.wrongDone){R.helped=true;R.why=R.why||'wrong'}R.wrongDone=true;
  R.ph='model';clearTimeout(idleT);
  say(c>R.n?'Too many. We need '+R.n+'.':'Not yet. We need '+R.n+'.',true);
  const bs=inside();bs.forEach((b,k)=>later(()=>{hop(b);tone(k+1);speak('n'+(k+1))},k*STEP));
  const t=c*STEP+200;later(()=>chain(['have'+c,'need'+R.n]),t);
  later(()=>{R.ph='catch';if(R.helped)R.guideOn=true;guide();idle(IDLE,prompt)},t+dur('have'+c)+dur('need'+R.n)+500);
}

/* ---------- How many? (Levels 1-2) ---------- */
function choices(n){
  const L=LEVELS[LV],hi=L.add?ADDMAX:L.pool.reduce((a,b)=>Math.max(a,b),0)<=5?5:10;const all=[];for(let v=L.add?2:1;v<=hi;v++)if(v!==n)all.push(v);
  const near=shuffle(all.filter(v=>Math.abs(v-n)===1)),far=shuffle(all.filter(v=>Math.abs(v-n)>=2&&(!L.add||Math.abs(v-n)<=6)));
  let pick=near.length&&far.length?[near[0],far[0]]:shuffle(all).slice(0,2);
  /* Level 4: 15 and 17 are the numbers being learned, so near them the other one is a choice too */
  if(L.add&&(n===15||n===17)&&!pick.includes(32-n))pick[1]=32-n;
  /* the right answer never in the same place more than twice in a row */
  let pos=Math.floor(rnd()*3);if(lastPos.length>=2&&lastPos[lastPos.length-1]===pos&&lastPos[lastPos.length-2]===pos)pos=(pos+1+Math.floor(rnd()*2))%3;
  lastPos.push(pos);const out=pick.slice();out.splice(pos,0,n);return out;
}
function dotsHTML(v){let s='';for(let k=0;k<5*Math.ceil(v/5);k++)s+=`<i class="${k<v?'on':''}"></i>`;return `<span class="dots${v>5?' two':''}" aria-hidden="true">${s}</span>`}
function numHTML(v){return `<span class="num${v===6||v===9?' ul':''}">${v}</span>`}
function ask(){
  const L=LEVELS[LV];R.ph='ask';
  $('q').innerHTML=R.a?`${R.a} + ${R.b} = <b>?</b>`:'How many <b>bugs</b>?';$('sign').querySelector('b').innerHTML='<span class="num">?</span>';/* the sign would give the answer away */$('stage').classList.add('asking');
  const box=$('answers');box.innerHTML=choices(R.n).map((v,k)=>`<button class="choice ans" data-v="${v}" style="--i:${k}" aria-label="${v}">${numHTML(v)}${L.dots||easy?dotsHTML(v):''}</button>`).join('');
  box.classList.add('show');
  /* Level 1 keeps the numbers on the bugs; Level 2 fades them, so he answers from counting, not by matching digits */
  if(!(L.dots||easy||R.together))inside().forEach(b=>b.classList.add('fade'));
  else lastGlow();
  readChoices();
  if(R.together)later(()=>rightCard().classList.add('hintglow'),askLine().reduce((t,id)=>t+dur(id)+250,300));
  R.tAsk=Date.now();
  box.querySelectorAll('.ans').forEach(c=>c.onclick=()=>pick(c));
  idle(IDLE+4000,promptAsk);
}
/* the question, then each number read aloud while its card lights up softly */
function readChoices(){let t=chain(askLine());
  [...$('answers').querySelectorAll('.ans')].forEach(c=>{later(()=>{if(R.ph!=='ask')return;c.classList.add('reading');speak('n'+c.dataset.v);later(()=>c.classList.remove('reading'),dur('n'+c.dataset.v)+150)},t);t+=dur('n'+c.dataset.v)+350});return t}
function rightCard(){return $('answers').querySelector(`.ans[data-v="${R.n}"]`)}
function lastGlow(){const b=inside().pop();if(b){b.classList.remove('fade');b.classList.add('last')}}
function promptAsk(){if(R.ph!=='ask')return;R.prompts++;
  if(!R.asked2){R.asked2=true;readChoices();idle(IDLE+6000,promptAsk);return}
  R.helped=true;R.why=R.why||'idle';lastGlow();rightCard().classList.add('hintglow');chain(askLine())}
function pick(c){
  if(R.ph!=='ask'||c.classList.contains('no'))return;
  if(Date.now()-R.tAsk<LOCK)return;                      /* a card that just appeared under a finger does not count */
  const v=+c.dataset.v;R.picks.push(v);
  if(v===R.n)return win(c);
  R.helped=true;R.why=R.why||'wrong';c.classList.add('no');try{SFX.oops()}catch(e){}say("Let's count again.",true);
  const slow=!R.together&&Date.now()-R.tAsk<FAST&&++fastWrong>=3;if(slow){fastWrong=0;slowDown()}
  R.ph='model';clearTimeout(idleT);clearTimers();
  /* "You picked 7. Let's count again." The game counts the catcher with him; the last number stays big */
  const t0=chain((slow?['slow']:[]).concat(['picked'+v,'again']))+100;
  const bs=inside();later(()=>bs.forEach(b=>{b.classList.remove('last','fade');b.querySelector('.badge').classList.add('off')}),t0-600);
  bs.forEach((b,k)=>later(()=>{b.querySelector('.badge').classList.remove('off');hop(b);tone(k+1);speak('n'+(k+1))},t0+k*STEP));
  later(()=>{lastGlow();R.ph='ask';R.tAsk=Date.now();
    $('answers').querySelectorAll('.ans').forEach(x=>{if(+x.dataset.v!==R.n)x.classList.add('soft')});
    rightCard().classList.add('hintglow');chain(askLine())},t0+bs.length*STEP+300);
}
function slowDown(){const s=$('slow');$('slowbug').innerHTML=BUGS.art(R.kind);s.hidden=false;setTimeout(()=>{s.hidden=true},3200)}

/* ---------- the end of a round ---------- */
function outcome(){if(R.easyUsed)R.why=R.why||'easier';return R.together?'together':R.helped||R.easyUsed?'help':R.wrongDone?'fixed':'first'}
function win(c){
  R.ph='won';clearTimeout(idleT);const out=outcome();
  if(c){c.classList.remove('hintglow');c.classList.add('yes')}
  $('answers').querySelectorAll('.ans').forEach(x=>{if(x!==c)x.classList.add('rest')});
  STORE.round({k:i,n:R.n,out,ms:Date.now()-R.t0,prompts:R.prompts,picks:R.picks,wrongKind:R.wrongKind,why:out==='help'?R.why:''});
  chain(R.a?['n'+R.a,'plus','n'+R.b,'is'+R.n,'great']:['y'+R.n,'great']);if(R.a)$('q').innerHTML=`${R.a} + ${R.b} = <b>${R.n}</b>`;$('sign').querySelector('b').innerHTML=numHTML(R.n);
  $('stage').querySelectorAll('.catcher').forEach(c=>c.classList.add('great'));
  if(out==='first'){done.add(i);say('Great job! '+R.n+(R.n===1?' bug!':' bugs!'));jingle();flyStar(c||$('sign'),i)}
  else{try{bell(784,0,.14)}catch(e){}say(R.together?'We did it together!':'That\'s it! '+R.n+(R.n===1?' bug.':' bugs.'));stamps()}
  /* the bugs in the catcher do a little wave, one note each */
  const bs=inside();bs.forEach((b,k)=>later(()=>{b.classList.add('happy');hop(b)},500+k*110));
  const t=Math.max(3200,dur('y'+R.n)+dur('great')+900,700+bs.length*110+900);
  $('next').hidden=false;later(()=>go(i+1),t+600);
}

/* ---------- moving between rounds, the end of a level ---------- */
function go(k){
  clearTimers();hush();
  if(k<0){showPick();return}
  if(R&&R.ph!=='won'&&k>i){STORE.round({k:i,n:R.n,out:'skip',ms:Date.now()-R.t0,prompts:R.prompts,picks:R.picks});if(i>0)skipped.add(i)}
  if(k>=TOTAL){showDone();return}
  i=k;renderRound();SFX.whoosh();
}
/* the bug song: a short tune of our own, played on the engine's bell (the party: no confetti, no screen flash) */
function bugSong(){if(!sound)return;const N=[523,659,784,659,698,880,784,0,659,784,1047,988,880,784,1047];
  try{N.forEach((f,k)=>{if(f)bell(f,k*.2,.16)});[262,349,392,262].forEach((f,k)=>note(f,k*.8,.7,{type:'triangle',vol:.08}))}catch(e){}}
function showDone(){
  const L=LEVELS[LV];let first=0;for(let k=1;k<TOTAL;k++)if(done.has(k))first++;
  /* the goal is 80% of the scored rounds he played (a round the teacher skipped is left out), at least 4 rounds */
  const played=TOTAL-1-skipped.size,met=played>=4&&first>=Math.ceil(played*.8);
  screen('done');$('dtitle').textContent=L.name+' done!';
  let st='';for(let k=1;k<TOTAL;k++)st+=done.has(k)?`<img src="assets/star.png" alt="star" style="animation-delay:${k*.12}s">`:'<span class="nostar"></span>';
  $('dstars').innerHTML=st;
  const kinds=BUGS.KINDS;$('ddance').innerHTML=kinds.concat(kinds).map((kd,k)=>`<span class="dbug grounded" style="--k:${k}"><span class="bug-body">${BUGS.art(kd)}</span></span>`).join('');
  $('done').classList.toggle('met',met);
  $('drule').innerHTML=`<b>${first} of ${played}</b> right on the first try.`+(met?'<br>Bug party! The bugs fly free!':'<br>Good counting! Let\'s play again.');
  if(met){chain(['party','stars'+first],200);later(bugSong,dur('party')+400)}
  else{chain(['stars'+first,'good'],200);try{SFX.chime()}catch(e){}}
}
function showPick(){clearTimers();hush();screen('pick');later(()=>speak('pick'),250)}

/* ---------- Easier (teacher): more support this round; a round won with it is "with help" ---------- */
function setEasy(on){easy=on;$('easy').setAttribute('aria-pressed',String(on));if(!R)return;if(on)R.easyUsed=true;
  if(R.ph==='catch')guide();
  if(R.ph==='ask'){lastGlow();$('answers').querySelectorAll('.ans').forEach(c=>{if(!c.querySelector('.dots'))c.insertAdjacentHTML('beforeend',dotsHTML(+c.dataset.v))})}
}

/* ---------- scores page ---------- */
function showScores(){
  const ss=STORE.sessions();
  $('stable').innerHTML='<tr><th>Date</th><th>Level</th><th>First try</th><th>Rounds</th></tr>'+(ss.length?ss.slice(0,40).map(s=>{const d=new Date(s.at),m=STORE.sum(s);
    const rr=s.rounds.map(r=>`<span class="o ${r.out}" title="${r.out}">${r.n}</span>`).join('');
    return `<tr><td>${d.toLocaleDateString()} ${d.toLocaleTimeString([], {hour:'numeric',minute:'2-digit'})}</td><td>${s.level}</td><td><b>${m.first}</b> of ${m.n}</td><td class="rr">${rr}</td></tr>`}).join(''):'<tr><td colspan="4">No games yet.</td></tr>');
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
document.querySelectorAll('.lvcard .art').forEach(a=>{const l=+a.dataset.art,kd=['ladybug','bee','butterfly','beetle'][l];
  a.innerHTML=`<span class="mini">${BUGS.box()}${BUGS.boxFront()}</span><span class="mbugs">${(l===0?[kd]:(l===3?[kd,'ladybug']:[kd,'beetle','bee']).filter((x,j,arr)=>arr.indexOf(x)===j)).map(k=>`<span class="mb">${BUGS.art(k)}</span>`).join('')}</span><span class="mnum">${['3','8','5','6+3'][l]}</span>`});
$('next').onclick=()=>go(i+1);
/* teacher buttons: plain taps (the student uses the iPad like any student; the teacher, 12/01) */
function hold(el,fn){el.addEventListener('click',()=>fn())}
hold($('skip'),()=>go(i+1));
hold($('back'),()=>showPick());
hold($('easy'),()=>{setEasy(!easy);SFX.click()});
document.querySelectorAll('.snd').forEach(b=>hold(b,()=>{sound=!sound;document.querySelectorAll('.snd').forEach(x=>x.setAttribute('aria-pressed',String(sound)));if(!sound)hush();SFX.click()}));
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
(function start(){
  const l=Number(Q.get('level')),r=Number(Q.get('round'));
  if(l>=1&&l<=LEVELS.length){opened=true;$('open').hidden=true;newLevel(l-1);screen('game');i=r>=1&&r<=TOTAL?r-1:0;renderRound();return}
  if(Q.get('screen')==='pick'){opened=true;$('open').hidden=true;showPick();return}
  if(Q.get('screen')==='scores'){opened=true;$('open').hidden=true;showScores();return}
  screen('pick');showOpen();
})();
