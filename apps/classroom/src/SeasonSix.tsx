import { useEffect, useRef, useState } from "react";
import { api } from "./api";
import { Season, type Level, type Overview, type SeasonConfig } from "./SeasonTwo";
import { GuardiaVisor, type Desk, type Send } from "./GuardiaVisor";
import type { Action } from "../../../services/guardia/lab";
import labels from "../../../content/es/season-6/interface.json";
import { shopAudio } from "./world/sound";

type Update = (result: { level: Level; overview?: Overview }) => void;
function Evidence({ desk, send }: { desk: Desk; send: Send }) {
  const [answers, setAnswers] = useState(desk.answers);
  if (!desk.rows.length) return null;
  const set = (id: string, value: string) => setAnswers(old => ({ ...old, [id]: value }));
  return <section className="panel guardia-evidence" aria-label={labels.evidence}><h2>{labels.evidence}</h2><p>{labels.evidenceHelp}</p>
    <form onSubmit={e => { e.preventDefault(); void send({ kind: "answer", answers }); }}>
      {desk.rows.map(row => row.kind === "events" || row.kind === "choices" ? <fieldset className="guardia-question" key={row.id}><legend>{row.title}</legend>
        {!row.options.length && <p>{labels.openFirst}</p>}{row.options.map(o => <label className="guardia-check" key={o.value}><input type="checkbox" data-answer={row.id} value={o.value} checked={(answers[row.id] ?? "").split(",").includes(o.value)} onChange={e => { const picked = (answers[row.id] ?? "").split(",").filter(Boolean).filter(v => v !== o.value); if (e.target.checked) picked.push(o.value); set(row.id, picked.join(",")); }} />{o.text}</label>)}
      </fieldset> : <label className="guardia-question" key={row.id} htmlFor={`guard-answer-${row.id}`}>{row.title}<select id={`guard-answer-${row.id}`} value={answers[row.id] ?? ""} required onChange={e => set(row.id, e.target.value)}><option value="">{labels.choose}</option>{row.options.map(o => <option key={o.value} value={o.value}>{o.text}</option>)}</select>{row.kind === "event" && !row.options.length && <small>{labels.openFirst}</small>}</label>)}
      <button className="secondary">{labels.submitEvidence}</button>
    </form>
  </section>;
}
function Measure({ measure, send }: { measure: Desk["measures"][number]; send: Send }) {
  const [values, setValues] = useState(measure.values);
  const baseline=useRef(JSON.stringify(measure.values));
  const current=JSON.stringify(measure.values);
  const dirty=JSON.stringify(values)!==current;
  useEffect(()=>{if(current!==baseline.current){const previous=baseline.current;setValues(draft=>JSON.stringify(draft)===previous?measure.values:draft);baseline.current=current;}},[current,measure.values]);
  return <form className="guardia-measure" data-measure={measure.id} onSubmit={e => { e.preventDefault(); void send({ kind: "measure", id: measure.id, on: true, values }); }}>
    <h3>{measure.title}</h3><p>{measure.on ? labels.measureOn : labels.measureOff}</p><p className="muted">{dirty?'Borrador pendiente de aplicar.':'La selección coincide con los valores aplicados.'}</p>{measure.on&&<details><summary>Valores aplicados</summary><dl>{measure.fields.map(f=><div key={f.id}><dt>{f.title}</dt><dd>{f.options.find(o=>o.value===measure.values[f.id])?.text??'Sin valor'}</dd></div>)}</dl></details>}
    <div className="guardia-fields">{measure.fields.map(field => <label key={field.id} htmlFor={`guard-measure-${measure.id}-${field.id}`}>{field.title}<select id={`guard-measure-${measure.id}-${field.id}`} required value={values[field.id] ?? ""} onChange={e => setValues(old => ({ ...old, [field.id]: e.target.value }))}><option value="">{labels.choose}</option>{field.options.map(o => <option key={o.value} value={o.value}>{o.text}</option>)}</select></label>)}</div>
    <div className="button-row"><button className="secondary">{labels.applyMeasure}</button>{measure.on && <button type="button" className="text-button" onClick={() => void send({ kind: "measure", id: measure.id, on: false })}>{labels.undoMeasure}</button>}</div>
  </form>;
}
function Guardia({ level, onUpdate, onFirstUse }: { level: Level; onUpdate: Update; onFirstUse: () => void }) {
  const desk = level.desk!;
  const [error, setError] = useState(""), [busy, setBusy] = useState(false), [reset, setReset] = useState(0);
  const [output, setOutput] = useState(desk.last);
  const pending = useRef(false);
  const base = `/api/season6/levels/${level.id}`;
  useEffect(() => {
    const previous = window.render_game_to_text;
    window.render_game_to_text = () => JSON.stringify({ season: 6, level: level.id, completed: level.completed, tool: "visor y mesa de medidas", checks: level.lab, desk, coordinateSystem: "Interfaz de registros y documentos; orden de lectura, sin coordenadas de juego." });
    return () => { window.render_game_to_text = previous; };
  }, [level, desk]);
  const send: Send = async (action: Action) => {
    if (pending.current) return;
    pending.current = true; setBusy(true); setError(""); onFirstUse();
    if (action.kind === "open") shopAudio.playDialogueAdvance();
    else if (action.kind === "run" || action.kind === "view") shopAudio.playRequest();
    try {
      const result = await api(base + "/action", action);
      setOutput(result.output);
      if ((action.kind === "measure" || action.kind === "answer") && !(!level.completed && result.level?.completed)) {
        shopAudio.playSuccess();
      }
      onUpdate(result);
    } catch (e) {
      shopAudio.playError();
      setError((e as Error).message);
    } finally { pending.current = false; setBusy(false); }
  };
  const greenCount = desk.lights.filter(l => l.ok).length;
  return <div className="guardia-tool" aria-busy={busy}>
    <section className="panel guardia-state guardia-cockpit-header" aria-label={labels.shop}>
      <div className="cockpit-head">
        <div>
          <p className="eyebrow">{labels.title}</p><h2>{labels.shop}</h2>
        </div>
        <span className={"cockpit-summary " + (greenCount === desk.lights.length ? "all-green" : "alert")}>
          {greenCount}/{desk.lights.length} en verde
        </span>
      </div>
      <p>{labels.model}</p>
      <ul className="guardia-lights" aria-live="polite">{desk.lights.map(light => <li key={light.id} className={light.ok ? "guardia-green" : "guardia-red"}><span className="cockpit-led" aria-hidden="true" /><div><strong>{light.ok ? "✓" : "!"} {light.title}</strong><span>{light.ok ? labels.green : labels.red}</span>{light.why && <p>{light.why}</p>}</div></li>)}</ul>
      <p className="muted">{labels.noClock}</p>
    </section>
    {output && <section className="panel guardia-output" role="status" aria-label={labels.output}><h2>{labels.output}</h2><pre data-guard-output>{output}</pre></section>}
    <fieldset className="guardia-controls" disabled={busy}><legend className="sr-only">{labels.controls}</legend>
      <div className="guardia-cockpit-grid">
        <GuardiaVisor key={`visor-${reset}`} desk={desk} send={send} />
        {(desk.docs.length > 0 || desk.mails.length > 0) && <section className="panel guardia-papers" aria-label={labels.papers}><h2>{labels.papers}</h2><p>{labels.mailHelp}</p>{(["docs", "mails"] as const).map(kind => desk[kind].map(item => <div className="guardia-paper" key={`${kind}-${item.id}`}><button type="button" className="secondary" data-open-paper={item.id} onClick={() => void send({ kind: "open", what: kind === "docs" ? "doc" : "mail", id: item.id })}>{item.title}</button>{item.text && <pre data-paper={item.id}>{item.text}</pre>}</div>))}</section>}
        {desk.runs.length > 0 && <section className="panel guardia-experiments" aria-label={labels.experiments}><h2>{labels.experiments}</h2><div className="button-row">{desk.runs.map(run => <button type="button" className="secondary" key={run.id} data-run={run.id} onClick={() => void send({ kind: "run", id: run.id })}>{run.title}</button>)}</div></section>}
        <Evidence key={`answers-${reset}`} desk={desk} send={send} />
        {desk.measures.length > 0 && <section className="panel guardia-measures" aria-label={labels.measures}><h2>{labels.measures}</h2><p>{labels.measureHelp}</p>{desk.measures.map(m => <Measure key={`${reset}-${m.id}`} measure={m} send={send} />)}</section>}
        {desk.recovery && <section className="panel guardia-recovery" aria-label={labels.recovery}><h2>{labels.recovery}</h2><p>{labels.recoveryHelp}</p><dl>{desk.recovery.prices.map(p => <div key={p.product}><dt>{p.product}</dt><dd>{p.price}</dd></div>)}</dl><h3>{labels.currentOrders}</h3>{desk.recovery.orders.length ? <ul>{desk.recovery.orders.map(o => <li key={o.number}>{o.number} · {o.owner} · {o.amount} · {o.status}</li>)}</ul> : <p>{labels.noOrders}</p>}</section>}
        {desk.repair && <section className="panel guardia-doublecheck" aria-label={labels.doubleCheck}><h2>{labels.doubleCheck}</h2><p>{labels.doubleHelp}</p><div className="button-row"><button type="button" data-run="abuso" className="secondary" onClick={() => void send({ kind: "run", id: "abuso" })}>{labels.testAbuse}</button><button type="button" data-run="tienda" className="secondary" onClick={() => void send({ kind: "run", id: "tienda" })}>{labels.testNormal}</button></div><p>{level.lab?.blocked ? "✓" : "○"} {labels.blocked} · {level.lab?.legitimate ? "✓" : "○"} {labels.legitimate}</p></section>}
      </div>
      <details className="panel"><summary>{labels.reset}</summary><p>{labels.resetHelp}</p><button type="button" className="secondary" onClick={async () => { if (pending.current) return; pending.current = true; setBusy(true); try { onUpdate(await api(base + "/reset", {})); setReset(n => n + 1); setOutput(""); setError(""); } catch (e) { setError((e as Error).message); } finally { pending.current = false; setBusy(false); } }}>{labels.reset}</button></details>
    </fieldset>
    {error && <p role="alert">{error}</p>}
  </div>;
}
const CONFIG: SeasonConfig = {
  api: "/api/season6", route: "guardia", storage: "ug-season6-intro", label: "Temporada 6", loading: labels.loading,
  introTitle: labels.introTitle, introWork: [labels.introWork, labels.introWorkHelp], introNote: labels.introNote, introButton: labels.introButton,
  toolsHeading: labels.toolsHeading, toolsNote: labels.toolsNote, keyHelp: "", transferHelp: "", classicActs: 0, effect: true,
  tool: (level, onFirstUse, onUpdate) => <Guardia level={level} onFirstUse={onFirstUse} onUpdate={onUpdate} />,
};
export const SeasonSix = () => <Season cfg={CONFIG} />;
