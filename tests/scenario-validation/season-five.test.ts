import {test} from "node:test";
import assert from "node:assert/strict";
import {RevisionLab} from "../../services/revision/lab.ts";
import {fixtures} from "../../services/revision/world.ts";
import {exerciseFive} from "../support/season-five.ts";
import {startLab,makeClient} from "../support/lab.ts";

for(let n=1;n<=16;n++)test(`T5-${n}: encargo resuelto por efectos en doce partidas`,async()=>{
  for(let variant=0;variant<12;variant++) {
    const lab=new RevisionLab(n,"partida-"+variant,()=>"CT-1111-2222");
    assert.equal(lab.done,false);
    await exerciseFive(n,{send:async a=>lab.act(a),fix:async choice=>{assert.equal(lab.proof,true);lab.patch(choice==={6:1,7:0,8:2}[n]);assert.equal(lab.done,false,"el arreglo requiere dos pruebas nuevas");}});
    assert.equal(lab.done,true,JSON.stringify(lab.view()));
    const restored=new RevisionLab(n,"partida-"+variant,()=>"CT-1111-2222",lab.snapshot());
    assert.deepEqual(restored.view(),lab.view());assert.deepEqual(restored.board(),lab.board());
  }
});

test("T5: alcance, túneles, puertos y permiso documental son causales",()=>{
  const lab=new RevisionLab(4,"red",()=>"");const f=fixtures("red"),ex=(line:string)=>lab.act({kind:"exec",line}).output;
  assert.match(ex(`curl http://${f.facturas}/`),/inalcanzable/);
  assert.match(ex(`ssh -L 8080:${f.facturas}:81 aprendiz@obrador`),/Revisa/);
  ex(`ssh -L 8080:${f.facturas}:80 aprendiz@obrador`);assert.match(ex("curl http://127.0.0.1:8080/"),/FacturaBarrio/);
  assert.equal(lab.done,false,"abrir no basta: debe comprobar el cierre");
  ex("tuneles cerrar 8080");assert.equal(lab.done,false);ex("curl http://127.0.0.1:8080/");assert.equal(lab.done,true);
  ex("ssh aprendiz@web");assert.match(ex(`curl http://${f.facturas}/`),/inalcanzable/);
  assert.match(ex("cat /etc/passwd"),/inexistente/);
  for(const line of ["cat /etc/hosts; whoami","curl https://example.com","cat /etc/hosts\nwhoami","echo root > /etc/passwd","$(whoami)"])assert.doesNotMatch(ex(line),/FacturaBarrio|root@/);
  const other=new RevisionLab(4,"red",()=>""),run=(line:string)=>other.act({kind:"exec",line});
  run(`ssh -L 8080:${f.facturas}:80 aprendiz@obrador`);run("curl http://127.0.0.1:8080/");
  run(`ssh -L 8081:${f.carmen}:80 aprendiz@obrador`);run("tuneles cerrar 8081");run("curl http://127.0.0.1:8081/");
  assert.equal(other.done,false,"cerrar un túnel distinto no demuestra el cierre del programa de facturas");
});

test("T5: uso corriente, fuentes no recuperadas y uniones falsas no cierran encargos",()=>{
  for(let n=1;n<=16;n++){
    const lab=new RevisionLab(n,"corriente",()=>"");
    for(const line of ["help","whoami","hostname","cat /etc/hosts","ls /"])lab.act({kind:"exec",line});
    lab.act({kind:"board",answers:{}});assert.equal(lab.done,false,`nivel ${n}`);
    if([6,7,8].includes(n))assert.throws(()=>lab.patch(true),/Primero/);
  }
  const early=new RevisionLab(12,"registros",()=>"");
  early.act({kind:"exec",line:"entrar fotos"});assert.match(early.act({kind:"exec",line:"cat /buzon/comisiones.txt"}).output,/inexistente/);
  early.act({kind:"board",answers:{web:{value:"web:servidor"},soporte:{value:"obrador:soporte"},logistica:{value:"copias:integracion"},ruta:{value:"javi:firmada"}}});assert.equal(early.done,false);
  const relation=new RevisionLab(14,"relaciones",()=>"");
  relation.act({kind:"board",answers:Object.fromEntries(relation.board().rows.map(row=>[row.id,{value:"sesion"}]))});assert.equal(relation.done,false);
});

