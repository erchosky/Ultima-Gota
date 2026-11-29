import {hostGuard} from "../../shared/host-guard.ts";
import {configureProfessor,currentSession,grantProfessor,professorUntil,recoveryCode,recoveryAvailable,recoverOwner,revokeSession} from "./session-access.ts";
import { builtAssetHeaders, compressedBuiltAssets } from "../../shared/built-assets.ts";
import { contentFile as jsonFile } from "../../shared/content-cache.ts";
import { closeVerificationBrowser } from "../scenario-runner/browser-pool.ts";
import { registerStudyRoutes, logStudy, studyEnabled } from "./study.ts";
import { runtimeFor } from "./chapter-runtime.ts";
import {
  validateChapter,
  verifyChapterCorrection,
} from "../scenario-runner/registry.ts";
import { observeChapter } from "../scenario-runner/observation.ts";
import {
  validatePreparation,
  validateReview,
  reviewRequests,
  requireLearningChecks,
} from "./learning.ts";
import { correctionChoices, requireCorrection } from "./corrections.ts";
import { recoveryPage } from "../../shared/recovery-page.ts";
import { normalizeEvidence } from "../../shared/evidence-input.ts";
import { redactLabText } from "../../shared/lab-secrets.ts";
import express, { type Request, type RequestHandler } from "express";
import { resolve } from "node:path";
import {existsSync} from "node:fs";
import {platform,release,arch} from "node:os";
import { randomBytes, randomUUID } from "node:crypto";
import {
  bindAddress,
  classroomOrigin,
  root,
  storeOrigin,
} from "../../shared/runtime.ts";
import {
  cookie,
  equalSecret,
  errorHandler,
  HttpError,
  optionalText,
  requireValue,
  text,
} from "../../shared/http.ts";
import * as repo from "./repository.ts";
import {
  authorChapter,
  chapterView,
  correctAnswer,
  understandingFeedback,
  teacherChapter,
  guideFor,
} from "./content.ts";
import { control, eventsFor } from "../scenario-runner/store-client.ts";
import { browserAvailable } from "../scenario-runner/act-one.ts";
import {
  IMPLEMENTED_CHAPTERS,
  SEASON,
  CONTENT_VERSION,
  PATCH_CHAPTERS,
} from "../../shared/campaign.ts";
import { importCampaign } from "./recovery.ts";
import { seasonTwo } from "./season-two.ts";
import { seasonThree } from "./season-three.ts";
import { seasonFour } from "./season-four.ts";
import { seasonFive } from "./season-five.ts";
import { seasonSix } from "./season-six.ts";
import { seasonRows, restoreSeasonRows } from "./season-progress.ts";
import { readWorld, registerWorldRoutes, restoreWorld } from "./world.ts";
const app = express();
app.disable("x-powered-by");
app.use('/api/campaigns/import',express.json({limit:'64mb'}));
app.use(express.json({limit:'2mb'}));
const professorCode =
  process.env.UG_PROFESSOR_CODE ?? randomBytes(8).toString("hex");
