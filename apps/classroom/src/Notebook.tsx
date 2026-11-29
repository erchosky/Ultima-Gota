import {useDraft} from "./useDraft";
import { HistoricalFinding } from "./HistoricalFinding";
import { useEffect, useState } from "react";
import { IMPLEMENTED_CHAPTERS, PATCH_CHAPTERS } from "../../../shared/campaign";
import {api} from "./api";
import { LabAccess } from "./LabAccess";
import type {
  Campaign,
  Note,
  StateView,
  HistoricalRecord,
  WallItemSummary,
  WorldStateResponse,
} from "../../../shared/types";
export function Notebook({
  campaign,
  findings = [],
  timeline = [],
  chapters,
  busy,
  onSave,
  onAction,
}: {
  campaign: Campaign;
  findings?: HistoricalRecord[];
  timeline?: StateView["reviewTimeline"];
  chapters: StateView["chapters"];
  busy: boolean;
  onSave: (data: unknown) => Promise<any>;
  onAction: (path: string, body: unknown) => Promise<any>;
}) {
  const [query, setQuery] = useState(""),
    [filter, setFilter] = useState(""),
    [actFilter, setActFilter] = useState(""),
    [kindFilter, setKindFilter] = useState("");
  const scope=`${campaign.id}/${campaign.generation}/note`;
  const [draft,setDraft]=useDraft(scope,{chapter:'1',kind:'observed',expected:'',observed:''},value=>value&&['chapter','kind','expected','observed'].every(k=>typeof value[k]==='string')&&value.expected.length<=4000&&value.observed.length<=4000);
  const noteKind=draft.kind;
  const setNoteKind=(kind:string)=>setDraft(old=>({...old,kind}));
  const matches = (chapter: number, text: string) =>
    (!filter || Number(filter) === chapter) &&
    (!actFilter || Math.ceil(chapter / 5) === Number(actFilter)) &&
    text.toLocaleLowerCase("es").includes(query.toLocaleLowerCase("es"));

  return (
    <>
      <div className="eyebrow">REGISTRO PERSONAL · {campaign.alias}</div>
      <h1>Cuaderno de investigación</h1>
      <WorkshopWall/>
      {timeline.length > 0 && (
        <section className="panel">
          <h2>Cronología de la revisión</h2>
          <p>
            Estos hitos indican lo que hemos podido comprobar al avanzar. Los
            registros del incidente se muestran por separado con sus límites.
          </p>
          <ol>
            {timeline.map((item) => (
              <li key={item.chapter}>
                <strong>
                  Acto {item.act} · {item.title}
                </strong>
                <p>{item.detail}</p>
              </li>
            ))}
          </ol>
        </section>
      )}
      <p className="lead">
        Lo que sabemos, lo que suponemos y lo que queda por comprobar.
      </p>
      <div className="form-grid">
        <label>
          Buscar en el cuaderno
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <label>
          Filtrar por expediente
          <select value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="">Todos</option>
            {chapters
              .filter((c) => c.unlocked)
              .map((c) => (
                <option key={c.number} value={c.number}>
                  {String(c.number).padStart(2, "0")} · {c.title}
                </option>
              ))}
          </select>
        </label>
      </div>
      <div className="form-grid">
        <label>
          Filtrar por acto
          <select
            value={actFilter}
            onChange={(e) => setActFilter(e.target.value)}
          >
            <option value="">Todos los actos</option>
            {[1, 2, 3, 4].map((act) => (
              <option key={act} value={act}>
                Acto {act}
              </option>
            ))}
          </select>
        </label>
        <label>
          Filtrar por tipo
          <select
            value={kindFilter}
            onChange={(e) => setKindFilter(e.target.value)}
          >
            <option value="">Todos los tipos</option>
            <option value="observed">Observaciones y pruebas</option>
            <option value="hypothesis">Hipótesis</option>
            <option value="limitation">Limitaciones y preguntas</option>
          </select>
        </label>
      </div>
      <SeasonPages query={query}/>
      {!!findings.length && (
        <section className="panel">
          <h2>Lo que sabemos del incidente</h2>
          <p>
            Registros históricos entregados durante la revisión. Se conservan
            separados de las reproducciones actuales.
          </p>
          {findings
            .filter((finding) =>
              matches(finding.chapter, finding.detail + " " + finding.time),
            )
            .map((finding) => (
              <HistoricalFinding key={finding.chapter} record={finding} />
            ))}
        </section>
      )}
      <section className="panel">
        <h2>Guardar una nota</h2>
        <form
          onSubmit={async(e) => {
            e.preventDefault();
            const form=e.currentTarget;
            const d = new FormData(form);
            const result=await onSave({
              chapter: Number(d.get("chapter")),
              kind: d.get("kind"),
              expected: d.get("expected"),
              observed: d.get("observed"),
            });
            if(result)setDraft(old=>({...old,expected:'',observed:''}));
          }}
        >
          <div className="form-grid">
            <label>
              Expediente
              <select name="chapter" value={draft.chapter} onChange={e=>setDraft(old=>({...old,chapter:e.target.value}))}>
                {Array.from(
                  {
                    length: Math.min(
                      IMPLEMENTED_CHAPTERS,
                      Object.values(campaign.entries).filter((x) => x.completed)
                        .length + 1,
                    ),
                  },
                  (_, i) => (
                    <option key={i} value={i + 1}>
                      {String(i + 1).padStart(2, "0")} · {chapters[i]?.title}
                    </option>
                  ),
                )}
              </select>
            </label>
            <label>
              Tipo de nota
              <select
                name="kind"
                value={noteKind}
                onChange={(e) => setNoteKind(e.target.value)}
              >
                <option value="observed">Observado</option>
                <option value="hypothesis">Hipótesis</option>
                <option value="limitation">
                  Limitación / pregunta pendiente
                </option>
              </select>
            </label>
          </div>
          <label>
            {noteKind === "limitation"
              ? "Qué falta por comprobar"
              : noteKind === "hypothesis"
                ? "En qué me baso"
                : "Esperaba…"}
            <textarea name="expected" value={draft.expected} onChange={e=>setDraft(old=>({...old,expected:e.target.value}))} required maxLength={4000} />
          </label>
          <label>
            {noteKind === "limitation"
              ? "Por qué todavía no puedo concluir"
              : noteKind === "hypothesis"
                ? "Mi hipótesis"
                : "He observado…"}
            <textarea name="observed" value={draft.observed} onChange={e=>setDraft(old=>({...old,observed:e.target.value}))} required maxLength={4000} />
          </label>
          <button disabled={busy}>Guardar nota</button>
        </form>
      </section>
      <h2>Evidencias contrastadas</h2>
      {!Object.values(campaign.entries).some((e) => e.evidence) && (
        <p className="empty-note">
          Aún no hay evidencias. Cada vez que el equipo da por buena una
          comprobación de la Temporada 1, queda guardada aquí con su procedencia.
        </p>
      )}
      {Object.entries(campaign.entries)
        .filter(
          ([n, e]) =>
            e.evidence &&
            (!kindFilter || kindFilter === "observed") &&
            matches(
              Number(n),
              e.evidence.resource +
                " " +
                e.evidence.observed +
                " " +
                e.evidence.expected,
            ),
        )
        .map(([n, e]) => (
          <article className="panel" key={n}>
            <p className="eyebrow">
              EXPEDIENTE {n} ·{" "}
              {e.evidence!.historical
                ? "RECUPERADA COMO HISTÓRICA"
                : "OBSERVADO EN PRUEBA"}
            </p>
            <h3>{e.evidence!.resource}</h3>
            <details>
              <summary>Consultar evidencia y explicación</summary>
              <dl>
                <dt>Identidad de prueba</dt>
                <dd>
                  {e.evidence!.identity === "anonymous"
                    ? "Anónima"
                    : e.evidence!.identity}{" "}
                  · {e.evidence!.virtualTime}
                </dd>
                {e.evidence!.expected && (
                  <>
                    <dt>Esperaba</dt>
                    <dd>{e.evidence!.expected}</dd>
                  </>
                )}
                <dt>He observado</dt>
                <dd>{e.evidence!.observed}</dd>
                <dt>Procedencia</dt>
                <dd>
                  {e.evidence!.fields.method ?? "Consulta real"} ·{" "}
                  {e.evidence!.requestRefs.length} peticiones registradas
                </dd>
                <dt>Referencia técnica</dt>
                <dd>
                  <details>
                    <summary>Ver identificador</summary>
                    <span className="code-wrap">EV-{e.evidence!.id}</span>
                  </details>
                </dd>
              </dl>
              {e.evidence!.verification && (
                <>
                  <p className="eyebrow">
                    REPRODUCCIÓN · {e.evidence!.verification.engine}
                  </p>
                  <ul>
                    {e.evidence!.verification.checks.map((check) => (
                      <li key={check}>{check}</li>
                    ))}
                  </ul>
                </>
              )}
            </details>
            {e.completed && (
              <p className="artifact">
                Ya sabes:{" "}
                {chapters[Number(n) - 1]?.skill ??
                  "registrar y contrastar una evidencia"}
                . El objeto se conserva en su expediente.
              </p>
            )}
          </article>
        ))}
      {campaign.entries[5]?.patchReport &&
        matches(5, campaign.entries[5].patchReport.checks.join(" ")) &&
        (!kindFilter || kindFilter === "observed") && (
          <section className="panel">
            <p className="eyebrow">MESA DE REVISIÓN · INFORME CONSERVADO</p>
            <h2>Pruebas de corrección del precio</h2>
            <dl>
              <dt>Navegador de prueba</dt>
              <dd>{campaign.entries[5].patchReport.engine}</dd>
              <dt>Precio anterior / corregido</dt>
              <dd>
                {campaign.entries[5].patchReport.before} /{" "}
                {campaign.entries[5].patchReport.after}
              </dd>
              <dt>Uso legítimo conservado</dt>
              <dd>
                Naranja: {campaign.entries[5].patchReport.legitimateProduct}
              </dd>
              <dt>Edición local tras recargar</dt>
              <dd>{campaign.entries[5].patchReport.localEditReverted}</dd>
            </dl>
            <ul>
              {campaign.entries[5].patchReport.checks.map((check) => (
                <li key={check}>{check}</li>
              ))}
            </ul>
          </section>
        )}
      {campaign.entries[6]?.completed && (
        <section className="panel">
          <LabAccess chapterNumber={7} />
        </section>
      )}
      {PATCH_CHAPTERS.filter((n) => n !== 5)
        .filter(
          (n) =>
            campaign.entries[n]?.patchReport &&
            matches(n, campaign.entries[n].patchReport!.checks.join(" ")) &&
            (!kindFilter || kindFilter === "observed"),
        )
        .map((n) => (
          <section className="panel" key={n}>
            <p className="eyebrow">EXPEDIENTE {n} · COMPARACIÓN CONSERVADA</p>
            <h2>Prueba positiva y negativa</h2>
            <p>{campaign.entries[n].patchReport!.scope}</p>
            <ul>
              {campaign.entries[n].patchReport!.checks.map((check) => (
                <li key={check}>{check}</li>
              ))}
            </ul>
            <small>{campaign.entries[n].patchReport!.engine}</small>
          </section>
        ))}
      <h2>Notas e hipótesis</h2>
      {!campaign.notes.length && (
        <p className="muted">
          Todavía no hay notas. Puedes guardarlas sin resolver un expediente.
        </p>
      )}
      {campaign.notes
        .filter(
          (note) =>
            matches(note.chapter, note.expected + " " + note.observed) &&
            (!kindFilter || kindFilter === note.kind),
        )
        .map((note) => (
          <NoteCard key={note.id} note={note} busy={busy} onAction={onAction} />
        ))}
    </>
  );
}

