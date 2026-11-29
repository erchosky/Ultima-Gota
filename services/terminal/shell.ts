/**
 * Terminal de práctica de la Temporada 2.
 * Intérprete puro y de solo lectura sobre un sistema de archivos ficticio en memoria:
 * no ejecuta nada en el equipo del jugador ni toca su disco.
 */
export interface FileSpec {
  content: string;
  mode?: string;
  owner?: string;
  /** Grupo del archivo. Por defecto «tienda», al que pertenecen todas las cuentas de práctica. */
  group?: string;
}
export interface Proc {
  user: string;
  pid: number;
  cpu: number;
  mem: number;
  cmd: string;
}
/** Datos de la máquina más allá de sus archivos: dirección, procesos, variables y tareas. */
export interface MachineExtras {
  ip?: string;
  gateway?: string;
  procs?: Proc[];
  env?: Record<string, string>;
  crontab?: string;
  /** Grupos de la cuenta, además del suyo propio. */
  groups?: string[];
}
export interface World extends MachineExtras {
  hostname: string;
  user: string;
  home: string;
  files: Record<string, string | FileSpec>;
  dirs?: Record<string, { mode?: string; owner?: string }>;
}
interface FileNode {
  content: string;
  mode: string;
  owner: string;
  group: string;
}
interface DirNode {
  mode: string;
  owner: string;
  group: string;
}
export interface Machine extends MachineExtras {
  observed?: Set<string>;
  hostname: string;
  user: string;
  home: string;
  files: Map<string, FileNode>;
  dirs: Map<string, DirNode>;
}
export interface ShellResult {
  output: string;
  cwd: string;
}
const MAX_OUTPUT = 24000;
const MAX_LINE = 500;

export function buildMachine(world: World): Machine {
  const files = new Map<string, FileNode>(),
    dirs = new Map<string, DirNode>();
  const addDir = (path: string) => {
    let current = "";
    dirs.set("/", dirs.get("/") ?? { mode: "rwxr-xr-x", owner: "root", group: "tienda" });
    for (const part of path.split("/").filter(Boolean)) {
      current += "/" + part;
      if (!dirs.has(current))
        dirs.set(current, {
          mode: "rwxr-xr-x",
          owner: current.startsWith(world.home) ? world.user : "root",
          group: "tienda",
        });
    }
  };
  addDir(world.home);
  for (const [path, spec] of Object.entries(world.files)) {
    const file = typeof spec === "string" ? { content: spec } : spec;
    addDir(path.slice(0, path.lastIndexOf("/")) || "/");
    files.set(path, {
      content: file.content.endsWith("\n") || !file.content ? file.content : file.content + "\n",
      mode: file.mode ?? "rw-r--r--",
      owner: file.owner ?? (path.startsWith(world.home) ? world.user : "root"),
      group: file.group ?? "tienda",
    });
  }
  for (const [path, meta] of Object.entries(world.dirs ?? {})) {
    addDir(path);
    const dir = dirs.get(path)!;
    dirs.set(path, { mode: meta.mode ?? dir.mode, owner: meta.owner ?? dir.owner, group: dir.group });
  }
  const { ip, gateway, procs, env, crontab } = world;
  return { hostname: world.hostname, user: world.user, home: world.home, files, dirs, ip, gateway, procs, env, crontab, groups: [world.user, ...(world.groups ?? ["tienda"])] };
}

export class ShellError extends Error {}

