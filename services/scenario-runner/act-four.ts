import { verificationContext } from "./browser-pool.ts";
import { randomUUID } from "node:crypto";
import { type BrowserContext, type Page } from "playwright";
import { demoPayload, FORMAT_SAMPLE } from "../../shared/act-four.ts";
import {
  optionalText,
  requireValue,
  requireFields,
  text,
  HttpError,
} from "../../shared/http.ts";
import { storeOrigin, jsonFile } from "../../shared/runtime.ts";
import { redactLabText } from "../../shared/lab-secrets.ts";
import type { Campaign, Evidence, PatchReport } from "../../shared/types.ts";
import { browserAvailable } from "./act-one.ts";
import { control, eventsFor } from "./store-client.ts";
const origin = process.env.UG_EVALUATOR_STORE_ORIGIN ?? storeOrigin;
const fixtures = jsonFile("content/es/campaign/fixtures.json");
export async function inBrowser<T>(
  runId: string,
  work: (context: BrowserContext, page: Page, copy: any) => Promise<T>,
) {
  requireValue(
    browserAvailable(),
    "Instala Chromium para contrastar la representación.",
    503,
  );
  const ticket = await control(`/runs/${runId}/ticket`, {}),
    lease = await verificationContext(origin);
  try {
    const context = lease.context;
    const page = await context.newPage();
    page.setDefaultTimeout(6000);
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(origin + "/launch?ticket=" + ticket.ticket);
    const copy = await (
      await context.request.get(origin + "/api/context")
    ).json();
    const result = await work(context, page, copy);
    requireValue(
      errors.length === 0,
      "La representación produjo un error de JavaScript; no acreditamos la prueba.",
      409,
    );
    return result;
  } catch (e) {
    if (e instanceof HttpError) throw e;
    throw new HttpError(
      409,
      "No pudimos repetir la representación en el navegador aislado. Revisa la entrada, la sesión y vuelve a probar.",
    );
  } finally {
    await lease.release();
  }
}
export async function login(context: BrowserContext, name: string) {
  const a = fixtures.accounts.find((a: any) => a.name === name),
    r = await context.request.post(origin + "/api/login", {
      headers: { Origin: storeOrigin },
      data: { username: a.name, password: a.password },
    });
  requireValue(
    r.status() === 200,
    "No entra la cuenta ficticia autorizada para la comprobación.",
    409,
  );
}
async function representation(
  page: Page,
  path: string,
  kind: "literal" | "formatted" | "mark" | "text",
  expected: string,
) {
  await page.goto(origin + path);
  const frame = page.frameLocator(
    'iframe[title="Representación aislada del contenido"]',
  );
  await frame.locator('html[data-ready="yes"]').waitFor();
  if (kind === "mark")
    await frame
      .locator('#marca[data-demo="' + expected + '"]')
      .waitFor({ state: "attached" });
  else if (kind === "formatted") {
    requireValue(
      (await frame.locator("#literal").textContent()) === FORMAT_SAMPLE &&
        (await frame.locator("#mensaje strong").textContent()) === "PERA",
      "No coincide texto literal y estructura de formato.",
      409,
    );
    requireValue(
      (await frame.locator("#marca").getAttribute("data-demo")) === "",
      "Formato no equivale a ejecución.",
      409,
    );
  } else {
    requireValue(
      (await frame.locator("#mensaje").textContent()) === expected &&
        (await frame
          .locator("#mensaje strong, #mensaje img, #mensaje script")
          .count()) === 0 &&
        (await frame.locator("#marca").getAttribute("data-demo")) === "",
      "El destino corregido no conserva texto literal sin ejecución.",
      409,
    );
  }
}
export async function validateActFour(
  c: Campaign,
  n: number,
  input: any,
): Promise<Evidence> {
  const entry = c.entries[n];
  requireValue(
    entry?.runId,
    "Prepara primero este escenario.",
    409,
  );
  const { run, events } = await eventsFor(entry.runId);
  requireValue(
    run.chapter === n &&
      run.campaign === c.id &&
      run.generation === c.generation,
    "La evidencia pertenece a otra copia o generación.",
    409,
  );
  const f = input.fields;
  requireValue(
    f && typeof f === "object" && !Array.isArray(f),
    "Completa los campos de la observación.",
  );
  let saved: Record<string, string | number> = {},
    identity = "anonymous",
    resource = "/campanas/mensaje",
    checks: string[] = [];
  if (n === 16) {
    requireValue(
      events.some(
        (e) =>
          e.kind === "practice-order-write" &&
          e.status === 201 &&
          e.userId === "user-demo-pera" &&
          typeof e.quantity === "number" &&
          (!Number.isInteger(e.quantity) ||
            e.quantity < 1 ||
            e.quantity > 20) &&
          e.quantity === f.quantity &&
          events.some(
            (r) =>
              r.kind === "practice-order-read" &&
              r.quantity === e.quantity &&
              r.authSessionRef === e.authSessionRef &&
              r.seq > e.seq,
          ),
      ),
      "Envía una cantidad fuera de la regla (entero entre 1 y 20) y consulta después el pedido 901 con la misma sesión de demo.pera.",
    );
    requireValue(
      typeof f.quantity === "number" &&
        (!Number.isInteger(f.quantity) || f.quantity < 1 || f.quantity > 20) &&
        f.productId === 2 &&
        f.name === "demo.pera" &&
        f.persisted === "yes",
      "Anota la cantidad persistida, producto y cuenta sin confundir el mínimo del formulario.",
    );
    saved = {
      quantity: f.quantity,
      productId: 2,
      name: "demo.pera",
      persisted: "yes",
    };
    identity = "demo.pera";
    resource = "/api/practice/orders?id=901";
  }
  if (n === 17) {
    requireValue(
      events.some(
        (e) =>
          e.kind === "description-write" &&
          e.input === FORMAT_SAMPLE &&
          e.userId === "user-demo-pera" &&
          events.some(
            (r) =>
              r.kind === "description-read" &&
              r.input === e.input &&
              r.authSessionRef === e.authSessionRef &&
              r.seq > e.seq,
          ),
      ),
      "Guarda el mismo marcador y vuelve a consultar su respuesta con esa sesión.",
    );
    requireValue(
      f.input === FORMAT_SAMPLE &&
        f.literal === "literal" &&
        f.formatted === "strong" &&
        f.execution === "not-demonstrated",
      "Distingue texto literal, elemento strong y ausencia de prueba de ejecución.",
    );
    await inBrowser(entry.runId, async (context, page) => {
      await login(context, "demo.pera");
      await representation(page, "/practica/descripciones", "formatted", "");
    });
    checks = [
      "Entrada persistida representada como texto literal y elemento strong",
      "No se acredita ejecución por observar formato",
    ];
    saved = {
      input: FORMAT_SAMPLE,
      literal: "literal",
      formatted: "strong",
      execution: "not-demonstrated",
    };
    identity = "demo.pera";
    resource = "/api/practice/descriptions";
  }
  if (n === 18) {
    const marker = "MARCA-PERA-" + run.id.slice(0, 8);
    requireValue(
      events.some(
        (e) =>
          e.kind === "message-render" &&
          e.input === marker &&
          e.identity === "anonymous",
      ) && events.some((e) => e.kind === "message-source"),
      "Carga la marca de esta ejecución y abre el fragmento público de su recorrido.",
    );
    requireFields({
      ...(f.marker !== marker
        ? {
            marker:
              "Usa la marca de esta ejecución y comprueba que aparece en la página.",
          }
        : {}),
      ...(f.entry !== "mensaje"
        ? {
            entry:
              "Lee el nombre que busca la función de parámetros en el fragmento.",
          }
        : {}),
      ...(f.transform !== "URLSearchParams"
        ? {
            transform:
              "Anota el nombre de la función que interpreta los parámetros, respetando su escritura.",
          }
        : {}),
      ...(f.destination !== "#mensaje"
        ? {
            destination:
              f.destination === "mensaje"
                ? "Has escrito el identificador. Un selector por identificador lleva # delante; no es el nombre del parámetro de entrada."
                : "Busca el elemento al que se asigna la entrada y escribe su selector por identificador.",
          }
        : {}),
      ...(f.sink !== "innerHTML"
        ? {
            sink: "Lee la propiedad que recibe la asignación en el fragmento público.",
          }
        : {}),
    });
    await inBrowser(entry.runId, async (_context, page) => {
      await page.goto(
        origin +
          "/campanas/mensaje?" +
          new URLSearchParams({ mensaje: marker }),
      );
      await page
        .frameLocator("iframe")
        .locator('html[data-ready="yes"]')
        .waitFor();
      requireValue(
        (await page
          .frameLocator("iframe")
          .locator("#mensaje")
          .textContent()) === marker,
        "La marca no llega al destino del mensaje.",
        409,
      );
    });
    saved = {
      marker,
      entry: "mensaje",
      transform: "URLSearchParams",
      destination: "#mensaje",
      sink: "innerHTML",
    };
    checks = [
      "Marca única de la ejecución reproducida en #mensaje",
      "Fragmento público coincide con la inserción observada",
    ];
  }
  if (n === 19) {
    const sample = demoPayload(run.demo_nonce);
    if (f.requestRef) {
      const selected = events.find(
        (e) => e.requestId === f.requestRef && e.kind === "message-render",
      );
      requireFields(
        selected && selected.input === sample
          ? {}
          : {
              requestRef:
                "Elige la petición que cargó la muestra completa en esta ejecución.",
            },
      );
      f.input = selected!.input;
    }
    requireValue(
      f.input === sample && f.effect === "local-mark",
      "Usa la muestra explicada con el nonce de esta ejecución y describe su efecto local.",
    );
    requireValue(
      events.some(
        (e) =>
          e.kind === "message-render" &&
          e.input === sample &&
          e.identity === "anonymous",
      ),
      "Falta cargar la entrada en la página de campaña de esta copia.",
    );
    requireValue(events.some(e=>e.kind==='message-source'&&e.status===200),'Vuelve al fragmento público de JavaScript de esta copia y relaciona la entrada con su destino antes de concluir.');
    await inBrowser(entry.runId, async (_context, page) => {
      await representation(
        page,
        "/campanas/mensaje?" + new URLSearchParams({ mensaje: sample }),
        "mark",
        run.demo_nonce,
      );
    });
    saved = { input: sample, effect: "local-mark" };
    checks = [
      "Entrada cargada desde parámetro mensaje en contexto limpio",
      "Manejador ejecutado produce la marca del run dentro del marco aislado",
    ];
  }
  if (n === 20) {
    const write = events.find(
      (e) =>
        e.kind === "review-write" &&
        e.reviewId === f.reviewId &&
        e.input === demoPayload(run.demo_nonce) &&
        e.userId === "user-alba",
    );
    requireValue(
      write &&
        events.some(
          (e) =>
            e.kind === "review-read" &&
            e.reviewId === write.reviewId &&
            e.userId === "user-bruno" &&
            e.authSessionRef !== write.authSessionRef &&
            e.seq > write.seq,
        ) &&
        events.some(
          (e) =>
            e.kind === "review-render" &&
            e.reviewId === write.reviewId &&
            e.userId === "user-bruno" &&
            e.seq > write.seq,
        ),
      "Guarda la reseña como Alba y carga su contenido almacenado como Bruno, con otra sesión.",
    );
    requireValue(
      f.authorName === "Alba" &&
        f.readerName === "Bruno" &&
        f.effect === "local-mark",
      "Distingue autora, segunda cuenta y efecto observado.",
    );
    await inBrowser(entry.runId, async (context, page) => {
      await login(context, "Bruno");
      await representation(
        page,
        "/resenas?reviewId=" + encodeURIComponent(f.reviewId),
        "mark",
        run.demo_nonce,
      );
    });
    saved = {
      reviewId: f.reviewId,
      authorName: "Alba",
      readerName: "Bruno",
      effect: "local-mark",
    };
    checks = [
      "Reseña de Alba recuperada del servidor como Bruno en contexto nuevo",
      "Marca reproducida sin reutilizar navegador de la emisora",
    ];
    identity = "Alba / Bruno";
    resource = "/api/reviews?productId=2";
  }
  const current = checks.length
    ? (await eventsFor(entry.runId)).events
    : events;
  return {
    id: randomUUID(),
    chapter: n,
    campaignId: c.id,
    runId: entry.runId,
    generation: c.generation,
    virtualTime: `Día 0 · revisión después de las 10:00 · expediente ${n}`,
    identity,
    resource: storeOrigin + resource,
    requestRefs: current.slice(-500).map((e) => e.requestId),
    expected: redactLabText(optionalText(input.expected)),
    observed: redactLabText(
      optionalText(input.observed) ||
        "Observación contrastada en las peticiones de la copia.",
    ),
    kind: "observed",
    fields: saved,
    ...(checks.length
      ? { verification: { engine: "Chromium aislado", checks } }
      : {}),
  };
}
export async function verifyActFourCorrection(
  runId: string,
  n: number,
): Promise<PatchReport> {
  const copy = await control(`/runs/${runId}/comparison`, {}),
    checks: string[] = [];
  try {
    await inBrowser(copy.runId, async (context, page, settings) => {
      const post = (path: string, data: any, method = "POST") =>
        context.request.fetch(origin + path, {
          method,
          headers: { Origin: storeOrigin },
          data,
        });
      if (n === 16) {
        await login(context, "demo.pera");
        for (const q of [1, 20]) {
          requireValue(
            (
              await post("/api/practice/orders", { productId: 2, quantity: q })
            ).status() === 201,
            "Se rompió una cantidad válida.",
            409,
          );
          requireValue(
            (
              await (
                await context.request.get(
                  origin + "/api/practice/orders?id=901",
                )
              ).json()
            ).quantity === q,
            "No persiste el pedido válido.",
            409,
          );
        }
        for (const q of [0, -1, 0.5, 21])
          requireValue(
            (
              await post("/api/practice/orders", { productId: 2, quantity: q })
            ).status() === 400,
            "La cantidad fuera de regla sigue aceptada.",
            409,
          );
        requireValue(
          (
            await (
              await context.request.get(origin + "/api/practice/orders?id=901")
            ).json()
          ).quantity === 20,
          "Un rechazo alteró la línea guardada.",
          409,
        );
        checks.push(
          "Cantidades1 y20 persisten sin cobro",
          "0,negativo,fracción y21 rechazados sin cambiar lo guardado",
        );
      }
      if (n === 17) {
        await login(context, "demo.pera");
        for (const value of ["Pera de prueba", FORMAT_SAMPLE]) {
          requireValue(
            (
              await post(
                "/api/practice/descriptions",
                { productId: 2, value },
                "PATCH",
              )
            ).status() === 200,
            "No se guarda la descripción legítima.",
            409,
          );
          await representation(page, "/practica/descripciones", "text", value);
        }
        checks.push(
          "Texto corriente sigue guardándose y representándose",
          "Etiqueta se muestra literal sin crear strong en la propuesta",
        );
      }
      if (n === 18 || n === 19) {
        await representation(
          page,
          "/campanas/mensaje?" +
            new URLSearchParams({ mensaje: "Pera de prueba" }),
          "text",
          "Pera de prueba",
        );
        await representation(
          page,
          "/campanas/mensaje?" +
            new URLSearchParams({
              mensaje:
                n === 18 ? FORMAT_SAMPLE : demoPayload(settings.demoNonce),
            }),
          "text",
          n === 18 ? FORMAT_SAMPLE : demoPayload(settings.demoNonce),
        );
        checks.push(
          "Mensaje normal conserva su contenido",
          "Destino textContent conserva el marcado como texto sin crear elementos ni marca",
        );
      }
      if (n === 20) {
        for (const value of [
          "Una reseña de prueba.",
          demoPayload(settings.demoNonce),
        ]) {
          await login(context, "Alba");
          const result = await post("/api/reviews", {
            productId: 2,
            text: value,
          });
          requireValue(
            result.status() === 201,
            "No se conserva la reseña.",
            409,
          );
          const id = (await result.json()).id;
          await login(context, "Bruno");
          await representation(page, "/resenas?reviewId=" + id, "text", value);
        }
        checks.push(
          "Reseña corriente de Alba persiste y Bruno puede leerla",
          "Muestra almacenada se representa como texto sin ejecutar en la segunda sesión",
        );
      }
    });
    return {
      runId,
      engine: "Chromium aislado",
      checks,
      at: new Date().toISOString(),
      scope: [16, 19, 20].includes(n)
        ? "Prueba positiva y negativa en copia separada; control conservado en la campaña."
        : "Propuesta de representación en copia separada; práctica original conservada.",
    };
  } finally {
    await control(`/runs/${copy.runId}/retire`, {});
  }
}
