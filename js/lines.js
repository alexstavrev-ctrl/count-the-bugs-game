/* Every line the game can say. Each has a recorded clip in voice/clips/<id>.mp3 (tools/voice_lines.mjs, tools/voice_build.py);
   a line with no clip is read by the device's own voice. */
const WORD=['zero','one','two','three','four','five','six','seven','eight','nine','ten'];
const CAP=w=>w[0].toUpperCase()+w.slice(1);
const LINES={count:'Count the bugs. Touch each bug.',howmany:'How many bugs?',again:"Let's count again.",tap:'Touch a bug.',
  counted:'You counted that one.',together:"Let's do it together.",slow:'Slow down. Look first.',party:'You did it! Bug party!',
  good:'Good counting! Let\'s play again.',pick:'Pick a level.',done:'Touch Done.',open:'Count the Bugs!',
  catchtap:'Touch a bug to catch it.',
  praise1:'Great job!',praise2:'Great counting!',praise3:'Way to go!'};
for(let n=1;n<=10;n++){LINES['n'+n]=CAP(WORD[n])+'.';LINES['y'+n]='Yes! '+CAP(WORD[n])+(n===1?' bug!':' bugs!');
  LINES['c'+n]='Catch '+WORD[n]+(n===1?' bug.':' bugs.');LINES['have'+n]='You have '+WORD[n]+'.';LINES['need'+n]='We need '+WORD[n]+'.';LINES['picked'+n]='You picked '+WORD[n]+'.'}
for(let n=0;n<=5;n++)LINES['stars'+n]=n===0?'Keep counting!':'You got '+WORD[n]+(n===1?' star!':' stars!');
