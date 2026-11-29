import type { Express, Request, RequestHandler } from "express";
import { IMPLEMENTED_CHAPTERS, SEASON } from "../../shared/campaign.ts";
import { contentFile } from "../../shared/content-cache.ts";
import { requireValue } from "../../shared/http.ts";
import type {
  ApprenticeVariant,
  Campaign,
  WallItemSummary,
  WorldFacing,
  WorldPrefs,
  WorldRoomId,
  WorldSeasonSummary,
  WorldStateResponse,
  WorldSummary,
} from "../../shared/types.ts";
import { authorChapter } from "./content.ts";
import * as repo from "./repository.ts";
import { seasonRows } from "./season-progress.ts";

/**
 * Estado persistente del barrio ilustrado por campaña y generación.
 * Nunca guarda secretos, pistas ni soluciones: solo estancia, preferencias
 * y eventos vistos, y resume el progreso real existente en SQLite.
 */
repo.db.exec(`CREATE TABLE IF NOT EXISTS world_state(
  campaign TEXT NOT NULL,
  generation INTEGER NOT NULL,
  data TEXT NOT NULL,
  PRIMARY KEY(campaign, generation)
)`);

const VALID_ROOMS: readonly WorldRoomId[] = [
  "tienda",
  "almacen",
  "obrador",
  "plaza",
  "bar",
  "despacho",
];
const VALID_FACING: readonly WorldFacing[] = ["left", "right", "up", "down"];
const VALID_VARIANTS: readonly ApprenticeVariant[] = ["verde", "naranja", "ciruela"];

const ROOM_BOUNDS: Record<WorldRoomId, { minX: number; maxX: number; minY: number; maxY: number }> = {
  tienda: { minX: 64, maxX: 936, minY: 256, maxY: 522 },
  almacen: { minX: 64, maxX: 936, minY: 256, maxY: 522 },
  obrador: { minX: 64, maxX: 936, minY: 256, maxY: 522 },
  plaza: { minX: 64, maxX: 936, minY: 248, maxY: 524 },
  bar: { minX: 64, maxX: 936, minY: 256, maxY: 522 },
  despacho: { minX: 64, maxX: 936, minY: 256, maxY: 522 },
};

const ROOM_SPAWN: Record<WorldRoomId, { x: number; y: number; facing: WorldFacing }> = {
  tienda: { x: 310, y: 416, facing: "right" },
  almacen: { x: 150, y: 424, facing: "right" },
  obrador: { x: 164, y: 428, facing: "right" },
  plaza: { x: 260, y: 416, facing: "down" },
  bar: { x: 170, y: 424, facing: "right" },
  despacho: { x: 170, y: 424, facing: "right" },
};

const SEASON_META = [
  { number: 2, actFiles: 4, view: "season2", route: "/terminal", key: "two" },
  { number: 3, actFiles: 4, view: "season3", route: "/portal", key: "three" },
  { number: 4, actFiles: 5, view: "season4", route: "/obrador", key: "four" },
  { number: 5, actFiles: 4, view: "season5", route: "/revision", key: "five" },
  { number: 6, actFiles: 5, view: "season6", route: "/guardia", key: "six" },
] as const;

export function defaultWorldPrefs(): WorldPrefs {
  return {
    room: "tienda",
    x: ROOM_SPAWN.tienda.x,
    y: ROOM_SPAWN.tienda.y,
    facing: ROOM_SPAWN.tienda.facing,
    seenEvents: [],
    muted: false,
    reduceMotion: false,
    styleVariant: "verde",
  };
}

function clampCoord(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return fallback;
  return Math.round(Math.max(min, Math.min(max, value)));
}

