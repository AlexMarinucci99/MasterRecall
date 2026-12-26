'use strict';
const api=globalThis.browser||chrome,el=id=>document.getElementById(id);
let scope=null,timer=null,generation=0;
function stop(){
  generation++;clearInterval(timer);timer=null;
  el('watch').textContent='Segui modifiche';el('preview').readOnly=false;
  el('save').disabled=!el('preview').value.trim();
  el('info').textContent='Anteprima locale modificabile.';
}
async function capture(){
  const id=generation;
  try{
    const [tab]=await api.tabs.query({active:true,currentWindow:true});
    if(!/^https?:/.test(tab.url)||scope&&(scope.id!==tab.id||scope.url!==tab.url))throw Error();
    scope=tab;
    const [frame]=await api.scripting.executeScript({target:{tabId:tab.id},args:[tab.url],func:expected=>{
      if(location.href!==expected)return null;
      const selection=window.getSelection()?.toString().trim();
      const main=document.querySelector('main')||document.querySelector('article')||document.body;
      // innerText on a detached tree includes hidden elements. Walk the rendered tree instead.
      if(selection)return selection.slice(0,200000);
      const walker=document.createTreeWalker(main,NodeFilter.SHOW_TEXT);
      const lines=[];let n,total=0;
      while((n=walker.nextNode())&&total<200000){
        const e=n.parentElement,t=n.data.trim();
        if(!t||!e||e.closest('script,style,input,textarea,select,button,form,[contenteditable],[hidden],[aria-hidden=true]')||
          !e.getClientRects().length||getComputedStyle(e).visibility!=='visible')continue;
        lines.push(t);total+=t.length+1;
      }
      return lines.join('\n').slice(0,200000);
    }});
    if(id!==generation)return;
    if(!frame.result)throw Error();
    el('preview').value=frame.result;
    el('info').textContent=(timer?'Lettura attiva · ':'')+frame.result.length+' / 200.000 caratteri';
    el('save').disabled=!!timer;
  }catch{if(id===generation){stop();el('info').textContent='Pagina cambiata, vuota o non accessibile. Riapri il pannello.'}}
}
el('read').onclick=()=>{stop();capture()};
el('watch').onclick=()=>{
  if(timer)return stop();
  stop();el('watch').textContent='Ferma lettura';
  el('preview').readOnly=el('save').disabled=true;
  timer=setInterval(capture,2500);capture();
};
el('preview').oninput=()=>{el('save').disabled=!el('preview').value.trim()};
el('save').onclick=()=>{
  const link=document.createElement('a');
  link.href=URL.createObjectURL(new Blob([el('preview').value],{type:'text/markdown'}));
  link.download='MasterRecall-'+Date.now()+'.md';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),10000);
};
window.addEventListener('pagehide',stop);
