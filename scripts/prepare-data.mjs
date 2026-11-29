import {existsSync,mkdirSync,copyFileSync,writeFileSync,chmodSync} from 'node:fs';
import {resolve,dirname,join} from 'node:path';
import {randomBytes} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {dataDirectory} from '../shared/data-location.mjs';
/** SQLite backup includes WAL; the original installation is retained. */
export function prepareData(directory=dataDirectory,legacyRoot=process.cwd()){
 const classroom=process.env.UG_CLASSROOM_DATA??join(directory,'classroom','progress.sqlite');
 const store=process.env.UG_STORE_DATA??join(directory,'store','store.sqlite');
 for(const [target,oldPath]of [[classroom,resolve(legacyRoot,'.runtime/classroom/progress.sqlite')],[store,resolve(legacyRoot,'.runtime/store/store.sqlite')]]){
  mkdirSync(dirname(target),{recursive:true,mode:0o700});
  if(!existsSync(target)&&existsSync(oldPath)&&!process.env.UG_DATA_HOME&&!process.env.UG_CLASSROOM_DATA&&!process.env.UG_STORE_DATA){
   const db=new DatabaseSync(oldPath);try{db.exec("VACUUM INTO '"+target.replaceAll("'","''")+"'");}finally{db.close();}
   console.log('Datos anteriores copiados a '+target+'. La carpeta .runtime original se conserva.');
  }
 }
 const keyPath=process.env.UG_SERVICE_KEY_FILE??join(directory,'service.key');mkdirSync(dirname(keyPath),{recursive:true,mode:0o700});
 if(!existsSync(keyPath)){const old=resolve(legacyRoot,'.runtime/service.key');if(existsSync(old))copyFileSync(old,keyPath);else writeFileSync(keyPath,randomBytes(32).toString('hex'),{mode:0o600,flag:'wx'});chmodSync(keyPath,0o600);}
 return {UG_CLASSROOM_DATA:classroom,UG_STORE_DATA:store,UG_SERVICE_KEY_FILE:keyPath};
}
