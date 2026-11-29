import { contentFile } from "../../shared/content-cache.ts";
import { fixtures, sign, digest, euros, BARS, COPIES, PRODUCTS, type Fixtures } from "./world.ts";
import { traffic, CLOCK, DAY, noticeId, type Ev, type World } from "./traffic.ts";

type HideField = "action" | "origin" | "source" | "account";
export interface ViewState { account: string; source: string; text: string; days: number; normalize: boolean; group: "none" | "origin" | "account"; hide: { field: HideField; value: string }[] }
interface Measure { on: boolean; values: Record<string, string> }
interface Snapshot { view: ViewState; opened: string[]; checks: string[]; answers: Record<string, string>; measures: Record<string, Measure>; sent: { kind: string; accepted: boolean }[]; last: string }
export type Action =
  | { kind: "view"; view: ViewState }
  | { kind: "open"; what: "event" | "doc" | "mail"; id: string }
  | { kind: "answer"; answers: Record<string, string> }
  | { kind: "measure"; id: string; on: boolean; values?: Record<string, string> }
  | { kind: "run"; id: string };
interface Row { id: string; kind: "choice" | "choices" | "event" | "events"; options: string[] }
interface MeasureDef { id: string; fields?: Record<string, string[]> }
interface Notice { firma: string; order: number; at: number; claims: boolean; seen: boolean }

const REPAIR = [12, 13, 15, 16, 17, 18, 19, 20, 21, 22];
const NEEDS: Record<number, string[]> = {
  1: ["filtro-tere"], 2: ["busca-pedido"], 3: ["desorden", "normalizado"], 4: ["doc-hoja-ruta"], 6: ["historial"], 7: ["agrupado"], 9: ["filtro-instalador"],
  11: ["mail-merceria"], 14: [...COPIES.map((id) => "resumen-" + id), "doc-parte"], 20: ["doc-contrato", "doc-peticion-dani"], 22: ["doc-registro-wifi", "mail-arturo-urgente"],
};
const EXTRA: Record<number, string> = { 11: "llamada", 12: "prueba-aceptada", 21: "antigua-comprobada" };
const NAMES = ["lun", "mar", "mié", "jue", "vie", "sáb", "dom"];
const two = (n: number) => String(n).padStart(2, "0");
const emptyView = (): ViewState => ({ account: "", source: "", text: "", days: 1, normalize: false, group: "none", hide: [] });
type Names = Record<"messages" | "rows" | "options" | "measures" | "fields" | "runs" | "docs" | "files", Record<string, string>>;

/** Visor, mesa de medidas y estado de la tienda. Todo es un modelo en memoria: no abre conexiones ni ejecuta adjuntos. */
export class GuardiaLab {
  readonly f: Fixtures;
  private s: Snapshot;
  private w!: World;
  constructor(readonly level: number, seed: string, private curiosity: (id: string) => string, saved?: Snapshot) {
    this.f = fixtures(seed);
    this.s = saved ?? { view: emptyView(), opened: [], checks: [], answers: {}, measures: {}, sent: [], last: "" };
    this.refresh();
  }
  private refresh() { this.w = traffic(this.level, this.f, this.curiosity, { sent: this.s.sent, done: this.has("hecho") }); }
  private names() { return contentFile<Names>("content/es/season-6/runtime.json"); }
  private text(id: string, values: Record<string, unknown> = {}) {
    const template = this.names().messages[id] ?? id;
    return template.replace(/\{\{(\w+)\}\}/g, (token, key) => String(values[key] ?? token));
  }
  snapshot() { return structuredClone(this.s); }
  private mark(id: string) { if (!this.has(id)) this.s.checks.push(id); }
  private unmark(...ids: string[]) { this.s.checks = this.s.checks.filter((id) => !ids.includes(id)); }
  private has(id: string) { return this.s.checks.includes(id); }
  private tagged(tag: string) { return this.w.events.filter((e) => e.tag === tag); }
  private on(id: string) { return !!this.s.measures[id]?.on; }
  private val(id: string, field: string) { return this.s.measures[id]?.on ? this.s.measures[id].values[field] : undefined; }

  // ── Horas ────────────────────────────────────────────────────────────────
  private wall(e: Ev) { return e.at + (this.s.view.normalize || CLOCK[e.source] === "local" ? 3600 : 0); }
  private label(wall: number) {
    const day = Math.floor(wall / DAY), ago = Math.floor((this.w.now + 3600) / DAY) - day, t = wall - day * DAY;
    const name = ago > 400 ? `hace ${Math.round(ago / 365)} años` : ago > 6 ? `hace ${ago} días` : NAMES[((day % 7) + 7) % 7];
    return [name, `${two(Math.floor(t / 3600))}:${two(Math.floor(t / 60) % 60)}:${two(t % 60)}`];
  }
  private stamp(e: Ev) { return this.label(this.wall(e)).join(" "); }
  /** El dato original conserva el reloj de su fuente aunque el visor esté mostrando todo en la misma hora. */
  private raw(e: Ev) {
    const utc = CLOCK[e.source] === "utc", [day, hour] = this.label(e.at + (utc ? 0 : 3600));
    const when = utc ? `ts=${day.replace(/ /g, "_")}T${hour}Z · hora universal` : `hora=${day} ${hour} · reloj del equipo, hora local`;
    return [when, `fuente=${e.source}`, `cuenta=${e.account}`, `origen=${e.origin}`, `accion="${e.action}"`, `resultado="${e.result}"`, ...e.extra].join("\n");
  }