configureProfessor(professorCode);
console.log(`Acceso local de profesor (solo si lo eliges): ${professorCode}`);
app.get("/recovery.css", (_req, res) =>
  res.sendFile(resolve(root, "dist/classroom/recovery.css")),
);
app.use(hostGuard(classroomOrigin));
app.use((_req, res, next) => {
  res.set({
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "no-referrer",
    "Content-Security-Policy":
      "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
  });
  next();
});
app.get("/health", (_req, res) =>
  res.json({ ok: true, service: "classroom", contentVersion: CONTENT_VERSION }),
);
const requestSessions = new WeakMap<Request, repo.Session>();
function getSession(req: Request) {
  const s =
    requestSessions.get(req) ?? currentSession(cookie(req, "ug_classroom"));
  requireValue(
    s,
    "La sesión del escritorio ha caducado. Recarga para recuperar tu campaña.",
    401,
  );
  return s;
}
app.use("/api", (req, res, next) => {
  let s = currentSession(cookie(req, "ug_classroom"));
  if (
    !s &&
    req.method === "GET" &&
    ["/state", "/workspace"].includes(req.path)
  ) {
    s = repo.createSession();
    res.cookie("ug_classroom", s.id, {
      httpOnly: true,
      sameSite: "strict",
      path: "/",
      maxAge: 31_536_000_000,
    });
  }
  requireValue(s, "Recarga el escritorio para iniciar la sesión.", 401);
  requestSessions.set(req, s);
  const action = req.path.match(
    /^\/chapters\/(\d+)\/(start|evidence|hints|correction|understanding|review|preparation|guide)$/,
  );
  if (req.method === "POST" && action) {
    const started = Date.now(),
      session = s;
    res.once("finish", () => {
      try {
        logStudy(session, Number(action[1]), action[2], {
          status: res.statusCode,
          responseMs: Date.now() - started,
          ...(action[2] === "hints" && Number.isInteger(req.body?.level)
            ? { hint: req.body.level }
            : {}),
        });
      } catch {
        console.error("No se pudo guardar un evento local de aprendizaje.");
      }
    });
  }

  const seasonAction=req.path.match(/^\/season([2-6])\/levels\/(\d+)\/(exec|request|decision|key|hint|fix|action|reset)$/);
  if(req.method==='POST' && seasonAction) {
    const started=Date.now(),session=s;
    res.once('finish',()=>{try{logStudy(session,Number(seasonAction[2]),seasonAction[3],{status:res.statusCode,responseMs:Date.now()-started},Number(seasonAction[1]));}catch{console.error('No se pudo guardar una acción de temporada.');}});
  }
  if (req.method !== "GET") {
    requireValue(
      req.headers.origin === classroomOrigin,
      "Esta operación debe iniciarse desde el escritorio autorizado.",
      403,
    );
    requireValue(
      req.is("application/json"),
      "Utiliza el formulario JSON del escritorio.",
      415,
    );
    requireValue(
      equalSecret(req.headers["x-ug-csrf"] as string, s.csrf),
      "La protección del formulario ha cambiado. Recarga y vuelve a intentarlo.",
      403,
    );
  }
  next();
});
// Mantener el turno hasta acabar el trabajo, incluso si la pestaña cierra la conexión.
const queues = new Map<string, Promise<void>>();
function post(path: string, handler: RequestHandler) {
  app.post(path, async (req, res, next) => {
    const { owner } = getSession(req),
      prior = queues.get(owner) ?? Promise.resolve();
    let release!: () => void;
    const current = new Promise<void>((r) => {
      release = r;
    });
    queues.set(owner, current);
    await prior;
    try {
      const latest=currentSession(cookie(req,'ug_classroom'));requireValue(latest&&latest.owner===owner,'La sesión ha cambiado. Recarga el escritorio para continuar.',401);requestSessions.set(req,latest);
      await handler(req, res, next);
    } catch (error) {
      next(error);
    } finally {
      release();
      if (queues.get(owner) === current) queues.delete(owner);
    }
  });
}
function stateView(s: repo.Session, c = repo.campaign(s)) {
  const active = repo.activeChapter(c);
  const authored = Array.from({ length: IMPLEMENTED_CHAPTERS }, (_, i) =>
    i + 1 <= active ? authorChapter(i + 1) : undefined,
  );
  return {
    csrf: s.csrf,
    campaign: c,
    active,
    implementedChapters: IMPLEMENTED_CHAPTERS,
    season: SEASON,
    seasonCompleted: active > IMPLEMENTED_CHAPTERS,
    storeOrigin,
    browserAvailable: browserAvailable(),
    professor: !!s.professor,
    professorUntil:professorUntil(s),
    recoveryAvailable:recoveryAvailable(s),
    studyEnabled: studyEnabled(s.owner),
    chapters: Array.from({ length: IMPLEMENTED_CHAPTERS }, (_, i) => ({
      number: i + 1,
      title: i + 1 <= active ? authored[i].title : "Expediente bloqueado",
      skill: i + 1 <= active ? authored[i].newSkill.action : undefined,
      unlocked: i + 1 <= active,
      completed: !!c.entries[i + 1]?.completed,
    })),
    historicalFindings: Array.from(
      { length: IMPLEMENTED_CHAPTERS },
      (_, i) => i + 1,
    )
      .filter((n) => c.entries[n]?.completed)
      .flatMap((n) => {
        const finding = authored[n - 1].historicalFinding;
        return finding ? [{ ...finding, chapter: n }] : [];
      }),
    reviewTimeline: Array.from(
      { length: IMPLEMENTED_CHAPTERS },
      (_, i) => i + 1,
    )
      .filter((n) => runtimeFor(n).review && c.entries[n]?.completed)
      .map((n) => {
        const source = authored[n - 1],
          scene = jsonFile<Record<string, any>>(
            "content/es/campaign/act-scenes.json",
          )[source.act];
        return {
          chapter: n,
          act: source.act,
          title: scene.timelineTitle,
          detail: scene.proven,
        };
      }),
    snapshots:repo.snapshots(s),
    archives: repo
      .allCampaigns(s)
      .filter((x) => x.id !== c.id)
      .map((x) => ({
        id: x.id,
        alias: x.alias,
        createdAt: x.createdAt,
        generation: x.generation,
      })),
  };
}

