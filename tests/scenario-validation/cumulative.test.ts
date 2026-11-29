import {before,after,test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {startLab,makeClient} from '../support/lab.ts';
import {completeActThree} from '../support/complete-act-three.ts';
const authored=JSON.parse(readFileSync('content/es/instructor/reviews.json','utf8'));
let lab:Awaited<ReturnType<typeof startLab>>;
before(async()=>{lab=await startLab();});after(async()=>{await lab?.stop();});
test('Repasos 10 y 15 exigen además los controles reales de sesión y estados, en la misma copia',async()=>{
 const c=makeClient(lab.classroom);await completeActThree(c,lab.store);
 for(const [n,kind]of [[10,'reverse-ownership'],[15,'preference-transfer']] as const){
  const view=(await c.request('/api/chapters/'+n)).data,entry=view.entry,text=authored[kind].choices.find((choice:any)=>choice.id===authored[kind].correct).text,answer=view.reviewTask.choices.find((choice:any)=>choice.text===text).id;
  const run=n===10?entry.runId:entry.comparisonRunId,db=new DatabaseSync(resolve(lab.directory,'store/store.sqlite'));
  const removed=db.prepare("SELECT seq,run,data FROM events WHERE run=? AND json_extract(data,'$.kind')=?").all(run,n===10?'logout':'integration-preview') as {seq:number;run:string;data:string}[];
  assert.ok(removed.length);db.prepare("DELETE FROM events WHERE run=? AND json_extract(data,'$.kind')=?").run(run,n===10?'logout':'integration-preview');db.close();
  const body={answer,requestRef:entry.review.requestRefs[0],fields:{}};
  assert.equal((await c.request('/api/chapters/'+n+'/review',body)).status,400);
  const restored=new DatabaseSync(resolve(lab.directory,'store/store.sqlite'));for(const row of removed)restored.prepare('INSERT INTO events(seq,run,data) VALUES(?,?,?)').run(row.seq,row.run,row.data);restored.close();
  const accepted=await c.request('/api/chapters/'+n+'/review',body);assert.equal(accepted.status,200,JSON.stringify(accepted.data));assert.ok(accepted.data.review.checks.some((check:string)=>n===10?check.includes('401'):check.includes('200 y 400')));
 }
});
