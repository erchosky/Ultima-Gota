import { contentFile } from "../../shared/content-cache.ts";
import type { Campaign } from "../../shared/types.ts";
import * as repo from "./repository.ts";

export interface BaseLevelProgress {
  hints: number;
  commands: number;
  completedAt?: string;
  takeaway?: string;
  cause?: string;
  transfer?: string;
  found?: Record<string, string>;
}

export type CampaignScope = Pick<Campaign, "id" | "generation">;

const ALLOWED_TABLES = new Set([
  "season_two",
  "season_three",
  "season_four",
  "season_five",
  "season_six",
]);

interface CachedSeasonContent {
  files: any[];
  curiositiesFile: any[];
  built: {
    season: any;
    acts: { number: number; title: string; intro: string; from: number; to: number; ending: any }[];
    levels: any[];
    curiosities: any[];
  };
}

/**
 * Memoiza el contenido estático de una temporada mientras las referencias congeladas
 * de `contentFile` sigan vigentes, evitando reconstruir actos y niveles en cada petición.
 */
export function createSeasonContentLoader(seasonNumber: number, actsCount: number) {
  let cached: CachedSeasonContent | null = null;
  const actPaths = Array.from(
    { length: actsCount },
    (_, i) => `content/es/season-${seasonNumber}/act-${i + 1}.json`,
  );
  const curiositiesPath = `content/es/season-${seasonNumber}/curiosities.json`;

  return () => {
    const files = actPaths.map((p) => contentFile<any>(p));
    const curiosities = contentFile<any[]>(curiositiesPath);
    if (
      cached &&
      cached.curiositiesFile === curiosities &&
      cached.files.every((file, idx) => file === files[idx])
    ) {
      return cached.built;
    }

    let from = 1;
    const acts = files.map((file, index) => {
      const act = {
        number: index + 1,
        title: file.act?.title ?? file.season.actTitle,
        intro: file.act?.intro ?? "",
        from,
        to: from + file.levels.length - 1,
        ending: file.actEnding,
      };
      from = act.to + 1;
      return act;
    });

    const built = {
      season: files[0].season,
      acts,
      levels: files.flatMap((file) => file.levels) as any[],
      curiosities,
    };
    cached = { files, curiositiesFile: curiosities, built };
    return built;
  };
}

/**
 * Acceso por lote a una tabla de progreso de temporada: carga todo el mapa
 * de niveles de la campaña en una única consulta y reutiliza sentencias preparadas.
 */
export function createSeasonStore<TProgress extends BaseLevelProgress>(table: string) {
  if (!ALLOWED_TABLES.has(table)) {
    throw new Error(`Tabla de temporada no permitida: ${table}`);
  }

  const getOneStmt = repo.db.prepare(
    `SELECT data FROM ${table} WHERE campaign=? AND generation=? AND level=?`,
  );
  const getAllStmt = repo.db.prepare(
    `SELECT level, data FROM ${table} WHERE campaign=? AND generation=?`,
  );
  const upsertStmt = repo.db.prepare(
    `INSERT INTO ${table} VALUES(?,?,?,?) ON CONFLICT(campaign,generation,level) DO UPDATE SET data=excluded.data`,
  );

  function progress(c: CampaignScope, level: number): TProgress {
    const row = getOneStmt.get(c.id, c.generation, level) as { data: string } | undefined;
    return row ? (JSON.parse(row.data) as TProgress) : ({ hints: 0, commands: 0 } as TProgress);
  }

  function allProgress(c: CampaignScope): Map<number, TProgress> {
    const rows = getAllStmt.all(c.id, c.generation) as { level: number; data: string }[];
    const map = new Map<number, TProgress>();
    for (const row of rows) {
      map.set(row.level, JSON.parse(row.data) as TProgress);
    }
    return map;
  }

  function store(c: CampaignScope, level: number, data: TProgress) {
    upsertStmt.run(c.id, c.generation, level, JSON.stringify(data));
  }

  function activeLevelFromMap(map: Map<number, TProgress>, totalLevels: number): number {
    for (let n = 1; n <= totalLevels; n++) {
      if (!map.get(n)?.completedAt) return n;
    }
    return totalLevels + 1;
  }

  function activeLevel(c: CampaignScope, totalLevels: number, map?: Map<number, TProgress>): number {
    return activeLevelFromMap(map ?? allProgress(c), totalLevels);
  }

  function curiosities(
    content: ReturnType<ReturnType<typeof createSeasonContentLoader>>,
    c: CampaignScope,
    totalLevels: number,
    map?: Map<number, TProgress>,
    reachable?: (id: string, active: number) => boolean,
  ) {
    const dataMap = map ?? allProgress(c);
    const found = dataMap.get(0)?.found ?? {};
    const active = reachable ? activeLevelFromMap(dataMap, totalLevels) : 0;
    return content.curiosities.map((item) => ({
      id: item.id,
      title: item.title,
      clue: item.clue,
      reachable: reachable ? reachable(item.id, active) : true,
      found: !!found[item.id],
      story: found[item.id] ? item.story : undefined,
    }));
  }

  function overview(
    content: ReturnType<ReturnType<typeof createSeasonContentLoader>>,
    c: CampaignScope,
    totalLevels: number,
    map?: Map<number, TProgress>,
    reachable?: (id: string, active: number) => boolean,
  ) {
    const dataMap = map ?? allProgress(c);
    const active = activeLevelFromMap(dataMap, totalLevels);
    return {
      season: content.season,
      active,
      total: totalLevels,
      acts: content.acts.map(({ number, title, intro, from, to }) => ({
        number,
        title,
        intro,
        from,
        to,
        unlocked: from <= active,
        completed: to < active,
      })),
      levels: content.levels.map((level: any) => ({
        id: level.id,
        title: level.id <= active ? level.title : "Nivel cerrado",
        unlocked: level.id <= active,
        completed: !!dataMap.get(level.id)?.completedAt,
      })),
      curiosities: curiosities(content, c, totalLevels, dataMap, reachable),
      finished: active > totalLevels,
    };
  }

  function notebook(
    content: ReturnType<ReturnType<typeof createSeasonContentLoader>>,
    c: CampaignScope,
  ) {
    const dataMap = allProgress(c);
    return content.levels.flatMap((level: any) => {
      const state = dataMap.get(level.id);
      return state?.completedAt
        ? [
            {
              id: level.id,
              title: level.title,
              concept: level.concept.title,
              takeaway: state.takeaway,
              cause: state.cause,
              transfer: state.transfer,
              everyday: level.everyday,
            },
          ]
        : [];
    });
  }

  return {
    progress,
    allProgress,
    store,
    activeLevel,
    curiosities,
    overview,
    notebook,
  };
}
