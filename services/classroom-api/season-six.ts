import type { Express, Request, RequestHandler } from "express";
import { createHmac } from "node:crypto";
import { requireValue, equalSecret } from "../../shared/http.ts";
import { serviceKey } from "../../shared/runtime.ts";
import type { Campaign } from "../../shared/types.ts";
import { GuardiaLab } from "../guardia/lab.ts";
import { LEVELS as GUARDIA_LEVELS, CURIOSITIES } from "../guardia/world.ts";
import type { Action } from "../guardia/lab.ts";
import * as repo from "./repository.ts";
import { cacheRuntime } from "./local-runtime.ts";
import { createSeasonContentLoader, createSeasonStore, type BaseLevelProgress } from "./season-shared.ts";

/**
 * Temporada 6 · Visor de turno, mesa de medidas y estado de la tienda.
 * El progreso se reconoce por efectos y el escenario persiste para reanudar la guardia.
 * Progreso en su propia tabla; el nivel 0 guarda las curiosidades.
 */
repo.db.exec(`CREATE TABLE IF NOT EXISTS season_six(
  campaign TEXT NOT NULL, generation INTEGER NOT NULL, level INTEGER NOT NULL, data TEXT NOT NULL,
  PRIMARY KEY(campaign, generation, level))`);
interface LevelProgress extends BaseLevelProgress {
  fix?: number;
  proofAt?: string;
  patched?: boolean;
  blocked?: boolean;
  legitimate?: boolean;
  checks?: string[];
}
const ACTS = 5,
  LEVELS = GUARDIA_LEVELS,
  HOST = "guardia.ultimagota.lan";
const content = createSeasonContentLoader(6, ACTS);
const s6Store = createSeasonStore<LevelProgress>("season_six");
const progress = (c: Campaign, level: number) => s6Store.progress(c, level);
const store = (c: Campaign, level: number, data: LevelProgress) => s6Store.store(c, level, data);
const activeLevel = (c: Campaign, map?: Map<number, LevelProgress>) => s6Store.activeLevel(c, LEVELS, map);
const curiosities = (c: Campaign, map?: Map<number, LevelProgress>) => s6Store.curiosities(content(), c, LEVELS, map);
const overview = (c: Campaign, map?: Map<number, LevelProgress>) => s6Store.overview(content(), c, LEVELS, map);
const notebook = (c: Campaign) => s6Store.notebook(content(), c);
const CURIO_PATTERN = /^CT-[0-9a-f]{4}-[0-9a-f]{4}$/;
type Scope = Pick<Campaign, "id" | "generation">;
const secret = (c: Scope, what: string) => createHmac("sha256", serviceKey()).update(`season-six:${c.id}:${c.generation}:${what}`).digest("hex");
function curiosityCode(c: Scope, id: string) {
  const hex = secret(c, "curiosidad:" + id);
  return `CT-${hex.slice(0, 4)}-${hex.slice(4, 8)}`;
}
repo.db.exec(`CREATE TABLE IF NOT EXISTS season_six_runtime(
  campaign TEXT NOT NULL, generation INTEGER NOT NULL, level INTEGER NOT NULL, data TEXT NOT NULL,
  PRIMARY KEY(campaign,generation,level))`);
