import type { HistoricalRecord } from "../../../shared/types";
export function HistoricalFinding({ record }: { record: HistoricalRecord }) {
  return (
    <section
      className="historical-finding"
      aria-label="Registro histórico del incidente"
    >
      <p className="eyebrow">
        REGISTRO HISTÓRICO · {record.time} · EXPEDIENTE {record.chapter}
      </p>
      <h3>{record.title}</h3>
      <p>{record.detail}</p>
      <p className="muted">
        <strong>Límite:</strong> {record.limitation}
      </p>
    </section>
  );
}
