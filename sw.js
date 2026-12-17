// Mude VERSAO a cada publicação: é assim que o app percebe que há uma versão nova.
const VERSAO='pausa-v3',ARQ=['./','index.html','manifest.webmanifest','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(VERSAO).then(c=>Promise.all(ARQ.map(u=>fetch(u,{cache:'reload'}).then(r=>{if(r.ok)return c.put(u,r)}))))) });
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==VERSAO).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('message',e=>{if(e.data==='atualizar')self.skipWaiting()});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;
 const mesmo=new URL(r.url).origin===location.origin;
 if(r.mode==='navigate'){e.respondWith(caches.open(VERSAO).then(c=>c.match('index.html')).then(x=>x||fetch(r)).catch(()=>caches.match('index.html')));return}
 e.respondWith(caches.match(r,{ignoreSearch:true}).then(x=>x||fetch(r).then(res=>{if(res&&(res.ok||res.type==='opaque')&&!mesmo){const cp=res.clone();caches.open(VERSAO).then(c=>c.put(r,cp))}return res}).catch(()=>x)))});
