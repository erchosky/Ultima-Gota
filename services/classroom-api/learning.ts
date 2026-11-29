import { createHmac } from "node:crypto";
import { jsonFile, serviceKey, storeOrigin } from "../../shared/runtime.ts";
import { requireValue, requireFields } from "../../shared/http.ts";
import { cents } from "../../shared/evidence-input.ts";
import type { Campaign, Entry, StoreEvent } from "../../shared/types.ts";
import { eventsFor } from "../scenario-runner/store-client.ts";
import { inBrowser, login } from "../scenario-runner/act-four.ts";
import { plainContent } from "../../shared/act-four.ts";
import { runtimeFor } from "./chapter-runtime.ts";
const reviews = jsonFile<Record<string, any>>(
  "content/es/instructor/reviews.json",
);
const bridge = jsonFile<any>("content/es/instructor/javascript-bridge.json");
function optionId(c: Campaign, n: number, scope: string, id: string) {
  return createHmac("sha256", serviceKey())
    .update(`${c.id}:${c.generation}:${n}:${scope}:${id}`)
    .digest("hex")
    .slice(0, 24);
}
function choices(c: Campaign, n: number, scope: string, items: any[]) {
  return items
    .map(({ id, text }) => ({ id: optionId(c, n, scope, id), text }))
    .sort((a, b) => a.id.localeCompare(b.id));
}
export function reviewTask(c: Campaign, n: number) {
  const id = runtimeFor(n).review;
  if (!id) return undefined;
  const task = reviews[id];
  return {
    title: task.title,
    brief: task.brief,
    requestLabel: task.requestLabel,
    fields: task.fields,
    question: task.question,
    choices: choices(c, n, "review", task.choices),
  };
}
export function preparationTask(c: Campaign, n: number) {
  if (!runtimeFor(n).preparation) return undefined;
  return {
    title: bridge.title,
    brief: bridge.brief,
    code: bridge.code,
    questions: bridge.questions.map((q: any) => ({
      id: q.id,
      prompt: q.prompt,
      choices: choices(c, n, "bridge:" + q.id, q.choices),
    })),
  };
}
async function current(c: Campaign, n: number) {
  const e = c.entries[n];
  requireValue(
    e?.runId,
    "Prepara una copia antes de realizar esta comprobación.",
    409,
  );
  const result = await eventsFor(e.runId);
  requireValue(
    result.run.campaign === c.id &&
      result.run.generation === c.generation &&
      result.run.chapter === n,
    "La prueba pertenece a otra copia.",
    409,
  );
  return { ...result, e };
}
export function preparationCurrent(e: Entry | undefined, id: string) {
  return !!e?.runId && e.learningChecks?.[id]?.runId === e.runId;
}
export function reviewCurrent(e: Entry | undefined) {
  return !!e?.runId && e.review?.runId === e.runId;
}
export function requireLearningChecks(
  c: Campaign,
  n: number,
  phase: "evidence" | "correction" | "understanding",
) {
  const descriptor = runtimeFor(n),
    e = c.entries[n];
  if (descriptor.preparation)
    requireValue(
      preparationCurrent(e, descriptor.preparation),
      "Completa el ejercicio puente antes de contrastar esta investigación.",
      409,
    );
  if (descriptor.evidenceGroups)
    requireValue(
      preparationCurrent(e, "access"),
      "Comprueba primero el bloque de identidad y acceso.",
      409,
    );
  if (phase !== "evidence" && descriptor.review)
    requireValue(
      reviewCurrent(e),
      "Completa el repaso con una prueba nueva antes de continuar.",
      409,
    );
}
export async function validatePreparation(c: Campaign, n: number, input: any) {
  const { e, events } = await current(c, n),
    descriptor = runtimeFor(n),
    id =
      descriptor.preparation ?? (descriptor.evidenceGroups ? "access" : null);
  requireValue(id, "Este expediente no tiene esa preparación.", 404);
  let values: Record<string, string | number> = {};
  if (id === "javascript-bridge") {
    const answers = input.answers ?? {};
    requireFields(
      Object.fromEntries(
        bridge.questions
          .filter(
            (q: any) =>
              answers[q.id] !== optionId(c, n, "bridge:" + q.id, q.correct),
          )
          .map((q: any) => [
            q.id,
            "Vuelve a relacionar esa línea con su función en el ejemplo. No cambia ni guarda datos del servidor.",
          ]),
      ),
    );
  } else {
    const f = input.fields ?? {},
      cases = [
        ["allowedStatus", 200, "soporte.vera"],
        ["anonymousStatus", 401, "anonymous"],
        ["forbiddenStatus", 403, "demo.pera"],
      ] as const;
    requireValue(
      cases.every(([, status, identity]) =>
        events.some(
          (event) =>
            event.kind === "support" &&
            event.status === status &&
            event.identity === identity,
        ),
      ),
      "Faltan las tres consultas reales de acceso: cuenta autorizada, sin sesión y cuenta cliente.",
    );
    requireFields(
      Object.fromEntries(
        cases
          .filter(([key, status]) => String(f[key]).trim() !== String(status))
          .map(([key]) => [
            key,
            "Revisa el código recibido en esa situación de acceso.",
          ]),
      ),
    );
    values = Object.fromEntries(cases.map(([key, value]) => [key, value]));
  }
  e.learningChecks = {
    ...e.learningChecks,
    [id]: { runId: e.runId!, at: new Date().toISOString(), values },
  };
  return {
    message:
      id === "access"
        ? "Bloque de acceso comprobado. Continúa con recurso, formato y contenido."
        : "Puente comprobado. Ahora aplica esa lectura al fragmento de la investigación.",
    checkpoint: e.learningChecks[id],
  };
}
export async function reviewRequests(c: Campaign, n: number) {
  const { e, events } = await current(c, n),
    kind = runtimeFor(n).review;
  requireValue(kind, "No hay repaso en este expediente.", 404);
  let all = events;
  if (kind === "preference-transfer") {
    requireValue(
      e.comparisonRunId,
      "Prepara la propuesta corregida para realizar este repaso.",
      409,
    );
    const corrected = await eventsFor(e.comparisonRunId);
    requireValue(
      corrected.run.campaign === c.id &&
        corrected.run.generation === c.generation &&
        corrected.run.chapter === n,
      "La propuesta es de otra copia.",
      409,
    );
    all = corrected.events;
  }
  const kinds: Record<string, string> = {
    "product-scope": "product",
    "reverse-ownership": "order",
    "preference-transfer": "profile-update",
    "plain-review": "review-read",
  };
  return all
    .filter(
      (event) =>
        event.kind === kinds[kind!] &&
        (!["product-scope"].includes(kind!) || event.productId !== 2),
    )
    .slice(-60)
    .map((event) => ({
      id: event.requestId,
      label: `${event.method} ${event.resource} · ${event.identity} · HTTP ${event.status}${event.status === 401 ? " (denegado)" : event.status === 200 ? " (permitido)" : ""}${event.preference ? " · " + event.preference : ""}${event.reviewId ? " · reseña " + event.reviewId + (plainContent(event.input) ? " · texto normal" : " · muestra") : ""} · ${new Date(event.at).toLocaleTimeString("es-ES", { timeZone: "Europe/Madrid" })}`,
      status: event.status,
      identity: event.identity,
      ...(typeof event.orderId === "number" ? { orderId: event.orderId } : {}),
      ...(event.reviewId ? { reviewId: event.reviewId } : {}),
      ...(kind === "product-scope"
        ? { productId: event.productId, priceCents: event.priceCents }
        : {}),
    }));
}
export async function validateReview(c: Campaign, n: number, input: any) {
  const { e, events } = await current(c, n),
    kind = runtimeFor(n).review;
  requireValue(
    kind && e.technical && e.evidence?.runId === e.runId,
    "Contrasta primero la evidencia actual.",
    409,
  );
  const task = reviews[kind];
  requireFields(
    input.answer === optionId(c, n, "review", task.correct)
      ? {}
      : {
          answer:
            "Esa conclusión necesita una prueba distinta o excede lo observado. Relaciona el control nuevo con su límite.",
        },
  );
  let checks: string[] = [],
    refs: StoreEvent[] = [],
    fields: Record<string, string | number> = {};
  if (kind === "product-scope") {
    const selected = events.find(
      (event) =>
        event.requestId === input.requestRef &&
        event.kind === "product" &&
        event.productId !== 2 &&
        event.status === 200,
    );
    requireFields(
      selected
        ? {}
        : {
            requestRef:
              "Elige la respuesta real de una ficha distinta de la del encargo.",
          },
    );
    const visible = cents(input.fields?.visibleCents), responsePrice=cents(input.fields?.responseCents);
    requireFields(
      visible === selected!.priceCents && responsePrice===selected!.priceCents
        ? {}
        : {
            visibleCents:
              "Compara la pantalla de esa otra ficha con su propia respuesta, sin copiar el precio de la primera.",
          },
    );
    refs = [selected!];
    fields = {
      productId: selected!.productId!,
      visibleCents: visible as number,
      responseCents:responsePrice as number,
    };
    checks = [
      "Otra ficha consultada en esta copia",
      "Precio de esa ficha contrastado con su propia respuesta",
    ];
  } else if (kind === "reverse-ownership") {
    const selected = events.find(
      (event) =>
        event.requestId === input.requestRef &&
        event.kind === "order" &&
        event.userId === "user-bruno" &&
        event.orderId === 203 &&
        event.status === 200 &&
        events.some(
          (before) =>
            before.kind === "order" &&
            before.orderId === 204 &&
            before.userId === "user-bruno" &&
            before.authSessionRef === event.authSessionRef &&
            before.status === 200 &&
            before.seq < event.seq,
        ),
    );
    requireFields(
      selected
        ? {}
        : {
            requestRef:
              "Invierte las cuentas y conserva una consulta propia seguida de la ajena con esa misma sesión.",
          },
    );
    const denied=events.find(event=>event.kind==='order'&&event.orderId===203&&event.identity==='anonymous'&&event.status===401&&event.seq>selected!.seq&&events.some(before=>before.kind==='logout'&&before.seq>selected!.seq&&before.seq<event.seq&&before.authSessionRef===selected!.authSessionRef));
    requireFields(denied?{}:{requestRef:'Después de invertir las cuentas, cierra la sesión y vuelve a pedir el pedido ajeno. Conserva también ese rechazo sin sesión.'});
    refs = [selected!,denied!];
    checks = [
      "Cierre de sesión seguido de consulta anónima rechazada con 401",
      "Comparación repetida desde Bruno con pedido propio y ajeno",
      "La propiedad no se confunde con tener una sesión",
    ];
  } else if (kind === "preference-transfer") {
    requireValue(e.comparisonRunId, "Abre la propuesta corregida.", 409);
    const corrected = await eventsFor(e.comparisonRunId);
    requireValue(
      corrected.run.campaign === c.id &&
        corrected.run.generation === c.generation &&
        corrected.run.chapter === n,
      "La propuesta es de otra copia.",
      409,
    );
    const selected = corrected.events.find(
      (event) =>
        event.requestId === input.requestRef &&
        event.kind === "profile-update" &&
        event.status === 200 &&
        !event.internalField &&
        event.userId === "user-demo-pera" &&
        corrected.events.some(
          (before) =>
            before.kind === "profile-update" &&
            before.status === 200 &&
            !before.internalField &&
            before.authSessionRef === event.authSessionRef &&
            before.seq < event.seq &&
            before.preference !== event.preference,
        ) &&
        corrected.events.some(
          (after) =>
            after.kind === "profile" &&
            after.authSessionRef === event.authSessionRef &&
            after.seq > event.seq &&
            after.preference === event.preference,
        ),
    );
    requireFields(
      selected
        ? {}
        : {
            requestRef:
              "Guarda un valor permitido diferente del primero y léelo después en el perfil con la misma sesión de la propuesta.",
          },
    );
    const statuses=[200,400].map(status=>corrected.events.find(event=>event.kind==='integration-preview'&&event.status===status&&event.authSessionRef===selected!.authSessionRef&&!event.internalDetail));
    requireFields(statuses.every(Boolean)?{}:{requestRef:'Comprueba también una referencia válida y otra inválida en la integración de la propuesta: 200 y 400, sin detalles internos.'});
    refs = [selected!,...statuses as StoreEvent[]];
    fields = { preference: selected!.preference! };
    checks = [
      "Otro valor permitido guardado en la propuesta",
      "Lectura posterior confirma persistencia de ese valor",
      "Respuestas 200 y 400 contrastadas sin revelar detalles internos",
    ];
  } else if (kind === "plain-review") {
    const selected = events.find(
      (event) =>
        event.requestId === input.requestRef &&
        event.kind === "review-read" &&
        event.userId === "user-bruno" &&
        plainContent(event.input) &&
        events.some(
          (before) =>
            before.kind === "review-write" &&
            before.userId === "user-alba" &&
            before.reviewId === event.reviewId &&
            before.seq < event.seq,
        ),
    );
    requireFields(
      selected
        ? {}
        : {
            requestRef:
              "Guarda una reseña de texto normal como Alba y elige su lectura posterior como Bruno.",
          },
    );
    const origin = process.env.UG_EVALUATOR_STORE_ORIGIN ?? storeOrigin;
    await inBrowser(e.runId!, async (context, page) => {
      await login(context, "Bruno");
      await page.goto(
        origin + "/resenas?reviewId=" + encodeURIComponent(selected!.reviewId!),
      );
      const frame = page.frameLocator("iframe");
      await frame.locator('html[data-ready="yes"]').waitFor();
      requireValue(
        (await frame.locator("#mensaje").textContent()) === selected!.input &&
          (await frame.locator("#marca").getAttribute("data-demo")) === "",
        "El control de texto normal no se ha reproducido sin marca de ejecución.",
        409,
      );
    });
    refs = [selected!];
    fields = { reviewId: selected!.reviewId! };
    checks = [
      "Reseña normal de Alba recibida como Bruno",
      "Representación repetida en navegador independiente sin marca",
    ];
  }
  e.review = {
    runId: e.runId!,
    at: new Date().toISOString(),
    requestRefs: refs.map((event) => event.requestId),
    checks,
    fields,
  };
  return {
    message:
      "Repaso contrastado con una prueba nueva. Puedes continuar con la comparación y la conclusión.",
    review: e.review,
  };
}
