'use strict';
const api=globalThis.browser||chrome,el=id=>document.getElementById(id);
let scope=null,timer=null,generation=0,running=false;
function stop(){
  generation++;clearInterval(timer);timer=null;
  el('watch').textContent='Segui modifiche';el('preview').readOnly=false;
  el('mask').disabled=el('save').disabled=!el('preview').value.trim();
  el('info').textContent='Anteprima locale modificabile.';
}
async function capture(){
  if(running)return;
  running=true;
  const id=generation;
  try{
    const [tab]=await api.tabs.query({active:true,currentWindow:true});
    if(id!==generation)return;
    if(!/^https?:/.test(tab.url)||scope&&(scope.id!==tab.id||scope.url!==tab.url))throw Error();
    scope={id:tab.id,url:tab.url};
    const [frame]=await api.scripting.executeScript({target:{tabId:tab.id},args:[tab.url],func:expected=>{
      if(location.href!==expected)return null;
      const range=window.getSelection();
      const selection=range?.toString().trim();
      const excluded='script,style,input,textarea,select,button,form,[contenteditable],[hidden],[aria-hidden=true]';
      if(selection&&(range.anchorNode?.parentElement?.closest(excluded)||range.focusNode?.parentElement?.closest(excluded)))return null;
      const main=document.querySelector('main')||document.querySelector('article')||document.body;
      // innerText on a detached tree includes hidden elements. Walk the rendered tree instead.
      if(selection)return selection.slice(0,200000);
      const walker=document.createTreeWalker(main,NodeFilter.SHOW_TEXT);
      const lines=[];let n,total=0;
      while((n=walker.nextNode())&&total<200000){
        const e=n.parentElement,t=n.data.trim();
        if(!t||!e||e.closest(excluded)||
          !e.getClientRects().length||getComputedStyle(e).visibility!=='visible')continue;
        lines.push(t);total+=t.length+1;
      }
      return lines.join('\n').slice(0,200000);
    }});
    if(id!==generation)return;
    if(!frame.result)throw Error();
    el('preview').value=frame.result;
    el('info').textContent=(timer?'Lettura attiva · ':'')+frame.result.length+' / 200.000 caratteri';
    el('mask').disabled=el('save').disabled=!!timer;
  }catch{if(id===generation){stop();el('info').textContent='Pagina cambiata, vuota o non accessibile. Riapri il pannello.'}}
  finally{running=false}
}
el('read').onclick=()=>{stop();capture()};
el('watch').onclick=()=>{
  if(timer)return stop();
  stop();el('watch').textContent='Ferma lettura';
  el('preview').readOnly=el('mask').disabled=el('save').disabled=true;
  timer=setInterval(capture,2500);capture();
};
el('preview').oninput=()=>{el('mask').disabled=el('save').disabled=!el('preview').value.trim()};
el('mask').onclick=()=>{
  const text=el('preview').value;
  const masked=text.replace(/[\w.+-]{1,128}@[\w.-]{1,253}\.[a-z]{2,63}/gi,'[email]')
    .replace(/\b(?:sk-[\w-]{12,}|gh[pousr]_[\w-]{10,}|github_pat_[\w-]{10,})/g,'[chiave]')
    .replace(/\b(?:password|passwd|api[_ -]?key|token|segreto|secret)["']?(?:\s*[:=]\s*|[ \t]+(?:è|is)[ \t]+)[^\r\n]+/gi,'[dato riservato]')
    .replace(/\bBearer\s+\S+/gi,'[autorizzazione]');
  el('preview').value=masked;
  el('info').textContent=(masked===text?'Nessun dato riconosciuto. ':'Filtro parziale applicato. ')+'Verifica prima di salvare.';
};
el('save').onclick=()=>{
  const link=document.createElement('a');
  link.href=URL.createObjectURL(new Blob([el('preview').value],{type:'text/markdown'}));
  link.download='MasterRecall-'+Date.now()+'.md';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),10000);
};
window.addEventListener('pagehide',stop);
