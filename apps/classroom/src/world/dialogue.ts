import type { ApprenticeVariant, WorldPrefs, WorldRoomId, WorldSummary } from "../../../../shared/types";
import type { InteractableId } from "./rooms";

export type { InteractableId };

export type DialogueAction =
  | {
      kind: "open-mission";
      label: string;
      view: "case" | "season2" | "season3" | "season4" | "season5" | "season6";
      chapter?: number;
    }
  | { kind: "open-seasons"; label: string }
  | { kind: "open-view"; label: string; view: "notebook" | "glossary" | "recovery" }
  | { kind: "change-room"; label: string; room: WorldRoomId }
  | { kind: "toggle-sound"; label: string }
  | { kind: "toggle-radio"; label: string }
  | { kind: "cycle-variant"; label: string; nextVariant: ApprenticeVariant };

export interface DialogueBeat {
  speaker: string;
  role: string;
  text: string;
  action?: DialogueAction;
}

export interface DialogueInspection {
  title: string;
  rows: { label: string; value: string; tone?: "warn" | "ok" | "note" }[];
  note?: string;
}

export type SceneBannerId =
  | "mostrador-inicio"
  | "alba-mostrador"
  | "revision-precio"
  | "almacen-revision"
  | "obrador-equipo"
  | "gestoria-revision";

export interface DialogueSession {
  id: InteractableId;
  seenKey?: string;
  sceneBanner?: SceneBannerId;
  confusionCard?: {
    expectedTitle: string;
    expectedNote: string;
    actualUrl: string;
    actualTitle: string;
  };
  wallMemories?: WorldSummary["milestones"]["wallItems"];
  title: string;
  badge: string;
  beats: DialogueBeat[];
  branchQuestion?: { label: string; reply: DialogueBeat };
  inspection?: DialogueInspection;
}

const VARIANT_LABEL: Record<ApprenticeVariant, string> = {
  verde: "Verde tienda",
  naranja: "Naranja barrio",
  ciruela: "Ciruela tarde",
};

const VARIANT_ORDER: readonly ApprenticeVariant[] = ["verde", "naranja", "ciruela"];

export function nextVariantOf(current: ApprenticeVariant): ApprenticeVariant {
  const idx = VARIANT_ORDER.indexOf(current);
  return VARIANT_ORDER[(idx + 1) % VARIANT_ORDER.length];
}

export function variantLabel(variant: ApprenticeVariant): string {
  return VARIANT_LABEL[variant];
}

const SCENE_LINE_RE = /^([^:(\n]{2,20}?)(?: \(([^)]{1,60})\))?: (.+)$/u;

const SPEAKER_ROLES: Record<string, string> = {
  Alba: "Clienta habitual",
  Arturo: "Comercial de ServiBarrio Digital",
  "Doña Carmen": "Gestora del barrio",
  Carmen: "Gestora del barrio",
  Dani: "Técnico instalador",
  Irene: "Mentora de guardia",
  Javi: "Repartidor",
  Lara: "Encargada de revisión en tienda",
  Mara: "Dueña de Última Gota",
  Nico: "Encargado de sistemas",
  Sam: "Encargado de almacén",
  Tere: "Dueña de Bar El Rincón",
  Vera: "Atención al cliente",
};

function roleOfSpeaker(speaker: string, fallback = "Vecindario de Última Gota"): string {
  return SPEAKER_ROLES[speaker] ?? fallback;
}

function parseSceneBeats(
  text: string,
  fallbackSpeaker: string,
  fallbackRole: string,
): DialogueBeat[] {
  const lines = text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
  if (lines.length === 0) return [];
  const parsed: DialogueBeat[] = [];
  for (const line of lines) {
    const match = line.match(SCENE_LINE_RE);
    if (!match) {
      return [{ speaker: fallbackSpeaker, role: fallbackRole, text }];
    }
    const speaker = match[1].trim();
    const aside = match[2]?.trim();
    const speech = match[3].trim();
    const baseRole = roleOfSpeaker(speaker, fallbackRole);
    parsed.push({
      speaker,
      role: aside ? `${baseRole} · ${aside}` : baseRole,
      text: speech,
    });
  }
  return parsed;
}