test("T5: rebasar el alcance detiene la copia; salir no borra la observación",()=>{
  const lab=new RevisionLab(11,"etica",()=>"");
  const listing=lab.act({kind:"exec",line:"ls /copias"}).output;
  const control=listing.match(/Archivo autorizado: (\S+)/)![1];
  assert.match(lab.act({kind:"exec",line:"cat /copias/merceria/factura.txt"}).output,/detiene/);
  lab.act({kind:"exec",line:"cat "+control});lab.act({kind:"exec",line:"parar"});assert.equal(lab.done,false);assert.equal(lab.board().violated,true);
});

test("T5: renovar claves no invalida sesiones; faltan pruebas y responsables para abrir",()=>{
  const lab=new RevisionLab(16,"apertura",()=>"");
  const answers={cuenta:{value:"probado",evidence:"web"},pedido:{value:"probado",evidence:"soporte"},alba:{value:"probado",evidence:"web"},formato:{value:"probable",evidence:"logistica"},identidad:{value:"desconocido",evidence:"web"}};
  lab.act({kind:"board",answers,measures:[{id:"segmentar",owner:"Mara"},{id:"cuentas",owner:"Nico"},{id:"claves",owner:"Nico"}]});
  assert.match(lab.act({kind:"exec",line:"revision abuso"}).output,/sesión ya abierta: SIGUE ABIERTO/);
  lab.act({kind:"exec",line:"revision facturas"});assert.equal(lab.done,false);
  const measures=[{id:"segmentar",owner:"Mara"},{id:"cuentas",owner:"Nico"},{id:"sesiones",owner:"Nico"}];
  lab.act({kind:"board",answers,measures});assert.equal(lab.done,false,"elegir no basta");
  lab.act({kind:"exec",line:"revision abuso"});assert.equal(lab.done,false,"falta uso legítimo");
  lab.act({kind:"exec",line:"revision facturas"});assert.equal(lab.done,true);
  const wrongIdentity=new RevisionLab(16,"apertura",()=>"");
  wrongIdentity.act({kind:"board",answers:{...answers,identidad:{value:"probado",evidence:"campana"}},measures});
  wrongIdentity.act({kind:"exec",line:"revision abuso"});wrongIdentity.act({kind:"exec",line:"revision facturas"});assert.equal(wrongIdentity.done,false);
});

