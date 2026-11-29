import type { Express, Request, RequestHandler } from "express";
import { createHmac } from "node:crypto";
import { HttpError, requireValue, equalSecret } from "../../shared/http.ts";
import { serviceKey } from "../../shared/runtime.ts";
import type { Campaign } from "../../shared/types.ts";
import { siteFor, PORTAL_LEVELS, PORTAL_CURIOSITIES, type Site, type WebRequest } from "../portal/portal.ts";
import * as repo from "./repository.ts";
import {readRuntime,writeRuntime,cacheRuntime} from "./local-runtime.ts";
import { createSeasonContentLoader, createSeasonStore, type BaseLevelProgress } from "./season-shared.ts";

/**
 * Temporada 3 · La campaña de cajas. Un portal web de práctica que vive dentro del juego:
 * el navegador del jugador le manda peticiones a través de esta API y nunca sale del equipo.
 * Progreso en su propia tabla; el nivel 0 guarda las curiosidades.
 */
repo.db.exec(`CREATE TABLE IF NOT EXISTS season_three(
  campaign TEXT NOT NULL, generation INTEGER NOT NULL, level INTEGER NOT NULL, data TEXT NOT NULL,
  PRIMARY KEY(campaign, generation, level))`);
interface LevelProgress extends BaseLevelProgress {
  fix?: number;
}
const ACTS = 4,
  LEVELS = PORTAL_LEVELS,
  HOST = "portal.ultimagota.lan";