export function sanitizeWorldPrefs(raw: unknown, fallback = defaultWorldPrefs()): WorldPrefs {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return fallback;
  const input = raw as Record<string, unknown>;
  const room = VALID_ROOMS.includes(input.room as WorldRoomId) ? (input.room as WorldRoomId) : fallback.room;
  const bounds = ROOM_BOUNDS[room];
  const spawn = ROOM_SPAWN[room];
  const roomChanged = room !== fallback.room;
  const fallbackX = roomChanged ? spawn.x : fallback.x;
  const fallbackY = roomChanged ? spawn.y : fallback.y;
  const fallbackFacing = roomChanged ? spawn.facing : fallback.facing;
  const facing = VALID_FACING.includes(input.facing as WorldFacing) ? (input.facing as WorldFacing) : fallbackFacing;
  const styleVariant = VALID_VARIANTS.includes(input.styleVariant as ApprenticeVariant)
    ? (input.styleVariant as ApprenticeVariant)
    : fallback.styleVariant;
  const seenEvents = Array.isArray(input.seenEvents)
    ? [...new Set(input.seenEvents.filter((v): v is string => typeof v === "string" && /^[a-z0-9-]{2,48}$/.test(v)))].slice(0, 128)
    : fallback.seenEvents;
  return {
    room,
    x: clampCoord(input.x, bounds.minX, bounds.maxX, fallbackX),
    y: clampCoord(input.y, bounds.minY, bounds.maxY, fallbackY),
    facing,
    seenEvents,
    muted: typeof input.muted === "boolean" ? input.muted : fallback.muted,
    reduceMotion: typeof input.reduceMotion === "boolean" ? input.reduceMotion : fallback.reduceMotion,
    styleVariant,
  };
}

export function readWorld(c: Pick<Campaign, "id" | "generation">): WorldPrefs {
  const row = repo.db
    .prepare("SELECT data FROM world_state WHERE campaign=? AND generation=?")
    .get(c.id, c.generation) as { data: string } | undefined;
  if (!row) return defaultWorldPrefs();
  try {
    return sanitizeWorldPrefs(JSON.parse(row.data));
  } catch {
    return defaultWorldPrefs();
  }
}

export function writeWorld(c: Pick<Campaign, "id" | "generation">, prefs: WorldPrefs) {
  repo.db
    .prepare(
      "INSERT INTO world_state(campaign, generation, data) VALUES(?,?,?) ON CONFLICT(campaign, generation) DO UPDATE SET data=excluded.data",
    )
    .run(c.id, c.generation, JSON.stringify(prefs));
}

export function restoreWorld(target: Pick<Campaign, "id" | "generation">, raw: unknown) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return;
  writeWorld(target, sanitizeWorldPrefs(raw));
}

