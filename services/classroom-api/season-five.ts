import type { Express, Request, RequestHandler } from "express";
import { createHmac } from "node:crypto";
import { requireValue, equalSecret } from "../../shared/http.ts";
import { serviceKey } from "../../shared/runtime.ts";
import type { Campaign } from "../../shared/types.ts";
import { RevisionLab } from "../revision/lab.ts";
import { LEVELS as REVISION_LEVELS, CURIOSITIES } from "../revision/world.ts";
import type { Action } from "../revision/lab.ts";
import * as repo from "./repository.ts";
import { cacheRuntime } from "./local-runtime.ts";
import { createSeasonContentLoader, createSeasonStore, type BaseLevelProgress } from "./season-shared.ts";

/**
 * Temporada 5 · Dos redes, túneles y tablero documental con progreso por efectos.
 * El progreso se reconoce por efectos y el escenario persiste para reanudar la revisión.
 * Progreso en su propia tabla; el nivel 0 guarda las curiosidades.
 */
repo.db.exec(`CREATE TABLE IF NOT EXISTS season_five(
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
const ACTS = 4,
  LEVELS = REVISION_LEVELS,
  HOST = "revision.ultimagota.lan";
const content = createSeasonContentLoader(5, ACTS);
const s5Store = createSeasonStore<LevelProgress>("season_five");
const progress = (c: Campaign, level: number) => s5Store.progress(c, level);
const store = (c: Campaign, level: number, data: LevelProgress) => s5Store.store(c, level, data);
const activeLevel = (c: Campaign, map?: Map<number, LevelProgress>) => s5Store.activeLevel(c, LEVELS, map);
const curiosities = (c: Campaign, map?: Map<number, LevelProgress>) => s5Store.curiosities(content(), c, LEVELS, map);
const overview = (c: Campaign, map?: Map<number, LevelProgress>) => s5Store.overview(content(), c, LEVELS, map);
const notebook = (c: Campaign) => s5Store.notebook(content(), c);
const CURIO_PATTERN = /^CT-[0-9a-f]{4}-[0-9a-f]{4}$/;
type Scope = Pick<Campaign, "id" | "generation">;
const secret = (c: Scope, what: string) => createHmac("sha256", serviceKey()).update(`season-five:${c.id}:${c.generation}:${what}`).digest("hex");
function curiosityCode(c: Scope, id: string) {
  const hex = secret(c, "curiosidad:" + id);
  return `CT-${hex.slice(0, 4)}-${hex.slice(4, 8)}`;
}
repo.db.exec(`CREATE TABLE IF NOT EXISTS season_five_runtime(
  campaign TEXT NOT NULL, generation INTEGER NOT NULL, level INTEGER NOT NULL, data TEXT NOT NULL,
  PRIMARY KEY(campaign,generation,level))`);
const getRuntimeStmt = repo.db.prepare("SELECT data FROM season_five_runtime WHERE campaign=? AND generation=? AND level=?");
const deleteRuntimeStmt = repo.db.prepare("DELETE FROM season_five_runtime WHERE campaign=? AND generation=? AND level=?");
const upsertRuntimeStmt = repo.db.prepare("INSERT INTO season_five_runtime VALUES(?,?,?,?) ON CONFLICT(campaign,generation,level) DO UPDATE SET data=excluded.data");
const sites = new Map<string, RevisionLab>();
function siteOf(c: Campaign, level: number, fresh = false) {
  const id = `${c.id}:${c.generation}:${level}`;
  if (fresh) {
    sites.delete(id);
    deleteRuntimeStmt.run(c.id, c.generation, level);
  }
  let lab = sites.get(id);
  if (!lab) {
    const row = fresh ? undefined : (getRuntimeStmt.get(c.id, c.generation, level) as { data: string } | undefined);
    lab = new RevisionLab(level, secret(c, "world"), (curio) => curiosityCode(c, curio), row ? JSON.parse(row.data) : undefined);
  }
  return cacheRuntime(sites, id, lab, 120);
}
function saveLab(c: Campaign, n: number, lab: RevisionLab, preloadedState?: LevelProgress): LevelProgress {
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
function levelView(c: Campaign, n: number, lab: RevisionLab = siteOf(c,n), preloadedState?: LevelProgress) {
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
    board: lab.board(),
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
    ...((done || lab.proof) && level.fix ? {fix: {
      question: level.fix.question, options: level.fix.options.map((o:any)=>o.text), chosen:state.fix,
      feedback:state.fix===undefined?undefined:level.fix.options[state.fix]?.why,
      right:state.fix===undefined?undefined:!!level.fix.options[state.fix]?.ok,
    }} : {}),
  };
}
export function seasonFive(app: Express, post: (path: string, handler: RequestHandler) => void, getSession: (req: Request) => repo.Session) {
  const campaignOf = (req: Request) => repo.campaign(getSession(req));
  app.get("/api/season5", (req, res) => res.json(overview(campaignOf(req))));
  app.get("/api/season5/notebook", (req, res) => res.json({ notes: notebook(campaignOf(req)) }));
  app.get("/api/season5/levels/:n", (req, res) => {
    const c = campaignOf(req),
      map = s5Store.allProgress(c),
      n = levelNumber(req, c, map);
    res.json(levelView(c, n, siteOf(c, n), map.get(n) ?? { hints: 0, commands: 0 }));
  });
  post("/api/season5/levels/:n/complete",(req,res)=>{
    const c=campaignOf(req),n=levelNumber(req,c),partial=req.body?.partial;
    requireValue(typeof partial === "string" && partial.length<=200,"Prefijo inválido.");
    res.json({options:siteOf(c,n).complete(partial,req.body?.first===true)});
  });
  post("/api/season5/levels/:n/action", (req,res)=>{
    const c=campaignOf(req), map=s5Store.allProgress(c), n=levelNumber(req,c,map), raw=req.body ?? {};
    let action: Action;
    if (raw.kind === "exec") {
      requireValue(typeof raw.line === "string" && raw.line.length<=500,"Orden demasiado larga.");
      action={kind:"exec",line:raw.line};
    } else {
      requireValue(raw.kind === "board", "Acción no admitida.");
      requireValue(raw.answers && typeof raw.answers === "object" && !Array.isArray(raw.answers), "El tablero necesita relaciones.");
      const answers: Record<string,{value:string;evidence?:string}> = {};
      requireValue(Object.keys(raw.answers).length<=20,"Demasiadas relaciones.");
      for(const [id, data] of Object.entries(raw.answers) as [string,any][]) {
        requireValue(/^[a-z0-9.-]{1,50}$/.test(id) && data && typeof data.value === "string" && data.value.length<=80,"Relación inválida.");
        requireValue(data.evidence === undefined || typeof data.evidence === "string" && data.evidence.length<=80,"Fuente inválida.");
        answers[id]={value:data.value,...(data.evidence===undefined?{}:{evidence:data.evidence})};
      }
      requireValue(raw.order===undefined || Array.isArray(raw.order) && raw.order.length<=20 && raw.order.every((v:unknown)=>typeof v==="string" && v.length<=40),"Orden inválido.");
      requireValue(raw.measures===undefined || Array.isArray(raw.measures) && raw.measures.length<=8 && raw.measures.every((m:any)=>m && typeof m.id==="string" && m.id.length<=40 && ["Mara","Nico"].includes(m.owner)),"Medidas inválidas.");
      action={kind:"board",answers,order:raw.order,measures:raw.measures};
    }
    const lab=siteOf(c,n), result=lab.act(action);
    const nextState = saveLab(c, n, lab, map.get(n) ?? { hints: 0, commands: 0 });
    map.set(n, nextState);
    res.json({...result,level:levelView(c,n,lab,nextState),overview:overview(c,map)});
  });
  post("/api/season5/levels/:n/reset", (req, res) => {
    const c = campaignOf(req), map = s5Store.allProgress(c), n = levelNumber(req, c, map);
    const lab = siteOf(c, n, true);
    const nextState = saveLab(c, n, lab, map.get(n) ?? { hints: 0, commands: 0 });
    map.set(n, nextState);
    res.json({level:levelView(c,n,lab,nextState),overview:overview(c,map)});
  });
  post("/api/season5/levels/:n/hint", (req, res) => {
    const c = campaignOf(req),
      n = levelNumber(req, c),
      state = progress(c, n),
      hints = content().levels[n - 1].hints;
    requireValue(state.hints < hints.length, "Ya tienes todas las ayudas de este nivel.");
    store(c, n, { ...state, hints: state.hints + 1 });
    res.json({ hints: hints.slice(0, state.hints + 1), hintsLeft: hints.length - state.hints - 1 });
  });
  post("/api/season5/levels/:n/notes",(req,res)=>{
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
  /** Gorra azul: elegir el arreglo. Se puede repetir; se guarda la última elección. */
  post("/api/season5/levels/:n/fix", (req, res) => {
    const c = campaignOf(req),
      map = s5Store.allProgress(c),
      n = levelNumber(req, c, map),
      state = map.get(n) ?? { hints: 0, commands: 0 },
      options = content().levels[n - 1].fix?.options,
      choice = Number(req.body?.choice);
    requireValue(!!options, "Este nivel no pide aplicar un arreglo.", 409);
    const lab = siteOf(c, n);
    requireValue(lab.proof, "Primero demuestra lo que pide el encargo.", 409);
    requireValue(Number.isInteger(choice) && choice >= 0 && choice < options.length, "Elige una de las opciones.");
    lab.patch(!!options[choice].ok);
    const nextState = saveLab(c, n, lab, { ...state, fix: choice });
    map.set(n, nextState);
    res.json({level:levelView(c,n,lab,nextState),overview:overview(c,map)});
  });
  post("/api/season5/curiosities", (req, res) => {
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
