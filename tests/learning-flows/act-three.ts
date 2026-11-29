import {reviewUI,bridgeUI} from "../support/learning-ui.ts";
import {chooseCorrection} from "../support/corrections.ts";
import { chromium,type Page } from 'playwright';
import AxeBuilder from '@axe-core/playwright';
import assert from 'node:assert/strict';
import { mkdir,readFile,writeFile } from 'node:fs/promises';
import { makeClient,startLab } from '../support/lab.ts';
import { completeActTwo,account } from '../support/complete-act-two.ts';
import { evidence } from '../support/complete-act-one.ts';
import { fields } from '../support/act-three.ts';
const lab=await startLab(),directory='reports/browser-act-three';await mkdir(directory,{recursive:true});
const report:any={story:'Transición10→11, reenvío XHR, perfil persistido, capacidad interna, seis respuestas y parejas de corrección.',checks:[],errors:[],expectedResponses:[],screenshots:[],passed:false,limitations:['Prueba automatizada, pendiente persona principiante.','ReplayXHR nativo probado con CDP, no recorrido del menú visual de DevTools.','Firefox y Docker pendientes.']};
let browser:Awaited<ReturnType<typeof chromium.launch>>|undefined,currentPage:Page|undefined;
const check=(name:string)=>{report.checks.push(name);console.log('✓',name);};
async function shot(page:Page,name:string){const path=`${directory}/${name}.png`;await page.screenshot({path,fullPage:false});report.screenshots.push(path);}
try{
 browser=await chromium.launch();report.engine='Chromium';report.browserVersion=browser.version();const client=makeClient(lab.classroom);await completeActTwo(client,lab.store);
 const context=await browser.newContext({viewport:{width:1440,height:1000}});const [name,value]=client.cookie.split('=');await context.addCookies([{name,value,domain:'localhost',path:'/',httpOnly:true,sameSite:'Strict'}]);
 context.on('page',p=>{p.on('pageerror',e=>report.errors.push(e.message));p.on('console',msg=>{if(msg.type()==='error'){if(/400|401|403|404|409/.test(msg.text()))report.expectedResponses.push(msg.text());else report.errors.push(msg.text());}});});
 const page=await context.newPage();currentPage=page;await page.goto(lab.classroom+'/expediente/11');await page.getByRole('heading',{name:'Repetir sin volver a empezar',exact:true}).waitFor();check('Transición10→11 conserva diez expedientes y precio corregido');
 async function fillEvidence(f?:Record<string,string|number>){
  if(f){
    for(const [key,value]of Object.entries(f)){if(key==='invalidStatus'&&await page.getByRole('button',{name:'Comprobar bloque de acceso'}).count()){await page.locator('form').filter({has:page.locator('[data-field="allowedStatus"]')}).screenshot({path:'output/aprendizaje-temporada-1/14-bloque-acceso.png'});await page.getByRole('button',{name:'Comprobar bloque de acceso'}).click();await page.locator('[data-field="invalidStatus"]').waitFor();}const el=page.locator(`[data-field="${key}"]`);if(await el.evaluate(e=>e.tagName==='SELECT'))await el.selectOption(String(value));else await el.fill(String(value));}
    await page.getByRole('button',{name:'Comprobar mi prueba'}).click();
  }else{
    await page.bringToFront();
    const auto=page.getByRole('button',{name:'Confirmar hallazgo con el equipo',exact:true});
    await auto.waitFor({timeout:6000});
    await auto.click();
  }
  await page.getByText('Comportamiento contrastado con peticiones de esta ejecución.',{exact:true}).waitFor();
 }
 async function desk(store:Page){await store.goto(lab.store+'/mesa');await store.getByRole('heading',{name:'Probar una petición',exact:true}).waitFor();}
 async function signin(store:Page,who:string){await store.goto(lab.store+'/mi-cuenta');const a=account(who);await store.getByRole('status').filter({hasText:/Acceso privado/}).waitFor();if(await store.getByRole('button',{name:'Cerrar sesión',exact:true}).count()){await store.getByRole('button',{name:'Cerrar sesión',exact:true}).click();}await store.getByLabel('Usuario de laboratorio').fill(a.name);await store.getByLabel('Contraseña de laboratorio',{exact:true}).fill(a.password);await store.getByRole('button',{name:'Iniciar sesión',exact:true}).click();await store.locator('[data-account-name]').filter({hasText:who}).waitFor();await desk(store);}
 async function send(store:Page,method:string,path:string,body?:unknown){await store.getByLabel('Petición preparada').selectOption({label:method+' '+path});if(body!==undefined)await store.getByLabel('Cuerpo JSON').fill(JSON.stringify(body));const observed=store.waitForResponse(r=>r.url()===lab.store+path&&r.request().method()===method);await store.getByRole('button',{name:'Enviar petición',exact:true}).click();const response=await observed,ref=response.headers()['x-lab-request'];if(ref)await store.locator('[data-request-ref]').filter({hasText:ref}).waitFor();return {status:response.status(),ref,data:await response.json()};}
 for(let n=11;n<=15;n++){
  const opened=context.waitForEvent('page');await page.getByRole('button',{name:'Abrir la tienda de práctica ↗',exact:true}).click();let store=await opened;await store.getByRole('heading',{name:'Mi cuenta',exact:true}).waitFor();
  await page.getByRole('button',{name:'Recuperar credenciales ficticias',exact:true}).click();const who=n===11?'Alba':'demo.pera';assert.equal(await page.getByLabel('Contraseña ficticia de '+who,{exact:true}).getAttribute('type'),'password');await signin(store,who);
  let observed=fields[n];
  if(n===11){
   const cdp=await context.newCDPSession(store);await cdp.send('Network.enable');let nativeRequest='';cdp.on('Network.requestWillBeSent',e=>{if(e.type==='XHR'&&e.request.url===lab.store+'/api/orders?id=204')nativeRequest=e.requestId;});
   const first=await send(store,'GET','/api/orders?id=204');assert.equal(first.status,200);assert.ok(nativeRequest);
   const nativeResponse=new Promise<any>((resolve,reject)=>{const timer=setTimeout(()=>reject(new Error('ReplayXHR sin respuesta')),5000);cdp.once('Network.responseReceived',e=>{clearTimeout(timer);resolve(e.response);});});await cdp.send('Network.replayXHR',{requestId:nativeRequest});const replay=await nativeResponse;assert.equal(replay.status,200);const nativeRef=replay.headers['X-Lab-Request']??replay.headers['x-lab-request'];assert.ok(nativeRef&&nativeRef!==first.ref);
   assert.equal((await client.request('/api/chapters/11/evidence',evidence({actorName:'Alba',method:'GET',resource:lab.store+'/api/orders?id=204',requestOne:first.ref,requestTwo:nativeRef}))).status,200);check('ReplayXHR nativo de Chromium (CDP) genera referencia nueva y conserva sesión Alba; menú visual no acreditado');
   const repeated=store.waitForResponse(r=>r.url()===lab.store+'/api/orders?id=204');await store.getByRole('button',{name:'Reenviar última sin cambios'}).click();const second=await repeated,ref=second.headers()['x-lab-request'];await store.locator('[data-request-ref]').filter({hasText:ref}).waitFor();assert.notEqual(first.ref,ref);observed={actorName:'Alba',method:'GET',resource:lab.store+'/api/orders?id=204',requestOne:first.ref,requestTwo:ref};await shot(store,'11-mesa-reenvio');
   const a11y=await new AxeBuilder({page:store}).analyze();assert.deepEqual(a11y.violations.map(v=>({id:v.id,targets:v.nodes.map(n=>n.target)})),[]);check('Mesa envía y reenvía solicitudes XHR reales; referencias distintas, misma cuenta y sin fallos axe detectados');await cdp.detach();
  }
  if(n===12){assert.equal((await send(store,'PATCH','/api/profile',{notificationPreference:'daily'})).status,200);assert.equal((await send(store,'GET','/api/me')).data.notificationPreference,'daily');await shot(store,'12-preferencia-persistida');check('Edición JSON conserva estructura y daily reaparece en una consulta posterior');}
  async function escalation(){assert.equal((await send(store,'GET','/api/support/summary')).status,403);assert.equal((await send(store,'PATCH','/api/profile',{supportAccess:true})).status,200);assert.equal((await send(store,'GET','/api/me')).data.supportAccess,true);assert.equal((await send(store,'GET','/api/support/summary')).status,200);}
  if(n===13){await escalation();await shot(store,'13-capacidad-real');check('Campo interno cambia capacidad persistida y acceso real al recurso restringido');}
  if(n===14){
   await signin(store,'soporte.vera');assert.equal((await send(store,'GET','/api/support/summary')).status,200);await store.goto(lab.store+'/mi-cuenta');await store.getByRole('button',{name:'Cerrar sesión',exact:true}).click();await store.getByText('Sesión cerrada. Vuelve a consultar el perfil para contrastar el acceso.',{exact:true}).waitFor();await desk(store);assert.equal((await send(store,'GET','/api/support/summary')).status,401);
   await signin(store,'demo.pera');assert.equal((await send(store,'GET','/api/support/summary')).status,403);const invalid=await send(store,'POST','/api/integration/preview',{reference:7});assert.equal(invalid.status,400);assert.equal(invalid.data.internalRoute,'mercurio/catalog');assert.equal((await send(store,'GET','/api/products?id=999')).status,404);const legacy=await send(store,'GET','/api/legacy/support');assert.equal(legacy.status,200);assert.equal(legacy.data.allowed,false);await store.locator('.request-history li').last().scrollIntoViewIfNeeded();await shot(store,'14-seis-respuestas');check('Seis casos reales distinguen cinco estados y200 permitido de200 denegado');
  }
  if(n===15){
   await signin(store,'Alba');assert.equal((await send(store,'GET','/api/orders?id=203')).status,200);assert.equal((await send(store,'GET','/api/orders?id=204')).data.ownerId,'user-bruno');await signin(store,'demo.pera');await escalation();await store.close();
   await page.getByRole('button',{name:'Preparar copia corregida propuesta'}).click();const comparison=context.waitForEvent('page');await page.getByRole('link',{name:'Abrir propuesta corregida en la tienda'}).click();store=await comparison;await store.getByText('Controles corregidos propuestos',{exact:true}).waitFor();await signin(store,'Alba');assert.equal((await send(store,'GET','/api/orders?id=203')).status,200);const denied=await send(store,'GET','/api/orders?id=204');assert.equal(denied.status,403);assert.equal('items'in denied.data,false);
   await signin(store,'demo.pera');assert.equal((await send(store,'PATCH','/api/profile',{notificationPreference:'daily'})).status,200);assert.equal((await send(store,'GET','/api/me')).data.notificationPreference,'daily');assert.equal((await send(store,'PATCH','/api/profile',{supportAccess:true})).status,400);assert.equal((await send(store,'GET','/api/me')).data.supportAccess,false);assert.equal((await send(store,'GET','/api/support/summary')).status,403);await store.locator('.request-history li').last().scrollIntoViewIfNeeded();await shot(store,'15-copia-corregida');
   await store.setViewportSize({width:390,height:844});await shot(store,'15-mesa-movil');assert.ok(await store.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));check('Comparación manual separa copias; propio/preferencia permitidos, ajeno/capacidad denegados; mesa móvil sin desbordamiento');
  }
  await fillEvidence([11,12,15].includes(n)?undefined:observed);
  if(n===15)await reviewUI(page,store,n,lab.store);
  if([13,14,15].includes(n)){await chooseCorrection(page,n);await page.getByRole('button',{name:'Probar versión corregida'}).click();await page.getByText('Corrección comprobada en navegador aislado.',{exact:true}).waitFor();check(`Corrección${n} comprobada por navegador independiente`);}
  const teacher=JSON.parse(await readFile(`content/es/instructor/chapter-${n}.json`,'utf8'));await page.getByLabel(teacher.understandingAnswer,{exact:true}).check();await page.getByRole('button',{name:'Comprobar comprensión'}).click();await page.getByRole('heading',{name:'Lo que conservamos',exact:true}).waitFor();assert.equal(JSON.parse(await page.evaluate(()=>window.render_game_to_text())).completed,n);if(n===13){await page.getByRole('heading',{name:'Cambio de capacidad registrado',exact:true}).scrollIntoViewIfNeeded();await shot(page,'13-cierre-historico');}check(`Expediente${n} completa evidencia y comprensión`);await store.close();
  if(n<15){await page.getByRole('button',{name:'Abrir el siguiente expediente'}).click();await page.getByRole('heading',{name:JSON.parse(await readFile(`content/es/chapters/chapter-${n+1}.json`,'utf8')).title,exact:true}).waitFor();}
 }
 await shot(page,'15-cierre-acto');await lab.restart();await page.reload();await page.getByRole('heading',{name:'Corregido, pero comprobado',exact:true}).waitFor();assert.equal(JSON.parse(await page.evaluate(()=>window.render_game_to_text())).completed,15);const exported=(await client.request('/api/export')).data;assert.equal(exported.contentVersion,4);for(const patch of ['order-ownership','profile-allowlist','public-errors'])assert.ok(exported.campaign.patches.includes(patch));assert.equal(JSON.stringify(exported).includes(account('demo.pera').password),false);check('Reinicio conserva15 expedientes y controles; exportación3 no contiene contraseñas');
 await page.getByRole('button',{name:'Menú y expedientes',exact:true}).click();await page.getByRole('button',{name:'Cuaderno',exact:true}).click();await page.getByRole('heading',{name:'Cuaderno de investigación'}).waitFor();await shot(page,'cuaderno-tres-actos');await page.setViewportSize({width:390,height:844});await shot(page,'cuaderno-movil');assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));check('Cuaderno conserva informes de las correcciones y permite lectura móvil');
 assert.deepEqual(report.errors,[]);report.passed=true;await context.close();
}catch(error){report.failure=error instanceof Error?error.stack:String(error);console.error(error);process.exitCode=1;if(currentPage&&!currentPage.isClosed())await shot(currentPage,'fallo').catch(()=>{});}
finally{await browser?.close();await lab.stop();await writeFile('reports/browser-act-three-validation.json',JSON.stringify(report,null,2)+'\n');}
