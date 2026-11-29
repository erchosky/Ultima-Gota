import { createHmac } from "node:crypto";
import type { World } from "./shell.ts";
import type { Host, Net, Scenario, Service } from "./network.ts";

/** Máquinas ficticias del primer acto de la Temporada 2. Todo es contenido de práctica generado. */
const HOME = "/home/aprendiz";
const TIENDA = "/srv/tienda";

function random(seed: string) {
  let state = parseInt(createHmac("sha256", "ug-world").update(seed).digest("hex").slice(0, 8), 16) || 1;
  return () => {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const pad = (n: number) => String(n).padStart(2, "0");
/** Clave con el mismo aspecto que una real, para los señuelos. */
function lookalike(seed: string) {
  const hex = createHmac("sha256", "ug-decoy").update(seed).digest("hex");
  return `UG-${hex.slice(0, 4)}-${hex.slice(4, 8)}-${hex.slice(8, 12)}`;
}
const common = {
  [`${HOME}/LEEME.txt`]:
    "Estás en una copia de práctica del servidor de la tienda.\nAquí solo se mira: nada de lo que hagas cambia la tienda de verdad.\nSi te pierdes, escribe: help\n",
};

type Curio = (id: string) => string;
const builders: Record<number, (key: string, seed: string, curio: Curio) => Record<string, World["files"][string]>> = {
  1: (key) => ({
    ...common,
    [`${HOME}/bienvenida.txt`]: `Hola, y gracias por echar una mano.\n\nSi estás leyendo esto, ya sabes hacer lo más importante en una terminal:\nmirar dónde estás, ver qué hay y abrir un archivo.\n\nEsta cuenta es para explorar y leer documentos. No necesitas borrar ni instalar nada.\n\n— Nico\n`,
    [`${HOME}/horario.txt`]: "Lunes a viernes: 9:00 a 14:00 y 17:00 a 20:00\nSábados: 10:00 a 14:00\n",
  }),
  2: (key, seed) => ({
    ...common,
    [`${HOME}/documentos/catalogo/sabores.txt`]: "Naranja de barrio\nPera del huerto\nManzana fresca\n",
    [`${HOME}/documentos/catalogo/etiquetas-pendientes.txt`]: "Faltan etiquetas de 250 ml para la pera.\n",
    [`${HOME}/documentos/facturas/septiembre.txt`]: "Factura de envases: pagada.\nFactura de fruta: pagada.\n",
    [`${HOME}/documentos/proveedores/envases/contacto.txt`]: "Vidrios del Sur · pedidos los martes.\n",
    [`${HOME}/documentos/proveedores/fruta/contacto.txt`]: "Huerta La Ribera · reparto lunes y jueves.\n",
    [`${HOME}/documentos/proveedores/fruta/precios-otono.txt`]: `Precios de fruta · otoño\n\nNaranja   0,62 €/kg\nPera      0,${70+Math.floor(random(seed)()*25)} €/kg\nManzana   0,74 €/kg\n`,
    [`${HOME}/documentos/proveedores/fruta/precios-verano.txt`]: "Precios de fruta · verano (ya no valen)\n\nNaranja   0,70 €/kg\nPera      0,95 €/kg\n",
    [`${HOME}/descargas/foto-escaparate.txt`]: "(aquí iría una foto del escaparate)\n",
  }),
  3: (key,seed) => ({
    ...common,
    [`${HOME}/soporte/turnos.txt`]: "Mañana: Vera\nTarde: Sam\nNoche: guardia telefónica\n",
    [`${HOME}/soporte/preguntas-frecuentes.txt`]: "¿Hacéis envíos? Solo en el barrio.\n¿Se puede devolver? Sí, en 14 días.\n",
    [`${HOME}/soporte/.nota-noche`]: `Nota del turno de noche\n\n- Llamó un cliente por un pedido sin confirmar. Ya está resuelto.\n- La impresora de etiquetas se queda sin ${["papel","tinta","etiquetas"][Math.floor(random(seed)()*3)]}.\n`,
    [`${HOME}/soporte/.borrador`]: "(borrador vacío)\n",
  }),
  4: (key, seed) => {
    const next = random(seed),
      names = ["marta", "julio", "irene", "pablo", "noa", "ines", "raul", "elena"],
      rows: string[] = [];
    let order = 280,
      minute = 0;
    const stamp = () => {
      minute += 3 + Math.floor(next() * 40);
      return `2026-10-${pad(1 + Math.floor(minute / 720))} ${pad(9 + (Math.floor(minute / 60) % 12))}:${pad(minute % 60)}:${pad(Math.floor(next() * 60))}`;
    };
    const at = 120 + Math.floor(next() * 60);
    const special: Record<number, string> = {
      [at]: "estado=creado",
      [at + 9]: "estado=cobrado",
      [at + 23]: `estado=cobrado aviso=cobro-repetido`,
      [at + 40]: "estado=enviado",
    };
    for(let extra=0;extra<Math.floor(next()*3);extra++)special[at+24+extra]="estado=cobrado aviso=cobro-repetido";
    for (let i = 0; i < 260; i++) {
      if (special[i]) {
        rows.push(`${stamp()} pedido=311 cliente=marta ${special[i]}`);
        continue;
      }
      order += next() < 0.55 ? 1 : 0;
      const id = order === 311 ? 312 : order;
      rows.push(`${stamp()} pedido=${id} cliente=${names[Math.floor(next() * names.length)]} estado=${["creado", "cobrado", "enviado", "entregado"][Math.floor(next() * 4)]}`);
    }
    return {
      ...common,
      [`${TIENDA}/registros/pedidos.log`]: rows.join("\n") + "\n",
      [`${TIENDA}/registros/LEEME.txt`]: "Cada línea de pedidos.log es algo que pasó con un pedido: fecha, hora, pedido, cliente y estado.\n",
    };
  },
  5: (key, seed) => {
    const next = random(seed),
      files: Record<string, string> = { ...common };
    const months = ["2026-05", "2026-06", "2026-07", "2026-08", "2026-09", "2026-10"];
    for (const month of months) {
      files[`${TIENDA}/copias/antiguas/${month}/pedidos-${month}.csv.bak`] = `pedido;cliente;total\n${300 + Math.floor(next() * 50)};marta;4,20\n`;
      files[`${TIENDA}/copias/antiguas/${month}/clientes-${month}.csv.bak`] = "cliente;barrio\nmarta;centro\n";
    }
    for (const area of ["web/estilos", "web/imagenes", "web/paginas", "almacen/entradas", "almacen/salidas", "informes/ventas", "informes/soporte"])
      for (let i = 1; i <= 3; i++) files[`${TIENDA}/${area}/archivo-${i}.txt`] = `Contenido de ejemplo ${i} de ${area}.\n`;
    files[`${TIENDA}/copias/recientes/catalogo-octubre.csv.bak`] = "id;nombre;precio\n1;Naranja de barrio;1,80\n2;Pera del huerto;2,10\n";
    files[`${TIENDA}/copias/antiguas/2026-09/catalogo-septiembre.csv.bak`] = `# copia del catálogo de septiembre\nid;nombre;precio\n1;Naranja de barrio;1,80\n2;Pera del huerto;2,10\n3;Manzana fresca;2,00\n${next()>0.5?"4;Mango del puerto;2,90\n":""}`;
    return files;
  },
  6: (key, _seed, curio) => ({
    ...common,
    [`${TIENDA}/publico/.pendientes-nico`]: `Cosas que tengo que arreglar cuando cierre la tienda (Nico)\n\n- quitar la cuenta demo.pera, que ya no hace falta\n- los scripts del almacén no comprueban lo que reciben\n- dejar de apuntar pendientes en una carpeta que se llama «publico»\n\nSi has encontrado esto, apúntatelo como curiosidad: ${curio("pendientes")}\n`,
    [`${TIENDA}/privado/nominas.txt`]: { content: "Nóminas de octubre (solo gerencia).\n", mode: "rw-------", owner: "mara", group: "gerencia" },
    [`${TIENDA}/privado/contrato-local.txt`]: { content: "Contrato de alquiler del local (solo gerencia).\n", mode: "rw-------", owner: "mara", group: "gerencia" },
    [`${TIENDA}/privado/claves-proveedores.txt`]: {
      content: `Accesos a las webs de proveedores (ficticios)\n\nHuerta La Ribera   usuario: ultimagota   clave: DEMO-ribera-2026\nVidrios del Sur    usuario: ultimagota   clave: DEMO-vidrios-2026\n`,
      mode: "rw-r--r--",
      owner: "nico",
      group: "gerencia",
    },
    [`${TIENDA}/privado/turnos-almacen.txt`]: { content: "Turnos del almacén (para todo el equipo de la tienda)\n\nLunes y miércoles: Sam\nMartes y jueves: Sam y el aprendiz\n", mode: "rw-r-----", owner: "sam", group: "tienda" },
    [`${TIENDA}/privado/plan-ampliacion.txt`]: { content: "Borrador del plan de ampliación (solo gerencia).\n", mode: "rw-r-----", owner: "mara", group: "gerencia" },
    [`${TIENDA}/publico/horario.txt`]: "Lunes a viernes: 9:00 a 14:00 y 17:00 a 20:00\n",
    [`${TIENDA}/publico/aviso-legal.txt`]: "Tienda ficticia de práctica.\n",
  }),
  7: (key, seed) => {
    const next = random(seed),
      files: Record<string, string> = { ...common };
    const origins = ["10.0.3.11", "10.0.3.17", "10.0.3.24", "10.0.3.38", "10.0.3.42", "10.0.3.56", "10.0.3.63", "10.0.3.79", "10.0.3.85"];
    const loud = origins[2 + Math.floor(next() * 5)];
    const users = ["sam", "vera", "nico", "mara", "almacen"];
    const pool: string[] = [];
    for (const origin of origins) for (let i = 0; i < (origin === loud ? 46 : 4 + Math.floor(next() * 9)); i++) pool.push(origin);
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(next() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    files[`${TIENDA}/registros/accesos-fallidos.log`] =
      pool
        .map((origin, i) => `2026-10-12 ${pad(Math.floor(i / 8) % 24)}:${pad((i * 7) % 60)}:${pad((i * 13) % 60)} FALLO usuario=${users[Math.floor(next() * users.length)]} origen=${origin}`)
        .join("\n") + "\n";
    for (const origin of origins)
      files[`${TIENDA}/registros/origenes/${origin}.txt`] = `Ficha del origen ${origin}\nEquipo: ${origin === loud ? "lector de códigos del almacén (contraseña caducada)" : "puesto de la tienda"}\n`;
    files[`${TIENDA}/registros/LEEME.txt`] = "accesos-fallidos.log: cada línea es un intento de entrar con una contraseña incorrecta.\norigenes/: una ficha por cada equipo de la red interna de práctica.\n";
    return files;
  },
  8: (key, _seed, curio) => ({
    ...common,
    [`${TIENDA}/config/tienda.conf`]: `nombre=Última Gota\nmoneda=EUR\nidioma=es\n# ${Buffer.from(Buffer.from("La primera botella la vendimos a la vecina del tercero. Curiosidad: " + curio("botella")).toString("base64")).toString("base64")}\n`,
    [`${TIENDA}/config/mercurio.conf`]: `# Integración con Mercurio (reparto). Copia de práctica.\nservidor=mercurio.interno\npuerto=8443\nusuario=tienda\n# token "cifrado" para que no se vea a simple vista\ntoken=${Buffer.from("mercurio-demo:" + key).toString("base64")}\n`,
    [`${TIENDA}/config/LEEME.txt`]: "Archivos de configuración: pares de nombre=valor, uno por línea.\n",
  }),
};


/* ── Actos II–IV: procesos, puertos y la red de práctica de la tienda ── */
const pick = <T>(next: () => number, items: T[]) => items[Math.floor(next() * items.length)];
function octets(next: () => number, count: number, from = 11, to = 230) {
  const out = new Set<number>();
  while (out.size < count) out.add(from + Math.floor(next() * (to - from)));
  return [...out];
}
const page = (title: string, paragraphs: string[]) =>
  `<html>\n<head><title>${title}</title></head>\n<body>\n<h1>${title}</h1>\n${paragraphs.map((text) => `<p>${text}</p>`).join("\n")}\n</body>\n</html>\n`;
const web = (title: string, paragraphs: string[], server: string, more: Partial<NonNullable<Service["http"]>> = {}): Service => ({
  name: "http",
  version: server,
  prog: server.split("/")[0].toLowerCase(),
  http: { server, ...more, routes: { "/": { body: page(title, paragraphs) }, ...more.routes } },
});
const sshd = (accounts?: Service["ssh"]): Service => ({ name: "ssh", version: "OpenSSH 8.9p1 Ubuntu 3ubuntu0.6", banner: "SSH-2.0-OpenSSH_8.9p1 Ubuntu-3ubuntu0.6", prog: "sshd", pid: 480, ssh: accounts });
const ip = (n: number) => `10.10.1.${n}`;

/** La maqueta de la red de la tienda. Las direcciones cambian en cada partida. */
function shop(next: () => number) {
  const [a, b, c, d, e] = octets(next, 5);
  const router: Host = {
    ip: ip(1),
    names: ["router.tienda.lan"],
    ports: { 53: { name: "domain", version: "dnsmasq 2.89" }, 80: web("Router de la tienda", ["Estado: conectado.", "Equipos con cable: 4. Equipos por wifi: 3."], "mini_httpd/1.30") },
  };
  const tienda: Host = { ip: ip(a), names: ["tienda.tienda.lan"], ports: { 22: sshd(), 80: web("Última Gota · zumos del barrio", ["Copia de práctica de la web de la tienda."], "nginx/1.24.0") } };
  const almacen: Host = {
    ip: ip(b),
    names: ["almacen.tienda.lan"],
    ports: {
      22: sshd(),
      139: { name: "netbios-ssn", version: "Samba smbd 4.17" },
      445: { name: "microsoft-ds", version: "Samba smbd 4.17", smb: { shares: { etiquetas: { comment: "Plantillas de etiquetas" } } } },
    },
  };
  const etiquetas: Host = {
    ip: ip(c),
    names: ["etiquetas.tienda.lan"],
    ports: { 80: web("Impresora de etiquetas", ["Estado: lista.", "Papel: 62 %."], "EtiquetaJet/2.1"), 9100: { name: "jetdirect", version: "EtiquetaJet raw printing", banner: "@PJL INFO STATUS\nCODE=10001 DISPLAY=\"LISTA\"" } },
  };
  const fotos: Host = {
    ip: ip(d),
    names: ["fotos.tienda.lan"],
    ports: {
      21: { name: "ftp", version: "vsftpd 3.0.5", banner: "220 Servidor de fotos de producto (vsFTPd 3.0.5)", ftp: { files: {} } },
      80: web("Fotos de producto", ["Aquí se guardan las fotos de los zumos para la web."], "Apache/2.4.57 (Debian)"),
    },
  };
  const self: Host = { ip: ip(e), names: ["trastienda.tienda.lan"], ports: { 22: sshd() } };
  return { router, tienda, almacen, etiquetas, fotos, self };
}
function network(hosts: Host[], gateway = ip(1)): Net {
  const dns: Record<string, string> = {};
  for (const host of hosts) for (const name of host.names ?? []) dns[name] = dns[name.split(".")[0]] = host.ip;
  return { hosts, gateway, dns };
}
const hostsTable = (hosts: Host[]) =>
  "127.0.0.1 localhost\n" +
  hosts
    .filter((host) => host.names?.length)
    .map((host) => `${host.ip} ${host.names![0].split(".")[0]} ${host.names![0]}`)
    .join("\n") +
  "\n";
function scene(self: Host, net: Net, files: Record<string, World["files"][string]>, extras: Partial<World> = {}): Scenario {
  return {
    world: { hostname: "trastienda", user: "aprendiz", home: HOME, ip: self.ip, gateway: net.gateway, files: { ...common, "/etc/hosts": hostsTable(net.hosts), ...files }, ...extras },
    net,
  };
}
const alone = (files: Record<string, World["files"][string]>, extras: Partial<World>, ports: Host["ports"] = { 22: sshd() }): Scenario => {
  const self: Host = { ip: ip(20), names: ["almacen.tienda.lan"], ports };
  return { world: { hostname: "almacen", user: "aprendiz", home: HOME, ip: self.ip, gateway: ip(1), files: { ...common, ...files }, ...extras }, net: network([self]) };
};
/** Nota real de quien instaló el escáner. En temporadas posteriores, lo que cuente Dani se contrasta con esto. */
const SCANNER_NOTE =
  "El escáner de la tienda guarda aquí todo lo que se escanea.\n\nConfigurado por Dani (ServiBarrio Digital).\nLo dejo sin contraseña: el escáner no sabe escribirla y así no me llamáis cada semana.\n";
const baseProcs = [
  { user: "root", pid: 1, cpu: 0, mem: 0.3, cmd: "/sbin/init" },
  { user: "root", pid: 412, cpu: 0, mem: 0.1, cmd: "/usr/sbin/cron -f" },
  { user: "root", pid: 480, cpu: 0, mem: 0.2, cmd: "sshd: /usr/sbin/sshd -D" },
  { user: "root", pid: 512, cpu: 0.1, mem: 0.4, cmd: "/usr/sbin/cupsd -l" },
  { user: "postgres", pid: 640, cpu: 0.2, mem: 2.1, cmd: "postgres -D /var/lib/postgresql/data" },
];

const scenarios: Record<number, (key: string, seed: string, curio: Curio) => Scenario> = {
  9: (key, seed, curio) => {
    const next = random(seed);
    const jobs: [string, string, string][] = [
      ["etiquetas", "reintentar-impresion.py", "La impresora de etiquetas está sin papel desde ayer a las 19:42.\nEl programa reintenta imprimir sin esperar ni un segundo entre intentos."],
      ["fotos", "sincronizar-fotos.py", "El servidor de fotos no contesta.\nEl programa vuelve a intentarlo sin esperar ni un segundo entre intentos."],
      ["inventario", "contar-stock.py", "El lector de códigos envía el mismo código sin parar (¿el cable doblado?).\nEl programa lo cuenta una y otra vez."],
      ["albaranes", "comprimir-albaranes.py", "El disco de albaranes está lleno.\nEl programa intenta comprimir el mismo archivo una y otra vez."],
    ];
    const hog = Math.floor(next() * jobs.length),
      files: Record<string, string> = {},
      procs = [...baseProcs];
    jobs.forEach(([dir, script, reason], index) => {
      const stuck = index === hog;
      files[`/opt/almacen/${dir}/${script}`] = `#!/usr/bin/python3\n# Tarea del almacén: ${dir}. La arranca Sam al encender el equipo.\n`;
      files[`/opt/almacen/${dir}/estado.txt`] = stuck
        ? `ESTADO: ATASCADO\n${reason}\nIntentos desde las 07:00: ${140000 + Math.floor(next() * 50000)}\n`
        : `ESTADO: en reposo\nÚltima tarea terminada sin errores.\n`;
      procs.push({ user: "sam", pid: 1200 + index * 17 + Math.floor(next() * 9), cpu: stuck ? 93 + Math.floor(next() * 60) / 10 : Math.floor(next() * 4) / 10, mem: stuck ? 6.4 : 0.8, cmd: `python3 /opt/almacen/${dir}/${script}` });
    });
    procs.push({ user: "sam", pid: 1391, cpu: 1.2, mem: 1.9, cmd: "mpv --no-video --playlist=/home/sam/radio/lista.txt" }, { user: "nico", pid: 1502, cpu: 0.3, mem: 3.2, cmd: "node /opt/almacen/panel/servidor.js" });
    files["/home/sam/radio/lista.txt"] = `Lista de Sam para etiquetar cajas\n\n1. Radio del barrio, en directo\n2. Rumba para cerrar cajas\n3. La que le gusta a Mara (no decírselo)\n\nSi has llegado hasta aquí siguiendo un proceso, apúntate la curiosidad: ${curio("radio")}\n`;
    files["/opt/almacen/LEEME.txt"] = "Cada carpeta es una tarea del almacén. Su archivo estado.txt dice cómo va.\n";
    return alone(files, { procs });
  },
  10: (key, seed) => {
    const next = random(seed),
      port = pick(next, [3000, 5000, 8000, 8888, 9000]);
    const local = (title: string, text: string, server: string, prog: string, pid: number): Service => ({ ...web(title, [text], server), bind: "127.0.0.1", prog, pid });
    return alone(
      {
        [`${HOME}/servicios-previstos.txt`]:
          "Servicios que deben estar en marcha en el PC del almacén (Nico)\n\nPuerto 22    ssh                  abierto a la red de la tienda (0.0.0.0): por ahí entramos a mantenerlo\nPuerto 631   impresión            solo local (127.0.0.1)\nPuerto 5432  base de datos        solo local (127.0.0.1)\nPuerto 8080  panel de etiquetas   solo local (127.0.0.1)\n\nNada más debería estar escuchando.\n",
      },
      { procs: baseProcs },
      {
        22: sshd(),
        631: local("CUPS · impresión", "Cola de impresión: vacía.", "CUPS/2.4", "cupsd", 512),
        5432: { name: "postgresql", version: "PostgreSQL 15", bind: "127.0.0.1", prog: "postgres", pid: 640, banner: "(la base de datos espera a un programa cliente; no saluda)" },
        8080: local("Panel de etiquetas", "Etiquetas en cola: 0.", "node", "node", 1502),
        [port]: {
          ...web("Panel de pruebas de Nico", ["NO DEJAR ENCENDIDO. Solo para probar el reparto.", "Desde aquí se pueden reenviar pedidos sin pedir contraseña."], "SimpleHTTP/0.6 Python/3.11"),
          bind: "0.0.0.0",
          prog: "python3",
          pid: 2077,
        },
      },
    );
  },
  11: (key, seed) => {
    const next = random(seed),
      areas = ["soporte", "web", "pedidos"],
      loaded = pick(next, areas),
      files: Record<string, string> = {};
    for (const area of areas) {
      const mode = area === loaded || area === areas[(areas.indexOf(loaded) + 1) % 3] ? "pruebas" : "produccion";
      const banner = mode === "pruebas" ? '"MODO PRUEBAS · los pedidos no son reales"' : '""';
      files[`${TIENDA}/${area}/.env`] = `# Ajustes de ${area}. No subir a ninguna parte.\nTIENDA_MODO=${mode}\nAVISO_CABECERA=${banner}\nPAGOS_CLAVE=DEMO-pagos-${lookalike(seed + area).slice(3, 7)}\n`;
      files[`${TIENDA}/${area}/LEEME.txt`] = `Carpeta de ${area}. Los ajustes van en un archivo aparte.\n`;
    }
    return alone(files, { procs: baseProcs, env: { TIENDA_MODO: "pruebas", TIENDA_ENV_FILE: `${TIENDA}/${loaded}/.env`, TIENDA_PUERTO: "4311", EDITOR: "nano" } });
  },
  12: (key, seed) => {
    const next = random(seed),
      scripts = ["copia-nocturna", "respaldo-tienda", "guardar-pedidos"],
      night = pick(next, scripts),
      others = scripts.filter((name) => name !== night),
      files: Record<string, string> = {};
    for (const name of scripts) {
      files[`/opt/tareas/${name}.sh`] = `#!/bin/sh\n# Copia la base de pedidos al disco USB del almacén.\nDESTINO=/mnt/disco-usb\ncp /srv/tienda/datos/pedidos.db "$DESTINO/" >> /var/log/tareas/${name}.log 2>&1\n`;
      files[`/var/log/tareas/${name}.log`] =
        name === night
          ? `03:10:01 empieza la copia\n03:10:01 ERROR: /mnt/disco-usb no está montado (¿alguien ha desenchufado el disco?)\n03:10:01 copia fallida. Se avisa por correo a gerencia.\n`
          : `(sin ejecuciones este mes)\n`;
    }
    files["/opt/tareas/rotar-registros.sh"] = "#!/bin/sh\n# Guarda los registros viejos comprimidos.\ngzip -c /srv/tienda/registros/pedidos.log > /srv/tienda/registros/pedidos.log.gz >> /var/log/tareas/rotar-registros.log 2>&1\n";
    files["/opt/tareas/informe-semanal.sh"] = "#!/bin/sh\n# Prepara el informe de ventas de la semana para Mara.\npython3 /opt/tareas/resumen-semanal.py >> /var/log/tareas/informe-semanal.log 2>&1\n";
    files["/var/log/tareas/rotar-registros.log"] = "02:30:01 rotación de registros completada sin errores\n";
    files["/var/log/tareas/informe-semanal.log"] = "07:00:02 informe semanal preparado para gerencia\n";
    files["/etc/cron.d/tienda"] = `# Tareas programadas de la tienda\n# minuto hora día-del-mes mes día-de-la-semana usuario orden\n30 2 * * *   root /opt/tareas/rotar-registros.sh\n10 3 * * *   root /opt/tareas/${night}.sh\n0 7 * * 1    root /opt/tareas/informe-semanal.sh\n# 0 4 1 * *  root /opt/tareas/${others[0]}.sh   (desactivada)\n`;
    files["/etc/cron.d/LEEME"] = "Cada línea es una tarea: cuándo se lanza, con qué usuario y qué orden ejecuta.\n";
    return alone(files, { procs: baseProcs });
  },
  13: (key, seed) => {
    const next = random(seed),
      gateway = ip(next() < 0.5 ? 1 : 254),
      self: Host = { ip: ip(octets(next, 1, 20, 200)[0]), ports: { 22: sshd() } };
    const router: Host = { ip: gateway, ports: { 80: web("Router de la tienda", ["Estado: conectado a Internet.", "Reiniciado tras el corte de luz de esta mañana."], "mini_httpd/1.30") } };
    const net = network([router, self], gateway);
    return scene(self, net, { "/etc/hosts": "127.0.0.1 localhost\n" });
  },
  14: (key, seed, curio) => {
    const next = random(seed),
      s = shop(next),
      [x, y] = octets(next, 2, 231, 250);
    const known: [Host, string][] = [
      [s.router, "router"],
      [s.tienda, "ordenador de la web"],
      [s.almacen, "PC del almacén"],
      [s.etiquetas, "impresora de etiquetas"],
      [s.fotos, "servidor de fotos"],
    ];
    for (const [host, label] of known) host.ports[80] = web(label[0].toUpperCase() + label.slice(1), [`Equipo del inventario: ${label}.`], host.ports[80]?.version ?? "lighttpd/1.4");
    const cafetera: Host = {
      ip: ip(x),
      ports: { 80: { name: "http", version: "CafeOS/0.9", http: { server: "CafeOS/0.9", routes: { "/": { status: 418, type: "text/plain; charset=utf-8", body: `Soy una cafetera, no un servidor. Aun así, gracias por preguntar.\nCuriosidad: ${curio("cafetera")}\n` } } } } },
    };
    const repetidor: Host = { ip: ip(y), ports: { 80: web("Repetidor WiFi «RADIO-SAM»", ["Red creada: RADIO-SAM (sin contraseña).", "Equipos conectados ahora mismo: 3."], "uhttpd/1.0") } };
    const hosts = [s.router, s.tienda, s.almacen, s.etiquetas, s.fotos, s.self, cafetera, repetidor].sort((a, b) => Number(a.ip.split(".")[3]) - Number(b.ip.split(".")[3]));
    for (const host of hosts) delete host.names;
    const net = network(hosts);
    return scene(s.self, net, {
      "/etc/hosts": "127.0.0.1 localhost\n",
      [`${HOME}/inventario-red.txt`]:
        "Inventario de la red de la tienda (lo que Nico tiene apuntado)\n\n" +
        [...known, [s.self, "tu máquina de práctica (trastienda)"] as [Host, string], [cafetera, "cafetera del obrador (sí, tiene wifi)"] as [Host, string]]
          .sort((a, b) => Number(a[0].ip.split(".")[3]) - Number(b[0].ip.split(".")[3]))
          .map(([host, label]) => `${host.ip.padEnd(13)} ${label}`)
          .join("\n") +
        "\n\nCualquier otra dirección que responda no debería estar ahí.\n",
    });
  },
  15: (key, seed) => {
    const next = random(seed),
      s = shop(next),
      old = ip(octets(next, 1, 231, 250)[0]);
    s.fotos.ports[80] = web("Fotos de producto", ["Servidor de fotos de la tienda.", "Dirección nueva desde el reinicio del router de esta mañana."], "Apache/2.4.57 (Debian)");
    for (const host of [s.router, s.tienda, s.etiquetas]) host.ports[80] = web(host.names![0], ["Este no es el servidor de fotos."], host.ports[80].version!);
    const net = network([s.router, s.tienda, s.almacen, s.etiquetas, s.fotos, s.self]);
    return scene(s.self, net, {
      "/etc/hosts": `127.0.0.1 localhost\n# Apuntado a mano por Nico para ir más rápido\n${s.router.ip} router router.tienda.lan\n${old} fotos fotos.tienda.lan\n`,
    });
  },
  16: (key, seed) => {
    const next = random(seed),
      s = shop(next),
      port = 20000 + Math.floor(next() * 40000);
    s.almacen.ports[port] = { name: "unknown", version: "lector de códigos USB · servicio de diagnóstico 0.3", banner: `LECTOR-USB diagnóstico v0.3\nInstalación: ServiBarrio Digital · técnico: Dani\nAcceso remoto de mantenimiento: ACTIVADO (sin contraseña)\nEstado: enviando 400 errores por minuto (¿cable doblado?)` };
    const net = network([s.router, s.tienda, s.almacen, s.etiquetas, s.fotos, s.self]);
    return scene(s.self, net, {});
  },
  17: (key, seed) => {
    const next = random(seed),
      s = shop(next),
      port = pick(next, [631, 8080]),
      model = `EJ-${300 + Math.floor(next() * 600)}`;
    delete s.etiquetas.ports[80];
    s.etiquetas.ports[port] = web("Impresora de etiquetas", ["Estado: lista.", "Para garantía y recambios, el fabricante pide el número de serie del equipo."], `EtiquetaJet/2.1 (modelo ${model})`, { headers: { "X-Numero-De-Serie": key, "X-Firmware": "2.1.4 (2023-02)" } });
    const net = network([s.router, s.tienda, s.almacen, s.etiquetas, s.fotos, s.self]);
    return scene(s.self, net, {});
  },
  18: (key, seed) => {
    const next = random(seed),
      s = shop(next),
      month = pick(next, ["agosto", "septiembre", "octubre"]);
    s.fotos.ports[21].ftp = {
      anonymous: true,
      files: {
        "naranja-de-barrio.jpg": "(aquí iría la foto de la botella de naranja)",
        "pera-del-huerto.jpg": "(aquí iría la foto de la botella de pera)",
        "LEEME-proveedor.txt": "Sube aquí las fotos nuevas. Usuario: anonymous. No hace falta contraseña.\n— Nico",
        [`reparto-clientes-${month}.csv`]: `cliente;calle;telefono;nota\nMarta (ficticia);Calle del Olmo 3;600 000 001;dejar en portería\nJulio (ficticio);Plaza Vieja 7;600 000 002;llamar antes\nIrene (ficticia);Calle Alta 12;600 000 003;tiene perro\n# Este archivo no debería estar en el buzón de las fotos.\n`,
      },
    };
    const net = network([s.router, s.tienda, s.almacen, s.etiquetas, s.fotos, s.self]);
    return scene(s.self, net, {});
  },
  19: (key, seed) => {
    const next = random(seed),
      s = shop(next),
      open = pick(next, ["escaner", "temporal", "comun"]);
    const shares: NonNullable<Service["smb"]>["shares"] = { etiquetas: { comment: "Plantillas de etiquetas" }, gerencia: { comment: "Solo Mara" } };
    for (const name of ["escaner", "temporal", "comun"]) shares[name] = { comment: { escaner: "Salida del escáner", temporal: "Cosas de paso", comun: "Carpeta común" }[name]! };
    shares[open] = {
      ...shares[open],
      guest: true,
      files: {
        "LEEME.txt": SCANNER_NOTE,
        "factura-gestoria-0412.txt": `(documento escaneado)\nGestoría Carmen · Factura 0412 (datos ficticios)\nCliente: Última Gota · NIF de ejemplo: X0000000X\nCuenta para el cargo: ES00 0000 0000 0000 (ficticia)\n`,
        "albaran-fruta.txt": "(documento escaneado)\nHuerta La Ribera · 40 kg de naranja, 25 kg de pera.",
      },
    };
    s.almacen.ports[445].smb = { shares };
    const net = network([s.router, s.tienda, s.almacen, s.etiquetas, s.fotos, s.self]);
    return scene(s.self, net, {});
  },
  20: (key, seed, curio) => {
    const next = random(seed),
      s = shop(next),
      model = `EJ-${300 + Math.floor(next() * 600)}`;
    s.etiquetas.ports[80] = web("Impresora de etiquetas", ["Estado: 14 etiquetas de Mercurio en cola, PAUSADA.", "Para reanudar la cola, entra en /admin con el usuario del equipo."], `EtiquetaJet/2.1 (modelo ${model})`, {
      routes: {
        "/admin": { auth: `admin:${model.toLowerCase()}`, body: page("Administración de la impresora", ["Cola reanudada: imprimiendo 14 etiquetas de Mercurio.", "Aviso: sigues usando la contraseña de fábrica. Cámbiala."]) },
        "/robots.txt": { type: "text/plain; charset=utf-8", body: "User-agent: *\nDisallow: /admin\nDisallow: /cumple-sam\n" },
        "/cumple-sam": { body: page("Etiqueta especial", ["«Feliz cumple, Sam. Esta caja no se reparte: es tuya.» — Mara y Vera", `Curiosidad: ${curio("cumple")}`]) },
      },
    });
    const net = network([s.router, s.tienda, s.almacen, s.etiquetas, s.fotos, s.self]);
    return scene(s.self, net, {
      [`${HOME}/manuales/etiquetajet-guia-rapida.txt`]:
        "EtiquetaJet · Guía rápida (la que venía en la caja)\n\n1. Enchufe la impresora y conéctela a la red.\n2. Abra el panel web del equipo.\n3. Acceso de administración de fábrica:\n      usuario:     admin\n      contraseña:  el modelo del equipo en minúsculas, con su guion\n                   (el modelo aparece en la cabecera «Server» del panel web)\n4. Cambie la contraseña en el primer uso.\n\n(Escrito a boli en el margen: «Viene lista de fábrica, no hay que tocar nada. — Arturo, ServiBarrio Digital»)\n",
    });
  },
  21: (key, seed, curio) => {
    const next = random(seed),
      s = shop(next),
      password = `Zumo-${1000 + Math.floor(next() * 9000)}`;
    s.almacen.ports[445].smb = {
      shares: {
        etiquetas: { comment: "Plantillas de etiquetas" },
        escaner: {
          comment: "Salida del escáner",
          guest: true,
          files: {
            "LEEME.txt": SCANNER_NOTE,
            "subir-fotos.conf": `# Para que el escáner suba las fotos sin preguntarme cada vez (Sam)\nservidor=fotos.tienda.lan\nusuario=sam\nclave=${password}\n# es la de siempre, así no me lío\n`,
          },
        },
      },
    };
    const samHome = "/home/sam";
    s.almacen.ports[22] = sshd({
      sam: {
        password,
        world: {
          hostname: "almacen",
          user: "sam",
          home: samHome,
          ip: s.almacen.ip,
          gateway: ip(1),
          files: {
            [`${samHome}/pedidos-de-hoy.txt`]: "Mercurio: 14 cajas\nBar El Rincón: pendiente de confirmar\n",
            [`${samHome}/avisos/para-mara.txt`]: `Mara: he apuntado aquí lo que me pediste del inventario.\nSi alguien que no soy yo está leyendo esto, es que mi contraseña «de siempre» ya no es solo mía.\n`,
            [`${samHome}/.bash_history`]: "ls\ncd avisos\ncat para-mara.txt\ncat ~/.musica/cancion-del-inventario.txt\nexit\n",
            [`${samHome}/.musica/cancion-del-inventario.txt`]: `Canción del inventario (letra de Sam, música la que salga)\n\nUna caja, dos cajas, tres cajas van,\nsi cuento otra vez me vuelvo a equivocar.\n\nCuriosidad: ${curio("cancion")}\n`,
          },
        },
      },
    });
    const net = network([s.router, s.tienda, s.almacen, s.etiquetas, s.fotos, s.self]);
    return scene(s.self, net, {});
  },
  22: (key, seed) => {
    const next = random(seed),
      s = shop(next),
      port = 7000 + Math.floor(next() * 2500),
      model = `CP-${100 + Math.floor(next() * 800)}`,
      password = `cuenta-${lookalike(seed + "ssh").slice(3, 7)}`,
      home = "/home/mantenimiento",
      contadorIp = ip(octets(next, 1, 231, 250)[0]);
    const contador: Host = {
      ip: contadorIp,
      ports: {
        22: sshd({
          mantenimiento: {
            password,
            world: {
              hostname: "contapasos",
              user: "mantenimiento",
              home,
              ip: contadorIp,
              gateway: ip(1),
              files: {
                [`${home}/LEEME.txt`]: "ContaPasos · contador de afluencia. Cuenta de mantenimiento del fabricante.\n",
                [`${home}/.envios/ultimo-envio.log`]: `Envío diario al fabricante (registro de práctica: en esta red nada sale a Internet)\nDatos preparados para enviar: personas por hora, móviles detectados cerca de la puerta, nombre de la red wifi.\nDestino: recogida.contapasos.invalid\nNadie de la tienda aceptó este envío.\n`,
                [`${home}/.envios/LEEME.txt`]: "Carpeta de envíos automáticos.\n",
              },
            },
          },
        }),
        [port]: web("ContaPasos · panel", ["Contador de afluencia instalado en la puerta.", "Zona técnica: /tecnico"], `ContaPasos/1.0 (modelo ${model})`, {
          routes: { "/tecnico": { auth: `tecnico:${model.toLowerCase()}`, body: page("Zona técnica", ["Instalador: ServiBarrio Digital.", "Acceso remoto por SSH: ACTIVADO.", `Usuario: mantenimiento · Contraseña: ${password}`, "Envío diario de datos al fabricante: ACTIVADO (cláusula 7 del albarán de depósito)."]) } },
        }),
      },
    };
    s.fotos.ports[21].ftp = {
      anonymous: true,
      files: {
        "naranja-de-barrio.jpg": "(aquí iría la foto de la botella de naranja)",
        "pera-del-huerto.jpg": "(aquí iría la foto de la botella de pera)",
        "contapasos-manual-instalador.txt": "ContaPasos · Manual del instalador\n\nEl panel del equipo escucha en un puerto alto, distinto en cada instalación.\nZona técnica: /tecnico\n   usuario:    tecnico\n   contraseña: el modelo del equipo en minúsculas, con su guion (sale en la cabecera «Server»)\n\n(Subido por Arturo, de ServiBarrio Digital, al primer sitio donde pudo dejar un archivo.)",
        "contapasos-albaran-deposito.txt":
          "ServiBarrio Digital · Albarán de depósito\n\nEquipo: ContaPasos (contador de afluencia)\nCliente: Última Gota\nCondiciones: en prueba 30 días, sin compromiso.\n\nCláusula 7 (letra pequeña): el envío diario de datos de afluencia al fabricante viene activado.\nSe desactiva a petición del cliente.\nComisión del instalador por equipo activo: sí.\n\nFirma del instalador: Arturo\nFirma del cliente: (sin firmar)\n",
      },
    };
    const net = network([s.router, s.tienda, s.almacen, s.etiquetas, s.fotos, s.self, contador]);
    return scene(s.self, net, {});
  },
};

export const LEVELS = Object.keys(builders).length + Object.keys(scenarios).length;
const defaultCurio = (seed: string) => (id: string) => "CT-" + lookalike(seed + "curio" + id).slice(3, 12);
export function scenarioFor(level: number, key: string, seed: string, curio: Curio = defaultCurio(seed)): Scenario {
  if (scenarios[level]) return scenarios[level](key, seed, curio);
  const build = builders[level];
  if (!build) throw new Error("Nivel sin máquina de práctica");
  return { world: { hostname: "trastienda", user: "aprendiz", home: HOME, files: build(key, seed, curio) } };
}
export const worldFor = (level: number, key: string, seed: string, curio?: Curio): World => scenarioFor(level, key, seed, curio).world;
/** Curiosidades opcionales escondidas en las máquinas: identificador y nivel donde se encuentra. */
export const CURIOSITIES: Record<string, number> = { pendientes: 6, botella: 8, radio: 9, cafetera: 14, cumple: 20, cancion: 21 };
