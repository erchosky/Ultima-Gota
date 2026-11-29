import {useRef,useState} from 'react';
const clean=(value:unknown):unknown=>typeof value==='string'?value.replace(/DEMO-[\w-]+!/g,'[credencial ficticia oculta]'):Array.isArray(value)?value.map(clean):value&&typeof value==='object'?Object.fromEntries(Object.entries(value).filter(([key])=>!/password|contrase/i.test(key)).map(([key,item])=>[key,clean(item)])):value;
export function useDraft<T>(scope:string,initial:T,valid:(value:any)=>boolean=()=>true){
 const key='ug-draft/2/'+scope;
 const [value,setValue]=useState<T>(()=>{try{const parsed=JSON.parse(localStorage.getItem(key)??'null');if(parsed!==null&&valid(parsed))return parsed;}catch{}return initial;});
 const current=useRef(value);
 function update(next:T|((previous:T)=>T)){const result=typeof next==='function'?(next as (previous:T)=>T)(current.current):next;current.current=result;setValue(result);try{localStorage.setItem(key,JSON.stringify(clean(result)));}catch{}}
 return [value,update] as const;
}
