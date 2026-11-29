/**
 * Red de práctica de la Temporada 2 (del Acto II en adelante).
 * Todo ocurre en memoria: ninguna orden abre conexiones reales ni sale del proceso del juego.
 * Las máquinas, puertos y servicios son datos; nmap, curl, ssh o ftp los consultan.
 */
import {
  buildMachine,
  commands,
  completions,
  joined,
  manual,
  netOnly,
  prompt as shellPrompt,
  run,
  ShellError,
  splitFlags,
  type Context,
  type Machine,
  type World,
} from "./shell.ts";

export interface HttpRoute {
  status?: number;
  headers?: Record<string, string>;
  body: string;
  /** «usuario:contraseña» exigido con autenticación básica. */
  auth?: string;
  type?: string;
}
export interface Service {
  name: string;
  version?: string;
  /** Lo primero que dice el servicio al conectar con nc. */
  banner?: string;
  bind?: "127.0.0.1" | "0.0.0.0";
  prog?: string;
  pid?: number;
  http?: { server?: string; headers?: Record<string, string>; routes: Record<string, HttpRoute> };
  ftp?: { anonymous?: boolean; users?: Record<string, string>; files: Record<string, string> };
  smb?: { shares: Record<string, { comment: string; guest?: boolean; files?: Record<string, string> }> };
  ssh?: Record<string, { password: string; world: World }>;
}
export interface Host {
  ip: string;
  names?: string[];
  down?: boolean;
  ports: Record<number, Service>;
}
export interface Net {
  hosts: Host[];
  gateway: string;
  /** Respuestas del servidor de nombres del router. /etc/hosts de cada máquina manda sobre ellas. */
  dns?: Record<string, string>;
}
export interface Scenario {
  world: World;
  net?: Net;
}

const TOP_PORTS = [21, 22, 23, 25, 53, 80, 110, 139, 143, 443, 445, 631, 993, 995, 3306, 3389, 5432, 5900, 8080, 8443, 9100];
const WELL_KNOWN: Record<number, string> = { 21: "ftp", 22: "ssh", 23: "telnet", 25: "smtp", 53: "domain", 80: "http", 110: "pop3", 139: "netbios-ssn", 143: "imap", 443: "https", 445: "microsoft-ds", 631: "ipp", 3306: "mysql", 3389: "ms-wbt-server", 5432: "postgresql", 5900: "vnc", 8080: "http-proxy", 8443: "https-alt", 9100: "jetdirect" };
const STATUS: Record<number, string> = { 200: "OK", 301: "Moved Permanently", 401: "Unauthorized", 403: "Forbidden", 404: "Not Found", 418: "I'm a teapot", 500: "Internal Server Error" };
const isIp = (text: string) => /^\d{1,3}(\.\d{1,3}){3}$/.test(text);
const netOf = (ctx: Context) => ctx.net as Net;

