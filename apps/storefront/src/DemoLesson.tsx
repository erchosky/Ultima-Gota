import {readResponse} from "./read-response";
import { useState } from "react";
export function DemoLesson({
  copyId,
  onUse,
}: {
  copyId: string;
  onUse: (sample: string) => void;
}) {
  const [lesson, setLesson] = useState<any>(null),
    [step, setStep] = useState(1),
    [error, setError] = useState(""),
    [event, setEvent] = useState(""),
    [target, setTarget] = useState(""),
    [property, setProperty] = useState("");
  function assemble() {
    if (
      event !== "onerror" ||
      target !== "marca" ||
      property !== "dataset.demo"
    ) {
      setError(
        "Relaciona cada pieza con su función: fallo de carga, elemento que recibe la marca y dato local que cambia. No se ha cargado ninguna entrada.",
      );
      return;
    }
    // All fragments are fixed by the lesson. This does not create an arbitrary JS editor.
    const sample = `<img src="/demo/imagen-inexistente" ${event}="document.getElementById('${target}').${property}='${lesson.nonce}'">`;
    setError("");
    onUse(sample);
  }
  return (
    <section className="panel">
      <h2>Una muestra, fragmento a fragmento</h2>
      {!lesson ? (
        <>
          <p>
            La muestra provoca únicamente una marca local. Lee las piezas y
            completa su función antes de preparar la entrada.
          </p>
          <button
            className="secondary"
            type="button"
            onClick={async () => {
              try {
                const response = await fetch("/api/practice/demonstration", {
                    headers: { "X-UG-Copy": copyId },
                  }),
                  data = await readResponse(response);
                if (!response.ok) throw new Error(data.error);
                setLesson(data);
              } catch (error) {
                setError((error as Error).message);
              }
            }}
          >
            Pedir muestra explicada
          </button>
        </>
      ) : (
        <>
          <ol>
            {lesson.explanation.slice(0, step).map((text: string) => (
              <li key={text}>{text}</li>
            ))}
          </ol>
          {step < lesson.explanation.length ? (
            <button
              className="secondary"
              type="button"
              onClick={() => setStep((value) => value + 1)}
            >
              Leer siguiente fragmento
            </button>
          ) : (
            <>
              <p>
                Completa las tres piezas. El código de esta copia se incorpora
                automáticamente; no tienes que escribirlo ni trasladarlo al
                escritorio.
              </p>
              <label>
                Cuando falla la imagen se ejecuta
                <select
                  value={event}
                  onChange={(e) => setEvent(e.target.value)}
                >
                  <option value="">Elige el evento…</option>
                  <option value="onclick">onclick · al pulsar</option>
                  <option value="onerror">onerror · al fallar la carga</option>
                  <option value="onload">onload · al terminar la carga</option>
                </select>
              </label>
              <label>
                Elemento que recibe la marca
                <select
                  value={target}
                  onChange={(e) => setTarget(e.target.value)}
                >
                  <option value="">Elige el identificador…</option>
                  <option value="mensaje">mensaje</option>
                  <option value="literal">literal</option>
                  <option value="marca">marca</option>
                </select>
              </label>
              <label>
                Dato local que escribe el manejador
                <select
                  value={property}
                  onChange={(e) => setProperty(e.target.value)}
                >
                  <option value="">Elige la propiedad…</option>
                  <option value="textContent">textContent</option>
                  <option value="dataset.demo">dataset.demo</option>
                  <option value="className">className</option>
                </select>
              </label>
              <p>{lesson.limits}</p>
              <button className="secondary" type="button" onClick={assemble}>
                Construir y usar muestra
              </button>
            </>
          )}
        </>
      )}
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
    </section>
  );
}
