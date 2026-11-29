import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Coach, CoachStep } from "../../../shared/types";
import { GlossaryText, type Term } from "./GlossaryText";
import { useDraft } from "./useDraft";
import { senderPortrait } from "./senderPortraits";

/** Parte el mensaje del personaje en globos cortos para que no sea un muro de texto. */
export function bubbles(text: string, size = 2) {
  const sentences = text.split(/(?<=[.!?…])\s+(?=[A-ZÁÉÍÓÚÑ¿¡])/u);
  const groups: string[] = [];
  for (let i = 0; i < sentences.length; i += size)
    groups.push(sentences.slice(i, i + size).join(" "));
  return groups;
}

/* Una escena es un texto con una línea por intervención: «Nombre (gesto): frase». */
export function sceneLines(text: string) {
  if (!text.includes("\n")) return null;
  const lines = text
    .split("\n")
    .map((line) => /^([^:(\n]{2,20}?)(?: \(([^)]{1,60})\))?: (.+)$/u.exec(line.trim()));
  return lines.every(Boolean)
    ? lines.map((m) => ({ speaker: m![1], aside: m![2] ?? "", text: m![3] }))
    : null;
}

export function Scene({ text, terms = [] }: { text: string; terms?: Term[] }) {
  const lines = sceneLines(text);
  if (!lines) return null;
  return (
    <div className="scene">
      {lines.map((line, index) => {
        const portrait = senderPortrait(line.speaker);
        const speakerKey = line.speaker.trim().toLowerCase();
        return (
          <div className="scene-line" data-speaker={speakerKey} key={index}>
            <div className="scene-portrait-wrap" aria-hidden="true">
              {portrait ? (
                <img
                  className="scene-face"
                  src={portrait}
                  alt=""
                  width={44}
                  height={44}
                />
              ) : (
                <span className="scene-initial">{line.speaker[0]}</span>
              )}
            </div>
            <div className="scene-speech">
              <div className="scene-speaker-row">
                <strong>{line.speaker}</strong>
                {line.aside && <em>{line.aside}</em>}
              </div>
              <p className="bubble">
                <GlossaryText text={line.text} terms={terms} />
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function Briefing({
  sender,
  alias,
  text,
  terms,
  bannerSrc,
  bannerAlt,
  bannerCaption,
  onOpenShop,
}: {
  sender: string;
  alias: string;
  text: string;
  terms: Term[];
  bannerSrc?: string;
  bannerAlt?: string;
  bannerCaption?: string;
  onOpenShop?: () => void;
}) {
  const parts = bubbles(text);
  /* El mensaje se enseña entero: lo que se plegaba eran justo los datos del encargo. */
  const [shown, setShown] = useState(parts.length);
  const stage = bannerSrc ? (
    <figure className="scene-stage">
      <img
        className="scene-banner"
        src={bannerSrc}
        alt={bannerAlt ?? ""}
        width={1024}
        height={576}
      />
      {(bannerCaption || onOpenShop) && (
        <figcaption className="scene-stage-bar">
          {bannerCaption && <span>{bannerCaption}</span>}
          {onOpenShop && (
            <button
              type="button"
              className="secondary stage-shop-btn"
              onClick={onOpenShop}
            >
              Asomarse al barrio
            </button>
          )}
        </figcaption>
      )}
    </figure>
  ) : null;
  if (sceneLines(text))
    return (
      <article className="letter chat">
        <div>
          {stage}
          <p className="sender">
            En la tienda
            <span>{alias}, esto pasa delante de ti</span>
          </p>
          <Scene text={text} terms={terms} />
          <p className="chat-tip">
            Las palabras subrayadas se pueden pulsar: te explican qué significan.
          </p>
        </div>
      </article>
    );
  const portrait = senderPortrait(sender);
  return (
    <article className="letter chat">
      <div
        className={"sender-avatar" + (portrait ? " has-portrait" : "")}
        aria-hidden="true"
      >
        {portrait ? <img src={portrait} alt="" /> : sender[0]}
      </div>
      <div>
        {stage}
        <p className="sender">
          {sender}
          <span>te escribe, {alias}</span>
        </p>
        {parts.slice(0, shown).map((part, index) => (
          <p className="bubble" key={index}>
            <GlossaryText text={part} terms={terms} />
          </p>
        ))}
        {shown < parts.length && (
          <button
            type="button"
            className="text-button"
            onClick={() => setShown(parts.length)}
          >
            Seguir leyendo el mensaje ↓
          </button>
        )}
        <p className="chat-tip">
          Las palabras subrayadas se pueden pulsar: te explican qué significan.
        </p>
      </div>
    </article>
  );
}

export function Anatomy({ anatomy }: { anatomy: NonNullable<Coach["anatomy"]> }) {
  return (
    <figure className="anatomy">
      <figcaption>{anatomy.caption}</figcaption>
      <div className="anatomy-parts">
        {anatomy.parts.map(([part, label], index) => (
          <span className={"anatomy-part tone-" + (index % 4)} key={index}>
            <code>{part}</code>
            <small>{label}</small>
          </span>
        ))}
      </div>
    </figure>
  );
}

export function MissionCard({
  coach,
  n,
  eyebrowLabel,
}: {
  coach: Coach;
  n: number;
  eyebrowLabel?: string;
}) {
  return (
    <section className="mission-card compact" aria-label="Tu misión y el concepto de hoy">
      <div className="mission-main">
        <p className="eyebrow">
          {eyebrowLabel ?? `TU MISIÓN · EXPEDIENTE ${String(n).padStart(2, "0")}`}
        </p>
        <p className="mission-text">{coach.mission}</p>
        <span className="mission-tag">{coach.tag}</span>
      </div>
      <details className="mission-concept" open={n === 1}>
        <summary>
          <span className="eyebrow">CONCEPTO NUEVO</span>
          <strong>{coach.concept.title}</strong>
        </summary>
        <div className="mission-concept-body">
          <p>{coach.concept.text}</p>
          <p className="analogy">
            <strong>Para entenderlo:</strong> {coach.concept.analogy}
          </p>
          {coach.anatomy && <Anatomy anatomy={coach.anatomy} />}
        </div>
      </details>
    </section>
  );
}

export type CoachPhase =
  | "predict"
  | "bridge"
  | "investigate"
  | "review"
  | "correction"
  | "conclusion"
  | "done";

const phaseCopy: Record<
  Exclude<CoachPhase, "investigate">,
  { title: string; text: string }
> = {
  predict: {
    title: "Abre la tienda de pruebas",
    text: "Pulsa «Abrir la tienda de práctica ↗» para trabajar sobre una copia aparte sin tocar la tienda real.",
  },
  bridge: {
    title: "Antes de investigar, un calentamiento",
    text: "En el paso «Investiga» hay unas preguntas cortas sobre un ejemplo. Respóndelas y se abrirá la tienda.",
  },
  review: {
    title: "Tu prueba cuadra. Ahora, un repaso",
    text: "Es la misma técnica aplicada a un caso distinto, y esta vez eliges tú el camino. Lee el encargo del paso «Repaso», vuelve a la tienda y haz la prueba. Al regresar, pulsa «Actualizar pruebas del repaso» y elige tu consulta en la lista.",
  },
  correction: {
    title: "Has demostrado el fallo. Toca arreglarlo",
    text: "Esta es la parte de equipo azul. En la «Mesa de revisión» elige la propuesta que cierra el fallo sin romper lo que funcionaba, y pulsa «Probar versión corregida». Si eliges una que no sirve, no se aplica nada: te explica por qué y eliges otra.",
  },
  conclusion: {
    title: "Última pregunta",
    text: "Responde en el paso «Conclusión». Piensa qué has demostrado de verdad y qué no. Si fallas, puedes volver a intentarlo.",
  },
  done: {
    title: "Expediente resuelto",
    text: "Lee abajo qué te llevas de este caso, con la mirada del atacante y la del defensor, y abre el siguiente cuando quieras.",
  },
};

export function CoachPanel({
  coach,
  phase,
  storeUrl,
  storeOrigin,
  runId,
  storeTarget,
  attempts,
  draftScope,
  openedHints,
  hintTexts,
  busy,
  onHint,
  onGoToStep,
  error,
  observed = false,
  compactSteps = false,
  hideHints = false,
}: {
  coach: Coach;
  phase: CoachPhase;
  storeUrl: string;
  storeOrigin:string;
  runId?:string;
  storeTarget: string;
  attempts: number;
  draftScope: string;
  openedHints: number[];
  hintTexts: Record<number, string | { text: string; who?: string }>;
  busy: boolean;
  onHint: (level: number) => void;
  onGoToStep: () => void;
  error?: ReactNode;
  /** La comprobación ya se ha visto en la tienda: los pasos previos al último están hechos. */
  observed?: boolean;
  /** Pliega los checkboxes paso a paso para evitar el efecto «Pepito Grillo» tras el expediente 1. */
  compactSteps?: boolean;
  /** Oculta el bloque repetido de pistas cuando ya vive en «Necesito ayuda». */
  hideHints?: boolean;
}) {
  const [checked, setChecked] = useDraft<number[]>(
    draftScope + "/coach-steps",
    [],
    (value) => Array.isArray(value),
  );
  const storeWindow=useRef<Window|null>(null);
  useEffect(()=>{
    const receive=(event:MessageEvent)=>{
      const d=event.data;
      if(event.origin!==storeOrigin || !event.source || d?.channel!=='ug-coach/1' || d.copyId!==runId)return;
      storeWindow.current=event.source as Window;
      if(d.kind==='hello') (event.source as Window).postMessage({channel:'ug-coach/1',kind:'state',copyId:runId,steps:coach.steps.filter((s,i)=>s.where==='tienda'&&checked.includes(i)).map(s=>s.text)},storeOrigin);
      if(d.kind==='step' && typeof d.text==='string' && typeof d.done==='boolean') {const index=coach.steps.findIndex(s=>s.where==='tienda'&&s.text===d.text);if(index>=0)setChecked(old=>d.done?[...new Set([...old,index])]:old.filter(i=>i!==index));}
    };
    window.addEventListener('message',receive);return()=>window.removeEventListener('message',receive);
  },[storeOrigin,runId,coach.steps,checked,setChecked]);
  useEffect(()=>{storeWindow.current?.postMessage({channel:'ug-coach/1',kind:'state',copyId:runId,steps:coach.steps.filter((s,i)=>s.where==='tienda'&&checked.includes(i)).map(s=>s.text)},storeOrigin);},[checked,coach.steps,storeOrigin,runId]);
  const [how, setHow] = useState<number | null>(null);
  const nextHint = [1, 2, 3, 4].find((level) => !openedHints.includes(level));
  const hintLabels = [
    "",
    "Dame una pista",
    "Otra pista: ¿dónde miro?",
    "Otra pista: ¿qué pruebo?",
    "Enséñame el recorrido completo",
  ];
  const isDone = (index: number, step: CoachStep) =>
    phase !== "investigate" && phase !== "predict" && phase !== "bridge"
      ? true
      : index === 0 && step.where === "escritorio" && phase !== "predict"
        ? true
        : observed && index < coach.steps.length - 1
          ? true
          : checked.includes(index);
  const current = coach.steps.findIndex((step, index) => !isDone(index, step));
  const hintsBlock = (
    <div className="coach-hints">
      {[1, 2, 3, 4]
        .filter((level) => hintTexts[level])
        .map((level) => {
          const item = hintTexts[level];
          const text = typeof item === "string" ? item : item.text;
          const who = typeof item === "string" ? undefined : item.who;
          const portrait = who ? senderPortrait(who) : undefined;
          return (
            <div className="coach-hint" key={level}>
              <span className="hint-speaker">
                {portrait && <img className="scene-face" src={portrait} alt="" width={28} height={28} />}
                <strong>{who ? `${who} (pista ${level})` : `Pista ${level}`}.</strong>
              </span>{" "}
              {text}
            </div>
          );
        })}
      {nextHint && (
        <button
          type="button"
          className={"secondary" + (attempts >= 2 ? " pulse" : "")}
          disabled={busy}
          onClick={() => onHint(nextHint)}
        >
          {hintLabels[nextHint]}
        </button>
      )}
      <small>
        Pedir pistas no resta nada. Van de menos a más ayuda; la última enseña
        el recorrido entero.
      </small>
      {error}
    </div>
  );
  const laraPortrait = senderPortrait("Lara");
  const stepsList = (
    <ol className="coach-steps">
      {coach.steps.map((step, index) => {
        const done = isDone(index, step);
        return (
          <li
            key={index}
            className={
              (done ? "done " : "") + (index === current ? "current" : "")
            }
          >
            <label className="coach-check">
              <input
                type="checkbox"
                aria-label={"Marcar el paso " + (index + 1) + " como hecho"}
                checked={done}
                disabled={done && !checked.includes(index)}
                onChange={() =>
                  setChecked((old) =>
                    old.includes(index)
                      ? old.filter((item) => item !== index)
                      : [...old, index],
                  )
                }
              />
              <span>
                <span className={"where where-" + step.where}>
                  {step.where === "tienda"
                    ? "En la tienda"
                    : "En el escritorio"}
                </span>
                {step.text}
              </span>
            </label>
            {step.how && (
              <>
                <button
                  type="button"
                  className="text-button how-button"
                  aria-expanded={how === index}
                  onClick={() => setHow(how === index ? null : index)}
                >
                  {how === index ? "Ocultar" : "¿Cómo se hace?"}
                </button>
                {how === index && <p className="how">{step.how}</p>}
              </>
            )}
          </li>
        );
      })}
    </ol>
  );
  return (
    <section className="coach" aria-label="Apoyo del expediente">
      <div className="coach-head">
        <span
          className={
            "coach-avatar" + (laraPortrait ? " has-portrait" : "")
          }
          aria-hidden="true"
        >
          {laraPortrait ? (
            <img src={laraPortrait} alt="" loading="lazy" decoding="async" />
          ) : (
            "L"
          )}
        </span>
        <div>
          <p className="eyebrow">LARA · APOYO OPCIONAL</p>
          <h2>
            {phase === "investigate"
              ? attempts > 0
                ? "No ha cuadrado todavía, y es normal"
                : "Orientación rápida"
              : phaseCopy[phase].title}
          </h2>
        </div>
      </div>
      {phase !== "investigate" ? (
        <>
          <p>{phaseCopy[phase].text}</p>
          {phase !== "done" && (
            <div className="coach-actions">
              <button type="button" className="secondary" onClick={onGoToStep}>
                Llévame a ese paso ↓
              </button>
              {phase === "review" && (
                <a
                  className="button"
                  href={storeUrl}
                  target={storeTarget}
                  referrerPolicy="no-referrer"
                >
                  Ir a la tienda ↗
                </a>
              )}
            </div>
          )}
        </>
      ) : (
        <>
          {attempts > 0 && (
            <p className="coach-retry">
              Equivocarse aquí forma parte del trabajo. Lee el mensaje que ha
              salido junto al formulario: indica qué dato no coincide con lo que
              pasó en la tienda. Corrige solo ese dato y vuelve a comprobar.
            </p>
          )}
          {compactSteps ? (
            <details className="coach-steps-drawer">
              <summary>Checklist orientativo paso a paso (opcional)</summary>
              {stepsList}
            </details>
          ) : (
            stepsList
          )}
          <div className="coach-actions">
            <a
              className="button"
              href={storeUrl}
              target={storeTarget}
              referrerPolicy="no-referrer"
            >
              Ir a la tienda ↗
            </a>
            <button type="button" className="secondary" onClick={onGoToStep}>
              Apuntar lo que he visto ↓
            </button>
          </div>
        </>
      )}
      {!hideHints && (phase === "investigate" || phase === "bridge") && hintsBlock}
    </section>
  );
}

export function TeamLenses({ coach }: { coach: Coach }) {
  if (!coach.red || !coach.blue) return null;
  return (
    <section className="lenses" aria-label="Mirada de equipo rojo y equipo azul">
      <h3>Lo que te llevas · {coach.concept.title}</h3>
      <div className="lens-grid">
        <div className="lens lens-red">
          <p className="eyebrow">EQUIPO ROJO · CÓMO LO USA QUIEN ATACA</p>
          <p>{coach.red}</p>
        </div>
        <div className="lens lens-blue">
          <p className="eyebrow">EQUIPO AZUL · CÓMO SE DEFIENDE</p>
          <p>{coach.blue}</p>
        </div>
      </div>
      <p className="mission-tag">{coach.tag}</p>
    </section>
  );
}

export function HowToPlay() {
  return (
    <div className="howto">
      <p>
        Eres la persona nueva del equipo de revisión de una tienda de zumos.
        Una clienta, Alba, vio datos de otro cliente al consultar su pedido, y
        el equipo quiere saber cómo pudo pasar.{" "}
        <strong>No necesitas saber nada de antemano:</strong> cada expediente
        te enseña una sola cosa nueva y la practicas en una tienda de mentira.
      </p>
      <div className="lens-grid">
        <div className="lens lens-red">
          <p className="eyebrow">EQUIPO ROJO</p>
          <p>
            Pensar como quien ataca: mirar una web y preguntarse «¿y si cambio
            esto?». En cada caso buscas y reproduces un comportamiento.
          </p>
        </div>
        <div className="lens lens-blue">
          <p className="eyebrow">EQUIPO AZUL</p>
          <p>
            Pensar como quien defiende: demostrar el fallo con pruebas, elegir
            un arreglo y comprobar que funciona sin romper nada.
          </p>
        </div>
      </div>
      <h3>Cada expediente funciona igual</h3>
      <ol className="howto-steps">
        <li>
          <strong>Lee el encargo.</strong> Un compañero te cuenta qué pasa.
          Debajo tienes la misión en una frase y el concepto del día.
        </li>
        <li>
          <strong>Investiga en la tienda.</strong> Se abre en otra pestaña con
          una barra de dirección editable y la lupa <em>Mirar por dentro</em>{" "}
          (Red, sesión y cookies) para investigar sin pelearte con menús
          ocultos.
        </li>
        <li>
          <strong>Apunta lo que viste y concluye.</strong> El juego comprueba
          tus datos con lo que pasó de verdad. Si algo no cuadra, te dice qué
          dato concreto revisar y lo intentas otra vez.
        </li>
      </ol>
      <p className="howto-help">
        <strong>Si te atasca algo:</strong> pulsa <em>Necesito ayuda</em> en el
        panel lateral cuando tú quieras. Tienes pistas graduales (del concepto a
        la guía paso a paso) y nada penaliza.
      </p>
    </div>
  );
}
