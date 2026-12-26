'use strict';
const Memory=(()=>{
  const base=typeof module==='undefined'?null:require('./core');
  const normal=s=>s.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'');
  const skip=new Set('non tra una uno il la che alla agli delle dei sulle sul gli dei for and the con del della da le per gli nei this that tuo tua come funzione sono qui nel nella from di alla abbiamo user assistant human model'.split(' '));
  const synonyms=new Map();
  for(const entry of [
    'rilascio rilasci release pubblicazione pubblicare deploy deployment pubblicato',
    'errore errori error problem problema problemi crash bug difetto',
    'telefono smartphone mobile cellulare telefonino iphone android',
    'percorso itinerario itinerari percorsi route routes percorso',
    'velocita prestazioni performance lento lentezza fluidita lag',
    'fermata fermate palina paline stop stops',
    'previsione previsioni forecast forecasting stima predizione',
    'margine profitto profit marginalita gp margin',
    'attivita task tasks todo pending azioni azione',
    'decisione decisioni decision decisions approvato deciso',
    'utente utenti user users pubblico persone',
    'mappa map mappe cartografia',
    'citta city cities urbano urban',
    'lingua lingue traduzioni traduzione translation languages localizzazione',
    'capacita capacity carico saturazione',
    'database archivio archivi memoria memory storage',
    'sicurezza security riservatezza privacy protezione',
    'prova prove test tests collaudo verificare verifica',
    'prezzo prezzi costo costi spesa cost costs',
    'repository repo github git',
    'accessibilita accessibility raggiungibilita'
  ]){
    const words=entry.split(' ');
    for(const word of words)synonyms.set(word,words[0]);
  }
  function tokens(s){
    return (normal(s).match(/[\p{L}\d_]{2,60}/gu)||[]).filter(w=>!skip.has(w)).map(w=>synonyms.get(w)||w);
  }
  const cache=new WeakMap();
  function profile(d){
    if(cache.has(d))return cache.get(d);
    const map=new Map();
    for(const t of tokens(d.text.slice(0,60000)))map.set(t,(map.get(t)||0)+1);
    for(const t of tokens(d.title+' '+d.project))map.set(t,(map.get(t)||0)+3);
    const out=new Map([...map].map(([t,n])=>[t,1+Math.log(n)]).sort((a,b)=>b[1]-a[1]).slice(0,250));
    cache.set(d,out);return out;
  }
  function rank(docs,q){
    const terms=[...new Set(tokens(q))].slice(0,60);
    if(!terms.length)return docs;
    const df=terms.map(t=>docs.reduce((v,d)=>v+Number(profile(d).has(t)),0));
    const weight=df.map(n=>Math.log((docs.length+1)/(n+1))+1);
    return docs.map(d=>{
      const m=profile(d);
      const relevance=terms.reduce((s,t,i)=>s+(m.get(t)||0)*weight[i],0);
      const exact=normal(d.title+' '+d.text).includes(normal(q.trim()))?4:0;
      return {d,score:exact+relevance/(1+Math.log(1+m.size)*.12)};
    }).filter(x=>x.score>0).sort((a,b)=>b.score-a.score).map(x=>x.d);
  }
  function related(docs,center){
    const v=profile(center);
    const norm=a=>Math.hypot(...a.values())||1;
    const len=norm(v);
    return docs.filter(d=>d!==center).map(d=>{
      const other=profile(d);
      const shared=[...other].filter(([key])=>v.has(key)).map(([key,n])=>[key,n*v.get(key)]).sort((a,b)=>b[1]-a[1]);
      return {d,score:shared.reduce((s,t)=>s+t[1],0)/(len*norm(other)),terms:shared.slice(0,3).map(t=>t[0])};
    }).filter(e=>e.score>0).sort((a,b)=>b.score-a.score).slice(0,8);
  }
  function adapter(raw,file,project){
    const make=base?.note??note;
    const input=raw.trim().replace(/^\uFEFF/,'');
    if(/\.jsonl$/i.test(file)){
      const records=input.split(/\r?\n/).filter(s=>s.trim()).map(s=>JSON.parse(s));
      const messages=[];
      for(const row of records){
        const m=row.message??row.payload??row;
        if(!['assistant','human','user','model'].includes(m.role))continue;
        const text=typeof m.content==='string'?m.content:Array.isArray(m.content)?m.content.map(x=>typeof x==='string'?x:x?.text||'').join('\n'):'';
        if(text.trim())messages.push('['+m.role+'] '+text);
      }
      return [make(file,messages.join('\n\n'),file,project)];
    }
    const value=JSON.parse(input);
    if(Array.isArray(value)&&value.some(x=>x?.title&&x?.time&&x?.products?.includes('Gemini Apps'))){
      return value.filter(x=>x?.title&&x?.products?.includes('Gemini Apps')).map(x=>make(x.title,x.title+'\n'+(x.subtitles??[]).map(t=>t.name??'').join('\n'),file,project,x.time));
    }
    if(Array.isArray(value?.contents)){
      return [make(value.title||file,value.contents.map(m=>'['+(m.role||'testo')+'] '+(m.parts??[]).map(p=>p.text||'').join(' ')).join('\n'),file,project)];
    }
    return (base?.parseJSON??parseJSON)(input,file,project);
  }
  function coverage(docs,text,mask){
    const normalizeText=mask?(base?.redact??redact):s=>s;
    const sig=base?.signals??signals;
    const unique=new Set();
    for(const d of docs){
      const s=sig(normalizeText(d.text));
      for(const row of [...s.decisions,...s.tasks])unique.add(row);
    }
    const missing=[...unique].filter(line=>!text.includes(line));
    return {all:unique.size,missing};
  }
  // Score source passages against the requested goal, retaining explicit decisions and tasks.
  function focusPassages(d,q){
    const terms=new Set(tokens(q));
    const passages=d.text.split(/\r?\n/).flatMap(l=>l.match(/.{1,640}/gu)||[]).filter(s=>s.trim());
    const ranked=passages.map((s,i)=>{
      const u=new Set(tokens(s));
      const relevance=[...terms].filter(t=>u.has(t)).length;
      return {s,i,score:relevance*5+Number(/decision|da fare|todo|approvat|da verificare/i.test(s))*2};
    }).sort((a,b)=>b.score-a.score||a.i-b.i).slice(0,12);
    return {...d,text:ranked.map(x=>'[Passaggio '+(x.i+1)+'] '+x.s).join('\n')};
  }
  function prepare(docs,budget,objective,mode,mask){
    const compose=base?.build??build;
    if(mode!=='goal')return compose(docs,budget,objective,mode,mask);
    const hide=base?.redact??redact;
    const safe=docs.map(d=>mask?{...d,text:hide(d.text)}:d);
    const ranked=rank(safe,objective);
    const ordered=[...new Set([...ranked,...safe])];
    const out=compose(ordered.map(d=>focusPassages(d,objective)),budget,objective,'full',mask);
    out.partial=out.included;
    return out;
  }
  // Reviews point to the exact source and line. A new alternative, an edited
  // source or a deleted choice requires a fresh review.
  const signature=g=>JSON.stringify([...g.choices.keys()].sort());
  function decide(g,index,why=''){
    const entry=g.evidence[index];
    if(!entry||typeof why!=='string'||why.length>300)throw Error('Scelta non valida');
    return {key:g.key,id:g.id,signature:signature(g),...entry,why:why.trim()};
  }
  function valid(g,r){
    return !!r&&r.id===g.id&&r.signature===signature(g)&&
      g.evidence.some(x=>x.doc===r.doc&&x.line===r.line&&x.choice===r.choice);
  }
  function reconcile(docs,reviews){
    const out=new Map();
    if(reviews.size)for(const g of (base?.conflicts??conflicts)(docs)){
      const r=reviews.get(g.id);
      if(valid(g,r))out.set(g.id,r);
    }
    return out;
  }
  function storeReviews(reviews,ids){
    return [...reviews.values()].map(({id,signature,choice,doc,line,why})=>({id,signature,choice,index:ids.get(doc),line,why}));
  }
  function loadReviews(docs,records=[]){
    if(!Array.isArray(records)||records.length>1000)throw Error('Revisioni non valide');
    if(!records.length)return new Map();
    const groups=new Map((base?.conflicts??conflicts)(docs).map(g=>[g.id,g])),out=new Map();
    for(const row of records){
      const g=groups.get(row?.id);
      if(!g||out.has(row.id)||!Number.isInteger(row.index)||typeof row.why!=='string')throw Error('Revisione non valida');
      const i=g.evidence.findIndex(x=>x.doc===docs[row.index]&&x.line===row.line&&x.choice===row.choice);
      if(i<0||row.signature!==signature(g))throw Error('La revisione non corrisponde alle fonti');
      out.set(g.id,decide(g,i,row.why));
    }
    return out;
  }
  function reviewed(docs,budget,objective,mode,mask,reviews){
    const selected=new Set(docs),hide=mask?(base?.redact??redact):s=>s;
    const relevant=[...reviews.values()].filter(r=>selected.has(r.doc));
    const active=new Set(relevant.map(r=>r.id));
    const unresolved=(base?.conflicts??conflicts)(docs).filter(g=>!active.has(g.id)).length;
    let summary='',included=0;
    for(const r of relevant){
      const clean=s=>hide(String(s)).replace(/[\r\n]+/g,' ').replace(/[<>]/g,c=>c==='<'?'&lt;':'&gt;');
      const entry='- '+clean(r.doc.project)+' · '+clean(r.key+' = '+r.choice)+'\n  '+clean(r.doc.title)+' · riga '+r.line+
        (r.why?'\n  '+clean(r.why):'')+'\n';
      const next=(summary||'## Scelte confermate nella revisione\n\n')+entry;
      if(next.length+1>Math.floor(budget/3))continue;
      summary=next;included++;
    }
    const result=prepare(docs,budget-(summary?summary.length+1:0),objective,mode,mask);
    if(summary){
      const i=result.text.indexOf('\n\n',result.text.indexOf('\n\n')+2)+2;
      result.text=result.text.slice(0,i)+summary+'\n'+result.text.slice(i);
    }
    return {...result,unresolved,confirmed:included,omittedReviews:relevant.length-included};
  }
  return {decide,reconcile,storeReviews,loadReviews,reviewed,rank,related,adapter,coverage,prepare,tokens};
})();
if(typeof module!=='undefined')module.exports=Memory;
