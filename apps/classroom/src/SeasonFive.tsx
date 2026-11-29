import { useEffect, useState } from "react";
import { api } from "./api";
import { Season, Terminal, FixQuiz, type Level, type SeasonConfig } from "./SeasonTwo";
import { RevisionBoard, type RevisionUpdate } from "./RevisionBoard";
import labels from "../../../content/es/season-5/interface.json";

function Revision({level,onUpdate,onFirstUse}:{level:Level;onUpdate:RevisionUpdate;onFirstUse:()=>void}) {
  const [error,setError]=useState("");
  const [reset,setReset]=useState(0);
  const base=`/api/season5/levels/${level.id}`,status=level.lab!;
  useEffect(()=>{
    const previous=window.render_game_to_text;
    window.render_game_to_text=()=>JSON.stringify({season:5,level:level.id,completed:level.completed,tool:level.id>=12?"evidencias":"terminal",checks:level.lab,board:level.board,coordinateSystem:"Interfaz de documentos; orden de lectura, sin coordenadas de juego."});
    return ()=>{window.render_game_to_text=previous;};
  },[level]);
  async function action(line:string) {try{onFirstUse();onUpdate(await api(base+"/action",{kind:"exec",line}));}catch(e){setError((e as Error).message);}}
  return <div className="revision-tool">
    <section className="panel" aria-label={labels.status} aria-live="polite"><p className="eyebrow">{labels.title}</p><p>{labels.model}</p><ul>
      <li>{status.proof?"✓":"○"} {labels.proof}</li>
      {status.needsRepair && <li>{status.patched?"✓":"○"} {labels.patch}</li>}
      {(status.needsRepair || level.id===16) && <><li>{status.blocked?"✓":"○"} {labels.blocked}</li><li>{status.legitimate?"✓":"○"} {labels.legitimate}</li></>}
    </ul></section>
    <Terminal key={reset} level={level} onFirstCommand={onFirstUse} baseApi="/api/season5" onUpdate={onUpdate}/>
    {[5,9,12,13,14,15,16].includes(level.id) && <RevisionBoard key={reset} level={level} onUpdate={onUpdate} onFirstUse={onFirstUse}/>}
    {level.fix && !status.patched && <FixQuiz api="/api/season5" level={level} onChange={next=>onUpdate({level:next})}/>}
    {level.id===16 && <div className="panel button-row"><button type="button" className="secondary" onClick={()=>action("revision abuso")}>{labels.testAbuse}</button><button type="button" className="secondary" onClick={()=>action("revision facturas")}>{labels.testNormal}</button></div>}
    <details className="panel"><summary>{labels.reset}</summary><p>{labels.resetHelp}</p><button type="button" className="secondary" onClick={async()=>{try{onUpdate(await api(base+"/reset",{}));setReset(n=>n+1);setError("");}catch(e){setError((e as Error).message);}}}>{labels.reset}</button></details>
    {error && <p role="alert">{error}</p>}
  </div>;
}
const CONFIG:SeasonConfig={
  api:"/api/season5",route:"revision",storage:"ug-season5-intro",label:"Temporada 5",loading:"Preparando el fin de semana de revisión…",
  introTitle:"Dos calles y una historia pendiente",introWork:["Investiga y compara.","La terminal respeta el alcance de cada red; el tablero une solo las pruebas que hayas recuperado."],
  introNote:labels.model+" Las ayudas nunca penalizan. Solo se revisan sistemas propios o con permiso.",introButton:"Entendido, a la revisión",
  toolsHeading:"HERRAMIENTAS DE LA REVISIÓN",toolsNote:"help muestra el manual y los límites del modelo. Las fuentes históricas se conservan separadas de las pruebas actuales.",
  keyHelp:"",transferHelp:"",classicActs:0,effect:true,
  tool:(level,onFirstUse,onUpdate)=><Revision level={level} onFirstUse={onFirstUse} onUpdate={onUpdate}/>,
};
export const SeasonFive=()=> <Season cfg={CONFIG}/>;
