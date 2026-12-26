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