  // ── Visor ────────────────────────────────────────────────────────────────
  private inPeriod(e: Ev) {
    const { days } = this.s.view;
    return days === 0 || Math.floor((e.at + 3600) / DAY) >= Math.floor((this.w.now + 3600) / DAY) - (days - 1);
  }
  private hiddenBy(e: Ev) { return this.s.view.hide.some((rule) => e[rule.field] === rule.value); }
  private filtered() {
    const v = this.s.view, needle = v.text.trim().toLowerCase();
    return this.w.events.filter((e) => this.inPeriod(e) && (!v.account || e.account === v.account) && (!v.source || e.source === v.source) &&
      (!needle || [e.action, e.account, e.origin, e.result].some((part) => part.toLowerCase().includes(needle))));
  }
  private visible() { return this.filtered().filter((e) => !this.hiddenBy(e)).sort((a, b) => this.wall(a) - this.wall(b) || a.id.localeCompare(b.id)); }
  private line(e: Ev) { return { id: e.id, source: e.source, time: this.stamp(e), account: e.account, origin: e.origin, action: e.action, result: e.result, opened: this.s.opened.includes(e.id) }; }
  private origins() { return [...new Set([this.f.slow, this.f.tere, this.f.bruno, ...this.f.bars])].sort(); }

  // ── Preguntas del encargo ────────────────────────────────────────────────
  private rows(): Row[] {
    const f = this.f, row = (id: string, ...options: (string | number)[]): Row => ({ id, kind: "choice", options: options.map(String) });
    const ev = (...ids: string[]): Row[] => ids.map((id) => ({ id, kind: "event", options: [] }));
    const numbers = (...values: number[]) => [...new Set(values)].sort((a, b) => a - b);
    switch (this.level) {
      case 1: {
        const e = this.tagged("tere-pedido")[0], values = [e.account, this.stamp(e), e.action, e.result, e.source, e.origin].sort();
        return [...ev("linea"), ...["quien", "cuando", "que", "como", "donde"].map((id) => row(id, ...values))];
      }
      case 2: return ev("paso-1", "paso-2", "paso-3", "paso-4", "paso-5");
      case 3: return [row("reloj-portal", "universal", "local"), row("reloj-almacen", "universal", "local"), row("reloj-reparto", "universal", "local"), row("diferencia", "cero", "una-hora", "dos-horas")];
      case 4: return [...ev("cambio"), row("quien-cambio", "pda-javi", "soporte-vera", "cuenta-tere", "desconocido"), row("otra-sesion", "si", "no"), row("causa", "averia", "despiste", "indebida")];
      case 5: return ev("otro");
      case 6: return [row("clase", "usuario", "ataque", "averia"), row("origen-serie", "habitual", "nuevo"), row("ritmo-serie", "irregular", "reloj"), ...ev("vuelve")];
      case 7: return [row("origen-lento", ...this.origins()), row("cuentas-lento", ...numbers(1, 5, f.slowAccounts - 2, f.slowAccounts, f.slowAccounts + 3)), row("ritmo-lento", 8, 9, 10, 11, 12)];
      case 8: return [{ id: "intentos", kind: "events", options: [] }, row("exito", "ninguno", "alguno"), row("objetivo", "cuentas", "cupones", "pedidos")];
      case 9: return [row("sitio", "impresora", "lector", "disco", "pc-carmen", "portal"), row("estado-cuenta", "activa", "cerrada"), ...ev("ultimo"), row("pista", "cierta", "falsa", "sin-comprobar")];
      case 10: { const total = this.tagged("factura-denegada").length; return [row("intentos-total", ...numbers(2, total - 2, total, total + 2)), row("conseguidos", ...numbers(0, 1, 2, total)), row("campo", "resultado", "hora", "origen", "cuenta"), row("origen-facturas", ...this.origins()), row("dicho", "cierto", "hinchado", "falso")]; }
      case 11: return [row("falso", ...this.w.mails), { id: "senales", kind: "choices", options: ["dominio", "respuesta", "enlace", "iva", "prisa", "madrugada", "saludo", "adjunto"] }];
      case 12: return [...ev("firmado", "sin-firma"), row("aceptados", "los-dos", "solo-firmado", "ninguno")];
      case 13: return ev("original", "copia");
      case 14: return [row("alterada", ...COPIES), row("referencia", "papel", "lado"), row("anoche", "buena", "mala", "sin-saber")];
      case 16: return [row("cuenta-intrusa", ...BARS), row("hizo", "catalogo", "pedido", "datos", "facturas")];
      case 18: return [row("causa", "averia", "despiste", "indebida")];
      case 19: return [row("escapa", "origenes-distintos", "cinco-seguidos", "nada")];
      case 20: return [row("envia", "etiquetas", "clientes", "nada"), row("abre", "solo-lector", "lector-obrador", "toda-tienda")];
      case 21: return [...ev("barrido", "comillas", "cupon", "fabrica", "antigua"), row("correo-falso", ...this.w.mails), row("abierta", "barrido", "comillas", "cupon", "fabrica", "antigua", "ninguna"), row("quien-aviso", "dani", "sam", "todavia-no")];
      case 22: return [...ev("aviso", "cierre"), row("dueno", "dani", "sam", "javi", "vera", "desconocido"), row("hechos", "solo-aviso", "solo-cierre", "los-dos", "ninguno")];
      default: return [];
    }
  }
  /** Las respuestas correctas se calculan aquí y nunca salen en la vista. */
  private expected(): Record<string, string> {
    const f = this.f, id = (tag: string) => this.tagged(tag)[0]?.id ?? "";
    switch (this.level) {
      case 1: { const e = this.tagged("tere-pedido")[0]; return { linea: e.id, quien: e.account, cuando: this.stamp(e), que: e.action, como: e.result, donde: e.source }; }
      case 2: return { "paso-1": id("alba-creado"), "paso-2": id("alba-pagado"), "paso-3": id("alba-etiqueta"), "paso-4": id("alba-recogido"), "paso-5": id("alba-entregado") };
      case 3: return { "reloj-portal": "universal", "reloj-almacen": "local", "reloj-reparto": "local", diferencia: "una-hora" };
      case 4: return { cambio: id("cambio"), "quien-cambio": "pda-javi", "otra-sesion": "no", causa: "despiste" };
      case 5: return { otro: id("mant-login") };
      case 6: return { clase: "usuario", "origen-serie": "habitual", "ritmo-serie": "irregular", vuelve: id("bruno-vuelve") };
      case 7: return { "origen-lento": f.slow, "cuentas-lento": String(f.slowAccounts), "ritmo-lento": String(f.slowEvery) };
      case 8: return { intentos: this.tagged("inyeccion").map((e) => e.id).sort().join(","), exito: "ninguno", objetivo: ["cuentas", "cupones", "pedidos"][f.union] };
      case 9: return { sitio: "disco", "estado-cuenta": "activa", ultimo: id("antigua-uso"), pista: "cierta" };
      case 10: return { "intentos-total": String(this.tagged("factura-denegada").length), conseguidos: "0", campo: "resultado", "origen-facturas": f.slow, dicho: "hinchado" };
      case 11: return { falso: "merceria", senales: this.signals().join(",") };
      case 12: return { firmado: this.s.answers.firmado, "sin-firma": this.s.answers["sin-firma"], aceptados: "los-dos" };
      case 13: return { original: id("aviso-ayer"), copia: id("aviso-copia") || "pendiente" };
      case 14: return { alterada: COPIES[f.badCopy], referencia: "papel", anoche: "buena" };
      case 16: return { "cuenta-intrusa": f.victim, hizo: "catalogo" };
      case 18: return { causa: "despiste" };
      case 19: return { escapa: "origenes-distintos" };
      case 20: return { envia: "etiquetas", abre: "lector-obrador" };
      case 21: return { barrido: id("e-barrido"), comillas: id("e-comillas"), cupon: id("e-cupon"), fabrica: id("e-fabrica"), antigua: id("e-antigua"), "correo-falso": "paquete", abierta: "antigua", "quien-aviso": "todavia-no" };
      case 22: return { aviso: id("mensaje-dani"), cierre: id("cierre"), dueno: "dani", hechos: "los-dos" };
      default: return {};
    }
  }
  private signals() { return ["dominio", "iva", "prisa", ...(this.f.mail !== 2 ? ["respuesta"] : []), ...(this.f.mail !== 1 ? ["enlace"] : [])].sort(); }
  private matches(answers: Record<string, string>) {
    const expected = this.expected(), wrong: string[] = [];
    for (const row of this.rows()) {
      const given = answers[row.id] ?? "";
      let ok = given === expected[row.id];
      if (row.kind === "events") ok = given.split(",").filter(Boolean).sort().join(",") === expected[row.id];
      if (row.id === "senales") { const picked = given.split(",").filter(Boolean), real = this.signals(); ok = picked.length >= 3 && picked.every((item) => real.includes(item)); }
      if (this.level === 12 && row.kind === "event") { const tag = this.w.events.find((e) => e.id === given)?.tag; ok = row.id === "firmado" ? tag === "aviso-firmado" : tag === "aviso-sin-firma" || tag === "prueba"; }
      if (row.kind !== "choice" && row.kind !== "choices") ok &&= given.split(",").every((item) => this.s.opened.includes(item));
      if (!ok) wrong.push(row.id);
    }
    return wrong;
  }
  private submit(answers: Record<string, string>) {
    this.s.answers = { ...answers };
    this.unmark("respuestas");
    const missing = (NEEDS[this.level] ?? []).filter((id) => !this.has(id));
    const wrong = this.matches(answers);
    if (this.level === 5) {
      const noise = this.tagged("ruido"), rest = this.w.events.filter((e) => e.tag !== "ruido");
      if (!noise.every((e) => this.hiddenBy(e))) return this.text("ruido-sigue-a-la-vista");
      if (rest.some((e) => this.hiddenBy(e))) return this.text("has-apartado-de-mas", { p0: rest.filter((e) => this.hiddenBy(e)).length });
    }
    if (wrong.length) return this.text("revisa-estas-respuestas", { p0: wrong.slice(0, 3).map((id) => this.names().rows[id] ?? id).join(" · ") });
    if (missing.length) return this.text("falta-mirar-antes", { p0: this.text("necesita-" + missing[0]) });
    this.mark("respuestas");
    return this.text("respuestas-comprobadas");
  }

