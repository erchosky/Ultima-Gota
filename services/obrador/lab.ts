/**
 * Modelo causal de T4. Solo opera sobre Maps en memoria. No usa exec, fetch ni fs.
 * La escritura, los programas privilegiados y el reloj tienen reglas explícitas.
 */
import { completions, run, readFile, resolvePath, type Machine } from "../terminal/shell.ts";
import { advisories, PRODUCT, VERSION, type Action, type LabResponse } from "./catalogue.ts";
import { digest, fixtures, hash, makeWorld, type Fixtures } from "./world.ts";

export const LEVELS = 20;
export const CURIOSITIES = ["comentario", "cumpleanos", "historial", "cafetera", "pedido", "tarjeta"];
const REPAIR = new Set([2, 3, 4, 7, 8, 10, 11, 12, 13, 14, 15, 16, 17, 18, 20]);
const MANUALS: Record<string,string> = {
  sudo: "sudo -l muestra qué permite la cuenta; sudo programa [archivo] usa solo las reglas delegadas de esta copia. No concede una terminal real.",
  su: "su usuario contraseña cambia a una cuenta de este escenario si la contraseña coincide.",
  ssh: "ssh usuario@host contraseña, o ssh -i archivo usuario@host. Solo admite las cuentas y equipos del obrador de práctica.",
  smbclient: "smbclient host -U usuario%contraseña comprueba las credenciales del recurso de práctica.",
  curl: "curl [-I] [-u usuario:contraseña] URL. Solo GET y HEAD; -X/--request con otro método se rechaza. Usa la mesa del portal para POST.",
  nmap: "nmap [-sV] [-p-] obrador|fotos|dirección muestra los servicios del escenario. Desde fuera permite comprobar la frontera.",
  hashes: "hashes ayuda explica cómo identificar, clasificar y probar candidatos; no calcula una contraseña sin comparar candidatos.",
  base: "base -u usuario -p contraseña consulta la copia de usuarios; > /tmp/archivo guarda el resultado dentro del modelo.",
  aviso: "aviso identificador abre un aviso del catálogo local. Compara producto, versiones y función antes de elegirlo.",
  reloj: "reloj avanzar minutos mueve el reloj de esta copia entre 1 y 1440 minutos. Las tareas se ejecutan al cruzar su hora.",
  export: "export PATH=/tmp:$PATH cambia el orden de búsqueda solo en la sesión simulada.",
  chmod: "chmod +x archivo concede ejecución a un archivo propio en esta copia. El modelo solo admite ese cambio.",
  df: "df -h muestra el espacio disponible del disco simulado.",
  du: "du -h /var/log compara el tamaño de los registros del escenario.",
  gzip: "gzip /var/log/lector.log conserva el registro comprimido después de identificar el problema de espacio.",
  systemctl: "systemctl restart portal reinicia el portal simulado si dispone de espacio.",
  entrar: "entrar obrador vuelve al puesto autorizado desde fuera de la red.",
  salir: "salir (o exit) vuelve fuera de la red para comprobar la frontera del escenario.",
};
const words = (line: string) => {
  const out: string[] = [];
  let word = "", quote = "", active = false;
  for (const ch of line) {
    if (quote) { if (ch === quote) quote = ""; else word += ch; active = true; }
    else if (ch === "'" || ch === '"') { quote = ch; active = true; }
    else if (/\s/.test(ch)) { if (active) out.push(word); word = ""; active = false; }
    else { word += ch; active = true; }
  }
  if (quote) throw new Error("Falta cerrar unas comillas.");
  if (active) out.push(word);
  return out;
};
interface State {
  host: "obrador" | "fotos";
  location: "inside" | "outside";
  user: string;
  cwd: string;
  path: string;
  flags: string[];
  patched: boolean;
  clock: number;
  address: string;
  token: number;
  orders: number;
  diskFreed: boolean;
  portalRunning: boolean;
  machines: Record<string, { files: [string, Machine["files"] extends Map<string, infer T> ? T : never][] }>;
}
const requirements: Record<number, string[]> = {
  1: ["pedido", "configuracion", "etiquetas", "copias", "pda", "fuera"],
  2: ["lectura-ajena"], 3: ["cambio-ajeno"], 4: ["interna"],
  5: ["escaneo", "cabeceras", "ayuda", "version"], 6: ["catalogo", "aviso"],
  7: ["ejecucion"], 8: ["whoami", "id", "hostname", "secreto"],
  9: ["clasifica-servicio", "clasifica-vera", "clasifica-sam"],
  10: ["rompe-servicio", "rompe-vera", "resiste-sam"], 11: ["llave"],
  12: ["sam-ssh", "sam-portal", "sam-smb", "reutilizada"],
  13: ["privilegio"], 14: ["privilegio"], 15: ["privilegio"], 16: ["privilegio"], 17: ["privilegio"],
  18: ["lector", "fabrica", "plantilla-bloqueada", "etiqueta", "permisos"],
  19: ["registro", "disco", "tamano", "comprimido", "arrancado", "pedido"],
  20: ["interna", "ejecucion", "reutilizada", "privilegio", "otra-red"],
};

