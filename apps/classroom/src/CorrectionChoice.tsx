import { useEffect, useState } from "react";
import { api } from "./api";
export function CorrectionChoice({
  number,
  runId,
  value,
  onChange,
  busy,
}: {
  number: number;
  runId?: string;
  value: string;
  onChange: (id: string) => void;
  busy: boolean;
}) {
  const [choices, setChoices] = useState<{ id: string; text: string }[]>([]),
    [error, setError] = useState("");
  useEffect(() => {
    if (!runId) return;
    let live = true;
    api<{ id: string; text: string }[]>(`/api/chapters/${number}/corrections`)
      .then((result) => {
        if (live) {
          setChoices(result);
          setError("");
        }
      })
      .catch((error) => {
        if (live) setError(error.message);
      });
    return () => {
      live = false;
    };
  }, [number, runId]);
  return (
    <fieldset disabled={busy}>
      <legend>
        {[17, 18].includes(number)
          ? "¿Qué propuesta conserva el dato como texto en el destino?"
          : "¿Qué propuesta conserva el uso legítimo y corrige lo observado?"}
      </legend>
      <p className="muted">
        Primero revisaremos tu propuesta. Si es adecuada, la comparación la
        aplicará y la probará de verdad. Las alternativas rechazadas no se
        ejecutan.
      </p>
      {choices.map((choice) => (
        <label className="radio" key={choice.id}>
          <input
            type="radio"
            name="correction-proposal"
            value={choice.id}
            checked={value === choice.id}
            onChange={() => onChange(choice.id)}
          />
          {choice.text}
        </label>
      ))}
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
    </fieldset>
  );
}
