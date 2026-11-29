import { lazy, Suspense, useCallback, useEffect, useState, useRef } from "react";
import type {
  ChapterView,
  StateView,
  WorkspaceView,
} from "../../../shared/types";
import { api, setCsrf, ApiError } from "./api";
import { Workspace } from "./Workspace";
import { SeasonIdentity } from "./SeasonContext";
import { shopAudio } from "./world/sound";

const preloadShopPreview = () => import("./ShopPreview");
const ShopPreview = lazy(preloadShopPreview);
const ProfessorDashboard = lazy(() =>
  import("./ProfessorDashboard").then((m) => ({ default: m.ProfessorDashboard })),
);
const Notebook = lazy(() =>
  import("./Notebook").then((m) => ({ default: m.Notebook })),
);
const Recovery = lazy(() =>
  import("./Recovery").then((m) => ({ default: m.Recovery })),
);
const SeasonTwo = lazy(() =>
  import("./SeasonTwo").then((m) => ({ default: m.SeasonTwo })),
);
const SeasonThree = lazy(() =>
  import("./SeasonThree").then((m) => ({ default: m.SeasonThree })),
);
const SeasonFour = lazy(() =>
  import("./SeasonFour").then((m) => ({ default: m.SeasonFour })),
);
const SeasonFive = lazy(() =>
  import("./SeasonFive").then((m) => ({ default: m.SeasonFive })),
);
const SeasonSix = lazy(() =>
  import("./SeasonSix").then((m) => ({ default: m.SeasonSix })),
);
const viewPaths = {
  case: "expediente",
  notebook: "cuaderno",
  glossary: "glosario",
  recovery: "guardar",
  diagnostic: "ayuda",
  professor: "profesor",
  season2: "terminal",
  season3: "portal",
  season4: "obrador",
  season5: "revision",
  season6: "guardia",
  shop: "barrio",
};
function routeView(): View {
  if (location.pathname === "/") return "shop";
  const slug = location.pathname.split("/")[1];
  if (slug === "tienda-2d") return "shop";
  return (Object.entries(viewPaths).find(
    ([, path]) => slug === path,
  )?.[0] ?? "shop") as View;
}
type View =
  | "case"
  | "notebook"
  | "glossary"
  | "recovery"
  | "diagnostic"
  | "professor"
  | "season2"
  | "season3"
  | "season4"
  | "season5"
  | "season6"
  | "shop";
