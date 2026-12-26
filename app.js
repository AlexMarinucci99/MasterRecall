'use strict';
let docs=demo(),sample=true,selected=new Set(docs.slice(0,3)),project='',query='',page=0,limit=40,focus='',mode='summary',mask=true,budget=8000;
let dirty=false,reviews=new Map(),reviewLimit=20;
if(typeof window!=='undefined')window.addEventListener('beforeunload',event=>{
  if(dirty){event.preventDefault();event.returnValue=true}
});
function changedSelection(){if(!sample)dirty=true}
const names=['Archivio','Decisioni e attività','Handoff','Mappa','Cassaforte'];
let semantic=false,graphCenter=null,activeVersion='',sessionID=0;
function snapshot(){
  const ids=new Map(docs.map((d,i)=>[d,i]));
  return {format:'MasterRecall/session-2',docs,reviews:Memory.storeReviews(reviews,ids),selection:[...selected].map(d=>ids.get(d)),focus,mode,budget,mask};
}
function restoreState(state,version){
  if(state?.format!=='MasterRecall/session-2'||!Array.isArray(state.docs)||!Array.isArray(state.selection))throw Error('Contenuto non supportato');
  const next=merge([],state.docs.map(d=>note(d.title,d.text,d.source,d.project,d.date)));
  if(next.length!==state.docs.length||state.selection.some(i=>!Number.isInteger(i)||i<0||i>=next.length))throw Error('Selezione non valida');
  const restored=Memory.loadReviews(next,state.reviews);
  if((!sample||reviews.size)&&docs.length&&!confirm('Sostituire la sessione corrente? Le modifiche non salvate andranno perse.'))return false;
  reviews=restored;docs=next;selected=new Set(state.selection.map(i=>next[i]));
  focus=String(state.focus??'').slice(0,500);mode=['full','goal','summary'].includes(state.mode)?state.mode:'summary';
  budget=[2000,8000,16000,64000,250000].includes(state.budget)?state.budget:8000;
  mask=state.mask!==false;sample=false;dirty=false;activeVersion=version;
  project=query='';page=0;limit=40;graphCenter=null;sessionID++;
  return true;
}
function resetSession(){
  $('box').innerHTML='';
  sessionID++;activeVersion='';dirty=false;reviews.clear();revisions.clear();docs=[];conflictCache=null;sample=false;
  selected.clear();project=query=focus='';mask=true;mode='summary';budget=8000;
  graphCenter=null;page=0;limit=40;semantic=false;render();
}
function vaultPane(){
  $('root').insertAdjacentHTML('beforeend',`<div class="grid half">
  <section class="panel stack">
  <div class="row"><h2>Nuova versione cifrata</h2><span class="chip">${docs.length} ${L('fonti','sources')}</span></div>
  <p>Include tutte le fonti, la selezione, il budget e l’obiettivo. Ogni salvataggio crea una versione indipendente. Conserva la frase in un posto sicuro. Se la perdi non è recuperabile.</p>
  <label>Frase segreta<input type="password" id="pass" autocomplete="new-password" minlength="12" placeholder="Almeno 12 caratteri"></label>
  <label>Ripeti la frase<input type="password" id="repeat" autocomplete="new-password"></label>
  <div class="actions"><button id="store" class="primary">Salva nel browser</button><button id="pack">↓ File cifrato</button></div>
  <div class="note">Le versioni nel browser dipendono da profilo e indirizzo. Puoi perderle cancellando i dati del sito. Scarica anche una copia .mrv prima di cambiare dispositivo o account.</div>
  <button id="lock">Chiudi sessione e svuota la vista</button>
  </section>
  <section class="panel stack"><h2>Ripristina una versione</h2>
  <p>Seleziona un salvataggio locale o scegli un file .mrv. Le versioni possono avere frasi diverse.</p>
  <label>Salvataggi locali<select id="versions"><option value="">Caricamento…</option></select></label>
  <label>Frase di questa versione<input type="password" id="unlock" autocomplete="off"></label>
  <div class="actions"><button id="restore" class="primary">Ripristina</button><button id="loadPacket">Apri .mrv</button>
  <button id="removeVersion" class="negative">Elimina versione</button></div>
  <input hidden id="packet" type="file" accept=".mrv">
  <hr><p id="vaultInfo" role="status">${activeVersion?'Sessione caricata da '+esc(activeVersion):'Nessuna versione aperta.'}</p>
  <small>Il backup JSON tradizionale rimane leggibile in chiaro. La cifratura protegge le copie salvate, non una sessione aperta.</small></section></div>`);
  const info=$('vaultInfo'),select=$('versions'),guard=sessionID;
  let busy=false;
  const refresh=async()=>{
    try{
      const keys=(await Vault.run('keys')).sort().reverse();
      select.innerHTML=keys.length?options(keys,keys[0]):'<option value="">Nessun salvataggio</option>';
    }catch{select.innerHTML='<option value="">Spazio locale non disponibile</option>'}
    if(!info.isConnected)return;
    $('restore').disabled=$('removeVersion').disabled=!select.value;
  };
  const action=async fn=>{
    if(busy)return;
    busy=true;info.textContent='Operazione in corso…';
    try{await fn()}catch(err){info.textContent=err.message}
    finally{busy=false}
  };
  function alive(){return info.isConnected&&guard===sessionID}
  for(const id of ['store','pack'])$(id).onclick=()=>action(async()=>{
    if(!docs.length)throw Error('Aggiungi almeno una fonte');
    const password=$('pass').value;
    if(password!==$('repeat').value)throw Error('Le frasi non coincidono');
    $('pass').value=$('repeat').value='';
    const packet=await Vault.seal(snapshot(),password);
    if(!alive())return;
    const when=new Date().toISOString();
    if(id==='store'){
      await Vault.run('save',when,packet);
      if(!alive())return;
      activeVersion=when;dirty=false;info.textContent='Versione salvata · '+when;await refresh();
    }else{
      save('MasterRecall-'+when.replace(/[:.]/g,'-')+'.mrv',JSON.stringify(packet),'application/octet-stream');
      info.textContent='Download avviato. Verifica la copia prima di chiudere.';
    }
  });
  const restore=async(packet,name)=>{
    if(!alive())return;
    const password=$('unlock').value;$('unlock').value='';
    if(!password)throw Error('Inserisci prima la frase della versione');
    const state=await Vault.unseal(packet,password);
    if(!alive())return;
    if(restoreState(state,name)){$('box').innerHTML='';render();tell('Versione ripristinata')}else info.textContent='Ripristino annullato';
  };
  $('restore').onclick=()=>action(async()=>{
    const id=select.value;
    const record=await Vault.run('get',id);
    if(!record)throw Error('Versione non trovata');
    await restore(record.packet,id);
  });
  $('loadPacket').onclick=()=>{if(!$('unlock').value){info.textContent='Inserisci la frase prima di scegliere il file.';return}$('packet').click()};
  $('packet').onchange=e=>action(async()=>{
    const file=e.target.files[0];e.target.value='';if(!file)return;
    if(file.size>129000000)throw Error('File troppo grande');
    await restore(JSON.parse(await file.text()),file.name);
  });
  $('removeVersion').onclick=()=>action(async()=>{
    const id=select.value;
    if(!confirm('Eliminare definitivamente dal browser la versione '+id+'?')){info.textContent='Eliminazione annullata';return}
    await Vault.run('delete',id);
    if(id===activeVersion){activeVersion='';dirty=true}
    info.textContent='Versione eliminata';await refresh();
  });
  $('lock').onclick=()=>{if(!busy&&confirm('Chiudere la sessione? Le modifiche non salvate andranno perse.'))resetSession()};
  if(typeof indexedDB!=='undefined')refresh();
}
function graph(){
  const list=filtered();
  const center=list.includes(graphCenter)?graphCenter:list[0];
  const related=center?Memory.related(list,center):[];
  const nodes=center?[center,...related.map(x=>x.d)]:[];
  const positions=nodes.map((d,i)=>{
    const angle=Math.PI*2*(i-1)/related.length-Math.PI/2;
    return i?[325+217*Math.cos(angle),210+157*Math.sin(angle)]:[325,210];
  });
  const svg=`<svg viewBox="0 0 650 430" aria-label="Mappa delle fonti correlate" role="group">
    ${positions.slice(1).map(([x,y],i)=>`<path d="M325 210 L${x} ${y}" stroke="var(--line)" stroke-width="${1+related[i].score*6}"/>`).join('')}
    ${nodes.map((d,i)=>`<g role="button" tabindex="0" data-node="${i}" aria-label="${esc(d.title)}" transform="translate(${positions[i].join(' ')})">
      <title>${esc(d.title)}</title><circle r="${i?18:26}" fill="${i?'var(--line)':'var(--accent)'}" stroke="var(--accent)" stroke-width="2"/>
      <text text-anchor="middle" y="5" font-weight="700" fill="${i?'var(--ink)':'var(--paper)'}">${i||'◎'}</text>
      <text text-anchor="middle" y="43" font-size="13" fill="var(--ink)">${esc(d.title.length>20?d.title.slice(0,18)+'…':d.title)}</text></g>`).join('')}</svg>`;
  $('root').insertAdjacentHTML('beforeend',`<div class="grid two"><section class="panel stack">
    <div class="row"><h2>Connessioni</h2><button class="link" id="allDocs">Rimuovi filtri</button></div>
    <p>Seleziona un nodo per portarlo al centro. La vicinanza dipende da termini e concetti condivisi. Il grafico mostra al massimo otto collegamenti.</p>
    ${center?`<label>Fonte centrale<select id="hub">${list.map((d,i)=>`<option value="${i}" ${d===center?'selected':''}>${esc(d.project+' · '+d.title)}</option>`).join('')}</select></label>${svg}`:'<p>Nessuna fonte visibile.</p>'}
  </section><section class="panel stack"><h2>${center?esc(center.title):'Fonti'}</h2>
  ${center?'<button id="readHub">Apri la fonte</button>':''}
  ${related.map((e,i)=>`<div class="relation"><button class="link" data-node="${i+1}">${i+1}. ${esc(e.d.title)}</button><p>${esc(e.terms.join(' · '))}</p></div>`).join('')||'<p>Nessuna relazione trovata nel perimetro.</p>'}
  <hr><h3>Cronologia · ultime 20 fonti datate</h3>
  ${list.map((d,i)=>({d,i})).filter(x=>x.d.date).sort((a,b)=>b.d.date.localeCompare(a.d.date)).slice(0,20).map(({d,i})=>`<button class="link" data-date="${i}">${esc(d.date.slice(0,10)+' · '+d.title)}</button>`).join('')}</section></div>`);
  $('allDocs').onclick=()=>{project=query='';render()};
  if(!center)return;
  $('hub').onchange=e=>{graphCenter=list[+e.target.value];render()};
  $('readHub').onclick=()=>openDoc(center);
  document.querySelectorAll('[data-node]').forEach(el=>{
    el.onclick=()=>{if(+el.dataset.node===0)openDoc(center);else{graphCenter=nodes[+el.dataset.node];render()}};
    el.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();el.onclick()}};
  });
  document.querySelectorAll('[data-date]').forEach(b=>b.onclick=()=>{graphCenter=list[+b.dataset.date];render()});
}

