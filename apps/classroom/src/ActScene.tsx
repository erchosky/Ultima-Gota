import type { ActScene as Scene } from "../../../shared/types";
import { senderPortrait } from "./senderPortraits";
export function ActScene({ scene }: { scene: Scene }) {
  const portrait = senderPortrait(scene.speaker);
  return (
    <section className="act-scene" aria-label="Cierre narrativo del acto">
      <h3>{scene.title}</h3>
      <div className="scene">
        <div className="scene-line">
          <div className="scene-portrait-wrap" aria-hidden="true">
            {portrait ? (
              <img className="scene-face" src={portrait} alt="" width={44} height={44} />
            ) : (
              <span className="scene-initial">{scene.speaker[0]}</span>
            )}
          </div>
          <div className="scene-speech">
            <div className="scene-speaker-row">
              <strong>{scene.speaker}</strong>
            </div>
            <p className="bubble">{scene.scene}</p>
          </div>
        </div>
      </div>
      <h4>Qué sabemos</h4>
      <p>{scene.proven}</p>
      <h4>Qué no sabemos todavía</h4>
      <p>{scene.unknown}</p>
      <h4>Siguiente pregunta</h4>
      <p>{scene.next}</p>
      {scene.aside && (
        <>
          <h4>Mientras tanto, en el mostrador</h4>
          <p className="scene-aside">{scene.aside}</p>
        </>
      )}
    </section>
  );
}
