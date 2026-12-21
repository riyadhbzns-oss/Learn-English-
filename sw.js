const CACHE='learn-english-v45';
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(CACHE).then(c=>c.addAll(['./','./index.html','./manifest.webmanifest','./icon-192.png'])).catch(()=>{}))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
// Fresh copy when the network is quick; the saved copy after 1.5 s on a slow network (the fresh one still updates the cache).
self.addEventListener('fetch',e=>{
  const r=e.request,u=new URL(r.url);
  if(r.method!=='GET'||u.origin!==location.origin||u.pathname.endsWith('/sw.js')||u.searchParams.has('_'))return;
  const net=fetch(r).then(res=>{if(res&&res.ok){const cp=res.clone();caches.open(CACHE).then(c=>c.put(r,cp)).catch(()=>{})}return res});
  e.respondWith(caches.match(r,{ignoreSearch:true}).then(hit=>{
    if(!hit)return net.catch(()=>caches.match('./index.html'));
    return Promise.race([net.then(res=>res&&res.ok?res:hit).catch(()=>hit),new Promise(ok=>setTimeout(()=>ok(hit),1500))]);
  }));
  e.waitUntil(net.then(()=>{},()=>{}));
});
