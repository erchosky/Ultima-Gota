import { before, after, test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { startLab, makeClient } from "../support/lab.ts";
import { siteFor, PORTAL_LEVELS, PORTAL_CURIOSITIES, type Site, type WebResponse } from "../../services/portal/portal.ts";

const KEY = "UG-a1b2-c3d4-e5f6";
const CODE = /U[G]-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}/g;
const levels = [1, 2, 3, 4].flatMap((n) => JSON.parse(readFileSync(`content/es/season-3/act-${n}.json`, "utf8")).levels);

import {portalBrowser as browser,solvePortal as solve,order,envPath} from "../support/portal.ts";

test("Los 17 niveles del portal se resuelven con lo que enseñan, en partidas distintas", () => {
  assert.equal(levels.length, PORTAL_LEVELS);
  for (let n = 1; n <= PORTAL_LEVELS; n++)
    for (const seed of ["a", "b", "c", "d"]) {const b=browser(n,seed);solve[n](b);assert.equal(b.site.status().proof,true,`nivel ${n}, partida ${seed}`);b.site.close();}
});

test("Usar el portal con normalidad nunca enseña la clave", () => {
  for (let n = 1; n <= PORTAL_LEVELS; n++) {
    const b = browser(n);
    let seen = "";
    for (const url of ["/", "/buscar?q=pera", "/catalogo", "/cesta", "/lote", "/albaranes", "/albaran?doc=albaran-0412.txt", "/albaran?doc=LEEME.txt", "/logo", "/entrar", "/correo", "/recuperar", "/robots.txt"]) seen += b.get(url).body;
    b.post("/entrar", { usuario: "tere", clave: "rincon-2026" });
    seen += b.get("/panel").body;
    if ((n >= 6 && n <= 8) || n === 17) {
      b.post("/cesta/anadir", { producto: 4, cantidad: 10 });
      b.post("/cesta/cupon", { codigo: "PRIMERBRINDIS" });
      seen += order(b);
      assert.match(seen, /Contabilidad no ha encontrado nada raro/, "nivel " + n);
    }
    assert.doesNotMatch(seen, new RegExp(KEY), "nivel " + n);
    assert.equal(b.site.status().proof,false,"el uso normal no prueba el fallo del nivel "+n);b.site.close();
  }
});

test("Los datos cambian entre partidas y los señuelos no valen", () => {
  const variants = (read: (seed: string) => string) => new Set(["a", "b", "c", "d", "e", "f", "g", "h"].map(read)).size;
  assert.ok(variants((seed) => browser(4, seed).search("' UNION SELECT name, 1, 1 FROM sqlite_master -- ").body.match(/notas_internas|apuntes_gerencia|avisos_privados/)![0]) > 1);
  assert.ok(variants((seed) => envPath(browser(14, seed))) > 1);
  assert.ok(variants((seed) => (browser(11, seed).post("/recuperar", { usuario: "tere" }), "")) === 1);
  assert.ok(variants((seed) => { const b = browser(11, seed); b.post("/recuperar", { usuario: "tere" }); return b.get("/correo").body.match(/token=(\d+)/)![1]; }) > 4);
  const dump = browser(2).search("' OR 1=1 -- ").body + browser(4).search("' OR 1=1 -- ").body;
  assert.match(dump,/NO VENDER/);
  assert.equal(browser(4).site.status().proof,false,"ver un producto no demuestra leer apuntes privados");
  assert.equal((browser(4).search("' OR 1=1 -- ").body.match(CODE) ?? []).filter((code) => code === KEY).length, 0, "en el nivel 4 el producto retirado lleva un señuelo");
});

test("La base de datos es de práctica: no se puede escribir en ella ni usar construcciones peligrosas", () => {
  const b = browser(2);
  for (const q of ["' UNION SELECT 1,2,3 FROM pragma_table_info('usuarios') -- ", "'; ATTACH DATABASE '/tmp/x' AS x -- ", "' OR (WITH RECURSIVE c(x) AS (SELECT 1 UNION ALL SELECT x+1 FROM c) SELECT count(*) FROM c) -- ", "a".repeat(400)])
    assert.equal(b.search(q).status, 400, q.slice(0, 40));
  assert.equal(b.search("'; DROP TABLE productos; -- ").status, 200, "la segunda sentencia no se ejecuta");
  assert.match(b.search("pera").body, /Pera del huerto/);
  assert.equal(b.get("/no-existe").status, 404);
  assert.equal(b.site.handle({ method: "DELETE", path: "/", query: {}, body: {}, cookies: {} }).status, 405);
});