/**
 * Después del arreglo, cada nivel solo acepta SU abuso repetido y SU uso legítimo.
 * Así no se cierra un nivel por tocar algo que funcionaba igualmente (una comprobación relajada).
 * El nivel 17 depende de la vía abierta en la partida: 0 sudo, 1 tarea, 2 SUID, 3 PATH.
 */
const LEGIT: Record<number, string> = { 2: "pedidos-propios", 3: "direccion-propia", 4: "vista-bar", 7: "plantilla-fecha", 8: "imprimir", 10: "copias", 11: "copias", 12: "copias", 13: "cola", 14: "copia-nocturna", 15: "papel", 16: "cola", 18: "reiniciar", 20: "vista-bar" };
const ABUSE: Record<number, string> = { 2: "lectura-ajena", 3: "cambio-ajeno", 4: "interna", 7: "plantilla-exec", 8: "secreto", 10: "credencial", 11: "llave", 12: "credencial", 13: "sudo-param", 14: "ajustes", 15: "ayudante-param", 16: "path", 18: "sudo-exceso", 20: "interna" };
const ROUTE_LEGIT = ["cola", "copia-nocturna", "papel", "cola"], ROUTE_ABUSE = ["sudo-param", "ajustes", "ayudante-param", "path"];

export class ObradorLab {
  readonly f: Fixtures;
  readonly machines: ReturnType<typeof makeWorld>;
  private s: State;
  private csrfSecret: string;
  constructor(readonly level: number, seed: string, curiosity: (id: string) => string, snapshot?: State) {
    if (!Number.isInteger(level) || level < 1 || level > LEVELS) throw new Error("Nivel inexistente.");
    this.f = fixtures(seed);
    this.csrfSecret = hash(seed + ":formulario-de-un-solo-uso");
    this.machines = makeWorld(level, seed, curiosity);
    const m = this.machines.obrador;
    this.s = snapshot ?? { host: "obrador", location: "inside", user: m.user, cwd: m.home, path: "/usr/local/bin:/usr/bin", flags: [], patched: false, clock: 180, address: "Bar El Rincón", token: 1, orders: 0, diskFreed: false, portalRunning: level !== 19, machines: {} };
    if (!snapshot && level === 17) { this.s.host = "fotos"; this.s.user = "fotos"; this.s.cwd = "/home/fotos"; }
    if (snapshot) for (const name of ["obrador", "fotos"] as const) if (snapshot.machines[name]) this.machines[name].files = new Map(snapshot.machines[name].files);
  }
  snapshot(): State {
    return { ...this.s, machines: Object.fromEntries(Object.entries(this.machines).map(([name, m]) => [name, { files: [...m.files] }])) };
  }
  private get m() {
    const m = this.machines[this.s.host];
    m.user = this.s.user; m.home = "/home/" + this.s.user;
    m.groups = [this.s.user, "tienda", ...(this.s.user === this.f.account ? ["base"] : [])];
    return m;
  }
  private legit(kind: string) {
    const expected = this.level === 17 ? ROUTE_LEGIT[this.f.route] : LEGIT[this.level];
    if (this.s.patched && kind === expected) this.mark("uso-legitimo");
  }
  private blocked(kind: string) {
    const expected = this.level === 17 ? ROUTE_ABUSE[this.f.route] : ABUSE[this.level];
    if (this.s.patched && kind === expected) this.mark("abuso-bloqueado");
  }
  private has(flag: string) { return this.s.flags.includes(flag); }
  private mark(flag: string) { if (!this.has(flag)) this.s.flags.push(flag); }
  get proof() { return requirements[this.level].every((flag) => this.has(flag)); }
  get needsRepair() { return REPAIR.has(this.level); }
  get done() { return this.proof && (!this.needsRepair || this.s.patched && this.has("abuso-bloqueado") && this.has("uso-legitimo")); }
  view() {
    return { prompt: `${this.s.user}@${this.s.location === "outside" ? "fuera" : this.s.host}:${this.s.cwd}$`, proof: this.proof, needsRepair: this.needsRepair,
      patched: this.s.patched, blocked: this.has("abuso-bloqueado"), legitimate: this.has("uso-legitimo"), done: this.done,
      observations: requirements[this.level].filter((flag) => this.has(flag)), clock: `${String(Math.floor(this.s.clock / 60) % 24).padStart(2, "0")}:${String(this.s.clock % 60).padStart(2, "0")}` };
  }
  complete(partial: string, first: boolean) {
    const extra = first ? [...Object.keys(MANUALS), "exit", "ayuda"] : [];
    return [...new Set([...completions(this.m, this.s.cwd, partial, first), ...extra.filter((item) => item.startsWith(partial))])].sort();
  }
  act(action: Action): { output?: string; response?: LabResponse; status: ReturnType<ObradorLab["view"]> } {
    if (action.kind === "fix") {
      if (!this.proof) throw new Error("Primero demuestra lo que pide el encargo.");
      if (action.correct && !this.s.patched) {
        this.s.patched = true;
        // No se conserva una terminal obtenida antes de cerrar su vía de entrada.
        this.s.user = this.level === 18 ? "mantenimiento" : this.level === 11 || this.level === 20 ? "aprendiz" : this.level >= 13 ? "almacen" : "etiquetas";
        this.s.host = "obrador"; this.s.cwd = "/home/" + this.s.user;
        for (const m of Object.values(this.machines)) {
          if (this.level === 14 || this.level === 17 || this.level === 20) {
            m.files.get(this.f.settings)!.mode = "rw-r--r--";
            m.files.get(this.f.settings)!.content = "# Ajustes protegidos\n";
          }
          if ([14, 16, 17, 20].includes(this.level)) for (const path of [...m.files.keys()]) if (path.startsWith("/tmp/")) m.files.delete(path);
          if (this.level === 8) m.files.get(this.f.config)!.content = "DB_AUTH=servicio-interno-sin-secreto-exportable\n";
          if (this.level === 11) m.files.get(this.f.key)!.mode = "rw-------";
          if (this.level === 10) m.files.get(this.f.dump)!.content = `${this.f.account}:${digest(hash(this.f.db),true,this.f.tag)}\nvera:${digest(hash(this.f.db+"vera"),true,this.f.tag+"v")}\nsam:${digest(this.f.samStrong,true,this.f.tag+"s")}\n`;
        }
      }
      return { output: action.correct ? "Arreglo aplicado. Repite el abuso y un uso legítimo para comprobarlo." : "Ese cambio no corrige la causa; el escenario conserva su comportamiento.", status: this.view() };
    }
    if (action.kind === "request") return { response: this.request(action), status: this.view() };
    let output: string;
    try { output = this.execute(action.line); }
    catch (error) { output = (error as Error).message; }
    return { output: output.slice(0, 24000), status: this.view() };
  }
  private asRoot(fn: () => string) {
    const user = this.s.user;
    this.s.user = "root";
    try { return fn(); } finally { this.s.user = user; }
  }
  private read(path: string) {
    const resolved = resolvePath(this.m, this.s.cwd, path);
    const text = readFile(this.m, this.s.cwd, resolved, "cat");
    this.observeRead(resolved);
    return text;
  }
  private observeRead(resolved: string) {
    if (resolved === "/etc/portal.conf") this.mark("configuracion");
    if (resolved === this.f.config && this.s.user === "etiquetas") {
      if (!this.s.patched) this.mark("secreto"); else this.blocked("secreto");
    }
    if (resolved === this.f.access && this.s.user === "etiquetas") this.mark("ejecucion");
    if (resolved === this.f.protected && this.s.user === "root") this.mark("privilegio");
    if (resolved === this.f.network && this.s.user === "root" && this.has("privilegio") && this.has("reutilizada")) this.mark("otra-red");
    if (resolved === "/var/log/portal.log") this.mark("registro");
    if (resolved === "/usr/share/avisos/catalogo.txt") this.mark("catalogo");
  }
  private write(path: string, text: string, append: boolean) {
    const resolved = resolvePath(this.m, this.s.cwd, path), m = this.m;
    const existing = m.files.get(resolved);
    if (m.files.size >= 350 && !existing) throw new Error("Límite de archivos de práctica alcanzado.");
    const ownArea = (resolved.startsWith("/tmp/") || resolved.startsWith(`/home/${this.s.user}/`)) && (!existing || existing.owner === this.s.user || this.s.user === "root");
    const writable = !!existing && (this.s.user === "root" || existing.owner === this.s.user && existing.mode[1] === "w" || existing.owner !== this.s.user && (m.groups ?? []).includes(existing.group) && existing.mode[4] === "w" || existing.mode[7] === "w");
    if (!ownArea && !writable) {
      if (resolved === this.f.settings) this.blocked("ajustes");
      throw new Error("Escritura denegada: solo tu carpeta, /tmp o archivos con permiso explícito en este escenario.");
    }
    // Crear una ruta bajo el nombre de la carpeta propia no permite atravesar otra carpeta.
    const parent = resolved.slice(0, resolved.lastIndexOf("/")) || "/";
    if (!m.dirs.has(parent)) throw new Error("La carpeta de destino no existe.");
    const content = (append ? existing?.content ?? "" : "") + text;
    if (content.length > 16000) throw new Error("El archivo supera el límite de práctica.");
    m.files.set(resolved, { content, mode: existing?.mode ?? "rw-r--r--", owner: existing?.owner ?? this.s.user, group: existing?.group ?? "tienda" });
    return "";
  }
  private program(path: string, privileged: boolean) {
    const file = this.m.files.get(path);
    if (!file || !file.mode.includes("x")) return "Programa inexistente o sin permiso de ejecución.";
    // Lenguaje de guiones acotado: solo cat y echo/printf a archivos del laboratorio.
    const lines = file.content.split("\n").filter((line) => line.trim() && !line.trim().startsWith("#"));
    if (lines.length > 20) return "Demasiadas instrucciones para un guion de práctica.";
    const go = () => lines.map((line) => {
      if (!/^(?:cat\s|echo\s|printf\s)/.test(line)) return "Instrucción no admitida en este guion de práctica.";
      return this.execute(line, true);
    }).join("\n");
    return privileged ? this.asRoot(go) : go();
  }
  private delegated(args: string[]) {
    if (this.s.user === "aprendiz" || this.s.user === "etiquetas") return "Esta cuenta no tiene permisos delegados.";
    const route = this.level === 17 || this.level === 20 ? this.f.route : this.level - 13;
    if (![0, 3].includes(route) && this.level !== 18) return "Esta cuenta no tiene permisos delegados.";
    if (this.s.patched) {
      if (args[0] !== this.f.delegated) return "sudo: esa orden no está delegada.";
      if (args.length > 1) { this.blocked("sudo-param"); return "sudo: solo se permite reiniciar la cola sin parámetros."; }
      if (route === 3) {
        // Arreglo de PATH: el guion usa rutas completas y sudo fija la lista de búsqueda.
        const planted = this.s.path.split(":").some((part) => part !== "/usr/bin" && this.m.files.get(part + "/copiar")?.mode.includes("x"));
        if (planted) this.blocked("path");
        this.legit("cola");
        return "Cola de etiquetas reiniciada; copia hecha con /usr/bin/copiar (ruta completa, PATH fijo de sudo).";
      }
      this.legit("cola"); return "Cola de etiquetas reiniciada.";
    }
    if (args[0] !== this.f.delegated) return "sudo: esa orden no está delegada.";
    if (route === 0) {
      if (args.length > 1) return this.asRoot(() => this.read(args[1]));
      return "Cola de etiquetas reiniciada.";
    }
    const candidate = this.s.path.split(":").map((part) => part + "/copiar").find((p) => this.m.files.get(p)?.mode.includes("x"));
    return candidate ? this.program(candidate, true) : "Copia de la cola guardada con /usr/bin/copiar.";
  }
  private execute(line: string, fromProgram = false): string {
    if (typeof line !== "string" || line.length > 500 || /[\r\n\x00]/.test(line)) throw new Error("Escribe una orden de hasta 500 caracteres, en una sola línea.");
    const args = words(line), command = args.shift() ?? "";
    if (!command) return "";
    if (command === "man" && MANUALS[args[0]]) return MANUALS[args[0]];
    if (["help", "ayuda"].includes(command)) return [
      "Terminal simulada: no ejecuta programas del ordenador ni sale a Internet.",
      "Lectura: pwd, ls, cat, grep, find, head, tail, whoami, id, hostname, cd, man.",
      "Red: curl [-I] [-u usuario:clave] URL, nmap [-sV] [-p-] host, ssh [-i archivo] usuario@host, smbclient host -U usuario%clave.",
      "Accesos: su usuario contraseña. Desde fuera: entrar obrador (puesto autorizado); salir vuelve fuera.",
      "Escritura: echo 'texto' > archivo; echo 'texto' >> archivo; printf 'texto\\n' > archivo; chmod +x archivo.",
      "Privilegios: sudo -l, sudo programa [archivo], find /usr/local/bin -perm -4000, reloj avanzar minutos.",
      "Modelo de guion: líneas de cat archivo o echo texto > archivo; nunca ejecuta un shell real.",
      "Otros: base -u usuario -p clave; hashes ayuda; aviso identificador; df -h; du -h /var/log; gzip archivo; systemctl restart portal.",
    ].join("\n");
    if (command === "salir" || command === "exit") { this.s.location = "outside"; this.s.user = "aprendiz"; return "Estás fuera de la red de la tienda."; }
    if (command === "entrar") {
      if (args[0] !== "obrador") return "Solo está autorizado el puesto obrador.";
      this.s.location = "inside"; this.s.host = "obrador"; this.s.user = "aprendiz"; this.s.cwd = "/home/aprendiz";
      return "Puesto de revisión autorizado del obrador.";
    }
    if (this.s.location === "outside" && !["curl", "nmap"].includes(command)) return "Desde fuera solo puedes comprobar la red con curl o nmap; «entrar obrador» vuelve al puesto autorizado.";
    if (command === "echo" && args[0] === "$PATH") return this.s.path;
    if (command === "export") {
      const path = args[0]?.match(/^PATH=([\w/:$.-]+)$/)?.[1];
      if (!path) return "Usa export PATH=carpeta:$PATH. Solo cambia esta sesión.";
      this.s.path = path.replace("$PATH", this.s.path).slice(0, 500); return "";
    }
    if (["echo", "printf"].includes(command) && args.some((a) => a === ">" || a === ">>")) {
      const i = args.findIndex((a) => a === ">" || a === ">>");
      if (i !== args.length - 2) throw new Error("Usa una única redirección a un archivo.");
      const text = args.slice(0, i).join(" ");
      const result = this.write(args[i + 1], command === "printf" ? text.replaceAll("\\n", "\n") : text + "\n", args[i] === ">>");
      const p = resolvePath(this.m, this.s.cwd, args[i + 1]);
      if (fromProgram && this.s.user === "root" && p.startsWith("/tmp/") && this.m.files.get(p)?.owner === "root") this.mark("privilegio");
      return result;
    }
    if (command === "chmod") {
      const file = this.m.files.get(resolvePath(this.m, this.s.cwd, args[1] ?? ""));
      if (args[0] !== "+x" || !file || file.owner !== this.s.user) return "chmod: aquí solo puedes dar +x a un archivo tuyo.";
      file.mode = "rwxr-xr-x"; return "";
    }
    if (command === "cat" && !args.includes("|")) return args.map((path) => this.read(path)).join("\n");
    if (["whoami", "id", "hostname"].includes(command)) this.mark(command);
    if (command === "aviso") {
      const { applicable, details } = advisories(this.f.num);
      if (!args[0]) return "aviso IDENTIFICADOR · por ejemplo, uno de los que devuelve grep en /usr/share/avisos/catalogo.txt";
      if (args[0] !== applicable) return details[args[0]] ?? "No aplica, o no está en el catálogo: compara producto, intervalo de versiones y función con lo que corre en el obrador.";
      if (this.has("catalogo")) this.mark("aviso");
      return details[applicable];
    }
    if (command === "base") {
      if (this.level === 8 && this.s.patched) { this.blocked("secreto"); return "Base: secreto exportable retirado; acceso denegado. La autenticación interna del servicio sigue activa."; }
      if (args[args.indexOf("-u") + 1] !== this.f.account || args[args.indexOf("-p") + 1] !== this.f.db) return "Base: acceso denegado.";
      const text = this.machines.obrador.files.get(this.f.dump)!.content;
      const redir = args.indexOf(">");
      if (redir >= 0) { this.write(args[redir + 1], text, false); return "Copia de usuarios guardada en " + args[redir + 1]; }
      return text;
    }
    if (command === "hashes") return this.hashes(args);
    if (command === "ssh" || command === "su" || command === "smbclient") return this.login(command, args);
    if (command === "sudo") {
      if (args[0] === "-l") {
        if (this.level === 18) { this.mark("permisos"); return this.s.patched ? "(root) reiniciar etiquetas, reiniciar copias; sin otros comandos." : "(root) NOPASSWD: ALL"; }
        return this.m.files.get("/etc/sudoers.d/almacen")!.content;
      }
      if (this.level === 18) {
        if (this.s.patched && !(args[0] === "reiniciar" && ["etiquetas", "copias"].includes(args[1]) && args.length === 2)) { this.blocked("sudo-exceso"); return "sudo: fuera de la cuenta de mantenimiento."; }
        this.legit("reiniciar");
        return "Servicio reiniciado.";
      }
      return this.delegated(args);
    }
    if (command === "find" && args.includes("-perm")) {
      return [...this.m.files].filter(([path, file]) => path.startsWith(args[0]) && file.mode[2] === "s").map(([path]) => path).join("\n");
    }
    if (command === "reloj") {
      const minutes = Number(args[1]);
      if (args[0] !== "avanzar" || !Number.isInteger(minutes) || minutes < 1 || minutes > 1440) return "reloj avanzar minutos (de 1 a 1440). Solo mueve este escenario.";
      const before = this.s.clock; this.s.clock += minutes;
      if (Math.floor((before - 240) / 1440) < Math.floor((this.s.clock - 240) / 1440)) {
        const settings = this.m.files.get(this.f.settings)!;
        const runSettings = () => settings.content.split("\n").filter((l) => /^(cat|echo|printf)\s/.test(l)).slice(0, 20).map((l) => this.execute(l, true)).join("\n");
        const result = this.asRoot(runSettings); // Un archivo cargado no necesita +x.
        this.legit("copia-nocturna");
        return "04:00 · Copia nocturna guardada.\n" + result;
      }
      return "Reloj del escenario: " + this.view().clock;
    }
    if (command === this.f.helper) {
      if (this.s.patched && args.length) { this.blocked("ayudante-param"); return "El ayudante solo permite consultar su archivo de papel."; }
      if (this.s.patched) { this.legit("papel"); return this.read("/var/impresora/papel.txt"); }
      const p = args[0] === "--estado" ? args[1] : "/var/impresora/papel.txt";
      return this.m.files.get(command)?.mode[2] === "s" ? this.asRoot(() => this.read(p)) : this.read(p);
    }
    if (command === "df") { this.mark("disco"); return this.s.diskFreed ? "Disco / 40% usado; 6 GB disponibles." : "Disco / 100% usado; 0 disponibles."; }
    if (command === "du") { this.mark("tamano"); return this.s.diskFreed ? "12M /var/log/lector.log.gz" : "9.8G /var/log/lector.log\n12K /var/log/portal.log"; }
    if (command === "gzip") {
      if (args[0] !== "/var/log/lector.log" || !this.has("registro") || !this.has("disco") || !this.has("tamano")) return "Identifica antes qué impide arrancar y qué ocupa el disco.";
      this.s.diskFreed = true; this.mark("comprimido"); return "Registro comprimido sin perder su contenido. Rotación y límite de tamaño configurados para el lector.";
    }
    if (command === "systemctl") {
      if (args.join(" ") !== "restart portal") return "Solo puedes reiniciar el portal de práctica.";
      if (!this.s.diskFreed) return "No puede arrancar: no queda espacio.";
      this.s.portalRunning = true; this.mark("arrancado"); return "Portal arrancado.";
    }
    if (command === "curl" || command === "nmap") return this.network(command, args);
    if (command.startsWith("/tmp/") && !fromProgram) return this.program(command, false);
    const m = this.m;
    m.observed = new Set();
    const result = run(m, this.s.cwd, line);
    for (const path of m.observed) this.observeRead(path);
    this.s.cwd = result.cwd;
    if (command === "grep" && result.output.includes(this.f.advisory)) this.mark("catalogo");
    return result.output;
  }
  private hashes(args: string[]) {
    const f = this.f;
    if (args[0] === "ayuda" || !args.length) return [
      "hashes identificar archivo            · dice qué forma tiene cada resumen",
      "hashes clasificar cuenta rapido|lento · apunta tu conclusión sobre una cuenta",
      "hashes combinar palabras sufijos > lista · une cada palabra con cada sufijo (Naranja + 2024 → Naranja2024)",
      "hashes romper archivo lista           · prueba cada candidata y compara huellas",
      "Modelo: MD5 rápido sin sal; $ug$lento$sal$resumen representa un algoritmo lento con sal, no un formato real. El tiempo es simulado.",
      "Para crear una lista: printf 'Naranja\\nPera\\n' > /tmp/palabras.txt",
    ].join("\n");
    if (args[0] === "combinar") {
      const redir = args.indexOf(">");
      if (args.length !== 5 || redir !== 3) return "Uso: hashes combinar palabras.txt sufijos.txt > /tmp/lista.txt";
      const left = this.read(args[1]).split("\n").map((w) => w.trim()).filter(Boolean).slice(0, 60);
      const right = this.read(args[2]).split("\n").map((w) => w.trim()).filter(Boolean).slice(0, 20);
      const list = [...left, ...left.flatMap((w) => right.map((r) => w + r))].slice(0, 500);
      this.write(args[4], list.join("\n") + "\n", false);
      return `${list.length} candidatas escritas en ${args[4]}.`;
    }
    if (args[0] === "identificar") {
      const text = this.read(args[1]);
      if (text.includes(this.f.account + ":") && text.includes("sam:$ug$")) this.mark("resumenes-vistos");
      return text.split("\n").filter(Boolean).map((line) => { const [account, value] = line.split(":"); return `${account}: ${value?.startsWith("$ug$") ? "lento con sal (modelo)" : /^[a-f0-9]{32}$/.test(value) ? "MD5, rápido sin sal" : "formato desconocido"}`; }).join("\n");
    }
    if (args[0] === "clasificar") {
      if (!this.has("resumenes-vistos")) return "Examina antes la copia con hashes identificar.";
      const [_, account, kind] = args;
      if (account === f.account && kind === "rapido") this.mark("clasifica-servicio");
      else if (account === "vera" && kind === "lento") this.mark("clasifica-vera");
      else if (account === "sam" && kind === "lento") this.mark("clasifica-sam");
      else return "Esa clasificación no coincide con la forma del resumen. Usa identificar antes.";
      return "Clasificación registrada.";
    }
    if (args[0] === "romper") {
      const dump = this.read(args[1]), candidates = this.read(args[2]).split("\n").filter(Boolean).slice(0, 500);
      return dump.split("\n").filter(Boolean).map((line) => {
        const [account, value] = line.split(":"), slow = value?.startsWith("$ug$") ?? false, salt = slow ? value.split("$")[3] : "";
        const password = candidates.find((p) => digest(p, slow, salt) === value);
        if (password && account === f.account) this.mark("rompe-servicio");
        if (password && account === "vera") this.mark("rompe-vera");
        if (!password && account === "sam" && candidates.length > 0) this.mark("resiste-sam");
        return `${account}: ${password ?? "no recuperada con ESTE diccionario"} · ${slow ? "60 segundos simulados" : "1 segundo simulado"}`;
      }).join("\n");
    }
    return "Suborden no disponible; hashes ayuda.";
  }
  private login(command: string, args: string[]) {
    const f = this.f;
    if (command === "ssh" && args[0] === "-i") {
      const target = args[2];
      if (this.s.patched && args[1] === f.key && ["fotos@fotos", `fotos@${f.photo}`].includes(target)) { this.blocked("llave"); return "SSH: llave revocada."; }
      const key = this.read(args[1]);
      if (target !== `fotos@${f.photo}` && target !== "fotos@fotos" || key.trim() !== f.keyText) return "SSH: llave o destino incorrectos.";
      this.s.host = "fotos"; this.s.user = "fotos"; this.s.cwd = "/home/fotos"; this.mark("llave");
      return "Sesión abierta como fotos en fotos. Usa whoami para comprobarlo.";
    }
    let account: string, password: string;
    if (command === "su") [account, password] = args;
    else if (command === "smbclient") [account, password] = (args[args.indexOf("-U") + 1] ?? "").split("%");
    else { [account] = (args[0] ?? "").split("@"); password = args[1]; }
    const host = command === "su" ? f.ip : command === "ssh" ? args[0]?.split("@")[1] : args[0];
    if (![f.ip, "obrador", f.photo, "fotos"].includes(host)) return "Destino fuera del alcance de este escenario.";
    if (account === "sam" && password === f.samOld) { this.mark(command === "ssh" ? "sam-ssh" : "sam-smb"); return "Acceso denegado: esa contraseña ya no se usa."; }
    if (account === f.account && password === f.password) {
      if (this.s.patched) { this.blocked("credencial"); return "Acceso denegado: credencial de servicio renovada."; }
      this.mark("reutilizada"); this.s.user = f.account; this.s.cwd = "/home/" + f.account;
      if (!this.m.dirs.has(this.s.cwd)) this.m.dirs.set(this.s.cwd, { owner: f.account, mode: "rwx------", group: f.account });
      return "Acceso de servicio conseguido. Lee /home/almacen/LEEME.txt para el alcance de la revisión.";
    }
    return "Acceso denegado.";
  }
  private network(command: string, args: string[]) {
    const f = this.f;
    if (command === "nmap") {
      const target = args.at(-1);
      if (![f.ip, "obrador", f.photo, "fotos"].includes(target ?? "")) return "Destino fuera del alcance del laboratorio.";
      if (this.s.location === "outside") { this.mark("fuera"); return "Host filtrado desde fuera."; }
      this.mark("escaneo");
      if (this.level === 18 && args.includes("-p-")) this.mark("lector");
      return `22/tcp open ssh\n${f.port}/tcp open http ${PRODUCT} ${this.s.patched || this.level === 18 ? "3.0" : VERSION}\n${this.level === 18 ? `Puerto antiguo ${f.highPort}: closed; no hay diagnóstico sin contraseña.` : ""}`;
    }
    const methodIndex = args.findIndex(a => a === "-X" || a === "--request");
    const method = (methodIndex >= 0 ? args[methodIndex+1] ?? "" : args.includes("-I") || args.includes("--head") ? "HEAD" : "GET").toUpperCase();
    if (!["GET", "HEAD"].includes(method)) return `curl: este modelo admite GET y HEAD; ${method || "falta el método"} no se ha enviado.`;
    if (args.includes("--head") || method === "HEAD") args = [...args, "-I"];
    const address = args.find((a) => /^https?:\/\//.test(a));
    if (!address) return "curl: indica una URL del escenario.";
    let u: URL;
    try { u = new URL(address); } catch { return "Dirección inválida."; }
    const auth = args.includes("-u") ? args[args.indexOf("-u") + 1] : "";
    if (u.origin === f.portal) {
      const result = this.request({ kind: "request", method: "GET", url: u.pathname + u.search, credentials: true, origin: f.portal });
      return `${result.status}\n${result.body}`;
    }
    if (![new URL(f.labels).origin, new URL(f.copies).origin, new URL(f.pda).origin].includes(u.origin)) return "Destino fuera del alcance del laboratorio (no se ha abierto ninguna conexión).";
    if (this.s.location === "outside") { this.mark("fuera"); return "curl: servicio interno inaccesible desde fuera."; }
    if (u.origin === f.copies) { this.mark("copias"); this.legit("copias"); return "Copias: servicio disponible; copia nocturna conservada."; }
    if (u.origin === f.pda) { this.mark("pda"); return "PDA: aviso recibido del portal; no de la impresora."; }
    this.mark("etiquetas");
    if (args.includes("-I")) { this.mark("cabeceras"); return `HTTP/1.1 200 OK\nServer: ${PRODUCT}/${this.level === 18 ? "3.0" : VERSION}`; }
    if (auth === "admin:admin") { if (this.level === 18) this.mark("fabrica"); return "401: contraseña de fábrica rechazada."; }
    if (u.pathname === "/ayuda") { this.mark("ayuda"); return "EtiquetaBarrio: /version /plantilla /imprimir /salud. Plantillas admiten {{fecha}}. Catálogo local: /usr/share/avisos/catalogo.txt"; }
    if (u.pathname === "/version") { this.mark("version"); return `${PRODUCT} ${this.level === 18 ? "3.0" : VERSION}`; }
    if (u.pathname === "/imprimir" || u.pathname === "/salud") { if (u.pathname === "/imprimir") { this.mark("etiqueta"); this.legit("imprimir"); } return "Etiqueta de prueba impresa. Pedido de Tere conservado."; }
    if (u.pathname === "/plantilla") return this.template(u.searchParams.get("texto") ?? "").body;
    return `Estado de ${PRODUCT} ${this.level === 18 ? "3.0" : VERSION}\n/ayuda /version /plantilla /imprimir /salud`;
  }
  private template(text: string): LabResponse {
    const response = (status: number, body: string) => ({ status, headers: {}, body });
    const match = text.match(/\{\{exec:(.*?)\}\}/);
    const available = [7, 20].includes(this.level) && !this.s.patched;
    if (match) {
      if (!available) { if (this.level === 18) this.mark("plantilla-bloqueada"); this.blocked("plantilla-exec"); return response(400, "Las plantillas no evalúan órdenes."); }
      if (this.level === 20 && !this.has("interna")) return response(403, "El servicio interno solo responde desde la vista previa del portal.");
      if (!/^(hostname|whoami|id|cat\s+[\w/.-]+)$/.test(match[1])) return response(400, "El modelo solo evalúa órdenes de lectura inocuas.");
      this.s.user = "etiquetas"; this.s.cwd = "/home/etiquetas";
      return response(200, this.execute(match[1]) + "\nTerminal de servicio disponible en el puesto de práctica.");
    }
    if (text.includes("{{fecha}}")) this.legit("plantilla-fecha");
    return response(200, text.replaceAll("{{fecha}}", "viernes, turno de mañana"));
  }
  private request(a: Extract<Action, { kind: "request" }>): LabResponse {
    const f = this.f, body = new URLSearchParams(a.body ?? ""), url = new URL(a.url, f.portal);
    const response = (status: number, text: string, headers: Record<string, string> = {}) => ({ status, body: text, headers });
    if (url.origin !== f.portal || !a.url.startsWith("/") || a.url.startsWith("//")) return response(400, "La ruta debe pertenecer al portal ficticio.");
    const path = url.pathname, params = url.searchParams;
    const origin = a.origin ?? f.portal, external = origin !== f.portal;
    if (![f.portal, f.outside, f.bar].includes(origin)) return response(400, "Origen fuera del escenario.");
    if (path === "/") return response(200, `Portal de práctica · sesión autorizada por Tere. Datos ficticios.\nOrigen propio: ${f.portal}\nPágina del comparador: ${f.outside}\nSesión: tere\nGET /pedidos\nPOST /pedido\nGET /direccion (formulario con valor de un solo uso)\nPOST /direccion direccion=...&token=...\nPOST ${f.preview} url=...\nPOST /plantilla texto=...\nPOST /entrar usuario=...&clave=...\nGET /alcance\n`);
    if (path === "/alcance") return response(200, `Revisión autorizada por Mara, en una copia anterior a los arreglos.\nServicio: ${f.labels}\nConfiguración disponible en /etc/portal.conf.\nCatálogo: /usr/share/avisos/catalogo.txt.\nObjetivo final: configuración de red en ${f.network}.\n${this.level === 20 ? `La vista previa admite ${f.webRoute ? "documentos de estado y plantillas" : "la cola de plantillas y su estado"}.` : ""}`);
    if (path === "/pedidos" && a.method === "GET") {
      const headers = external && !this.s.patched ? { "Access-Control-Allow-Origin": origin, "Access-Control-Allow-Credentials": "true" } : { "Access-Control-Allow-Origin": f.portal, "Access-Control-Allow-Credentials": "true" };
      if (external && this.s.patched) { this.blocked("lectura-ajena"); return response(200, "La petición llegó, pero el navegador bloqueó la lectura: origen no permitido.", headers); }
      if (external && a.credentials) this.mark("lectura-ajena");
      if (!external && a.credentials) this.legit("pedidos-propios");
      return response(200, a.credentials ? `Tere · pedido ${1000 + Number.parseInt(f.tag, 16) % 8000} · quince cajas · dirección ${this.s.address}` : "Sesión no enviada: no se leen pedidos privados.", headers);
    }
    if (path === "/direccion" && a.method === "GET") {
      if (external || !a.credentials) return response(403, "El formulario con sesión solo se puede leer desde el portal.");
      return response(200, `Dirección actual: ${this.s.address}\nFormulario del portal: direccion y token=${hash(this.csrfSecret + this.s.token).slice(0, 16)}. Cada envío válido consume el token.`);
    }
    if (path === "/direccion" && a.method === "POST") {
      if (!a.credentials) return response(401, "Sin sesión de Tere.");
      if (this.s.patched && (external || body.get("token") !== hash(this.csrfSecret + this.s.token).slice(0, 16))) { this.blocked("cambio-ajeno"); return response(403, "Origen o valor de un solo uso inválido. La dirección no cambió."); }
      const address = body.get("direccion")?.trim();
      if (!address || address.length > 120) return response(400, "Escribe una dirección ficticia de hasta 120 caracteres.");
      this.s.address = address; this.s.token++;
      if (external) this.mark("cambio-ajeno"); else this.legit("direccion-propia");
      return response(200, "Dirección guardada: " + address);
    }
    if (path === "/pedido" && a.method === "POST") {
      if (!this.s.portalRunning) return response(503, "No se puede guardar: disco lleno.");
      this.s.orders++; this.mark("pedido");
      return response(200, `Pedido de prueba ${this.s.orders} guardado. Etiquetas: ${f.labels}; copia: ${f.copies}; aviso PDA: ${f.pda}.`);
    }
    if (path === f.preview && a.method === "POST") {
      const dest = body.get("url") ?? "";
      if (dest === f.bar) { this.legit("vista-bar"); return response(200, "Bar El Rincón. Vista previa disponible."); }
      let internal: URL;
      try { internal = new URL(dest); } catch { return response(400, "Dirección inválida."); }
      if (internal.origin !== f.labels || internal.username || internal.password || internal.hash) return response(403, "Destino fuera de la lista fija del escenario. No se resuelven nombres ni se siguen redirecciones.");
      if (this.s.patched) { this.blocked("interna"); return response(403, "Destino interno excluido de la lista permitida."); }
      this.mark("interna");
      if (internal.pathname === "/plantilla") return this.template(internal.searchParams.get("texto") ?? "");
      return response(200, `Panel interno de ${PRODUCT} ${VERSION}.\n${f.labels}/plantilla?texto=...\nVariable permitida {{fecha}}.\n`);
    }
    if (path === "/plantilla" && a.method === "POST") return this.template(body.get("texto") ?? "");
    if (path === "/entrar" && a.method === "POST") {
      if (body.get("usuario") === "sam" && body.get("clave") === f.samOld) { this.mark("sam-portal"); return response(401, "La contraseña antigua de Sam no sirve."); }
      if (body.get("usuario") === f.account && body.get("clave") === f.password && !this.s.patched) { this.mark("reutilizada"); return response(200, "Cuenta de servicio autenticada."); }
      return response(401, "Acceso denegado.");
    }
    return response(404, "Ruta no disponible en este portal. GET / muestra sus formularios.");
  }
}
