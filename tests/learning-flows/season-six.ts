import assert from "node:assert/strict";
import { chromium } from "playwright";
import AxeBuilder from "@axe-core/playwright";
import { mkdir, writeFile, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { startLab } from "../support/lab.ts";
import { exerciseSix } from "../support/season-six.ts";
import type { Action } from "../../services/guardia/lab.ts";

const lab = await startLab(), browser = await chromium.launch(), dir = "output/temporada-6/ui";
await mkdir(dir, { recursive: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } }), page = await context.newPage();
const errors: string[] = [], checks: string[] = [];
page.on("pageerror", e => errors.push(e.message));
page.on("console", m => { if (m.type() === "error") errors.push(m.text()); });
const record = (s: string) => { checks.push(s); console.log("✓ " + s); };
let level = 1;
async function send(a: Action) {
  // Cada acción atraviesa un control visible, nunca se llama directamente a la API para resolver.
  if (a.kind === "view") {
    await page.locator("#guard-account").selectOption(a.view.account);
    await page.locator("#guard-source").selectOption(a.view.source);
    await page.locator("#guard-text").fill(a.view.text);
    await page.locator("#guard-days").selectOption(String(a.view.days));
    await page.locator("#guard-group").selectOption(a.view.group);
    await page.locator("#guard-normalize").setChecked(a.view.normalize);
    const count = await page.locator("[data-remove-hide]").count();
    for (let i = 0; i < count; i++) {
      await page.locator(".guardia-hide > summary").click();
      const response = page.waitForResponse(r => r.url().endsWith(`/api/season6/levels/${level}/action`) && r.request().method() === "POST");
      await page.locator("[data-remove-hide]").first().click(); await response;
      await page.waitForFunction("document.querySelector('.guardia-tool')?.getAttribute('aria-busy') === 'false'");
      // Abrir solo si está cerrado, para no alternarlo en el siguiente bucle.
      if (i + 1 < count) await page.locator(".guardia-hide > summary").click();
    }
    if (a.view.hide.length) {
      if (!(await page.locator(".guardia-hide").getAttribute("open") !== null)) await page.locator(".guardia-hide > summary").click();
      for (const rule of a.view.hide) {
        await page.locator("#guard-hide-field").selectOption(rule.field);
        await page.locator("#guard-hide-value").selectOption(rule.value);
        const response = page.waitForResponse(r => r.url().endsWith(`/api/season6/levels/${level}/action`) && r.request().method() === "POST");
        await page.getByRole("button", { name: "Apartar coincidencias", exact: true }).click(); await response;
        await page.waitForFunction("document.querySelector('.guardia-tool')?.getAttribute('aria-busy') === 'false'");
      }
    }
  }
  if (a.kind === "answer") {
    for (const row of await page.locator(".guardia-evidence select").all()) {
      const id = (await row.getAttribute("id"))!.slice("guard-answer-".length);
      await row.selectOption(a.answers[id] ?? "");
    }
    for (const checkbox of await page.locator(".guardia-evidence input[type=checkbox]").all()) {
      const id = (await checkbox.getAttribute("data-answer"))!, value = (await checkbox.getAttribute("value"))!;
      await checkbox.setChecked((a.answers[id] ?? "").split(",").includes(value));
    }
  }
  if (a.kind === "measure" && a.on) {
    for (const [id, value] of Object.entries(a.values ?? {})) await page.locator(`#guard-measure-${a.id}-${id}`).selectOption(value);
  }
  const response = page.waitForResponse(r => r.url().endsWith(`/api/season6/levels/${level}/action`) && r.request().method() === "POST");
  if (a.kind === "view") await page.getByRole("button", { name: "Aplicar filtros", exact: true }).click();
  if (a.kind === "open") {
    if (a.what === "event") await page.locator(`[data-open-event="${a.id}"]`).click();
    else await page.locator(`[data-open-paper="${a.id}"]`).click();
  }
  if (a.kind === "answer") await page.getByRole("button", { name: "Contrastar el encargo", exact: true }).click();
  if (a.kind === "measure") await page.locator(`[data-measure="${a.id}"]`).getByRole("button", { name: a.on ? "Aplicar medida" : "Deshacer medida", exact: true }).click();
  if (a.kind === "run") await page.locator(`[data-run="${a.id}"]`).click();
  const r = await response, data = await r.json();
  assert.equal(r.status(), 200, JSON.stringify(data));
  await page.waitForFunction("document.querySelector('.guardia-tool')?.getAttribute('aria-busy') === 'false'");
  return data;
}
try {
  await page.goto(lab.classroom + "/guardia");
  await page.getByRole("heading", { name: "El primer turno", exact: true }).waitFor();
  await page.screenshot({ path: dir + "/01-inicio.png" });
  for (level = 1; level <= 22; level++) {
    if (level === 1) {
      await page.getByRole("button", { name: "Preguntar a quien estaba allí", exact: true }).click();
      await page.getByText("Irene · lo que vivió", { exact: false }).waitFor();
    }
    if (level === 12) {
      await send({ kind: "run", id: "enviar-sin-firma" });
      await page.reload();
      await page.locator("[data-guard-output]").filter({ hasText: "ACEPTADO" }).waitFor();
      record("Recarga a mitad de investigación conserva el aviso de prueba y la observación");
    }
    if (level === 15) {
      const data = await send({ kind: "view", view: { account: "", source: "", text: "", days: 3, normalize: false, group: "origin", hide: [] } });
      const ip = data.desk.visor.events.find((e: any) => e.account === "tere" && e.action === "inicio de sesión" && e.result === "correcto").origin;
      await send({ kind: "measure", id: "bloquear-rango", on: true, values: { rango: ip.split(".").slice(0, 3).join(".") + ".0/24" } });
      const failed = await send({ kind: "run", id: "tienda" });
      assert.match(failed.output, /ROJO.*Tere/); assert.equal(failed.level.completed, false);
      await page.locator(".guardia-state").scrollIntoViewIfNeeded(); await page.screenshot({ path: dir + "/15-bloqueo-ancho.png" });
      await send({ kind: "measure", id: "bloquear-rango", on: false });
      record("Bloquear de más deja fuera a Tere; deshacer permite comprobar otra medida");
    }
    await exerciseSix(level, { send });
    await page.getByRole("heading", { name: "Nivel resuelto", exact: true }).waitFor();
    const state = JSON.parse(await page.evaluate("window.render_game_to_text()"));
    assert.equal(state.season, 6); assert.equal(state.level, level); assert.equal(state.completed, true);
    if ([1, 5, 11, 14, 18, 19, 21, 22].includes(level)) {
      await page.locator(level === 11 ? ".guardia-papers" : level === 18 ? ".guardia-recovery" : level === 19 || level === 22 ? ".guardia-measures" : ".guardia-visor").scrollIntoViewIfNeeded();
      await page.screenshot({ path: `${dir}/${String(level).padStart(2, "0")}-jugado.png` });
    }
    if ([1, 5, 11, 18, 22].includes(level)) {
      const axe = await new AxeBuilder({ page }).analyze();
      assert.deepEqual(axe.violations.map(v => ({ id: v.id, nodes: v.nodes.map(n => n.target) })), [], `axe T6-${level}`);
    }
    if ([5, 11, 18, 22].includes(level)) {
      await page.setViewportSize({ width: 375, height: 812 });
      assert.ok(await page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1"), `sin desbordamiento móvil ${level}`);
      await page.locator(".guardia-state").scrollIntoViewIfNeeded(); await page.screenshot({ path: `${dir}/${level}-movil.png` });
      await page.locator(level === 11 ? ".guardia-papers" : level === 18 ? ".guardia-recovery" : ".guardia-visor").scrollIntoViewIfNeeded();
      await page.screenshot({ path: `${dir}/${level}-herramienta-movil.png` });
      await page.setViewportSize({ width: 1440, height: 1000 });
    }
    if (level === 22) {
      await send({ kind: "measure", id: "lector-dani", on: true, values: { decision: "retirar" } });
      const other = await send({ kind: "run", id: "tienda" }); assert.match(other.output, /lo mantiene Sam/);
      await page.locator("#level-closing .act-closing").scrollIntoViewIfNeeded();
      await page.screenshot({ path: dir + "/22-cierre.png" });
      await page.locator(".common-notes summary").click();
      await page.locator(".common-notes").getByLabel("Qué he visto o hecho",{exact:true}).fill("Los dos hechos están probados. Decidí los accesos por lo que abren.");
      await page.getByRole("button", { name: "Guardar notas", exact: true }).click();
      await page.getByText("Notas guardadas. Puedes cambiarlas cuando quieras.", { exact: true }).waitFor();
    }
    record(`T6-${level}: encargo completo por la interfaz, con sus pruebas y cierre`);
    if (level < 22) await page.getByRole("button", { name: /Abrir el siguiente nivel →|Empezar el siguiente acto →/ }).click();
  }
  await page.reload();
  await page.getByRole("heading", { name: "Nivel resuelto", exact: true }).waitFor();
  assert.equal(new URL(page.url()).pathname, "/guardia/22");
  await page.getByRole("button", { name: "Cuaderno de campo (22)", exact: true }).click();
  await page.getByRole("region", { name: "Cuaderno de campo", exact: true }).getByText("Los dos hechos están probados", { exact: false }).waitFor();
  record("Enlace directo, recarga y cuaderno conservan las veintidós misiones");
  const temporary = await mkdtemp(join(tmpdir(), "ug-game-client-"));
  try {
    const loader = join(temporary, "loader.mjs"), playwright = pathToFileURL(resolve("node_modules/playwright/index.mjs")).href;
    await writeFile(loader, `export async function resolve(s,c,n){if(s==='playwright')return {url:${JSON.stringify(playwright)},shortCircuit:true};return n(s,c);}`);
    await promisify(execFile)(process.execPath, ["--experimental-loader", loader, "/Users/erchosky/.codex/skills/develop-web-game/scripts/web_game_playwright_client.js", "--url", lab.classroom + "/guardia", "--click-selector", "button.howto-toggle", "--actions-json", '{"steps":[{"buttons":[],"frames":2}]}', "--iterations", "1", "--screenshot-dir", resolve(dir, "skill")], { timeout: 30000 });
    record("Cliente de la skill captura pantalla y render_game_to_text en otra partida");
  } finally { await rm(temporary, { recursive: true, force: true }); }
  assert.deepEqual(errors, []);
  await writeFile(dir + "/report.json", JSON.stringify({ passed: true, checks, errors }, null, 2));
} catch (e) {
  await page.screenshot({ path: dir + "/fallo.png" });
  await writeFile(dir + "/report.json", JSON.stringify({ passed: false, checks, errors, failure: String(e) }, null, 2));
  throw e;
} finally { await browser.close(); await lab.stop(); }
