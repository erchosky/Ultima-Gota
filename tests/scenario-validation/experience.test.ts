import { before, after, test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { resolve } from "node:path";
import { startLab, makeClient } from "../support/lab.ts";
import {
  prepare,
  finish,
  evidence,
  answerFor,
} from "../support/complete-act-one.ts";
let lab: Awaited<ReturnType<typeof startLab>>;
before(async () => {
  lab = await startLab();
});
after(async () => {
  await lab.stop();
});
async function chapterTwo(c: ReturnType<typeof makeClient>) {
  await c.init();
  const s = await prepare(c, lab.store, 1);
  await s.request("/api/products?id=1");
  await s.request("/api/products?id=2");
  await finish(c, 1, { productId: 2, name: "  pera DEL huerto  " });
}

test("Normaliza nombres, métodos y direcciones locales sin aceptar recursos ni hosts ajenos", async () => {
  const c = makeClient(lab.classroom);
  await chapterTwo(c);
  const s = await prepare(c, lab.store, 2);
  await s.request("/api/products?id=2");
  const fields = {
    productId: 2,
    method: " get ",
    resource:
      lab.store.replace("http://127.0.0.1", "localhost") +
      "/api/products/?id=2",
  };
  assert.equal(
    (await c.request("/api/chapters/2/evidence", evidence(fields))).status,
    200,
  );
  const wrong = await c.request(
    "/api/chapters/2/evidence",
    evidence({
      ...fields,
      method: "POST",
      resource: lab.store + "/api/catalog",
    }),
  );
  assert.equal(wrong.status, 400);
  assert.deepEqual(Object.keys(wrong.data.fields).sort(), [
    "method",
    "resource",
  ]);
  assert.match(wrong.data.fields.resource, /catálogo/);
  for (const resource of [
    "http://example.com/api/products?id=2",
    lab.store + "/api/products?id=1",
    lab.store + "/api/products?id=2&extra=1",
  ])
    assert.equal(
      (
        await c.request(
          "/api/chapters/2/evidence",
          evidence({ ...fields, resource }),
        )
      ).status,
      400,
    );
});
test("Importes con coma, punto o euros se contrastan con las tres fuentes reales", async () => {
  const c = makeClient(lab.classroom);
  await chapterTwo(c);
  const s = await prepare(c, lab.store, 2);
  await s.request("/api/products?id=2");
  await finish(c, 2, {
    productId: 2,
    method: "get",
    resource: lab.store + "/api/products?id=2",
  });
  const store = await prepare(c, lab.store, 3);
  await store.request("/api/products?id=2");
  for (const value of ["2,10", "2.10", "2,10 €", "210"])
    assert.equal(
      (
        await c.request(
          "/api/chapters/3/evidence",
          evidence({
            productId: 2,
            priceCents: value,
            expectedCents: "2,10 €",
            visibleCents: "2,40",
          }),
        )
      ).status,
      200,
      value,
    );
  const bad = await c.request(
    "/api/chapters/3/evidence",
    evidence({
      productId: 2,
      priceCents: "240",
      expectedCents: "210",
      visibleCents: "240",
    }),
  );
  assert.equal(bad.status, 400);
  assert.ok(bad.data.fields.priceCents);
});
test("Revisitar un expediente conserva la ejecución de los demás; reiniciar el mismo invalida su copia anterior", async () => {
  const c = makeClient(lab.classroom);
  await chapterTwo(c);
  const current = await prepare(c, lab.store, 2);
  await current.request("/api/products?id=2");
  const previous = await prepare(c, lab.store, 1);
  assert.equal((await current.request("/api/products?id=2")).status, 200);
  await prepare(c, lab.store, 1);
  assert.equal((await previous.request("/api/products?id=1")).status, 409);
  assert.equal((await current.request("/api/products?id=2")).status, 200);
});
test("Las opciones mantienen sus ids al recargar, cambian entre campañas y no revelan la respuesta al fallar", async () => {
  const c = makeClient(lab.classroom);
  await c.init();
  const s = await prepare(c, lab.store, 1);
  await s.request("/api/products?id=1");
  await s.request("/api/products?id=2");
  await c.request(
    "/api/chapters/1/evidence",
    evidence({ productId: 2, name: "Pera del huerto" }),
  );
  const first = (await c.request("/api/chapters/1")).data;
  assert.deepEqual(
    (await c.request("/api/chapters/1")).data.choices,
    first.choices,
  );
  const answer = await answerFor(c, 1),
    correct = first.choices.find((choice: any) => choice.id === answer),
    wrong = first.choices.find((choice: any) => choice.id !== answer);
  const failure = await c.request("/api/chapters/1/understanding", {
    answer: wrong.id,
  });
  assert.equal(failure.status, 400);
  assert.equal(failure.data.error.includes(correct.text), false);
  assert.equal(
    (await c.request("/api/chapters/1/understanding", { answer: "c" })).status,
    400,
  );
  const other = makeClient(lab.classroom);
  await other.init();
  const next = (await other.request("/api/chapters/1")).data;
  assert.notDeepEqual(
    next.choices.map((choice: any) => choice.id),
    first.choices.map((choice: any) => choice.id),
  );
});
test("Accesos caducados y host equivocado tienen recuperación HTML; las APIs conservan sus rechazos JSON", async () => {
  const c = makeClient(lab.classroom);
  await c.init();
  const setup = await c.request("/api/chapters/1/start", {
    prediction: "Espero poder abrir la copia cuando termine de leer.",
  });
  const db = new DatabaseSync(resolve(lab.directory, "store/store.sqlite"));
  db.prepare("UPDATE tickets SET expires=0").run();
  db.close();
  const expired = await fetch(setup.data.launchUrl, {
    headers: { Accept: "text/html" },
  });
  assert.equal(expired.status, 409);
  assert.match(expired.headers.get("content-type") ?? "", /text\/html/);
  assert.match(await expired.text(), /Volver al escritorio/);
  const oldApi = await fetch(setup.data.launchUrl);
  assert.equal(oldApi.status, 409);
  assert.match(oldApi.headers.get("content-type") ?? "", /application\/json/);
  const wrongOrigin = lab.classroom.replace("localhost", "127.0.0.1");
  const host = await fetch(wrongOrigin, { headers: { Accept: "text/html" },redirect:"manual" });
  assert.equal(host.status, 302);
  assert.equal(host.headers.get("location"),lab.classroom+"/");
  const api = await fetch(wrongOrigin + "/api/state");
  assert.equal(api.status, 403);
  assert.match(api.headers.get("content-type") ?? "", /application\/json/);
  const fresh = await c.request("/api/chapters/1/open-store");
  assert.equal(fresh.status, 302);
  assert.notEqual(fresh.headers.get("location"), setup.data.launchUrl);
  for (const path of ["/expediente/1", "/cuaderno", "/guardar"])
    assert.equal((await c.request(path)).status, 200);
});
test("Notas editables y eliminables solo por su campaña propietaria", async () => {
  const c = makeClient(lab.classroom);
  await c.init();
  await c.request("/api/notes", {
    chapter: 1,
    kind: "hypothesis",
    expected: "Espero conservar una nota.",
    observed: "Todavía no lo he comprobado.",
  });
  const note = (await c.request("/api/state")).data.campaign.notes[0];
  const other = makeClient(lab.classroom);
  await other.init();
  assert.equal(
    (await other.request(`/api/notes/${note.id}/delete`, {})).status,
    404,
  );
  assert.equal(
    (await other.request(`/api/notes/${note.id}/update`, note)).status,
    404,
  );
  assert.equal(
    (
      await c.request(`/api/notes/${note.id}/update`, {
        kind: "observed",
        expected: note.expected,
        observed: "He comprobado la respuesta y puedo reclasificarla.",
      })
    ).status,
    200,
  );
  assert.equal(
    (await c.request("/api/state")).data.campaign.notes[0].kind,
    "observed",
  );
  assert.equal(
    (await c.request(`/api/notes/${note.id}/delete`, {})).status,
    200,
  );
  assert.equal((await c.request("/api/state")).data.campaign.notes.length, 0);
});
