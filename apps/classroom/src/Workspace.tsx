import {useDraft} from "./useDraft";
import { TransferReview, Preparation } from "./LearningTasks";
import { ActScene } from "./ActScene";
import { NativeReplayGuide } from "./NativeReplayGuide";
import { SeasonEnding } from "./SeasonEnding";
import { HistoricalFinding } from "./HistoricalFinding";
import { CorrectionChoice } from "./CorrectionChoice";
import { useEffect, useRef, useState } from "react";
import type { ChapterObservation, ChapterView, StateView } from "../../../shared/types";
import { api } from "./api";
import { IMPLEMENTED_CHAPTERS } from "../../../shared/campaign";
import { LabAccess } from "./LabAccess";
import { EvidenceForm } from "./EvidenceForm";
import { type Term } from "./GlossaryText";
import { StepPanel } from "./StepPanel";
import { Scene, sceneLines, Briefing, MissionCard, CoachPanel, TeamLenses, HowToPlay, type CoachPhase } from "./Coach";
import { ActOneUnified } from "./ActOneUnified";
import { senderPortrait } from "./senderPortraits";
import { shopAudio } from "./world/sound";
import albaMostradorImg from "./assets/scenes/alba-mostrador.webp";
import revisionPrecioImg from "./assets/scenes/revision-precio.webp";
import almacenRevisionImg from "./assets/scenes/almacen-revision.webp";
import obradorEquipoImg from "./assets/scenes/obrador-equipo.webp";
import tiendaIlustradaImg from "./assets/tienda-ilustrada.webp";

