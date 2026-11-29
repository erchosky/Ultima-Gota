import { useState } from "react";
import { api } from "./api";
import type { Level, Overview } from "./SeasonTwo";
import labels from "../../../content/es/season-5/interface.json";
import { shopAudio } from "./world/sound";

type Option = {value:string;text:string};
type Answer = {value:string;evidence?:string};
const optionNames:Record<string,string>=labels.optionNames;
const rowNames:Record<string,string>=labels.rowNames;
export interface BoardView {
  recovered:{id:string;title:string;machine:string;path:string;text:string;source?:string;type?:string;time?:string}[];
  rows:{id:string;title:string;options:Option[];evidence?:Option[]}[];
  answers:Record<string,Answer>;
  events:{id:string;text:string;time:string}[];
  order:string[];
  measures:{id:string;text:string;kind:string}[];
  selectedMeasures:{id:string;owner:string}[];
  violated:boolean;
}
export type RevisionUpdate = (result:{level:Level;overview?:Overview})=>void;

/** Las fuentes aparecen al recuperarlas. Ninguna relación correcta viaja en esta vista. */
export function RevisionBoard({level,onUpdate,onFirstUse}:{level:Level;onUpdate:RevisionUpdate;onFirstUse:()=>void}) {
  const board=level.board!;
  const [answers,setAnswers]=useState(board.answers);
  const [order,setOrder]=useState(board.order.length?board.order:board.events.map(e=>e.id).reverse());
  const [selected,setSelected]=useState(board.selectedMeasures);
  const [busy,setBusy]=useState(false),[feedback,setFeedback]=useState(""),[error,setError]=useState("");
  const change=(id:string,field:"value"|"evidence",value:string)=>setAnswers(old=>({...old,[id]:{...(old[id]??{value:""}),[field]:value}}));
  function move(index:number,delta:number) {
    shopAudio.playPaperPin();
    setOrder(old=>{const next=[...old],target=index+delta;if(target>=0 && target<next.length)[next[index],next[target]]=[next[target],next[index]];return next;});
  }
  const linkedCount = board.rows.filter(r => answers[r.id]?.value && (!r.evidence || answers[r.id]?.evidence)).length;
  return <section className="panel revision-board corkboard" aria-label={labels.board}>
    <div className="corkboard-header">
      <h2>{labels.board}</h2>
      {board.rows.length > 0 && <span className="corkboard-counter">{linkedCount} de {board.rows.length} hilos enlazados</span>}
    </div>
    {board.violated && <p role="alert">{labels.violation}</p>}
    {level.id>=12 && <div className="revision-documents"><h3>{labels.documents} ({board.recovered.length})</h3>
      {!board.recovered.length && <p>{labels.empty}</p>}
      <div className="corkboard-pins">
        {board.recovered.map(doc=><details key={doc.id} className="corkboard-doc"><summary>{doc.title}</summary><p className="muted"><span className="corkboard-pin">{doc.type ?? "documento"} · {doc.source??doc.machine}</span> {doc.time && <span>· {doc.time}</span>}</p><code>{doc.path}</code><p>{doc.text}</p></details>)}
      </div>
    </div>}
    <form onSubmit={async event=>{
      event.preventDefault();setBusy(true);setError("");onFirstUse();
      try {const result=await api(`/api/season5/levels/${level.id}/action`,{kind:"board",answers,order,measures:selected});setFeedback(result.output);if(result.level?.board?.violated){shopAudio.playError();}else{shopAudio.playSuccess();}onUpdate(result);}
      catch(e){shopAudio.playError();setError((e as Error).message);}finally{setBusy(false);}
    }}>
      {board.rows.length > 0 && <div className="corkboard-threads">{board.rows.map(row=>{const linked=Boolean(answers[row.id]?.value && (!row.evidence || answers[row.id]?.evidence));return <fieldset key={row.id} className={"revision-relation"+(linked?" linked":"")}><legend>{rowNames[row.title]??row.title}</legend>
        <label htmlFor={`relation-${row.id}`}>{labels.choose}</label>
        <select id={`relation-${row.id}`} value={answers[row.id]?.value??""} onChange={e=>change(row.id,"value",e.target.value)} required>
          <option value="">—</option>{row.options.map(o=><option key={o.value} value={o.value}>{optionNames[o.value]??o.text}</option>)}
        </select>
        {row.evidence && <><label htmlFor={`source-${row.id}`}>{labels.evidence}</label><select id={`source-${row.id}`} required value={answers[row.id]?.evidence??""} onChange={e=>change(row.id,"evidence",e.target.value)}><option value="">—</option>{row.evidence.map(o=><option key={o.value} value={o.value}>{o.text===o.value?(optionNames[o.value]??o.text):o.text}</option>)}</select></>}
      </fieldset>;})}</div>}
      {board.events.length>0 && <div className="corkboard-timeline"><h3>{labels.order}</h3><ol className="revision-order">{order.map((id,index)=><li key={id} data-event-id={id}>
        <span className="corkboard-step-num" aria-hidden="true">{index+1}</span>
        <p>{board.events.find(e=>e.id===id)?.text}</p><div className="button-row">
          <button type="button" className="secondary" disabled={index===0} aria-label={`${labels.up}: ${id}`} onClick={()=>move(index,-1)}>{labels.up}</button>
          <button type="button" className="secondary" disabled={index===order.length-1} aria-label={`${labels.down}: ${id}`} onClick={()=>move(index,1)}>{labels.down}</button>
        </div></li>)}</ol></div>}
      {board.measures.length>0 && <fieldset className="corkboard-measures"><legend>{labels.measures}</legend>{board.measures.map(m=>{
        const picked=selected.find(x=>x.id===m.id);
        return <div key={m.id} className={"revision-measure"+(picked?" picked":"")}><label className="radio"><input type="checkbox" checked={!!picked} onChange={e=>setSelected(old=>e.target.checked?[...old,{id:m.id,owner:""}]:old.filter(x=>x.id!==m.id))}/>{m.text}</label>
          {picked && <><label htmlFor={`owner-${m.id}`}>{labels.owner}</label><select id={`owner-${m.id}`} required value={picked.owner} onChange={e=>setSelected(old=>old.map(x=>x.id===m.id?{...x,owner:e.target.value}:x))}><option value="">—</option><option>Mara</option><option>Nico</option></select></>}
        </div>;
      })}</fieldset>}
      {board.rows.length>0 && <button disabled={busy}>{labels.submit}</button>}
    </form>
    {feedback && <p role="status">{feedback}</p>}{error && <p role="alert">{error}</p>}
  </section>;
}
