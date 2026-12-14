const fs=require('node:fs'),assert=require('node:assert/strict'),{chromium}=require('playwright'),XLSX=require('xlsx'),{PDFDocument}=require('pdf-lib');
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
(async()=>{
 const html=fs.readFileSync('index.html','utf8'),i=html.includes('MENDIAK_DEMO')?2:html.includes('MUZKI_DEMO')?1:0;
 const datos=muestra(i),fields=i===2?datos:i?{movimientos:datos}:{gastos:datos};
 const libs={'jspdf.umd.min.js':'jspdf/dist/jspdf.umd.min.js','jspdf.plugin.autotable.min.js':'jspdf-autotable/dist/jspdf.plugin.autotable.min.js','xlsx.full.min.js':'xlsx/dist/xlsx.full.min.js','jszip.min.js':'jszip/dist/jszip.min.js'};
 const b=await chromium.launch();
 try{
 const p=await b.newPage({serviceWorkers:'block',reducedMotion:'reduce'}),errores=[];
 p.on('pageerror',e=>errores.push(e.message));
 const url='https://example.test/',api='https://script.google.com/macros/s/TEST/exec';
 await p.route('**/*',r=>{
   const x=r.request(),u=x.url(),f=new URL(u).pathname.split('/').pop();
   if(u.startsWith(url)&&x.isNavigationRequest())return r.fulfill({contentType:'text/html',body:html});
   if(u===api)return r.fulfill({json:{ok:true,version:'1',hechos:[],...fields},headers:{'Access-Control-Allow-Origin':'*'}});
   if(u.startsWith(url)&&['icon-192.png','plantilla.xlsx'].includes(f))return r.fulfill({path:f});
   if(u.startsWith('https://cdnjs.cloudflare.com/')&&libs[f])return r.fulfill({contentType:'text/javascript',path:'node_modules/'+libs[f]});
   return r.abort()
 });
 await p.goto(url+'#u='+encodeURIComponent(api)+'&k=prueba');
 await p.waitForFunction(()=>S.ultimaSync!==null);
 assert(await p.evaluate(()=>Object.keys(localStorage).some(k=>k.includes('copias')&&JSON.parse(localStorage[k]).length===1)));
 console.log('Copia local verificada');
 await p.evaluate(i=>{S.tab=['anio','anual','resumen'][i];render()},i);
 for(const pdf of [false,true]){
   const id=i===2?(pdf?'pdfMontes':'exBtn'):(pdf?'pdfBtn':'xlBtn');
   const [d]=await Promise.all([p.waitForEvent('download',{timeout:15000}),p.evaluate(id=>document.getElementById(id).click(),id)]);
   const file=fs.readFileSync(await d.path());
   if(pdf){
     const n=(await PDFDocument.load(file)).getPageCount();assert(n>0);console.log('PDF abierto',n,'páginas');
   }else{
     const wb=XLSX.read(file,{type:'buffer'}),rows=wb.SheetNames.flatMap(k=>XLSX.utils.sheet_to_json(wb.Sheets[k],{header:1}));
     assert(wb.SheetNames.length>=(i===2?1:13));
     assert(rows.some(row=>row.includes([52.37,148,'Saioa'][i])),'No aparece el apunte de control');
     if(i===2)assert.equal(rows.length,datos.salidas.length+1);
     console.log('Excel abierto',wb.SheetNames.length,'hojas con el apunte esperado');
   }
 }
 assert.deepEqual(errores,[]);
 }finally{await b.close()}
})()