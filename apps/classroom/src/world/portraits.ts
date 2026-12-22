import type { ApprenticeVariant } from "../../../../shared/types";
import aprendizRetratoUrl from "../assets/aprendiz-retrato.webp";
import albaRetratoUrl from "../assets/portraits/alba-retrato.webp";
import arturoRetratoUrl from "../assets/portraits/arturo-retrato.webp";
import carmenRetratoUrl from "../assets/portraits/carmen-retrato.webp";
import javiRetratoUrl from "../assets/portraits/javi-retrato.webp";
import laraRetratoUrl from "../assets/portraits/lara-retrato.webp";
import maraRetratoUrl from "../assets/portraits/mara-retrato.webp";
import nicoRetratoUrl from "../assets/portraits/nico-retrato.webp";
import samRetratoUrl from "../assets/portraits/sam-retrato.webp";
import tereRetratoUrl from "../assets/portraits/tere-retrato.webp";
import veraRetratoUrl from "../assets/portraits/vera-retrato.webp";
import daniRetratoUrl from "../assets/portraits/dani-retrato.webp";
import ireneRetratoUrl from "../assets/portraits/irene-retrato.webp";
import objOrdenadorUrl from "../assets/objects/ordenador.webp";
import objParedUrl from "../assets/objects/pared.webp";
import objRadioUrl from "../assets/objects/radio.webp";
import objEstanteUrl from "../assets/objects/estante.webp";

export type NpcId =
  | "lara"
  | "mara"
  | "vera"
  | "sam"
  | "nico"
  | "alba"
  | "arturo"
  | "javi"
  | "tere"
  | "dani"
  | "carmen"
  | "irene";

const NPC_PORTRAIT_URLS: Record<NpcId, string> = {
  lara: laraRetratoUrl,
  mara: maraRetratoUrl,
  vera: veraRetratoUrl,
  sam: samRetratoUrl,
  nico: nicoRetratoUrl,
  alba: albaRetratoUrl,
  arturo: arturoRetratoUrl,
  javi: javiRetratoUrl,
  tere: tereRetratoUrl,
  dani: daniRetratoUrl,
  carmen: carmenRetratoUrl,
  irene: ireneRetratoUrl,
};

const apprenticeCache = new Map<ApprenticeVariant, Promise<string>>();

export function getOriginalApprenticePortrait(): string {
  return aprendizRetratoUrl;
}

export function npcPortraitUrl(npc: NpcId): string {
  return NPC_PORTRAIT_URLS[npc];
}

/**
 * Adapta de forma local los tonos del delantal en el retrato ilustrado del
 * aprendiz cuando el jugador cambia de «verde» a «naranja» o «ciruela», sin
 * tocar piel, pelo ni trazos de tinta.
 */
export function loadApprenticePortrait(variant: ApprenticeVariant): Promise<string> {
  if (variant === "verde" || typeof document === "undefined") {
    return Promise.resolve(aprendizRetratoUrl);
  }
  const existing = apprenticeCache.get(variant);
  if (existing) return existing;

  const task = new Promise<string>((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const size = 256;
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(aprendizRetratoUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, size, size);
        const frame = ctx.getImageData(0, 0, size, size);
        const data = frame.data;
        const topCut = Math.floor(size * 0.56);

        for (let y = topCut; y < size; y += 1) {
          for (let x = 0; x < size; x += 1) {
            const idx = (y * size + x) * 4;
            const r = data[idx];
            const g = data[idx + 1];
            const b = data[idx + 2];
            // Detectar tonos verdes de la tela del delantal respetando tinta y camiseta crema
            const isGreenFabric = g > r + 10 && g >= b + 4 && g > 48 && r < 145;
            if (!isGreenFabric) continue;
            const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
            if (variant === "naranja") {
              data[idx] = Math.min(255, Math.round(lum * 255 * 1.18 + 26));
              data[idx + 1] = Math.min(255, Math.round(lum * 255 * 0.62 + 12));
              data[idx + 2] = Math.min(255, Math.round(lum * 255 * 0.28 + 4));
            } else {
              data[idx] = Math.min(255, Math.round(lum * 255 * 0.88 + 16));
              data[idx + 1] = Math.min(255, Math.round(lum * 255 * 0.54 + 6));
              data[idx + 2] = Math.min(255, Math.round(lum * 255 * 0.92 + 18));
            }
          }
        }
        ctx.putImageData(frame, 0, 0);
        resolve(canvas.toDataURL("image/jpeg", 0.9));
      } catch {
        resolve(aprendizRetratoUrl);
      }
    };
    img.onerror = () => resolve(aprendizRetratoUrl);
    img.src = aprendizRetratoUrl;
  });

  apprenticeCache.set(variant, task);
  return task;
}

function objectPortraitUrl(key: string): string {
  if (
    key.includes("pared") ||
    key.includes("pizarra") ||
    key.includes("mapa") ||
    key.includes("regla") ||
    key.includes("hoja") ||
    key.includes("calle") ||
    key.includes("frase") ||
    key.includes("parte")
  ) {
    return objParedUrl;
  }
  if (key.includes("radio")) {
    return objRadioUrl;
  }
  if (
    key.includes("precio") ||
    key.includes("zumo") ||
    key.includes("estante") ||
    key.includes("inventario") ||
    key.includes("cartel") ||
    key.includes("bar")
  ) {
    return objEstanteUrl;
  }
  return objOrdenadorUrl;
}

const SPEAKER_TO_NPC: Record<string, NpcId> = {
  lara: "lara",
  mara: "mara",
  vera: "vera",
  sam: "sam",
  nico: "nico",
  alba: "alba",
  arturo: "arturo",
  javi: "javi",
  tere: "tere",
  dani: "dani",
  carmen: "carmen",
  "doña carmen": "carmen",
  irene: "irene",
};

export function portraitForSpeaker(
  speaker: string,
  alias: string,
  apprenticePortraitUrl: string,
): { src: string; alt: string; isApprentice: boolean } {
  const norm = speaker.trim().toLowerCase();
  const aliasNorm = alias.trim().toLowerCase();
  if (norm === aliasNorm || norm.startsWith("aprendiz") || norm === "tú") {
    return { src: apprenticePortraitUrl, alt: `Retrato de ${alias}`, isApprentice: true };
  }
  for (const [k, npc] of Object.entries(SPEAKER_TO_NPC)) {
    if (norm === k || norm.includes(k)) {
      return {
        src: NPC_PORTRAIT_URLS[npc],
        alt: `Retrato de ${speaker}`,
        isApprentice: false,
      };
    }
  }
  return {
    src: objectPortraitUrl(norm),
    alt: speaker,
    isApprentice: false,
  };
}
