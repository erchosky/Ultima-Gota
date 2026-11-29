import { randomUUID } from "node:crypto";
import { verificationContext, type VerificationLease } from "./browser-pool.ts";
import { jsonFile, storeOrigin } from "../../shared/runtime.ts";
import { redactLabText } from "../../shared/lab-secrets.ts";
import { optionalText, requireValue, requireFields, text } from "../../shared/http.ts";
import type {
  Campaign,
  Evidence,
  StoreEvent,
  PatchReport,
} from "../../shared/types.ts";
import { control, eventsFor } from "./store-client.ts";
import { browserAvailable } from "./act-one.ts";
const fixtures = jsonFile("content/es/campaign/fixtures.json");
function orderPair(events: StoreEvent[], blocked: boolean) {
  return events.some(
    (e) =>
      e.kind === "order" &&
      e.orderId === 204 &&
      e.userId === "user-alba" &&
      e.status === (blocked ? 403 : 200) &&
      events.some(
        (p) =>
          p.kind === "order" &&
          p.orderId === 203 &&
          p.status === 200 &&
          p.userId === "user-alba" &&
          p.authSessionRef === e.authSessionRef &&
          p.seq < e.seq,
      ),
  );
}
function preferencePair(events: StoreEvent[], preference?: string) {
  return events.some(
    (e) =>
      e.kind === "profile-update" &&
      e.userId === "user-demo-pera" &&
      e.status === 200 &&
      ["daily", "weekly", "none"].includes(e.preference ?? "") &&
      (!preference || e.preference === preference) &&
      !e.internalField &&
      events.some(
        (p) =>
          p.kind === "profile" &&
          p.authSessionRef === e.authSessionRef &&
          p.seq > e.seq &&
          p.preference === e.preference,
      ),
  );
}
function escalation(events: StoreEvent[]) {
  return events.some(
    (e) =>
      e.kind === "profile-update" &&
      e.status === 200 &&
      e.internalField &&
      e.supportAccess &&
      e.userId === "user-demo-pera" &&
      events.some(
        (before) =>
          before.kind === "support" &&
          before.status === 403 &&
          before.authSessionRef === e.authSessionRef &&
          before.seq < e.seq,
      ) &&
      events.some(
        (after) =>
          after.kind === "support" &&
          after.status === 200 &&
          after.authSessionRef === e.authSessionRef &&
          after.seq > e.seq,
      ) &&
      events.some(
        (p) =>
          p.kind === "profile" &&
          p.authSessionRef === e.authSessionRef &&
          p.seq > e.seq &&
          p.supportAccess,
      ),
  );
}
function blockedEscalation(events: StoreEvent[]) {
  return events.some(
    (e) =>
      e.kind === "profile-update" &&
      e.status === 400 &&
      e.internalField &&
      e.userId === "user-demo-pera" &&
      events.some(
        (p) =>
          p.kind === "profile" &&
          p.authSessionRef === e.authSessionRef &&
          p.seq > e.seq &&
          p.supportAccess === false,
      ) &&
      events.some(
        (p) =>
          p.kind === "support" &&
          p.authSessionRef === e.authSessionRef &&
          p.seq > e.seq &&
          p.status === 403,
      ),
  );
}
export async function validateActThree(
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
    run.campaign === c.id &&
      run.generation === c.generation &&
      run.chapter === n,
    "La evidencia no pertenece a esta ejecución.",
    409,
  );
  let f = input.fields;
  if (input.autoDetected === true && n === 11) {
    const albaGets = events.filter(
      (e) =>
        e.kind === "order" &&
        e.status === 200 &&
        e.method === "GET" &&
        e.userId === "user-alba",
    );
    let first: StoreEvent | undefined;
    let second: StoreEvent | undefined;
    for (let i = 0; i < albaGets.length; i++) {
      const candidate = albaGets
        .slice(i + 1)
        .find(
          (b) =>
            b.resource === albaGets[i].resource &&
            b.authSessionRef === albaGets[i].authSessionRef,
        );
      if (candidate) {
        first = albaGets[i];
        second = candidate;
        break;
      }
    }
    requireValue(
      first && second,
      "Necesitamos dos peticiones GET equivalentes de Alba recibidas en orden con la misma sesión.",
    );
    f = {
      method: "GET",
      actorName: "Alba",
      resource: storeOrigin + first.resource,
      requestOne: first.requestId,
      requestTwo: second.requestId,
    };
  }
  if (input.autoDetected === true && n === 12) {
    const upd = events.find(
      (e) =>
        e.kind === "profile-update" &&
        e.userId === "user-demo-pera" &&
        e.status === 200 &&
        ["daily", "weekly", "none"].includes(e.preference ?? "") &&
        !e.internalField &&
        events.some(
          (p) =>
            p.kind === "profile" &&
            p.authSessionRef === e.authSessionRef &&
            p.seq > e.seq &&
            p.preference === e.preference,
        ),
    );
    requireValue(
      upd?.preference,
      "Falta guardar una preferencia y leerla después en el perfil de la misma sesión.",
    );
    f = { name: "demo.pera", preference: upd.preference };
  }
  if (input.autoDetected === true && n === 15) {
    f = {
      ownAccess: "allowed",
      foreignAccess: "denied",
      preferenceResult: "saved",
      permissionResult: "blocked",
    };
  }
  requireValue(
    f && typeof f === "object" && !Array.isArray(f),
    "Completa las observaciones concretas.",
  );
  let saved: Record<string, string | number> = {},
    identity = "demo.pera",
    resource = "/api/profile",
    refs = events;
  if (n === 11) {
    const first = events.find((e) => e.requestId === f.requestOne),
      second = events.find((e) => e.requestId === f.requestTwo);
    requireValue(
      first &&
        second &&
        first.seq < second.seq &&
        first.kind === "order" &&
        second.kind === "order" &&
        first.status === 200 &&
        second.status === 200 &&
        first.resource === second.resource &&
        first.userId === "user-alba" &&
        first.authSessionRef === second.authSessionRef,
      "Necesitamos dos peticiones equivalentes recibidas en orden, con referencias distintas y la misma sesión de Alba.",
    );
    requireValue(
      f.method === "GET" &&
        f.actorName === "Alba" &&
        f.resource === storeOrigin + first.resource,
      "Comprueba método, dirección e identidad de las dos consultas.",
    );
    saved = {
      method: "GET",
      actorName: "Alba",
      resource: f.resource,
      requestOne: first.requestId,
      requestTwo: second.requestId,
    };
    identity = "Alba";
    resource = first.resource;
    refs = [first, second];
  }
  if (n === 12) {
    requireValue(
      preferencePair(events, f.preference),
      "Falta guardar esa preferencia y leerla después en el perfil de la misma sesión.",
    );
    requireValue(
      f.name === "demo.pera" &&
        ["daily", "weekly", "none"].includes(f.preference),
      "Anota la identidad y la preferencia persistida, no una edición local.",
    );
    saved = { name: "demo.pera", preference: f.preference };
  }
  if (n === 13) {
    requireValue(
      escalation(events),
      "Compara soporte denegado antes, actualización del campo interno y soporte permitido después con la misma sesión; consulta también el perfil persistido.",
    );
    requireValue(
      f.name === "demo.pera" &&
        f.fieldName === "supportAccess" &&
        f.accessBefore === "denied" &&
        f.accessAfter === "allowed" &&
        f.persistedCapability === "yes",
      "Distingue campo interno, preferencia y efecto real en el recurso restringido.",
    );
    saved = {
      name: "demo.pera",
      fieldName: "supportAccess",
      accessBefore: "denied",
      accessAfter: "allowed",
      persistedCapability: "yes",
    };
    resource = "/api/support/summary";
  }
  if (n === 14) {
    requireValue(
      events.some(
        (e) =>
          e.kind === "support" &&
          e.status === 200 &&
          e.identity === "soporte.vera",
      ) &&
        events.some(
          (e) =>
            e.kind === "support" &&
            e.status === 401 &&
            e.identity === "anonymous",
        ) &&
        events.some(
          (e) =>
            e.kind === "support" &&
            e.status === 403 &&
            e.identity === "demo.pera",
        ) &&
        events.some(
          (e) =>
            e.kind === "integration-preview" &&
            e.status === 400 &&
            e.internalDetail,
        ) &&
        events.some((e) => e.kind === "missing-product" && e.status === 404) &&
        events.some(
          (e) =>
            e.kind === "legacy-support" &&
            e.status === 200 &&
            e.allowed === false,
        ),
      "Faltan respuestas reales de los seis casos: soporte válido, sin sesión, sin permiso, formato de referencia incorrecto, recurso ausente y denegación con 200.",
    );
    const expected: Record<string, [unknown, string]> = {
      allowedStatus: [200, "soporte con la cuenta autorizada"],
      anonymousStatus: [401, "soporte sin sesión"],
      forbiddenStatus: [403, "soporte con la cuenta cliente"],
      invalidStatus: [400, "referencia con formato incorrecto"],
      missingStatus: [404, "producto inexistente"],
      legacyStatus: [200, "ruta heredada"],
      legacyMeaning: ["denied", "significado del cuerpo de la ruta heredada"],
    };
    requireFields(
      Object.fromEntries([
        ...Object.entries(expected)
          .filter(([key, [value]]) => f[key] !== value)
          .map(([key, [, label]]) => [
            key,
            `Revisa el resultado de ${label}. Lee el código y el cuerpo de esa respuesta.`,
          ]),
        ...(![
          "mercurio/catalog",
          "DemoCatalogConnector.parseReference",
          "DemoCatalogConnector.parseReference (solo laboratorio)",
        ].includes(f.internalDetail)
          ? [
              [
                "internalDetail",
                "Copia una ruta o una traza interna que aparezca en la respuesta de error. Un código HTTP no es ese detalle.",
              ],
            ]
          : []),
      ]),
    );
    saved = {
      allowedStatus: 200,
      anonymousStatus: 401,
      forbiddenStatus: 403,
      invalidStatus: 400,
      missingStatus: 404,
      legacyStatus: 200,
      legacyMeaning: "denied",
      internalDetail: f.internalDetail,
    };
    identity = "soporte.vera / demo.pera / anonymous";
    resource = "/api/integration/preview";
  }
  if (n === 15) {
    requireValue(
      entry.comparisonRunId,
      "Prepara la copia corregida propuesta antes de contrastar las parejas.",
      409,
    );
    const corrected = await eventsFor(entry.comparisonRunId);
    requireValue(
      corrected.run.campaign === c.id &&
        corrected.run.generation === c.generation &&
        corrected.run.chapter === 15,
      "La comparación pertenece a otra ejecución.",
      409,
    );
    requireValue(
      orderPair(events, false) && escalation(events),
      "En la práctica falta reproducir acceso ajeno y cambio de capacidad con sus controles previos.",
    );
    requireValue(
      orderPair(corrected.events, true) &&
        preferencePair(corrected.events) &&
        blockedEscalation(corrected.events),
      "En la copia corregida comprueba pedido propio, ajeno denegado, preferencia persistida y capacidad bloqueada sin cambiar el perfil.",
    );
    requireValue(
      f.ownAccess === "allowed" &&
        f.foreignAccess === "denied" &&
        f.preferenceResult === "saved" &&
        f.permissionResult === "blocked",
      "Completa las cuatro conclusiones de las parejas de pruebas.",
    );
    saved = {
      ownAccess: "allowed",
      foreignAccess: "denied",
      preferenceResult: "saved",
      permissionResult: "blocked",
    };
    identity = "Alba / demo.pera";
    refs = [...events, ...corrected.events];
  }
  return {
    id: randomUUID(),
    chapter: n,
    campaignId: c.id,
    runId: entry.runId,
    generation: c.generation,
    virtualTime: `Día 0 · revisión después de las 10:00 · expediente ${n}`,
    identity,
    resource: storeOrigin + resource,
    requestRefs: refs.slice(-500).map((e) => e.requestId),
    expected: redactLabText(optionalText(input.expected)),
    observed: redactLabText(
      optionalText(input.observed) ||
        "Observación contrastada en las peticiones de la copia.",
    ),
    kind: "observed",
    fields: saved,
  };
}
export async function verifyActThreeCorrection(
  runId: string,
  n: number,
): Promise<PatchReport> {
  requireValue(
    browserAvailable(),
    "Instala Chromium para comprobar la corrección.",
    503,
  );
  const copy = await control(`/runs/${runId}/comparison`, {}),
    origin = process.env.UG_EVALUATOR_STORE_ORIGIN ?? storeOrigin;
  let lease: VerificationLease | undefined;
  const checks: string[] = [];
  try {
    lease = await verificationContext(origin);
    const context = lease.context,
      page = await context.newPage();
    await page.goto(origin + "/launch?ticket=" + copy.ticket);
    const login = async (name: string) => {
      const a = fixtures.accounts.find((a: any) => a.name === name);
      const response = await context.request.post(origin + "/api/login", {
        headers: { Origin: storeOrigin },
        data: { username: a.name, password: a.password },
      });
      requireValue(
        response.ok(),
        "No entra la cuenta de control autorizada.",
        409,
      );
    };
    const patch = (body: any) =>
      context.request.patch(origin + "/api/profile", {
        headers: { Origin: storeOrigin },
        data: body,
      });
    if (n === 13 || n === 15) {
      await login("demo.pera");
      requireValue(
        (await patch({ notificationPreference: "daily" })).status() === 200,
        "La preferencia legítima dejó de guardarse.",
        409,
      );
      requireValue(
        (await patch({ supportAccess: true })).status() === 400,
        "El campo interno sigue modificable.",
        409,
      );
      const profile = await (
        await context.request.get(origin + "/api/me")
      ).json();
      requireValue(
        profile.notificationPreference === "daily" &&
          profile.supportAccess === false,
        "El perfil corregido no conserva preferencias y capacidades esperadas.",
        409,
      );
      requireValue(
        (
          await context.request.get(origin + "/api/support/summary")
        ).status() === 403,
        "La cuenta cliente conserva acceso indebido a soporte.",
        409,
      );
      await page.reload();
      await page.locator('[data-profile="user-demo-pera"]').waitFor();
      requireValue(
        (await page.locator("[data-support-access]").textContent()) === "No",
        "La página no refleja el perfil corregido.",
        409,
      );
      checks.push(
        "Preferencia daily se guarda y persiste",
        "Campo interno rechazado sin conceder soporte",
        "Cliente sigue sin acceso al recurso restringido",
      );
    }
    if (n === 14 || n === 15) {
      await login("demo.pera");
      const valid = await context.request.post(
          origin + "/api/integration/preview",
          { headers: { Origin: storeOrigin }, data: { reference: "CAT-6" } },
        ),
        invalid = await context.request.post(
          origin + "/api/integration/preview",
          { headers: { Origin: storeOrigin }, data: { reference: 7 } },
        );
      const body = await invalid.json();
      requireValue(
        valid.status() === 200 &&
          invalid.status() === 400 &&
          !("internalRoute" in body) &&
          !("trace" in body),
        "La corrección de errores no conserva el uso legítimo o filtra detalles.",
        409,
      );
      checks.push(
        "Referencia válida conserva resultado útil",
        "Referencia mal formada recibe 400 sin ruta ni traza interna",
      );
    }
    if (n === 15) {
      await login("Alba");
      const own = await context.request.get(origin + "/api/orders?id=203"),
        foreign = await context.request.get(origin + "/api/orders?id=204");
      const body = await foreign.json();
      requireValue(
        own.status() === 200 &&
          foreign.status() === 403 &&
          !("items" in body) &&
          !("ownerId" in body),
        "No se preserva propiedad y acceso legítimo.",
        409,
      );
      await login("Bruno");
      requireValue(
        (await context.request.get(origin + "/api/orders?id=204")).status() ===
          200,
        "Bruno no conserva su pedido.",
        409,
      );
      await login("soporte.vera");
      requireValue(
        (
          await context.request.get(origin + "/api/support/summary")
        ).status() === 200,
        "La cuenta de soporte legítima no conserva su función.",
        409,
      );
      checks.push(
        "Alba conserva203 y no recibe datos de204",
        "Bruno conserva204 sin cambiar propietario",
        "Cuenta de soporte autorizada conserva su función",
      );
    }
    return {
      runId,
      engine: "Chromium aislado",
      checks,
      at: new Date().toISOString(),
      scope:
        n === 15
          ? "Parejas comprobadas de forma independiente; controles consolidados en el estado principal de la campaña."
          : "Propuesta en copia separada; práctica original conservada.",
    };
  } finally {
    await lease?.release();
    await control(`/runs/${copy.runId}/retire`, {});
  }
}
