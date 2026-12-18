// Mude VERSAO a cada publicação: é assim que o app percebe que há uma versão nova.
const VERSAO='pausa-v19',ARQ=['./','index.html','manifest.webmanifest','icon-192.png','icon-512.png','firebase-config.js','firebase.js','auth.js','vendor/pdf.min.js','vendor/pdf.worker.min.js'];
const FONTES=/^https:\/\/fonts\.(googleapis|gstatic)\.com\//;
self.addEventListener('install',e=>{e.waitUntil(caches.open(VERSAO).then(c=>Promise.all(ARQ.map(u=>fetch(u,{cache:'reload'}).then(r=>{if(r.ok)return c.put(u,r)})))))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==VERSAO).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('message',e=>{if(e.data==='atualizar')self.skipWaiting()});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;
 const u=new URL(r.url),mesmo=u.origin===location.origin;
 if(!mesmo&&!FONTES.test(r.url))return; // Firebase e outros serviços vão direto para a rede
 if(r.mode==='navigate'){e.respondWith(caches.open(VERSAO).then(c=>c.match('index.html')).then(x=>x||fetch(r)).catch(()=>caches.match('index.html')));return}
 e.respondWith(caches.match(r,{ignoreSearch:true}).then(x=>x||fetch(r).then(res=>{if(res&&(res.ok||res.type==='opaque')&&!mesmo){const cp=res.clone();caches.open(VERSAO).then(c=>c.put(r,cp))}return res}).catch(()=>x)))});
