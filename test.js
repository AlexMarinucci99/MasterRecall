'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {note,parseJSON,merge,matches,signals,redact,build,demo,conflicts}=require('./core');
const parse=x=>parseJSON(JSON.stringify(x),'test.json','Laboratorio');
test('ChatGPT branch, hidden and non-text messages',()=>{
  const m=(role,text,parent)=>({parent,message:{author:{role},content:{parts:[text]}}});
  const [d]=parse([{title:'Prova',current_node:'c',mapping:{root:m('system','private'),a:m('user','Buongiorno','root'),b:m('assistant','discarded','a'),c:m('assistant','Ciao','a')}}]);
  assert.equal(d.text,'[user] Buongiorno\n\n[assistant] Ciao');
  assert.throws(()=>parse([{current_node:'a',mapping:{a:{parent:'a'}}}]));
});
test('Claude text and content arrays',()=>{
  const [d]=parse([{name:'Test',chat_messages:[{sender:'human',text:'Hi'},{sender:'assistant',content:[{text:'Hello'}]}]}]);
  assert.equal(d.text,'[human] Hi\n\n[assistant] Hello');
});
test('backup preserves all project names, dates, source labels and text',()=>{
  assert.deepEqual(parse({format:'MasterRecall/1',docs:demo()}),demo());
  assert.throws(()=>parse({wrong:true}));
});
test('duplicates scoped by project',()=>{
  const d=demo()[0];assert.equal(merge([d],[d,{...d,project:'Another'}]).length,2);
});
test('case and accent insensitive search',()=>assert.ok(matches(demo()[1],'MOBILE raggiungibilita')));
test('decisions, tasks and divergent values',()=>{
  assert.equal(signals(demo()[0].text).tasks.length,1);
  assert.equal(conflicts(demo()).length,1);assert.equal(conflicts([demo()[0]]).length,0);
});
test('redaction precedes truncation and covers titles and objective',()=>{
  const d=note('a@example.org','api_key=12345','b@example.org','A');
  assert.doesNotMatch(build([d],2000,'c@example.org').text,/@|12345/);
  assert.ok(redact('Bearer tokenvalue').includes('['));
  assert.match(build([d],2000,'','full',false).text,/12345/);
});
test('only selected sources are included, cuts are disclosed',()=>{
  const d=note('Long','a'.repeat(10000),'data','P');
  const r=build(Array(50).fill(d),2000,'','full');
  assert.ok(r.text.length<=2000);assert.ok(r.partial&&r.skipped);assert.equal(r.skipped+r.included,50);
  assert.doesNotMatch(build([demo()[0]],2000,'').text,/Officina/);
});
test('text escape and no untrusted HTML',()=>{
  const {esc}=require('./shared');assert.equal(esc('<img onerror="x">'),'&lt;img onerror=&quot;x&quot;&gt;');
});
const {unzip}=require('./shared');
const archive=b=>Uint8Array.from(Buffer.from(b,'base64')).buffer;
const plain=archive('UEsDBBQAAAAAANSKml1umQqoFAAAABQAAAASAAAAY29udmVyc2F0aW9ucy5qc29uW3sibmFtZSI6IkV4YW1wbGUifV1QSwECFAMUAAAAAADUippdbpkKqBQAAAAUAAAAEgAAAAAAAAAAAAAAgAEAAAAAY29udmVyc2F0aW9ucy5qc29uUEsFBgAAAAABAAEAQAAAAEQAAAAAAA==');
test('uncompressed ZIP, size limits and checksum',async()=>{
  const files=await unzip(plain,()=>true);
  assert.equal(files.get('conversations.json'),'[{"name":"Example"}]');
  await assert.rejects(unzip(plain,()=>true,2));
  const corrupted=plain.slice(0);new Uint8Array(corrupted)[51]^=1;
  await assert.rejects(unzip(corrupted,()=>true));
});
test('compressed ZIP with native deflate-raw',{skip:parseInt(process.versions.node)<24},async()=>{
  const zip=archive('UEsDBBQAAAAIANSKml1umQqoFgAAABQAAAASAAAAY29udmVyc2F0aW9ucy5qc29ui65WykvMTVWyUnKtSMwtyElVqo0FAFBLAQIUAxQAAAAIANSKml1umQqoFgAAABQAAAASAAAAAAAAAAAAAACAAQAAAABjb252ZXJzYXRpb25zLmpzb25QSwUGAAAAAAEAAQBAAAAARgAAAAAA');
  assert.equal((await unzip(zip,()=>true)).get('conversations.json'),'[{"name":"Example"}]');
});
const M=require('./memory'),V=require('./vault');
if(!globalThis.crypto)globalThis.crypto=require('node:crypto').webcrypto;
test('seal and restore with Web Crypto, fresh versions, wrong passphrase and tampering',async()=>{
  const password='Synthetic demo only 123';
  const state={docs:demo(),selection:[1,3],format:'MasterRecall/session-2'};
  const a=await V.seal(state,password),b=await V.seal(state,password);
  assert.notEqual(a.data,b.data);assert.doesNotMatch(JSON.stringify(a),/Atlante/);
  assert.deepEqual(await V.unseal(a,password),state);
  await assert.rejects(V.unseal(a,'wrong password'));
  await assert.rejects(V.unseal({...a,data:(a.data[0]==='x'?'y':'x')+a.data.slice(1)},password));
  await assert.rejects(V.seal(state,'short'));
});
test('explicit storage failure leaves portable copy option',async()=>assert.rejects(V.run('keys')));
test('Italian and English concept ranking',()=>{
  const docs=[note('Roadmap','La prossima pubblicazione','x','A'),note('Issue','errore grave','x','B')];
  assert.equal(M.rank(docs,'deploy')[0].title,'Roadmap');
  assert.equal(M.rank(docs,'bug')[0].title,'Issue');
  assert.equal(M.rank(docs,'unrelated').length,0);
});
test('map shows connected sources, no self edge',()=>{
  const docs=demo(),edges=M.related(docs,docs[0]);
  assert.ok(edges.length>0&&edges.every(e=>e.d!==docs[0]&&e.score>0));
});
test('goal-aware excerpts prioritize a relevant late passage and mask sensitive text',()=>{
  const d=note('Plan','Other text\n'.repeat(100)+'Deploy v2\npassword=example','demo','A');
  const r=M.prepare([d],2000,'pubblicazione','goal',true);
  assert.match(r.text,/Deploy v2/);assert.doesNotMatch(r.text,/password=example/);
  assert.equal(r.partial,1);
});
test('audit reveals omitted tasks',()=>{
  const [a]=demo();
  assert.ok(M.coverage([a],'',true).missing.length);
  assert.equal(M.coverage([a],a.text,true).missing.length,0);
});
test('Gemini text, Codex and Claude Code JSONL adapters ignore tool records',()=>{
  const data=[{payload:{role:'user',content:[{text:'My task'}]}},{message:{role:'assistant',content:'Done'}},{role:'tool',content:'private'}];
  const [a]=M.adapter(data.map(x=>JSON.stringify(x)).join('\n'),'test.jsonl','Example');
  assert.match(a.text,/My task/);assert.match(a.text,/Done/);assert.doesNotMatch(a.text,/private/);
  const [b]=M.adapter(JSON.stringify({contents:[{role:'model',parts:[{text:'OK'}]}]}),'example.json','Example');
  assert.equal(b.text,'[model] OK');
});
test('cross-source phrases flag reversals within a single project',()=>{
  const docs=['Usiamo SQLite per archivio.','We chose Postgres for archivio','Abilitare telemetria','Disabilitare telemetria','Il tema è scuro','Tema: scuro','The tema is light'].map((s,i)=>note('Doc '+i,s,'text','Lab'));
  assert.equal(conflicts(docs).length,3);
  assert.equal(conflicts([docs[0],{...docs[1],project:'Other'}]).length,0);
  assert.equal(conflicts([docs[0],note('Doc','Usiamo sqlite per archivio','text','Lab')]).length,0);
});
test('search cache follows edits and project reassignment',()=>{
  const d=note('T','test','text','Office');
  assert.equal(matches(d,'office'),true);
  d.project='Studio';d.text='revisione';
  assert.equal(matches(d,'office'),false);assert.equal(matches(d,'studio revisione'),true);
});
test('capture extension has no background pages or persistent host access',()=>{
  const m=require('./extension/manifest.json');
  assert.deepEqual(m.permissions,['activeTab','scripting']);
  assert.ok(!m.host_permissions&&!m.background&&!m.content_scripts);
  assert.match(m.content_security_policy.extension_pages,/connect-src 'none'/);
});
test('related concepts map English city to Italian accented words',()=>{
  assert.equal(require('./memory').rank([note('T','Città','text','Lab')],'city').length,1);
});
const Review=require('./memory');
test('decision review preserves sources, provenance and character limits',()=>{
  const docs=demo(),before=JSON.stringify(docs),[g]=conflicts(docs);
  const reviews=new Map([[g.id,Review.decide(g,0,'Meeting note')]]);
  for(const mode of ['full','summary','goal']){
    const result=Review.reviewed(docs,2000,'map',mode,true,reviews);
    assert.ok(result.text.length<=2000);assert.equal(result.confirmed,1);
    assert.equal(result.unresolved,0);assert.match(result.text,/Meeting note/);
    assert.match(result.text,/riga 2/);assert.match(result.text,/Distanze = minuti e metri/);
  }
  assert.equal(JSON.stringify(docs),before);
});
test('unselected source cannot leak its rationale or confirmation',()=>{
  const docs=demo(),[g]=conflicts(docs);
  const reviews=new Map([[g.id,Review.decide(g,0,'DO NOT EXPORT')]]);
  const result=Review.reviewed([docs[1]],8000,'','full',false,reviews);
  assert.equal(result.confirmed,0);assert.doesNotMatch(result.text,/DO NOT EXPORT|minuti e metri/);
});
test('review storage checks exact source and prevents forged choices',()=>{
  const docs=demo(),[g]=conflicts(docs),reviews=new Map([[g.id,Review.decide(g,1,'OK')]]);
  const saved=Review.storeReviews(reviews,new Map(docs.map((d,i)=>[d,i])));
  assert.equal(Review.loadReviews(docs,saved).get(g.id).doc,docs[1]);
  assert.throws(()=>Review.loadReviews(docs,[{...saved[0],index:0}]));
  assert.throws(()=>Review.loadReviews(docs,[{...saved[0],choice:'invented'}]));
  assert.equal(Review.loadReviews(docs).size,0);
});
test('new alternative reopens a review, unrelated project changes do not',()=>{
  const docs=demo(),[g]=conflicts(docs);
  const reviews=new Map([[g.id,Review.decide(g,1)]]);
  const other=p=>note('New','Decisione: Distanze = ore','New',p);
  assert.equal(Review.reconcile([...docs,other('Other')],reviews).size,1);
  assert.equal(Review.reconcile([...docs,other('Atlante')],reviews).size,0);
  assert.equal(Review.reconcile([docs[0]],reviews).size,0);
});
test('redaction is applied to review keys and values together, and rationale',()=>{
  const docs=['synthetic1','synthetic2'].map(x=>note('Source','Decisione: password = '+x,'Text','A'));
  const [g]=conflicts(docs),reviews=new Map([[g.id,Review.decide(g,0,'user@example.org')]]);
  const r=Review.reviewed(docs,8000,'','summary',true,reviews);
  assert.doesNotMatch(r.text,/synthetic|user@example/);
});
test('long reviews are skipped as whole entries with a count',()=>{
  const docs=['x','y'].map(x=>note('A'.repeat(200),'Decisione: size = '+x.repeat(300),'text','A'));
  const [g]=conflicts(docs),reviews=new Map([[g.id,Review.decide(g,0,'F'.repeat(300))]]);
  const r=Review.reviewed(docs,2000,'','summary',true,reviews);
  assert.equal(r.omittedReviews,1);assert.equal(r.confirmed,0);
  assert.ok(r.text.length<=2000);assert.doesNotMatch(r.text,/FFF/);
});
function clipFixture(){
  const nodes=Object.fromEntries(['watch','info','preview','read','save','mask'].map(id=>[id,{value:''}]));
  const tab={id:1,url:'https://example.org/article'};
  let tick,calls=0;
  const chrome={tabs:{query:async()=>[{...tab}]},scripting:{executeScript:async()=>{calls++;return [{result:'Test name@example.org\npassword: demo'}]}}};
  const ctx=require('node:vm').createContext({document:{getElementById:id=>nodes[id]},chrome,
    window:{addEventListener(){}},setInterval(f){tick=f;return 1},clearInterval(){tick=null}});
  require('node:vm').runInContext(require('node:fs').readFileSync(__dirname+'/extension/popup.js','utf8'),ctx);
  return {nodes,tab,ctx,advance:()=>tick?.(),calls:()=>calls};
}
test('clip only reads on demand and masks common data locally',async()=>{
  const f=clipFixture();
  assert.equal(f.calls(),0);
  f.nodes.read.onclick();await new Promise(setImmediate);
  assert.match(f.nodes.preview.value,/@example/);
  f.nodes.mask.onclick();
  assert.doesNotMatch(f.nodes.preview.value,/@example|demo/);
  assert.equal(f.calls(),1);
});
test('clip stops monitoring if the active tab changes',async()=>{
  const f=clipFixture();f.nodes.watch.onclick();await new Promise(setImmediate);
  assert.ok(f.nodes.save.disabled);assert.ok(f.nodes.preview.readOnly);
  f.tab.id=4;
  await f.advance();
  assert.equal(f.calls(),1);assert.equal(f.nodes.preview.readOnly,false);
  assert.match(f.nodes.info.textContent,/Pagina cambiata/);
});
test('chat formats keep visible text and omit private blocks, tool and hidden records',()=>{
  const messages=[
    {role:'system',content:'private'},
    {role:'assistant',content:'private',recipient:'tool'},
    {role:'assistant',content:'private',metadata:{is_visually_hidden_from_conversation:true}},
    {role:'assistant',channel:'analysis',content:'private'},
    {role:'user',content:[{type:'input_text',text:'Question'}]},
    {role:'assistant',content:[{type:'thinking',text:'private'},{type:'output_text',text:'Answer'},{type:'tool_result',text:'private'}]}
  ];
  const expected='[user] Question\n\n[assistant] Answer';
  assert.equal(parse({messages})[0].text,expected);
  assert.equal(M.adapter(messages.map(message=>JSON.stringify({message})).join('\n'),'chat.jsonl','Test')[0].text,expected);
  const contents=[{role:'system',parts:[{text:'private'}]},{role:'tool',parts:[{text:'private'}]},
    {role:'model',parts:[{thought:true,text:'private'},{text:'Answer'}]}];
  assert.equal(M.adapter(JSON.stringify({contents}),'chat.json','Test')[0].text,'[model] Answer');
  assert.throws(()=>M.adapter(JSON.stringify({contents:contents.slice(0,2)}),'chat.json','Test'));
});
test('handoff and browser clip mask common quoted and natural credential forms',()=>{
  const text='La password è demo-only\n"api_key": "demo-only"\nMy token is demo-only\nKeep this';
  const f=clipFixture();f.nodes.preview.value=text;f.nodes.mask.onclick();
  assert.equal(f.nodes.preview.value,redact(text));
  assert.doesNotMatch(redact(text),/demo-only/);
  assert.match(redact(text),/Keep this/);
  assert.equal(redact('Token disponibili 300'),'Token disponibili 300');
});
