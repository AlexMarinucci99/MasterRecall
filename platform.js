'use strict';
const appName=document.body?.classList.contains('recall')?'MasterRecall':'MasterDemand';
const setting=(k,v)=>{
  try{const id=appName+'/'+k;if(v!==undefined)localStorage.setItem(id,v);return localStorage.getItem(id)}catch{return null}
};
let en=setting('language')==='en';
const L=(it,english)=>en?english:it;
const drawings={
  dashboard:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  list:'M8 5h13M8 12h13M8 19h13M3 5h.2M3 12h.2M3 19h.2',
  plant:'M3 21V10l6 3V9l6 4V3h5l1 18z M7 17h1m4 0h1m4 0h1',
  trend:'M3 4v17h18M6 15l4-5 4 2 7-8m-5 0h5v5',
  clock:'M3 12a9 9 0 1 0 2-6L3 8m0-5v5h5m4-1v6l4 2',
  box:'M3 7l9-4 9 4v10l-9 4-9-4z M3 7l9 4 9-4M12 11v10M7 5l9 4',
  map:'M5 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6M19 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6M9 22a3 3 0 1 0 0-6 3 3 0 0 0 0 6M8 5l8 3M5 8l3 8M18 11l-7 6',
  vault:'M5 10h14v11H5z M8 10V7a4 4 0 1 1 8 0v3M12 14v3',
  send:'M3 10l18-7-7 18-3-8zM11 13L21 3',
  library:'M4 3v18h5V3z M12 3v18M15 5l5 15',
  check:'M9 5h11v16H4V5h2M9 3h6v4H9zM8 14l3 3 5-6',
  move:'M4 6h16l-4-4M20 18H4l4 4M20 6v4M4 18v-4',
  theme:'M21 12a9 9 0 1 1-9-9 9 9 0 0 1 9 9M12 3v18',
  save:'M4 3h12l4 4v14H4zM8 3v6h7V3M8 21v-7h8v7'
};
const symbol=k=>`<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${drawings[k]||drawings.list}"/></svg>`;
const loopback=()=>typeof location!=='undefined'&&['127.0.0.1','localhost'].includes(location.hostname);
let installer;
function boot(){
  if(!document.documentElement)return;
  const root=document.documentElement;
  $('box').addEventListener('close',()=>{if(!$('box').open)$('box').replaceChildren()});
  root.dataset.theme=setting('theme')==='dark'?'dark':'light';
  const theme=()=>{root.dataset.theme=root.dataset.theme==='dark'?'light':'dark';setting('theme',root.dataset.theme)};
  const language=()=>{
    en=!en;setting('language',en?'en':'it');root.lang=en?'en':'it';
    if($('box').open)$('box').close();
    chromeText();render();
  };
  function chromeText(){
    root.lang=en?'en':'it';
    $('lang').textContent=L('EN','IT');
    $('theme').innerHTML=symbol('theme');
    $('theme').title=L('Cambia tema','Toggle theme');
    $('theme').setAttribute('aria-label',$('theme').title);
    $('menu').title=L('Strumenti','Tools');
    $('menu').setAttribute('aria-label',$('menu').title);
    $('guide').textContent=L('Guida','Guide');
    $('pick').textContent=L('↑ Importa','↑ Import');
    $('hint').textContent=L('Elaborazione locale','Local processing');
    $('tabs').setAttribute('aria-label',L('Sezioni','Sections'));
  }
  $('lang').onclick=language;$('theme').onclick=theme;
  $('menu').onclick=()=>{
    modal(L('Strumenti','Tools'),`<div class="actions">
      <button id="theme2">${L('Cambia tema','Toggle theme')}</button><button id="lang2">${L('English','Italiano')}</button>
      <button id="guide2">${L('Guida','Guide')}</button></div>
      <h3>${L('Applicazione offline','Offline application')}</h3>
      <p>${L('Apri il sito con una connessione almeno una volta. Per installarlo usa il menu del browser o Aggiungi alla schermata Home.','Visit once online. Install from your browser menu or use Add to Home Screen.')}</p>
      ${installer?`<button id="install">${L('Installa','Install')}</button>`:''}
      <h3>${L('Servizi facoltativi','Optional services')}</h3>
      <p>${L('La condivisione delle versioni e i modelli locali richiedono il servizio incluso in desktop.py. Su GitHub Pages i dati restano nel browser.','Shared revisions and local models require the bundled desktop.py service. On GitHub Pages data stays in your browser.')}</p>
      <div class="actions"><button id="collab">${L('Sincronizza versioni','Sync versions')}</button><button id="model">${L('Modello locale','Local model')}</button></div>
      <p><a href="https://github.com/AlexMarinucci99/${appName}" target="_blank" rel="noopener noreferrer">GitHub · ${appName} ↗</a></p>`);
    $('theme2').onclick=theme;$('lang2').onclick=language;$('guide2').onclick=()=>$('guide').click();
    $('collab').onclick=()=>servicePane(false);$('model').onclick=()=>servicePane(true);
    if($('install'))$('install').onclick=async()=>{await installer.prompt();installer=null;$('box').close()};
  };
  chromeText();
  window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();installer=event});
  if(location.protocol!=='file:'&&'serviceWorker' in navigator){
    navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).catch(()=>tell(L('Cache offline non disponibile','Offline cache unavailable')));
  }
}
const revisions=new Map();
function servicePane(kind){
  const count=kind==='tokens',label=count?'Token':kind?L('Modello locale','Local model'):L('Sincronizza versioni','Sync versions');
  if(!loopback()){
    modal(label,`<p>${L('Avvia la copia locale dal terminale nella cartella del progetto.','Run the local copy from the project directory.')}</p>
      <pre>python3 desktop.py --browser</pre>
      <p>${L('Apri Strumenti nella nuova finestra e usa la chiave temporanea mostrata nel terminale. Trasferisci la sessione con un backup cifrato.','Open Tools in the new window and enter the temporary key printed in your terminal. Use an encrypted backup to transfer your session.')}</p>
      <p>${count?'Python · tiktoken':kind?'Ollama · 127.0.0.1:11434':'SQLite · AES-GCM'}</p>
      <a href="https://github.com/AlexMarinucci99/${appName}/archive/refs/heads/main.zip">${L('Scarica il progetto','Download project')}</a>`);
    return;
  }
  modal(label,`<label>${L('Chiave di sessione nel terminale','Terminal session key')}<input type="password" id="auth" autocomplete="off"></label>${kind?
    `<label>${L('Testo da elaborare · controlla prima di inviare','Review before sending')}<textarea id="evidence" rows="7" readonly>${esc(modelContext())}</textarea></label>
    ${count?'<p>tiktoken · cl100k_base / o200k_base · '+L('Solo testo. Il primo uso può scaricare il vocabolario.','Text only. First use may download vocabulary.')+'</p><select id="encoding"><option>cl100k_base</option><option>o200k_base</option></select>':
      `<p>Ollama · 127.0.0.1:11434 · ${L('Usa un modello installato e disattiva il cloud. Massimo 16.000 caratteri inclusa domanda. Verifica le risposte.','Use an installed model with cloud disabled. Limit 16,000 characters including question. Verify responses.')}</p>
      <label>${L('Nome modello','Model name')}<select id="modelName"></select></label><button id="findModels">${L('Cerca modelli installati','Find installed models')}</button><label>${L('Domanda','Question')}<input id="question"></label>`}
    <button class="primary" id="submit">${L('Elabora in locale','Process locally')}</button>`:
    `<p>${L('Invia l’intera sessione cifrata al servizio locale. Storico facoltativo. Scarica prima di modificare una copia esistente. Conserva un backup.','Send the entire encrypted session to the local service. Optional history. Pull before editing an existing copy. Keep a backup.')}</p>
    <label>${L('Spazio condiviso','Room')}<input id="room" value="team" maxlength="64"></label>
    <label>${L('Frase condivisa · minimo 12 caratteri','Shared passphrase · 12 characters minimum')}<input type="password" autocomplete="off" id="syncKey"></label>
    <label class="actions"><input id="keepRevision" type="checkbox">${L('Archivia anche questa versione nello storico condiviso (ultime 5)','Keep this version in shared history (last 5 saved)')}</label>
    <div class="actions"><button id="pull">${L('Scarica ultima','Pull latest')}</button><button id="push" class="primary">${L('Invia versione','Push version')}</button></div>
    <details><summary>${L('Storico condiviso','Shared history')}</summary>
      <p>${L('Il ripristino cambia solo la sessione locale. Per pubblicare un aggiornamento, scarica prima la versione corrente e conserva una copia delle modifiche.','Restoring affects only the local session. To publish an update, pull the current version first and keep a copy of your edits.')}</p>
      <button id="history">${L('Cerca versioni','Find versions')}</button>
      <div id="historyList" class="actions"></div>
    </details>`}
    <pre role="status" id="response"></pre>`);
  const output=$('response');
  const api=async(endpoint,payload)=>{
    const r=await fetch('./api/'+endpoint,{method:'POST',headers:{Authorization:'Bearer '+$('auth').value.trim(),'Content-Type':'application/json'},body:JSON.stringify(payload),redirect:'error'});
    const result=await r.json();if(!r.ok)throw Error(result.error||r.status);return result;
  };
  const action=fn=>async()=>{
    output.textContent='…';
    const buttons=[...$('box').querySelectorAll('button')];buttons.forEach(b=>b.disabled=true);
    try{output.textContent=await fn()}catch(err){output.textContent=err.message}
    finally{
      buttons.forEach(b=>b.disabled=false);
      if(output.isConnected&&kind&&!count)$('submit').disabled=!$('modelName').value;
    }
  };
  if(kind){
    if(!count){
      $('submit').disabled=true;
      $('findModels').onclick=action(async()=>{
        const result=await api('models',{});
        if(!output.isConnected)return '—';
        $('modelName').innerHTML=options(result.models,result.models[0]);
        return result.models.length?L('Scegli un modello','Choose a model'):L('Nessun modello locale trovato','No local model found');
      });
    }
    $('submit').onclick=action(async()=>{
      const text=$('evidence').value;
      if(count)return (await api('tokens',{text,encoding:$('encoding').value})).count+' token';
      const prompt='Question: '+$('question').value+'\nEvidence:\n'+text;
      if(prompt.length>16000)throw Error(L('Riduci il testo','Shorten input'));
      return (await api('model',{model:$('modelName').value,prompt})).answer;
    });
    return;
  }
  const roomName=()=>$('room').value.trim();
  const restore=async(r,p)=>{
    if(!r.packet)return L('Spazio vuoto','Empty room');
    const data=await Vault.unseal(r.packet,p);
    if(!output.isConnected||!$('box').open||!restoreState(data,'sync '+r.rev))return false;
    $('box').close();render();tell('OK · v'+r.rev);return true;
  };
  $('room').oninput=()=>{$('historyList').replaceChildren();output.textContent=''};
  $('push').onclick=action(async()=>{
    const room=roomName(),base=revisions.get(room)||0,keep=$('keepRevision').checked;
    if(base&&!confirm(L('Aggiornare lo spazio condiviso dalla versione ','Update shared room from version ')+base+'?'))return '—';
    const packet=await Vault.seal(snapshot(),$('syncKey').value);
    if(!output.isConnected||room!==roomName())return '—';
    const r=await api('push',{room,base,packet,keep});revisions.set(room,r.rev);
    if(output.isConnected){$('keepRevision').checked=false;$('historyList').replaceChildren()}
    return 'OK · v'+r.rev;
  });
  $('pull').onclick=action(async()=>{
    const room=roomName(),p=$('syncKey').value;
    const r=await api('pull',{room});
    if(!output.isConnected||room!==roomName())return '—';
    const result=await restore(r,p);
    if(result===true)revisions.set(room,r.rev);
    return result===true?'OK':result||'—';
  });
  $('history').onclick=action(async()=>{
    const room=roomName(),result=await api('history',{room});
    if(!output.isConnected||room!==roomName())return '—';
    const list=$('historyList');list.replaceChildren();
    for(const entry of result.versions){
      const b=document.createElement('button');
      b.textContent='v'+entry.rev+' · '+entry.saved+' UTC';
      b.onclick=action(async()=>{
        if(room!==roomName())return '—';
        const p=$('syncKey').value,r=await api('pull',{room,version:entry.rev});
        if(!output.isConnected||room!==roomName())return '—';
        const ok=await restore(r,p);
        // Reading an old snapshot must never silently grant a lease on a newer one.
        return ok===true?'OK':ok||'—';
      });
      list.append(b);
    }
    return result.versions.length?L('Ripristina una copia','Restore a copy'):L('Nessuna versione archiviata','No archived versions');
  });
}