function glossaryFor(c: Parameters<typeof repo.activeChapter>[0]) {
  const max = Math.min(repo.activeChapter(c), IMPLEMENTED_CHAPTERS);
  return jsonFile<any[]>("content/es/glossary/terms.json").filter(
    (t) => Number(t.introducedIn.slice(3)) <= max,
  );
}
seasonTwo(app, post, getSession);
seasonThree(app, post, getSession);
seasonFour(app, post, getSession);
seasonFive(app, post, getSession);
seasonSix(app, post, getSession);
registerWorldRoutes(app, post, getSession);
app.get("/api/state", (req, res) => res.json(stateView(getSession(req))));
app.get("/api/workspace", (req, res) => {
  const s = getSession(req),
    c = repo.campaign(s),
    requested =
      req.query.chapter === undefined
        ? repo.activeChapter(c)
        : Number(req.query.chapter);
  requireValue(
    Number.isSafeInteger(requested) && requested > 0,
    "Elige un expediente válido.",
  );
  const n = Math.min(requested, repo.activeChapter(c), IMPLEMENTED_CHAPTERS);
  res.json({
    state: stateView(s, c),
    chapter: chapterView(c, n),
    glossary: glossaryFor(c),
  });
});
app.get("/api/chapters/:n", (req, res) =>
  res.json(chapterView(repo.campaign(getSession(req)), Number(req.params.n))),
);
app.get("/api/glossary", (req, res) =>
  res.json(glossaryFor(repo.campaign(getSession(req)))),
);
app.get("/api/diagnostics", async (req, res) => {
  const c = repo.campaign(getSession(req));
  let store = false,storeCompiled=false;
  try {
    const health = await control("/health");
    store = health.ok === true && health.dataMatch === true;
    storeCompiled=health.compiled===true;
  } catch {}
  const available = browserAvailable(),compiled=existsSync(resolve(root,'dist/classroom/index.html'))&&storeCompiled;
  let progress=false;try{progress=(repo.db.prepare('PRAGMA quick_check').get() as any)?.quick_check==='ok';}catch{}

  res.json({
    ok:store&&available&&compiled&&progress,
    checks: [
      {
        label: store
          ? "La tienda responde y sus datos coinciden"
          : "La tienda no responde o sus datos no corresponden al escenario",
        ok: store,
      },
      { label: "Integridad de la base de progreso", ok:progress },
      {label:"Las dos aplicaciones están compiladas",ok:compiled},
      ...[
            {
              label: available
                ? "Navegador de comprobación instalado"
                : "Falta el navegador de comprobación: ejecuta npx playwright install chromium",
              ok: available,
            },
          ],
    ],
    versions:{app:jsonFile<any>("package.json").version,content:CONTENT_VERSION,node:process.versions.node,platform:platform(),release:release(),arch:arch()},
    campaignId: c.id,
    generation: c.generation,
    origins: { classroom: classroomOrigin, store: storeOrigin },
    limits: [
      "No detectamos tu pestaña de herramientas ni la configuración de un proxy.",
      "Si usas proxy, distingue su error de un servicio caído o una sesión reiniciada.",
    ],
  });
});
post('/api/diagnostics/repair-store',async(_req,res)=>{await control('/repair-products',{});res.json({message:'Catálogo de la tienda reparado desde su contenido de autor. Se conservan campañas, notas, cuentas y pruebas.'});});
post("/api/profile", (req, res) => {
  const s = getSession(req),
    c = repo.campaign(s);
  c.alias = text(req.body.alias, 40);
  repo.save(s.owner, c);
  res.json({ ok: true });
});
function chapterContext(req: Request) {
  const s = getSession(req),
    c = repo.campaign(s),
    n = Number(req.params.n);
  chapterView(c, n);
  return { s, c, n, e: repo.entry(c, n) };
}
post("/api/chapters/:n/start", async (req, res) => {
  const { s, c, n, e } = chapterContext(req);
  const prediction = optionalText(req.body?.prediction, 512);
  const health = await control("/health");
  requireValue(
    health.ok && health.scenarioVersion === 1 && health.dataMatch,
    "Los datos de la tienda no corresponden a la versión de este escenario. Conservamos tu progreso; revisa el diagnóstico.",
    409,
  );
  const setup = await control("/prepare", {
    campaignId: c.id,
    generation: c.generation,
    chapter: n,
    worldPatches: c.patches,
  });
  e.runId = setup.runId;
  e.comparisonRunId = undefined;
  e.learningChecks = undefined;
  e.review = undefined;
  e.guideRequested = false;
  e.prediction = prediction;
  if (!e.completed) {
    e.technical = false;
    e.understood = false;
    e.evidence = undefined;
  }
  repo.save(s.owner, c);
  res.json({
    launchUrl: storeOrigin + "/launch?ticket=" + setup.ticket,
    message: "Escenario preparado. Se conservan tus notas y logros anteriores.",
  });
});
post("/api/chapters/:n/launch", async (req, res) => {
  const { e } = chapterContext(req);
  requireValue(e.runId, "Prepara primero este escenario.", 409);
  const { ticket } = await control(`/runs/${e.runId}/ticket`, {});
  res.json({ launchUrl: storeOrigin + "/launch?ticket=" + ticket });
});
app.get("/api/chapters/:n/open-store", async (req, res, next) => {
  try {
    const { e } = chapterContext(req);
    requireValue(
      e.runId,
      "Prepara el escenario antes de abrir la tienda.",
      409,
    );
    const { ticket } = await control(`/runs/${e.runId}/ticket`, {});
    res.redirect(storeOrigin + "/launch?ticket=" + encodeURIComponent(ticket));
  } catch (error) {
    if (req.get("accept")?.includes("text/html"))
      res
        .status(409)
        .type("html")
        .send(
          recoveryPage(
            "Hay que preparar esta copia",
            "Vuelve al expediente y prepara el escenario. Tus notas y logros siguen guardados.",
            classroomOrigin,
          ),
        );
    else next(error);
  }
});
app.get("/api/chapters/:n/open-comparison", async (req, res, next) => {
  try {
    const { n, e } = chapterContext(req);
    requireValue(
      n === 15 && e.comparisonRunId,
      "Prepara la propuesta corregida desde el expediente.",
      409,
    );
    const { ticket } = await control(`/runs/${e.comparisonRunId}/ticket`, {});
    res.redirect(storeOrigin + "/launch?ticket=" + encodeURIComponent(ticket));
  } catch (error) {
    if (req.get("accept")?.includes("text/html"))
      res
        .status(409)
        .type("html")
        .send(
          recoveryPage(
            "Prepara la propuesta corregida",
            "Vuelve al expediente y prepara su comparación antes de abrirla.",
            classroomOrigin,
          ),
        );
    else next(error);
  }
});
app.get("/api/chapters/:n/observation", async (req, res) => {
  const { c, n } = chapterContext(req);
  res.json(await observeChapter(c, n));
});
app.get("/api/chapters/:n/requests", async (req, res) => {
  const { c, n, e } = chapterContext(req);
  requireValue(
    e.runId,
    "Prepara una copia para consultar las peticiones de esta ejecución.",
    409,
  );
  const { run, events } = await eventsFor(e.runId);
  requireValue(
    run.campaign === c.id &&
      run.generation === c.generation &&
      run.chapter === n,
    "Las peticiones pertenecen a otra ejecución.",
    409,
  );
  // Solo datos observados de esta ejecución. Sin cuerpos, entradas, secretos ni referencias de sesión.
  res.json(
    events.slice(-100).map((event) => ({
      id: event.requestId,
      method: event.method,
      resource: event.resource,
      status: event.status,
      identity: event.identity,
      at: event.at,
      kind: event.kind,
      response: Object.fromEntries(['productId','name','priceCents','userId','orderId','ownerId','revoked','preference','supportAccess','allowed','quantity'].filter(key=>event[key as keyof typeof event]!==undefined).map(key=>[key,event[key as keyof typeof event]])),
    })),
  );
});
app.get("/api/chapters/:n/hints/:level", (req, res) => {
  const { n, e } = chapterContext(req),
    level = Number(req.params.level);
  requireValue(
    Number.isInteger(level) && e.hints.includes(level),
    "Solicita primero esa pista desde el expediente.",
    403,
  );
  res.json(
    jsonFile(
      `content/es/chapters/chapter-${String(n).padStart(2, "0")}/hint-${level}.json`,
    ),
  );
});
post("/api/chapters/:n/hints", (req, res) => {
  const { s, c, n, e } = chapterContext(req),
    level = Number(req.body.level);
  requireValue(
    Number.isInteger(level) && level >= 1 && level <= 4,
    "Elige una pista del 1 al 4.",
  );
  requireValue(level!==4 || e.hints.includes(3),'Lee primero la pista 3; después puedes abrir la guía explícita.');
  if (!e.hints.includes(level)) e.hints.push(level);
  repo.save(s.owner, c);
  res.json(
    jsonFile(
      `content/es/chapters/chapter-${String(n).padStart(2, "0")}/hint-${level}.json`,
    ),
  );
});
post("/api/chapters/:n/evidence", async (req, res) => {
  const { s, c, n, e } = chapterContext(req);
  const names = [
    ...jsonFile<any>("content/es/campaign/fixtures.json").products.map(
      (p: any) => p.name,
    ),
    ...jsonFile<any>("content/es/campaign/fixtures.json").accounts.map(
      (a: any) => a.name,
    ),
  ];
  const input = normalizeEvidence(req.body, names);
  requireLearningChecks(c, n, "evidence");
  const evidence = await validateChapter(c, n, input);
  e.evidence = evidence;
  e.technical = true;
  repo.save(s.owner, c);
  res.json({
    message: "Comportamiento contrastado con peticiones de esta ejecución.",
    evidence,
  });
});
post("/api/chapters/:n/preparation", async (req, res) => {
  const { s, c, n } = chapterContext(req);
  const result = await validatePreparation(c, n, req.body);
  repo.save(s.owner, c);
  res.json(result);
});
app.get("/api/chapters/:n/review/requests", async (req, res) => {
  const { c, n } = chapterContext(req);
  res.json(await reviewRequests(c, n));
});
post("/api/chapters/:n/review", async (req, res) => {
  const { s, c, n } = chapterContext(req);
  const result = await validateReview(c, n, req.body);
  repo.save(s.owner, c);
  res.json(result);
});
post("/api/chapters/:n/guide", (req, res) => {
  const { s, c, n, e } = chapterContext(req);
  e.guideRequested = true;
  repo.save(s.owner, c);
  res.json({ ...guideFor(n), message: "Guía acompañada solicitada." });
});
app.get("/api/chapters/:n/corrections", (req, res) => {
  const { c, n, e } = chapterContext(req);
  requireValue(
    PATCH_CHAPTERS.includes(n) && e.technical && e.evidence?.runId === e.runId,
    "Contrasta primero la evidencia actual para revisar propuestas.",
    409,
  );
  res.json(correctionChoices(c, n));
});
post("/api/chapters/:n/correction", async (req, res) => {
  const { s, c, n, e } = chapterContext(req);
  requireValue(
    PATCH_CHAPTERS.includes(n) && e.technical && e.runId,
    "Primero contrasta la evidencia de este expediente.",
    409,
  );
  requireValue(
    e.evidence?.runId === e.runId,
    "Contrasta una evidencia de esta ejecución antes de comprobar la corrección.",
    409,
  );
  requireLearningChecks(c, n, "correction");
  requireCorrection(c, n, req.body.proposal);
  const report =
    e.patchReport?.runId === e.runId
      ? e.patchReport
      : await verifyChapterCorrection(e.runId, n);
  e.patch = true;
  e.patchReport = report;
  const patch =
    n === 5
      ? "price-rendering"
      : n === 6
        ? "credential-resource"
        : n === 7
          ? "demo-account-revoked"
          : null;
  if (patch && !c.patches.includes(patch)) c.patches.push(patch);
  if (n === 15)
    for (const control of [
      "order-ownership",
      "profile-allowlist",
      "public-errors",
    ])
      if (!c.patches.includes(control)) c.patches.push(control);
  const more =
    n === 16
      ? "quantity-rule"
      : n === 19
        ? "dom-message-text"
        : n === 20
          ? "review-text"
          : null;
  if (more && !c.patches.includes(more)) c.patches.push(more);
  repo.save(s.owner, c);
  res.json({ message: "Corrección comprobada en navegador aislado.", report });
});
post("/api/chapters/:n/comparison-link", async (req, res) => {
  const { s, c, n, e } = chapterContext(req);
  requireValue(
    n === 15 && e.runId,
    "Prepara el expediente 15 antes de comparar versiones.",
    409,
  );
  let setup;
  if (e.comparisonRunId) {
    setup = await control(`/runs/${e.comparisonRunId}/ticket`, {});
  } else {
    setup = await control(`/runs/${e.runId}/comparison`, {});
    e.comparisonRunId = setup.runId;
    repo.save(s.owner, c);
  }
  res.json({
    launchUrl: storeOrigin + "/launch?ticket=" + setup.ticket,
    message:
      "Copia corregida preparada. Cierra la pestaña de práctica antes de abrirla: las pestañas comparten cookies de tienda.",
  });
});
post("/api/chapters/:n/understanding", (req, res) => {
  const { s, c, n, e } = chapterContext(req);
  requireValue(
    e.technical && e.evidence && e.evidence.runId === e.runId,
    "Primero demuestra el comportamiento con una evidencia de esta ejecución.",
    409,
  );
  requireValue(
    !PATCH_CHAPTERS.includes(n) ||
      (e.patch && e.patchReport?.runId === e.runId),
    "Falta comprobar la corrección propuesta para esta ejecución.",
    409,
  );
  requireValue(
    correctAnswer(c, n, req.body.answer),
    understandingFeedback(c, n, req.body.answer),
  );
  requireLearningChecks(c, n, "understanding");
  const newlyCompleted = !e.completed;
  e.understood = true;
  e.completed = true;
  e.learnedAt ??= new Date().toISOString();
  repo.save(s.owner, c);
  if(newlyCompleted&&n%5===0)repo.snapshot(s,c,"act-"+n/5);
  res.json({
    message: newlyCompleted
      ? "Comprensión comprobada. Expediente completado."
      : "La comprobación se ha repetido; conservas tu logro anterior.",
    chapter: chapterView(c, n),
  });
});

