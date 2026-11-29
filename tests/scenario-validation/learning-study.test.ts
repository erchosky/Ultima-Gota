import { before, after, test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { makeClient, startLab } from "../support/lab.ts";
import {
  completeActOne,
  prepare,
  evidence,
  answerFor,
} from "../support/complete-act-one.ts";
import { completeActThree } from "../support/complete-act-three.ts";
import { exercise, fields } from "../support/act-three.ts";
import { toChapter } from "../support/act-three.ts";
import { copyIssues, studentCopy } from "../../shared/student-content.ts";
let lab: Awaited<ReturnType<typeof startLab>>;
before(async () => {
  lab = await startLab();
});
after(async () => {
  await lab.stop();
});
const professor = async () => {
  const c = makeClient(lab.classroom);
  await c.init();
  assert.equal(
    (await c.request("/api/professor", { code: "DEMO-professor-test-code" }))
      .status,
    200,
  );
  return c;
};
test("Grupos propios, consentimiento, registro opcional y rúbrica ligada a una evidencia vigente", async () => {
  const teacher = await professor(),
    other = await professor(),
    pupil = makeClient(lab.classroom),
    outsider = makeClient(lab.classroom);
  await pupil.init();
  await outsider.init();
  assert.equal((await pupil.request("/api/professor/groups")).status, 403);
  const group = (
    await teacher.request("/api/professor/groups", { name: "Clase SMR" })
  ).data;
  assert.ok(group.code);
  assert.equal(
    (await other.request("/api/professor/groups/" + group.id)).status,
    404,
  );
  assert.equal(
    (await pupil.request("/api/groups/join", { code: group.code })).status,
    400,
  );
  assert.equal(
    (
      await pupil.request("/api/groups/join", {
        code: group.code,
        consent: true,
      })
    ).status,
    200,
  );
  assert.equal(
    (
      await outsider.request("/api/groups/join", {
        code: "INVALIDO",
        consent: true,
      })
    ).status,
    400,
  );
  await pupil.request("/api/profile", { alias: "=SUM(1,2)" });
  const store = await prepare(pupil, lab.store, 1);
  await store.request("/api/products?id=1");
  await store.request("/api/products?id=2");
  await pupil.request("/api/chapters/1/hints", { level: 1 });
  await pupil.request("/api/study/event", { chapter: 1, kind: "stuck" });
  assert.equal(
    (
      await pupil.request("/api/study/event", {
        chapter: 1,
        kind: "password",
        text: "NO-DEBE-GUARDARSE",
      })
    ).status,
    400,
  );
  assert.equal(
    (
      await pupil.request(
        "/api/chapters/1/evidence",
        evidence({ productId: 2, name: "No es pera" }),
      )
    ).status,
    400,
  );
  const result = await pupil.request(
    "/api/chapters/1/evidence",
    evidence({ productId: 2, name: "Pera del huerto" }),
  );
  assert.equal(result.status, 200);
  const roster = (await teacher.request("/api/professor/groups/" + group.id))
    .data.students;
  assert.equal(roster.length, 1);
  assert.equal(roster[0].chapters[0].attempts, 2);
  assert.equal(roster[0].chapters[0].stuck, 1);
  assert.ok(roster[0].chapters[0].rejected >= 1);
  const path = `/api/professor/groups/${group.id}/students/${roster[0].owner}/chapters/1`,
    work = (await teacher.request(path)).data;
  assert.equal(work.evidence.id, result.data.evidence.id);
  assert.equal(work.rubric.length, 4);
  const body = {
    evidenceId: work.evidence.id,
    scores: { evidence: 2, reasoning: 1, limits: 2, transfer: 1 },
    feedback: "Explica el alcance de la ficha pública.",
  };
  assert.equal((await other.request(path + "/rubric", body)).status, 404);
  assert.equal(
    (
      await teacher.request(path + "/rubric", {
        ...body,
        scores: { evidence: 3 },
      })
    ).status,
    400,
  );
  assert.equal(
    (
      await teacher.request(path + "/rubric", {
        ...body,
        scores: { evidence: 2 },
      })
    ).status,
    200,
  );
  assert.equal(
    (await teacher.request(path)).data.grades[0].scores.transfer,
    null,
  );
  assert.equal((await teacher.request(path + "/rubric", body)).status, 200);
  const csv = await teacher.request(
    `/api/professor/groups/${group.id}/export?format=csv`,
  );
  assert.equal(csv.status, 200);
  assert.match(csv.data, /"'=SUM\(1,2\)"/);
  const myExport = (await pupil.request("/api/study/export")).data;
  assert.equal(myExport.feedback[0].feedback, body.feedback);
  assert.equal(JSON.stringify(myExport).includes("NO-DEBE-GUARDARSE"), false);
  assert.equal(JSON.stringify(myExport).includes("csrf"), false);
  assert.equal(JSON.stringify(myExport).includes("Pera del huerto"), false);
  await pupil.request("/api/study/settings", { enabled: false });
  const count = (await pupil.request("/api/study")).data.events;
  await pupil.request("/api/chapters/1/hints", { level: 2 });
  assert.equal((await pupil.request("/api/study")).data.events, count);
  await prepare(pupil, lab.store, 1);
  assert.equal((await teacher.request(path + "/rubric", body)).status, 409);
  const rotated = (
    await teacher.request(`/api/professor/groups/${group.id}/invite`, {})
  ).data;
  assert.ok(rotated.code !== group.code);
  assert.equal(
    (
      await outsider.request("/api/groups/join", {
        code: group.code,
        consent: true,
      })
    ).status,
    400,
  );
  assert.equal(
    (await outsider.request("/api/professor/groups/" + group.id + "/export"))
      .status,
    403,
  );
  await pupil.request(`/api/groups/${group.id}/leave`, {});
  assert.equal((await teacher.request(path)).status, 404);
  assert.equal(
    (await teacher.request("/api/professor/groups/" + group.id)).data.students
      .length,
    0,
  );
  await pupil.request("/api/study/clear", {});
  assert.equal((await pupil.request("/api/study")).data.events, 0);
});
test("El repaso exige un control real distinto y se invalida al preparar otra copia", async () => {
  const c = makeClient(lab.classroom);
  await completeActOne(c, lab.store);
  const s = await prepare(c, lab.store, 5);
  await s.request("/api/products?id=2");
  await c.request(
    "/api/chapters/5/evidence",
    evidence({
      productId: 2,
      expectedCents: 210,
      priceCents: 210,
      visibleCents: 240,
      steps: "Comparar hoja, pantalla y respuesta de la ficha.",
    }),
  );
  assert.equal((await c.request("/api/chapters/5/correction", {})).status, 409);
  const view = (await c.request("/api/chapters/5")).data,
    privateTask = JSON.parse(
      readFileSync("content/es/instructor/reviews.json", "utf8"),
    )["product-scope"],
    answer = view.reviewTask.choices.find(
      (x: any) =>
        x.text ===
        privateTask.choices.find((x: any) => x.id === privateTask.correct).text,
    ).id;
  assert.equal(JSON.stringify(view.reviewTask).includes("correct"), false);
  assert.equal(
    (
      await c.request("/api/chapters/5/review", {
        answer,
        requestRef: "inventada",
        fields: { visibleCents: 200 },
      })
    ).status,
    400,
  );
  const response = await s.request("/api/products?id=3"),
    requestRef = response.headers.get("x-lab-request");
  assert.equal(
    (
      await c.request("/api/chapters/5/review", {
        answer,
        requestRef,
        fields: { visibleCents: "2,00 €",responseCents:200 },
      })
    ).status,
    200,
  );
  await prepare(c, lab.store, 5);
  assert.equal(
    (
      await c.request("/api/chapters/5/review", {
        answer,
        requestRef,
        fields: { visibleCents: 200 },
      })
    ).status,
    409,
  );
  const first = (await c.request("/api/chapters/1")).data;
  assert.deepEqual(first.guidedSteps, []);
  assert.deepEqual(first.support, []);
  assert.equal((await c.request("/api/chapters/1/guide", {})).status, 200);
  assert.ok((await c.request("/api/chapters/1")).data.guidedSteps.length > 0);
});
test("El bloque de acceso y el puente no se pueden saltar ni resolver sin pruebas de su copia", async () => {
  const c = makeClient(lab.classroom);
  await toChapter(c, lab.store, 14);
  await prepare(c, lab.store, 14);
  assert.equal(
    (await c.request("/api/chapters/14/preparation", { fields: fields[14] }))
      .status,
    400,
  );
  const tested = await exercise(c, lab.store, 14);
  assert.equal(
    (await c.request("/api/chapters/14/evidence", evidence(tested.fields)))
      .status,
    409,
  );
  assert.equal(
    (
      await c.request("/api/chapters/14/preparation", {
        fields: Object.fromEntries(
          Object.entries(tested.fields).map(([key, value]) => [
            key,
            typeof value === "number" ? " " + value + " " : value,
          ]),
        ),
      })
    ).status,
    200,
  );
  const d = makeClient(lab.classroom),
    { toChapter: toFour } = await import("../support/act-four.ts");
  await toFour(d, lab.store, 18);
  await d.request("/api/chapters/18/start", {
    prediction: "Leer la entrada y el destino de cada línea.",
  });
  assert.equal(
    (await d.request("/api/chapters/18/evidence", evidence({}))).status,
    409,
  );
  const view = (await d.request("/api/chapters/18")).data;
  assert.equal(view.preparationTask.code.split("\n").length, 5);
  assert.equal(
    (await d.request("/api/chapters/18/preparation", { answers: {} })).status,
    400,
  );
});
test("La comprobación de contenido detecta notas, espacios pegados y separa los campos del autor", () => {
  assert.ok(copyIssues("TODO: explicar al alumno").length);
  assert.ok(copyIssues("Consulta el204.").length);
  assert.deepEqual(copyIssues("Lee `/api/orders?id=204` y el pedido 204."), []);
  const projected = studentCopy({
    title: "Caso",
    studentObjective: "Investiga.",
    implementation: { fullFlowVerified: true },
    understandingAnswer: "secreto",
  });
  assert.equal("implementation" in projected, false);
  assert.equal("understandingAnswer" in projected, false);
});