test("Las cuatro curiosidades del portal se encuentran explorando", () => {
  const b = browser(1);
  assert.match(b.get(b.get("/robots.txt").body.match(/Disallow: (\S+)/)![1]).body, /CT-tabl-0000/);
  assert.match(b.get("/").body, /<!--[^>]*CT-come-0000/);
  assert.match(b.get("/").headers["X-Hecho-Con"], /CT-cabe-0000/);
  assert.match(b.get("/humans.txt").body, /CT-huma-0000/);
  assert.deepEqual(JSON.parse(readFileSync("content/es/season-3/curiosities.json", "utf8")).map((c: any) => c.id).sort(), [...PORTAL_CURIOSITIES].sort());
});

test("Contenido: cuatro voces, arreglo con una sola opción correcta y sin claves ni soluciones escritas", () => {
  for (const level of levels) {
    for (const field of ["title", "brief", "mission", "debrief", "everyday", "red", "blue", "closing"]) assert.ok(level[field]?.length > 10, `nivel ${level.id}: ${field}`);
    assert.equal(level.hints.length, 4);
    assert.ok(level.hints.every((hint: any) => hint.who && hint.text.length > 40));
    assert.equal(level.fix.options.length, 3);
    assert.equal(level.fix.options.filter((option: any) => option.ok).length, 1, `nivel ${level.id}: una opción correcta`);
    assert.ok(level.fix.options.every((option: any) => option.why.length > 30));
    assert.doesNotMatch(JSON.stringify({ ...level, anatomy: undefined }), /U[G]-[0-9a-f]{4}-|OR 1=1|UNION SELECT|\.\.\.\.\/\/|\.png\.html|sqlite_master WHERE/, `nivel ${level.id}: sin cargas listas para pegar fuera del esquema explicado`);
  }
});

let lab: Awaited<ReturnType<typeof startLab>>;
before(async () => {
  lab = await startLab();
});
after(async () => {
  await lab.stop();
});

test("API T3: el código no resuelve, los parches tienen efecto y la recuperación es histórica",async()=>{
 const c=makeClient(lab.classroom);await c.init();
 const send=async(url:string)=>(await c.request('/api/season3/levels/1/request',{method:'GET',url}));
 assert.equal((await c.request('/api/season3/levels/2')).status,403);
 assert.equal((await c.request('/api/season3/levels/1/key',{key:KEY})).status,409);
 assert.equal((await c.request('/api/season3/levels/1/fix',{choice:1})).status,409);
 await send('/buscar?q=pera');
 const error=await send('/buscar?q='+encodeURIComponent("d'estiu"));assert.equal(error.data.responses[0].status,500);assert.equal(error.data.level.lab.proof,true);
 await c.request('/api/season3/levels/1/fix',{choice:0});assert.equal((await send('/buscar?q='+encodeURIComponent("d'estiu"))).data.responses[0].status,400);
 await c.request('/api/season3/levels/1/fix',{choice:1});
 assert.equal((await c.request('/api/season3')).data.active,1,'elegir no completa');
 await send('/buscar?q=pera');
 const done=await send('/buscar?q='+encodeURIComponent("d'estiu"));assert.equal(done.data.level.completed,true);assert.equal(done.data.overview.active,2);
 await c.request('/api/season3/levels/1/notes',{takeaway:'La consulta ahora conserva el apóstrofo.',transfer:'El buscador del gimnasio.'});
 const exported=(await c.request('/api/export')).data;
 const imported=await c.request('/api/campaigns/import',exported);assert.equal(imported.status,200);
 await c.request('/api/campaigns/restore',{id:imported.data.archiveId});
 const restored=(await c.request('/api/season3/levels/1')).data;assert.equal(restored.completed,true);assert.equal(restored.lab.proof,false);assert.match(restored.takeaway,/apóstrofo/);
 assert.equal((await c.request('/api/season3/levels/1/key',{key:KEY})).status,409);
});
