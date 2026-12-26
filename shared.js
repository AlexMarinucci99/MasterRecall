'use strict';
const $=id=>document.getElementById(id);
const esc=value=>String(value).replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[x]);
function save(name,bytes,type='text/plain;charset=utf-8'){
  const url=URL.createObjectURL(new Blob([bytes],{type})),a=document.createElement('a');
  a.href=url; a.download=name; a.click(); setTimeout(()=>URL.revokeObjectURL(url),20000);
}
function modal(title,content){
  $('box').innerHTML=`<div class="row"><h2>${esc(title)}</h2><button id="close" aria-label="Chiudi">✕</button></div>${content}`;
  $('close').onclick=()=>$('box').close();
  if(!$('box').open)$('box').showModal();
  $('box').scrollTop=0;translateUI($('box'));
}
let timeout;
function tell(message){
  clearTimeout(timeout);$('notice').hidden=false;$('notice').textContent=message;
  timeout=setTimeout(()=>$('notice').hidden=true,5000);
}
function tabs(labels,current,callback){
  $('tabs').innerHTML=labels.map((s,i)=>`<button class="${current===i?'active':''}" aria-pressed="${current===i}">${symbol('library check send map vault'.split(' ')[i])}${s}</button>`).join('');
  const active=$('tabs').children[current];
  if(active&&$('tabs').scrollWidth>$('tabs').clientWidth){
    $('tabs').scrollLeft+=active.getBoundingClientRect().left-$('tabs').getBoundingClientRect().left-10;
  }
  [...$('tabs').children].forEach((b,i)=>b.onclick=()=>callback(i));
}
const options=(values,current)=>values.map(v=>`<option ${v===current?'selected':''}>${esc(v)}</option>`).join('');
// Read selected regular ZIP entries into memory only. ZIP64 and encryption are unsupported.
async function unzip(buffer,keep,limit=32000000){
  const v=new DataView(buffer),u16=p=>v.getUint16(p,true),u32=p=>v.getUint32(p,true);
  let p=v.byteLength-22;
  while(p>=0&&p>=v.byteLength-65557&&u32(p)!==0x06054b50)p--;
  if(p<0||p<v.byteLength-65557)throw Error('ZIP non valido');
  const n=u16(p+10),out=new Map(),decode=b=>new TextDecoder().decode(b);
  p=u32(p+16);
  if(n>12000)throw Error('Archivio troppo grande');
  for(let i=0;i<n;i++){
    if(u32(p)!==0x02014b50)throw Error('Directory ZIP non valida');
    const name=decode(new Uint8Array(buffer,p+46,u16(p+28))),at=u32(p+42),method=u16(p+10),size=u32(p+24),len=u32(p+20),flags=u16(p+8),expected=u32(p+16);
    p+=46+u16(p+28)+u16(p+30)+u16(p+32);
    if(!keep(name))continue;
    if(flags&1||![0,8].includes(method)||u32(at)!==0x04034b50||out.has(name)||size>limit)throw Error('Voce ZIP non supportata o limite superato');
    const start=at+30+u16(at+26)+u16(at+28);
    let bytes=new Uint8Array(buffer,start,len);
    if(method===8){
      const reader=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
      bytes=new Uint8Array(size);let offset=0;
      for(;;){
        const {value,done}=await reader.read();if(done)break;
        if(offset+value.length>size){await reader.cancel();throw Error('Dimensione ZIP errata')}
        bytes.set(value,offset);offset+=value.length;
      }
      if(offset!==size)throw Error('Archivio incompleto');
    }
    let crc=-1;
    for(const byte of bytes){crc^=byte;for(let j=0;j<8;j++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)}
    if(bytes.length!==size||(~crc>>>0)!==expected)throw Error('Archivio danneggiato');
    out.set(name,decode(bytes));limit-=size;
  }
  return out;
}
if(typeof module!=='undefined')module.exports={unzip,esc};
