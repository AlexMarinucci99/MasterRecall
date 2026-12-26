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
