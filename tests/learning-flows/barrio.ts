import assert from "node:assert/strict";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { DatabaseSync } from "node:sqlite";
import { resolve } from "node:path";
import AxeBuilder from "@axe-core/playwright";
import { chromium } from "playwright";
import { startLab } from "../support/lab.ts";

const directory =
  process.env.UG_TEST_OUTPUT ?? "output/fases-barrio-ilustrado";
await mkdir(directory, { recursive: true });

const lab = await startLab();
const browser = await chromium.launch();
const context = await browser.newContext({
  viewport: { width: 1440, height: 1000 },
});
const page = await context.newPage();

const errors: string[] = [];
const networkIssues: string[] = [];
const checks: string[] = [];

const check = (msg: string) => {
  checks.push(msg);
  console.log("✓", msg);
};

context.on("page", (p) => {
  p.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
  p.on("console", (msg) => {
    if (msg.type() === "error") errors.push(`console.error: ${msg.text()}`);
  });
  p.on("request", (req) => {
    const url = req.url();
    if (
      !url.startsWith(lab.classroom) &&
      !url.startsWith(lab.store) &&
      !url.startsWith("data:") &&
      !url.startsWith("blob:")
    ) {
      networkIssues.push(`external-request: ${url}`);
    }
  });
});

async function readState() {
  return JSON.parse(
    await page.evaluate(() => window.render_game_to_text()),
  );
}

async function waitRoomImageLoaded() {
  await page.waitForFunction(() => {
    const img = document.querySelector<HTMLImageElement>(".shop-scene-img");
    return Boolean(img && img.complete && img.naturalWidth > 0);
  });
}

