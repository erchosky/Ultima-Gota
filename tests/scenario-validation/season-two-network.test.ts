import {closeT2} from "../support/season-two-decision.ts";
import { before, after, test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { startLab, makeClient } from "../support/lab.ts";
import { execute, interrupt, openSession, type Session } from "../../services/terminal/network.ts";
import { scenarioFor, LEVELS, CURIOSITIES } from "../../services/terminal/worlds.ts";
import { buildDialogue } from "../../apps/classroom/src/world/dialogue.ts";
import type { WorldPrefs, WorldSummary } from "../../shared/types.ts";

const KEY = "UG-a1b2-c3d4-e5f6";
const CODE = /U[G]-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}/g;
const levels = [1, 2, 3, 4].flatMap((n) => JSON.parse(readFileSync(`content/es/season-2/act-${n}.json`, "utf8")).levels);
const open = (level: number, seed = "semilla") => openSession(scenarioFor(level, KEY, seed, (id) => "CT-" + id.padEnd(4, "0").slice(0, 4) + "-0000"));
const sh = (s: Session, line: string) => execute(s, line).output;
const ipIn = (text: string, pattern: RegExp) => text.match(pattern)?.[1] ?? assert.fail("sin dirección en: " + text);
const upHosts = (s: Session) => [...sh(s, "nmap -sn 10.10.1.0/24").matchAll(/report for (?:\S+ \()?(10\.10\.1\.\d+)/g)].map((m) => m[1]);

/** Cada nivel se resuelve leyendo lo que responde la terminal, sin conocer de antemano direcciones ni puertos. */
const solve: Record<number, (s: Session) => string> = {
  9: (s) => {
    const rows = sh(s, "ps aux").trim().split("\n").slice(1).map((row) => row.trim().split(/\s+/));
    const top = rows.sort((a, b) => Number(b[2]) - Number(a[2]))[0];
    assert.ok(Number(top[2]) > 90);
    return sh(s, `cat ${top.at(-1)!.replace(/[^/]+$/, "estado.txt")}`);
  },
  10: (s) => {
    const expected = sh(s, "cat servicios-previstos.txt");
    const ports = [...sh(s, "ss -tlnp").matchAll(/(\S+):(\d+)\s/g)].map((m) => ({ bind: m[1], port: m[2] }));
    const extra = ports.filter(({ port }) => !expected.includes(`Puerto ${port} `));
    assert.equal(extra.length, 1);
    assert.equal(extra[0].bind, "0.0.0.0");
    return sh(s, `curl http://127.0.0.1:${extra[0].port}/`);
  },
  11: (s) => sh(s, "cat " + sh(s, "env | grep ENV_FILE").trim().split("=")[1]),
  12: (s) => {
    assert.match(sh(s, "crontab -l"), /no hay crontab/);
    const script = sh(s, "grep \"^10 3\" /etc/cron.d/tienda").trim().split(/\s+/).at(-1)!;
    return sh(s, "cat " + sh(s, "cat " + script).match(/>> (\S+)/)![1]);
  },
  13: (s) => {
    const gateway = ipIn(sh(s, "ip route"), /default via (\S+)/);
    assert.match(sh(s, "ip a"), /inet 10\.10\.1\.\d+\/24/);
    assert.match(sh(s, `ping -c 2 ${gateway}`), /2 recibidos/);
    return sh(s, `curl http://${gateway}/`);
  },
  14: (s) => {
    const inventory = sh(s, "cat inventario-red.txt"),
      unknown = upHosts(s).filter((ip) => !inventory.includes(ip.padEnd(13) + " "));
    assert.equal(unknown.length, 1);
    return sh(s, `curl http://${unknown[0]}/`);
  },
  15: (s) => {
    assert.match(sh(s, "ping -c 1 fotos"), /inalcanzable/);
    assert.match(sh(s, "curl http://fotos.tienda.lan/"), /no hay ruta/);
    const real = ipIn(sh(s, "nslookup fotos.tienda.lan"), /Address: (\S+)/);
    assert.ok(!sh(s, "cat /etc/hosts").includes(real));
    return sh(s, `curl http://${real}/`);
  },
  16: (s) => {
    const usual = sh(s, "nmap almacen"),
      all = sh(s, "nmap -p- almacen");
    const port = [...all.matchAll(/^(\d+)\/tcp\s+open/gm)].map((m) => m[1]).find((p) => !usual.includes(p + "/tcp"));
    assert.ok(Number(port) >= 20000);
    return sh(s, `nc almacen ${port}`);
  },
  17: (s) => {
    const port = sh(s, "nmap -sV etiquetas").match(/^(\d+)\/tcp\s+open\s+http\s+EtiquetaJet/m)![1];
    assert.doesNotMatch(sh(s, `curl http://etiquetas:${port}/`), CODE, "el número de serie solo va en las cabeceras");
    return sh(s, `curl -I http://etiquetas:${port}/`);
  },
  18: (s) => {
    sh(s, "ftp fotos");
    sh(s, "anonymous");
    assert.match(sh(s, ""), /230 Login successful/);
    const file = sh(s, "ls").match(/(\S+\.csv)/)![1];
    assert.match(sh(s, "get " + file), /Copiado a tu máquina/);
    sh(s, "bye");
    return sh(s, "cat " + file);
  },
  19: (s) => {
    const shares = [...sh(s, "smbclient -L //almacen -N").matchAll(/^\t(\w+)\s+Disk/gm)].map((m) => m[1]);
    const guest = shares.filter((share) => {
      const entered = !/DENIED/.test(sh(s, `smbclient //almacen/${share} -N`));
      if (entered) sh(s, "exit");
      return entered;
    });
    assert.equal(guest.length, 1);
    sh(s, `smbclient //almacen/${guest[0]} -N`);
    assert.match(sh(s, "ls"), /factura-gestoria-0412\.txt/);
    sh(s, "get factura-gestoria-0412.txt");
    sh(s, "exit");
    return sh(s, "cat factura-gestoria-0412.txt");
  },
  20: (s) => {
    assert.match(sh(s, "cat manuales/etiquetajet-guia-rapida.txt"), /modelo del equipo en minúsculas/);
    const model = sh(s, "curl -I http://etiquetas/").match(/modelo (EJ-\d+)/)![1];
    assert.match(sh(s, "curl http://etiquetas/admin"), /401/);
    assert.match(sh(s, "curl -u admin:admin http://etiquetas/admin"), /401/);
    return sh(s, `curl -u admin:${model.toLowerCase()} http://etiquetas/admin`);
  },
  21: (s) => {
    sh(s, "smbclient //almacen/escaner -N");
    sh(s, "get subir-fotos.conf");
    sh(s, "exit");
    const password = sh(s, "cat subir-fotos.conf").match(/clave=(\S+)/)![1];
    assert.equal(execute(s, "ssh sam@almacen").secret, true);
    assert.match(sh(s, "no-es-esta"), /Permission denied, please try again/);
    assert.match(sh(s, password), /Has entrado en almacen como sam/);
    assert.equal(sh(s, "whoami"), "sam\n");
    const note = sh(s, "cat avisos/para-mara.txt");
    assert.match(sh(s, "exit"), /closed/);
    assert.equal(sh(s, "whoami"), "aprendiz\n");
    return note;
  },
  22: (s) => {
    const named = sh(s, "cat /etc/hosts"),
      device = upHosts(s).filter((ip) => !named.includes(ip + " "));
    assert.equal(device.length, 1);
    const scan = sh(s, `nmap -p- -sV ${device[0]}`),
      port = scan.match(/^(\d+)\/tcp\s+open\s+http/m)![1],
      model = scan.match(/modelo (CP-\d+)/)![1];
    assert.doesNotMatch(sh(s, `nmap ${device[0]}`), new RegExp(port + "/tcp"), "el panel no sale en el escaneo por defecto");
    sh(s, "ftp fotos");
    sh(s, "anonymous");
    sh(s, "");
    sh(s, "get contapasos-manual-instalador.txt");
    sh(s, "bye");
    assert.match(sh(s, "cat contapasos-manual-instalador.txt"), /tecnico/);
    const [, user, password] = sh(s, `curl -u tecnico:${model.toLowerCase()} http://${device[0]}:${port}/tecnico`).match(/Usuario: (\w+) · Contraseña: ([\w-]+)/)!;
    sh(s, `ssh ${user}@${device[0]}`);
    assert.match(sh(s, password), /Has entrado/);
    assert.doesNotMatch(sh(s, "ls"), /envios/);
    assert.match(sh(s, "ls -a"), /\.envios/);
    return sh(s, "cat .envios/ultimo-envio.log");
  },
};

test("Los niveles 9 a 22 se resuelven con lo que enseñan, en partidas con datos distintos", () => {
  assert.equal(LEVELS, levels.length);
  assert.equal(LEVELS, 22);
  for (let n = 9; n <= LEVELS; n++)
    for (const seed of ["a", "b", "c", "d", "e"]) {
      const s = open(n, seed);
      const result=solve[n](s);
      const expected:Record<number,RegExp>={9:/ESTADO: ATASCADO/,10:/NO DEJAR ENCENDIDO/,11:/TIENDA_MODO=pruebas/,12:/no está montado/,13:/Router de la tienda/,14:/RADIO-SAM/,15:/Fotos de producto/,16:/sin contraseña/,17:new RegExp(KEY),18:/cliente;calle;telefono/,19:/Factura 0412/,20:/Cola reanudada/,21:/mi contraseña/,22:/Nadie de la tienda aceptó/};
      assert.match(result,expected[n],`nivel ${n}, partida ${seed}`);
      if(n!==17)assert.doesNotMatch(result,CODE,"sin bandera artificial");
    }
});

test("Los datos cambian entre partidas: no vale copiar la solución de otra persona", () => {
  const variants = (level: number, read: (s: Session) => string) => new Set(["a", "b", "c", "d", "e", "f", "g", "h"].map((seed) => read(open(level, seed)))).size;
  assert.ok(variants(9, (s) => sh(s, "ps aux").split("\n").find((row) => / 9\d\.\d /.test(row))!.split("/opt")[1]) > 1);
  assert.ok(variants(10, (s) => sh(s, "ss -tlnp")) > 1);
  assert.ok(variants(13, (s) => sh(s, "ip route")) > 1);
  assert.ok(variants(14, (s) => upHosts(s).join()) > 4);
  assert.ok(variants(16, (s) => sh(s, "nmap -p- almacen")) > 4);
  assert.ok(variants(21, (s) => (sh(s, "smbclient //almacen/escaner -N"), sh(s, "get subir-fotos.conf"), sh(s, "exit"), sh(s, "cat subir-fotos.conf"))) > 4);
});

test("Los documentos de diagnóstico no fabrican banderas: hay que contrastar sus datos", () => {
  for (let n=9;n<=22;n++) {
    const s=open(n);
    assert.doesNotMatch(sh(s,"grep -r U[G]- /"), CODE, `nivel ${n}`);
  }
  const s=open(14), pages=upHosts(s).map(ip=>sh(s,`curl http://${ip}/`));
  assert.equal(pages.filter(page=>page.includes("RADIO-SAM")).length,1);
  assert.doesNotMatch(pages.join(""),CODE);
});

test("Red de práctica: resolución de nombres, puertos locales, errores y tuberías", () => {
  let s = open(10);
  const port = sh(s, "ss -tlnp").match(/127\.0\.0\.1:(8080)/)![1];
  assert.match(sh(s, `curl http://127.0.0.1:${port}/`), /Panel de etiquetas/);
  assert.match(sh(s, `curl http://10.10.1.20:${port}/`), /conexión rehusada/, "lo que escucha en 127.0.0.1 no se alcanza por la dirección de red");
  assert.match(sh(s, "nc 127.0.0.1 22"), /^SSH-2\.0-OpenSSH/);
  assert.match(sh(s, "curl http://127.0.0.1:22/"), /no habla HTTP/);
  s = open(16);
  assert.match(sh(s, "nmap almacen | grep open | wc -l"), /^3\n$/);
  assert.match(sh(s, "nmap -p 22,23 almacen"), /22\/tcp\s+open\s+ssh[\s\S]*23\/tcp\s+closed/);
  assert.match(sh(s, "nmap 10.10.1.250"), /Host seems down/);
  assert.match(sh(s, "nmap 10.10.0.0/16"), /solo se escanean rangos \/24/);
  assert.match(sh(s, "ping -c 1 nadie"), /desconocido/);
  assert.match(sh(s, "curl http://nadie/"), /no se pudo resolver/);
  assert.match(sh(s, "curl -i http://tienda/noexiste"), /^HTTP\/1\.1 404 Not Found/);
  assert.match(sh(s, "ssh root@almacen"), /^$/);
  assert.match(sh(s, "x"), /Permission denied/);
  assert.match(interrupt(s).prompt, /aprendiz@trastienda/);
  assert.match(sh(s, "ftp almacen"), /conexión rehusada/);
  assert.match(sh(s, "ftp fotos"), /220/);
  sh(s, "anonymous");
  assert.match(sh(s, ""), /530 Login incorrect/, "este buzón no admite anónimos en este nivel");
  assert.match(sh(s, "man nmap"), /Ejemplo: nmap/);
  assert.match(sh(s, "help"), /nmap/);
  assert.match(sh(s, "rm -rf /"), /solo lectura/);
  assert.match(sh(s, "smbclient //almacen/etiquetas -N"), /ACCESS_DENIED/);
  assert.match(sh(s, "nmap http://etiquetas/"), /Pista: «http:\/\/» solo se usa con curl/);
  assert.match(sh(s, "ping http://10.10.1.1/"), /Pista: «http:\/\/» solo se usa con curl/);
  assert.match(sh(s, "smbclient /almacen/escaner -N"), /Pista: las rutas de carpetas compartidas empiezan por doble barra/);
  // Nivel 17 siempre mueve el puerto fuera del 80; Nivel 11 producción limpia; Nivel 12 registros sanos; Nivel 20 avisa si falla por mayúsculas
  for (const seed of ["a", "b", "c", "d", "e", "f"]) {
    const port17 = sh(open(17, seed), "nmap -sV etiquetas").match(/^(\d+)\/tcp\s+open\s+http\s+EtiquetaJet/m)![1];
    assert.notEqual(port17, "80");
  }
  assert.match(sh(open(12), "cat /var/log/tareas/rotar-registros.log"), /sin errores/);
  const s20 = open(20), model20 = sh(s20, "curl -I http://etiquetas/").match(/modelo (EJ-\d+)/)![1];
  assert.match(sh(s20, `curl -u admin:${model20} http://etiquetas/admin`), /401[\s\S]*mayúsculas y minúsculas/);
});

test("curl respeta GET y HEAD y rechaza métodos que el modelo no representa", () => {
  const s = open(10), url = "http://127.0.0.1:8080/";
  assert.match(sh(s, `curl -X GET ${url}`), /Panel de etiquetas/);
  const head = sh(s, `curl --request HEAD ${url}`);
  assert.match(head, /^HTTP\/1.1 200 OK/);
  assert.doesNotMatch(head, /<html|Etiquetas en cola/);
  assert.match(sh(s, `curl -X POST ${url}`), /POST no se ha enviado/);
  assert.match(sh(s, `curl --request DELETE ${url}`), /DELETE no se ha enviado/);
});

test("ContaPasos muestra en SSH la misma dirección que se encontró en la red", () => {
  for (const seed of ["a", "b", "c", "d"]) {
    const s=open(22,seed);
    const named=sh(s,"cat /etc/hosts"), host=upHosts(s).find(ip=>!named.includes(ip+" "))!;
    solve[22](s);
    assert.match(sh(s,"ip a"),new RegExp(`inet ${host.replaceAll(".","\\.")}/24`));
  }
});

test("Las seis curiosidades existen, tienen contenido y se encuentran explorando", () => {
  const curios = JSON.parse(readFileSync("content/es/season-2/curiosities.json", "utf8"));
  assert.deepEqual(curios.map((c: any) => c.id).sort(), Object.keys(CURIOSITIES).sort());
  const find: Record<string, (s: Session) => string> = {
    pendientes: (s) => sh(s, "cat /srv/tienda/publico/.pendientes-nico"),
    botella: (s) => sh(s, "grep # /srv/tienda/config/tienda.conf | cut -d \" \" -f 2 | base64 -d | base64 -d"),
    radio: (s) => sh(s, "cat " + sh(s, "ps aux | grep mpv").match(/--playlist=(\S+)/)![1]),
    cafetera: (s) => upHosts(s).map((ip) => sh(s, `curl -i http://${ip}/`)).find((page) => page.includes("418"))!,
    cumple: (s) => sh(s, "curl http://etiquetas" + sh(s, "curl http://etiquetas/robots.txt").match(/Disallow: (\/cumple\S+)/)![1]),
  };
  for (const [id, level] of Object.entries(CURIOSITIES)) {
    if (id === "cancion") continue;
    assert.match(find[id](open(level)), new RegExp("CT-" + id.slice(0, 4) + "-0000"), id);
  }
  const s = open(21);
  solve[21](s);
  const password = sh(s, "cat subir-fotos.conf").match(/clave=(\S+)/)![1];
  sh(s, "ssh sam@almacen");
  sh(s, password);
  assert.match(sh(s, "cat " + sh(s, "cat .bash_history").match(/cat (~\/\.musica\S+)/)![1]), /CT-canc-0000/);
});

test("El contenido de cada nivel nuevo es completo, con cuatro voces de ayuda y sin claves escritas", () => {
  const sceneRe = /^([^:(\n]{2,20}?)(?: \(([^)]{1,60})\))?: (.+)$/u;
  const actRe = /^(Doña Carmen|[A-ZÁÉÍÓÚ][a-záéíóúüñ]{1,15})(?:,\s*([^:]{1,40})|\s*\(([^)]{1,40})\))?:\s+(.+)$/u;
  for (let a = 1; a <= 4; a++) {
    const act = JSON.parse(readFileSync(`content/es/season-2/act-${a}.json`, "utf8"));
    assert.ok(act.actEnding.scene.some((line: string) => actRe.test(line)), `acto ${a}: debe tener voces en la escena de cierre`);
  }
  for (const level of levels) {
    for (const field of ["brief", "closing"]) {
      if (level[field].includes("\n")) {
        assert.ok(level[field].split("\n").every((line: string) => sceneRe.test(line.trim())), `nivel ${level.id}.${field}: formato de escena válido`);
      }
    }
  }
  for (const level of levels.slice(8)) {
    for (const field of ["title", "brief", "mission", "debrief", "everyday", "red", "blue", "closing"]) assert.ok(level[field]?.length > 10, `nivel ${level.id}: ${field}`);
    assert.ok(level.sender && level.concept.analogy && level.tools.length >= 3, `nivel ${level.id}: remitente, analogía y órdenes`);
    assert.equal(level.hints.length, 4, `nivel ${level.id}: cuatro ayudas`);
    assert.match(level.hints[1].who, /Nico/);
    assert.match(level.hints[2].who, /libreta de Lara/);
    assert.match(level.hints[3].who, /^Lara/);
    assert.doesNotMatch(JSON.stringify(level), /U[G]-[0-9a-f]{4}-|10\.10\.1\.\d+[^/\d]/, `nivel ${level.id}: sin claves ni direcciones concretas`);
  }
});

