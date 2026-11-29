import { useContext, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { api, ApiError } from "./api";
import { Anatomy, Briefing, Scene, sceneLines } from "./Coach";
import { SeasonIdentity } from "./SeasonContext";
import { senderPortrait } from "./senderPortraits";
import { shopAudio } from "./world/sound";

export { SeasonIdentity };
interface Curiosity {
  id: string;
  title: string;
  clue: string;
  reachable: boolean;
  found: boolean;
  story?: string;
}
export interface Overview {
  season: { number: number; title: string; intro: string; how: string };
  active: number;
  total: number;
  acts: { number: number; title: string; intro: string; from: number; to: number; unlocked: boolean; completed: boolean }[];
  levels: { id: number; title: string; unlocked: boolean; completed: boolean }[];
  curiosities: Curiosity[];
  finished: boolean;
}
interface Hint {
  who: string;
  text: string;
}
export interface Level {
  id: number;
  act: number;
  actTitle: string;
  title: string;
  sender: string;
  brief: string;
  mission: string;
  concept: { title: string; text: string; analogy: string };
  anatomy?: { caption: string; parts: [string, string][] };
  tools: { cmd: string; does: string }[];
  steps: string[];
  hints: Hint[];
  hintsLeft: number;
  effect?: boolean;
  secret?: boolean;
  resume?: {observation:string;next:string};
  decision?: {name:string;label:string;placeholder?:string;choices?:string[]}[];
  webState?: any;
  prompt: string;
  home: string;
  /** Temporada 3: portal de práctica y página por la que empieza el nivel. */
  host?: string;
  board?: import("./RevisionBoard").BoardView;
  desk?: import("./GuardiaVisor").Desk;
  lab?: { prompt: string; proof: boolean; needsRepair: boolean; patched: boolean; blocked: boolean; legitimate: boolean; done: boolean; observations: string[]; clock: string };
  start?: string;
  fix?: { question: string; options: string[]; chosen?: number; feedback?: string; right?: boolean };
  completed: boolean;
  needsTransfer: boolean;
  takeaway?: string;
  cause?: string;
  transfer?: string;
  debrief?: string;
  everyday?: string;
  red?: string;
  blue?: string;
  closing?: string;
  actEnding?: { title: string; scene: string[]; learned: string[]; next: string };
}
interface Note {
  id: number;
  title: string;
  concept: string;
  takeaway?: string;
  cause?: string;
  transfer?: string;
  everyday: string;
}
interface Line {
  kind: "in" | "out" | "note";
  text: string;
  prompt?: string;
}
const ROMAN = ["I", "II", "III", "IV", "V", "VI"];
/** Lo que distingue una temporada de otra en esta pantalla: sus rutas, sus textos y su herramienta. */
export interface SeasonConfig {
  api: string;
  route: string;
  storage: string;
  label: string;
  loading: string;
  introTitle: string;
  introWork: [string, string];
  introNote: string;
  introButton: string;
  toolsHeading: string;
  toolsNote: string;
  keyHelp: string;
  transferHelp: string;
  /** Actos con pistas sencillas numeradas; en los demás hablan cuatro voces. */
  classicActs: number;
  effect?: boolean;
  tool: (level: Level, onFirstUse: () => void, onUpdate: (result: {level: Level; overview?: Overview}) => void) => ReactNode;
}

export function Terminal({ level, onFirstCommand, baseApi = "/api/season2", onUpdate }: { level: Level; onFirstCommand: () => void; baseApi?: string; onUpdate?: (result: {level: Level; overview?: Overview}) => void }) {
  const base = `${baseApi}/levels/${level.id}`;
  const [lines, setLines] = useState<Line[]>(() => [
    {
      kind: "note",
      text: "Terminal de práctica. Escribe una orden y pulsa Intro. Si no sabes por dónde empezar, escribe: help",
    },
    ...(level.resume && (level.secret || !level.prompt.endsWith("$"))
      ? [
          {
            kind: "note" as const,
            text: "Sesión reanudada donde la dejaste. Pulsa Ctrl+C si quieres cancelar y volver al símbolo $.",
          },
        ]
      : []),
  ]);
  const [prompt, setPrompt] = useState(level.prompt),
    [secret, setSecret] = useState(!!level.secret),
    [value, setValue] = useState("");
  const history = useRef<string[]>([]),
    cursor = useRef(0),
    draft = useRef(""),
    input = useRef<HTMLInputElement>(null),
    screen = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (screen.current) screen.current.scrollTop = screen.current.scrollHeight;
  }, [lines]);
  const queue = useRef<Promise<void>>(Promise.resolve()),
    place = useRef({ prompt: level.prompt, secret: !!level.secret });
  useEffect(() => {
    if (["/api/season4", "/api/season5"].includes(baseApi)) { place.current = {prompt:level.prompt,secret:false}; setPrompt(level.prompt); }
  }, [baseApi, level.prompt]);
  /** Una orden normal acaba en $; si no, la terminal está preguntando algo o dentro de ftp/smb. */
  const atShell = () => place.current.prompt.endsWith("$");
  function send(line: string, interrupt = false) {
    queue.current = queue.current.then(async () => {
      const hidden = place.current.secret && !interrupt,
        echo: Line = { kind: "in", text: hidden ? "" : line, prompt: place.current.prompt };
      if (!interrupt && atShell() && line.trim() === "clear") return setLines([]);
      if (!interrupt && atShell() && line.trim() === "history")
        return setLines((old) => [
          ...old,
          echo,
          { kind: "out", text: history.current.map((item, i) => `${String(i + 1).padStart(4)}  ${item}`).join("\n") },
        ]);
      try {
        const result = ["/api/season4", "/api/season5"].includes(baseApi) ? await api(base + "/action", {kind:"exec",line: interrupt ? "" : line}) : await api(base + "/exec", { line, interrupt });
        if (["/api/season4", "/api/season5"].includes(baseApi)) { result.prompt = result.status.prompt; onUpdate?.(result); }
        if(baseApi==='/api/season2')onUpdate?.(result);
        place.current = { prompt: result.prompt, secret: !!result.secret };
        setPrompt(result.prompt);
        setSecret(!!result.secret);
        setLines((old) => [...old, echo, ...(result.output ? [{ kind: "out" as const, text: result.output.replace(/\n$/, "") }] : [])].slice(-400));
      } catch (error) {
        setLines((old) => [...old, echo, { kind: "note", text: (error as Error).message }]);
      }
    });
  }
  /** Las órdenes se atienden en orden aunque se escriban deprisa: ninguna se pierde. */
  function submit() {
    const line = value;
    setValue("");
    if (line.trim() && !place.current.secret) {
      history.current.push(line);
      onFirstCommand();
    }
    if (line.trim()) shopAudio.playRequest();
    cursor.current = history.current.length;
    draft.current = "";
    send(line);
  }
  async function complete() {
    const head = value.slice(0, input.current?.selectionStart ?? value.length),
      start = Math.max(head.lastIndexOf(" "), head.lastIndexOf("|")) + 1,
      partial = head.slice(start),
      first = !head.slice(0, start).trim() || /\|\s*$/.test(head.slice(0, start));
    if ((!partial && first) || place.current.secret) return;
    try {
      const { options } = await api(base + "/complete", { partial, first });
      if (options.length === 1) setValue(head.slice(0, start) + options[0] + (options[0].endsWith("/") ? "" : " ") + value.slice(head.length));
      else if (options.length > 1) {
        let common = options[0] as string;
        for (const option of options) while (!option.startsWith(common)) common = common.slice(0, -1);
        if (common.length > partial.length) setValue(head.slice(0, start) + common + value.slice(head.length));
        setLines((old) => [...old, { kind: "in", text: value, prompt }, { kind: "out", text: options.join("   ") }]);
      }
    } catch {
      /* completar es una comodidad: si falla, no interrumpe */
    }
  }
  useEffect(()=>{
    if(baseApi!=='/api/season2')return;
    const previous=window.render_game_to_text;
    window.render_game_to_text=()=>JSON.stringify({season:2,level:level.id,completed:level.completed,prompt,secret,output:lines.filter(l=>l.kind==='out').slice(-2),coordinateSystem:'Terminal de texto.'});
    return()=>{window.render_game_to_text=previous;};
  },[baseApi,level.id,level.completed,prompt,secret,lines]);
  const lastCode = [...lines].reverse().flatMap((line) => (line.kind === "out" ? (line.text.match(/\b(?:UG|CT)-[0-9a-f]{4}-[0-9a-f-]{4,9}\b/g) ?? []) : []))[0];
  return (
    <div
      className="terminal"
      onClick={(event) => {
        if (!window.getSelection()?.toString() && !(event.target as HTMLElement).closest("button")) input.current?.focus({ preventScroll: true });
      }}
    >
      <div className="terminal-bar">
        <span aria-hidden="true">● ● ●</span>
        <strong>{prompt.endsWith("$") ? prompt.split(":")[0] : level.prompt.split(":")[0]}</strong>
        <span>red de práctica · no sale de tu ordenador</span>
      </div>
      <div className="terminal-screen" ref={screen} tabIndex={0} aria-label="Salida de la terminal" data-terminal-output>
        {lines.map((line, index) =>
          line.kind === "in" ? (
            <div key={index}>
              <span className="terminal-prompt">{line.prompt}</span> {line.text}
            </div>
          ) : (
            <pre key={index} className={line.kind === "note" ? "terminal-note" : ""}>
              {line.text.split("\n").map((row, at, rows) => (
                <span key={at} className={row.startsWith("  Pista:") ? "terminal-hint" : undefined}>
                  {row}
                  {at < rows.length - 1 ? "\n" : ""}
                </span>
              ))}
            </pre>
          ),
        )}
        <form
          className="terminal-line"
          onSubmit={(event) => {
            event.preventDefault();
            submit();
          }}
        >
          <label htmlFor="terminal-input" className="terminal-prompt">
            {prompt}
          </label>
          <input
            id="terminal-input"
            ref={input}
            value={value}
            type={secret ? "password" : "text"}
            aria-label={secret ? "Contraseña que pide la terminal" : "Orden para la terminal"}
            autoComplete="off"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            maxLength={500}
            onChange={(event) => setValue(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Tab" && !event.shiftKey && value.trim()) {
                event.preventDefault();
                void complete();
              } else if (event.ctrlKey && event.key.toLowerCase() === "l") {
                event.preventDefault();
                setLines([]);
              } else if (event.ctrlKey && event.key.toLowerCase() === "c" && input.current?.selectionStart === input.current?.selectionEnd) {
                event.preventDefault();
                setValue("");
                if (!atShell()) send("", true);
              } else if (event.key === "ArrowUp" || event.key === "ArrowDown") {
                event.preventDefault();
                if (place.current.secret) return;
                if (cursor.current === history.current.length) draft.current = value;
                cursor.current = Math.max(0, Math.min(history.current.length, cursor.current + (event.key === "ArrowUp" ? -1 : 1)));
                setValue(history.current[cursor.current] ?? draft.current);
              }
            }}
          />
        </form>
      </div>
      <div className="terminal-tips">
        <span>
          {secret
            ? "La terminal pide una contraseña: lo que escribas no se ve. Ctrl+C cancela."
            : prompt.endsWith("$")
              ? "Intro envía · ↑ recupera la anterior · Tab completa · Ctrl+L limpia"
              : "Estás dentro de otro programa: escribe help para ver qué admite, o Ctrl+C para salir."}
        </span>
        <span className="terminal-keys">
          <button
            type="button"
            onClick={() => {
              void complete();
              input.current?.focus({ preventScroll: true });
            }}
            disabled={secret}
          >
            Tab
          </button>
          {!prompt.endsWith("$") && (
            <button type="button" onClick={() => send("", true)}>
              Ctrl+C
            </button>
          )}
          {lastCode && (!level.decision && !level.effect || lastCode.startsWith("CT-")) && (
            <button
              type="button"
              title="Copia al portapapeles el último código que ha salido en la terminal"
              onClick={() => void navigator.clipboard?.writeText(lastCode).catch(() => undefined)}
            >
              Copiar {lastCode.slice(0, 7)}…
            </button>
          )}
        </span>
      </div>
    </div>
  );
}

