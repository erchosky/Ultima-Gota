import type { WorldRoomId, WorldSummary } from "../../../../shared/types";
import type { NpcId } from "./portraits";
import tiendaIlustradaUrl from "../assets/tienda-ilustrada.webp";
import almacenIlustradaUrl from "../assets/rooms/almacen-ilustrada.webp";
import obradorIlustradaUrl from "../assets/rooms/obrador-ilustrada.webp";
import plazaIlustradaUrl from "../assets/rooms/plaza-ilustrada.webp";
import barIlustradaUrl from "../assets/rooms/bar-ilustrada.webp";
import gestoriaIlustradaUrl from "../assets/rooms/gestoria-ilustrada.webp";

export type InteractableId =
  | "lara"
  | "mara"
  | "vera"
  | "alba"
  | "arturo"
  | "sam"
  | "nico"
  | "javi"
  | "tere"
  | "dani"
  | "carmen"
  | "irene"
  | "ordenador"
  | "pizarra"
  | "libreta"
  | "perchero"
  | "estanteria-precios"
  | "caja-notas"
  | "estante-cajas"
  | "impresora-etiquetas"
  | "lector-codigos"
  | "radio"
  | "pared-obrador"
  | "banco-obrador"
  | "servidor-obrador"
  | "mesa-guardia"
  | "furgoneta-javi"
  | "banco-plaza"
  | "barra-tere"
  | "tpv-bar"
  | "mesa-bar"
  | "mesa-carmen"
  | "equipos-gestoria"
  | "archivador-carmen"
  | "puerta-plaza"
  | "puerta-almacen"
  | "puerta-tienda"
  | "puerta-obrador"
  | "puerta-tienda-rapida"
  | "entrada-tienda"
  | "entrada-bar"
  | "entrada-gestoria"
  | "puerta-bar-plaza"
  | "puerta-despacho-plaza";

export interface RoomNavMeta {
  id: WorldRoomId;
  shortLabel: string;
  title: string;
  subtitle: string;
  seasonHint: string;
  image: string;
  imageAlt: string;
}

export interface RoomEntityDef {
  id: InteractableId;
  kind: "npc" | "object" | "door";
  label: string;
  shortPrompt: string;
  xPct: number;
  yPct: number;
  npcKey?: NpcId;
  doorTo?: WorldRoomId;
}

export const ROOM_ORDER: readonly WorldRoomId[] = [
  "tienda",
  "almacen",
  "obrador",
  "plaza",
  "bar",
  "despacho",
];

export const ROOMS: Record<WorldRoomId, RoomNavMeta> = {
  tienda: {
    id: "tienda",
    shortLabel: "Tienda",
    title: "Última Gota · Mostrador",
    subtitle: "La tienda de barrio donde entran los encargos del día.",
    seasonHint: "T1 y centro diario",
    image: tiendaIlustradaUrl,
    imageAlt:
      "Mostrador ilustrado de Última Gota con el ordenador junto al ventanal, cajas de naranjas y peras, botellas de zumo, pizarra de precios y puertas a la plaza y al almacén.",
  },
  almacen: {
    id: "almacen",
    shortLabel: "Almacén",
    title: "El almacén de Sam",
    subtitle: "Cajas de zumo, etiquetas térmicas, el lector de cable tocado y la radio.",
    seasonHint: "T2 · T4 · T6",
    image: almacenIlustradaUrl,
    imageAlt:
      "Almacén ilustrado de Sam con estanterías de botellas, palé de cajas de fruta, mesa de madera con impresora de etiquetas y lector de códigos, radio y pasos a tienda y obrador.",
  },
  obrador: {
    id: "obrador",
    shortLabel: "Obrador",
    title: "El obrador y la pared",
    subtitle: "Mesas de acero, el ordenador pequeño del portal y la pared que recuerda lo probado.",
    seasonHint: "T2 · T3 · T4 · T5 · T6",
    image: obradorIlustradaUrl,
    imageAlt:
      "Obrador ilustrado con banco de acero y exprimidor, mesa central con portátil de guardia, escritorio del servidor y pared crema donde se cuelgan los hitos del equipo.",
  },
  plaza: {
    id: "plaza",
    shortLabel: "Plaza",
    title: "La calle y la plaza",
    subtitle: "Delante de Última Gota, entre el reparto de Javi, El Rincón y la gestoría.",
    seasonHint: "T3 · T4 · T5 · T6",
    image: plazaIlustradaUrl,
    imageAlt:
      "Calle y plaza ilustradas del barrio con las fachadas de Última Gota, Bar El Rincón y Gestoría Carmen, banco bajo el árbol y la furgoneta de reparto de Javi.",
  },
  bar: {
    id: "bar",
    shortLabel: "Bar de Tere",
    title: "Bar El Rincón",
    subtitle: "Los pedidos de los jueves, la cafetera y el teléfono desde el que Tere encarga las cajas.",
    seasonHint: "T3 · T4 · T6",
    image: barIlustradaUrl,
    imageAlt:
      "Interior ilustrado de Bar El Rincón con la barra de madera, cafetera, botellas, pizarra, mesa redonda en primer plano y terminal del portal de pedidos.",
  },
  despacho: {
    id: "despacho",
    shortLabel: "Gestoría",
    title: "Gestoría de doña Carmen",
    subtitle: "La libreta de espiral, cuatro ordenadores en red y la roseta marcada «GEST.».",
    seasonHint: "T5 · T6",
    image: gestoriaIlustradaUrl,
    imageAlt:
      "Despacho ilustrado de la gestoría de doña Carmen con su escritorio y lámpara verde, mesa de ordenadores en red, archivador metálico y roseta de pared.",
  },
};

