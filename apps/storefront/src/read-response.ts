export function parseResponse(text:string,status:number):any {
  try{return JSON.parse(text);}catch{throw new Error('La tienda devolvió una respuesta inesperada (HTTP '+status+'). Comprueba el laboratorio desde el escritorio; lo guardado se conserva.');}
}
export async function readResponse(response:Response):Promise<any>{return parseResponse(await response.text(),response.status);}
