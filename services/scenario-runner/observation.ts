import { demoPayload, FORMAT_SAMPLE } from "../../shared/act-four.ts";
import { jsonFile } from "../../shared/runtime.ts";
import type {
  Campaign,
  ChapterObservation,
  StoreEvent,
} from "../../shared/types.ts";
import { eventsFor } from "./store-client.ts";

const AUTO_DETECT = new Set([1, 7, 9, 11, 12, 15]);
const demoUser = jsonFile<{ accounts: { id: string; name: string }[] }>(
  "content/es/campaign/fixtures.json",
).accounts.find((a) => a.name === "demo.pera")!;

const DEFAULT_SPEAKER: Record<number, string> = {
  1: "Sam",
  2: "Vera",
  3: "Vera",
  4: "Lara",
  5: "Mara",
  6: "Alba",
  7: "Nico",
  8: "Lara",
  9: "Mara",
  10: "Alba",
  11: "Nico",
  12: "Vera",
  13: "Nico",
  14: "Lara",
  15: "Mara",
  16: "Sam",
  17: "Vera",
  18: "Nico",
  19: "Lara",
  20: "Alba",
};

const WAITING_COPY: Record<number, string> = {
  1: "Tengo a una clienta esperando la ficha de Pera del huerto. Abre la tienda para ver qué sale ahora.",
  2: "Abre la tienda para ver qué petición lanza cuando carga Pera del huerto.",
  3: "Abre la ficha de Pera del huerto en la tienda para leer su respuesta en Red.",
  4: "Abre Pera del huerto para probar la edición local con el Inspector.",
  5: "Abre Pera del huerto para dejar constancia de los tres precios antes de proponer el arreglo.",
  6: "Abre la tienda y entra desde la ficha de la pera en el enlace antiguo «Verano sin colas».",
  7: "Abre «Mi cuenta» en la tienda para comprobar la cuenta de pruebas de la campaña.",
  8: "Mira «Mi cuenta» antes de entrar y después de iniciar sesión con la cuenta de pruebas.",
  9: "Comprueba «Mi cuenta» con sesión abierta, cierra sesión y vuelve a consultar.",
  10: "Entra en «Mis pedidos» como Alba para comprobar qué ocurre con el pedido 203 y el 204.",
  11: "Abre «Mesa de peticiones» en la tienda y repite dos consultas GET como Alba.",
  12: "En «Mesa de peticiones» guarda una preferencia de notificaciones y consúltala después.",
  13: "Compara qué devuelve el soporte antes y después de probar el campo adicional en tu perfil.",
  14: "Prueba las respuestas de soporte y las peticiones de error desde «Mesa de peticiones».",
  15: "Reproduce las comprobaciones en la copia de práctica y luego contrástalas en la propuesta corregida.",
  16: "Abre «Pedido de práctica» y prueba una cantidad fuera de lo que deja el formulario.",
  17: "Abre «Descripciones» y guarda la marca de formato para comprobar los dos campos.",
  18: "Abre «Mensaje de campaña» y añade tu marca única al parámetro de la dirección.",
  19: "Abre «Mensaje de campaña» con la muestra explicada de esta ejecución.",
  20: "Guarda la reseña como Alba y ábrela después como Bruno.",
};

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

