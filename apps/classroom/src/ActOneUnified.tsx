import { useEffect, useRef, useState, type ReactNode } from "react";
import type { ChapterObservation, ChapterView, StateView } from "../../../shared/types";
import { IMPLEMENTED_CHAPTERS } from "../../../shared/campaign";
import { api } from "./api";
import { EvidenceForm } from "./EvidenceForm";
import { CorrectionChoice } from "./CorrectionChoice";
import { TransferReview } from "./LearningTasks";
import { ActScene } from "./ActScene";
import { HistoricalFinding } from "./HistoricalFinding";
import {
  Briefing,
  CoachPanel,
  HowToPlay,
  MissionCard,
  Scene,
  TeamLenses,
  sceneLines,
  type CoachPhase,
} from "./Coach";
import { senderPortrait } from "./senderPortraits";
import { shopAudio } from "./world/sound";
import type { Term } from "./GlossaryText";
import type { ActionFeedback } from "./Workspace";
import mostradorInicioImg from "./assets/scenes/mostrador-inicio.webp";
import albaMostradorImg from "./assets/scenes/alba-mostrador.webp";
import revisionPrecioImg from "./assets/scenes/revision-precio.webp";

interface BeatMeta {
  short: string;
  speaker: string;
  cta: string;
  bannerSrc: string;
  bannerAlt: string;
  bannerCaption: string;
}

const BEAT_META: Record<number, BeatMeta> = {
  1: {
    short: "1 · Ficha equivocada",
    speaker: "Sam",
    cta: "Pasarle la ficha a Sam",
    bannerSrc: mostradorInicioImg,
    bannerAlt:
      "Mostrador de Última Gota por la mañana: Mara atiende tras la barra, Lara señala un precio en la pantalla, Sam mira su teléfono junto a las botellas y Alba espera junto a la puerta.",
    bannerCaption:
      "Primera hora · Sam intenta mandar la ficha de pera a una clienta.",
  },
  2: {
    short: "2 · El precio fantasma",
    speaker: "Nico",
    cta: "Pasarle la petición a Nico",
    bannerSrc: revisionPrecioImg,
    bannerAlt:
      "Sam, Nico, Vera y Lara juntos ante el ordenador del mostrador revisando por qué la pera aparece a 2,40 €.",
    bannerCaption:
      "Segundo paso · Vera ve 2,40 € donde la hoja de la tienda marca 2,10 €.",
  },
  3: {
    short: "3 · Lo que llegó de verdad",
    speaker: "Nico",
    cta: "Comparar precios con Nico",
    bannerSrc: revisionPrecioImg,
    bannerAlt:
      "Nico con el casco bajo el brazo y Sam con su hoja de precios comparando en pantalla qué responde el servidor.",
    bannerCaption:
      "Tercer paso · Toca contrastar la respuesta del servidor con lo que ves.",
  },
  4: {
    short: "4 · Una página, dos capas",
    speaker: "Sam",
    cta: "Enseñárselo a Sam",
    bannerSrc: revisionPrecioImg,
    bannerAlt:
      "El equipo de Última Gota probando frente al ordenador qué ocurre al recargar la ficha.",
    bannerCaption:
      "Cuarto paso · Comprobar si cambiar el texto en pantalla arregla la tienda.",
  },
  5: {
    short: "5 · Primera prueba útil",
    speaker: "Mara",
    cta: "Entregar prueba a Mara",
    bannerSrc: albaMostradorImg,
    bannerAlt:
      "Alba enseña su teléfono a Vera frente al mostrador mientras Mara escucha atenta.",
    bannerCaption:
      "Cierre del Caso 1 · Reunir pasos repetibles y verificar el arreglo.",
  },
};

const ALBA_BEATS: Record<
  number,
  { who: string; portrait: string; quote: string; note: string }
