/* Every line the game can say. Each has a recorded clip in voice/clips/<id>.mp3 (tools/voice_lines.mjs, tools/voice_build.py);
   a line with no clip is read by the device's own voice. */
const WORD=['zero','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve','thirteen','fourteen','fifteen','sixteen','seventeen','eighteen','nineteen','twenty'];
const CAP=w=>w[0].toUpperCase()+w.slice(1);
const LINES={count:'Count the bugs. Touch each bug.',howmany:'How many bugs?',again:"Let's count again.",tap:'Touch a bug.',
  counted:'You counted that one.',together:"Let's do it together.",slow:'Slow down. Look first.',party:'You did it! Bug party!',
  good:'Good counting! Let\'s play again.',pick:'Pick a level.',done:'Touch Done.',open:'Count the Bugs!',
  catchtap:'Touch a bug to catch it.',great:'Great job!',donesay:'Touch Done when you have them all.'};
const KIND_ONE={ladybug:'ladybug',bee:'bee',beetle:'beetle',butterfly:'butterfly'},KIND_MANY={ladybug:'ladybugs',bee:'bees',beetle:'beetles',butterfly:'butterflies'};
for(const k in KIND_ONE){LINES['is_'+k]="That's a "+KIND_ONE[k]+'.';LINES['want_'+k]='Catch the '+KIND_MANY[k]+'.';
  for(let n=1;n<=10;n++)LINES['c_'+k+'_'+n]='Catch '+WORD[n]+' '+(n===1?KIND_ONE[k]:KIND_MANY[k])+'.'}
for(let n=1;n<=10;n++){LINES['n'+n]=CAP(WORD[n])+'.';LINES['y'+n]='Yes! '+CAP(WORD[n])+(n===1?' bug!':' bugs!');
  LINES['c'+n]='Catch '+WORD[n]+(n===1?' bug.':' bugs.');LINES['have'+n]='You have '+WORD[n]+'.';LINES['need'+n]='We need '+WORD[n]+'.';LINES['picked'+n]='You picked '+WORD[n]+'.'}
for(let n=0;n<=5;n++)LINES['stars'+n]=n===0?'Keep counting!':'You got '+WORD[n]+(n===1?' star!':' stars!');

/* Level 4, Add the bugs */
LINES.plus='plus';LINES.inall='How many in all?';
for(let n=11;n<=20;n++){LINES['n'+n]=CAP(WORD[n])+'.';LINES['picked'+n]='You picked '+WORD[n]+'.'}
for(let n=2;n<=20;n++)LINES['is'+n]='is '+WORD[n]+'!';
for(const k in KIND_ONE)for(let n=1;n<=10;n++)LINES['now_'+k+'_'+n]='Now catch '+WORD[n]+' '+(n===1?KIND_ONE[k]:KIND_MANY[k])+'.';
