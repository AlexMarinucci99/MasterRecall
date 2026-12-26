'use strict';
// Smoke checks for classic browser scripts using a minimal DOM test double.
// They exercise render paths and handlers, not layout or real browser compatibility.
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const read=name=>fs.readFileSync(__dirname+'/'+name,'utf8');
const demand=read('index.html').includes('MasterDemand');
function setup(){
  const nodes=new Map();
  function scan(s){
    for(const [,id] of s.matchAll(/\bid="([^"]+)"/g))nodes.set(id,{
      children:[],value:'',showModal(){this.open=true},close(){this.open=false},focus(){},
      set innerHTML(html){this.html=html;scan(html)},
      get innerHTML(){return this.html},
      insertAdjacentHTML(where,html){this.innerHTML+=html}
    });
  }
  scan(read('index.html'));
  const document={getElementById:id=>nodes.get(id),querySelectorAll:()=>[]};
  const ctx=vm.createContext({document,scrollTo(){},confirm(){return true},setTimeout(){},clearTimeout(){}});
  const run=s=>vm.runInContext(s,ctx);
  for(const [,path] of read('index.html').matchAll(/script defer src="(.+?)"/g))run(read(path.split('?')[0]));
  return run;
}
test('navigation, demo and help',()=>{
  const run=setup();
  for(let page=0;page<(demand?8:5);page++){
    const html=run('page='+page+';render();$("root").innerHTML');
    assert.match(html,/<h1>/);assert.doesNotMatch(html,/NaN|undefined|Infinity/);
  }
  assert.ok(run('$("guide").onclick();$("box").open'));
});
  test('replace demo, edit, retain a version and select for handoff',()=>{
    const run=setup();
    run('edit();$("project").value="Lab";$("title").value="Note";$("body").value="First";$("commit").onclick()');
    assert.equal(run('docs.length'),1);
    run('edit(docs[0]);$("body").value="Second";$("preserve").checked=true;$("commit").onclick()');
    assert.equal(run('docs.length'),2);
    assert.equal(run('selected.size'),0);
    run('selected.add(docs[0]);page=2;render()');
    assert.match(run('$("preview").value'),/Second/);
    assert.doesNotMatch(run('$("preview").value'),/First/);
  });
  test('text import is escaped in the archive',async()=>{
    const run=setup();
    await run('readFiles([{name:"a.md",size:8,text:async()=>"<script>"}],"test").then(result=>{docs=result;render()})');
    assert.match(run('$("results").innerHTML'),/&lt;script&gt;/);
  });
test('version restore preserves selection and excludes unselected sources',()=>{
  const run=setup();
  assert.equal(run("const state=snapshot();resetSession();restoreState(state,'local');selected.size"),3);
  assert.equal(run("page=2;render();$('preview').value.includes('Officina')"),false);
  assert.throws(()=>run("restoreState({...state,selection:[100]},'bad')"));
  assert.equal(run("docs.length"),4);
});