function buildWallItems(doneBySeason: Record<string, Set<number>>): WallItemSummary[] {
  const items: WallItemSummary[] = [];
  const t2 = doneBySeason.two ?? new Set<number>();
  const t3 = doneBySeason.three ?? new Set<number>();
  const t4 = doneBySeason.four ?? new Set<number>();
  const t5 = doneBySeason.five ?? new Set<number>();
  const t6 = doneBySeason.six ?? new Set<number>();

  if (t2.has(17) || t2.has(22)) {
    items.push({
      id: "mapa-red-t2",
      season: 2,
      title: "Mapa de la red a boli",
      author: "Lara",
      caption: "Cinco cajas: router, web, almacén, etiquetas y fotos, con sus puertos al lado.",
      detail:
        t5.has(1)
          ? "Dibujo original de la Temporada 2, ampliado después cuando apareció el cable hacia la gestoría."
          : "Pegado al terminar el Acto III de la Temporada 2 para no volver a adivinar qué máquina atiende qué puerto.",
      memoryScene: [
        { speaker: "Lara", text: "¿Te acuerdas de aquella noche sin mapa cuando adivinábamos en qué puerto escuchaba cada máquina?" },
        { speaker: "Nico", text: "Ahora miras el plano a boli y sabes al instante dónde vive cada servicio." },
      ],
    });
  }
  if (t3.has(17)) {
    items.push({
      id: "norma-mara-t3",
      season: 3,
      title: "Regla de apertura de Mara",
      author: "Mara",
      caption: "«Antes de abrir: atacarlo, usarlo y que lo mire otro.»",
      detail:
        "Colgada la noche en que Mara decidió retrasar un día el estreno del portal de bares hasta repetir todas las pruebas.",
      memoryScene: [
        { speaker: "Mara", text: "Aquel jueves casi abrimos sin comprobar si Tere podía seguir pidiendo sus quince cajas." },
        { speaker: "Vera", text: "Desde esa hoja tuya en la pared, nadie dice «ya va» sin probar también el uso normal." },
      ],
    });
  }
  if (t4.has(17) || t4.has(18) || t4.has(20)) {
    items.push({
      id: "hoja-cuatro-lineas-t4",
      season: 4,
      title: "Hoja de cuatro líneas y pósit amarillo",
      author: "Lara y Nico",
      caption: "Qué puedo lanzar, qué corre solo, qué corre como otro, dónde busca. Debajo: «NO TOCAR (va por ti, Sam)».",
      detail:
        "Escrita en el Acto IV de la Temporada 4 para revisar tareas programadas y permisos del obrador antes de dar nada por cerrado.",
      memoryScene: [
        { speaker: "Nico", text: "Cuatro líneas en un folio valieron más que mil advertencias sueltas." },
        { speaker: "Sam", text: "Y prometo no desenchufar nada de madrugada para cargar el móvil... aunque el pósit amarillo siga allí." },
      ],
    });
  }
  if (t5.has(1)) {
    items.push({
      id: "segunda-calle-t5",
      season: 5,
      title: "Segunda calle en rotulador rojo",
      author: "Nico",
      caption:
        t5.has(11) || t5.has(16)
          ? "Subred de la gestoría (10.10.2.0/24) con seis chinchetas rojas marcando el salto de aquel sábado."
          : "Segunda calle pintada al descubrir la roseta «GEST.» y el enlace desde el obrador hasta doña Carmen.",
      detail:
        "Nico añadió este tramo cuando siguió el cable del obrador durante el fin de semana de revisión.",
      memoryScene: [
        { speaker: "Nico", text: "Cuando vi esa roseta marcada «GEST.» comprendí que los fallos nunca se quedan en un solo cuarto." },
        { speaker: "Carmen", text: "Menos mal que bajasteis a comprobar las facturas con fechas delante antes del lunes." },
      ],
    });
  }
  if (t6.has(5) || t6.size >= 5) {
    items.push({
      id: "frase-irene-t6",
      season: 6,
      title: "Nota de turno de Irene",
      author: "Irene",
      caption: "«Primero mira. Luego mira otra vez. Luego tocas.»",
      detail:
        "Recuerda la regla del equipo azul tras comprobar relojes, pedidos en cinco registros y la pantalla mojada de Javi.",
      memoryScene: [
        { speaker: "Irene", text: "La prisa del lunes te hace pulsar un bloqueo antes de leer el reloj." },
        { speaker: "Vera", text: "Desde aquella mañana apunto primero el minuto de cada WhatsApp." },
      ],
    });
  }
  if (t6.has(14)) {
    items.push({
      id: "parte-copias-sam-t6",
      season: 6,
      title: "Parte de copias plastificado",
      author: "Sam",
      caption: "Referencia independiente para contrastar qué copia nocturna coincide de verdad.",
      detail:
        "Sam la metió en funda de plástico después de demostrar que la fecha de archivo no garantiza integridad sin comparar el resumen.",
      memoryScene: [
        { speaker: "Sam", text: "La funda de plástico costó diez céntimos y nos salvó de fiarnos solo de la fecha del archivo." },
        { speaker: "Mara", text: "Comparar la suma de comprobación vale más que dar nada por hecho." },
      ],
    });
  }
  if (t6.has(22)) {
    items.push({
      id: "ultima-hoja-lara-t6",
      season: 6,
      title: "Última hoja de la pared",
      author: "Lara",
      caption: "«Lo que has probado, probado está. Lo que no has mirado, sigue sin saberse. Y la gente es lo que hace.»",
      detail:
        "Escrita el viernes por la tarde, tras cerrar la semana de guardia con las cuatro luces en verde.",
      memoryScene: [
        { speaker: "Lara", text: "Empezaste buscando una ficha de pera equivocada para Sam. Hoy mantienes la tienda abierta." },
        { speaker: "Mara", text: "Cuatro luces en verde, y todo demostrado con hechos." },
      ],
    });
  }
  return items;
}

