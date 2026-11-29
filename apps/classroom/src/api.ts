export class ApiError extends Error {
  constructor(
    message: string,
    public fields: Record<string, string> = {},
  ) {
    super(message);
  }
}
let csrf = "";
export const setCsrf = (value: string) => {
  csrf = value;
};
export async function api<T = any>(path: string, body?: unknown): Promise<T> {
  let response:Response;
  try{response = await fetch(path, {
    method: body === undefined ? "GET" : "POST",
    ...(body===undefined?{signal:AbortSignal.timeout(15000)}:{}),
    headers:
      body === undefined
        ? {}
        : { "Content-Type": "application/json", "X-UG-CSRF": csrf },
    body: body === undefined ? undefined : JSON.stringify(body),
  });}catch{throw new ApiError(body===undefined?'El escritorio no responde. Comprueba que el juego sigue abierto y vuelve a intentar.':'No se ha recibido confirmación. Revisa el estado antes de repetir la acción; tu progreso ya guardado se conserva.');}
  let data:any;try{data=await response.json();}catch{throw new ApiError('El servicio devolvió una respuesta inesperada (HTTP '+response.status+'). Vuelve al escritorio y comprueba la conexión local.');}
  if (!response.ok)
    throw new ApiError(
      data.error ?? "No se ha podido completar la operación.",
      data.fields,
    );
  return data;
}