let lab: Awaited<ReturnType<typeof startLab>>;
before(async () => {
  lab = await startLab();
});
after(async () => {
  await lab.stop();
});

test("API: cuaderno de campo, curiosidades, sesión con contraseña y cierre de acto", async () => {
  const c = makeClient(lab.classroom);
  await c.init();
  const exec = async (n: number, line: string, extra = {}) => (await c.request(`/api/season2/levels/${n}/exec`, { line, ...extra })).data;
  const takeaway = "He seguido el encargo hasta encontrar el archivo correcto.",
    transfer = "Lo volvería a mirar en el ordenador de mi trabajo.";
  const play = async (n: number, lines: (string | ((out: string) => string))[]) => {
    let out = "";
    for (const line of lines) out = (await exec(n, typeof line === "string" ? line : line(out))).output;
    return out.match(CODE)?.[0]??"";
  };
  const act1: Record<number, (string | ((out: string) => string))[]> = {
    1: ["cat bienvenida.txt"],
    2: ["cat documentos/proveedores/fruta/precios-otono.txt"],
    3: ["cat soporte/.nota-noche"],
    4: ["grep cobro-repetido /srv/tienda/registros/pedidos.log"],
    5: ['find /srv/tienda -name "catalogo-septiembre*"', (out) => "head -n 3 " + out.trim()],
    6: ["cat /srv/tienda/privado/claves-proveedores.txt"],
    7: ['cut -d " " -f 5 /srv/tienda/registros/accesos-fallidos.log | sort | uniq -c | sort -n | tail -n 1', (out) => `cat /srv/tienda/registros/origenes/${out.trim().split("=")[1]}.txt`],
    8: ["grep token= /srv/tienda/config/mercurio.conf | cut -d = -f 2- | base64 -d"],
  };
  for (let n = 1; n <= 8; n++) {
    const key = await play(n, act1[n]);
    if (n === 7) {
      // Sin consultar ambas fuentes (registro + ficha), el contraste se rechaza con 409; al abrir la ficha y contrastar con prefijo origen=, se completa
      const logOnly = makeClient(lab.classroom);
      await logOnly.init();
      for (let k = 1; k < 7; k++) await closeT2(logOnly, k, "");
      const log = (await logOnly.request("/api/season2/levels/7/exec", { line: "cat /srv/tienda/registros/accesos-fallidos.log" })).data.output as string;
      const counts: Record<string, number> = {};
      for (const m of log.matchAll(/origen=([\d.]+)/g)) counts[m[1]] = (counts[m[1]] ?? 0) + 1;
      const winner = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
      const rejected = await logOnly.request("/api/season2/levels/7/decision", { answer: { origin: winner[0], count: String(winner[1]) } });
      assert.equal(rejected.status, 409);
      assert.match(rejected.data.error, /ficha de ese origen/);
      await logOnly.request("/api/season2/levels/7/exec", { line: `cat /srv/tienda/registros/origenes/${winner[0]}.txt` });
      const accepted = await logOnly.request("/api/season2/levels/7/decision", { answer: { origin: `origen=${winner[0]}`, count: String(winner[1]) } });
      assert.equal(accepted.status, 200);
    }
    if (n === 4) {
      /* El cuaderno es opcional: la decisión contrastada cierra y las notas no se inventan. */
      const bare = await closeT2(c,n,key);
      assert.equal(bare.status, 200);
      assert.equal(bare.data.level.takeaway, undefined);
      continue;
    }
    const done = await closeT2(c,n,key,{takeaway,transfer,cause:n===6?"El archivo tenía lectura para todos.":""});
    assert.equal(done.status, 200, "nivel " + n);
    assert.equal(!!done.data.level.actEnding, n === 8);
  }
  const overview = (await c.request("/api/season2")).data;
  assert.equal(overview.active, 9);
  assert.deepEqual(overview.acts.map((act: any) => [act.from, act.to, act.completed]), [[1, 8, true], [9, 12, false], [13, 17, false], [18, 22, false]]);
  const notes = (await c.request("/api/season2/notebook")).data.notes;
  assert.equal(notes.length, 8);
  assert.equal(notes[5].cause, "El archivo tenía lectura para todos.");
  assert.equal(notes[3].transfer, undefined);
  assert.equal(notes[4].transfer, transfer);
  assert.ok(notes[0].everyday);

  assert.equal(overview.curiosities.length, 6);
  assert.ok(overview.curiosities.every((item: any) => !item.found && !item.story && item.clue));
  const code = (await exec(6, "cat /srv/tienda/publico/.pendientes-nico")).output.match(/CT-[0-9a-f]{4}-[0-9a-f]{4}/)![0];
  const asKey = await c.request("/api/season2/levels/9/key", { key: code, takeaway, transfer });
  assert.equal(asKey.status,409,"una curiosidad no sustituye el contraste del encargo");
  assert.equal((await c.request("/api/season2/curiosities", { code: "CT-0000-0000" })).status, 400);
  const found = (await c.request("/api/season2/curiosities", { code })).data;
  assert.equal(found.found, "pendientes");
  assert.ok(found.curiosities.find((item: any) => item.id === "pendientes").story);
  const other = makeClient(lab.classroom);
  await other.init();
  assert.equal((await other.request("/api/season2/curiosities", { code })).status, 400, "la curiosidad de otra partida no vale");

  const level = (await c.request("/api/season2/levels/9")).data;
  assert.equal(level.act, 2);
  assert.equal(level.prompt, "aprendiz@almacen:~$");
  assert.equal((await c.request("/api/season2/levels/9/hint", {})).data.hints[0].who, "Sam · lo que recuerda");
  assert.equal((await c.request("/api/season2/levels/13")).status, 403);
  const completion = (await c.request("/api/season2/levels/9/complete", { partial: "nm", first: true })).data;
  assert.deepEqual(completion.options, ["nmap"]);
  const asked = await exec(9, "ssh sam@127.0.0.1");
  assert.equal(asked.secret, true);
  assert.match(asked.prompt, /password:$/);
  const cancelled = await exec(9, "", { interrupt: true });
  assert.equal(cancelled.secret, false);
  assert.equal(cancelled.prompt, "aprendiz@almacen:~$");
});

