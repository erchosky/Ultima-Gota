import { useEffect, useRef, useState } from "react";
export function PracticeFrame({
  context,
  mode,
  value,
  reviewId,
  revision = 0,
}: {
  context: any;
  mode: "description" | "message" | "review";
  value?: string;
  reviewId?: string;
  revision?: number;
}) {
  const ref = useRef<HTMLIFrameElement>(null),
    [effect, setEffect] = useState("Preparando la representación…"),
    [state, setState] = useState<"waiting" | "ready" | "blocked">("waiting"),
    [retry, setRetry] = useState(0);
  const params = new URLSearchParams({
    copy: context.copyId,
    mode,
    revision: String(revision),
  });
  if (value !== undefined) params.set("mensaje", value);
  if (reviewId) params.set("reviewId", reviewId);
  const src = "/practice/frame?" + params;
  useEffect(() => {
    setState("waiting");
    setEffect("Preparando la representación…");
    const timer = setTimeout(() => {
      setState((current) => (current === "waiting" ? "blocked" : current));
    }, 6000);
    const receive = (event: MessageEvent) => {
      if (
        event.source !== ref.current?.contentWindow ||
        event.data?.kind !== "ug-frame" ||
        event.data.copy !== context.copyId ||
        event.data.mode !== mode
      )
        return;
      clearTimeout(timer);
      setState("ready");
      setEffect(
        event.data.mark && event.data.mark === context.demoNonce
          ? "Marca local ejecutada desde el contenido."
          : "Sin marca de ejecución.",
      );
    };
    window.addEventListener("message", receive);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("message", receive);
    };
  }, [src, retry, context.copyId, context.demoNonce, mode]);
  return (
    <section className="panel frame-panel">
      <h2>Representación en la página</h2>
      <p className="muted">
        Observa cómo se presenta el dato recibido. Esta vista está separada del
        escritorio.
      </p>
      <iframe
        key={src + retry}
        ref={ref}
        title="Representación aislada del contenido"
        sandbox="allow-scripts"
        referrerPolicy="no-referrer"
        src={src}
        onLoad={() =>
          ref.current?.contentWindow?.postMessage("ug-observe", "*")
        }
      />
      <p role="status" data-frame-report>
        {state === "blocked"
          ? "No hemos recibido la confirmación de la representación. Puede haberse bloqueado la carga o el mensaje del marco."
          : effect}
      </p>
      {state === "blocked" && (
        <div className="notice">
          <p>
            Prueba a recargar esta vista o abrirla aparte. Comprueba si una
            extensión la está bloqueando; no hace falta desactivar las
            protecciones del navegador. El mensaje de estado no concede
            evidencia.
          </p>
          <button
            type="button"
            className="secondary"
            onClick={() => setRetry((value) => value + 1)}
          >
            Reintentar representación
          </button>
          <a
            className="button"
            href={src}
            target={"ug-frame-" + context.copyId}
            rel="noopener noreferrer"
          >
            Abrir representación aparte
          </a>
        </div>
      )}
    </section>
  );
}