type Step = "prepare" | "investigate" | "review" | "correction" | "conclusion";
const ACT_PULSE: Record<number, string> = {
  1: "Mostrador · primeros despistes",
  2: "Caja y precios · lo que no se ve en pantalla",
  3: "Cuentas y enlaces · quién puede entrar",
  4: "Antes de la campaña · arreglos reales",
};
export interface ActionFeedback {
  path: string;
  error: string;
  notice: string;
  fields: Record<string, string>;
}
export function Workspace({
  chapter,
  chapters = [],
  terms,
  campaignId,
  campaignGeneration,
  alias,
  storeOrigin,
  browserAvailable,
  recording,
  busy,
  feedback,
  evidenceError,
  onAction,
  onNext,
  onSelectChapter,
  onOpenShop,
  onAdvanceCase,
}: {
  chapter: ChapterView;
  chapters?: StateView["chapters"];
  terms: Term[];
  campaignId: string;
  campaignGeneration:number;
  alias: string;
  storeOrigin:string;
  browserAvailable: boolean;
  recording: boolean;
  busy: boolean;
  feedback: ActionFeedback;
  evidenceError: string;
  onAction: (path: string, body: unknown) => Promise<any>;
  onNext: () => void;
  onSelectChapter?: (n: number) => void;
  onOpenShop?: () => void;
  onAdvanceCase?: (nextN: number, autoStart: boolean) => Promise<void>;
}) {
  if (chapter.number <= 5) {
    return (
      <ActOneUnified
        chapter={chapter}
        chapters={chapters}
        terms={terms}
        campaignId={campaignId}
        campaignGeneration={campaignGeneration}
        alias={alias}
        storeOrigin={storeOrigin}
        browserAvailable={browserAvailable}
        recording={recording}
        busy={busy}
        feedback={feedback}
        evidenceError={evidenceError}
        onAction={onAction}
        onNext={onNext}
        onSelectChapter={onSelectChapter}
        onOpenShop={onOpenShop}
        onAdvanceCase={onAdvanceCase}
      />
    );
  }
  const n = chapter.number,
    base = `/api/chapters/${n}`;
  const demonstrated =
    !!chapter.entry.technical &&
    chapter.entry.evidence?.runId === chapter.entry.runId;
  const patchCurrent =
    !!chapter.entry.patch &&
    !!chapter.entry.runId &&
    chapter.entry.patchReport?.runId === chapter.entry.runId;
  const needsPatch = chapter.layout.needsCorrection,
    needsReview = !!chapter.reviewTask;
  const reviewed =
    chapter.entry.review?.runId === chapter.entry.runId &&
    !!chapter.entry.runId;
  const preparationDone =
    !chapter.preparationTask ||
    (chapter.entry.learningChecks?.["javascript-bridge"]?.runId ===
      chapter.entry.runId &&
      !!chapter.entry.runId);
  const canConclude =
    demonstrated &&
    (!needsReview || reviewed) &&
    (!needsPatch || patchCurrent) &&
    preparationDone;
  const [requestedGuide, setRequestedGuide] = useState<{
    support: string[];
    guidedSteps: string[];
  } | null>(null);
  const [proposal, setProposal] = useState("");
  const draftScope = `${campaignId}/${campaignGeneration}/${n}`;
  const [activeStep, setActiveStep] = useDraft<Step>(draftScope+"/step",
    chapter.entry.completed
      ? "conclusion"
      : canConclude
        ? "conclusion"
        : demonstrated
          ? needsReview && !reviewed
            ? "review"
            : "correction"
          : chapter.entry.runId
            ? "investigate"
            : "prepare",
    value=>value==='prepare'||value==='investigate'&&!!chapter.entry.runId||value==='review'&&demonstrated&&needsReview||value==='correction'&&demonstrated&&needsPatch&&(!needsReview||reviewed)||value==='conclusion'&&(canConclude||!!chapter.entry.completed),
  );
  const [hints, setHints] = useState<Record<number, { text: string; who?: string }>>({}),
    [answer, setAnswer] = useState(""),
    [helpOpen, setHelpOpen] = useState(false),
    [guided, setGuided] = useState(false);
  const [comparisonLink, setComparisonLink] = useState(
      chapter.entry.comparisonRunId ? "ready" : "",
    ),
    [correction, setCorrection] = useState<any>(null),
    [attempts, setAttempts] = useState(0),
    [retry, setRetry] = useState(false),
    [popupFallback, setPopupFallback] = useState(false);
  const [observation, setObservation] = useState<ChapterObservation | null>(null);
  const [howTo, setHowTo] = useState(false);
  const [browser, setBrowser] = useState(
    () => localStorage.getItem("ug-help-browser") ?? "chromium",
  );
  useEffect(() => {
    let live = true;
    Promise.all(
      chapter.entry.hints
        .filter((level) => !hints[level])
        .map(async (level) => {
          const item = await api<{ text: string; who?: string }>(`${base}/hints/${level}`);
          return [level, { text: item.text, who: item.who }] as const;
        }),
    )
      .then((values) => {
        if (live && values.length)
          setHints((old) => ({ ...old, ...Object.fromEntries(values) }));
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [base, chapter.entry.hints.join(","), Object.keys(hints).join(",")]);
  useEffect(() => {
    if (!chapter.entry.runId || demonstrated) {
      setObservation(null);
      return;
    }
    let live = true;
    let inFlight = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    async function syncObservation() {
      if (!live || document.hidden || inFlight) return;
      inFlight = true;
      try {
        const res = await api<ChapterObservation>(`${base}/observation`);
        if (live) setObservation(res);
      } catch {
        /* sin copia aún */
      } finally {
        inFlight = false;
        if (live && !document.hidden) timer = setTimeout(syncObservation, 2500);
      }
    }
    const onWake = () => {
      clearTimeout(timer);
      if (!document.hidden) void syncObservation();
    };
    void syncObservation();
    window.addEventListener("focus", onWake);
    document.addEventListener("visibilitychange", onWake);
    return () => {
      live = false;
      clearTimeout(timer);
      window.removeEventListener("focus", onWake);
      document.removeEventListener("visibilitychange", onWake);
    };
  }, [base, chapter.entry.runId, demonstrated]);
  const lastStep = useRef(activeStep);
  useEffect(() => {
    if (lastStep.current === activeStep) return;
    lastStep.current = activeStep;
    document
      .getElementById(`step-${activeStep}`)
      ?.scrollIntoView({ block: "nearest" });
    document
      .getElementById(`step-${activeStep}`)
      ?.querySelector<HTMLElement>("button")
      ?.focus({ preventScroll: true });
  }, [activeStep]);
  function message(action: string) {
    if (feedback.path !== base + "/" + action) return null;
    return feedback.error ? (
      <p role="alert" className="error action-feedback">
        {feedback.error}
      </p>
    ) : feedback.notice ? (
      <p role="status" className="success action-feedback">
        {feedback.notice}
      </p>
    ) : null;
  }
  async function start(openTab = true) {
    const win = openTab ? window.open("", "ug-store-" + campaignId) : null;
    if (openTab && !win) setPopupFallback(true);
    const result = await onAction(base + "/start", {});
    if (result) {
      shopAudio.playMissionLaunch();
      setActiveStep("investigate");
      setComparisonLink("");
      setProposal("");
      setCorrection(null);
      setObservation(null);
      setRetry(false);
      if (win && !win.closed) {
        win.location.href = base + "/open-store";
      }
    } else {
      if (win && !win.closed) win.close();
      shopAudio.playError();
    }
  }
  async function requestHint(level: number) {
    /* Una pista ya abierta no se vuelve a pedir al servidor. */
    if (hints[level]) return;
    const result = await onAction(base + "/hints", {
      level,
      confirm: level === 4,
    });
    if (result) setHints((old) => ({ ...old, [level]: { text: result.text, who: result.who } }));
  }
  const phase: CoachPhase = chapter.entry.completed
    ? "done"
    : canConclude
      ? "conclusion"
      : demonstrated
        ? needsReview && !reviewed
          ? "review"
          : needsPatch && !patchCurrent
            ? "correction"
            : "conclusion"
        : chapter.entry.runId
          ? preparationDone
            ? "investigate"
            : "bridge"
          : "predict";
  const phaseStep: Record<CoachPhase, Step> = {
    predict: "prepare",
    bridge: "investigate",
    investigate: "investigate",
    review: "review",
    correction: "correction",
    conclusion: "conclusion",
    done: "conclusion",
  };
  function goToStep() {
    const step = phaseStep[phase];
    setActiveStep(step);
    requestAnimationFrame(() =>
      document
        .getElementById("step-" + step)
        ?.scrollIntoView({ block: "start", behavior: "smooth" }),
    );
  }
  const steps: Step[] = [
    "prepare",
    "investigate",
    ...(needsReview ? ["review" as Step] : []),
    ...(needsPatch ? ["correction" as Step] : []),
    "conclusion",
  ];
  const [stuckMessage, setStuckMessage] = useState("");
  useEffect(() => {
    if (recording)
      api("/api/study/event", { chapter: n, kind: "view" }).catch(() => {});
  }, [n, recording]);
  const names = {
    prepare: "Prepara",
    investigate: "Investiga y observa",
    review: "Aplica lo aprendido",
    correction: "Comprueba el arreglo",
    conclusion: "Concluye",
  };
  const actStart = Math.floor((n - 1) / 5) * 5 + 1;
  const actChapters = Array.from({ length: 5 }, (_, idx) => actStart + idx).map((num) => {
    const info = chapters.find((item) => item.number === num);
    return {
      number: num,
      title: info?.title ?? `Expediente ${String(num).padStart(2, "0")}`,
      completed: info?.completed ?? false,
      unlocked: info?.unlocked ?? num === n,
    };
  });
  return (
    <>

      <div className="eyebrow">
        BUZÓN INTERNO / ACTO {chapter.act} · {chapter.actTitle}
      </div>
      {onSelectChapter && (
        <nav aria-label={`Expedientes del Acto ${chapter.act}`}>
          <ol className="case-trail">
            {actChapters.map((item) => {
              const current = item.number === n;
              return (
                <li
                  key={item.number}
                  className={
                    (current ? "current " : "") + (item.completed ? "done" : "")
                  }
                >
                  <button
                    type="button"
                    disabled={!item.unlocked}
                    aria-current={current ? "step" : undefined}
                    onClick={() => onSelectChapter(item.number)}
                  >
                    <span className="trail-badge">
                      {item.completed ? "✓" : item.number}
                    </span>
                    <span>
                      Exp. {String(item.number).padStart(2, "0")} · {item.title}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>
      )}
      <div className="chapter-heading">
        <div>
          <p className="case-ref">
            EXPEDIENTE {String(n).padStart(2, "0")} · {IMPLEMENTED_CHAPTERS}{" "}
            JUGABLES
            {ACT_PULSE[chapter.act] && (
              <span className="case-act-pill">{ACT_PULSE[chapter.act]}</span>
            )}
          </p>
          <h1>{chapter.title}</h1>
        </div>
        <button
          type="button"
          className="text-button howto-toggle"
          aria-expanded={howTo}
          onClick={() => setHowTo((value) => !value)}
        >
          ¿Cómo se juega?
        </button>
        <span className={"status " + (chapter.entry.completed ? "good" : "")}>
          {chapter.entry.completed
            ? "Resuelto"
            : demonstrated
              ? "Pendiente de conclusión"
              : chapter.entry.runId
                ? "Investigando"
                : "Nuevo"}
        </span>
      </div>
      <div>
      {howTo && (
        <section className="panel welcome" aria-label="Cómo se juega">
          <h2>Cómo se juega</h2>
          <HowToPlay />
          <button type="button" className="secondary" onClick={() => setHowTo(false)}>
            Entendido
          </button>
        </section>
      )}
      {!browserAvailable && needsPatch && (
        <p className="notice" role="status">
          Falta el navegador de comprobación. Puedes investigar; antes de
          comprobar una corrección instala Chromium desde la terminal:{" "}
          <code>npx playwright install chromium</code>.
        </p>
      )}
      <Briefing
        key={n}
        sender={chapter.sender}
        alias={alias}
        text={chapter.narrativeEntry}
        terms={terms}
        bannerSrc={
          n === 10
            ? albaMostradorImg
            : n === 6
              ? tiendaIlustradaImg
              : n >= 7 && n <= 9
                ? almacenRevisionImg
                : n >= 11 && n <= 15
                  ? revisionPrecioImg
                  : obradorEquipoImg
        }
        bannerAlt={
          n === 10
            ? "Alba enseña su teléfono a Vera frente al mostrador de Última Gota mientras Mara escucha atenta."
            : n === 6
              ? "Vista del mostrador de Última Gota."
              : n >= 7 && n <= 9
                ? "Sam y Nico revisan equipos y cuentas de prueba en el almacén."
                : n >= 11 && n <= 15
                  ? "El equipo contrasta peticiones y respuestas frente al ordenador de la tienda."
                  : "Nico e Irene revisan las pruebas y reglas de seguridad en el obrador."
        }
        onOpenShop={onOpenShop}
      />
      {chapter.coach ? (
        <MissionCard coach={chapter.coach} n={n} />
      ) : (
        <p className="learning-objective">
          <strong>Tu objetivo:</strong> {chapter.learningObjective}
        </p>
      )}
      <ol className="case-progress" aria-label="Pasos del expediente">
        {steps.map((step,i)=><li key={step} className={step===activeStep?'current':''} aria-current={step===activeStep?'step':undefined}><button type="button" className="text-button" aria-current={step===activeStep?"step":undefined} onClick={()=>{setActiveStep(step);requestAnimationFrame(()=>document.getElementById("step-"+step)?.scrollIntoView({block:"start"}));}}><span>{i+1}</span>{names[step]}</button></li>)}
      </ol>
      <div className="workspace-grid">
        <div>
          <StepPanel
            id="step-prepare"
            title="Abre la tienda de práctica"
            summary={
              chapter.entry.runId
                ? "Copia preparada para investigar."
                : "Abre tu copia aislada de la tienda con un clic."
            }
            open={activeStep === "prepare"}
            onOpen={() => setActiveStep("prepare")}
            feedback={message("start")}
          >
            <p className="muted">
              Se abrirá una copia aparte de la tienda para investigar y tocar sin
              estropear la real.
            </p>
            {!chapter.entry.runId ? (
              <button className="primary-cta-btn" disabled={busy} onClick={() => void start(!chapter.preparationTask)}>
                {chapter.preparationTask ? "Preparar calentamiento" : "Abrir la tienda de práctica ↗"}
              </button>
            ) : (
              <>
                <p className="notice">
                  Esta copia ya está preparada. Puedes continuar investigando o
                  reiniciarla si necesitas repetir desde el principio.
                </p>
                <button className="secondary" onClick={() => setRetry(true)}>
                  Reiniciar esta copia…
                </button>
                {retry && (
                  <div className="notice">
                    <p>
                      Se sustituirá esta copia y su evidencia actual.
                      Conservarás las notas, los logros y las correcciones
                      ganadas.
                    </p>
                    <button disabled={busy} onClick={() => void start(false)}>
                      Confirmar reinicio
                    </button>
                    <button
                      className="text-button"
                      onClick={() => setRetry(false)}
                    >
                      Cancelar
                    </button>
                  </div>
                )}
              </>
            )}
          </StepPanel>
          <StepPanel
            id="step-investigate"
            title="Investiga · De la observación a la prueba"
            summary={
              demonstrated
                ? "Evidencia contrastada. Puedes volver a consultar o repetir tus observaciones."
                : "Abre la tienda, prueba y anota qué ocurrió."
            }
            open={activeStep === "investigate"}
            enabled={!!chapter.entry.runId}
            onOpen={() => setActiveStep("investigate")}
            feedback={activeStep !== "investigate" ? message("evidence") : null}
          >
            {chapter.preparationTask && !preparationDone && (
              <Preparation key={chapter.entry.runId??"no-run"} draftScope={draftScope+"/"+chapter.entry.runId}
                task={chapter.preparationTask}
                busy={busy}
                error={
                  feedback.path === base + "/preparation" ? feedback.error : ""
                }
                fieldErrors={
                  feedback.path === base + "/preparation" ? feedback.fields : {}
                }
                onSubmit={(body) => onAction(base + "/preparation", body)}
              />
            )}
            {message("preparation")}
            {preparationDone && (
              <>
                {observation && !demonstrated && (
                  <div
                    className={
                      "observation-reaction " +
                      (observation.ready ? "ready" : observation.tone === "warn" ? "warn" : "")
                    }
                    role="status"
                  >
                    {senderPortrait(observation.speaker) && (
                      <img
                        src={senderPortrait(observation.speaker)}
                        alt=""
                        width={54}
                        height={54}
                      />
                    )}
                    <div>
                      <strong>
                        {observation.ready
                          ? `✓ Visto en la tienda · ${observation.speaker}`
                          : `En curso · ${observation.speaker}`}
                      </strong>
                      <p>{observation.reaction}</p>
                    </div>
                  </div>
                )}
                <div className={"launch-box" + (observation?.ready && !comparisonLink ? " launch-box-done" : "")}>
                  <p>
                    {observation?.ready && !comparisonLink
                      ? "Ya se ha visto en la tienda. Completa la comprobación aquí debajo; la tienda sigue disponible si quieres volver a mirar."
                      : "Abre la copia del expediente. Puedes volver a usar este botón; el acceso se prepara al pulsarlo."}
                  </p>
                  <a
                    className={"button" + (observation?.ready && !comparisonLink ? " secondary" : "")}
                    href={
                      comparisonLink
                        ? base + "/open-comparison"
                        : base + "/open-store"
                    }
                    target={"ug-store-" + campaignId}
                    referrerPolicy="no-referrer"
                  >
                    {comparisonLink
                      ? "Abrir propuesta corregida en la tienda ↗"
                      : "Abrir tienda en otra pestaña ↗"}
                  </a>
                  {popupFallback && (
                    <small>
                      Si el navegador bloqueó la apertura automática, pulsa el enlace de arriba.
                    </small>
                  )}
                  <small>
                    Se reutiliza la pestaña de esta campaña. Vuelve con Lara y el equipo para continuar.
                  </small>
                </div>
                {n >= 7 && ![18, 19].includes(n) && (
                  <LabAccess chapterNumber={n} />
                )}
                {chapter.layout.comparison && (
                  <section className="panel">
                    <h3>Dos versiones, la misma prueba</h3>
                    <p>
                      Reúne la reproducción en la práctica. Después abre la
                      propuesta corregida en la misma pestaña para comparar sus
                      controles.
                    </p>
                    <button
                      className="secondary"
                      disabled={busy}
                      onClick={async () => {
                        const result = await onAction(
                          base + "/comparison-link",
                          {},
                        );
                        if (result) setComparisonLink(result.launchUrl);
                      }}
                    >
                      Preparar copia corregida propuesta
                    </button>
                    {comparisonLink && (
                      <p className="notice">
                        La propuesta está lista. El botón principal de tienda
                        abre ahora los controles corregidos; las pruebas de
                        práctica quedan conservadas.
                      </p>
                    )}
                    {message("comparison-link")}
                  </section>
                )}
                {chapter.layout.pageApiGuide && (
                  <section className="panel">
                    <h3>Una página y su petición de datos</h3>
                    <p>
                      <code>/pedido?id=…</code> abre la página que ves en la
                      barra. Esa página consulta <code>/api/orders?id=…</code>{" "}
                      para recibir los datos. En Red selecciona esa consulta de
                      datos: esa es la dirección que pide la evidencia.
                    </p>
                  </section>
                )}
                {chapter.layout.localEditNotice && (
                  <p className="notice">
                    La edición del inspector es una observación que tú declaras.
                    Comparamos las respuestas nuevas tras recargar.
                  </p>
                )}
                {n === 11 && <NativeReplayGuide />}
                {chapter.entry.runId && (
                  <EvidenceForm
                    layout={chapter.layout}
                    help={chapter.coach?.fields}
                    observedExample={chapter.coach?.observedExample}
                    checkpoint={
                      chapter.entry.learningChecks?.access?.runId ===
                      chapter.entry.runId
                        ? chapter.entry.learningChecks.access
                        : undefined
                    }
                    onCheckpoint={(fields) =>
                      onAction(base + "/preparation", { fields })
                    }
                    key={chapter.entry.runId ?? n}
                    draftScope={draftScope+"/"+(chapter.entry.runId??"no-run")}
                    number={n}
                    active={activeStep === "investigate" && !demonstrated}
                    prediction=""
                    observation={observation}
                    busy={busy || !chapter.entry.runId}
                    error={
                      feedback.path === base + "/preparation"
                        ? feedback.error
                        : evidenceError
                    }
                    fieldErrors={
                      [base + "/evidence", base + "/preparation"].includes(
                        feedback.path,
                      )
                        ? feedback.fields
                        : {}
                    }
                    demonstrated={demonstrated}
                    needsPatch={needsPatch}
                    hideIntro
                    compactNotes
                    onSubmit={async (body) => {
                      const result = await onAction(base + "/evidence", body);
                      if (result) {
                        shopAudio.playSuccess();
                        setAttempts(0);
                        setActiveStep(
                          needsReview && !reviewed
                            ? "review"
                            : needsPatch && !patchCurrent
                              ? "correction"
                              : "conclusion",
                        );
                      } else {
                        shopAudio.playError();
                        setAttempts((value) => value + 1);
                      }
                    }}
                  />
                )}
              </>
            )}
          </StepPanel>
          {needsReview && (
            <StepPanel
              id="step-review"
              title="Repaso · Aplica lo aprendido"
              summary={
                reviewed
                  ? "Prueba nueva contrastada. Puedes volver a consultarla."
                  : "Una decisión nueva, sin un recorrido dictado."
              }
              open={activeStep === "review"}
              enabled={demonstrated}
              onOpen={() => setActiveStep("review")}
              feedback={activeStep !== "review" ? message("review") : null}
            >
              {demonstrated && activeStep === "review" && (
                <TransferReview key={chapter.entry.runId} draftScope={draftScope+"/"+chapter.entry.runId+"/review"}
                  task={chapter.reviewTask!}
                  number={n}
                  busy={busy}
                  done={reviewed}
                  error={
                    feedback.path === base + "/review" ? feedback.error : ""
                  }
                  fieldErrors={
                    feedback.path === base + "/review" ? feedback.fields : {}
                  }
                  onSubmit={async (body) => {
                    const result = await onAction(base + "/review", body);
                    if (result) {
                      shopAudio.playSuccess();
                      setActiveStep(
                        needsPatch && !patchCurrent
                          ? "correction"
                          : "conclusion",
                      );
                    } else {
                      shopAudio.playError();
                    }
                    return result;
                  }}
                />
              )}
            </StepPanel>
          )}
          {needsPatch && (
            <StepPanel
              id="step-correction"
              title="Mesa de revisión · Comprobar la corrección"
              summary={
                patchCurrent
                  ? "Corrección comprobada con pruebas de uso legítimo y del fallo."
                  : "Primero reúne tu evidencia; después compara el arreglo."
              }
              open={activeStep === "correction"}
              enabled={demonstrated && (!needsReview || reviewed)}
              onOpen={() => setActiveStep("correction")}
              feedback={message("correction")}
            >
              <p>
                {[17, 18].includes(n)
                  ? "Comparamos dos formas de representar el mismo dato. El formato por sí solo no demuestra una vulnerabilidad. La mesa repetirá la propuesta en un navegador independiente."
                  : "Una corrección debe impedir el fallo y conservar lo que ya funcionaba. La mesa lo comprobará en un navegador independiente."}
              </p>
              {chapter.layout.priceDiff && patchCurrent && (
                <>
                  <p>
                    La ficha tiene una excepción que sustituye el precio
                    recibido. Compara el antes y el después:
                  </p>
                  <pre className="practice-code">
                    {
                      "Antes:   const precio = producto.id === 2 ? 240 : producto.priceCents;\nDespués: const precio = producto.priceCents;"
                    }
                  </pre>
                  <p>
                    Además de la pera, comprobaremos la naranja y que una
                    edición local desaparezca al recargar.
                  </p>
                </>
              )}
              {demonstrated && !patchCurrent && (
                <CorrectionChoice
                  number={n}
                  runId={chapter.entry.runId}
                  value={proposal}
                  onChange={setProposal}
                  busy={busy}
                />
              )}
              <button
                disabled={
                  busy ||
                  !demonstrated ||
                  patchCurrent ||
                  !browserAvailable ||
                  !proposal
                }
                onClick={async () => {
                  const result = await onAction(base + "/correction", {
                    proposal,
                  });
                  if (result) {
                    shopAudio.playSuccess();
                    setCorrection(result.report);
                    setActiveStep("conclusion");
                  } else {
                    shopAudio.playError();
                  }
                }}
              >
                {busy
                  ? "Comprobando en el navegador…"
                  : patchCurrent
                    ? "Corrección comprobada"
                    : "Probar versión corregida"}
              </button>
              {patchCurrent && (
                <p className="success">
                  {n === 5
                    ? "Corrección verificada: pera 2,10 €; naranja 1,80 €; edición local sin persistencia."
                    : "Comparación verificada en copia separada. Los resultados quedan en el cuaderno."}
                </p>
              )}
              {(correction ?? chapter.entry.patchReport) && (
                <ul>
                  {(correction ?? chapter.entry.patchReport).checks.map(
                    (value: string) => (
                      <li key={value}>{value}</li>
                    ),
                  )}
                </ul>
              )}
            </StepPanel>
          )}
          <StepPanel
            id="step-conclusion"
            title="Conclusión · La prueba y su límite"
            summary={
              chapter.entry.completed
                ? "Expediente resuelto. Consulta la conclusión y el objeto conservado."
                : "Se abrirá cuando hayas contrastado la evidencia y las correcciones necesarias."
            }
            open={activeStep === "conclusion"}
            enabled={canConclude}
            onOpen={() => setActiveStep("conclusion")}
            feedback={message("understanding")}
          >
            {canConclude && !chapter.entry.completed && chapter.closingMessage && (
              <div className="character-reaction instant-reaction">
                {sceneLines(chapter.closingMessage) ? (
                  <Scene text={chapter.closingMessage} terms={terms} />
                ) : (
                  <p>{chapter.closingMessage}</p>
                )}
              </div>
            )}
            {canConclude && (
              <form
                onSubmit={async (event) => {
                  event.preventDefault();
                  const result = await onAction(base + "/understanding", {
                    answer,
                  });
                  if (!result) {
                    shopAudio.playError();
                    setAttempts((value) => value + 1);
                    setAnswer("");
                  } else {
                    shopAudio.playLevelComplete();
                    setAttempts(0);
                    requestAnimationFrame(() =>
                      document.getElementById("case-closing")?.focus(),
                    );
                  }
                }}
              >
                <fieldset disabled={busy}>
                  <legend>{chapter.question}</legend>
                  {chapter.choices.map((choice) => (
                    <label className="radio" key={choice.id}>
                      <input
                        type="radio"
                        name="understanding"
                        value={choice.id}
                        checked={answer === choice.id}
                        onChange={() => setAnswer(choice.id)}
                        required
                      />
                      {choice.text}
                    </label>
                  ))}
                  <button type="submit">Comprobar comprensión</button>
                </fieldset>
              </form>
            )}
            {chapter.entry.completed && (
              <div className="closing victory-card" id="case-closing" tabIndex={-1}>
                <div className="victory-head">
                  <span className="victory-badge">★ EXPEDIENTE RESUELTO</span>
                  <h3>Lo que conservamos</h3>
                </div>
                <p>{chapter.debrief}</p>
                <div className="artifact-reward">
                  <span className="artifact-icon" aria-hidden="true">🎒</span>
                  <div>
                    <p className="artifact">OBJETO DEL CUADERNO · {chapter.artifact}</p>
                    <small>Guardado en tu mochila del barrio.</small>
                  </div>
                </div>
                {chapter.historicalFinding && (
                  <HistoricalFinding record={chapter.historicalFinding} />
                )}
                <p>
                  <strong>Ya sabes:</strong> {chapter.learnedSkill}
                </p>
                {chapter.coach && <TeamLenses coach={chapter.coach} />}
                {chapter.closingMessage && (
                  sceneLines(chapter.closingMessage) ? (
                    <div className="character-reaction"><Scene text={chapter.closingMessage} terms={terms} /></div>
                  ) : (
                    <p className="character-reaction">{chapter.closingMessage}</p>
                  )
                )}
                {chapter.actScene && <ActScene scene={chapter.actScene} />}
                {chapter.actScene && (
                  <section className="act-closing">
                    <h3>
                      Acto {chapter.act} completado · {chapter.actTitle}
                    </h3>
                    <p>
                      Has reunido cinco pruebas y sus conclusiones. Las
                      habilidades y los resultados quedan conservados en tu
                      cuaderno.
                    </p>
                    <ul>
                      {chapter.actSkills?.map((skill) => (
                        <li key={skill}>{skill}</li>
                      ))}
                    </ul>
                    <p>
                      Un fallo reproducido en esta copia no demuestra que se
                      utilizara en el incidente de Alba. Mantén separadas las
                      observaciones y las hipótesis.
                    </p>
                  </section>
                )}
                {n < IMPLEMENTED_CHAPTERS ? (
                  <button onClick={onNext}>
                    Abrir el siguiente expediente →
                  </button>
                ) : (
                  chapter.seasonEnding && (
                    <SeasonEnding ending={chapter.seasonEnding} />
                  )
                )}
              </div>
            )}
          </StepPanel>
        </div>
        <aside className="help-column" aria-label="Ayuda del expediente">
          <section className="panel guide">
            <p className="eyebrow">LARA TE ACOMPAÑA</p>
            <p>
              Aquí tienes toda la ayuda junta: las cuatro pistas, cómo abrir
              las herramientas del navegador y la guía paso a paso.
            </p>
            <button
              className="secondary"
              aria-expanded={helpOpen}
              onClick={async () => {
                setHelpOpen(value=>!value);
                if(!helpOpen){try{await api('/api/study/event',{chapter:n,kind:'stuck'});setStuckMessage('Puedes pedir una pista o seguir investigando. El atasco solo se registra si has activado el registro local.');}catch(e){setStuckMessage((e as Error).message);}}
              }}
            >
              Necesito ayuda
            </button>
            {stuckMessage && <p role="status">{stuckMessage}</p>}
            {(helpOpen || attempts >= 3) && (
              <div className="context-help">
                {attempts >= 3 && (
                  <p className="notice">
                    Podemos revisar una pista antes de volver a probar. Tú
                    eliges cuánto quieres ver.
                  </p>
                )}
                {activeStep === "investigate" && chapter.layout.browserHelp && (
                  <>
                    <label>
                      Mi navegador
                      <select
                        value={browser}
                        onChange={(event) => {
                          setBrowser(event.target.value);
                          localStorage.setItem(
                            "ug-help-browser",
                            event.target.value,
                          );
                        }}
                      >
                        <option value="chromium">
                          Chrome / Chromium / Edge
                        </option>
                        <option value="firefox">Firefox</option>
                      </select>
                    </label>
                    <p>
                      {browser === "firefox"
                        ? "Abre el menú → Más herramientas → Herramientas de desarrollo → Red."
                        : "Abre el menú ⋮ → Más herramientas → Herramientas para desarrolladores → Red."}{" "}
                      Abre Red antes de recargar. Selecciona una fila para
                      consultar sus cabeceras y su respuesta.
                    </p>
                  </>
                )}
                <p className="muted">
                  {activeStep === "conclusion"
                    ? "Revisa qué afirmación queda respaldada por tus datos y cuál necesitaría otra prueba."
                    : "Las pistas se abren solo cuando las pides. Puedes volver a leer las que ya consultaste."}
                </p>
                {[
                  "Concepto",
                  "Dónde mirar",
                  "Qué probar",
                  "Guía explícita",
                ].map((label, index) => (
                  <div className="hint" key={label}>
                    <button
                      className="hint-button"
                      disabled={busy || (index===3 && !chapter.entry.hints.includes(3))}
                      onClick={() => requestHint(index + 1)}
                    >
                      {index + 1} · {label}
                      <span aria-hidden="true">{hints[index + 1] ? "✓" : "+"}</span>
                    </button>
                    {hints[index + 1] && (() => {
                      const item = hints[index + 1];
                      const p = item.who ? senderPortrait(item.who) : undefined;
                      return (
                        <div className="coach-hint">
                          {item.who && p && (
                            <span className="hint-speaker">
                              <img
                                className="scene-face"
                                src={p}
                                alt=""
                                width={28}
                                height={28}
                              />
                              <strong>{item.who}:</strong>
                            </span>
                          )}
                          <p>{item.text}</p>
                        </div>
                      );
                    })()}
                  </div>
                ))}
                {!chapter.entry.hints.includes(3) && <p className="muted">La guía explícita se habilita después de la pista 3; se abre al pulsarla.</p>}
                {message("hints")}
                <button
                  className="text-button"
                  onClick={async () => {
                    if (guided) {
                      setGuided(false);
                      return;
                    }
                    const result = await onAction(base + "/guide", {});
                    if (result) {
                      setRequestedGuide(result);
                      setGuided(true);
                    }
                  }}
                  aria-expanded={guided}
                >
                  Ver guía acompañada
                </button>
                {guided && (
                  <>
                    <p className="notice">
                      Esta guía revela los pasos concretos. Úsala si necesitas
                      acompañamiento.
                    </p>
                    {(requestedGuide?.support ?? chapter.support).map(
                      (text, index) => (
                        <p key={index}>{text}</p>
                      ),
                    )}
                    <ol>
                      {(requestedGuide?.guidedSteps ?? chapter.guidedSteps).map(
                        (text, index) => (
                          <li key={index}>{text}</li>
                        ),
                      )}
                    </ol>
                  </>
                )}
              </div>
            )}
          </section>
          {chapter.coach && !chapter.entry.completed && !canConclude && (
            <CoachPanel
              key={draftScope + "/" + (chapter.entry.runId ?? "no-run")}
              coach={chapter.coach}
              runId={chapter.entry.runId}
              storeOrigin={storeOrigin}
              phase={phase}
              storeUrl={comparisonLink ? base + "/open-comparison" : base + "/open-store"}
              storeTarget={"ug-store-" + campaignId}
              attempts={attempts}
              draftScope={draftScope + "/" + (chapter.entry.runId ?? "no-run")}
              openedHints={chapter.entry.hints}
              hintTexts={hints}
              busy={busy}
              onHint={requestHint}
              onGoToStep={goToStep}
              observed={!!observation?.ready}
              compactSteps
              hideHints
              error={null}
            />
          )}
          {chapter.toolbox && (
            <details className="panel companion-drawer">
              <summary>Herramientas de hoy y alcance de la prueba</summary>
              <p><strong>Aprendes:</strong> {chapter.toolbox.newSkill}</p>
              {!!chapter.toolbox.reused.length && (
                <>
                  <p><strong>Vuelves a usar:</strong></p>
                  <ul>{chapter.toolbox.reused.map(item => <li key={item.chapter}>Expediente {item.chapter}: {item.label}</li>)}</ul>
                </>
              )}
              <p>Trabaja solo en la tienda local abierta desde este expediente. {chapter.toolbox.accounts.length ? "Cuentas ficticias autorizadas: " + chapter.toolbox.accounts.join(", ") + "." : "Esta prueba no necesita cuentas privadas."} {n >= 11 ? "La Mesa limita las rutas de este caso. " : ""}Los resultados corresponden a esta tienda de práctica.</p>
              <h3>Chuleta de herramientas aprendidas</h3>
              {chapter.toolbox.tools.map(tool => <details key={tool.id}><summary>{tool.title}</summary><p>{tool.use}</p></details>)}
              <p className="muted">Estas ayudas recuerdan el procedimiento. El juego comprueba las peticiones y efectos registrados; no puede observar si has abierto Red o el inspector.</p>
            </details>
          )}
          {chapter.entry.runId && <RequestSummary base={base} />}
        </aside>
      </div>
      </div>
    </>
  );
}

/** Registro acotado de esta copia; Red y el inspector siguen siendo las herramientas completas. */
function RequestSummary({base}:{base:string}) {
 const [rows,setRows]=useState<any[]>([]),[error,setError]=useState('');
 return <details className="panel"><summary>Consultar las peticiones de esta copia</summary><p>Este registro conserva método, dirección, estado y algunos datos observados. Para consultar la respuesta íntegra, usa Red en la pestaña de la tienda.</p><button type="button" className="secondary" onClick={async()=>{try{setRows(await api(base+'/requests'));setError('');}catch(e){setError((e as Error).message);}}}>Actualizar registro de peticiones</button>{error&&<p role="alert">{error}</p>}{rows.slice().reverse().map(r=><details key={r.id}><summary>{r.method} {r.resource} → {r.status??'sin estado'}</summary><p>{r.identity} · {r.at} · {r.id}</p><pre>{JSON.stringify(r.response,null,2)}</pre></details>)}</details>;
}
