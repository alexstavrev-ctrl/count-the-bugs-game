// The voice lines, from js/lines.js.
//   node tools/voice_lines.mjs        writes voice/lines.json (what tools/voice_build.py records)
//   node tools/voice_lines.mjs --js   writes voice/clips.js from voice/clips.json (which lines have a clip, and how long it is)
import fs from 'node:fs';
const ROOT=new URL('..',import.meta.url).pathname;
const VOICE='af_bella', SPEED=0.9;        // the interactive worksheets' voice of record (clearest on number words, 12/01/2026)
if(process.argv.includes('--js')){
  const c=JSON.parse(fs.readFileSync(ROOT+'voice/clips.json','utf8'));
  const ids=Object.keys(c.clips).sort();
  fs.writeFileSync(ROOT+'voice/clips.js',`/* made by tools/voice_lines.mjs --js: the recorded lines (Kokoro ${c.voice}) and their length in seconds */\nwindow.WARMUP_VOICE={ext:'.mp3',ids:${JSON.stringify(ids)},dur:${JSON.stringify(c.clips)}};\n`);
  console.log(ids.length+' clips listed in voice/clips.js');
}else{
  const LINES=new Function(fs.readFileSync(ROOT+'js/lines.js','utf8')+';return LINES')();
  const lines=Object.entries(LINES).map(([id,text])=>({id,text,say:text}));
  fs.writeFileSync(ROOT+'voice/lines.json',JSON.stringify({voice:VOICE,speed:SPEED,lines},null,1)+'\n');
  console.log(lines.length+' lines in voice/lines.json');
}
