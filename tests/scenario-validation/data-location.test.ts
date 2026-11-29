import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,readFileSync,existsSync,rmSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {spawnSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
import {DatabaseSync} from 'node:sqlite';
import {createServer} from 'node:net';
import {userDataDirectory} from '../../shared/data-location.mjs';
import {freePort} from '../support/lab.ts';
const root=process.cwd();
test('Migración local usa una copia SQLite consistente con WAL y conserva la carpeta anterior',()=>{
 const dir=mkdtempSync(join(tmpdir(),'ug-migration-')),home=join(dir,'home');mkdirSync(home);for(const name of ['classroom','store'])mkdirSync(join(dir,'.runtime',name),{recursive:true});
 const old=join(dir,'.runtime/classroom/progress.sqlite'),db=new DatabaseSync(old);db.exec('PRAGMA journal_mode=WAL; CREATE TABLE sample(value TEXT); INSERT INTO sample VALUES(\'progreso conservado\')');
 try{
  const env={...process.env};for(const key of ['UG_DATA_HOME','UG_CLASSROOM_DATA','UG_STORE_DATA','UG_SERVICE_KEY_FILE','UG_SERVICE_KEY'])delete (env as any)[key];
  const script=`import {prepareData} from ${JSON.stringify(pathToFileURL(resolve('scripts/prepare-data.mjs')).href)}; console.log(JSON.stringify(prepareData(${JSON.stringify(join(home,'data'))},${JSON.stringify(dir)})));`;
  const child=spawnSync(process.execPath,['--input-type=module','-e',script],{cwd:dir,env,encoding:'utf8'});assert.equal(child.status,0,child.stderr);const result=JSON.parse(child.stdout.trim().split('\n').at(-1)!);assert.notEqual(result.UG_CLASSROOM_DATA,old);assert.ok(result.UG_CLASSROOM_DATA.startsWith(home));assert.equal(userDataDirectory('darwin',home,{}),join(home,'Library','Application Support','Ultima Gota'));assert.equal(userDataDirectory('linux',home,{}),join(home,'.local','share','ultima-gota'));assert.ok(existsSync(old));const copy=new DatabaseSync(result.UG_CLASSROOM_DATA);assert.equal((copy.prepare('SELECT value FROM sample').get() as any).value,'progreso conservado');copy.close();assert.equal(readFileSync(result.UG_SERVICE_KEY_FILE,'utf8').length,64);
 }finally{db.close();rmSync(dir,{recursive:true,force:true});}
});
test('Arranque rechaza un puerto ocupado antes de crear o migrar datos',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'ug-start-')),server=createServer();await new Promise<void>(r=>server.listen(0,'127.0.0.1',r));const port=(server.address() as {port:number}).port,b=await freePort(),c=await freePort();
 try{const child=spawnSync(process.execPath,['scripts/start-local.mjs'],{cwd:root,env:{...process.env,UG_DATA_HOME:join(dir,'data'),UG_CLASSROOM_ORIGIN:`http://localhost:${port}`,UG_STORE_ORIGIN:`http://127.0.0.1:${b}`,UG_CONTROL_ORIGIN:`http://127.0.0.1:${c}`},encoding:'utf8',timeout:10000});assert.equal(child.status,1);assert.match(child.stderr,/ocupado/);assert.equal(existsSync(join(dir,'data')),false);}finally{await new Promise<void>(r=>server.close(()=>r()));rmSync(dir,{recursive:true,force:true});}
});
test('Preparación Docker portable conserva su configuración y crea claves privadas sin imprimirlas',()=>{
 const dir=mkdtempSync(join(tmpdir(),'ug-docker-env-'));try{const launch=()=>spawnSync(process.execPath,[resolve('scripts/preparar-docker.mjs')],{cwd:dir,encoding:'utf8'});const first=launch();assert.equal(first.status,0,first.stderr);const contents=readFileSync(join(dir,'.runtime/compose.env'),'utf8');assert.match(contents,/UG_SERVICE_KEY=[a-f0-9]{64}/);assert.match(contents,/UG_PROFESSOR_CODE=[a-f0-9]{24}/);assert.equal(first.stdout.includes(contents.split('\n')[0]),false);assert.equal(launch().status,0);assert.equal(readFileSync(join(dir,'.runtime/compose.env'),'utf8'),contents);}finally{rmSync(dir,{recursive:true,force:true});}
});
