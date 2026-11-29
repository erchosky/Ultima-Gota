import assert from "node:assert/strict";
import { chromium } from "playwright";
import AxeBuilder from "@axe-core/playwright";
import { mkdir, writeFile } from "node:fs/promises";
import { startLab, makeClient } from "../support/lab.ts";
import {
  completeActOne,
  prepare,
  evidence,
} from "../support/complete-act-one.ts";
import { toChapter as toActThree } from "../support/act-three.ts";
import { toChapter as toActFour } from "../support/act-four.ts";
import { FORMAT_SAMPLE } from "../../shared/act-four.ts";
const lab = await startLab(),
  browser = await chromium.launch(),
  context = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
  }),
  page = await context.newPage(),
  c = makeClient(lab.classroom),
  directory = process.env.UG_TEST_OUTPUT ?? "output/revision-actos-ii-iv/browser";
await mkdir(directory, { recursive: true });
const report: {
  passed: boolean;
  checks: string[];
  errors: string[];
  failure?: string;
} = { passed: false, checks: [], errors: [] };
context.on("page", (page) =>
  page.on("pageerror", (error) => report.errors.push(error.message)),
);
const check = (text: string) => {
  report.checks.push(text);
  console.log("✓", text);
};
const shot = (name: string) =>
  page.screenshot({ path: `${directory}/${name}.png`, fullPage: false });
