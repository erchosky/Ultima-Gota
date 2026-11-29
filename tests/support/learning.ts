import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { makeClient } from "./lab.ts";
const authored = JSON.parse(
    readFileSync("content/es/instructor/reviews.json", "utf8"),
  ),
  bridge = JSON.parse(
    readFileSync("content/es/instructor/javascript-bridge.json", "utf8"),
  ),
  runtime = JSON.parse(
    readFileSync("content/es/classroom/chapter-runtime.json", "utf8"),
  ),
  fixtures = JSON.parse(
    readFileSync("content/es/campaign/fixtures.json", "utf8"),
  );
type Client = ReturnType<typeof makeClient>;
export async function ensurePreparation(
  c: Client,
  n: number,
  fields: Record<string, unknown> = {},
) {
  const chapter = (await c.request(`/api/chapters/${n}`)).data;
  if (
    runtime[n].preparation &&
    !chapter.entry.learningChecks?.["javascript-bridge"]
  ) {
    const answers = Object.fromEntries(
      bridge.questions.map((q: any) => {
        const text = q.choices.find(
          (choice: any) => choice.id === q.correct,
        ).text;
        return [
          q.id,
          chapter.preparationTask.questions
            .find((item: any) => item.id === q.id)
            .choices.find((choice: any) => choice.text === text).id,
        ];
      }),
    );
    const result = await c.request(`/api/chapters/${n}/preparation`, {
      answers,
    });
    assert.equal(result.status, 200, JSON.stringify(result.data));
  }
  if (n === 14 && !chapter.entry.learningChecks?.access) {
    const result = await c.request("/api/chapters/14/preparation", { fields });
    assert.equal(result.status, 200, JSON.stringify(result.data));
  }
}
export async function completeReview(c: Client, n: number) {
  const chapter = (await c.request(`/api/chapters/${n}`)).data;
  if (
    !chapter.reviewTask ||
    chapter.entry.review?.runId === chapter.entry.runId
  )
    return;
  const origin = (await c.request("/api/state")).data.storeOrigin,
    s = makeClient(origin),
    launch = await c.request(
      `/api/chapters/${n}/${n === 15 ? "comparison-link" : "launch"}`,
      {},
    );
  assert.equal(
    (await s.request(launch.data.launchUrl.replace(origin, ""))).status,
    302,
  );
  const login = async (name: string) => {
    const account = fixtures.accounts.find((a: any) => a.name === name);
    assert.equal(
      (
        await s.request("/api/login", {
          username: name,
          password: account.password,
        })
      ).status,
      200,
    );
  };
  let requestRef = "",
    fields: Record<string, unknown> = {};
  if (n === 5) {
    const response = await s.request("/api/products?id=3");
    requestRef = response.headers.get("x-lab-request")!;
    fields = { visibleCents: response.data.priceCents, responseCents:response.data.priceCents };
  }
  if (n === 10) {
    await login("Bruno");
    await s.request("/api/orders?id=204");
    requestRef = (await s.request("/api/orders?id=203")).headers.get(
      "x-lab-request",
    )!;
  }
    if(n===10){await s.request("/api/logout",{});await s.request("/api/orders?id=203");}
  if (n === 15) {
    await login("demo.pera");
    await s.request(
      "/api/profile",
      { notificationPreference: "daily" },
      {},
      "PATCH",
    );
    await s.request("/api/me");
    const update = await s.request(
      "/api/profile",
      { notificationPreference: "weekly" },
      {},
      "PATCH",
    );
    requestRef = update.headers.get("x-lab-request")!;
    await s.request("/api/me");
  }
    if(n===15){await s.request("/api/integration/preview",{reference:"CAT-6"});await s.request("/api/integration/preview",{reference:"wrong"});}
  if (n === 20) {
    await login("Alba");
    const review = await s.request("/api/reviews", {
      productId: 2,
      text: "La fruta llego bien.",
    });
    await login("Bruno");
    await s.request("/api/reviews?productId=2");
    requestRef = (
      await c.request("/api/chapters/20/review/requests")
    ).data.find((r: any) => r.reviewId === review.data.id).id;
  }
  const source = authored[runtime[n].review],
    text = source.choices.find(
      (choice: any) => choice.id === source.correct,
    ).text,
    answer = chapter.reviewTask.choices.find(
      (choice: any) => choice.text === text,
    ).id;
  const result = await c.request(`/api/chapters/${n}/review`, {
    requestRef,
    fields,
    answer,
  });
  assert.equal(result.status, 200, JSON.stringify(result.data));
}
