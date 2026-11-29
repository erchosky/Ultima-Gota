import { createHmac } from "node:crypto";
import { jsonFile, serviceKey } from "../../shared/runtime.ts";
import { requireValue } from "../../shared/http.ts";
import type { Campaign } from "../../shared/types.ts";
interface Proposal {
  correctId: string;
  choices: { id: string; text: string }[];
  feedback: string;
}
const catalogue = jsonFile<Record<string, Proposal>>(
  "content/es/instructor/corrections.json",
);
const choiceId = (c: Campaign, n: number, id: string) =>
  createHmac("sha256", serviceKey())
    .update(`correction:${c.id}:${c.generation}:${n}:${id}`)
    .digest("hex")
    .slice(0, 24);
export function correctionChoices(c: Campaign, n: number) {
  return (
    catalogue[n]?.choices
      .map((choice) => ({ id: choiceId(c, n, choice.id), text: choice.text }))
      .sort((a, b) => a.id.localeCompare(b.id)) ?? []
  );
}
export function requireCorrection(c: Campaign, n: number, choice: unknown) {
  const proposal = catalogue[n];
  requireValue(
    proposal && choice === choiceId(c, n, proposal.correctId),
    choice
      ? "Revisión de la propuesta: " +
          proposal?.feedback +
          " No se ha aplicado ningún cambio."
      : "Elige primero qué propuesta quieres comprobar.",
  );
}
