import {readResponse} from "./read-response";
import { useEffect, useState } from "react";
import { PracticeFrame } from "./PracticeFrame";
import { DemoLesson } from "./DemoLesson";
async function request(
  context: any,
  path: string,
  body?: unknown,
  method?: string,
) {
  const r = await fetch(path, {
    method: method ?? (body === undefined ? "GET" : "POST"),
    headers: {
      "X-UG-Copy": context.copyId,
      ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await readResponse(r);
  if (!r.ok) throw new Error(data.error);
  return data;
}
export function PracticeOrdersPage({ context }: { context: any }) {
  const [quantity, setQuantity] = useState("1"),
    [result, setResult] = useState<any>(null),
    [error, setError] = useState("");
  return (
    <section className="practice-page">
      <p className="eyebrow">PEDIDO FICTICIO · SIN COBROS</p>
      <h1>El formulario y la regla</h1>
      <p>
        Producto 2: Pera del huerto. El formulario permite cantidades enteras
        entre 1 y 20. Compara este límite con lo que acepta y guarda el
        servidor.
      </p>
      <form
        className="panel"
        onSubmit={async (e) => {
          e.preventDefault();
          setError("");
          try {
            setResult(
              await request(context, "/api/practice/orders", {
                productId: 2,
                quantity: Number(quantity),
              }),
            );
          } catch (e) {
            setError((e as Error).message);
          }
        }}
      >
        <label>
          Cantidad de práctica
          <input
            type="number"
            min="1"
            max="20"
            step="1"
            required
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
          />
        </label>
        <button>Guardar pedido de práctica</button>
      </form>
      <section className="panel">
        <h2>Consultar lo guardado</h2>
        <p>
          En la Mesa de peticiones puedes cambiar solo quantity y consultar
          después el pedido 901.
        </p>
        <button
          className="secondary"
          onClick={async () => {
            setError("");
            try {
              setResult(await request(context, "/api/practice/orders?id=901"));
            } catch (e) {
              setError((e as Error).message);
            }
          }}
        >
          Consultar pedido guardado
        </button>
        {result && (
          <pre className="practice-code" data-practice-order>
            {JSON.stringify(result, null, 2)}
          </pre>
        )}
        {error && <p role="alert">{error}</p>}
      </section>
    </section>
  );
}
export function DescriptionsPage({ context }: { context: any }) {
  const [value, setValue] = useState("<strong>PERA</strong>"),
    [saved, setSaved] = useState<any>(null),
    [revision, setRevision] = useState(0),
    [error, setError] = useState("");
  async function load() {
    const data = await request(context, "/api/practice/descriptions");
    setSaved(data);
    setRevision((r) => r + 1);
  }
  useEffect(() => {
    load().catch((e) => setError(e.message));
  }, [context.copyId]);
  return (
    <section className="practice-page">
      <p className="eyebrow">FICHA DE PRÁCTICA · PRODUCTO 2</p>
      <h1>¿Texto o formato?</h1>
      <p>
        Usa el marcador inocuo <code>&lt;strong&gt;PERA&lt;/strong&gt;</code>.
        strong marca una palabra destacada; la negrita no demuestra ejecución de
        JavaScript.
      </p>
      <form
        className="panel"
        onSubmit={async (e) => {
          e.preventDefault();
          setError("");
          try {
            await request(
              context,
              "/api/practice/descriptions",
              { productId: 2, value },
              "PATCH",
            );
            await load();
          } catch (e) {
            setError((e as Error).message);
          }
        }}
      >
        <label>
          Texto para los dos campos
          <textarea
            value={value}
            maxLength={300}
            onChange={(e) => setValue(e.target.value)}
          />
        </label>
        <button>Guardar la misma entrada</button>
      </form>
      {error && <p role="alert">{error}</p>}
      {saved && (
        <>
          <section className="panel">
            <h2>Dato recibido del servidor</h2>
            <pre className="practice-code" data-description-response>
              {JSON.stringify(saved, null, 2)}
            </pre>
          </section>
          <PracticeFrame
            context={context}
            mode="description"
            revision={revision}
          />
        </>
      )}
    </section>
  );
}
export function MessagePage({ context }: { context: any }) {
  const initial =
    new URLSearchParams(location.search).get("mensaje") ?? "MARCA-INICIAL";
  const [value, setValue] = useState(initial),
    [source, setSource] = useState(""),
    [error, setError] = useState("");
  return (
    <section className="practice-page">
      <p className="eyebrow">CAMPAÑA DE PRÁCTICA · ENTRADA EN LA DIRECCIÓN</p>
      <h1>El camino del mensaje</h1>
      <p>
        Sigue el mensaje desde la dirección hasta el lugar donde aparece. Abre
        el fragmento público y localiza qué dato toma, cómo lo lee y dónde lo
        inserta.
      </p>
      {context.chapter === 18 && (
        <p className="notice">
          Marca de esta ejecución:{" "}
          <strong data-run-marker>{context.marker}</strong>. Cárgala y conserva
          el recorrido que observas.
        </p>
      )}
      <form
        className="panel"
        onSubmit={(e) => {
          e.preventDefault();
          location.assign(
            "/campanas/mensaje?" + new URLSearchParams({ mensaje: value }),
          );
        }}
      >
        <label>
          Entrada del parámetro mensaje
          <textarea
            value={value}
            onChange={(e) => setValue(e.target.value)}
            maxLength={400}
          />
        </label>
        {context.chapter === 18 && (
          <button
            className="secondary"
            type="button"
            onClick={() => setValue(context.marker)}
          >
            Usar marca de esta ejecución
          </button>
        )}
        <button>Cargar mensaje desde la dirección</button>
      </form>
      {context.chapter === 19 && (
        <DemoLesson copyId={context.copyId} onUse={setValue} />
      )}
      <PracticeFrame context={context} mode="message" value={initial} />
      <section className="panel">
        <h2>Fragmento público del recorrido</h2>
        <button
          className="secondary"
          onClick={async () => {
            try {
              const r = await fetch("/assets/mensaje-leccion.js", {
                headers: { "X-UG-Copy": context.copyId },
              });
              if (!r.ok)
                throw new Error("No se puede leer el fragmento de esta copia.");
              setSource(await r.text());
            } catch (e) {
              setError((e as Error).message);
            }
          }}
        >
          Ver fragmento público
        </button>
        {source && (
          <pre className="practice-code" data-message-source>
            {source}
          </pre>
        )}
        {error && <p role="alert">{error}</p>}
      </section>
    </section>
  );
}
export function ReviewsPage({ context }: { context: any }) {
  const [text, setText] = useState("Una reseña de prueba."),
    [reviews, setReviews] = useState<any[]>([]),
    [selected, setSelected] = useState(""),
    [revision, setRevision] = useState(0),
    [error, setError] = useState("");
  async function load(id?: string) {
    const data = await request(context, "/api/reviews?productId=2");
    setReviews(data.reviews);
    const target =
      id ??
      new URLSearchParams(location.search).get("reviewId") ??
      data.reviews[0]?.id ??
      "";
    if (target && !data.reviews.some((r: any) => r.id === target))
      throw new Error("No existe esa reseña en esta copia.");
    setSelected(target);
    setRevision((r) => r + 1);
  }
  useEffect(() => {
    load().catch((e) => setError(e.message));
  }, [context.copyId]);
  return (
    <section className="practice-page">
      <p className="eyebrow">RESEÑAS FICTICIAS · PRODUCTO 2</p>
      <h1>La reseña que permaneció</h1>
      <p>
        Guarda como Alba y vuelve a cargar como Bruno. El dato se conserva en el
        servidor; el segundo navegador de comprobación leerá lo almacenado.
      </p>
      <form
        className="panel"
        onSubmit={async (e) => {
          e.preventDefault();
          setError("");
          try {
            const data = await request(context, "/api/reviews", {
              productId: 2,
              text,
            });
            await load(data.id);
          } catch (e) {
            setError((e as Error).message);
          }
        }}
      >
        <label>
          Texto de la reseña
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={400}
          />
        </label>
        <button>Guardar reseña de práctica</button>
      </form>
      <DemoLesson copyId={context.copyId} onUse={setText} />
      <section className="panel">
        <h2>Reseñas guardadas</h2>
        <button
          className="secondary"
          onClick={() => {
            load().catch((e) => setError(e.message));
          }}
        >
          Volver a cargar reseñas
        </button>
        {error && <p role="alert">{error}</p>}
        {reviews.length === 0 ? (
          <p>No hay reseñas guardadas en esta copia.</p>
        ) : (
          <>
            <label>
              Reseña para representar
              <select
                value={selected}
                onChange={(e) => setSelected(e.target.value)}
              >
                {reviews.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.id} · autor {r.authorId}
                  </option>
                ))}
              </select>
            </label>
            <p className="code-wrap">
              Referencia de reseña: <strong data-review-id>{selected}</strong>
            </p>
            <pre className="practice-code" data-stored-review>
              {reviews.find((r) => r.id === selected)?.text}
            </pre>
          </>
        )}
      </section>
      {selected && (
        <PracticeFrame
          context={context}
          mode="review"
          reviewId={selected}
          revision={revision}
        />
      )}
    </section>
  );
}