const content = createSeasonContentLoader(3, ACTS);
const s3Store = createSeasonStore<LevelProgress>("season_three");
const progress = (c: Campaign, level: number) => s3Store.progress(c, level);
const store = (c: Campaign, level: number, data: LevelProgress) => s3Store.store(c, level, data);
const activeLevel = (c: Campaign, map?: Map<number, LevelProgress>) => s3Store.activeLevel(c, LEVELS, map);
const curiosities = (c: Campaign, map?: Map<number, LevelProgress>) => s3Store.curiosities(content(), c, LEVELS, map);
const overview = (c: Campaign, map?: Map<number, LevelProgress>) => s3Store.overview(content(), c, LEVELS, map);
const notebook = (c: Campaign) => s3Store.notebook(content(), c);
const KEY_PATTERN = /^UG-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}$/;
const CURIO_PATTERN = /^CT-[0-9a-f]{4}-[0-9a-f]{4}$/;
type Scope = Pick<Campaign, "id" | "generation">;
const secret = (c: Scope, what: string) => createHmac("sha256", serviceKey()).update(`season-three:${c.id}:${c.generation}:${what}`).digest("hex");
export function portalKey(c: Scope, level: number) {
  const hex = secret(c, String(level));
  return `UG-${hex.slice(0, 4)}-${hex.slice(4, 8)}-${hex.slice(8, 12)}`;
}
function curiosityCode(c: Scope, id: string) {
  const hex = secret(c, "curiosidad:" + id);
  return `CT-${hex.slice(0, 4)}-${hex.slice(4, 8)}`;
}
const sites = new Map<string, Site>();
function siteOf(c: Campaign, level: number, fresh = false) {
  const id = `${c.id}:${c.generation}:${level}`;
  if (fresh) { sites.get(id)?.close(); sites.delete(id); }
  let site = sites.get(id);
  if (!site) {
    site = siteFor(level, portalKey(c, level), id, (curio) => curiosityCode(c, curio));
    const saved = fresh ? undefined : readRuntime<any>(3, c, level);
    if (saved) site.restore(saved);
    if (!saved || fresh) writeRuntime(3, c, level, site.snapshot());
  }
  // Las bases SQLite expulsadas se cierran; el estado ya está en disco.
  if(sites.size>=120 && !sites.has(id)) sites.get(sites.keys().next().value!)?.close();
  return cacheRuntime(sites,id,site,120);
}
function levelNumber(req: Request, c: Campaign, map?: Map<number, LevelProgress>) {
  const n = Number(req.params.n);
  requireValue(Number.isInteger(n) && n >= 1 && n <= LEVELS, "Ese nivel no existe en esta temporada.", 404);
  requireValue(n <= activeLevel(c, map), "Ese nivel sigue cerrado. Resuelve antes el anterior.", 403);
  return n;
}
function levelView(c: Campaign, n: number, preloadedState?: LevelProgress) {
  const { levels, acts } = content(),
    level = levels[n - 1],
    act = acts.find((item) => n >= item.from && n <= item.to)!,
    state = preloadedState ?? progress(c, n),
    done = !!state.completedAt;
  const status=siteOf(c,n).status();
  return {
    lab:{...status,needsRepair:true,observations:[],clock:""},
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
    start: level.start ?? "/",
    webState: readRuntime<any>(30,c,n),
    resume: state.commands ? {observation: "El portal conserva cuentas, cesta, reservas y peticiones de esta copia.", next: level.mission} : undefined,
    completed: done,
    needsTransfer: false,
    takeaway: state.takeaway,
    cause: state.cause,
    transfer: state.transfer,
    ...((status.proof || done) ? {fix: {
      question:level.fix.question,options:level.fix.options.map((o:any)=>o.text),chosen:state.fix,
      feedback:state.fix===undefined?undefined:level.fix.options[state.fix]?.why,
      right:state.fix===undefined?undefined:!!level.fix.options[state.fix]?.ok,
    }} : {}),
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
function safeDecode(text: string) {
  try {
    return decodeURIComponent(text);
  } catch {
    return text;
  }
}
const pairs = (text: string) => Object.fromEntries([...new URLSearchParams(text)].slice(0, 30));
function record(value: unknown) {
  const out: Record<string, string> = {};
  if (value && typeof value === "object") for (const [name, item] of Object.entries(value).slice(0, 20)) if (/^[\w.-]{1,40}$/.test(name) && typeof item === "string" && item.length <= 400) out[name] = item;
  return out;
}

export function seasonThree(app: Express, post: (path: string, handler: RequestHandler) => void, getSession: (req: Request) => repo.Session) {
  const campaignOf = (req: Request) => repo.campaign(getSession(req));
  app.get("/api/season3", (req, res) => res.json(overview(campaignOf(req))));
  app.get("/api/season3/notebook", (req, res) => res.json({ notes: notebook(campaignOf(req)) }));
  app.get("/api/season3/levels/:n", (req, res) => {
    const c = campaignOf(req),
      map = s3Store.allProgress(c),
      n = levelNumber(req, c, map);
    res.json(levelView(c, n, map.get(n) ?? { hints: 0, commands: 0 }));
  });
  /** El navegador del juego entrega aquí cada petición; el portal responde sin abrir ninguna conexión. */
  post("/api/season3/levels/:n/request", (req, res) => {
    const c = campaignOf(req),
      map = s3Store.allProgress(c),
      n = levelNumber(req, c, map),
      { method, url, body, times } = req.body ?? {};
    requireValue(["GET", "POST", "PUT", "DELETE", "PATCH"].includes(method), "Método no admitido.");
    requireValue(typeof url === "string" && url.startsWith("/") && url.length <= 600, "La dirección debe empezar por / y pertenecer al portal de práctica.");
    requireValue(body === undefined || (typeof body === "string" && body.length <= 3000), "Cuerpo demasiado largo.");
    const count = Number.isInteger(times) && times >= 1 && times <= 5 ? times : 1,
      cut = url.indexOf("?"),
      request: WebRequest = { method, path: safeDecode(cut < 0 ? url : url.slice(0, cut)).slice(0, 300), query: cut < 0 ? {} : pairs(url.slice(cut + 1)), body: pairs(body ?? ""), cookies: record(req.body?.cookies) };
    const site = siteOf(c, n),
      responses = count === 1 ? [site.handle(request)] : site.batch(Array.from({ length: count }, () => request));
    writeRuntime(3,c,n,site.snapshot());
    const jar={...request.cookies};
    for(const response of responses) for(const [name,value] of Object.entries(response.setCookies)) value===null ? delete jar[name] : jar[name]=value;
    const previous=readRuntime<any>(30,c,n);
    const last=responses.at(-1)!;
    writeRuntime(30,c,n,{cookies:jar,url, response:last, log:[...(previous?.log ?? []),...responses.map(response=>({method,url,body:body ?? "",status:response.status,headers:response.headers,response:response.body,cookies:Object.entries(request.cookies).map(([k,v])=>k+'='+v).join('; ')}))].slice(-60)});
    const prevState = map.get(n) ?? { hints: 0, commands: 0 };
    const status = site.status();
    let nextState = prevState;
    if (!prevState.completedAt) {
      nextState = {
        ...prevState,
        commands: prevState.commands + count,
        ...(status.done ? { completedAt: new Date().toISOString() } : {}),
      };
      store(c, n, nextState);
      map.set(n, nextState);
    }
    res.json({ responses, level: levelView(c, n, nextState), overview: overview(c, map) });
  });
  post("/api/season3/levels/:n/reset", (req, res) => {
    const c = campaignOf(req);
    const n=levelNumber(req,c);
    siteOf(c, n, true);
    writeRuntime(30,c,n,undefined);
    res.json({ ok: true });
  });
  post("/api/season3/levels/:n/hint", (req, res) => {
    const c = campaignOf(req),
      n = levelNumber(req, c),
      state = progress(c, n),
      hints = content().levels[n - 1].hints;
    requireValue(state.hints < hints.length, "Ya tienes todas las ayudas de este nivel.");
    store(c, n, { ...state, hints: state.hints + 1 });
    res.json({ hints: hints.slice(0, state.hints + 1), hintsLeft: hints.length - state.hints - 1 });
  });
  // Ruta antigua conservada para clientes previos: nunca acepta una clave como prueba.
  post("/api/season3/levels/:n/key",(req,res)=>{
    const c=campaignOf(req),n=levelNumber(req,c);
    requireValue(siteOf(c,n).status().done,"Repite la petición problemática y el uso normal después de aplicar el arreglo.",409);
    res.json({level:levelView(c,n),overview:overview(c)});
  });
  /** Gorra azul: elegir el arreglo. Se puede repetir; se guarda la última elección. */
  post("/api/season3/levels/:n/fix", (req, res) => {
    const c = campaignOf(req),
      n = levelNumber(req, c),
      state = progress(c, n),
      options = content().levels[n - 1].fix.options,
      choice = Number(req.body?.choice);
    requireValue(siteOf(c,n).status().proof || !!state.completedAt, "Primero demuestra el problema en el portal; después podrás probar una corrección.", 409);
    requireValue(Number.isInteger(choice) && choice >= 0 && choice < options.length, "Elige una de las opciones.");
    const site=siteOf(c,n);
    site.patch(options[choice].ok ? 'correct' : (options.filter((o:any)=>!o.ok).indexOf(options[choice])===0 ? 'filter' : 'cosmetic'));
    writeRuntime(3,c,n,site.snapshot());
    store(c, n, { ...state, fix: choice });
    res.json({ level: levelView(c, n) });
  });
  post('/api/season3/levels/:n/notes',(req,res)=>{
    const c=campaignOf(req),n=levelNumber(req,c),state=progress(c,n),notes:Record<string,string>={};
    for(const name of ['takeaway','cause','transfer']){const value=req.body?.[name]??'';requireValue(typeof value==='string'&&value.length<=400,'Cada nota admite hasta 400 caracteres.');notes[name]=value.trim();}
    store(c,n,{...state,...notes});res.json({level:levelView(c,n)});
  });
  post("/api/season3/curiosities", (req, res) => {
    const c = campaignOf(req),
      code = String(req.body?.code ?? "").trim().toLowerCase().replace(/^ct-/, "CT-");
    requireValue(CURIO_PATTERN.test(code), "Una curiosidad tiene esta forma: CT-, cuatro caracteres, guion y cuatro. Si empieza por UG- es la clave de un nivel y va en su formulario.");
    const hit = PORTAL_CURIOSITIES.find((id) => equalSecret(code, curiosityCode(c, id)));
    requireValue(!!hit, "Ese código no corresponde a ninguna curiosidad de tu partida. Cópialo entero.");
    const state = progress(c, 0);
    if (!state.found?.[hit!]) store(c, 0, { ...state, found: { ...state.found, [hit!]: new Date().toISOString() } });
    res.json({ curiosities: curiosities(c), found: hit });
  });
}
