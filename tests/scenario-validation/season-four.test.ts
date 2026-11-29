import { test } from "node:test";
import assert from "node:assert/strict";
import { ObradorLab } from "../../services/obrador/lab.ts";
import { exerciseFour, fixChoices } from "../support/season-four.ts";
import { startLab, makeClient } from "../support/lab.ts";

test("T4: head, tail y tuberías conservan las observaciones de lecturas autorizadas", () => {
  for (const line of ["head -n 30 /etc/portal.conf", "tail -n 30 /etc/portal.conf", "cat /etc/portal.conf | grep vista", "grep vista /etc/portal.conf | head -n 1"]) {
    const lab=new ObradorLab(1,"lecturas",()=>"CT-1111-2222");
    const result=lab.act({kind:"exec",line});
    assert.match(result.output!,/vista=/);
    assert.ok(result.status.observations.includes("configuracion"),line);
    assert.equal(result.status.done,false,"una lectura parcial del encargo no completa la misión");
  }
  const lab=new ObradorLab(1,"lecturas",()=>"CT-1111-2222");
  assert.match(lab.act({kind:"exec",line:"curl -X POST https://portal.ultimagota.test/"}).output!,/POST no se ha enviado/);
  for (const name of ["df","du","exit","ayuda"]) assert.ok(lab.complete(name,true).includes(name));
  const malformed=lab.act({kind:"exec",line:"hashes identificar /etc/portal.conf"}).output!;
  assert.doesNotMatch(malformed,/undefined|Cannot read/);
});

for (let n=1;n<=20;n++) test(`T4-${n}: efecto, arreglo y uso legítimo en ocho partidas`,async()=>{
  for(let variant=0;variant<8;variant++){
    const lab=new ObradorLab(n,"partida-"+variant,()=>"CT-1111-2222");
    assert.equal(lab.done,false);
    await exerciseFour(n,{
      send:async(action)=>lab.act(action),
      fix:async(choice)=>{assert.equal(lab.proof,true,JSON.stringify(lab.view()));lab.act({kind:"fix",correct:fixChoices(n).ok(choice)});assert.equal(lab.done,false,"elegir el arreglo no basta");},
    });
    assert.equal(lab.done,true,`partida ${variant}: ${JSON.stringify(lab.view())}`);
    const restored=new ObradorLab(n,"partida-"+variant,()=>"CT-1111-2222",JSON.parse(JSON.stringify(lab.snapshot())));
    assert.deepEqual(restored.view(),lab.view(),"se recuperan usuario, archivos, reloj y comprobaciones");
  }
});

test("T4: no completa por uso corriente, arreglo sin prueba, texto libre ni escritura fuera de alcance",()=>{
  for(let n=1;n<=20;n++){
    const lab=new ObradorLab(n,"normal",()=>"CT-1111-2222");
    for(const line of ["help","whoami","ls /","cat /etc/hosts","echo 'root' > /etc/passwd","echo 'falso' > /tmp/marca.txt"]){lab.act({kind:"exec",line});}
    for(const url of ["/","/pedidos","/direccion"])lab.act({kind:"request",method:"GET",url,credentials:true});
    assert.equal(lab.done,false,`nivel ${n}`);
    assert.throws(()=>lab.act({kind:"fix",correct:true}),/Primero demuestra/);
    assert.equal(lab.act({kind:"exec",line:"cat /etc/passwd"}).output?.includes("falso"),false);
    const config=lab.act({kind:"exec",line:"cat /etc/portal.conf"}).output!;
    const preview=config.match(/vista=(\S+)/)![1];
    assert.equal(lab.act({kind:"request",method:"POST",url:preview,body:"url=https%3A%2F%2Fexample.com"}).response!.status,403);
  }
});

