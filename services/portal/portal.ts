/**
 * Portal de pedidos para bares · sitio web de práctica de la Temporada 3.
 * No escucha en ningún puerto: recibe peticiones como datos y devuelve respuestas como datos.
 * Cada partida y nivel tiene su propia base SQLite en memoria; las consultas vulnerables
 * se ejecutan de verdad contra ella, sin tocar ningún archivo del equipo.
 */
import { createHmac, randomBytes } from "node:crypto";
import { DatabaseSync } from "node:sqlite";

export interface WebRequest {
  method: string;
  path: string;
  query: Record<string, string>;
  body: Record<string, string>;
  cookies: Record<string, string>;
}
export interface WebResponse {
  status: number;
  headers: Record<string, string>;
  setCookies: Record<string, string | null>;
  body: string;
}
export interface Site {
  snapshot(): unknown;
  restore(state: any): void;
  close(): void;
  status(): {proof:boolean;patched:boolean;blocked:boolean;legitimate:boolean;done:boolean};
  patch(mode: 'correct'|'filter'|'cosmetic'): void;
  handle(req: WebRequest): WebResponse;
  /** Peticiones que llegan a la vez: todas se comprueban antes de que ninguna termine. */
  batch(reqs: WebRequest[]): WebResponse[];
}
type Curio = (id: string) => string;

export const PORTAL_LEVELS = 17;
export const PORTAL_CURIOSITIES = ["tablon", "comentario", "cabecera", "humanos"];
const BASE = "/srv/portal/albaranes";
const TERE_PASSWORD = "rincon-2026";

