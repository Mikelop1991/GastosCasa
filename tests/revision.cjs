process.chdir(require('node:path').resolve(__dirname,'..'));
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const {test}=require('node:test');
const html=fs.readFileSync('index.html','utf8');
const tipo=html.includes('MENDIAK_DEMO')?2:html.includes('MUZKI_DEMO')?1:0;
const script=fs.readFileSync('Code.gs','utf8');
const demo=['GASTOS_DEMO','MUZKI_DEMO','MENDIAK_DEMO'][tipo];
function muestra(tipo) {
  const filas=[];
  for(let n=0;n<6;n++){
    const hoy=new Date(), d=new Date(Date.UTC(hoy.getFullYear(),hoy.getMonth()-n,1)).toISOString().slice(0,7);
    function poner(dia,...datos){filas.push(['F'+filas.length,d+'-'+dia,...datos])}
    if(tipo===0){
      poner('03','IBERDROLA',52.37+3*n,'Electricidad');
      poner('02','COMUNIDAD',84,'Portal');
      if(n%2===0)poner('01','AGUA Y RESIDUOS',35.12,'Agua');
      if(n===1)poner('05','SEGUROS CASA',242,'Anual');
    }else if(tipo===1){
      poner('04','SOBRE CENA',148+5*n,'Alex','A'+n);
      poner('04','SOBRE BEBIDA',48,'Alex','A'+n);
      poner('02','IBERDROLA',71+n*3,'Luz');
      poner('01','LEÑA',n%2?184:32,'Compra');
      poner('03','FIESTAS GASTO',128,'Música');
    }else{
      const rutas=[['Saioa','Belate',1418],['Beriain','Andia',1493],['Txurregi','Andia',1125],['Ori','Pirineos',2017]];
      for(let j=0;j<(n+2)%4+1;j++){
        const [nombre,sierra,alt]=rutas[(j+n)%4];
        poner('0'+(5-j),'',nombre,sierra,'Navarra',alt,'','','','',9+j,'Pueblo','Alex, Ane','Montaña','','Ruta de muestra');
      }
    }
  }
  return tipo<2?filas:{salidas:filas,listas:{propietario:'Alex',aliasComp:[],aliasProv:[],aliasMonte:[],companeros:['Alex','Ane'],provincias:['Navarra']}};
}
function servidor(codigo=script){
  const contexto=vm.createContext({LockService:{getScriptLock:()=>({tryLock:()=>true,releaseLock(){}})},SpreadsheetApp:{flush(){}},Logger:{log(){}},ContentService:{MimeType:{JSON:'json'},createTextOutput:t=>({setMimeType:()=>JSON.parse(t)})}});
  vm.runInContext(codigo,contexto);
  return contexto;
}
test('Calendario y celdas de texto',()=>{
 const s=servidor();
 if (!s.fechaReal_) {
   const d={fecha:'2024-02-29',categoria:'IBERDROLA',concepto:'IBERDROLA',importe:1.75,monte:'Saioa',nota:'Prueba',notas:'Prueba'};
   assert(s.aFila_(s.limpiar_(d)).includes('Prueba'));
   assert.throws(()=>s.limpiar_({...d,fecha:'inválida'}));
   if(tipo!==2)assert.throws(()=>s.limpiar_({...d,importe:0}));
   return;
 }
 assert(s.fechaReal_('2024-02-29'));
 for(const f of ['2025-02-29','2026-04-31','2026-13-01',''])assert(!s.fechaReal_(f));
 const dato={fecha:'2026-02-28',categoria:'IBERDROLA',concepto:'IBERDROLA',importe:1.75,monte:'Saioa',nota:'=1+2',notas:'=1+2'};
 assert(s.aFila_(s.limpiar_(dato)).includes("'=1+2"));
 assert.throws(()=>s.limpiar_({...dato,fecha:'2026-02-30'}));
 if(tipo===2)assert.throws(()=>s.limpiar_({...dato,fechaFin:'2026-02-01'}));
 else assert.throws(()=>s.limpiar_({...dato,importe:0}));
});
test('Consulta autenticada sin modificar filas',()=>{
 const s=servidor();
 s.comprobarClave_=k=>{if(k!=='prueba')throw Error('CLAVE')};
 s.version_=()=>'3'; s.datos_=()=>({filas:[]});
 const enviar=p=>s.doPost({postData:{contents:JSON.stringify({lectura:true,datos:true,ops:[],...p})}});
 assert.equal(enviar({}).ok,false);
 const r=enviar({k:'prueba'});
 assert.equal(r.ok,true);
 assert.deepEqual(r.filas,[]);
 if(!script.includes('lecturaPost')) {
   assert.deepEqual(r.hechos,[]);
   assert.equal(r.version,'3');
   return;
 }
 assert.equal(r.lecturaPost,true);
 assert.equal(enviar({k:'prueba',v:'3'}).sinCambios,true);
});
test('Caché exclusiva de la aplicación y recuperación sin red',async()=>{
 const eventos={},scope='https://example.test/app/',almacen=new Map([['index.html','anterior']]);
 const self={registration:{scope},addEventListener:(k,fn)=>eventos[k]=fn};
 const ctx={self,URL,location:new URL(scope),Response,caches:{open:async()=>({match:k=>almacen.get(k),put:(k,r)=>almacen.set(k,r)})},fetch:async()=>{throw Error('offline')}};
 vm.runInNewContext(fs.readFileSync('sw.js','utf8'),ctx);
 function pedir(path,mode='navigate',method='GET'){let r; eventos.fetch({request:{url:new URL(path,scope).href,method,mode},respondWith:p=>r=p});return r}
 assert.equal(await pedir('./?k=demo'),'anterior');
 assert.equal(pedir('otra.html'),undefined);
 assert.equal(pedir('https://script.google.com/macros/s/test/exec','cors','POST'),undefined);
 assert.equal(pedir('index.html?k=demo','cors'),undefined);
 assert.equal(almacen.size,1);
});
test('Interfaz, datos de prueba y sincronización',{timeout:90000},async t=>{
 const motor=process.env.MOTOR||'chromium';
 const browser=await require('playwright')[motor].launch(process.env.CANAL?{channel:process.env.CANAL}:{});
 t.after(()=>browser.close());
 const filas=muestra(tipo),datos=tipo===2?filas:tipo?{movimientos:filas}:{gastos:filas};
 const url='https://example.test/app/',api='https://script.google.com/macros/s/TEST/exec';
 const abrir=async(ancho,prueba)=>{
   const p=await browser.newPage({viewport:{width:ancho,height:860},reducedMotion:'reduce',serviceWorkers:'block'});
   p.setDefaultTimeout(5000);
   const errores=[],peticiones=[];
   p.on('pageerror',e=>errores.push(e.message));
   if(prueba)await p.addInitScript(([k,v])=>window[k]=v,[demo,filas]);
   await p.route('**/*',r=>{
     const x=r.request();
     if(x.url().startsWith(url)&&x.isNavigationRequest())return r.fulfill({contentType:'text/html',body:html});
     if(x.url().startsWith(api)){
       peticiones.push([x.url(),x.method(),x.postData()]);
       return r.fulfill({json:{ok:true,version:'3',hechos:[],...datos},headers:{'Access-Control-Allow-Origin':'*'}});
     }
     return r.abort();
   });
   await p.goto(url+(prueba?'':'?u='+encodeURIComponent(api)+'&k=prueba'));
   return {p,errores,peticiones};
 };
 for(const ancho of [320,390,900,1366]){
   const {p,errores,peticiones}=await abrir(ancho,true);
   assert.equal(await p.locator('#actividad button').count(),6);
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
   await p.locator('.alternar').click();
   assert.equal(await p.locator('#actividad strong').last().innerText(),['3','1','30'][tipo]);
   await p.locator('.alternar').click();
   await p.locator('#actividad button').last().click();
   await p.waitForFunction(i=>i===2?!!document.querySelector('#q')?.value:!!document.querySelector('[aria-current][data-tab="'+(i?'mes':'libreta')+'"]'),tipo);
   if(tipo===2)assert.equal(await p.locator('#resultados .card').count(),3);
   if(tipo===1)assert.equal(await p.evaluate(()=>entra(delMes(S.mes))-sale(delMes(S.mes))),93);
   if(tipo===0)assert.equal(await p.evaluate(()=>suma(delMes(S.mes))),171.49);
   for(const tab of (tipo===2?['montes','resumen','nueva','ajustes']:tipo?['anual','fiestas','ajustes']:['anio','ajustes'])){
     await p.evaluate(tab=>{S.tab=tab;render()},tab);
     assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),tab+' '+ancho);
   }
   assert.equal(await p.locator('#aK').getAttribute('type'),'password');
   assert.equal(await p.evaluate(()=>{store.set('pend',[1]);return localStorage.length}),0);
   assert.deepEqual(peticiones,[]);assert.deepEqual(errores,[]);await p.close();
 }
 const {p,errores,peticiones}=await abrir(390,false);
 await p.waitForFunction(()=>S.ultimaSync!==null);
 assert.equal(new URL(p.url()).search,'');
 assert.equal(peticiones[0][0],api);
 assert.equal(peticiones[0][1],'POST');
 assert.deepEqual(JSON.parse(peticiones[0][2]).ops,[]);
 assert(await p.evaluate(()=>!conexionValida({url:'https://example.test/exec',k:'x'})));
 assert(await p.evaluate(async()=>{
   S.tab='ajustes';render();
   const el=document.querySelector('#aUrl');el.value='edición';el.dispatchEvent(new Event('input',{bubbles:true}));
   await sincronizar(true);
   return document.querySelector('#aUrl').value==='edición';
 }));
 assert(await p.evaluate(()=>{
   const a={accion:'crear'},b={accion:'editar'};S.pend=[a,b];
   return !confirmarLote([a,b],[{ok:true}])&&S.pend.length===1&&S.pend[0]===b&&!guardarConexion({url:'https://script.google.com/macros/s/OTRA/exec',k:'dos'});
 }));
 assert.deepEqual(errores,[]);
});