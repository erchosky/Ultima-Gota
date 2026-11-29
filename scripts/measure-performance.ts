import { chromium } from "playwright";
import { mkdir, writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
import { makeClient, startLab } from "../tests/support/lab.ts";
import {
  completeActOne,
  prepare,
  evidence,
} from "../tests/support/complete-act-one.ts";
import { toChapter, exercise } from "../tests/support/act-four.ts";
import { finish } from "../tests/support/complete-act-one.ts";
import { completeReview } from "../tests/support/learning.ts";
import { proposalFor } from "../tests/support/corrections.ts";
const label = process.argv[2] ?? "measurement";
if (!/^[a-z-]+$/.test(label)) throw new Error("Nombre de medición no válido.");
await mkdir("output/rendimiento", { recursive: true });
const lab = await startLab(),
  browser = await chromium.launch(),
  report: any = {
    label,
    sampledAt: new Date().toISOString(),
    samples: {},
    limitations: [
      "Medición local en este equipo, con bases temporales; no garantiza tiempos en otros equipos.",
      "Las verificaciones cronometradas repiten casos reales ya resueltos; no se mide por separado el arranque en frío.",
    ],
  };
const measure = async <T>(name: string, work: () => Promise<T>) => {
  const start = performance.now(),
    result = await work();
  (report.samples[name] ??= []).push(
    Number((performance.now() - start).toFixed(2)),
  );
  return result;
};
try {
  const c = makeClient(lab.classroom);
  await c.init();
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
  const page = await context.newPage(),
    requests: string[] = [];
  page.on("request", (r) => {
    if (new URL(r.url()).pathname.startsWith("/api/"))
      requests.push(r.method() + " " + new URL(r.url()).pathname);
  });
  await measure("initialScreenMs", async () => {
    await page.goto(lab.classroom + "/expediente/1");
    await page
      .getByRole("heading", { name: "La ficha equivocada", exact: true })
      .waitFor();
  });
  await page.waitForTimeout(150);
  report.initialApiRequests = [...requests];
  await page.getByRole("button", { name: "Necesito ayuda", exact: true }).click();
  requests.length = 0;
  await measure("hintUiMs", async () => {
    await page
      .getByRole("button", { name: "1 · Concepto", exact: false })
      .click();
    await page
      .getByRole("button", { name: "1 · Concepto", exact: false })
      .waitFor({ state: "visible" });
    await page.waitForFunction(
      () =>
        !(document.querySelector(".hint-button") as HTMLButtonElement)
          ?.disabled,
    );
  });
  await page.waitForTimeout(150);
  report.hintApiRequests = [...requests];
  const store = await prepare(c, lab.store, 1),
    shop = await context.newPage();
  await shop.goto(
    lab.store +
      "/launch?ticket=" +
      new URL(
        (await c.request("/api/chapters/1/launch", {})).data.launchUrl,
      ).searchParams.get("ticket"),
  );
  await shop.locator("[data-product]").waitFor();
  await shop.goto(lab.store + "/producto?id=2");
  await shop.locator('[data-product="2"]').waitFor();
  await shop.goto(lab.store + "/producto?id=3");
  await shop.locator('[data-product="3"]').waitFor();
  report.warmStoreAssetTransferBytes = await shop.evaluate(() =>
    performance
      .getEntriesByType("resource")
      .filter((r: any) =>
        /\/assets\/.*\.(js|css)$/.test(new URL(r.name).pathname),
      )
      .reduce((sum: number, r: any) => sum + r.transferSize, 0),
  );
  await shop.close();
  await context.close();
  // Exercise the actual existing proof chain; do not forge progress to benchmark.
  const learner = makeClient(lab.classroom);
  await completeActOne(learner, lab.store);
  for (let i = 0; i < 5; i++) {
    const s = await prepare(learner, lab.store, 5);
    await s.request("/api/products?id=2");
    assert.equal(
      (
        await learner.request(
          "/api/chapters/5/evidence",
          evidence({
            productId: 2,
            priceCents: 210,
            visibleCents: 240,
            expectedCents: 210,
            steps:
              "Comparar hoja, respuesta real y pantalla de la misma ficha.",
          }),
        )
      ).status,
      200,
    );
    await completeReview(learner, 5);
    const proposal = await proposalFor(learner, 5);
    const result = await measure("priceCorrectionMs", () =>
      learner.request("/api/chapters/5/correction", proposal),
    );
    assert.equal(result.status, 200, JSON.stringify(result.data));
  }
  const advanced = makeClient(lab.classroom);
  await toChapter(advanced, lab.store, 20);
  const final = await exercise(advanced, lab.store, 20);
  await finish(advanced, 20, final.fields);
  for (let i = 0; i < 30; i++)
    await measure("fullCampaignStateMs", () => advanced.request("/api/state"));
  for (let i = 0; i < 3; i++) {
    const lesson = await exercise(advanced, lab.store, 20);
    const proof = await measure("storedReviewEvidenceMs", () =>
      advanced.request("/api/chapters/20/evidence", evidence(lesson.fields)),
    );
    assert.equal(proof.status, 200, JSON.stringify(proof.data));
    await completeReview(advanced, 20);
    const result = await measure("storedReviewCorrectionMs", async () =>
      advanced.request(
        "/api/chapters/20/correction",
        await proposalFor(advanced, 20),
      ),
    );
    assert.equal(result.status, 200, JSON.stringify(result.data));
  }
  report.summary = Object.fromEntries(
    Object.entries(report.samples).map(([name, values]) => {
      const sorted = [...(values as number[])].sort((a, b) => a - b);
      return [
        name,
        {
          count: sorted.length,
          median: sorted[Math.floor(sorted.length / 2)],
          min: sorted[0],
          max: sorted.at(-1),
        },
      ];
    }),
  );
  report.passed = true;
} catch (error) {
  report.passed = false;
  report.failure = String(error);
  throw error;
} finally {
  await browser.close();
  await lab.stop();
  await writeFile(
    `output/rendimiento/${label}.json`,
    JSON.stringify(report, null, 2) + "\n",
  );
  console.log(JSON.stringify(report.summary ?? report, null, 2));
}
