'use strict';
// Web Crypto handles key derivation, encryption and authentication.
// Nothing is persisted until the user explicitly saves a version.
const Vault=(()=>{
  const version='MasterRecall/secure-v1';
  const maxBytes=96000000;
  const bytes=s=>new TextEncoder().encode(s);
  function web(){
    if(!globalThis.crypto?.subtle)throw Error('Web Crypto non disponibile. Usa un browser recente su HTTPS o localhost.');
    return globalThis.crypto;
  }
  function encode(a){
    let out='';
    for(let i=0;i<a.length;i+=24576)out+=btoa(String.fromCharCode(...a.subarray(i,i+24576)));
    return out;
  }
  function decode(s){
    if(typeof s!=='string'||s.length>128000000)throw Error('Dimensione non valida');
    const t=atob(s),a=new Uint8Array(t.length);
    for(let i=0;i<t.length;i++)a[i]=t.charCodeAt(i);
    return a;
  }
  async function key(password,salt){
    const {subtle}=web();
    const raw=await subtle.importKey('raw',bytes(password),'PBKDF2',false,['deriveKey']);
    return subtle.deriveKey({name:'PBKDF2',salt,hash:'SHA-256',iterations:600000},
      raw,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
  }
  async function seal(state,password){
    if(password.length<12)throw Error('Usa una frase di almeno 12 caratteri');
    const c=web(),salt=c.getRandomValues(new Uint8Array(16)),iv=c.getRandomValues(new Uint8Array(12));
    const input=bytes(JSON.stringify(state));
    if(input.length>maxBytes-16)throw Error('Archivio troppo grande. Suddividi le fonti.');
    const data=await c.subtle.encrypt({name:'AES-GCM',iv,additionalData:bytes(version)},await key(password,salt),input);
    return {format:version,salt:encode(salt),iv:encode(iv),data:encode(new Uint8Array(data))};
  }
  async function unseal(packet,password){
    const c=web();
    if(packet?.format!==version)throw Error('Formato archivio non valido');
    try{
      const salt=decode(packet.salt),iv=decode(packet.iv),data=decode(packet.data);
      if(salt.length!==16||iv.length!==12||data.length>maxBytes)throw Error();
      const raw=await c.subtle.decrypt({name:'AES-GCM',iv,additionalData:bytes(version)},await key(password,salt),data);
      return JSON.parse(new TextDecoder().decode(raw));
    }catch{throw Error('Frase errata o archivio danneggiato')}
  }
  function database(){
    return new Promise((resolve,reject)=>{
      if(!globalThis.indexedDB)return reject(Error('Archivio del browser non disponibile. Puoi usare il file cifrato.'));
      const req=indexedDB.open('MasterRecall-v2',1);
      req.onupgradeneeded=()=>req.result.createObjectStore('versions',{keyPath:'id'});
      req.onsuccess=()=>resolve(req.result);
      req.onerror=()=>reject(req.error);
      req.onblocked=()=>reject(Error('Chiudi le altre schede di MasterRecall'));
    });
  }
  async function run(op,id,packet){
    const db=await database();
    try{
      return await new Promise((resolve,reject)=>{
        const tx=db.transaction('versions',['save','delete'].includes(op)?'readwrite':'readonly');
        const s=tx.objectStore('versions');
        const req=op==='keys'?s.getAllKeys():op==='save'?s.add({id,packet}):op==='delete'?s.delete(id):s.get(id);
        tx.oncomplete=()=>resolve(req.result);
        tx.onabort=()=>reject(Error('Operazione annullata. Controlla lo spazio disponibile.'));
      });
    }finally{db.close()}
  }
  return {seal,unseal,run};
})();
if(typeof module!=='undefined')module.exports=Vault;
