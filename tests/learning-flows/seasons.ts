/** Recorridos T2/T4: las acciones y las decisiones atraviesan controles visibles. */
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import AxeBuilder from '@axe-core/playwright';
import {mkdir,writeFile} from 'node:fs/promises';
import {startLab} from '../support/lab.ts';
import {closeT2} from '../support/season-two-decision.ts';
import {exerciseFour} from '../support/season-four.ts';
const lab=await startLab(),browser=await chromium.launch(),context=await browser.newContext({viewport:{width:1440,height:1000}}),page=await context.newPage(),dir='output/temporadas-2-3/ui';
const checks:string[]=[],errors:string[]=[];await mkdir(dir,{recursive:true});page.on('pageerror',e=>errors.push(e.message));
const record=(s:string)=>{checks.push(s);console.log('✓ '+s);};
async function note(text:string){const box=page.locator('.common-notes');await box.locator('summary').click();await box.getByLabel('Qué he visto o hecho',{exact:true}).fill(text);await box.getByRole('button',{name:'Guardar notas',exact:true}).click();await box.getByText('Notas guardadas.',{exact:false}).waitFor();}
async function exec(n:number,line:string,season=2){
 const input=page.locator('#terminal-input'),response=page.waitForResponse(r=>r.url().endsWith(`/api/season${season}/levels/${n}/${season===2?'exec':'action'}`)&&r.request().method()==='POST'&&(season===2||r.request().postDataJSON()?.kind==='exec'));await input.fill(line);await input.press('Enter');const r=await response;const data=await r.json();assert.equal(r.status(),200,JSON.stringify(data));await page.waitForTimeout(35);return {status:r.status(),data};
}
try{
 await page.goto(lab.classroom+'/terminal');await page.locator('.season-tool .terminal').waitFor();
 const driver={request:async(path:string,body?:any)=>{
  const n=Number(path.match(/levels\/(\d+)/)?.[1]);
  if(path.endsWith('/exec'))return exec(n,body.line);
  if(path.endsWith('/decision')){for(const [name,value]of Object.entries(body.answer))await page.locator(`.decision-form [name="${name}"]`).fill(String(value));const response=page.waitForResponse(r=>r.url().endsWith(path)&&r.request().method()==='POST');await page.getByRole('button',{name:'Contrastar datos',exact:true}).click();const r=await response;return {status:r.status(),data:await r.json()};}
  if(path.endsWith('/key')){await page.getByLabel('Clave del nivel').fill(body.key);const response=page.waitForResponse(r=>r.url().endsWith(path)&&r.request().method()==='POST');await page.getByRole('button',{name:'Comprobar clave',exact:true}).click();const r=await response;return {status:r.status(),data:await r.json()};}
  throw Error('Acción de prueba no implementada: '+path);
 }};
 for(let n=1;n<=17;n++){
  let key='';
  if(n===1){await page.locator('#terminal-input').fill('cat ');await page.locator('#terminal-input').press('Tab');await page.locator('.terminal-screen').getByText('bienvenida.txt').waitFor();await page.locator('#terminal-input').fill('');await page.locator('.decision-form [name=source]').fill('/home/aprendiz/bienvenida.txt');await page.locator('.decision-form .decision-chip').filter({hasText:'explorar'}).click();assert.equal(await page.locator('.decision-form [name=purpose]').inputValue(),'explorar');await page.getByRole('button',{name:'Contrastar datos',exact:true}).click();await page.getByRole('alert').filter({hasText:'Consulta primero'}).waitFor();}
  if(n===8)key=(await exec(n,'grep token= /srv/tienda/config/mercurio.conf | cut -d = -f 2- | base64 -d')).data.output.match(/UG-[\da-f-]+/)[0];
  if(n===17){const port=(await exec(n,'nmap -sV etiquetas')).data.output.match(/^(\d+)\/tcp\s+open\s+http/m)[1];key=(await exec(n,`curl -I http://etiquetas:${port}/`)).data.output.match(/UG-[\da-f-]+/)[0];}
  const result=await closeT2(driver,n,key);assert.equal(result.status,200,JSON.stringify(result));await page.getByRole('heading',{name:'Nivel resuelto',exact:true}).waitFor();
  if(n===2){await note('Comparé la lista de otoño con la anterior.');await page.reload();await page.getByRole('heading',{name:'Nivel resuelto',exact:true}).waitFor();}
  if(n===8){await page.locator('.act-scene .scene-portrait-wrap img').first().waitFor();await page.screenshot({path:`${dir}/t2-8-cierre.png`});}
  if([1,6,9,16].includes(n)){await page.screenshot({path:`${dir}/t2-${n}.png`});const axe=await new AxeBuilder({page}).analyze();assert.deepEqual(axe.violations.map(v=>v.id),[],`axe T2-${n}`);}
  record(`T2-${n}: fuente y datos contrastados por la interfaz`);
  await page.getByRole('button',{name:/Abrir el siguiente nivel →|Empezar el siguiente acto →/}).click();
 }
 await exec(18,'ftp fotos');await exec(18,'anonymous');await page.reload();await page.getByLabel('Contraseña que pide la terminal').waitFor();await lab.restart();await page.reload();await page.getByLabel('Contraseña que pide la terminal').waitFor();await exec(18,'');
 const listing=(await exec(18,'ls')).data.output,file=listing.match(/(\S+\.csv)/)[1];await exec(18,'get '+file);await page.reload();await exec(18,'bye');await exec(18,'cat '+file);await page.getByRole('heading',{name:'Nivel resuelto',exact:true}).waitFor();record('T2-18: FTP pendiente, descarga y resolución por acceso sobreviven a recarga y reinicio');

 await page.getByRole('button',{name:/Abrir el siguiente nivel →|Empezar el siguiente acto →/}).click();
 const shareListing=(await exec(19,'smbclient -L //almacen -N')).data.output,shares=[...shareListing.matchAll(/^\t(\w+)\s+Disk/gm)].map((m:any)=>m[1]);
 let openShare='';for(const share of shares){const res=await exec(19,`smbclient //almacen/${share} -N`);if(!/DENIED/.test(res.data.output)){openShare=share;break;}}assert.ok(openShare,shareListing);
 await exec(19,'get factura-gestoria-0412.txt');await exec(19,'exit');await exec(19,'cat factura-gestoria-0412.txt');await page.getByRole('heading',{name:'Nivel resuelto',exact:true}).waitFor();record('T2-19: lectura anónima de factura por SMB');
 await page.getByRole('button',{name:/Abrir el siguiente nivel →|Empezar el siguiente acto →/}).click();
 await exec(20,'cat manuales/etiquetajet-guia-rapida.txt');const model=(await exec(20,'curl -I http://etiquetas/')).data.output.match(/modelo (EJ-\d+)/)[1];await exec(20,`curl -u admin:${model.toLowerCase()} http://etiquetas/admin`);await page.getByRole('heading',{name:'Nivel resuelto',exact:true}).waitFor();record('T2-20: acceso al servicio con credenciales deducidas del modelo y el manual');
 await page.getByRole('button',{name:/Abrir el siguiente nivel →|Empezar el siguiente acto →/}).click();
 await exec(21,'smbclient //almacen/escaner -N');await exec(21,'get subir-fotos.conf');await exec(21,'exit');const samPassword=(await exec(21,'cat subir-fotos.conf')).data.output.match(/clave=(\S+)/)[1];await exec(21,'ssh sam@almacen');await page.reload();await exec(21,samPassword);await exec(21,'cat avisos/para-mara.txt');await page.getByRole('heading',{name:'Nivel resuelto',exact:true}).waitFor();await exec(21,'exit');record('T2-21: contraseña reutilizada, SSH con recarga y lectura bajo la cuenta autorizada');
 await page.getByRole('button',{name:/Abrir el siguiente nivel →|Empezar el siguiente acto →/}).click();
 const known=(await exec(22,'cat /etc/hosts')).data.output,hosts=[...(await exec(22,'nmap -sn 10.10.1.0/24')).data.output.matchAll(/report for (?:\S+ \()?(10\.10\.1\.\d+)/g)].map((m:any)=>m[1]),device=hosts.find((ip:string)=>!known.includes(ip+' '));assert.ok(device);
 const scan=(await exec(22,`nmap -p- -sV ${device}`)).data.output,port=scan.match(/^(\d+)\/tcp\s+open\s+http/m)[1],deviceModel=scan.match(/modelo (CP-\d+)/)[1];await exec(22,'ftp fotos');await exec(22,'anonymous');await exec(22,'');await exec(22,'get contapasos-manual-instalador.txt');await exec(22,'bye');await exec(22,'cat contapasos-manual-instalador.txt');const credentials=(await exec(22,`curl -u tecnico:${deviceModel.toLowerCase()} http://${device}:${port}/tecnico`)).data.output.match(/Usuario: (\w+) · Contraseña: ([\w-]+)/);await exec(22,`ssh ${credentials[1]}@${device}`);await exec(22,credentials[2]);await exec(22,'cat .envios/ultimo-envio.log');await page.getByRole('heading',{name:'Nivel resuelto',exact:true}).waitFor();record('T2-22: investigación completa sin código de entrega, enlazando escaneo, manual, panel y SSH');
 await page.setViewportSize({width:375,height:812});assert.ok(await page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'));await page.screenshot({path:dir+'/t2-movil.png'});await page.setViewportSize({width:1440,height:1000});
 await page.goto(lab.classroom+'/obrador');await page.locator('.season-tool .terminal').waitFor();
 for(let n=1;n<=20;n++){
  const act=[4,8,12,17,20].findIndex(last=>n<=last)+1,title=JSON.parse((await import('node:fs')).readFileSync(`content/es/season-4/act-${act}.json`,'utf8')).levels.find((l:any)=>l.id===n).title;
  await page.getByRole('heading',{level:1,name:title,exact:true}).waitFor();
  await page.locator('.season-tool .terminal').waitFor();
  await page.waitForFunction(n=>location.pathname.endsWith('/'+n),n);
  await exerciseFour(n,{send:async action=>{
   if(action.kind==='exec')return (await exec(n,action.line,4)).data;
   await page.getByLabel('Método',{exact:true}).selectOption(action.method);await page.getByLabel('Ruta del portal',{exact:true}).fill(action.url);await page.getByLabel('Campos enviados (nombre=valor)',{exact:true}).fill(action.body??'');await page.getByLabel('Página desde la que sale la petición').selectOption(action.origin??'https://portal.ultimagota.test');await page.getByLabel('Enviar la sesión de Tere').setChecked(action.credentials??false);
   const response=page.waitForResponse(r=>r.url().endsWith(`/api/season4/levels/${n}/action`)&&r.request().method()==='POST');await page.getByRole('button',{name:'Enviar petición',exact:true}).click();const r=await response;assert.equal(r.status(),200);return r.json();
  },fix:async choice=>{const quiz=page.locator('.fix-quiz');await quiz.getByRole('radio').nth(choice).check();const response=page.waitForResponse(r=>r.url().endsWith('/fix'));await quiz.getByRole('button',{name:/Proponer este arreglo|Cambiar mi propuesta/}).click();await response;}});
  await page.getByRole('heading',{name:'Nivel resuelto',exact:true}).waitFor();record(`T4-${n}: portal, terminal y arreglo completo por controles visibles`);
  if([1,2,13,15,20].includes(n)){await page.screenshot({path:`${dir}/t4-${n}.png`});const axe=await new AxeBuilder({page}).analyze();assert.deepEqual(axe.violations.map(v=>({id:v.id,targets:v.nodes.map(n=>n.target)})),[],`axe T4-${n}`);}
  if(n<20)await page.getByRole('button',{name:/Abrir el siguiente nivel →|Empezar el siguiente acto →/}).click();
 }
 await page.setViewportSize({width:375,height:812});assert.ok(await page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'));await page.screenshot({path:dir+'/t4-movil.png'});
 assert.deepEqual(errors,[]);await writeFile(dir+'/report.json',JSON.stringify({passed:true,checks,errors},null,2));
}catch(e){console.log('Falló en',page.url(),'Errores de página:',errors);console.log((await page.locator('.terminal').innerText()).slice(-2000));await page.screenshot({path:dir+'/fallo.png'});throw e;}finally{await browser.close();await lab.stop();}
