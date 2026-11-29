import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,cp,symlink,rm} from 'node:fs/promises';
import {join,resolve,dirname} from 'node:path';
import {tmpdir} from 'node:os';
import {startLab,makeClient} from '../support/lab.ts';
import {toChapter,exercise} from '../support/act-four.ts';
import {finish} from '../support/complete-act-one.ts';
test('Árboles separados de las imágenes incluyen imports, CSS y demostraciones 19/20',async()=>{
 const root=process.cwd(),dir=await mkdtemp(join(tmpdir(),'ug-images-')),store=join(dir,'store'),classroom=join(dir,'classroom');let lab:Awaited<ReturnType<typeof startLab>>|undefined;
 async function copy(target:string,path:string){await mkdir(dirname(join(target,path)),{recursive:true});await cp(resolve(root,path),join(target,path),{recursive:true});}
 try{
  for(const target of [store,classroom]){await mkdir(target);for(const path of ['package.json','shared','config'])await copy(target,path);await symlink(resolve(root,'node_modules'),join(target,'node_modules'),'dir');}
  for(const path of ['services/store-api','services/classroom-api/chapter-runtime.ts','content/es/classroom','content/es/campaign','content/es/chapters','dist/storefront'])await copy(store,path);
  for(const path of ['services/classroom-api','services/scenario-runner','services/terminal','services/portal','services/obrador','services/revision','services/guardia','content','dist/classroom'])await copy(classroom,path);
  lab=await startLab({store,classroom});
  for(const origin of [lab.store,lab.classroom])assert.match((await fetch(origin+'/recovery.css')).headers.get('content-type')! ,/text\/css/);
  const c=makeClient(lab.classroom);await toChapter(c,lab.store,19);const result=await exercise(c,lab.store,19);assert.equal((await result.store.request('/api/practice/demonstration')).status,200);await finish(c,19,result.fields);const final=await exercise(c,lab.store,20);assert.equal((await final.store.request('/api/practice/demonstration')).status,200);await finish(c,20,final.fields);assert.equal((await c.request('/api/state')).data.seasonCompleted,true);assert.equal((await c.request('/api/diagnostics')).data.ok,true);
 }finally{await lab?.stop();await rm(dir,{recursive:true,force:true});}
});