const getRuntimeStmt = repo.db.prepare("SELECT data FROM season_six_runtime WHERE campaign=? AND generation=? AND level=?");
const deleteRuntimeStmt = repo.db.prepare("DELETE FROM season_six_runtime WHERE campaign=? AND generation=? AND level=?");
const upsertRuntimeStmt = repo.db.prepare("INSERT INTO season_six_runtime VALUES(?,?,?,?) ON CONFLICT(campaign,generation,level) DO UPDATE SET data=excluded.data");
const sites = new Map<string, GuardiaLab>();
function siteOf(c: Campaign, level: number, fresh = false) {
  const id = `${c.id}:${c.generation}:${level}`;
  if (fresh) {
    sites.delete(id);
    deleteRuntimeStmt.run(c.id, c.generation, level);
  }
  let lab = sites.get(id);
  if (!lab) {
    const row = fresh ? undefined : (getRuntimeStmt.get(c.id, c.generation, level) as { data: string } | undefined);
    lab = new GuardiaLab(level, secret(c, "world"), (curio) => curiosityCode(c, curio), row ? JSON.parse(row.data) : undefined);
  }
  return cacheRuntime(sites, id, lab, 120);
}
function saveLab(c: Campaign, n: number, lab: GuardiaLab, preloadedState?: LevelProgress): LevelProgress {
  upsertRuntimeStmt.run(c.id, c.generation, n, JSON.stringify(lab.snapshot()));
  const state = preloadedState ?? progress(c, n), status = lab.view();
  const next: LevelProgress = {
    ...state,
    commands: state.commands + 1,
    checks: status.observations,
    proofAt: state.proofAt ?? (status.proof ? new Date().toISOString() : undefined),
    patched: status.patched,
    blocked: status.blocked,
    legitimate: status.legitimate,
    completedAt: state.completedAt ?? (status.done ? new Date().toISOString() : undefined),
  };
  store(c, n, next);
  return next;
}
function levelNumber(req: Request, c: Campaign, map?: Map<number, LevelProgress>) {
  const n = Number(req.params.n);
  requireValue(Number.isInteger(n) && n >= 1 && n <= LEVELS, "Ese nivel no existe en esta temporada.", 404);
  requireValue(n <= activeLevel(c, map), "Ese nivel sigue cerrado. Resuelve antes el anterior.", 403);
  return n;
}
function levelView(c: Campaign, n: number, lab: GuardiaLab = siteOf(c,n), preloadedState?: LevelProgress) {
  const { levels, acts } = content(),
    level = levels[n - 1],
    act = acts.find((item) => n >= item.from && n <= item.to)!,
    state = preloadedState ?? progress(c, n),
    done = !!state.completedAt;
  const view = lab.view();
  return {
    resume: state.commands ? {observation: "Las observaciones y medidas de esta copia están guardadas. Puedes seguir desde el estado que muestra la herramienta.",next:level.mission} : undefined,
    id: n,
    act: act.number,
    actTitle: act.title,
    title: level.title,
    sender: level.sender,
    brief: level.brief,
    mission: level.mission,
    concept: level.concept,
    anatomy: level.anatomy,
    tools: level.tools,
    steps: level.steps ?? [],
    hints: level.hints.slice(0, state.hints),
    hintsLeft: level.hints.length - state.hints,
    host: HOST,
    prompt: view.prompt,
    home: "/home/aprendiz",
    lab: view,
    desk: lab.desk(),
    start: level.start ?? "/",
    completed: done,
    needsTransfer: false,
    takeaway: state.takeaway,
    cause: state.cause,
    transfer: state.transfer,
    ...(done
      ? {
          debrief: level.debrief,
          everyday: level.everyday,
          red: level.red,
          blue: level.blue,
          closing: level.closing,
          actEnding: n === act.to ? act.ending : undefined,

        }
      : {}),
  };
}
export function seasonSix(app: Express, post: (path: string, handler: RequestHandler) => void, getSession: (req: Request) => repo.Session) {
  const campaignOf = (req: Request) => repo.campaign(getSession(req));
  app.get("/api/season6", (req, res) => res.json(overview(campaignOf(req))));
  app.get("/api/season6/notebook", (req, res) => res.json({ notes: notebook(campaignOf(req)) }));
  app.get("/api/season6/levels/:n", (req, res) => {
    const c = campaignOf(req),
      map = s6Store.allProgress(c),
      n = levelNumber(req, c, map);
    res.json(levelView(c, n, siteOf(c, n), map.get(n) ?? { hints: 0, commands: 0 }));
  });
  post("/api/season6/levels/:n/action", (req,res)=>{
    const c=campaignOf(req), map=s6Store.allProgress(c), n=levelNumber(req,c,map), raw=req.body ?? {};
    const word = (value: unknown, max = 80) => typeof value === "string" && value.length <= max;
    let action: Action;
    if (raw.kind === "view") {
      const v = raw.view ?? {};
      requireValue(word(v.account) && word(v.source, 20) && word(v.text, 60) && [0, 1, 3].includes(v.days) && typeof v.normalize === "boolean" && ["none", "origin", "account"].includes(v.group), "Filtro inválido.");
      requireValue(Array.isArray(v.hide) && v.hide.length <= 6 && v.hide.every((rule: any) => rule && ["action", "origin", "source", "account"].includes(rule.field) && word(rule.value, 120)), "Regla de apartado inválida.");
      action = { kind: "view", view: { account: v.account, source: v.source, text: v.text, days: v.days, normalize: v.normalize, group: v.group, hide: v.hide.map((rule: any) => ({ field: rule.field, value: rule.value })) } };
    } else if (raw.kind === "open") {
      requireValue(["event", "doc", "mail"].includes(raw.what) && word(raw.id, 40) && /^[a-z0-9-]+$/.test(raw.id), "Dato inválido.");
      action = { kind: "open", what: raw.what, id: raw.id };
    } else if (raw.kind === "answer") {
      requireValue(raw.answers && typeof raw.answers === "object" && !Array.isArray(raw.answers) && Object.keys(raw.answers).length <= 12, "Las respuestas no tienen la forma esperada.");
      const answers: Record<string, string> = {};
      for (const [id, value] of Object.entries(raw.answers)) {
        requireValue(/^[a-z0-9-]{1,40}$/.test(id) && word(value, 300), "Respuesta inválida.");
        answers[id] = value as string;
      }
      action = { kind: "answer", answers };
    } else if (raw.kind === "measure") {
      requireValue(word(raw.id, 40) && typeof raw.on === "boolean", "Medida inválida.");
      const values: Record<string, string> = {};
      requireValue(raw.values === undefined || (raw.values && typeof raw.values === "object" && !Array.isArray(raw.values) && Object.keys(raw.values).length <= 6), "Medida inválida.");
      for (const [id, value] of Object.entries(raw.values ?? {})) {
        requireValue(/^[a-z-]{1,20}$/.test(id) && word(value, 60), "Medida inválida.");
        values[id] = value as string;
      }
      action = { kind: "measure", id: raw.id, on: raw.on, values };
    } else {
      requireValue(raw.kind === "run" && word(raw.id, 40), "Acción no admitida.");
      action = { kind: "run", id: raw.id };
    }
    const lab=siteOf(c,n), result=lab.act(action);
    const nextState = saveLab(c, n, lab, map.get(n) ?? { hints: 0, commands: 0 });
    map.set(n, nextState);
    res.json({...result,level:levelView(c,n,lab,nextState),overview:overview(c,map)});
  });
  post("/api/season6/levels/:n/reset", (req, res) => {
    const c = campaignOf(req), map = s6Store.allProgress(c), n = levelNumber(req, c, map);
    const lab = siteOf(c, n, true);
    const nextState = saveLab(c, n, lab, map.get(n) ?? { hints: 0, commands: 0 });
    map.set(n, nextState);
    res.json({level:levelView(c,n,lab,nextState),overview:overview(c,map)});
  });
  post("/api/season6/levels/:n/hint", (req, res) => {
    const c = campaignOf(req),
      n = levelNumber(req, c),
      state = progress(c, n),
      hints = content().levels[n - 1].hints;
    requireValue(state.hints < hints.length, "Ya tienes todas las ayudas de este nivel.");
    store(c, n, { ...state, hints: state.hints + 1 });
    res.json({ hints: hints.slice(0, state.hints + 1), hintsLeft: hints.length - state.hints - 1 });
  });
  post("/api/season6/levels/:n/notes",(req,res)=>{
    const c=campaignOf(req),n=levelNumber(req,c),state=progress(c,n);
    const notes:Record<string,string>={};
    for(const name of ["takeaway","cause","transfer"]){
      const value=req.body?.[name] ?? "";
      requireValue(typeof value==="string" && value.length<=400,"Cada nota admite hasta 400 caracteres.");
      notes[name]=value.trim();
    }
    const nextState = { ...state, ...notes };
    store(c, n, nextState); res.json({level:levelView(c,n,siteOf(c,n),nextState)});
  });
  post("/api/season6/curiosities", (req, res) => {
    const c = campaignOf(req),
      code = String(req.body?.code ?? "").trim().toLowerCase().replace(/^ct-/, "CT-");
    requireValue(CURIO_PATTERN.test(code), "Una curiosidad tiene esta forma: CT-, cuatro caracteres, guion y cuatro. Si empieza por UG- es la clave de un nivel y va en su formulario.");
    const hit = CURIOSITIES.find((id) => equalSecret(code, curiosityCode(c, id)));
    requireValue(!!hit, "Ese código no corresponde a ninguna curiosidad de tu partida. Cópialo entero.");
    const state = progress(c, 0);
    if (!state.found?.[hit!]) store(c, 0, { ...state, found: { ...state.found, [hit!]: new Date().toISOString() } });
    res.json({ curiosities: curiosities(c), found: hit });
  });
}