> = {
  1: {
    who: "Alba, esperando en la puerta",
    portrait: "Alba",
    quote:
      "«Cuando acabéis con el lío de la pera, ¿me miráis lo de mi pedido? Al abrir el mío me salió el de otro chico, un tal Bruno.»",
    note: "Anotado como asunto distinto: todavía no sabemos si tiene relación con la web de precios.",
  },
  2: {
    who: "Alba, antes de salir",
    portrait: "Alba",
    quote:
      "«Me paso luego por la respuesta, ¿vale? Solo quiero saber si mis datos están seguros y qué ocurrió.»",
    note: "Pendiente en el mostrador · primero seguimos el rastro del precio de la pera.",
  },
  3: {
    who: "Vera, ordenando la libreta",
    portrait: "Vera",
    quote:
      "«Dejo el correo de Alba apuntado aparte. Hasta cerrar los 2,40 € no mezclamos un problema con otro sin pruebas.»",
    note: "Hecho comprobado hasta aquí ≠ hipótesis sobre el cruce de pedidos.",
  },
  4: {
    who: "Mara, tras la barra",
    portrait: "Mara",
    quote:
      "«Arturo dice que “todo viene del mismo sitio”, pero aquí solo afirmamos lo que hemos podido comprobar en tienda.»",
    note: "Falta por revisar el enlace viejo de verano y el acceso de cuentas (Acto II).",
  },
  5: {
    who: "Alba y Vera en el mostrador",
    portrait: "Alba",
    quote:
      "«¿Ya tenéis lo del precio?» · Vera: «A punto. En cuanto Mara apruebe este arreglo, abrimos lo de tu pedido.»",
    note: "Al cerrar este hallazgo empieza la pista sobre la campaña retirada.",
  },
};

