import {before,after,test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {resolve} from 'node:path';
import {request as httpRequest} from 'node:http';
import {startLab,makeClient} from '../support/lab.ts';
import {safeEvidenceFields} from '../../services/classroom-api/evidence-fields.ts';
import {completeActOne,prepare,finish} from '../support/complete-act-one.ts';
let lab:Awaited<ReturnType<typeof startLab>>;
before(async()=>{lab=await startLab();});after(async()=>{await lab.stop();});
async function raw(origin:string,path:string,host:string,extra:Record<string,string>={}){return new Promise<{status:number,location?:string}>((resolve,reject)=>{const r=httpRequest(origin+path,{headers:{Host:host,...extra}},res=>{res.resume();resolve({status:res.statusCode!,location:res.headers.location});});r.on('error',reject);r.end();});}
test('Privilegios de profesor caducan sin borrar el progreso ni renovarse al leer',async()=>{
 const c=makeClient(lab.classroom);const initial=(await c.init()).data;
 assert.equal((await c.request('/api/professor/chapters/20')).status,403);
 assert.equal((await c.request('/api/professor',{code:lab.professorCode})).status,200);
 const granted=(await c.request('/api/state')).data;
 assert.ok(granted.professorUntil>Date.now());
 assert.equal((await c.request('/api/professor/chapters/20')).status,200);
 assert.equal((await c.request('/api/state')).data.professorUntil,granted.professorUntil);
 const db=new DatabaseSync(resolve(lab.directory,'classroom/progress.sqlite'));
 db.prepare('UPDATE sessions SET professor_until=0 WHERE csrf=?').run(c.csrf);db.close();
 for(const path of ['/api/professor/chapters/1','/api/professor/chapters/20','/api/professor/groups'])assert.equal((await c.request(path)).status,403,path);
 const expired=(await c.request('/api/state')).data;assert.equal(expired.professor,false);assert.equal(expired.campaign.id,initial.campaign.id);
 assert.equal((await c.request('/api/professor',{code:lab.professorCode})).status,200);
 const db2=new DatabaseSync(resolve(lab.directory,'classroom/progress.sqlite'));db2.prepare("UPDATE sessions SET professor_epoch='old-code' WHERE csrf=?").run(c.csrf);db2.close();
 assert.equal((await c.request('/api/professor/chapters/1')).status,403);
});
test('Reiniciar con el mismo código no resucita privilegios anteriores',async()=>{
 const c=makeClient(lab.classroom);const original=(await c.init()).data;await c.request('/api/professor',{code:lab.professorCode});assert.equal((await c.request('/api/professor/chapters/20')).status,200);await lab.restart();assert.equal((await c.request('/api/professor/chapters/20')).status,403);assert.equal((await c.request('/api/state')).data.campaign.id,original.campaign.id);assert.equal((await c.request('/api/professor',{code:lab.professorCode})).status,200);
});
test('Recuperar conserva propietario y notas, consume y rota código, revoca cookies antiguas y no hereda profesor',async()=>{
 const c=makeClient(lab.classroom);const initial=(await c.init()).data;
 await c.request('/api/notes',{chapter:1,kind:'hypothesis',expected:'Espero conservar mi cuaderno.',observed:'Esta es una nota del propietario original.'});
 await c.request('/api/professor',{code:lab.professorCode});
 const old=(await c.request('/api/account/recovery-code',{})).data.code;
 const code=(await c.request('/api/account/recovery-code',{})).data.code;
 const cookie=c.cookie,csrf=c.csrf;
 const other=makeClient(lab.classroom);await other.init();
 assert.equal((await other.request('/api/account/recover',{code:old})).status,403);
 assert.equal((await other.request('/api/account/recover',{code:'invalid'})).status,403);
 assert.equal((await other.request('/api/account/recover',{code})).status,200);
 const restored=(await other.request('/api/state')).data;
 assert.equal(restored.campaign.id,initial.campaign.id);assert.equal(restored.campaign.notes.length,1);assert.equal(restored.professor,false);assert.equal(restored.recoveryAvailable,false);assert.notEqual(restored.csrf,csrf);
 assert.equal((await other.request('/api/account/recover',{code})).status,403);
 const replay=await fetch(lab.classroom+'/api/notes',{method:'POST',headers:{Cookie:cookie,Origin:lab.classroom,'Content-Type':'application/json','X-UG-CSRF':csrf},body:JSON.stringify({chapter:1,kind:'observed',expected:'Replay request',observed:'This must be refused'})});assert.ok([401,403].includes(replay.status));
 const db=new DatabaseSync(resolve(lab.directory,'classroom/progress.sqlite'));const rows=db.prepare('SELECT * FROM recovery_codes').all();assert.equal(JSON.stringify(rows).includes(code),false);db.close();
 assert.equal(JSON.stringify(restored).includes(code),false);assert.equal(JSON.stringify((await other.request('/api/export')).data).includes(code),false);assert.equal(lab.logs().includes(code),false);
 await other.request('/api/account/recovery-code',{});
 assert.equal((await other.request('/api/account/logout',{confirm:true})).status,200);
 assert.notEqual((await other.request('/api/state')).data.campaign.id,initial.campaign.id);
});
test('Host exacto antes de consumir enlaces; alias HTML seguro y APIs hostiles rechazadas',async()=>{
 for(const origin of [lab.classroom,lab.store]){
  const u=new URL(origin),alias=new URL(origin);alias.hostname=u.hostname==='localhost'?'127.0.0.1':'localhost';
  for(const host of ['evil.invalid',u.host+'.evil',u.hostname+':1'])assert.equal((await raw(origin,'/api/context',host,{'X-Forwarded-Host':u.host})).status,403);
  const redirected=await raw(origin,'/cuaderno?x=1',alias.host,{Accept:'text/html'});assert.equal(redirected.status,302);assert.equal(redirected.location,origin+'/cuaderno?x=1');
  assert.equal((await raw(origin,'/api/state',alias.host,{Accept:'text/html'})).status,403);
 }
 const c=makeClient(lab.classroom);await c.init();const start=await c.request('/api/chapters/1/start',{prediction:'Espero consultar una ficha con datos reales.'});const url=new URL(start.data.launchUrl);
 assert.equal((await raw(lab.store,url.pathname+url.search,'evil.invalid')).status,403);
 const s=makeClient(lab.store);assert.equal((await s.request(url.pathname+url.search)).status,302);
});
test('Solo campos declarados se guardan y un backup real acepta extras antiguos sin conceder logros',async()=>{
 assert.deepEqual(safeEvidenceFields(1,{productId:2,name:'Pera del huerto',untrusted:{secret:'discard'}}),{productId:2,name:'Pera del huerto'});
 assert.throws(()=>safeEvidenceFields(1,{productId:{nested:true}}));
 const c=makeClient(lab.classroom);await c.init();const s=await prepare(c,lab.store,1);await s.request('/api/products?id=1');await s.request('/api/products?id=2');
 await finish(c,1,{productId:2,name:'Pera del huerto',extra:'DEMO-secret!'});
 const backup=(await c.request('/api/export')).data;assert.equal(backup.campaign.entries[1].evidence.fields.extra,undefined);
 backup.campaign.entries[1].evidence.fields.oldAuthorExtra={untrusted:true};
 const restored=await c.request('/api/campaigns/import',backup);assert.equal(restored.status,200,JSON.stringify(restored.data));
 const state=(await c.request('/api/state')).data;assert.equal(state.campaign.entries[1].completed,true);
 assert.equal((await c.request('/api/campaigns/restore',{id:restored.data.archiveId})).status,200);
 const recovered=(await c.request('/api/state')).data;assert.equal(recovered.campaign.entries[1].evidence.historical,true);assert.equal(recovered.campaign.entries[1].runId,undefined);assert.equal(recovered.campaign.entries[1].evidence.runId,"historical-import");
});
test('La pista explícita requiere primero la pista 3 y una decisión consciente',async()=>{
 const c=makeClient(lab.classroom);await c.init();assert.equal((await c.request('/api/chapters/1/hints',{level:4,confirm:true})).status,400);assert.equal((await c.request('/api/chapters/1/hints',{level:3})).status,200);assert.equal((await c.request('/api/chapters/1/hints',{level:4})).status,200);assert.equal((await c.request('/api/chapters/1/hints',{level:4,confirm:true})).status,200);
});

test('Copia de acto recuperable y aislada por propietario; historial sin pruebas nuevas',async()=>{
 const c=makeClient(lab.classroom);await completeActOne(c,lab.store);const state=(await c.request('/api/state')).data;assert.equal(state.snapshots.length,1);assert.equal(state.snapshots[0].completed,5);assert.equal(state.snapshots[0].reason,'act-1');
 const other=makeClient(lab.classroom);await other.init();assert.equal((await other.request('/api/campaigns/snapshot/restore',{id:state.snapshots[0].id})).status,404);
 assert.equal((await c.request('/api/campaigns/snapshot/restore',{id:state.snapshots[0].id})).status,200);const restored=(await c.request('/api/state')).data;assert.equal(restored.active,6);assert.equal(restored.campaign.entries[5].runId,undefined);assert.equal(restored.campaign.entries[5].evidence.historical,true);
});
test('Diagnóstico detecta catálogo alterado y repara sin borrar notas ni pruebas',async()=>{
 const c=makeClient(lab.classroom);await c.init();await c.request('/api/notes',{chapter:1,kind:'hypothesis',expected:'Conservar mi nota al reparar.',observed:'Se conserva el perfil.'});
 const initial=(await c.request('/api/state')).data;
 const db=new DatabaseSync(resolve(lab.directory,'store/store.sqlite'));db.prepare("UPDATE products SET data=json_set(data,'$.priceCents',9999) WHERE id=2").run();db.close();
 const bad=(await c.request('/api/diagnostics')).data;assert.equal(bad.ok,false);assert.equal(bad.checks[0].ok,false);assert.equal(bad.versions.node,process.versions.node);assert.equal(bad.versions.content,4);
 assert.equal((await fetch(lab.control+'/repair-products',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'})).status,403);
 assert.equal((await c.request('/api/diagnostics/repair-store',{})).status,200);
 const good=(await c.request('/api/diagnostics')).data;assert.equal(good.ok,true);assert.ok(good.checks.every((check:any)=>check.ok));const after=(await c.request('/api/state')).data;assert.equal(after.campaign.id,initial.campaign.id);assert.deepEqual(after.campaign.notes,initial.campaign.notes);
});
test('Una exportación válida mayor de 2 MB vuelve a importarse y conserva alias largo',async()=>{
 const c=makeClient(lab.classroom);await c.init();const alias='A'.repeat(40);await c.request('/api/profile',{alias});const backup=(await c.request('/api/export')).data;
 backup.campaign.notes=Array.from({length:500},()=>({chapter:1,kind:'observed',expected:'Texto de prueba '.repeat(200),observed:'Otra observación '.repeat(200)}));assert.ok(JSON.stringify(backup).length>2_000_000);
 const imported=await c.request('/api/campaigns/import',backup);assert.equal(imported.status,200,JSON.stringify(imported.data));await c.request('/api/campaigns/restore',{id:imported.data.archiveId});const result=(await c.request('/api/state')).data;assert.equal(result.campaign.alias,alias);assert.equal(result.campaign.notes.length,500);
});