export function buildDialogue(
  id: InteractableId,
  summary: WorldSummary,
  prefs: WorldPrefs,
): DialogueSession {
  const recommended = summary.seasons.find((s) => s.recommended) ?? summary.seasons[0];
  const m = summary.milestones;
  const t1 = summary.t1;

  if (id === "lara") {
    const seenIntro = prefs.seenEvents.includes("intro-lara-1");

    if (!t1.finished && t1.completed === 0 && t1.current) {
      return {
        id,
        seenKey: "intro-lara-1",
        sceneBanner: "mostrador-inicio",
        confusionCard: {
          expectedTitle: "Pera del huerto · 2,10 €",
          expectedNote: "Cajas de Sam: naranja 1 (1,80 €) · pera 2 (2,10 €)",
          actualUrl: "/producto?id=1",
          actualTitle: "Naranja de barrio · 1,80 €",
        },
        title: "Tu primera mañana en Última Gota",
        badge: "Bienvenida al barrio",
        beats: [
          {
            speaker: "Lara",
            role: "Encargada de revisión en tienda",
            text: `¡Buenos días, ${summary.alias}! Estrenas turno en Última Gota. Mara acaba de subir la persiana, Vera atiende recados en barra y yo llevo la parte técnica. Antes de abrir nada, pincha en ellas, en Alba o en el estante si te apetece saludar.`,
          },
          {
            speaker: "Sam",
            role: "Encargado de almacén",
            text: `¡Buenas! Por aquí todo normal: hoy las cajas de naranja van a 1,80 € y las de pera a 2,10 €. Lo único raro es que acabo de intentar enseñar la ficha de pera en el móvil y me abre Naranja de barrio… Cuando termines de conocer el mostrador, ¿me echas un cable?`,
          },
          {
            speaker: "Lara",
            role: "Encargada de revisión en tienda",
            text: "Una cosa importante antes de empezar: no necesitas saber informática ni pelearte con menús escondidos. Nuestra tienda de práctica lleva su propia barra editable y una lupa («Mirar por dentro») para ver qué pasa por debajo. Cierra este cuadro (Esc) para pasear por el mostrador, o empieza ya con Sam.",
            action: {
              kind: "open-mission",
              label: "Ayudar a Sam · Abrir Caso 1",
              view: "case",
              chapter: 1,
            },
          },
        ],
        branchQuestion: seenIntro
          ? {
              label: "¿Qué separa lo probado de lo supuesto?",
              reply: {
                speaker: "Lara",
                role: "Encargada de revisión en tienda",
                text: "En esta tienda anotamos por separado lo que tú compruebas ahora, lo que dice un registro viejo y lo que todavía no sabemos. Así no se acusa a nadie sin pruebas.",
              },
            }
          : {
              label: "¿Cómo funciona la tienda de práctica sin saber informática?",
              reply: {
                speaker: "Lara",
                role: "Encargada de revisión en tienda",
                text: "Cada expediente te presenta un problema cotidiano de alguien del barrio. Abres la tienda de práctica en otra pestaña, tocas cosas reales allí (direcciones, lupa de Red o sesión) y vuelves aquí a contar qué viste. Sin listas robóticas ni respuestas regaladas.",
              },
            },
      };
    }

    if (!t1.finished && t1.current) {
      const inCaseOne = t1.current.number <= 5;
      return {
        id,
        sceneBanner: inCaseOne ? "revision-precio" : undefined,
        title: inCaseOne
          ? `Con Lara · Caso 1 (${t1.current.number}/5)`
          : `Con Lara · Expediente ${String(t1.current.number).padStart(2, "0")}`,
        badge: `T1 · ${t1.completed}/${t1.total}`,
        beats: [
          ...(t1.lastCompleted
            ? [
                {
                  speaker: "Lara",
                  role: "Encargada de revisión en tienda",
                  text:
                    t1.lastCompleted.number === 1
                      ? `Bien resuelto el expediente 01 («${t1.lastCompleted.title}»). Ya avanzas en el Caso 1.`
                      : t1.lastCompleted.number <= 5
                        ? `Buen hallazgo en «${t1.lastCompleted.title}». Seguimos con el Caso 1.`
                        : `Bien resuelto el expediente ${String(t1.lastCompleted.number).padStart(2, "0")} («${t1.lastCompleted.title}»).`,
                },
                ...parseSceneBeats(
                  t1.lastCompleted.closingMessage,
                  t1.lastCompleted.sender,
                  roleOfSpeaker(t1.lastCompleted.sender),
                ),
              ]
            : []),
          ...parseSceneBeats(
            t1.current.narrativeEntry,
            t1.current.sender,
            roleOfSpeaker(t1.current.sender),
          ),
          {
            speaker: "Lara",
            role: "Encargada de revisión en tienda",
            text: `Tu objetivo ahora: ${t1.current.studentObjective}`,
            action: {
              kind: "open-mission",
              label: inCaseOne
                ? `Seguir con el Caso 1 (${t1.current.number}/5)`
                : `Continuar expediente ${String(t1.current.number).padStart(2, "0")}`,
              view: "case",
              chapter: t1.current.number,
            },
          },
        ],
        branchQuestion: {
          label: "¿Por qué importa este paso?",
          reply: {
            speaker: "Lara",
            role: "Encargada de revisión en tienda",
            text: t1.current.whyItMatters,
          },
        },
      };
    }

    if (m.t6Completed) {
      return {
        id,
        title: "Viernes tarde · Con Lara",
        badge: "T1–T6 cerradas",
        beats: [
          {
            speaker: "Lara",
            role: "Mentora del equipo",
            text: "Míralo en la pared del obrador y en el mostrador: la ficha del primer día sigue aquí etiquetada como copia de práctica, y el catálogo conserva el arreglo.",
          },
          {
            speaker: "Lara",
            role: "Mentora del equipo",
            text: "Ya no eres aprendiz. El lunes entra una persona nueva y le he dicho que le enseñas tú. Si quieres repasar cualquier expediente o guardia, las seis temporadas siguen abiertas.",
            action: { kind: "open-seasons", label: "Ver todas las temporadas (T1–T6)" },
          },
        ],
      };
    }

    return {
      id,
      title: `Con Lara · Temporada ${recommended.number}`,
      badge: `${summary.totalCompleted}/${summary.totalMissions} misiones`,
      beats: [
        {
          speaker: "Lara",
          role: "Encargada de revisión en tienda",
          text: `La primera revisión de la web ya quedó cerrada. Ahora el trabajo nos lleva a ${recommended.title} (${recommended.completed}/${recommended.total}).`,
        },
        {
          speaker: "Lara",
          role: "Encargada de revisión en tienda",
          text: "Date una vuelta por el almacén de Sam, el obrador o El Rincón cuando quieras ver qué ha cambiado en el barrio, o abre la siguiente misión directamente.",
          action: {
            kind: "open-mission",
            label: `Ir a T${recommended.number} · ${recommended.currentTitle ?? recommended.title}`,
            view: recommended.view,
          },
        },
      ],
    };
  }

  if (id === "mara") {
    if (m.t6Completed) {
      return {
        id,
        title: "Con Mara · Después de la guardia",
        badge: "Tienda abierta",
        beats: [
          {
            speaker: "Mara",
            role: "Dueña de Última Gota",
            text: "Cuatro luces en verde y la persiana arriba. Con Arturo ya está todo hablado por escrito: cumplimos hasta el último día de contrato, sin sorpresas, y luego gracias.",
          },
          {
            speaker: "Mara",
            role: "Dueña de Última Gota",
            text: "Y con Dani: trabajo claro, factura por delante y solo los accesos que tú has dicho. Pásate por el obrador a brindar con un zumo de pera cuando quieras.",
            action: { kind: "change-room", label: "Ir al obrador", room: "obrador" },
          },
        ],
      };
    }
    if (m.t5Completed || m.t6Started) {
      return {
        id,
        title: "Con Mara · Turno de guardia",
        badge: `T6 · ${m.t6Progress}/22`,
        beats: [
          {
            speaker: "Mara",
            role: "Dueña de Última Gota",
            text: "Después de cerrar el fin de semana para revisar la gestoría, hoy la tienda no para. Hemos montado una guardia por turnos en el obrador.",
          },
          {
            speaker: "Mara",
            role: "Dueña de Última Gota",
            text: "La pregunta es la de siempre: ¿lo que bloqueas protege sin impedir que Tere haga su pedido? Si una medida impide trabajar, también es una avería.",
            action: { kind: "open-mission", label: "Abrir El lunes de guardia (T6)", view: "season6" },
          },
        ],
      };
    }
    if (m.t4Completed || m.t5Started) {
      return {
        id,
        title: "Con Mara · Fin de semana de revisión",
        badge: `T5 · ${m.t5Progress}/16`,
        beats: [
          {
            speaker: "Mara",
            role: "Dueña de Última Gota",
            text: "Nunca había bajado la persiana un sábado por la mañana, pero si el ordenador del obrador comparte cable con las facturas de doña Carmen, primero se revisa y el lunes decidimos.",
            action: { kind: "open-mission", label: "Abrir Fin de semana de revisión (T5)", view: "season5" },
          },
        ],
      };
    }
    return {
      id,
      seenKey: t1.completed === 0 ? "met-mara" : undefined,
      title: "Con Mara · Mostrador",
      badge: m.pricePatched ? "Precio verificado" : t1.completed === 0 ? "Dueña · Día 1" : "Revisión en curso",
      beats: [
        ...(t1.completed === 0
          ? [
              {
                speaker: "Mara",
                role: "Dueña de Última Gota",
                text: `Bienvenida o bienvenido al turno, ${summary.alias}. Yo abrí esta tienda hace doce años vendiendo zumo exprimido del barrio; la web nos la montaron con prisas para llegar a los bares y hoy ya ves el lío de cada día.`,
              },
            ]
          : []),
        {
          speaker: "Mara",
          role: "Dueña de Última Gota",
          text: m.pricePatched
            ? "Ya he podido enseñarle al cliente el precio bueno de la pera sin decir «no lo sé». Eso sí: hasta que no tengamos pruebas completas, no señalamos a nadie por la queja de Alba."
            : "Hoy tengo a Alba preguntando por un pedido que no era suyo, y además un cliente duda del precio de la pera. Necesito hechos claros para poder contestar de frente antes de soltar dinero a nadie.",
          action:
            !t1.finished && t1.current
              ? {
                  kind: "open-mission",
                  label: `Abrir expediente ${String(t1.current.number).padStart(2, "0")}`,
                  view: "case",
                  chapter: t1.current.number,
                }
              : { kind: "open-seasons", label: "Ver tablero de temporadas" },
        },
      ],
      branchQuestion: !m.t1Completed
        ? {
            label: "¿Quién dejó esos folletos brillantes de ServiBarrio?",
            reply: {
              speaker: "Mara",
              role: "Dueña de Última Gota",
              text: "Arturito, que lleva desde las ocho tentando con una revisión exprés de noventa euros. Hasta que tú y Lara no tengáis datos reales de la tienda, ni un céntimo sale de caja.",
            },
          }
        : undefined,
    };
  }

  if (id === "vera") {
    return {
      id,
      seenKey: t1.completed === 0 ? "met-vera" : undefined,
      title: "Con Vera · Atención y recados",
      badge: t1.completed === 0 ? "Mostrador · Día 1" : "Mensajes del barrio",
      beats: [
        ...(t1.completed === 0
          ? [
              {
                speaker: "Vera",
                role: "Atención al cliente y encargos",
                text: `Hola, ${summary.alias}, soy Vera. Mientras Sam mueve cajas y Lara revisa la web, yo filtro los mensajes del barrio: encargos de bares, dudas de vecinos y lo que se rompe cuando alguien tiene prisa.`,
              },
            ]
          : []),
        {
          speaker: "Vera",
          role: "Atención al cliente y encargos",
          text: m.t6Started
            ? "Desde esta mañana apunto la hora exacta de cada WhatsApp en un pósit. Si Bruno escribe que no entra, ya sé preguntarle primero a qué minuto lo intentó."
            : m.t3Started
              ? "Tere dice que desde el móvil del bar el formulario le va a tirones, y en el grupo del cole ha empezado a circular un cupón con demasiada alegría. Todo acaba en el portal de bares."
              : "Hoy tengo a Alba en el mostrador por su pedido y alguna discrepancia de precios. Y encima ha pasado Arturo, el de ServiBarrio, preguntando si queremos candados digitales con suscripción.",
        },
        {
          speaker: "Vera",
          role: "Atención al cliente y encargos",
          text: "Si necesitas repasar tus notas de lo que ya has contrastado o dónde seguir, tienes el cuaderno encima del mostrador.",
          action: { kind: "open-view", label: "Abrir cuaderno de campo", view: "notebook" },
        },
      ],
    };
  }

  if (id === "alba") {
    if (m.t6Completed || m.t5Completed) {
      return {
        id,
        title: "Con Alba · De vuelta a comprar",
        badge: "Clienta del barrio",
        beats: [
          {
            speaker: "Alba",
            role: "Vecina y clienta",
            text: "Vine a por mis dos botellas de naranja de los viernes. Mara salió el domingo a explicarme qué pasó el primer día sin rodeos ni palabras raras, y eso da mucha tranquilidad.",
          },
        ],
      };
    }
    return {
      id,
      sceneBanner: "alba-mostrador",
      title: "Con Alba · Consulta en tienda",
      badge: "Acto I–II",
      beats: [
        ...(t1.completed === 0
          ? [
              {
                speaker: "Alba",
                role: "Clienta habitual",
                text: "Buenos días. Vengo casi cada viernes a por naranja y pera, así que cuando la web me falló me pasé en persona antes de montar ningún drama.",
              },
            ]
          : []),
        {
          speaker: "Alba",
          role: "Clienta habitual",
          text: "Cuando entré a mirar mi pedido en la web me apareció el de un tal Bruno. Yo solo quiero saber si mi pedido sigue seguro y que me expliquen claro qué pasó cuando esté comprobado.",
          action:
            !t1.finished && t1.current
              ? {
                  kind: "open-mission",
                  label:
                    t1.current.number <= 5
                      ? `Volver al Caso 1 (${t1.current.number}/5)`
                      : `Ir al expediente ${String(t1.current.number).padStart(2, "0")}`,
                  view: "case",
                  chapter: t1.current.number,
                }
              : undefined,
        },
      ],
    };
  }

  if (id === "arturo") {
    if (m.t6Completed) {
      return {
        id,
        title: "Con Arturo · En la plaza",
        badge: "ServiBarrio Digital",
        beats: [
          {
            speaker: "Arturo",
            role: "Comercial de ServiBarrio Digital",
            text: "Bueno, pues si tenéis todo tan claro con ese sobre de fechas y alcances... Ya me llamaréis cuando os haga falta soporte de verdad.",
          },
        ],
      };
    }
    if (m.t5Completed || m.t6Started) {
      return {
        id,
        title: "Con Arturo · ServiBarrio Digital",
        badge: "Plazos y contratos",
        beats: [
          {
            speaker: "Arturo",
            role: "Comercial de ServiBarrio Digital",
            text: "Yo siempre os avisé de que esto sin una cuota mensual de vigilancia acaba dando sustos. Si veis alertas raras, tengo una solución de emergencia lista para firmar hoy.",
          },
        ],
        branchQuestion: {
          label: "¿Por qué te llama Javi «Arturito»?",
          reply: {
            speaker: "Javi",
            role: "Repartidor",
            text: "¡No le nombres delante de la furgoneta! Nos quiso vender una impresora nueva cuando solo le faltaba actualizar desde 2023.",
          },
        },
      };
    }
    if (m.t1Completed) {
      return {
        id,
        title: "Con Arturo · Por los bares",
        badge: "ServiBarrio Digital",
        beats: [
          {
            speaker: "Arturo",
            role: "Comercial de ServiBarrio Digital",
            text: "El bar de la plaza ya me ha encargado su comparador y espera estrenos puntuales. A vuestra tienda ya le dejé impresora, lector y contador... ¿qué más queréis? Si os liais con los cables, pasadle la hoja a Dani y ya me encargo yo de facturaros la tarde.",
          },
        ],
        branchQuestion: {
          label: "¿De verdad no se conecta a nada ese contador?",
          reply: {
            speaker: "Arturo",
            role: "Comercial de ServiBarrio Digital",
            text: "No, hombre, solo cuenta personas para ayudaros con los turnos. Bueno… y manda cuatro estadísticas de cobertura de barrio, lo estándar.",
          },
        },
      };
    }
    return {
      id,
      title: "Con Arturo · De visita en el mostrador",
      badge: "ServiBarrio Digital",
      beats: [
        {
          speaker: "Arturo",
          role: "Comercial de ServiBarrio Digital",
          text: "Me he enterado de la queja de la clienta. Si me pasáis la lista completa con correos y teléfonos, os hago una auditoría en una tarde. Esto huele a aquel chico que se fue...",
          action:
            t1.current
              ? {
                  kind: "open-mission",
                  label: "Seguir recogiendo pruebas reales",
                  view: "case",
                  chapter: t1.current.number,
                }
              : undefined,
        },
      ],
      branchQuestion: {
        label: "¿Hay alguna prueba de lo que insinúa?",
        reply: {
          speaker: "Lara",
          role: "Encargada de revisión en tienda",
          text: "Ninguna. Por eso no se apunta ningún nombre ni como sospecha sin algo contrastado en el entorno de práctica.",
        },
      },
    };
  }

  if (id === "sam") {
    if (!m.t1Completed && t1.completed === 0 && t1.current) {
      return {
        id,
        sceneBanner: "mostrador-inicio",
        confusionCard: {
          expectedTitle: "Pera del huerto",
          expectedNote: "Nota de Sam: naranja es 1, pera es 2",
          actualUrl: "/producto?id=1",
          actualTitle: "Naranja de barrio · 1,80 €",
        },
        title: "Con Sam · Enlace equivocado",
        badge: "Exp. 01",
        beats: [
          ...parseSceneBeats(
            t1.current.narrativeEntry,
            "Sam",
            "Encargado de almacén",
          ),
          {
            speaker: "Lara",
            role: "Encargada de revisión en tienda",
            text: "Ayuda a Sam a encontrar la ficha correcta. Abre la copia de la tienda y observa cómo cambia la ficha cuando cambias la dirección.",
            action: {
              kind: "open-mission",
              label: "Abrir expediente 01 · Ayudar a Sam",
              view: "case",
              chapter: 1,
            },
          },
        ],
      };
    }
    if (!m.t1Completed && t1.current) {
      return {
        id,
        sceneBanner: !m.pricePatched ? "revision-precio" : undefined,
        title: "Con Sam · Cajas y mostrador",
        badge: m.pricePatched ? "Precio 2,10 € cuadrado" : `T1 · ${t1.completed}/20`,
        beats: [
          {
            speaker: "Sam",
            role: "Encargado de almacén",
            text:
              t1.completed === 1
                ? "Por fin pude mandarle la ficha de Pera del huerto a la clienta y volver con mis cajas del reparto. ¡Gracias! Ahora Vera dice que la misma clienta pregunta si la pera cuesta 2,10 € o 2,40 €."
                : m.pricePatched
                  ? "Desde que cuadramos la pera a 2,10 € con tu prueba y la de Nico, ya no discutimos cada ticket en el mostrador."
                  : "Sigo moviendo cajas del jueves mientras termináis la revisión del mostrador. Aquí mi hoja a boli sigue marcando la pera a 2,10 €.",
            action: {
              kind: "open-mission",
              label: `Seguir expediente ${String(t1.current.number).padStart(2, "0")}`,
              view: "case",
              chapter: t1.current.number,
            },
          },
        ],
        branchQuestion: {
          label: "¿Cómo te apañas con tanto pedido en papel?",
          reply: {
            speaker: "Sam",
            role: "Encargado de almacén",
            text: "Anotando lo mínimo: fruta, cajas y precio de lista. Cuando el papel y la pantalla no dicen lo mismo, ya sé no fiarme hasta comprobarlo.",
          },
        },
      };
    }
    return {
      id,
      sceneBanner: !m.t2Completed ? "almacen-revision" : undefined,
      title: "Con Sam · Almacén y cajas",
      badge: m.t6ScannerFixed ? "Cable arreglado" : "Almacén",
      beats: [
        {
          speaker: "Sam",
          role: "Encargado de almacén",
          text: m.t6Completed
            ? "Entre el parte de copias plastificado en la pared y el cable del lector por fin arreglado, ni un ruido falso más. Si quieres un zumo de pera frío en el obrador, avisa."
            : m.t6Started
              ? "La mitad de esas líneas rojas del visor es mi lector escupiendo ruido desde verano, o las copias de las tres y diez. Pregúntame antes de apagar la impresora."
              : m.t4Started
                ? "Desde que cambié la contraseña por una de verdad en lugar de repetir la de las cajas, al menos por mi cuenta ya no pasan."
                : m.t2Completed
                  ? "Ya cambié «la de siempre» por claves distintas con ayuda de Lara, y el repetidor de la radio volvió a casa. Toca seguir mirando qué pasa cuando abramos pedidos por web."
                  : m.t2Started && m.t2Progress >= 13
                    ? "Con el corte de luz la impresora desapareció del mapa y encima yo enchufé el repetidor de la radio detrás de las cajas. Revisa qué responde en la red de práctica."
                    : m.t2Started && m.t2Progress >= 8
                      ? "A primera hora el ordenador del almacén iba a pedales y tengo catorce cajas por etiquetar. Échale un ojo desde la terminal de T2 antes de que llegue Javi."
                      : "Aquí las etiquetas mandan. Mi hoja dice pera a 2,10 € y de aquí salen las quince cajas de Tere todos los jueves sin fallo.",
          action: {
            kind: "open-mission",
            label: m.t6Started ? "Abrir guardia (T6)" : "Abrir trastienda y terminal (T2)",
            view: m.t6Started ? "season6" : "season2",
          },
        },
      ],
      branchQuestion: {
        label: "¿Por qué tienes ese pósit amarillo en el enchufe?",
        reply: {
          speaker: "Sam",
          role: "Encargado de almacén",
          text: "Porque una madrugada desenchufé el disco de copias de las tres y diez para cargar el móvil. «NO TOCAR (va por ti, Sam)» escribió Mara.",
        },
      },
    };
  }

  if (id === "nico") {
    return {
      id,
      sceneBanner: !m.t2Completed ? "almacen-revision" : "obrador-equipo",
      title: "Con Nico · Infraestructura y portal",
      badge: m.t3Completed ? "Pruebas escritas" : "En faena",
      beats: [
        {
          speaker: "Nico",
          role: "Desarrollo y sistemas de la tienda",
          text: m.t6Completed
            ? "Ya no dejo nada «provisional» sin hoja de comprobación. Hasta la primera regla de aviso la escribí dos veces antes de darla por buena."
            : m.t5Started
              ? "He seguido el cable hasta la roseta «GEST.» y ya he pintado la segunda calle en la pared del obrador. Esta vez te toca revisar lo mío antes de abrir el lunes."
              : m.t3Started
                ? "Monté el portal de bares en once noches y sí, dejé atajos pensando en llegar al jueves. Prefiero que lo rompas ahora tú antes que Tere."
                : m.t2Completed
                  ? "Ya está pegado el mapa de la red en el obrador, el buzón anónimo cerrado y la clave de fábrica cambiada. Ahora Tere pregunta si puede pedir quince cajas por la web."
                  : m.t2Progress >= 12
                    ? "Ando peleándome con los servicios y direcciones que arrancaron tras el corte de luz en la trastienda. Tienes la terminal lista si quieres mirar qué puertos responden."
                    : "Te he abierto una cuenta en una copia de la trastienda para que mires archivos, permisos y procesos desde la terminal sin miedo a romper nada.",
          action: {
            kind: "open-mission",
            label: `Ir a T${recommended.number} · ${recommended.currentTitle ?? recommended.title}`,
            view: recommended.view,
          },
        },
      ],
    };
  }

  if (id === "irene") {
    return {
      id,
      sceneBanner: "obrador-equipo",
      title: "Con Irene · Turno de guardia",
      badge: `T6 · ${m.t6Progress}/22`,
      beats: [
        {
          speaker: "Irene",
          role: "Especialista en defensa",
          text: "Lara sabe muy bien por dónde se entra; yo solo he venido un par de mañanas para que aprendas cómo se nota cuando pasa algo. La mitad de los sustos son dos relojes con distinta hora.",
        },
        {
          speaker: "Irene",
          role: "Especialista en defensa",
          text: "Regla de la mesa de guardia: primero mira, luego mira otra vez y luego tocas. Y después de cada medida, prueba lo malo y prueba el pedido bueno.",
          action: { kind: "open-mission", label: "Abrir Visor y Medidas (T6)", view: "season6" },
        },
      ],
    };
  }

  if (id === "javi") {
    return {
      id,
      title: "Con Javi · Furgoneta y PDA",
      badge: "Reparto",
      beats: [
        {
          speaker: "Javi",
          role: "Repartidor",
          text: m.t6Completed
            ? "¡Adiós, Arturito! Menos mal que ya quedan atrás las prisas falsas. Mis hojas de ruta de papel y la PDA ya cuadran al minuto."
            : m.t6Started
              ? "Mira mi parte de reparto en papel: el lunes a las 09:02 estaba descargando en el bar de la plaza y con la pantalla mojada se me fue el dedo al botón de Tere. Un fallo humano mío, no un intruso."
              : "A mí me salta en la PDA el aviso de «pedido listo» en cuanto entra, aunque Sam no haya ni impreso la etiqueta. Así luego en doble fila vienen los líos.",
          action: {
            kind: "open-mission",
            label: m.t6Started ? "Revisar aviso en guardia (T6)" : "Abrir obrador y PDA (T4)",
            view: m.t6Started ? "season6" : "season4",
          },
        },
      ],
    };
  }

  if (id === "tere") {
    return {
      id,
      title: "Con Tere · Bar El Rincón",
      badge: "15 cajas los jueves",
      beats: [
        {
          speaker: "Tere",
          role: "Dueña del Bar El Rincón",
          text: m.t6Completed
            ? "Ahora sí: mis quince cajas de los jueves entran sin fallos y el zumo «d'estiu» aparece en el buscador a la primera. ¡Esta noche brindamos en el obrador!"
            : m.t6Started
              ? "¡Mira mi pantalla! Dice «entregado» y aquí no ha entrado ni una caja todavía. Aclarad si ha sido la furgoneta o alguien metiendo mano, y me traéis el zumo."
              : m.t3Started
                ? "Llevo veinte años contando una caja: no entiendo de bases de datos, pero si busco «d'estiu» y la web peta o si un número entra dos veces, eso se prueba antes de abrir."
                : "Yo con Última Gota encantada: quince cajas semanales fijas si consigo pedirlas por la web sin perder media mañana al teléfono.",
          action: {
            kind: "open-mission",
            label: m.t6Started ? "Investigar en el visor (T6)" : "Probar el portal de bares (T3)",
            view: m.t6Started ? "season6" : "season3",
          },
        },
      ],
    };
  }

  if (id === "dani") {
    if (m.t6Completed) {
      const choiceText =
        m.daniDecision === "mantener"
          ? "Has dejado mi acceso acotado solo al lector: los lunes paso, lo atiendo por contrato con Mara y sin tocar nada más."
          : m.daniDecision === "retirar"
            ? "Retiraste la excepción del lector y Sam lo lleva con el manual. Me parece justo: Mara me encargó otro trabajo limpio con factura y no debo favores a nadie."
            : "Mara adelantó lo atrasado con contrato por escrito y mis accesos quedaron acotados según lo que decidiste en la guardia.";
      return {
        id,
        title: "Con Dani · Cuentas claras",
        badge: "Ambigüedad resuelta sin etiqueta",
        beats: [
          {
            speaker: "Dani",
            role: "Antiguo instalador",
            text: "Le avisé a Arturo porque me debía tres meses y solo suelta dinero cuando le sirvo de algo. Y dos minutos después cerré yo la cuenta porque era lo que tocaba. Las dos cosas son verdad.",
          },
          {
            speaker: "Dani",
            role: "Antiguo instalador",
            text: choiceText,
          },
        ],
      };
    }

    if (m.t5Completed || m.t6Started) {
      return {
        id,
        title: "Con Dani · Junto a la roseta",
        badge: "Dos columnas abiertas",
        beats: [
          {
            speaker: "Dani",
            role: "Instalador independiente",
            text: "Cuando montaba equipos para ServiBarrio dejábamos una cuenta de mantenimiento repetida en casi todo. Aquí ya cerrasteis impresora y lector, pero revisad el disco de copias de la gestoría.",
          },
          {
            speaker: "Dani",
            role: "Instalador independiente",
            text: "Si ves recibos antiguos o avisos raros, compruébalo en el visor antes de fiarte ni de Arturo ni de mí.",
            action: { kind: "open-mission", label: "Comprobarlo en la guardia (T6)", view: "season6" },
          },
        ],
      };
    }

    return {
      id,
      title: "Con Dani · En la plaza",
      badge: "Ex compañero de Arturo",
      beats: [
        {
          speaker: "Dani",
          role: "Ex técnico de ServiBarrio",
          text: "Yo cableé parte de estos locales hace dos años. Si necesitáis cerrar lo que se dejó abierto en el obrador, tengo escrita la propuesta limpia, pero probadla antes de fiaros.",
          action: { kind: "open-mission", label: "Abrir el obrador (T4)", view: "season4" },
        },
      ],
      branchQuestion: {
        label: "¿Sigues trabajando con Arturo?",
        reply: {
          speaker: "Dani",
          role: "Ex técnico de ServiBarrio",
          text: "Voy por libre desde hace meses, aunque todavía me debe tres facturas. Cuando vayáis a ordenar lo de la red, avisadme con papel por delante.",
        },
      },
    };
  }

  if (id === "carmen") {
    return {
      id,
      sceneBanner: "gestoria-revision",
      title: "Con doña Carmen · Gestoría",
      badge: m.t6Completed ? "Cuentas al día" : "T5–T6",
      beats: [
        {
          speaker: "Doña Carmen",
          role: "Gestora del barrio",
          text: m.t6Completed
            ? "Pasen, pasen. La semana pasada llegó hasta un correo haciéndose pasar por la mercería, pero llevaba un IVA equivocado. Aquí primero cotejamos fechas y luego firmamos nada."
            : m.t5Started
              ? "Tome asiento. No entiendo de redes, pero sé perfectamente qué día emití cada factura y qué clave compartimos en los cuatro ordenadores. Todo está apuntado en mi libreta de espiral."
              : "Buenos días tenga usted. Ese cable de la roseta lo tendió aquel chico tan apañado hace dos años. Si van a revisar algo el fin de semana, háganlo con las fechas delante.",
          action: {
            kind: "open-mission",
            label: m.t6Started ? "Abrir guardia (T6)" : "Abrir Fin de semana de revisión (T5)",
            view: m.t6Started ? "season6" : "season5",
          },
        },
      ],
    };
  }

  if (id === "pared-obrador") {
    if (m.wallItems.length === 0) {
      return {
        id,
        title: "La pared del obrador",
        badge: "0 elementos pegados",
        beats: [
          {
            speaker: "Pared del obrador",
            role: "Tablero del equipo",
            text: "Todavía está libre de papeles. Aquí solo se cuelgan el mapa a boli, la norma de Mara, la segunda calle, la frase de Irene o el parte plastificado cuando los hayas demostrado de verdad entre las temporadas T2 y T6.",
            action: { kind: "open-seasons", label: "Ver progreso por temporadas" },
          },
        ],
      };
    }

    return {
      id,
      title: "La pared del obrador",
      badge: `${m.wallItems.length} hitos reales pegados`,
      wallMemories: m.wallItems,
      beats: m.wallItems.map((item, index) => ({
        speaker: `${item.title} (T${item.season})`,
        role: `Aportado por ${item.author}`,
        text: `${item.caption} ${item.detail}`,
        ...(index === m.wallItems.length - 1
          ? { action: { kind: "open-seasons", label: "Ver tablero de temporadas" } as const }
          : {}),
      })),
    };
  }

  if (id === "ordenador") {
    return {
      id,
      seenKey: t1.completed === 0 ? "met-ordenador" : undefined,
      title: "Ordenador del mostrador",
      badge: `${summary.totalCompleted}/${summary.totalMissions}`,
      beats: [
        ...(t1.completed === 0
          ? [
              {
                speaker: "Equipo del mostrador",
                role: "Copia local de práctica",
                text: "Este portátil abre una copia idéntica y aislada de la tienda de Última Gota. Dentro verás una barra arriba para cambiar la dirección y el botón «Mirar por dentro» para ver peticiones, archivos y cookies sin usar menús raros.",
              },
            ]
          : []),
        {
          speaker: "Equipo del mostrador",
          role: "Puesto de trabajo local",
          text:
            recommended.number === 1 && t1.current
              ? `Tienes listo el expediente ${String(t1.current.number).padStart(2, "0")}: ${t1.current.title}. Se abre con la tienda de prácticas aislada.`
              : `Tu siguiente frente recomendado es T${recommended.number} · ${recommended.title} (${recommended.completed}/${recommended.total}).`,
          action: {
            kind: "open-mission",
            label: `Entrar en T${recommended.number}`,
            view: recommended.view,
            chapter: recommended.number === 1 ? Math.min(t1.total, t1.active) : undefined,
          },
        },
      ],
    };
  }

  if (id === "pizarra") {
    return {
      id,
      title: "Pizarra de avisos",
      badge: `T${summary.recommendedSeason} recomendada`,
      inspection: {
        title: "Tablón del mostrador",
        rows: [
          { label: "T1 · La primera revisión", value: `${summary.seasons[0].completed}/20 expedientes`, tone: summary.seasons[0].finished ? "ok" : "note" },
          { label: "T2 · Fuera del navegador", value: `${summary.seasons[1].completed}/22 niveles`, tone: summary.seasons[1].finished ? "ok" : "note" },
          { label: "T3–T5 · Portal, obrador y revisión", value: `${summary.seasons[2].completed + summary.seasons[3].completed + summary.seasons[4].completed}/53 niveles`, tone: "note" },
          { label: "T6 · Lunes de guardia", value: `${summary.seasons[5].completed}/22 niveles`, tone: summary.seasons[5].finished ? "ok" : "note" },
        ],
        note: !m.t1Completed ? "Esquina inferior: folleto de ServiBarrio con «Arturo» tachado encima." : undefined,
      },
      beats: [
        {
          speaker: "Pizarra de la tienda",
          role: "Resumen de trabajo",
          text: `Progreso real guardado: T1 ${summary.seasons[0].completed}/20 · T2 ${summary.seasons[1].completed}/22 · T3 ${summary.seasons[2].completed}/17 · T4 ${summary.seasons[3].completed}/20 · T5 ${summary.seasons[4].completed}/16 · T6 ${summary.seasons[5].completed}/22.`,
          action: { kind: "open-seasons", label: "Abrir mapa de las 6 temporadas" },
        },
        ...(!m.t1Completed
          ? [
              {
                speaker: "Sam",
                role: "Pósit pegado en una esquina",
                text: "«Si cae la web, os mando presupuesto hoy — Arturo, ServiBarrio». Sam ha tachado «Arturo» con rotulador y ha escrito «Arturito» al lado.",
              },
            ]
          : []),
      ],
    };
  }

  if (id === "libreta") {
    return {
      id,
      title: "Libreta de campo",
      badge: `${m.totalNotes} notas`,
      inspection: {
        title: "Resumen de tu mochila",
        rows: [
          { label: "Objetos de T1", value: `${m.earnedArtifacts?.length ?? 0} recogidos`, tone: (m.earnedArtifacts?.length ?? 0) > 0 ? "ok" : "note" },
          { label: "Hitos de pared", value: `${m.wallItems.length}/7 colgados`, tone: m.wallItems.length > 0 ? "ok" : "note" },
          { label: "Notas escritas", value: `${m.totalNotes}`, tone: "note" },
        ],
      },
      beats: [
        {
          speaker: "Cuaderno de trabajo",
          role: "Archivo personal de partida",
          text:
            m.totalNotes > 0
              ? `Has guardado ${m.totalNotes} apuntes propios entre evidencias y conclusiones.`
              : "Está esperando tus primeras notas. Puedes consultarlo o exportar tu partida en cualquier momento.",
          action: { kind: "open-view", label: "Abrir cuaderno", view: "notebook" },
        },
      ],
    };
  }

  if (id === "caja-notas") {
    return {
      id,
      title: "Bandeja de recados",
      badge: `${m.patchesApplied.length} parches T1`,
      inspection: {
        title: "Papeles encima del mostrador",
        rows: [
          { label: "Aviso de Alba", value: "Vio el pedido 204 al consultar el 203", tone: m.act2Done ? "ok" : "warn" },
          { label: "Ticket de la pera", value: m.pricePatched ? "2,10 € cuadrado en web y estante" : "2,10 € almacén vs 2,40 € ficha", tone: m.pricePatched ? "ok" : "warn" },
          { label: "Arreglos verificados", value: m.patchesApplied.length ? m.patchesApplied.join(", ") : "Ninguno todavía", tone: m.patchesApplied.length ? "ok" : "note" },
        ],
      },
      beats: [
        {
          speaker: "Bandeja del mostrador",
          role: "Papeles del día",
          text:
            m.patchesApplied.length > 0
              ? `Constan ${m.patchesApplied.length} arreglos comprobados en el navegador de pruebas (${m.patchesApplied.join(", ")}), conservando el funcionamiento legítimo.`
              : "Notas sueltas del mostrador: la queja de Alba, la duda con el precio de la pera y una tarjeta de ServiBarrio Digital.",
          action: { kind: "open-view", label: "Consultar glosario", view: "glossary" },
        },
      ],
    };
  }

  if (id === "estanteria-precios") {
    return {
      id,
      seenKey: t1.completed === 0 ? "met-estante" : undefined,
      title: "Estantería de zumos y precios físicos",
      badge: m.pricePatched ? "2,10 € verificado" : "Naranja 1,80 € · Pera 2,10 €",
      inspection: {
        title: "Comparativa en la tienda",
        rows: [
          { label: "Zumo 01 · Naranja de barrio", value: "1,80 € (250 ml)", tone: "ok" },
          { label: "Zumo 02 · Pera (etiqueta física)", value: "2,10 € (250 ml)", tone: "ok" },
          { label: "Pera en la ficha pública web", value: m.pricePatched ? "2,10 € · corregida" : "2,40 € · no cuadra", tone: m.pricePatched ? "ok" : "warn" },
        ],
      },
      beats: [
        {
          speaker: "Cartel del estante",
          role: "Control de tienda",
          text: m.pricePatched
            ? "La etiqueta física (2,10 €) y la respuesta verificada de la web ya coinciden tras comprobar el parche de precio en el navegador aislado."
            : "En las botellas del estante la naranja cuesta 1,80 € y la pera 2,10 € (lo mismo que marca la hoja de Sam). Pero en la pantalla web la pera aparece a 2,40 €. Cuando acabes el primer enlace de Sam investigaremos por qué.",
          action: !m.pricePatched
            ? {
                kind: "open-mission",
                label: "Abrir expediente de precios (T1)",
                view: "case",
                chapter: Math.min(5, Math.max(1, t1.active)),
              }
            : undefined,
        },
      ],
    };
  }

  if (id === "perchero") {
    const next = nextVariantOf(prefs.styleVariant);
    return {
      id,
      title: "Perchero del equipo",
      badge: variantLabel(prefs.styleVariant),
      beats: [
        {
          speaker: summary.alias,
          role: "Tu uniforme en tienda",
          text: `Llevas el estilo «${variantLabel(prefs.styleVariant)}». Si te apetece cambiar el color del delantal, el cambio se guarda con tu partida y se refleja en tu retrato y en tienda.`,
          action: {
            kind: "cycle-variant",
            label: `Cambiar a ${variantLabel(next)}`,
            nextVariant: next,
          },
        },
      ],
    };
  }

  if (id === "estante-cajas" || id === "impresora-etiquetas") {
    const printerChecked = m.t2Progress >= 20 || m.t2Completed;
    const serialFound = m.t2Progress >= 17 || m.t2Completed;
    return {
      id,
      sceneBanner: id === "impresora-etiquetas" ? "almacen-revision" : undefined,
      title: id === "estante-cajas" ? "Cajas de fruta de Sam" : "Impresora de etiquetas térmicas",
      badge: `T2 · ${m.t2Progress}/22`,
      inspection:
        id === "impresora-etiquetas"
          ? {
              title: "Ficha del equipo de etiquetas",
              rows: [
                {
                  label: "Número de serie y versión",
                  value: serialFound ? "Consultado en cabeceras (actualización pendiente)" : "Por comprobar en red (T2)",
                  tone: serialFound ? "ok" : "note",
                },
                {
                  label: "Acceso de administración",
                  value: printerChecked ? "Clave de fábrica cambiada por Nico" : "Sin revisar tras instalarla ServiBarrio",
                  tone: printerChecked ? "ok" : "warn",
                },
              ],
            }
          : undefined,
      beats: [
        {
          speaker: id === "estante-cajas" ? "Inventario de cajas" : "Impresora de etiquetas",
          role: "Trastienda (T2)",
          text:
            id === "estante-cajas"
              ? "Naranja, pera y entregas de Mercurio preparadas para los jueves de El Rincón. Para investigar archivos, registros y servicios en la copia de la trastienda, entra en la terminal de T2."
              : printerChecked
                ? "Se comprobó que la garantía pedía solo actualizar el programa (no comprar equipo nuevo) y se cambió la contraseña que venía en la caja."
                : "La impresora la instaló ServiBarrio Digital diciendo que venía «lista de fábrica». Revisa su puerto, sus cabeceras y su acceso desde la terminal local.",
          action: { kind: "open-mission", label: "Abrir terminal (T2)", view: "season2" },
        },
      ],
    };
  }

  if (id === "lector-codigos") {
    return {
      id,
      title: "Lector de códigos del almacén",
      badge: m.t6ScannerFixed ? "Cable saneado" : "Ruido de cable",
      inspection: {
        title: "Estado físico del escáner",
        rows: [
          { label: "Cable USB / puerto", value: m.t6ScannerFixed ? "Sustituido · estable" : "Codo con cinta aislante", tone: m.t6ScannerFixed ? "ok" : "warn" },
          { label: "Señal en visor", value: m.t6ScannerFixed ? "Sin falsas ráfagas" : "Emite ráfagas de error", tone: m.t6ScannerFixed ? "ok" : "warn" },
        ],
      },
      beats: [
        {
          speaker: "Lector de códigos",
          role: "Escáner de mesa",
          text: m.t6ScannerFixed
            ? "El cable doblado ya está sustituido y el visor de turno dejó de escupir cuatrocientos errores por minuto."
            : "Tiene cinta aislante en el codo del cable. En T6 aprenderás a reconocer sus errores de hardware para no confundir ruido con un intruso.",
          action: {
            kind: "open-mission",
            label: m.t6Started ? "Ver ruido en la guardia (T6)" : "Revisar equipo en T2",
            view: m.t6Started ? "season6" : "season2",
          },
        },
      ],
    };
  }

  if (id === "radio") {
    return {
      id,
      title: "La radio del almacén",
      badge: prefs.muted ? "Silenciada" : "Sonido activo",
      beats: [
        {
          speaker: "Radio de madera",
          role: "Hilo tranquilo local",
          text: "Suena bajita entre cajas mientras Sam repasa el pedido de los jueves. Todo el audio se genera en local, sin descargas ni radios de Internet.",
          action: {
            kind: "toggle-radio",
            label: "Poner o quitar música de fondo de radio",
          },
        },
      ],
      branchQuestion: {
        label: "¿Cómo silencio todo el audio del juego?",
        reply: {
          speaker: "Control de sonido",
          role: "Preferencia guardada",
          text: "Puedes silenciar todos los avisos y la radio con el botón inferior o con el enlace de abajo.",
          action: {
            kind: "toggle-sound",
            label: prefs.muted ? "Activar sonido local" : "Silenciar todo el audio",
          },
        },
      },
    };
  }

  if (id === "banco-obrador" || id === "servidor-obrador" || id === "mesa-guardia") {
    return {
      id,
      sceneBanner: id !== "banco-obrador" ? "obrador-equipo" : undefined,
      title:
        id === "servidor-obrador"
          ? "Ordenador pequeño del obrador"
          : id === "mesa-guardia"
            ? "Mesa de guardia (T6)"
            : "Banco de acero y envasado",
      badge: id === "mesa-guardia" ? `T6 · ${m.t6Progress}/22` : `T4 · ${m.t4Progress}/20`,
      inspection:
        id === "mesa-guardia"
          ? {
              title: "Cuatro luces del negocio",
              rows: [
                { label: "Tienda web", value: m.t1Completed ? "En verde" : "En revisión (T1)", tone: m.t1Completed ? "ok" : "note" },
                { label: "Portal de bares", value: m.t3Completed ? "En verde" : "Pendiente (T3–T4)", tone: m.t3Completed ? "ok" : "note" },
                { label: "Almacén y copias", value: m.t6ScannerFixed ? "En verde" : "Con ruido / revisión", tone: m.t6ScannerFixed ? "ok" : "warn" },
                { label: "Guardia y reparto", value: m.t6Completed ? "4/4 en verde" : `Turno ${m.t6Progress}/22`, tone: m.t6Completed ? "ok" : "note" },
              ],
            }
          : undefined,
      beats: [
        {
          speaker: id === "mesa-guardia" ? "Mesa de guardia" : "Obrador",
          role: "Zona técnica local",
          text:
            id === "mesa-guardia"
              ? "Las cuatro luces de la tienda: se puede pedir, se puede pagar, se prepara, se reparte. Desde aquí se prueban medidas dobles."
              : id === "servidor-obrador"
                ? "Aquí convive el portal con el servicio de etiquetas, las copias y los avisos a la PDA de Javi."
                : "Aquí se prensa el zumo de pera y naranja de primera hora. También puedes inspeccionar la pared de atrás para repasar todo lo probado.",
          action:
            id === "mesa-guardia"
              ? { kind: "open-mission", label: "Abrir El lunes de guardia (T6)", view: "season6" }
              : id === "servidor-obrador"
                ? { kind: "open-mission", label: "Abrir La puerta del obrador (T4)", view: "season4" }
                : undefined,
        },
      ],
    };
  }

  if (id === "furgoneta-javi" || id === "banco-plaza") {
    return {
      id,
      title: id === "furgoneta-javi" ? "Furgoneta de reparto" : "Banco de la plaza",
      badge: "Barrio",
      beats: [
        {
          speaker: id === "furgoneta-javi" ? "Furgoneta de Javi" : "Plaza del barrio",
          role: "Entorno exterior",
          text:
            id === "furgoneta-javi"
              ? "Cajas de repuesto, albaranes en papel y soporte para la PDA de reparto. A un paso de la puerta de Última Gota y del bar El Rincón."
              : "Desde aquí se ven las tres puertas del barrio: la tienda de Mara, El Rincón de Tere y el portal de la gestoría de doña Carmen.",
        },
      ],
    };
  }

  if (id === "barra-tere" || id === "tpv-bar" || id === "mesa-bar") {
    return {
      id,
      title:
        id === "tpv-bar"
          ? "Portal de pedidos desde el bar"
          : id === "mesa-bar"
            ? "Mesa de El Rincón"
            : "Barra de Tere",
      badge: `T3 · ${m.t3Progress}/17`,
      beats: [
        {
          speaker: "Bar El Rincón",
          role: "Pedidos de hostelería",
          text:
            id === "tpv-bar"
              ? "Aquí prueba Tere el portal que montó Nico: buscador, cupones de campaña, enlaces de confirmación y albaranes."
              : "Café recién hecho y cajas de quince en quince. En cuanto termina una temporada del portal, aquí se nota en la barra.",
          action: { kind: "open-mission", label: "Abrir La campaña de cajas (T3)", view: "season3" },
        },
      ],
    };
  }

  if (id === "mesa-carmen" || id === "equipos-gestoria" || id === "archivador-carmen") {
    return {
      id,
      sceneBanner: id === "equipos-gestoria" ? "gestoria-revision" : undefined,
      title:
        id === "equipos-gestoria"
          ? "Equipos de la gestoría y roseta «GEST.»"
          : id === "archivador-carmen"
            ? "Archivador de ServiBarrio Digital"
            : "Libreta de espiral de doña Carmen",
      badge: `T5 · ${m.t5Progress}/16`,
      beats: [
        {
          speaker: "Despacho de doña Carmen",
          role: "Contabilidad y segunda red",
          text:
            id === "archivador-carmen"
              ? "Contratos firmados, extractos de fechas y facturas cotejadas. Todo lo que figura como probado requiere documento delante."
              : id === "equipos-gestoria"
                ? "Cuatro equipos conectados al disco de copias de cuarenta comercios del barrio, enlazados por aquel cable desde el obrador."
                : "Fechas, tipos de IVA y horarios reales apuntados a mano: la pista que permitió demostrar dónde encajaban las horas del Día 0.",
          action: { kind: "open-mission", label: "Abrir Fin de semana de revisión (T5)", view: "season5" },
        },
      ],
    };
  }

  // Fallback seguro para puertas o entradas
  return {
    id,
    title: "Paso entre estancias",
    badge: "Acceso rápido",
    beats: [
      {
        speaker: "Puerta del local",
        role: "Conexión directa",
        text: "Puedes cruzar por la puerta o usar el selector superior de estancias sin repetir paseos.",
      },
    ],
  };
}

