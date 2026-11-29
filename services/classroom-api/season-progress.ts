import * as repo from "./repository.ts";

/**
 * Copia el progreso de las Temporadas 2, 3, 4, 5 y 6 junto con una campaña exportada, importada o archivada.
 * Lo importado es historial: conserva niveles cerrados y cuaderno de campo, pero las claves
 * de la copia nueva son otras, igual que ocurre con las evidencias de la Temporada 1.
 */
const TABLES = { two: "season_two", three: "season_three", four: "season_four", five: "season_five", six: "season_six" } as const;
for (const table of Object.values(TABLES))
  repo.db.exec(`CREATE TABLE IF NOT EXISTS ${table}(campaign TEXT NOT NULL, generation INTEGER NOT NULL, level INTEGER NOT NULL, data TEXT NOT NULL, PRIMARY KEY(campaign, generation, level))`);
type Scope = { id: string; generation: number };
type Rows = { level: number; data: unknown }[];
export type SeasonExport = Partial<Record<keyof typeof TABLES, Rows>>;

export function seasonRows(c: Scope): SeasonExport {
  const out: SeasonExport = {};
  for (const [name, table] of Object.entries(TABLES) as [keyof typeof TABLES, string][]) {
    const rows = repo.db.prepare(`SELECT level, data FROM ${table} WHERE campaign=? AND generation=? ORDER BY level`).all(c.id, c.generation) as { level: number; data: string }[];
    if (rows.length) out[name] = rows.map((row) => ({ level: row.level, data: JSON.parse(row.data) }));
  }
  return out;
}
const short = (value: unknown) => (typeof value === "string" && value.length <= 400 ? value : undefined);
/** Solo se aceptan los campos conocidos y con tamaño acotado: una exportación es un archivo que puede venir de cualquier sitio. */
function clean(data: any) {
  if (!data || typeof data !== "object") return undefined;
  const found: Record<string, string> = {};
  if (data.found && typeof data.found === "object")
    for (const [id, when] of Object.entries(data.found).slice(0, 20)) if (/^[a-z]{3,20}$/.test(id) && typeof when === "string" && when.length <= 40) found[id] = when;
  return {
    historical: true,
    hints: Number.isInteger(data.hints) && data.hints >= 0 && data.hints <= 4 ? data.hints : 0,
    commands: Number.isInteger(data.commands) && data.commands >= 0 ? Math.min(data.commands, 1_000_000) : 0,
    completedAt: typeof data.completedAt === "string" && data.completedAt.length <= 40 ? data.completedAt : undefined,
    takeaway: short(data.takeaway),
    cause: short(data.cause),
    transfer: short(data.transfer),
    proofAt: typeof data.proofAt === "string" && data.proofAt.length <= 40 ? data.proofAt : undefined,
    patched: data.patched === true,
    blocked: data.blocked === true,
    legitimate: data.legitimate === true,
    checks: Array.isArray(data.checks) ? data.checks.filter((v:unknown)=>typeof v === "string" && /^[a-z][a-z0-9.-]{0,79}$/.test(v)).slice(0,200) : undefined,
    fix: Number.isInteger(data.fix) && data.fix >= 0 && data.fix <= 5 ? data.fix : undefined,
    ...(Object.keys(found).length ? { found } : {}),
  };
}
export function restoreSeasonRows(target: Scope, seasons: unknown) {
  if (!seasons || typeof seasons !== "object") return;
  for (const [name, table] of Object.entries(TABLES)) {
    const rows = (seasons as Record<string, unknown>)[name];
    if (!Array.isArray(rows)) continue;
    for (const row of rows.slice(0, 60)) {
      const data = clean(row?.data);
      if (!Number.isInteger(row?.level) || row.level < 0 || row.level > 60 || !data) continue;
      repo.db.prepare(`INSERT INTO ${table} VALUES(?,?,?,?) ON CONFLICT(campaign,generation,level) DO UPDATE SET data=excluded.data`).run(target.id, target.generation, row.level, JSON.stringify(data));
    }
  }
}