function NoteCard({
  note,
  busy,
  onAction,
}: {
  note: Note;
  busy: boolean;
  onAction: (path: string, body: unknown) => Promise<any>;
}) {
  const [editing, setEditing] = useState(false),
    [deleting, setDeleting] = useState(false);
  return (
    <article className="panel">
      <p className="eyebrow">
        EXPEDIENTE {note.chapter} ·{" "}
        {note.kind === "observed"
          ? "OBSERVADO"
          : note.kind === "hypothesis"
            ? "HIPÓTESIS"
            : "LIMITACIÓN"}
      </p>
      {note.historical&&<p className="muted">Nota histórica · partida {note.sourceCampaignId} · generación {note.sourceGeneration} · {note.at}</p>}
      {editing ? (
        <form
          onSubmit={async (event) => {
            event.preventDefault();
            const data = new FormData(event.currentTarget);
            if (
              await onAction(`/api/notes/${note.id}/update`, {
                expected: data.get("expected"),
                observed: data.get("observed"),
                kind: data.get("kind"),
              })
            )
              setEditing(false);
          }}
        >
          <label>
            Tipo de nota
            <select name="kind" defaultValue={note.kind}>
              <option value="observed">Observado</option>
              <option value="hypothesis">Hipótesis</option>
              <option value="limitation">Limitación</option>
            </select>
          </label>
          <label>
            Esperaba…
            <textarea
              name="expected"
              required
              maxLength={4000}
              defaultValue={note.expected}
            />
          </label>
          <label>
            He observado…
            <textarea
              name="observed"
              required
              maxLength={4000}
              defaultValue={note.observed}
            />
          </label>
          <button disabled={busy}>Guardar cambios</button>
          <button
            type="button"
            className="text-button"
            onClick={() => setEditing(false)}
          >
            Cancelar
          </button>
        </form>
      ) : (
        <>
          {note.expected && (
            <p>
              <strong>
                {note.kind === "limitation"
                  ? "Qué falta:"
                  : note.kind === "hypothesis"
                    ? "En qué me baso:"
                    : "Esperaba:"}
              </strong>{" "}
              {note.expected}
            </p>
          )}
          <p>
            <strong>
              {note.kind === "limitation"
                ? "Por qué no puedo concluir:"
                : note.kind === "hypothesis"
                  ? "Mi hipótesis:"
                  : "He observado:"}
            </strong>{" "}
            {note.observed}
          </p>
          <button
            className="text-button"
            disabled={busy}
            onClick={() => setEditing(true)}
          >
            Editar nota
          </button>
          <button
            className="text-button"
            disabled={busy}
            onClick={() => setDeleting((value) => !value)}
          >
            Eliminar nota…
          </button>
          {deleting && (
            <p className="notice">
              Se eliminará esta nota.{" "}
              <button
                className="secondary"
                disabled={busy}
                onClick={() =>
                  void onAction(`/api/notes/${note.id}/delete`, {})
                }
              >
                Confirmar eliminación
              </button>
            </p>
          )}
        </>
      )}
    </article>
  );
}

