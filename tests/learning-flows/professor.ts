import { chromium } from "playwright";
import AxeBuilder from "@axe-core/playwright";
import assert from "node:assert/strict";
import { writeFile, mkdir } from "node:fs/promises";
import { makeClient, startLab } from "../support/lab.ts";
import { prepare, evidence } from "../support/complete-act-one.ts";
const dir = process.env.UG_TEST_OUTPUT ?? "output/aprendizaje-temporada-1";
await mkdir(dir, { recursive: true });
const lab = await startLab(),
  browser = await chromium.launch(),
  errors: string[] = [],
  checks: string[] = [];
try {
  const teacherContext = await browser.newContext({
      viewport: { width: 1440, height: 1000 },
    }),
    pupilContext = await browser.newContext({
      viewport: { width: 1440, height: 1000 },
    });
  for (const context of [teacherContext, pupilContext])
    context.on("page", (p) => {
      p.on("pageerror", (e) => errors.push(e.message));
    });
  const teacher = await teacherContext.newPage();
  await teacher.goto(lab.classroom + "/profesor");
  await teacher
    .getByLabel("Código local de profesor")
    .fill("DEMO-professor-test-code");
  await teacher
    .getByRole("button", { name: "Entrar en modo profesor", exact: true })
    .click();
  await teacher
    .getByRole("heading", { name: "Grupos y seguimiento" })
    .waitFor();
  await teacher.getByLabel("Nombre del grupo").fill("Piloto principiantes");
  await teacher
    .getByRole("button", { name: "Crear grupo", exact: true })
    .click();
  const code = await teacher.locator("[data-group-code]").textContent();
  assert.ok(code);
  checks.push("Profesor crea grupo e invitación en pantalla");
  const c = makeClient(lab.classroom);
  await c.init();
  await c.request("/api/profile", { alias: "Aprendiz piloto" });
  const [name, value] = c.cookie.split("=");
  await pupilContext.addCookies([
    {
      name,
      value,
      domain: "localhost",
      path: "/",
      httpOnly: true,
      sameSite: "Strict",
    },
  ]);
  const pupil = await pupilContext.newPage();
  await pupil.goto(lab.classroom + "/guardar");
  await pupil.getByLabel("Código de grupo", { exact: true }).fill(code!);
  await pupil
    .getByLabel(
      "Quiero compartir mi progreso y mis explicaciones con este profesor.",
    )
    .check();
  await pupil.getByRole("button", { name: "Unirme al grupo" }).click();
  await pupil
    .getByText(
      "Te has unido al grupo. El profesor puede revisar tu progreso y tus explicaciones.",
      { exact: true },
    )
    .waitFor();
  await pupil.screenshot({
    path: dir + "/registro-alumno.png",
    fullPage: false,
  });
  checks.push(
    "Alumno acepta incorporación y registro desde su perfil separado",
  );
  const s = await prepare(c, lab.store, 1);
  await s.request("/api/products?id=1");
  await s.request("/api/products?id=2");
  assert.equal(
    (
      await c.request(
        "/api/chapters/1/evidence",
        evidence({ productId: 2, name: "Pera del huerto" }),
      )
    ).status,
    200,
  );
  await pupil.getByRole("button", { name: "Menú y expedientes", exact: true }).click();
  await pupil.getByRole("button", { name: /La ficha equivocada/ }).click();
  await pupil
    .getByRole("button", { name: "Necesito ayuda", exact: true })
    .click();
  await pupil.getByText(/Puedes pedir una pista/).waitFor();
  const second = makeClient(lab.classroom);
  await second.init();
  await second.request("/api/profile", { alias: "Aprendiz B" });
  await second.request("/api/groups/join", { code, consent: true });
  for (const season of [2,3,4,5,6]) {
    assert.equal((await c.request(`/api/season${season}/levels/1/hint`,{})).status,200);
    assert.equal((await c.request('/api/study/event',{season,chapter:1,kind:'stuck'})).status,200);
  }
  await teacher.getByRole("button", { name: "Actualizar progreso" }).click();
  await teacher.getByRole("button", { name: "Revisar Aprendiz B" }).waitFor();
  const pupilRow=teacher.locator('tr').filter({has:teacher.getByRole('button',{name:'Revisar Aprendiz piloto',exact:true})});
  for(const season of [2,3,4,5,6]) {
    const tracking=pupilRow.locator('details').filter({has:teacher.getByText(`T${season}: 0 misiones`,{exact:true})});
    await tracking.locator('summary').click();
    await tracking.getByText(/Nivel 1 · en curso · ayudas 1 · acciones .* · atascos 1/).waitFor();
    await tracking.locator('summary').click();
  }
  checks.push('Seguimiento de T2–T6 visible por temporada, con ayudas y atasco explícito sin valorar comprensión');
  await teacher
    .getByRole("button", { name: "Revisar Aprendiz piloto" })
    .click();
  await teacher
    .getByRole("heading", {
      name: "Aprendiz piloto · Expediente 1",
      exact: true,
    })
    .waitFor();
  for (const title of ["Prueba concreta", "Razonamiento", "Límites"])
    await teacher.getByLabel(title, { exact: true }).selectOption("2");
  await teacher
    .getByLabel("Comentario del profesor")
    .fill(
      "Buena observación. Explica por qué una ficha pública no acredita acceso a datos privados.",
    );
  await teacher
    .getByRole("button", { name: "Guardar rúbrica", exact: true })
    .click();
  await teacher
    .getByText(
      "Rúbrica guardada. Es una valoración del profesor sobre esta evidencia.",
      { exact: true },
    )
    .waitFor();
  await teacher.locator(".teacher-work").scrollIntoViewIfNeeded();
  await teacher.screenshot({
    path: dir + "/profesor-rubrica.png",
    fullPage: false,
  });
  checks.push(
    "Profesor ve dos alumnos, consulta la prueba y el atasco y guarda una rúbrica parcial",
  );
  const downloadPromise = teacher.waitForEvent("download");
  await teacher
    .getByRole("link", { name: "Exportar CSV", exact: true })
    .click();
  const download = await downloadPromise;
  await download.saveAs(dir + "/grupo-prueba.csv");
  const exported = (await c.request("/api/study/export")).data;
  assert.match(exported.feedback[0].feedback, /Buena observación/);
  assert.equal(exported.feedback[0].scores.transfer, null);
  assert.ok(exported.events.some((e: any) => e.kind === "stuck"));
  checks.push("CSV descargable y comentario accesible al alumno");
  const axe = await new AxeBuilder({ page: teacher }).analyze();
  assert.deepEqual(
    axe.violations.map((v) => ({
      id: v.id,
      targets: v.nodes.map((n) => n.target),
    })),
    [],
  );
  await teacher.setViewportSize({ width: 390, height: 844 });
  assert.ok(
    await teacher.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await teacher.screenshot({
    path: dir + "/profesor-movil.png",
    fullPage: false,
  });
  checks.push(
    "Mesa del profesor sin violaciones axe y sin desbordamiento en 390 px",
  );
  assert.deepEqual(errors, []);
  await writeFile(
    dir + "/profesor-browser.json",
    JSON.stringify(
      {
        passed: true,
        checks,
        errors,
        limitations: [
          "Perfiles automatizados de prueba. No equivale a sesiones con principiantes reales.",
        ],
      },
      null,
      2,
    ),
  );
  console.log(checks.join("\n"));
} catch (e) {
  for (const context of browser.contexts())
    for (const p of context.pages())
      await p
        .screenshot({
          path:
            dir +
            "/fallo-" +
            (p.url().includes("profesor") ? "profesor" : "alumno") +
            ".png",
          fullPage: true,
        })
        .catch(() => {});
  await writeFile(
    dir + "/profesor-browser.json",
    JSON.stringify(
      { passed: false, checks, errors, failure: String(e) },
      null,
      2,
    ),
  );
  throw e;
} finally {
  await browser.close();
  await lab.stop();
}