function normalize(path: string) {
  const out: string[] = [];
  for (const part of path.split("/")) {
    if (!part || part === ".") continue;
    if (part === "..") out.pop();
    else out.push(part);
  }
  return "/" + out.join("/");
}
export function resolvePath(m: Machine, cwd: string, path: string) {
  if (path === "~") return m.home;
  if (path.startsWith("~/")) return normalize(m.home + "/" + path.slice(2));
  return normalize(path.startsWith("/") ? path : cwd + "/" + path);
}
const parent = (path: string) => path.slice(0, path.lastIndexOf("/")) || "/";
const base = (path: string) => path.slice(path.lastIndexOf("/") + 1);
/** Igual que en un sistema real: si eres el dueño mandan las tres primeras letras; si no, pero estás en el grupo del archivo, las tres del medio; si no, las tres últimas. */
function may(m: Machine, node: { mode: string; owner: string; group: string }, bit: 0 | 1 | 2) {
  const triad = node.owner === m.user ? 0 : (m.groups ?? []).includes(node.group) ? 3 : 6;
  return node.mode[triad + bit] !== "-";
}
/** Todas las carpetas del camino deben poder atravesarse. */
function reachable(m: Machine, path: string) {
  let current = "";
  for (const part of parent(path).split("/").filter(Boolean)) {
    current += "/" + part;
    const dir = m.dirs.get(current);
    if (!dir || !may(m, dir, 2)) return false;
  }
  return true;
}
function children(m: Machine, dir: string) {
  const names = new Set<string>();
  for (const path of [...m.dirs.keys(), ...m.files.keys()])
    if (path !== "/" && parent(path) === dir) names.add(base(path));
  return [...names].sort((a, b) => a.localeCompare(b, "es"));
}
/** Minúsculas y sin tildes, para reconocer un nombre casi bien escrito. */
const plain = (text: string) => text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
/** ¿Se diferencian en una sola tecla (una letra de más, de menos, cambiada o dos bailadas)? */
function oneSlip(a: string, b: string) {
  if (a === b || Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  const restA = a.slice(i), restB = b.slice(i);
  return (
    restA.slice(1) === restB.slice(1) ||
    restA.slice(1) === restB ||
    restA === restB.slice(1) ||
    (restA.length > 1 && restA[0] === restB[1] && restA[1] === restB[0] && restA.slice(2) === restB.slice(2))
  );
}
/**
 * Ayuda de principiante cuando el nombre casi coincide con algo de una carpeta que ya se puede listar.
 * Explica la regla (nombre entero, mayúsculas exactas) sin escribir el nombre: se lee con ls.
 */
function nearNameHint(m: Machine, path: string) {
  const dir = parent(path), node = m.dirs.get(dir), wanted = base(path);
  if (!node || !wanted || !reachable(m, dir + "/x") || !may(m, node, 0)) return "";
  const names = children(m, dir).filter((name) => wanted.startsWith(".") || !name.startsWith("."));
  if (names.some((name) => name !== wanted && plain(name) === plain(wanted)))
    return "\n  Pista: aquí las mayúsculas y las tildes cuentan. Hay un nombre casi igual: compáralo letra a letra con lo que enseña ls.";
  if (names.some((name) => name.startsWith(wanted + ".")))
    return "\n  Pista: los nombres se escriben enteros, con lo que va después del punto. Mira cómo lo escribe ls, o empieza el nombre y pulsa Tab.";
  if (wanted.length > 3 && names.some((name) => oneSlip(plain(name), plain(wanted))))
    return "\n  Pista: hay un nombre que se parece mucho. Compáralo con lo que enseña ls, o empieza a escribirlo y pulsa Tab para que se complete solo.";
  return "";
}
export function readFile(m: Machine, cwd: string, name: string, command: string) {
  const path = resolvePath(m, cwd, name);
  if (m.dirs.has(path))
    throw new ShellError(`${command}: ${name}: es un directorio (para ver qué hay dentro usa «ls ${name}», o «cd ${name}» para entrar)`);
  const file = m.files.get(path);
  if (!file) throw new ShellError(`${command}: ${name}: no existe el archivo o el directorio` + nearNameHint(m, path));
  if (!reachable(m, path) || !may(m, file, 0))
    throw new ShellError(`${command}: ${name}: permiso denegado`);
  (m.observed ??= new Set()).add(path);
  return file.content;
}
function globToRegExp(pattern: string, flags = "") {
  return new RegExp(
    "^" +
      pattern
        .replace(/[.+^${}()|[\]\\]/g, "\\$&")
        .replace(/\*/g, ".*")
        .replace(/\?/g, ".") +
      "$",
    flags,
  );
}
interface Token {
  text: string;
  quoted: boolean;
}
function tokenize(line: string): Token[][] {
  const pipeline: Token[][] = [[]];
  let current = "",
    quoted = false,
    active = false,
    quote = "";
  const push = () => {
    if (active) pipeline[pipeline.length - 1].push({ text: current, quoted });
    current = "";
    quoted = false;
    active = false;
  };
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quote) {
      if (ch === quote) quote = "";
      else current += ch;
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      quoted = true;
      active = true;
    } else if (ch === "\\" && i + 1 < line.length) {
      current += line[++i];
      active = true;
    } else if (ch === "|") {
      if (line[i + 1] === "|")
        throw new ShellError("Esta terminal de práctica no usa «||». Escribe una orden cada vez.");
      push();
      pipeline.push([]);
    } else if (ch === " " || ch === "\t") push();
    else if (";&<>`".includes(ch) || (ch === "$" && line[i + 1] === "("))
      throw new ShellError(
        `Esta terminal de práctica no admite «${ch}». Escribe una orden cada vez; puedes encadenar con la barra vertical |.`,
      );
    else {
      current += ch;
      active = true;
    }
  }
  if (quote) throw new ShellError("Falta cerrar unas comillas.");
  push();
  if (pipeline.some((part) => !part.length))
    throw new ShellError("Falta una orden antes o después de la barra vertical |.");
  return pipeline;
}
function expand(m: Machine, cwd: string, tokens: Token[]) {
  return tokens.flatMap((token, index) => {
    if (index === 0 || token.quoted || !/[*?]/.test(token.text)) return [token.text];
    const cut = token.text.lastIndexOf("/"),
      dirPart = cut >= 0 ? token.text.slice(0, cut + 1) : "",
      dir = resolvePath(m, cwd, dirPart || "."),
      node = m.dirs.get(dir);
    if (!node || !may(m, node, 0)) return [token.text];
    const pattern = globToRegExp(token.text.slice(cut + 1));
    const matches = children(m, dir).filter(
      (name) => pattern.test(name) && (!name.startsWith(".") || token.text.slice(cut + 1).startsWith(".")),
    );
    return matches.length ? matches.map((name) => dirPart + name) : [token.text];
  });
}
export function splitFlags(args: string[], valued = "") {
  const flags = new Set<string>(),
    values: Record<string, string> = {},
    rest: string[] = [];
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === "--") {
      rest.push(...args.slice(i + 1));
      break;
    }
    if (/^-\d+$/.test(arg)) values.n = arg.slice(1);
    else if (arg.startsWith("-") && arg.length > 1) {
      for (let j = 1; j < arg.length; j++) {
        const flag = arg[j];
        if (valued.includes(flag)) {
          values[flag] = arg.slice(j + 1) || args[++i] || "";
          break;
        }
        flags.add(flag);
      }
    } else rest.push(arg);
  }
  return { flags, values, rest };
}
export const lines = (text: string) => (text ? text.replace(/\n$/, "").split("\n") : []);
export const joined = (items: string[]) => (items.length ? items.join("\n") + "\n" : "");

