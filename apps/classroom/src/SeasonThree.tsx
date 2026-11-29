import { Season, type SeasonConfig } from "./SeasonTwo";
import { WebLab } from "./WebLab";

const SEASON_THREE: SeasonConfig = {
  api: "/api/season3",
  route: "portal",
  storage: "ug-season3-intro",
  label: "Temporada 3",
  loading: "Abriendo el portal de bares…",
  introTitle: "Una web por estrenar y alguien que la mire antes",
  introWork: ["Trabaja en el navegador de práctica.", "Tiene cinco pestañas: la página, su código, las peticiones enviadas (Red), las cookies y una mesa para escribir peticiones a mano."],
  introNote:
    "El portal es de mentira en el buen sentido: vive dentro del juego, tiene una base de datos propia de tu partida y no sale a Internet. Si lo dejas hecho un lío, «Reiniciar el portal» lo devuelve al principio. Las ayudas no penalizan. Lo que aprendes aquí solo se prueba en webs tuyas o con permiso escrito de su dueño.",
  introButton: "Entendido, al portal",
  toolsHeading: "HERRAMIENTAS QUE PUEDES NECESITAR",
  toolsNote: "Todas están en las pestañas del navegador de práctica.",
  keyHelp: "Aparece en una página del portal cuando provocas el fallo. Cópiala y pégala aquí.",
  transferHelp: "Otra web o aplicación que uses: tu banco, una tienda, la del gimnasio… Al cerrar el nivel lo comparas con lo que suele pasar.",
  classicActs: 0, effect:true,
  tool: (level, onFirstUse,onUpdate) => <WebLab level={level} onFirstUse={onFirstUse} onUpdate={onUpdate} />,
};
export const SeasonThree = () => <Season cfg={SEASON_THREE} />;
