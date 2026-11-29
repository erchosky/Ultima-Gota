import {completeReview} from "../support/learning.ts";
import {before,after,test} from 'node:test';
import assert from 'node:assert/strict';
import {makeClient,startLab} from '../support/lab.ts';
import {completeActOne,prepare,evidence} from '../support/complete-act-one.ts';
import {completeActTwo,login} from '../support/complete-act-two.ts';
import {proposalFor} from '../support/corrections.ts';
let lab:Awaited<ReturnType<typeof startLab>>;
before(async()=>{lab=await startLab();});after(async()=>{await lab.stop();});
test('La corrección requiere evidencia actual y una propuesta válida antes de aplicar o acreditar cambios',async()=>{
 const c=makeClient(lab.classroom);await c.init();assert.equal((await c.request('/api/chapters/5/corrections')).status,403);await completeActOne(c,lab.store);
 const s=await prepare(c,lab.store,5);assert.equal((await c.request('/api/chapters/5/corrections')).status,409);await s.request('/api/products?id=2');await c.request('/api/chapters/5/evidence',evidence({productId:2,expectedCents:210,priceCents:210,visibleCents:240,steps:'Abrir ficha, leer su respuesta y comparar las tres fuentes.'}));
 await completeReview(c,5);const options=(await c.request('/api/chapters/5/corrections')).data,correct=await proposalFor(c,5),wrong=options.find((option:any)=>option.id!==correct.proposal);assert.equal(options.length,3);assert.ok(options.every((option:any)=>!('correctId' in option)));
 assert.equal((await c.request('/api/chapters/5/correction',{})).status,400);const refusal=await c.request('/api/chapters/5/correction',{proposal:wrong.id});assert.equal(refusal.status,400);assert.match(refusal.data.error,/No se ha aplicado/);assert.equal((await s.request('/api/context')).data.edition,'legacy');
 const applied=await c.request('/api/chapters/5/correction',correct);assert.equal(applied.status,200);assert.equal((await s.request('/api/context')).data.edition,'corrected');assert.ok(applied.data.report.checks.length>=3);
});
test('La ayuda de cuentas usa sesiones reales, respeta capítulos, rechaza orígenes ajenos y revoca la sesión sustituida',async()=>{
 const c=makeClient(lab.classroom);await completeActTwo(c,lab.store);
 const early=await prepare(c,lab.store,8);assert.equal((await early.request('/api/lab/accounts')).status,403);assert.equal((await early.request('/api/lab/access',{name:'demo.pera'})).status,403);assert.equal((await early.request('/api/me')).status,401);
 const s=await prepare(c,lab.store,11);const accounts=(await s.request('/api/lab/accounts')).data.accounts;assert.deepEqual(accounts.map((a:any)=>a.name),['Alba','Bruno']);assert.equal(JSON.stringify(accounts).includes('password'),false);
 assert.equal((await s.request('/api/lab/access',{name:'soporte.vera'})).status,400);assert.equal((await s.request('/api/lab/access',{name:'Alba'},{Origin:'http://example.invalid'})).status,403);
 assert.equal((await s.request('/api/lab/access',{name:'Alba'})).status,200);assert.equal((await s.request('/api/me')).data.name,'Alba');const old=s.cookie;
 assert.equal((await s.request('/api/lab/access',{name:'Bruno'})).status,200);assert.equal((await s.request('/api/me')).data.name,'Bruno');assert.equal((await s.request('/api/me',undefined,{Cookie:old})).status,401);
});
test('La evidencia del pedido distingue dirección de página y API con error en el campo correcto',async()=>{
 const c=makeClient(lab.classroom);await completeActTwo(c,lab.store);const s=await prepare(c,lab.store,10);await login(s,'Alba');await s.request('/api/me');await s.request('/api/orders?id=203');await s.request('/api/orders?id=204');await login(s,'Bruno');await s.request('/api/me');await s.request('/api/orders?id=204');
 const f={actorName:'Alba',ownOrderId:203,foreignOrderId:204,ownerName:'Bruno',controlName:'Bruno',resource:lab.store+'/pedido?id=204'};const rejected=await c.request('/api/chapters/10/evidence',evidence(f));assert.equal(rejected.status,400);assert.deepEqual(Object.keys(rejected.data.fields),['resource']);assert.match(rejected.data.fields.resource,/dirección de la página/);assert.equal((await c.request('/api/chapters/10/evidence',evidence({...f,resource:lab.store+'/api/orders?id=204'}))).status,200);
});
