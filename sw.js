'use strict';
const prefix='MasterRecall:'+self.registration.scope+':';
const cacheName=prefix+'0.4.0';
const files=[
  "index.html",
  "icon-512.png?v=0.4.0",
  "manifest.webmanifest?v=0.4.0",
  "icon-192.png?v=0.4.0",
  "icon.svg?v=0.4.0",
  "style.css?v=0.4.0",
  "shared.js?v=0.4.0",
  "core.js?v=0.4.0",
  "memory.js?v=0.4.0",
  "vault.js?v=0.4.0",
  "platform.js?v=0.4.0",
  "language.js?v=0.4.0",
  "app.js?v=0.4.0"
];
const path=name=>new URL(name,self.registration.scope).href;
const urls=new Set(files.map(path));
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(cacheName);
  await cache.addAll([...urls].map(url=>new Request(url,{cache:'reload'})));
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  for(const name of await caches.keys())if(name.startsWith(prefix)&&name!==cacheName)await caches.delete(name);
  await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
  const r=event.request,u=new URL(r.url);
  if(r.method!=='GET'||!r.url.startsWith(self.registration.scope))return;
  const page=r.mode==='navigate'&&[path('./'),path('index.html')].includes(u.origin+u.pathname);
  if(!page&&!urls.has(r.url))return;
  event.respondWith((async()=>{
    const cache=await caches.open(cacheName);
    if(page){
      try{const res=await fetch(r,{cache:'no-cache'});if(res.ok)return res}catch{}
      return await cache.match(path('index.html'))||Response.error();
    }
    return await cache.match(r)||fetch(r);
  })());
});
