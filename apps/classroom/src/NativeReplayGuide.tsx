import { useState } from "react";
export function NativeReplayGuide() {
  const [browser, setBrowser] = useState(
    () => localStorage.getItem("ug-help-browser") ?? "chromium",
  );
  return (
    <section className="panel">
      <h3>Reenviar desde las herramientas del navegador</h3>
      <p>
        Después del primer envío, conserva Red abierto y selecciona su petición.
        El segundo envío debe generar una referencia distinta con la misma
        cuenta.
      </p>
      <label>
        Navegador para el reenvío
        <select
          value={browser}
          onChange={(event) => {
            setBrowser(event.target.value);
            localStorage.setItem("ug-help-browser", event.target.value);
          }}
        >
          <option value="chromium">Chrome / Chromium / Edge</option>
          <option value="firefox">Firefox</option>
        </select>
      </label>
      {browser === "firefox" ? (
        <p>
          En el menú de la petición elige Reenviar. Si quieres modificarla, usa
          Editar y reenviar. Para este caso conserva su contenido.
        </p>
      ) : (
        <p>
          Para una petición de tipo XHR, abre su menú contextual y elige Replay
          XHR. También puedes seleccionarla y pulsar R cuando esa opción esté
          disponible.
        </p>
      )}
      <p className="muted">
        Si tu navegador no ofrece esa acción, la Mesa sigue siendo una
        alternativa de envío real. La aplicación comprueba las peticiones
        recibidas; no detecta qué menú utilizaste.
      </p>
      <a
        href={
          browser === "firefox"
            ? "https://firefox-source-docs.mozilla.org/devtools-user/network_monitor/request_list/"
            : "https://developer.chrome.com/docs/devtools/network/reference/#replay-xhr"
        }
        target="_blank"
        rel="noreferrer"
      >
        Referencia del navegador
      </a>
    </section>
  );
}
