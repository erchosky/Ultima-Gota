/* Retratos para los mensajes del encargo. Solo direcciones de imagen: no arrastra
   la vista del barrio ilustrado al paquete principal. */
import alba from "./assets/portraits/alba-retrato.jpg";
import arturo from "./assets/portraits/arturo-retrato.jpg";
import carmen from "./assets/portraits/carmen-retrato.jpg";
import javi from "./assets/portraits/javi-retrato.jpg";
import lara from "./assets/portraits/lara-retrato.jpg";
import mara from "./assets/portraits/mara-retrato.jpg";
import nico from "./assets/portraits/nico-retrato.jpg";
import sam from "./assets/portraits/sam-retrato.jpg";
import tere from "./assets/portraits/tere-retrato.jpg";
import vera from "./assets/portraits/vera-retrato.jpg";
import dani from "./assets/portraits/dani-retrato.jpg";
import irene from "./assets/portraits/irene-retrato.jpg";

const PORTRAITS: Record<string, string> = {
  alba, arturo, carmen, dani, irene, javi, lara, mara, nico, sam, tere, vera,
};

/** Devuelve el retrato de quien firma el encargo, o nada si aún no tiene uno. */
export function senderPortrait(sender: string): string | undefined {
  const name = sender.trim().toLowerCase();
  return Object.entries(PORTRAITS).find(([key]) => name === key || name.split(/\s+/).includes(key))?.[1];
}
