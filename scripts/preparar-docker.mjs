import {existsSync,mkdirSync,readFileSync,writeFileSync,chmodSync} from 'node:fs';
import {randomBytes} from 'node:crypto';
mkdirSync('.runtime',{recursive:true,mode:0o700});
const destination='.runtime/compose.env';
if(existsSync(destination)){console.log('La configuración Docker ya existe; se conserva sin sobrescribir claves.');process.exit(0);}
const keyFile='.runtime/service.key';
if(!existsSync(keyFile))writeFileSync(keyFile,randomBytes(32).toString('hex'),{flag:'wx',mode:0o600});
const key=readFileSync(keyFile,'utf8').trim();if(!/^[a-f0-9]{64}$/.test(key))throw new Error('La clave interna existente no tiene el formato previsto. Se ha conservado sin modificar.');
writeFileSync(destination,`UG_SERVICE_KEY=${key}\nUG_PROFESSOR_CODE=${randomBytes(12).toString('hex')}\n`,{flag:'wx',mode:0o600});chmodSync(destination,0o600);
console.log('Configuración preparada en .runtime/compose.env. Contiene claves privadas del laboratorio. No se ha arrancado ningún contenedor.');