function readDaniDecision(c: Pick<Campaign, "id" | "generation">): "mantener" | "retirar" | "pending" {
  try {
    const row = repo.db
      .prepare("SELECT data FROM season_six_runtime WHERE campaign=? AND generation=? AND level=22")
      .get(c.id, c.generation) as { data: string } | undefined;
    if (!row) return "pending";
    const parsed = JSON.parse(row.data) as {
      measures?: { "lector-dani"?: { on?: boolean; values?: { decision?: string } } };
    };
    const lector = parsed?.measures?.["lector-dani"];
    if (!lector?.on) return "pending";
    const choice = lector.values?.decision;
    return choice === "mantener" || choice === "retirar" ? choice : "pending";
  } catch {
    return "pending";
  }
}

export function buildWorldSummary(c: Campaign): WorldSummary {
  const t1Active = repo.activeChapter(c);
  const t1Completed = Array.from({ length: IMPLEMENTED_CHAPTERS }, (_, i) => i + 1).filter(
    (n) => !!c.entries[n]?.completed,
  );
  const t1CompletedCount = t1Completed.length;
  const t1Finished = t1Active > IMPLEMENTED_CHAPTERS;
  const clampedActive = Math.min(t1Active, IMPLEMENTED_CHAPTERS);
  const currentAuthor = !t1Finished ? authorChapter(clampedActive) : undefined;
  const lastDoneNum = t1Completed.length > 0 ? t1Completed[t1Completed.length - 1] : undefined;
  const lastAuthor = lastDoneNum ? authorChapter(lastDoneNum) : undefined;

  const rows = seasonRows(c);
  const doneBySeason: Record<string, Set<number>> = {};
  const startedBySeason: Record<string, boolean> = {};
  const laterSeasons = SEASON_META.map((meta) => {
    const firstFile = contentFile<any>(`content/es/season-${meta.number}/act-1.json`);
    const levels = Array.from({ length: meta.actFiles }, (_, i) =>
      contentFile<any>(`content/es/season-${meta.number}/act-${i + 1}.json`).levels,
    ).flat() as { id: number; title: string }[];
    const saved = rows[meta.key] ?? [];
    startedBySeason[meta.key] = saved.length > 0;
    const doneSet = new Set(
      saved.filter((r) => r.level > 0 && !!(r.data as { completedAt?: string }).completedAt).map((r) => r.level),
    );
    doneBySeason[meta.key] = doneSet;
    let active = levels.length + 1;
    for (let n = 1; n <= levels.length; n++) {
      if (!doneSet.has(n)) {
        active = n;
        break;
      }
    }
    const currentLevel = active <= levels.length ? levels[active - 1] : undefined;
    return {
      number: meta.number,
      title: String(firstFile.season?.title ?? `Temporada ${meta.number}`),
      view: meta.view,
      route: meta.route,
      completed: doneSet.size,
      total: levels.length,
      active,
      finished: active > levels.length,
      recommended: false,
      currentTitle: currentLevel?.title,
    } satisfies WorldSeasonSummary;
  });

  const t1Season: WorldSeasonSummary = {
    number: 1,
    title: SEASON.title,
    view: "case",
    route: `/expediente/${clampedActive}`,
    completed: t1CompletedCount,
    total: IMPLEMENTED_CHAPTERS,
    active: t1Active,
    finished: t1Finished,
    recommended: false,
    currentTitle: currentAuthor?.title,
  };

  const allSeasons = [t1Season, ...laterSeasons];
  const recommended = allSeasons.find((s) => !s.finished)?.number ?? 6;
  for (const s of allSeasons) s.recommended = s.number === recommended;

  const totalCompleted = allSeasons.reduce((acc, s) => acc + s.completed, 0);
  const totalMissions = allSeasons.reduce((acc, s) => acc + s.total, 0);
  const t6Done = doneBySeason.six ?? new Set<number>();
  const t6Finished = laterSeasons[4].finished;

  return {
    alias: c.alias,
    recommendedSeason: recommended,
    totalCompleted,
    totalMissions,
    t1: {
      active: t1Active,
      completed: t1CompletedCount,
      total: IMPLEMENTED_CHAPTERS,
      act: Math.min(4, Math.ceil(clampedActive / 5)),
      finished: t1Finished,
      started: Object.keys(c.entries).length > 0 || c.notes.length > 0,
      current: currentAuthor
        ? {
            number: clampedActive,
            title: currentAuthor.title,
            sender: currentAuthor.sender,
            narrativeEntry: currentAuthor.narrativeEntry,
            whyItMatters: currentAuthor.whyItMatters,
            studentObjective: currentAuthor.studentObjective ?? "",
            hasRun: !!c.entries[clampedActive]?.runId,
          }
        : undefined,
      lastCompleted: lastAuthor && lastDoneNum
        ? {
            number: lastDoneNum,
            title: lastAuthor.title,
            sender: lastAuthor.sender,
            closingMessage: lastAuthor.closingMessage ?? "",
          }
        : undefined,
    },
    milestones: {
      t1Started: Object.keys(c.entries).length > 0 || c.notes.length > 0,
      pricePatched: c.patches.includes("price-rendering"),
      act2Done: !!c.entries[10]?.completed || t1CompletedCount >= 10,
      act3Done: !!c.entries[15]?.completed || c.patches.includes("order-ownership"),
      patchesApplied: [...c.patches],
      t1Completed: t1Finished,
      t2Started: !!startedBySeason.two || t1Finished,
      t2Progress: laterSeasons[0].completed,
      t2Completed: laterSeasons[0].finished,
      t3Started: !!startedBySeason.three || laterSeasons[0].finished,
      t3Progress: laterSeasons[1].completed,
      t3Completed: laterSeasons[1].finished,
      t4Started: !!startedBySeason.four || laterSeasons[1].finished,
      t4Progress: laterSeasons[2].completed,
      t4Completed: laterSeasons[2].finished,
      t5Started: !!startedBySeason.five || laterSeasons[2].finished,
      t5Progress: laterSeasons[3].completed,
      t5Completed: laterSeasons[3].finished,
      t6Started: !!startedBySeason.six || laterSeasons[3].finished,
      t6Progress: laterSeasons[4].completed,
      t6ScannerFixed: t6Done.has(21) || t6Finished,
      t6Completed: t6Finished,
      daniDecision: t6Finished ? readDaniDecision(c) : "pending",
      totalNotes: c.notes.length,
      wallItems: buildWallItems(doneBySeason),
      earnedArtifacts: t1Completed.map((num) => {
        const ch = authorChapter(num);
        return {
          chapter: num,
          title: ch.title,
          artifact: ch.nextNarrativeArtifact?.label ?? `Objeto del expediente ${num}`,
          id: ch.nextNarrativeArtifact?.id ?? `OBJ-${String(num).padStart(2, "0")}`,
        };
      }),
    },
    seasons: allSeasons,
  };
}