const projectNames=()=>[...new Set(docs.map(d=>d.project))].sort();
function filtered(){
  const scope=project?docs.filter(d=>d.project===project):docs;
  if(!query.trim())return scope;
  return semantic?Memory.rank(scope,query):scope.filter(d=>matches(d,query));
}
const badge=d=>`<span class="chip">${esc(d.project)}</span> <small>${esc(d.source)} &nbsp; ${esc(d.date)}</small>`;
function openDoc(d){
  modal(d.title,`<p>${badge(d)}</p><pre>${esc(d.text)}</pre><div class="actions"><button id="toggle" class="primary">${selected.has(d)?'Escludi da handoff':'Includi in handoff'}</button><button id="edit">Modifica</button><button id="drop" class="negative">Rimuovi</button></div>`);
  $('toggle').onclick=()=>{changedSelection();if(selected.has(d))selected.delete(d);else selected.add(d);$('box').close();render()};
  $('drop').onclick=()=>{if(confirm('Rimuovere questa fonte dalla sessione?')){graphCenter=null;dirty=true;docs=docs.filter(x=>x!==d);reviews=Memory.reconcile(docs,reviews);selected.delete(d);if(!projectNames().includes(project))project='';$('box').close();render()}};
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
      if(sample&&reviews.size&&!confirm(L('Sostituire la demo e le sue decisioni?','Replace demo and its decisions?')))return;
      if(sample){reviews.clear();selected.clear();focus='';mask=true;docs=[changed];sample=false}
      else{
        if(d&&d.text!==changed.text&&$('preserve').checked){
          const version=note(d.title,d.text,d.source,'Storico • '+d.project,new Date().toISOString());
          next=merge(next,[version]);
        }
        docs=next;reviews=Memory.reconcile(docs,reviews);if(d&&selected.has(d))selected=new Set([...selected].map(x=>x===d?changed:x));
      }
      graphCenter=null;dirty=true;project=changed.project;query='';page=0;limit=40;$('box').close();render();
    }catch(err){$('issue').textContent=err.message}
  };
}
function sidebar(){
  const counts=new Map();
  for(const d of docs)counts.set(d.project,(counts.get(d.project)||0)+1);
  return `<aside class="panel stack"><div class="row"><h2>Progetti</h2><span class="chip">${projectNames().length}</span></div>
  <div class="projects">${['',...projectNames()].map((p,i)=>`<button data-project="${i}" class="${p===project?'chosen':''}"><span>${esc(p||L('Tutte le fonti','All sources'))}</span><small>${p?counts.get(p):docs.length}</small></button>`).join('')}</div>
  <hr><h3>Passaggio di consegne</h3><div id="count"></div>
  <button class="primary" id="go">Prepara handoff →</button><button class="link" id="clearSelection">Deseleziona tutto</button></aside>`;
}
function updateCount(){
  const n=new Set([...selected].map(d=>d.project)).size;
  $('count').innerHTML=`<p>${selected.size} ${selected.size===1?L('fonte','source'):L('fonti','sources')} · ${n} ${n===1?L('progetto','project'):L('progetti','projects')}</p><small>La selezione resta attiva anche cambiando filtro.</small>`;
  $('go').disabled=!selected.size;translateUI($('count'));
}
function reviewPanel(groups){
  if(!groups.length)return '';
  const count=groups.filter(g=>reviews.has(g.id)).length;
  return `<details open class="note review"><summary>${L('Decisioni da verificare','Decisions to review')} · ${groups.length-count} / ${groups.length}</summary>
    <p>${L('Scegli una versione per l’handoff. I testi originali restano integri.','Choose a version for the handoff. Original sources stay intact.')}</p>
    ${groups.slice(0,reviewLimit).map((g,i)=>{
      const r=reviews.get(g.id);
      return `<div class="row"><div><small>${esc(g.project)}</small><h3>${esc(g.key)}</h3>
        <p>${r?'✓ '+esc(r.choice):g.choices.size+L(' alternative',' options')}</p></div>
        <button data-review="${i}">${r?L('Rivedi','Review'):L('Confronta','Compare')}</button></div>`;
    }).join('')}
    ${groups.length>reviewLimit?`<button id="reviewMore">${L('Mostra altre decisioni','Show more decisions')}</button>`:''}</details>`;
}
function reviewChoice(group){
  const current=reviews.get(group.id);
  const items=group.evidence;
  let index=current?items.findIndex(x=>x.doc===current.doc&&x.line===current.line):-1;
  modal(L('Confronta le fonti','Compare sources'),`<div class="stack review"><p>${esc(group.project)} · <b>${esc(group.key)}</b></p>
    <p>${L('La scelta appare nell’handoff solo se includi la fonte scelta. Salva in Cassaforte per conservarla.','The handoff includes your choice only when the chosen source is selected. Save to Vault to keep it.')}</p>
    <div id="choices"></div>
    <label>${L('Motivazione facoltativa','Optional rationale')}<textarea id="why" maxlength="300" rows="2">${esc(current?.why||'')}</textarea></label>
    <div class="actions"><button id="decide" class="primary" ${index<0?'disabled':''}>${L('Conferma scelta','Confirm choice')}</button>
      ${current?`<button id="reopen">${L('Riapri decisione','Reopen decision')}</button>`:''}</div></div>`);
  let start=index<0?0:Math.floor(index/10)*10;
  function choices(){
    $('choices').innerHTML=items.slice(start,start+10).map(({doc,line,choice,quote},i)=>`<label class="choice">
      <input type="radio" name="choice" value="${i+start}" ${index===i+start?'checked':''}>
      <span><b>${esc(choice)}</b><small>${esc([doc.title,doc.source,doc.date].filter(Boolean).join(' · '))} · ${L('riga','line')} ${line}</small>
      <span>${esc(quote)}</span></span></label>`).join('')+
      (items.length>10?`<div class="actions"><button id="prevGroup" ${start?'':'disabled'}>←</button>${start+1}–${Math.min(items.length,start+10)} / ${items.length}<button id="nextGroup" ${start+10>=items.length?'disabled':''}>→</button></div>`:'');
    if(items.length>10){
      $('prevGroup').onclick=()=>{start-=10;choices()};
      $('nextGroup').onclick=()=>{start+=10;choices()};
    }
    $('choices').onchange=e=>{index=Number(e.target.value);$('decide').disabled=false};
  }
  choices();
  const finish=()=>{dirty=!sample||reviews.size>0;$('box').close();list()};
  $('decide').onclick=()=>{
    if(!current&&reviews.size>=1000)return tell(L('Limite di 1.000 decisioni','Limit of 1,000 decisions'));
    reviews.set(group.id,Memory.decide(group,index,$('why').value));finish();
  };
  if(current)$('reopen').onclick=()=>{reviews.delete(group.id);finish()};
}
function reviewedContext(){
  return Memory.reviewed([...selected],budget,focus,mode,mask,reviews);
}
let conflictCache;
function allConflicts(){
  if(conflictCache?.docs!==docs)conflictCache={docs,groups:conflicts(docs)};
  return conflictCache.groups;
}
function list(){
  const found=filtered(),batch=found.slice(0,limit);
  // Compare the entire project even when the query matches only one side.
  const visible=new Set(found);
  const warnings=page===1?allConflicts()
    .filter(g=>g.evidence.some(e=>visible.has(e.doc))).sort((a,b)=>Number(reviews.has(a.id))-Number(reviews.has(b.id))):[];
  const conflictsHTML=reviewPanel(warnings);
  const html=batch.map((d,i)=>{
    const sig=page===1?signals(d.text):null;
    const excerpt=page===0?`<p class="excerpt">${esc(d.text.slice(0,220))}</p>`:
      [...sig.decisions.map(x=>['Decisione',x]),...sig.tasks.map(x=>['Attività',x])].map(([k,x])=>`<p><span class="${k==='Decisione'?'tag':'chip'}">${k}</span> ${esc(x.slice(0,500))}</p>`).join('')||'<small>Nessuna frase riconosciuta.</small>';
    return `<article class="entry"><input type="checkbox" aria-label="Includi ${esc(d.title)}" data-index="${i}" ${selected.has(d)?'checked':''}><div><div class="row">${badge(d)}</div><button data-read="${i}" class="title">${esc(d.title)} ↗</button>${excerpt}</div></article>`;
  }).join('');
  $('results').innerHTML=`<div class="row"><small>${found.length} ${found.length===1?L('fonte trovata','source found'):L('fonti trovate','sources found')}</small><button class="link" id="all">Seleziona risultati</button></div>${conflictsHTML}${html||'<div class="note">Nessun risultato. Puoi importare un file o aggiungere una nota.</div>'}${found.length>limit?'<button id="next">Mostra altre fonti</button>':''}`;
  document.querySelectorAll('[data-review]').forEach(b=>b.onclick=()=>reviewChoice(warnings[+b.dataset.review]));
  if($('reviewMore'))$('reviewMore').onclick=()=>{reviewLimit+=20;list()};
  document.querySelectorAll('[data-read]').forEach(b=>b.onclick=()=>openDoc(batch[+b.dataset.read]));
  document.querySelectorAll('[data-index]').forEach(b=>b.onchange=()=>{const d=batch[+b.dataset.index];changedSelection();b.checked?selected.add(d):selected.delete(d);updateCount()});
  $('all').onclick=()=>{changedSelection();found.forEach(d=>selected.add(d));list()};
  if($('next'))$('next').onclick=()=>{limit+=40;list()};
  updateCount();translateUI($('results'));
}
function handoff(){
  $('root').insertAdjacentHTML('beforeend',`<div class="grid composer">
  <aside class="panel stack"><h2>Componi il contesto</h2>
  <label>Obiettivo per il prossimo agente<textarea id="focus" rows="3" maxlength="500" placeholder="${L('Quale lavoro deve riprendere?','What should the next agent work on?')}" >${esc(focus)}</textarea></label>
  <label>Formato<select id="mode"><option value="summary">Decisioni, attività ed estratti</option><option value="goal">Passaggi pertinenti all’obiettivo</option><option value="full">Testo delle fonti</option></select></label>
  <label>Limite di caratteri<select id="budget">${options(['2000','8000','16000','64000','250000'],String(budget))}</select></label>
  <label class="actions"><input id="mask" type="checkbox" ${mask?'checked':''}>Oscura email e alcune chiavi</label>
  <p>Filtro parziale. Controlla il testo prima di condividerlo. I limiti si applicano anche al testo delle fonti.</p><hr>
  <h3>Fonti in ordine di selezione</h3><div class="selected">${[...selected].map((d,i)=>`<button data-remove="${i}" class="link">× &nbsp; ${esc(d.project+' / '+d.title)}</button>`).join('')}</div><button id="back">← Modifica selezione</button></aside>
  <section class="panel stack"><div class="row"><h2>Anteprima Markdown</h2><span id="size" class="chip"></span></div><div class="note" id="stats"></div><textarea rows="19" id="preview" aria-label="Anteprima Markdown" readonly></textarea><details class="note"><summary>Verifica la migrazione</summary><div id="coverage"></div></details><div class="actions"><button id="download" class="primary">↓ Scarica .md</button><button id="exact">Token</button><button id="copy">Copia testo</button></div></section></div>`);
  const refresh=()=>{
    const r=reviewedContext(),alerts=r.unresolved;
    const audit=Memory.coverage([...selected],r.text,mask);
    $('coverage').innerHTML=`<p>${audit.all-audit.missing.length} di ${audit.all} frasi candidate conservate integralmente. Verifica le altre prima dell’uso.</p>${audit.missing.slice(0,15).map(l=>`<p>• ${esc(l.slice(0,220))}</p>`).join('')}`;
    $('preview').value=r.text;$('size').textContent=r.text.length+L(' caratteri · ≈ ',' characters · ≈ ')+Math.ceil(r.text.length/4)+' token';
    $('stats').textContent=selected.size?`Fonti incluse ${r.included} · parziali ${r.partial} · escluse ${r.skipped}. La stima dei token è indicativa. ${alerts?'Possibili conflitti da controllare · '+alerts:''}`:'Seleziona almeno una fonte in Archivio.';
    if(en)$('stats').textContent=selected.size?`${r.included} sources included, ${r.partial} partial, ${r.skipped} omitted. Estimated tokens. Potential conflicts: ${alerts}.`:'Select at least one source in Library.';
    if(r.confirmed||r.omittedReviews)$('stats').textContent+=L(' Scelte confermate incluse · ',' Confirmed decisions included · ')+r.confirmed+L(' · omesse per spazio · ',' · omitted for space · ')+r.omittedReviews;
    $('copy').disabled=$('download').disabled=!r.included;
  };
  $('mode').value=mode;$('mode').onchange=e=>{changedSelection();mode=e.target.value;refresh()};
  let timer;
  const preview=$('preview');
  $('focus').oninput=e=>{
    changedSelection();focus=e.target.value;
    $('copy').disabled=$('download').disabled=true;
    clearTimeout(timer);
    timer=setTimeout(()=>{if(preview.isConnected)refresh()},200);
  };
  $('budget').onchange=e=>{changedSelection();budget=+e.target.value;refresh()};
  $('mask').onchange=e=>{changedSelection();mask=e.target.checked;refresh()};
  $('back').onclick=()=>{page=0;render()};
  document.querySelectorAll('[data-remove]').forEach(b=>b.onclick=()=>{changedSelection();selected.delete([...selected][+b.dataset.remove]);render()});
  $('download').onclick=()=>save('MasterRecall-handoff.md',$('preview').value);
  $('exact').onclick=()=>servicePane('tokens');
  $('copy').onclick=async()=>{try{await navigator.clipboard.writeText($('preview').value);tell('Handoff copiato')}catch{$('preview').select();tell('Premi Ctrl+C per copiare il testo selezionato')}};
  refresh();
}
function render(){if(conflictCache?.docs!==docs)conflictCache=null;draw();translateUI($('root'))}
function draw(){
  if(!$('box').open)$('box').innerHTML='';
  tabs(en?['Library','Decisions & tasks','Handoff','Map','Vault']:names,page,i=>{page=i;render()});
  $('root').innerHTML=`<div class="head"><div><h1>${['Memoria dei progetti','Decisioni e attività','Passaggio di consegne','Mappa delle conoscenze','Cassaforte locale'][page]}</h1><p>${sample?'Esempi sintetici · La prima importazione o modifica sostituisce la demo.':(dirty?'Modifiche da salvare · Usa Cassaforte per una copia cifrata.':'Sessione in memoria · Nessun salvataggio automatico.')}</p></div>
  <div class="actions"><button id="backup">↓ Backup JSON</button><button id="note">＋ Nota</button><button class="link" id="clear">Svuota</button></div></div>`;
  $('backup').onclick=()=>modalBackup();
  $('note').onclick=()=>edit();
  $('clear').onclick=()=>{if(confirm('Svuotare l’intera sessione? Le modifiche senza backup andranno perse.')){resetSession()}};
  if(page===2){handoff();return}
  if(page===3){graph();return}
  if(page===4){vaultPane();return}
  $('root').insertAdjacentHTML('beforeend',`<div class="grid library">${sidebar()}<section class="panel">
  <div class="row"><label class="actions" style="margin-bottom:10px"><input id="semantic" type="checkbox" ${semantic?'checked':''}>Cerca anche concetti affini</label><small>${semantic?'Punteggio per termini e sinonimi IT/EN':'Tutte le parole'}</small></div>
  <input id="search" type="search" aria-label="Cerca nelle fonti" placeholder="${L('Cerca nel testo, nel titolo o nel progetto…','Search text, title or project…')}" value="${esc(query)}">
  ${page===1?'<p class="note">Verifica i suggerimenti nelle fonti. Per un confronto esplicito usa «Decisione: chiave = valore».</p>':''}
  <div id="results"></div></section></div>`);
  const ps=['',...projectNames()];
  document.querySelectorAll('[data-project]').forEach(b=>b.onclick=()=>{project=ps[+b.dataset.project];limit=40;render()});
  $('semantic').onchange=e=>{semantic=e.target.checked;limit=40;render()};
  let delay;
  const search=$('search');
  search.oninput=e=>{
    query=e.target.value;limit=40;clearTimeout(delay);
    if(docs.length<200)return list();
    $('results').innerHTML='<p>Ricerca in corso…</p>';
    delay=setTimeout(()=>{if(search.isConnected)list()},160);
  };
  $('go').onclick=()=>{page=2;render();scrollTo(0,0)};
  $('clearSelection').onclick=()=>{changedSelection();selected.clear();list()};
  list();
}
function modalBackup(){
  modal('Backup completo',`<p>Comprende tutte le ${docs.length} fonti in chiaro, anche quelle non selezionate, con progetti e date. Per mantenere anche decisioni e selezione usa la Cassaforte. Il filtro dei dati riservati vale solo per l’handoff. Conserva il file in un luogo privato.</p><div class="actions"><button id="ok" class="primary">Salva backup locale</button></div>`);
  $('ok').onclick=()=>{save('MasterRecall-backup.json',JSON.stringify({format:'MasterRecall/1',docs}),'application/json');if(!reviews.size)dirty=false;$('box').close()};
}
async function readFiles(files,project){
  if(files.reduce((sum,f)=>sum+f.size,0)>64000000)throw Error('Selezione superiore a 64 MB');
  const extra=[];
  for(const f of files){
    if(/\.zip$/i.test(f.name)){
      const z=await unzip(await f.arrayBuffer(),n=>/(^|\/)conversations(?:-\d+)?\.json$/i.test(n)||/(^|\/)(README|CHANGELOG|CONTRIBUTING|AGENTS|HANDOFF)\.md$/i.test(n));
      if(!z.size)throw Error('ZIP senza conversazioni o documenti di progetto compatibili');
      for(const [name,s] of z){
        if(/\.md$/i.test(name))extra.push(note(name,s,f.name,project));
        else extra.push(...Memory.adapter(s,name,project));
      }
    }else if(/\.jsonl?$/i.test(f.name))extra.push(...Memory.adapter(await f.text(),f.name,project));
    else if(/\.(md|txt)$/i.test(f.name))extra.push(note(f.name,await f.text(),f.name,project));
    else throw Error('Estensione non supportata');
  }
  if(!extra.length)throw Error('Nessuna fonte trovata');
  return extra;
}
$('files').multiple=true;$('files').accept='.json,.jsonl,.md,.txt,.zip';
$('pick').onclick=()=>{
  modal('Importa fonti',`<p>Seleziona note MD o TXT, JSON ChatGPT, Claude o Gemini, JSONL Codex o Claude Code, backup JSON o ZIP di conversazioni e repository. Dai repository importiamo solo README, CHANGELOG, AGENTS, HANDOFF e CONTRIBUTING in Markdown. Per il formato .mrv usa Cassaforte. Un backup mantiene i progetti originali. I file restano in memoria.</p>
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
    if(sample&&reviews.size&&!confirm(L('Sostituire la demo e le sue decisioni?','Replace demo and its decisions?'))){
      status.textContent=L('Importazione annullata. Puoi scegliere un altro file.','Import cancelled. Choose another file.');return;
    }
    if(sample){reviews.clear();selected.clear();focus='';mask=true;sample=false;graphCenter=null}
    dirty=true;docs=next;reviews=Memory.reconcile(docs,reviews);page=0;project=query='';limit=40;$('box').close();render();
    tell((next.length-prev.length)+' fonti aggiunte · '+(prev.length+extra.length-next.length)+' duplicati ignorati');
  }catch(err){status.textContent='Importazione annullata. '+err.message}
  finally{btn.disabled=false}
};
$('guide').onclick=()=>modal('Usare MasterRecall',`<h3>1 · Raccogli</h3><p>Per salvare una pagina come Markdown puoi usare l’estensione opzionale nella cartella extension del progetto. Importa testi, conversazioni o un backup. Nei JSON ChatGPT si segue il ramo attivo se presente. Allegati, immagini, messaggi di sistema e strumenti non vengono importati.</p>
<h3>2 · Verifica</h3><p>In Decisioni e attività scegli Confronta per leggere le alternative e indicare la scelta valida. Puoi riaprirla in qualsiasi momento. Includi la fonte scelta nell’handoff e salva la revisione in Cassaforte. Apri il titolo di una fonte per leggerla, modificarla o spostarla in un altro progetto.</p>
<h3>3 · Trasferisci</h3><p>Seleziona soltanto le fonti da condividere. Rileggi l’anteprima e verifica eventuali tagli. Il conteggio approssima un token ogni quattro caratteri.</p>
<h3>4 · Conserva</h3><p>Il backup JSON è in chiaro e comprende tutte le fonti. Usa Cassaforte per salvare versioni cifrate nel browser o in file .mrv. Mappa mostra i collegamenti basati sui termini in comune. La sessione termina chiudendo o ricaricando la pagina. Nessun salvataggio automatico.</p>`);
boot();render();

function modelContext(){return reviewedContext().text}
