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
  for(const [,path] of read('index.html').matchAll(/script defer src="(.+?)"/g))run(read(path));
  return run;
}
test('navigation, demo and help',()=>{
  const run=setup();
  for(let page=0;page<(demand?4:3);page++){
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
