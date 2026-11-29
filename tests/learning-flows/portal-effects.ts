import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import AxeBuilder from '@axe-core/playwright';
import {readFileSync} from 'node:fs';
import {mkdir,writeFile} from 'node:fs/promises';
import {startLab} from '../support/lab.ts';
const lab=await startLab(),browser=await chromium.launch(),context=await browser.newContext({viewport:{width:1440,height:1000}}),page=await context.newPage(),dir='output/temporada-3/ui';
await mkdir(dir,{recursive:true});const errors:string[]=[],checks:string[]=[];page.on('pageerror',e=>errors.push(e.message));
let level=1;
async function send(method:string,url:string,fields:Record<string,unknown>={},times=1){
 await page.getByRole('tab',{name:'Mesa',exact:true}).click();const desk=page.locator('.weblab-desk');await desk.getByLabel('Método',{exact:true}).selectOption(method);await desk.getByLabel('Dirección',{exact:true}).fill(url);await desk.getByLabel('Cuerpo (solo en POST): campos separados por &, cada uno como nombre=valor').fill(new URLSearchParams(Object.fromEntries(Object.entries(fields).map(([k,v])=>[k,String(v)]))).toString());await desk.getByLabel('Enviar a la vez').selectOption(String(times));
 const response=page.waitForResponse(r=>r.url().endsWith(`/api/season3/levels/${level}/request`)&&r.request().method()==='POST');await desk.getByRole('button',{name:'Enviar petición',exact:true}).click();const r=await response;assert.equal(r.status(),200,await r.text());await page.waitForFunction(()=>document.querySelector('.weblab')?.getAttribute('aria-busy')==='false');
 const state=JSON.parse(await page.evaluate(()=>window.render_game_to_text()));assert.equal(state.tab,'mesa','Mesa conserva su pestaña');return {body:state.page.html,status:state.page.status,headers:state.page.headers??{}};
}
const get=(url:string)=>send('GET',url),post=(url:string,fields:Record<string,unknown>={},times=1)=>send('POST',url,fields,times),search=(q:string)=>get('/buscar?q='+encodeURIComponent(q));
async function cookie(name:string,value:string){await page.getByRole('tab',{name:/^Cookies/}).click();const input=page.getByLabel('Valor de la cookie '+name);if(await input.count())await input.fill(value);else{await page.getByLabel('Nombre de la cookie nueva').fill(name);await page.getByLabel('Valor de la cookie nueva').fill(value);await page.getByRole('button',{name:'Añadir',exact:true}).click();}}
async function order(){await post('/pedido/crear');await post('/pedido/pagar',{tarjeta:'0000'});return post('/pedido/confirmar');}
async function env(){return (await get('/albaran?doc=LEEME.txt')).body.match(/\/srv\/portal\/(config\/[\w.]+)/)![1];}
try{
 await page.goto(lab.classroom+'/portal');await page.locator('.season-tool').waitFor();
 for(level=1;level<=17;level++){
  let config='',old='';
  if([1,2,4,5].includes(level))await search('pera');
  if(level===1)assert.equal((await search("d'estiu")).status,500);
  if(level===2)assert.match((await search("' OR 2=2 -- ")).body,/NO VENDER/);
  if(level===3){await post('/entrar',{usuario:"mara' -- ",clave:'x'});await get('/panel');}
  if(level===4){const schema=(await search("' UNION SELECT name,sql,1 FROM sqlite_master -- ")).body,table=schema.match(/<td>(notas_internas|apuntes_gerencia|avisos_privados)<\/td>/)![1];await search(`' UNION SELECT texto,1,1 FROM ${table} -- `);}
  if(level===5){await search("' OR 1=1 -- ");await search("d'estiu");}
  if(level>=6&&level<=9){await post('/cesta/anadir',{producto:4,cantidad:level===7?-5:12,precio:level===8?1:290});if(level===6){await post('/cesta/cupon',{codigo:'PRIMERBRINDIS'});await post('/cesta/cupon',{codigo:'PRIMERBRINDIS'});}await order();}
  if(level===10){await post('/lote/reservar',{},2);await get('/lote');}
  if(level===11){await post('/recuperar',{usuario:'tere'});const token=Number((await get('/correo')).body.match(/token=(\d+)/)![1]);await post('/recuperar',{usuario:'mara'});await post('/recuperar/nueva',{token:token+1,clave:'nueva-clave'});await post('/entrar',{usuario:'mara',clave:'nueva-clave'});}
  if(level===12){old=(await get('/correo')).body.match(/token=([0-9a-f]+)/)![1];await post('/recuperar/nueva',{token:old,clave:'otra-clave'});await post('/entrar',{usuario:'tere',clave:'otra-clave'});}
  if(level===13){await post('/entrar',{usuario:'tere',clave:'rincon-2026'});await cookie('cuenta',Buffer.from('mara').toString('base64'));await get('/panel');}
  if([14,15,17].includes(level)){config=await env();const response=await get('/albaran?doc='+(level===14?'../':'....//')+config);if(level===17){await post('/entrar',{usuario:'tere',clave:'rincon-2026'});const admin=response.body.match(/USUARIO_GERENCIA=([\w.]+)/)![1];await cookie('cuenta',Buffer.from(admin).toString('base64'));await get('/panel/campana');}}
  if(level===16)await post('/logo',{nombre:'logo.png.html',contenido:'hola'});
  await page.locator('.fix-quiz').waitFor();
  const act=[5,10,13,17].findIndex(last=>level<=last)+1,l=JSON.parse(readFileSync(`content/es/season-3/act-${act}.json`,'utf8')).levels.find((l:any)=>l.id===level),right=l.fix.options.findIndex((o:any)=>o.ok);
  if(level===1){await page.locator('.fix-quiz').getByRole('radio').nth(0).check();await page.locator('.fix-quiz').getByRole('button',{name:/Proponer|Cambiar/}).click();assert.equal((await search("d'estiu")).status,400);}
  await page.locator('.fix-quiz').getByRole('radio').nth(right).check();const fixed=page.waitForResponse(r=>r.url().endsWith(`/api/season3/levels/${level}/fix`));await page.locator('.fix-quiz').getByRole('button',{name:/Proponer|Cambiar/}).click();await fixed;
  assert.equal(await page.getByRole('heading',{name:'Nivel resuelto',exact:true}).count(),0);
  if([1,2,4,5].includes(level)){if(level===1)await search('pera');await search("' OR 2=2 -- ");await search("d'estiu");}
  if(level===3){await post('/entrar',{usuario:"mara' -- ",clave:'x'});await post('/entrar',{usuario:'tere',clave:'rincon-2026'});}
  if(level>=6&&level<=9){if(level===7)await post('/cesta/anadir',{producto:4,cantidad:-2});await post('/cesta/anadir',{producto:4,cantidad:12,precio:level===8?1:290});if(level===6){await post('/cesta/cupon',{codigo:'PRIMERBRINDIS'});await post('/cesta/cupon',{codigo:'PRIMERBRINDIS'});}if(level===9){await post('/pedido/crear');await post('/pedido/confirmar');}await order();}
  if(level===10)await post('/lote/reservar',{},2);
  if(level===11||level===12){await get('/recuperar/nueva?token='+(old||'5001'));await post('/recuperar',{usuario:'tere'});const tokens=[...(await get('/correo')).body.matchAll(/token=([0-9a-f]+)/g)].map(m=>m[1]),fresh=tokens.find(t=>t!==old)!;await post('/recuperar/nueva',{token:fresh,clave:'nueva-clave'});await post('/entrar',{usuario:'tere',clave:'nueva-clave'});}
  if(level===13){await cookie('cuenta',Buffer.from('mara').toString('base64'));await get('/panel');await post('/entrar',{usuario:'tere',clave:'rincon-2026'});}
  if(level===14||level===15){await get('/albaran?doc=....//'+config);await get('/albaran?doc=albaran-0412.txt');}
  if(level===16){await post('/logo',{nombre:'logo.png.svg',contenido:'<svg/>'});await post('/logo',{nombre:'logo.png',contenido:'imagen de Tere'});}
  if(level===17){await get('/albaran?doc=....//'+config);await get('/panel/campana');await search("d'estiu");await post('/entrar',{usuario:'tere',clave:'rincon-2026'});await post('/cesta/anadir',{producto:1,cantidad:12});await order();await get('/albaran?doc=albaran-0412.txt');}
  await page.getByRole('heading',{name:'Nivel resuelto',exact:true}).waitFor();checks.push(`T3-${level}: efecto y pareja de pruebas por interfaz`);console.log('✓ '+checks.at(-1));
  if([1,5,13,17].includes(level)){await page.screenshot({path:`${dir}/${level}-escritorio.png`});const axe=await new AxeBuilder({page}).analyze();assert.deepEqual(axe.violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)})),[],`axe T3-${level}`);await page.setViewportSize({width:375,height:812});assert.ok(await page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'));await page.screenshot({path:`${dir}/${level}-movil.png`});await page.setViewportSize({width:1440,height:1000});}
  if(level===1){await page.getByRole('tab',{name:/^Red/}).click();await page.locator('.weblab-entry summary').first().click();await page.locator('.weblab-entry[open] .weblab-code').waitFor();await page.getByRole('tab',{name:'Código',exact:true}).focus();await page.keyboard.press('ArrowRight');assert.equal(await page.getByRole('tab',{name:/^Red/}).getAttribute('aria-selected'),'true');await page.reload();await page.getByRole('heading',{name:'Nivel resuelto',exact:true}).waitFor();}
  if(level<17)await page.getByRole('button',{name:/Abrir el siguiente nivel →|Empezar el siguiente acto →/}).click();
 }
 assert.deepEqual(errors,[]);await writeFile(dir+'/report.json',JSON.stringify({passed:true,checks,errors},null,2));
}catch(e){await page.screenshot({path:dir+'/fallo.png'});throw e;}finally{await browser.close();await lab.stop();}