export function App() {
  const [state, setState] = useState<StateView | null>(null),
    [chapter, setChapter] = useState<ChapterView | null>(null),
    [selected, setSelected] = useState(
      Number(location.pathname.match(/^\/expediente\/(\d+)$/)?.[1]) || 1,
    ),
    [seasonsOpen, setSeasonsOpen] = useState(false),
    [view, setView] = useState<View>(routeView),
    [busy, setBusy] = useState(false),
    [notice, setNotice] = useState(""),
    [error, setError] = useState(""),
    [glossary, setGlossary] = useState<any[]>([]),
    [diagnostic, setDiagnostic] = useState<any>(null),
    [teacher, setTeacher] = useState<any>(null),
    [teacherChapter,setTeacherChapter]=useState(1),
    [large, setLarge] = useState(
      () => localStorage.getItem("ug-large-type") === "yes",
    );
  const [feedbackPath, setFeedbackPath] = useState(""),
    [fieldErrors, setFieldErrors] = useState<Record<string, string>>({}),
    [menuOpen, setMenuOpen] = useState(false),
    [muted, setMuted] = useState(() => shopAudio.isMuted()),
    [enteredFromShop, setEnteredFromShop] = useState(false);
  const workspaceRequest = useRef(0),
    selectedRef = useRef(selected),
    menuBtnRef = useRef<HTMLButtonElement>(null),
    drawerRef = useRef<HTMLElement>(null);
  function navigate(next: View, n = selected) {
    if (next === "case" && state)
      n = Math.max(1, Math.min(n, state.active, state.implementedChapters));
    setView(next);
    if (n !== selected) {
      workspaceRequest.current++;
      selectedRef.current = n;
      setSelected(n);
      setChapter(null);
    }
    if (next === "shop" && location.pathname === "/") {
      history.pushState({}, "", `/${viewPaths.shop}`);
    }
    setNotice("");
    setError("");
    setFieldErrors({});
    setMenuOpen(false);
  }
  const initialized = useRef(false);
  const lastRoute = useRef(`${routeView()}:${selected}`);
  useEffect(() => {
    if (!menuOpen) return;
    requestAnimationFrame(() => {
      drawerRef.current?.querySelector<HTMLButtonElement>(".drawer-close")?.focus();
    });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setMenuOpen(false);
        menuBtnRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen]);
  useEffect(() => {
    if (view === "case" && chapter?.number !== selected) return;
    const route = `${view}:${selected}`;
    if (route !== lastRoute.current) {
      document.getElementById("main")?.focus({ preventScroll: true });
      lastRoute.current = route;
    }
  }, [view, selected, chapter?.number]);
  const refresh = useCallback(async (requestedChapter?: number) => {
    const request = ++workspaceRequest.current;
    const result = await api<WorkspaceView>(
      "/api/workspace" +
        (requestedChapter ? `?chapter=${requestedChapter}` : ""),
    );
    if (request === workspaceRequest.current) {
      setCsrf(result.state.csrf);
      setState(result.state);
      setChapter(result.chapter);
      setGlossary(result.glossary);
      selectedRef.current = result.chapter.number;
      setSelected(result.chapter.number);
      initialized.current = true;
    }
    return result.state;
  }, []);
  useEffect(() => {
    const pop = () =>
      navigate(
        routeView(),
        Number(location.pathname.match(/^\/expediente\/(\d+)$/)?.[1]) ||
          selected,
      );
    window.addEventListener("popstate", pop);
    return () => window.removeEventListener("popstate", pop);
  }, [selected, state?.active, state?.implementedChapters]);
  useEffect(() => {
    if (!state || !initialized.current) return;
    const path =
      view === "case"
        ? `/expediente/${selected}`
        : view === "shop" && location.pathname === "/"
          ? "/"
          : `/${viewPaths[view]}`;
    const keepSeasonLevel =
      view.startsWith("season") &&
      location.pathname.split("/")[1] === viewPaths[view];
    if (location.pathname !== path && !keepSeasonLevel)
      history.pushState({}, "", path);
    document.title = `${view === "shop" ? "La tienda y el barrio" : view === "case" ? (chapter?.title ?? "Expediente") : view === "notebook" ? "Cuaderno" : view === "glossary" ? "Glosario" : view === "recovery" ? "Guardar y recuperar" : view === "season2" ? "Temporada 2 · Terminal" : view === "season3" ? "Temporada 3 · Portal" : view === "season6" ? "Temporada 6 · Guardia" : view === "season5" ? "Temporada 5 · Revisión" : view === "season4" ? "Temporada 4 · Obrador" : view === "diagnostic" ? "Ayuda técnica" : "Mesa del profesor"} · Última Gota`;
  }, [view, selected, chapter?.title, state?.campaign.id]);
  useEffect(() => {
    localStorage.setItem("ug-large-type", large ? "yes" : "no");
    document.documentElement.classList.toggle("ug-large", large);
  }, [large]);
  useEffect(() => {
    refresh(
      Number(location.pathname.match(/^\/expediente\/(\d+)$/)?.[1]) ||
        undefined,
    ).catch((e) => setError(e.message));
  }, [refresh]);
  useEffect(() => {
    if (!initialized.current || chapter?.number === selected) return;
    refresh(selected).catch((e) => setError(e.message));
  }, [selected, refresh]);
  useEffect(() => {
    if (!state || view === "shop") return;
    window.render_game_to_text = () =>
      JSON.stringify({
        mode: view,
        chapter: chapter?.number,
        title: chapter?.title,
        state: chapter?.state,
        completed: Object.values(state.campaign.entries).filter(
          (e) => e.completed,
        ).length,
        notes: state.campaign.notes.length,
        corrected: state.campaign.patches.includes("price-rendering"),
      });
    window.advanceTime = async () => {};
  }, [state, chapter, view]);
  useEffect(() => {
    if (view === "professor" && state?.professor)
      api(`/api/professor/chapters/${teacherChapter}`)
        .then(setTeacher)
        .catch((e) => setError(e.message));
    else setTeacher(null);
  }, [view, state?.professor, teacherChapter]);
  useEffect(()=>{if(!state?.professorUntil)return;const timer=setTimeout(()=>{setTeacher(null);setState(previous=>previous?{...previous,professor:false,professorUntil:null}:previous);void refresh(selectedRef.current).catch(()=>{});},Math.max(0,state.professorUntil-Date.now()));return()=>clearTimeout(timer);},[state?.professorUntil,refresh]);
  async function act(path: string, body: unknown) {
    setFeedbackPath(path);
    setBusy(true);
    setError("");
    setNotice("");
    setFieldErrors({});
    try {
      const result = await api(path, body);
      if(path==='/api/account/logout'||path==='/api/account/recover')for(const key of Object.keys(localStorage))if(key.startsWith('ug-draft/2/'))localStorage.removeItem(key);
      await refresh(
        (path.includes("/campaigns/")||path.includes("/account/recover")||path.includes("/account/logout")) ? undefined : selectedRef.current,
      );
      setNotice(result.message ?? "Cambio guardado.");
      return result;
    } catch (e) {
      if (e instanceof ApiError) setFieldErrors(e.fields);
      setError(
        e instanceof Error
          ? e.message
          : "No se ha podido completar la operación.",
      );
      return null;
    } finally {
      setBusy(false);
    }
  }
  async function advanceCase(nextN: number, autoStart = false) {
    if (!state) return;
    const target = Math.max(1, Math.min(nextN, state.implementedChapters));
    if (autoStart && !state.campaign.entries[target]?.runId) {
      setBusy(true);
      setError("");
      setNotice("");
      try {
        await api(`/api/chapters/${target}/start`, {});
      } catch (e) {
        setError(
          e instanceof Error
            ? e.message
            : "No se ha podido preparar el siguiente hallazgo.",
        );
      } finally {
        setBusy(false);
      }
    }
    navigate("case", target);
    window.scrollTo({ top: 0 });
  }
  useEffect(() => {
    if (state) window.name = "ug-classroom-" + state.campaign.id;
  }, [state?.campaign.id]);
  if (!state)
    return (
      <main className="loading">
        <p className="eyebrow">ÚLTIMA GOTA · LABORATORIO LOCAL</p>
        <h1>Preparando el escritorio…</h1>
        {error && <><p role="alert">{error}</p><button onClick={()=>{setError('');void refresh().catch(e=>setError(e.message));}}>Volver a intentar</button></>}
      </main>
    );
  const completed = Object.values(state.campaign.entries).filter(
    (e) => e.completed,
  ).length;
  return (
    <SeasonIdentity.Provider value={{alias:state.campaign.alias,terms:glossary}}><div className={"app-shell game-mode " + (large ? "large-type" : "") + (menuOpen ? " drawer-open" : "")}>
      <a className="skip-link" href="#main">
        Saltar al contenido
      </a>
      {menuOpen && (
        <div
          className="drawer-backdrop"
          aria-hidden="true"
          onClick={() => setMenuOpen(false)}
        />
      )}
      <aside
        ref={drawerRef}
        id="navigation-drawer"
        className={"sidebar " + (menuOpen ? "open" : "")}
        hidden={!menuOpen}
        aria-label="Campaña y navegación"
      >
        <div className="drawer-head">
          <a
            className="brand"
            href="/"
            aria-label="Última Gota, inicio"
            onClick={(e) => {
              e.preventDefault();
              navigate("shop");
            }}
          >
            <span className="drop" aria-hidden="true">
              ●
            </span>
            <span>
              última gota<small>{view === "season2" ? "TEMPORADA 2 · 22 NIVELES" : view === "season3" ? "TEMPORADA 3 · 17 NIVELES" : view === "season6" ? "TEMPORADA 6 · 22 NIVELES" : view === "season5" ? "TEMPORADA 5 · 16 NIVELES" : view === "season4" ? "TEMPORADA 4 · 20 NIVELES" : "6 TEMPORADAS · 117 MISIONES"}</small>
            </span>
          </a>
          <button
            type="button"
            className="secondary drawer-close"
            onClick={() => {
              setMenuOpen(false);
              menuBtnRef.current?.focus();
            }}
          >
            Cerrar
          </button>
        </div>
        <div className="sidebar-label">ESCRITORIO DEL APRENDIZ</div>
        <div
          id="navigation"
          className={menuOpen ? "navigation open" : "navigation"}
        >
          <nav aria-label="Espacios del juego">
            {(
              [
                ["shop", "✿", "La tienda y el barrio"],
                ["case", "▤", "Buzón de casos"],
                ["notebook", "▱", "Cuaderno"],
                ["glossary", "Aa", "Glosario"],
                ["recovery", "↺", "Guardar y recuperar"],
                ["season2", ">_", "Temporada 2 · Terminal"],
                ["season3", "◍", "Temporada 3 · Portal web"],
                ["season4", "◇", "Temporada 4 · Obrador"],
                ["season5", "⌁", "Temporada 5 · Revisión"],
                ["season6", "◉", "Temporada 6 · Guardia"],
              ] as const
            ).map(([key, icon, label]) => (
              <div key={key} hidden={key.startsWith('season') && key!=='season2' && !seasonsOpen && !view.startsWith('season')}>{(key==='shop'||key==='notebook')&&<p className="sidebar-label">{key==='notebook'?'UTILIDADES':'LA TIENDA'}</p>}{key==='season2'&&<button type="button" className="nav-more" aria-expanded={seasonsOpen||view.startsWith('season')} onClick={()=>setSeasonsOpen(v=>!v)} hidden={view.startsWith('season')}>{seasonsOpen?'−':'+'} Más adelante · Temporadas 2–6</button>}<button
                hidden={key.startsWith('season') && !seasonsOpen && !view.startsWith('season')}
                className={"nav-button " + (view === key ? "selected" : "")}
                aria-current={view === key ? "page" : undefined}
                onMouseEnter={key === "shop" ? () => void preloadShopPreview() : undefined}
                onFocus={key === "shop" ? () => void preloadShopPreview() : undefined}
                onClick={() => navigate(key)}
              >
                <span aria-hidden="true">{icon}</span>
                {label}
              </button></div>
            ))}
          </nav>
          {(view === "season2" || view === "season3" || view === "season4" || view === "season5" || view === "season6") && (
            <div className="sidebar-progress season-note">
              <div>
                <span>{view === "season2" ? "Temporada 2" : view === "season3" ? "Temporada 3" : view === "season6" ? "Temporada 6" : view === "season5" ? "Temporada 5" : "Temporada 4"}</span>
                <strong>{view === "season2" ? "Fuera del navegador" : view === "season3" ? "La campaña de cajas" : view === "season6" ? "El lunes de guardia" : view === "season5" ? "El fin de semana de revisión" : "La puerta del obrador"}</strong>
              </div>
              <small>
                {view === "season2"
                  ? "Cuatro actos y 22 niveles en una terminal dentro del juego."
                  : view === "season3" ? "Cuatro actos y 17 niveles sobre un portal web de práctica, con un navegador dentro del juego." : view === "season6" ? "Cinco actos y 22 niveles de visor, medidas y recuperación con la tienda abierta." : view === "season5" ? "Cuatro actos y 16 niveles con dos redes, túneles y tablero de evidencias." : "Cinco actos y 20 niveles de portal y terminal. Los arreglos se aplican y se vuelven a probar."}{" "}
                Los actos, los niveles y tu cuaderno de campo están en la propia
                pantalla. Tus expedientes de la Temporada 1 siguen en «Buzón de
                casos».
              </small>
            </div>
          )}
          {view !== "season2" && view !== "season3" && view !== "season4" && view !== "season5" && view !== "season6" && (<>
          <div className="chapter-scroll">
          <div className="sidebar-label chapter-list-label">
            TUS EXPEDIENTES
          </div>
          {Array.from(
            { length: Math.ceil(state.implementedChapters / 5) },
            (_, i) => {
              const chapters = state.chapters.slice(i * 5, i * 5 + 5),
                done = chapters.filter((c) => c.completed).length;
              return (
                <details
                  className="act-navigation"
                  key={i}
                  open={Math.ceil(selected / 5) === i + 1}
                >
                  <summary>
                    Acto {["I", "II", "III", "IV"][i]} · {done}/5
                    {!chapters[0].unlocked ? " · bloqueado" : ""}
                  </summary>
                  <ol className="chapter-list">
                    {chapters.map((c) => (
                      <li key={c.number}>
                        <button
                          disabled={!c.unlocked || busy}
                          className={
                            view === "case" && selected === c.number
                              ? "current"
                              : ""
                          }
                          onClick={() => navigate("case", c.number)}
                        >
                          <span
                            className={
                              "chapter-number " + (c.completed ? "done" : "")
                            }
                          >
                            {c.completed
                              ? "✓"
                              : String(c.number).padStart(2, "0")}
                          </span>
                          <span>{c.title}</span>
                        </button>
                      </li>
                    ))}
                  </ol>
                </details>
              );
            },
          )}
          </div>
          <div className="sidebar-progress">
            <div>
              <span>Tu recorrido</span>
              <strong>
                {completed} / {state.implementedChapters} jugables
              </strong>
            </div>
            <progress
              value={completed}
              max={state.implementedChapters}
              aria-label="Expedientes de la temporada completados"
            />
            <small>Temporada 1 · La primera revisión</small>
          </div>
          </>)}
          <div className="sidebar-bottom">
            <button
              className="technical-help"
              onClick={async () => {
                navigate("diagnostic");
                try {
                  setDiagnostic(await api("/api/diagnostics"));
                } catch (e) {
                  setError((e as Error).message);
                }
              }}
            >
              ? Necesito ayuda: la herramienta no funciona
            </button>
          </div>
        </div>
      </aside>
      <div className="main-column" inert={menuOpen}>
        <header className="topbar">
          <div className="topbar-left">
            <a
              className="topbar-brand"
              href="/"
              aria-label="última gota, volver al barrio"
              onClick={(e) => {
                e.preventDefault();
                navigate("shop");
              }}
            >
              <span className="drop small-drop" aria-hidden="true">●</span>
              <strong>última gota</strong>
            </a>
            <button
              ref={menuBtnRef}
              type="button"
              className="secondary menu-drawer-btn"
              aria-expanded={menuOpen}
              aria-controls="navigation-drawer"
              aria-label="Menú y expedientes"
              onClick={() => setMenuOpen((v) => !v)}
            >
              <span aria-hidden="true" className="menu-icon">☰</span>
              <span>Menú<span className="menu-extra"> y expedientes</span></span>
            </button>
            {view !== "shop" && (
              <button
                type="button"
                className="secondary topbar-back-shop"
                onClick={() => navigate("shop")}
                onMouseEnter={() => void preloadShopPreview()}
                onFocus={() => void preloadShopPreview()}
              >
                ← Barrio
              </button>
            )}
          </div>
          <div className="topbar-right">
            <button
              type="button"
              className="type-control sound-toggle"
              aria-label={muted ? "Activar sonido del juego" : "Silenciar sonido del juego"}
              aria-pressed={!muted}
              onClick={() => {
                const next = !muted;
                shopAudio.setMuted(next);
                setMuted(next);
                if (!next) shopAudio.playInteract();
              }}
            >
              {muted ? "🔇" : "🔊"}
            </button>
            <button
              className="type-control"
              aria-label="Alternar tamaño de texto"
              aria-pressed={large}
              onClick={() => setLarge((v) => !v)}
            >
              A<span>A</span>
            </button>
            <span className="alias">
              <span aria-hidden="true">
                {state.campaign.alias[0].toUpperCase()}
              </span>
              <span className="alias-name">{state.campaign.alias}</span>
            </span>
          </div>
        </header>
        <main id="main" className="main-content" tabIndex={-1}>
          {view !== "shop" && enteredFromShop && (
            <div className="shop-return-bar">
              <span>Has entrado desde el barrio. Tu avance aquí actualiza las conversaciones en la tienda.</span>
              <button
                type="button"
                className="secondary"
                onClick={() => navigate("shop")}
              >
                ← Volver al barrio
              </button>
            </div>
          )}
          {view === "shop" && (
            <Suspense fallback={<p>Cargando la tienda…</p>}>
              <ShopPreview
                campaignKey={`${state.campaign.id}/${state.campaign.generation}`}
                onOpenDestination={(nextView, n) => {
                  setEnteredFromShop(true);
                  navigate(nextView, n);
                }}
                onSaveAlias={async (nextAlias) => {
                  const res = await act("/api/profile", { alias: nextAlias });
                  return !!res;
                }}
              />
            </Suspense>
          )}
          {notice && view !== "case" && (
            <div role="status" className="toast success">
              {notice}
            </div>
          )}
          {error && (view !== "case" || !chapter) && (
            <div role="alert" className="toast error">
              {error}
            </div>
          )}
          {view === "case" && chapter && (
            <Workspace
              key={`${selected}-${state.campaign.id}-${state.campaign.generation}`}
              chapter={chapter}
              chapters={state.chapters}
              terms={glossary}
              campaignId={state.campaign.id}
              campaignGeneration={state.campaign.generation}
              alias={state.campaign.alias}
              storeOrigin={state.storeOrigin}
              recording={!!state.studyEnabled}
              browserAvailable={state.browserAvailable !== false}
              busy={busy}
              feedback={{
                path: feedbackPath,
                error,
                notice,
                fields: fieldErrors,
              }}
              evidenceError={
                feedbackPath === `/api/chapters/${selected}/evidence`
                  ? error
                  : ""
              }
              onAction={act}
              onSelectChapter={(target) => navigate("case", target)}
              onOpenShop={() => navigate("shop")}
              onAdvanceCase={advanceCase}
              onNext={() => {
                navigate(
                  "case",
                  Math.min(selected + 1, state.implementedChapters),
                );
                window.scrollTo({ top: 0 });
              }}
            />
          )}
          {view === "case" && !chapter && (
            <p role="status">Abriendo expediente…</p>
          )}
          <Suspense fallback={<p role="status">Cargando vista…</p>}>
          {view === "notebook" && (
            <Notebook key={state.campaign.id+"/"+state.campaign.generation}
              campaign={state.campaign}
              findings={state.historicalFindings}
              timeline={state.reviewTimeline}
              chapters={state.chapters}
              busy={busy}
              onAction={act}
              onSave={(body) => act("/api/notes",body)}
            />
          )}
          {view === "glossary" && (
            <>
              <div className="eyebrow">PALABRAS QUE YA HEMOS VISTO</div>
              <h1>Glosario de campo</h1>
              <p className="lead">
                Cada término aparece al llegar al expediente que lo explica.
              </p>
              <div className="glossary-grid">
                {glossary.map((term) => (
                  <article className="panel" key={term.id}>
                    <p className="eyebrow">
                      EXPEDIENTE {term.introducedIn.slice(3)}
                    </p>
                    <h2>{term.term}</h2>
                    <p>{term.definition}</p>
                    <p className="example">{term.example}</p>
                  </article>
                ))}
              </div>
            </>
          )}
          {view === "season5" && <SeasonFive key={state.campaign.id + "/" + state.campaign.generation} />}
          {view === "season6" && <SeasonSix key={state.campaign.id + "/" + state.campaign.generation} />}
          {view === "season4" && <SeasonFour key={state.campaign.id + "/" + state.campaign.generation} />}
          {view === "season3" && (
            <SeasonThree key={state.campaign.id + "/" + state.campaign.generation} />
          )}
          {view === "season2" && (
            <SeasonTwo key={state.campaign.id + "/" + state.campaign.generation} />
          )}
          {view === "recovery" && (
            <Recovery state={state} busy={busy} onAction={act} />
          )}
          {view === "diagnostic" && (
            <>
              <div className="eyebrow">AYUDA TÉCNICA · SIN CONSUMIR PISTAS</div>
              <h1>Revisar el laboratorio</h1>
              <button className="secondary" disabled={busy} onClick={()=>void api('/api/diagnostics').then(setDiagnostic).catch(e=>setError(e.message))}>Volver a comprobar</button>
              <details className="panel"><summary>Reparar el catálogo de práctica</summary><p>Si el diagnóstico detecta diferencias, vuelve a cargar los seis productos desde el contenido de autor. Se conservan las campañas y las pruebas. Después repite la comprobación.</p><button disabled={busy} onClick={async()=>{if(await act('/api/diagnostics/repair-store',{})){try{setDiagnostic(await api('/api/diagnostics'));}catch(e){setError((e as Error).message);}}}}>Reparar datos de la tienda</button></details>
              {diagnostic ? (
                <section className="panel">
                  <ul className="check-list">
                    {diagnostic.checks.map((check: any) => (
                      <li key={check.label}>
                        {check.ok ? "✓" : "!"} {check.label}
                      </li>
                    ))}
                  </ul>
                  {diagnostic.limits.map((value: string) => (
                    <p key={value}>{value}</p>
                  ))}
                  <button
                    className="secondary"
                    onClick={() => {
                      const blob = new Blob(
                          [JSON.stringify(diagnostic, null, 2)],
                          { type: "application/json" },
                        ),
                        url = URL.createObjectURL(blob);
                      const a = document.createElement("a");
                      a.href = url;
                      a.download = "ultima-gota-diagnostico.json";
                      a.click();
                      URL.revokeObjectURL(url);
                    }}
                  >
                    Exportar diagnóstico
                  </button>
                </section>
              ) : (
                <p>Consultando servicios…</p>
              )}
            </>
          )}
          {view === "professor" && (
            <>
              <div className="eyebrow">
                ENTRADA EXPLÍCITA · FUERA DEL RECORRIDO DEL ALUMNO
              </div>
              <h1>Mesa del profesor</h1>
              {!state.professor ? (
                <section className="panel">
                  <p>
                    El arranque indica dónde está el archivo privado del código;
                    con Docker está en la configuración local. Este modo revela la solución y los criterios
                    del expediente seleccionado.
                  </p>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      void act("/api/professor", {
                        code: new FormData(e.currentTarget).get("code"),
                      });
                    }}
                  >
                    <label>
                      Código local de profesor
                      <input
                        type="password"
                        name="code"
                        required
                        autoComplete="off"
                      />
                    </label>
                    <button disabled={busy}>Entrar en modo profesor</button>
                  </form>
                </section>
              ) : (
                <section className="panel">
                  <p className="notice">
                    Modo profesor activo. Las soluciones siguientes se han
                    solicitado expresamente al servidor.
                  </p>
                  <button
                    className="secondary"
                    onClick={() => {
                      void act("/api/professor/exit", {});
                    }}
                  >
                    Volver al modo alumno
                  </button>
                  <p>Acceso de profesor hasta {state.professorUntil?new Date(state.professorUntil).toLocaleTimeString('es-ES'):'la próxima comprobación'}.</p>
                  <label>Expediente que preparo<select value={teacherChapter} onChange={event=>setTeacherChapter(Number(event.target.value))}>{Array.from({length:state.implementedChapters},(_,i)=><option value={i+1} key={i+1}>Expediente {i+1}</option>)}</select></label>
                  <ProfessorDashboard />
                  {teacher && (
                    <>
                      <h2>Expediente {teacherChapter}: solución</h2>
                      <p>{teacher.solution}</p>
                      <h3>Prueba técnica</h3>
                      <p>{teacher.expectedTechnicalResult}</p>
                      <h3>Corrección y comparación</h3>
                      <p>{teacher.patch}</p>
                      <p>Permitido: {teacher.positiveTest}</p>
                      <p>Denegado: {teacher.negativeTest}</p>
                    </>
                  )}
                </section>
              )}
            </>
          )}
          {view === "recovery" && (
            <section className="panel">
              <h2>Tu alias</h2>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void act("/api/profile", {
                    alias: new FormData(e.currentTarget).get("alias"),
                  });
                }}
              >
                <label>
                  Cómo te llamamos
                  <input
                    name="alias"
                    maxLength={40}
                    defaultValue={state.campaign.alias}
                    key={state.campaign.id}
                  />
                </label>
                <button className="secondary" disabled={busy}>
                  Guardar alias
                </button>
              </form>
            </section>
          )}
          </Suspense>
          <footer className="page-footer">
            <span>
              ÚLTIMA GOTA ·{" "}
              {view === "case"
                ? `EXPEDIENTE ${String(selected).padStart(2, "0")}`
                : "CUADERNO DEL APRENDIZ"}
            </span>
            <span>
              Solo datos ficticios. Para los ejercicios de Red utiliza un
              navegador de escritorio.
            </span>
            <a
              href="/profesor"
              onClick={(e) => {
                e.preventDefault();
                navigate("professor");
              }}
            >
              Acceso de profesor
            </a>
          </footer>
        </main>
      </div>
    </div></SeasonIdentity.Provider>
  );
}
declare global {
  interface Window {
    render_game_to_text: () => string;
    advanceTime: (ms: number) => Promise<void>;
  }
}