export const manual: Record<string, [string, string]> = {
  help: ["muestra esta lista de órdenes", "help"],
  man: ["explica una orden y da un ejemplo", "man grep"],
  pwd: ["dice en qué carpeta estás ahora", "pwd"],
  ls: ["lista lo que hay en una carpeta. -a enseña también lo oculto; -l da detalles (permisos, dueño, tamaño)", "ls -la documentos"],
  cd: ["te mueve a otra carpeta. «cd ..» sube un nivel; «cd» a secas vuelve a tu carpeta personal", "cd documentos/proveedores"],
  cat: ["enseña el contenido completo de un archivo", "cat bienvenida.txt"],
  head: ["enseña las primeras líneas de un archivo (10, o las que digas con -n)", "head -n 5 registro.log"],
  tail: ["enseña las últimas líneas de un archivo", "tail -n 5 registro.log"],
  grep: ["busca líneas que contienen un texto. -i ignora mayúsculas, -n numera, -c cuenta, -v invierte, -r busca dentro de carpetas", "grep -i \"pedido=311\" registros/pedidos.log"],
  find: ["busca archivos por nombre dentro de una carpeta y todo lo que cuelga de ella", "find /srv/tienda -name \"*.bak\""],
  wc: ["cuenta líneas (-l), palabras (-w) o caracteres (-c)", "wc -l registro.log"],
  sort: ["ordena líneas. -n ordena por número, -r al revés", "sort -n cifras.txt"],
  uniq: ["junta líneas iguales seguidas. -c dice cuántas veces aparece cada una (ordena antes con sort)", "sort nombres.txt | uniq -c"],
  cut: ["se queda con una columna de cada línea. -d indica el separador y -f el número de columna", "cut -d \" \" -f 5 registro.log"],
  file: ["dice qué tipo de cosa es un archivo", "file informe.txt"],
  base64: ["codifica en base64; con -d decodifica y recupera el texto original", "echo aG9sYQ== | base64 -d"],
  echo: ["repite el texto que le des; útil para pasarlo a otra orden con |", "echo hola"],
  whoami: ["dice con qué usuario estás trabajando", "whoami"],
  id: ["dice tu usuario y a qué grupos pertenece", "id"],
  hostname: ["dice el nombre de la máquina en la que estás", "hostname"],
  history: ["enseña las órdenes que has escrito en esta sesión", "history"],
  clear: ["limpia la pantalla", "clear"],
};
const readOnly = new Set(["rm", "mv", "cp", "touch", "mkdir", "rmdir", "nano", "vi", "vim", "chmod", "chown", "tee", "dd"]);

