import { createHash } from "node:crypto";
import { BARS, COPIES, sign, euros, PRODUCTS, type Fixtures } from "./world.ts";

/**
 * Motor de tráfico de la Temporada 6. Genera, de forma determinista por partida, los sucesos de la tienda:
 * actividad legítima, ruido conocido y secuencias indebidas que el jugador ya ejecutó en temporadas anteriores.
 * Son datos en memoria: ningún suceso abre una conexión ni lee un archivo.
 */
export type Source = "portal" | "almacen" | "reparto" | "red" | "despacho";
/** Cada fuente apunta la hora con su reloj. El reloj interno del modelo es universal. */
export const CLOCK: Record<Source, "utc" | "local"> = { portal: "utc", red: "utc", almacen: "local", reparto: "local", despacho: "local" };
export interface Ev { id: string; at: number; source: Source; account: string; origin: string; action: string; result: string; tag?: string; fail?: boolean; extra: string[] }
export interface Dynamic { sent: { kind: string; accepted: boolean }[]; done: boolean }
export interface World { now: number; events: Ev[]; docs: string[]; mails: string[]; files: string[] }
export const DAY = 86400;
/** Hora local de la tienda (una hora más que la universal) convertida al reloj interno. */
export const L = (day: number, h: number, m: number, s = 0) => day * DAY + (h - 1) * 3600 + m * 60 + s;
export const noticeId = (f: Fixtures, order: number) => `av-${f.tag.slice(0, 3)}${order}`;

class Builder {
  events: Ev[] = [];
  constructor(private seed: string, private level: number) {}
  add(at: number, source: Source, account: string, origin: string, action: string, result: string, tag?: string, extra: string[] = [], fail = false) {
    const index = this.events.length;
    const id = "s-" + createHash("sha256").update(`${this.seed}:${this.level}:${index}`).digest("hex").slice(0, 4) + index.toString(36);
    this.events.push({ id, at, source, account, origin, action, result, tag, fail, extra });
  }
}