function preferencePair(events: StoreEvent[]) {
  return events.some(
    (e) =>
      e.kind === "profile-update" &&
      e.userId === demoUser.id &&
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
}

function escalation(events: StoreEvent[]) {
  return events.some(
    (e) =>
      e.kind === "profile-update" &&
      e.status === 200 &&
      e.internalField &&
      e.supportAccess &&
      e.userId === demoUser.id &&
      events.some(
        (b) =>
          b.kind === "support" &&
          b.status === 403 &&
          b.authSessionRef === e.authSessionRef &&
          b.seq < e.seq,
      ) &&
      events.some(
        (a) =>
          a.kind === "support" &&
          a.status === 200 &&
          a.authSessionRef === e.authSessionRef &&
          a.seq > e.seq,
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
      e.userId === demoUser.id &&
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

/**
 * Resume lo que el jugador ha hecho realmente en la copia de tienda
 * para que Sam, Lara y el equipo reaccionen sin papeleo previo.
 */
export async function observeChapter(
  c: Campaign,
  n: number,
): Promise<ChapterObservation> {
  const autoDetect = AUTO_DETECT.has(n);
  const entry = c.entries[n];
  const baseSpeaker = DEFAULT_SPEAKER[n] ?? "Lara";
  if (!entry?.runId) {
    return {
      chapter: n,
      hasRun: false,
      autoDetect,
      ready: false,
      speaker: baseSpeaker,
      tone: "waiting",
      reaction: WAITING_COPY[n] ?? "Abre la tienda de práctica para investigar.",
      seenCount: 0,
    };
  }

  let run: Awaited<ReturnType<typeof eventsFor>>["run"];
  let events: StoreEvent[];
  try {
    const res = await eventsFor(entry.runId);
    run = res.run;
    events = res.events;
  } catch {
    return {
      chapter: n,
      hasRun: false,
      autoDetect,
      ready: false,
      speaker: baseSpeaker,
      tone: "waiting",
      reaction: WAITING_COPY[n] ?? "Abre la tienda de práctica para investigar.",
      seenCount: 0,
    };
  }

  if (run.campaign !== c.id || run.generation !== c.generation || run.chapter !== n) {
    return {
      chapter: n,
      hasRun: false,
      autoDetect,
      ready: false,
      speaker: baseSpeaker,
      tone: "waiting",
      reaction: WAITING_COPY[n] ?? "Prepara de nuevo la copia para este expediente.",
      seenCount: 0,
    };
  }

  const obs = (
    ready: boolean,
    speaker: string,
    tone: ChapterObservation["tone"],
    reaction: string,
    triedProducts?: number[],
  ): ChapterObservation => ({
    chapter: n,
    hasRun: true,
    autoDetect,
    ready,
    speaker,
    tone,
    reaction,
    seenCount: events.length,
    ...(triedProducts?.length ? { triedProducts } : {}),
  });

  const pear = events.filter((e) => e.productId === 2);
  const lastPear = pear.at(-1);
  const profiles = events.filter((e) => e.kind === "profile");
  const logins = events.filter((e) => e.kind === "login" && e.status === 200);

  switch (n) {
    case 1: {
      const productAndMissing = events.filter(
        (e) => e.kind === "product" || e.kind === "missing-product",
      );
      const triedProducts = [
        ...new Set(
          events
            .filter((e) => e.kind === "product" && typeof e.productId === "number")
            .map((e) => e.productId!),
        ),
      ];
      if (!productAndMissing.length) {
        return obs(
          false,
          "Sam",
          "info",
          "Ya tienes la tienda abierta. Mira qué zumo aparece nada más entrar y qué número muestra la barra de direcciones.",
          triedProducts,
        );
      }
      const hadTransition =
        !!lastPear && events.some((e) => e.productId === 1 && e.seq < lastPear.seq);
      if (hadTransition) {
        return obs(
          true,
          "Sam",
          "ready",
          "¡Justo esa! Pasaste de ?id=1 (Naranja de barrio) a ?id=2 y apareció Pera del huerto. Ya se la puedo mandar a la clienta.",
          triedProducts,
        );
      }
      const latest = productAndMissing.at(-1)!;
      if (latest.kind === "missing-product") {
        const attempted = latest.resource.replace("/api/products?id=", "?id=");
        return obs(
          false,
          "Lara",
          "warn",
          `El servidor respondió 404 para ${attempted}: esa ficha no existe. Prueba otro número cercano al 1 arriba en la dirección.`,
          triedProducts,
        );
      }
      if (latest.productId === 2) {
        return obs(
          false,
          "Lara",
          "warn",
          "Ya viste Pera del huerto (?id=2). Para confirmar el contraste del enlace roto, carga también ?id=1 y vuelve al 2.",
          triedProducts,
        );
      }
      if (latest.productId === 1) {
        return obs(
          false,
          "Sam",
          "info",
          "Ves lo mismo que yo: ?id=1 abre Naranja de barrio, aunque mi nota dice Pera del huerto. Cambia el número final de la dirección.",
          triedProducts,
        );
      }
      return obs(
        false,
        "Sam",
        "warn",
        `Acabas de abrir «${latest.name}» (?id=${latest.productId}). Buen zumo, pero el cliente espera Pera del huerto. Prueba otro número.`,
        triedProducts,
      );
    }
    case 2:
      return pear.length
        ? obs(
            true,
            "Vera",
            "ready",
            "Ya llegó a tu copia la consulta de Pera del huerto. Si miraste la pestaña Red al cargarla, escribe abajo el método y la dirección de /api/products?id=2.",
          )
        : obs(
            false,
            "Vera",
            "info",
            "Abre las herramientas del navegador en Red dentro de la tienda y entra en Pera del huerto (?id=2).",
          );
    case 3:
      return pear.length
        ? obs(
            true,
            "Vera",
            "ready",
            "Tenemos registrada la carga de Pera del huerto. Compárame el precio de la hoja de Sam (210 cént.) con el campo priceCents del JSON y lo que se ve en grande.",
          )
        : obs(
            false,
            "Vera",
            "info",
            "Carga Pera del huerto (?id=2) con la pestaña Red abierta para leer su respuesta JSON.",
          );
    case 4:
      if (!pear.length) {
        return obs(
          false,
          "Lara",
          "info",
          "Abre Pera del huerto, edita su nombre con Inspeccionar y recarga después la ficha.",
        );
      }
      if (pear.length === 1) {
        return obs(
          false,
          "Lara",
          "warn",
          "Veo una carga de Pera del huerto. Cuando cambies el título en Inspeccionar, recarga la página para comprobar qué vuelve del servidor.",
        );
      }
      return obs(
        true,
        "Lara",
        "ready",
        "Registrada la recarga después de editar en tu pantalla. Cuéntame abajo qué escribiste y qué nombre restauró el servidor.",
      );
    case 5:
      return pear.length
        ? obs(
            true,
            "Mara",
            "ready",
            "Ya tenemos la consulta de Pera del huerto en esta copia. Resume los tres precios y los pasos para que cualquiera lo repita antes de pasar al arreglo.",
          )
        : obs(
            false,
            "Mara",
            "info",
            "Abre Pera del huerto (?id=2) antes de enviar los pasos a la mesa de revisión.",
          );
    case 6: {
      const hit = events.some(
        (e) =>
          e.kind === "campaign-resource" &&
          e.resource === "/assets/verano-demo.js",
      );
      return hit
        ? obs(
            true,
            "Alba",
            "ready",
            "Acabamos de ver la petición a /assets/verano-demo.js. Mira dentro qué usuario y contraseña ficticia dejó publicados la campaña.",
          )
        : obs(
            false,
            "Alba",
            "info",
            "Desde Pera del huerto entra en «Verano sin colas» y localiza en Red el archivo /assets/verano-demo.js.",
          );
    }
    case 7: {
      const profile = profiles.find(
        (p) =>
          p.status === 200 &&
          p.userId === demoUser.id &&
          logins.some(
            (l) => l.authSessionRef === p.authSessionRef && l.seq < p.seq,
          ),
      );
      if (profile) {
        return obs(
          true,
          "Nico",
          "ready",
          "Entraste con demo.pera y consultaste su perfil con la misma sesión. Ya queda comprobado que esa cuenta sigue viva.",
        );
      }
      if (logins.some((l) => l.userId === demoUser.id)) {
        return obs(
          false,
          "Nico",
          "warn",
          "El acceso con demo.pera funcionó. Falta consultar «Mi cuenta» (/api/me) ya dentro de esa sesión.",
        );
      }
      return obs(
        false,
        "Nico",
        "info",
        "Abre «Mi cuenta» en la tienda y prueba la cuenta ficticia de la campaña anterior.",
      );
    }
    case 8: {
      const login = logins.find(
        (l) =>
          l.userId === demoUser.id &&
          profiles.some((p) => p.status === 401 && p.seq < l.seq),
      );
      const after =
        login &&
        profiles.find(
          (p) =>
            p.status === 200 &&
            p.authSessionRef === login.authSessionRef &&
            p.seq > login.seq,
        );
      if (login && after) {
        return obs(
          true,
          "Lara",
          "ready",
          "Tenemos el antes (401) y el después (200) de iniciar sesión. Revisa en Cookies cómo se llama la cookie y si lleva HttpOnly.",
        );
      }
      return obs(
        false,
        "Lara",
        "info",
        "Consulta «Mi cuenta» primero sin sesión (verás 401) y vuelve a entrar con demo.pera mirando Cookies en tu navegador.",
      );
    }
    case 9: {
      const logout = events.find(
        (e) =>
          e.kind === "logout" &&
          e.userId === demoUser.id &&
          e.revoked &&
          profiles.some(
            (p) =>
              p.status === 200 &&
              p.authSessionRef === e.authSessionRef &&
              p.seq < e.seq,
          ),
      );
      const deniedAfter =
        logout && profiles.some((p) => p.status === 401 && p.seq > logout.seq);
      if (deniedAfter) {
        return obs(
          true,
          "Mara",
          "ready",
          "El servidor cerró la sesión de demo.pera y rechazó la consulta posterior con 401. Así se comprueba un cierre real.",
        );
      }
      if (logout) {
        return obs(
          false,
          "Mara",
          "warn",
          "Pulsaste cerrar sesión, pero falta hacer una nueva consulta al perfil (/api/me) para demostrar que ahora responde 401.",
        );
      }
      return obs(
        false,
        "Mara",
        "info",
        "Entra en «Mi cuenta», comprueba tu perfil, cierra sesión y vuelve a consultar /api/me.",
      );
    }
    case 10: {
      const orders = events.filter((e) => e.kind === "order" && e.status === 200);
      const foreign = orders.find(
        (e) =>
          e.orderId === 204 &&
          e.userId === "user-alba" &&
          e.ownerId === "user-bruno" &&
          orders.some(
            (p) =>
              p.orderId === 203 &&
              p.userId === "user-alba" &&
              p.ownerId === "user-alba" &&
              p.authSessionRef === e.authSessionRef &&
              p.seq < e.seq,
          ),
      );
      const owner = orders.find(
        (e) =>
          e.orderId === 204 &&
          e.userId === "user-bruno" &&
          e.ownerId === "user-bruno",
      );
      if (foreign && owner) {
        return obs(
          true,
          "Alba",
          "ready",
          "Ya está comprobado en dos sesiones distintas: como Alba viste el 203 y el 204 de otro vecino, y como Bruno confirmaste que el 204 es suyo.",
        );
      }
      if (foreign) {
        return obs(
          false,
          "Alba",
          "warn",
          "Con mi cuenta ya se abrió el 203 y el 204 ajeno. Falta entrar como Bruno para contrastar a quién pertenece el 204.",
        );
      }
      return obs(
        false,
        "Alba",
        "info",
        "Con sesión de Alba abre su pedido 203 y prueba el 204 en la dirección; luego contrasta como Bruno.",
      );
    }
    case 11: {
      const albaGets = events.filter(
        (e) =>
          e.kind === "order" &&
          e.status === 200 &&
          e.method === "GET" &&
          e.userId === "user-alba",
      );
      const hasPair = albaGets.some((first, idx) =>
        albaGets
          .slice(idx + 1)
          .some(
            (second) =>
              second.resource === first.resource &&
              second.authSessionRef === first.authSessionRef,
          ),
      );
      if (hasPair) {
        return obs(
          true,
          "Nico",
          "ready",
          "Ya recibimos las dos peticiones GET repetidas desde Mesa de peticiones con la sesión de Alba.",
        );
      }
      return obs(
        false,
        "Nico",
        albaGets.length ? "warn" : "info",
        albaGets.length
          ? "Tenemos una consulta de Alba; envíala una segunda vez igual desde Mesa de peticiones para comparar ambas referencias."
          : "Entra como Alba y repite dos veces la misma consulta GET en «Mesa de peticiones».",
      );
    }
    case 12: {
      if (preferencePair(events)) {
        return obs(
          true,
          "Vera",
          "ready",
          "Recibido el PATCH permitido y comprobado en la lectura siguiente de /api/me que la preferencia se guardó.",
        );
      }
      return obs(
        false,
        "Vera",
        "info",
        "Envía la preferencia en «Mesa de peticiones» con demo.pera y vuelve a consultar GET /api/me para verla guardada.",
      );
    }
    case 13:
      return escalation(events)
        ? obs(
            true,
            "Nico",
            "ready",
            "Vimos soporte denegado (403), el PATCH con el campo interno y el acceso posterior permitido (200). Anota abajo los resultados.",
          )
        : obs(
            false,
            "Nico",
            "info",
            "Prueba en «Mesa de peticiones» qué pasa al entrar a soporte antes, tras añadir `supportAccess: true` y releyendo /api/me.",
          );
    case 14: {
      const checks = [
        events.some(
          (e) =>
            e.kind === "support" &&
            e.status === 200 &&
            e.identity === "soporte.vera",
        ),
        events.some(
          (e) =>
            e.kind === "support" && e.status === 401 && e.identity === "anonymous",
        ),
        events.some(
          (e) =>
            e.kind === "support" && e.status === 403 && e.identity === "demo.pera",
        ),
        events.some(
          (e) =>
            e.kind === "integration-preview" &&
            e.status === 400 &&
            e.internalDetail,
        ),
        events.some((e) => e.kind === "missing-product" && e.status === 404),
        events.some(
          (e) =>
            e.kind === "legacy-support" && e.status === 200 && e.allowed === false,
        ),
      ];
      const done = checks.filter(Boolean).length;
      if (done === 6) {
        return obs(
          true,
          "Lara",
          "ready",
          "Los 6 casos (200 soporte, 401, 403, 400 con traza, 404 y ruta heredada) están registrados. Completa los códigos y el detalle abajo.",
        );
      }
      return obs(
        false,
        "Lara",
        done > 0 ? "warn" : "info",
        `Llevas ${done} de 6 respuestas probadas. Completa las consultas que faltan en la tienda y «Mesa de peticiones».`,
      );
    }
    case 15: {
      const legacyOk = orderPair(events, false) && escalation(events);
      let correctedOk = false;
      if (entry.comparisonRunId) {
        try {
          const corrected = await eventsFor(entry.comparisonRunId);
          correctedOk =
            corrected.run.chapter === 15 &&
            orderPair(corrected.events, true) &&
            preferencePair(corrected.events) &&
            blockedEscalation(corrected.events);
        } catch {
          correctedOk = false;
        }
      }
      if (legacyOk && correctedOk) {
        return obs(
          true,
          "Mara",
          "ready",
          "Todas las parejas de práctica y de la copia corregida están comprobadas. El arreglo bloquea lo ajeno sin romper lo legítimo.",
        );
      }
      if (legacyOk) {
        return obs(
          false,
          "Mara",
          "warn",
          "La práctica ya tiene los dos fallos reproducidos. Ahora abre la versión corregida y repite las parejas con Alba y demo.pera.",
        );
      }
      return obs(
        false,
        "Mara",
        "info",
        "Reproduce primero los fallos (203/204 con Alba y cambio interno con demo.pera) y después compáralos con la copia corregida.",
      );
    }
    case 16: {
      const ok = events.some(
        (e) =>
          e.kind === "practice-order-write" &&
          e.status === 201 &&
          e.userId === "user-demo-pera" &&
          typeof e.quantity === "number" &&
          (!Number.isInteger(e.quantity) || e.quantity < 1 || e.quantity > 20) &&
          events.some(
            (r) =>
              r.kind === "practice-order-read" &&
              r.quantity === e.quantity &&
              r.authSessionRef === e.authSessionRef &&
              r.seq > e.seq,
          ),
      );
      return ok
        ? obs(
            true,
            "Sam",
            "ready",
            "El servidor guardó tu cantidad fuera de rango y la devolvió en el pedido 901. Anota esa cifra abajo.",
          )
        : obs(
            false,
            "Sam",
            "info",
            "Envía desde Mesa de peticiones una cantidad fuera de 1..20 como demo.pera y vuelve a leer el pedido 901.",
          );
    }
    case 17: {
      const ok = events.some(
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
      );
      return ok
        ? obs(
            true,
            "Vera",
            "ready",
            "La muestra de formato está guardada y leída de nuevo. Indica abajo cómo salió cada uno de los dos campos.",
          )
        : obs(
            false,
            "Vera",
            "info",
            `Envía la muestra ${FORMAT_SAMPLE} en «Descripciones» como demo.pera y vuelve a cargarla.`,
          );
    }
    case 18: {
      const marker = "MARCA-PERA-" + run.id.slice(0, 8);
      const rendered = events.some(
        (e) =>
          e.kind === "message-render" &&
          e.input === marker &&
          e.identity === "anonymous",
      );
      const src = events.some((e) => e.kind === "message-source");
      return rendered && src
        ? obs(
            true,
            "Nico",
            "ready",
            "Cargaste la marca en la página y abriste el fragmento de código. Anota entrada, función, destino y propiedad abajo.",
          )
        : obs(
            false,
            "Nico",
            rendered || src ? "warn" : "info",
            `Carga ?mensaje=${marker} en la campaña de mensaje y abre también su fragmento de JavaScript público.`,
          );
    }
    case 19: {
      const sample = demoPayload(run.demo_nonce);
      const ok =
        events.some(
          (e) =>
            e.kind === "message-render" &&
            e.input === sample &&
            e.identity === "anonymous",
        ) && events.some((e) => e.kind === "message-source" && e.status === 200);
      return ok
        ? obs(
            true,
            "Lara",
            "ready",
            "Ya probaste la muestra en «Mensaje de campaña» y revisaste su script. Elige abajo la petición y el efecto observado.",
          )
        : obs(
            false,
            "Lara",
            "info",
            "Carga en «Mensaje de campaña» la muestra de demostración con el nonce de esta copia y revisa su script.",
          );
    }
    case 20: {
      const write = events.find(
        (e) =>
          e.kind === "review-write" &&
          e.input === demoPayload(run.demo_nonce) &&
          e.userId === "user-alba",
      );
      const readByBruno =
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
        );
      return readByBruno
        ? obs(
            true,
            "Alba",
            "ready",
            `Alba guardó la reseña (${write!.reviewId}) y Bruno ya la recibió en otra sesión. Indícalo abajo para verificarla.`,
          )
        : obs(
            false,
            "Alba",
            write ? "warn" : "info",
            write
              ? `Alba guardó la reseña ${write.reviewId}. Ahora abre «Reseñas» entrando como Bruno.`
              : "Entra como Alba en «Reseñas», publica la muestra con tu nonce y léela después como Bruno.",
          );
    }
    default:
      return obs(false, baseSpeaker, "info", "Investiga en la copia de tienda y comprueba lo encontrado.");
  }
}
