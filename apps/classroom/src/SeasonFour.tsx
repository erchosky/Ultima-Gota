import { useEffect, useMemo, useState } from "react";
import { api } from "./api";
import { FixQuiz, Season, Terminal, type Level, type Overview, type SeasonConfig } from "./SeasonTwo";
import {renderPortal} from "./WebLab";
import labels from "../../../content/es/season-4/interface.json";

interface Reply { status: number; headers: Record<string, string>; body: string }
type Update = (result: { level: Level; overview?: Overview }) => void;
/** Portal y terminal usan la misma sesión del escenario; no se ejecuta HTML del jugador. */
function Obrador({ level, onFirstUse, onUpdate }: { level: Level; onFirstUse: () => void; onUpdate: Update }) {
  const [tab, setTab] = useState<"portal" | "terminal">("portal");
  const [method, setMethod] = useState("GET"), [url, setUrl] = useState("/"), [body, setBody] = useState("");
  const [origin, setOrigin] = useState("https://portal.ultimagota.test"), [credentials, setCredentials] = useState(true);
  const [response, setResponse] = useState<Reply | null>(null), [log, setLog] = useState<string[]>([]);
  const [busy, setBusy] = useState(false), [error, setError] = useState(""), [network, setNetwork] = useState(false);
  const [reset, setReset] = useState(0);
  const base = `/api/season4/levels/${level.id}`;
  useEffect(() => {
    // Solo una lectura inicial, sin credenciales ni escrituras ni cambios de origen.
    let live = true;
    api(base + "/action", { kind: "request", method: "GET", url: "/" }).then((r) => { if (live) setResponse(r.response); }).catch((e) => { if (live) setError(e.message); });
    return () => { live = false; };
  }, [base, reset]);
  const status = level.lab!;
  useEffect(() => {
    const target=window, previous=window.render_game_to_text;
    target.render_game_to_text=()=>JSON.stringify({season:4,level:level.id,completed:level.completed,tool:tab,checks:level.lab,response:tab === "portal" ? response?.body : undefined,coordinateSystem:"Interfaz de documentos, sin coordenadas de juego."});
    return ()=>{target.render_game_to_text=previous;};
  },[level.id,level.completed,level.lab,tab,response]);

  async function sendRequest(method:string,path:string,fields:string) {
    setBusy(true);setError('');onFirstUse();
    try {
      const result=await api(base+'/action',{kind:'request',method,url:path,body:fields,origin,credentials});
      setResponse(result.response);onUpdate(result);
      setLog(old=>[`${method} ${path}\nOrigen: ${origin}; sesión: ${credentials?'enviada':'no enviada'}\n${fields}\nEstado ${result.response.status}\n${Object.entries(result.response.headers).map(([k,v])=>`${k}: ${v}`).join('\n')}\n${result.response.body}`,...old].slice(0,40));
    }catch(e){setError((e as Error).message);}finally{setBusy(false);}
  }
  const responseIsHtml = !!response?.headers["Content-Type"]?.includes("text/html");
  const responseNodes = useMemo(
    () =>
      responseIsHtml && response
        ? [...new DOMParser().parseFromString(response.body, "text/html").body.childNodes]
        : [],
    [responseIsHtml, response?.body],
  );
  return <div className="obrador-tool">
    <section className="panel obrador-status" aria-label="Comprobaciones de la misión" aria-live="polite">
      <p className="eyebrow">{labels.state}</p>
      <ul>
        <li>{status.proof ? "✓" : "○"} {labels.proof}</li>
        {status.needsRepair && <>
          <li>{status.patched ? "✓" : "○"} {labels.patch}</li>
          <li>{status.blocked ? "✓" : "○"} {labels.blocked}</li>
          <li>{status.legitimate ? "✓" : "○"} {labels.legitimate}</li>
        </>}
      </ul>
      {status.observations.length > 0 && <details><summary>{labels.observations} ({status.observations.length})</summary><ul>{status.observations.map((item) => <li key={item}>{(labels.observationNames as Record<string, string>)[item] ?? labels.recorded}</li>)}</ul></details>}
    </section>
    <div className="button-row obrador-tabs" role="group" aria-label="Herramienta del obrador">
      <button type="button" className={tab === "portal" ? "" : "secondary"} aria-pressed={tab === "portal"} onClick={() => setTab("portal")}>{labels.portal}</button>
      <button type="button" className={tab === "terminal" ? "" : "secondary"} aria-pressed={tab === "terminal"} onClick={() => setTab("terminal")}>{labels.terminal}</button>
    </div>
    <div className={"obrador-pane portal-pane "+(tab==='portal'?'selected':'')}>
      <section className="panel obrador-browser" aria-label="Portal de práctica del obrador">
        <h2>{labels.browserTitle}</h2>
        <p className="muted">{labels.modelNote}</p>
        <form onSubmit={event=>{event.preventDefault();void sendRequest(method,url,body);}}>
          <div className="form-grid">
            <div><label htmlFor="obrador-method">{labels.method}</label><select id="obrador-method" value={method} onChange={(e)=>setMethod(e.target.value)}><option>GET</option><option>POST</option></select></div>
            <div><label htmlFor="obrador-url">{labels.route}</label><input id="obrador-url" value={url} onChange={(e)=>setUrl(e.target.value)} maxLength={1200} required spellCheck={false} /></div>
          </div>
          <label htmlFor="obrador-origin">{labels.origin}</label>
          <select id="obrador-origin" value={origin} onChange={(e)=>setOrigin(e.target.value)}><option value="https://portal.ultimagota.test">Portal de Última Gota · origen propio</option><option value="https://plaza.barrio.test">Comparador del bar de la plaza · otro origen</option><option value="https://rincon.barrio.test">Web de El Rincón · otro origen</option></select>
          <label className="radio"><input type="checkbox" checked={credentials} onChange={(e)=>setCredentials(e.target.checked)} />{labels.credentials}</label>
          <label htmlFor="obrador-body">{labels.body}</label>
          <textarea id="obrador-body" value={body} onChange={(e)=>setBody(e.target.value)} maxLength={3000} spellCheck={false} placeholder="nombre=valor&otro=valor" />
          <button disabled={busy}>{busy ? labels.sending : labels.send}</button>
        </form>
        {error && <p role="alert" className="error">{error}</p>}
        <div className="button-row"><button type="button" className="text-button" aria-pressed={!network} onClick={()=>setNetwork(false)}>{labels.page}</button><button type="button" className="text-button" aria-pressed={network} onClick={()=>setNetwork(true)}>{labels.network} ({log.length})</button></div>
        {network ? <div className="obrador-responses" tabIndex={0}>{log.map((entry,i)=><pre key={i}>{entry}</pre>)}</div> : response && <div className="obrador-responses" tabIndex={0} aria-live="polite"><p><strong>{labels.response} {response.status}</strong></p>{responseIsHtml?<div className="weblab-page">{responseNodes.map((node,i)=>renderPortal(node,i,{go:path=>{setUrl(path);void sendRequest("GET",path,"");},submit:(method,path,body)=>{setMethod(method);setUrl(path);setBody(body);void sendRequest(method,path,body);}}))}</div>:<pre>{response.body}</pre>}</div>}
      </section>
    </div>
    <div className={"obrador-pane terminal-pane "+(tab==='terminal'?'selected':'')}><Terminal key={reset} level={level} onFirstCommand={onFirstUse} baseApi="/api/season4" onUpdate={onUpdate} /></div>
    {level.fix && !status.patched && <FixQuiz api="/api/season4" level={level} onChange={(next)=>onUpdate({level:next})} />}
    {status.patched && !level.completed && <p className="notice">{labels.retest}</p>}
    <details className="panel"><summary>{labels.resetTitle}</summary><p>{labels.resetHelp}</p><button type="button" className="secondary" onClick={async()=>{try { const r=await api(base+"/reset",{});onUpdate(r);setLog([]);setResponse(null);setError("");setMethod("GET");setUrl("/");setBody("");setOrigin("https://portal.ultimagota.test");setCredentials(true);setNetwork(false);setReset(n=>n+1); }catch(e){setError((e as Error).message);} }}>{labels.reset}</button></details>
  </div>;
}

const CONFIG: SeasonConfig = {
  api:"/api/season4",route:"obrador",storage:"ug-season4-intro",label:"Temporada 4",loading:"Abriendo la puerta del obrador…",
  introTitle:"Una web, varias puertas",introWork:["Usa las dos herramientas.","El portal y la terminal comparten máquina y resultados. Puedes cambiar entre ellas sin perder la salida."],
  introNote:labels.modelNote + " Solo se prueba con permiso de la dueña y sobre datos ficticios. Las ayudas nunca penalizan.",
  introButton:"Entendido, al obrador",toolsHeading:"HERRAMIENTAS QUE PUEDES NECESITAR",toolsNote:"help explica las órdenes del modelo. La respuesta de GET / explica el portal.",
  keyHelp:"",transferHelp:"",classicActs:0,effect:true,
  tool:(level,onFirstUse,onUpdate)=><Obrador level={level} onFirstUse={onFirstUse} onUpdate={onUpdate} />,
};
export const SeasonFour = () => <Season cfg={CONFIG} />;
