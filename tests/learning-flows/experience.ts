import assert from "node:assert/strict";
import { chromium } from "playwright";
import AxeBuilder from "@axe-core/playwright";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { startLab } from "../support/lab.ts";
const lab = await startLab(),
  browser = await chromium.launch(),
  directory = process.env.UG_TEST_OUTPUT ?? "output/mejoras-2026-10-27/experiencia";
await mkdir(directory, { recursive: true });
const context = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
  }),
  page = await context.newPage();
const report: {
  checks: string[];
  errors: string[];
  passed: boolean;
  failure?: string;
} = { checks: [], errors: [], passed: false };
context.on("page", (p) =>
  p.on("pageerror", (e) => report.errors.push(e.message)),
);
const check = (message: string) => {
  report.checks.push(message);
  console.log("✓", message);
};
const shot = (name: string) =>
  page.screenshot({ path: `${directory}/${name}.png`, fullPage: false });
async function conclude(n: number) {
  const teacher = JSON.parse(
    await readFile(
      `content/es/instructor/chapter-${String(n).padStart(2, "0")}.json`,
      "utf8",
    ),
  );
  await page.getByLabel(teacher.understandingAnswer, { exact: true }).check();
  await page
    .getByRole("button", { name: "Comprobar comprensión", exact: true })
    .click();
  await page
    .getByRole("heading", { name: "Lo que conservamos", exact: true })
    .waitFor();
}
try {
  await page.goto(lab.classroom);
  await page
    .getByRole("heading", { name: "Última Gota · Mostrador", exact: true })
    .waitFor();
  await page.getByRole("button", { name: /Siguiente/ }).click();
  await page.getByRole("button", { name: "Cerrar (Esc)", exact: true }).click();
  await page.getByRole("button", { name: /Mochila \(/ }).click();
  await page.getByLabel(/Cómo prefieres que te llamen/).fill("Investigadora");
  await page.getByRole("button", { name: "Guardar apodo", exact: true }).click();
  await page.getByText("Guardado.", { exact: true }).waitFor();
  await page.keyboard.press("Escape");
  check("Mostrador ilustrado permite conversar y guardar apodo opcional desde la mochila");
  await page.goto(lab.classroom + "/expediente/1");
  await page
    .getByRole("heading", { name: "La ficha equivocada", exact: true })
    .waitFor();
  assert.equal(
    await page
      .getByRole("button", { name: "Comprobar comprensión", exact: true })
      .count(),
    0,
  );
  assert.equal(
    await page.getByRole("button", { name: "1 · Concepto" }).count(),
    0,
  );
  check("Comprensión y pistas no revelan respuestas antes de solicitarlas");
  const opened = context.waitForEvent("page");
  await page
    .getByRole("button", { name: /Abrir la tienda de práctica/ })
    .click();
  const store = await opened;
  await store.locator('[data-product="1"]').waitFor();
  await store.goto(lab.store + "/producto?id=2");
  await store.locator('[data-product="2"]').waitFor();
  await page.bringToFront();
  await page.locator(".observation-reaction.ready").waitFor({ timeout: 6000 });
  await page.getByRole("button", { name: "Pasarle la ficha a Sam", exact: true }).click();
  await page.locator("#case-closing .character-reaction").waitFor();
  const teacher = JSON.parse(
    await readFile("content/es/instructor/chapter-01.json", "utf8"),
  );
  const options = page.getByRole("radio");
  for (let i = 0; i < (await options.count()); i++) {
    if (
      (await options.nth(i).getAttribute("value")) !==
      (await page
        .getByLabel(teacher.understandingAnswer, { exact: true })
        .getAttribute("value"))
    ) {
      await options.nth(i).check();
      break;
    }
  }
  await page
    .getByRole("button", { name: "Comprobar comprensión", exact: true })
    .click();
  const feedback = page.locator('#step-conclusion [role="alert"]');
  await feedback.waitFor();
  assert.equal(
    (await feedback.textContent())!.includes(teacher.understandingAnswer),
    false,
  );
  const box = await feedback.boundingBox();
  assert.ok(box && box.y >= 0 && box.y < 1000);
  await shot("01-conclusion-rechazada");
  check(
    "Feedback de comprensión visible tras la reacción del equipo sin copiar la respuesta correcta",
  );
  await conclude(1);
  await page
    .getByText("Volver a abrir la tienda o repetir esta comprobación", {
      exact: true,
    })
    .click();
  const count = context.pages().length;
  const reload = store.waitForNavigation();
  await page
    .getByRole("link", { name: "Abrir tienda en otra pestaña" })
    .click();
  await reload;
  await store.locator('[data-product="1"]').waitFor();
  assert.equal(context.pages().length, count);
  check("Abrir tienda emite un acceso nuevo y reutiliza la misma pestaña");
  await page.getByRole("button", { name: "Menú y expedientes", exact: true }).click();
  await page.getByRole("button", { name: "Cuaderno", exact: true }).click();
  await page
    .getByRole("heading", { name: "Cuaderno de investigación" })
    .waitFor();
  await page.getByRole("button", { name: "Menú y expedientes", exact: true }).click();
  await page
    .locator(".chapter-list")
    .getByRole("button", { name: /La ficha equivocada/ })
    .click();
  await page
    .getByRole("heading", { name: "La ficha equivocada", exact: true })
    .waitFor();
  assert.equal(
    await page.getByText("Abriendo expediente…", { exact: true }).count(),
    0,
  );
  await page.goBack();
  await page
    .getByRole("heading", { name: "Cuaderno de investigación" })
    .waitFor();
  await page.goForward();
  await page
    .getByRole("heading", { name: "La ficha equivocada", exact: true })
    .waitFor();
  check(
    "Volver al mismo expediente no se cuelga; Atrás y Adelante recuperan cada vista",
  );
  await page
    .getByRole("button", { name: /Seguir con el hallazgo 2/ })
    .click();
  await page
    .getByRole("heading", { name: "El precio fantasma", exact: true })
    .waitFor();
  const nextStore = store.waitForNavigation();
  await page
    .getByRole("link", { name: "Abrir tienda en otra pestaña" })
    .click();
  await nextStore;
  await store.locator('[data-product="2"]').waitFor();
  assert.equal(context.pages().length, count);
  await page.locator('[data-field="productId"]').fill("99");
  await page.locator('[data-field="method"]').fill("get");
  await page
    .locator('[data-field="resource"]')
    .fill(
      lab.store.replace("http://127.0.0.1", "localhost") + "/api/products?id=2",
    );
  await page.getByRole("button", { name: "Pasarle la petición a Nico", exact: true }).click();
  await page.locator('[data-field="productId"][aria-invalid="true"]').waitFor();
  assert.equal(
    await page
      .locator('[data-field="productId"]')
      .evaluate((element) => element === document.activeElement),
    true,
  );
  await shot("02-error-campo");
  check(
    "Error por campo conserva la respuesta y lleva el foco al campo que necesita revisión",
  );
  await page.locator('[data-field="productId"]').fill("2");
  await page.getByRole("button", { name: "Pasarle la petición a Nico", exact: true }).click();
  await page.locator("#case-closing .character-reaction").waitFor();
  await conclude(2);
  check(
    "Método en minúsculas y dirección local sin protocolo conservan la validación real",
  );
  await page
    .getByRole("button", { name: /Seguir con el hallazgo 3/ })
    .click();
  await page
    .getByRole("heading", { name: "Lo que llegó de verdad", exact: true })
    .waitFor();
  const again = store.waitForNavigation();
  await page
    .getByRole("link", { name: "Abrir tienda en otra pestaña" })
    .click();
  await again;
  await store.locator('[data-product="2"]').waitFor();
  for (const [field, value] of Object.entries({
    productId: "2",
    priceCents: "2,10",
    expectedCents: "210",
    visibleCents: "2,40 €",
  }))
    await page.locator(`[data-field="${field}"]`).fill(value);
  await page.getByRole("button", { name: "Comparar precios con Nico", exact: true }).click();
  await page.locator("#case-closing .character-reaction").waitFor();
  await conclude(3);
  check(
    "Importes con coma y símbolo € funcionan desde los campos reales del navegador",
  );
  await page.getByRole("button", { name: "Menú y expedientes", exact: true }).click();
  await page.getByRole("button", { name: "Cuaderno", exact: true }).click();
  await page
    .locator('textarea[name="expected"]')
    .fill("Creía que eran iguales.");
  await page
    .locator('textarea[name="observed"]')
    .fill("Nota que voy a revisar.");
  await page.getByRole("button", { name: "Guardar nota", exact: true }).click();
  await page.getByText("Nota guardada.", { exact: true }).waitFor();
  await page.getByRole("button", { name: "Editar nota", exact: true }).click();
  const edit = page.locator("article").filter({
    has: page.getByRole("button", { name: "Guardar cambios", exact: true }),
  });
  await edit
    .locator('textarea[name="observed"]')
    .fill("Nota revisada con una prueba.");
  await edit.locator('select[name="kind"]').selectOption("observed");
  await edit
    .getByRole("button", { name: "Guardar cambios", exact: true })
    .click();
  await page
    .getByText("Nota revisada con una prueba.", { exact: false })
    .waitFor();
  await page.getByLabel("Buscar en el cuaderno").fill("Nota revisada");
  assert.equal(await page.locator("article.panel").count(), 1);
  check("Cuaderno permite editar, reclasificar y buscar una nota");
  await page.getByRole("button", { name: "Menú y expedientes", exact: true }).click();
  await page
    .getByRole("button", { name: "Buzón de casos", exact: true })
    .click();
  await page.setViewportSize({ width: 375, height: 812 });
  await page
    .getByRole("heading", { name: "Lo que llegó de verdad", exact: true })
    .waitFor();
  await page.evaluate(() => scrollTo(0, 0));
  const title = await page
    .getByRole("heading", { name: "Lo que llegó de verdad", exact: true })
    .boundingBox();
  assert.ok(title && title.y < 360);
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await shot("03-movil");
  const axe = await new AxeBuilder({ page }).analyze();
  assert.deepEqual(
    axe.violations.map((v) => ({
      id: v.id,
      targets: v.nodes.map((n) => n.target),
    })),
    [],
  );
  check(
    "Móvil 375 px: título al principio, menú compacto, sin desbordamiento ni infracciones axe detectadas",
  );
  await page
    .getByRole("button", { name: "Menú y expedientes", exact: true })
    .click();
  await page.getByRole("button", { name: "Cuaderno", exact: true }).click();
  await page
    .getByRole("heading", { name: "Cuaderno de investigación" })
    .waitFor();
  check("El menú móvil abre las vistas y se vuelve a plegar");
  await page
    .getByRole("button", { name: "Menú y expedientes", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Guardar y recuperar", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Crear una campaña nueva", exact: true })
    .click();
  await page
    .getByText("Campaña nueva creada. La anterior queda archivada.", {
      exact: true,
    })
    .waitFor();
  await page.goBack();
  await page
    .getByRole("heading", { name: "Cuaderno de investigación" })
    .waitFor();
  await page.goBack();
  await page
    .getByRole("heading", { name: "La ficha equivocada", exact: true })
    .waitFor();
  check(
    "El historial de otra campaña no deja bloqueado el acceso a un capítulo todavía cerrado",
  );
  assert.deepEqual(report.errors, []);
  report.passed = true;
} catch (error) {
  report.failure = error instanceof Error ? error.stack : String(error);
  console.error(error);
  await shot("fallo").catch(() => {});
  process.exitCode = 1;
} finally {
  await writeFile(
    `${directory}/report.json`,
    JSON.stringify(report, null, 2) + "\n",
  );
  await browser.close();
  await lab.stop();
}