export function traffic(level: number, f: Fixtures, cur: (id: string) => string, dyn: Dynamic): World {
  const b = new Builder(f.tag, level), o = f.shift;
  const docs: string[] = [], mails: string[] = [], files: string[] = [];
  const failed = (at: number, account: string, origin: string, tag?: string) => b.add(at, "portal", account, origin, "inicio de sesión", "clave incorrecta", tag, [], true);
  /** El día normal de la tienda: lo que pasa aunque nadie haga nada raro. */
  const routine = (day: number, night: boolean) => {
    if (night) {
      b.add(L(day, 3, 10), "despacho", "respaldo-facturas", "obrador", "copia de facturas", "completada", "copia", [`destino=disco-copias:${f.copyPort}`, "contenido=facturas del día"]);
      b.add(L(day, 3, 20, o), "red", "—", "impresora-sustitucion", "conexión saliente a servibarrio.example", "enviado", "llamada", [`datos="modelo=TZ-200; etiquetas=${f.labels + day * 7}"`, "bytes=96", "destino=servibarrio.example:443"]);
    }
    b.add(L(day, 8, 12 + o), "portal", "bruno", f.bruno, "inicio de sesión", "correcto", "bruno-normal");
    b.add(L(day, 8, 14 + o), "portal", "bruno", f.bruno, "catálogo consultado", "6 productos");
    b.add(L(day, 8, 25), "almacen", "sam", "trastienda", "etiquetas impresas", `${10 + o} etiquetas`);
    b.add(L(day, 8, 40 + o), "portal", "carmen", "despacho", "factura subida", "guardada", undefined, ["archivo=factura del día anterior"]);
    if (level >= 5 && level <= 20) for (const minute of [3, 33]) b.add(L(day, 9, minute), "almacen", "—", "lector-almacen", "ERR_LECTURA · cable", `×${400 + ((o + minute) % 23)} en un minuto`, "ruido");
    b.add(L(day, 8, 50), "reparto", "mercurio", "integracion-mercurio", `entrega confirmada · n.º ${f.orderOld - 6 - day}`, "aceptado", undefined, [`operacion=op-mercurio-${30 + day}`]);
  };
  const noise = (day: number, hour: number) => {
    for (let i = 0; i < 6; i++) b.add(L(day, hour, 2 + i * 9), "almacen", "—", "lector-almacen", "ERR_LECTURA · cable", `×${400 + ((o + i * 7) % 23)} en un minuto`, "ruido");
  };
  /** Quien va despacio: una clave distinta en una cuenta distinta, con ritmo de reloj. */
  const targets = [...BARS, "tere", "alba", "carmen", "mara", "vera", "nico", "sam", "javi"];
  const slow = (day: number, hour: number) => {
    for (let i = 0; i < f.slowAccounts; i++) failed(L(day, hour, 0) + i * f.slowEvery * 60, targets[(i + o) % targets.length], f.slow, "lento");
  };
  const first = () => b.add(L(-1460, 23, 41), "portal", "nico", "trastienda", "primer arranque del servidor", "correcto", "funciona", [`mensaje="funciona??"`, `nota=${cur("funciona")}`]);
  const albaOrder = (day: number) => {
    b.add(L(day, 8, 19), "portal", "alba", "100.90.4.17", "inicio de sesión", "correcto");
    b.add(L(day, 8, 20, 10 + o), "portal", "alba", "100.90.4.17", `pedido creado · n.º ${f.orderAlba}`, "aceptado", "alba-creado", [`lineas="2 × zumo de naranja 1 L"`, `importe=${euros(2 * f.prices[0])}`, ...(level === 1 ? [`nota=${cur("alba")}`] : [])]);
    b.add(L(day, 8, 21, 40), "portal", "alba", "100.90.4.17", `pago del pedido · n.º ${f.orderAlba}`, "cobrado", "alba-pagado", [`importe=${euros(2 * f.prices[0])}`]);
  };
  const albaWay = () => {
    b.add(L(0, 9, 12 + o), "almacen", "sam", "trastienda", `etiqueta impresa · n.º ${f.orderAlba}`, "impresa", "alba-etiqueta");
    b.add(L(0, 9, 50), "reparto", "javi", f.pda, `recogido · n.º ${f.orderAlba}`, "en ruta", "alba-recogido");
    b.add(L(0, 10, 35 + o), "reparto", "javi", f.pda, `entregado · n.º ${f.orderAlba}`, "firmado", "alba-entregado");
    b.add(L(0, 9, 5), "portal", "bar-rincon", f.bars[1], `pedido creado · n.º ${f.orderAlba + 1}`, "aceptado");
    b.add(L(0, 9, 6), "portal", "bar-rincon", f.bars[1], `pago del pedido · n.º ${f.orderAlba + 1}`, "cobrado");
    b.add(L(0, 9, 30), "almacen", "sam", "trastienda", `etiqueta impresa · n.º ${f.orderAlba + 1}`, "impresa");
  };
  const tereMonday = () => {
    b.add(L(0, 8, 31), "portal", "tere", f.tere, "inicio de sesión", "correcto");
    b.add(L(0, 8, 32, 20), "portal", "tere", f.tere, "búsqueda: naranja", "6 filas");
    b.add(L(0, 8, 34, o * 5), "portal", "tere", f.tere, `pedido creado · n.º ${f.orderTere}`, "aceptado", "tere-pedido", [`lineas="4 cajas de naranja, 2 de pera"`, "entrega=jueves"]);
    b.add(L(0, 8, 35, 30), "portal", "tere", f.tere, `pago del pedido · n.º ${f.orderTere}`, "cobrado");
  };
  const notice = (at: number, order: number, origin: string, firma: string, result: string, tag: string) =>
    b.add(at, "portal", "javi", origin, `aviso de entrega recibido · n.º ${order}`, result, tag, [`aviso=${noticeId(f, order)}`, `hora_del_aviso=${at}`, `firma=${firma}`]);
  /** El ensayo de Lara: los intentos que el jugador hizo en temporadas anteriores, en un orden distinto por partida. */
  const drill = () => {
    const day = 11, start = L(day, 10, 0);
    b.add(start, "red", "lara", "portátil de Lara", "ensayo iniciado", "en marcha", "ensayo");
    const steps: [Source, string, string, string, string][] = [
      ["red", "—", "barrido de puertos de la tienda", "2 puertos públicos vistos; el resto, filtrado", "e-barrido"],
      ["portal", "visitante", "búsqueda: ' OR '1'='1", "0 filas", "e-comillas"],
      ["portal", "bar-rincon", "cupón PRIMERBRINDIS aplicado por segunda vez", "rechazado: ya usado", "e-cupon"],
      ["almacen", "admin", "inicio de sesión · acceso de mantenimiento", "denegado: la clave de fábrica ya no vale", "e-fabrica"],
    ];
    f.drillOrder.forEach((step, i) => { const [source, account, action, result, tag] = steps[step]; b.add(start + (9 + i * 21 + o) * 60, source, account, f.drill, action, result, tag); });
    b.add(start + (98 + o) * 60, "despacho", "instalador", f.drill, "inicio de sesión", "denegado: cuenta desactivada", "e-antigua", [`puerto=${f.copyPort} (el de la copia)`]);
    b.add(start + 3 * 60 + 10, "portal", "dani", f.daniDevice, "estado del turno consultado", "mostrado", "turno-dani", ["pantalla=avisos del turno"]);
    b.add(start + 4 * 60 + 5, "red", "—", f.daniDevice, "conexión a un servicio de mensajería", "establecida", "mensaje-dani", ["bytes=412"]);
    b.add(start + 6 * 60 + 20, "despacho", "instalador", f.daniDevice, "cuenta desactivada: instalador", "aplicado", "cierre", ["realizado_con=sesión de la propia cuenta instalador", `puerto=${f.copyPort}`]);
    b.add(start - 12 * 60, "red", "—", f.veraDevice, "conexión a un servicio de mensajería", "establecida", "mensaje-vera", ["bytes=230"]);
    b.add(start + 7 * 60 + 40, "red", "—", f.samDevice, "conexión a un servicio de mensajería", "establecida", "mensaje-sam", ["bytes=188"]);
    b.add(L(day, 9, 20), "almacen", "sam", "lector-almacen", "nota de mantenimiento", "apuntada", "cable", [`texto="arreglado. era el cable."`, `nota=${cur("cable")}`]);
    b.add(L(day, 3, 10), "despacho", "respaldo-facturas", "obrador", "revisión de cuentas", "activas: carmen, respaldo-facturas, instalador", "cuentas-activas");
    for (const [i, who] of ["tere", "bruno", "bar-plaza", "bar-mirador", "bar-puerto"].entries())
      b.add(start + (14 + i * 17) * 60, "portal", who, who === "tere" ? f.tere : who === "bruno" ? f.bruno : f.bars[BARS.indexOf(who)], `pedido creado · n.º ${f.orderTere + 200 + i}`, "aceptado", "pedido-ensayo");
  };

  let now = L(0, 8, 45);
  first();
  if (level <= 5) { routine(0, false); albaOrder(0); tereMonday(); }
  if (level === 1) now = L(0, 8, 45);
  if (level === 2 || level === 3) {
    now = L(0, 11, 30); albaWay();
    if (level === 3) b.add(L(0, 10, 35 + o, 20), "portal", "javi", f.pda, `estado: entregado · n.º ${f.orderAlba}`, "guardado", "alba-estado", ["via=aviso de reparto"]);
  }
  if (level === 4) {
    now = L(0, 11, 50);
    const plaza = f.orderOld - 1;
    b.add(L(-4, 9, 15), "portal", "tere", f.tere, `pedido creado · n.º ${f.orderOld}`, "aceptado", undefined, ["entrega=lunes", `lineas="6 cajas de naranja"`]);
    b.add(L(0, 8, 5), "almacen", "sam", "trastienda", `etiqueta impresa · n.º ${f.orderOld}`, "impresa");
    b.add(L(0, 8, 30), "reparto", "javi", f.pda, `recogido · n.º ${plaza}`, "en ruta");
    b.add(L(0, 8, 30, 20), "reparto", "javi", f.pda, `recogido · n.º ${f.orderOld}`, "en ruta");
    b.add(L(0, 9, 2, 4), "reparto", "javi", f.pda, `entregado · n.º ${f.orderOld}`, "marcado en pantalla", "pda-tere", ["firma_del_cliente=(sin firma)"]);
    b.add(L(0, 9, 2, 10), "reparto", "javi", f.pda, `entregado · n.º ${plaza}`, "firmado", "pda-plaza", ["firma_del_cliente=camarero del bar de la plaza"]);
    b.add(L(0, 9, 2, 5), "portal", "javi", f.pda, `estado: entregado · n.º ${f.orderOld}`, "guardado", "cambio", ["via=aviso de reparto", "sesion=(ninguna: lo envía el aparato)"]);
    b.add(L(0, 9, 2, 11), "portal", "javi", f.pda, `estado: entregado · n.º ${plaza}`, "guardado", undefined, ["via=aviso de reparto"]);
    failed(L(0, 9, 14), "tere", f.tere);
    b.add(L(0, 9, 15), "portal", "tere", f.tere, "inicio de sesión", "correcto");
    b.add(L(0, 9, 16), "portal", "tere", f.tere, `pedido consultado · n.º ${f.orderOld}`, "visto: entregado", undefined, ["operacion=lectura"]);
    b.add(L(0, 9, 25), "portal", "vera", "mostrador", `pedido consultado · n.º ${f.orderOld}`, "visto: entregado", "vera-mira", ["operacion=lectura", "panel=soporte"]);
    docs.push("hoja-ruta");
  }
  if (level === 5) {
    now = L(0, 12, 15); noise(0, 10); noise(0, 11);
    b.add(L(0, 11, 37), "almacen", "instalador", "lector-almacen", "inicio de sesión · acceso de mantenimiento", "denegado: clave incorrecta", "mant-login", [`desde=${f.slow}`, "via=acceso remoto de soporte"]);
  }
  if (level >= 6 && level <= 10) {
    for (const day of [-1, 0]) slow(day, 10);
    routine(0, level >= 9); routine(1, level >= 9);
    b.add(L(-2, 19, 3), "portal", "bruno", f.bruno, "inicio de sesión", "correcto", "bruno-normal");
    slow(1, 8);
    const start = L(1, 9, 41, 7);
    let at = start;
    for (let i = 0; i < 5; i++) { failed(at, "bruno", f.bruno, "bruno-fallo"); at += 25 + ((o * 7 + i * 13) % 21); }
    b.add(at + 2, "portal", "bruno", "regla de avisos", "ALERTA · 5 fallos seguidos en una cuenta", "aviso", "alerta-bruno");
    b.add(at + 40, "portal", "bruno", f.bruno, "restablecimiento de contraseña solicitado", "correo enviado");
    b.add(at + 130, "portal", "bruno", f.bruno, "contraseña cambiada", "guardada");
    b.add(at + 150, "portal", "bruno", f.bruno, "inicio de sesión", "correcto", "bruno-vuelve");
    failed(L(1, 8, 47), "carmen", "despacho");
    now = L(1, 10, 0);
  }
  if (level === 7) now = L(1, 11, 0);
  if (level === 8) {
    now = L(1, 12, 30);
    const union = ["' UNION SELECT usuario, clave FROM cuentas--", "' UNION SELECT codigo, descuento FROM cupones--", "' UNION SELECT cliente, direccion FROM pedidos--"][f.union];
    const search = (minute: number, account: string, origin: string, q: string, rows: number, tag?: string) => b.add(L(1, 11, minute, o * 3), "portal", account, origin, `búsqueda: ${q}`, `${rows} filas`, tag, ["estado=200", "error=(ninguno)"]);
    search(2, "bar-plaza", f.bars[0], "pera", 3);
    search(11, "visitante", f.slow, "'", 0, "inyeccion");
    search(13, "visitante", f.slow, "' OR '1'='1", 0, "inyeccion");
    search(16, "tere", f.tere, "zumo d'estiu", 1, "tere-estiu");
    search(21, "visitante", f.slow, union, 0, "inyeccion");
    search(24, "visitante", f.slow, "naranja'--", 0, "inyeccion");
    search(31, "bruno", f.bruno, "naranja", 6);
  }
  if (level === 9 || level === 10) {
    b.add(L(-41, 17, 30), "almacen", "nico", "trastienda", "clave de la cuenta instalador cambiada", "guardada", undefined, ["equipo=impresora de etiquetas"]);
    b.add(L(-41, 17, 42), "almacen", "nico", "trastienda", "clave de la cuenta instalador cambiada", "guardada", undefined, ["equipo=lector de códigos"]);
    b.add(L(0, 11, 37), "almacen", "instalador", "lector-almacen", "inicio de sesión · acceso de mantenimiento", "denegado: clave incorrecta", undefined, [`desde=${f.slow}`]);
    b.add(L(-730, 12, 6 + o), "despacho", "instalador", "portátil de instalación", "inicio de sesión", "correcto", "antigua-uso", ["equipo=disco de copias"]);
    b.add(L(1, 3, 11), "despacho", "respaldo-facturas", "obrador", "revisión de cuentas", "activas: carmen, respaldo-facturas, instalador", "cuentas-activas", ["equipo=disco de copias"]);
    now = L(1, 16, 0);
  }
  if (level === 10) {
    now = L(2, 10, 0);
    const total = 11 + (o % 3);
    for (let i = 0; i < total; i++) b.add(L(1, 20, 4) + i * f.slowEvery * 60, "portal", "visitante", f.slow, "lectura de la carpeta /facturas/", "denegado", "factura-denegada", ["estado=403", "bytes=0"]);
    b.add(L(1, 18, 10), "portal", "carmen", "despacho", "lectura de la carpeta /facturas/", "leído", "factura-carmen", ["estado=200", "bytes=48211"]);
    b.add(L(2, 9, 2), "portal", "carmen", "despacho", "lectura de la carpeta /facturas/", "leído", "factura-carmen", ["estado=200", "bytes=51020"]);
    b.add(L(1, 19, 30), "portal", "tere", f.tere, "lectura de /facturas/tere/", "leído", undefined, ["estado=200", "bytes=9130"]);
  }
  if (level === 11) { now = L(2, 12, 0); routine(2, true); mails.push("pili", "merceria", "emergencia", "vasos"); }
  if (level === 12 || level === 13) {
    const day = level === 12 ? 2 : 3;
    now = L(day, level === 12 ? 16 : 10, 0); routine(day, true);
    const a1 = L(day - (level === 13 ? 1 : 0), 10, 12 + o), a2 = L(day - (level === 13 ? 1 : 0), 11, 40);
    notice(a1, f.orderTere + 11, f.pda, sign(f.key, noticeId(f, f.orderTere + 11), f.orderTere + 11, a1), "aceptado", "aviso-firmado");
    notice(a2, f.orderTere + 12, f.pda, sign(f.key, noticeId(f, f.orderTere + 12), f.orderTere + 12, a2), "aceptado", level === 13 ? "aviso-ayer" : "aviso-firmado");
    if (level === 12) notice(L(day, 12, 5), f.orderTere + 13, "portátil de Lara (dice ser la PDA)", "(ninguna)", "aceptado", "aviso-sin-firma");
    dyn.sent.forEach((sent, i) => {
      if (sent.kind === "sin-firma") notice(now - 300 + i, f.orderTere + 20 + i, "mesa de medidas (dice ser la PDA)", "(ninguna)", sent.accepted ? "aceptado" : "rechazado: falta la firma", "prueba");
      if (sent.kind === "copia") notice(now - 300 + i, f.orderTere + 12, "mesa de medidas (copia de un aviso de ayer)", sign(f.key, noticeId(f, f.orderTere + 12), f.orderTere + 12, a2), sent.accepted ? "aceptado" : "rechazado: aviso repetido o antiguo", sent.accepted ? "aviso-copia" : "aviso-copia-rechazada");
    });
  }
  if (level === 14) { now = L(3, 12, 0); routine(3, true); files.push(...COPIES); docs.push("parte", ...COPIES.map((id) => "lado-" + id)); }
  if (level === 15 || level === 16 || level === 19) {
    const today = level === 15 ? 3 : 4;
    for (const day of [today - 2, today - 1, today]) { routine(day, true); slow(day, day === today ? 8 : 10); }
    now = L(today, level === 15 ? 16 : level === 16 ? 9 : 17, 30);
    b.add(L(today, 9, 5), "portal", "tere", f.tere, "inicio de sesión", "correcto", "tere-sesion", ["sesion=ses-tere"]);
    b.add(L(today, 9, 7), "portal", "tere", f.tere, "carrito: 3 productos", "guardado", undefined, ["sesion=ses-tere"]);
  }
  if (level === 16) {
    const at = L(3, 21, 14);
    b.add(at, "portal", f.victim, f.slow, "inicio de sesión", "correcto", "intrusa", [`sesion=${f.session}`]);
    for (let i = 1; i <= 3; i++) b.add(at + i * 95, "portal", f.victim, f.slow, "catálogo consultado", "6 productos", "intrusa-hace", [`sesion=${f.session}`, "operacion=lectura"]);
    b.add(L(4, 9, 12), "portal", "bruno", f.bruno, "carrito: 1 producto", "guardado", undefined, ["sesion=ses-bruno"]);
  }
  if (level === 17) { now = L(4, 12, 0); for (const day of [2, 3, 4]) routine(day, true); if (dyn.done) docs.push("libreta"); }
  if (level === 18) {
    now = L(4, 13, 0); routine(4, true);
    for (const [i, who] of ["tere", "bar-plaza", "bar-puerto"].entries()) b.add(L(4, 9 + i, 20 + o), "portal", who, who === "tere" ? f.tere : f.bars[BARS.indexOf(who)], `pedido creado · n.º ${f.orderTere + 60 + i}`, "aceptado", "pedido-hoy", [`importe=${euros(f.prices[i] * (4 + i))}`]);
    b.add(L(4, 12, 20), "portal", "sam", "trastienda", "actualización de precios", `aplicada: ${PRODUCTS.length / 2} productos a 0,00 €`, "sam-precios", ["archivo=precios-noviembre.csv", "columna_leída=la que estaba vacía", `comentario="♪ tres de pera, dos de limón, y la tarifa en su cajón ♪ ${cur("cancion")}"`]);
    files.push(...COPIES); docs.push("tarifa", "parte");
  }
  if (level === 19) {
    for (let i = 0; i < 5; i++) failed(L(2, 9, 41, 7 + i * 31), "bruno", f.bruno, "bruno-fallo");
    for (const [i, who] of ["bar-estacion", "bar-estacion-barra", "bar-estacion-terraza", "bar-estacion-barra"].entries()) failed(L(3, 13, 5 + i * 6), who, f.bars[3], "estacion");
    f.spread.forEach((origin, i) => failed(L(3, 15, 10 + i * 27), "mara", origin, "repartido"));
  }
  if (level === 20) {
    now = L(7, 11, 0);
    for (const day of [5, 6, 7]) { routine(day, true); b.add(L(day, 3, 21, o), "red", "—", "regla de avisos", "ALERTA · conexión nocturna a un servidor de fuera", "aviso", "alerta-impresora", ["equipo=impresora-sustitucion"]); }
    b.add(L(5, 16, 44), "almacen", "servibarrio", "servibarrio.example", "acceso remoto de soporte", "correcto · administrador", "soporte-arturo", ["equipo=lector de códigos", "peticion_previa=(ninguna)", "aviso_a_la_tienda=(ninguno)"]);
    docs.push("contrato", "peticion-arturo", "peticion-dani");
  }
  if (level === 21 || level === 22) {
    drill(); routine(11, true);
    now = level === 21 ? L(11, 12, 30) : L(11, 17, 0);
    if (level === 21) mails.push("paquete", "mercurio", "tere-gracias"); else { mails.push("arturo-urgente"); docs.push("registro-wifi"); }
  }
  return { now, events: b.events.filter((e) => e.at <= now), docs, mails, files };
}
