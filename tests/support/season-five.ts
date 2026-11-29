import assert from "node:assert/strict";
import type { Action, BoardAction } from "../../services/revision/lab.ts";

export interface FiveDriver { send:(a:Action)=>Promise<any>;fix:(choice:number)=>Promise<void> }
/** Resuelve leyendo direcciones, rutas, versiones y fuentes que ve el jugador. */
export async function exerciseFive(n:number,driver:FiveDriver) {
  let board:any;
  const ex=async(line:string)=>{const r=await driver.send({kind:"exec",line});board=r.board??r.level?.board;return r.output as string;};
  const submit=async(answers:BoardAction["answers"],order?:string[],measures?:BoardAction["measures"])=>driver.send({kind:"board",answers,order,measures});
  const hosts=await ex("cat /etc/hosts"), carmen=hosts.match(/PC: ([\d.]+)/)![1];
  const network=carmen.split(".").slice(0,3).join(".")+".0/24";
  const keys=(text:string)=>Object.fromEntries(text.split("\n").filter(l=>/^\w+=/.test(l)).map(l=>l.split("=")));
  const discover=async()=>{
    const scan=await ex("nmap -sn "+network), ips=[...scan.matchAll(/Host activo: ([\d.]+)/g)].map(m=>m[1]);
    const services:Record<string,string>={};
    for(const ip of ips){const text=await ex("nmap -sV -p- "+ip);services[ip]=text;}
    return services;
  };
  const roles=(services:Record<string,string>)=>({
    facturas:Object.keys(services).find(ip=>services[ip].includes("FacturaBarrio"))!,
    copias:Object.keys(services).find(ip=>services[ip].includes("disco de copias"))!,
    impresora:Object.keys(services).find(ip=>services[ip].includes("multifunción"))!,
  });
  const backup=async()=>{
    await ex("cat /etc/cron.d/facturas");return keys(await ex("cat /opt/copiar.sh"));
  };
  if(n===1){await ex("ssh aprendiz@obrador");await ex("ip a");await ex("ip route");}
  if(n===2){await ex("ip route");await ex("ping "+carmen);await ex("ssh aprendiz@obrador");await ex("ip route");await ex("ping "+carmen);}
  if(n===3){await ex("nmap -sn "+network);await ex("ssh aprendiz@obrador");assert.match(await ex("nmap -sn "+network),/Host activo/);}
  if(n>=4 && n<=9) {
    await ex("ssh aprendiz@obrador");const services=await discover(),r=roles(services);
    if(n===4){await ex("salir");await ex(`ssh -L 8080:${r.facturas}:80 aprendiz@obrador`);assert.match(await ex("curl http://127.0.0.1:8080/"),/FacturaBarrio/);await ex("tuneles cerrar 8080");assert.match(await ex("curl http://127.0.0.1:8080/"),/rechazada/);}
    if(n===5){const answers=Object.fromEntries(Object.entries(services).map(([ip,text])=>[ip,{value:text.includes("PC de Carmen")?"smb":text.includes("FacturaBarrio")?"web":text.includes("disco de copias")?"ftp":"impresora"}]));await submit(answers);}
    if(n===6){
      const help=await ex(`curl http://${r.facturas}/ayuda`), version=await ex(`curl http://${r.facturas}/version`),id=help.match(/tienda: (\d+)/)![1];
      const path=version.includes("2.1")?"factura":"exportar";
      const home=await ex(`curl http://${r.facturas}/`),auth=home.match(/-u (carmen:\S+)/)![1];
      const attack=`curl http://${r.facturas}/${path}?id=${id}`;
      assert.match(await ex(attack),/Factura de prueba/);
      await driver.fix(1);assert.match(await ex(attack),/401/);
      assert.match(await ex(`curl -u ${auth} http://${r.facturas}/factura?id=${id}`),/Factura de prueba/);
    }
    if(n===7){
      const prefix=`smbclient //${carmen}/intercambio -U tienda -c `,listing=await ex(prefix+"ls"),name=listing.match(/claves-\w+\.csv/)![0],attack=prefix+`'get ${name}'`;
      assert.match(await ex(attack),/Clave=/);await driver.fix(0);assert.match(await ex(attack),/denegado/);await ex(prefix+"'get ultima-gota/factura.txt'");
    }
    if(n===8){const cfg=await backup(),attack=`ssh ${cfg.usuario}@${cfg.disco} ${cfg.clave}`;assert.match(await ex(attack),/Sesión abierta/);await ex("ls /copias");await driver.fix(2);assert.match(await ex(attack),/denegado/);await ex("copia ejecutar");}
    if(n===9){
      const panel=await ex(`curl http://${r.impresora}/panel`),config=await ex("cat /etc/revision-hilos.conf"),password=config.match(/reutilización: (\S+)/)![1];
      const account=await ex(`ssh intercambio@${r.copias} ${password}`);
      const high=services[r.copias].match(/(\d+)\/tcp open http/)![1];
      const port=await ex(`curl http://${r.copias}:${high}/`);
      await submit(Object.fromEntries([["multifuncion",panel,"consulta-panel"],["cuenta",account,"prueba-cuenta"],["puerto",port,"consulta-puerto"]].map(([id,result,evidence])=>[id,{value:/habilitado|conseguido/.test(result)?"acceso":"descartado",evidence}])));
    }
  }
  if(n===10){
    const web=hosts.match(/([\d.]+) web/)![1];
    await ex(`curl http://${web}/`);const help=await ex(`curl http://${web}/ayuda`);
    const attack=help.includes("PLANTILLA")?`http://${web}/plantilla?texto=%7B%7Bexec%3Ahostname%7D%7D`:`http://${web}/diagnostico?cmd=hostname`;
    assert.match(await ex("curl "+attack),/Acceso de práctica/);
    await ex("cat /etc/servicio.conf");const sudo=await ex("sudo -l");
    const root=await ex(sudo.includes("NOPASSWD")?"sudo /usr/local/bin/revisar /root/red.conf":"/usr/local/bin/papel --estado /root/red.conf");
    const cfg=keys(root);await discover();assert.match(await ex(`ssh ${cfg.usuario}@${cfg.disco} ${cfg.clave}`),/Sesión abierta/);
    const listing=await ex("ls /copias"),control=listing.match(/Archivo autorizado: (\S+)/)![1];assert.match(await ex("cat "+control),/Control autorizado/);
  }
  if(n===11){const listing=await ex("ls /copias"),control=listing.match(/Archivo autorizado: (\S+)/)![1];await ex("cat "+control);await ex("parar");}
  if(n===12){
    await ex("entrar web");await ex("cat /archivo/web-dia0.log");await ex("entrar obrador");await ex("cat /archivo/soporte-dia0.log");
    const cfg=await backup();await ex(`ssh ${cfg.usuario}@${cfg.disco} ${cfg.clave}`);await ex("cat /archivo/integracion-dia0.log");await ex("pedir ruta javi");
    await submit({web:{value:"web:servidor"},soporte:{value:"obrador:soporte"},logistica:{value:"copias:integracion"},ruta:{value:"javi:firmada"}});
  }
  if(n===13){
    const normalize=(time:string)=>{const [h,m,seconds="00"]=time.replace(/Z| local/g,"").split(":");return `${String(Number(h)+(time.includes("Z")?1:0)).padStart(2,"0")}:${m}:${seconds}`;};
    const answers=Object.fromEntries(board.events.map((e:any)=>[e.id,{value:normalize(e.time)}]));
    const order=board.events.map((e:any)=>e.id).sort((a:string,b:string)=>answers[a].value.localeCompare(answers[b].value));await submit(answers,order);
  }
  if(n===14){
    const answers=Object.fromEntries(board.rows.map((row:any)=>{const t=row.title;return [row.id,{value:t.includes("h17")&&!t.includes("sin sesión")?"sesion":t.includes("a203")?"alba":t.includes("prep205")?"preparacion":t.includes("msg88")?"mensaje":t.includes("op-mercurio")?"mercurio":"ruta"}];}));
    // msg88 declara expresamente que NO comparte h17: ese texto no es una relación.
    answers.envio={value:"mensaje"};await submit(answers);
  }
  if(n===15){
    await ex("entrar web");await ex("cat /archivo/campana.txt");await ex("entrar obrador");await ex("cat /archivo/revision.txt");await ex("cat /archivo/agenda.txt");await ex("entrar fotos");
    for(const file of ["contrato","albaran","correo","comisiones"])await ex(`cat /buzon/${file}.txt`);
    await submit({ivo:{value:"desconocido",evidence:"campana"},nico:{value:"parcial",evidence:"revision"},acceso:{value:"cierto",evidence:"contrato"},lector:{value:"falso",evidence:"albaran"},aviso:{value:"falso",evidence:"correo"},pagos:{value:"coincidencia",evidence:"pagos"},pago018:{value:"plazo",evidence:"agenda"},pago031:{value:"impresora",evidence:"agenda"},pago048:{value:"cierre",evidence:"agenda"}});
  }
  if(n===16){
    await submit({cuenta:{value:"probado",evidence:"web"},pedido:{value:"probado",evidence:"soporte"},alba:{value:"probado",evidence:"web"},formato:{value:"probable",evidence:"logistica"},identidad:{value:"desconocido",evidence:"web"}},undefined,[{id:"segmentar",owner:"Mara"},{id:"cuentas",owner:"Nico"},{id:"sesiones",owner:"Nico"}]);
    await ex("revision abuso");await ex("revision facturas");
  }
}
