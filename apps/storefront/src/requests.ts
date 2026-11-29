export interface RequestTemplate {
  method: string;
  path: string;
  body: string;
}
export interface ObservedRequest extends RequestTemplate {
  requestId: string;
  status: number;
  response: string;
}
export function templates(context:{requestTemplates?:RequestTemplate[]}):RequestTemplate[]{return context.requestTemplates??[];}
const key = (copy: string) => "ug-requests/" + copy;
export function history(copy: string): ObservedRequest[] {
  try {
    return JSON.parse(sessionStorage.getItem(key(copy)) ?? "[]");
  } catch {
    return [];
  }
}
export function labRequest(
  copy: string,
  chapter: number,
  request: RequestTemplate,
  allowed:RequestTemplate[],
): Promise<ObservedRequest> {
  let url: URL;
  try {
    url = new URL(request.path, location.origin);
  } catch {
    return Promise.reject(
      new Error("La dirección no tiene un formato válido."),
    );
  }
  if (
    url.origin !== location.origin ||
    url.username ||
    url.password ||
    url.hash ||
    !allowed.some(
      (template) =>
        new URL(template.path, location.origin).pathname === url.pathname &&
        template.method === request.method,
    )
  )
    return Promise.reject(
      new Error(
        "Esta mesa permite editar las rutas de API de este expediente, dentro de la tienda. Revisa también si el método corresponde a esa ruta.",
      ),
    );
  if (request.method !== "GET") {
    try {
      JSON.parse(request.body);
    } catch (error) {
      return Promise.reject(
        new Error(
          "JSON no válido. No se ha enviado la petición: " +
            (error as Error).message,
        ),
      );
    }
  }
  request = { ...request, path: url.pathname + url.search };
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open(request.method, request.path, true);
    xhr.withCredentials = true;
    xhr.timeout = 10000;
    xhr.setRequestHeader("X-UG-Copy", copy);
    if (request.method !== "GET")
      xhr.setRequestHeader("Content-Type", "application/json");
    xhr.onerror = () =>
      reject(
        new Error(
          "No llega la respuesta. Revisa el diagnóstico del laboratorio.",
        ),
      );
    xhr.ontimeout = () => reject(new Error("La tienda no respondió a tiempo."));
    xhr.onload = () => {
      const observation = {
        ...request,
        requestId: xhr.getResponseHeader("X-Lab-Request") ?? "",
        status: xhr.status,
        response: xhr.responseText,
      };
      const all = history(copy);
      sessionStorage.setItem(
        key(copy),
        JSON.stringify([...all, observation].slice(-30)),
      );
      resolve(observation);
    };
    xhr.send(request.method === "GET" ? null : request.body);
  });
}