export function ActOneUnified({
  chapter,
  chapters,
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
  chapters: StateView["chapters"];
  terms: Term[];
  campaignId: string;
  campaignGeneration: number;
  alias: string;
  storeOrigin: string;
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
  const n = chapter.number;
  const base = `/api/chapters/${n}`;
  const meta = BEAT_META[n] ?? BEAT_META[1];
  const albaBeat = ALBA_BEATS[n] ?? ALBA_BEATS[1];

  const demonstrated =
    !!chapter.entry.technical &&
    chapter.entry.evidence?.runId === chapter.entry.runId;
  const patchCurrent =
    !!chapter.entry.patch &&
    !!chapter.entry.runId &&
    chapter.entry.patchReport?.runId === chapter.entry.runId;
  const needsPatch = chapter.layout.needsCorrection;
  const needsReview = !!chapter.reviewTask;
  const reviewed =
    chapter.entry.review?.runId === chapter.entry.runId &&
    !!chapter.entry.runId;
  const readyToConclude =
    demonstrated && (!needsReview || reviewed) && (!needsPatch || patchCurrent);

  const [hints, setHints] = useState<Record<number, { text: string; who?: string }>>({});
  const [answer, setAnswer] = useState("");
  const [helpOpen, setHelpOpen] = useState(false);
  const [guided, setGuided] = useState(false);
  const [requestedGuide, setRequestedGuide] = useState<{
    support: string[];
    guidedSteps: string[];
  } | null>(null);
  const [proposal, setProposal] = useState("");
  const [correction, setCorrection] = useState<any>(null);
  const [attempts, setAttempts] = useState(0);
  const [howTo, setHowTo] = useState(false);
  const [browser, setBrowser] = useState(
    () => localStorage.getItem("ug-help-browser") ?? "chromium",
  );
  const [stuckMessage, setStuckMessage] = useState("");
  const [observation, setObservation] = useState<ChapterObservation | null>(null);
  const [popupFallback, setPopupFallback] = useState(false);

  const closingRef = useRef<HTMLDivElement>(null);
  const wasReady = useRef(readyToConclude);

  useEffect(() => {
    if (recording) {
      api("/api/study/event", { chapter: n, kind: "view" }).catch(() => {});
    }
  }, [n, recording]);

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
        if (live && values.length) {
          setHints((old) => ({ ...old, ...Object.fromEntries(values) }));
        }
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [base, chapter.entry.hints.join(","), Object.keys(hints).join(",")]);

  /* Reacción viva en servidor de la copia abierta mientras se investiga. */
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
        if (live && !document.hidden) {
          timer = setTimeout(syncObservation, 2500);
        }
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

  useEffect(() => {
    if (!wasReady.current && readyToConclude) {
      wasReady.current = true;
      requestAnimationFrame(() => closingRef.current?.focus({ preventScroll: false }));
    } else {
      wasReady.current = readyToConclude;
    }
  }, [readyToConclude]);

  function message(action: string): ReactNode {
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

  const draftScope = `${campaignId}/${campaignGeneration}/${n}`;
  async function startRun(openTab: boolean) {
    const win = openTab ? window.open("", "ug-store-" + campaignId) : null;
    if (openTab && !win) setPopupFallback(true);
    const result = await onAction(base + "/start", {});
    if (result) {
      shopAudio.playMissionLaunch();
      setProposal("");
      setCorrection(null);
      setObservation(null);
      if (win && !win.closed) {
        win.location.href = base + "/open-store";
      }
    } else {
      if (win && !win.closed) win.close();
      shopAudio.playError();
    }
  }

  async function requestHint(level: number) {
    if (hints[level]) return;
    const result = await onAction(base + "/hints", {
      level,
      confirm: level === 4,
    });
    if (result) setHints((old) => ({ ...old, [level]: { text: result.text, who: result.who } }));
  }

  const phase: CoachPhase = chapter.entry.completed
    ? "done"
    : readyToConclude
      ? "conclusion"
      : demonstrated
        ? needsReview && !reviewed
          ? "review"
          : needsPatch && !patchCurrent
            ? "correction"
            : "conclusion"
        : chapter.entry.runId
          ? "investigate"
          : "predict";

  function goToStep() {
    const targetId =
      phase === "review"
        ? "step-review"
        : phase === "correction"
          ? "step-correction"
          : phase === "conclusion" || phase === "done"
            ? "case-closing"
            : "step-investigate";
    document
      .getElementById(targetId)
      ?.scrollIntoView({ block: "start", behavior: "smooth" });
  }

  const actOneChapters = chapters.slice(0, 5);
  const completedCount = actOneChapters.filter((c) => c.completed).length;
  const liveStatus = observation ?? {
    chapter: n,
    hasRun: !!chapter.entry.runId,
    autoDetect: !!chapter.layout.autoDetect,
    ready: false,
    speaker: meta.speaker,
    tone: "info" as const,
    reaction: "Abre la tienda de práctica para hacer la comprobación.",
    seenCount: 0,
  };
  const statusSpeakerPortrait = senderPortrait(liveStatus.speaker);
  const albaPortrait = senderPortrait(albaBeat.portrait);
  const nextTitle = chapters[n]?.title ?? "Siguiente paso";

  return (
    <>
      <div className="eyebrow">
        CASO 1 DE LA SEMANA · ACTO I · EL LÍO DE LA PERA ({completedCount}/5 HALLAZGOS)
      </div>

      {actOneChapters.length > 0 && (
        <nav aria-label="Hilo de hallazgos del Caso 1">
          <ol className="case-trail">
            {actOneChapters.map((item) => {
              const info = BEAT_META[item.number];
              const isCurrent = item.number === n;
              return (
                <li
                  key={item.number}
                  className={
                    (isCurrent ? "current " : "") +
                    (item.completed ? "done" : "")
                  }
                >
                  <button
                    type="button"
                    disabled={!item.unlocked || busy}
                    aria-current={isCurrent ? "step" : undefined}
                    onClick={() => onSelectChapter?.(item.number)}
                  >
                    <span className="trail-badge" aria-hidden="true">
                      {item.completed ? "✓" : item.number}
                    </span>
                    <span>{info ? info.short.replace(/^\d+\s*·\s*/, "") : item.title}</span>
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
            HALLAZGO {n} DE 5 · CASO 1
            <span className="case-act-pill">Mostrador · primeros despistes</span>
          </p>
          <h1>{chapter.title}</h1>
        </div>
        <div className="heading-actions-inline">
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
              : readyToConclude
                ? `${meta.speaker} ya responde`
                : demonstrated
                  ? "En revisión"
                  : chapter.entry.runId
                    ? "Tienda abierta"
                    : "Nuevo"}
          </span>
        </div>
      </div>

      <div>
        {howTo && (
          <section className="panel welcome" aria-label="Cómo se juega">
            <h2>Cómo se juega</h2>
            <HowToPlay />
            <button
              type="button"
              className="secondary"
              onClick={() => setHowTo(false)}
            >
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
          bannerSrc={meta.bannerSrc}
          bannerAlt={meta.bannerAlt}
          bannerCaption={meta.bannerCaption}
          onOpenShop={onOpenShop}
        />

        {n === 1 && (
          <div
            className="ch1-confusion-card"
            role="note"
            aria-label="Resumen visual del problema de Sam"
          >
            <div className="conf-box wrong">
              <small>Enlace que abrió Sam</small>
              <strong>?id=1 → Naranja de barrio (1,80 €)</strong>
            </div>
            <span className="conf-arrow" aria-hidden="true">
              ≠
            </span>
            <div className="conf-box">
              <small>Lo que espera la clienta</small>
              <strong>Pera del huerto (¿su ?id=?)</strong>
            </div>
          </div>
        )}

        <aside
          className="alba-thread"
          aria-label="Mientras tanto en el mostrador · Alba"
        >
          {albaPortrait && (
            <img
              className="alba-face"
              src={albaPortrait}
              alt=""
              width={48}
              height={48}
            />
          )}
          <div>
            <p className="alba-who">{albaBeat.who}</p>
            <p className="alba-quote">{albaBeat.quote}</p>
            <p className="alba-note">{albaBeat.note}</p>
          </div>
        </aside>

        {chapter.coach && (
          <MissionCard
            coach={chapter.coach}
            n={n}
            eyebrowLabel={`HALLAZGO ${n} DE 5 · TU MISIÓN AHORA`}
          />
        )}

        <div className="workspace-grid">
          <div>
            {readyToConclude && (
              <section
                className="panel closing victory-card instant-reaction"
                id="case-closing"
                tabIndex={-1}
                aria-label="Respuesta del equipo"
              >
                <div className="victory-head">
                  <span className="victory-badge">
                    {chapter.entry.completed
                      ? "★ HALLAZGO CERRADO"
                      : "✓ COMPROBADO EN LA TIENDA"}
                  </span>
                  <h2>
                    {chapter.entry.completed
                      ? "Lo que conservamos"
                      : `${meta.speaker} responde al instante`}
                  </h2>
                </div>

                {needsPatch && patchCurrent && (
                  <div className="patch-summary">
                    {message("correction") ?? (
                      <p role="status" className="success action-feedback">
                        Corrección verificada: pera 2,10 €; naranja 1,80 €; edición local sin persistencia.
                      </p>
                    )}
                    {(correction ?? chapter.entry.patchReport)?.checks && (
                      <ul>
                        {(correction ?? chapter.entry.patchReport).checks.map(
                          (value: string) => (
                            <li key={value}>{value}</li>
                          ),
                        )}
                      </ul>
                    )}
                  </div>
                )}

                {chapter.closingMessage && (
                  <div className="character-reaction" role="status">
                    {sceneLines(chapter.closingMessage) ? (
                      <Scene text={chapter.closingMessage} terms={terms} />
                    ) : (
                      <p>{chapter.closingMessage}</p>
                    )}
                  </div>
                )}

                {!chapter.entry.completed && (
                  <div className="conclusion-wrap" id="step-conclusion">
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
                        <div className="evidence-actions-row">
                          <button type="submit">Comprobar comprensión</button>
                          <span className="muted">
                            Para dejarlo claro antes de pasar al siguiente hallazgo.
                          </span>
                        </div>
                      </fieldset>
                    </form>
                    {message("understanding")}
                  </div>
                )}

                {chapter.entry.completed && (
                  <div className="completed-wrap">
                    <p>{chapter.debrief}</p>
                    <div className="artifact-reward">
                      <span className="artifact-icon" aria-hidden="true">
                        🎒
                      </span>
                      <div>
                        <p className="artifact">
                          OBJETO DEL CUADERNO · {chapter.artifact}
                        </p>
                        <small>Guardado también en tu mochila del barrio.</small>
                      </div>
                    </div>
                    <p>
                      <strong>Ya sabes:</strong> {chapter.learnedSkill}
                    </p>
                    {chapter.coach && (
                      <details className="panel companion-drawer">
                        <summary>Mirada roja / azul de este hallazgo</summary>
                        <TeamLenses coach={chapter.coach} />
                      </details>
                    )}

                    {chapter.actScene && (
                      <>
                        <ActScene scene={chapter.actScene} />
                        <section className="act-closing">
                          <h3>
                            Caso 1 cerrado · Acto {chapter.act}: {chapter.actTitle}
                          </h3>
                          <p>
                            Has completado los cinco hallazgos y comprobado el arreglo sin romper nada. Ahora ya puedes sentarte con Alba y revisar ese enlace antiguo de verano.
                          </p>
                          <ul>
                            {chapter.actSkills?.map((skill) => (
                              <li key={skill}>{skill}</li>
                            ))}
                          </ul>
                        </section>
                      </>
                    )}

                    <div className="evidence-actions-row">
                      {n < 5 ? (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => {
                            if (onAdvanceCase) {
                              void onAdvanceCase(n + 1, true);
                            } else {
                              onNext();
                            }
                          }}
                        >
                          Seguir con el hallazgo {n + 1}: {nextTitle} →
                        </button>
                      ) : n < IMPLEMENTED_CHAPTERS ? (
                        <button type="button" onClick={onNext}>
                          Abrir el siguiente expediente →
                        </button>
                      ) : null}
                    </div>
                  </div>
                )}
              </section>
            )}

            {(!readyToConclude || chapter.entry.completed) && (
              <section
                className={
                  "panel " + (readyToConclude ? "revisit-drawer-wrap" : "active-step")
                }
                id={!chapter.entry.runId ? "step-prepare" : "step-investigate"}
                aria-label="Zona de prueba en la tienda"
              >
                {!chapter.entry.runId ? (
                  <div className="primary-action-box">
                    <p className="eyebrow">SIGUIENTE PASO · ABRIR LA TIENDA</p>
                    <p>
                      Se abrirá una copia segura de Última Gota en otra pestaña para investigar sin tocar nada real. Lara y Sam se quedan esperándote aquí.
                    </p>
                    <div className="evidence-actions-row">
                      <button
                        type="button"
                        className="primary-cta-btn"
                        disabled={busy}
                        onClick={() => void startRun(true)}
                      >
                        Abrir la tienda de práctica ↗
                      </button>
                    </div>
                    {message("start")}
                  </div>
                ) : chapter.entry.completed ? (
                  <details>
                    <summary>Volver a abrir la tienda o repetir esta comprobación</summary>
                    <div className="launch-box">
                      <a
                        className="button"
                        href={base + "/open-store"}
                        target={"ug-store-" + campaignId}
                        referrerPolicy="no-referrer"
                      >
                        Abrir tienda en otra pestaña ↗
                      </a>
                      <small>
                        Reutiliza la pestaña de esta copia. Tus logros anteriores se conservan.
                      </small>
                    </div>
                  </details>
                ) : !demonstrated ? (
                  <>
                    <div
                      className={
                        "observation-reaction " +
                        (liveStatus.ready ? "ready" : liveStatus.tone === "warn" ? "warn" : "")
                      }
                      role="status"
                    >
                      {statusSpeakerPortrait && (
                        <img
                          src={statusSpeakerPortrait}
                          alt=""
                          width={54}
                          height={54}
                        />
                      )}
                      <div>
                        <strong>
                          {liveStatus.ready
                            ? `✓ Visto en la tienda · ${liveStatus.speaker}`
                            : `En curso · ${liveStatus.speaker}`}
                        </strong>
                        <p>{liveStatus.reaction}</p>
                      </div>
                    </div>

                    <div className={"launch-box" + (liveStatus.ready ? " launch-box-done" : "")}>
                      <a
                        className={"button" + (liveStatus.ready ? " secondary" : "")}
                        href={base + "/open-store"}
                        target={"ug-store-" + campaignId}
                        referrerPolicy="no-referrer"
                      >
                        {liveStatus.ready ? "Volver a mirar la tienda ↗" : "Abrir tienda en otra pestaña ↗"}
                      </a>
                      {popupFallback && !liveStatus.ready && (
                        <small>
                          Si el navegador no abrió la pestaña sola, pulsa este botón.
                        </small>
                      )}
                      <small>
                        {liveStatus.ready
                          ? `Ya está comprobado. Siguiente paso: «${meta.cta}», aquí debajo.`
                          : "Reutiliza tu pestaña de práctica si ya la tienes abierta. Cuando lo tengas, vuelve aquí."}
                      </small>
                    </div>

                    <EvidenceForm
                      layout={chapter.layout}
                      help={chapter.coach?.fields}
                      observedExample={chapter.coach?.observedExample}
                      onCheckpoint={(fields) =>
                        onAction(base + "/preparation", { fields })
                      }
                      key={chapter.entry.runId ?? n}
                      draftScope={
                        draftScope + "/" + (chapter.entry.runId ?? "no-run")
                      }
                      number={n}
                      active={!demonstrated}
                      prediction=""
                      busy={busy}
                      error={evidenceError}
                      fieldErrors={
                        feedback.path === base + "/evidence"
                          ? feedback.fields
                          : {}
                      }
                      demonstrated={demonstrated}
                      needsPatch={needsPatch}
                      hideIntro
                      compactNotes
                      observation={observation}
                      submitLabel={meta.cta}
                      onSubmit={async (body) => {
                        const result = await onAction(base + "/evidence", body);
                        if (result) {
                          shopAudio.playSuccess();
                          setAttempts(0);
                        } else {
                          shopAudio.playError();
                          setAttempts((value) => value + 1);
                        }
                      }}
                    />

                    <details className="caso-restart-details">
                      <summary>¿Necesitas reiniciar esta copia de prueba?</summary>
                      <p className="muted">
                        Se reinicia esta copia desde cero conservando todas tus notas y logros anteriores.
                      </p>
                      <button
                        type="button"
                        className="secondary"
                        disabled={busy}
                        onClick={() => void startRun(false)}
                      >
                        Confirmar reinicio de copia
                      </button>
                    </details>
                  </>
                ) : needsReview && !reviewed ? (
                  <div id="step-review">
                    <div className="observation-reaction ready">
                      {senderPortrait("Mara") && (
                        <img
                          src={senderPortrait("Mara")}
                          alt=""
                          width={54}
                          height={54}
                        />
                      )}
                      <div>
                        <strong>✓ Prueba reproducida · Mara</strong>
                        <p>
                          Bien documentada esa diferencia de la pera. Antes de aprobar el arreglo, comprueba qué ocurre con otra ficha distinta (como naranja o fresa) para asegurarte de que no es un fallo general.
                        </p>
                      </div>
                    </div>
                    <div className="launch-box">
                      <a
                        className="button"
                        href={base + "/open-store"}
                        target={"ug-store-" + campaignId}
                        referrerPolicy="no-referrer"
                      >
                        Abrir tienda en otra pestaña ↗
                      </a>
                    </div>
                    <TransferReview
                      key={chapter.entry.runId}
                      draftScope={draftScope + "/" + chapter.entry.runId + "/review"}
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
                        } else {
                          shopAudio.playError();
                        }
                        return result;
                      }}
                    />
                  </div>
                ) : needsPatch && !patchCurrent ? (
                  <div id="step-correction">
                    <div className="observation-reaction ready">
                      {senderPortrait("Mara") && (
                        <img
                          src={senderPortrait("Mara")}
                          alt=""
                          width={54}
                          height={54}
                        />
                      )}
                      <div>
                        <strong>Ahora arreglamos el fallo · Equipo azul</strong>
                        <p>
                          Elige el arreglo que devuelve 2,10 € en la pera sin estropear la naranja ni las recargas. La mesa lo probará en un navegador independiente.
                        </p>
                      </div>
                    </div>
                    {chapter.layout.priceDiff && (
                      <pre className="practice-code">
                        {
                          "Antes:   const precio = producto.id === 2 ? 240 : producto.priceCents;\nDespués: const precio = producto.priceCents;"
                        }
                      </pre>
                    )}
                    <CorrectionChoice
                      number={n}
                      runId={chapter.entry.runId}
                      value={proposal}
                      onChange={setProposal}
                      busy={busy}
                    />
                    <button
                      disabled={busy || !browserAvailable || !proposal}
                      onClick={async () => {
                        const result = await onAction(base + "/correction", {
                          proposal,
                        });
                        if (result) {
                          shopAudio.playSuccess();
                          setCorrection(result.report);
                        } else {
                          shopAudio.playError();
                        }
                      }}
                    >
                      {busy
                        ? "Comprobando en el navegador…"
                        : "Probar versión corregida"}
                    </button>
                    {message("correction")}
                    {(correction ?? chapter.entry.patchReport) && (
                      <ul>
                        {(correction ?? chapter.entry.patchReport).checks.map(
                          (value: string) => (
                            <li key={value}>{value}</li>
                          ),
                        )}
                      </ul>
                    )}
                  </div>
                ) : null}
              </section>
            )}
          </div>

          <aside className="help-column" aria-label="Guía y ayudas del Caso 1">
            {chapter.coach && !readyToConclude && (
              <CoachPanel
                key={draftScope + "/" + (chapter.entry.runId ?? "no-run")}
                coach={chapter.coach}
                runId={chapter.entry.runId}
                storeOrigin={storeOrigin}
                phase={phase}
                storeUrl={base + "/open-store"}
                storeTarget={"ug-store-" + campaignId}
                attempts={attempts}
                draftScope={
                  draftScope + "/" + (chapter.entry.runId ?? "no-run")
                }
                openedHints={chapter.entry.hints}
                hintTexts={hints}
                busy={busy}
                onHint={requestHint}
                onGoToStep={goToStep}
                observed={liveStatus.ready}
                compactSteps={n >= 2}
                hideHints
                error={
                  !helpOpen && feedback.path === base + "/hints" && feedback.error
                    ? message("hints")
                    : null
                }
              />
            )}

            <section className="panel guide">
              <p className="eyebrow">LARA TE ACOMPAÑA</p>
              <p>
                Si prefieres verlo paso a paso o pedir una pista, ábrelo aquí. Las pistas no restan nada.
              </p>
              <button
                className="secondary"
                aria-expanded={helpOpen}
                onClick={async () => {
                  setHelpOpen((value) => !value);
                  if (!helpOpen) {
                    try {
                      await api("/api/study/event", {
                        chapter: n,
                        kind: "stuck",
                      });
                      setStuckMessage(
                        "Puedes pedir una pista o abrir la guía paso a paso.",
                      );
                    } catch (e) {
                      setStuckMessage((e as Error).message);
                    }
                  }
                }}
              >
                Necesito ayuda
              </button>
              {stuckMessage && <p role="status">{stuckMessage}</p>}
              {(helpOpen || attempts >= 3) && (
                <div className="context-help">
                  {attempts >= 3 && (
                    <p className="notice">
                      Vamos paso a paso: mira una pista para no dar vueltas a ciegas.
                    </p>
                  )}
                  {!demonstrated && chapter.layout.browserHelp && (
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
                          ? "Menú → Más herramientas → Herramientas de desarrollo → Red."
                          : "Menú ⋮ → Más herramientas → Herramientas para desarrolladores → Red."}{" "}
                        Abre Red antes de recargar la tienda.
                      </p>
                    </>
                  )}
                  {[
                    "Concepto",
                    "Dónde mirar",
                    "Qué probar",
                    "Guía explícita",
                  ].map((label, index) => (
                    <div className="hint" key={label}>
                      <button
                        className="hint-button"
                        disabled={
                          busy ||
                          (index === 3 && !chapter.entry.hints.includes(3))
                        }
                        onClick={() => requestHint(index + 1)}
                      >
                        {index + 1} · {label}
                        <span aria-hidden="true">
                          {hints[index + 1] ? "✓" : "+"}
                        </span>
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
                  {!chapter.entry.hints.includes(3) && (
                    <p className="muted">
                      La guía explícita se abre después de la pista 3.
                    </p>
                  )}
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
                        Esta guía enseña los pasos concretos de este hallazgo.
                      </p>
                      {(requestedGuide?.support ?? chapter.support).map(
                        (text, index) => (
                          <p key={index}>{text}</p>
                        ),
                      )}
                      <ol>
                        {(
                          requestedGuide?.guidedSteps ?? chapter.guidedSteps
                        ).map((text, index) => (
                          <li key={index}>{text}</li>
                        ))}
                      </ol>
                    </>
                  )}
                </div>
              )}
            </section>

            {chapter.toolbox && (
              <details className="panel companion-drawer">
                <summary>Herramientas de hoy y alcance de la prueba</summary>
                <p>
                  <strong>Aprendes:</strong> {chapter.toolbox.newSkill}
                </p>
                <p>Trabaja solo en la tienda local abierta desde aquí.</p>
                <h3>Chuleta de herramientas aprendidas</h3>
                {chapter.toolbox.tools.map((tool) => (
                  <details key={tool.id}>
                    <summary>{tool.title}</summary>
                    <p>{tool.use}</p>
                  </details>
                ))}
              </details>
            )}

            {chapter.entry.runId && <ActOneRequestSummary base={base} />}
          </aside>
        </div>
      </div>
    </>
  );
}

function ActOneRequestSummary({ base }: { base: string }) {
  const [rows, setRows] = useState<any[]>([]);
  const [error, setError] = useState("");
  return (
    <details className="panel companion-drawer">
      <summary>Consultar las peticiones de esta copia</summary>
      <p>
        Este registro conserva método, dirección, estado y los datos devueltos por esta copia de la tienda.
      </p>
      <button
        type="button"
        className="secondary"
        onClick={async () => {
          try {
            setRows(await api(base + "/requests"));
            setError("");
          } catch (e) {
            setError((e as Error).message);
          }
        }}
      >
        Actualizar registro de peticiones
      </button>
      {error && <p role="alert">{error}</p>}
      {rows
        .slice()
        .reverse()
        .map((r) => (
          <details key={r.id}>
            <summary>
              {r.method} {r.resource} → {r.status ?? "sin estado"}
            </summary>
            <p>
              {r.identity} · {r.at} · {r.id}
            </p>
            <pre>{JSON.stringify(r.response, null, 2)}</pre>
          </details>
        ))}
    </details>
  );
}
