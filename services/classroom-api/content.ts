import { studentCopy } from "../../shared/student-content.ts";
import { studentLayout, runtimeFor } from "./chapter-runtime.ts";
import { reviewTask, preparationTask } from "./learning.ts";
import { createHmac } from "node:crypto";
import { serviceKey } from "../../shared/runtime.ts";
import { IMPLEMENTED_CHAPTERS } from "../../shared/campaign.ts";
import { contentFile as jsonFile } from "../../shared/content-cache.ts";
import { requireValue } from "../../shared/http.ts";
import type { Campaign, ChapterView, Entry } from "../../shared/types.ts";
import { activeChapter } from "./repository.ts";
const parts = ["one", "two", "three", "four"].map((act) =>
  jsonFile<{ wrong: string[][]; support: string[][] }>(
    `content/es/classroom/act-${act}-support.json`,
  ),
);
const wrong = parts.flatMap((p) => p.wrong),
  support = parts.flatMap((p) => p.support);
/** Acompañamiento para principiantes. Las lecturas roja y azul se reservan para el cierre. */
export function coachFor(n: number, completed: boolean) {
  const coach = jsonFile<Record<string, any>>(
    "content/es/classroom/coach.json",
  )[n];
  if (!coach) return undefined;
  const { red, blue, ...open } = coach;
  return completed ? coach : open;
}
export function authorChapter(n: number) {
  return jsonFile(
    `content/es/chapters/chapter-${String(n).padStart(2, "0")}.json`,
  );
}
export function teacherChapter(n: number) {
  return jsonFile(
    `content/es/instructor/chapter-${String(n).padStart(2, "0")}.json`,
  );
}
export function chapterView(c: Campaign, n: number): ChapterView {
  requireValue(
    Number.isInteger(n) && n >= 1 && n <= IMPLEMENTED_CHAPTERS,
    "Este expediente no forma parte de la Temporada 1.",
    404,
  );
  requireValue(
    n <= activeChapter(c),
    "Este expediente sigue bloqueado. Completa primero los anteriores.",
    403,
  );
  const source = authorChapter(n),
    copy = studentCopy(source),
    teacher = teacherChapter(n),
    e: Entry = c.entries[n] ?? { hints: [] };
  const options = questionOptions(c, n);
  return {
    number: n,
    id: source.id,
    act: source.act,
    actTitle: jsonFile<any[]>("content/es/campaign/acts.json")[source.act - 1]
      .title,
    title: copy.title,
    sender: copy.sender,
    narrativeEntry: copy.narrativeEntry,
    learningObjective: copy.studentObjective,
    predictionQuestion: copy.predictionQuestion,
    guidedSteps: e.guideRequested ? copy.guidedSteps : [],
    support: e.guideRequested ? support[n - 1] : [],
    layout: studentLayout(n),
    toolbox:{newSkill:source.newSkill.action,reused:source.reusedSkills.map((skill:any)=>({chapter:Number(skill.introducedIn.slice(3)),label:authorChapter(Number(skill.introducedIn.slice(3))).newSkill.action})),tools:jsonFile<any[]>('content/es/classroom/toolbox.json').filter(tool=>tool.from<=n).map(({id,title,use})=>({id,title,use})),accounts:runtimeFor(n).accountNames},
    coach: coachFor(n, !!e.completed),
    reviewTask: reviewTask(c, n),
    preparationTask: preparationTask(c, n),
    question: source.understandingCheck.question,
    choices: options.map(({ id, text }) => ({ id, text })),
    entry: e,
    state: e.completed
      ? "completed"
      : e.understood
        ? "understood"
        : e.technical
          ? "demonstrated"
          : e.runId
            ? "in-progress"
            : "available",
    ...((e.completed ||
      (!!e.technical &&
        e.evidence?.runId === e.runId &&
        (!runtimeFor(n).review || e.review?.runId === e.runId) &&
        (!runtimeFor(n).correction ||
          (!!e.patch && e.patchReport?.runId === e.runId))))
      ? {
          closingMessage: copy.closingMessage,
        }
      : {}),
    ...(e.completed
      ? {
          ...(runtimeFor(n).review
            ? {
                actScene: jsonFile<Record<string, any>>(
                  "content/es/campaign/act-scenes.json",
                )[source.act],
              }
            : {}),
          ...(n === IMPLEMENTED_CHAPTERS
            ? {
                seasonEnding: jsonFile(
                  "content/es/campaign/season-ending.json",
                ),
              }
            : {}),
          ...(source.historicalFinding
            ? { historicalFinding: { ...source.historicalFinding, chapter: n } }
            : {}),
          learnedSkill: source.newSkill.action,
          ...(n % 5 === 0
            ? {
                actSkills: Array.from(
                  { length: 5 },
                  (_, i) => authorChapter(n - 4 + i).newSkill.action,
                ),
              }
            : {}),
          debrief: copy.debrief.charAt(0).toUpperCase() + copy.debrief.slice(1),
          artifact:
            copy.completionArtifactLabel ?? source.nextNarrativeArtifact.label,
        }
      : {}),
  };
}
function questionOptions(c: Campaign, n: number) {
  const answer = teacherChapter(n).understandingAnswer;
  return [answer, ...wrong[n - 1]]
    .map((text, index) => ({
      text,
      index,
      id: createHmac("sha256", serviceKey())
        .update(`${c.id}:${c.generation}:${n}:${index}`)
        .digest("hex")
        .slice(0, 24),
    }))
    .sort((a, b) => a.id.localeCompare(b.id));
}
export function correctAnswer(c: Campaign, n: number, answer: unknown) {
  return questionOptions(c, n).some(
    (choice) => choice.id === answer && choice.index === 0,
  );
}
export function understandingFeedback(c: Campaign, n: number, answer: unknown) {
  const choice = questionOptions(c, n).find((choice) => choice.id === answer);
  if (!choice)
    return "Selecciona una de las opciones de esta campaña y vuelve a comprobarla.";
  const authored = authorChapter(n).understandingCheck.feedbackOnWrong;
  return (
    authored?.[choice.index - 1] ??
    "Esa conclusión no queda respaldada por la prueba. Revisa qué pediste, qué recibiste y qué no has comprobado. Puedes consultar una pista y volver a intentarlo."
  );
}

export function guideFor(n: number) {
  return { support: support[n - 1], guidedSteps: authorChapter(n).guidedSteps };
}
