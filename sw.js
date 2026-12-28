const C='dummibell-v3',F=['./','index.html','style.css','app.js','manifest.webmanifest','apple-touch-icon.png'];
oninstall=e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F)));
onfetch=e=>{if(e.request.method=='GET')e.respondWith(fetch(e.request).then(r=>{if(r.ok){const x=r.clone();caches.open(C).then(c=>c.put(e.request,x))}return r}).catch(()=>caches.match(e.request)))};