function hostsFile(m: Machine) {
  const table = new Map<string, string>();
  for (const line of (m.files.get("/etc/hosts")?.content ?? "").split("\n")) {
    const [ip, ...names] = line.replace(/#.*/, "").trim().split(/\s+/);
    if (isIp(ip ?? "")) for (const name of names) table.set(name.toLowerCase(), ip);
  }
  return table;
}
/** Igual que un sistema real: primero /etc/hosts, después el servidor de nombres. */
function resolveName(net: Net, m: Machine, name: string) {
  if (isIp(name)) return name;
  const key = name.toLowerCase();
  if (key === "localhost") return "127.0.0.1";
  return hostsFile(m).get(key) ?? net.dns?.[key];
}
const hostAt = (net: Net, m: Machine, ip: string) => net.hosts.find((host) => host.ip === (ip === "127.0.0.1" ? m.ip : ip));
function serviceAt(net: Net, m: Machine, ip: string, port: number): Service | "down" | "closed" {
  const host = hostAt(net, m, ip);
  if (!host || host.down) return "down";
  const service = host.ports[port];
  if (!service) return "closed";
  if (service.bind === "127.0.0.1" && ip !== "127.0.0.1") return "closed";
  return service;
}
/** Pista de principiante cuando alguien pega una dirección http:// en una orden que espera solo máquina o IP. */
const httpUrlHint = (target: string) =>
  /^https?:\/\//i.test(target)
    ? "\n  Pista: «http://» solo se usa con curl para pedir páginas web. Aquí escribe solo el nombre o la dirección IP de la máquina."
    : "";
/** Resuelve nombre y puerto o lanza el mismo tipo de error que daría la herramienta real. */
function connect(ctx: Context, tool: string, name: string, port: number) {
  const net = netOf(ctx),
    ip = resolveName(net, ctx.m, name);
  if (!ip) throw new ShellError(`${tool}: no se pudo resolver el nombre «${name}». Prueba con su dirección IP o mira /etc/hosts.` + httpUrlHint(name));
  const service = serviceAt(net, ctx.m, ip, port);
  if (service === "down") throw new ShellError(`${tool}: no se pudo conectar con ${ip} puerto ${port}: no hay ruta hasta esa máquina (¿está encendida?, ¿es esa su dirección?)`);
  if (service === "closed") throw new ShellError(`${tool}: no se pudo conectar con ${ip} puerto ${port}: conexión rehusada (ahí no escucha ningún servicio)`);
  return { ip, service };
}

function expandTargets(net: Net, m: Machine, spec: string) {
  const cidr = spec.match(/^(\d+\.\d+\.\d+)\.\d+\/(\d+)$/);
  if (cidr) {
    if (cidr[2] !== "24") throw new ShellError("nmap: en esta red de práctica solo se escanean rangos /24 (254 direcciones), por ejemplo 10.10.1.0/24");
    return Array.from({ length: 254 }, (_, i) => `${cidr[1]}.${i + 1}`);
  }
  const range = spec.match(/^(\d+\.\d+\.\d+)\.(\d+)-(\d+)$/);
  if (range) {
    const from = Number(range[2]),
      to = Math.min(254, Number(range[3]));
    return Array.from({ length: Math.max(0, to - from + 1) }, (_, i) => `${range[1]}.${from + i}`);
  }
  const ip = resolveName(net, m, spec);
  if (!ip) throw new ShellError(`nmap: no se pudo resolver «${spec}». Escribe una IP, un nombre conocido o un rango como 10.10.1.0/24` + httpUrlHint(spec));
  return [ip];
}
function parsePorts(spec: string | undefined, fast: boolean): number[] | "all" {
  if (spec === undefined) return fast ? TOP_PORTS.slice(0, 12) : TOP_PORTS;
  if (spec === "-" || spec === "1-65535" || spec === "0-65535") return "all";
  const out = new Set<number>();
  for (const part of spec.split(",")) {
    const [from, to] = part.split("-").map(Number);
    if (!Number.isInteger(from) || from < 1 || from > 65535 || (part.includes("-") && (!Number.isInteger(to) || to < from || to > 65535)))
      throw new ShellError("nmap: puertos no válidos. Ejemplos: -p 80   -p 21,22,80   -p 1-1000   -p- (todos)");
    if (part.includes("-") && to - from > 5000) return "all";
    for (let port = from; port <= (part.includes("-") ? to : from); port++) out.add(port);
  }
  return [...out].sort((a, b) => a - b);
}
const reportName = (host: Host) => (host.names?.length ? `${host.names[0]} (${host.ip})` : host.ip);

Object.assign(manual, {
  ps: ["enseña los programas en marcha (procesos). «ps aux» los enseña todos, con su dueño y cuánto procesador y memoria gastan", "ps aux"],
  env: ["enseña las variables de entorno: ajustes con nombre que los programas reciben al arrancar", "env | grep TIENDA"],
  crontab: ["con -l enseña tus tareas programadas. Las del sistema están en /etc/cron.d", "crontab -l"],
  ss: ["enseña qué puertos tiene abiertos esta máquina y qué programa atiende cada uno (-tlnp: TCP, a la escucha, en números, con programa)", "ss -tlnp"],
  ip: ["«ip a» enseña las direcciones de esta máquina; «ip route» enseña por dónde sale a otras redes (la puerta de enlace)", "ip a"],
  ping: ["pregunta a otra máquina si está encendida y responde", "ping -c 2 10.10.1.1"],
  nslookup: ["pregunta al servidor de nombres de la red qué dirección tiene un nombre", "nslookup fotos.tienda.lan"],
  nmap: ["explora la red. -sn busca máquinas encendidas en un rango; sin opciones mira los puertos más comunes de una máquina; -p elige puertos (-p- son todos); -sV pregunta la versión de cada servicio", "nmap -sn 10.10.1.0/24"],
  curl: ["pide una página o un recurso web sin navegador. -I pide solo las cabeceras; -i las enseña junto al contenido; -u usuario:contraseña se identifica. -X GET|HEAD elige un método de lectura; otros métodos se rechazan", "curl -I http://10.10.1.1/"],
  nc: ["abre una conexión con un puerto y enseña lo primero que dice el servicio (su cartel de bienvenida)", "nc 10.10.1.20 22"],
  ftp: ["se conecta a un servidor de archivos FTP. Dentro: ls, get archivo, bye", "ftp 10.10.1.30"],
  smbclient: ["carpetas compartidas de Windows/Samba. -L lista las de una máquina; con //máquina/carpeta entras. -N significa «sin contraseña»", "smbclient -L //10.10.1.20 -N"],
  ssh: ["abre una terminal en otra máquina con un usuario de allí. Para volver: exit", "ssh sam@10.10.1.20"],
});
for (const name of ["ps", "env", "crontab", "ss", "ip", "ping", "nslookup", "nmap", "curl", "nc", "ftp", "smbclient", "ssh", "printenv", "netstat", "ifconfig", "dig", "host"]) netOnly.add(name);

Object.assign(commands, {
  ps: (args: string[], _stdin: string | null, { m }: Context) => {
    const everyone = args.some((arg) => /a|e/.test(arg.replace(/^-/, "")));
    const own = [
      { user: m.user, pid: 4211, cpu: 0, mem: 0.1, cmd: "-bash" },
      { user: m.user, pid: 4290, cpu: 0, mem: 0.1, cmd: "ps " + args.join(" ") },
    ];
    const rows = everyone ? [...(m.procs ?? []), ...own] : own;
    return joined([
      "USER       PID  %CPU %MEM COMMAND",
      ...rows.map((p) => `${p.user.padEnd(9)} ${String(p.pid).padStart(4)}  ${p.cpu.toFixed(1).padStart(4)} ${p.mem.toFixed(1).padStart(4)} ${p.cmd}`),
    ]);
  },
  env: (_args: string[], _stdin: string | null, { m }: Context) =>
    joined(Object.entries({ USER: m.user, HOME: m.home, SHELL: "/bin/bash", LANG: "es_ES.UTF-8", PATH: "/usr/local/bin:/usr/bin:/bin", ...m.env }).map(([k, v]) => `${k}=${v}`)),
  printenv: (args: string[], stdin: string | null, ctx: Context) => {
    const all = commands.env([], stdin, ctx);
    if (!args[0]) return all;
    return joined(all.split("\n").filter((line) => line.startsWith(args[0] + "=")).map((line) => line.slice(args[0].length + 1)));
  },
  crontab: (args: string[], _stdin: string | null, { m }: Context) => {
    if (!args.includes("-l")) throw new ShellError("crontab: aquí solo se puede mirar. Usa: crontab -l");
    return m.crontab ?? `no hay crontab para ${m.user}\n(Las tareas programadas del sistema están en /etc/cron.d)\n`;
  },
  ss: (_args: string[], _stdin: string | null, ctx: Context) => {
    const host = hostAt(netOf(ctx), ctx.m, "127.0.0.1");
    return joined([
      "State   Local Address:Port    Process",
      ...Object.entries(host?.ports ?? {}).map(
        ([port, s]) => `LISTEN  ${`${s.bind ?? "0.0.0.0"}:${port}`.padEnd(21)} users:(("${s.prog ?? s.name}",pid=${s.pid ?? 700 + (Number(port) % 300)}))`,
      ),
    ]);
  },
  netstat: (args: string[], stdin: string | null, ctx: Context) => commands.ss(args, stdin, ctx),
  ip: (args: string[], _stdin: string | null, { m }: Context) => {
    const what = args.find((arg) => !arg.startsWith("-")) ?? "";
    const prefix = (m.ip ?? "10.10.1.2").split(".").slice(0, 3).join(".");
    if (/^a(d(dr(ess)?)?)?$/.test(what))
      return `1: lo: <LOOPBACK,UP>\n    inet 127.0.0.1/8 scope host lo\n2: eth0: <BROADCAST,MULTICAST,UP>\n    link/ether 52:54:00:1a:2b:3c\n    inet ${m.ip}/24 brd ${prefix}.255 scope global eth0\n`;
    if (/^r(oute)?$/.test(what)) return `default via ${m.gateway} dev eth0\n${prefix}.0/24 dev eth0 proto kernel scope link src ${m.ip}\n`;
    throw new ShellError("ip: prueba con «ip a» (mis direcciones) o «ip route» (por dónde salgo a otras redes)");
  },
  ifconfig: (_args: string[], stdin: string | null, ctx: Context) => commands.ip(["a"], stdin, ctx),
  ping: (args: string[], _stdin: string | null, ctx: Context) => {
    const { values, rest } = splitFlags(args, "c");
    if (!rest[0]) throw new ShellError("ping: ¿a qué máquina? Por ejemplo: ping -c 2 10.10.1.1");
    const net = netOf(ctx),
      ip = resolveName(net, ctx.m, rest[0]);
    if (!ip) throw new ShellError(`ping: ${rest[0]}: nombre o servicio desconocido` + httpUrlHint(rest[0]));
    const count = Math.max(1, Math.min(5, Number(values.c ?? values.n) || 3)),
      host = hostAt(net, ctx.m, ip),
      up = !!host && !host.down;
    const body = Array.from({ length: count }, (_, i) =>
      up ? `64 bytes desde ${ip}: icmp_seq=${i + 1} ttl=64 tiempo=0.${3 + ((i * 7) % 6)} ms` : `Desde ${ctx.m.ip} icmp_seq=${i + 1} Máquina de destino inalcanzable`,
    );
    return joined([
      `PING ${rest[0]} (${ip}) 56(84) bytes de datos.`,
      ...body,
      "",
      `--- estadísticas de ping de ${rest[0]} ---`,
      `${count} paquetes transmitidos, ${up ? count : 0} recibidos, ${up ? 0 : 100}% de paquetes perdidos`,
    ]);
  },
  nslookup: (args: string[], _stdin: string | null, ctx: Context) => {
    const net = netOf(ctx),
      name = args.find((arg) => !arg.startsWith("-") && !arg.startsWith("+"));
    if (!name) throw new ShellError("nslookup: ¿qué nombre? Por ejemplo: nslookup fotos.tienda.lan");
    if (/^https?:\/\//i.test(name)) throw new ShellError(`nslookup: «${name}» es una dirección web completa.` + httpUrlHint(name));
    const lookup = name.replace(/\.$/, "").toLowerCase();
    const answer = net.dns?.[lookup];
    const head = `Server:\t\t${net.gateway}\nAddress:\t${net.gateway}#53\n\n`;
    return answer ? `${head}Name:\t${name}\nAddress: ${answer}\n` : `${head}** server can't find ${name}: NXDOMAIN (el servidor de nombres no conoce ese nombre)\n`;
  },
  dig: (args: string[], stdin: string | null, ctx: Context) => commands.nslookup(args, stdin, ctx),
  host: (args: string[], stdin: string | null, ctx: Context) => commands.nslookup(args, stdin, ctx),
  nmap: (args: string[], _stdin: string | null, ctx: Context) => {
    const net = netOf(ctx),
      flags = new Set<string>(),
      targets: string[] = [];
    let portSpec: string | undefined;
    for (let i = 0; i < args.length; i++) {
      const arg = args[i];
      if (arg === "-p-") portSpec = "-";
      else if (arg === "-p") portSpec = args[++i];
      else if (arg.startsWith("-p") && /^-p[\d,-]+$/.test(arg)) portSpec = arg.slice(2);
      else if (arg.startsWith("-")) flags.add(arg);
      else targets.push(arg);
    }
    if (!targets.length) throw new ShellError("nmap: falta el objetivo. Ejemplos: nmap -sn 10.10.1.0/24   nmap 10.10.1.20   nmap -p- -sV 10.10.1.20");
    const ips = targets.flatMap((target) => expandTargets(net, ctx.m, target)),
      alive = ips.map((ip) => hostAt(net, ctx.m, ip)).filter((host): host is Host => !!host && !host.down),
      out = ["Starting Nmap 7.94 ( https://nmap.org )"];
    const done = `Nmap done: ${ips.length} IP address${ips.length > 1 ? "es" : ""} (${alive.length} host${alive.length === 1 ? "" : "s"} up) scanned in ${(0.4 + ips.length / 90).toFixed(2)} seconds`;
    if (!alive.length && ips.length === 1) out.push("Note: Host seems down. (La máquina no responde: ¿está encendida?, ¿es esa su dirección?)");
    if (flags.has("-sn") || flags.has("-sP")) {
      for (const host of alive) out.push(`Nmap scan report for ${reportName(host)}`, "Host is up (0.00041s latency).");
      return joined([...out, done]);
    }
    const ports = parsePorts(portSpec, flags.has("-F")),
      versions = flags.has("-sV") || flags.has("-A");
    for (const host of alive) {
      const own = host.ip === ctx.m.ip;
      const open = Object.entries(host.ports)
        .map(([port, service]) => [Number(port), service] as const)
        .filter(([port, service]) => (ports === "all" || ports.includes(port)) && (own || service.bind !== "127.0.0.1"))
        .sort((a, b) => a[0] - b[0]);
      const total = ports === "all" ? 65535 : ports.length;
      out.push(`Nmap scan report for ${reportName(host)}`, "Host is up (0.00038s latency).");
      const listed: [number, string, string, string][] = open.map(([port, s]) => [port, "open", s.name, versions ? (s.version ?? "") : ""]);
      if (ports !== "all" && ports.length <= 10) for (const port of ports) if (!open.some(([p]) => p === port)) listed.push([port, "closed", WELL_KNOWN[port] ?? "unknown", ""]);
      listed.sort((a, b) => a[0] - b[0]);
      if (!listed.length) {
        out.push(`All ${total} scanned ports on ${reportName(host)} are in ignored states.`, `Not shown: ${total} closed tcp ports (conn-refused)`, "");
        continue;
      }
      if (total > listed.length) out.push(`Not shown: ${total - listed.length} closed tcp ports (conn-refused)`);
      const wide = Math.max(7, ...listed.map(([, , name]) => name.length));
      out.push(`${"PORT".padEnd(9)} STATE  ${"SERVICE".padEnd(wide)}${versions ? " VERSION" : ""}`);
      for (const [port, state, name, version] of listed) out.push(`${`${port}/tcp`.padEnd(9)} ${state.padEnd(6)} ${name.padEnd(wide)}${version ? " " + version : ""}`.trimEnd());
      out.push("");
    }
    return joined([...out, done]);
  },
  curl: (args: string[], _stdin: string | null, ctx: Context) => {
    const long: Record<string, string> = { "--head": "-I", "--include": "-i", "--user": "-u", "--silent": "-s", "--request": "-X", "--verbose": "-v", "--location": "-L", "--header": "-H" };
    const { flags, values, rest } = splitFlags(args.map((arg) => long[arg] ?? arg), "uXHoA");
    if (!rest[0]) throw new ShellError("curl: falta la dirección. Por ejemplo: curl http://10.10.1.1/");
    const method = (values.X ?? (flags.has("I") ? "HEAD" : "GET")).toUpperCase();
    if (!["GET", "HEAD"].includes(method)) throw new ShellError(`curl: este modelo admite GET y HEAD; ${method} no se ha enviado. Usa el portal de práctica para modificar peticiones.`);
    const url = /^[a-z]+:\/\//i.test(rest[0]) ? rest[0] : "http://" + rest[0],
      match = url.match(/^(https?):\/\/([^/:?#]+)(?::(\d+))?([^?#]*)/i);
    if (!match) throw new ShellError("curl: aquí solo se piden direcciones http://… (para FTP usa la orden ftp)");
    const port = Number(match[3] ?? (match[1].toLowerCase() === "https" ? 443 : 80)),
      { ip, service } = connect(ctx, "curl", match[2], port);
    if (!service.http) throw new ShellError(`curl: (52) el servicio del puerto ${port} no habla HTTP (es ${service.name}). Prueba a ver su cartel con: nc ${match[2]} ${port}`);
    const path = match[4] || "/";
    let route: HttpRoute = service.http.routes[path] ?? service.http.routes[path.replace(/\/$/, "") || "/"] ?? { status: 404, body: "404 · Aquí no hay nada con esa dirección.\n" };
    if (route.auth && values.u !== route.auth) {
      const caseHint = values.u && values.u.toLowerCase() === route.auth.toLowerCase()
        ? "  Pista: revisa las mayúsculas y minúsculas de la contraseña que pide el manual.\n"
        : "";
      route = { status: 401, headers: { "WWW-Authenticate": 'Basic realm="Acceso restringido"' }, body: "401 · Hace falta usuario y contraseña (curl -u usuario:contraseña …).\n" + caseHint, type: "text/plain; charset=utf-8" };
    }
    const status = route.status ?? 200,
      body = route.body.endsWith("\n") ? route.body : route.body + "\n";
    const head = joined([
      `HTTP/1.1 ${status} ${STATUS[status] ?? ""}`.trim(),
      ...Object.entries({
        Server: service.http.server ?? service.version ?? "httpd",
        "Content-Type": route.type ?? "text/html; charset=utf-8",
        "Content-Length": String(Buffer.byteLength(body)),
        ...service.http.headers,
        ...route.headers,
      }).map(([name, value]) => `${name}: ${value}`),
    ]);
    if(status>=200 && status<300) (ctx.m.observed??=new Set()).add(`@http:${ip}:${port}:${path}`);
    if (method === "HEAD") return head;
    return flags.has("i") ? head + "\n" + body : body;
  },
  nc: (args: string[], _stdin: string | null, ctx: Context) => {
    const { flags, rest } = splitFlags(args);
    const port = Number(rest[1]);
    if (!rest[0] || !Number.isInteger(port)) throw new ShellError("nc: indica máquina y puerto. Por ejemplo: nc 10.10.1.20 22");
    const { ip, service } = connect(ctx, "nc", rest[0], port);
    if (flags.has("z")) return `Connection to ${ip} ${port} port [tcp/${service.name}] succeeded!\n`;
    if(service.banner)(ctx.m.observed??=new Set()).add(`@banner:${ip}:${port}`);
    if (service.banner) return service.banner.endsWith("\n") ? service.banner : service.banner + "\n";
    return `(Conexión abierta con ${ip}:${port}. El servicio no dice nada hasta que le hablen${service.http ? "; es una web: pídesela con curl" : ""}.)\n`;
  },
  smbclient: (args: string[], _stdin: string | null, ctx: Context) => {
    const index = args.indexOf("-L"),
      target = (index >= 0 ? args[index + 1] : "")?.replace(/^\/\//, "").replace(/\/$/, "");
    if (!target) throw new ShellError("smbclient: para ver las carpetas de una máquina: smbclient -L //máquina -N");
    const { ip, service } = connect(ctx, "smbclient", target, 445);
    if (!service.smb) throw new ShellError(`smbclient: ${ip} no comparte carpetas por ese puerto`);
    return joined([
      "",
      "\tSharename       Type      Comment",
      "\t---------       ----      -------",
      ...Object.entries(service.smb.shares).map(([name, share]) => `\t${name.padEnd(15)} Disk      ${share.comment}`),
      "\tIPC$            IPC       IPC Service",
    ]);
  },
});

/* ── Sesión: máquinas encadenadas por ssh, preguntas de contraseña y clientes ftp/smb ── */
interface Frame {
  m: Machine;
  cwd: string;
  via?: string;
}
type Pending =
  | { kind: "ssh"; user: string; host: string; ip: string; accounts: NonNullable<Service["ssh"]>; tries: number }
  | { kind: "ftp-user"; host: string; ftp: NonNullable<Service["ftp"]> }
  | { kind: "ftp-pass"; host: string; user: string; ftp: NonNullable<Service["ftp"]> }
  | { kind: "smb-pass"; label: string; share: { guest?: boolean; files?: Record<string, string> } };
interface Remote {
  kind: "ftp" | "smb";
  label: string;
  files: Record<string, string>;
}
export interface Session {
  net?: Net;
  stack: Frame[];
  pending?: Pending;
  remote?: Remote;
  built: Map<string, Machine>;
}
export interface Reply {
  output: string;
  cwd: string;
  prompt: string;
  /** La línea siguiente es una contraseña: la pantalla no debe mostrarla. */
  secret: boolean;
}

export function openSession(scenario: Scenario): Session {
  const m = buildMachine(scenario.world);
  return { net: scenario.net, stack: [{ m, cwd: m.home }], built: new Map() };
}
/** Terminal recién abierta: vuelve a la primera máquina. Los archivos descargados se conservan. */
export function resetSession(s: Session) {
  s.stack.length = 1;
  s.stack[0].cwd = s.stack[0].m.home;
  s.pending = s.remote = undefined;
}
export function promptOf(s: Session) {
  const p = s.pending;
  if (p?.kind === "ssh") return `${p.user}@${p.host}'s password:`;
  if (p?.kind === "ftp-user") return `Name (${p.host}:${s.stack.at(-1)!.m.user}):`;
  if (p?.kind === "ftp-pass" || p?.kind === "smb-pass") return "Password:";
  if (s.remote) return s.remote.kind === "ftp" ? "ftp>" : "smb: \\>";
  const frame = s.stack.at(-1)!;
  return shellPrompt(frame.m, frame.cwd);
}
const reply = (s: Session, output: string): Reply => ({ output, cwd: s.stack.at(-1)!.cwd, prompt: promptOf(s), secret: !!s.pending && s.pending.kind !== "ftp-user" });

function download(s: Session, name: string, content: string) {
  const frame = s.stack.at(-1)!,
    dir = frame.cwd === frame.m.home || frame.cwd.startsWith(frame.m.home + "/") ? frame.cwd : frame.m.home,
    path = dir + "/" + name;
  frame.m.files.set(path, { content: content.endsWith("\n") ? content : content + "\n", mode: "rw-r--r--", owner: frame.m.user, group: "tienda" });
  return path;
}
function remoteCommand(s: Session, line: string): Reply {
  const remote = s.remote!,
    [name, ...args] = line.split(/\s+/),
    ftp = remote.kind === "ftp";
  if (!name) return reply(s, "");
  if (["bye", "quit", "exit"].includes(name)) {
    s.remote = undefined;
    return reply(s, ftp ? "221 Goodbye.\n" : "");
  }
  if (name === "ls" || name === "dir") {
    const rows = Object.entries(remote.files).map(([file, content]) =>
      ftp ? `-rw-r--r--    1 ftp      ftp      ${String(Buffer.byteLength(content)).padStart(8)} Oct 14 08:${String(10 + (file.length % 40))} ${file}` : `  ${file.padEnd(34)} A ${String(Buffer.byteLength(content)).padStart(8)}  Wed Oct 14 08:${String(10 + (file.length % 40))}:00 2026`,
    );
    return reply(s, joined(ftp ? ["150 Here comes the directory listing.", ...rows, "226 Directory send OK."] : rows));
  }
  if (name === "get" || name === "mget") {
    if (!args[0]) return reply(s, "get: indica el nombre del archivo, tal como sale en ls\n");
    const content = remote.files[args[0]];
    if (content === undefined) return reply(s, ftp ? "550 Failed to open file. (Ese archivo no existe aquí: mira los nombres con ls)\n" : `NT_STATUS_OBJECT_NAME_NOT_FOUND opening remote file \\${args[0]}\n`);
    const path = download(s, args[0], content);
    return reply(s, (ftp ? "226 Transfer complete.\n" : `getting file \\${args[0]}\n`) + `(Copiado a tu máquina: ${path}. Sal con ${ftp ? "bye" : "exit"} y léelo con cat.)\n`);
  }
  if (name === "pwd") return reply(s, ftp ? '257 "/" is the current directory\n' : `Current directory is ${remote.label}\\\n`);
  if (name === "help" || name === "?")
    return reply(s, `Dentro de ${ftp ? "ftp" : "smbclient"} solo hay unas pocas órdenes:\n  ls            lista los archivos de la otra máquina\n  get archivo   copia ese archivo a tu máquina\n  ${ftp ? "bye " : "exit"}          cierra la conexión y vuelve a tu terminal\n`);
  if (name === "cat" || name === "more" || name === "less") {
    const frame = s.stack.at(-1)!;
    const already = args[0] && (frame.m.files.has(frame.cwd + "/" + args[0]) || frame.m.files.has(frame.m.home + "/" + args[0]));
    return reply(
      s,
      already
        ? `Ya copiaste «${args[0]}» a tu máquina. Sal primero con «${ftp ? "bye" : "exit"}» y ábrelo con cat.\n`
        : `Aquí no se leen archivos: primero se copian con «get ${args[0] ?? "archivo"}» y se leen con cat en tu máquina, después de salir.\n`,
    );
  }
  if (name === "cd") return reply(s, ftp ? "550 Failed to change directory. (Aquí solo hay una carpeta)\n" : "(Esta carpeta compartida no tiene subcarpetas)\n");
  return reply(s, `${ftp ? "?Invalid command" : `${name}: command not found`}. Escribe help para ver qué se puede hacer aquí.\n`);
}
function answer(s: Session, line: string): Reply {
  const p = s.pending!;
  s.pending = undefined;
  if (p.kind === "ssh") {
    const account = p.accounts[p.user];
    if (account && account.password === line) {
      const id = p.ip + "/" + p.user;
      if (!s.built.has(id)) s.built.set(id, buildMachine(account.world));
      const m = s.built.get(id)!;
      s.stack.push({ m, cwd: m.home, via: p.host });
      return reply(s, `Has entrado en ${m.hostname} como ${m.user}. Para volver a tu máquina escribe: exit\n`);
    }
    if (p.tries < 2) {
      s.pending = { ...p, tries: p.tries + 1 };
      return reply(s, "Permission denied, please try again.\n");
    }
    return reply(s, `${p.user}@${p.host}: Permission denied (publickey,password).\n(Tres intentos fallidos: el servidor ha cortado. En una máquina real, esto queda apuntado en su registro.)\n`);
  }
  if (p.kind === "ftp-user") {
    s.pending = { kind: "ftp-pass", host: p.host, user: line.trim(), ftp: p.ftp };
    return reply(s, "331 Please specify the password.\n");
  }
  if (p.kind === "ftp-pass") {
    const anonymous = ["anonymous", "ftp"].includes(p.user.toLowerCase()) && p.ftp.anonymous;
    if (anonymous || (p.ftp.users && p.ftp.users[p.user] !== undefined && p.ftp.users[p.user] === line)) {
      s.remote = { kind: "ftp", label: p.host, files: p.ftp.files };
      return reply(s, "230 Login successful.\nRemote system type is UNIX.\n");
    }
    return reply(s, "530 Login incorrect.\nftp: Login failed (conexión cerrada)\n");
  }
  if (p.share.guest && !line) {
    s.remote = { kind: "smb", label: p.label, files: p.share.files ?? {} };
    return reply(s, 'Try "help" to get a list of possible commands.\n');
  }
  return reply(s, "session setup failed: NT_STATUS_LOGON_FAILURE\n");
}
function fail(s: Session, error: unknown): Reply {
  if (error instanceof ShellError) return reply(s, error.message + "\n");
  throw error;
}
function interactive(s: Session, name: string, args: string[]): Reply | undefined {
  const frame = s.stack.at(-1)!,
    ctx: Context = { m: frame.m, cwd: frame.cwd, net: s.net };
  if (name === "ssh") {
    const { values, rest } = splitFlags(args, "pli");
    if (!rest[0]) return reply(s, "ssh: indica usuario y máquina. Por ejemplo: ssh sam@10.10.1.20\n");
    const [user, host] = rest[0].includes("@") ? rest[0].split("@") : [values.l || frame.m.user, rest[0]];
    const { ip, service } = connect(ctx, "ssh", host, Number(values.p) || 22);
    if (service.name !== "ssh") throw new ShellError(`ssh: el servicio de ese puerto no habla SSH (es ${service.name})`);
    s.pending = { kind: "ssh", user, host, ip, accounts: service.ssh ?? {}, tries: 0 };
    return reply(s, "");
  }
  if (name === "ftp") {
    if (!args[0]) return reply(s, "ftp: indica la máquina. Por ejemplo: ftp 10.10.1.30\n");
    const { ip, service } = connect(ctx, "ftp", args[0], Number(args[1]) || 21);
    if (!service.ftp) throw new ShellError(`ftp: el servicio de ese puerto no habla FTP (es ${service.name})`);
    s.pending = { kind: "ftp-user", host: args[0], ftp: service.ftp };
    return reply(s, `Connected to ${ip}.\n${service.banner ?? "220 Servicio FTP preparado."}\n`);
  }
  if (name === "smbclient" && !args.includes("-L")) {
    const target = args.find((arg) => arg.startsWith("//"))?.slice(2).split("/");
    if (!target || !target[1]) {
      const singleSlash = args.some((arg) => /^\/[^/]+\/[^/]+/.test(arg));
      return reply(
        s,
        "smbclient: para entrar en una carpeta: smbclient //máquina/carpeta -N   (y para listarlas: smbclient -L //máquina -N)" +
          (singleSlash ? "\n  Pista: las rutas de carpetas compartidas empiezan por doble barra: //máquina/carpeta." : "") +
          "\n",
      );
    }
    const { service } = connect(ctx, "smbclient", target[0], 445),
      share = service.smb?.shares[target[1]];
    if (!service.smb) throw new ShellError("smbclient: esa máquina no comparte carpetas");
    if (!share) throw new ShellError("tree connect failed: NT_STATUS_BAD_NETWORK_NAME (esa carpeta compartida no existe; lístalas con -L)");
    const label = `\\\\${target[0]}\\${target[1]}`;
    if (!args.includes("-N")) {
      s.pending = { kind: "smb-pass", label, share };
      return reply(s, "(Pide contraseña. Si quieres probar sin ninguna, pulsa Intro con la línea vacía, o repite la orden con -N.)\n");
    }
    if (!share.guest) throw new ShellError("tree connect failed: NT_STATUS_ACCESS_DENIED (esta carpeta no deja entrar sin contraseña)");
    s.remote = { kind: "smb", label, files: share.files ?? {} };
    return reply(s, 'Try "help" to get a list of possible commands.\n');
  }
  if ((name === "exit" || name === "logout") && s.stack.length > 1) {
    const left = s.stack.pop()!;
    return reply(s, `Connection to ${left.via} closed.\n`);
  }
}
/** Ejecuta una línea en la sesión. Nunca lanza por errores del jugador. */
export function execute(s: Session, raw: string): Reply {
  try {
    if (s.pending) return answer(s, raw);
    const line = raw.trim();
    if (s.remote) return remoteCommand(s, line);
    if (s.net && line && !line.includes("|")) {
      const [name, ...args] = line.split(/\s+/),
        handled = interactive(s, name, args);
      if (handled) return handled;
    }
    const frame = s.stack.at(-1)!,
      result = run(frame.m, frame.cwd, line, s.net);
    frame.cwd = result.cwd;
    return reply(s, result.output);
  } catch (error) {
    return fail(s, error);
  }
}
/** Ctrl+C: abandona una pregunta de contraseña o un cliente ftp/smb. */
export function interrupt(s: Session): Reply {
  s.pending = s.remote = undefined;
  return reply(s, "^C\n");
}
export function complete(s: Session, partial: string, first: boolean) {
  if (s.pending) return [];
  if (s.remote) return first ? ["ls", "get", "help", s.remote.kind === "ftp" ? "bye" : "exit"].filter((name) => name.startsWith(partial)) : Object.keys(s.remote.files).filter((name) => name.startsWith(partial));
  const frame = s.stack.at(-1)!;
  return completions(frame.m, frame.cwd, partial, first, !!s.net);
}