const SLICE_OF_LIFE_MOMENTS: {
  title: string;
  badge: string;
  beats: DialogueBeat[];
}[] = [
  {
    title: "Descanso en el mostrador · La radio",
    badge: "Momento cotidiano",
    beats: [
      {
        speaker: "Sam",
        role: "Encargado de almacén",
        text: "Espera que muevo la rueda de la radio... La dos pone boleros a las nueve de la mañana y la tres parece freidora. Dejemos la de música tranquila.",
      },
      {
        speaker: "Mara",
        role: "Dueña de Última Gota",
        text: "Mientras no suene más alto que la campanilla de la puerta cuando entra alguien, por mí como si pones guitarras.",
      },
    ],
  },
  {
    title: "Cuentas en una servilleta",
    badge: "Momento cotidiano",
    beats: [
      {
        speaker: "Mara",
        role: "Dueña de Última Gota",
        text: "Dieciséis botellas de naranja, doce de pera, dos botes de mermelada que se llevó Tere y tres euros sueltos de cambio... Por mucho ordenador que haya, la servilleta debajo del lápiz no falla.",
      },
      {
        speaker: "Lara",
        role: "Encargada de revisión",
        text: "Y si algo no cuadra en la pantalla, al menos tu servilleta sirve de contraste.",
      },
    ],
  },
  {
    title: "Comentarios del barrio",
    badge: "Momento cotidiano",
    beats: [
      {
        speaker: "Vera",
        role: "Atención al cliente",
        text: "Acaba de pasar doña Eulalia a preguntar si tenemos zumo de mandarina sin hueso... le he dicho que exprimimos la fruta entera pero sin pepitas en la botella.",
      },
      {
        speaker: "Sam",
        role: "Encargado de almacén",
        text: "Y ayer me preguntó si las botellas se devolvían con tapón verde o marrón. ¡Aquí nunca hay dos horas iguales!",
      },
    ],
  },
  {
    title: "Café antes del reparto",
    badge: "Momento cotidiano",
    beats: [
      {
        speaker: "Javi",
        role: "Repartidor",
        text: "Tere me dio un café corto en El Rincón al dejar las cajas y todavía llegué dos minutos antes de que cortaran la plaza por carga y descarga.",
      },
      {
        speaker: "Sam",
        role: "Encargado de almacén",
        text: "Si vuelves antes de las once te guardo una botella fría de pera detrás de las cajas grandes.",
      },
    ],
  },
];

export function buildSliceOfLifeDialogue(index: number): DialogueSession {
  const pick =
    SLICE_OF_LIFE_MOMENTS[((index % SLICE_OF_LIFE_MOMENTS.length) + SLICE_OF_LIFE_MOMENTS.length) % SLICE_OF_LIFE_MOMENTS.length];
  return {
    id: "lara",
    title: pick.title,
    badge: pick.badge,
    beats: pick.beats,
  };
}
