import { deserialize, serialize } from "node:v8";
import * as repo from "./repository.ts";

/** Estado operativo local. Nunca se importa de archivos ni se copia entre campañas. */
repo.db.exec(`CREATE TABLE IF NOT EXISTS local_season_runtime(
  season INTEGER NOT NULL, campaign TEXT NOT NULL, generation INTEGER NOT NULL,
  level INTEGER NOT NULL, data TEXT NOT NULL,
  PRIMARY KEY(season,campaign,generation,level))`);
type Scope = { id: string; generation: number };
export function readRuntime<T>(season: number, c: Scope, level: number): T | undefined {
  const row = repo.db.prepare("SELECT data FROM local_season_runtime WHERE season=? AND campaign=? AND generation=? AND level=?").get(season,c.id,c.generation,level) as {data:string}|undefined;
  return row ? deserialize(Buffer.from(row.data,"base64")) as T : undefined;
}
export function writeRuntime(season: number, c: Scope, level: number, data: unknown) {
  repo.db.prepare("INSERT INTO local_season_runtime VALUES(?,?,?,?,?) ON CONFLICT(season,campaign,generation,level) DO UPDATE SET data=excluded.data").run(season,c.id,c.generation,level,serialize(data).toString("base64"));
}
/** Escritura previa a expulsión; solo se retira la entrada menos recientemente usada. */
export function cacheRuntime<T>(cache: Map<string,T>, id: string, value: T, limit: number) {
  cache.delete(id);cache.set(id,value);
  if(cache.size>limit) cache.delete(cache.keys().next().value!);
  return value;
}
