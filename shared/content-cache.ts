import { statSync } from "node:fs";
import { resolve } from "node:path";
import { jsonFile, root } from "./runtime.ts";
const cache = new Map<string, { version: string; value: unknown }>();
function freeze<T>(value: T): T {
  if (value && typeof value === "object") {
    for (const item of Object.values(value)) freeze(item);
    Object.freeze(value);
  }
  return value;
}
/** Only authored JSON. Campaigns, sessions, events and responses never enter this cache. */
export function contentFile<T = any>(path: string): T {
  const file = resolve(root, path),
    stat = statSync(file),
    version = `${stat.ino}:${stat.size}:${stat.mtimeMs}:${stat.ctimeMs}`;
  const previous = cache.get(file);
  if (previous?.version === version) return previous.value as T;
  const value = freeze(jsonFile<T>(path));
  cache.set(file, { version, value });
  return value;
}
