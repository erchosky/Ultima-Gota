import { useEffect, useState } from "react";
import { api } from "./api";
type Criterion = { id: string; title: string; anchors: string[] };
type Pupil = {
  owner: string;
  alias: string;
  logging: boolean;
  seasons?: {number:number;completed:number;levels:{level:number;hints:number;completed:boolean;actions:number;rejected:number;technicalErrors:number;stuck:number}[]}[];
  chapters: {
    chapter: number;
    completed: boolean;
    hints: number[];
    attempts: number;
    rejected: number;
    technicalErrors: number;
    stuck: number;
    grades: { current: boolean }[];
  }[];
};
type Work = {
  alias: string;
  chapter: number;
  evidence: {
    id: string;
    historical: boolean;
    expected: string;
    observed: string;
    requestCount: number;
    identity: string;
    resource: string;
    requestRefs: string[];
    fields: { label: string; value: string }[];
  } | null;
  review: { checks: string[] } | null;
  grades: {
    scores: Record<string, number | null>;
    feedback: string;
    current: boolean;
  }[];
  activity: { kind: string; detail: { status?: number }; at: string }[];
  rubric: Criterion[];
};
export function ProfessorDashboard() {
  const [groups, setGroups] = useState<{ id: string; name: string }[]>([]),
    [selected, setSelected] = useState(""),
    [students, setStudents] = useState<Pupil[]>([]),
    [owner, setOwner] = useState(""),
    [chapter, setChapter] = useState(1),
    [work, setWork] = useState<Work | null>(null),
    [scores, setScores] = useState<Record<string, number | null>>({}),
    [feedback, setFeedback] = useState(""),
    [code, setCode] = useState(""),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false),
    [revision, setRevision] = useState(0);
  useEffect(() => {
    let live = true;
    api<{ groups: { id: string; name: string }[] }>("/api/professor/groups")
      .then((r) => {
        if (live) setGroups(r.groups);
      })
      .catch((e) => {
        if (live) setMessage(e.message);
      });
    return () => {
      live = false;
    };
  }, [revision]);
  useEffect(() => {
    setStudents([]);
    setOwner("");
    if (!selected) return;
    let live = true;
    api<{ students: Pupil[] }>(`/api/professor/groups/${selected}`)
      .then((r) => {
        if (live) setStudents(r.students);
      })
      .catch((e) => {
        if (live) setMessage(e.message);
      });
    return () => {
      live = false;
    };
  }, [selected, revision]);
  useEffect(() => {
    setWork(null);
    setScores({});
    setFeedback("");
    if (!selected || !owner) return;
    let live = true;
    api<Work>(
      `/api/professor/groups/${selected}/students/${owner}/chapters/${chapter}`,
    )
      .then((r) => {
        if (!live) return;
        setWork(r);
        const grade = r.grades.find((g) => g.current);
        setScores(grade?.scores ?? {});
        setFeedback(grade?.feedback ?? "");
      })
      .catch((e) => {
        if (live) setMessage(e.message);
      });
    return () => {
      live = false;
    };
  }, [selected, owner, chapter]);
  async function create(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = new FormData(event.currentTarget).get("name");
    setBusy(true);
    try {
      const r = await api("/api/professor/groups", { name });
      setCode(r.code);
      setSelected(r.id);
      setRevision((v) => v + 1);
      setMessage(r.message);
    } catch (e) {
      setMessage((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function save(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    try {
      const r = await api(
        `/api/professor/groups/${selected}/students/${owner}/chapters/${chapter}/rubric`,
        { evidenceId: work?.evidence?.id, scores, feedback },
      );
      setMessage(r.message);
    } catch (e) {
      setMessage((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="panel">
      <h2>Grupos y seguimiento</h2>
      <p>
        Cada grupo reúne perfiles de navegador de este laboratorio local. Solo
        aparecen quienes se han incorporado con tu código. Los intentos se
        cuentan desde que activaron el registro; no son una nota de comprensión.
      </p>
      <form onSubmit={create}>
        <label>
          Nombre del grupo
          <input name="name" required maxLength={80} />
        </label>
        <button disabled={busy}>Crear grupo</button>
      </form>
      {code && (
        <p className="notice">
          Código para incorporarse: <strong data-group-code>{code}</strong>.
          Guárdalo; puedes renovarlo cuando quieras.
        </p>
      )}
      <label>
        Grupo que reviso
        <select
          value={selected}
          onChange={(e) => {
            setSelected(e.target.value);
            setCode("");
          }}
        >
          <option value="">Elige un grupo</option>
          {groups.map((g) => (
            <option key={g.id} value={g.id}>
              {g.name}
            </option>
          ))}
        </select>
      </label>
      {selected && (
        <>
          <div className="dialog-actions">
            <button
              className="secondary"
              disabled={busy}
              onClick={() => setRevision((v) => v + 1)}
            >
              Actualizar progreso
            </button>
            <a
              href={`/api/professor/groups/${selected}/export?format=csv`}
              download
            >
              Exportar CSV
            </a>
            <a href={`/api/professor/groups/${selected}/export`} download>
              Exportar JSON
            </a>
            <button
              className="text-button"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                try {
                  const r = await api(
                    `/api/professor/groups/${selected}/invite`,
                    {},
                  );
                  setCode(r.code);
                  setMessage(r.message);
                } catch (e) {
                  setMessage((e as Error).message);
                } finally {
                  setBusy(false);
                }
              }}
            >
              Renovar código
            </button>
          </div>
          {!students.length ? (
            <p>Aún no se ha incorporado ningún alumno.</p>
          ) : (
            <div className="table-scroll">
              <table>
                <caption>Progreso de los alumnos</caption>
                <thead>
                  <tr>
                    <th>Alumno</th>
                    <th>Completados</th>
                    <th>Pistas</th>
                    <th>Intentos / rechazos</th>
                    <th>Atascos / errores técnicos</th>
                    <th>Trabajo</th>
                  </tr>
                </thead>
                <tbody>
                  {students.map((p) => (
                    <tr key={p.owner}>
                      <th scope="row">
                        {p.alias}
                        <small>
                          {p.logging ? "Registro activo" : "Registro detenido"}
                        </small>
                      </th>
                      <td>T1: {p.chapters.filter((c) => c.completed).length}/20{p.seasons?.map(s=><details key={s.number}><summary>T{s.number}: {s.completed} misiones</summary><ul>{s.levels.map(l=><li key={l.level}>Nivel {l.level} · {l.completed?'resuelto':'en curso'} · ayudas {l.hints} · acciones {l.actions} · rechazos {l.rejected} · errores técnicos {l.technicalErrors} · atascos {l.stuck}</li>)}</ul></details>)}</td>
                      <td>
                        {p.chapters.reduce((a, c) => a + c.hints.length, 0)}
                      </td>
                      <td>
                        {p.chapters.reduce((a, c) => a + c.attempts, 0)} /{" "}
                        {p.chapters.reduce((a, c) => a + c.rejected, 0)}
                      </td>
                      <td>
                        {p.chapters.reduce((a, c) => a + c.stuck, 0)} /{" "}
                        {p.chapters.reduce((a, c) => a + c.technicalErrors, 0)}
                      </td>
                      <td>
                        <button
                          className="secondary"
                          onClick={() => setOwner(p.owner)}
                        >
                          Revisar {p.alias}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <label>
            Expediente que valoro
            <select
              value={chapter}
              onChange={(e) => setChapter(Number(e.target.value))}
            >
              {Array.from({ length: 20 }, (_, i) => (
                <option value={i + 1} key={i + 1}>
                  {i + 1}
                </option>
              ))}
            </select>
          </label>
          {work && (
            <article className="teacher-work">
              <h3>
                {work.alias} · Expediente {work.chapter}
              </h3>
              {work.evidence ? (
                <>
                  {work.evidence.expected && (
                    <p>
                      <strong>Esperaba:</strong> {work.evidence.expected}
                    </p>
                  )}
                  <p>
                    <strong>Observó:</strong> {work.evidence.observed}
                  </p>
                  <p>
                    {work.evidence.requestCount} referencias contrastadas ·
                    identidad: {work.evidence.identity}
                  </p>
                  <details>
                    <summary>Datos y referencias de la prueba</summary>
                    <p className="code-wrap">{work.evidence.resource}</p>
                    <dl>
                      {work.evidence.fields.map((f) => (
                        <div key={f.label}>
                          <dt>{f.label}</dt>
                          <dd className="code-wrap">{f.value}</dd>
                        </div>
                      ))}
                    </dl>
                    <ol>
                      {work.evidence.requestRefs.map((ref) => (
                        <li className="code-wrap" key={ref}>
                          {ref}
                        </li>
                      ))}
                    </ol>
                  </details>
                  {work.review && (
                    <ul>
                      {work.review.checks.map((c) => (
                        <li key={c}>{c}</li>
                      ))}
                    </ul>
                  )}
                  <form onSubmit={save}>
                    {work.rubric.map((criterion) => (
                      <div key={criterion.id}>
                        <label htmlFor={"rubric-" + criterion.id}>
                          {criterion.title}
                        </label>
                        <select
                          id={"rubric-" + criterion.id}
                          value={scores[criterion.id] ?? ""}
                          onChange={(e) =>
                            setScores((old) => ({
                              ...old,
                              [criterion.id]:
                                e.target.value === ""
                                  ? null
                                  : Number(e.target.value),
                            }))
                          }
                          disabled={busy || work.evidence!.historical}
                        >
                          <option value="">Sin observar todavía</option>
                          {criterion.anchors.map((anchor, i) => (
                            <option key={i} value={i}>
                              {i} · {anchor}
                            </option>
                          ))}
                        </select>
                      </div>
                    ))}
                    <label>
                      Comentario del profesor
                      <textarea
                        value={feedback}
                        onChange={(e) => setFeedback(e.target.value)}
                        required
                        maxLength={2000}
                      />
                    </label>
                    <button disabled={busy || work.evidence.historical}>
                      Guardar rúbrica
                    </button>
                    {work.evidence.historical && (
                      <p>
                        Esta evidencia es histórica. Abre una ejecución nueva
                        para valorar una prueba actual.
                      </p>
                    )}
                  </form>
                </>
              ) : (
                <p>Aún no ha contrastado una evidencia en este expediente.</p>
              )}
              <details>
                <summary>Acciones registradas en este expediente</summary>
                <ul>
                  {work.activity.map((e, i) => (
                    <li key={i}>
                      {new Date(e.at).toLocaleString("es-ES")} · {e.kind}
                      {e.detail.status ? " · HTTP " + e.detail.status : ""}
                    </li>
                  ))}
                </ul>
              </details>
            </article>
          )}
        </>
      )}
      {message && <p role="status">{message}</p>}
    </section>
  );
}
