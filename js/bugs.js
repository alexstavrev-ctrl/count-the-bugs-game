/* The bugs, the catcher box and the outdoor scene: cartoon pictures drawn here as SVG (no picture files needed).
   ONE VIEWPOINT for everything: we look at the bugs from the front and a little from above (about 30 degrees), so the
   ground is a plane that goes back and up the screen. Each bug faces us with its head low in front and its body rising
   behind it, feet on the ground line (y = 90 of its 100 x 100 box). The soft shadow under the feet is drawn by CSS
   (.bug::after in game.css) so it stays on the ground when the bug hops.
   BUGS.art(kind)   two poses of one bug: .pose.sit (resting) and .pose.hop (happy, wings up); same feet, same place
   BUGS.box()       the open clear catcher box, back part (floor, back and side walls); goes UNDER the bugs inside
   BUGS.boxFront()  the clear front of the box (goes OVER the bugs inside) with a blank label (.sign) on its top rim
   BUGS.BOX         where the 10 bugs stand inside the box
   BUGS.scene()     the calm outdoor ground and sky
   Nothing here moves or flashes. */
const BUGS=(()=>{
  const KINDS=['ladybug','bee','beetle','butterfly'];
  /* colours: shell/body [light, base, dark, line], head [light, base, dark, line], limb, mouth line, open mouth, tongue */
  const C={
    ladybug:{b:['#FF9478','#EF4B3F','#C62C30','#A3202B'],h:['#6A6186','#433B58','#2B2540','#221C34'],limb:'#2B2540',m:'#FFFFFF',mo:'#FF8496',t:'#FFD0D6'},
    bee:{b:['#FFEB9A','#FFCB3A','#F4A31C','#B9770E'],h:['#FFF0AE','#FFD453','#F7B12A','#B9770E'],limb:'#5A3B27',m:'#6B3E1E',mo:'#8E2B45',t:'#FF8FA3'},
    beetle:{b:['#9BEBC0','#38B480','#1C8A62','#15694B'],h:['#8FE3B7','#4FBF8C','#2C9A6E','#15694B'],limb:'#15694B',m:'#0E4A35',mo:'#7A2440',t:'#FF8FA3'},
    butterfly:{b:['#E2C4FC','#B77BEE','#9156D6','#7340B5'],h:['#F1E1FE','#D2ACF6','#B284E8','#7340B5'],limb:'#7340B5',m:'#5A2E96',mo:'#8E2B45',t:'#FF8FA3'}};
  /* shared paints, written once into the page (every bug picture points at them) */
  const grad=(id,[l,b,d],cx=.34,cy=.26,r=.85)=>`<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}"><stop offset="0" stop-color="${l}"/><stop offset=".5" stop-color="${b}"/><stop offset="1" stop-color="${d}"/></radialGradient>`;
  const DEFS=`<svg id="bug-defs" width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>${
    KINDS.map(k=>grad('bg-'+k+'-b',C[k].b)+grad('bg-'+k+'-h',C[k].h,.36,.28,.8)).join('')}
    <linearGradient id="bg-wing" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFFFFF" stop-opacity=".96"/><stop offset="1" stop-color="#BFE3FB" stop-opacity=".8"/></linearGradient>
    <clipPath id="bg-bee-c"><ellipse cx="61" cy="52" rx="29" ry="27"/></clipPath>
    <linearGradient id="bg-glass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFFFFF" stop-opacity=".5"/><stop offset=".45" stop-color="#CFEBFF" stop-opacity=".2"/><stop offset="1" stop-color="#A9D8F7" stop-opacity=".3"/></linearGradient>
    <linearGradient id="bg-floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#EAF6DC"/><stop offset="1" stop-color="#CDE9B4"/></linearGradient>
    <linearGradient id="bg-lid" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5AA2F0"/><stop offset="1" stop-color="#2F7CDB"/></linearGradient>
    <linearGradient id="bg-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#CFE9FF"/><stop offset="1" stop-color="#EEF8FF"/></linearGradient>
    <linearGradient id="bg-grass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#D3EEBB"/><stop offset="1" stop-color="#A9D98A"/></linearGradient>
  </defs></svg>`;
  function defs(){if(typeof document!=='undefined'&&document.body&&!document.getElementById('bug-defs'))document.body.insertAdjacentHTML('afterbegin',DEFS)}
  defs();if(typeof document!=='undefined')document.addEventListener('DOMContentLoaded',defs);

  /* ---- parts every bug shares: head at (41,66), face, antennae, feet, front legs ---- */
  function feet(c){return `<g fill="none" stroke="${c.limb}" stroke-width="3.2" stroke-linecap="round"><path d="M79 73L84 77"/><path d="M68 80L72 85.5"/><path d="M33 83L31 88.5"/><path d="M49 84L51 89"/></g><g fill="${c.limb}"><ellipse cx="84" cy="78" rx="5" ry="3"/><ellipse cx="72" cy="86.5" rx="6" ry="3.4"/><ellipse cx="31" cy="89.5" rx="6.6" ry="3.7"/><ellipse cx="51" cy="90" rx="6.8" ry="3.8"/></g>`}
  function head(k,up){const c=C[k],L=c.h[3];
    const an=up?['M33 50Q29 40 20 34','M47 48Q50 37 58 30',20,34,58,30]:['M33 50Q30 41 24 37','M47 48Q49 39 54 34',24,37,54,34];
    return `<g fill="none" stroke="${L}" stroke-width="2.6" stroke-linecap="round"><path d="${an[0]}"/><path d="${an[1]}"/></g>
<circle cx="${an[2]}" cy="${an[3]}" r="3.8" fill="${c.h[1]}" stroke="${L}" stroke-width="1.6"/><circle cx="${an[4]}" cy="${an[5]}" r="3.8" fill="${c.h[1]}" stroke="${L}" stroke-width="1.6"/>
<ellipse cx="41" cy="66.5" rx="20.5" ry="19.5" fill="url(#bg-${k}-h) ${c.h[1]}" stroke="${L}" stroke-width="2"/>
<path d="M27 58Q31 51 39 49.5" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".4"/>`}
  function face(k,up){const c=C[k];
    const eyes=`<ellipse cx="33.2" cy="64" rx="5.6" ry="6.8" fill="#fff" stroke="${c.h[3]}" stroke-width=".9"/><ellipse cx="48.6" cy="64.4" rx="6.6" ry="7.4" fill="#fff" stroke="${c.h[3]}" stroke-width=".9"/>
<circle cx="33.4" cy="65" r="3.9" fill="#2A2440"/><circle cx="48.4" cy="65.5" r="4.5" fill="#2A2440"/>
<circle cx="32" cy="63.2" r="1.5" fill="#fff"/><circle cx="46.8" cy="63.5" r="1.7" fill="#fff"/><circle cx="34.9" cy="66.9" r=".7" fill="#fff"/><circle cx="50.1" cy="67.6" r=".8" fill="#fff"/>`;
    const cheeks=`<ellipse cx="26.4" cy="72.6" rx="3.2" ry="2.2" fill="#FF8FA8" opacity=".8"/><ellipse cx="56.2" cy="73.4" rx="3.8" ry="2.5" fill="#FF8FA8" opacity=".8"/>`;
    /* happy: the cheeks push up under the eyes and the mouth opens */
    const squint=up?`<g fill="none" stroke="${c.h[3]}" stroke-width="1.5" stroke-linecap="round" opacity=".75"><path d="M28.6 71.4Q33.2 69.2 37.8 71.4"/><path d="M43.2 72.2Q48.6 69.8 54.2 72.2"/></g>`:'';
    const mouth=up?`<path d="M35.4 74.2Q40.6 72.8 46 74.2Q45.6 82 40.7 82Q35.9 82 35.4 74.2Z" fill="${c.mo}" stroke="${c.m}" stroke-width="1.5" stroke-linejoin="round"/><ellipse cx="40.7" cy="79.6" rx="2.7" ry="1.5" fill="${c.t}"/>`
      :`<path d="M36.6 75Q40.6 79 45 75" fill="none" stroke="${c.m}" stroke-width="2" stroke-linecap="round"/>`;
    return eyes+squint+cheeks+mouth}
  function arms(c,up){
    return up?`<g fill="none" stroke="${c.limb}" stroke-width="3.4" stroke-linecap="round"><path d="M22.5 71Q16 68 12.5 60"/><path d="M60 72.5Q66 70 69.5 62"/></g><circle cx="12.3" cy="59.4" r="2.9" fill="${c.limb}"/><circle cx="69.7" cy="61.4" r="2.9" fill="${c.limb}"/>`
      :`<g fill="none" stroke="${c.limb}" stroke-width="3.4" stroke-linecap="round"><path d="M22 75Q19 78 19.5 82.5"/><path d="M60 76.5Q63.5 79 63.5 83.5"/></g>`}
  const wing=(d,o=.9)=>`<path d="${d}" fill="url(#bg-wing) #EAF6FF" stroke="#8FBFE6" stroke-width="1.4" opacity="${o}"/>`;
  const shine=d=>`<path d="${d}" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".5"/>`;

  /* ---- the four bodies (drawn behind the head) ---- */
  const BODY={
    ladybug(c,up){const [,, ,L]=c.b,f=`url(#bg-ladybug-b) ${c.b[1]}`,s=c.h[2];
      if(!up)return `<ellipse cx="58" cy="51" rx="33" ry="31.5" fill="${f}" stroke="${L}" stroke-width="2.2"/>
<path d="M46 49Q51 31 66 20.4" fill="none" stroke="${L}" stroke-width="2"/>
<g fill="${s}"><ellipse cx="39" cy="35" rx="3.6" ry="4.4" transform="rotate(28 39 35)"/><circle cx="67" cy="39" r="5.4"/><ellipse cx="80" cy="47" rx="4.6" ry="5.6" transform="rotate(-18 80 47)"/><circle cx="71" cy="60" r="4.8"/><ellipse cx="82" cy="66" rx="3.4" ry="4.2" transform="rotate(-30 82 66)"/><circle cx="78" cy="29.5" r="3"/></g>
${shine('M30.5 42Q34 30 45 23.5')}`;
      return `${wing('M52 50C40 40 38 20 48 8C60 14 62 36 56 50Z')}${wing('M60 50C64 34 78 22 93 24C94 38 80 52 64 54Z')}
<ellipse cx="60" cy="60" rx="24" ry="21" fill="${c.h[1]}" stroke="${c.h[3]}" stroke-width="2"/>
<path d="M47 52C34 46 22 30 26 13C40 12 52 26 53 47Z" fill="${f}" stroke="${L}" stroke-width="2.2" stroke-linejoin="round"/>
<path d="M62 50C66 36 82 28 97 35C98 50 86 62 68 60Z" fill="${f}" stroke="${L}" stroke-width="2.2" stroke-linejoin="round"/>
<g fill="${s}"><circle cx="35" cy="24" r="3.6"/><circle cx="42" cy="37" r="4.2"/><circle cx="78" cy="42" r="4.8"/><circle cx="89" cy="46" r="3.2"/><circle cx="75" cy="53" r="2.8"/></g>
${shine('M29.5 26Q30 19 34 16.5')}`},
    bee(c,up){const L=c.b[3],f=`url(#bg-bee-b) ${c.b[1]}`,st=c.limb;
      const w=up?wing('M56 30C44 22 42 8 50 3C62 6 66 20 62 31Z')+wing('M68 30C70 16 82 6 92 9C95 20 86 31 73 34Z')
        :wing('M57 30C48 26 44 16 50 10C60 11 66 21 63 30Z')+wing('M67 29C71 19 82 13 90 17C91 26 83 33 72 33Z');
      return `<path d="M86 37L96.5 30 91 43Z" fill="${st}" stroke="${st}" stroke-width="1.5" stroke-linejoin="round"/>
${w}<ellipse cx="61" cy="52" rx="29" ry="27" fill="${f}" stroke="${L}" stroke-width="2.2"/>
<g clip-path="url(#bg-bee-c)" fill="none" stroke="${st}" stroke-width="7.5"><path d="M38 74Q40 42 72 24"/><path d="M57 84Q60 54 90 38"/><path d="M76 86Q78 68 96 56"/></g>
<ellipse cx="61" cy="52" rx="29" ry="27" fill="none" stroke="${L}" stroke-width="2.2"/>${shine('M37 41Q41 32 49 28')}`},
    beetle(c,up){const L=c.b[3],f=`url(#bg-beetle-b) ${c.b[1]}`;
      if(!up)return `<path d="M30 56C26 34 44 13 63 13C82 13 94 32 91 54C89 72 76 83 59 83C44 83 32 74 30 56Z" fill="${f}" stroke="${L}" stroke-width="2.2"/>
<path d="M46 49Q51 29 65 13.4" fill="none" stroke="${L}" stroke-width="2"/>
<g fill="none" stroke="${c.b[2]}" stroke-width="1.6" stroke-linecap="round" opacity=".7"><path d="M64 44Q68 30 76 21"/><path d="M76 56Q82 44 86 34"/></g>
${shine('M34 44Q36 30 47 21')}<ellipse cx="70" cy="30" rx="3" ry="5" transform="rotate(35 70 30)" fill="#fff" opacity=".35"/>`;
      return `${wing('M52 50C40 40 38 20 48 8C60 14 62 36 56 50Z')}${wing('M60 50C64 34 78 22 93 24C94 38 80 52 64 54Z')}
<ellipse cx="60" cy="60" rx="24" ry="21" fill="${c.h[2]}" stroke="${L}" stroke-width="2"/>
<path d="M47 52C33 47 20 30 25 10C40 10 53 25 53 47Z" fill="${f}" stroke="${L}" stroke-width="2.2" stroke-linejoin="round"/>
<path d="M62 50C65 35 82 25 98 33C99 50 86 63 68 60Z" fill="${f}" stroke="${L}" stroke-width="2.2" stroke-linejoin="round"/>
<g fill="none" stroke="${c.b[2]}" stroke-width="1.6" stroke-linecap="round" opacity=".7"><path d="M40 40Q33 30 31 18"/><path d="M72 51Q80 41 91 38"/></g>
${shine('M28.5 24Q28.5 17 32 14')}`},
    butterfly(c,up){const L=c.b[3],f=`url(#bg-butterfly-b) ${c.b[1]}`,y='#FFD95A',yl='#E0A92E';
      const body=`<ellipse cx="58" cy="62" rx="9.5" ry="17" transform="rotate(-38 58 62)" fill="${c.h[2]}" stroke="${L}" stroke-width="2"/>`;
      if(!up)return `<path d="M36 52C22 50 13 38 16 24C28 18 40 30 42 48Z" fill="${f}" stroke="${L}" stroke-width="2.2" stroke-linejoin="round"/>
<path d="M60 60C74 54 92 58 94 70C92 82 76 84 64 74Z" fill="${f}" stroke="${L}" stroke-width="2.2" stroke-linejoin="round"/>
<path d="M54 54C48 34 58 12 78 9C96 14 96 40 80 52C72 58 62 60 54 54Z" fill="${f}" stroke="${L}" stroke-width="2.2" stroke-linejoin="round"/>
<circle cx="75" cy="30" r="7.5" fill="${y}" stroke="${yl}" stroke-width="1.2"/><circle cx="82" cy="69" r="4.4" fill="${y}" stroke="${yl}" stroke-width="1.2"/><circle cx="21.5" cy="28.5" r="3.6" fill="${y}" stroke="${yl}" stroke-width="1.2"/><circle cx="63" cy="45" r="2.6" fill="${y}"/>
${shine('M61 30Q63 20 71 15')}${body}`;
      return `<path d="M34 54C16 52 3 38 6 19C22 10 40 26 42 48Z" fill="${f}" stroke="${L}" stroke-width="2.2" stroke-linejoin="round"/>
<path d="M60 62C76 54 96 58 98 72C95 85 76 86 64 75Z" fill="${f}" stroke="${L}" stroke-width="2.2" stroke-linejoin="round"/>
<path d="M54 56C44 34 54 8 78 3C99 8 100 38 84 52C75 59 62 62 54 56Z" fill="${f}" stroke="${L}" stroke-width="2.2" stroke-linejoin="round"/>
<circle cx="77" cy="27" r="8.6" fill="${y}" stroke="${yl}" stroke-width="1.2"/><circle cx="85" cy="71" r="4.8" fill="${y}" stroke="${yl}" stroke-width="1.2"/><circle cx="14" cy="24" r="4.6" fill="${y}" stroke="${yl}" stroke-width="1.2"/><circle cx="63" cy="46" r="2.8" fill="${y}"/>
${shine('M60 28Q62 16 71 10')}${body}`}};
  /* the beetle's little horn (so its outline is its own) */
  const horn=(c,up)=>`<path d="M36 50C${up?'33 42 35 36 41 32':'34 43 36 38 41 35'}C41 41 42 45 44 49Z" fill="${c.h[2]}" stroke="${c.h[3]}" stroke-width="1.6" stroke-linejoin="round"/>`;

  function svg(kind,pose){const k=C[kind]?kind:'ladybug',c=C[k],up=pose==='hop';
    return `<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">${BODY[k](c,up)}${feet(c)}${k==='beetle'?horn(c,up):''}${head(k,up)}${face(k,up)}${arms(c,up)}</svg>`}
  function art(kind){defs();return `<span class="pose sit">${svg(kind,'sit')}</span><span class="pose hop">${svg(kind,'hop')}</span>`}

  /* ---- the clear catcher box, open on top (viewBox 0 0 640 460), same viewpoint: we see its front and look down
     onto its floor. Floor: back edge y=280 (x 85..555), front edge y=430 (x 40..600). Rim: back y=70, front y=150. ---- */
  const BOX={viewBox:[640,460],
    /* where each bug's FEET go, in viewBox units: slots 1-5 = back row (left to right), 6-10 = front row; size = the
       bug picture's width and height (back row is smaller: it is farther away).
       Place a bug picture with left = x - .52*size, top = y - .9*size. */
    spots:[124,222,320,418,516].map(x=>({x,y:318,size:100})).concat([96,208,320,432,544].map(x=>({x,y:412,size:116}))),
    sign:{x:220,y:104,w:200,h:92}};
  const BOXV=`viewBox="0 0 640 460" aria-hidden="true" focusable="false"`,GL='#7FBDE8',RIM='#3F8BE3',RD='#1F5FB8';
  function box(){defs();
    const lines=[1,2,3,4].map(i=>`<path d="M${85+94*i} 280L${40+112*i} 430"/>`).join('');
    return `<svg class="catcher-back" ${BOXV}>
<ellipse cx="320" cy="444" rx="316" ry="16" fill="#264A2C" opacity=".22"/>
<path d="M85 70L555 70 555 280 85 280Z" fill="#E6F4FF" fill-opacity=".6" stroke="${GL}" stroke-width="3" stroke-linejoin="round"/>
<path d="M40 150L85 70 85 280 40 430Z" fill="#D6ECFF" fill-opacity=".55" stroke="${GL}" stroke-width="3" stroke-linejoin="round"/>
<path d="M600 150L555 70 555 280 600 430Z" fill="#D6ECFF" fill-opacity=".55" stroke="${GL}" stroke-width="3" stroke-linejoin="round"/>
<path d="M110 90L156 90 134 148 110 148Z" fill="#fff" opacity=".4"/>
<path class="floor" d="M85 280L555 280 600 430 40 430Z" fill="url(#bg-floor) #DDF0CC" stroke="#8CBF74" stroke-width="3" stroke-linejoin="round"/>
<g fill="none" stroke="#8CBF74" stroke-width="2.5" opacity=".75">${lines}<path d="M64 350L576 350"/></g>
<path d="M40 150L85 70 555 70 600 150" fill="none" stroke="${RIM}" stroke-width="8" stroke-linejoin="round" stroke-linecap="round"/></svg>`}
  function boxFront(){defs();
    return `<svg class="catcher-front" ${BOXV}>
<path d="M40 150L600 150 600 430 40 430Z" fill="url(#bg-glass) #CFEBFF" fill-opacity=".8" stroke="${GL}" stroke-width="4" stroke-linejoin="round"/>
<g fill="#fff" opacity=".42"><path d="M66 178L112 178 74 290 66 290Z"/><path d="M130 178L150 178 100 322 88 322Z"/></g>
<path d="M546 410L582 410" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".5"/>
<path d="M34 430L606 430 606 446Q606 454 598 454L42 454Q34 454 34 446Z" fill="url(#bg-lid) ${RIM}" stroke="${RD}" stroke-width="4" stroke-linejoin="round"/>
<path d="M36 150L604 150" stroke="${RIM}" stroke-width="12" stroke-linecap="round"/><path d="M44 147L596 147" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".4"/>
<rect class="sign" x="220" y="104" width="200" height="92" rx="18" fill="#fff" stroke="${RD}" stroke-width="5"/></svg>`}

  /* ---- the outdoor scene (fills its holder; the ground starts at 38% down) ---- */
  function flower(x,y,s,col){return `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 0Q-4 -34 2 -64" fill="none" stroke="#5FA854" stroke-width="6" stroke-linecap="round"/><path d="M0 -22Q-26 -30 -30 -48Q-8 -46 0 -22Z" fill="#7CC36A" stroke="#5FA854" stroke-width="2.5"/>
<g fill="${col[0]}" stroke="${col[1]}" stroke-width="2.5"><circle cx="2" cy="-86" r="13"/><circle cx="23" cy="-71" r="13"/><circle cx="15" cy="-47" r="13"/><circle cx="-11" cy="-47" r="13"/><circle cx="-19" cy="-71" r="13"/></g><circle cx="2" cy="-64" r="12" fill="#FFD95A" stroke="#E0A92E" stroke-width="2.5"/><ellipse cx="2" cy="2" rx="26" ry="7" fill="#3E6B3A" opacity=".18"/></g>`}
  const tuft=(x,y,s)=>`<path transform="translate(${x} ${y}) scale(${s})" d="M-16 0Q-14 -18 -20 -30Q-6 -22 -4 0M-3 0Q0 -26 4 -40Q10 -22 8 0M8 0Q14 -16 24 -24Q20 -10 18 0" fill="#8CCB74" stroke="#6DB15C" stroke-width="2.5" stroke-linejoin="round"/>`;
  function scene(){defs();
    return `<svg class="scene" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
<rect width="1600" height="1000" fill="url(#bg-sky) #DDF0FF"/>
<g fill="#fff" opacity=".85"><path d="M190 150Q196 112 240 116Q262 84 304 104Q346 96 352 134Q384 140 376 166L196 166Q174 164 190 150Z"/><path d="M1180 110Q1188 82 1222 86Q1244 62 1276 80Q1310 76 1312 106Q1334 112 1326 130L1186 130Q1170 126 1180 110Z"/></g>
<path d="M-20 400Q260 300 620 372Q900 300 1240 356Q1460 320 1620 372L1620 470-20 470Z" fill="#C4E6B0"/>
<path d="M-20 392Q400 356 800 380Q1200 356 1620 392L1620 1020-20 1020Z" fill="url(#bg-grass) #BFE4A3"/>
<path d="M-20 392Q400 356 800 380Q1200 356 1620 392" fill="none" stroke="#98CC7E" stroke-width="4"/>
<g opacity=".5">${tuft(420,470,.6)}${tuft(1130,450,.55)}</g>${tuft(250,640,1)}${tuft(1390,720,1.1)}${tuft(700,930,1.3)}
${flower(90,560,.8,['#FFB3C7','#E9799A'])}${flower(1510,600,.9,['#FFFFFF','#B9CDE6'])}${flower(140,900,1.25,['#C9B6FF','#9479E0'])}</svg>`}

  return {KINDS,art,svg,box,boxFront,BOX,scene};
})();
window.BUG_ART=window.BUG_ART||[];
