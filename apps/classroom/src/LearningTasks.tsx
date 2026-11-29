import { useEffect, useState } from "react";
import {useDraft} from "./useDraft";
import { api } from "./api";
import type { ReviewTask, PreparationTask } from "../../../shared/types";
interface ReviewRequestItem {
  id: string;
  label: string;
  status?: number;
  identity?: string;
  orderId?: number;
}

export function TransferReview({
  task,
  draftScope,
  number,
  busy,
  done,
  error,
  fieldErrors,
  onSubmit,
}: {
  task: ReviewTask;
  draftScope:string;
  number: number;
  busy: boolean;
  done: boolean;
  error: string;
  fieldErrors: Record<string, string>;
  onSubmit: (body: unknown) => Promise<any>;
}) {
  const [requests, setRequests] = useState<ReviewRequestItem[]>([]),[loadError,setLoadError]=useState("");
  const [requestRef,setRequestRef]=useDraft(draftScope+'/ref','',v=>typeof v==='string');
  const [answer,setAnswer]=useDraft(draftScope+'/answer','',v=>typeof v==='string'&&task.choices.some(c=>c.id===v));
  const [fields,setFields]=useDraft<Record<string,string>>(draftScope+'/fields',{},v=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.values(v).every(x=>typeof x==='string'&&x.length<=4000));
  async function refresh() {
    try {
      setRequests(await api<ReviewRequestItem[]>(`/api/chapters/${number}/review/requests`));
      setLoadError("");
    } catch (error) {
      setLoadError((error as Error).message);
    }
  }
  useEffect(() => {
    let live = true;
    const sync = () => {
      api<ReviewRequestItem[]>(`/api/chapters/${number}/review/requests`)
        .then((result) => {
          if (live) {
            setRequests(result);
            setLoadError("");
          }
        })
        .catch((error) => {
          if (live) setLoadError(error.message);
        });
    };
    const wake = () => {
      if (!document.hidden) sync();
    };
    sync();
    window.addEventListener("focus", wake);
    document.addEventListener("visibilitychange", wake);
    return () => {
      live = false;
      window.removeEventListener("focus", wake);
      document.removeEventListener("visibilitychange", wake);
    };
  }, [number]);
  const brunoOwnIndex = requests.findIndex(
    (r) => r.identity === "Bruno" && r.orderId === 204 && r.status === 200,
  );
  const brunoForeignIndex =
    brunoOwnIndex >= 0
      ? requests.findIndex(
          (r, idx) =>
            idx > brunoOwnIndex &&
            r.identity === "Bruno" &&
            r.orderId === 203 &&
            r.status === 200,
        )
      : -1;
  const anonDeniedIndex =
    brunoForeignIndex >= 0
      ? requests.findIndex(
          (r, idx) =>
            idx > brunoForeignIndex &&
            r.identity === "anonymous" &&
            r.orderId === 203 &&
            r.status === 401,
        )
      : -1;
  return (
    <section className="transfer-review">
      <h3>{task.title}</h3>
      <p>{task.brief}</p>
      {number === 10 && (
        <div className="review-progress-box" aria-label="Comprobaciones registradas para este repaso">
          <h4>Qué llevamos registrado en esta copia</h4>
          <ul className="review-progress-list">
            <li className={brunoForeignIndex >= 0 ? "done" : undefined}>
              {brunoForeignIndex >= 0 ? "✓" : "○"} Con sesión de Bruno: abrir su pedido 204 y luego intentar el 203 de Alba
            </li>
            <li className={anonDeniedIndex >= 0 ? "done" : undefined}>
              {anonDeniedIndex >= 0 ? "✓" : "○"} Cerrar sesión y volver a pedir el 203 recibiendo rechazo 401
            </li>
          </ul>
        </div>
      )}
      <p className="muted">
        Decide tú el recorrido. Si necesitas una pista, puedes pedirla; quedará
        registrada como ayuda utilizada, sin penalización automática.
      </p>
      <button
        type="button"
        className="secondary"
        disabled={busy}
        onClick={() => void refresh()}
      >
        Actualizar pruebas del repaso
      </button>
      {loadError && <p role="alert">{loadError}</p>}
      <form
        onSubmit={async (event) => {
          event.preventDefault();
          await onSubmit({ requestRef, answer, fields });
        }}
      >
        <label>
          {task.requestLabel}
          <select
            data-review-field="requestRef"
            value={requestRef}
            onChange={(event) => setRequestRef(event.target.value)}
            required
            aria-invalid={!!fieldErrors.requestRef}
          >
            <option value="">Elige una petición real…</option>
            {requests.map((request) => (
              <option key={request.id} value={request.id}>
                {request.label}
              </option>
            ))}
          </select>
          {fieldErrors.requestRef && (
            <small className="field-error">{fieldErrors.requestRef}</small>
          )}
        </label>
        {requestRef && (
          <p className="code-wrap">
            {requests.find((request) => request.id === requestRef)?.label}
          </p>
        )}
        {task.fields.map(([key, label]) => (
          <label key={key}>
            {label}
            <input
              data-review-field={key}
              inputMode="decimal"
              value={fields[key] ?? ""}
              onChange={(event) =>
                setFields((old) => ({ ...old, [key]: event.target.value }))
              }
              required
              aria-invalid={!!fieldErrors[key]}
            />
            {fieldErrors[key] && (
              <small className="field-error">{fieldErrors[key]}</small>
            )}
          </label>
        ))}
        <fieldset disabled={busy}>
          <legend>{task.question}</legend>
          {task.choices.map((choice) => (
            <label className="radio" key={choice.id}>
              <input
                type="radio"
                name="review-answer"
                checked={answer === choice.id}
                value={choice.id}
                onChange={() => setAnswer(choice.id)}
                required
              />
              {choice.text}
            </label>
          ))}
          {fieldErrors.answer && (
            <p className="field-error">{fieldErrors.answer}</p>
          )}
          <button disabled={busy}>
            {busy ? "Contrastando repaso…" : "Comprobar repaso"}
          </button>
        </fieldset>
      </form>
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      {done && (
        <p role="status" className="success">
          Repaso contrastado con una prueba nueva.
        </p>
      )}
    </section>
  );
}
export function Preparation({
  task,
  draftScope,
  busy,
  error,
  fieldErrors,
  onSubmit,
}: {
  task: PreparationTask;
  draftScope:string;
  busy: boolean;
  error: string;
  fieldErrors: Record<string, string>;
  onSubmit: (body: unknown) => Promise<any>;
}) {
  const [answers, setAnswers] = useDraft<Record<string, string>>(draftScope+'/preparation',{},v=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.values(v).every(x=>typeof x==='string')); 
  return (
    <section className="panel preparation">
      <h3>{task.title}</h3>
      <p>{task.brief}</p>
      <pre className="practice-code">{task.code}</pre>
      <form
        onSubmit={async (event) => {
          event.preventDefault();
          await onSubmit({ answers });
        }}
      >
        {task.questions.map((question) => (
          <fieldset key={question.id} disabled={busy}>
            <legend>{question.prompt}</legend>
            {question.choices.map((choice) => (
              <label className="radio" key={choice.id}>
                <input
                  type="radio"
                  name={"preparation-" + question.id}
                  value={choice.id}
                  checked={answers[question.id] === choice.id}
                  onChange={() =>
                    setAnswers((old) => ({ ...old, [question.id]: choice.id }))
                  }
                  required
                />
                {choice.text}
              </label>
            ))}
            {fieldErrors[question.id] && (
              <p className="field-error">{fieldErrors[question.id]}</p>
            )}
          </fieldset>
        ))}
        <button disabled={busy}>Comprobar lectura del ejemplo</button>
      </form>
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
    </section>
  );
}
