import { useEffect, useState } from "react";
import { readResponse } from "./read-response";
import {
  getObservedRequests,
  loadScriptPreview,
  subscribeNetworkLog,
  type ObservedRequest,
} from "./network-log";

interface CookieMeta {
  name: string;
  purpose: string;
  httpOnly: boolean;
  sameSite: string;
}

type InspectorTab = "red" | "cookies" | "pantalla";

function formatBody(text: string): string {
  if (!text) return "(sin cuerpo o pendiente de leer)";
  try {
    return JSON.stringify(JSON.parse(text), null, 2);
  } catch {
    return text;
  }
}

function safeLocalPath(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  if (/^[a-z]+:/i.test(trimmed) || trimmed.startsWith("//")) return null;
  return trimmed.startsWith("/") ? trimmed : "/" + trimmed;
}

/** Barra de dirección editable y lupa integrada para aprender a mirar Red, cookies y DOM sin obstáculos. */
export function StoreInspector({
  chapter,
  product,
  visiblePriceCents,
}: {
  chapter?: number;
  product?: { id: number; name: string; priceCents: number } | null;
  visiblePriceCents?: number;
}) {
  const [address, setAddress] = useState(() => location.pathname + location.search);
  const [addressError, setAddressError] = useState("");
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<InspectorTab>(() =>
    chapter === 8 || chapter === 9 ? "cookies" : chapter === 4 ? "pantalla" : "red",
  );
  const [requests, setRequests] = useState<ObservedRequest[]>(() => getObservedRequests());
  const [selectedId, setSelectedId] = useState<string>("");
  const [copiedId, setCopiedId] = useState<string>("");
  const [cookies, setCookies] = useState<CookieMeta[]>([]);
  const [domTitleDraft, setDomTitleDraft] = useState(() => product?.name ?? "Oferta especial");
  const [domApplied, setDomApplied] = useState(false);

  useEffect(() => subscribeNetworkLog(() => setRequests(getObservedRequests())), []);

  useEffect(() => {
    setAddress(location.pathname + location.search);
    setAddressError("");
    setDomApplied(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (product?.name && !domApplied) {
      setDomTitleDraft(product.name + " (cambio local)");
    }
  }, [product?.name, domApplied]);

  useEffect(() => {
    if (!open || tab !== "cookies") return;
    let live = true;
    fetch("/api/lab/cookies", { headers: { "X-UG-Inspector": "1" } })
      .then((r) => readResponse(r))
      .then((data) => {
        if (live && Array.isArray(data.cookies)) setCookies(data.cookies);
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [open, tab, requests.length]);

  const visibleRequests = [...requests].reverse();
  const activeReq =
    visibleRequests.find((r) => r.id === selectedId) ?? visibleRequests[0] ?? null;

  async function selectRequest(req: ObservedRequest) {
    setSelectedId(req.id);
    if (req.kind === "script" && !req.responseText) {
      try {
        await loadScriptPreview(req.id, req.fullUrl);
      } catch {
        // Ignora errores transitorios al previsualizar el script.
      }
    }
  }

  function applyDomEdit() {
    const heading = document.querySelector<HTMLElement>("main h1");
    if (!heading || !domTitleDraft.trim()) return;
    heading.textContent = domTitleDraft.trim();
    setDomApplied(true);
  }

  const latestMe = visibleRequests.find((r) => r.resource.startsWith("/api/me"));
  const domH1 =
    typeof document !== "undefined"
      ? (document.querySelector("main h1")?.textContent ?? "")
      : "";
  const domPrice =
    typeof document !== "undefined"
      ? (document.querySelector("[data-price]")?.textContent ?? "")
      : "";

  return (
    <section className="store-workbench" aria-label="Barra de práctica y lupa de la tienda">
      <form
        className="store-address-bar"
        onSubmit={(e) => {
          e.preventDefault();
          const target = safeLocalPath(address);
          if (!target) {
            setAddressError("Usa una ruta local de esta tienda, por ejemplo /producto?id=2 o /pedido?id=204.");
            return;
          }
          location.assign(target);
        }}
      >
        <label className="store-address-label" htmlFor="ug-store-url">
          Dirección
        </label>
        <div className="store-address-input-wrap">
          <span className="store-address-origin" aria-hidden="true">
            {location.origin}
          </span>
          <input
            id="ug-store-url"
            name="storeUrl"
            value={address}
            onChange={(e) => {
              setAddress(e.target.value);
              setAddressError("");
            }}
            spellCheck={false}
            autoComplete="off"
          />
        </div>
        <div className="store-address-actions">
          <button type="submit" className="secondary store-tool-btn">
            Ir
          </button>
          <button
            type="button"
            className="secondary store-tool-btn"
            onClick={() => location.reload()}
          >
            Recargar
          </button>
          <button
            type="button"
            className={"store-tool-btn" + (open ? "" : " secondary")}
            aria-expanded={open}
            aria-controls="ug-store-inspector-drawer"
            onClick={() => setOpen((v) => !v)}
          >
            {open ? "Ocultar lupa" : `Mirar por dentro (${requests.length})`}
          </button>
        </div>
      </form>
      {addressError && (
        <p role="alert" className="field-error">
          {addressError}
        </p>
      )}

      {open && (
        <div id="ug-store-inspector-drawer" className="store-inspector-drawer">
          <div className="store-inspector-head">
            <div role="tablist" aria-label="Herramientas internas de la tienda" className="store-inspector-tabs">
              {(
                [
                  ["red", `Red (${requests.length})`],
                  ["cookies", "Sesión y cookies"],
                  ["pantalla", "Pantalla vs Servidor"],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={tab === id}
                  className={"store-tab-btn" + (tab === id ? " active" : "")}
                  onClick={() => setTab(id)}
                >
                  {label}
                </button>
              ))}
            </div>
            <p className="store-inspector-note">
              Lupa didáctica local · equivale a abrir <code>F12</code> en el navegador, sin menus ocultos.
            </p>
          </div>

          {tab === "red" && (
            <div role="tabpanel" aria-label="Peticiones de red" className="store-inspector-panel">
              <p className="muted">
                Aquí ves cada petición real que acaba de hacer esta pestaña. Haz clic en una fila para leer lo que devolvió el servidor.
              </p>
              <div className="store-net-split">
                <ul className="store-net-list">
                  {visibleRequests.map((req) => (
                    <li key={req.id}>
                      <button
                        type="button"
                        className={"store-net-row" + (activeReq?.id === req.id ? " selected" : "")}
                        onClick={() => void selectRequest(req)}
                      >
                        <span className={"net-status " + (req.status >= 400 ? "err" : "ok")}>
                          {req.status}
                        </span>
                        <code>
                          {req.kind === "script" ? "SCRIPT" : req.method} {req.resource}
                        </code>
                        <small>{req.at}</small>
                      </button>
                    </li>
                  ))}
                </ul>
                {activeReq && (
                  <div className="store-net-detail">
                    <div className="store-net-detail-head">
                      <strong>
                        {activeReq.method} {activeReq.resource} · HTTP {activeReq.status}
                      </strong>
                      <button
                        type="button"
                        className="text-button"
                        onClick={() => {
                          void navigator.clipboard?.writeText(activeReq.fullUrl).catch(() => {});
                          setCopiedId(activeReq.id);
                        }}
                      >
                        {copiedId === activeReq.id ? "Dirección copiada ✓" : "Copiar dirección completa"}
                      </button>
                    </div>
                    <p className="code-wrap store-full-url">{activeReq.fullUrl}</p>
                    <pre className="store-net-body" tabIndex={0}>
                      {formatBody(activeReq.responseText)}
                    </pre>
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === "cookies" && (
            <div role="tabpanel" aria-label="Sesión y cookies" className="store-inspector-panel">
              <p className="muted">
                Una cookie <code>HttpOnly</code> funciona como una pulsera de recinto: el navegador la enseña en cada puerta, pero JavaScript no puede leer su valor.
              </p>
              <div className="store-cookie-grid">
                <div>
                  <strong>Lo que ve JavaScript (<code>document.cookie</code>):</strong>
                  <p className="example">
                    {typeof document !== "undefined" && document.cookie
                      ? document.cookie
                      : "(vacío: las cookies HttpOnly quedan ocultas a los scripts)"}
                  </p>
                </div>
                <div>
                  <strong>Última comprobación de <code>/api/me</code> aquí:</strong>
                  <p className="example">
                    {latestMe
                      ? `HTTP ${latestMe.status} · ${latestMe.responseText || "sin cuerpo"}`
                      : "Aún no se ha consultado /api/me en esta página (abre Mi cuenta)."}
                  </p>
                </div>
              </div>
              <div className="table-scroll" tabIndex={0} role="region" aria-label="Cookies activas del navegador">
                <table>
                  <caption>Cookies activas enviadas por el navegador a {location.host} (valores secretos protegidos)</caption>
                  <thead>
                    <tr>
                      <th scope="col">Nombre</th>
                      <th scope="col">Para qué sirve</th>
                      <th scope="col">HttpOnly</th>
                      <th scope="col">SameSite</th>
                    </tr>
                  </thead>
                  <tbody>
                    {cookies.map((c) => (
                      <tr key={c.name}>
                        <td><code>{c.name}</code></td>
                        <td>{c.purpose}</td>
                        <td>{c.httpOnly ? "Sí (protegida)" : "No"}</td>
                        <td>{c.sameSite}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === "pantalla" && (
            <div role="tabpanel" aria-label="Pantalla frente a servidor" className="store-inspector-panel">
              <p className="muted">
                Todo lo que ves en pantalla vive solo en tu navegador hasta que recargas; los datos reales siguen en el servidor.
              </p>
              <div className="store-cookie-grid">
                <div className="panel">
                  <strong>Ahora mismo en tu pantalla (DOM)</strong>
                  <p className="code-wrap">Título visible: {domH1 || "—"}</p>
                  {domPrice && <p className="code-wrap">Precio visible: {domPrice}</p>}
                </div>
                <div className="panel">
                  <strong>Último dato recibido del servidor</strong>
                  {product ? (
                    <>
                      <p className="code-wrap">Nombre real (server): {product.name}</p>
                      <p className="code-wrap">
                        priceCents (servidor): {product.priceCents}
                        {typeof visiblePriceCents === "number"
                          ? ` · mostrado: ${visiblePriceCents}`
                          : ""}
                      </p>
                    </>
                  ) : (
                    <p className="code-wrap">
                      {activeReq ? formatBody(activeReq.responseText) : "Abre una ficha para comparar."}
                    </p>
                  )}
                </div>
              </div>
              {domH1 && (
                <div className="store-dom-tester">
                  <label htmlFor="ug-dom-title-draft">
                    Probar un cambio solo visual en el título (como botón derecho → Inspeccionar)
                    <input
                      id="ug-dom-title-draft"
                      value={domTitleDraft}
                      onChange={(e) => setDomTitleDraft(e.target.value)}
                    />
                  </label>
                  <div className="store-address-actions">
                    <button type="button" className="secondary store-tool-btn" onClick={applyDomEdit}>
                      Cambiar solo en pantalla
                    </button>
                    <button type="button" className="secondary store-tool-btn" onClick={() => location.reload()}>
                      Recargar y comprobar si vuelve
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
