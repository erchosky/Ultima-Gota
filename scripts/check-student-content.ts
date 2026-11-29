import { readFileSync, readdirSync } from "node:fs";
import { copyIssues, studentCopy } from "../shared/student-content.ts";
const json = (p: string) => JSON.parse(readFileSync(p, "utf8"));
const issues: string[] = [];
for (let n = 1; n <= 20; n++) {
  const path = `content/es/chapters/chapter-${String(n).padStart(2, "0")}.json`,
    source = json(path),
    copy = studentCopy(source),
    teacher = json(
      `content/es/instructor/chapter-${String(n).padStart(2, "0")}.json`,
    );
  if (!source.studentObjective)
    issues.push(`${path}: falta un objetivo para el jugador`);
  issues.push(
    ...copyIssues(copy, path),
    ...copyIssues(source.understandingCheck.question, path + ".question"),
    ...copyIssues(source.nextNarrativeArtifact.label, path + ".artifact"),
  );
  const early = JSON.stringify({
    narrativeEntry: copy.narrativeEntry,
    studentObjective: copy.studentObjective,
    predictionQuestion: copy.predictionQuestion,
  });
  for (const key of ["solution", "understandingAnswer"])
    if (
      typeof teacher[key] === "string" &&
      teacher[key].length > 30 &&
      early.includes(teacher[key])
    )
      issues.push(`${path}: solución de profesor filtrada en el enunciado`);
  for (let h = 1; h <= 4; h++)
    issues.push(
      ...copyIssues(
        json(
          `content/es/chapters/chapter-${String(n).padStart(2, "0")}/hint-${h}.json`,
        ),
        path + `.hint${h}`,
      ),
    );
}
for (const name of readdirSync("content/es/classroom").filter((n) =>
  n.endsWith("-support.json"),
))
  issues.push(...copyIssues(json("content/es/classroom/" + name), name));
for (const file of [
  "content/es/campaign/act-scenes.json",
  "content/es/campaign/season-ending.json",
  "content/es/classroom/evidence-fields.json",
])
  issues.push(...copyIssues(json(file), file));
for (const [kind, review] of Object.entries(
  json("content/es/instructor/reviews.json"),
) as any)
  issues.push(
    ...copyIssues(
      {
        title: review.title,
        brief: review.brief,
        requestLabel: review.requestLabel,
        question: review.question,
        choices: review.choices,
      },
      "repaso." + kind,
    ),
  );
const runtime = json("content/es/classroom/chapter-runtime.json"),
  schemas = json("content/es/classroom/evidence-fields.json"),
  reviews = json("content/es/instructor/reviews.json"),
  fixtures = json("content/es/campaign/fixtures.json");