test("T4: la API recorre los 20 niveles, mantiene aislamiento y persiste tras reiniciar",async()=>{
  const lab=await startLab();
  try{
    const client=makeClient(lab.classroom);await client.init();
    assert.equal((await client.request("/api/season4/levels/2")).status,403);
    const first=(await client.request("/api/season4/levels/1")).data;
    for(const field of ["debrief","closing","fix","snapshot","solution"])assert.equal(first[field],undefined);
    for(let n=1;n<=20;n++){
      const base=`/api/season4/levels/${n}`;
      assert.equal((await client.request(base+"/fix",{choice:1})).status,409);
      await exerciseFour(n,{
        send:async(action)=>{const result=await client.request(base+"/action",action);assert.equal(result.status,200,JSON.stringify(result.data));return result.data;},
        fix:async(choice)=>{const bad=await client.request(base+"/fix",{choice:fixChoices(n).wrong});assert.equal(bad.status,200);assert.equal(bad.data.level.lab.patched,false);const result=await client.request(base+"/fix",{choice});assert.equal(result.status,200,JSON.stringify(result.data));},
      });
      assert.equal((await client.request(base)).data.completed,true,`nivel ${n}`);
      if(n===3){await lab.restart();assert.equal((await client.request(base)).data.lab.done,true);}
    }
    assert.equal((await client.request("/api/season4")).data.finished,true);
    const other=makeClient(lab.classroom);await other.init();assert.equal((await other.request("/api/season4")).data.active,1);
    assert.notEqual((await client.request("/api/season4/levels/1/action",{kind:"exec",line:"cat /etc/portal.conf"})).data.output,(await other.request("/api/season4/levels/1/action",{kind:"exec",line:"cat /etc/portal.conf"})).data.output);
    assert.equal((await client.request("/api/season4/levels/1/action",{kind:"fix",correct:true})).status,400);
    assert.equal((await client.request("/api/season4/levels/1/notes",{takeaway:"No atribuyo una cuenta a una persona."})).status,200);
    const exported=(await client.request("/api/export")).data;
    assert.equal(exported.seasons.four.length,20);
    assert.equal(JSON.stringify(exported).includes("UG-LLAVE-FICTICIA"),false,"no exporta las máquinas ni secretos");
  }finally{await lab.stop();}
});

test("Temporada 4: curiosidades coherentes, aislamiento entre temporadas y recuperación en copia importada", async () => {
  const { readFileSync } = await import("node:fs");
  const { CURIOSITIES } = await import("../../services/obrador/lab.ts");
  const { makeWorld } = await import("../../services/obrador/world.ts");
  const { exerciseFour } = await import("../support/season-four.ts");
  const jsonIds = JSON.parse(readFileSync("content/es/season-4/curiosities.json", "utf8")).map((x: any) => x.id).sort();
  assert.deepEqual(jsonIds, [...CURIOSITIES].sort());
  const world = makeWorld(19, "semilla-prueba", (id) => `CT-${id.slice(0, 4).padEnd(4, "0")}-1234`);
  assert.ok(world.obrador);

  const localLab = await startLab();
  try {
    const c = makeClient(localLab.classroom);
    await c.init();
    for (let n = 1; n <= 19; n++) {
      await exerciseFour(n, {
        send: async (a: any) => (await c.request(`/api/season4/levels/${n}/action`, a)).data,
        fix: async (choice: number) => { await c.request(`/api/season4/levels/${n}/fix`, { choice }); },
      });
    }
    const cat = (await c.request("/api/season4/levels/19/action", { kind: "exec", line: "cat /usr/share/avisos/catalogo.txt" })).data.output;
    const code = cat.match(/CT-[0-9a-f]{4}-[0-9a-f]{4}/)?.[0];
    assert.ok(code, "curiosidad cafetera presente");
    assert.equal((await c.request("/api/season4/curiosities", { code: "CT-0000-0000" })).status, 400);
    const hit = (await c.request("/api/season4/curiosities", { code })).data;
    assert.equal(hit.found, "cafetera");
    assert.ok(hit.curiosities.find((x: any) => x.id === "cafetera").story);
    assert.equal((await c.request("/api/season3/curiosities", { code })).status, 400);
    const other = makeClient(localLab.classroom);
    await other.init();
    assert.equal((await other.request("/api/season4/curiosities", { code })).status, 400);

    const exported = (await c.request("/api/export")).data;
    assert.ok(exported.seasons.four.find((row: any) => row.level === 0).data.found.cafetera);
    const imported = await c.request("/api/campaigns/import", exported);
    assert.equal(imported.status, 200);
    assert.equal((await c.request("/api/campaigns/restore", { id: imported.data.archiveId })).status, 200);
    const restored = (await c.request("/api/season4")).data;
    assert.equal(restored.active, 20);
    assert.equal(restored.curiosities.filter((x: any) => x.found).length, 1);
  } finally {
    await localLab.stop();
  }
});
