import {test} from 'node:test';
import assert from 'node:assert/strict';
import {portalBrowser,solvePortal,order,envPath} from '../support/portal.ts';

test('T3: los 17 arreglos cortan el abuso, conservan el uso normal e invalidan pruebas al cambiar',()=>{
 for(const seed of ['norte','sur','este','oeste']) for(let n=1;n<=17;n++) {
  const b=portalBrowser(n,seed);
  if(n===10){b.burst('/lote/reservar',2);b.get('/lote');}else solvePortal[n](b);
  assert.equal(b.site.status().proof,true,`prueba nivel ${n}`);
  const config=[14,15,17].includes(n)?envPath(b):'';
  const old=n===12?b.get('/correo').body.match(/token=([0-9a-f]+)/)![1]:'';
  b.site.patch('cosmetic');assert.equal(b.site.status().done,false);
  b.site.patch('correct');assert.equal(b.site.status().blocked,false);assert.equal(b.site.status().legitimate,false);
  if([1,2,4,5].includes(n)) {if(n===1)b.search('pera');assert.match(b.search("' OR 2=2 -- ").body,/0 resultados/);assert.match(b.search("d'estiu").body,/Néctar/);}
  if(n===3){b.post('/entrar',{usuario:"mara' -- ",clave:'x'});assert.equal(b.get('/panel').status,401);b.post('/entrar',{usuario:'tere',clave:'rincon-2026'});assert.equal(b.get('/panel').status,200);}
  if(n>=6&&n<=9){
   if(n===7)assert.equal(b.post('/cesta/anadir',{producto:4,cantidad:-2}).status,400);
   b.post('/cesta/anadir',{producto:4,cantidad:12,precio:n===8?1:290});
   if(n===8)assert.match(b.get('/cesta').body,/34,80/);
   if(n===6){b.post('/cesta/cupon',{codigo:'PRIMERBRINDIS'});assert.match(b.post('/cesta/cupon',{codigo:'PRIMERBRINDIS'}).body,/un solo uso/);}
   if(n===9){b.post('/pedido/crear');assert.equal(b.post('/pedido/confirmar').status,409);}
   assert.match(order(b),/Pedido correcto/);
  }
  if(n===10)assert.deepEqual(b.burst('/lote/reservar',2).map(r=>r.status),[303,409]);
  if(n===11||n===12){
   assert.equal(b.get('/recuperar/nueva?token='+(n===12?old:'5001')).status,400);
   b.post('/recuperar',{usuario:'tere'});
   const matches=[...b.get('/correo').body.matchAll(/token=([0-9a-f]+)/g)].map(m=>m[1]);
   const fresh=matches.find(t=>t!==old)!;b.post('/recuperar/nueva',{token:fresh,clave:'nueva-clave'});b.post('/entrar',{usuario:'tere',clave:'nueva-clave'});assert.equal(b.get('/panel').status,200);
  }
  if(n===13){b.cookies.cuenta=Buffer.from('mara').toString('base64');assert.equal(b.get('/panel').status,401);b.post('/entrar',{usuario:'tere',clave:'rincon-2026'});assert.equal(b.get('/panel').status,200);}
  if(n===14||n===15){assert.equal(b.get('/albaran?doc=....//'+config).status,403);assert.match(b.get('/albaran?doc=albaran-0412.txt').body,/ALBARÁN/);}
  if(n===16){assert.equal(b.post('/logo',{nombre:'logo.png.svg',contenido:'<svg/>'}).status,400);assert.equal(b.post('/logo',{nombre:'logo.png',contenido:'muestra PNG de Tere'}).headers['X-Tipo-Entregado'],'image/png');}
  if(n===17){assert.equal(b.get('/albaran?doc=....//'+config).status,403);assert.equal(b.get('/panel/campana').status,403);b.search("d'estiu");b.post('/entrar',{usuario:'tere',clave:'rincon-2026'});b.get('/panel');b.post('/cesta/anadir',{producto:1,cantidad:12});order(b);b.get('/albaran?doc=albaran-0412.txt');}
  assert.equal(b.site.status().done,true,`arreglo ${n}, ${seed}: ${JSON.stringify(b.site.status())}`);
  b.site.patch('cosmetic');assert.equal(b.site.status().done,false,'una medida nueva invalida ambas pruebas');b.site.close();
 }
});
test('T3 rechaza acciones insuficientes: error sin referencia normal, panel ajeno sin cadena y bandera pegada',()=>{
 const a=portalBrowser(1);a.search("'");assert.equal(a.site.status().proof,false);a.site.close();
 const b=portalBrowser(17);b.cookies.cuenta=Buffer.from('mara').toString('base64');b.get('/panel/campana');assert.equal(b.site.status().proof,false);b.site.close();
});