function Curiosities({ api: base, items, onChange }: { api: string; items: Curiosity[]; onChange: (items: Curiosity[]) => void }) {
  const [code, setCode] = useState(""),
    [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const found = items.filter((item) => item.found).length;
  return (
    <details className="panel curiosities">
      <summary>
        <span className="eyebrow">CURIOSIDADES DE TRASTIENDA · OPCIONALES</span>
        <strong>
          {found} de {items.length} encontradas
        </strong>
      </summary>
      <p className="muted">
        Aquí hay cosas escondidas que ningún encargo pide. No hacen falta para avanzar: premian a quien mira donde nadie le ha mandado. Cada una enseña un código que empieza por CT-.
      </p>
      <ul className="curiosity-list">
        {items.map((item) => (
          <li key={item.id} className={item.found ? "found" : ""}>
            <span aria-hidden="true">{item.found ? "★" : "☆"}</span>
            <div>
              <strong>{item.title}</strong>
              <p>{item.found ? item.story : item.reachable ? item.clue : "Aún no has llegado al nivel donde se esconde."}</p>
            </div>
          </li>
        ))}
      </ul>
      <form
        className="curiosity-form"
        onSubmit={async (event) => {
          event.preventDefault();
          try {
            const result = await api(base + "/curiosities", { code });
            onChange(result.curiosities);
            setCode("");
            shopAudio.playCuriosity();
            setMessage({ ok: true, text: "Apuntada: " + result.curiosities.find((item: Curiosity) => item.id === result.found).title });
          } catch (e) {
            shopAudio.playError();
            setMessage({ ok: false, text: (e as Error).message });
          }
        }}
      >
        <label htmlFor="curiosity-code">He encontrado una curiosidad</label>
        <div>
          <input id="curiosity-code" value={code} placeholder="CT-xxxx-xxxx" autoComplete="off" spellCheck={false} onChange={(event) => setCode(event.target.value)} required />
          <button className="secondary">Apuntar</button>
        </div>
        {message && (
          <p role="status" className={message.ok ? "success" : "error"}>
            {message.text}
          </p>
        )}
      </form>
    </details>
  );
}

function FieldNotebook({ api: base, label, onClose }: { api: string; label: string; onClose: () => void }) {
  const [notes, setNotes] = useState<Note[] | null>(null);
  useEffect(() => {
    api(base + "/notebook")
      .then((data) => setNotes(data.notes))
      .catch(() => setNotes([]));
  }, [base]);
  const asText = () =>
    `CUADERNO DE CAMPO · Última Gota, ${label}\n\n` +
    (notes ?? [])
      .map((note) =>
        [`${String(note.id).padStart(2, "0")}. ${note.title} — ${note.concept}`, note.takeaway ? `   Qué vi: ${note.takeaway}` : "", note.cause ? `   Por qué pasaba: ${note.cause}` : "", note.transfer ? `   Dónde lo volvería a mirar: ${note.transfer}` : "", `   En la vida real: ${note.everyday}`]
          .filter(Boolean)
          .join("\n"),
      )
      .join("\n\n") +
    "\n";
  return (
    <section className="panel field-notebook" aria-label="Cuaderno de campo">
      <div className="field-notebook-head">
        <div>
          <p className="eyebrow">CUADERNO DE CAMPO</p>
          <h2>Lo que te llevas fuera de la tienda</h2>
        </div>
        <div className="button-row">
          {!!notes?.length && (
            <a className="button secondary" download="cuaderno-de-campo.txt" href={"data:text/plain;charset=utf-8," + encodeURIComponent(asText())}>
              Descargar como texto
            </a>
          )}
          <button type="button" className="secondary" onClick={onClose}>
            Cerrar
          </button>
        </div>
      </div>
      {!notes && <p>Abriendo el cuaderno…</p>}
      {notes && !notes.length && <p className="muted">Todavía está en blanco. Cada nivel que cierres añade una página con tus notas y con el sitio donde eso mismo ocurre fuera de aquí.</p>}
      {notes?.map((note) => (
        <article key={note.id} className="field-note">
          <h3>
            <span>{String(note.id).padStart(2, "0")}</span> {note.concept}
          </h3>
          <dl>
            {note.takeaway && (
              <>
                <dt>Qué vi</dt>
                <dd>{note.takeaway}</dd>
              </>
            )}
            {note.cause && (
              <>
                <dt>Por qué pasaba</dt>
                <dd>{note.cause}</dd>
              </>
            )}
            {note.transfer && (
              <>
                <dt>Dónde lo volvería a mirar</dt>
                <dd>{note.transfer}</dd>
              </>
            )}
            <dt>En la vida real</dt>
            <dd>{note.everyday}</dd>
          </dl>
        </article>
      ))}
    </section>
  );
}

export function FixQuiz({ api: base, level, onChange }: { api: string; level: Level; onChange: (level: Level) => void }) {
  const fix = level.fix!,
    [choice, setChoice] = useState<number | undefined>(fix.chosen),
    [error, setError] = useState("");
  return (
    <section className="fix-quiz" aria-label="Elegir el arreglo">
      <p className="eyebrow">GORRA AZUL · AHORA TE TOCA ARREGLARLO</p>
      <h2>{fix.question}</h2>
      <form
        onSubmit={async (event) => {
          event.preventDefault();
          if (choice === undefined) return;
          try {
            onChange((await api(`${base}/levels/${level.id}/fix`, { choice })).level);
            setError("");
          } catch (e) {
            setError((e as Error).message);
          }
        }}
      >
        <fieldset>
          <legend className="visually-hidden">Opciones de arreglo</legend>
          {fix.options.map((option, index) => (
            <label className="radio" key={option}>
              <input type="radio" name={"fix-" + level.id} checked={choice === index} onChange={() => setChoice(index)} />
              <span>{option}</span>
            </label>
          ))}
        </fieldset>
        <button className="secondary" disabled={choice === undefined}>
          {fix.chosen === undefined ? "Proponer este arreglo" : "Cambiar mi propuesta"}
        </button>
      </form>
      {fix.feedback && (
        <p role="status" className={fix.right ? "success" : "notice"}>
          <strong>{fix.right ? "Ese es el arreglo." : "Ese no basta."}</strong> {fix.feedback}
        </p>
      )}
      {error && <p className="error">{error}</p>}
    </section>
  );
}

function parseActSceneLine(line: string) {
  const m = /^(Doña Carmen|[A-ZÁÉÍÓÚ][a-záéíóúüñ]{1,15})(?:,\s*([^:]{1,40})|\s*\(([^)]{1,40})\))?:\s+(.+)$/u.exec(line);
  return m ? { speaker: m[1], aside: m[2] ?? m[3] ?? "", text: m[4] } : null;
}

