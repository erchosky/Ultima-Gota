import type { Express, Request, RequestHandler } from "express";
import { createHmac } from "node:crypto";
import { HttpError, requireValue, equalSecret } from "../../shared/http.ts";
import { serviceKey } from "../../shared/runtime.ts";
import type { Campaign } from "../../shared/types.ts";
import { complete, execute, interrupt, openSession, promptOf, type Session } from "../terminal/network.ts";
import { resolvePath } from "../terminal/shell.ts";
import { scenarioFor, LEVELS, CURIOSITIES } from "../terminal/worlds.ts";
import * as repo from "./repository.ts";
import {readRuntime,writeRuntime,cacheRuntime} from "./local-runtime.ts";
import { createSeasonContentLoader, createSeasonStore, type BaseLevelProgress } from "./season-shared.ts";

/**
 * Temporada 2 · Fuera del navegador. El progreso vive en su propia tabla para no
 * alterar el formato de las campañas, las copias ni las exportaciones de la Temporada 1.
 * El nivel 0 de la tabla guarda las curiosidades encontradas.
 */
repo.db.exec(`CREATE TABLE IF NOT EXISTS season_two(
  campaign TEXT NOT NULL, generation INTEGER NOT NULL, level INTEGER NOT NULL, data TEXT NOT NULL,
  PRIMARY KEY(campaign, generation, level))`);
interface LevelProgress extends BaseLevelProgress {}
const ACTS = 4;
const content = createSeasonContentLoader(2, ACTS);
const s2Store = createSeasonStore<LevelProgress>("season_two");
const progress = (c: Campaign, level: number) => s2Store.progress(c, level);
const store = (c: Campaign, level: number, data: LevelProgress) => s2Store.store(c, level, data);
const activeLevel = (c: Campaign, map?: Map<number, LevelProgress>) => s2Store.activeLevel(c, LEVELS, map);
const curioReachable = (id: string, active: number) => CURIOSITIES[id] <= active;
const curiosities = (c: Campaign, map?: Map<number, LevelProgress>) =>
  s2Store.curiosities(content(), c, LEVELS, map, curioReachable);
const overview = (c: Campaign, map?: Map<number, LevelProgress>) =>
  s2Store.overview(content(), c, LEVELS, map, curioReachable);
const notebook = (c: Campaign) => s2Store.notebook(content(), c);
const KEY_PATTERN = /^UG-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}$/;
const CURIO_PATTERN = /^CT-[0-9a-f]{4}-[0-9a-f]{4}$/;
type Scope = Pick<Campaign, "id" | "generation">;
const secret = (c: Scope, what: string) => createHmac("sha256", serviceKey()).update(`season-two:${c.id}:${c.generation}:${what}`).digest("hex");

