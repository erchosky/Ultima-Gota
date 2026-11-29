/** Avisos y utilidades de práctica. Ningún identificador describe un producto real. */
export const PRODUCT = "EtiquetaBarrio";
export const VERSION = "1.2";
/**
 * El identificador del aviso aplicable y el de los señuelos cambian por partida:
 * la solución de otra persona no sirve, hay que filtrar por producto, versión y función.
 */
export function advisories(num: number) {
  const id = (n: number) => String(n).padStart(3, "0");
  const right = 10 + (num % 60), near = right + 61, other = right + 130;
  const applicable = `UG-AVISO-ET-${id(right)}`;
  const rows = [
    `${applicable} | EtiquetaBarrio | 1.0–1.2 | Plantillas evaluadas como instrucciones.`,
    `UG-AVISO-ET-${id(near)} | EtiquetaBarrio | 1.9–2.4 | Vista previa de imágenes sin límite de tamaño.`,
    `UG-AVISO-ET-${id(near + 1)} | EtiquetaBarrio | 3.0 | Cola de impresión visible para cualquier usuario local.`,
    `UG-AVISO-CA-${id(right)} | CajaBarrio | 1.2 | Plantillas de tique evaluadas como instrucciones.`,
    `UG-AVISO-ET-${id(other)} | EtiquetaBarrioNube | 1.2 | Sesión que no caduca. Otro producto, mismo fabricante.`,
    ...Array.from({ length: 21 }, (_, n) => `UG-AVISO-AG-${id(200 + ((n * 7 + num) % 90))} | AgendaBarrio | 2.${n} | Recordatorios visibles entre cuentas.`),
    "UG-AVISO-CAFE | CafeteraBarrio | 1.0 | La cafetera con wifi no necesita saber cuántas etiquetas quedan.",
  ];
  const details: Record<string, string> = {
    [applicable]: "Aplicable a EtiquetaBarrio 1.0, 1.1 y 1.2. La función de plantillas evalúa expresiones {{exec:orden}} y las ejecuta con la cuenta del servicio. {{fecha}} es una variable normal y no se ve afectada. Corregido en 3.0, que solo sustituye variables.",
    [`UG-AVISO-ET-${id(near)}`]: "No aplica: es EtiquetaBarrio, pero de la 1.9 a la 2.4, y afecta a la vista previa de imágenes, no a las plantillas.",
    [`UG-AVISO-ET-${id(near + 1)}`]: "No aplica: afecta a la 3.0, la versión corregida. Conviene recordarlo al actualizar.",
    [`UG-AVISO-CA-${id(right)}`]: "No aplica: es CajaBarrio, otro programa. Se parece en la función y coincide la versión, pero no es el que corre en el obrador.",
    [`UG-AVISO-ET-${id(other)}`]: "No aplica: EtiquetaBarrioNube es el servicio en línea del fabricante; el obrador usa el programa instalado.",
  };
  return { applicable, text: rows.join("\n"), details };
}

export type Action =
  | { kind: "exec"; line: string }
  | { kind: "request"; method: "GET" | "POST"; url: string; body?: string; origin?: string; credentials?: boolean }
  | { kind: "fix"; correct: boolean };
export interface LabResponse {
  status: number;
  headers: Record<string, string>;
  body: string;
}
