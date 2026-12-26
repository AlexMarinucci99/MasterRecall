'use strict';
let docs=demo(),sample=true,selected=new Set(docs.slice(0,3)),project='',query='',page=0,limit=40,focus='',mode='summary',mask=true,budget=8000;
let dirty=false;
if(typeof window!=='undefined')window.addEventListener('beforeunload',event=>{
  if(dirty){event.preventDefault();event.returnValue=true}
});
const names=['Archivio','Decisioni e attività','Handoff'];
const projectNames=()=>[...new Set(docs.map(d=>d.project))].sort();
function filtered(){return docs.filter(d=>(!project||d.project===project)&&(!query||matches(d,query)))}
const badge=d=>`<span class="chip">${esc(d.project)}</span> <small>${esc(d.source)} &nbsp; ${esc(d.date)}</small>`;
function openDoc(d){
  modal(d.title,`<p>${badge(d)}</p><pre>${esc(d.text)}</pre><div class="actions"><button id="toggle" class="primary">${selected.has(d)?'Escludi da handoff':'Includi in handoff'}</button><button id="edit">Modifica</button><button id="drop" class="negative">Rimuovi</button></div>`);
  $('toggle').onclick=()=>{if(selected.has(d))selected.delete(d);else selected.add(d);$('box').close();render()};
  $('drop').onclick=()=>{if(confirm('Rimuovere questa fonte dalla sessione?')){dirty=true;docs=docs.filter(x=>x!==d);selected.delete(d);if(!projectNames().includes(project))project='';$('box').close();render()}};
  $('edit').onclick=()=>edit(d);
}
function edit(d){
  modal(d?'Modifica fonte':'Nuova nota',`<label>Progetto<input id="project" maxlength="80" value="${esc(d?.project||project||'Inbox')}"></label><label>Titolo<input id="title" maxlength="200" value="${esc(d?.title||'')}"></label><label>Testo<textarea id="body" rows="9">${esc(d?.text||'')}</textarea></label>
  ${d&&!sample?'<label class="actions"><input id="preserve" type="checkbox">Conserva anche il testo precedente in un progetto Storico</label>':''}
  <div class="actions"><button class="primary" id="commit">Salva nella sessione</button></div><p id="issue" role="alert"></p>`);
  $('commit').onclick=()=>{
    try{
      const changed=note($('title').value,$('body').value,d?.source||'Nota',$('project').value,d?.date||new Date().toISOString().slice(0,10));
      const prev=sample?[]:docs;
      let next=d&&!sample?merge([],docs.map(x=>x===d?changed:x)):merge([changed],prev);
      if((d&&!sample&&next.length!==docs.length)||(!d&&next.length===prev.length))throw Error('Fonte già presente');
      if(sample){selected.clear();focus='';mask=true;docs=[changed];sample=false}
      else{
        if(d&&d.text!==changed.text&&$('preserve').checked){
          const version=note(d.title,d.text,d.source,'Storico • '+d.project,new Date().toISOString());
          next=merge(next,[version]);
        }
        docs=next;if(d&&selected.delete(d))selected.add(changed);
      }
      dirty=true;project=changed.project;query='';page=0;limit=40;$('box').close();render();
    }catch(err){$('issue').textContent=err.message}
  };
}
function sidebar(){
  const counts=new Map();
  for(const d of docs)counts.set(d.project,(counts.get(d.project)||0)+1);
  return `<aside class="panel stack"><div class="row"><h2>Progetti</h2><span class="chip">${projectNames().length}</span></div>
  <div class="projects">${['',...projectNames()].map((p,i)=>`<button data-project="${i}" class="${p===project?'chosen':''}"><span>${esc(p||'Tutte le fonti')}</span><small>${p?counts.get(p):docs.length}</small></button>`).join('')}</div>
  <hr><h3>Passaggio di consegne</h3><div id="count"></div>
  <button class="primary" id="go">Prepara handoff →</button><button class="link" id="clearSelection">Deseleziona tutto</button></aside>`;
}
function updateCount(){
  $('count').innerHTML=`<p>${selected.size} fonti selezionate in ${new Set([...selected].map(d=>d.project)).size} progetti</p><small>La selezione resta attiva anche cambiando filtro.</small>`;
  $('go').disabled=!selected.size;
}
function list(){
  const found=filtered(),batch=found.slice(0,limit);
  const warnings=page===1?conflicts(found):[];
  const conflictsHTML=warnings.length?`<details open class="note"><summary>${warnings.length} scelte divergenti nelle fonti filtrate</summary>${warnings.slice(0,40).map(w=>`<p><b>${esc(w.project)} · ${esc(w.key)}</b><br>${[...w.choices].slice(0,10).map(([value,title])=>esc(value)+' — '+esc(title)).join('<br>')}</p>`).join('')}</details>`:'';
  const html=batch.map((d,i)=>{
    const sig=signals(d.text);
    const excerpt=page===0?`<p class="excerpt">${esc(d.text.slice(0,220))}</p>`:
      [...sig.decisions.map(x=>['Decisione',x]),...sig.tasks.map(x=>['Attività',x])].map(([k,x])=>`<p><span class="${k==='Decisione'?'tag':'chip'}">${k}</span> ${esc(x.slice(0,500))}</p>`).join('')||'<small>Nessuna frase riconosciuta.</small>';
    return `<article class="entry"><input type="checkbox" aria-label="Includi ${esc(d.title)}" data-index="${i}" ${selected.has(d)?'checked':''}><div><div class="row">${badge(d)}</div><button data-read="${i}" class="title">${esc(d.title)} ↗</button>${excerpt}</div></article>`;
  }).join('');
  $('results').innerHTML=`<div class="row"><small>${found.length} fonti trovate</small><button class="link" id="all">Seleziona risultati</button></div>${conflictsHTML}${html||'<div class="note">Nessun risultato. Puoi importare un file o aggiungere una nota.</div>'}${found.length>limit?'<button id="next">Mostra altre fonti</button>':''}`;
  document.querySelectorAll('[data-read]').forEach(b=>b.onclick=()=>openDoc(batch[+b.dataset.read]));
  document.querySelectorAll('[data-index]').forEach(b=>b.onchange=()=>{const d=batch[+b.dataset.index];b.checked?selected.add(d):selected.delete(d);updateCount()});
  $('all').onclick=()=>{found.forEach(d=>selected.add(d));list()};
  if($('next'))$('next').onclick=()=>{limit+=40;list()};
  updateCount();
}
function handoff(){
  $('root').insertAdjacentHTML('beforeend',`<div class="grid composer">
  <aside class="panel stack"><h2>Componi il contesto</h2>
  <label>Obiettivo per il prossimo agente<textarea id="focus" rows="3" maxlength="500" placeholder="Quale lavoro deve riprendere?">${esc(focus)}</textarea></label>
  <label>Formato<select id="mode"><option value="summary">Decisioni, attività ed estratti</option><option value="full">Testo delle fonti</option></select></label>
  <label>Limite di caratteri<select id="budget">${options(['2000','8000','16000','64000','250000'],String(budget))}</select></label>
  <label class="actions"><input id="mask" type="checkbox" ${mask?'checked':''}>Oscura email e alcune chiavi</label>
  <p>Filtro parziale. Controlla il testo prima di condividerlo. I limiti si applicano anche al testo delle fonti.</p><hr>
  <h3>Fonti in ordine di selezione</h3><div class="selected">${[...selected].map((d,i)=>`<button data-remove="${i}" class="link">× &nbsp; ${esc(d.project+' / '+d.title)}</button>`).join('')}</div><button id="back">← Modifica selezione</button></aside>
  <section class="panel stack"><div class="row"><h2>Anteprima Markdown</h2><span id="size" class="chip"></span></div><div class="note" id="stats"></div><textarea rows="19" id="preview" aria-label="Anteprima Markdown" readonly></textarea><div class="actions"><button id="download" class="primary">↓ Scarica .md</button><button id="copy">Copia testo</button></div></section></div>`);
  const alerts=conflicts([...selected]).length;
  const refresh=()=>{
    const r=build([...selected],budget,focus,mode,mask);
    $('preview').value=r.text;$('size').textContent=r.text.length+' caratteri · ≈ '+Math.ceil(r.text.length/4)+' token';
    $('stats').textContent=selected.size?`${r.included} fonti incluse, di cui ${r.partial} parziali. ${r.skipped} escluse per spazio. La stima dei token è indicativa. ${alerts?alerts+' scelte divergenti da controllare.':''}`:'Seleziona almeno una fonte in Archivio.';
    $('copy').disabled=$('download').disabled=!r.included;
  };
  $('mode').value=mode;$('mode').onchange=e=>{mode=e.target.value;refresh()};
  $('focus').oninput=e=>{focus=e.target.value;refresh()};
  $('budget').onchange=e=>{budget=+e.target.value;refresh()};
  $('mask').onchange=e=>{mask=e.target.checked;refresh()};
  $('back').onclick=()=>{page=0;render()};
  document.querySelectorAll('[data-remove]').forEach(b=>b.onclick=()=>{selected.delete([...selected][+b.dataset.remove]);render()});
  $('download').onclick=()=>save('MasterRecall-handoff.md',$('preview').value);
  $('copy').onclick=async()=>{try{await navigator.clipboard.writeText($('preview').value);tell('Handoff copiato')}catch{$('preview').select();tell('Premi Ctrl+C per copiare il testo selezionato')}};
  refresh();
}
function render(){
  tabs(names,page,i=>{page=i;render()});
  $('root').innerHTML=`<div class="head"><div><h1>${['Memoria dei progetti','Decisioni e attività','Passaggio di consegne'][page]}</h1><p>${sample?'Esempi sintetici · La prima importazione o modifica sostituisce la demo.':'Sessione temporanea · Salva un backup prima di chiudere.'}</p></div>
  <div class="actions"><button id="backup">↓ Backup JSON</button><button id="note">＋ Nota</button><button class="link" id="clear">Svuota</button></div></div>`;
  $('backup').onclick=()=>modalBackup();
  $('note').onclick=()=>edit();
  $('clear').onclick=()=>{if(confirm('Svuotare l’intera sessione? Le modifiche senza backup andranno perse.')){dirty=false;docs=[];sample=false;selected.clear();project=query=focus='';mask=true;page=0;render()}};
  if(page===2){handoff();return}
  $('root').insertAdjacentHTML('beforeend',`<div class="grid library">${sidebar()}<section class="panel">
  <input id="search" type="search" aria-label="Cerca nelle fonti" placeholder="Cerca nel testo, nel titolo o nel progetto…" value="${esc(query)}">
  ${page===1?'<p class="note">Frasi candidate riconosciute con parole chiave in italiano e inglese. Per confrontare valori diversi nello stesso progetto usa «Decisione: chiave = valore».</p>':''}
  <div id="results"></div></section></div>`);
  const ps=['',...projectNames()];
  document.querySelectorAll('[data-project]').forEach(b=>b.onclick=()=>{project=ps[+b.dataset.project];limit=40;render()});
  $('search').oninput=e=>{query=e.target.value;limit=40;list()};
  $('go').onclick=()=>{page=2;render();scrollTo(0,0)};
  $('clearSelection').onclick=()=>{selected.clear();list()};
  list();
}
function modalBackup(){
  modal('Backup completo',`<p>Comprende tutte le ${docs.length} fonti in chiaro, anche quelle non selezionate, con progetti e date. Il filtro dei dati riservati vale solo per l’handoff. Conserva il file in un luogo privato.</p><div class="actions"><button id="ok" class="primary">Salva backup locale</button></div>`);
  $('ok').onclick=()=>{save('MasterRecall-backup.json',JSON.stringify({format:'MasterRecall/1',docs}),'application/json');dirty=false;$('box').close()};
}
async function readFiles(files,project){
  if(files.reduce((sum,f)=>sum+f.size,0)>64000000)throw Error('Selezione superiore a 64 MB');
  const extra=[];
  for(const f of files){
    if(/\.zip$/i.test(f.name)){
      const z=await unzip(await f.arrayBuffer(),n=>/(^|\/)conversations(?:-\d+)?\.json$/i.test(n));
      if(!z.size)throw Error('ZIP senza conversations.json');
      for(const [name,s] of z)extra.push(...parseJSON(s,name,project));
    }else if(/\.json$/i.test(f.name))extra.push(...parseJSON(await f.text(),f.name,project));
    else if(/\.(md|txt)$/i.test(f.name))extra.push(note(f.name,await f.text(),f.name,project));
    else throw Error('Estensione non supportata');
  }
  if(!extra.length)throw Error('Nessuna fonte trovata');
  return extra;
}
$('files').multiple=true;$('files').accept='.json,.md,.txt,.zip';
$('pick').onclick=()=>{
  modal('Importa fonti',`<p>Seleziona note Markdown o TXT, conversazioni JSON di ChatGPT o Claude, ZIP con conversations.json o un backup MasterRecall. Un backup mantiene i progetti originali. I file restano in memoria.</p>
  <label>Progetto di destinazione<input id="destination" maxlength="80" value="${esc(sample?'Inbox':project||'Inbox')}"></label>
  <div class="actions"><button class="primary" id="choose">Scegli file</button></div><p id="issue" role="status"></p>`);
  $('choose').onclick=()=>$('files').click();
};
$('files').onchange=async e=>{
  const files=[...e.target.files];e.target.value='';if(!files.length)return;
  const status=$('issue'),btn=$('choose');btn.disabled=true;status.textContent='Lettura locale…';
  try{
    const extra=await readFiles(files,$('destination').value);
    if(!status.isConnected||!$('box').open)return;
    const prev=sample?[]:docs,next=merge(prev,extra);
    if(sample){selected.clear();focus='';mask=true;sample=false}
    dirty=true;docs=next;page=0;project=query='';limit=40;$('box').close();render();
    tell((next.length-prev.length)+' fonti aggiunte · '+(prev.length+extra.length-next.length)+' duplicati ignorati');
  }catch(err){status.textContent='Importazione annullata. '+err.message;btn.disabled=false}
};
$('guide').onclick=()=>modal('Usare MasterRecall',`<h3>1 · Raccogli</h3><p>Importa testi, conversazioni o un backup. Nei JSON ChatGPT si segue il ramo attivo se presente. Allegati, immagini, messaggi di sistema e strumenti non vengono importati.</p>
<h3>2 · Verifica</h3><p>Controlla i suggerimenti per decisioni e attività. Apri il titolo di una fonte per leggerla, modificarla o spostarla in un altro progetto.</p>
<h3>3 · Trasferisci</h3><p>Seleziona soltanto le fonti da condividere. Rileggi l’anteprima e verifica eventuali tagli. Il conteggio approssima un token ogni quattro caratteri.</p>
<h3>4 · Conserva</h3><p>Il backup JSON è in chiaro e comprende tutte le fonti. La sessione termina chiudendo o ricaricando la pagina. Nessun salvataggio automatico.</p>`);
render();
