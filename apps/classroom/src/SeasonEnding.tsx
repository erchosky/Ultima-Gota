import type { SeasonEnding as Ending } from "../../../shared/types";
export function SeasonEnding({ ending }: { ending: Ending }) {
  return (
    <section className="season-ending" aria-labelledby="season-ending-title">
      <p className="eyebrow">{ending.subtitle}</p>
      <h2 id="season-ending-title">{ending.title}</h2>
      <p>{ending.scene}</p>
      <h3>Lo que te llevas</h3>
      <ul>
        {ending.skills.map((skill) => (
          <li key={skill}>{skill}</li>
        ))}
      </ul>
      <h3>Lo que queda demostrado</h3>
      <p>{ending.proven}</p>
      <h3>Lo que sigue abierto</h3>
      <p>{ending.limit}</p>
      <p className="character-reaction">{ending.farewell}</p>
      <div className="request-actions">
        <a className="button" href="/api/export" download>
          {ending.exportLabel}
        </a>
        <a className="button secondary-link" href="/cuaderno">
          {ending.notebookLabel}
        </a>
      </div>
    </section>
  );
}
