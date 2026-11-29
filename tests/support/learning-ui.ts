import type { Page } from "playwright";
import { readFileSync } from "node:fs";
import { account } from "./complete-act-two.ts";
const reviews = JSON.parse(
  readFileSync("content/es/instructor/reviews.json", "utf8"),
);
const runtime = JSON.parse(
  readFileSync("content/es/classroom/chapter-runtime.json", "utf8"),
);
export async function bridgeUI(page: Page, n: number) {
  if (n !== 18) return;
  const task = JSON.parse(
    readFileSync("content/es/instructor/javascript-bridge.json", "utf8"),
  );
  for (const q of task.questions)
    await page
      .getByLabel(q.choices.find((x: any) => x.id === q.correct).text, {
        exact: true,
      })
      .check();
  await page
    .locator(".preparation")
    .screenshot({
      path: "output/aprendizaje-temporada-1/18-puente-lectura.png",
    });
  await page
    .getByRole("button", { name: "Comprobar lectura del ejemplo" })
    .click();
  await page
    .getByRole("link", { name: "Abrir tienda en otra pestaña" })
    .waitFor();
  await page.screenshot({
    path: "output/aprendizaje-temporada-1/18-puente-completado.png",
    fullPage: false,
  });
}
export async function reviewUI(
  page: Page,
  store: Page,
  n: number,
  origin: string,
) {
  const kind = runtime[n].review;
  if (!kind) return;
  async function signin(who: string) {
    await store.goto(origin + "/mi-cuenta");
    await store
      .getByRole("status")
      .filter({ hasText: /Acceso privado/ })
      .waitFor();
    if (
      await store
        .getByRole("button", { name: "Cerrar sesión", exact: true })
        .count()
    )
      await store
        .getByRole("button", { name: "Cerrar sesión", exact: true })
        .click();
    const a = account(who);
    await store.getByLabel("Usuario de laboratorio").fill(a.name);
    await store
      .getByLabel("Contraseña de laboratorio", { exact: true })
      .fill(a.password);
    await store
      .getByRole("button", { name: "Iniciar sesión", exact: true })
      .click();
    await store
      .locator("[data-account-name]")
      .filter({ hasText: who })
      .waitFor();
  }
  async function send(method: string, path: string, body?: unknown) {
    await store
      .getByLabel("Petición preparada")
      .selectOption({ label: method + " " + path });
    if (body) await store.getByLabel("Cuerpo JSON").fill(JSON.stringify(body));
    const pending = store.waitForResponse(
      (r) => r.url() === origin + path && r.request().method() === method,
    );
    await store
      .getByRole("button", { name: "Enviar petición", exact: true })
      .click();
    const r = await pending;
    await store
      .locator("[data-request-ref]")
      .filter({ hasText: r.headers()["x-lab-request"] })
      .waitFor();
  }
  let reviewId = "";
  if (n === 5) {
    await store.goto(origin + "/producto?id=3");
    await store.locator('[data-product="3"]').waitFor();
  }
  if (n === 10) {
    await signin("Bruno");
    await store.goto(origin + "/pedido?id=204");
    await store.locator('[data-order="204"]').waitFor();
    await store.goto(origin + "/pedido?id=203");
    await store.locator('[data-order="203"]').waitFor();
  }
    if(n===10){await store.goto(origin+'/mi-cuenta');await store.getByRole('button',{name:'Cerrar sesión',exact:true}).click();await store.getByRole('button',{name:'Iniciar sesión',exact:true}).waitFor();await store.goto(origin+'/pedido?id=203');await store.getByRole('alert').waitFor();}
  if (n === 15) {
    await store.goto(origin + "/mesa");
    await store
      .getByRole("heading", { name: "Probar una petición", exact: true })
      .waitFor();
    await send("PATCH", "/api/profile", { notificationPreference: "weekly" });
    await send("GET", "/api/me");
    await send("POST", "/api/integration/preview", {reference:"CAT-6"});
    await send("POST", "/api/integration/preview", {reference:"wrong"});
  }
  if (n === 20) {
    await signin("Alba");
    await store.goto(origin + "/resenas");
    await store.getByLabel("Texto de la reseña").fill("La fruta llego bien.");
    const pending = store.waitForResponse(
      (r) =>
        r.url() === origin + "/api/reviews" && r.request().method() === "POST",
    );
    await store
      .getByRole("button", { name: "Guardar reseña de práctica" })
      .click();
    reviewId = (await (await pending).json()).id;
    await store
      .locator("[data-review-id]")
      .filter({ hasText: reviewId })
      .waitFor();
    await signin("Bruno");
    await store.goto(origin + "/resenas?reviewId=" + reviewId);
    await store
      .frameLocator("iframe")
      .locator('html[data-ready="yes"]')
      .waitFor();
  }
  await page
    .getByRole("button", { name: "Actualizar pruebas del repaso" })
    .click();
  const requests = await (
    await page.request.get(
      new URL(`/api/chapters/${n}/review/requests`, page.url()).href,
    )
  ).json();
  const selected = requests
    .filter((r: any) =>
      n === 5
        ? r.productId === 3
        : n === 10
          ? r.label.includes("id=203") && r.label.includes("Bruno")
          : n === 15
            ? r.label.includes("weekly")
            : r.reviewId === reviewId && r.label.includes("Bruno"),
    )
    .at(-1);
  if (!selected) throw new Error("Sin prueba nueva para el repaso " + n);
  await page
    .locator(
      '[data-review-field="requestRef"] option[value="' + selected.id + '"]',
    )
    .waitFor({ state: "attached" });
  await page
    .locator('[data-review-field="requestRef"]')
    .selectOption(selected.id);
  if (n === 5)
    await page
      .locator('[data-review-field="visibleCents"]')
      .fill(String(selected.priceCents));
  if(n===5)await page.locator('[data-review-field="responseCents"]').fill(String(selected.priceCents));
  const task = reviews[kind];
  await page
    .getByLabel(task.choices.find((x: any) => x.id === task.correct).text, {
      exact: true,
    })
    .check();
  await page
    .locator(".transfer-review")
    .screenshot({ path: `output/aprendizaje-temporada-1/${n}-repaso.png` });
  await page
    .getByRole("button", { name: "Comprobar repaso", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Probar versión corregida" })
    .waitFor();
  if (n === 5) {
    await store.goto(origin + "/producto?id=2");
    await store.locator('[data-product="2"]').waitFor();
  }
}
