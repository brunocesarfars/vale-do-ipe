// Rede primeiro (até 4 s), cópia guardada depois. Nunca recarrega a página sozinho.
const C='biblioteca-app-45707a12b1',I='biblioteca-capas-1',LE='biblioteca-leitor-9c906937bc',OC='biblioteca-pecas-1',A=['./','estilo.css','app.js','manifest.webmanifest','icone-192.png','fontes/literata.woff2','fontes/figtree.woff2'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil((async()=>{
  const c=await caches.open(C);await Promise.all(A.map(async u=>{const r=await fetch(new Request(u,{cache:'reload'}));if(!r.ok)throw 0;await c.put(u,r);}));
  // Quem já usa o leitor recebe a versão nova dele junto, para continuar abrindo sem internet.
  const k=await caches.keys();if(k.some(x=>x.indexOf('biblioteca-leitor-')===0&&x!==LE))try{await (await caches.open(LE)).addAll(['leitor/leitor.js','leitor/pdf.js','leitor/pdf.worker.js']);}catch(x){}
})());});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.indexOf('biblioteca-')===0&&x!==C&&x!==I&&x!==LE&&x!==OC).map(x=>caches.delete(x)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);
  if(r.destination==='image'&&u.origin!==location.origin){e.respondWith(caches.open(I).then(c=>c.match(r.url).then(m=>m||fetch(r).then(x=>{if(x.ok||x.type==='opaque'){c.put(r.url,x.clone());c.keys().then(k=>{if(k.length>150)c.delete(k[0]);});}return x;}))));return;}
  if(u.origin!==location.origin||/\/app\/|\/sw\.js$/.test(u.pathname))return;
  if(u.pathname.indexOf('/leitor/')>=0){e.respondWith(caches.open(LE).then(c=>c.match(u.pathname).then(m=>m||fetch(r).then(x=>{if(x.ok&&x.status===200)c.put(u.pathname,x.clone());return x;}))));return;}
  if(/\/(ocr|pecas)\//.test(u.pathname)){e.respondWith(caches.open(OC).then(c=>c.match(u.pathname).then(m=>m||fetch(r).then(x=>{if(x.ok&&x.status===200)c.put(u.pathname,x.clone());return x;}))));return;}
  e.respondWith(caches.open(C).then(c=>{const g=()=>c.match(r,{ignoreSearch:true}).then(m=>m||(r.mode==='navigate'?c.match('./'):undefined));
    const rede=fetch(r,{cache:'no-cache'}).then(x=>{if(x.ok)c.put(r.mode==='navigate'?'./':r.url,x.clone());return x;});
    return Promise.race([rede,new Promise((_,n)=>setTimeout(n,4000))]).catch(()=>g().then(m=>m||rede));}));
});
