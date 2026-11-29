import {existsSync,mkdirSync,readFileSync,writeFileSync,chmodSync} from 'node:fs';
import {randomBytes} from 'node:crypto';
import {spawn} from 'node:child_process';
import {createServer} from 'node:net';
import {resolve,join} from 'node:path';
const [major,minor]=process.versions.node.split('.').map(Number);
if(major<24){console.error('Última Gota necesita Node.js 24 LTS o posterior. Versión detectada: '+process.versions.node+'.');process.exit(1);}
for(const file of ['dist/classroom/index.html','dist/storefront/index.html'])if(!existsSync(file)){console.error('Falta compilar '+file+'. Ejecuta npm run build o npm run jugar.');process.exit(1);}
const endpoints=[process.env.UG_CLASSROOM_ORIGIN??'http://localhost:4310',process.env.UG_STORE_ORIGIN??'http://127.0.0.1:4311',process.env.UG_CONTROL_ORIGIN??`http://127.0.0.1:${process.env.UG_CONTROL_PORT??4313}`];
for(const endpoint of endpoints){const port=Number(new URL(endpoint).port);try{await new Promise((resolve,reject)=>{const server=createServer();server.once('error',reject);server.listen(port,process.env.UG_BIND??'127.0.0.1',()=>server.close(resolve));});}catch{console.error('El puerto '+port+' está ocupado. Cierra la otra instancia en su terminal. No se ha sustituido ninguna partida.');process.exit(1);}}
const {prepareData}=await import('./prepare-data.mjs'),data=prepareData();
const professorFile=join(resolve(data.UG_CLASSROOM_DATA,'..'),'professor-code.txt');
if(!process.env.UG_PROFESSOR_CODE&&!existsSync(professorFile))writeFileSync(professorFile,randomBytes(12).toString('hex')+'\n',{mode:0o600,flag:'wx'});
const professor=process.env.UG_PROFESSOR_CODE??readFileSync(professorFile,'utf8').trim();
console.log('Datos de campaña: '+data.UG_CLASSROOM_DATA);console.log('Código de profesor guardado en: '+professorFile);
const env={...process.env,...data,UG_PROFESSOR_CODE:professor},children=['services/store-api/server.ts','services/classroom-api/server.ts'].map(file=>spawn(process.execPath,['--import','tsx',file],{stdio:'inherit',env}));
let stopping=false;function stop(){if(stopping)return;stopping=true;for(const child of children)child.kill('SIGTERM');}
for(const signal of ['SIGINT','SIGTERM'])process.on(signal,stop);
for(const child of children)child.on('exit',code=>{if(!stopping){process.exitCode=code||1;stop();}});
console.log('Última Gota · 6 temporadas · 117 misiones. Abre '+endpoints[0]);