test('all scripts and styles match the displayed release',()=>{
  const html=read('index.html');
  const version=html.match(/v(\d+\.\d+\.\d+) /)[1];
  for(const [,asset] of html.matchAll(/(?:src|href)="([^"]+)"/g)){
    assert.equal(asset.split('?v=')[1],version);
    assert.ok(read(asset.split('?')[0]).length);
  }
});
test('model context only contains selected handoff and applies redaction',()=>{
  const run=setup();
  const body=run("docs=[note('Title','test@example.org','test','Lab'),note('Hidden','PRIVATE','test','Lab')];selected=new Set([docs[0]]);mode='full';modelContext()");
  assert.match(body,/\[email\]/);assert.doesNotMatch(body,/PRIVATE|test@example/);
});
test('selection count distinguishes one project from many',()=>{
  const run=setup();
  assert.match(run('$("count").innerHTML'),/3 fonti · 1 progetto/);
  assert.match(run('selected.add(docs[3]);updateCount();$("count").innerHTML'),/4 fonti · 2 progetti/);
});
test('offline cache serves versioned assets and avoids user data, API and neighboring sites',async()=>{
  const scope='https://example.org/project/',events={},urls=new Set();
  const self={registration:{scope},clients:{claim(){}},addEventListener:(name,fn)=>events[name]=fn};
  const cache={addAll:async list=>{
    for(const r of list){const file=r.url.slice(scope.length).split('?')[0];assert.ok(read(file).length);urls.add(r.url)}
  },match:async r=>urls.has(r.url||r)?'cached':null};
  const caches={open:async()=>cache,keys:async()=>['foreign'],delete:()=>assert.fail()};
  const ctx=vm.createContext({self,caches,Request,Response,URL,fetch(){throw Error('offline')}});
  vm.runInContext(read('sw.js'),ctx);
  let wait;
  for(const name of ['install','activate']){events[name]({waitUntil(p){wait=p}});await wait}
  const check=async(url,mode,method='GET')=>{
    let response;events.fetch({request:{url,mode,method},respondWith(p){response=p}});return response;
  };
  assert.equal(await check(scope+'?launch','navigate'),'cached');
  for(const [,asset] of read('index.html').matchAll(/(?:src|href)="([^"]+)"/g))assert.equal(await check(scope+asset,'cors'),'cached');
  for(const asset of JSON.parse(read('manifest.webmanifest')).icons)assert.equal(await check(scope+asset.src,'cors'),'cached');
  assert.equal(await check(scope+'api/push','cors','POST'),undefined);
  assert.equal(await check(scope+'notes.json','cors'),undefined);
  assert.equal(await check('https://example.org/other/','navigate'),undefined);
});
test('review, restore, reopen and inspect a filtered conflict',()=>{
  const run=setup();
  assert.match(run('page=1;query="solo minuti";render();$("results").innerHTML'),/Confronta/);
  run('reviewChoice(allConflicts()[0]);$("choices").onchange({target:{value:"1"}});$("why").value="Controllato";$("decide").onclick()');
  assert.match(run('modelContext()'),/Controllato/);
  run('const preserved=JSON.parse(JSON.stringify(snapshot()));resetSession();restoreState(preserved,"v1");page=1;render()');
  assert.equal(run('reviews.size'),1);
  run('reviewChoice(allConflicts()[0]);$("reopen").onclick()');
  assert.doesNotMatch(run('modelContext()'),/Controllato/);
  assert.equal(run('reviewedContext().unresolved'),1);
});
test('review content and quotes remain escaped',()=>{
  const run=setup();
  const view=run('docs=[note("A","Decisione: chiave = <img>","T","A"), note("B","Decisione: chiave = <svg>","T","A")];reviewChoice(conflicts(docs)[0]);$("choices").innerHTML');
  assert.match(view,/&lt;img&gt;/);assert.doesNotMatch(view,/<img>|<svg>/);
});
test('cancelling replacement of reviewed demo preserves state and enables another import',async()=>{
  const run=setup();
  run('reviewChoice(allConflicts()[0]);$("choices").onchange({target:{value:"1"}});$("decide").onclick();$("pick").onclick();$("issue").isConnected=true;confirm=()=>false');
  const before=run('JSON.stringify(snapshot())');
  const upload='$( "files" ).onchange({target:{files:[{name:"sample.md",size:5,text:async()=>"Hello"}]}})';
  await run(upload);
  assert.equal(run('JSON.stringify(snapshot())'),before);
  assert.equal(run('$("choose").disabled'),false);
  assert.match(run('$("issue").textContent'),/annullata/);
  run('confirm=()=>true');await run(upload);
  assert.equal(run('docs[0].text'),'Hello');
  assert.equal(run('reviews.size'),0);
});
test('closing session forgets shared room versions',()=>{
  const run=setup();
  assert.equal(run("revisions.set('test',3);resetSession();revisions.size"),0);
});