export function registerWorldRoutes(
  app: Express,
  post: (path: string, handler: RequestHandler) => void,
  getSession: (req: Request) => repo.Session,
) {
  app.get("/api/world", (req, res) => {
    const c = repo.campaign(getSession(req));
    const response: WorldStateResponse = {
      world: readWorld(c),
      summary: buildWorldSummary(c),
    };
    res.json(response);
  });

  post("/api/world", (req, res) => {
    const c = repo.campaign(getSession(req));
    const body = req.body;
    requireValue(body && typeof body === "object" && !Array.isArray(body), "Formato de estado del mundo no válido.");
    const current = readWorld(c);
    const roomChanging = typeof body.room === "string" && body.room !== current.room;
    const nextInput = {
      ...current,
      ...body,
      ...(roomChanging && body.x === undefined ? { x: undefined } : {}),
      ...(roomChanging && body.y === undefined ? { y: undefined } : {}),
      ...(roomChanging && body.facing === undefined ? { facing: undefined } : {}),
    };
    if (typeof body.markSeen === "string" && /^[a-z0-9-]{2,48}$/.test(body.markSeen)) {
      nextInput.seenEvents = [...current.seenEvents, body.markSeen];
    }
    const next = sanitizeWorldPrefs(nextInput, current);
    writeWorld(c, next);
    const response: WorldStateResponse = {
      world: next,
      summary: buildWorldSummary(c),
    };
    res.json(response);
  });
}
