importScripts('./sw-assets.js');
const prefix='vintage-shell-'+self.registration.scope+'-';
const managedPrefix=prefix+'managed-';
const {version,files}=self.vintageShell;
const cacheName=managedPrefix+version;
const scope=self.registration.scope;
const index=new URL('./index.html',scope).href;
const cacheHistory=new URL('./__vintage-cache-history',scope).href;
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const names=await caches.keys();
 const previous=names.filter(name=>name.startsWith(prefix)&&name!==cacheName);
 const cache=await caches.open(cacheName);
 try{
  await cache.addAll(files.map(url=>new Request(new URL(url,scope),{cache:'reload'})));
  await cache.put(cacheHistory,new Response(JSON.stringify(previous)));
 }catch(error){
  if(!names.includes(cacheName))await caches.delete(cacheName);
  throw error;
 }
 // Versões anteriores ao aviso não sabem solicitar a ativação.
 if(!previous.some(name=>name.startsWith(managedPrefix)))await self.skipWaiting();
})()));
self.addEventListener('message',event=>{
 if(event.data==='ACTIVATE_UPDATE')event.waitUntil(self.skipWaiting());
});
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 const cache=await caches.open(cacheName);
 const history=await cache.match(cacheHistory);
 const previous=history?await history.json():[];
 // Limpa apenas caches que já existiam antes desta instalação.
 await Promise.all(previous.map(name=>caches.delete(name)));
 await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
 const req=event.request;
 if(req.method!=='GET'||!req.url.startsWith(scope)||req.url===cacheHistory)return;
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