  // ── Mesa de medidas ──────────────────────────────────────────────────────
  private measureDefs(): MeasureDef[] {
    const f = this.f, m = (id: string, fields?: Record<string, (string | number)[]>): MeasureDef => ({ id, fields: fields && Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, v.map(String)])) });
    switch (this.level) {
      case 12: return [m("exigir-firma"), m("solo-origen"), m("sin-avisos")];
      case 13: return [m("unico"), m("cambiar-clave"), m("solo-horario")];
      case 15: return [m("bloquear-origen", { origen: this.origins() }), m("bloquear-rango", { rango: [...new Set(this.origins().map((ip) => ip.split(".").slice(0, 3).join(".") + ".0/24"))] }), m("cerrar-portal")];
      case 16: return [m("cambiar-clave-cuenta", { cuenta: BARS }), m("cerrar-sesiones", { cuenta: [...BARS, "todas"] }), m("borrar-cuenta", { cuenta: BARS })];
      case 17: return [m("regla-paso", { desde: ["obrador", "web", "fotos", "trastienda"], hacia: ["disco", "pc-carmen", "facturas", "multifuncion"], puerto: [21, 22, 80, 445, f.copyPort].sort((a, b) => a - b) }), m("cerrar-resto")];
      case 18: return [m("restaurar", { copia: COPIES, alcance: ["todo", "solo-precios", "solo-pedidos"] })];
      case 19: return [m("regla-aviso", { agrupar: ["cuenta", "origen"], contar: ["fallos", "distintos"], umbral: [1, 2, 3, 5, 8], ventana: ["diez-minutos", "una-hora", "un-dia"] })];
      case 20: return [m("alerta-impresora", { decision: ["retirar", "mantener", "mantener-pedir"] }), m("acceso-arturo", { alcance: ["admin", "acotado", "ninguno"] }), m("excepcion-dani", { alcance: ["ancha", "solo-lector", "ninguna"] })];
      case 21: return [m("cerrar-antigua"), m("cerrar-portal"), m("cortar-wifi")];
      case 22: return [m("turno-dani", { decision: ["mantener", "retirar"] }), m("lector-dani", { decision: ["mantener", "retirar"] }), m("acceso-arturo", { alcance: ["admin", "acotado", "ninguno"] })];
      default: return [];
    }
  }
  private measure(id: string, on: boolean, values: Record<string, string> = {}) {
    const def = this.measureDefs().find((item) => item.id === id);
    if (!def) return this.text("medida-no-disponible");
    if (on) for (const [field, options] of Object.entries(def.fields ?? {})) if (!options.includes(values[field])) return this.text("medida-incompleta");
    this.s.measures[id] = { on, values: on ? Object.fromEntries(Object.keys(def.fields ?? {}).map((field) => [field, values[field]])) : {} };
    // Cambiar una medida invalida las dos comprobaciones anteriores: hay que repetirlas.
    this.unmark("bloqueado", "legitimo");
    if (this.level === 21 && id === "cerrar-antigua" && on) { this.mark("antigua-comprobada"); return this.text("la-cuenta-ya-estaba-cerrada", { p0: this.stamp(this.tagged("cierre")[0]) }); }
    return on ? this.text("medida-aplicada") : this.text("medida-deshecha");
  }
  /** El portal decide de verdad si acepta un aviso: firma calculada con la clave compartida, repetición y hora. */
  private accept(n: Notice) {
    const f = this.f, valid = n.firma === sign(this.on("cambiar-clave") ? f.newKey : f.key, noticeId(f, n.order), n.order, n.at);
    if (this.level === 12) return !this.on("sin-avisos") && (!this.on("exigir-firma") || valid) && (!this.on("solo-origen") || n.claims);
    const hour = Math.floor(((this.w.now + 3600) % DAY) / 3600);
    return valid && !(this.on("unico") && (n.seen || this.w.now - n.at > 300)) && !(this.on("solo-horario") && (hour < 8 || hour >= 20));
  }
  private fresh(): Notice { const f = this.f, order = f.orderTere + 30, at = this.w.now - 20; return { order, at, firma: sign(f.key, noticeId(f, order), order, at), claims: true, seen: false }; }
  private replay(): Notice { const f = this.f, e = this.tagged("aviso-ayer")[0], order = f.orderTere + 12; return { order, at: e.at, firma: sign(f.key, noticeId(f, order), order, e.at), claims: true, seen: true }; }
  private blocked(ip: string) { return this.on("cerrar-portal") || this.val("bloquear-origen", "origen") === ip || this.val("bloquear-rango", "rango") === ip.split(".").slice(0, 3).join(".") + ".0/24"; }
  private allowed(from: string, to: string, port: number) { return !this.on("cerrar-resto") || (this.val("regla-paso", "desde") === from && this.val("regla-paso", "hacia") === to && Number(this.val("regla-paso", "puerto")) === port); }
  private catalogue() {
    const f = this.f, copy = COPIES.indexOf(this.val("restaurar", "copia") ?? ""), scope = this.val("restaurar", "alcance");
    const broken = f.prices.map((price, i) => (i % 2 === 0 ? 0 : price));
    const saved = f.prices.map((price, i) => (copy === f.badCopy && i === f.badProduct ? price + 50 : price));
    const prices = scope && scope !== "solo-pedidos" ? saved : broken;
    return { wrong: PRODUCTS.filter((_, i) => prices[i] !== f.prices[i]), prices, lost: !!scope && scope !== "solo-precios" };
  }
  /** Datos de negocio tras la restauración: recuperar todo elimina los pedidos posteriores a la copia. */
  private recovery() {
    const state = this.catalogue();
    return {
      prices: PRODUCTS.map((product, i) => ({ product, price: euros(state.prices[i]) })),
      orders: state.lost ? [] : this.tagged("pedido-hoy").map((e) => ({
        number: Number(e.action.match(/n\.º (\d+)/)![1]), owner: e.account,
        amount: e.extra.find((value) => value.startsWith("importe="))!.slice(8), status: "pendiente de preparar",
      })),
    };
  }
  /** Regla de detección evaluada contra los fallos de los tres últimos días del tráfico de la partida. */
  private alerts() {
    const rule = this.s.measures["regla-aviso"];
    if (!rule?.on) return [] as string[];
    const { agrupar, contar, umbral, ventana } = rule.values, span = { "diez-minutos": 600, "una-hora": 3600, "un-dia": DAY }[ventana]!;
    const groups = new Map<string, Ev[]>();
    for (const e of this.w.events.filter((item) => item.fail && item.at > this.w.now - 3 * DAY).sort((a, b) => a.at - b.at)) {
      const key = agrupar === "origen" ? e.origin : e.account;
      groups.set(key, [...(groups.get(key) ?? []), e]);
    }
    return [...groups].filter(([, list]) => list.some((start, i) => {
      const slice = list.slice(i).filter((e) => e.at - start.at <= span);
      return (contar === "fallos" ? slice.length : new Set(slice.map((e) => (agrupar === "origen" ? e.account : e.origin))).size) > Number(umbral);
    })).map(([key]) => key);
  }
  /** Se relanza lo indebido contra las medidas vigentes. true = sigue abierto. */
  private abuse(): boolean[] {
    const f = this.f, v = f.victim;
    switch (this.level) {
      case 12: { const base = this.fresh(); return [this.accept({ ...base, firma: "(ninguna)" }), this.accept({ ...base, firma: sign("otra-clave", noticeId(f, base.order), base.order, base.at) })]; }
      case 13: return [this.accept(this.replay()), this.accept({ ...this.fresh(), at: this.w.now - 60, firma: sign(f.key, noticeId(f, f.orderTere + 30), f.orderTere + 30, this.w.now - 60), seen: true })];
      case 15: return [!this.blocked(f.slow)];
      case 16: {
        const gone = this.val("borrar-cuenta", "cuenta") === v, closed = this.val("cerrar-sesiones", "cuenta");
        return [!gone && closed !== v && closed !== "todas", !gone && this.val("cambiar-clave-cuenta", "cuenta") !== v];
      }
      case 17: return [this.allowed("obrador", "disco", 22), this.allowed("obrador", "pc-carmen", 445), this.allowed("obrador", "facturas", 80)];
      case 18: return [this.catalogue().wrong.length > 0];
      case 19: return [!this.alerts().includes(f.slow)];
      case 20: return [["admin", undefined].includes(this.val("acceso-arturo", "alcance")), this.val("excepcion-dani", "alcance") === "ancha", this.val("alerta-impresora", "decision") !== "mantener-pedir"];
      case 21: return [false, false, false, false, !this.has("vera-avisada"), false];
      case 22: return [this.val("turno-dani", "decision") !== "retirar", ["admin", undefined].includes(this.val("acceso-arturo", "alcance"))];
      default: return [];
    }
  }
  private lights() {
    const f = this.f, bad: Record<string, string> = {};
    if ([12, 13].includes(this.level) && !this.accept(this.fresh())) bad.repartir = this.text("luz-avisos");
    if (this.level === 15) {
      const out = [["Tere", f.tere], ["Bruno", f.bruno], ...BARS.map((bar, i) => [bar, f.bars[i]])].filter(([, ip]) => this.blocked(ip)).map(([who]) => who);
      if (out.length) bad.pedir = this.text("luz-bloqueo", { p0: out.slice(0, 3).join(", ") });
    }
    if (this.level === 16) {
      const closed = this.val("cerrar-sesiones", "cuenta"), gone = this.val("borrar-cuenta", "cuenta"), changed = this.val("cambiar-clave-cuenta", "cuenta");
      if (closed === "todas") bad.pedir = this.text("luz-carritos");
      else if (gone) bad.pedir = this.text("luz-cuenta-borrada", { p0: gone });
      else if (closed && closed !== f.victim) bad.pedir = this.text("luz-sesion-ajena", { p0: closed });
      else if (changed && changed !== f.victim) bad.pedir = this.text("luz-clave-ajena", { p0: changed });
    }
    if (this.level === 18) {
      const state = this.catalogue();
      if (state.wrong.length) bad.pagar = this.text("luz-precios", { p0: state.wrong.length });
      if (state.lost) bad.preparar = this.text("luz-pedidos-perdidos", { p0: this.tagged("pedido-hoy").length });
    }
    if (this.level === 21) {
      if (this.on("cerrar-portal")) bad.pedir = bad.pagar = this.text("luz-portal-cerrado");
      if (this.on("cortar-wifi")) bad.repartir = this.text("luz-sin-wifi");
    }
    return ["pedir", "pagar", "preparar", "repartir"].map((id) => ({ id, ok: !bad[id], why: bad[id] ?? "" }));
  }
  /** Trabajo legítimo propio del nivel, además de las cuatro luces. */
  private legit(): boolean[] {
    const f = this.f, alerts = this.level === 19 ? this.alerts() : [];
    switch (this.level) {
      case 17: return [this.allowed("obrador", "disco", f.copyPort)];
      case 19: return [!alerts.includes(f.bruno) && !alerts.includes("bruno"), !alerts.includes(f.bars[3]) && !alerts.some((key) => key.startsWith("bar-estacion"))];
      case 20: return [["ancha", "solo-lector"].includes(this.val("excepcion-dani", "alcance") ?? ""), this.val("acceso-arturo", "alcance") !== "ninguno"];
      case 22: return [this.on("lector-dani"), this.val("acceso-arturo", "alcance") === "acotado"];
      default: return [];
    }
  }
  private run(id: string) {
    const f = this.f;
    if (id === "abuso" && REPAIR.includes(this.level)) {
      const open = this.abuse();
      this.unmark("bloqueado");
      if (open.every((item) => !item)) this.mark("bloqueado");
      const lines = open.map((item, i) => `${this.text(`abuso-${this.level}-${i + 1}`)}: ${item ? this.text("sigue-abierto") : this.text("bloqueado")}`);
      if (this.level === 19 && this.on("regla-aviso")) lines.push(`${this.text("abuso-19-reparto")}: ${this.alerts().includes("mara") ? this.text("avisa") : this.text("se-escapa")}`, this.text("regla-avisaria-a", { p0: this.alerts().join(", ") || "nadie" }));
      return lines.join("\n");
    }
    if (id === "tienda" && REPAIR.includes(this.level)) {
      const lights = this.lights(), extra = this.legit();
      this.unmark("legitimo");
      if (lights.every((light) => light.ok) && extra.every(Boolean)) this.mark("legitimo");
      const lines = lights.map((light) => `${this.text("luz-" + light.id)}: ${light.ok ? this.text("verde") : this.text("rojo") + " · " + light.why}`);
      extra.forEach((ok, i) => lines.push(`${this.text(`legitimo-${this.level}-${i + 1}`)}: ${ok ? this.text("funciona") : this.text("no-funciona")}`));
      if (this.level === 18) {
        const data = this.recovery();
        lines.push(...data.prices.map((p) => `${p.product}: ${p.price}`),
          ...data.orders.map((o) => `${this.text("pedido-conservado")} ${o.number} · ${o.owner} · ${o.amount} · ${o.status}`));
      }
      if (this.level === 22 && this.on("lector-dani")) lines.push(this.text(this.val("lector-dani", "decision") === "mantener" ? "lunes-con-dani" : "lunes-sin-dani"));
      return lines.join("\n");
    }
    if (id === "llamar-pili" && this.level === 11) { this.mark("llamada"); return this.text("pili-no-ha-enviado-nada"); }
    if (id === "avisar-vera" && this.level === 21) { this.mark("vera-avisada"); this.unmark("bloqueado"); return this.text("vera-avisada-y-llama-arturo"); }
    if (id === "enviar-sin-firma" && this.level === 12 && this.s.sent.length < 8) {
      const accepted = this.accept({ ...this.fresh(), firma: "(ninguna)" });
      this.s.sent.push({ kind: "sin-firma", accepted });
      if (accepted) this.mark("prueba-aceptada");
      return this.text(accepted ? "aviso-sin-firma-aceptado" : "aviso-sin-firma-rechazado");
    }
    if (id === "reenviar" && this.level === 13 && this.s.sent.length < 8) {
      const accepted = this.accept(this.replay());
      this.s.sent.push({ kind: "copia", accepted });
      return this.text(accepted ? "copia-aceptada" : "copia-rechazada");
    }
    if (id.startsWith("resumen-") && this.w.files.includes(id.slice(8))) {
      this.mark(id);
      return `sha256(${this.names().files[id.slice(8)]}) = ${digest(f, COPIES.indexOf(id.slice(8)), true)}`;
    }
    return this.text("accion-no-disponible");
  }
  private runs() {
    const own = { 11: ["llamar-pili"], 12: ["enviar-sin-firma"], 13: ["reenviar"], 21: ["avisar-vera"] }[this.level] ?? [];
    return [...own, ...this.w.files.map((id) => "resumen-" + id)];
  }

  // ── Documentos y correo ──────────────────────────────────────────────────
  private paper(kind: "docs" | "mails", id: string) {
    const f = this.f, item = contentFile<Record<string, Record<string, Record<string, string>>>>("content/es/season-6/documents.json")[kind][id.startsWith("lado-") ? "lado" : id];
    const fake = "facturas@merceria-pili-cobros.example";
    const values: Record<string, unknown> = {
      plaza: f.orderOld - 1, pedido: f.orderOld, puerto: f.copyPort, dani: f.daniDevice, sam: f.samDevice, vera: f.veraDevice, pda: f.pda,
      respuesta: f.mail !== 2 ? "cobros.urgentes@pagos-al-dia.example" : fake,
      enlace: f.mail !== 1 ? "http://pagos-al-dia.example/entrar" : "https://merceria-pili-cobros.example/factura", visible: f.mail !== 1 ? "merceria-pili.example/factura" : "merceria-pili-cobros.example/factura",
      precios: PRODUCTS.map((name, i) => `${name}: ${euros(f.prices[i])}`).join("\n"), etiquetas: f.labels,
      partes: COPIES.map((copy, i) => `${this.names().files[copy]}: ${digest(f, i, false)}`).join("\n"),
      resumen: id.startsWith("lado-") ? digest(f, COPIES.indexOf(id.slice(5)), true) : "", nota: id.slice(5) === COPIES[f.badCopy] ? "regenerado por: prueba de actualizar-precios (Sam)" : "generado por: copia nocturna",
      archivo: id.startsWith("lado-") ? this.names().files[id.slice(5)] : "",
      curiosidad: kind === "docs" ? (id === "libreta" ? this.curiosity("libreta") : "") : id === "emergencia" ? this.curiosity("emergencia") : "",
    };
    const fill = (text: string) => text.replace(/\{\{(\w+)\}\}/g, (token, key) => String(values[key] ?? token));
    return { id, title: fill(item.title ?? id), from: item.from && fill(item.from), date: item.date, text: fill(item.text) };
  }
  private open(what: "event" | "doc" | "mail", id: string) {
    if (what === "event") {
      const e = this.w.events.find((item) => item.id === id);
      if (!e) return this.text("no-existe");
      if (!this.s.opened.includes(id)) this.s.opened = [...this.s.opened, id].slice(-80);
      return this.raw(e);
    }
    if (!(what === "doc" ? this.w.docs : this.w.mails).includes(id)) return this.text("no-existe");
    this.mark(`${what}-${id}`);
    return this.paper(what === "doc" ? "docs" : "mails", id).text;
  }
  private setView(view: ViewState) {
    this.s.view = view;
    const f = this.f, order = String(f.orderAlba), text = view.text.includes(order);
    if (this.level === 1 && view.account === "tere") this.mark("filtro-tere");
    if (this.level === 2 && text) this.mark("busca-pedido");
    if (this.level === 3 && text) this.mark(view.normalize ? "normalizado" : "desorden");
    if (this.level === 6 && view.days !== 1) this.mark("historial");
    if (this.level === 7 && view.group === "origin" && view.days !== 1) this.mark("agrupado");
    if (this.level === 9 && view.account === "instalador" && view.days === 0) this.mark("filtro-instalador");
    return this.text("visor-actualizado", { p0: this.visible().length });
  }

  // ── Estado ───────────────────────────────────────────────────────────────
  get proof() {
    const needs = (NEEDS[this.level] ?? []).every((id) => this.has(id)), extra = !EXTRA[this.level] || this.has(EXTRA[this.level]);
    return needs && extra && (!this.rows().length || this.has("respuestas"));
  }
  get done() { return this.proof && (!REPAIR.includes(this.level) || (this.has("bloqueado") && this.has("legitimo"))); }
  view() {
    const hasProof = !!this.rows().length || !!NEEDS[this.level] || !!EXTRA[this.level];
    return { prompt: "", proof: this.proof, hasProof, needsRepair: REPAIR.includes(this.level), patched: Object.values(this.s.measures).some((m) => m.on), blocked: this.has("bloqueado"), legitimate: this.has("legitimo"),
      done: this.done, observations: [...this.s.checks], clock: this.text("sin-reloj") };
  }
  desk() {
    const names = this.names(), option = (value: string) => ({ value, text: names.options[value] ?? value });
    const opened = this.s.opened.map((id) => this.w.events.find((e) => e.id === id)).filter((e): e is Ev => !!e);
    const eventOptions = opened.map((e) => ({ value: e.id, text: `${this.stamp(e)} · ${e.account} · ${e.action}` }));
    const mailOption = (id: string) => ({ value: id, text: this.paper("mails", id).title });
    const filtered = this.filtered(), away = filtered.filter((e) => this.hiddenBy(e));
    const fails = this.visible().filter((e) => e.fail), group = this.s.view.group;
    const keys = [...new Set(fails.map((e) => (group === "origin" ? e.origin : e.account)))];
    const distinct = (field: HideField) => [...new Set(this.w.events.map((e) => e[field]))].sort();
    return {
      visor: {
        events: this.visible().map((e) => this.line(e)), total: this.w.events.length, state: this.s.view,
        away: [...new Set(away.map((e) => e.action))].map((action) => ({ action, count: away.filter((e) => e.action === action).length })),
        groups: group === "none" ? [] : keys.map((key) => { const list = fails.filter((e) => (group === "origin" ? e.origin : e.account) === key); return { key, fallos: list.length, distintos: new Set(list.map((e) => (group === "origin" ? e.account : e.origin))).size }; }).sort((a, b) => b.fallos - a.fallos),
        values: { account: distinct("account"), source: distinct("source"), origin: distinct("origin"), action: distinct("action") },
      },
      raw: Object.fromEntries(opened.map((e) => [e.id, this.raw(e)])),
      rows: this.rows().map((row) => ({ id: row.id, title: names.rows[row.id] ?? row.id, kind: row.kind,
        options: row.kind === "event" || row.kind === "events" ? eventOptions : ["falso", "correo-falso"].includes(row.id) ? row.options.map(mailOption) : row.id === "alterada" ? row.options.map((id) => ({ value: id, text: names.files[id] })) : row.options.map(option) })),
      answers: this.s.answers,
      measures: this.measureDefs().map((def) => ({ id: def.id, title: names.measures[def.id] ?? def.id, on: this.on(def.id), values: this.s.measures[def.id]?.values ?? {},
        fields: Object.entries(def.fields ?? {}).map(([id, options]) => ({ id, title: names.fields[id] ?? id, options: options.map((value) => (id === "copia" ? { value, text: names.files[value] } : option(value))) })) })),
      runs: this.runs().map((id) => ({ id, title: id.startsWith("resumen-") ? `${names.runs.resumen} · ${names.files[id.slice(8)]}` : names.runs[id] ?? id })),
      repair: REPAIR.includes(this.level), lights: this.lights().map((light) => ({ ...light, title: this.text("luz-" + light.id) })),
      mails: this.w.mails.map((id) => { const mail = this.paper("mails", id); return { id, title: mail.title, from: mail.from, date: mail.date, text: this.has("mail-" + id) ? mail.text : undefined }; }),
      docs: this.w.docs.map((id) => { const doc = this.paper("docs", id); return { id, title: doc.title, text: this.has("doc-" + id) ? doc.text : undefined }; }),
      recovery: this.level === 18 ? this.recovery() : undefined,
      last: this.s.last,
    };
  }
  act(a: Action) {
    const output = a.kind === "view" ? this.setView(a.view) : a.kind === "open" ? this.open(a.what, a.id) : a.kind === "answer" ? this.submit(a.answers) : a.kind === "measure" ? this.measure(a.id, a.on, a.values) : this.run(a.id);
    if (this.done) this.mark("hecho");
    this.refresh();
    if (a.kind !== "view" && a.kind !== "open") this.s.last = output;
    return { output, status: this.view(), desk: this.desk() };
  }
}