try {
  await page.goto(lab.classroom);
  await page
    .getByRole("heading", { name: "Última Gota · Mostrador", exact: true })
    .waitFor();
  assert.ok(page.url().endsWith("/") || page.url().endsWith("/barrio"));
  await waitRoomImageLoaded();

  // Confirmar eliminación completa de motor gráfico / canvas
  assert.equal(await page.locator("canvas").count(), 0, "No debe existir ningún <canvas> de motor gráfico");
  check("Entrada directa en el barrio ilustrado sin motor gráfico ni canvas");

  // Verificar diálogo inicial del mostrador con Lara y Sam sin bloqueo previo
  const dialogueSection = page.locator(".shop-dialogue");
  await dialogueSection.waitFor();
  assert.match(await dialogueSection.innerText(), /Lara/);
  await page.getByRole("button", { name: /Siguiente/ }).click();
  assert.match(await dialogueSection.innerText(), /Sam/);
  await page.getByRole("button", { name: "Anterior", exact: true }).click();
  await page.getByRole("button", { name: "Cerrar (Esc)", exact: true }).click();
  await dialogueSection.waitFor({ state: "hidden" });
  await page.screenshot({ path: `${directory}/01-tienda-inicial.png` });
  check("Escena de mostrador entre Lara y Sam legible con ilustraciones");

  // Auditoría Axe en escritorio
  const axeDesktop = await new AxeBuilder({ page }).analyze();
  assert.equal(
    axeDesktop.violations.length,
    0,
    JSON.stringify(axeDesktop.violations, null, 2),
  );
  check("Auditoría axe-core en escritorio sin violaciones");

  // Comprobar personajes iniciales de T1 Acto I: Alba presente, Arturo todavía no, Dani nunca antes de T3
  const initialState = await readState();
  assert.equal(initialState.mode, "shop-scenes");
  assert.ok(initialState.entitiesPresent.includes("alba"), "Alba debe estar en T1 inicio");
  assert.ok(!initialState.entitiesPresent.includes("arturo"), "Arturo no asoma antes de cerrar acto I");
  assert.equal(initialState.wallCount, 0);

  // Interactuar directamente con el punto interactivo de Delantales sobre la ilustración
  await page.locator(".shop-hotspots").getByRole("button", { name: /Delantales/ }).click();
  await page.getByRole("button", { name: "Cambiar a Naranja barrio" }).waitFor({ timeout: 6000 });
  await page.getByRole("button", { name: "Cambiar a Naranja barrio" }).click();
  await page.waitForFunction(() => JSON.parse(window.render_game_to_text()).variant === "naranja");
  await page.getByRole("button", { name: "Cerrar (Esc)", exact: true }).click();
  check("Interacción directa sobre puntos de la ilustración y cambio de delantal guardado");

  // Visitar las 6 estancias ilustradas (Almacén, Obrador vacío, Plaza, Bar de Tere, Gestoría)
  await page.getByRole("button", { name: /2\s*Almacén/ }).click();
  await page.getByRole("heading", { name: "El almacén de Sam", exact: true }).waitFor();
  await waitRoomImageLoaded();
  await page.waitForFunction(() => JSON.parse(window.render_game_to_text()).room === "almacen");
  await page.screenshot({ path: `${directory}/02-almacen-sam.png` });

  await page.getByRole("button", { name: /3\s*Obrador/ }).click();
  await page.getByRole("heading", { name: "El obrador y la pared", exact: true }).waitFor();
  await waitRoomImageLoaded();
  const obradorInicio = await readState();
  assert.equal(obradorInicio.wallCount, 0);
  assert.ok(!obradorInicio.entitiesPresent.includes("irene"), "Irene no aparece antes de T6");
  await page.locator(".shop-wall-board").click();
  await dialogueSection.waitFor();
  assert.match(await dialogueSection.innerText(), /Todavía está libre de papeles/);
  await page.getByRole("button", { name: "Cerrar (Esc)", exact: true }).click();
  await page.screenshot({ path: `${directory}/03-obrador-pared-vacia.png` });

  await page.getByRole("button", { name: /4\s*Plaza/ }).click();
  await page.getByRole("heading", { name: "La calle y la plaza", exact: true }).waitFor();
  await waitRoomImageLoaded();
  const plazaT1 = await readState();
  assert.ok(plazaT1.entitiesPresent.includes("javi"));
  assert.ok(!plazaT1.entitiesPresent.includes("dani"), "Dani no debe aparecer en persona antes de T3");
  await page.screenshot({ path: `${directory}/04-plaza-barrio.png` });

  await page.getByRole("button", { name: /5\s*Bar de Tere/ }).click();
  await page.getByRole("heading", { name: "Bar El Rincón", exact: true }).waitFor();
  await waitRoomImageLoaded();
  await page.screenshot({ path: `${directory}/05-bar-el-rincon.png` });

  await page.getByRole("button", { name: /6\s*Gestoría/ }).click();
  await page.getByRole("heading", { name: "Gestoría de doña Carmen", exact: true }).waitFor();
  await waitRoomImageLoaded();
  const despachoT1 = await readState();
  assert.ok(despachoT1.entitiesPresent.includes("carmen"));
  assert.ok(!despachoT1.entitiesPresent.includes("dani"), "Dani no debe aparecer en gestoría antes de T5");
  await page.screenshot({ path: `${directory}/06-gestoria-carmen.png` });
  check("Recorrido por las 6 estancias ilustradas con presencia condicional fiel al canon");

  // Volver a Tienda por tecla rápida "1" y lanzar Expediente 01 desde el punto interactivo del ordenador
  await page.locator(".shop-stage-wrap").focus();
  await page.keyboard.press("1");
  await page.getByRole("heading", { name: "Última Gota · Mostrador", exact: true }).waitFor();
  await waitRoomImageLoaded();

  await page.locator(".shop-hotspots").getByRole("button", { name: /Ordenador/ }).click();
  await dialogueSection.waitFor();
  const nextComputerBeat = dialogueSection.getByRole("button", { name: /^Siguiente \(/ });
  if (await nextComputerBeat.isVisible()) {
    await nextComputerBeat.click();
  }
  await page
    .getByRole("button", { name: /Entrar en T1/ })
    .waitFor({ timeout: 6000 });
  await page.getByRole("button", { name: /Entrar en T1/ }).click();

  await page
    .getByRole("heading", { name: "La ficha equivocada", exact: true })
    .waitFor();
  assert.ok(page.url().includes("/expediente/1"));
  await page.getByRole("button", { name: "← Volver al barrio", exact: true }).waitFor();

  // Resolver REALMENTE Expediente 01 en la tienda aislada
  const opened = context.waitForEvent("page");
  await page.getByRole("button", { name: /Abrir la tienda de práctica/ }).click();
  const store = await opened;
  await store.locator('[data-product="1"]').waitFor();
  await store.goto(`${lab.store}/producto?id=2`);
  await store.locator('[data-product="2"]').waitFor();
  await store.close();
  await page.bringToFront();

  await page.locator(".observation-reaction.ready").waitFor({ timeout: 6000 });
  await page.getByRole("button", { name: "Pasarle la ficha a Sam", exact: true }).click();
  await page.locator("#case-closing .character-reaction").waitFor();

  const teacher = JSON.parse(
    await readFile("content/es/instructor/chapter-01.json", "utf8"),
  );
  await page.getByLabel(teacher.understandingAnswer, { exact: true }).check();
  await page.getByRole("button", { name: "Comprobar comprensión", exact: true }).click();
  await page.getByRole("heading", { name: "Lo que conservamos", exact: true }).waitFor();

  // Regresar al barrio y ver la consecuencia de Expediente 01
  await page.getByRole("button", { name: "← Volver al barrio", exact: true }).click();
  await page.getByRole("heading", { name: "Última Gota · Mostrador", exact: true }).waitFor();
  await dialogueSection.waitFor();
  assert.match(await dialogueSection.innerText(), /expediente 01/i);
  await page.getByRole("button", { name: "Cerrar (Esc)", exact: true }).click();
  const afterReturn = await readState();
  assert.equal(afterReturn.t1Completed, 1);
  assert.equal(afterReturn.t1Active, 2);
  check("Expediente 01 resuelto de verdad y retorno con consecuencia real en el mostrador");

  // Comprobar mochila del barrio tras resolver Expediente 01
  await page.getByRole("button", { name: /Mochila \(/ }).click();
  const bagModal = page.locator("dialog.shop-dialog[open]");
  await bagModal.waitFor();
  assert.match(await bagModal.innerText(), /Lista de referencias de Sam/i);
  await page.keyboard.press("Escape");
  await bagModal.waitFor({ state: "hidden" });
  check("Mochila del barrio muestra el logro conseguido tras el primer expediente");

  // Cambiar de estancia pulsando directamente sobre la puerta de la ilustración
  await page.locator(".shop-hotspots").getByRole("button", { name: /Ir al almacén/ }).click();
  await page.waitForFunction(() => JSON.parse(window.render_game_to_text()).room === "almacen");
  await page.locator(".shop-hotspots").getByRole("button", { name: /Volver a la tienda/ }).click();
  await page.waitForFunction(() => JSON.parse(window.render_game_to_text()).room === "tienda");
  check("Cruce directo por puertas ilustradas Tienda ↔ Almacén");

  // Introducir progreso real de T2–T6 en la SQLite aislada del test y recargar para comprobar pared y elenco
  const db = new DatabaseSync(resolve(lab.directory, "classroom/progress.sqlite"));
  const campRow = db.prepare("SELECT id, data FROM campaigns LIMIT 1").get() as {
    id: string;
    data: string;
  };
  const campData = JSON.parse(campRow.data);
  campData.patches = [...new Set([...(campData.patches ?? []), "price-rendering", "review-text"])];
  db.prepare("UPDATE campaigns SET data=? WHERE id=?").run(JSON.stringify(campData), campRow.id);
  const doneAt = JSON.stringify({ hints: 0, commands: 4, completedAt: "2026-11-15T18:00:00Z" });
  const completeAll = (table: string, count: number) => {
    const stmt = db.prepare(`INSERT OR REPLACE INTO ${table} VALUES(?,?,?,?)`);
    for (let lvl = 1; lvl <= count; lvl += 1) stmt.run(campRow.id, 1, lvl, doneAt);
  };
  completeAll("season_two", 22);
  completeAll("season_three", 17);
  completeAll("season_four", 20);
  completeAll("season_five", 16);
  completeAll("season_six", 22);
  db.close();

  await page.reload();
  await page.getByRole("heading", { name: "Última Gota · Mostrador", exact: true }).waitFor();
  await page.waitForFunction(() => JSON.parse(window.render_game_to_text()).wallCount === 7);

  await page.getByRole("button", { name: /3\s*Obrador/ }).click();
  await page.getByRole("heading", { name: "El obrador y la pared", exact: true }).waitFor();
  await waitRoomImageLoaded();
  const obradorFull = await readState();
  assert.equal(obradorFull.wallCount, 7);
  assert.ok(obradorFull.entitiesPresent.includes("nico"), "Nico debe trabajar en el obrador en T3+");
  assert.ok(!obradorFull.entitiesPresent.includes("irene"), "Irene se retira cuando T6 queda superada");
  assert.equal(await page.locator(".shop-wall-note").count(), 7);

  await page.locator(".shop-wall-board").click();
  await dialogueSection.waitFor();
  assert.match(await dialogueSection.innerText(), /Mapa de la red a boli/);
  await page.getByRole("button", { name: "Recordar esa escena", exact: true }).click();
  await page.locator(".shop-wall-flashback").waitFor();
  await page.screenshot({ path: `${directory}/07-obrador-pared-completa.png` });
  await page.getByRole("button", { name: "Cerrar (Esc)", exact: true }).click();
  check("Pared ilustrada del obrador muestra las 7 hojas reales y permite recordar escenas");

  // Modal de temporadas + móvil 375px + texto grande + accesos de sala + axe mobile
  await page.getByRole("button", { name: "Temporadas (1–6)", exact: true }).click();
  const modal = page.locator("dialog.shop-dialog[open]");
  await modal.waitFor();
  assert.equal(await modal.locator(".shop-seasons-list li").count(), 6);
  await page.keyboard.press("Escape");
  await modal.waitFor({ state: "hidden" });

  await page.getByRole("button", { name: "Alternar tamaño de texto", exact: true }).click();
  await page.setViewportSize({ width: 375, height: 812 });
  await page.getByRole("button", { name: /Accesos de sala/ }).click();
  await page.locator(".shop-dock").waitFor();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
  );
  assert.equal(overflow, false, "No debe haber desbordamiento horizontal en 375px");
  const axeMobile = await new AxeBuilder({ page }).analyze();
  assert.equal(
    axeMobile.violations.length,
    0,
    JSON.stringify(axeMobile.violations, null, 2),
  );
  await page.screenshot({ path: `${directory}/08-movil-accesible.png` });
  check("Vista móvil 375px + texto grande + accesos de sala + axe-core sin violaciones");

  assert.deepEqual(errors, [], `Errores en consola o página: ${errors.join("; ")}`);
  assert.deepEqual(
    networkIssues,
    [],
    `Peticiones externas no permitidas: ${networkIssues.join("; ")}`,
  );

  await writeFile(
    `${directory}/report.json`,
    JSON.stringify({ passed: true, checks, errors, networkIssues }, null, 2),
  );
} catch (error) {
  await writeFile(
    `${directory}/report.json`,
    JSON.stringify(
      { passed: false, error: error instanceof Error ? error.stack : String(error), checks, errors, networkIssues },
      null,
      2,
    ),
  );
  throw error;
} finally {
  await browser.close();
  await lab.stop();
}
