/* Retratos para los mensajes del encargo. Solo direcciones de imagen: no arrastra
   la vista del barrio ilustrado al paquete principal. */
import alba from "./assets/portraits/alba-retrato.webp";
import arturo from "./assets/portraits/arturo-retrato.webp";
import carmen from "./assets/portraits/carmen-retrato.webp";
import javi from "./assets/portraits/javi-retrato.webp";
import lara from "./assets/portraits/lara-retrato.webp";
import mara from "./assets/portraits/mara-retrato.webp";
import nico from "./assets/portraits/nico-retrato.webp";
import sam from "./assets/portraits/sam-retrato.webp";
import tere from "./assets/portraits/tere-retrato.webp";
import vera from "./assets/portraits/vera-retrato.webp";
import dani from "./assets/portraits/dani-retrato.webp";
import irene from "./assets/portraits/irene-retrato.webp";

const PORTRAITS: Record<string, string> = {
  alba, arturo, carmen, dani, irene, javi, lara, mara, nico, sam, tere, vera,
};

/** Devuelve el retrato de quien firma el encargo, o nada si aún no tiene uno. */
export function senderPortrait(sender: string): string | undefined {
  const name = sender.trim().toLowerCase();
  return Object.entries(PORTRAITS).find(([key]) => name === key || name.split(/\s+/).includes(key))?.[1];
}