/** Órdenes que solo existen en los niveles con procesos y red (del Acto II en adelante). */
export const netOnly = new Set<string>();
export interface Context {
  m: Machine;
  cwd: string;
  /** Red de práctica del nivel; la interpreta services/terminal/network.ts. */
  net?: unknown;
}
export type Command = (args: string[], stdin: string | null, ctx: Context) => string;
export const commands: Record<string, Command> = {
  help: (_args, _stdin, ctx) =>
    "Órdenes disponibles en esta terminal de práctica:\n" +
    Object.entries(manual)
      .filter(([name]) => ctx.net || !netOnly.has(name))
      .map(([name, [does]]) => "  " + name.padEnd(9) + does)
      .join("\n") +
    "\n\nEscribe «man» y el nombre de una orden para ver un ejemplo. Puedes encadenar órdenes con la barra vertical |.\n",
  man: (args, _stdin, ctx) => {
    const page = ctx.net || !netOnly.has(args[0]) ? manual[args[0]] : undefined;
    if (!args[0]) throw new ShellError("man: ¿de qué orden? Por ejemplo: man ls");
    if (!page) throw new ShellError(`man: no hay ayuda para «${args[0]}». Escribe help para ver la lista.`);
    return `${args[0]} — ${page[0]}.\nEjemplo: ${page[1]}\n`;
  },
  pwd: (_args, _stdin, { cwd }) => cwd + "\n",
  whoami: (_args, _stdin, { m }) => m.user + "\n",
  hostname: (args, _stdin, { m }) => (args.includes("-I") && m.ip ? m.ip : m.hostname) + "\n",
  id: (_args, _stdin, { m }) => `uid=1001(${m.user}) gid=1001(${m.user}) grupos=${(m.groups ?? [m.user]).map((group, index) => `${index ? 2000 + index - 1 : 1001}(${group})`).join(",")}\n`,
  echo: (args) => args.join(" ") + "\n",
  ls: (args, _stdin, { m, cwd }) => {
    const { flags, rest } = splitFlags(args);
    const targets = rest.length ? rest : ["."];
    const describe = (path: string, name: string) => {
      const dir = m.dirs.get(path),
        file = m.files.get(path),
        node = (dir ?? file)!;
      if (!flags.has("l")) return name;
      const size = file ? Buffer.byteLength(file.content) : 4096;
      return `${dir ? "d" : "-"}${node.mode} 1 ${node.owner.padEnd(8)} ${node.group.padEnd(8)} ${String(size).padStart(6)} oct 27 09:12 ${name}`;
    };
    const blocks: string[] = [];
    for (const target of targets) {
      const path = resolvePath(m, cwd, target),
        dir = m.dirs.get(path);
      if (dir) {
        if (!reachable(m, path + "/x") || !may(m, dir, 0))
          throw new ShellError(`ls: no se puede abrir el directorio '${target}': permiso denegado`);
        if (flags.has("l")) (m.observed ??= new Set()).add(`@ls-l:${path}`);
        const names = children(m, path).filter((name) => flags.has("a") || !name.startsWith("."));
        const body = names.map((name) => describe(path === "/" ? "/" + name : path + "/" + name, name));
        if (flags.has("a")) {
          const parent = path === "/" ? "/" : path.slice(0, path.lastIndexOf("/")) || "/";
          body.unshift(describe(path, "."), describe(m.dirs.has(parent) ? parent : path, ".."));
        }
        blocks.push((targets.length > 1 ? target + ":\n" : "") + body.join("\n"));
      } else if (m.files.has(path)) {
        if (!reachable(m, path)) throw new ShellError(`ls: no se puede acceder a '${target}': permiso denegado`);
        blocks.push(describe(path, target));
      } else throw new ShellError(`ls: no se puede acceder a '${target}': no existe el archivo o el directorio` + nearNameHint(m, path));
    }
    const text = blocks.join(targets.length > 1 ? "\n\n" : "\n");
    return text ? text + "\n" : "";
  },
  cat: (args, stdin, ctx) => viewFiles("cat", args, stdin, ctx),
  less: (args, stdin, ctx) => viewFiles("less", args, stdin, ctx),
  more: (args, stdin, ctx) => viewFiles("more", args, stdin, ctx),
  head: (args, stdin, ctx) => slice("head", args, stdin, ctx, (all, n) => all.slice(0, n)),
  tail: (args, stdin, ctx) => slice("tail", args, stdin, ctx, (all, n) => all.slice(-n)),
  grep: (args, stdin, { m, cwd }) => {
    const { flags, rest } = splitFlags(args);
    const [pattern, ...targets] = rest;
    if (pattern === undefined) throw new ShellError('grep: falta el texto que buscas. Por ejemplo: grep "pedido" registro.log');
    let matcher: RegExp;
    try {
      matcher = new RegExp(pattern, flags.has("i") ? "i" : "");
    } catch {
      matcher = new RegExp(pattern.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), flags.has("i") ? "i" : "");
    }
    const sources: [string, string][] = [],
      problems: string[] = [];
    if (!targets.length) {
      if (stdin === null) throw new ShellError("grep: indica en qué archivo buscar, o pásale texto con la barra vertical |.");
      sources.push(["", stdin]);
    }
    const walk = (path: string, shown: string) => {
      const dir = m.dirs.get(path);
      if (!may(m, dir!, 0) || !may(m, dir!, 2)) {
        problems.push(`grep: ${shown}: permiso denegado`);
        return;
      }
      for (const name of children(m, path)) {
        const child = path === "/" ? "/" + name : path + "/" + name,
          label = shown.replace(/\/$/, "") + "/" + name;
        if (m.dirs.has(child)) walk(child, label);
        else if (may(m, m.files.get(child)!, 0)) sources.push([label, m.files.get(child)!.content]);
        else problems.push(`grep: ${label}: permiso denegado`);
      }
    };
    for (const target of targets) {
      const path = resolvePath(m, cwd, target);
      if (m.dirs.has(path)) {
        if (flags.has("r")) walk(path, target);
        else problems.push(`grep: ${target}: es un directorio (usa -r para buscar dentro)`);
      } else
        try {
          sources.push([target, readFile(m, cwd, target, "grep")]);
        } catch (error) {
          problems.push((error as Error).message);
        }
    }
    const labelled = sources.length > 1 || flags.has("r");
    const out: string[] = [];
    for (const [label, content] of sources) {
      const hits = lines(content)
        .map((text, index) => ({ text, index }))
        .filter(({ text }) => matcher.test(text) !== flags.has("v"));
      if (flags.has("c")) out.push((labelled ? label + ":" : "") + hits.length);
      else
        for (const hit of hits)
          out.push((labelled ? label + ":" : "") + (flags.has("n") ? hit.index + 1 + ":" : "") + hit.text);
    }
    return joined([...problems, ...out]);
  },
  find: (args, _stdin, { m, cwd }) => {
    const roots: string[] = [];
    let name: RegExp | null = null,
      type = "";
    for (let i = 0; i < args.length; i++) {
      if (args[i] === "-name" || args[i] === "-iname") {
        if (args[i + 1] === undefined) throw new ShellError("find: falta el nombre después de -name");
        name = globToRegExp(args[i + 1], args[i] === "-iname" ? "i" : "");
        i++;
      } else if (args[i] === "-type") type = args[++i] ?? "";
      else if (args[i].startsWith("-")) throw new ShellError(`find: opción no disponible aquí: ${args[i]}. Prueba con -name o -type.`);
      else roots.push(args[i]);
    }
    const out: string[] = [];
    const visit = (path: string, shown: string) => {
      const dir = m.dirs.get(path);
      const test = (kind: string) => (!type || type === kind) && (!name || name.test(base(path) || "/"));
      if (dir) {
        if (test("d")) out.push(shown);
        if (!may(m, dir, 0) || !may(m, dir, 2)) {
          out.push(`find: '${shown}': permiso denegado`);
          return;
        }
        for (const child of children(m, path))
          visit(path === "/" ? "/" + child : path + "/" + child, shown.replace(/\/$/, "") + "/" + child);
      } else if (test("f")) out.push(shown);
    };
    for (const root of roots.length ? roots : ["."]) {
      const path = resolvePath(m, cwd, root);
      if (!m.dirs.has(path) && !m.files.has(path))
        throw new ShellError(`find: '${root}': no existe el archivo o el directorio`);
      visit(path, root);
    }
    return joined(out);
  },
  wc: (args, stdin, { m, cwd }) => {
    const { flags, rest } = splitFlags(args);
    const count = (text: string) => {
      const l = lines(text).length,
        w = text.split(/\s+/).filter(Boolean).length,
        c = Buffer.byteLength(text);
      return flags.has("l") ? String(l) : flags.has("w") ? String(w) : flags.has("c") ? String(c) : `${l} ${w} ${c}`;
    };
    if (!rest.length) {
      if (stdin === null) throw new ShellError("wc: indica un archivo o pásale texto con |.");
      return count(stdin) + "\n";
    }
    return joined(rest.map((name) => count(readFile(m, cwd, name, "wc")) + " " + name));
  },
  sort: (args, stdin, ctx) => {
    const { flags, rest } = splitFlags(args);
    const all = lines(input("sort", rest, stdin, ctx));
    const number = (text: string) => parseFloat(text.trim()) || 0;
    all.sort((a, b) => (flags.has("n") ? number(a) - number(b) || a.localeCompare(b) : a.localeCompare(b, "es")));
    if (flags.has("r")) all.reverse();
    return joined(flags.has("u") ? [...new Set(all)] : all);
  },
  uniq: (args, stdin, ctx) => {
    const { flags, rest } = splitFlags(args);
    const groups: [string, number][] = [];
    for (const line of lines(input("uniq", rest, stdin, ctx))) {
      const last = groups[groups.length - 1];
      if (last && last[0] === line) last[1]++;
      else groups.push([line, 1]);
    }
    return joined(groups.map(([line, n]) => (flags.has("c") ? String(n).padStart(7) + " " + line : line)));
  },
  cut: (args, stdin, ctx) => {
    const { values, rest } = splitFlags(args, "df");
    if (!values.f) throw new ShellError('cut: indica la columna con -f. Por ejemplo: cut -d " " -f 2 archivo');
    const delimiter = values.d === undefined ? "\t" : values.d || " ";
    const ranges = values.f.split(",").map((part) => {
      const [from, to] = part.split("-");
      if (!Number(from)) throw new ShellError("cut: el número de columna empieza en 1");
      return [Number(from), part.includes("-") ? (to ? Number(to) : Infinity) : Number(from)] as const;
    });
    return joined(
      lines(input("cut", rest, stdin, ctx)).map((line) =>
        line
          .split(delimiter)
          .filter((_, index) => ranges.some(([from, to]) => index + 1 >= from && index + 1 <= to))
          .join(delimiter),
      ),
    );
  },
  file: (args, _stdin, { m, cwd }) => {
    if (!args.length) throw new ShellError("file: indica un archivo");
    return joined(
      args.map((name) => {
        const path = resolvePath(m, cwd, name);
        if (m.dirs.has(path)) return `${name}: directorio`;
        const content = readFile(m, cwd, name, "file");
        return `${name}: ${!content ? "vacío" : /^[A-Za-z0-9+/=\s]{16,}$/.test(content) ? "texto ASCII (parece base64)" : "texto"}`;
      }),
    );
  },
  base64: (args, stdin, ctx) => {
    const { flags, rest } = splitFlags(args);
    const text = input("base64", rest, stdin, ctx);
    if (!flags.has("d") && !flags.has("D")) return Buffer.from(text.replace(/\n$/, "")).toString("base64") + "\n";
    const compact = text.replace(/\s+/g, "");
    if (!compact || !/^[A-Za-z0-9+/]*={0,2}$/.test(compact))
      throw new ShellError("base64: la entrada no es base64 válido");
    const decoded = Buffer.from(compact, "base64").toString("utf8");
    return decoded.endsWith("\n") ? decoded : decoded + "\n";
  },
};
function viewFiles(command: string, args: string[], stdin: string | null, { m, cwd }: Context) {
  if (!args.length) {
    if (stdin === null) throw new ShellError(`${command}: indica qué archivo quieres leer. Por ejemplo: ${command} bienvenida.txt`);
    return stdin;
  }
  return args.map((name) => readFile(m, cwd, name, command)).join("");
}
export function input(command: string, rest: string[], stdin: string | null, ctx: Context) {
  if (rest.length) return rest.map((name) => readFile(ctx.m, ctx.cwd, name, command)).join("");
  if (stdin === null) throw new ShellError(`${command}: indica un archivo o pásale texto con la barra vertical |.`);
  return stdin;
}
function slice(
  command: string,
  args: string[],
  stdin: string | null,
  ctx: Context,
  pick: (all: string[], n: number) => string[],
) {
  const { values, rest } = splitFlags(args, "n");
  const n = values.n === undefined ? 10 : Number(values.n);
  if (!Number.isInteger(n) || n < 0) throw new ShellError(`${command}: el número de líneas no es válido`);
  return joined(pick(lines(input(command, rest, stdin, ctx)), n));
}

