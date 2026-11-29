import {useDraft} from "./useDraft";
import { useEffect, useRef, useState } from "react";
import { api } from "./api";
import type { ChapterLayout, ChapterObservation } from "../../../shared/types";
const INTRO_BY_ACT: Record<number, { title: string; text: string }> = {
  1: {
    title: "Cuéntale al equipo lo que viste",
    text: "Anota el dato real que encontraste en tu copia para que Sam, Vera o Mara puedan comprobar el caso sin adivinar.",
  },
  2: {
    title: "Trae números y pruebas del mostrador",
    text: "Guarda los importes, cupones o respuestas reales que devolvió la copia: no valen suposiciones ni datos copiados de memoria.",
  },
  3: {
    title: "Acota qué dejó pasar la tienda",
    text: "Escribe qué enlace, cuenta o ruta respondió de verdad en esta prueba; puedes equivocarte y reintentar las veces que haga falta.",
  },
  4: {
    title: "Deja el parte listo antes de la campaña",
    text: "Documenta el comportamiento exacto que devolvió el servidor en esta copia para contrastar la solución sin romper el reparto.",
  },
};
export function EvidenceForm({
  number,
  draftScope,
  active,
  layout,
  help,
  observedExample,
  checkpoint,
  onCheckpoint,
  prediction,
  busy,
  error,
  fieldErrors,
  demonstrated,
  needsPatch,
  hideIntro,
  submitLabel,
  compactNotes,
  observation,
  onSubmit,
}: {
  number: number;
  draftScope:string;
  active: boolean;
  layout: ChapterLayout;
  help?: Record<string, string>;
  observedExample?: string;
  checkpoint?: {
    runId: string;
    at: string;
    values: Record<string, string | number>;
  };
  onCheckpoint: (fields: Record<string, string | number>) => Promise<any>;
  prediction: string;
  busy: boolean;
  error: string;
  fieldErrors: Record<string, string>;
  demonstrated: boolean;
  needsPatch: boolean;
  hideIntro?: boolean;
  submitLabel?: string;
  compactNotes?: boolean;
  observation?: ChapterObservation | null;
  onSubmit: (body: unknown) => Promise<void>;
}) {
  const isAuto = !!layout.autoDetect;
  const definitions = layout.evidenceFields,
    groups = layout.evidenceGroups;
  const [group, setGroup] = useState(checkpoint ? 1 : 0);
  const requestKind = definitions.find(
    (field) => field[2] === "request",
  )?.[3]?.[0];
  const [showSecret, setShowSecret] = useState(false);
  const [fields, setFields] = useDraft<Record<string,string|number>>(draftScope+"/fields",checkpoint?.values??{},value=>value&&typeof value==='object'&&!Array.isArray(value));
  const [expected, setExpected] = useDraft(draftScope+"/expected",prediction,value=>typeof value==='string'),
    [observed, setObserved] = useDraft(draftScope+"/observed","",value=>typeof value==='string');
  const [requests, setRequests] = useState<
      {
        id: string;
        method: string;
        resource: string;
        status: number;
        identity: string;
        at: string;
        kind: string;
      }[]
    >([]),
    [requestsError, setRequestsError] = useState("");
  useEffect(() => {
    if (!requestKind || !active) return;
    let live = true,
      inFlight = false,
      timer: ReturnType<typeof setTimeout> | undefined;
    async function refresh() {
      if (!live || document.hidden || inFlight) return;
      inFlight = true;
      try {
        const result = await api<any[]>(`/api/chapters/${number}/requests`);
        if (live) {
          setRequests(result);
          setRequestsError("");
        }
      } catch {
        if (live)
          setRequestsError(
            "Aún no podemos consultar las referencias. Comprueba que la copia está preparada.",
          );
      } finally {
        inFlight = false;
        if (live && !document.hidden) timer = setTimeout(refresh, 3000);
      }
    }
    function wake() {
      clearTimeout(timer);
      void refresh();
    }
    document.addEventListener("visibilitychange", wake);
    window.addEventListener("focus", wake);
    void refresh();
    return () => {
      live = false;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", wake);
      window.removeEventListener("focus", wake);
    };
  }, [number, requestKind, active]);
  const canPeekRequests =
    !requestKind &&
    definitions.some(([key]) => ["resource", "method"].includes(key));
  const [peeked, setPeeked] = useState<
    { id: string; method: string; resource: string; status: number; identity: string }[]
  >([]);
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (!Object.keys(fieldErrors).length) return;
    const field = form.current?.querySelector<HTMLElement>(
      '[aria-invalid="true"]',
    );
    field?.focus();
    field?.scrollIntoView({ block: "nearest" });
  }, [fieldErrors]);
  return (
    <form
      ref={form}
      onSubmit={async (event) => {
        event.preventDefault();
        if (isAuto) {
          await onSubmit({ autoDetected: true, expected, observed });
          return;
        }
        await onSubmit({ fields, expected, observed });
      }}
    >
      {!hideIntro && !isAuto && (
        <div className="evidence-intro">
          <h3>{(INTRO_BY_ACT[Math.ceil(number / 5)] ?? INTRO_BY_ACT[1]).title}</h3>
          <p>{(INTRO_BY_ACT[Math.ceil(number / 5)] ?? INTRO_BY_ACT[1]).text}</p>
        </div>
      )}
      {!isAuto && layout.evidenceIntro && <p className="notice">{layout.evidenceIntro}</p>}
      {!isAuto && requestKind && requestsError && <p className="muted">{requestsError}</p>}
      {!isAuto && canPeekRequests && (
        <div className="peek-requests">
          <button
            type="button"
            className="secondary"
            disabled={busy}
            onClick={async () => {
              try {
                const list = await api<any[]>(`/api/chapters/${number}/requests`);
                setPeeked(list.slice(-6).reverse());
                setRequestsError("");
              } catch {
                setRequestsError("Abre y usa primero tu copia de la tienda.");
              }
            }}
          >
            Ver qué peticiones acaba de hacer la tienda
          </button>
          {peeked.length > 0 && (
            <ul className="peek-list">
              {peeked.map((req) => (
                <li key={req.id}>
                  <code>{req.method} {req.resource}</code> · {req.status} ({req.identity})
                  <button
                    type="button"
                    className="text-button"
                    onClick={() =>
                      setFields((old) => ({
                        ...old,
                        ...(definitions.some(([k]) => k === "method") ? { method: req.method } : {}),
                        ...(definitions.some(([k]) => k === "resource") ? { resource: req.resource } : {}),
                      }))
                    }
                  >
                    Rellenar con esta
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      {!isAuto && groups && (
        <>
          <h3>{groups[group].title}</h3>
          <p className="muted">
            Bloque {group + 1} de {groups.length}.{" "}
            {group === 0
              ? "Comprueba estas tres situaciones antes de pasar al siguiente bloque."
              : "Conservamos los resultados del bloque anterior."}
          </p>
        </>
      )}
      {!isAuto && (
        <div className="form-grid">
          {definitions
            .filter((field) => !groups || groups[group].fields.includes(field[0]))
            .map(([key, label, kind, options]) => {
            const money = key.endsWith("Cents"),
              fieldError = fieldErrors[key];
            const id = `evidence-${key}`,
              description = id + "-description";
            return (
              <div className="evidence-field" key={key}>
                <label htmlFor={id}>
                  {label}
                  {(number === 11 &&
                    ["requestOne", "requestTwo"].includes(key)) ||
                  (number === 19 && key === "requestRef") ? (
                    <select
                      id={id}
                      name={key}
                      data-field={key}
                      required
                      value={fields[key] ?? ""}
                      aria-invalid={!!fieldError}
                      aria-describedby={fieldError ? description : undefined}
                      onChange={(event) =>
                        setFields((old) => ({
                          ...old,
                          [key]: event.target.value,
                        }))
                      }
                    >
                      <option value="">
                        Selecciona una consulta registrada…
                      </option>
                      {requests
                        .filter((request) => request.kind === options?.[0])
                        .map((request, index) => (
                          <option key={request.id} value={request.id}>
                            {index + 1} · {request.method} {request.resource} ·{" "}
                            {request.identity} ·{" "}
                            {new Date(request.at).toLocaleTimeString("es-ES")}
                          </option>
                        ))}
                    </select>
                  ) : kind === "choice" ? (
                    <select
                      id={id}
                      name={key}
                      data-field={key}
                      required
                      value={fields[key] ?? ""}
                      aria-invalid={!!fieldError}
                      aria-describedby={fieldError ? description : undefined}
                      onChange={(event) =>
                        setFields((old) => ({
                          ...old,
                          [key]: event.target.value,
                        }))
                      }
                    >
                      <option value="">Selecciona lo observado…</option>
                      {options!.map((option) => {
                        const [value, text] = option.split("|");
                        return (
                          <option key={value} value={value}>
                            {text}
                          </option>
                        );
                      })}
                    </select>
                  ) : (
                    <input
                      id={id}
                      name={key}
                      aria-label={kind === "secret" ? label : undefined}
                      data-field={key}
                      type={
                        money
                          ? "text"
                          : kind === true
                            ? "number"
                            : kind === "secret"
                              ? showSecret
                                ? "text"
                                : "password"
                              : "text"
                      }
                      inputMode={money ? "decimal" : undefined}
                      step={key === "quantity" ? "any" : undefined}
                      autoComplete={kind === "secret" ? "off" : undefined}
                      required
                      maxLength={key === "steps" ? 1000 : 300}
                      placeholder={
                        money
                          ? "p. ej. 180 o 1,80 €"
                          : key === "method"
                            ? "p. ej. GET"
                            : undefined
                      }
                      value={fields[key] ?? ""}
                      aria-invalid={!!fieldError}
                      aria-describedby={
                        fieldError
                          ? description
                          : money
                            ? description
                            : undefined
                      }
                      onChange={(event) =>
                        setFields((old) => ({
                          ...old,
                          [key]:
                            kind === true && !money && event.target.value !== ""
                              ? Number(event.target.value)
                              : event.target.value,
                        }))
                      }
                    />
                  )}
                  {fieldError ? (
                    <small id={description} className="field-error">
                      {fieldError}
                    </small>
                  ) : money ? (
                    <small id={description}>
                      Entero sin símbolo = céntimos; decimal o € = euros.
                    </small>
                  ) : number === 1 && key === "name" ? (
                    <small>
                      Anota el nombre completo; puedes usar mayúsculas o
                      minúsculas.
                    </small>
                  ) : null}
                </label>
                {help?.[key] && (
                  <p className="field-help">
                    <span>¿Dónde lo encuentro?</span> {help[key]}
                  </p>
                )}
                {kind === "secret" && (
                  <button
                    type="button"
                    className="text-button"
                    aria-pressed={showSecret}
                    onClick={() => setShowSecret((value) => !value)}
                  >
                    {showSecret
                      ? "Ocultar contraseña ficticia"
                      : "Mostrar contraseña ficticia"}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
      {!isAuto && groups && group === 0 ? (
        <>
          <button
            type="button"
            disabled={busy}
            onClick={async () => {
              if (await onCheckpoint(fields)) setGroup(1);
            }}
          >
            Comprobar bloque de acceso
          </button>
          {error && (
            <p role="alert" className="error">
              {error}
            </p>
          )}
        </>
      ) : (
        <>
          {compactNotes ? (
            <details className="caso-restart-details">
              <summary>Añadir una nota personal en mi cuaderno (opcional)</summary>
              <div className="form-grid optional-notes-grid compact-notes">
                <label>
                  <span>Qué viste o apuntaste</span>
                  <textarea
                    name="observed"
                    rows={1}
                    maxLength={4000}
                    value={observed}
                    onChange={(event) => setObserved(event.target.value)}
                    placeholder={
                      observedExample
                        ? `Ej.: «${observedExample}» (opcional)`
                        : "Anota lo que quieras conservar en el cuaderno (opcional)."
                    }
                  />
                </label>
                <label className="optional-prediction">
                  <span>Idea previa (opcional)</span>
                  <textarea
                    name="expected"
                    rows={1}
                    maxLength={4000}
                    value={expected}
                    onChange={(event) => setExpected(event.target.value)}
                    placeholder="Lo que esperabas encontrar (opcional)"
                  />
                </label>
              </div>
            </details>
          ) : (
            <div className="form-grid optional-notes-grid">
              <label>
                <span>
                  He observado… <span className="muted">(opcional · para tu cuaderno)</span>
                </span>
                <textarea
                  name="observed"
                  rows={2}
                  maxLength={4000}
                  value={observed}
                  onChange={(event) => setObserved(event.target.value)}
                  placeholder={
                    observedExample
                      ? `Ej.: «${observedExample}» (opcional)`
                      : "Anota qué viste si quieres recordarlo (opcional)."
                  }
                />
              </label>
              <label className="optional-prediction">
                <span>
                  Esperaba… <span className="muted">(opcional{prediction.trim() ? " · ya trae tu nota" : ""})</span>
                </span>
                <textarea
                  name="expected"
                  rows={2}
                  maxLength={4000}
                  value={expected}
                  onChange={(event) => setExpected(event.target.value)}
                  placeholder="Idea previa antes de abrir (opcional)"
                />
              </label>
            </div>
          )}
          <div className="evidence-actions-row">
            {isAuto && !observation?.ready ? (
              <p className="muted">
                Completa primero lo que te pide el equipo arriba en la tienda; en cuanto se registre, aquí aparecerá el botón para confirmarlo.
              </p>
            ) : (
              <button
                className={isAuto ? "primary-cta-btn" : undefined}
                disabled={busy}
                type="submit"
              >
                {busy
                  ? "Comprobando con la tienda…"
                  : (submitLabel ?? (isAuto ? "Confirmar hallazgo con el equipo" : "Comprobar mi prueba"))}
              </button>
            )}
          </div>
          {error && (
            <p role="alert" className="error evidence-feedback">
              {error}
            </p>
          )}
          {!error && demonstrated && (
            <p role="status" className="success evidence-feedback">
              {needsPatch
                ? "Evidencia contrastada. Toca el repaso y el arreglo."
                : "Contrastado con la tienda. Mira la respuesta del equipo arriba o abajo."}
            </p>
          )}
        </>
      )}
    </form>
  );
}