/** La pared del cuaderno enseña las mismas hojas que la pared del obrador en el barrio ilustrado. */
function WorkshopWall() {
  const [items,setItems]=useState<WallItemSummary[]|null>(null),[error,setError]=useState('');
  useEffect(()=>{api<WorldStateResponse>('/api/world').then(r=>setItems(r.summary.milestones.wallItems)).catch(e=>setError(e.message));},[]);
  return <details className="panel workshop-wall"><summary>La pared del obrador · lo que ya has comprobado{items?` (${items.length}/7)`:''}</summary><p>Cada hoja aparece con tu progreso real en las temporadas 2–6. Las copias de práctica conservan fallos para poder repasarlos.</p>{error&&<p role="alert">{error}</p>}{items&&!items.length&&<p className="empty-note">Todavía no hay hojas colgadas. El equipo cuelga una cada vez que superas un hito de las temporadas 2–6.</p>}{items?.map(w=><article key={w.id}><h2>{w.title}</h2><p className="muted">Temporada {w.season} · la colgó {w.author}</p><p>{w.caption}</p></article>)}</details>;
}

function SeasonPages({query}:{query:string}) {
  const [seasons,setSeasons]=useState<any[]|null>(null),[error,setError]=useState('');
  useEffect(()=>{api('/api/notebook/seasons').then(r=>setSeasons(r.seasons)).catch(e=>setError(e.message));},[]);
  const all=(seasons??[]).flatMap(s=>s.notes.map((n:any)=>({...n,season:s.number})));
  const shown=all.filter((n:any)=>JSON.stringify(n).toLocaleLowerCase('es').includes(query.toLocaleLowerCase('es')));
  return <section className="panel"><h2>Notas de las temporadas 2–6</h2>{error&&<p role="alert">{error}</p>}{seasons&&!all.length&&<p className="empty-note">Aún no hay notas de campo. Cada nivel de las temporadas 2–6 tiene un apartado opcional «Escribir o editar mis notas»; lo que apuntes allí aparecerá aquí.</p>}{all.length>0&&!shown.length&&<p className="empty-note">Ninguna nota de las temporadas 2–6 contiene «{query}».</p>}{shown.map((n:any)=><article className="field-note" key={n.season+'-'+n.id}><h3><a href={n.href}>T{n.season} · Nivel {n.id} · {n.title}</a></h3><p className="muted">{n.historical?'Historial recuperado':'Esta partida'} · {n.completed?'Resuelto':'En curso'}{n.at?' · '+n.at:''}</p>{n.takeaway&&<p><strong>Qué vi:</strong> {n.takeaway}</p>}{n.cause&&<p><strong>Por qué:</strong> {n.cause}</p>}{n.transfer&&<p><strong>Fuera de aquí:</strong> {n.transfer}</p>}{n.everyday&&<p>{n.everyday}</p>}<a href={n.href}>Volver y editar mis notas</a></article>)}</section>;
}

