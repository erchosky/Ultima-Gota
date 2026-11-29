import {before,after,test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {resolve} from 'node:path';
import {startLab,makeClient} from '../support/lab.ts';
import {completeActOne} from '../support/complete-act-one.ts';
let lab:Awaited<ReturnType<typeof startLab>>;
before(async()=>{lab=await startLab();});after(async()=>{await lab.stop();});
const tables=['season_two','season_three','season_four','season_five','season_six'];
test('Copia de acto captura seis temporadas, no toma logros posteriores y separa runtime',async()=>{
 const c=makeClient(lab.classroom);const initial=(await c.init()).data;
 const db=new DatabaseSync(resolve(lab.directory,'classroom/progress.sqlite'));
 for(const table of tables) db.prepare(`INSERT INTO ${table} VALUES(?,?,?,?)`).run(initial.campaign.id,1,1,JSON.stringify({hints:1,commands:4,completedAt:'2026-11-15T10:00:00Z',takeaway:'Nota conservada',checks:['abuso.1','fuente-18.2']}));
 await completeActOne(c,lab.store);
 const snapshot=(await c.request('/api/state')).data.snapshots[0];
 db.prepare('INSERT INTO season_two VALUES(?,?,?,?)').run(initial.campaign.id,1,2,JSON.stringify({hints:0,commands:1,completedAt:'2026-11-15T11:00:00Z'}));
 assert.equal((await c.request('/api/campaigns/snapshot/restore',{id:snapshot.id})).status,200);
 const recovered=(await c.request('/api/export')).data;
 for(const name of ['two','three','four','five','six']) {
  assert.equal(recovered.seasons[name].length,1);assert.equal(recovered.seasons[name][0].data.takeaway,'Nota conservada');
  assert.deepEqual(recovered.seasons[name][0].data.checks,['abuso.1','fuente-18.2']);
 }
 assert.equal((await c.request('/api/season2')).data.active,2);
 assert.equal((await c.request('/api/season4/levels/1')).data.lab.proof,false,'el historial no es una prueba en el escenario nuevo');
 const other=makeClient(lab.classroom);await other.init();assert.equal((await other.request('/api/campaigns/snapshot/restore',{id:snapshot.id})).status,404);
 db.close();
});
test('Copia antigua conserva solo historial disponible de su origen y avisa del límite temporal',async()=>{
 const c=makeClient(lab.classroom);const source=(await c.init()).data.campaign;
 const db=new DatabaseSync(resolve(lab.directory,'classroom/progress.sqlite'));
 const owner=(db.prepare('SELECT owner FROM campaigns WHERE id=?').get(source.id) as any).owner;
 db.prepare('INSERT INTO snapshots(id,owner,campaign,generation,data,reason) VALUES(?,?,?,?,?,?)').run('legacy',owner,source.id,1,JSON.stringify(source),'act-1');
 db.prepare('INSERT INTO season_two VALUES(?,?,?,?)').run(source.id,1,1,JSON.stringify({hints:0,commands:1,completedAt:'2026-11-15',takeaway:'Origen correcto'}));
 await c.request('/api/campaigns/new',{alias:'Otra partida'});
 const result=await c.request('/api/campaigns/snapshot/restore',{id:'legacy'});assert.match(result.data.message,/puede ser posterior/);
 assert.equal((await c.request('/api/season2')).data.active,2);
 assert.equal((await c.request('/api/season2/levels/1')).data.takeaway,'Origen correcto');db.close();
});
test('T2 conserva carpeta, FTP pendiente, descarga y SSH tras GET y reinicio',async()=>{
 const c=makeClient(lab.classroom);const scope=(await c.init()).data.campaign;
 const db=new DatabaseSync(resolve(lab.directory,'classroom/progress.sqlite'));
 for(let n=1;n<=22;n++)db.prepare('INSERT INTO season_two VALUES(?,?,?,?)').run(scope.id,1,n,JSON.stringify({hints:0,commands:0,completedAt:'2026-11-15'}));db.close();
 const exec=async(n:number,line:string)=>(await c.request(`/api/season2/levels/${n}/exec`,{line})).data;
 await exec(18,'cd /home/aprendiz');await exec(18,'ftp fotos');await exec(18,'anonymous');
 assert.equal((await c.request('/api/season2/levels/18')).data.secret,true);
 await lab.restart();assert.equal((await c.request('/api/season2/levels/18')).data.secret,true);
 assert.match((await exec(18,'')).output,/230/);assert.equal((await c.request('/api/season2/levels/18')).data.prompt,'ftp>');
 const listing=(await exec(18,'ls')).output;const file=listing.match(/\s([^\s]+\.csv)/)?.[1];assert.ok(file,listing);
 await exec(18,'get '+file);await lab.restart();await exec(18,'bye');assert.match((await exec(18,'cat '+file)).output,/cliente;calle;telefono;nota[\s\S]*Marta \(ficticia\)/);
 await exec(21,'smbclient //almacen/escaner -N');await exec(21,'get subir-fotos.conf');await exec(21,'exit');
 const password=(await exec(21,'cat subir-fotos.conf')).output.match(/clave=(\S+)/)![1];
 await exec(21,'ssh sam@almacen');await lab.restart();
 assert.equal((await c.request('/api/season2/levels/21')).data.secret,true);
 assert.match((await exec(21,password)).output,/Has entrado en almacen como sam/);
 await exec(21,'cd avisos');await lab.restart();
 assert.match((await c.request('/api/season2/levels/21')).data.prompt,/sam@almacen:~\/avisos/);
 assert.match((await exec(21,'cat para-mara.txt')).output,/mi contraseña/);
 assert.match((await exec(21,'exit')).output,/closed/);
 assert.equal((await exec(21,'whoami')).output,'aprendiz\n');
});
test('T3 conserva cookie, sesión, contraseña y cesta tras reiniciar, y reset conserva logros/notas',async()=>{
 const c=makeClient(lab.classroom);const scope=(await c.init()).data.campaign;
 const db=new DatabaseSync(resolve(lab.directory,'classroom/progress.sqlite'));
 for(let n=1;n<=17;n++)db.prepare('INSERT INTO season_three VALUES(?,?,?,?)').run(scope.id,1,n,JSON.stringify({hints:0,commands:0,completedAt:'2026-11-15',takeaway:'No borrar'}));db.close();
 const req=async(n:number,method:string,url:string,body='',cookies={})=>(await c.request(`/api/season3/levels/${n}/request`,{method,url,body,cookies})).data.responses[0];
 const login=await req(3,'POST','/entrar',"usuario=mara'%20--%20&clave=x");assert.equal(login.status,303);
 const jar=login.setCookies;await lab.restart();assert.match((await req(3,'GET','/panel','',jar)).body,/gerencia/);
 const cart=await req(6,'POST','/cesta/anadir','producto=2&cantidad=12');await lab.restart();
 assert.match((await req(6,'GET','/cesta','',cart.setCookies)).body,/Pera del huerto/);
 await c.request('/api/season3/levels/6/reset',{});
 assert.equal((await c.request('/api/season3/levels/6')).data.takeaway,'No borrar');
 assert.equal((await c.request('/api/season3')).data.active,18);
 const other=makeClient(lab.classroom);await other.init();assert.equal((await other.request('/api/season3/levels/1')).data.webState,undefined);
});
test('Registro de T2–T6 exige consentimiento y guarda solo metadatos, nunca cuerpos ni claves',async()=>{
 const c=makeClient(lab.classroom);await c.init();
 await c.request('/api/season2/levels/1/exec',{line:'echo DEMO-no-registrar-esta-clave'});
 assert.equal((await c.request('/api/study/export')).data.events.length,0);
 await c.request('/api/study/settings',{enabled:true});
 for(const n of [2,3,4,5,6]){
  await c.request(`/api/season${n}/levels/1/hint`,{});
  await c.request('/api/study/event',{season:n,chapter:1,kind:'stuck'});
 }
 await c.request('/api/season3/levels/1/request',{method:'POST',url:'/entrar',body:'clave=DEMO-no-registrar-esta-clave'});
 const exported=(await c.request('/api/study/export')).data;
 assert.doesNotMatch(JSON.stringify(exported),/DEMO-no-registrar-esta-clave|clave=/);
 for(const n of [2,3,4,5,6])assert.ok(exported.events.some((e:any)=>e.season===n && e.kind==='stuck'));
 await c.request('/api/study/settings',{enabled:false});const length=exported.events.length;
 await c.request('/api/season2/levels/1/exec',{line:'pwd'});assert.equal((await c.request('/api/study/export')).data.events.length,length);
});
test('Las cachés expulsan una entrada y el escenario original se recupera del modelo persistido',async()=>{
 const c=makeClient(lab.classroom);await c.init();await c.request('/api/season2/levels/1/exec',{line:'cd /home/aprendiz/documentos'});
 // T2-1 no tiene esa carpeta; T2-2 sí. El caso de reanudación de FTP ya prueba el estado interactivo.
 await c.request('/api/season2/levels/1/exec',{line:'cat bienvenida.txt'});
 const before=(await c.request('/api/season2/levels/1')).data.prompt;
 const clients=[];
 for(let i=0;i<202;i++){const other=makeClient(lab.classroom);await other.init();await other.request('/api/season2/levels/1/exec',{line:'pwd'});if(i<122)await other.request('/api/season3/levels/1/request',{method:'GET',url:'/buscar?q=pera'});clients.push(other);}
 assert.equal((await c.request('/api/season2/levels/1')).data.prompt,before);
 assert.equal((await c.request('/api/season2/levels/1/decision',{answer:{source:'/home/aprendiz/bienvenida.txt',purpose:'explorar'}})).status,200,'la observación persiste después de la expulsión');
 assert.equal((await clients[0].request('/api/season3/levels/1')).data.webState.response.status,200);
});