/**
 * Tropiezos de quien escribe en una terminal por primera vez: mayúsculas, espacio que falta,
 * nombre de archivo en lugar de orden o una tecla bailada. Solo sugiere órdenes disponibles en este nivel.
 */
function commandHint(m: Machine, cwd: string, name: string, net: boolean) {
  const usable = (candidate: string) =>
    candidate === "cd" || (candidate in commands && (net || !netOnly.has(candidate)));
  const known = ["cd", ...Object.keys(commands)].filter(usable);
  const lower = name.toLowerCase();
  if (lower !== name && usable(lower))
    return `\n  Pista: la terminal distingue mayúsculas de minúsculas. Las órdenes van en minúsculas: ${lower}`;
  const dir = m.dirs.get(cwd);
  if (dir && may(m, dir, 0) && children(m, cwd).includes(name)) {
    const target = resolvePath(m, cwd, name);
    return m.dirs.has(target)
      ? `\n  Pista: «${name}» es una carpeta de aquí, no una orden. Para entrar escribe «cd ${name}», o «ls ${name}» para ver qué hay dentro.`
      : `\n  Pista: «${name}» es el nombre de un archivo que hay en esta carpeta, no una orden. Primero va la orden y después, tras un espacio, el nombre.`;
  }
  const glued = known
    .filter((candidate) => name.length > candidate.length && name.startsWith(candidate))
    .sort((a, b) => b.length - a.length)
    .find((candidate) => {
      const rest = name.slice(candidate.length);
      return /^[-./~]/.test(rest) || (dir !== undefined && may(m, dir, 0) && children(m, cwd).includes(rest));
    });
  if (glued)
    return `\n  Pista: falta un espacio. La orden y lo que le pides van separados: ${glued} ${name.slice(glued.length)}`;
  const close = name.length > 1 ? known.filter((candidate) => oneSlip(candidate, lower)) : [];
  if (close.length === 1) return `\n  Pista: ¿querías escribir ${close[0]}?`;
  return "";
}
/** Ejecuta una línea y devuelve su salida y la carpeta resultante. Nunca lanza. */
export function run(m: Machine, cwd: string, line: string, net?: unknown): ShellResult {
  if (!m.dirs.has(cwd)) cwd = m.home;
  line = line.trim();
  if (!line) return { output: "", cwd };
  if (line.length > MAX_LINE) return { output: "La línea es demasiado larga para esta terminal de práctica.\n", cwd };
  try {
    const pipeline = tokenize(line);
    let stdin: string | null = null;
    for (const [index, tokens] of pipeline.entries()) {
      const [name, ...args] = expand(m, cwd, tokens);
      if (name === "cd") {
        if (pipeline.length > 1) throw new ShellError("cd: úsala sola, sin la barra vertical |.");
        const target = resolvePath(m, cwd, args[0] ?? "~"),
          dir = m.dirs.get(target);
        if (m.files.has(target)) throw new ShellError(`cd: ${args[0]}: no es un directorio (es un archivo; para leerlo usa «cat ${args[0]}»)`);
        if (!dir) throw new ShellError(`cd: ${args[0]}: no existe el archivo o el directorio` + nearNameHint(m, target));
        if (!reachable(m, target + "/x")) throw new ShellError(`cd: ${args[0]}: permiso denegado`);
        return { output: "", cwd: target };
      }
      if (name === "sudo")
        throw new ShellError(`sudo: la cuenta ${m.user} no tiene permisos de administración en esta máquina. No hacen falta para este encargo.`);
      if (name === "exit" || name === "logout")
        throw new ShellError("Para salir de la terminal basta con cambiar de pantalla en el menú.");
      if (readOnly.has(name))
        throw new ShellError(`${name}: esta máquina de práctica es de solo lectura. Aquí venimos a mirar, no a cambiar nada.`);
      const command = net || !netOnly.has(name) ? commands[name] : undefined;
      if (!command)
        throw new ShellError(`${name}: orden no encontrada. Escribe help para ver las que puedes usar aquí.` + commandHint(m, cwd, name, Boolean(net)));
      stdin = command(args, index === 0 ? null : stdin, { m, cwd, net });
    }
    let output = stdin ?? "";
    if (output.length > MAX_OUTPUT)
      output = output.slice(0, MAX_OUTPUT) + "\n… salida recortada. Prueba a filtrar con grep, head o tail.\n";
    return { output, cwd };
  } catch (error) {
    if (error instanceof ShellError) return { output: error.message + "\n", cwd };
    throw error;
  }
}
/** Texto de la línea de órdenes: usuario, máquina y carpeta (~ para la personal). */
export function prompt(m: Machine, cwd: string) {
  const shown = cwd === m.home ? "~" : cwd.startsWith(m.home + "/") ? "~" + cwd.slice(m.home.length) : cwd;
  return `${m.user}@${m.hostname}:${shown}$`;
}
/** Nombres de órdenes y de entradas de la carpeta, para completar con Tab. */
export function completions(m: Machine, cwd: string, partial: string, first: boolean, net = false) {
  if (first) return Object.keys(manual).filter((name) => name.startsWith(partial) && (net || !netOnly.has(name)));
  const cut = partial.lastIndexOf("/"),
    dirPart = cut >= 0 ? partial.slice(0, cut + 1) : "",
    dir = resolvePath(m, cwd, dirPart || "."),
    node = m.dirs.get(dir);
  if (!node || !may(m, node, 0)) return [];
  const prefix = partial.slice(cut + 1);
  return children(m, dir)
    .filter((name) => name.startsWith(prefix) && (prefix.startsWith(".") || !name.startsWith(".")))
    .map((name) => dirPart + name + (m.dirs.has(dir === "/" ? "/" + name : dir + "/" + name) ? "/" : ""));
}
