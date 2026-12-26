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
