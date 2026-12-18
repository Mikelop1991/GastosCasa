const {chromium,webkit}=require('playwright'),assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://127.0.0.1'),p=path.resolve(root,u.pathname==='/'?'index.html':decodeURIComponent(u.pathname.slice(1)));if(!p.startsWith(root+path.sep)||!fs.existsSync(p)||!fs.statSync(p).isFile()){res.writeHead(404);res.end();return;}const t={'.html':'text/html; charset=utf-8','.js':'application/javascript','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml','.json':'application/json','.webmanifest':'application/manifest+json'};res.writeHead(200,{'Content-Type':t[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(res);});
async function check(browser,base,mobile){
 const context=await browser.newContext({viewport:mobile?{width:390,height:844}:{width:1366,height:900},isMobile:mobile,hasTouch:mobile,acceptDownloads:true});
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await context.route('**/*',async r=>{const u=r.request().url();if(u.includes('/jszip/3.10.1/'))return r.fulfill({path:path.join(root,'node_modules/jszip/dist/jszip.min.js'),headers:{'Access-Control-Allow-Origin':'*'},contentType:'application/javascript'});if(u.startsWith(base))return r.continue();if(u.includes('/jspdf@4.2.1/'))return r.fulfill({path:path.join(root,'node_modules/jspdf/dist/jspdf.umd.min.js'),headers:{'Access-Control-Allow-Origin':'*'},contentType:'application/javascript'});if(u.includes('/jspdf-autotable@5.0.9/'))return r.fulfill({path:path.join(root,'node_modules/jspdf-autotable/dist/jspdf.plugin.autotable.min.js'),headers:{'Access-Control-Allow-Origin':'*'},contentType:'application/javascript'});return r.abort();});
 await page.addInitScript(()=>{const d=new Date(),ym=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0'),f=ym+'-03',g=ym+'-05';
 window.GASTOS_DEMO=[['G1',f,'COMPRA',12.5,'Prueba'],['G2',g,'IBERDROLA',55.25,'Recibo ficticio']];
 });
 await page.goto(base);await page.locator('#app .view').first().waitFor();
 if(mobile){
   for(const [width,height] of [[320,568],[375,667],[430,932],[844,390],[390,844]]){
     await page.setViewportSize({width,height});
     for(const y of [0,10000,0]){
       await page.evaluate(y=>window.scrollTo({top:y,behavior:'instant'}),y);
       await page.waitForTimeout(90);
       await page.evaluate(()=>{
         const nav=document.querySelector('nav.tabs'),box=nav.getBoundingClientRect();
         const home=nav.querySelector('button[data-tab]'),icon=home.querySelector('svg').getBoundingClientRect();
         if(Math.abs(box.bottom-innerHeight)>1||box.left!==0||Math.abs(box.right-innerWidth)>1||document.documentElement.scrollWidth>innerWidth) throw Error('Barra o ancho incorrecto '+innerWidth+' '+box.bottom+'/'+innerHeight);
         if(!home.innerText.includes('Inicio')||icon.width<20||icon.top<box.top||!home.contains(document.elementFromPoint(icon.x+10,icon.y+10)))throw Error('Inicio inaccesible');
         for(const btn of nav.querySelectorAll('button[data-tab]'))if(btn.clientHeight<44||btn.scrollWidth>btn.clientWidth+1||btn.scrollHeight>btn.clientHeight+1)throw Error('Botón recortado '+btn.innerText+' '+innerWidth);
       });
     }
   }
   console.log('Barra inferior e Inicio verificados en cinco tamaños');
 }
 await page.locator('.pulso').waitFor();
 assert.equal(await page.evaluate(()=>{
   const lista=()=>S.gastos;
   const n=lista().length, item={...lista()[0],id:'TEST',nota:'alta'};
   const crear={accion:'crear',gasto:item};
   aplicarLocal(crear);aplicarLocal(crear);
   if(lista().length!==n+1)return false;
   aplicarLocal({accion:'editar',gasto:{...item,nota:'edición'}});
   if(!lista().some(g=>g.id==='TEST'&&g.nota==='edición'))return false;
   aplicarLocal({accion:'borrar',id:'TEST'});
   return lista().length===n;
 }),true);

 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 for(const selector of ['anadirGasto']){
   await page.locator('#'+selector).click();
   await page.locator('dialog.eleccion [data-alta]').first().click();
   await page.locator('.sheet #fImp').waitFor();
   await page.locator('.sheet .x').click();
   assert.equal(await page.locator('.sheet').count(),0);
 }
 await page.locator('#irLista').first().click();
 await page.waitForFunction(()=>S.tab!=='apuntar');
 await page.locator('nav.tabs [data-tab="ajustes"]').click();
 await page.locator('#estadoLocal').waitFor();
 for(const modo of ['dark','light','auto']){
   const control=page.locator('[data-modo="'+modo+'"]');
   await control.click();
   assert.equal(await control.getAttribute('aria-pressed'),'true');
   assert.equal(await page.evaluate(()=>document.documentElement.dataset.theme||'auto'),modo);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 }
 console.log('Navegación y selector de apariencia verificados');
 assert.match(await page.locator('#estadoLocal').textContent(),/pendientes/);
 await page.locator('nav.tabs [data-tab="libreta"]').click();
 await page.locator('#calPagos summary').click();await page.locator('[data-cal-dia="3"]').click();assert.match(await page.locator('#calPagoDetalle').textContent(),/12,50/);
 const ym=await page.evaluate(()=>S.mes);
 await page.locator('#mesTxt').click();await page.locator('dialog input[type=month]').fill('2027-01');await page.locator('dialog button[value="ok"]').click();await page.waitForFunction(()=>S.mes==='2027-01');
 await page.locator('#mesTxt').click();await page.locator('dialog input[type=month]').fill(ym);await page.locator('dialog button[value="ok"]').click();await page.waitForFunction(expected=>S.mes===expected,ym);
 await page.locator('nav.tabs [data-tab="anio"]').click();await page.locator('#pdfBtn').waitFor();
 // Solo datos ficticios. Permitir el PDF real sin activar ninguna conexión.
 await page.evaluate(()=>{S.demo=false;S.cfg=null;});
 const boton='#pdfBtn';
 const dl=page.waitForEvent('download',{timeout:25000});await page.locator(boton).click();const download=await dl,p=await download.path();const bytes=fs.readFileSync(p);assert.equal(bytes.subarray(0,4).toString(),'%PDF');assert.ok(bytes.length>2000);assert.deepEqual(errors,[]);
 const excel=page.waitForEvent('download',{timeout:12000});
 await page.evaluate(()=>exportarExcel(+S.mes.slice(0,4)));
 const workbook=await require('jszip').loadAsync(fs.readFileSync(await (await excel).path()),{checkCRC32:true});
 assert.ok(workbook.file('xl/workbook.xml'));
 const sheets=await Promise.all(workbook.file(/^xl\/worksheets\/sheet\d+.xml$/).map(f=>f.async('string')));
 assert.ok(sheets.some(s=>s.includes('55.25')));
 console.log('Excel generado y verificado',sheets.length);
 console.log((mobile?'Móvil WebKit':'Escritorio Chromium')+': navegación, funciones nuevas y PDF real ('+bytes.length+' bytes) correctos');assert.deepEqual(errors,[]);await context.close();
}
(async()=>{await new Promise(ok=>server.listen(0,'127.0.0.1',ok));const base='http://127.0.0.1:'+server.address().port+'/';try{for(const [engine,mobile] of [[chromium,false],[webkit,true]]){const b=await engine.launch({headless:true});try{await check(b,base,mobile)}finally{await b.close()}}}finally{server.close()}})().catch(e=>{console.error(e);process.exitCode=1;});
