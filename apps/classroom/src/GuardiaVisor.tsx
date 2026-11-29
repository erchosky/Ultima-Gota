import { useState } from "react";
import type { GuardiaLab, Action, ViewState } from "../../../services/guardia/lab";
import labels from "../../../content/es/season-6/interface.json";
export type Desk = ReturnType<GuardiaLab["desk"]>;
export type Send = (action: Action) => Promise<void>;

/** Filtrar es reversible: el original y las reglas de apartado quedan a la vista. */
export function GuardiaVisor({ desk, send }: { desk: Desk; send: Send }) {
  const { visor } = desk;
  const [filter, setFilter] = useState(visor.state);
  const [hideField, setHideField] = useState<ViewState["hide"][number]["field"]>("action");
  const [hideValue, setHideValue] = useState("");
  const [original, setOriginal] = useState("");
  const set = <K extends keyof ViewState>(key: K, value: ViewState[K]) => setFilter(old => ({ ...old, [key]: value }));
  const apply = (view: ViewState) => send({ kind: "view", view });
  const sources = (value: string) => labels.sources[value as keyof typeof labels.sources] ?? value;
  return <section className="panel guardia-visor" aria-label={labels.visor}>
    <h2>{labels.visor}</h2><p>{labels.visorHelp}</p>
    <form onSubmit={e => { e.preventDefault(); void apply(filter); }}>
      <div className="guardia-fields">
        <label>{labels.account}<select id="guard-account" value={filter.account} onChange={e => set("account", e.target.value)}><option value="">{labels.allAccounts}</option>{visor.values.account.map(v => <option key={v}>{v}</option>)}</select></label>
        <label>{labels.source}<select id="guard-source" value={filter.source} onChange={e => set("source", e.target.value)}><option value="">{labels.allSources}</option>{visor.values.source.map(v => <option key={v} value={v}>{sources(v)}</option>)}</select></label>
        <label>{labels.search}<input id="guard-text" value={filter.text} maxLength={60} onChange={e => set("text", e.target.value)} /></label>
        <label>{labels.period}<select id="guard-days" value={filter.days} onChange={e => set("days", Number(e.target.value))}><option value="1">{labels.today}</option><option value="3">{labels.threeDays}</option><option value="0">{labels.history}</option></select></label>
        <label>{labels.group}<select id="guard-group" value={filter.group} onChange={e => set("group", e.target.value as ViewState["group"])}><option value="none">{labels.noGroup}</option><option value="origin">{labels.byOrigin}</option><option value="account">{labels.byAccount}</option></select></label>
      </div>
      <label className="guardia-check"><input id="guard-normalize" type="checkbox" checked={filter.normalize} onChange={e => set("normalize", e.target.checked)} />{labels.normalize}</label>
      <button className="secondary">{labels.applyFilters}</button>
    </form>
    <p className="muted" role="status">{visor.events.length} {labels.visibleOf} {visor.total}. {labels.appliedFilters}</p>
    {visor.groups.length > 0 && <div className="guardia-scroll" tabIndex={0} role="region" aria-label={labels.groups}><table><caption>{labels.groups}</caption><thead><tr><th scope="col">{visor.state.group === "origin" ? labels.origin : labels.account}</th><th scope="col">{labels.failures}</th><th scope="col">{labels.distinct}</th></tr></thead><tbody>{visor.groups.map(g => <tr key={g.key}><th scope="row">{g.key}</th><td>{g.fallos}</td><td>{g.distintos}</td></tr>)}</tbody></table></div>}
    <div className="guardia-visor-split">
      <div className="guardia-scroll guardia-events" tabIndex={0} role="region" aria-label={labels.events}>
        <table><caption>{labels.events}</caption><thead><tr>{[labels.time, labels.source, labels.account, labels.origin, labels.action, labels.result, labels.original].map(t => <th key={t} scope="col">{t}</th>)}</tr></thead><tbody>
          {visor.events.map(ev => <tr key={ev.id} data-guard-event={ev.id} className={original === ev.id ? "selected" : undefined}><td>{ev.time}</td><td>{sources(ev.source)}</td><td>{ev.account}</td><td>{ev.origin}</td><td>{ev.action}</td><td>{ev.result}</td><td><button type="button" className="text-button" data-open-event={ev.id} aria-label={`${ev.opened ? labels.opened : labels.open}: ${ev.time} · ${ev.account} · ${ev.action}`} onClick={async () => { setOriginal(ev.id); await send({ kind: "open", what: "event", id: ev.id }); }}>{ev.opened ? labels.opened : labels.open}</button></td></tr>)}
        </tbody></table>
        {visor.events.length === 0 && <p>{labels.noEvents}</p>}
      </div>
      <section className="guardia-original" aria-label={labels.original}>
        <h3>{labels.original}</h3><p className="muted">{labels.originalHelp}</p>
        <label>{labels.openedLines}<select id="guard-original" value={original} onChange={e => setOriginal(e.target.value)}><option value="">{labels.choose}</option>{Object.keys(desk.raw).map(id => <option key={id} value={id}>{visor.events.find(e => e.id === id)?.action ?? id}</option>)}</select></label>
        {desk.raw[original] && <pre data-guard-raw>{desk.raw[original]}</pre>}
      </section>
    </div>
    <details className="guardia-hide"><summary>{labels.noise}</summary><p>{labels.noiseHelp}</p>
      <form className="guardia-fields" onSubmit={e => { e.preventDefault(); const view = { ...filter, hide: [...visor.state.hide, { field: hideField, value: hideValue }] }; setFilter(view); void apply(view); }}>
        <label>{labels.hideField}<select id="guard-hide-field" value={hideField} onChange={e => { setHideField(e.target.value as typeof hideField); setHideValue(""); }}>{(["action", "origin", "source", "account"] as const).map(k => <option key={k} value={k}>{labels[k]}</option>)}</select></label>
        <label>{labels.hideValue}<select id="guard-hide-value" required value={hideValue} onChange={e => setHideValue(e.target.value)}><option value="">{labels.choose}</option>{visor.values[hideField].map(v => <option key={v}>{v}</option>)}</select></label>
        <button className="secondary" disabled={visor.state.hide.length >= 6}>{labels.hide}</button>
      </form>
      <h3>{labels.away}</h3>{visor.away.length ? <ul>{visor.away.map(a => <li key={a.action}>{a.action} · {a.count}</li>)}</ul> : <p>{labels.nothingAway}</p>}
      <ul>{visor.state.hide.map((r, i) => <li key={`${r.field}-${r.value}-${i}`}>{labels[r.field]} = {r.value} <button type="button" className="text-button" aria-label={`${labels.remove}: ${r.field} = ${r.value}`} data-remove-hide={i} onClick={() => { const view = { ...filter, hide: visor.state.hide.filter((_, j) => j !== i) }; setFilter(view); void apply(view); }}>{labels.remove}</button></li>)}</ul>
    </details>

  </section>;
}
