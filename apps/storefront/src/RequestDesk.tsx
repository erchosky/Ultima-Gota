import {readResponse} from "./read-response";
import { useEffect, useState } from "react";
import {
  history,
  labRequest,
  templates,
  type RequestTemplate,
  type ObservedRequest,
} from "./requests";
/** Si la respuesta es JSON, se enseña con sangría para poder leerla; si no, tal cual llegó. */
function pretty(text: string) {
  try {
    const value = JSON.parse(text);
    return value && typeof value === "object" ? JSON.stringify(value, null, 2) : text;
  } catch {
    return text;
  }
}
export function RequestDesk({ context }: { context: any }) {
  const choices = templates(context),
    draftKey = "ug-request-drafts/" + context.copyId;
  const [drafts, setDrafts] = useState<Record<string, string>>(() => {
      try {
        return JSON.parse(sessionStorage.getItem(draftKey) ?? "{}");
      } catch {
        return {};
      }
    }),
    [selected, setSelected] = useState(0),
    [method, setMethod] = useState(choices[0].method),
    [path, setPath] = useState(choices[0].path),
    [records, setRecords] = useState<ObservedRequest[]>(() =>
      history(context.copyId),
    ),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState(""),
    [error, setError] = useState(""),
    [identity, setIdentity] = useState("Sin consultar");
  const body = drafts[selected] ?? choices[selected].body;
  useEffect(() => {
    let live = true;
    fetch("/api/me", { headers: { "X-UG-Copy": context.copyId } })
      .then(async (response) =>
        response.ok ? (await readResponse(response)).name : "Sin sesión de cuenta",
      )
      .then((value) => {
        if (live) setIdentity(value);
      })
      .catch(() => {
        if (live) setIdentity("No disponible");
      });
    return () => {
      live = false;
    };
  }, [context.copyId]);
  function changeBody(value: string) {
    setDrafts((old) => {
      const next = { ...old, [selected]: value };
      sessionStorage.setItem(draftKey, JSON.stringify(next));
      return next;
    });
  }
  async function send(request: RequestTemplate) {
    setBusy(true);
    setMessage("");
    setError("");
    try {
      await labRequest(context.copyId, context.chapter, request,choices);
      setRecords(history(context.copyId));
      setMessage(
        "Petición enviada. Compara la respuesta y su referencia nueva.",
      );
    } catch (error) {
      setError((error as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="request-desk">
      <p className="eyebrow">MESA DE PETICIONES · SOLO ESTE LABORATORIO</p>
      <h1>Probar una petición</h1>
      <p className="lead">
        Dirección, método y cuerpo se separan para observar qué envía el
        navegador.
      </p>
      <p className="notice">
        Última identidad consultada: <strong>{identity}</strong>.{" "}
        <a href="/mi-cuenta">Comprobar o cambiar de cuenta</a>.{" "}
        {context.controls === "corrected"
          ? "Copia corregida propuesta."
          : context.chapter === 15
            ? "Copia de práctica anterior a la corrección."
            : ""}
      </p>
      <div className="panel">
        <label>
          Petición preparada
          <select
            value={selected}
            onChange={(event) => {
              const index = Number(event.target.value);
              setSelected(index);
              setPath(choices[index].path);
              setMethod(choices[index].method);
              setError("");
            }}
          >
            {choices.map((template, index) => (
              <option key={template.method + template.path} value={index}>
                {template.method} {template.path}
              </option>
            ))}
          </select>
        </label>
        <div className="form-grid">
          <label>
            Método de envío
            <select
              value={method}
              onChange={(event) => setMethod(event.target.value)}
            >
              {[...new Set(choices.map((template) => template.method))].map(
                (value) => (
                  <option key={value}>{value}</option>
                ),
              )}
            </select>
          </label>
          <label>
            Dirección de API para enviar
            <input
              value={path}
              onChange={(event) => setPath(event.target.value)}
              maxLength={400}
            />
          </label>
        </div>
        <p className="muted">
          Puedes editar las rutas de API y los parámetros de este expediente. La
          Mesa no envía peticiones fuera de esta tienda. Cada petición preparada
          conserva su propio borrador de cuerpo.
        </p>
        {method !== "GET" ? (
          <label>
            Cuerpo JSON
            <textarea
              className="json-editor"
              spellCheck={false}
              value={body}
              onChange={(event) => changeBody(event.target.value)}
              maxLength={4000}
              aria-invalid={!!error && error.startsWith("JSON")}
            />
          </label>
        ) : (
          <p className="muted">
            Esta consulta no necesita un cuerpo. Conserva dirección y método al
            repetirla.
          </p>
        )}
        <div className="request-actions">
          <button
            disabled={busy}
            onClick={() =>
              void send({ method, path, body: method === "GET" ? "" : body })
            }
          >
            {busy ? "Enviando…" : "Enviar petición"}
          </button>
          <button
            className="secondary"
            disabled={busy || !records.length}
            onClick={() => {
              const latest = records.at(-1)!;
              void send({
                method: latest.method,
                path: latest.path,
                body: latest.body,
              });
            }}
          >
            Reenviar última sin cambios
          </button>
        </div>
        <p role="status">{message}</p>
        {error && (
          <p role="alert" className="error">
            {error}
          </p>
        )}
      </div>
      <section className="panel">
        <h2>Respuestas de esta copia</h2>
        <p>
          Cada referencia identifica una solicitud recibida. La última que
          envías aparece arriba. Compara qué pediste y qué respondió la tienda.
        </p>
        {!records.length ? (
          <p>No has enviado peticiones desde la mesa en esta copia.</p>
        ) : (
          <ol className="request-history">
            {[...records].reverse().map((record, index) => (
              <li key={record.requestId + "-" + (records.length - index)}>
                <h3>
                  {index === 0 && records.length > 1 && <small className="newest">LA MÁS RECIENTE · </small>}
                  {record.method} {record.path}
                </h3>
                <p>
                  <strong>Estado HTTP: {record.status}</strong>
                </p>
                <p className="code-wrap">
                  Referencia X-Lab-Request:{" "}
                  <span data-request-ref>
                    {record.requestId || "No disponible"}
                  </span>
                </p>
                {record.body && (
                  <pre aria-label="Cuerpo enviado">{record.body}</pre>
                )}
                <pre aria-label="Respuesta recibida">{pretty(record.response)}</pre>
              </li>
            ))}
          </ol>
        )}
      </section>
      {context.chapter === 11 && (
        <p className="muted">
          Puedes repetir la misma consulta desde Red si tu navegador ofrece esa
          opción. La Mesa también envía peticiones reales con la sesión actual;
          no necesitas escribir código en la consola.
        </p>
      )}
    </section>
  );
}
