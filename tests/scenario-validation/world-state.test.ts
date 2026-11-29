import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { resolve } from "node:path";
import { startLab, makeClient } from "../support/lab.ts";
import { completeActOne, finish, prepare } from "../support/complete-act-one.ts";

async function completeChapterOne(c: ReturnType<typeof makeClient>, origin: string) {
  const store = await prepare(c, origin, 1);
  await store.request("/api/products?id=1");
  await store.request("/api/products?id=2");
  await finish(c, 1, { productId: 2, name: "Pera del huerto" });
}

let lab: Awaited<ReturnType<typeof startLab>>;
before(async () => {
  lab = await startLab();
});
after(async () => {
  await lab.stop();
});

test("El estado del mundo persiste, resume el progreso real y no filtra soluciones", async () => {
  const c = makeClient(lab.classroom);
  const init = (await c.init()).data;
  assert.equal(init.active, 1);

  const initialWorld = (await c.request("/api/world")).data;
  assert.equal(initialWorld.world.room, "tienda");
  assert.equal(initialWorld.summary.t1.active, 1);
  assert.equal(initialWorld.summary.t1.completed, 0);
  assert.equal(initialWorld.summary.seasons.length, 6);
  assert.equal(initialWorld.summary.t1.current.sender, "Sam");

  // Ninguna clave, pista ni respuesta de autor viaja en el resumen del barrio
  const t1 = JSON.parse(readFileSync("content/es/instructor/chapter-01.json", "utf8"));
  const serialized = JSON.stringify(initialWorld);
  assert.equal(serialized.includes(t1.solution), false);
  assert.equal(serialized.includes(t1.expectedTechnicalResult), false);
  assert.equal(serialized.includes(t1.understandingAnswer), false);

  // Actualizar posición (con límite), variante y eventos vistos, y comprobar reinicio
  const saved = (
    await c.request("/api/world", {
      x: 520,
      y: 9999,
      facing: "up",
      markSeen: "intro-dia-1",
      muted: true,
      reduceMotion: true,
      styleVariant: "naranja",
    })
  ).data;
  assert.equal(saved.world.x, 520);
  assert.equal(saved.world.y, 522);
  assert.equal(saved.world.facing, "up");
  assert.equal(saved.world.muted, true);
  assert.equal(saved.world.reduceMotion, true);
  assert.equal(saved.world.styleVariant, "naranja");
  assert.ok(saved.world.seenEvents.includes("intro-dia-1"));
  assert.deepEqual(saved.summary.milestones.wallItems, []);

  // Cambio de estancia sin coordenadas aterriza en su punto de entrada
  const enteredObrador = (await c.request("/api/world", { room: "obrador" })).data;
  assert.equal(enteredObrador.world.room, "obrador");
  assert.equal(enteredObrador.world.x, 164);
  assert.equal(enteredObrador.world.y, 428);

  const enteredBar = (await c.request("/api/world", { room: "bar", x: 500, y: 400 })).data;
  assert.equal(enteredBar.world.room, "bar");
  assert.equal(enteredBar.world.x, 500);

  await c.request("/api/world", { room: "tienda", x: 520, y: 424 });

  await lab.restart();
  const afterRestart = (await c.request("/api/world")).data;
  assert.equal(afterRestart.world.room, "tienda");
  assert.equal(afterRestart.world.x, 520);
  assert.equal(afterRestart.world.styleVariant, "naranja");
  assert.ok(afterRestart.world.seenEvents.includes("intro-dia-1"));

  // Completar el expediente 1 real actualiza la lectura de /api/world
  await completeChapterOne(c, lab.store);
  const afterCh1 = (await c.request("/api/world")).data;
  assert.equal(afterCh1.summary.t1.completed, 1);
  assert.equal(afterCh1.summary.t1.active, 2);
  assert.equal(afterCh1.summary.t1.lastCompleted.number, 1);
  assert.equal(afterCh1.summary.t1.current.number, 2);
  assert.equal(afterCh1.summary.t1.current.sender, "Vera");
  assert.equal(afterCh1.summary.totalCompleted, 1);
});

