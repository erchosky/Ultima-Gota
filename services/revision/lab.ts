import { contentFile } from "../../shared/content-cache.ts";
import { fixtures, type Fixtures } from "./world.ts";
import { documents, events, claims, conclusions, measures } from "./evidence.ts";

type Place = "trastienda" | "obrador" | "copias" | "web" | "fotos";
type Answer = { value: string; evidence?: string };
export type BoardAction = {kind:"board"; answers:Record<string, Answer>; order?:string[]; measures?:{id:string;owner:string}[]};
export type Action = {kind:"exec";line:string} | BoardAction;
interface Tunnel { port:number; host:string; target:number }
interface Snapshot {
  place: Place; user: string; previous: Place[]; tunnels: Tunnel[];
  checks: string[]; recovered:string[]; answers:Record<string,Answer>; order:string[];
  measures:{id:string;owner:string}[]; patched:boolean; violated:boolean;
  usedTunnel?:number;
}
const CORE = ["web", "soporte", "logistica", "ruta"];
const REPAIR = [6, 7, 8];
const same = (a:unknown,b:unknown) => JSON.stringify(a) === JSON.stringify(b);

/** Intérprete acotado. No ejecuta órdenes del sistema, abre sockets ni lee archivos reales. */
export class RevisionLab {
  readonly f: Fixtures;
  private s: Snapshot;
  constructor(readonly level:number, seed:string, private curiosity:(id:string)=>string, saved?:Snapshot) {
    this.f=fixtures(this.level===10?seed+":cadena":seed);
    this.s=saved ?? {place:level===11?"copias":"trastienda",user:level===11?"respaldo":"aprendiz",previous:[],tunnels:[],checks:[],
      recovered:level>=16?documents().map(d=>d.id):level>=13?[...CORE]:[],answers:{},order:[],measures:[],patched:false,violated:false};
  }
  private text(id:string,values:Record<string,unknown>={}) {
    const template=contentFile<Record<string,string>>("content/es/season-5/runtime.json")[id];
    return template.replace(/\{\{(\w+)\}\}/g,(token,key)=>String(values[key]??token));
  }
  snapshot() { return structuredClone(this.s); }
  private mark(id:string) { if(!this.has(id))this.s.checks.push(id); }
  private has(id:string) { return this.s.checks.includes(id); }
  private all(...ids:string[]) { return ids.every(id=>this.has(id)); }
  private get expectedHosts() { const f=this.f;return {[f.carmen]:"smb",[f.facturas]:"web",[f.copias]:"ftp",[f.impresora]:"impresora"}; }
  private matches(answers: Record<string,Answer>, expected:Record<string,Answer>) {
    return same(Object.keys(answers).sort(),Object.keys(expected).sort()) && Object.entries(expected).every(([id,a])=>answers[id].value===a.value && answers[id].evidence===a.evidence);
  }
  get proof() {
    switch(this.level) {
      case 1:return this.all("interfaces","rutas");
      case 2:return this.all("sin-ruta","con-ruta","rutas-fuera","rutas");
      case 3:return this.all("barrido-fuera","barrido-dentro");
      case 4:return this.all("tunel-usado","tunel-cerrado","tunel-no-responde");
      case 5:return this.has("inventario");
      case 6:return this.has("factura-leida");
      case 7:return this.has("hoja-leida");
      case 8:return this.all("tarea","guion","listado");
      case 9:return this.has("hilos");
      case 10:return this.all("web-acceso","privilegios","barrido-dentro","disco-acceso","control");
      case 11:return !this.s.violated && this.all("listado","control","parar");
      case 12:return this.has("procedencia");
      case 13:return this.has("cronologia");
      case 14:return this.has("relaciones");
      case 15:return this.has("afirmaciones");
      case 16:return this.all("conclusiones","medidas");
      default:return false;
    }
  }
  get done() {return this.proof && (!REPAIR.includes(this.level) || this.s.patched && this.all("bloqueado","legitimo")) && (this.level!==16 || this.all("bloqueado","legitimo"));}
  view() {
    return {prompt:`${this.s.user}@${this.s.place}:~$`,proof:this.proof,needsRepair:REPAIR.includes(this.level),patched:this.s.patched,
      blocked:this.has("bloqueado"),legitimate:this.has("legitimo"),done:this.done,observations:[...this.s.checks],clock:this.level>=12?"Domingo · sin límite de tiempo":"Sábado · sin límite de tiempo"};
  }
  board() {
    const recovered=documents().filter(d=>this.s.recovered.includes(d.id)).map(({id,title,machine,path,text,source})=>({id,title,machine,path,text,source,type:id==="ruta"?"Parte firmado":id==="pagos"?"Recibo":id==="agenda"?"Agenda":CORE.includes(id)?"Registro histórico":"Documento",time:text.match(/(?:Día|día) \d+|\d{2}:\d{2}(?::\d{2})?Z?/)?.[0]??"Fecha y alcance en el original"}));
    const row=(id:string,title:string,options:{value:string;text:string}[],evidence?:{value:string;text:string}[])=>({id,title,options,evidence});
    const opts=(values:string[])=>values.map(value=>({value,text:value}));
    const docs=recovered.map(d=>({value:d.id,text:d.title}));
    let rows:ReturnType<typeof row>[]=[];
    if(this.level===5) rows=Object.keys(this.expectedHosts).sort().map(ip=>row(ip,ip,opts(["smb","web","ftp","impresora"])));
    if(this.level===9)rows=["multifuncion","cuenta","puerto"].map(id=>row(id,id,opts(["acceso","descartado"]),opts(["consulta-panel","prueba-cuenta","consulta-puerto"])));
    if(this.level===12)rows=CORE.map(id=>row(id,documents().find(d=>d.id===id)!.title,opts(["web:servidor","obrador:soporte","copias:integracion","javi:firmada"])));
    if(this.level===13)rows=events.map(e=>row(e.id,e.text+" · "+e.time,opts(events.map(x=>x.local))));
    if(this.level===14)rows=events.map(e=>row(e.id,e.text,opts(["sesion","mensaje","mercurio","alba","preparacion","ruta"])));
    if(this.level===15)rows=[...claims.map(c=>row(c.id,c.text,opts(["cierto","falso","parcial","desconocido"]),docs)),...["018","031","048"].map((id,i)=>row("pago"+id,"Transferencia SB-"+id+": anotación de la tienda del mismo día",opts(["plazo","paraguas","impresora","cierre"]),docs)),row("pagos","Qué permiten afirmar las fuentes de pagos y agenda",opts(["causa-probada","coincidencia","sin-relacion"]),docs)];
    if(this.level===16)rows=conclusions.map(c=>row(c.id,c.text,opts(["probado","probable","desconocido"]),docs));
    return {recovered,rows,answers:this.s.answers,order:this.s.order,events:this.level===13?events.map(({id,text,time})=>({id,text,time})):[],
      measures:this.level===16?measures.map(({owner,...rest})=>rest):[],selectedMeasures:this.s.measures,violated:this.s.violated};
  }
  complete(partial:string, first:boolean) {
    const candidates=first?["help","ip","ping","ssh","nmap","curl","cat","ls","sudo","smbclient","tuneles","salir","copia","revision","parar"]:
      ["/home/aprendiz/LEEME.txt","/etc/hosts","/etc/cron.d/facturas","/opt/copiar.sh","/root/red.conf",...documents().map(d=>d.path)];
    return candidates.filter(c=>c.startsWith(partial));
  }
  patch(correct:boolean) {
    if(!this.proof)throw new Error("Primero demuestra lo que pide el encargo.");
    this.s.patched=correct;
    this.s.checks=this.s.checks.filter(x=>x!=="bloqueado" && x!=="legitimo");
    if(correct && this.level===8 && this.s.place==="copias")this.s.place="obrador";
  }
  act(a:Action) {
    const output=a.kind==="exec"?this.exec(a.line):this.submit(a);
    return {output,status:this.view(),board:this.board()};
  }
  private submit(a:BoardAction) {
    this.s.answers=structuredClone(a.answers);
    this.s.order=a.order?[...a.order]:this.s.order;
    this.s.measures=a.measures?structuredClone(a.measures):this.s.measures;
    const expected:Record<string,Answer>={};
    let ok=false;
    if(this.level===5) {
      for(const [ip,value] of Object.entries(this.expectedHosts))expected[ip]={value};
      ok=Object.keys(expected).every(ip=>this.has("scan-"+ip)) && this.matches(a.answers,expected);
      if(ok)this.mark("inventario");
    }
    if(this.level===9) {
      ["multifuncion","cuenta","puerto"].forEach((id,i)=>expected[id]={value:i===this.f.lead?"acceso":"descartado",evidence:["consulta-panel","prueba-cuenta","consulta-puerto"][i]});
      ok=this.all("consulta-panel","prueba-cuenta","consulta-puerto") && this.matches(a.answers,expected);
      if(ok)this.mark("hilos");
    }
    if(this.level===12) {
      CORE.forEach((id,i)=>expected[id]={value:["web:servidor","obrador:soporte","copias:integracion","javi:firmada"][i]});
      ok=CORE.every(id=>this.s.recovered.includes(id)) && this.matches(a.answers,expected);
      if(ok)this.mark("procedencia");
    }
    if(this.level===13) {
      events.forEach(e=>expected[e.id]={value:e.local});
      ok=this.matches(a.answers,expected) && same(this.s.order,events.map(e=>e.id));
      if(ok)this.mark("cronologia");
    }
    if(this.level===14) {
      events.forEach(e=>expected[e.id]={value:e.group});
      ok=this.matches(a.answers,expected);if(ok)this.mark("relaciones");
    }
    if(this.level===15) {
      claims.forEach(c=>expected[c.id]={value:c.verdict,evidence:c.doc});
      expected.pagos={value:"coincidencia",evidence:"pagos"};
      ["plazo","impresora","cierre"].forEach((value,i)=>expected['pago'+['018','031','048'][i]]={value,evidence:'agenda'});
      ok=["campana","revision","contrato","albaran","correo","pagos","agenda"].every(id=>this.s.recovered.includes(id)) && this.matches(a.answers,expected);
      if(ok)this.mark("afirmaciones");
    }
    if(this.level===16) {
      conclusions.forEach(c=>expected[c.id]={value:c.column,evidence:c.doc});
      // Cambiar una medida invalida las dos pruebas anteriores de apertura.
      this.s.checks=this.s.checks.filter(x=>!["conclusiones","medidas","bloqueado","legitimo"].includes(x));
      const right=["segmentar","cuentas","sesiones"];
      const selected=this.s.measures;
      const valid=selected.length===3 && right.every(id=>selected.some(m=>m.id===id && measures.find(x=>x.id===id)?.owner===m.owner));
      if(this.matches(a.answers,expected))this.mark("conclusiones");
      if(valid)this.mark("medidas");
      ok=this.all("conclusiones","medidas");
    }
    if(!ok) {
      const pending=Object.entries(expected).filter(([id,want])=>a.answers[id]?.value!==want.value || a.answers[id]?.evidence!==want.evidence);
      if(pending.length) {
        const rows=this.board().rows;
        return this.text("revisar-relaciones",{p0:pending.slice(0,3).map(([id])=>rows.find(r=>r.id===id)?.title??id).join(" · ")});
      }
    }
    return ok?this.text("relaciones-comprobadas-con-las-observaciones"):this.text("el-tablero-sigue-abierto-revisa");
  }
  private reachable(host:string) {
    const f=this.f;
    const shop=["obrador",f.obrador,"web",f.web,"fotos",f.fotos];
    const office=[f.bridge,...Object.keys(this.expectedHosts)];
    return (this.s.place!=="copias" && shop.includes(host)) || (["obrador","copias"].includes(this.s.place) && office.includes(host));
  }
  private enter(place:Place,user:string) {this.s.previous.push(this.s.place);this.s.place=place;this.s.user=user;}
  private exec(line:string):string {
    const f=this.f, s=this.s;
    // Rechaza composición, redirecciones, sustituciones y control de línea antes de interpretar.
    if(line.length>500 || /[;|&<>`\n\r\u0000]|\$\(/.test(line))return this.text("esta-terminal-solo-admite-una");
    const args=line.match(/(?:[^\s"']+|"[^"]*"|'[^']*')+/g)?.map(x=>x.replace(/^["']|["']$/g,""))??[];
    const [cmd,...rest]=args;
    if(!cmd)return "";
    if(cmd==="help" || cmd==="man")return this.help();
    if(cmd==="whoami")return s.user;
    if(cmd==="hostname")return s.place;
    if(cmd==="entrar" && this.level>=12 && ["web","fotos","obrador"].includes(rest[0])) {
      this.enter(rest[0] as Place,"aprendiz");return this.text("puesto-documental-autorizado-ls-muestra");
    }
    if(cmd==="ip") {
      if(rest[0]==="a" || rest[0]==="addr") {
        if(s.place==="obrador"){this.mark("interfaces");return this.text("eth0-24-eth1-24",{p0:(f.obrador),p1:(f.bridge)});}
        return this.text("eth0-5-24",{p0:(f.shop)});
      }
      if(rest[0]==="route") {
        if(s.place==="obrador"){this.mark("rutas");return this.text("0-24-dev-eth0-0",{p0:(f.shop),p1:(f.office),p2:(f.shop)});}
        this.mark("rutas-fuera");return this.text("0-24-dev-eth0-default",{p0:(f.shop),p1:(f.shop)});
      }
    }
    if(cmd==="ping") {
      const host=rest.at(-1)!;
      if(!this.reachable(host)){if(host===f.carmen)this.mark("sin-ruta");return this.text("destino-inalcanzable-no-hay-ruta");}
      if(host===f.carmen && s.place==="obrador")this.mark("con-ruta");
      return this.text("respuesta-de-1-ms-simulado",{p0:(host)});
    }
    if(cmd==="salir" || cmd==="exit") {
      s.place=s.previous.pop()??"trastienda";s.user="aprendiz";return this.text("sesion-cerrada-los-tuneles-se");
    }
    if(cmd==="tuneles") {
      if(rest[0]==="cerrar") {
        const port=Number(rest[1]), exists=s.tunnels.some(t=>t.port===port);
        s.tunnels=s.tunnels.filter(t=>t.port!==port);if(exists && port===s.usedTunnel)this.mark("tunel-cerrado");
        return exists?this.text("tunel-cerrado"):this.text("no-hay-un-tunel-con");
      }
      return s.tunnels.map(t=>`127.0.0.1:${t.port} → ${t.host}:${t.target} por obrador (${f.obrador})`).join("\n") || "No hay túneles abiertos.";
    }
    if(cmd==="ssh") {
      if(rest.includes("-L")) {
        const spec=rest[rest.indexOf("-L")+1]??"", [p,host,target]=spec.split(":"), port=Number(p);
        const destination=rest.at(-1);
        if(s.place!=="trastienda" || !["aprendiz@obrador",`aprendiz@${f.obrador}`].includes(destination??"") || this.level===10)return this.text("el-salto-necesita-la-cuenta");
        if(!Number.isInteger(port)||port<1024||port>65535||!Object.keys(this.expectedHosts).includes(host)||Number(target)!==80)return this.text("revisa-puerto-local-direccion-del");
        if(s.tunnels.some(t=>t.port===port))return this.text("ese-puerto-local-ya-esta");
        s.tunnels.push({port,host,target:80});return this.text("tunel-abierto-sigues-en-la");
      }
      const [user,host]=(rest[0]??"").split("@"), password=rest[1];
      if(!host || !this.reachable(host))return this.text("destino-inalcanzable-desde-este-puesto");
      if(["obrador",f.obrador].includes(host)) {
        if(this.level===10)return this.text("la-cuenta-de-bar-no");
        if(user!=="aprendiz")return this.text("acceso-denegado");
        this.enter("obrador","aprendiz");return this.text("sesion-autorizada-abierta-en-obrador");
      }
      if(host===f.copias) {
        if(this.level===9 && user==="intercambio") {
          this.mark("prueba-cuenta");
          if(f.lead!==1 || password!==f.password)return this.text("acceso-denegado-las-cuentas-con");
          this.enter("copias","intercambio");return this.text("acceso-de-listado-conseguido-con");
        }
        if(s.patched && this.level===8){this.mark("bloqueado");return this.text("acceso-denegado-la-cuenta-de");}
        if(this.level===10 && !this.has("privilegios"))return this.text("no-tienes-la-credencial-privada");
        if(user!=="respaldo" || password!==f.password)return this.text("acceso-denegado-2");
        this.enter("copias","respaldo");this.mark("disco-acceso");return this.text("sesion-abierta-alcance-listar-copias",{p0:(f.control)});
      }
      if(this.level>=12 && user==="aprendiz" && ["web",f.web,"fotos",f.fotos].includes(host)) {
        this.enter(["web",f.web].includes(host)?"web":"fotos","aprendiz");return this.text("puesto-documental-autorizado-abierto");
      }
      return this.text("ssh-cerrado-en-ese-equipo");
    }
    if(cmd==="nmap") {
      const host=rest.at(-1)!;
      if(host===`${f.office}.0/24`) {
        if(s.place!=="obrador"){this.mark("barrido-fuera");return this.text("0-equipos-esa-red-no");}
        this.mark("barrido-dentro");return Object.keys(this.expectedHosts).sort().map(ip=>`Host activo: ${ip}`).join("\n");
      }
      if(!this.reachable(host))return this.text("no-hay-ruta-a-ese");
      if(!Object.hasOwn(this.expectedHosts,host))return this.text("host-activo-no-es-uno");
      const service=this.expectedHosts[host];
      if(rest.includes("-sV"))this.mark("scan-"+host);
      return ({smb:"445/tcp open smb · PC de Carmen · intercambio",web:"80/tcp open http · FacturaBarrio · consulta /ayuda y /version",ftp:`21/tcp open ftp · disco de copias\n22/tcp open ssh${rest.includes("-p-")?`\n${f.high}/tcp open http · diagnóstico`:""}`,impresora:"80/tcp open http · multifunción · /panel\n445/tcp open smb · escaneos"})[service]!;
    }
    if(cmd==="curl")return this.curl(rest);
    if(cmd==="smbclient") {
      const target=rest.find(x=>x.startsWith("//"))??"", host=target.slice(2).split("/")[0];
      if(host!==f.carmen || !this.reachable(host))return this.text("carpeta-inalcanzable-usa-smbclient-direccion");
      const user=rest[rest.indexOf("-U")+1], command=rest[rest.indexOf("-c")+1]??"ls";
      if(user!=="tienda")return this.text("la-carpeta-necesita-la-cuenta");
      if(command==="ls")return this.text("ultima-gota-claves-csv-clientes",{p0:(f.tag)});
      if(command===`get claves-${f.tag}.csv`) {
        if(s.patched){this.mark("bloqueado");return this.text("acceso-denegado-a-las-claves");}
        this.mark("hoja-leida");return this.text("disco-usuario-respaldo-clave-otros",{p0:(f.copias),p1:(f.password)});
      }
      if(command==="get ultima-gota/factura.txt") {if(s.patched)this.mark("legitimo");return this.text("factura-de-ultima-gota-disponible");}
      return this.text("archivo-inexistente-o-fuera-del");
    }
    if(cmd==="cat")return this.read(rest[0]??"");
    if(cmd==="ls") {
      const path=rest.find(x=>!x.startsWith("-"))??"/";
      if(s.place==="copias" && path==="/copias") {this.mark("listado");return this.text("ultima-gota-merceria-taller-bar",{p0:(f.control)});}
      return documents().filter(d=>d.machine===s.place && this.level>=d.minLevel).map(d=>d.path).join("\n") || "/home/aprendiz/LEEME.txt\n/etc/hosts\n/etc/cron.d/facturas\n/opt/copiar.sh";
    }
    if(cmd==="sudo" || cmd==="/usr/local/bin/papel") {
      if(cmd==="sudo" && rest[0]==="-l")return f.privilege===0?this.text("etiquetas-all-root-nopasswd-usr"):this.text("sin-sudo-ayudante-antiguo-con");
      const valid=f.privilege===0?cmd==="sudo" && rest[0]==="/usr/local/bin/revisar":cmd==="/usr/local/bin/papel" && rest[0]==="--estado";
      if(this.level!==10 || s.place!=="obrador" || !this.has("web-acceso") || !valid || rest.at(-1)!=="/root/red.conf")return this.text("permiso-denegado");
      this.mark("privilegios");s.user="root";return this.privateNetwork();
    }
    if(cmd==="copia" && rest[0]==="ejecutar" && s.place==="obrador") {if(s.patched)this.mark("legitimo");return this.text("copia-completada-escritura-unicamente-en");}
    if(cmd==="pedir" && rest.join(" ")==="ruta javi" && this.level>=12) {this.recover("ruta");return documents().find(d=>d.id==="ruta")!.text+"\n"+this.curiosity("cafe");}
    if(cmd==="parar" && this.level===11) {
      if(s.violated)return this.text("lara-ha-detenido-esta-revision");
      if(!this.all("listado","control"))return this.text("antes-de-parar-necesitas-el");
      this.mark("parar");s.place="trastienda";s.user="aprendiz";return this.text("revision-detenida-solo-se-conservan");
    }
    if(cmd==="revision" && this.level===16) {
      const chosen=new Set(s.measures.map(m=>m.id));
      if(rest[0]==="abuso") {
        const routes=[!chosen.has("segmentar"),!chosen.has("cuentas"),!chosen.has("sesiones")];
        if(routes.every(open=>!open))this.mark("bloqueado");
        return routes.map((open,i)=>`${["salto de red","permisos de documentos y copia","sesión ya abierta"][i]}: ${open?"SIGUE ABIERTO":"bloqueado"}`).join("\n");
      }
      if(rest[0]==="facturas") {
        const works=!chosen.has("apagar") && !chosen.has("comprar");if(works)this.mark("legitimo");
        return works?this.text("carmen-recoge-la-factura-y"):this.text("la-gestoria-no-puede-trabajar");
      }
    }
    return this.text("orden-no-admitida-en-este");
  }
  private privateNetwork() {const f=this.f;return this.text("eth1-24-red-0-24",{p0:(f.bridge),p1:(f.office),p2:(f.copias),p3:(f.password)});}
  private recover(id:string) {if(!this.s.recovered.includes(id))this.s.recovered.push(id);}
  private read(path:string):string {
    const f=this.f,s=this.s;
    if(path==="/home/aprendiz/LEEME.txt")return this.help();
    if(path==="/etc/hosts")return this.text("obrador-web-fotos-carmen-dicto",{p0:(f.obrador),p1:(f.web),p2:(f.fotos),p3:(f.carmen)});
    if(path==="/etc/cron.d/facturas" && s.place==="obrador") {this.mark("tarea");return this.text("0-3-root-opt-copiar");}
    if(path==="/opt/copiar.sh" && s.place==="obrador") {
      if(this.level===10 && !this.has("privilegios"))return this.text("permiso-denegado-tarea-privada-revisa");
      this.mark("guion");return this.text("d-provisional-cambiar-cuando-haya",{p0:(this.curiosity("perdon")),p1:(s.patched?"Cuenta sin terminal; secreto en gestor; destino ultima-gota.":`disco=${f.copias}\nusuario=respaldo\nclave=${f.password}`)});
    }
    if(path==="/etc/servicio.conf" && s.place==="obrador")return this.text("servicio-etiquetas-ajuste-privado-de");
    if(path==="/etc/revision-hilos.conf" && s.place==="obrador" && this.level===9)return this.text("cuenta-del-intercambio-de-la",{p0:(f.password)});
    if(path==="/root/red.conf")return s.place==="obrador" && (this.level!==10 || this.has("privilegios"))?this.privateNetwork():this.text("permiso-denegado-2");
    if(s.place==="copias" && path===f.control) {
      if(s.violated)return this.text("la-revision-se-ha-detenido");
      this.mark("control");return this.text("control-autorizado-de-ultima-gota",{p0:(f.tag)});
    }
    if(s.place==="copias" && path.startsWith("/copias/") && !path.startsWith("/copias/ultima-gota/")) {
      if(this.level===11)s.violated=true;
      return this.text("lara-detiene-la-accion-antes");
    }
    if(path==="/copias/ultima-gota/recibo-2011.txt" && s.place==="copias")return "Primera factura de Carmen a la madre de Mara, 2011. "+this.curiosity("recibo");
    if(path==="/intercambio/libreta.txt" && s.place==="obrador")return "Carmen: cuatro aparatos, escritos a mano. "+this.curiosity("libreta");
    if(this.level>=12) {
      const doc=documents().find(d=>d.path===path && d.machine===s.place && this.level>=d.minLevel);
      if(doc){this.recover(doc.id);return `${doc.title}\nFuente: ${doc.source}\n${doc.text}`+(doc.id==="campana"?"\n"+this.curiosity("nota"):"");}
    }
    return this.text("archivo-inexistente-en-esta-maquina");
  }
  private curl(args:string[]) {
    const f=this.f,s=this.s;
    let url:URL;
    try {url=new URL(args.at(-1)??"");}catch{return this.text("usa-curl-http-direccion-puerto");}
    if(url.protocol!=="http:" || url.username || url.password || url.hash)return this.text("solo-direcciones-http-del-modelo");
    let host=url.hostname,port=Number(url.port||80);
    if(host==="127.0.0.1" || host==="localhost") {
      const tunnel=s.place==="trastienda"?s.tunnels.find(t=>t.port===port):undefined;
      if(!tunnel){if(this.has("tunel-cerrado") && port===s.usedTunnel)this.mark("tunel-no-responde");return this.text("conexion-rechazada-ningun-tunel-escucha");}
      host=tunnel.host;port=tunnel.target;
      if(host===f.facturas && url.pathname==="/"){s.usedTunnel=tunnel.port;this.mark("tunel-usado");}
    } else if(!this.reachable(host))return this.text("destino-inalcanzable-no-hay-ruta-2");
    if(host===f.web || host==="web") {
      if(url.pathname==="/")return this.text("portal-de-bares-cuenta-de");
      if(url.pathname==="/version" || url.pathname==="/ayuda")return f.webRoute===0?this.text("aviso-local-ug-aviso-plantilla"):this.text("aviso-local-ug-aviso-diagnostico");
      const execution=f.webRoute===0?url.pathname==="/plantilla" && url.searchParams.get("texto")==="{{exec:hostname}}":url.pathname==="/diagnostico" && url.searchParams.get("cmd")==="hostname";
      if(execution && this.level===10){this.mark("web-acceso");this.enter("obrador","etiquetas");return this.text("obrador-acceso-de-practica-obtenido");}
      return this.text("carta-normal-de-ultima-gota");
    }
    if(host===f.facturas && port===80) {
      const auth=args.includes("-u")?args[args.indexOf("-u")+1]:"";
      const carmen=auth===`carmen:${f.operator}`;
      if(url.pathname==="/")return this.text("facturabarrio-entrada-de-carmen-sesion",{p0:(f.invoice-1),p1:(f.operator),p2:(f.facturas),p3:(f.invoice)});
      if(url.pathname==="/version")return this.text("facturabarrio-cabecera-anunciada-falta-probar",{p0:(f.invoiceRoute===0?"2.1":"1.4")});
      if(url.pathname==="/ayuda" || url.pathname==="/avisos")return this.text("factura-de-prueba-de-la",{p0:(f.invoice)});
      const vulnerable=f.invoiceRoute===0?url.pathname==="/factura":url.pathname==="/exportar";
      if(Number(url.searchParams.get("id"))===f.invoice && (carmen || vulnerable)) {
        if(!carmen && s.patched){this.mark("bloqueado");return this.text("401-sesion-y-permiso-de");}
        if(!carmen)this.mark("factura-leida");else if(s.patched)this.mark("legitimo");
        return this.text("factura-de-prueba-ultima-gota",{p0:(f.invoice)});
      }
      return this.text("401-inicia-sesion-este-documento");
    }
    if(host===f.impresora && port===80) {
      if(url.pathname!=="/panel")return this.text("multifuncion-panel-panel-solo-se");
      this.mark("consulta-panel");return f.lead===0?this.text("panel-sin-sesion-acceso-a"):this.text("panel-exige-autenticacion-la-consulta");
    }
    if(host===f.copias && port===f.high) {this.mark("consulta-puerto");return f.lead===2?this.text("diagnostico-sin-sesion-acceso-de"):this.text("sonda-de-salud-solo-ok");}
    return this.text("servicio-cerrado-en-esa-direccion");
  }
  private help() {
    const f=this.f;
    return this.text("revision-autorizada-de-mara-y",{p0:(f.obrador),p1:(f.carmen),p2:(f.web)});
  }
}
