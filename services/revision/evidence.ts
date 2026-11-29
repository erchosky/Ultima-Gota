import { contentFile } from "../../shared/content-cache.ts";

export interface Document { id: string; title: string; machine: string; path: string; source: string; text: string; minLevel:number }
export interface Event { id: string; record: string; time: string; text: string; group: string; local: string }
export const documents = () => contentFile<Document[]>("content/es/season-5/documents.json");
// Las relaciones correctas viven solo en el servidor, nunca en la vista del tablero.
export const events: Event[] = [
  {id:"descarga",record:"web",time:"07:50Z",local:"08:50:00",group:"sesion",text:"visitante-17 · sesión h17 · descarga recurso público de campaña"},
  {id:"entrada",record:"web",time:"07:52Z",local:"08:52:00",group:"sesion",text:"sesión h17 · entrada como demo.pera"},
  {id:"perfil",record:"web",time:"07:54Z",local:"08:54:00",group:"sesion",text:"sesión h17 · modificación de perfil concede soporte"},
  {id:"bruno",record:"soporte",time:"08:55 local",local:"08:55:00",group:"sesion",text:"sesión h17 · consulta pedido 204 de Bruno"},
  {id:"alba",record:"web",time:"07:55:30Z",local:"08:55:30",group:"alba",text:"sesión a203 de Alba · comprobación independiente del pedido 204"},
  {id:"muestra",record:"soporte",time:"09:05 local",local:"09:05:00",group:"sesion",text:"sesión h17 · muestra-soporte.csv · tres filas; sin extracción mayor en estos registros"},
  {id:"preparado",record:"logistica",time:"08:08Z",local:"09:08:00",group:"preparacion",text:"pedido 205 · preparado por almacén · operación prep205"},
  {id:"envio",record:"logistica",time:"08:10Z",local:"09:10:00",group:"mensaje",text:"pedido 205 · enviado por mensaje sin autenticidad verificada · msg88 · sin sesión h17"},
  {id:"operacion",record:"logistica",time:"08:14Z",local:"09:14:00",group:"mercurio",text:"Mercurio · integración legítima · op-mercurio-7 · descuento"},
  {id:"reintento",record:"logistica",time:"08:15Z",local:"09:15:00",group:"mercurio",text:"Mercurio · reintento op-mercurio-7 · descuento duplicado por versión antigua"},
  {id:"recogida",record:"ruta",time:"10:15 local",local:"10:15:00",group:"ruta",text:"Javi · recogida física del pedido 205 firmada a las 10:15"},
];
export const claims = [
  {id:"ivo",text:"«Esto fue Ivo, que dejó una puerta abierta al irse»",doc:"campana",verdict:"desconocido"},
  {id:"nico",text:"«Nico tenía aquello sin proteger»",doc:"revision",verdict:"parcial"},
  {id:"acceso",text:"«Yo no tenía cuenta en la web, en la base de datos ni en el portal durante el Día 0»",doc:"contrato",verdict:"cierto"},
  {id:"lector",text:"«El lector lo instaló Dani por su cuenta»",doc:"albaran",verdict:"falso"},
  {id:"aviso",text:"«Yo avisé de todo esto hace meses»",doc:"correo",verdict:"falso"},
];
export const conclusions = [
  {id:"cuenta",text:"Una sesión usó demo.pera y obtuvo soporte",column:"probado",doc:"web"},
  {id:"pedido",text:"Esa sesión consultó el pedido de Bruno",column:"probado",doc:"soporte"},
  {id:"alba",text:"Alba hizo una comprobación independiente con su cuenta",column:"probado",doc:"web"},
  {id:"formato",text:"Quien envió el aviso logístico probablemente conocía su formato",column:"probable",doc:"logistica"},
  {id:"identidad",text:"La identidad de visitante-17",column:"desconocido",doc:"web"},
];
export const measures = [
  {id:"segmentar",text:"Contener hoy: separar las redes y permitir solo el envío de facturas",owner:"Mara",kind:"contener"},
  {id:"cuentas",text:"Corregir la causa: cuentas por cliente, copia sin terminal y autorización de documentos",owner:"Nico",kind:"corregir"},
  {id:"sesiones",text:"Contener hoy: revocar sesiones y después renovar las credenciales expuestas",owner:"Nico",kind:"contener"},
  {id:"claves",text:"Cambiar contraseñas dejando abiertas las sesiones actuales",owner:"Nico",kind:"contener"},
  {id:"apagar",text:"Contener hoy: apagar todos los equipos del despacho",owner:"Mara",kind:"contener"},
  {id:"ocultar",text:"Corregir la causa: ocultar los enlaces de facturas",owner:"Nico",kind:"corregir"},
  {id:"culpar",text:"Contener hoy: anunciar que Ivo fue el responsable",owner:"Mara",kind:"contener"},
  {id:"comprar",text:"Corregir la causa: sustituir todos los ordenadores",owner:"Mara",kind:"corregir"},
];