test("Exportación e importación antigua (sin estado de barrio) y nueva conservan compatibilidad", async () => {
  const c = makeClient(lab.classroom);
  const campaign = (await c.init()).data.campaign;
  await completeActOne(c, lab.store);
  await c.request("/api/world", { room: "despacho", x: 615, y: 380, styleVariant: "ciruela", markSeen: "llegada-1" });

  // Añadir progreso de T2-T6 en SQLite para verificar hitos de la pared y progreso multi-temporada
  const db = new DatabaseSync(resolve(lab.directory, "classroom/progress.sqlite"));
  const stamp = JSON.stringify({ hints: 0, commands: 3, completedAt: "2026-11-15T12:00:00Z" });
  db.prepare("INSERT INTO season_two VALUES(?,?,?,?)").run(campaign.id, 1, 1, stamp);
  db.prepare("INSERT INTO season_two VALUES(?,?,?,?)").run(campaign.id, 1, 17, stamp);
  db.prepare("INSERT INTO season_three VALUES(?,?,?,?)").run(campaign.id, 1, 17, stamp);
  db.prepare("INSERT INTO season_four VALUES(?,?,?,?)").run(campaign.id, 1, 17, stamp);
  db.prepare("INSERT INTO season_five VALUES(?,?,?,?)").run(campaign.id, 1, 1, stamp);
  db.prepare("INSERT INTO season_six VALUES(?,?,?,?)").run(campaign.id, 1, 5, stamp);
  db.prepare("INSERT INTO season_six VALUES(?,?,?,?)").run(campaign.id, 1, 14, stamp);
  db.prepare("INSERT INTO season_six VALUES(?,?,?,?)").run(campaign.id, 1, 21, stamp);
  db.prepare("INSERT INTO season_six VALUES(?,?,?,?)").run(campaign.id, 1, 22, stamp);
  db.close();

  const exported = (await c.request("/api/export")).data;
  assert.equal(exported.format, "ug-progress/1");
  assert.equal(exported.world.room, "despacho");
  assert.equal(exported.world.x, 615);
  assert.equal(exported.world.styleVariant, "ciruela");

  // Simular exportación antigua anterior al estado del barrio
  const legacyExport = structuredClone(exported);
  delete legacyExport.world;
  const legacyImport = await c.request("/api/campaigns/import", legacyExport);
  assert.equal(legacyImport.status, 200);
  await c.request("/api/campaigns/restore", { id: legacyImport.data.archiveId });
  const restoredLegacy = (await c.request("/api/world")).data;
  assert.equal(restoredLegacy.summary.t1.completed, 5);
  assert.equal(restoredLegacy.summary.milestones.pricePatched, true);
  assert.equal(restoredLegacy.summary.milestones.t6ScannerFixed, true);
  assert.equal(restoredLegacy.summary.milestones.wallItems.length, 7);
  assert.equal(restoredLegacy.summary.seasons[1].completed, 2);
  assert.equal(restoredLegacy.world.room, "tienda");
  assert.equal(restoredLegacy.world.x, 310);
  assert.equal(restoredLegacy.world.y, 416);
  assert.equal(restoredLegacy.world.styleVariant, "verde");

  // Importar y restaurar exportación moderna con estado del barrio incluido
  const modernImport = await c.request("/api/campaigns/import", exported);
  assert.equal(modernImport.status, 200);
  await c.request("/api/campaigns/restore", { id: modernImport.data.archiveId });
  const restoredModern = (await c.request("/api/world")).data;
  assert.equal(restoredModern.world.room, "despacho");
  assert.equal(restoredModern.world.x, 615);
  assert.equal(restoredModern.world.styleVariant, "ciruela");
  assert.ok(restoredModern.world.seenEvents.includes("llegada-1"));
});
