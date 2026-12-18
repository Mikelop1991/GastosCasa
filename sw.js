// GastosCasa: solo recursos públicos, sin datos ni credenciales de Google.
const CACHE='gastoscasa-v14-visual2';
const BASE=['./', 'index.html', 'manifest.json', 'plantilla.xlsx', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png'];
const PREFIJO='gastoscasa-';
self.addEventListener('install',e=>{
 e.waitUntil(caches.open(CACHE).then(async c=>{
  await c.addAll(BASE.slice(0,3).map(p=>new Request(p,{cache:'reload'})));
  await Promise.allSettled(BASE.slice(3).map(p=>c.add(new Request(p,{cache:'reload'}))));
  await self.skipWaiting();
 }));
});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith(PREFIJO)&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url),local=u.origin===location.origin&&u.href.startsWith(self.registration.scope);
 const publico=(u.origin==='https://cdn.jsdelivr.net'&&!u.search&&[
   '/npm/jspdf@4.2.1/dist/jspdf.umd.min.js',
   '/npm/jspdf-autotable@5.0.9/dist/jspdf.plugin.autotable.min.js'
 ].includes(u.pathname))||['fonts.googleapis.com','fonts.gstatic.com','cdnjs.cloudflare.com'].includes(u.hostname);
 const pagina=local&&e.request.mode==='navigate'&&['./','index.html'].some(p=>new URL(p,self.registration.scope).pathname===u.pathname);
 if(local&&!pagina&&(!BASE.some(p=>new URL(p,self.registration.scope).pathname===u.pathname)||u.search))return;
 if(e.request.method!=='GET'||(!local&&!publico)||(!pagina&&u.searchParams.has('k')))return;
 // Los enlaces de instalación contienen la clave: guardar siempre bajo la ruta limpia.
 const clave=pagina?'index.html':e.request;
 const trabajo=caches.open(CACHE).then(async c=>{
  const anterior=await c.match(clave);
  try{
   // Evitar también el parámetro de instalación en la URL de la respuesta almacenada.
   const recurso=pagina?new Request(new URL('index.html',self.registration.scope).href,
     {cache:'no-store',referrerPolicy:'no-referrer'}):e.request;
   const r=await fetch(recurso);
   if(r.ok&&(!pagina||(!r.redirected&&/text\/html/i.test(r.headers.get('content-type')||'')))){try{await c.put(clave,r.clone())}catch(_){}return r;}
   return (r.status>=500||(pagina&&r.ok))&&anterior?anterior:r;
  }catch(e){return anterior||Response.error();}
 }).catch(()=>fetch(pagina?new URL('index.html',self.registration.scope).href:e.request,
    {referrerPolicy:'no-referrer'}).catch(()=>Response.error()));
 e.respondWith(trabajo);
});