post("/api/chapters/:n/accounts", (req, res) => {
  const { c, n } = chapterContext(req);
  requireValue(
    runtimeFor(n).accounts,
    "Este caso no requiere acceso a una cuenta.",
    403,
  );
  requireValue(
    c.entries[6]?.completed,
    "Recupera primero el hallazgo autorizado del expediente 06.",
    403,
  );
  const names = runtimeFor(n).accountNames;
  res.json({
    accounts: jsonFile("content/es/campaign/fixtures.json")
      .accounts.filter((a: any) => names.includes(a.name))
      .map((a: any) => ({ name: a.name, password: a.password })),
    notice:
      "Credenciales exclusivamente ficticias de una copia autorizada. Se muestran solo por tu elección.",
  });
});

post("/api/notes", (req, res) => {
  const s = getSession(req),
    c = repo.campaign(s),
    chapter = Number(req.body.chapter);
  chapterView(c, chapter);
  requireValue(
    ["observed", "hypothesis", "limitation"].includes(req.body.kind),
    "Elige observado, hipótesis o limitación.",
  );
  requireValue(
    c.notes.length < 1000,
    "Este cuaderno admite 1000 notas. Exporta una copia antes de crear otra campaña.",
  );
  c.notes.push({
    id: randomUUID(),
    chapter,
    expected: redactLabText(text(req.body.expected)),
    observed: redactLabText(text(req.body.observed)),
    kind: req.body.kind,
    at: new Date().toISOString(),
  });
  repo.save(s.owner, c);
  res.json({ message: "Nota guardada." });
});
post("/api/notes/:id/update", (req, res) => {
  const s = getSession(req),
    c = repo.campaign(s),
    note = c.notes.find((n) => n.id === req.params.id);
  requireValue(note, "No se encuentra esa nota en tu campaña.", 404);
  requireValue(
    ["observed", "hypothesis", "limitation"].includes(req.body.kind),
    "Elige el tipo de nota.",
  );
  note.expected = redactLabText(text(req.body.expected));
  note.observed = redactLabText(text(req.body.observed));
  note.kind = req.body.kind;
  repo.save(s.owner, c);
  res.json({ message: "Nota actualizada." });
});
post("/api/notes/:id/delete", (req, res) => {
  const s = getSession(req),
    c = repo.campaign(s);
  requireValue(
    c.notes.some((n) => n.id === req.params.id),
    "No se encuentra esa nota en tu campaña.",
    404,
  );
  c.notes = c.notes.filter((n) => n.id !== req.params.id);
  repo.save(s.owner, c);
  res.json({ message: "Nota eliminada." });
});
app.get('/api/notebook/seasons',(req,res)=>{
  const c=repo.campaign(getSession(req)),rows=seasonRows(c);
  const counts=[0,0,4,4,5,4,5],names=['','','two','three','four','five','six'];
  const routes=['','','terminal','portal','obrador','revision','guardia'];
  const seasons=[2,3,4,5,6].map(n=>{
    const levels=Array.from({length:counts[n]},(_,i)=>jsonFile<any>(`content/es/season-${n}/act-${i+1}.json`).levels).flat();
    const saved=rows[names[n] as keyof typeof rows]??[];
    return {number:n,total:levels.length,completed:saved.filter(r=>r.level>0&&(r.data as any).completedAt).length,notes:saved.filter(r=>r.level>0).map(r=>{
      const d=r.data as any,l=levels[r.level-1];return l?{id:r.level,title:l.title,concept:l.concept.title,completed:!!d.completedAt,historical:!!d.historical,at:d.completedAt,takeaway:d.takeaway,cause:d.cause,transfer:d.transfer,everyday:d.completedAt?l.everyday:undefined,href:`/${routes[n]}/${r.level}`}:null;
    }).filter(Boolean)};
  });
  res.json({seasons});
});
app.get("/api/export", (req, res) => {
  const c = repo.campaign(getSession(req));
  res.attachment("ultima-gota-progreso.json").json({
    format: "ug-progress/1",
    contentVersion: CONTENT_VERSION,
    campaign: c,
    seasons: seasonRows(c),
    world: readWorld(c),
  });
});
post("/api/campaigns/new", (req, res) => {
  const s = getSession(req),
    old = repo.campaign(s);
  repo.snapshot(s, old, "new-campaign");
  const c = repo.freshCampaign(text(req.body.alias ?? "Aprendiz", 40));
  repo.activate(s, c);
  res.json({ message: "Campaña nueva creada. La anterior queda archivada." });
});
post("/api/campaigns/reset", (req, res) => {
  const s = getSession(req),
    c = repo.campaign(s);
  requireValue(
    req.body.confirm === "RESTABLECER",
    "Escribe RESTABLECER después de ofrecer exportar tu progreso.",
  );
  const old = structuredClone(c);
  old.id = randomUUID();
  old.alias = c.alias + " · antes de restablecer";
  old.archived = true;
  repo.db.exec("BEGIN IMMEDIATE");
  try {
    repo.snapshot(s, c, "reset");
    repo.save(s.owner, old);
    restoreSeasonRows(old, seasonRows(c));
    restoreWorld(old, readWorld(c));
    c.generation++;
    c.entries = {};
    c.notes = [];
    c.patches = [];
    repo.save(s.owner, c);
    repo.db.exec("COMMIT");
  } catch (e) {
    repo.db.exec("ROLLBACK");
    throw e;
  }
  res.json({
    message:
      "Campaña restablecida. La copia anterior permanece en el archivo recuperable.",
  });
});
post("/api/campaigns/import", (req, res) => {
  const s = getSession(req),
    c = importCampaign(req.body);
  repo.save(s.owner, c);
  restoreSeasonRows(c, req.body?.seasons);
  restoreWorld(c, req.body?.world);
  res.json({
    message:
      "Exportación recuperada como copia archivada. La campaña activa conserva su estado.",
    archiveId: c.id,
  });
});
post("/api/campaigns/restore", (req, res) => {
  const s = getSession(req);
  const c = repo.allCampaigns(s).find((x) => x.id === req.body.id);
  requireValue(c, "No existe ese archivo en tu escritorio.", 404);
  const copy = importCampaign({
    format: "ug-progress/1",
    contentVersion: CONTENT_VERSION,
    campaign: c,
  });
  repo.activate(s, copy);
  restoreSeasonRows(copy, seasonRows(c));
  restoreWorld(copy, readWorld(c));
  res.json({
    message:
      "Progreso recuperado en una copia nueva. No se han concedido logros nuevos.",
  });
});
post('/api/campaigns/snapshot/restore',(req,res)=>{
  const s=getSession(req),source=repo.snapshotData(s,req.body.id);
  const copy=importCampaign({format:'ug-progress/1',contentVersion:CONTENT_VERSION,campaign:source});
  // Una copia antigua no capturaba T2–T6. Solo se consulta SU campaña y generación,
  // del mismo propietario; nunca se mezcla el progreso de otra partida activa.
  const legacy=source.snapshotVersion !== 2;
  const available=legacy && repo.allCampaigns(s).some(c=>c.id===source.id);
  const seasons=legacy ? (available ? seasonRows(source) : {}) : source.seasons;
  const message=legacy
    ? (available ? 'Copia antigua: T1 vuelve a la fecha de la copia. Se conserva el historial disponible de T2–T6 de esa misma partida y generación, que puede ser posterior. No se reconstruyen escenarios ni pruebas nuevas.' : 'Copia antigua: se recupera T1. La copia no contiene T2–T6 y su partida de origen ya no está disponible; no es posible reconstruir ese progreso.')
    : 'Copia automática recuperada: logros, notas y curiosidades de las seis temporadas en la fecha de la copia. Los escenarios de práctica son nuevos; los logros conservados son históricos.';
  copy.restoreMessage=message;
  repo.db.exec('BEGIN IMMEDIATE');
  try {
    repo.snapshot(s,repo.campaign(s),'before-restore');
    restoreSeasonRows(copy,seasons);
    // activate abre su propia transacción: la activación se hace aquí atómicamente.
    const old=repo.campaign(s);old.archived=true;repo.save(s.owner,old);
    copy.archived=false;repo.save(s.owner,copy);
    repo.db.prepare('UPDATE owners SET active=? WHERE id=?').run(copy.id,s.owner);
    repo.db.exec('COMMIT');
  } catch(error) {repo.db.exec('ROLLBACK');throw error;}
  res.json({message});
});
post('/api/account/recovery-code',(req,res)=>{const code=recoveryCode(getSession(req));res.json({code,message:'Código nuevo generado. Guárdalo en privado: sustituye al anterior y se puede utilizar una vez.'});});
post('/api/account/recover',(req,res)=>{const old=getSession(req),session=recoverOwner(req.body.code);if(old.owner!==session.owner)revokeSession(old);res.cookie('ug_classroom',session.id,{httpOnly:true,sameSite:'strict',path:'/',maxAge:31_536_000_000});res.json({message:'Acceso recuperado. El código se ha consumido; genera otro para la próxima vez.'});});
post('/api/account/logout',(req,res)=>{requireValue(req.body.confirm===true,'Guarda antes tu código o una copia de seguridad.');revokeSession(getSession(req));const session=repo.createSession();res.cookie('ug_classroom',session.id,{httpOnly:true,sameSite:'strict',path:'/',maxAge:31_536_000_000});res.json({message:'Sesión cerrada. Ya puede empezar otro alumno.'});});
post("/api/professor", (req, res) => {
  const s = getSession(req);
  requireValue(
    equalSecret(req.body.code, professorCode),
    "El código de profesor no coincide con el mostrado en la terminal.",
    403,
  );
  grantProfessor(s);
  res.json({ message: "Modo profesor activado explícitamente." });
});
post("/api/professor/exit", (req, res) => {
  repo.db
    .prepare("UPDATE sessions SET professor=0 WHERE id=?")
    .run(getSession(req).id);
  res.json({ ok: true });
});
app.get("/api/professor/chapters/:n", (req, res) => {
  requireValue(
    getSession(req).professor,
    "Activa explícitamente el modo profesor.",
    403,
  );
  const n = Number(req.params.n);
  requireValue(
    Number.isInteger(n) && n >= 1 && n <= IMPLEMENTED_CHAPTERS,
    "Solución no disponible en esta versión.",
    404,
  );
  res.json(teacherChapter(n));
});
registerStudyRoutes(app, getSession, post);
const classroomDist = resolve(root, "dist/classroom");
app.use(compressedBuiltAssets(classroomDist));
app.use(
  express.static(classroomDist, {
    index: false,
    setHeaders: builtAssetHeaders,
  }),
);
app.get("/tienda-2d", (_req, res) => res.redirect(302, "/"));
app.get(
  [
    "/",
    "/barrio",
    "/expediente/:n",
    "/cuaderno",
    "/glosario",
    "/guardar",
    "/ayuda",
    "/profesor",
    "/terminal",
    "/terminal/:n",
    "/portal",
    "/portal/:n",
    "/obrador",
    "/obrador/:n",
    "/revision",
    "/revision/:n",
    "/guardia",
    "/guardia/:n",
  ],
  (_req, res) => res.sendFile(resolve(root, "dist/classroom/index.html")),
);
app.use((_req, res) =>
  res.status(404).json({ error: "Este recurso no está disponible." }),
);
app.use(errorHandler);
const server = app.listen(
  Number(new URL(classroomOrigin).port),
  bindAddress,
  () => console.log(`Escritorio: ${classroomOrigin}`),
);
process.on("SIGTERM", async () => {
  server.close();
  await closeVerificationBrowser();
  repo.db.close();
  process.exit(0);
});
