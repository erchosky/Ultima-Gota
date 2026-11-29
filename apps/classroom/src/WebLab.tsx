import { createElement, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { api } from "./api";
import {FixQuiz, type Level} from "./SeasonTwo";
import { shopAudio } from "./world/sound";

interface Entry {
  id: number;
  method: string;
  url: string;
  body: string;
  cookies: string;
  status: number;
  headers: Record<string, string>;
  response: string;
  batch?: number;
}
interface PageState {
  headers?:Record<string,string>;
  url: string;
  status: number;
  type: string;
  html: string;
}
type Tab = "pagina" | "codigo" | "red" | "cookies" | "mesa";
const PLAIN = new Set(["h1", "h2", "h3", "p", "ul", "ol", "li", "strong", "em", "small", "code", "pre", "table", "thead", "tbody", "tr", "th", "td", "nav", "footer", "label", "span", "div"]);
const STATUS: Record<number, string> = { 200: "correcto", 303: "redirección", 400: "petición rechazada", 401: "hace falta entrar", 402: "pago rechazado", 403: "prohibido", 404: "no encontrado", 405: "método no admitido", 409: "no se puede en este estado", 500: "error del servidor" };
const cookieText = (jar: Record<string, string>) =>
  Object.entries(jar)
    .map(([name, value]) => `${name}=${value}`)
    .join("; ");
const encode = (text: string) => btoa(String.fromCharCode(...new TextEncoder().encode(text)));
function decode(text: string) {
  try {
    return new TextDecoder().decode(Uint8Array.from(atob(text.trim()), (ch) => ch.charCodeAt(0)));
  } catch {
    return "(eso no es base64 válido)";
  }
}

/**
 * Pinta el HTML del portal sin ejecutarlo: solo se reconstruyen etiquetas conocidas.
 * Enlaces y formularios no navegan de verdad; entregan la petición al navegador de práctica.
 */
export function renderPortal(node: Node, key: number, act: { go: (url: string) => void; submit: (method: string, url: string, body: string) => void }): ReactNode {
  if (node.nodeType === Node.TEXT_NODE) return node.textContent;
  if (node.nodeType !== Node.ELEMENT_NODE) return null;
  const el = node as HTMLElement,
    tag = el.tagName.toLowerCase(),
    children = [...el.childNodes].map((child, index) => renderPortal(child, index, act)),
    attr = (name: string) => el.getAttribute(name) ?? undefined;
  if (tag === "a") {
    const href = attr("href") ?? "";
    return (
      <a
        key={key}
        href={href}
        onClick={(event) => {
          event.preventDefault();
          if (href.startsWith("/")) act.go(href);
        }}
      >
        {children}
      </a>
    );
  }
  if (tag === "form")
    return (
      <form
        key={key}
        onSubmit={(event) => {
          event.preventDefault();
          const data = new URLSearchParams([...new FormData(event.currentTarget).entries()].map(([name, value]) => [name, String(value)])).toString(),
            method = (attr("method") ?? "get").toUpperCase(),
            action = attr("action") ?? "/";
          if (method === "GET") act.go(action + (data ? "?" + data : ""));
          else act.submit("POST", action, data);
        }}
      >
        {children}
      </form>
    );
  if (tag === "input") return <input key={key} name={attr("name")} type={["hidden", "password"].includes(attr("type") ?? "") ? attr("type") : "text"} defaultValue={attr("value") ?? ""} autoComplete="off" spellCheck={false} />;
  if (tag === "textarea") return <textarea key={key} name={attr("name")} defaultValue={el.textContent ?? ""} spellCheck={false} />;
  if (tag === "select")
    return (
      <select key={key} name={attr("name")}>
        {[...el.querySelectorAll("option")].map((option, index) => (
          <option key={index} value={option.getAttribute("value") ?? option.textContent ?? ""}>
            {option.textContent}
          </option>
        ))}
      </select>
    );
  if (tag === "button")
    return (
      <button key={key} type="submit">
        {children}
      </button>
    );
  if (tag === "br") return <br key={key} />;
  if (PLAIN.has(tag)) return createElement(tag, { key }, ...children);
  return <span key={key}>{children}</span>;
}

export function WebLab({ level, onFirstUse, onUpdate }: { level: Level; onFirstUse: () => void; onUpdate:(r:any)=>void }) {
  const base = `/api/season3/levels/${level.id}`;
  const [page, setPage] = useState<PageState | null>(level.webState?.response ? {url:level.webState.url,status:level.webState.response.status,type:level.webState.response.headers["Content-Type"]??"text/html",html:level.webState.response.body}:null),
    [address, setAddress] = useState(level.webState?.url ?? level.start ?? "/"),
    [tab, setTab] = useState<Tab>("pagina"),
    [log, setLog] = useState<Entry[]>((level.webState?.log ?? []).map((e:any,i:number)=>({...e,id:i+1})).reverse()),
    [jar, setJar] = useState<Record<string, string>>(level.webState?.cookies ?? {}),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [desk, setDesk] = useState({ method: "POST", url: "/", body: "", times: 1 }),
    [b64, setB64] = useState({ text: "", out: "" }),
    [fresh, setFresh] = useState({ name: "", value: "" });
  const cookies = useRef<Record<string, string>>(level.webState?.cookies ?? {}),
    counter = useRef(level.webState?.log?.length ?? 0),
    trail = useRef<string[]>([]);
  const setCookies = (next: Record<string, string>) => {
    cookies.current = next;
    setJar(next);
  };
  const send = useCallback(
    async (method: string, url: string, body = "", times = 1, remember = true) => {
      setBusy(true);
      setError("");
      if (level.webState) shopAudio.playRequest();
      try {
        let hop = { method, url, body, times };
        for (let step = 0; step < 5; step++) {
          const sent = cookieText(cookies.current),
            result = await api(base + "/request", { method: hop.method, url: hop.url, body: hop.body || undefined, cookies: cookies.current, times: hop.times });
          const {responses}=result;
          onUpdate(result);
          const entries: Entry[] = [];
          for (const response of responses) {
            const next = { ...cookies.current };
            for (const [name, value] of Object.entries(response.setCookies as Record<string, string | null>)) value === null ? delete next[name] : (next[name] = value);
            cookies.current = next;
            entries.push({ id: ++counter.current, method: hop.method, url: hop.url, body: hop.body, cookies: sent, status: response.status, headers: response.headers, response: response.body, batch: responses.length > 1 ? responses.length : undefined });
          }
          setJar(cookies.current);
          setLog((old) => [...entries.reverse(), ...old].slice(0, 60));
          const last = responses.at(-1);
          if (last.status === 303 && last.headers.Location) {
            hop = { method: "GET", url: last.headers.Location, body: "", times: 1 };
            continue;
          }
          if (remember && hop.method === "GET" && trail.current.at(-1) !== hop.url) trail.current.push(hop.url);
          setPage({headers:last.headers, url: hop.url, status: last.status, type: last.headers["Content-Type"] ?? "text/html", html: last.body });
          setAddress(hop.url);
          break;
        }
      } catch (e) {
        setError((e as Error).message);
        shopAudio.playError();
      } finally {
        setBusy(false);
      }
    },
    [base],
  );
  useEffect(() => {
    if(!level.webState) void send("GET", level.start ?? "/");
  }, [send, level.start]);
  useEffect(()=>{
    const previous=window.render_game_to_text;
    window.render_game_to_text=()=>JSON.stringify({season:3,level:level.id,completed:level.completed,tab,page,checks:level.lab,requests:log.length,coordinateSystem:'Documentos y formularios, sin coordenadas de juego.'});
    return()=>{window.render_game_to_text=previous;};
  },[level.id,level.completed,tab,page,level.lab,log.length]);
  const act = {
    go: (url: string) => {
      onFirstUse();
      setTab("pagina");
      void send("GET", url);
    },
    submit: (method: string, url: string, body: string) => {
      onFirstUse();
      setTab("pagina");
      void send(method, url, body);
    },
  };
  const pageNodes = useMemo(
    () =>
      page && page.type.startsWith("text/html")
        ? [...new DOMParser().parseFromString(page.html, "text/html").body.childNodes]
        : [],
    [page?.html, page?.type],
  );
  const code = page?.html.match(/\bCT-[0-9a-f]{4}-[0-9a-f]{4}\b/)?.[0];
  const tabs: [Tab, string][] = [
    ["pagina", "Página"],
    ["codigo", "Código"],
    ["red", `Red (${log.length})`],
    ["cookies", `Cookies (${Object.keys(jar).length})`],
    ["mesa", "Mesa"],
  ];
  return (
    <div className="weblab" aria-busy={busy}>
      <form
        className="weblab-bar"
        onSubmit={(event) => {
          event.preventDefault();
          act.go(address.startsWith("/") ? address : "/" + address);
        }}
      >
        <button
          type="button"
          title="Atrás"
          aria-label="Página anterior"
          disabled={busy || trail.current.length < 2}
          onClick={() => {
            trail.current.pop();
            const previous = trail.current.at(-1);
            if (previous) void send("GET", previous, "", 1, false);
          }}
        >
          ←
        </button>
        <button type="button" title="Recargar" aria-label="Recargar la página" disabled={busy || !page} onClick={() => page && void send("GET", page.url, "", 1, false)}>
          ⟳
        </button>
        <label className="weblab-address">
          <span>{level.host}</span>
          <input value={address} aria-label="Dirección dentro del portal" autoComplete="off" spellCheck={false} onChange={(event) => setAddress(event.target.value)} />
        </label>
        <button disabled={busy}>Ir</button>
      </form>
      <div className="weblab-tabs" role="tablist" aria-label="Herramientas del navegador de práctica">
        {tabs.map(([id, label]) => (
          <button key={id} type="button" id={`web-tab-${id}`} aria-controls={`web-panel-${id}`} tabIndex={tab===id?0:-1} onKeyDown={e=>{const i=tabs.findIndex(t=>t[0]===id);const next=e.key==='ArrowRight'?(i+1)%tabs.length:e.key==='ArrowLeft'?(i+tabs.length-1)%tabs.length:e.key==='Home'?0:e.key==='End'?tabs.length-1:-1;if(next>=0){e.preventDefault();setTab(tabs[next][0]);document.getElementById(`web-tab-${tabs[next][0]}`)?.focus();}}} role="tab" aria-selected={tab === id} className={tab === id ? "current" : ""} onClick={() => setTab(id)}>
            {label}
          </button>
        ))}
        <span className={"weblab-status " + (page && page.status >= 400 ? "bad" : "")}>{page ? `Respuesta ${page.status} · ${STATUS[page.status] ?? ""}` : "Cargando…"}</span>
      </div>
      {error && <p className="error">{error}</p>}
      <div className="weblab-view" data-weblab-view={tab} id={`web-panel-${tab}`} role="tabpanel" aria-labelledby={`web-tab-${tab}`} tabIndex={0}>
        {tab === "pagina" &&
          page &&
          (page.type.startsWith("text/html") ? (
            <div className="weblab-page" key={log[0]?.id ?? 0}>
              {pageNodes.map((node, index) => renderPortal(node, index, act))}
            </div>
          ) : (
            <pre className="weblab-code">{page.html}</pre>
          ))}
        {tab === "codigo" && (
          <>
            <p className="muted">Esto es exactamente lo que ha enviado el portal. La pestaña Página lo pinta; aquí se ve también lo que no se pinta: comentarios y campos ocultos.</p>
            <pre className="weblab-code">{page?.html}</pre>
          </>
        )}
        {tab === "red" && (
          <>
            <p className="muted">Cada petición que ha salido de tu navegador de práctica, de la más reciente a la más antigua. Ábrela para ver qué se envió y qué volvió.</p>
            {!log.length && <p>Todavía no hay peticiones.</p>}
            {log.map((entry) => (
              <details key={entry.id} className="weblab-entry">
                <summary>
                  <strong>{entry.method}</strong> <code>{entry.url}</code> <span className={entry.status >= 400 ? "bad" : ""}>→ {entry.status}</span>
                  {entry.batch && <small> · enviada con otras {entry.batch - 1} a la vez</small>}
                </summary>
                <dl>
                  {entry.body && (
                    <>
                      <dt>Cuerpo enviado</dt>
                      <dd>
                        <code>{entry.body}</code>
                      </dd>
                    </>
                  )}
                  <dt>Cookies enviadas</dt>
                  <dd>
                    <code>{entry.cookies || "(ninguna)"}</code>
                  </dd>
                  <dt>Cabeceras de la respuesta</dt>
                  <dd>
                    {Object.entries(entry.headers).map(([name, value]) => (
                      <div key={name}>
                        <code>
                          {name}: {value}
                        </code>
                      </div>
                    ))}
                  </dd>
                </dl>
                <button
                  type="button"
                  className="secondary"
                  onClick={() => {
                    setDesk({ method: entry.method, url: entry.url, body: entry.body, times: 1 });
                    setTab("mesa");
                  }}
                >
                  Llevar a la Mesa para retocarla
                </button>
                <h3>Respuesta recibida</h3><pre className="weblab-code">{entry.response}</pre>
              </details>
            ))}
          </>
        )}
        {tab === "cookies" && (
          <>
            <p className="muted">Las cookies las guarda el navegador, no el portal. Por eso quien maneja el navegador puede leerlas y cambiarlas.</p>
            {!Object.keys(jar).length && <p>El portal todavía no te ha dado ninguna cookie.</p>}
            {Object.entries(jar).map(([name, value]) => (
              <div className="weblab-cookie" key={name}>
                <label>
                  <code>{name}</code>
                  <input value={value} aria-label={"Valor de la cookie " + name} spellCheck={false} onChange={(event) => setCookies({ ...jar, [name]: event.target.value })} />
                </label>
                <button
                  type="button"
                  className="secondary"
                  onClick={() => {
                    const { [name]: _gone, ...rest } = jar;
                    setCookies(rest);
                  }}
                >
                  Borrar
                </button>
              </div>
            ))}
            <form
              className="weblab-cookie"
              onSubmit={(event) => {
                event.preventDefault();
                if (!/^[\w.-]{1,40}$/.test(fresh.name)) return;
                setCookies({ ...jar, [fresh.name]: fresh.value });
                setFresh({ name: "", value: "" });
              }}
            >
              <label>
                Cookie nueva
                <input value={fresh.name} placeholder="nombre" aria-label="Nombre de la cookie nueva" spellCheck={false} onChange={(event) => setFresh({ ...fresh, name: event.target.value })} />
              </label>
              <input value={fresh.value} placeholder="valor" aria-label="Valor de la cookie nueva" spellCheck={false} onChange={(event) => setFresh({ ...fresh, value: event.target.value })} />
              <button className="secondary">Añadir</button>
            </form>
            <div className="weblab-b64">
              <p className="eyebrow">CONVERSOR BASE64</p>
              <input value={b64.text} aria-label="Texto para convertir" placeholder="texto o base64" spellCheck={false} onChange={(event) => setB64({ ...b64, text: event.target.value })} />
              <div className="button-row">
                <button type="button" className="secondary" onClick={() => setB64({ ...b64, out: encode(b64.text) })}>
                  Codificar
                </button>
                <button type="button" className="secondary" onClick={() => setB64({ ...b64, out: decode(b64.text) })}>
                  Decodificar
                </button>
                {b64.out && <code data-b64-out>{b64.out}</code>}
              </div>
            </div>
          </>
        )}
        {tab === "mesa" && (
          <form
            className="weblab-desk"
            onSubmit={(event) => {
              event.preventDefault();
              onFirstUse();
              void send(desk.method, desk.url.startsWith("/") ? desk.url : "/" + desk.url, desk.method === "GET" ? "" : desk.body, desk.times);
            }}
          >
            <p role="status">{page?`Último resultado: ${page.status} · ${page.url}`:"Sin envíos"} <button type="button" className="text-button" onClick={()=>setTab("pagina")}>Ver la página recibida</button></p>
            <p className="muted">Aquí escribes la petición a mano. El portal no distingue una petición hecha con un formulario de una escrita aquí: le llegan iguales.</p>
            <div className="weblab-desk-row">
              <label>
                Método
                <select aria-label="Método" value={desk.method} onChange={(event) => setDesk({ ...desk, method: event.target.value })}>
                  <option>GET</option>
                  <option>POST</option>
                </select>
              </label>
              <label className="grow">
                Dirección
                <input aria-label="Dirección" value={desk.url} spellCheck={false} onChange={(event) => setDesk({ ...desk, url: event.target.value })} />
              </label>
              <label>
                Enviar a la vez
                <select aria-label="Enviar a la vez" value={desk.times} onChange={(event) => setDesk({ ...desk, times: Number(event.target.value) })}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <option key={n} value={n}>
                      {n === 1 ? "1 (normal)" : n + " veces"}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <label>
              Cuerpo (solo en POST): campos separados por &amp;, cada uno como nombre=valor
              <textarea aria-label="Cuerpo (solo en POST): campos separados por &amp;, cada uno como nombre=valor" value={desk.body} spellCheck={false} placeholder="producto=4&cantidad=1" onChange={(event) => setDesk({ ...desk, body: event.target.value })} />
            </label>
            <button disabled={busy}>Enviar petición</button>
          </form>
        )}
      </div>
      {level.fix && <FixQuiz api="/api/season3" level={level} onChange={next=>onUpdate({level:next})}/>}
      {level.lab?.patched&&!level.completed&&<p className="notice">La corrección abre una sesión y una cesta de comprobación nuevas. Tus observaciones y notas se conservan. Repite el caso problemático y una operación normal.</p>}
      {level.lab && <p className="portal-checks" role="status">{level.lab.proof?'✓':'○'} Problema observado · {level.lab.patched?'✓':'○'} Arreglo aplicado · {level.lab.blocked?'✓':'○'} Abuso bloqueado · {level.lab.legitimate?'✓':'○'} Uso legítimo</p>}
      <div className="terminal-tips">
        <span>Portal de práctica: vive dentro del juego y no sale de tu ordenador.</span>
        <span className="terminal-keys">
          {code && (
            <button type="button" title="Copia al portapapeles el código que aparece en la página" onClick={() => void navigator.clipboard?.writeText(code).catch(() => undefined)}>
              Copiar {code.slice(0, 7)}…
            </button>
          )}
          <button
            type="button"
            title="Deja el portal de este nivel como al principio: cesta, sesiones y reservas"
            onClick={async () => {
              try {await api(base + "/reset", {});}catch(e){setError((e as Error).message);return;}
              setLog([]);
              setCookies({});
              trail.current = [];
              void send("GET", level.start ?? "/");
            }}
          >
            Reiniciar el portal
          </button>
        </span>
      </div>
    </div>
  );
}
