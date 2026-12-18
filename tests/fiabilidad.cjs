/* Pruebas sobre las funciones reales de la app, sin datos personales ni Google. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8'),sw=fs.readFileSync(path.join(__dirname,'..','sw.js'),'utf8');
for(const m of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi))if(m[1].trim())new Function(m[1]);
new Function(sw);
const code=html.slice(html.indexOf('function confirmarLote('),html.indexOf('async function enviarPendientes()'));
const run=new Function('res','fail','archiveFail','newer',`let lote=[{id:1},{id:2},{id:3}],S={pend:[...lote,{id:99}],cfg:{url:'test'}},arch=[],writes=0,notices=0;const store={get:()=>arch,set:(k,v)=>{if(k==='pend'){writes++;return !fail;}if(archiveFail)return false;arch=v;return true;}},avisarRechazo=()=>notices++,esPasajero=e=>/OCUPADO|network|timeout/.test(e.message);${code};if(newer)S.pend=[...S.pend.slice(1),{id:1,edited:true}];let ok,error;try{ok=confirmarLote(lote,res);}catch(e){error=e.message;ok=false;}return {ok,error,ids:S.pend.map(x=>x.id),arch,writes,notices};`);
assert.deepEqual(run([{ok:true}],false,false,false).ids,[2,3,99]);
assert.deepEqual(run([{ok:true},{ok:true},{ok:true}],true,false,false).ids,[1,2,3,99]);
assert.deepEqual(run([{ok:true},{ok:false,error:'OCUPADO'},{ok:false,error:'rechazado'}],false,false,false).ids,[2,99]);
assert.equal(run([{ok:false,error:'rechazado'}],false,false,false).arch.length,1);
assert.deepEqual(run([{ok:false,error:'rechazado'}],false,true,false).ids,[1,2,3,99]);
assert.deepEqual(run([{ok:true},{ok:true},{ok:true}],false,false,true).ids,[99,1]);
assert.deepEqual(run(null,false,false,false).ids,[1,2,3,99]);
assert.equal(run([{ok:true},{ok:true},{ok:true}],false,false,false).writes,1);
const apiCode=html.slice(html.indexOf('function conexionValida('),html.indexOf('function guardarConexion('))+html.slice(html.indexOf('async function api('),html.indexOf('/* fallos que se arreglan solos'));
const mockAPI=new Function('fetch',`const S={cfg:{url:'https://script.google.com/macros/s/test/exec',k:'test'}};${apiCode};return api;`);
(async()=>{
 await assert.rejects(mockAPI(async()=>({ok:true,text:async()=>'{'}))({lectura:true,datos:true,ops:[]}),/NOJSON/);
 await assert.rejects(mockAPI(async()=>({ok:false,status:503,text:async()=>''}))({ops:[]}),/network/);
 await assert.rejects(mockAPI(async()=>({ok:true,text:async()=>'{"dato":1}'}))({lectura:true,datos:true,ops:[]}),/NOJSON/);
 assert.equal((await mockAPI(async()=>({ok:true,text:async()=>'{"ok":true,"hechos":[]}'}))({ops:[]})).ok,true);
 const simulate=new Function('source',`return async(mode,url,nav=true)=>{const Request=class{constructor(req,opts){this.url=req.url;this.opts=opts}};const handlers={},old={ok:true,tag:'cache'},fresh={ok:true,headers:{get:()=> 'text/html'},tag:'red',clone(){return this}},self={registration:{scope:'https://test/app/'},addEventListener:(k,fn)=>handlers[k]=fn},location={origin:'https://test'},keys=[],caches={open:async()=>({match:async()=>old,put:async(k)=>keys.push(k)})};let calls=0;const fetch=async()=>{calls++;if(mode==='offline')throw Error('offline');if(mode==='503')return {ok:false,status:503};return fresh};eval(source);let result;handlers.fetch({request:{url,method:'GET',mode:nav?'navigate':'same-origin'},respondWith:p=>result=p});if(!result)return {ignored:true};const r=await result;return {tag:r.tag,calls,keys};}`)(sw);
 assert.equal((await simulate('online','https://cdnjs.cloudflare.com/ajax/libs/otra.js',false)).ignored,true);
 assert.equal((await simulate('online','https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js?extra=1',false)).ignored,true);
 assert.equal((await simulate('online','https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js',false)).calls,0);
 assert.equal((await simulate('online','https://test/app/icon-192.png',false)).calls,0);
 assert.equal((await simulate('online','https://test/app/index.html',true)).calls,1);
 const online=await simulate('online','https://test/app/?u=x&k=secret');
 assert.equal(online.tag,'red');assert.deepEqual(online.keys,['index.html']);
 const offline=await simulate('offline','https://test/app/?u=x&k=secret');
 assert.equal(offline.tag,'cache');
 assert.equal((await simulate('503','https://test/app/manifest.json',false)).tag,'cache');
 assert.equal((await simulate('503','https://test/app/asset.js',false)).ignored,true);
 assert.equal((await simulate('online','https://script.google.com/macros/s/test/exec?k=secret',false)).ignored,true);
 assert.equal((await simulate('online','https://test/other/index.html',false)).ignored,true);
 console.log('Sintaxis, cola parcial, almacenamiento, rechazo, actualización y aislamiento: 22 comprobaciones correctas.');
})().catch(e=>{console.error(e);process.exitCode=1;});

const resolver=new Function('store','api',html.slice(html.indexOf('async function resolverLectura'),html.indexOf('function estadoLocal'))+';return resolverLectura');
(async()=>{
 const breve={sinCambios:true,version:'2'};
 const completa={version:'2',filas:[[1]]};
 for(const copia of [null,{version:'1',filas:[]},{version:'2'}]){
   let n=0;
   const leer=resolver({get:()=>copia},async req=>{assert.equal(req.v,undefined);n++;return completa});
   const r=await leer(breve,'filas');
   assert.equal(n,1);assert.equal(r.igual,false);assert.deepEqual(r.datos.filas,[[1]]);
 }
 assert.equal((await resolver({get:()=>completa},assert.fail)(breve,'filas')).igual,true);
 await assert.rejects(resolver({get:()=>null},async()=>breve)(breve,'filas'),/NOJSON/);
 console.log('Copia ausente, desfasada, incompleta, válida y respuesta inválida verificadas');
})().catch(e=>{console.error(e);process.exitCode=1});
const gsReal=fs.readFileSync(path.join(__dirname,'..','Code.gs'),'utf8');
const servidor=new Function(gsReal+';return {fechaReal_,aFila_}')();
assert.equal(servidor.fechaReal_('2028-02-29'),true);
assert.equal(servidor.fechaReal_('2027-02-29'),false);
assert.equal(servidor.fechaReal_('2027-13-01'),false);
assert.ok(servidor.aFila_({id:'=1+2'}).includes("'=1+2"));
console.log('Fechas y texto literal verificados.');
const simularPost=new Function('LockService',gsReal+`
 let lecturas=0;
 comprobarClave_=k=>{if(k!=='demo')throw Error('CLAVE')};
 responder_=fn=>fn();
 version_=()=>'v1';
 datos_=()=>{lecturas++;return {filas:[]}};
 return [p=>doPost({postData:{contents:JSON.stringify({k:'demo',lectura:true,ops:[],...p})}}),()=>lecturas];
`);
let liberados=0;
const [post,lecturas]=simularPost({getScriptLock:()=>({tryLock:()=>true,releaseLock(){liberados++}})});
assert.throws(()=>post({k:''}),/CLAVE/);
assert.throws(()=>post({ops:[{}]}),/incompatible/);
assert.equal(post({v:'v1'}).sinCambios,true);
assert.equal(lecturas(),0);
assert.deepEqual(post({v:'anterior'}).filas,[]);
assert.equal(lecturas(),1);
assert.equal(liberados,3);
console.log('POST autenticado, lectura abreviada y liberación de bloqueo verificadas.');

const conflictos=new Function(gsReal+';return conflictos_')();
const previo=['A','2026-03-01','Prueba',12,'','S1'];
const borrar={accion:'borrar',id:'A',anterior:previo};
const extra={accion:'crear',mov:{id:'B',sobre:'S1'}};
assert.equal(conflictos([borrar],()=>[previo]).size,0);
assert.equal(conflictos([borrar],()=>[]).size,0);
assert.equal(conflictos([borrar,extra],()=>[['A','2026-03-02']]).size,1);
assert.equal(conflictos([{accion:'editar'}],assert.fail).size,0);
console.log('Conflicto, borrado repetido y cliente anterior verificados.');

// Sólo se retira la caché antigua de esta aplicación.
(async()=>{
 const handlers={},borradas=[];
 const prefijo='gastoscasa-';
 const anterior=prefijo+'anterior';
 const cacheActual=sw.match(/const CACHE='([^']+)'/)[1];
 const self={clients:{claim(){}},addEventListener:(k,fn)=>handlers[k]=fn};
 new Function('self','caches',sw)(self,{keys:async()=>[anterior,cacheActual,'otra-app-v1'],delete:async k=>borradas.push(k)});
 let activacion;
 handlers.activate({waitUntil:p=>activacion=p});
 await activacion;
 assert.deepEqual(borradas,[anterior]);
 console.log('Activación de caché aislada verificada.');
})().catch(e=>{console.error(e);process.exitCode=1});
