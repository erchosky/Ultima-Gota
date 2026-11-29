import { chromium } from "playwright";
import assert from "node:assert/strict";
import { writeFile, mkdir } from "node:fs/promises";
import { makeClient, startLab } from "../support/lab.ts";
import { completeActTwo, login } from "../support/complete-act-two.ts";
import { prepare, evidence } from "../support/complete-act-one.ts";
const directory = process.env.UG_TEST_OUTPUT ?? "output/rendimiento";
await mkdir(directory, { recursive: true });
const lab = await startLab(),
  browser = await chromium.launch(),
  checks: string[] = [],
  errors: string[] = [];
let releaseSlow = () => {};
try {
  const c = makeClient(lab.classroom);
  await completeActTwo(c, lab.store);
  const context = await browser.newContext({
      viewport: { width: 1440, height: 1000 },
    }),
    [name, value] = c.cookie.split("=");
  await context.addCookies([
    {
      name,
      value,
      domain: "localhost",
      path: "/",
      httpOnly: true,
      sameSite: "Strict",
    },
  ]);
  const page = await context.newPage();
  page.on("pageerror", (e) => errors.push(e.message));
  const calls: string[] = [];
  page.on("request", (r) => {
    if (new URL(r.url()).pathname.startsWith("/api/"))
      calls.push(r.method() + " " + new URL(r.url()).pathname);
  });
  await page.goto(lab.classroom + "/expediente/11");
  await page
    .getByRole("heading", { name: "Repetir sin volver a empezar", exact: true })
    .waitFor();
  assert.deepEqual(calls, ["GET /api/workspace"]);
  checks.push(
    "Inicio agrupado en una sola petición y sin registro desactivado en segundo plano",
  );
  let signalSlow!: () => void;
  const slowSeen = new Promise<void>((r) => (signalSlow = r)),
    gate = new Promise<void>((r) => (releaseSlow = r));
  await page.route("**/api/workspace?chapter=1", async (route) => {
    const response = await route.fetch();
    signalSlow();
    await gate;
    await route.fulfill({ response });
  });
  await page.getByRole("button", { name: "Menú y expedientes", exact: true }).click();
  await page.locator(".act-navigation").first().locator("summary").click();
  await page.getByRole("button", { name: /La ficha equivocada/ }).click();
  await slowSeen;
  await page.getByRole("button", { name: "Menú y expedientes", exact: true }).click();
  await page.getByRole("button", { name: /El precio fantasma/ }).click();
  await page
    .getByRole("heading", { name: "El precio fantasma", exact: true })
    .waitFor();
  const oldResponse = page.waitForResponse((r) =>
    r.url().endsWith("/api/workspace?chapter=1"),
  );
  releaseSlow();
  await oldResponse;
  await page.waitForFunction(
    () => JSON.parse(window.render_game_to_text()).chapter === 2,
  );
  await page.screenshot({
    path: directory + "/navegacion-sin-respuesta-antigua.png",
    fullPage: false,
  });
  checks.push(
    "Una respuesta antigua retrasada no sustituye el expediente elegido después",
  );
  const store = await prepare(c, lab.store, 11);
  await page.goto(lab.classroom + "/expediente/11");
  await page
    .getByRole("heading", { name: "Repetir sin volver a empezar", exact: true })
    .waitFor();
  await page.locator(".observation-reaction").waitFor();
  await page.evaluate(
    "Object.defineProperty(document,'hidden',{configurable:true,value:true});document.dispatchEvent(new Event('visibilitychange'));",
  );
  const count = calls.filter(
    (v) => v === "GET /api/chapters/11/observation",
  ).length;
  await page.waitForTimeout(3250);
  assert.equal(
    calls.filter((v) => v === "GET /api/chapters/11/observation").length,
    count,
  );
  checks.push(
    "La observación viva deja de consultar cuando la pestaña está oculta",
  );
  await login(store, "Alba");
  const first = await store.request("/api/orders?id=204"),
    second = await store.request("/api/orders?id=204"),
    ref = second.headers.get("x-lab-request")!;
  const refreshed = page.waitForResponse((r) =>
    r.url().endsWith("/api/chapters/11/observation"),
  );
  await page.evaluate(
    "Object.defineProperty(document,'hidden',{configurable:true,value:false});window.dispatchEvent(new Event('focus'));",
  );
  await refreshed;
  await page
    .getByRole("button", { name: "Confirmar hallazgo con el equipo", exact: true })
    .waitFor();
  checks.push(
    "Volver al escritorio actualiza la detección viva sin esperar al siguiente intervalo",
  );
  assert.equal(
    (
      await c.request(
        "/api/chapters/11/evidence",
        evidence({
          actorName: "Alba",
          method: "GET",
          resource: lab.store + "/api/orders?id=204",
          requestOne: first.headers.get("x-lab-request"),
          requestTwo: ref,
        }),
      )
    ).status,
    200,
  );
  await page.getByRole("button", { name: "Necesito ayuda", exact: true }).click();
  const start = calls.length;
  await page
    .getByRole("button", { name: "1 · Concepto", exact: false })
    .click();
  await page.waitForFunction(
    () =>
      !(document.querySelector(".hint-button") as HTMLButtonElement)?.disabled,
  );
  const hintCalls = calls.slice(start).filter((v) => !v.endsWith("/observation"));
  assert.deepEqual(hintCalls, [
    "POST /api/chapters/11/hints",
    "GET /api/workspace",
  ]);
  checks.push(
    "Pedir pista conserva su ayuda con dos peticiones, sin volver a descargarla",
  );
  const stopped = calls.filter(
    (v) => v === "GET /api/chapters/11/observation",
  ).length;
  await page.waitForTimeout(3250);
  assert.equal(
    calls.filter((v) => v === "GET /api/chapters/11/observation").length,
    stopped,
  );
  checks.push("La consulta periódica termina al acreditar la evidencia");
  await page.screenshot({
    path: directory + "/escritorio-optimizado.png",
    fullPage: false,
  });
  assert.deepEqual(errors, []);
  await writeFile(
    directory + "/browser-performance.json",
    JSON.stringify({ passed: true, checks, errors }, null, 2),
  );
  console.log(checks.join("\n"));
} catch (error) {
  await writeFile(
    directory + "/browser-performance.json",
    JSON.stringify(
      { passed: false, checks, errors, failure: String(error) },
      null,
      2,
    ),
  );
  throw error;
} finally {
  releaseSlow();
  await browser.close();
  await lab.stop();
}
