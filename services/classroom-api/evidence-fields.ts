import {jsonFile} from '../../shared/runtime.ts';
import {redactLabText} from '../../shared/lab-secrets.ts';
import {HttpError} from '../../shared/http.ts';
const schemas=jsonFile<Record<string,[string,...unknown[]][]>>('content/es/classroom/evidence-fields.json');
export function safeEvidenceFields(n:number,fields:unknown):Record<string,string|number>{
 if(!fields||typeof fields!=='object'||Array.isArray(fields))throw new HttpError(400,'La prueba no contiene campos válidos.');
 const allowed=new Set((schemas[n]??[]).map(field=>field[0]));if(n===19)allowed.add('input');
 const result:Record<string,string|number>={};
 for(const [key,value]of Object.entries(fields)){
  if(!allowed.has(key))continue;
  if(!((typeof value==='string'&&value.length<=4000)||(typeof value==='number'&&Number.isFinite(value))))throw new HttpError(400,'La prueba contiene un valor no válido.');
  result[key]=key==='password'?'[credencial ficticia oculta]':typeof value==='string'?redactLabText(value):value;
 }
 return result;
}