export function Season({ cfg }: { cfg: SeasonConfig }) {
  const identity=useContext(SeasonIdentity);
  const [answer,setAnswer]=useState<Record<string,string>>({});
  const [noteSaved,setNoteSaved]=useState(false);
  const [rejections,setRejections]=useState(0);
  const [overview, setOverview] = useState<Overview | null>(null),
    [level, setLevel] = useState<Level | null>(null),
    [selected, setSelected] = useState(0),
    [error, setError] = useState(""),
    [fields, setFields] = useState<Record<string, string>>({}),
    [key, setKey] = useState(""),
    [takeaway, setTakeaway] = useState(""),
    [cause, setCause] = useState(""),
    [transfer, setTransfer] = useState(""),
    [notebook, setNotebook] = useState(false),
    [busy, setBusy] = useState(false),
    [typed, setTyped] = useState(false);
  const [intro, setIntro] = useState(false);
  /* Se lee al dibujar por primera vez: después, la navegación general reescribe la dirección. */
  const askedLevel = useRef(Number(location.pathname.split("/")[2]));
  const open = useCallback(async (n: number) => {
    setLevel(null);
    setFields({});
    setError("");
    setKey("");
    setTakeaway("");
    setCause("");
    setTransfer("");
    setTyped(false);
    try {
      const loaded=await api<Level>(`${cfg.api}/levels/${n}`);
      setLevel(loaded);setAnswer({});setRejections(0);setNoteSaved(false);
      setTakeaway(loaded.takeaway??'');setCause(loaded.cause??'');setTransfer(loaded.transfer??'');
      setSelected(n);
      history.replaceState({}, "", `/${cfg.route}/${n}`);
    } catch (e) {
      setError((e as Error).message);
    }
  }, [cfg]);
  useEffect(() => {
    api<Overview>(cfg.api)
      .then((data) => {
        setOverview(data);
        const asked = askedLevel.current;
        return open(asked >= 1 && asked <= Math.min(data.active, data.total) ? asked : Math.min(data.active, data.total));
      })
      .catch((e) => setError(e.message));
  }, [open]);
  const applyUpdate = useCallback(
    (result: { level?: Level; overview?: Overview }) => {
      if (result.level) {
        if (!level?.completed && result.level.completed) shopAudio.playLevelComplete();
        setLevel(result.level);
      }
      if (result.overview) setOverview(result.overview);
    },
    [level?.completed],
  );
  if (!overview) return error ? <p className="error">{error}</p> : <p>{cfg.loading}</p>;
  const { season } = overview;
  const guided = !!level?.steps.length;
  const act = overview.acts.find((item) => selected >= item.from && selected <= item.to) ?? overview.acts[0];
  const done = overview.levels.filter((item) => item.completed).length;
  const pendingWork = level && !level.completed ? (
    <>
          {level.decision && (
            <form
              className="panel decision-form"
              onSubmit={async (e) => {
                e.preventDefault();
                setBusy(true);
                try {
                  const r = await api(`${cfg.api}/levels/${level.id}/decision`, { answer });
                  applyUpdate(r);
                  if (r.level?.completed) {
                    requestAnimationFrame(() =>
                      document.getElementById("level-closing")?.scrollIntoView({ block: "start", behavior: "smooth" }),
                    );
                  } else {
                    shopAudio.playSuccess();
                  }
                  setError("");
                } catch (e) {
                  shopAudio.playError();
                  setError((e as Error).message);
                  setRejections((v) => v + 1);
                } finally {
                  setBusy(false);
                }
              }}
            >
              <h2>Contrastar el encargo</h2>
              <p>Escribe los datos que has observado en la terminal. Puedes usar distintas órdenes para llegar a ellos.</p>
              {level.decision.map((f) => (
                <div className="decision-field" key={f.name}>
                  <label>
                    {f.label}
                    <input
                      name={f.name}
                      value={answer[f.name] ?? ""}
                      placeholder={f.placeholder}
                      maxLength={300}
                      required
                      onChange={(e) => setAnswer({ ...answer, [f.name]: e.target.value })}
                    />
                  </label>
                  {!!f.choices?.length && (
                    <div className="decision-choices" role="group" aria-label={`Opciones para ${f.label}`}>
                      {f.choices.map((option) => (
                        <button
                          key={option}
                          type="button"
                          className={"secondary decision-chip" + ((answer[f.name] ?? "").trim().toLowerCase() === option ? " active" : "")}
                          aria-pressed={(answer[f.name] ?? "").trim().toLowerCase() === option}
                          onClick={() => setAnswer({ ...answer, [f.name]: option })}
                        >
                          {option}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ))}
              <button disabled={busy}>Contrastar datos</button>
              {error && (
                <p role="alert" className="error">
                  {error}
                </p>
              )}
              {rejections >= 2 && (
                <p className="notice">Puedes pedir una pista en «Ayuda del nivel» y volver a contrastar sin perder nada.</p>
              )}
            </form>
          )}
          {cfg.effect || level.effect || level.decision ? level.decision && !level.lab?.proof ? null : <section className="panel" role="status"><h2>{level.lab?.proof ? "Ahora comprueba el arreglo" : "La misión sigue abierta"}</h2><p>{level.lab?.proof ? "Las pruebas del encargo están contrastadas. Aplica una corrección y repite las dos comprobaciones en la herramienta: abuso bloqueado y uso legítimo." : cfg.api === "/api/season2" ? "Las acciones en la terminal se comprueban al vuelo. El nivel se cierra en cuanto demuestres el acceso o lectura que pide el encargo." : "Las acciones en las herramientas dejan observaciones. El nivel se cierra al conseguir el efecto del encargo."}</p></section> : (
            <form
              className="panel key-form"
              onSubmit={async (event) => {
                event.preventDefault();
                setBusy(true);
                setFields({});
                setError("");
                try {
                  const result = await api(`${cfg.api}/levels/${level.id}/key`, { key, takeaway, cause, transfer });
                  shopAudio.playLevelComplete();
                  setLevel(result.level);
                  setOverview(result.overview);
                  requestAnimationFrame(() => document.getElementById("level-closing")?.scrollIntoView({ block: "start", behavior: "smooth" }));
                } catch (e) {
                  shopAudio.playError();
                  setError((e as Error).message);
                  setFields(e instanceof ApiError ? e.fields : {});
                } finally {
                  setBusy(false);
                }
              }}
            >
              <h2>He encontrado la clave</h2>
              <label htmlFor="level-key">Clave del nivel</label>
              <input
                id="level-key"
                className="key-input"
                value={key}
                placeholder="UG-xxxx-xxxx-xxxx"
                autoComplete="off"
                spellCheck={false}
                aria-invalid={!!fields.key}
                onChange={(event) => setKey(event.target.value)}
                required
              />
              {fields.key ? <small className="field-error">{fields.key}</small> : <p className="field-help">{cfg.keyHelp}</p>}
              <p className="eyebrow notebook-heading">TU CUADERNO DE CAMPO · OPCIONAL · SE GUARDA PARA TI, NADIE LO PUNTÚA</p>
              <div className="form-grid notes-grid">
                <div>
                  <label htmlFor="level-takeaway">Qué he visto o hecho</label>
                  <textarea id="level-takeaway" value={takeaway} maxLength={400} aria-invalid={!!fields.takeaway} onChange={(event) => setTakeaway(event.target.value)} />
                  {fields.takeaway ? <small className="field-error">{fields.takeaway}</small> : <p className="field-help">Con tus palabras, en una frase.</p>}
                </div>
                <div>
                  <label htmlFor="level-cause">Por qué pasaba</label>
                  <textarea id="level-cause" value={cause} maxLength={400} aria-invalid={!!fields.cause} onChange={(event) => setCause(event.target.value)} />
                  {fields.cause ? <small className="field-error">{fields.cause}</small> : <p className="field-help">Qué había por dentro para que ocurriera.</p>}
                </div>
                <div>
                  <label htmlFor="level-transfer">Dónde volvería a mirar esto fuera de la tienda</label>
                  <textarea id="level-transfer" value={transfer} maxLength={400} aria-invalid={!!fields.transfer} onChange={(event) => setTransfer(event.target.value)} />
                  {fields.transfer ? <small className="field-error">{fields.transfer}</small> : <p className="field-help">{cfg.transferHelp}</p>}
                </div>
              </div>
              <button disabled={busy}>{busy ? "Comprobando…" : "Comprobar clave"}</button>
              {error && <p className="error">{error}</p>}
            </form>)}
    </>
  ) : null;
  return (
    <div className="season-two">
      <div className="eyebrow">
        TEMPORADA {season.number} · {season.title.toUpperCase()} / ACTO {ROMAN[act.number - 1]} · {act.title.toUpperCase()}
      </div>
      <div className="chapter-heading">
        <div>
          <p className="case-ref">
            NIVEL {String(selected).padStart(2, "0")} DE {String(overview.total).padStart(2, "0")}
          </p>
          <h1>{level?.title ?? season.title}</h1>
        </div>
        <div className="button-row heading-actions">
          <button type="button" className="text-button howto-toggle" aria-expanded={intro} onClick={() => setIntro((value) => !value)}>
            ¿Cómo funciona?
          </button>
          <button type="button" className="text-button" aria-expanded={notebook} onClick={() => setNotebook((value) => !value)}>
            Cuaderno de campo ({done})
          </button>
        </div>
        <span className={"status " + (level?.completed ? "good" : "")}>{level?.completed ? "Resuelto" : "En curso"}</span>
      </div>
      <p className="season-progress-summary" role="status">{done} de {overview.total} misiones resueltas · Acto {ROMAN[act.number-1]} · Nivel {selected}</p>
      {intro && (
        <section className="panel welcome" aria-label={"Cómo funciona la " + cfg.label}>
          <h2>{cfg.introTitle}</h2>
          <p>{season.intro}</p>
          <p>{season.how}</p>
          <ol className="howto-steps">
            <li>
              <strong>Lee el encargo.</strong> Alguien de la tienda necesita algo concreto.
            </li>
            <li>
              <strong>{cfg.introWork[0]}</strong> {cfg.introWork[1]}
            </li>
            <li>
              <strong>{cfg.effect ? "Comprueba los efectos." : "Contrasta lo que has visto."}</strong> {cfg.effect ? "El escenario reconoce el resultado. Si hay un arreglo, aplícalo, repite el abuso y comprueba el uso legítimo. El cuaderno es opcional." : "Debajo de la terminal eliges los datos que has encontrado. Si coinciden con los de tu partida, el nivel se cierra y se abre el siguiente. Solo dos niveles piden pegar una clave, y te lo dicen. Si quieres, apunta en tu cuaderno de campo qué has visto y dónde volverías a mirarlo fuera de aquí: es opcional y es para ti."}
            </li>
          </ol>
          <p className="howto-help">
            {cfg.introNote}
          </p>
          <button
            type="button"
            onClick={() => {
              try {
                localStorage.setItem(cfg.storage, "seen");
              } catch {
                /* sin almacenamiento, solo se vuelve a mostrar */
              }
              setIntro(false);
            }}
          >
            {cfg.introButton}
          </button>
        </section>
      )}
      {notebook && <FieldNotebook api={cfg.api} label={cfg.label} onClose={() => setNotebook(false)} />}
      <details className="panel season-nav-drawer">
        <summary>
          Actos y niveles · Acto {ROMAN[act.number - 1]}: {act.title} ({done}/{overview.total} resueltos)
        </summary>
        <nav className="act-tabs" aria-label="Actos de la temporada">
          {overview.acts.map((item) => (
            <button
              key={item.number}
              type="button"
              className={"act-tab " + (item.number === act.number ? "current" : "")}
              disabled={!item.unlocked}
              aria-current={item.number === act.number ? "true" : undefined}
              onClick={() => open(Math.min(Math.max(overview.active, item.from), item.to, overview.total))}
            >
              <small>
                ACTO {ROMAN[item.number - 1]} {item.completed ? "· ✓" : item.unlocked ? "" : "· cerrado"}
              </small>
              {item.title}
            </button>
          ))}
        </nav>
        <ol className="case-progress level-progress" aria-label={"Niveles del acto " + ROMAN[act.number - 1]}>
          {overview.levels.slice(act.from - 1, act.to).map((item) => (
            <li key={item.id} className={item.id === selected ? "current" : ""}>
              <button
                type="button"
                className="level-chip"
                disabled={!item.unlocked}
                aria-current={item.id === selected ? "step" : undefined}
                title={item.title}
                onClick={() => open(item.id)}
              >
                <span>{item.completed ? "✓" : item.id}</span>
                {item.unlocked ? item.title : "Cerrado"}
              </button>
            </li>
          ))}
        </ol>
      </details>
      {level && level.id === act.from && !level.completed && act.intro && (
        <p className="act-intro">
          <strong>Acto {ROMAN[act.number - 1]}.</strong> {act.intro}
        </p>
      )}
      {error && !level && <p className="error">{error}</p>}
      {level && (
        <>
          <Briefing key={level.id} sender={level.sender} alias={identity.alias} text={level.brief} terms={identity.terms} />
          {level.resume && <details className="panel resume-card"><summary>Dónde lo dejaste</summary><p><strong>Encargo:</strong> {level.mission}</p><p>{level.resume.observation}</p><p><strong>Siguiente tarea:</strong> {level.resume.next}</p></details>}
          <section className="mission-card compact" aria-label="Tu misión y el concepto de hoy">
            <div className="mission-main">
              <p className="eyebrow">TU MISIÓN · EN UNA FRASE</p>
              <p className="mission-text">{level.mission}</p>
              <span className="mission-tag">
                {cfg.api === "/api/season2"
                  ? level.decision
                    ? "Se completa consultando en la terminal y contrastando debajo"
                    : level.effect
                      ? "Se completa al demostrar el acceso o lectura en la terminal"
                      : "Se supera con una clave UG-…"
                  : cfg.effect || level.effect || level.decision
                    ? "Se completa por acciones y datos contrastados"
                    : "Se supera con una clave UG-…"}
              </span>
            </div>
            <details className="mission-concept" open={level.id === 1 && !level.completed}>
              <summary>
                <span className="eyebrow">CONCEPTO · NIVEL {String(level.id).padStart(2, "0")}</span> <strong>{level.concept.title}</strong>
              </summary>
              <p>{level.concept.text}</p>
              <p className="analogy">
                <strong>Para entenderlo:</strong> {level.concept.analogy}
              </p>
              {level.anatomy && <Anatomy anatomy={level.anatomy} />}
            </details>
          </section>
          <div className="terminal-grid">
            <div className="season-work">
            <div key={level.id} className="season-tool">{cfg.tool(level, () => setTyped(true), applyUpdate)}</div>
            {pendingWork}
            </div>
            <aside className="tools-column" aria-label="Ayuda del nivel">
              <section className="panel">
                <p className="eyebrow">{cfg.toolsHeading}</p>
                <dl className="tools">
                  {level.tools.map((tool) => (
                    <div key={tool.cmd}>
                      <dt>
                        <code>{tool.cmd}</code>
                      </dt>
                      <dd>{tool.does}</dd>
                    </div>
                  ))}
                </dl>
                <p className="muted">{cfg.toolsNote}</p>
              </section>
              {guided && !level.completed && (
                <section className="coach">
                  <p className="eyebrow">LARA · PASO A PASO</p>
                  <ol className="howto-steps">
                    {level.steps.map((step) => (
                      <li key={step}>{step}</li>
                    ))}
                  </ol>
                  {!typed && <p className="muted">En los primeros niveles te acompaño. Más adelante solo tendrás el encargo y las órdenes.</p>}
                </section>
              )}
              {!level.completed && (
                <section className="panel">
                  <div className="hints-head"><p className="eyebrow">PISTAS · SIN PENALIZACIÓN</p><button type="button" className="text-button" onClick={()=>{setRejections(v=>v+1);void api('/api/study/event',{season:season.number,chapter:level.id,kind:'stuck'}).catch(()=>{});}}>Me he atascado</button></div>{rejections>0&&<p className="muted">Puedes dejarlo aquí y volver, cambiar de temporada o pedir la siguiente pista. Todo lo conseguido se conserva.</p>}
                  {!guided && !level.hints.length && (
                    <p className="muted">
                      {level.act <= cfg.classicActs
                        ? "Aquí ya no hay pasos: tienes el encargo, las órdenes y, si las pides, tres pistas de menos a más."
                        : "Si te atascas, pregunta. Primero habla quien estaba allí, luego Nico cuenta cómo lo montó, después Lara lo compara con otro sitio y, al final, te dice qué mirar antes."}
                    </p>
                  )}
                  {level.hints.map((hint, index) => {
                    const p = hint.who ? senderPortrait(hint.who) : undefined;
                    return (
                      <div className="coach-hint" key={index}>
                        <span className="hint-speaker">
                          {p && <img className="scene-face" src={p} alt="" width={30} height={30} />}
                          <strong>{hint.who || `Pista ${index + 1}`}.</strong>
                        </span>{" "}
                        {hint.text}
                      </div>
                    );
                  })}
                  {level.hintsLeft > 0 ? (
                    <button
                      type="button"
                      className="secondary"
                      disabled={busy}
                      onClick={async () => {
                        try {
                          const result = await api(`${cfg.api}/levels/${level.id}/hint`, {});
                          setLevel({ ...level, hints: result.hints, hintsLeft: result.hintsLeft });
                        } catch (e) {
                          setError((e as Error).message);
                        }
                      }}
                    >
                      {level.act <= cfg.classicActs ? (level.hints.length ? "Otra pista" : "Dame una pista") : ["Preguntar a quien estaba allí", "¿Cómo lo montó Nico?", "¿Dónde más pasa esto?", "Lara, ¿qué miro antes?"][level.hints.length]}
                    </button>
                  ) : (
                    <p className="muted">{level.act <= cfg.classicActs ? "No quedan más pistas: la última ya dice la orden exacta." : "No quedan más ayudas. Aquí nadie te dicta la solución: los datos de tu partida son distintos a los de cualquier otra."}</p>
                  )}
                </section>
              )}
            </aside>
          </div>
          {level.completed && (
            <section className="closing victory-card" id="level-closing">
              <p className="eyebrow victory-badge">★ NIVEL {String(level.id).padStart(2, "0")} COMPLETADO</p>
              <h2>Nivel resuelto</h2>
              <p>{level.debrief}</p>
              <div className="transfer-compare">
                <div>
                  <p className="eyebrow">TU CUADERNO</p>
                  <p>{level.takeaway || (!level.cause && !level.transfer ? "No apuntaste nada en este nivel. No pasa nada: las notas son para ti." : "")}</p>
                  {level.cause && (
                    <p>
                      <strong>Por qué pasaba:</strong> {level.cause}
                    </p>
                  )}
                  {level.transfer && (
                    <p>
                      <strong>Dónde lo volverías a mirar:</strong> {level.transfer}
                    </p>
                  )}
                </div>
                <div>
                  <p className="eyebrow">DÓNDE PASA FUERA DE AQUÍ</p>
                  <p>{level.everyday}</p>
                </div>
              </div>
              <div className="lens-grid">
                <div className="lens lens-red">
                  <p className="eyebrow">EQUIPO ROJO · CÓMO LO USA QUIEN ATACA</p>
                  <p>{level.red}</p>
                </div>
                <div className="lens lens-blue">
                  <p className="eyebrow">EQUIPO AZUL · CÓMO SE DEFIENDE</p>
                  <p>{level.blue}</p>
                </div>
              </div>
              {level.closing && sceneLines(level.closing) ? (
                <Scene text={level.closing} terms={identity.terms} />
              ) : (
                (level.closing ?? "").split(/(?<=[.?!»…]) (?=[A-ZÁÉÍÓÚ][A-Za-zÁÉÍÓÚÜÑáéíóúüñ ]{1,35}: )/).map((line) => (
                  <p className="character-reaction" key={line}>
                    {line}
                  </p>
                ))
              )}
              {!cfg.effect && level.fix && <FixQuiz api={cfg.api} level={level} onChange={setLevel} />}
              {level.actEnding && (
                <section className="act-closing">
                  <h3>{level.actEnding.title}</h3>
                  <div className="scene act-scene">
                    {level.actEnding.scene.map((line) => {
                      const parsed = parseActSceneLine(line);
                      const portrait = parsed ? senderPortrait(parsed.speaker) : undefined;
                      const speakerKey = parsed ? parsed.speaker.trim().toLowerCase() : "";
                      return parsed ? (
                        <div key={line} className="scene-line" data-speaker={speakerKey}>
                          <div className="scene-portrait-wrap" aria-hidden="true">
                            {portrait ? (
                              <img className="scene-face" src={portrait} alt="" width={44} height={44} />
                            ) : (
                              <span className="scene-initial">{parsed.speaker[0]}</span>
                            )}
                          </div>
                          <div className="scene-speech">
                            <div className="scene-speaker-row">
                              <strong>{parsed.speaker}</strong>
                              {parsed.aside && <em>{parsed.aside}</em>}
                            </div>
                            <p className="bubble">{parsed.text}</p>
                          </div>
                        </div>
                      ) : (
                        <p key={line} className="scene-setting">
                          {line}
                        </p>
                      );
                    })}
                  </div>
                  <p className="eyebrow">LO QUE YA SABES HACER</p>
                  <ul>
                    {level.actEnding.learned.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                  <p>{level.actEnding.next}</p>
                </section>
              )}
              <div className="button-row victory-actions">
                {level.id < overview.total && (
                  <button
                    type="button"
                    onClick={() => {
                      shopAudio.playDialogueAdvance();
                      void open(level.id + 1);
                      window.scrollTo({ top: 0 });
                    }}
                  >
                    {level.actEnding ? "Empezar el siguiente acto →" : "Abrir el siguiente nivel →"}
                  </button>
                )}
                <a className="button-link secondary" href="/">
                  ← Volver al barrio
                </a>
              </div>
            </section>
          )}
          {(cfg.effect||level.effect||level.decision||level.completed)&&<details className="panel common-notes"><summary>Escribir o editar mis notas · opcional</summary><form onSubmit={async e=>{e.preventDefault();try{const r=await api(`${cfg.api}/levels/${level.id}/notes`,{takeaway,cause,transfer});setLevel(r.level);setNoteSaved(true);setError('');}catch(e){setError((e as Error).message);}}}><label>Qué he visto o hecho<textarea value={takeaway} maxLength={400} onChange={e=>{setTakeaway(e.target.value);setNoteSaved(false);}}/></label><label>Por qué pasaba<textarea value={cause} maxLength={400} onChange={e=>{setCause(e.target.value);setNoteSaved(false);}}/></label><label>Dónde volvería a mirar esto fuera de la tienda<textarea value={transfer} maxLength={400} onChange={e=>{setTransfer(e.target.value);setNoteSaved(false);}}/></label><button className="secondary">Guardar notas</button>{noteSaved&&<p role="status">Notas guardadas. Puedes cambiarlas cuando quieras.</p>}</form></details>}
          {level.completed && level.id===overview.total && <section className="panel season-transition"><h2>Lo que queda en la tienda</h2><p>El progreso está guardado en esta partida. Puedes repasar las misiones abiertas y conservar una copia antes de seguir.</p><div className="button-row"><a className="button secondary" href="/cuaderno">Abrir el cuaderno común</a><a className="button secondary" href="/guardar">Guardar y recuperar</a>{season.number<6&&<a className="button" href={['','','/portal','/obrador','/revision','/guardia'][season.number]}>Continuar a la temporada {season.number+1}</a>}</div></section>}
          <Curiosities api={cfg.api} items={overview.curiosities} onChange={(curiosities) => setOverview({ ...overview, curiosities })} />
        </>
      )}
    </div>
  );
}

const SEASON_TWO: SeasonConfig = {
  api: "/api/season2",
  route: "terminal",
  storage: "ug-season2-intro",
  label: "Temporada 2",
  loading: "Abriendo la trastienda…",
  introTitle: "Detrás de la web hay una máquina",
  introWork: ["Trabaja en la terminal.", "A la derecha tienes las órdenes que puedes necesitar. En los primeros niveles, además, los pasos."],
  introNote:
    "La terminal y la red son de mentira en el buen sentido: están dentro del juego, no instalan nada, no pueden tocar tu ordenador y no salen a Internet. Las pistas no penalizan. Lo que aprendes aquí solo se usa en sistemas tuyos o con permiso de su dueño.",
  introButton: "Entendido, a la terminal",
  toolsHeading: "ÓRDENES QUE PUEDES NECESITAR",
  toolsNote: "«man» y el nombre de una orden te da un ejemplo.",
  keyHelp: "Selecciónala en la terminal con el ratón, cópiala y pégala aquí.",
  transferHelp: "Tu casa, tu trabajo, otra web… Al cerrar el nivel lo comparas con lo que suele pasar.",
  classicActs: 1,
  tool: (level, onFirstUse,onUpdate) => <Terminal level={level} onFirstCommand={onFirstUse} onUpdate={onUpdate} />,
};
export const SeasonTwo = () => <Season cfg={SEASON_TWO} />;