export function levelKey(c: Scope, level: number) {
  const hex = secret(c, String(level));
  return `UG-${hex.slice(0, 4)}-${hex.slice(4, 8)}-${hex.slice(8, 12)}`;
}
export function curiosityCode(c: Scope, id: string) {
  const hex = secret(c, "curiosidad:" + id);
  return `CT-${hex.slice(0, 4)}-${hex.slice(4, 8)}`;
}
const sessions = new Map<string, Session>();
function sessionFor(c: Campaign, level: number) {
  const id = `${c.id}:${c.generation}:${level}`;
  let session = sessions.get(id);
  if (!session) {
    const saved = readRuntime<Session>(2, c, level);
    session = saved ?? openSession(scenarioFor(level, levelKey(c, level), id, (curio) => curiosityCode(c, curio)));
    if (!saved) writeRuntime(2, c, level, session);
  }
  return cacheRuntime(sessions, id, session, 200);
}
interface DecisionField {
  name: string;
  label: string;
  value: string;
  placeholder?: string;
  choices?: string[];
}
/** Selecciones de datos del encargo, nunca redacciones. Las respuestas se calculan en servidor. */
function decisionFor(n: number, session: Session) {
  const m = session.stack[0].m, h = m.home;
  const fields: DecisionField[] = [];
  const field = (name: string, label: string, value: string, extra?: Pick<DecisionField, "placeholder" | "choices">) =>
    fields.push({ name, label, value, ...extra });
  let source = "";
  const seen = (s: string) => !!m.observed?.has(s);
  let observed = false;
  let observeHint = "Consulta primero la fuente en esta copia: una respuesta sin observación no demuestra el encargo.";

  if (n === 1) {
    source = h + "/bienvenida.txt";
    field("source", "Ruta de la nota que dejó Nico", source, { placeholder: "Ej.: /home/aprendiz/archivo.txt" });
    field("purpose", "¿La nota pide explorar, borrar o instalar?", "explorar", { placeholder: "explorar, borrar o instalar", choices: ["explorar", "borrar", "instalar"] });
  }
  if (n === 2) {
    source = h + "/documentos/proveedores/fruta/precios-otono.txt";
    field("source", "Ruta de la lista vigente para el pedido", source, { placeholder: "Ej.: /home/aprendiz/documentos/..." });
    field("price", "Precio de la pera en esa lista (€/kg)", m.files.get(source)!.content.match(/Pera\s+([\d,]+)/)![1], { placeholder: "Ej.: 0,62" });
  }
  if (n === 3) {
    source = h + "/soporte/.nota-noche";
    field("source", "Ruta del parte que faltaba", source, { placeholder: "Ej.: /home/aprendiz/soporte/..." });
    field("pending", "¿Qué material falta según el parte?", m.files.get(source)!.content.match(/se queda sin (\w+)/)![1], { placeholder: "Una palabra (del parte oculto)" });
  }
  if (n === 4) {
    source = "/srv/tienda/registros/pedidos.log";
    field("order", "Pedido que reclama Marta", "311", { placeholder: "Número del pedido" });
    field("charges", "Número de cobros de ese pedido", String(m.files.get(source)!.content.split("\n").filter((l) => l.includes("pedido=311 ") && l.includes("estado=cobrado")).length), { placeholder: "Solo el número de cobros" });
  }
  if (n === 5) {
    source = "/srv/tienda/copias/antiguas/2026-09/catalogo-septiembre.csv.bak";
    field("source", "Ruta de la copia que corresponde a septiembre", source, { placeholder: "Ej.: /srv/tienda/copias/..." });
    field("products", "Productos de ese catálogo", String(m.files.get(source)!.content.split("\n").filter((l) => /^\d+;/.test(l)).length), { placeholder: "Cantidad de productos" });
  }
  if (n === 6) {
    source = "/srv/tienda/privado/claves-proveedores.txt";
    field("source", "Ruta del archivo sensible que puedes leer", source, { placeholder: "Ej.: /srv/tienda/privado/..." });
    field("permission", "Permisos del archivo (sin el guion inicial de tipo)", m.files.get(source)!.mode, { placeholder: "Ej.: rw-r-----" });
    if (seen("@ls-l:/srv/tienda/privado") && !seen(source)) {
      observeHint = "Consulta primero abriendo el archivo sensible con cat para comprobar que tu cuenta de aprendiz de verdad puede leerlo.";
    }
  }
  if (n === 7) {
    source = "/srv/tienda/registros/accesos-fallidos.log";
    const counts: Record<string, number> = {};
    for (const line of m.files.get(source)!.content.split("\n")) {
      const ip = line.match(/origen=([\d.]+)/)?.[1];
      if (ip) counts[ip] = (counts[ip] ?? 0) + 1;
    }
    const winner = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
    const card = `/srv/tienda/registros/origenes/${winner[0]}.txt`;
    field("origin", "Origen con más intentos fallidos", winner[0], { placeholder: "Dirección IP del origen" });
    field("count", "Intentos de ese origen", String(winner[1]), { placeholder: "Número de intentos" });
    observed = seen(source) && seen(card);
    if (seen(source) && !seen(card)) {
      observeHint = "Consulta primero la ficha de ese origen en /srv/tienda/registros/origenes/: contar solo dice dónde mirar, no qué equipo es.";
    }
  }
  if (n === 9) {
    const p = [...(m.procs ?? [])].sort((a, b) => b.cpu - a.cpu)[0];
    source = p.cmd.split(" ").at(-1)!.replace(/[^/]+$/, "estado.txt");
    field("pid", "PID de la tarea que acapara el procesador", String(p.pid), { placeholder: "Número PID de ps aux" });
    field("source", "Ruta de su archivo de estado", source, { placeholder: "Ej.: /opt/almacen/.../estado.txt" });
  }
  if (n === 10) {
    source = h + "/servicios-previstos.txt";
    const host = session.net!.hosts.find((x) => x.ip === m.ip)!;
    const extra = Object.entries(host.ports).find(([p]) => !m.files.get(source)!.content.includes("Puerto " + p + " "))!;
    field("port", "Puerto que no figura en el inventario", extra[0], { placeholder: "Número de puerto" });
    field("bind", "Dirección en la que escucha ese servicio", extra[1].bind ?? "0.0.0.0", { placeholder: "Ej.: 127.0.0.1 o 0.0.0.0" });
    observed = seen(source) && (seen(`@http:${m.ip}:${extra[0]}:/`) || seen(`@http:127.0.0.1:${extra[0]}:/`));
    if (seen(source) && !observed) {
      observeHint = "Consulta primero la página del servicio que sobra con curl: ya viste la lista de Nico, falta comprobar qué despacha esa ventanilla.";
    }
  }
  if (n === 11) {
    source = m.env!.TIENDA_ENV_FILE;
    field("source", "Archivo de ajustes que carga este programa", source, { placeholder: "Ej.: /srv/tienda/.../.env" });
    field("mode", "Valor de TIENDA_MODO que explica el cartel", m.env!.TIENDA_MODO, { placeholder: "Valor exacto de TIENDA_MODO" });
  }
  if (n === 12) {
    const cron = "/etc/cron.d/tienda";
    const script = m.files.get(cron)!.content.match(/^10 3 .*? (\/opt\/\S+)/m)![1];
    source = m.files.get(script)!.content.match(/>> (\S+)/)![1];
    field("script", "Programa de la tarea de las 03:10", script, { placeholder: "Ej.: /opt/tareas/..." });
    field("source", "Registro que escribe ese programa", source, { placeholder: "Ej.: /var/log/tareas/..." });
    observed = seen(cron) && seen(script) && seen(source);
    if ((seen(cron) || seen(script)) && !observed) {
      observeHint = "Consulta primero en la terminal la tabla de /etc/cron.d, el guion de las 03:10 y su archivo de registro.";
    }
  }
  if (n === 13) {
    field("ip", "Dirección IP de tu equipo (sin /24)", m.ip!, { placeholder: "Ej.: 10.10.1.x" });
    field("gateway", "Puerta de enlace de esta copia", m.gateway!, { placeholder: "Ej.: 10.10.1.x" });
    observed = seen(`@http:${m.gateway}:80:/`);
    if (!observed) {
      observeHint = "Consulta primero la puerta de enlace con ip route y pide su página con curl para comprobar que responde.";
    }
  }
  if (n === 14) {
    source = h + "/inventario-red.txt";
    const inventory = m.files.get(source)!.content;
    const extra = session.net!.hosts.find((host) => !inventory.includes(host.ip.padEnd(13) + " "))!;
    field("origin", "Dirección del equipo que responde y no está apuntado", extra.ip, { placeholder: "Ej.: 10.10.1.x" });
    field("network", "Nombre de la red que ofrece ese equipo", "RADIO-SAM", { placeholder: "Nombre visible en su página" });
    observed = seen(source) && seen(`@http:${extra.ip}:80:/`);
    if (seen(source) && !observed) {
      observeHint = "Consulta primero con curl la página del aparato que responde en la red y no aparece en el inventario.";
    }
  }
  if (n === 15) {
    source = "/etc/hosts";
    const actual = session.net!.dns!["fotos.tienda.lan"];
    field("old", "Dirección antigua de fotos en el archivo local", m.files.get(source)!.content.match(/(10\.10\.1\.\d+) fotos /)![1], { placeholder: "IP que aparece en /etc/hosts" });
    field("current", "Dirección actual del servidor de fotos", actual, { placeholder: "IP que devuelve nslookup" });
    observed = seen(source) && seen(`@http:${actual}:80:/`);
    if (seen(source) && !observed) {
      observeHint = "Consulta primero con curl la dirección actual del servidor de fotos que devuelve nslookup.";
    }
  }
  if (n === 16) {
    const host = session.net!.hosts.find((h) => h.names?.includes("almacen.tienda.lan"))!;
    const port = Object.keys(host.ports).find((p) => Number(p) >= 20000)!;
    field("port", "Puerto del diagnóstico que no salía en el escaneo habitual", port, { placeholder: "Número de puerto alto" });
    field("access", "¿El servicio exige contraseña? (sí/no)", "no", { placeholder: "sí o no", choices: ["sí", "no"] });
    observed = seen(`@banner:${host.ip}:${port}`);
    if (!observed) {
      observeHint = "Consulta primero el servicio del puerto alto conectándote con nc para ver su cartel y si pide contraseña.";
    }
  }
  return fields.length
    ? {
        fields,
        observed: observed || (!!source && seen(source) && ![7, 10, 12, 14, 15].includes(n)),
        observeHint,
      }
    : undefined;
}
function formatObserved(entry: string) {
  if (entry.startsWith("@http:")) {
    const [, ip, port, ...rest] = entry.split(":");
    const path = rest.join(":") || "/";
    return `consulta web a http://${ip}${port === "80" ? "" : ":" + port}${path}`;
  }
  if (entry.startsWith("@banner:")) {
    const [, ip, port] = entry.split(":");
    return `cartel del servicio en ${ip}:${port}`;
  }
  if (entry.startsWith("@ls-l:")) {
    return `permisos listados en ${entry.slice(6)}`;
  }
  return entry;
}
function effectProof(n:number,session:Session) {
  const m=session.stack.at(-1)!.m,seen=(path:string)=>!!m.observed?.has(path);
  if(n===18 || n===19) return [...m.files].some(([path,file])=>seen(path) && (n===18 ? /cliente;calle;telefono/.test(file.content):/Gestoría Carmen · Factura/.test(file.content)));
  if(n===20){const host=session.net!.hosts.find(h=>h.names?.includes('etiquetas.tienda.lan'))!;return seen(`@http:${host.ip}:80:/admin`);}
  if(n===21)return m.hostname==='almacen' && m.user==='sam' && [...m.files].some(([path,file])=>seen(path)&&path.endsWith('/avisos/para-mara.txt'));
  if(n===22)return m.hostname==='contapasos' && m.user==='mantenimiento' && [...m.files].some(([path,file])=>seen(path)&&path.endsWith('/.envios/ultimo-envio.log'));
  return false;
}
function levelNumber(req: Request, c: Campaign, map?: Map<number, LevelProgress>) {
  const n = Number(req.params.n);
  requireValue(Number.isInteger(n) && n >= 1 && n <= LEVELS, "Ese nivel no existe en esta temporada.", 404);
  requireValue(n <= activeLevel(c, map), "Ese nivel sigue cerrado. Resuelve antes el anterior.", 403);
  return n;
}
const voiced = (hint: unknown) => (typeof hint === "string" ? { who: "", text: hint } : hint);
function levelView(c: Campaign, n: number, preloadedState?: LevelProgress) {
  const { levels, acts } = content(),
    level = levels[n - 1],
    act = acts.find((item) => n >= item.from && n <= item.to)!,
    state = preloadedState ?? progress(c, n),
    session = sessionFor(c, n),
    done = !!state.completedAt;

  return {
    effect: n>=18,
    decision: decisionFor(n,session)?.fields.map(({name,label,placeholder,choices})=>({name,label,placeholder,choices})),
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
    hints: level.hints.slice(0, state.hints).map(voiced),
    hintsLeft: level.hints.length - state.hints,
    prompt: promptOf(session),
    secret: !!session.pending && session.pending.kind !== "ftp-user",
    resume: state.commands ? {observation: `Sigues en ${session.stack.at(-1)!.m.hostname}, carpeta ${session.stack.at(-1)!.cwd}.${session.pending?" Hay una pregunta pendiente en la terminal.":session.remote?" La conexión de archivos sigue abierta.":""} Última fuente consultada: ${(() => { const last = [...(session.stack.at(-1)!.m.observed ?? [])].at(-1); return last ? formatObserved(last) : "todavía no hay una lectura de archivo"; })()}.`, next: level.mission} : undefined,
    home: session.stack[0].m.home,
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

export function seasonTwo(
  app: Express,
  post: (path: string, handler: RequestHandler) => void,
  getSession: (req: Request) => repo.Session,
) {
  const campaignOf = (req: Request) => repo.campaign(getSession(req));
  app.get("/api/season2", (req, res) => res.json(overview(campaignOf(req))));
  app.get("/api/season2/notebook", (req, res) => res.json({ notes: notebook(campaignOf(req)) }));
  app.get("/api/season2/levels/:n", (req, res) => {
    const c = campaignOf(req),
      map = s2Store.allProgress(c),
      n = levelNumber(req, c, map);
    res.json(levelView(c, n, map.get(n) ?? { hints: 0, commands: 0 }));
  });
  post("/api/season2/levels/:n/exec", (req, res) => {
    const c = campaignOf(req),
      map = s2Store.allProgress(c),
      n = levelNumber(req, c, map),
      { line } = req.body ?? {};
    requireValue(typeof line === "string" && line.length <= 500, "Escribe una orden más corta.");
    const session = sessionFor(c, n),
      result = req.body?.interrupt === true ? interrupt(session) : execute(session, line);
    writeRuntime(2,c,n,session);
    let state = map.get(n) ?? { hints: 0, commands: 0 };
    if (line.trim() && !state.completedAt) {
      state = { ...state, commands: state.commands + 1, completedAt: effectProof(n, session) ? new Date().toISOString() : undefined };
      store(c, n, state);
      map.set(n, state);
    }
    res.json({...result,level:levelView(c,n,state),overview:overview(c,map)});
  });
  post("/api/season2/levels/:n/complete", (req, res) => {
    const c = campaignOf(req),
      n = levelNumber(req, c),
      { partial, first } = req.body ?? {};
    requireValue(typeof partial === "string" && partial.length <= 200, "Texto demasiado largo.");
    res.json({ options: complete(sessionFor(c, n), partial, !!first).slice(0, 40) });
  });
  post("/api/season2/levels/:n/hint", (req, res) => {
    const c = campaignOf(req),
      n = levelNumber(req, c),
      state = progress(c, n),
      hints = content().levels[n - 1].hints;
    requireValue(state.hints < hints.length, "Ya tienes todas las pistas de este nivel.");
    store(c, n, { ...state, hints: state.hints + 1 });
    res.json({ hints: hints.slice(0, state.hints + 1).map(voiced), hintsLeft: hints.length - state.hints - 1 });
  });
  post('/api/season2/levels/:n/decision',(req,res)=>{
    const c=campaignOf(req),map=s2Store.allProgress(c),n=levelNumber(req,c,map),session=sessionFor(c,n),decision=decisionFor(n,session);
    requireValue(decision,'Este nivel se cierra con el dato de su herramienta.',400);
    const answer=req.body?.answer;
    requireValue(answer && typeof answer==='object' && !Array.isArray(answer),'Selecciona los datos del encargo.');
    requireValue(decision.observed,decision.observeHint,409);
    const extraPort=decision.fields.find((f)=>f.name==='port')?.value;
    const normalize=(v:string,name:string)=>{
      const trimmed=v.trim();
      if(name==='source') return n<=3&&!trimmed.startsWith('/')?resolvePath(session.stack[0].m,session.stack[0].m.home,trimmed):trimmed;
      if(name==='price') return trimmed.replace(/\s*€(?:\/kg)?$/i,'').trim().replace('.',',');
      if(name==='permission') return trimmed.length===10&&trimmed.startsWith('-')?trimmed.slice(1):trimmed;
      if(name==='origin'&&n===7) return trimmed.replace(/^origen=/i,'').trim();
      if(name==='port') return trimmed.replace(/^:/,'').trim();
      if(name==='bind'&&extraPort&&trimmed.endsWith(':'+extraPort)) return trimmed.slice(0,-(extraPort.length+1));
      if(name==='mode') return trimmed.replace(/^TIENDA_MODO=/i,'').replace(/^["']|["']$/g,'').trim().toLowerCase();
      if(name==='ip') return trimmed.replace(/\/24$/,'').trim();
      if(name==='network') return trimmed.replace(/^[«"']+|[»"']+$/g,'').trim().toLowerCase();
      if(name==='access') return trimmed.toLowerCase()==='si'?'sí':trimmed.toLowerCase();
      if(name==='charges'||name==='products') return trimmed.replace(/\s+(?:cobros?|productos?)$/i,'').trim();
      if(['purpose','pending'].includes(name)) return trimmed.toLowerCase();
      return trimmed;
    };
    const missing=decision.fields.filter(f=>typeof answer[f.name]!=='string' || answer[f.name].length>300 || normalize(answer[f.name],f.name)!==normalize(f.value,f.name));
    requireValue(!missing.length, 'Vuelve a contrastar estos datos con lo que has observado: '+missing.map(f=>f.label).join('; ')+'.');
    const prev=map.get(n)??{hints:0,commands:0},state={...prev,completedAt:prev.completedAt??new Date().toISOString()};
    store(c,n,state);
    map.set(n,state);
    res.json({level:levelView(c,n,state),overview:overview(c,map)});
  });
  post("/api/season2/levels/:n/key", (req, res) => {
    const c = campaignOf(req),
      map = s2Store.allProgress(c),
      n = levelNumber(req, c, map),
      prev = map.get(n) ?? { hints: 0, commands: 0 },
      raw = String(req.body?.key ?? "").trim(),
      key = raw.toLowerCase().replace(/^ug-/, "UG-"),
      note = (name: string) => String(req.body?.[name] ?? "").trim(),
      takeaway = note("takeaway"),
      cause = note("cause"),
      transfer = note("transfer");
    requireValue(n<18 && !decisionFor(n,sessionFor(c,n)),"Este encargo se cierra contrastando sus datos; la clave por sí sola no lo demuestra.",409);
    const fields: Record<string, string> = {};
    if (/^ct-/i.test(raw))
      fields.key = "Eso es una curiosidad (empieza por CT-), no la clave del nivel. Apúntala en «Curiosidades de trastienda» y sigue buscando la que empieza por UG-.";
    else if (!KEY_PATTERN.test(key))
      fields.key = "Una clave tiene esta forma: UG-, cuatro caracteres, guion, cuatro, guion y cuatro. Cópiala entera desde la terminal.";
    else if (!equalSecret(key, levelKey(c, n)))
      fields.key = "Esa clave tiene buena forma, pero no es la de este nivel en tu partida. Puede ser un señuelo: comprueba que sale del sitio exacto que pide el encargo.";
    /* Las notas son para quien juega: se guardan si las escribe, pero nunca impiden avanzar. */
    if (takeaway.length > 400) fields.takeaway = "Esta nota es corta: como mucho 400 caracteres.";
    if (cause.length > 400) fields.cause = "Esta nota es corta: como mucho 400 caracteres.";
    if (transfer.length > 400) fields.transfer = "Esta nota es corta: como mucho 400 caracteres.";
    if (Object.keys(fields).length)
      throw new HttpError(400, "Todavía no. Revisa lo señalado y vuelve a intentarlo.", fields);
    let state = prev;
    if (!prev.completedAt) {
      state = { ...prev, completedAt: new Date().toISOString(), takeaway: takeaway || undefined, cause: cause || undefined, transfer: transfer || undefined };
      store(c, n, state);
      map.set(n, state);
    }
    res.json({ level: levelView(c, n, state), overview: overview(c, map) });
  });
  post('/api/season2/levels/:n/notes',(req,res)=>{
    const c=campaignOf(req),n=levelNumber(req,c),state=progress(c,n),notes:Record<string,string>={};
    for(const name of ['takeaway','cause','transfer']){const value=req.body?.[name]??'';requireValue(typeof value==='string'&&value.length<=400,'Cada nota admite hasta 400 caracteres.');notes[name]=value.trim();}
    store(c,n,{...state,...notes});res.json({level:levelView(c,n)});
  });
  post("/api/season2/curiosities", (req, res) => {
    const c = campaignOf(req),
      code = String(req.body?.code ?? "").trim().toLowerCase().replace(/^ct-/, "CT-");
    requireValue(CURIO_PATTERN.test(code), "Una curiosidad tiene esta forma: CT-, cuatro caracteres, guion y cuatro. Si empieza por UG- es la clave de un nivel y va en su formulario.");
    const hit = Object.keys(CURIOSITIES).find((id) => equalSecret(code, curiosityCode(c, id)));
    requireValue(!!hit, "Ese código no corresponde a ninguna curiosidad de tu partida. Cópialo entero desde la terminal.");
    const state = progress(c, 0);
    if (!state.found?.[hit!]) store(c, 0, { ...state, found: { ...state.found, [hit!]: new Date().toISOString() } });
    res.json({ curiosities: curiosities(c), found: hit });
  });
}
