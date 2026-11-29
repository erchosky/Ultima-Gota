import { before, after, test } from "node:test";
import assert from "node:assert/strict";
import { createServer, request as httpRequest } from "node:http";
import { mkdtemp, writeFile, rm, readFile, readdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { VerificationBrowserPool } from "../../services/scenario-runner/browser-pool.ts";
import { contentFile } from "../../shared/content-cache.ts";
import { makeClient, startLab } from "../support/lab.ts";
let lab: Awaited<ReturnType<typeof startLab>>;
before(async () => {
  lab = await startLab();
});
after(async () => {
  await lab.stop();
});
test("La carga agrupada conserva campaña, capítulo, pistas y permisos sin filtrar el siguiente expediente", async () => {
  const c = makeClient(lab.classroom),
    first = await c.request("/api/workspace");
  assert.equal(first.status, 200);
  assert.ok(first.data.state.csrf);
  assert.equal(first.data.chapter.number, 1);
  assert.deepEqual(first.data.chapter.guidedSteps, []);
  assert.equal(first.data.state.studyEnabled, false);
  assert.equal(first.headers.get("cache-control"), "no-store");
  const same = (await c.request("/api/state")).data;
  assert.equal(first.data.state.campaign.id, same.campaign.id);
  assert.deepEqual(first.data.state.campaign, same.campaign);
  const locked = await c.request("/api/workspace?chapter=20");
  assert.equal(locked.status, 200);
  assert.equal(locked.data.chapter.number, 1);
  assert.equal(locked.data.chapter.actScene, undefined);
  assert.equal((await c.request("/api/chapters/20")).status, 403);
  assert.equal((await c.request("/api/workspace?chapter=no")).status, 400);
  const wrongHost = await new Promise<number>((resolve, reject) => {
    const req = httpRequest(
      lab.classroom + "/api/workspace",
      { headers: { Host: "other.invalid" } },
      (res) => {
        res.resume();
        resolve(res.statusCode!);
      },
    );
    req.on("error", reject);
    req.end();
  });
  assert.equal(wrongHost, 403);
  assert.equal(
    (await c.request("/api/chapters/1/hints", { level: 1 })).status,
    200,
  );
  const updated = (await c.request("/api/workspace")).data;
  assert.deepEqual(updated.chapter.entry.hints, [1]);
  assert.deepEqual(updated.chapter.guidedSteps, []);
  const other = makeClient(lab.classroom);
  assert.notEqual(
    (await other.request("/api/workspace")).data.state.campaign.id,
    first.data.state.campaign.id,
  );
});
test("Solo se cachean los archivos compilados con hash; APIs y scripts de práctica conservan no-store", async () => {
  for (const [origin, dir] of [
    [lab.classroom, "dist/classroom/assets"],
    [lab.store, "dist/storefront/assets"],
  ]) {
    const filename = (await readdir(dir)).find((n) => n.endsWith(".js"))!,
      c = makeClient(origin),
      asset = await c.request("/assets/" + filename);
    assert.equal(asset.status, 200);
    assert.match(asset.headers.get("cache-control")!, /immutable/);
    const html = await c.request("/");
    assert.equal(html.headers.get("cache-control"), "no-store");
  }
  const shop = makeClient(lab.store);
  for (const path of [
    "/api/context",
    "/assets/verano-demo.js",
    "/assets/mensaje-leccion.js",
  ])
    assert.equal(
      (await shop.request(path)).headers.get("cache-control"),
      "no-store",
    );
});
test("La caché de contenido es inmutable y refleja cambios de fichero sin cachear progreso", async () => {
  const dir = await mkdtemp(join(tmpdir(), "ug-content-cache-")),
    file = join(dir, "copy.json");
  try {
    await writeFile(
      file,
      JSON.stringify({ entry: { text: "Primera versión" } }),
    );
    const initial = contentFile<any>(file);
    assert.ok(Object.isFrozen(initial.entry));
    assert.throws(() => {
      initial.entry.text = "Alterado";
    }, TypeError);
    assert.equal(contentFile(file), initial);
    await writeFile(
      file,
      JSON.stringify({ entry: { text: "Segunda versión del texto" } }),
    );
    assert.equal(
      contentFile<any>(file).entry.text,
      "Segunda versión del texto",
    );
    await writeFile(file, "{invalid");
    assert.throws(() => contentFile(file));
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
test("El evaluador comparte proceso, conserva contextos vacíos y limita las verificaciones simultáneas", async () => {
  const server = createServer((_req, res) =>
    res.end("<!doctype html><title>Prueba local</title>"),
  );
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  const origin = "http://127.0.0.1:" + (server.address() as any).port,
    pool = new VerificationBrowserPool(2, 30_000);
  try {
    const first = await pool.acquire(origin),
      second = await pool.acquire(origin);
    assert.equal(pool.stats().launches, 1);
    assert.notEqual(first.context, second.context);
    await first.context.addCookies([
      { name: "proof", value: "first", url: origin },
    ]);
    assert.equal((await second.context.cookies()).length, 0);
    const a = await first.context.newPage();
    await a.goto(origin);
    await a.evaluate(() => localStorage.setItem("proof", "first"));
    const b = await second.context.newPage();
    await b.goto(origin);
    assert.equal(await b.evaluate(() => localStorage.getItem("proof")), null);
    const thirdPromise = pool.acquire(origin);
    await new Promise<void>((r) => setImmediate(r));
    assert.equal(pool.stats().active, 2);
    assert.equal(pool.stats().waiting, 1);
    await first.release();
    const third = await thirdPromise;
    assert.notEqual(third.context, first.context);
    assert.equal((await third.context.cookies()).length, 0);
    const denied = await third.context.newPage();
    await assert.rejects(denied.goto(lab.store + "/health"));
    assert.equal(pool.stats().launches, 1);
    await third.release();
    await second.release();
    await third.release();
    assert.equal(pool.stats().active, 0);
  } finally {
    await pool.close();
    await new Promise<void>((r) => server.close(() => r()));
  }
});
test("El evaluador recupera el proceso cerrado y libera el navegador cuando queda inactivo", async () => {
  const pool = new VerificationBrowserPool(1, 30);
  try {
    const first = await pool.acquire(lab.store);
    await first.context.browser()!.close();
    await first.release();
    const second = await pool.acquire(lab.store);
    assert.equal(pool.stats().launches, 2);
    await second.release();
    await new Promise((r) => setTimeout(r, 80));
    assert.equal(pool.stats().connected, false);
    const third = await pool.acquire(lab.store);
    assert.equal(pool.stats().launches, 3);
    await third.release();
  } finally {
    await pool.close();
  }
  await assert.rejects(pool.acquire(lab.store));
});
