import assert from "node:assert/strict";
import type { Action, ViewState } from "../../services/guardia/lab.ts";

export interface SixDriver { send: (a: Action) => Promise<any> }
const ALL: ViewState = { account: "", source: "", text: "", days: 0, normalize: false, group: "none", hide: [] };
type Line = { id: string; source: string; time: string; account: string; origin: string; action: string; result: string };

/** Resuelve cada encargo leyendo solo lo que ve el jugador: líneas del visor, datos originales, documentos y correos. */
export async function exerciseSix(n: number, driver: SixDriver) {
  let desk: any;
  const send = async (a: Action) => { const r = await driver.send(a); desk = r.desk ?? r.level?.desk; return r.output as string; };
  const view = async (v: Partial<ViewState> = {}) => { await send({ kind: "view", view: { ...ALL, ...v } }); return desk.visor.events as Line[]; };
  const open = (id: string) => send({ kind: "open", what: "event", id });
  const doc = (id: string) => send({ kind: "open", what: "doc", id });
  const mail = (id: string) => send({ kind: "open", what: "mail", id });
  const answer = (answers: Record<string, string>) => send({ kind: "answer", answers });
  const measure = (id: string, values?: Record<string, string>) => send({ kind: "measure", id, on: true, values });
  const battery = async () => { assert.doesNotMatch(await send({ kind: "run", id: "abuso" }), /SIGUE PASANDO/); assert.doesNotMatch(await send({ kind: "run", id: "tienda" }), /ROJO|NO FUNCIONA/); };
  const number = (line: Line) => line.action.match(/n\.º (\d+)/)![1];
  /** El origen con más cuentas distintas falladas en tres días, como lo enseña el visor al agrupar. */
  const slowOrigin = async () => { await view({ group: "origin", days: 3 }); return [...desk.visor.groups].sort((a: any, b: any) => b.distintos - a.distintos)[0] as { key: string; fallos: number; distintos: number }; };
  const goodCopy = async () => {
    const paper = Object.fromEntries((await doc("parte")).split("\n").filter((l) => l.includes(": ")).map((l) => l.split(": ")));
    const changed: string[] = [];
    for (const run of desk.runs.filter((r: any) => r.id.startsWith("resumen-"))) {
      const out = await send({ kind: "run", id: run.id }), [, name, sum] = out.match(/sha256\((.+)\) = (.+)/)!;
      if (paper[name] !== sum) changed.push(run.id.slice(8));
    }
    return changed;
  };
  const all = await view();

  if (n === 1) {
    const line = (await view({ account: "tere", days: 1 })).find((e) => e.action.startsWith("pedido creado"))!;
    await open(line.id);
    await answer({ linea: line.id, quien: line.account, cuando: line.time, que: line.action, como: line.result, donde: line.source });
  }
  if (n === 2 || n === 3) {
    const order = number(all.find((e) => e.account === "alba" && e.action.startsWith("pedido creado"))!);
    const lines = await view({ text: order, days: 1 });
    if (n === 2) {
      const step = (start: string) => lines.find((e) => e.action.startsWith(start))!.id;
      const ids = [step("pedido creado"), step("pago"), step("etiqueta"), step("recogido"), step("entregado")];
      for (const id of ids) await open(id);
      await answer(Object.fromEntries(ids.map((id, i) => [`paso-${i + 1}`, id])));
    } else {
      assert.ok(lines.findIndex((e) => e.action.startsWith("estado: entregado")) < lines.findIndex((e) => e.action.startsWith("recogido")), "sin igualar relojes, el orden es imposible");
      const clocks: Record<string, string> = {};
      for (const source of ["portal", "almacen", "reparto"]) clocks["reloj-" + source] = (await open(lines.find((e) => e.source === source)!.id)).includes("hora universal") ? "universal" : "local";
      const fixed = await view({ text: order, days: 1, normalize: true });
      assert.ok(fixed.findIndex((e) => e.action.startsWith("estado: entregado")) > fixed.findIndex((e) => e.action.startsWith("entregado")));
      await answer({ ...clocks, diferencia: "una-hora" });
    }
  }
  if (n === 4) {
    const order = number(all.find((e) => e.account === "tere" && e.action.startsWith("pedido consultado"))!);
    const change = all.find((e) => e.source === "portal" && e.action === `estado: entregado · n.º ${order}`)!;
    assert.match(await open(change.id), /aviso de reparto/);
    assert.match(await doc("hoja-ruta"), /PENDIENTE/);
    await answer({ cambio: change.id, "quien-cambio": change.account === "javi" ? "pda-javi" : "desconocido", "otra-sesion": "no", causa: "despiste" });
  }
  if (n === 5) {
    const noise = all.find((e) => e.action.startsWith("ERR_LECTURA"))!;
    const rest = await view({ hide: [{ field: "action", value: noise.action }] });
    const other = rest.find((e) => e.origin === noise.origin)!;
    await open(other.id);
    await answer({ otro: other.id });
  }
  if (n === 6) {
    const lines = (await view({ account: "bruno", days: 3 })).filter((e) => e.action === "inicio de sesión");
    const fails = lines.filter((e) => e.result !== "correcto"), back = lines.filter((e) => e.result === "correcto").at(-1)!;
    await open(back.id);
    await answer({ clase: "usuario", "origen-serie": lines.some((e) => e.result === "correcto" && e.origin === fails[0].origin && e.id !== back.id) ? "habitual" : "nuevo", "ritmo-serie": "irregular", vuelve: back.id });
  }
  if (n === 7) {
    const top = await slowOrigin();
    const times = (await view({ days: 3 })).filter((e) => e.origin === top.key && e.result === "clave incorrecta").map((e) => e.time.split(" ")[1].split(":").map(Number));
    const minutes = times[1][0] * 60 + times[1][1] - (times[0][0] * 60 + times[0][1]);
    await answer({ "origen-lento": top.key, "cuentas-lento": String(top.distintos), "ritmo-lento": String(minutes) });
  }
  if (n === 8) {
    const hits = all.filter((e) => e.action.startsWith("búsqueda:") && e.action.includes("'") && e.result === "0 filas");
    for (const e of hits) await open(e.id);
    const union = hits.find((e) => e.action.includes("UNION"))!.action;
    await answer({ intentos: hits.map((e) => e.id).join(","), exito: "ninguno", objetivo: union.match(/FROM (\w+)/)![1] });
  }
  if (n === 9) {
    const lines = await view({ account: "instalador" });
    const last = lines.find((e) => e.result === "correcto")!;
    assert.match(await open(last.id), /disco de copias/);
    await answer({ sitio: "disco", "estado-cuenta": "activa", ultimo: last.id, pista: "cierta" });
  }
  if (n === 10) {
    const tries = all.filter((e) => e.action === "lectura de la carpeta /facturas/" && e.result === "denegado");
    assert.match(await open(tries[0].id), /bytes=0/);
    await answer({ "intentos-total": String(tries.length), conseguidos: "0", campo: "resultado", "origen-facturas": tries[0].origin, dicho: "hinchado" });
  }
  if (n === 11) {
    const text = await mail("merceria"), signals = ["dominio", "iva", "prisa"];
    const from = text.match(/De: .*<(.+)>/)![1], reply = text.match(/Responder a: (\S+)/)![1], [, shown, real] = text.match(/«(.+)» → destino real del enlace: (\S+)/)!;
    if (reply !== from) signals.push("respuesta");
    if (!real.includes(shown)) signals.push("enlace");
    await answer({ falso: "merceria", senales: signals.join(",") });
    await send({ kind: "run", id: "llamar-pili" });
  }
  if (n === 12) {
    const notices = all.filter((e) => e.action.startsWith("aviso de entrega recibido"));
    let signed = "", unsigned = "";
    for (const e of notices) if ((await open(e.id)).includes("firma=(ninguna)")) unsigned = e.id; else signed = e.id;
    assert.match(await send({ kind: "run", id: "enviar-sin-firma" }), /ACEPTADO/);
    await answer({ firmado: signed, "sin-firma": unsigned, aceptados: "los-dos" });
    await measure("exigir-firma");
    await battery();
  }
  if (n === 13) {
    assert.match(await send({ kind: "run", id: "reenviar" }), /ACEPTADO/);
    const lines = await view(), copy = lines.find((e) => e.origin.includes("copia") && e.result === "aceptado")!;
    const original = lines.find((e) => e.action === copy.action && e.id !== copy.id)!;
    await open(copy.id); await open(original.id);
    await answer({ original: original.id, copia: copy.id });
    await measure("unico");
    await battery();
  }
  if (n === 14) {
    const changed = await goodCopy();
    assert.equal(changed.length, 1);
    await answer({ alterada: changed[0], referencia: "papel", anoche: changed[0] === "copia-a" ? "mala" : "buena" });
  }
  if (n === 15) { await measure("bloquear-origen", { origen: (await slowOrigin()).key }); await battery(); }
  if (n === 16) {
    const origin = (await slowOrigin()).key;
    const entry = (await view({ days: 3 })).find((e) => e.origin === origin && e.action === "inicio de sesión" && e.result === "correcto")!;
    await open(entry.id);
    await answer({ "cuenta-intrusa": entry.account, hizo: "catalogo" });
    await measure("cambiar-clave-cuenta", { cuenta: entry.account }); await measure("cerrar-sesiones", { cuenta: entry.account });
    await battery();
  }
  if (n === 17) {
    const port = (await open(all.find((e) => e.action === "copia de facturas")!.id)).match(/destino=disco-copias:(\d+)/)![1];
    await measure("regla-paso", { desde: "obrador", hacia: "disco", puerto: port }); await measure("cerrar-resto");
    await battery();
  }
  if (n === 18) {
    await open(all.find((e) => e.action === "actualización de precios")!.id);
    await answer({ causa: "despiste" });
    assert.ok(!(await goodCopy()).includes("copia-a"));
    await measure("restaurar", { copia: "copia-a", alcance: "solo-precios" });
    await battery();
  }
  if (n === 19) { await measure("regla-aviso", { agrupar: "origen", contar: "distintos", umbral: "5", ventana: "un-dia" }); await answer({ escapa: "origenes-distintos" }); await battery(); }
  if (n === 20) {
    assert.match(await open(all.find((e) => e.action.startsWith("conexión saliente"))!.id), /etiquetas=/);
    await doc("contrato"); assert.match(await doc("peticion-dani"), /TODA la red/);
    await answer({ envia: "etiquetas", abre: "lector-obrador" });
    await measure("alerta-impresora", { decision: "mantener-pedir" }); await measure("acceso-arturo", { alcance: "acotado" }); await measure("excepcion-dani", { alcance: "solo-lector" });
    await battery();
  }
  if (n === 21) {
    const origin = all.find((e) => e.action.startsWith("barrido"))!.origin, mine = all.filter((e) => e.origin === origin);
    const pick = (start: string) => mine.find((e) => e.action.startsWith(start))!.id;
    const ids = { barrido: pick("barrido"), comillas: pick("búsqueda"), cupon: pick("cupón"), fabrica: pick("inicio de sesión · acceso"), antigua: mine.find((e) => e.account === "instalador")!.id };
    for (const id of Object.values(ids)) await open(id);
    let fake = "";
    for (const item of desk.mails) { const text = await mail(item.id), link = text.match(/«(.+)» → destino real del enlace: (\S+)/); if (link && !link[2].includes(link[1])) fake = item.id; }
    await answer({ ...ids, "correo-falso": fake, abierta: "antigua", "quien-aviso": "todavia-no" });
    await send({ kind: "run", id: "avisar-vera" });
    assert.match(await measure("cerrar-antigua"), /ya figura desactivada/);
    await battery();
  }
  if (n === 22) {
    const hour = (await mail("arturo-urgente")).match(/recibido a las (\d\d:\d\d)/)![1];
    const device = (await doc("registro-wifi")).match(/(wifi-\w+) · móvil de Dani/)![1];
    const lines = (await view({ normalize: true })).filter((e) => e.origin === device);
    const notice = lines.find((e) => e.action.includes("mensajería") && e.time.includes(hour))!, closing = lines.find((e) => e.action.startsWith("cuenta desactivada"))!;
    await open(notice.id); await open(closing.id);
    await answer({ aviso: notice.id, cierre: closing.id, dueno: "dani", hechos: "los-dos" });
    await measure("turno-dani", { decision: "retirar" }); await measure("lector-dani", { decision: "mantener" }); await measure("acceso-arturo", { alcance: "acotado" });
    await battery();
  }
}
