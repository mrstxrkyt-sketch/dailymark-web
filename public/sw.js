const version='dailymark-5-3-calendar',shell=['./','./index.html','./app.html','./style.css','./mark.svg','./start.js','./auth.js','./config.js','./vendor.js','./manifest.webmanifest','./icon-192.png','./icon-512.png','./calendar.png','./silk.svg','./rings.svg','./steps.png','./reminder.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(version).then(c=>Promise.allSettled(shell.map(url=>c.add(url)))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const key of await caches.keys())if(key.startsWith('dailymark-')&&key!==version)await caches.delete(key);await self.clients.claim()})()));
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url);
 if(e.request.method!=='GET'||u.origin!==self.location.origin||!shell.some(s=>new URL(s,self.location).pathname===u.pathname))return;
 e.respondWith((async()=>{
 const cache=await caches.open(version),path=u.pathname;
 try{const r=await fetch(e.request);if(r.ok&&r.type==='basic')await cache.put(path,r.clone());return r}
 catch{return (await cache.match(path))||Response.error()}
 })())
});
self.addEventListener('push',e=>{
 let x={};try{x=e.data.json()}catch{}
 const day=/^\d{4}-\d\d-\d\d$/.test(x.day)?x.day:'';
 e.waitUntil(self.registration.showNotification('DailyMark',{body:x.title||'Your reminder is ready.',tag:'dm-'+(x.id||Date.now()),icon:'./icon-192.png',data:{day}}))
});
self.addEventListener('notificationclick',e=>{
 e.notification.close();const day=e.notification.data?.day||'';
 e.waitUntil((async()=>{
 const url=new URL('./app.html',self.location);if(day)url.searchParams.set('date',day);
 const pages=await clients.matchAll({type:'window',includeUncontrolled:true});
 for(const win of pages){const current=new URL(win.url);if(current.pathname===url.pathname&&!current.searchParams.has('guest')){await win.focus();win.postMessage({action:'day',day});return}}
 return clients.openWindow(url.href)
 })())
});