const configIssues: string[] = [];
for (let n = 1; n <= 20; n++) {
  const c = runtime[n];
  if (!c) {
    configIssues.push(`Falta la configuración del expediente ${n}`);
    continue;
  }
  if (!["act-one", "act-two", "act-three", "act-four"].includes(c.validator))
    configIssues.push(`Validador desconocido: ${n}`);
  if (
    c.correction &&
    !["act-one", "act-two", "act-three", "act-four"].includes(c.correction)
  )
    configIssues.push(`Corrección desconocida: ${n}`);
  const fields = schemas[c.evidenceSchema];
  if (!Array.isArray(fields) || !fields.length) {
    configIssues.push(`Campos ausentes: ${n}`);
    continue;
  }
  const keys = fields.map((f: any) => f[0]);
  if (new Set(keys).size !== keys.length)
    configIssues.push(`Campos repetidos: ${n}`);
  for (const group of c.evidenceGroups ?? [])
    if (
      !group.fields.length ||
      !group.fields.every((key: string) => keys.includes(key))
    )
      configIssues.push(`Bloque incoherente: ${n}`);
  if (!!c.review !== (n % 5 === 0))
    configIssues.push(`Falta el repaso previsto al cerrar el acto: ${n}`);
  if (c.review && !reviews[c.review])
    configIssues.push(`Repaso desconocido: ${n}`);
  if (c.preparation && c.preparation !== "javascript-bridge")
    configIssues.push(`Preparación desconocida: ${n}`);
  for (const name of [...c.accountNames, ...c.aidedAccounts])
    if (!fixtures.accounts.some((a: any) => a.name === name))
      configIssues.push(`Cuenta desconocida: ${n}`);
  if (
    c.requestTemplates.some(
      (r: any) =>
        !["GET", "POST", "PATCH"].includes(r.method) ||
        !r.path.startsWith("/api/"),
    )
  )
    configIssues.push(`Plantilla de petición incoherente: ${n}`);
}
issues.push(...copyIssues(json('content/es/classroom/toolbox.json'),'toolbox'));
issues.push(...copyIssues(json('content/es/classroom/coach.json'),'coach'));
{
  let expected = 1;
  for (let a = 1; a <= 4; a++) {
    const act = json(`content/es/season-2/act-${a}.json`);
    issues.push(...copyIssues(act, "temporada-2.acto-" + a));
    if (!act.actEnding?.title || !Array.isArray(act.actEnding.scene) || !act.actEnding.learned?.length) issues.push(`temporada-2.acto-${a}: falta el cierre del acto`);
    for (const level of act.levels) {
      if (level.id !== expected++) issues.push(`temporada-2.nivel-${level.id}: numeración no consecutiva`);
      for (const key of ["title", "sender", "brief", "mission", "concept", "tools", "hints", "debrief", "everyday", "red", "blue", "closing"])
        if (!level[key] || (Array.isArray(level[key]) && !level[key].length)) issues.push(`temporada-2.nivel-${level.id}: falta ${key}`);
      if (level.hints.length !== (a === 1 ? 3 : 4)) issues.push(`temporada-2.nivel-${level.id}: número de pistas inesperado`);
      if (level.hints.some((hint: any) => !hint.who || !hint.text)) issues.push(`temporada-2.nivel-${level.id}: cada ayuda necesita quién habla y qué dice`);
      if (/UG-[0-9a-f]{4}-|CT-[0-9a-f]{4}-/.test(JSON.stringify(level))) issues.push(`temporada-2.nivel-${level.id}: una clave real no puede estar en el contenido`);
      if (/eJPT|certificaci/i.test(JSON.stringify(level))) issues.push(`temporada-2.nivel-${level.id}: las certificaciones solo se nombran en material interno`);
    }
  }
  issues.push(...copyIssues(json("content/es/season-2/curiosities.json"), "temporada-2.curiosidades"));
}
{
  let expected = 1;
  for (let a = 1; a <= 4; a++) {
    const act = json(`content/es/season-3/act-${a}.json`);
    issues.push(...copyIssues(act, "temporada-3.acto-" + a));
    if (!act.act?.title || !act.actEnding?.title || !Array.isArray(act.actEnding.scene) || !act.actEnding.learned?.length) issues.push(`temporada-3.acto-${a}: falta el título o el cierre del acto`);
    for (const level of act.levels) {
      if (level.id !== expected++) issues.push(`temporada-3.nivel-${level.id}: numeración no consecutiva`);
      for (const key of ["title", "sender", "brief", "mission", "concept", "tools", "hints", "debrief", "everyday", "red", "blue", "closing", "fix", "start"])
        if (!level[key] || (Array.isArray(level[key]) && !level[key].length)) issues.push(`temporada-3.nivel-${level.id}: falta ${key}`);
      if (level.hints.length !== 4 || level.hints.some((hint: any) => !hint.who || !hint.text)) issues.push(`temporada-3.nivel-${level.id}: se esperan cuatro ayudas con voz`);
      if (level.fix?.options?.filter((option: any) => option.ok).length !== 1) issues.push(`temporada-3.nivel-${level.id}: el arreglo necesita exactamente una opción correcta`);
      if (/UG-[0-9a-f]{4}-|CT-[0-9a-f]{4}-/.test(JSON.stringify(level))) issues.push(`temporada-3.nivel-${level.id}: una clave real no puede estar en el contenido`);
      if (/eJPT|certificaci/i.test(JSON.stringify(level))) issues.push(`temporada-3.nivel-${level.id}: las certificaciones solo se nombran en material interno`);
    }
  }
  issues.push(...copyIssues(json("content/es/season-3/curiosities.json"), "temporada-3.curiosidades"));
}
{
  let expected=1;
  for(let a=1;a<=5;a++){
    const path=`content/es/season-4/act-${a}.json`, act=json(path);
    issues.push(...copyIssues(act,path));
    if(!act.act?.title || !act.actEnding?.scene?.length || !act.actEnding?.learned?.length) issues.push(`${path}: falta el cierre del acto`);
    for(const level of act.levels){
      if(level.id!==expected++)issues.push(`${path}: numeración no consecutiva`);
      for(const key of ["title","sender","brief","mission","concept","tools","hints","debrief","everyday","red","blue","closing","start"])if(!level[key] || Array.isArray(level[key]) && !level[key].length)issues.push(`${path}.${level.id}: falta ${key}`);
      if(level.hints.length!==4 || level.hints.some((h:any)=>!h.who||!h.text))issues.push(`${path}.${level.id}: cuatro ayudas con voz`);
      if(level.fix && (level.fix.options.length!==3 || level.fix.options.filter((o:any)=>o.ok).length!==1))issues.push(`${path}.${level.id}: tres arreglos, uno correcto`);
      if(/UG-[0-9a-f]{4}-|CT-[0-9a-f]{4}-|eJPT|certificaci/i.test(JSON.stringify(level)))issues.push(`${path}.${level.id}: clave o referencia interna en contenido`);
      if(/10\.10\.\d+\.\d+|DB_PASSWORD=\S/.test(JSON.stringify(level)))issues.push(`${path}.${level.id}: un dato de partida no debe fijarse en el contenido`);
    }
  }
  if(expected!==21)issues.push("temporada-4: se esperan veinte niveles");
  for(const name of ["curiosities","interface"])issues.push(...copyIssues(json(`content/es/season-4/${name}.json`),`temporada-4.${name}`));
}
{
  let expected=1;
  for(let a=1;a<=4;a++) {
    const path=`content/es/season-5/act-${a}.json`,act=json(path);
    issues.push(...copyIssues(act,path));
    if(!act.act?.title || !act.actEnding?.scene?.length || !act.actEnding?.learned?.length)issues.push(`${path}: falta cierre`);
    for(const level of act.levels) {
      if(level.id!==expected++)issues.push(`${path}: numeración no consecutiva`);
      for(const field of ["title","sender","brief","mission","concept","tools","hints","debrief","everyday","red","blue","closing"])
        if(!level[field])issues.push(`${path}: falta ${field}`);
      if(level.hints?.length!==4 || level.hints.some((h:any)=>!h.who||!h.text))issues.push(`${path}: cuatro voces incompletas`);
      if(level.fix && (level.fix.options.length!==3 || level.fix.options.filter((o:any)=>o.ok).length!==1))issues.push(`${path}: arreglo incoherente`);
      if(/UG-[0-9a-f]{4}-|CT-[0-9a-f]{4}-|eJPT|certificaci|10\.10\.\d+\.\d+/.test(JSON.stringify(level)))issues.push(`${path}: solución o dato de partida en contenido`);
    }
  }
  if(expected!==17)issues.push("temporada-5: se esperan dieciséis niveles");
  for(const name of ["interface","curiosities","documents","runtime"])issues.push(...copyIssues(json(`content/es/season-5/${name}.json`),`temporada-5.${name}`));
}
{
  let expected = 1;
  for (let a = 1; a <= 5; a++) {
    const path = `content/es/season-6/act-${a}.json`, act = json(path);
    issues.push(...copyIssues(act, path));
    if (!act.act?.title || !act.actEnding?.scene?.length || !act.actEnding?.learned?.length) issues.push(`${path}: falta cierre`);
    for (const level of act.levels) {
      if (level.id !== expected++) issues.push(`${path}: numeración no consecutiva`);
      for (const field of ["title", "sender", "brief", "mission", "concept", "tools", "hints", "debrief", "everyday", "red", "blue", "closing"])
        if (!level[field] || Array.isArray(level[field]) && !level[field].length) issues.push(`${path}.${level.id}: falta ${field}`);
      if (level.hints?.length !== 4 || level.hints.some((h: any) => !h.who || !h.text)) issues.push(`${path}.${level.id}: cuatro voces incompletas`);
      if (/UG-[0-9a-f]{4}-|CT-[0-9a-f]{4}-|eJPT|certificaci|100\.\d+\.\d+\.\d+/.test(JSON.stringify(level))) issues.push(`${path}.${level.id}: clave, referencia interna o dirección fija en contenido`);
    }
  }
  if (expected !== 23) issues.push("temporada-6: se esperan veintidós niveles");
  for (const name of ["interface", "curiosities", "documents", "runtime"]) issues.push(...copyIssues(json(`content/es/season-6/${name}.json`), `temporada-6.${name}`));
}
for(let n=1;n<=20;n++){const coach=json('content/es/classroom/coach.json')[n];if(!coach?.mission||!coach.steps?.length||!coach.red||!coach.blue)issues.push(`coach.${n}: falta el acompañamiento para principiantes`);for(const key of Object.keys(coach?.fields??{}))if(!schemas[runtime[n].evidenceSchema].some((field:any)=>field[0]===key))issues.push(`coach.${n}.fields.${key}: no corresponde a un campo de evidencia`);for(const field of schemas[runtime[n].evidenceSchema])if(!coach?.fields?.[field[0]])issues.push(`coach.${n}: falta ayuda para el campo ${field[0]}`);}
const allIssues = [...issues, ...configIssues];
if (allIssues.length) {
  console.error(allIssues.join("\n"));
  process.exitCode = 1;
} else
  console.log(
    "Contenido y configuración: 20 expedientes y temporadas 2, 3, 4, 5 y 6: campos, guías, ayudas, arreglos y cierres revisados.",
  );
