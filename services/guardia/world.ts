import { createHash, createHmac } from "node:crypto";

/** Temporada 6. Datos de partida: direcciones, pedidos y ritmos ficticios. Nada se usa para abrir conexiones. */
export const LEVELS = 22;
export const CURIOSITIES = ["alba", "funciona", "libreta", "emergencia", "cable", "cancion"];
export const BARS = ["bar-plaza", "bar-rincon", "bar-mirador", "bar-estacion", "bar-puerto"];
export const COPIES = ["copia-a", "copia-b", "copia-c", "copia-d"];
export const PRODUCTS = ["naranja 1 L", "pera 1 L", "manzana 1 L", "zanahoria 50 cl", "limonada 1 L", "d'estiu 50 cl"];

export function fixtures(seed: string) {
  const h = createHash("sha256").update("guardia:" + seed).digest("hex");
  const n = (i: number, mod: number) => parseInt(h.slice(i * 2, i * 2 + 6), 16) % mod;
  const a = 64 + n(0, 40), b = 10 + n(1, 200), last = 20 + n(2, 60);
  const net = `100.${a}.${b}`;
  const orderTere = 4100 + n(6, 800);
  const prices = PRODUCTS.map((_, i) => 290 + 20 * n(20 + i, 12));
  return {
    net, range: `${net}.0/24`,
    tere: `${net}.${last}`, slow: `${net}.${last + 90 + n(3, 40)}`,
    bruno: `100.${a + 1}.${(b + 37) % 250}.${30 + n(4, 150)}`,
    bars: BARS.map((_, i) => `100.${a + 2 + i}.${(b + 11 * i) % 250}.${15 + n(5 + i, 200)}`),
    spread: Array.from({ length: 6 }, (_, i) => `100.${a + 12 + i}.${(b + 7 * i) % 250}.${9 + n(11 + i, 230)}`),
    drill: `100.${a + 20}.${n(17, 250)}.${5 + n(18, 240)}`,
    orderTere, orderOld: orderTere - 40 - n(7, 20), orderAlba: orderTere - 3 - n(8, 9),
    slowEvery: 8 + n(9, 5), slowAccounts: 9 + n(10, 5),
    victim: BARS[n(19, 5)], copyPort: [873, 8730, 2873][n(26, 3)], union: n(27, 3), mail: n(28, 3),
    badCopy: 1 + n(29, 3), badProduct: n(30, 6), labels: 180 + n(31, 200), shift: n(5, 9),
    drillOrder: [0, 1, 2, 3].sort((x, y) => n(21 + x, 97) - n(21 + y, 97) || x - y),
    key: h.slice(40, 60), newKey: h.slice(8, 28),
    daniDevice: `wifi-${h.slice(20, 24)}`, samDevice: `wifi-${h.slice(24, 28)}`, veraDevice: `wifi-${h.slice(28, 32)}`, pda: `pda-${h.slice(32, 36)}`,
    session: `ses-${h.slice(36, 42)}`, prices, tag: h.slice(0, 6),
  };
}
export type Fixtures = ReturnType<typeof fixtures>;

/** Firma real con clave compartida: el modelo la calcula y la verifica de verdad. */
export const sign = (key: string, id: string, order: number, at: number) => createHmac("sha256", key).update(`${id}|${order}|${at}`).digest("hex").slice(0, 16);
/** Resumen real del contenido de una copia. Una copia retocada tiene otro contenido y, por tanto, otro resumen. */
export function digest(f: Fixtures, copy: number, current: boolean) {
  const content = `copia:${f.tag}:${copy}` + (current && copy === f.badCopy ? ":precios de prueba" : "");
  return createHash("sha256").update(content).digest("hex").replace(/(.{4})(?=.)/g, "$1 ");
}
export const euros = (cents: number) => (cents / 100).toFixed(2).replace(".", ",") + " €";
