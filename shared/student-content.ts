/** Reglas de publicación: texto del jugador, nunca el documento de autor completo. */
export const studentCopyKeys = [
  "title",
  "sender",
  "narrativeEntry",
  "studentObjective",
  "predictionQuestion",
  "guidedSteps",
  "debrief",
  "closingMessage",
  "completionArtifactLabel",
] as const;
export function studentCopy(source: Record<string, any>) {
  return Object.fromEntries(
    studentCopyKeys
      .filter((key) => source[key] !== undefined)
      .map((key) => [key, source[key]]),
  );
}
const authorNote =
  /(?:\b(?:TODO|FIXME)\b|nota (?:de|para el) autor|el jugador (?:identifica|demuestra|lista|lee)|los clientes de la partida|no se puntúa texto libre|Es la escena de orgullo de la temporada|Está en preparación|todavía pendiente de construir|pendiente (?:de implementar|de probar|de verificación)|el validador (?:acepta|exige|comprueba)|fullFlowVerified|understandingAnswer|functionalScenario|^[Ii]ntroducir |^[Ee]nseñar al (?:alumno|jugador)|^[Ee]xplicar al (?:alumno|jugador))/u;
const glued =
  /(?<![\p{L}\d/_?=.-])(?:el|la|los|las|del|al|caso|capítulo|expediente|producto|pedido|paso|consultar|conservará|rechazará|abre|Alba|Bruno)\d+\b/gu;
export function copyIssues(value: unknown, path = "texto"): string[] {
  if (Array.isArray(value))
    return value.flatMap((item, i) => copyIssues(item, `${path}[${i}]`));
  if (value && typeof value === "object")
    return Object.entries(value).flatMap(([key, item]) =>
      copyIssues(item, `${path}.${key}`),
    );
  if (typeof value !== "string") return [];
  const prose = value.replace(/`[^`]*`/gu, "").replace(/https?:\/\/\S+/gu, "");
  return [
    ...(authorNote.test(prose)
      ? [`${path}: nota de autor o de implementación`]
      : []),
    ...Array.from(
      prose.matchAll(glued),
      (match) => `${path}: espacio omitido en «${match[0]}»`,
    ),
    ...(/[a-záéíóúñ],[a-záéíóúñ]/iu.test(prose)
      ? [`${path}: falta un espacio tras una coma`]
      : []),
  ];
}