const esc = (text: unknown) => String(text ?? "").replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[ch]!);
const euros = (cents: number) => (cents / 100).toFixed(2).replace(".", ",") + " €";
const b64 = (text: string) => Buffer.from(text).toString("base64");
function unb64(text: string) {
  try {
    return /^[A-Za-z0-9+/]+={0,2}$/.test(text) ? Buffer.from(text, "base64").toString("utf8") : "";
  } catch {
    return "";
  }
}
function random(seed: string) {
  let state = parseInt(createHmac("sha256", "ug-portal").update(seed).digest("hex").slice(0, 8), 16) || 1;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const lookalike = (seed: string) => {
  const hex = createHmac("sha256", "ug-decoy").update(seed).digest("hex");
  return `UG-${hex.slice(0, 4)}-${hex.slice(4, 8)}-${hex.slice(8, 12)}`;
};
function normalize(path: string) {
  const out: string[] = [];
  for (const part of path.split("/")) {
    if (!part || part === ".") continue;
    if (part === "..") out.pop();
    else out.push(part);
  }
  return "/" + out.join("/");
}

interface Line {
  id: number;
  nombre: string;
  cantidad: number;
  precio: number;
  real: number;
}
interface Cart {
  lines: Line[];
  cupones: number;
  estado: "abierta" | "creado" | "pagado" | "confirmado";
}
interface Token {
  usuario: string;
  usado: boolean;
  dias: number;
}
const PRODUCTS: [string, number][] = [
  ["Naranja de barrio", 180],
  ["Pera del huerto", 210],
  ["Manzana fresca", 200],
  ["Mango del puerto", 290],
  ["Limón con jengibre", 250],
  ["Mezcla de verano", 260],
  ["Néctar d'estiu", 240],
];

class Portal implements Site {
  private db = new DatabaseSync(":memory:");
  private next: () => number;
  private sessions = new Map<string, string>();
  private carts = new Map<string, Cart>();
  private tokens = new Map<string, Token>();
  private tokenCounter: number;
  private notesTable: string;
  private hidden: string;
  private envFile: string;
  private admin: string;
  private stock = 1;
  private reservas = 0;
  private attacked = false;
  private oldLinkUsed = false;
  private uploads = new Map<string, string>();
  private files: Record<string, string>;
  private proof=false;
  private normal=false;
  private clientLogin=false;
  private configRead=false;
  private recovered=new Set<string>();
  private mode: 'correct'|'filter'|'cosmetic'|undefined;
  private blocked=false;
  private legitimate=false;
  private normalChecks=new Set<string>();
  status() {return {proof:this.proof,patched:this.mode==='correct',blocked:this.blocked,legitimate:this.level===17 ? ["search","account","order","delivery"].every(k=>this.normalChecks.has(k)):this.legitimate,done:this.proof && this.mode==='correct' && this.blocked && (this.level===17 ? ["search","account","order","delivery"].every(k=>this.normalChecks.has(k)):this.legitimate)};}
  patch(mode: 'correct'|'filter'|'cosmetic') {this.mode=mode;this.blocked=false;this.legitimate=false;this.normalChecks.clear();this.sessions.clear();this.carts.clear();if(this.level===11)this.tokens.clear();this.stock=1;this.reservas=0;}
  private get fixed() {return this.mode==='correct';}

  constructor(
    private level: number,
    private key: string,
    private seed: string,
    private curio: Curio,
  ) {
    const next = (this.next = random(seed));
    const pick = <T>(items: T[]) => items[Math.floor(next() * items.length)];
    this.notesTable = pick(["notas_internas", "apuntes_gerencia", "avisos_privados"]);
    this.hidden = pick(["Lote de prueba 0", "Partida retirada", "Muestra de laboratorio"]);
    this.envFile = pick(["portal.env", "ajustes.env", "secretos.env"]);
    this.admin = level === 17 ? pick(["gerencia.mara", "mara.gerencia", "jefa.mara"]) : "mara";
    this.tokenCounter = 4000 + Math.floor(next() * 5000);
    const at = (n: number) => (level === n ? key : lookalike(seed + n));
    this.db.exec(`CREATE TABLE productos(id INTEGER PRIMARY KEY, nombre TEXT, precio_cents INTEGER, visible INTEGER, nota TEXT);
      CREATE TABLE usuarios(id INTEGER PRIMARY KEY, usuario TEXT, clave TEXT, rol TEXT, bar TEXT);
      CREATE TABLE cupones(codigo TEXT, descuento INTEGER, usos_por_cuenta INTEGER);
      CREATE TABLE ${this.notesTable}(id INTEGER PRIMARY KEY, texto TEXT);`);
    const product = this.db.prepare("INSERT INTO productos(nombre, precio_cents, visible, nota) VALUES(?,?,?,?)");
    for (const [name, price] of PRODUCTS) product.run(name, price, 1, name.includes("'") ? "Receta de la huerta de Tarragona." : "Caja de 12 botellas.");
    product.run(this.hidden, 0, 0, `NO VENDER. Retirado del catálogo por Mara. Nota del lote: revisar cierre.`);
    const user = this.db.prepare("INSERT INTO usuarios(usuario, clave, rol, bar) VALUES(?,?,?,?)");
    user.run("tere", TERE_PASSWORD, "cliente", "Bar El Rincón");
    user.run("javi", "DEMO-" + randomBytes(6).toString("hex"), "reparto", "Mercurio");
    user.run("vera", "DEMO-" + randomBytes(6).toString("hex"), "soporte", "Última Gota");
    user.run(this.admin, "DEMO-" + randomBytes(6).toString("hex"), "gerencia", "Última Gota");
    this.db.prepare("INSERT INTO cupones VALUES(?,?,?)").run("PRIMERBRINDIS", 10, 1);
    const note = this.db.prepare(`INSERT INTO ${this.notesTable}(texto) VALUES(?)`);
    note.run("Subir el precio de la mezcla en enero. No avisar aún.");
    note.run(`Margen real de la campaña de bares: ${18+Math.floor(next()*12)} %. Apunte privado de gerencia.`);
    this.db.exec("PRAGMA query_only=ON");
    if (level === 12) this.tokens.set("a91f" + randomBytes(4).toString("hex"), { usuario: "tere", usado: true, dias: 21 });
    this.files = {
      [`${BASE}/albaran-0412.txt`]: "ALBARÁN 0412 · Bar El Rincón\n15 cajas de Mezcla de verano\nEntrega: jueves, antes de las 11:00\nReparto: Mercurio (Javi)\n",
      [`${BASE}/albaran-0413.txt`]: "ALBARÁN 0413 · Bar El Rincón\n6 cajas de Limón con jengibre\nEntrega: viernes\n",
      [`${BASE}/LEEME.txt`]: `Notas de Nico\n\nLos albaranes se guardan en esta carpeta:\n    ${BASE}\n\nLa configuración del portal está en la carpeta de al lado:\n    /srv/portal/config/${this.envFile}\n\nNo mezclar carpetas.\n`,
      [`/srv/portal/config/${this.envFile}`]:
        level === 17
          ? `# Ajustes del portal\nSESION_COOKIE=cuenta\nSESION_FORMATO=base64(usuario)   # provisional (Nico): cambiar antes de la campaña. Pendiente desde que Arturo pidió salir el jueves.\nUSUARIO_GERENCIA=${this.admin}\nPAGOS_CLAVE=DEMO-pagos-no-real\n`
          : `# Ajustes del portal\nPAGOS_CLAVE=DEMO-pagos-no-real\nBASE_DATOS=/srv/portal/datos/portal.db\n# Este archivo contiene ajustes privados. No pertenece a la carpeta de albaranes.\n`,
      "/etc/hostname": "portal-bares\n",
    };
  }

  /** Solo se usa en la base local del servicio, nunca desde una importación. */
  snapshot() {
    return {normalChecks:this.normalChecks,proof:this.proof,normal:this.normal,clientLogin:this.clientLogin,configRead:this.configRead,recovered:this.recovered,mode:this.mode,blocked:this.blocked,legitimate:this.legitimate,sessions:this.sessions,carts:this.carts,tokens:this.tokens,tokenCounter:this.tokenCounter,
      stock:this.stock,reservas:this.reservas,attacked:this.attacked,oldLinkUsed:this.oldLinkUsed,
      uploads:this.uploads,users:this.db.prepare("SELECT usuario,clave FROM usuarios").all()};
  }
  restore(state: any) {
    for(const key of ['sessions','carts','tokens','uploads'] as const) this[key]=state[key];
    this.normalChecks=state.normalChecks??new Set();
    this.proof=state.proof ?? false;this.normal=state.normal ?? false;this.clientLogin=state.clientLogin ?? false;this.configRead=state.configRead ?? false;this.recovered=state.recovered ?? new Set();this.mode=state.mode;this.blocked=state.blocked ?? false;this.legitimate=state.legitimate ?? false;
    this.tokenCounter=state.tokenCounter;this.stock=state.stock;this.reservas=state.reservas;
    this.attacked=state.attacked;this.oldLinkUsed=state.oldLinkUsed;
    this.db.exec('PRAGMA query_only=OFF');
    for(const row of state.users) this.db.prepare('UPDATE usuarios SET clave=? WHERE usuario=?').run(row.clave,row.usuario);
    this.db.exec('PRAGMA query_only=ON');
  }
  close() {this.db.close();}

  /* ── Páginas ── */
  private has(feature: "buscar" | "tienda" | "cuentas" | "albaranes" | "logo" | "lote") {
    const n = this.level;
    return {
      buscar: n <= 5 || n === 17,
      tienda: (n >= 6 && n <= 9) || n === 17,
      lote: n === 10,
      cuentas: n === 3 || (n >= 11 && n <= 13) || n === 17,
      albaranes: n === 14 || n === 15 || n === 17,
      logo: n === 16,
    }[feature];
  }
  private page(title: string, content: string, status = 200, extra: Partial<WebResponse> = {}): WebResponse {
    const links: [string, string][] = [["/", "Inicio"]];
    if (this.has("buscar")) links.push(["/buscar", "Buscar zumos"]);
    if (this.has("tienda")) links.push(["/catalogo", "Catálogo"], ["/cesta", "Cesta"]);
    if (this.has("lote")) links.push(["/lote", "Último lote"]);
    if (this.has("albaranes")) links.push(["/albaranes", "Mis albaranes"]);
    if (this.has("logo")) links.push(["/logo", "Logo de mi bar"]);
    if (this.has("cuentas")) links.push(["/entrar", "Entrar"], ["/panel", "Mi panel"]);
    if (this.level >= 11 && this.level <= 12) links.push(["/correo", "Correo de práctica"]);
    return {
      status,
      headers: { "Content-Type": "text/html; charset=utf-8", Server: "portal-bares/0.3", "X-Hecho-Con": `prisas, cafe y zumo de pera (${this.curio("cabecera")})`, ...extra.headers },
      setCookies: extra.setCookies ?? {},
      body: `<html>\n<head><title>${esc(title)} · Portal de bares</title></head>\n<body>\n<nav>${links.map(([href, label]) => `<a href="${href}">${label}</a>`).join(" · ")}</nav>\n<h1>${esc(title)}</h1>\n${content}\n<footer><small>Última Gota · portal de pedidos para bares · copia de práctica</small></footer>\n</body>\n</html>\n`,
    };
  }
  private redirect(to: string, setCookies: Record<string, string | null> = {}): WebResponse {
    return { status: 303, headers: { Location: to, Server: "portal-bares/0.3" }, setCookies, body: "" };
  }
  private plain(body: string, status = 200, type = "text/plain; charset=utf-8"): WebResponse {
    return { status, headers: { "Content-Type": type, Server: "portal-bares/0.3" }, setCookies: {}, body };
  }
  private notFound() {
    return this.page("No encontrado", "<p>En este portal no hay nada con esa dirección.</p>", 404);
  }
  private sqlError(sql: string, error: unknown) {
    if(this.level===1 && this.normal) this.proof=true;
    return this.page(
      "Error interno",
      `<p>El portal no ha podido completar la búsqueda.</p>\n<p><strong>La base de datos ha contestado:</strong> <code>${esc((error as Error).message)}</code></p>\n<p><strong>Consulta que se intentó:</strong></p>\n<pre>${esc(sql)}</pre>` +
        (this.level === 1 ? `\n<p>El error se ha registrado para comparar la búsqueda normal con la del apóstrofo.</p>` : ""),
      500,
    );
  }
  private guard(...values: string[]) {
    return values.some((value) => value.length > 300 || /recursive|attach|pragma|load_extension|blob\s*\(|printf\s*\(/i.test(value))
      ? this.page("Petición rechazada", "<p>Esta copia de práctica no admite esa construcción. No hace falta para ningún encargo.</p>", 400)
      : undefined;
  }

  private home() {
    const today: Record<number, string> = {
      3: `<p>Responsable del portal: <strong>mara</strong> (gerencia). Atención a bares: vera.</p>`,
      6: "<p><strong>Campaña de apertura:</strong> con el cupón PRIMERBRINDIS, un 10 % de descuento en tu primer pedido de más de 20 €. Un uso por bar.</p>",
      10: "<p><strong>Hoy:</strong> queda una sola caja del último lote de Mezcla de verano.</p>",
      17: "<p><strong>Esta noche se abre la campaña de cajas.</strong> Cuenta de prueba para bares: tere.</p>",
    };
    return this.page(
      "Portal de pedidos para bares",
      `${this.level===17?"<p><strong>Copia de control anterior a las correcciones · no es el portal de la tienda abierta.</strong></p>":""}<p>Bienvenida, Tere. Desde aquí el Bar El Rincón hace sus pedidos semanales sin llamar por teléfono.</p>\n${today[this.level] ?? ""}\n<!-- TODO (Nico): quitar este comentario antes de enseñárselo a Tere. Curiosidad: ${this.curio("comentario")} -->\n<p>Usa el menú de arriba para moverte por el portal.</p>`,
    );
  }

  /* ── Buscador ── */
  private search(q: string) {
    const form = `<form method="get" action="/buscar"><label>Nombre del zumo <input name="q" value="${esc(q)}"></label> <button>Buscar</button></form>`;
    if (!q) return this.page("Buscar zumos", form + "<p>Escribe parte del nombre. Por ejemplo: pera</p>");
    const blocked = this.guard(q);
    if (blocked) return blocked;
    if(this.mode==='filter' && /['\-]/.test(q)) return this.page('Búsqueda rechazada','<p>Este filtro también rechaza el apóstrofo del nombre de Tere.</p>',400);
    const safe = this.level === 5 || this.level === 17 || this.fixed;
    const sql = `SELECT nombre, precio_cents, nota FROM productos WHERE visible=1 AND nombre LIKE '%${safe ? "?" : q}%'`;
    let rows: Record<string, unknown>[];
    try {
      rows = safe
        ? (this.db.prepare("SELECT nombre, precio_cents, nota FROM productos WHERE visible=1 AND nombre LIKE '%' || ? || '%'").all(q) as Record<string, unknown>[])
        : (this.db.prepare(sql).all() as Record<string, unknown>[]);
    } catch (error) {
      return this.sqlError(sql, error);
    }
    if(rows.length && !/['\-]/.test(q)) this.normal=true;
    if(!safe && this.level===2 && rows.some(r=>r.nombre===this.hidden)) this.proof=true;
    if(!safe && this.level===4) {const notes=this.db.prepare(`SELECT texto FROM ${this.notesTable}`).all() as {texto:string}[];if(rows.some(r=>Object.values(r).some(v=>notes.some(n=>n.texto===v))))this.proof=true;}
    if(this.fixed) {if(this.level===1 && /'/.test(q) && rows.length)this.blocked=true;
      if(rows.length && rows.every(r=>r.nombre!==this.hidden) && (this.level!==1||!q.includes("'"))){this.legitimate=true;this.normalChecks.add("search");}if(/'/.test(q) && /\b(or|union|select)\b|--/i.test(q) && !rows.length)this.blocked=true;}
    if (safe && /'/.test(q) && /\b(or|union|select)\b|--/i.test(q)) this.attacked = true;
    if(this.level===5 && this.attacked && rows.some(r=>String(r.nombre).includes("'")))this.proof=true;
    const body = rows
      .slice(0, 60)
      .map((row) => {
        let note = String(row.nota ?? "");
        if (this.level === 5 && String(row.nombre).includes("'"))
          note = this.attacked
            ? `Búsqueda con apóstrofo correcta después de rechazar el intento de inyección.`
            : "Búsqueda con apóstrofo correcta. (Un arreglo no se da por bueno sin atacarlo: prueba antes aquí los trucos de los niveles anteriores y vuelve a buscar este zumo.)";
        return `<tr><td>${esc(row.nombre)}</td><td>${typeof row.precio_cents === "number" ? euros(row.precio_cents) : esc(row.precio_cents)}</td><td>${esc(note)}</td></tr>`;
      })
      .join("\n");
    return this.page(
      "Buscar zumos",
      `${form}\n<p>${rows.length} resultado${rows.length === 1 ? "" : "s"} para «${esc(q)}».</p>` + (rows.length ? `\n<table><thead><tr><th>Zumo</th><th>Precio por botella</th><th>Nota</th></tr></thead><tbody>\n${body}\n</tbody></table>` : ""),
    );
  }

  /* ── Cuentas ── */
  private userRow(usuario: string) {
    return this.db.prepare("SELECT usuario, rol, bar FROM usuarios WHERE usuario=?").get(usuario) as { usuario: string; rol: string; bar: string } | undefined;
  }
  private identity(req: WebRequest) {
    const byCookie = !this.fixed && (this.level === 13 || this.level === 17);
    const usuario = byCookie ? unb64(req.cookies.cuenta ?? "") : this.sessions.get(req.cookies.sid ?? "");
    if(this.fixed && req.cookies.cuenta && unb64(req.cookies.cuenta)!==usuario)this.blocked=true;
    return usuario ? this.userRow(usuario) : undefined;
  }
  private loginForm(message = "") {
    return this.page(
      "Entrar",
      `${message ? `<p><strong>${esc(message)}</strong></p>` : ""}<form method="post" action="/entrar"><label>Usuario <input name="usuario"></label> <label>Contraseña <input name="clave" type="password"></label> <button>Entrar</button></form>` +
        (this.level===3?'<p>Cuenta autorizada de Tere: usuario tere · contraseña de práctica rincon-2026. La contraseña de Mara no se facilita.</p>':'')+
        (this.level >= 11 && this.level <= 12 ? '\n<p><a href="/recuperar">He olvidado mi contraseña</a></p>' : ""),
    );
  }
  private login(req: WebRequest) {
    const { usuario = "", clave = "" } = req.body;
    const blocked = this.guard(usuario, clave);
    if (blocked) return blocked;
    let row: { usuario: string } | undefined;
    if (this.level === 3 && !this.fixed) {
      const sql = `SELECT usuario, rol, bar FROM usuarios WHERE usuario='${usuario}' AND clave='${clave}'`;
      try {
        row = this.db.prepare(sql).get() as { usuario: string } | undefined;
      } catch (error) {
        return this.sqlError(sql, error);
      }
    } else row = this.db.prepare("SELECT usuario FROM usuarios WHERE usuario=? AND clave=?").get(usuario, clave) as { usuario: string } | undefined;
    if(this.fixed && !row && /'|--/.test(usuario+clave))this.blocked=true;
    if(this.fixed && !row && req.cookies.cuenta && this.mode==='correct')this.blocked=true;
    if (!row || typeof row.usuario !== "string" || !this.userRow(row.usuario)) return this.loginForm("Usuario o contraseña incorrectos.");
    if(row.usuario==='tere') {this.clientLogin=true;if(this.fixed){this.legitimate=true;this.normalChecks.add('account');}}
    if (!this.fixed && (this.level === 13 || this.level === 17)) return this.redirect("/panel", { cuenta: b64(row.usuario) });
    const sid = randomBytes(12).toString("hex");
    this.sessions.set(sid, row.usuario);
    return this.redirect("/panel", { sid });
  }
  private panel(req: WebRequest) {
    const me = this.identity(req);
    if (!me && this.fixed && req.cookies.cuenta) this.blocked=true;
    if (!me) return this.page("Mi panel", '<p>Para ver tu panel tienes que <a href="/entrar">entrar</a> con tu cuenta.</p>', 401);
    let extra = "<p>Pedidos de esta semana: 15 cajas de Mezcla de verano.</p>";
    if (me.rol === "gerencia") {
      if(!this.fixed && (this.level===3 || (this.level===11 && this.recovered.has(this.admin)) || (this.level===13 && this.clientLogin))) this.proof=true;
      extra =
        this.level === 17
          ? '<p>Zona de gerencia.</p>\n<p><a href="/panel/campana">Preparación de la campaña de cajas</a></p>'
          : `<p>Zona de gerencia: márgenes, proveedores y cuentas de todos los bares.</p>\n<p>Esta cuenta permite consultar las cuentas y márgenes de todos los bares.</p>`;
    } else if (this.level === 12 && this.oldLinkUsed && me.usuario === "tere") {this.proof=true;
      extra += `\n<p><strong>Aviso de seguridad:</strong> tu contraseña se cambió con un enlace enviado hace 21 días y que ya se había usado una vez.</p>`;
    }
    return this.page("Mi panel", `<p>Sesión iniciada como <strong>${esc(me.usuario)}</strong> · ${esc(me.rol)} · ${esc(me.bar)}</p>\n${extra}\n<form method="post" action="/salir"><button>Cerrar sesión</button></form>`);
  }
  private recoverRequest(usuario: string) {
    if (this.userRow(usuario)) {
      const token = this.level === 11 && !this.fixed ? String(++this.tokenCounter) : randomBytes(8).toString("hex");
      this.tokens.set(token, { usuario, usado: false, dias: 0 });
    }
    return this.page("Recuperar contraseña", '<p>Si esa cuenta existe, le hemos enviado un enlace a su correo.</p>\n<p>En esta copia de práctica, el correo de Tere se puede leer en <a href="/correo">Correo de práctica</a>.</p>');
  }
  private inbox() {
    const mails = [...this.tokens.entries()]
      .filter(([, token]) => token.usuario === "tere")
      .sort((a, b) => b[1].dias - a[1].dias)
      .map(
        ([value, token]) =>
          `<li><strong>${token.dias ? `Hace ${token.dias} días` : "Hoy"}</strong> · De: portal@ultimagota.invalid · Asunto: Cambia tu contraseña<br>«Hola, Tere. Pulsa este enlace para elegir una contraseña nueva: <a href="/recuperar/nueva?token=${value}">/recuperar/nueva?token=${value}</a>»${token.usado ? "<br><small>(Este enlace ya se abrió una vez.)</small>" : ""}</li>`,
      );
    return this.page("Correo de práctica", `<p>Buzón de tere@barelrincon.invalid. Aquí solo llega el correo de Tere.</p>\n${mails.length ? `<ul>\n${mails.join("\n")}\n</ul>` : "<p>No hay mensajes.</p>"}`);
  }
  private tokenValid(value: string) {
    const token = this.tokens.get(value);
    if (!token) return undefined;
    /* La comprobación correcta: un solo uso y caducidad corta. El nivel 12 no la hace. */
    if ((this.level !== 12 || this.fixed) && (token.usado || token.dias > 0)) return undefined;
    return token;
  }
  private recoverForm(value: string) {
    const token = this.tokenValid(value);
    if(!token && this.fixed && value) this.blocked=true;
    if (!token) return this.page("Enlace no válido", "<p>Este enlace no existe, ya se ha usado o ha caducado.</p>", 400);
    return this.page("Elegir contraseña nueva", `<p>Vas a cambiar la contraseña de la cuenta <strong>${esc(token.usuario)}</strong>.</p>\n<form method="post" action="/recuperar/nueva"><input type="hidden" name="token" value="${esc(value)}"><label>Contraseña nueva <input name="clave"></label> <button>Guardar</button></form>`);
  }
  private recoverSet(req: WebRequest) {
    const token = this.tokenValid(req.body.token ?? ""),
      clave = req.body.clave ?? "";
    if(!token && this.fixed && req.body.token)this.blocked=true;
    if (!token) return this.page("Enlace no válido", "<p>Este enlace no existe, ya se ha usado o ha caducado.</p>", 400);
    if (clave.length < 4 || clave.length > 60) return this.page("Elegir contraseña nueva", "<p>La contraseña nueva debe tener entre 4 y 60 caracteres.</p>", 400);
    if (this.level === 12 && token.usado) this.oldLinkUsed = true;
    this.recovered.add(token.usuario);
    if(this.fixed && token.usuario==='tere')this.legitimate=true;
    token.usado = true;
    this.db.exec("PRAGMA query_only=OFF");
    this.db.prepare("UPDATE usuarios SET clave=? WHERE usuario=?").run(clave, token.usuario);
    this.db.exec("PRAGMA query_only=ON");
    return this.page("Contraseña cambiada", `<p>La cuenta <strong>${esc(token.usuario)}</strong> ya tiene contraseña nueva.</p>\n<p><a href="/entrar">Entrar</a></p>`);
  }

  /* ── Tienda ── */
  private cart(req: WebRequest): [Cart, Record<string, string>] {
    let id = req.cookies.cesta ?? "";
    const set: Record<string, string> = {};
    if (!this.carts.has(id)) {
      id = randomBytes(8).toString("hex");
      this.carts.set(id, { lines: [], cupones: 0, estado: "abierta" });
      set.cesta = id;
    }
    return [this.carts.get(id)!, set];
  }
  private totals(cart: Cart) {
    const subtotal = cart.lines.reduce((sum, line) => sum + line.cantidad * line.precio, 0);
    let total = subtotal;
    for (let i = 0; i < cart.cupones; i++) total -= Math.floor(total / 10);
    return { subtotal, total, descuento: subtotal - total };
  }
  private catalog() {
    const rows = PRODUCTS.map(
      ([name, price], index) =>
        `<tr><td>${esc(name)}</td><td>${euros(price)}</td><td><form method="post" action="/cesta/anadir"><input type="hidden" name="producto" value="${index + 1}"><input type="hidden" name="precio" value="${price}"><label>Botellas <select name="cantidad">${[1, 2, 5, 10, 12, 20].map((n) => `<option value="${n}">${n}</option>`).join("")}</select></label> <button>Añadir</button></form></td></tr>`,
    ).join("\n");
    return this.page("Catálogo", `<table><thead><tr><th>Zumo</th><th>Precio por botella</th><th>Pedir</th></tr></thead><tbody>\n${rows}\n</tbody></table>`);
  }
  private addLine(req: WebRequest) {
    const [cart, set] = this.cart(req),
      id = Number(req.body.producto),
      product = PRODUCTS[id - 1],
      cantidad = Number(req.body.cantidad);
    if (!product) return this.page("Cesta", "<p>Ese producto no existe.</p>", 400);
    if (cart.estado !== "abierta") return this.page("Cesta", "<p>Este pedido ya está cerrado. Reinicia el portal para empezar otro.</p>", 409);
    if(this.fixed && this.level===7 && (!Number.isInteger(cantidad)||cantidad<1||cantidad>20)) {this.blocked=true;return this.page('Cantidad rechazada','<p>Entre 1 y 20 botellas por línea.</p>',400);}
    if (!Number.isInteger(cantidad) || Math.abs(cantidad) > 500 || (this.level !== 7 && (cantidad < 1 || cantidad > 20)))
      return this.page("Cesta", "<p>Cantidad no válida: se piden entre 1 y 20 botellas por línea.</p>", 400);
    const sent = Number(req.body.precio),
      precio = !this.fixed && this.level === 8 && Number.isInteger(sent) && sent >= 0 && sent <= 100000 ? sent : product[1];
    if(this.fixed && this.level===8 && sent!==product[1])this.blocked=true;
    cart.lines.push({ id, nombre: product[0], cantidad, precio, real: product[1] });
    return this.redirect("/cesta", set);
  }
  private cartPage(req: WebRequest, message = "") {
    const [cart, set] = this.cart(req),
      { subtotal, total, descuento } = this.totals(cart);
    const rows = cart.lines.map((line) => `<tr><td>${esc(line.nombre)}</td><td>${line.cantidad}</td><td>${euros(line.precio)}</td><td>${euros(line.cantidad * line.precio)}</td></tr>`).join("\n");
    return this.page(
      "Cesta",
      (message ? `<p><strong>${esc(message)}</strong></p>\n` : "") +
        (cart.lines.length
          ? `<table><thead><tr><th>Zumo</th><th>Botellas</th><th>Precio</th><th>Importe</th></tr></thead><tbody>\n${rows}\n</tbody></table>\n<p>Subtotal: ${euros(subtotal)}${cart.cupones ? ` · Descuento (${cart.cupones > 1 ? cart.cupones + " cupones aplicados" : "1 cupón aplicado"}): −${euros(descuento)}` : ""} · <strong>Total: ${euros(total)}</strong></p>\n<form method="post" action="/cesta/cupon"><label>Cupón <input name="codigo"></label> <button>Aplicar cupón</button></form>\n<form method="post" action="/pedido/crear"><button>Hacer el pedido</button></form>`
          : '<p>La cesta está vacía. Añade zumos desde el <a href="/catalogo">catálogo</a>.</p>'),
      200,
      { setCookies: set },
    );
  }
  private coupon(req: WebRequest) {
    const [cart] = this.cart(req);
    if ((req.body.codigo ?? "").trim().toUpperCase() !== "PRIMERBRINDIS") return this.cartPage(req, "Ese cupón no existe.");
    if (this.totals(cart).subtotal < 2000) return this.cartPage(req, "El cupón PRIMERBRINDIS pide un pedido de 20 € o más.");
    if ((this.level !== 6 || this.fixed) && cart.cupones >= 1) {if(this.fixed)this.blocked=true;return this.cartPage(req, "Este cupón ya está aplicado: es de un solo uso.");}
    cart.cupones++;
    return this.redirect("/cesta");
  }
  private order(req: WebRequest, step: string) {
    const [cart] = this.cart(req);
    if (!cart.lines.length) return this.cartPage(req, "No se puede hacer un pedido vacío.");
    if (step === "crear") {
      if (cart.estado === "abierta") cart.estado = "creado";
      return this.redirect("/pedido/pago");
    }
    if (step === "pago")
      return this.page("Pago del pedido", `<p>Total a pagar: <strong>${euros(this.totals(cart).total)}</strong></p>\n<p>Paso 2 de 3. Después del pago se confirma el pedido.</p>\n<form method="post" action="/pedido/pagar"><label>Tarjeta de práctica <input name="tarjeta" value="0000 0000 0000 0000"></label> <button>Pagar</button></form>`);
    if (step === "pagar") {
      if (cart.estado === "abierta") return this.cartPage(req, "Primero hay que hacer el pedido.");
      if (this.level === 9 && !this.fixed) return this.page("Pago rechazado", '<p>El banco de pruebas no responde: hoy el datáfono del portal está caído. El pedido sigue sin pagar.</p>\n<p><a href="/pedido/pago">Volver al pago</a></p>', 402);
      cart.estado = "pagado";
      return this.page("Pago recibido", '<p>Pago de práctica aceptado.</p>\n<form method="post" action="/pedido/confirmar"><button>Confirmar el pedido</button></form>');
    }
    if (cart.estado !== "pagado" && cart.estado !== "confirmado" && (this.level !== 9 || this.fixed)) {if(this.fixed)this.blocked=true;return this.page("Pedido sin pagar", "<p>Este pedido todavía no está pagado. No se puede confirmar.</p>", 409);}
    const unpaid = cart.estado !== "pagado" && cart.estado !== "confirmado",
      { total } = this.totals(cart);
    const anomaly =
      (this.level === 6 && cart.cupones >= 2 && "el cupón de un solo uso se ha aplicado " + cart.cupones + " veces") ||
      (this.level === 7 && (total <= 0 || cart.lines.some((line) => line.cantidad < 1)) && "el pedido lleva cantidades negativas y la tienda acabaría debiendo dinero") ||
      (this.level === 8 && cart.lines.some((line) => line.precio < line.real) && "una línea se ha cobrado a un precio que no es el del catálogo") ||
      (this.level === 9 && unpaid && "el pedido se ha confirmado sin estar pagado");
    if(anomaly && !this.fixed)this.proof=true;
    if(this.fixed && !anomaly && total>0 && cart.estado==='pagado'){this.legitimate=true;this.normalChecks.add('order');}
    cart.estado = "confirmado";
    return this.page(
      "Pedido confirmado",
      `<p>Pedido registrado para el Bar El Rincón. Total: <strong>${euros(total)}</strong>. Javi lo reparte el jueves.</p>` +
        (anomaly ? `\n<p><strong>Incidencia detectada por contabilidad:</strong> ${anomaly}.</p>` : "\n<p>Pedido correcto. Contabilidad no ha encontrado nada raro.</p>"),
    );
  }
  private lotPage() {
    if(this.reservas>1 && !this.fixed)this.proof=true;
    return this.page(
      "Último lote",
      `<p>Mezcla de verano, última caja de la temporada. Cajas disponibles: <strong>${Math.max(0, this.stock)}</strong>. Reservas aceptadas: <strong>${this.reservas}</strong>.</p>` +
        (this.reservas > 1 ? `\n<p><strong>Incidencia de almacén:</strong> se han aceptado ${this.reservas} reservas y solo había 1 caja.</p>` : "") +
        '\n<form method="post" action="/lote/reservar"><button>Reservar la caja</button></form>',
    );
  }

  /* ── Archivos ── */
  private delivery(doc: string) {
    if (!doc) return this.notFound();
    if(this.fixed && !['albaran-0412.txt','albaran-0413.txt','LEEME.txt'].includes(doc)) {this.blocked=true;return this.page('Documento rechazado','<p>Solo se sirven los albaranes del bar.</p>',403);}
    let name = doc;
    if (this.level === 15 || this.level === 17) name = name.replaceAll("../", "");
    else if (this.level !== 14 && name.includes("..")) return this.page("Petición rechazada", "<p>Nombre de documento no válido.</p>", 400);
    const path = normalize(BASE + "/" + name),
      content = this.files[path];
    if (content === undefined) return this.page("Documento no encontrado", `<p>No existe el archivo <code>${esc(path)}</code></p>`, 404);
    if(path===`/srv/portal/config/${this.envFile}`) {this.configRead=true;if([14,15].includes(this.level) && !this.fixed)this.proof=true;}
    if(this.fixed && path.startsWith(BASE+'/')){this.legitimate=true;this.normalChecks.add('delivery');}
    return this.page("Documento", `<p>Archivo servido: <code>${esc(path)}</code></p>\n<pre>${esc(content)}</pre>`);
  }
  private upload(req: WebRequest) {
    const nombre = (req.body.nombre ?? "").trim(),
      contenido = req.body.contenido ?? "";
    if (!/^[\w.-]{3,60}$/.test(nombre)) return this.page("Logo de mi bar", "<p>El nombre del archivo solo puede llevar letras, números, puntos y guiones.</p>", 400);
    if(this.fixed && (!nombre.toLowerCase().endsWith('.png') || /\.(html?|svg|js|php)(\.|$)/i.test(nombre))) {this.blocked=true;return this.page('Logo rechazado','<p>La muestra no representa una imagen PNG válida.</p>',400);}
    if (!nombre.toLowerCase().includes(".png")) return this.page("Logo de mi bar", "<p>Solo se admiten imágenes PNG.</p>", 400);
    if (contenido.length > 2000) return this.page("Logo de mi bar", "<p>Archivo demasiado grande para esta copia de práctica.</p>", 400);
    // Representación de una imagen en este modelo textual; no interpreta archivos.
    if(this.fixed && /[<>]/.test(contenido)) {this.blocked=true;return this.page('Logo rechazado','<p>El contenido de la muestra no corresponde a la imagen esperada.</p>',400);}
    this.uploads.set(nombre, contenido);
    return this.redirect("/logos/" + nombre);
  }
  private logo(name: string) {
    const content = this.uploads.get(name);
    if (content === undefined) return this.notFound();
    const ext = name.slice(name.lastIndexOf(".") + 1).toLowerCase();
    if(this.fixed && ext==='png')this.legitimate=true;
    if (ext === "png") return this.page("Logo subido", `<p>El servidor entrega <code>${esc(name)}</code> como <code>image/png</code>. El navegador lo pinta como imagen y nada más.</p>`, 200, { headers: { "X-Tipo-Entregado": "image/png" } });
    const type = { html: "text/html", htm: "text/html", svg: "image/svg+xml", js: "text/javascript", php: "application/x-php" }[ext];
    if (!type) return this.page("Logo subido", `<p>El servidor entrega <code>${esc(name)}</code> como un archivo corriente para descargar.</p>`, 200, { headers: { "X-Tipo-Entregado": "application/octet-stream" } });
    if(!this.fixed)this.proof=true;
    return this.page(
      "Archivo subido",
      `<p>El servidor entrega <code>${esc(name)}</code> como <code>${type}</code>, no como imagen: decide por la última extensión del nombre.</p>\n<p>Un navegador lo abriría como parte del portal, con la sesión de quien lo visite.</p>\n<p>Contenido subido:</p>\n<pre>${esc(content)}</pre>\n<p><strong>Incidencia de seguridad:</strong> se ha subido algo que no es una imagen.</p>`,
      200,
      { headers: { "X-Tipo-Entregado": type } },
    );
  }

  handle(req: WebRequest): WebResponse {
    const restricted:Record<number,string[]>={6:['/cesta/cupon'],7:['/cesta/anadir'],8:['/cesta/anadir'],9:['/pedido/confirmar'],10:['/lote/reservar'],11:['/recuperar','/recuperar/nueva'],12:['/recuperar','/recuperar/nueva'],13:['/panel'],14:['/albaran'],15:['/albaran'],16:['/logo'],17:['/albaran']};
    if(this.mode==='filter' && restricted[this.level]?.includes(req.path))return this.page('Función restringida','<p>La restricción impide también el trabajo del bar. Puedes deshacerla eligiendo otra medida.</p>',403);

    const method = req.method.toUpperCase(),
      path = req.path.replace(/\/+$/, "") || "/",
      get = method === "GET",
      post = method === "POST";
    if (!get && !post) return this.plain("405 · Este portal solo entiende GET y POST.\n", 405);
    if (get && path === "/") return this.home();
    if (get && path === "/robots.txt") return this.plain("User-agent: *\nDisallow: /tablon\n");
    if (get && path === "/tablon")
      return this.page("Tablón del barrio", `<p>Se vende futbolín. Razón: Bar El Rincón (preguntar por Tere).</p>\n<p>Se busca quien se dejó un paraguas verde en el reparto del martes. Lo tiene Javi.</p>\n<p>ServiBarrio Digital: «Tu bar, en Internet en una semana. Pregunta por Arturo». (Alguien ha escrito debajo a boli: «y por lo que cuesta darse de baja».)</p>\n<p>Curiosidad: <code>${this.curio("tablon")}</code></p>`);
    if (get && path === "/humans.txt") return this.plain(`Este portal lo hizo Nico en once noches.\nProbado por Tere con el móvil de la pantalla rota.\nCuriosidad: ${this.curio("humanos")}\n`);
    if (this.has("buscar") && get && path === "/buscar") return this.search(req.query.q ?? "");
    if (this.has("cuentas")) {
      if (get && path === "/entrar") return this.loginForm();
      if (post && path === "/entrar") return this.login(req);
      if (get && path === "/panel") return this.panel(req);
      if (post && path === "/salir") return this.redirect("/", { sid: null, cuenta: null });
      if (this.level === 17 && get && path === "/panel/campana") {
        const me = this.identity(req);
        if(this.fixed && me?.rol!=='gerencia' && req.cookies.cuenta)this.blocked=true;
        if (me?.rol !== "gerencia") return this.page("Solo gerencia", "<p>Esta página es solo para gerencia.</p>", 403);
        if(!this.fixed && this.clientLogin && this.configRead)this.proof=true;
        return this.page("Preparación de la campaña de cajas", `<p>Lista de bares, descuentos pactados y márgenes de la campaña.</p>\n<p>Si has llegado aquí sin ser Mara, la campaña no puede salir esta noche. Esta es la copia de control anterior; la tienda conserva sus correcciones.</p>`);
      }
      if (this.level === 11 || this.level === 12) {
        if (get && path === "/recuperar") return this.page("Recuperar contraseña", '<form method="post" action="/recuperar"><label>Usuario <input name="usuario"></label> <button>Enviar enlace</button></form>');
        if (post && path === "/recuperar") return this.recoverRequest(req.body.usuario ?? "");
        if (get && path === "/correo") return this.inbox();
        if (get && path === "/recuperar/nueva") return this.recoverForm(req.query.token ?? "");
        if (post && path === "/recuperar/nueva") return this.recoverSet(req);
      }
    }
    if (this.has("tienda")) {
      if (get && path === "/catalogo") return this.catalog();
      if (post && path === "/cesta/anadir") return this.addLine(req);
      if (get && path === "/cesta") return this.cartPage(req);
      if (post && path === "/cesta/cupon") return this.coupon(req);
      if (post && path === "/pedido/crear") return this.order(req, "crear");
      if (get && path === "/pedido/pago") return this.order(req, "pago");
      if (post && path === "/pedido/pagar") return this.order(req, "pagar");
      if (post && path === "/pedido/confirmar") return this.order(req, "confirmar");
    }
    if (this.has("lote")) {
      if (get && path === "/lote") return this.lotPage();
      if (post && path === "/lote/reservar") return this.batch([req])[0];
    }
    if (this.has("albaranes")) {
      if (get && path === "/albaranes")
        return this.page(
          "Mis albaranes",
          `<ul>\n${["albaran-0412.txt", "albaran-0413.txt", "LEEME.txt"].map((name) => `<li><a href="/albaran?doc=${name}">${name === "LEEME.txt" ? "Notas de Nico sobre esta carpeta" : name}</a></li>`).join("\n")}\n</ul>`,
        );
      if (get && path === "/albaran") return this.delivery(req.query.doc ?? "");
    }
    if (this.has("logo")) {
      if (get && path === "/logo")
        return this.page(
          "Logo de mi bar",
          '<p>Sube el logo de tu bar para que salga en los albaranes. Solo imágenes PNG.</p>\n<p>En esta copia de práctica no hay archivos de verdad: escribe el nombre que tendría el archivo y, como contenido, cualquier texto.</p>\n<form method="post" action="/logo"><label>Nombre del archivo <input name="nombre" value="logo-rincon.png"></label> <label>Contenido <textarea name="contenido">(aquí irían los datos de la imagen)</textarea></label> <button>Subir</button></form>',
        );
      if (post && path === "/logo") return this.upload(req);
      if (get && path.startsWith("/logos/")) return this.logo(path.slice(7));
    }
    return this.notFound();
  }
  batch(reqs: WebRequest[]): WebResponse[] {
    const lot = (req: WebRequest) => this.has("lote") && req.method.toUpperCase() === "POST" && req.path.replace(/\/+$/, "") === "/lote/reservar";
    if (!reqs.every(lot)) return reqs.map((req) => this.handle(req));
    /* Fallo real de concurrencia: se mira si queda caja y se descuenta después, en dos pasos separados. */
    const allowed = reqs.map((_,i) => this.fixed ? this.stock-i>0 : this.stock > 0);
    if(this.fixed && reqs.length>1 && allowed.some(v=>!v))this.blocked=true;
    return allowed.map((ok) => {
      if (!ok) return this.page("Último lote", '<p>Lo sentimos: ya no quedan cajas de este lote.</p>\n<p><a href="/lote">Volver</a></p>', 409);
      this.stock--;
      this.reservas++;
      if(this.fixed)this.legitimate=true;
      return this.redirect("/lote");
    });
  }
}

export function siteFor(level: number, key: string, seed: string, curio: Curio = (id) => "CT-" + lookalike(seed + "curio" + id).slice(3, 12)): Site {
  if (!Number.isInteger(level) || level < 1 || level > PORTAL_LEVELS) throw new Error("Nivel sin portal de práctica");
  return new Portal(level, key, seed, curio);
}