test("T5: API completa, recuperación a mitad de túnel, aislamiento y exportación compatible",async()=>{
  const app=await startLab();
  try {
    const c=makeClient(app.classroom);await c.init();
    assert.equal((await c.request("/api/season5/levels/2")).status,403);
    const initial=(await c.request("/api/season5/levels/1")).data;
    for(const field of ["closing","debrief","fix","snapshot","solution"])assert.equal(initial[field],undefined);
    assert.deepEqual(initial.hints,[]);assert.deepEqual(initial.board.recovered,[]);
    for(let n=1;n<=16;n++) {
      const base=`/api/season5/levels/${n}`;
      const send=async(a:any)=>{const r=await c.request(base+"/action",a);assert.equal(r.status,200,JSON.stringify(r.data));return r.data;};
      if(n===4) {
        const text=(await send({kind:"exec",line:"cat /etc/hosts"})).output;
        const subnet=text.match(/PC: ([\d.]+)\./)![1];
        await send({kind:"exec",line:"ssh aprendiz@obrador"});
        const scan=(await send({kind:"exec",line:`nmap -sn ${subnet}.0/24`})).output;
        let invoice="";
        for(const match of scan.matchAll(/Host activo: ([\d.]+)/g))if((await send({kind:"exec",line:"nmap -sV "+match[1]})).output.includes("FacturaBarrio"))invoice=match[1];
        await send({kind:"exec",line:"salir"});await send({kind:"exec",line:`ssh -L 9080:${invoice}:80 aprendiz@obrador`});
        await app.restart();assert.match((await send({kind:"exec",line:"tuneles"})).output,/9080/);
        await send({kind:"exec",line:"tuneles cerrar 9080"});
      }
      await exerciseFive(n,{send,fix:async choice=>{
        assert.equal((await c.request(base+"/fix",{choice:(choice+1)%3})).data.level.lab.patched,false);
        const r=await c.request(base+"/fix",{choice});assert.equal(r.status,200);assert.equal(r.data.level.completed,false);
      }});
      assert.equal((await c.request(base)).data.completed,true,`nivel ${n}`);
    }
    assert.equal((await c.request("/api/season5")).data.finished,true);
    const collect=async(n:number,line:string)=>{
      const text=(await c.request(`/api/season5/levels/${n}/action`,{kind:"exec",line})).data.output;
      const code=text.match(/CT-[0-9a-f]{4}-[0-9a-f]{4}/)?.[0];assert.ok(code,line);
      assert.equal((await c.request("/api/season5/curiosities",{code})).status,200);
      assert.equal((await c.request("/api/season4/curiosities",{code})).status,400);
    };
    await c.request("/api/season5/levels/1/action",{kind:"exec",line:"ssh aprendiz@obrador"});
    await collect(1,"cat /intercambio/libreta.txt");await collect(8,"cat /opt/copiar.sh");
    await c.request("/api/season5/levels/12/action",{kind:"exec",line:"entrar web"});await collect(12,"pedir ruta javi");
    await c.request("/api/season5/levels/15/action",{kind:"exec",line:"entrar web"});await collect(15,"cat /archivo/campana.txt");
    const copyScript=(await c.request("/api/season5/levels/12/action",{kind:"exec",line:"entrar obrador"}));assert.equal(copyScript.status,200);
    const script=(await c.request("/api/season5/levels/12/action",{kind:"exec",line:"cat /opt/copiar.sh"})).data.output;
    const cfg=Object.fromEntries(script.split("\n").filter((x:string)=>/^\w+=/.test(x)).map((x:string)=>x.split("=")));
    await c.request("/api/season5/levels/12/action",{kind:"exec",line:`ssh ${cfg.usuario}@${cfg.disco} ${cfg.clave}`});
    await collect(12,"cat /copias/ultima-gota/recibo-2011.txt");
    assert.equal((await c.request("/api/season5")).data.curiosities.filter((x:any)=>x.found).length,5);
    const another=makeClient(app.classroom);await another.init();assert.equal((await another.request("/api/season5")).data.active,1);
    const config=await c.request("/api/season5/levels/1/action",{kind:"exec",line:"cat /etc/hosts"});
    assert.notEqual(config.data.output,(await another.request("/api/season5/levels/1/action",{kind:"exec",line:"cat /etc/hosts"})).data.output);
    assert.equal((await c.request("/api/season5/levels/16/action",{kind:"fix",correct:true})).status,400);
    assert.equal((await c.request("/api/season5/levels/16/action",{kind:"board",answers:[],measures:[]})).status,400);
    await c.request("/api/season5/levels/1/notes",{takeaway:"Dos redes no significan alcance desde cualquier puesto."});
    const exported=(await c.request("/api/export")).data;assert.equal(exported.format,"ug-progress/1");assert.equal(exported.seasons.five.length,17);
    assert.equal(JSON.stringify(exported).includes("tunnels"),false);
    const imported=await c.request("/api/campaigns/import",exported);assert.equal(imported.status,200);
    await c.request("/api/campaigns/restore",{id:imported.data.archiveId});assert.equal((await c.request("/api/season5")).data.finished,true);
    assert.equal((await c.request("/api/season5")).data.curiosities.filter((x:any)=>x.found).length,5);
    assert.equal((await c.request("/api/season5/notebook")).data.notes[0].takeaway,"Dos redes no significan alcance desde cualquier puesto.");
    assert.equal((await c.request("/api/season4")).data.active,1);
  }finally{await app.stop();}
});
