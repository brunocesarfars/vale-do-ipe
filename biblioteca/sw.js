// Rede primeiro (até 4 s), cópia guardada depois. Nunca recarrega a página sozinho.
const C='biblioteca-app-f373d75d6e',I='biblioteca-capas-1',A=['./','estilo.css','app.js','manifest.webmanifest','icone-192.png','fontes/literata.woff2','fontes/figtree.woff2'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>Promise.all(A.map(u=>fetch(new Request(u,{cache:'reload'})).then(r=>{if(!r.ok)throw 0;return c.put(u,r);})))));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.indexOf('biblioteca-')===0&&x!==C&&x!==I).map(x=>caches.delete(x)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);
  if(r.destination==='image'&&u.origin!==location.origin){e.respondWith(caches.open(I).then(c=>c.match(r.url).then(m=>m||fetch(r).then(x=>{if(x.ok||x.type==='opaque'){c.put(r.url,x.clone());c.keys().then(k=>{if(k.length>150)c.delete(k[0]);});}return x;}))));return;}
  if(u.origin!==location.origin)return;
  e.respondWith(caches.open(C).then(c=>{const g=()=>c.match(r,{ignoreSearch:true}).then(m=>m||(r.mode==='navigate'?c.match('./'):undefined));
    const rede=fetch(r,{cache:'no-cache'}).then(x=>{if(x.ok)c.put(r.mode==='navigate'?'./':r.url,x.clone());return x;});
    return Promise.race([rede,new Promise((_,n)=>setTimeout(n,4000))]).catch(()=>g().then(m=>m||rede));}));
});