test("Arturo y Dani dejan rastros comprobables en las máquinas, y lo que afirman se puede contrastar", () => {
  /* 16 · Arturo dice que el lector «no tiene nada abierto»; el cartel del servicio lleva la firma de quien lo instaló. */
  let s = open(16);
  const port = sh(s, "nmap -p- almacen").match(/^(\d{5})\/tcp/m)![1];
  assert.match(sh(s, `nc almacen ${port}`), /ServiBarrio Digital · técnico: Dani[\s\S]*ACTIVADO \(sin contraseña\)/);
  /* 19 · Dani dejó escrito, en primera persona, por qué la carpeta no tiene contraseña. */
  s = open(19);
  const share = [...sh(s, "smbclient -L //almacen -N").matchAll(/^\t(\w+)\s+Disk/gm)].map((m) => m[1]).find((name) => !/DENIED/.test(sh(s, `smbclient //almacen/${name} -N`)))!;
  assert.ok(share);
  sh(s, "get LEEME.txt");
  sh(s, "exit");
  assert.match(sh(s, "cat LEEME.txt"), /Configurado por Dani[\s\S]*Lo dejo sin contraseña/);
  /* 20 · «Viene lista de fábrica», y la contraseña de fábrica abre el panel. */
  assert.match(sh(open(20), "cat manuales/etiquetajet-guia-rapida.txt"), /no hay que tocar nada\. — Arturo/);
  /* 22 · «No se conecta a nada»: el albarán lleva su firma y la cláusula del envío. Dani no aparece. */
  s = open(22);
  sh(s, "ftp fotos");
  sh(s, "anonymous");
  sh(s, "");
  sh(s, "get contapasos-albaran-deposito.txt");
  sh(s, "bye");
  const slip = sh(s, "cat contapasos-albaran-deposito.txt");
  assert.match(slip, /Cláusula 7[\s\S]*viene activado[\s\S]*Firma del instalador: Arturo[\s\S]*Firma del cliente: \(sin firmar\)/);
  assert.doesNotMatch(slip, /Dani/);
  /* El contenido no convierte a nadie en culpable por simpatía: lo de Quique y lo del cupón quedan como dichos. */
  const all = [1, 2, 3, 4].map((n) => readFileSync(`content/es/season-3/act-${n}.json`, "utf8")).join("");
  assert.match(all, /no prueba nada de Quique/);
  assert.match(all, /como dicho, no como probado/);
  const scenes = JSON.parse(readFileSync("content/es/campaign/act-scenes.json", "utf8"));
  for (const act of ["1", "2", "3", "4"]) assert.match(scenes[act].aside, /Arturo/);
  assert.match(scenes["2"].aside, /no tiene ninguna|nada de lo comprobado señala a una persona/);
});

