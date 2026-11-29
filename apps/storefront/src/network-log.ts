export interface ObservedRequest {
  id: string;
  method: string;
  resource: string;
  fullUrl: string;
  status: number;
  kind: "fetch" | "script";
  at: string;
  responseText: string;
}

const entries: ObservedRequest[] = [];
const listeners = new Set<() => void>();
let installed = false;
let seq = 0;

function emit() {
  for (const listener of listeners) listener();
}

function pushEntry(entry: Omit<ObservedRequest, "id" | "at">) {
  seq += 1;
  entries.push({
    ...entry,
    id: `net-${seq}`,
    at: new Date().toLocaleTimeString("es-ES"),
  });
  if (entries.length > 40) entries.splice(0, entries.length - 40);
  emit();
}

/** Captura peticiones HTTP reales de la tienda sin alterar respuestas ni tocar cookies. */
export function installNetworkObserver() {
  if (installed || typeof window === "undefined") return;
  installed = true;
  const nativeFetch = window.fetch.bind(window);
  window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    const rawUrl =
      typeof input === "string"
        ? input
        : input instanceof URL
          ? input.toString()
          : input.url;
    const headers = new Headers(
      init?.headers ?? (input instanceof Request ? input.headers : undefined),
    );
    const isInternal =
      headers.get("X-UG-Inspector") === "1" || rawUrl.includes("/api/lab/cookies");
    const method = (
      init?.method ??
      (input instanceof Request ? input.method : "GET")
    ).toUpperCase();
    const response = await nativeFetch(input, init);
    if (!isInternal) {
      const resolved = new URL(rawUrl, location.origin);
      const resource = resolved.pathname + resolved.search;
      let responseText = "";
      try {
        responseText = await response.clone().text();
      } catch {
        responseText = "";
      }
      pushEntry({
        method,
        resource,
        fullUrl: resolved.href,
        status: response.status,
        kind: "fetch",
        responseText,
      });
    }
    return response;
  };
}

export function recordLoadedScript(resource: string, status: number) {
  const resolved = new URL(resource, location.origin);
  if (entries.some((e) => e.kind === "script" && e.resource === resource)) return;
  pushEntry({
    method: "GET",
    resource,
    fullUrl: resolved.href,
    status,
    kind: "script",
    responseText: "",
  });
}

export async function loadScriptPreview(id: string, fullUrl: string) {
  const response = await window.fetch(fullUrl, {
    headers: { "X-UG-Inspector": "1" },
  });
  const text = await response.text();
  const target = entries.find((e) => e.id === id);
  if (target) {
    target.responseText = text;
    emit();
  }
  return text;
}

export function getObservedRequests(): ObservedRequest[] {
  return [...entries];
}

export function subscribeNetworkLog(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
