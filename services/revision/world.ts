import { createHash } from "node:crypto";

/** Dos redes ficticias. Ninguna dirección se utiliza para abrir sockets. */
export function fixtures(seed: string) {
  const h = createHash("sha256").update(seed).digest("hex"), n = parseInt(h.slice(0, 6), 16);
  const street = 20 + n % 150, other = street + 1, base = 20 + n % 60;
  return {
    shop: `10.10.${street}`, office: `10.10.${other}`,
    obrador: `10.10.${street}.10`, bridge: `10.10.${other}.1`,
    carmen: `10.10.${other}.${base}`, facturas: `10.10.${other}.${base + 1}`,
    copias: `10.10.${other}.${base + 2}`, impresora: `10.10.${other}.${base + 3}`,
    web: `10.10.${street}.20`, fotos: `10.10.${street}.30`,
    password: `copia-${h.slice(6, 16)}`, operator: `operador-${h.slice(16, 24)}`,
    invoice: 300 + n % 500, high: 40000 + n % 10000,
    invoiceRoute: n % 2, webRoute: (n >> 1) % 2, privilege: (n >> 2) % 2, lead: n % 3,
    tag: h.slice(0, 6), control: `/copias/ultima-gota/control-${h.slice(0, 6)}.txt`,
  };
}
export type Fixtures = ReturnType<typeof fixtures>;
export const LEVELS = 16;
export const CURIOSITIES = ["libreta", "recibo", "perdon", "cafe", "nota"];
