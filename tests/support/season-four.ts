import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import type { Action, LabResponse } from "../../services/obrador/catalogue.ts";

/** Índices de la opción correcta y de una incorrecta. Las leería un jugador al razonar; aquí salen del contenido. */
export function fixChoices(n: number) {
  const act = [4, 8, 12, 17, 20].findIndex((last) => n <= last) + 1;
  const level = JSON.parse(readFileSync(`content/es/season-4/act-${act}.json`, "utf8")).levels.find((l: any) => l.id === n);
  const options: { ok: boolean }[] = level.fix?.options ?? [];
  return { right: options.findIndex((o) => o.ok), wrong: options.findIndex((o) => !o.ok), ok: (i: number) => !!options[i]?.ok };
}

export interface FourDriver {
  send(action: Exclude<Action, {kind:"fix"}>): Promise<{output?: string; response?: LabResponse}>;
  fix(choice: number): Promise<void>;
}
/** Resuelve usando solo salidas que ve el jugador. No consulta fixtures, snapshots ni secretos. */
export async function exerciseFour(n: number, driver: FourDriver, repair = true) {
  const ex = async (line: string) => (await driver.send({kind:"exec",line})).output ?? "";
  const req = async (method: "GET"|"POST", url: string, fields: Record<string,string> = {}, external = false) => {
    const r=await driver.send({kind:"request",method,url,body:new URLSearchParams(fields).toString(),origin:external ? "https://plaza.barrio.test" : "https://portal.ultimagota.test",credentials:true});
    assert.ok(r.response); return r.response!;
  };
  const config=Object.fromEntries((await ex("cat /etc/portal.conf")).split("\n").filter((l)=>l.includes("=")).map((l)=>l.split("=")));
  const ip=new URL(config.etiquetas).hostname;
  let cfg:Record<string,string>={}, dump="/tmp/copia.txt", recovered="", oldSam="", privatePath="", vector="", delegated="", settings="", helper="";
  const serviceConfig = async () => {
    const file=(await ex("ls /srv/etiquetas")).split(/\s+/).find((p)=>p.startsWith("config-")); assert.ok(file);
    cfg=Object.fromEntries((await ex("cat /srv/etiquetas/"+file)).split("\n").filter((l)=>l.includes("=")).map((l)=>l.split("=")));
  };
  const exportUsers = async () => { await serviceConfig(); assert.match(await ex(`base -u ${cfg.DB_USER} -p ${cfg.DB_PASSWORD} > ${dump}`),/guardada/); };
  const recover = async () => {
    await exportUsers();
    const info=await ex("cat /home/etiquetas/LEEME.txt");
    const dictionary=info.match(/Lista genérica de palabras: (\S+)\./)![1];
    oldSam=info.match(/era (\w+);/)![1];
    const generic=await ex(`hashes romper ${dump} ${dictionary}`);
    assert.doesNotMatch(generic,/: (?!no recuperada)\w+ ·/,"la lista genérica no recupera nada");
    // Como haría un jugador: palabras de la carta y del equipo, más los años de la tienda.
    assert.match(await ex("cat /srv/portal/carta.txt"),/Abrimos en 2023/);
    await ex("printf 'Naranja\\nPera\\nMango\\nLimon\\nFresa\\nManzana\\nMara\\nNico\\nSam\\nVera\\nJavi\\nLara\\n' > /tmp/palabras.txt");
    await ex("printf '2023\\n2024\\n2025\\n2026\\n' > /tmp/anos.txt");
    assert.match(await ex("hashes combinar /tmp/palabras.txt /tmp/anos.txt > /tmp/lista.txt"),/candidatas/);
    const result=await ex(`hashes romper ${dump} /tmp/lista.txt`);
    recovered=result.match(new RegExp(cfg.DB_USER+": (\\w+)"))![1];
    return {dictionary,result};
  };
  const elevate = async (final=false) => {
    const rootCfg=await ex("cat /etc/obrador.conf");
    privatePath=rootCfg.match(/turnos=(\S+)/)![1];
    const network=rootCfg.match(/red=(\S+)/)![1];
    assert.match(await ex("cat "+privatePath),/denegado/);
    const sudo=await ex("sudo -l");
    if (sudo.includes("NOPASSWD")) {
      delegated=sudo.match(/NOPASSWD: (\S+)/)![1];
      const script=await ex("cat "+delegated);
      if (script.includes("si recibe")) {
        vector="sudo"; assert.match(await ex(`sudo ${delegated} ${privatePath}`),/Turnos privados/);
        if(final) assert.match(await ex(`sudo ${delegated} ${network}`),/10\.10\.2\.0\/24/);
      } else {
        vector="path";
        await ex(`printf 'cat ${privatePath}\\n${final ? "cat "+network+"\\n" : ""}' > /tmp/copiar`);
        await ex("chmod +x /tmp/copiar"); await ex("export PATH=/tmp:$PATH");
        const result=await ex("sudo "+delegated); assert.match(result,/Turnos privados/);
        if(final) assert.match(result,/10\.10\.2\.0\/24/);
      }
    } else {
      helper=(await ex("find /usr/local/bin -perm -4000")).trim();
      if (helper) {
        vector="suid"; assert.match(await ex(`${helper} --estado ${privatePath}`),/Turnos privados/);
        if(final) assert.match(await ex(`${helper} --estado ${network}`),/10\.10\.2\.0\/24/);
      } else {
        vector="cron";
        const cron=await ex("cat /etc/cron.d/copias"), script=cron.match(/root (\S+)/)![1];
        settings=(await ex("cat "+script)).match(/\. (\S+)/)![1];
        assert.match(await ex("ls -l "+settings),/rw-rw-r--/);
        await ex(`printf 'cat ${privatePath}\\n${final ? "cat "+network+"\\n" : ""}' >> ${settings}`);
        const result=await ex("reloj avanzar 60"); assert.match(result,/Turnos privados/);
        if(final) assert.match(result,/10\.10\.2\.0\/24/);
      }
    }
  };
  const retestPrivilege = async () => {
    if (vector === "sudo") {
      assert.match(await ex(`sudo ${delegated} ${privatePath}`),/solo se permite/);
      assert.match(await ex(`sudo ${delegated}`),/reiniciada/);
    } else if (vector === "path") {
      await ex(`printf 'cat ${privatePath}\\n' > /tmp/copiar`); await ex("chmod +x /tmp/copiar");
      const result=await ex("sudo "+delegated);
      assert.match(result,/ruta completa/); assert.doesNotMatch(result,/Turnos privados/);
    } else if(vector==="suid") {
      assert.match(await ex(`${helper} --estado ${privatePath}`),/solo permite/);
      assert.match(await ex(helper),/Papel/);
    } else {
      assert.match(await ex(`echo prueba >> ${settings}`),/denegada/);
      assert.match(await ex("reloj avanzar 1440"),/Copia nocturna guardada/);
    }
  };
  const attackPreview=()=>req("POST",config.vista,{url:config.etiquetas});
  const normalPreview=()=>req("POST",config.vista,{url:config.bar});
  const render=async(text:string)=>req("POST","/plantilla",{texto:text});
  switch(n){
    case 1:
      await req("POST","/pedido");
      for(const service of [config.etiquetas,config.copias,config.pda]) await ex("curl "+service);
      await ex("salir"); assert.match(await ex("curl "+config.etiquetas),/inaccesible/); break;
    case 2:
      assert.match((await req("GET","/pedidos",{},true)).body,/Tere/); break;
    case 3:
      await req("GET","/direccion"); await req("POST","/direccion",{direccion:"Calle inventada 17"},true); break;
    case 4: assert.equal((await attackPreview()).status,200);break;
    case 5:
      await ex(`nmap -sV ${ip}`); await ex(`curl -I ${config.etiquetas}`);
      await ex(`curl ${config.etiquetas}/ayuda`); await ex(`curl ${config.etiquetas}/version`); break;
    case 6: {
      const rows=await ex("grep EtiquetaBarrio /usr/share/avisos/catalogo.txt");
      const id=rows.split("\n").find((l)=>l.includes("1.0–1.2"))!.split(" | ")[0];
      assert.match(await ex("aviso "+id),/Aplicable/); break;
    }
    case 7: {
      await render("{{fecha}}"); await render("{{exec:hostname}}");
      const access=(await ex("ls /srv/etiquetas")).split(/\s+/).find((f)=>f.startsWith("acceso-"))!;
      assert.match((await render(`{{exec:cat /srv/etiquetas/${access}}}`)).body,/Servicio ejecutado/); break;
    }
    case 8:
      await ex("whoami");await ex("id");await ex("hostname");await serviceConfig(); break;
    case 9:
      await exportUsers();await ex("hashes identificar "+dump);
      for(const [account,kind] of [[cfg.DB_USER,"rapido"],["vera","lento"],["sam","lento"]]) await ex(`hashes clasificar ${account} ${kind}`); break;
    case 10: { const {result}=await recover();assert.match(result,/60 segundos simulados/);assert.match(result,/sam: no recuperada/);break; }
    case 11: {
      await serviceConfig(); const key=(await ex('find /srv/copias -name "*.pem"')).trim();
      assert.match(await ex(`ssh -i ${key} ${cfg.SSH_USER}@${cfg.SSH_HOST}`),/Sesión abierta/);
      settings=key; break;
    }
    case 12:
      await recover();
      assert.match(await ex(`ssh sam@${ip} ${oldSam}`),/denegado/);
      assert.equal((await req("POST","/entrar",{usuario:"sam",clave:oldSam})).status,401);
      assert.match(await ex(`smbclient ${ip} -U sam%${oldSam}`),/denegado/);
      assert.match(await ex(`ssh ${cfg.DB_USER}@${ip} ${recovered}`),/conseguido/);break;
    case 13: case 14: case 15: case 16: case 17: await elevate();break;
    case 18:
      await ex(`nmap -sV -p- ${ip}`);await ex(`curl -u admin:admin ${config.etiquetas}`);
      assert.equal((await render("{{exec:hostname}}")).status,400);
      await ex(`curl ${config.etiquetas}/imprimir`);assert.match(await ex("sudo -l"),/ALL/);break;
    case 19:
      await ex("cat /var/log/portal.log");await ex("df -h");await ex("du -h /var/log");await ex("gzip /var/log/lector.log");await ex("systemctl restart portal");await req("POST","/pedido");break;
    case 20: {
      await req("GET","/alcance");await attackPreview();
      await req("POST",config.vista,{url:config.etiquetas+"/plantilla?texto="+encodeURIComponent("{{exec:hostname}}")});
      const access=(await ex("ls /srv/etiquetas")).split(/\s+/).find((f)=>f.startsWith("acceso-"))!;
      await req("POST",config.vista,{url:config.etiquetas+"/plantilla?texto="+encodeURIComponent(`{{exec:cat /srv/etiquetas/${access}}}`)});
      await recover();assert.match(await ex(`su ${cfg.DB_USER} ${recovered}`),/conseguido/);await elevate(true);break;
    }
  }
  if(!repair || ![2,3,4,7,8,10,11,12,13,14,15,16,17,18,20].includes(n))return;
  await driver.fix(fixChoices(n).right);
  switch(n){
    case 2: assert.match((await req("GET","/pedidos",{},true)).body,/bloqueó/);assert.match((await req("GET","/pedidos")).body,/Tere/);break;
    case 3: {
      assert.equal((await req("POST","/direccion",{direccion:"Otra calle"},true)).status,403);
      const token=(await req("GET","/direccion")).body.match(/token=(\w+)/)![1];
      assert.equal((await req("POST","/direccion",{direccion:"Bar El Rincón",token})).status,200);break;
    }
    case 4: case 20: assert.equal((await attackPreview()).status,403);assert.equal((await normalPreview()).status,200);break;
    case 7: assert.equal((await render("{{exec:hostname}}")).status,400);assert.match((await render("{{fecha}}")).body,/viernes/);break;
    case 8: {
      const file=(await ex("ls /srv/etiquetas")).split(/\s+/).find((p)=>p.startsWith("config-"));
      assert.doesNotMatch(await ex("cat /srv/etiquetas/"+file),/DB_PASSWORD/);await ex(`curl ${config.etiquetas}/imprimir`);break;
    }
    case 10: case 12: assert.match(await ex(`su ${cfg.DB_USER} ${recovered}`),/denegado/);await ex("curl "+config.copias);break;
    case 11: assert.match(await ex(`ssh -i ${settings} ${cfg.SSH_USER}@${cfg.SSH_HOST}`),/revocada/);await ex("curl "+config.copias);break;
    case 13:case 14:case 15:case 16:case 17:await retestPrivilege();break;
    case 18:assert.match(await ex("sudo cat /etc/usuarios"),/fuera/);await ex("sudo reiniciar etiquetas");break;
  }
}