test("El barrio ilustrado refleja el avance de la Temporada 2 en Sam, Nico y la impresora sin adelantar soluciones", () => {
  const prefs: WorldPrefs = { room: "almacen", x: 150, y: 424, facing: "right", seenEvents: [], muted: false, reduceMotion: false, styleVariant: "verde" };
  const makeSummary = (t2Progress: number, t2Completed: boolean): WorldSummary => ({
    alias: "Aprendiz",
    recommendedSeason: t2Completed ? 3 : 2,
    totalCompleted: 20 + t2Progress,
    totalMissions: 117,
    t1: { active: 21, completed: 20, total: 20, act: 4, finished: true, started: true },
    milestones: {
      t1Started: true, pricePatched: true, act2Done: true, act3Done: true, patchesApplied: [], t1Completed: true,
      t2Started: true, t2Progress, t2Completed,
      t3Started: false, t3Progress: 0, t3Completed: false,
      t4Started: false, t4Progress: 0, t4Completed: false,
      t5Started: false, t5Progress: 0, t5Completed: false,
      t6Started: false, t6Progress: 0, t6ScannerFixed: false, t6Completed: false,
      daniDecision: "pending", totalNotes: 0, wallItems: [],
    },
    seasons: [{ number: 2, title: "Fuera del navegador", view: "season2", route: "/terminal", completed: t2Progress, total: 22, active: t2Progress + 1, finished: t2Completed, recommended: !t2Completed }],
  });
  assert.match(buildDialogue("nico", makeSummary(2, false), prefs).beats[0].text, /archivos, permisos y procesos/);
  assert.match(buildDialogue("sam", makeSummary(8, false), prefs).beats[0].text, /catorce cajas/);
  assert.match(buildDialogue("sam", makeSummary(13, false), prefs).beats[0].text, /repetidor/);
  assert.match(buildDialogue("nico", makeSummary(13, false), prefs).beats[0].text, /corte de luz/);
  assert.match(buildDialogue("impresora-etiquetas", makeSummary(17, false), prefs).inspection!.rows[0].value, /actualización pendiente/);
  assert.match(buildDialogue("impresora-etiquetas", makeSummary(22, true), prefs).beats[0].text, /contraseña que venía en la caja/);
  assert.match(buildDialogue("sam", makeSummary(22, true), prefs).beats[0].text, /claves distintas/);
});
