const assert=require('node:assert/strict'),fs=require('fs');
(async()=>{
 const repo=process.env.GITHUB_REPOSITORY.split('/')[1];
 const url='https://mikelop1991.github.io/'+repo+'/';
 for(const f of ['index.html','sw.js']){
 const path=process.env.FASE==='antes'?'anterior/'+f:f;
 const esperado=fs.readFileSync(path,'utf8').replace(/\r/g,'').trim();
 for(let n=0;n<12;n++){
  const r=await fetch(url+(f==='index.html'?'':f)+'?verificacion='+process.env.GITHUB_RUN_ID+'-'+n,{cache:'no-store'});
  const data=(await r.text()).replace(/\r/g,'').trim();
  if(r.ok&&data===esperado){console.log('Coincidencia exacta con Pages',f);break}
  console.log(f,r.status,data.length,esperado.length);
  if(n===11||process.env.FASE==='antes')throw Error('Pages no coincide con la versión esperada');
  await new Promise(ok=>setTimeout(ok,10000));
 }
 }
})()