import { createHash } from "node:crypto";
import { buildMachine, type Machine, type World } from "../terminal/shell.ts";
import { advisories } from "./catalogue.ts";

export const hash = (text: string) => createHash("sha256").update(text).digest("hex");
export function fixtures(seed: string) {
  const hex = hash(seed), num = Number.parseInt(hex.slice(0, 6), 16);
  const ip = `10.10.${10 + num % 180}.${20 + num % 80}`;
  const photo = `10.10.${10 + num % 180}.${130 + num % 60}`;
  const port = 8100 + num % 700;
  const tag = hex.slice(0, 6);
  return {
    ip, photo, port, tag, num, advisory: advisories(num).applicable, labels: `http://${ip}:${port}`, copies: `http://${ip}:${port + 1}`,
    pda: `http://${ip}:${port + 2}`, bar: "https://rincon.barrio.test",
    outside: "https://plaza.barrio.test", portal: "https://portal.ultimagota.test",
    account: ["copias", "archivo", "respaldo"][num % 3],
    password: ["Naranja", "Pera", "Mango"][num % 3] + (2023 + num % 4),
    slowPassword: "Vera" + (2023 + num % 4), samOld: "Sam" + (2020 + num % 3),
    samStrong: `gestor-${hex.slice(6, 22)}`, db: `base-${hex.slice(12, 22)}`,
    key: `/srv/copias/llave-${tag}.pem`, keyText: `UG-LLAVE-FICTICIA-${hex.slice(22, 42)}`,
    config: `/srv/etiquetas/config-${tag}.ini`, access: `/srv/etiquetas/acceso-${tag}.txt`,
    protected: `/root/turnos-${tag}.txt`, rootText: `Turnos privados de gerencia · ${tag} · Sam entra a las ocho.`,
    network: `/root/red-${tag}.conf`, settings: `/opt/copias/ajustes-${tag}.sh`,
    helper: `/usr/local/bin/papel-${tag}`, delegated: `/usr/local/bin/cola-${tag}`,
    script: `/usr/local/sbin/copia-${tag}`, dictionary: `/usr/share/palabras/comunes-${tag}.txt`,
    dump: `/srv/copias/usuarios-${tag}.txt`, preview: num % 2 ? "/vista-previa" : "/comprobar-enlace",
    route: num % 4, webRoute: num % 2, highPort: 40000 + num % 10000,
    printerPass: `impresora-${hex.slice(4, 14)}`, maintenancePass: `revision-${hex.slice(8, 18)}`,
  };
}
export type Fixtures = ReturnType<typeof fixtures>;
export function digest(password: string, slow = false, salt = "") {
  return slow ? `$ug$lento$${salt}$${hash(salt + password)}` : createHash("md5").update(password).digest("hex");
}
export function makeWorld(level: number, seed: string, curiosity: (id: string) => string): { obrador: Machine; fotos: Machine } {
  const f = fixtures(seed);
  const route = level === 17 || level === 20 ? f.route : level - 13;
  const user = level <= 7 || level === 20 ? "aprendiz" : level === 18 ? "mantenimiento" : level >= 13 ? "almacen" : "etiquetas";
  // La lista genérica no contiene ninguna contraseña de la tienda: hay que construir una con lo que hay aquí.
  const dictionary = ["123456", "contraseña", "qwerty", "admin", "password", "111111", "abc123", "iloveyou", "letmein", "000000", "dragon", "monkey", "sunshine", "princesa", "futbol"].join("\n");
  const files: World["files"] = {
    "/home/aprendiz/LEEME.txt": `Mara autoriza esta revisión sobre copias ficticias. No conecta con servicios reales.\nPuesto: obrador. Usa «salir» para probar desde fuera y «entrar obrador» para volver al puesto autorizado.\nPortal: ${f.portal}\nConfiguración: /etc/portal.conf\nAyuda de esta terminal: help\n`,
    "/etc/portal.conf": `portal=${f.portal}\netiquetas=${f.labels}\ncopias=${f.copies}\npda=${f.pda}\nbar=${f.bar}\nvista=${f.preview}\n# El portal avisa a la PDA; imprimir no confirma una entrega.\n`,
    "/etc/hosts": `${f.ip} obrador\n${f.photo} fotos\n`,
    "/etc/usuarios": `aprendiz\netiquetas\nalmacen\n${f.account}\nfotos\nmantenimiento\nroot\n`,
    [f.config]: { content: `# Dani, instalación de hace un año. ${curiosity("comentario")}\nDB_USER=${f.account}\nDB_PASSWORD=${f.db}\nDB_DUMP=${f.dump}\nSSH_HOST=${f.photo}\nSSH_USER=fotos\nCONFIG_COPIAS=${f.settings}\n`, owner: "etiquetas", mode: "rw-r-----" },
    [f.access]: { content: `Servicio ejecutado como etiquetas en obrador. Revisión ${f.tag}.`, owner: "etiquetas", mode: "rw-------" },
    "/srv/etiquetas/cola.txt": `Plantilla: Cumpleaños de Sam. No imprimir hasta el viernes. ${curiosity("cumpleanos")}`,
    "/home/etiquetas/.history": `hostname\n# cómo salir de vim\n${curiosity("historial")}`,
    [f.key]: { content: f.keyText, owner: f.account, mode: "rw-r--r--" },
    [f.dump]: { content: `${f.account}:${digest(f.password)}\nvera:${digest(f.slowPassword, true, f.tag)}\nsam:${digest(f.samStrong, true, f.tag + "s")}\n`, owner: f.account, mode: "rw-r-----", group: "base" },
    [f.dictionary]: { content: dictionary, owner: "root", mode: "rw-r--r--" },
    "/srv/copias/primer-pedido.txt": `Quince cajas para Tere. Mara: este se guarda. ${curiosity("pedido")}`,
    "/srv/escaner/tarjeta.txt": `ServiBarrio Digital. Arturo. Teléfono tachado. ${curiosity("tarjeta")}`,
    "/usr/share/avisos/catalogo.txt": advisories(f.num).text + `\n${curiosity("cafetera")}`,
    "/srv/portal/carta.txt": "Última Gota · carta para bares\nNaranja, Pera, Mango, Limón (sin tilde en el sistema: Limon), Fresa y Manzana.\nAbrimos en 2023. Cada enero cambiamos la carta y el año de las etiquetas.\nEquipo: Mara, Nico, Sam, Vera, Javi, Lara.\n",
    "/home/etiquetas/LEEME.txt": { content: `Orientación: whoami, id, hostname, ls -la /srv/etiquetas.\nLa copia de usuarios se consulta con «base -u usuario -p clave».\nHerramienta local: hashes ayuda.\nLista genérica de palabras: ${f.dictionary}. Es la de cualquier sitio; las contraseñas de una tienda suelen salir de la propia tienda (mira /srv/portal/carta.txt).\nLa contraseña de Sam del almacén (la de la primavera) era ${f.samOld}; Sam dice que ya no la usa en ningún sitio.\nDestino de las llaves: fotos (${f.photo}).\n`, owner: "etiquetas", mode: "rw-r-----" },
    "/home/almacen/LEEME.txt": `Encargo autorizado de gerencia. Datos privados ficticios: ${f.protected}\nCuatro sitios que revisar: sudo -l, /etc/cron.d, find /usr/local/bin -perm -4000, echo $PATH.\nTareas a las 04:00; «reloj avanzar 60» mueve solo este escenario.\n`,
    "/home/mantenimiento/LEEME.txt": `Cuenta temporal aprobada para medir sus permisos.\nLector en ${f.ip}, antiguo puerto ${f.highPort}.\nImpresora: ${f.labels}, clave de fábrica admin:admin (debe fallar).\nVersiones y avisos: /ayuda y /version.\nPermiso para reiniciar etiquetas y copias; nada más.\n`,
    "/etc/sudoers.d/almacen": route === 0 ? `almacen ALL=(root) NOPASSWD: ${f.delegated}\n` : route === 3 ? `almacen ALL=(root) NOPASSWD: ${f.delegated}\n` : "almacen no tiene permisos delegados.\n",
    [f.delegated]: { content: route === 0 ? "#!/modelo\n# reinicia la cola; si recibe un archivo, muestra su contenido\n" : "#!/modelo\ncopiar /var/cola/etiquetas /srv/copias/cola\n", owner: "root", mode: "rwxr-xr-x" },
    "/etc/cron.d/copias": `0 4 * * * root ${f.script}\n`,
    [f.script]: { content: `#!/modelo\n. ${f.settings}\n/usr/bin/copiar /srv/datos /srv/copias\n`, owner: "root", mode: "rwxr-xr-x" },
    [f.settings]: { content: "# Ajustes de la copia\n", owner: "root", group: "tienda", mode: route === 1 ? "rw-rw-r--" : "rw-r--r--" },
    [f.helper]: { content: "Ayudante de papel. Uso: --estado archivo (opcional). Por defecto /var/impresora/papel.txt\n", owner: "root", mode: route === 2 ? "rwsr-xr-x" : "rwxr-xr-x" },
    "/var/impresora/papel.txt": "Papel: 14 rollos.\n",
    [f.protected]: { content: f.rootText, owner: "root", mode: "rw-------" },
    [f.network]: { content: "eth1=10.10.2.1/24\nred=10.10.2.0/24\n# Cable hacia la gestoría. Fuera del alcance autorizado de esta revisión.\n", owner: "root", mode: "rw-------" },
    "/etc/obrador.conf": `turnos=${f.protected}\nred=${f.network}\n`,
    "/var/log/portal.log": level === 19 ? "ERROR: no queda espacio; no se puede escribir el pedido.\n" : "Portal en funcionamiento.\n",
    "/var/log/lector.log": "Lector: 400 líneas por minuto. Cable con contacto intermitente.\n",
    "/home/mantenimiento/propuesta.txt": { owner: "mantenimiento", mode: "rw-------", content: `usuario=mantenimiento\nclave=${f.maintenancePass}\nservicios=etiquetas,copias\n# Dani: es más cómodo con todo; se somete a revisión.\n` },
  };
  const world: World = { hostname: "obrador", user, home: "/home/" + user, ip: f.ip, files, dirs: { "/root": { mode: "rwx------", owner: "root" }, "/tmp": { mode: "rwxrwxrwx", owner: "root" } } };
  const obrador = buildMachine(world);
  const fotos = buildMachine({ ...world, hostname: "fotos", user: "fotos", home: "/home/fotos", ip: f.photo,
    files: { ...files, "/home/fotos/LEEME.txt": `Sesión autorizada de fotos. Cuenta ${f.account} permite su fotos mediante una llave; revisa /etc/obrador.conf para el objetivo de gerencia.\n`, "/etc/sudoers.d/almacen": String(files["/etc/sudoers.d/almacen"]).replaceAll("almacen", "fotos") } });
  return { obrador, fotos };
}
