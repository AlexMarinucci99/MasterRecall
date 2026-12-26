'use strict';
const {note,matches,merge,conflicts}=require('./core');
const {rank}=require('./memory');
const docs=Array.from({length:10000},(_,i)=>note('Doc '+i,'Decisione: opzione = '+(i%2)+'\n'+(i%20?'Walk':'Città')+' demo '.repeat(130),'Synthetic','Project '+(i%15)));
function timed(action){
  const t=performance.now();const count=action().length;
  return {ms:+(performance.now()-t).toFixed(1),count};
}
const find=()=>docs.filter(d=>matches(d,'citta'));
console.log({merge:timed(()=>merge([],docs)),cold:timed(find),warm:timed(find),
  conflicts:timed(()=>conflicts(docs)),related:timed(()=>rank(docs,'city'))});
