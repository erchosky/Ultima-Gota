import { verificationContext } from "./browser-pool.ts";
import { randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import { chromium } from "playwright";
import { optionalText, requireValue, requireFields, text } from "../../shared/http.ts";
import { storeOrigin } from "../../shared/runtime.ts";
import type { Campaign, Evidence } from "../../shared/types.ts";
import { control, eventsFor } from "./store-client.ts";
const chromiumPath = chromium.executablePath();
let browserCheckAt = 0;
let browserOk = false;
export const browserAvailable = () => {
  const now = Date.now();
  if (now - browserCheckAt < 5000) return browserOk;
  browserOk = existsSync(chromiumPath);
  browserCheckAt = now;
  return browserOk;
};
export async function validate(
  c: Campaign,
  n: number,
  input: any,
): Promise<Evidence> {
  const e = c.entries[n];
  requireValue(
    e?.runId,
    "Primero prepara este escenario desde el expediente.",
    409,
  );
  const { run, events } = await eventsFor(e.runId);
  requireValue(
    run.campaign === c.id &&
      run.generation === c.generation &&
      run.chapter === n,
    "La prueba pertenece a otra campaña o ejecución.",
    409,
  );
  const pear = events.filter(
    (x) => x.productId === 2 && x.identity === "anonymous",
  );
  requireValue(
    pear.length,
    "Falta una petición real al producto 2. Abre la tienda desde este expediente y carga esa ficha.",
  );
  const last = pear.at(-1)!;
  const expected = optionalText(input.expected),
    observed =
      optionalText(input.observed) ||
      "Observación contrastada en las peticiones de la copia.",
    fields =
      n === 1 && input.autoDetected === true
        ? { productId: 2, name: last.name }
        : input.fields;
  requireValue(
    fields && typeof fields === "object" && !Array.isArray(fields),
    "Completa los datos concretos de la observación.",
  );
  switch (n) {
    case 1:
      requireValue(
        events.some((x) => x.productId === 1 && x.seq < last.seq),
        "Carga primero la ficha 1 y cambia su identificador para pedir la 2.",
      );
      requireFields({
        ...(fields.productId !== 2
          ? { productId: "Contrasta el identificador recibido en la ficha." }
          : {}),
        ...(fields.name !== last.name
          ? {
              name: "Contrasta el identificador y el nombre recibidos: anota el nombre completo de la ficha, no un texto editado.",
            }
          : {}),
      });
      break;
    case 2:
      requireFields({
        ...(fields.method !== last.method
          ? {
              method:
                "Busca el método en las cabeceras de la petición de datos. No es el código de estado.",
            }
          : {}),
        ...(fields.resource !== storeOrigin + last.resource
          ? {
              resource: String(fields.resource).includes("/api/catalog")
                ? "Esa petición trae la lista del catálogo. Busca la que consulta una sola ficha con su identificador."
                : "Copia la dirección de la petición de datos del producto; conserva su ruta, puerto e identificador.",
            }
          : {}),
        ...(fields.productId !== 2
          ? {
              productId:
                "Comprueba qué producto has solicitado en esta petición.",
            }
          : {}),
      });
      break;
    case 3:
      requireFields({
        ...(fields.productId !== 2
          ? { productId: "Comprueba la referencia en la respuesta." }
          : {}),
        ...(fields.priceCents !== last.priceCents
          ? {
              priceCents:
                "Lee el precio recibido en Respuesta, sin sustituirlo por el de pantalla.",
            }
          : {}),
        ...(fields.visibleCents !== 240
          ? {
              visibleCents:
                "Anota lo que muestra la ficha antes de corregirla.",
            }
          : {}),
        ...(fields.expectedCents !== 210
          ? { expectedCents: "Consulta el precio de la hoja de Sam." }
          : {}),
      });
      break;
    case 4:
      requireValue(
        pear.length >= 2,
        "Necesitamos una consulta nueva después de recargar para contrastar la edición local.",
      );
      requireValue(
        typeof fields.editedText === "string" &&
          fields.editedText.trim().length > 0 &&
          fields.editedText.length < 120 &&
          fields.editedText !== last.name,
        "Describe el texto que editaste localmente. No detectamos el inspector; contrastamos tu observación.",
      );
      requireFields({
        ...(fields.restoredName !== last.name
          ? {
              restoredName:
                "Anota el nombre que vuelve a aparecer tras recargar.",
            }
          : {}),
        ...(fields.serverName !== last.name
          ? {
              serverName: "Anota el nombre de la respuesta nueva del servidor.",
            }
          : {}),
      });
      break;
    case 5:
      requireFields({
        ...(fields.productId !== 2
          ? { productId: "Comprueba la referencia de la ficha." }
          : {}),
        ...(fields.priceCents !== 210
          ? { priceCents: "Anota el precio de la respuesta del servidor." }
          : {}),
        ...(fields.visibleCents !== 240
          ? { visibleCents: "Anota el precio visible antes de corregir." }
          : {}),
        ...(fields.expectedCents !== 210
          ? { expectedCents: "Anota el precio de la hoja de Sam." }
          : {}),
        ...(typeof fields.steps !== "string" || fields.steps.trim().length < 20
          ? {
              steps:
                "Escribe pasos que otra persona pueda repetir, indicando la ficha, la respuesta y la comparación.",
            }
          : {}),
      });
      break;
  }
  return {
    id: randomUUID(),
    chapter: n,
    campaignId: c.id,
    runId: e.runId,
    generation: c.generation,
    virtualTime: `Día 0 · revisión después de las 10:00 · expediente ${String(n).padStart(2, "0")}`,
    identity: "anonymous",
    resource: storeOrigin + last.resource,
    requestRefs: events.slice(-500).map((x) => x.requestId),
    expected,
    observed,
    kind: "observed",
    fields,
  };
}
export async function verifyCorrection(runId: string) {
  requireValue(
    browserAvailable(),
    "Falta el navegador de comprobación. En la carpeta del proyecto ejecuta npx playwright install chromium y vuelve a probar.",
    503,
  );
  const evaluatorOrigin = process.env.UG_EVALUATOR_STORE_ORIGIN ?? storeOrigin;
  const { ticket } = await control(`/runs/${runId}/ticket`, {});
  const lease = await verificationContext(evaluatorOrigin);
  try {
    const context = lease.context;
    const page = await context.newPage();
    const failures: string[] = [];
    page.on("pageerror", (e) => failures.push(e.message));
    await page.goto(
      `${evaluatorOrigin}/launch?ticket=${encodeURIComponent(ticket)}`,
    );
    await page.locator('[data-product="2"]').waitFor();
    const before = await page.locator("[data-price]").textContent();
    await control(`/runs/${runId}/correction`, {});
    await page.reload();
    await page.locator('[data-edition="corrected"]').waitFor();
    const after = await page.locator("[data-price]").textContent();
    await page.locator("h1").evaluate((el) => {
      el.textContent = "Edición local de prueba";
    });
    await page.reload();
    await page.locator('[data-product="2"]').waitFor();
    const restored = await page.locator("h1").textContent();
    await page.goto(evaluatorOrigin + "/producto?id=1");
    await page.locator('[data-product="1"]').waitFor();
    const other = await page.locator("[data-price]").textContent();
    requireValue(
      before?.includes("2,40") &&
        after?.includes("2,10") &&
        other?.includes("1,80") &&
        restored === "Pera del huerto" &&
        !failures.length,
      "La prueba de corrección no ha dado todos los resultados esperados. Reintenta el escenario.",
      409,
    );
    return {
      runId,
      engine: "Chromium aislado",
      before,
      after,
      legitimateProduct: other,
      localEditReverted: restored,
      checks: [
        "Precio de pera corregido",
        "Precio de naranja conservado",
        "Edición local no persiste",
      ],
      at: new Date().toISOString(),
    };
  } finally {
    await lease.release();
  }
}