let preloadedRooms = false;
export function preloadRoomImages(): void {
  if (preloadedRooms || typeof Image === "undefined") return;
  preloadedRooms = true;
  for (const id of ROOM_ORDER) {
    if (id === "tienda") continue;
    const img = new Image();
    img.src = ROOMS[id].image;
  }
}

export function entitiesForRoom(room: WorldRoomId, summary: WorldSummary): RoomEntityDef[] {
  const m = summary.milestones;

  if (room === "tienda") {
    const out: RoomEntityDef[] = [
      {
        id: "lara",
        kind: "npc",
        label: "Lara",
        shortPrompt: "Hablar con Lara",
        xPct: 54,
        yPct: 43,
        npcKey: "lara",
      },
      {
        id: "mara",
        kind: "npc",
        label: "Mara",
        shortPrompt: "Hablar con Mara",
        xPct: 68,
        yPct: 45,
        npcKey: "mara",
      },
      {
        id: "vera",
        kind: "npc",
        label: "Vera",
        shortPrompt: "Hablar con Vera",
        xPct: 41,
        yPct: 63,
        npcKey: "vera",
      },
      {
        id: "ordenador",
        kind: "object",
        label: "Ordenador",
        shortPrompt: "Abrir ordenador",
        xPct: 30,
        yPct: 37,
      },
      {
        id: "pizarra",
        kind: "object",
        label: "Pizarra de avisos",
        shortPrompt: "Ver temporadas",
        xPct: 77.5,
        yPct: 21,
      },
      {
        id: "libreta",
        kind: "object",
        label: "Libreta de campo",
        shortPrompt: "Abrir cuaderno",
        xPct: 48,
        yPct: 54,
      },
      {
        id: "caja-notas",
        kind: "object",
        label: "Bandeja de recados",
        shortPrompt: "Leer recados",
        xPct: 60.5,
        yPct: 57,
      },
      {
        id: "estanteria-precios",
        kind: "object",
        label: "Estante de zumos",
        shortPrompt: m.pricePatched ? "Precio corregido" : "Mirar precio",
        xPct: 76,
        yPct: 57,
      },
      {
        id: "perchero",
        kind: "object",
        label: "Delantales",
        shortPrompt: "Cambiar estilo",
        xPct: 16,
        yPct: 46,
      },
      {
        id: "puerta-plaza",
        kind: "door",
        label: "Puerta a la plaza",
        shortPrompt: "Salir a la plaza",
        xPct: 9.5,
        yPct: 31,
        doorTo: "plaza",
      },
      {
        id: "puerta-almacen",
        kind: "door",
        label: "Paso al almacén",
        shortPrompt: "Ir al almacén",
        xPct: 89,
        yPct: 35,
        doorTo: "almacen",
      },
    ];

    if (!m.t1Completed) {
      out.push({
        id: "sam",
        kind: "npc",
        label: "Sam",
        shortPrompt: "Hablar con Sam",
        xPct: 22,
        yPct: 67,
        npcKey: "sam",
      });
    }

    if ((!summary.t1.finished && !m.act2Done) || m.t5Completed || m.t6Completed) {
      out.push({
        id: "alba",
        kind: "npc",
        label: "Alba",
        shortPrompt: "Hablar con Alba",
        xPct: 71,
        yPct: 80,
        npcKey: "alba",
      });
    }

    if (summary.t1.completed >= 1 && !m.t1Completed) {
      out.push({
        id: "arturo",
        kind: "npc",
        label: "Arturo",
        shortPrompt: "Hablar con Arturo",
        xPct: 26,
        yPct: 82,
        npcKey: "arturo",
      });
    }

    return out;
  }

  if (room === "almacen") {
    const out: RoomEntityDef[] = [
      {
        id: "sam",
        kind: "npc",
        label: "Sam",
        shortPrompt: "Hablar con Sam",
        xPct: 24.5,
        yPct: 68,
        npcKey: "sam",
      },
      {
        id: "estante-cajas",
        kind: "object",
        label: "Cajas de fruta",
        shortPrompt: "Revisar cajas (T2)",
        xPct: 37,
        yPct: 54,
      },
      {
        id: "impresora-etiquetas",
        kind: "object",
        label: "Impresora de etiquetas",
        shortPrompt: "Ver impresora",
        xPct: 53,
        yPct: 41,
      },
      {
        id: "lector-codigos",
        kind: "object",
        label: "Lector de códigos",
        shortPrompt: m.t6ScannerFixed ? "Cable arreglado" : "Mirar lector",
        xPct: 65,
        yPct: 44,
      },
      {
        id: "radio",
        kind: "object",
        label: "Radio del almacén",
        shortPrompt: "Escuchar radio",
        xPct: 76.5,
        yPct: 48,
      },
      {
        id: "puerta-tienda",
        kind: "door",
        label: "Puerta a tienda",
        shortPrompt: "Volver a la tienda",
        xPct: 9.5,
        yPct: 37,
        doorTo: "tienda",
      },
      {
        id: "puerta-obrador",
        kind: "door",
        label: "Paso al obrador",
        shortPrompt: "Entrar al obrador",
        xPct: 90,
        yPct: 39,
        doorTo: "obrador",
      },
    ];

    if (!m.t2Completed) {
      out.push({
        id: "nico",
        kind: "npc",
        label: "Nico",
        shortPrompt: "Hablar con Nico",
        xPct: 61,
        yPct: 72,
        npcKey: "nico",
      });
    }

    return out;
  }

  if (room === "obrador") {
    const out: RoomEntityDef[] = [
      {
        id: "pared-obrador",
        kind: "object",
        label: "Pared del obrador",
        shortPrompt: `Ver pared (${m.wallItems.length})`,
        xPct: 50,
        yPct: 26,
      },
      {
        id: "banco-obrador",
        kind: "object",
        label: "Banco del obrador",
        shortPrompt: "Ver obrador",
        xPct: 29,
        yPct: 58,
      },
      {
        id: "mesa-guardia",
        kind: "object",
        label: "Mesa de guardia (T6)",
        shortPrompt: "Abrir guardia (T6)",
        xPct: 51,
        yPct: 56,
      },
      {
        id: "servidor-obrador",
        kind: "object",
        label: "Ordenador del portal (T4)",
        shortPrompt: "Abrir obrador (T4)",
        xPct: 74,
        yPct: 53,
      },
      {
        id: "puerta-almacen",
        kind: "door",
        label: "Vuelta al almacén",
        shortPrompt: "Volver al almacén",
        xPct: 9,
        yPct: 44,
        doorTo: "almacen",
      },
      {
        id: "puerta-tienda-rapida",
        kind: "door",
        label: "Atajo a tienda",
        shortPrompt: "Volver a tienda",
        xPct: 92,
        yPct: 45,
        doorTo: "tienda",
      },
    ];

    if (m.t2Completed || m.t3Started) {
      out.push({
        id: "nico",
        kind: "npc",
        label: "Nico",
        shortPrompt: "Hablar con Nico",
        xPct: 83,
        yPct: 74,
        npcKey: "nico",
      });
    }

    if (m.t6Started && !m.t6Completed) {
      out.push({
        id: "irene",
        kind: "npc",
        label: "Irene",
        shortPrompt: "Hablar con Irene",
        xPct: 41.5,
        yPct: 76,
        npcKey: "irene",
      });
    }

    return out;
  }

  if (room === "plaza") {
    const out: RoomEntityDef[] = [
      {
        id: "javi",
        kind: "npc",
        label: "Javi",
        shortPrompt: "Hablar con Javi",
        xPct: 58,
        yPct: 74,
        npcKey: "javi",
      },
      {
        id: "furgoneta-javi",
        kind: "object",
        label: "Furgoneta de Javi",
        shortPrompt: "Mirar reparto",
        xPct: 79,
        yPct: 70,
      },
      {
        id: "banco-plaza",
        kind: "object",
        label: "Banco de la plaza",
        shortPrompt: "Sentarse un momento",
        xPct: 42.5,
        yPct: 46,
      },
      {
        id: "entrada-tienda",
        kind: "door",
        label: "Última Gota",
        shortPrompt: "Entrar en la tienda",
        xPct: 16.5,
        yPct: 35,
        doorTo: "tienda",
      },
      {
        id: "entrada-bar",
        kind: "door",
        label: "Bar El Rincón",
        shortPrompt: "Entrar al bar de Tere",
        xPct: 62.5,
        yPct: 30,
        doorTo: "bar",
      },
      {
        id: "entrada-gestoria",
        kind: "door",
        label: "Gestoría Carmen",
        shortPrompt: "Subir a la gestoría",
        xPct: 90,
        yPct: 31,
        doorTo: "despacho",
      },
    ];

    if (m.t1Completed || m.t2Started) {
      out.push({
        id: "arturo",
        kind: "npc",
        label: "Arturo",
        shortPrompt: "Hablar con Arturo",
        xPct: 74,
        yPct: 50,
        npcKey: "arturo",
      });
    }

    if ((m.t2Completed || m.t3Started) && !(m.t4Completed || m.t5Started)) {
      out.push({
        id: "dani",
        kind: "npc",
        label: "Dani",
        shortPrompt: "Hablar con Dani",
        xPct: 30,
        yPct: 60,
        npcKey: "dani",
      });
    }

    return out;
  }

  if (room === "bar") {
    return [
      {
        id: "tere",
        kind: "npc",
        label: "Tere",
        shortPrompt: "Hablar con Tere",
        xPct: 49,
        yPct: 44,
        npcKey: "tere",
      },
      {
        id: "barra-tere",
        kind: "object",
        label: "Barra del Rincón",
        shortPrompt: "Ver pedidos del bar",
        xPct: 38,
        yPct: 56,
      },
      {
        id: "tpv-bar",
        kind: "object",
        label: "Portal de pedidos (T3)",
        shortPrompt: "Abrir portal (T3)",
        xPct: 80.5,
        yPct: 53,
      },
      {
        id: "mesa-bar",
        kind: "object",
        label: "Mesa del bar",
        shortPrompt: "Mirar folleto de mesa",
        xPct: 51,
        yPct: 82,
      },
      {
        id: "puerta-bar-plaza",
        kind: "door",
        label: "Salir a la plaza",
        shortPrompt: "Volver a la plaza",
        xPct: 10.5,
        yPct: 42,
        doorTo: "plaza",
      },
    ];
  }

  const despachoOut: RoomEntityDef[] = [
    {
      id: "carmen",
      kind: "npc",
      label: "Doña Carmen",
      shortPrompt: "Hablar con doña Carmen",
      xPct: 36,
      yPct: 43,
      npcKey: "carmen",
    },
    {
      id: "mesa-carmen",
      kind: "object",
      label: "Libreta de espiral",
      shortPrompt: "Abrir revisión (T5)",
      xPct: 26,
      yPct: 58,
    },
    {
      id: "equipos-gestoria",
      kind: "object",
      label: "Red y roseta «GEST.»",
      shortPrompt: "Revisar equipos (T5)",
      xPct: 65,
      yPct: 49,
    },
    {
      id: "archivador-carmen",
      kind: "object",
      label: "Carpeta ServiBarrio",
      shortPrompt: "Ver contrato y facturas",
      xPct: 89.5,
      yPct: 47,
    },
    {
      id: "puerta-despacho-plaza",
      kind: "door",
      label: "Bajar a la plaza",
      shortPrompt: "Volver a la plaza",
      xPct: 10,
      yPct: 42,
      doorTo: "plaza",
    },
  ];

  if (m.t4Completed || m.t5Started) {
    despachoOut.push({
      id: "dani",
      kind: "npc",
      label: "Dani",
      shortPrompt: "Hablar con Dani",
      xPct: 83,
      yPct: 74,
      npcKey: "dani",
    });
  }

  return despachoOut;
}