async function launch(n: number) {
  const result = await c.request(`/api/chapters/${n}/launch`, {});
  await page.goto(result.data.launchUrl);
  await page.waitForLoadState("domcontentloaded");
}
try {
  await completeActOne(c, lab.store);
  await prepare(c, lab.store, 6);
  const [cookieName, cookieValue] = c.cookie.split("=");
  await context.addCookies([
    {
      name: cookieName,
      value: cookieValue,
      domain: "localhost",
      path: "/",
      httpOnly: true,
      sameSite: "Strict",
    },
  ]);
  await page.goto(lab.classroom + "/expediente/6");
  const secret = page.locator('[data-field="password"]');
  await secret.waitFor();
  assert.equal(await secret.getAttribute("type"), "password");
  await page
    .getByRole("button", { name: "Mostrar contraseña ficticia", exact: true })
    .click();
  assert.equal(await secret.getAttribute("type"), "text");
  await page
    .getByRole("button", { name: "Ocultar contraseña ficticia", exact: true })
    .click();
  check(
    "Contraseña de evidencia visible por elección y oculta de nuevo sin perder el campo",
  );
  await toActThree(c, lab.store, 12);
  await prepare(c, lab.store, 12);
  await launch(12);
  await page
    .getByRole("button", { name: "Entrar como demo.pera", exact: true })
    .click();
  await page.locator("[data-account-name]").waitFor();
  assert.equal(await page.locator("[data-support-access]").count(), 0);
  assert.equal(
    Object.hasOwn(
      await (await context.request.get(lab.store + "/api/me")).json(),
      "supportAccess",
    ),
    false,
  );
  check(
    "Acceso asistido crea la sesión real; el 12 no adelanta capacidades de soporte",
  );
  await page
    .getByRole("link", { name: "Mesa de peticiones", exact: true })
    .click();
  await page
    .getByLabel("Petición preparada")
    .selectOption({ label: "PATCH /api/profile" });
  const invalid = '{"notificationPreference":"weekly"}{"otro":1}';
  await page.getByLabel("Cuerpo JSON").fill(invalid);
  let writes = 0;
  const listener = (request: any) => {
    if (request.method() === "PATCH" && request.url().endsWith("/api/profile"))
      writes++;
  };
  page.on("request", listener);
  await page
    .getByRole("button", { name: "Enviar petición", exact: true })
    .click();
  await page.getByRole("alert").filter({ hasText: "JSON no válido" }).waitFor();
  assert.equal(writes, 0);
  await page
    .getByLabel("Petición preparada")
    .selectOption({ label: "GET /api/me" });
  await page
    .getByLabel("Petición preparada")
    .selectOption({ label: "PATCH /api/profile" });
  assert.equal(await page.getByLabel("Cuerpo JSON").inputValue(), invalid);
  check(
    "JSON inválido se explica antes de enviar y cada petición conserva su borrador",
  );
  await page
    .getByLabel("Cuerpo JSON")
    .fill('{"notificationPreference":"weekly"}');
  await page
    .getByRole("button", { name: "Enviar petición", exact: true })
    .click();
  await page
    .getByRole("status")
    .filter({ hasText: "Petición enviada" })
    .waitFor();
  assert.equal(writes, 1);
  await page
    .getByLabel("Dirección de API para enviar")
    .fill("https://example.invalid/api/profile");
  await page
    .getByRole("button", { name: "Enviar petición", exact: true })
    .click();
  await page
    .getByRole("alert")
    .filter({ hasText: "dentro de la tienda" })
    .waitFor();
  assert.equal(writes, 1);
  page.off("request", listener);
  await shot("12-mesa-json");
  check(
    "La dirección es editable y las peticiones ajenas al laboratorio se rechazan sin enviarse",
  );
  await toActFour(c, lab.store, 17);
  await prepare(c, lab.store, 17);
  await launch(17);
  await page
    .getByRole("button", { name: "Entrar como demo.pera", exact: true })
    .click();
  await page.locator("[data-account-name]").waitFor();
  await page.route("**/practice/frame?**", (route) =>
    route.abort("blockedbyclient"),
  );
  await page.getByRole("link", { name: "Descripciones", exact: true }).click();
  assert.equal(
    await page.getByLabel("Texto para los dos campos").inputValue(),
    FORMAT_SAMPLE,
  );
  const fallback = page.getByRole("button", {
    name: "Reintentar representación",
    exact: true,
  });
  await fallback.waitFor({ timeout: 10000 });
  const external = page.getByRole("link", {
    name: "Abrir representación aparte",
    exact: true,
  });
  assert.match((await external.getAttribute("href"))!, /^\/practice\/frame\?/);
  await page.locator(".frame-panel").scrollIntoViewIfNeeded();
  await shot("17-marco-bloqueado");
  check(
    "Un marco bloqueado avisa con recuperación y enlace aparte manteniendo sandbox",
  );
  await page.unroute("**/practice/frame?**");
  await fallback.click();
  await page.frameLocator("iframe").locator('html[data-ready="yes"]').waitFor();
  await page
    .getByRole("button", { name: "Guardar la misma entrada", exact: true })
    .click();
  await page.frameLocator("iframe").locator("#mensaje strong").waitFor();
  assert.equal(
    await page.frameLocator("iframe").locator("#literal").textContent(),
    FORMAT_SAMPLE,
  );
  assert.equal(
    await page
      .frameLocator("iframe")
      .getByRole("heading", { name: "Campo de formato" })
      .count(),
    0,
  );
  assert.equal(
    await page.locator("iframe").getAttribute("sandbox"),
    "allow-scripts",
  );
  await page.locator(".frame-panel").scrollIntoViewIfNeeded();
  await shot("17-representaciones");
  const a11y = await new AxeBuilder({ page }).analyze();
  assert.deepEqual(
    a11y.violations.map((v) => ({
      id: v.id,
      targets: v.nodes.map((n) => n.target),
    })),
    [],
  );
  check(
    "Reintentar recupera la representación; A/B no rotulan la conclusión y axe no detecta infracciones",
  );
  await toActFour(c, lab.store, 19);
  await prepare(c, lab.store, 19);
  await launch(19);
  const original = await page
    .getByLabel("Entrada del parámetro mensaje")
    .inputValue();
  await page
    .getByRole("button", { name: "Pedir muestra explicada", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Leer siguiente fragmento", exact: true })
    .waitFor();
  while (
    await page
      .getByRole("button", { name: "Leer siguiente fragmento", exact: true })
      .count()
  )
    await page
      .getByRole("button", { name: "Leer siguiente fragmento", exact: true })
      .click();
  await page
    .getByRole("button", { name: "Construir y usar muestra", exact: true })
    .click();
  await page
    .getByRole("alert")
    .filter({ hasText: "No se ha cargado" })
    .waitFor();
  assert.equal(
    await page.getByLabel("Entrada del parámetro mensaje").inputValue(),
    original,
  );
  check(
    "El constructor no entrega la muestra al pulsar sin completar sus piezas",
  );
  await page
    .getByLabel("Cuando falla la imagen se ejecuta")
    .selectOption("onerror");
  await page.getByLabel("Elemento que recibe la marca").selectOption("marca");
  await page
    .getByLabel("Dato local que escribe el manejador")
    .selectOption("dataset.demo");
  await page
    .getByRole("button", { name: "Construir y usar muestra", exact: true })
    .click();
  assert.match(
    await page.getByLabel("Entrada del parámetro mensaje").inputValue(),
    /onerror=/,
  );
  await page.getByRole("button",{name:"Construir y usar muestra",exact:true}).scrollIntoViewIfNeeded();
  await shot("19-constructor-piezas");
  await page
    .getByRole("button", {
      name: "Cargar mensaje desde la dirección",
      exact: true,
    })
    .click();
  await page
    .frameLocator("iframe")
    .locator('#marca[data-demo^="DEMO-"]')
    .waitFor({ state: "attached" });
  await page.locator(".frame-panel").scrollIntoViewIfNeeded();
  await shot("19-construccion-real");
  await page.getByRole('button',{name:'Ver fragmento público'}).click();
  await page.locator('[data-message-source]').waitFor();
  const refs = (await c.request("/api/chapters/19/requests")).data,
    ref = refs.filter((r: any) => r.kind === "message-render").at(-1).id;
  const accepted = await c.request(
    "/api/chapters/19/evidence",
    evidence({ requestRef: ref, effect: "local-mark" }),
  );
  assert.equal(accepted.status, 200, JSON.stringify(accepted.data));
  assert.equal(
    (
      await c.request(
        "/api/chapters/19/evidence",
        evidence({ requestRef: "inexistente", effect: "local-mark" }),
      )
    ).status,
    400,
  );
  check(
    "La muestra construida ejecuta la marca real y su petición sustituye copiar la carga al escritorio",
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
