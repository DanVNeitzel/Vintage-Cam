importScripts('./sw-assets.js');
const prefix='vintage-shell-'+self.registration.scope+'-';
const {version,files}=self.vintageShell;
const cacheName=prefix+version;
const scope=self.registration.scope;
const index=new URL('./index.html',scope).href;
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(cacheName);
 try{
  await cache.addAll(files.map(url=>new Request(new URL(url,scope),{cache:'reload'})));
 }catch(error){
  await caches.delete(cacheName);
  throw error;
 }
 await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const name of await caches.keys())if(name.startsWith(prefix)&&name!==cacheName)await caches.delete(name);
 await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
 const req=event.request;
 if(req.method!=='GET'||!req.url.startsWith(scope))return;
 event.respondWith((async()=>{
  const cache=await caches.open(cacheName);
  const key=req.mode==='navigate'&&req.url.split('?')[0]===scope?index:req;
  const hit=await cache.match(key,{ignoreSearch:true});
  if(hit)return hit;
  try{return await fetch(req)}catch(err){
   if(req.mode==='navigate')return cache.match(index);
   throw err;
  }
 })());
});
