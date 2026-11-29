import { studentLayout } from "./chapter-runtime.ts";
import { jsonFile } from "../../shared/runtime.ts";
import type { Express, Request, RequestHandler } from "express";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import * as repo from "./repository.ts";
import { requireValue, text } from "../../shared/http.ts";
import { redactLabText } from "../../shared/lab-secrets.ts";
import { IMPLEMENTED_CHAPTERS } from "../../shared/campaign.ts";

repo.db
  .exec(`CREATE TABLE IF NOT EXISTS study_settings(owner TEXT PRIMARY KEY,enabled INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS study_events(id INTEGER PRIMARY KEY AUTOINCREMENT,owner TEXT NOT NULL,campaign TEXT NOT NULL,generation INTEGER NOT NULL,chapter INTEGER NOT NULL,kind TEXT NOT NULL,detail TEXT NOT NULL,at TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS study_event_owner ON study_events(owner,campaign);
CREATE TABLE IF NOT EXISTS study_groups(id TEXT PRIMARY KEY,teacher TEXT NOT NULL,name TEXT NOT NULL,invite_hash TEXT NOT NULL UNIQUE);
CREATE TABLE IF NOT EXISTS study_members(group_id TEXT NOT NULL,owner TEXT NOT NULL,PRIMARY KEY(group_id,owner));
CREATE TABLE IF NOT EXISTS study_rubrics(group_id TEXT NOT NULL,owner TEXT NOT NULL,campaign TEXT NOT NULL,generation INTEGER NOT NULL,chapter INTEGER NOT NULL,evidence_id TEXT NOT NULL,scores TEXT NOT NULL,feedback TEXT NOT NULL,at TEXT NOT NULL,PRIMARY KEY(group_id,owner,campaign,generation,chapter));`);
const studyColumns=repo.db.prepare('PRAGMA table_info(study_events)').all() as {name:string}[];
if(!studyColumns.some(c=>c.name==='season'))repo.db.exec('ALTER TABLE study_events ADD COLUMN season INTEGER NOT NULL DEFAULT 1');
export const rubric = jsonFile<
  { id: string; title: string; anchors: string[] }[]
>("content/es/instructor/rubric.json");
const hash = (value: string) =>
  createHash("sha256").update(value).digest("hex");
const studySettingStmt = repo.db.prepare("SELECT enabled FROM study_settings WHERE owner=?");
const insertStudyEventStmt = repo.db.prepare(
  "INSERT INTO study_events(owner,campaign,generation,chapter,kind,detail,at,season) VALUES(?,?,?,?,?,?,?,?)",
);
const pruneStudyEventsStmt = repo.db.prepare(
  "DELETE FROM study_events WHERE owner=? AND id NOT IN (SELECT id FROM study_events WHERE owner=? ORDER BY id DESC LIMIT 5000)",
);
const studyEnabledCache = new Map<string, boolean>();
function cacheStudyEnabled(owner: string, enabled: boolean) {
  studyEnabledCache.delete(owner);
  studyEnabledCache.set(owner, enabled);
  if (studyEnabledCache.size > 500) studyEnabledCache.delete(studyEnabledCache.keys().next().value!);
  return enabled;
}
export function studyEnabled(owner: string) {
  const cached = studyEnabledCache.get(owner);
  if (cached !== undefined) return cached;
  return cacheStudyEnabled(owner, !!(studySettingStmt.get(owner) as any)?.enabled);
}
export function logStudy(
  s: repo.Session,
  n: number,
  kind: string,
  detail: Record<string, unknown> = {},
  season=1,
) {
  if (
    !studyEnabled(s.owner) ||
    !Number.isInteger(n) ||
    n < 1 ||
    n > [0,20,22,17,20,16,22][season] || ![1,2,3,4,5,6].includes(season)
  )
    return;
  const c = repo.campaign(s);
  insertStudyEventStmt.run(
    s.owner,
    c.id,
    c.generation,
    n,
    kind,
    JSON.stringify(detail),
    new Date().toISOString(),
    season,
  );
  pruneStudyEventsStmt.run(s.owner, s.owner);
}
function events(owner: string, campaign?: string) {
  return (
    repo.db
      .prepare(
        "SELECT campaign,generation,season,chapter,kind,detail,at FROM study_events WHERE owner=? ORDER BY id",
      )
      .all(owner) as any[]
  )
    .filter((e) => !campaign || e.campaign === campaign)
    .map((e) => ({ ...e, detail: JSON.parse(e.detail) }));
}
function groups(s: repo.Session) {
  return repo.db
    .prepare("SELECT id,name FROM study_groups WHERE teacher=? ORDER BY name")
    .all(s.owner);
}
function owned(s: repo.Session, id: string) {
  requireValue(s.professor, "Entra primero en modo profesor.", 403);
  const group = repo.db
    .prepare("SELECT id,name FROM study_groups WHERE id=? AND teacher=?")
    .get(id, s.owner);
  requireValue(group, "No tienes acceso a este grupo.", 404);
  return group as { id: string; name: string };
}
function member(s: repo.Session, id: string, owner: string) {
  owned(s, id);
  requireValue(
    repo.db
      .prepare("SELECT 1 FROM study_members WHERE group_id=? AND owner=?")
      .get(id, owner),
    "El alumno no pertenece a este grupo.",
    404,
  );
  const row = repo.db
    .prepare(
      "SELECT c.data FROM campaigns c JOIN owners o ON c.id=o.active WHERE o.id=? AND c.owner=?",
    )
    .get(owner, owner) as { data: string } | undefined;
  requireValue(row, "Campaña no disponible.", 404);
  return JSON.parse(row.data) as ReturnType<typeof repo.campaign>;
}
function grades(
  group: string,
  owner: string,
  c: ReturnType<typeof repo.campaign>,
) {
  return (
    repo.db
      .prepare(
        "SELECT chapter,evidence_id,scores,feedback,at FROM study_rubrics WHERE group_id=? AND owner=? AND campaign=? AND generation=?",
      )
      .all(group, owner, c.id, c.generation) as any[]
  ).map((r) => ({
    ...r,
    scores: JSON.parse(r.scores),
    current:
      c.entries[r.chapter]?.evidence?.id === r.evidence_id &&
      c.entries[r.chapter]?.evidence?.runId === c.entries[r.chapter]?.runId &&
      !!c.entries[r.chapter]?.technical,
  }));
}
function progress(
  group: string,
  owner: string,
  c: ReturnType<typeof repo.campaign>,
) {
  const activity = events(owner, c.id).filter(
    (e) => e.generation === c.generation,
  );
  const reviewed = grades(group, owner, c);
  return {
    owner,
    alias: c.alias,
    campaign: c.id,
    generation: c.generation,
    chapters: Array.from({ length: IMPLEMENTED_CHAPTERS }, (_, i) => {
      const n = i + 1,
        e = c.entries[n],
        logs = activity.filter((a) => a.season === 1 && a.chapter === n);
      return {
        chapter: n,
        completed: !!e?.completed,
        hints: e?.hints ?? [],
        guide: !!e?.guideRequested,
        attempts: logs.filter((a) => a.kind === "evidence").length,
        rejected: logs.filter(
          (a) => a.detail.status >= 400 && a.detail.status < 500,
        ).length,
        technicalErrors: logs.filter((a) => a.detail.status >= 500).length,
        stuck: logs.filter((a) => a.kind === "stuck").length,
        review: !!e?.review,
        grades: reviewed.filter((r) => r.chapter === n),
      };
    }),
    seasons:Object.entries(repo.snapshotSeasons(c)).map(([name,rows],i)=>({number:i+2,name,completed:rows.filter(r=>r.level>0&&(r.data as any).completedAt).length,levels:rows.filter(r=>r.level>0).map(r=>{const logs=activity.filter(a=>a.season===i+2 && a.chapter===r.level);return {level:r.level,hints:(r.data as any).hints??0,completed:!!(r.data as any).completedAt,actions:logs.length,rejected:logs.filter(a=>a.detail.status>=400 && a.detail.status<500).length,technicalErrors:logs.filter(a=>a.detail.status>=500).length,stuck:logs.filter(a=>a.kind==='stuck').length};})})),
    logging: studyEnabled(owner),
  };
}
// Never emit passwords, request bodies, cookies or private teacher solutions in a pupil's work.
function work(s: repo.Session, id: string, owner: string, n: number) {
  const c = member(s, id, owner),
    e = c.entries[n];
  requireValue(
    Number.isInteger(n) && n >= 1 && n <= IMPLEMENTED_CHAPTERS,
    "Expediente no válido.",
  );
  return {
    alias: c.alias,
    campaign: c.id,
    generation: c.generation,
    chapter: n,
    evidence: e?.evidence
      ? {
          id: e.evidence.id,
          historical: !!e.evidence.historical,
          expected: redactLabText(e.evidence.expected),
          observed: redactLabText(e.evidence.observed),
          requestCount: e.evidence.requestRefs.length,
          identity: e.evidence.identity,
          resource: e.evidence.resource,
          requestRefs: e.evidence.requestRefs,
          fields: studentLayout(n)
            .evidenceFields.filter(
              (f) =>
                f[2] !== "secret" &&
                !/password/i.test(f[0]) &&
                e.evidence!.fields[f[0]] !== undefined,
            )
            .map((f) => ({
              label: f[1],
              value: redactLabText(String(e.evidence!.fields[f[0]])),
            })),
        }
      : null,
    review: e?.review ? { checks: e.review.checks } : null,
    hints: e?.hints ?? [],
    activity: events(owner, c.id).filter(
      (a) => a.generation === c.generation && a.chapter === n,
    ),
    grades: grades(id, owner, c).filter((r) => r.chapter === n),
    rubric,
  };
}
const csvCell = (value: unknown) =>
  '"' +
  String(value ?? "")
    .replace(/^[\s]*[=+@-]/u, "'$&")
    .replaceAll('"', '""') +
  '"';
export function registerStudyRoutes(
  app: Express,
  getSession: (req: Request) => repo.Session,
  post: (path: string, handler: RequestHandler) => void,
) {
  app.get("/api/study", (req, res) => {
    const s = getSession(req);
    res.json({
      enabled: studyEnabled(s.owner),
      events: events(s.owner).length,
      groups: repo.db
        .prepare(
          "SELECT g.id,g.name FROM study_members m JOIN study_groups g ON m.group_id=g.id WHERE m.owner=?",
        )
        .all(s.owner),
    });
  });
  post("/api/study/settings", (req, res) => {
    requireValue(
      typeof req.body.enabled === "boolean",
      "Elige si quieres registrar la prueba.",
    );
    const s = getSession(req);
    repo.db
      .prepare(
        "INSERT INTO study_settings VALUES(?,?) ON CONFLICT(owner) DO UPDATE SET enabled=excluded.enabled",
      )
      .run(s.owner, Number(req.body.enabled));
    cacheStudyEnabled(s.owner, req.body.enabled);
    res.json({
      message: req.body.enabled
        ? "Registro local activado."
        : "Registro local detenido.",
    });
  });
  post("/api/study/clear", (req, res) => {
    const s = getSession(req);
    repo.db.prepare("DELETE FROM study_events WHERE owner=?").run(s.owner);
    res.json({ message: "Registro local borrado. Conservas tu progreso." });
  });
  post("/api/study/event", (req, res) => {
    const s = getSession(req),
      n = Number(req.body.chapter),season=Number(req.body.season??1);
    requireValue(
      Number.isInteger(n) &&
        n >= 1 &&
        n <=
          (season===1 ? Math.min(repo.activeChapter(repo.campaign(s)), IMPLEMENTED_CHAPTERS) : [0,20,22,17,20,16,22][season]) && [1,2,3,4,5,6].includes(season),
      "Expediente no disponible.",
    );
    requireValue(
      ["view", "stuck"].includes(req.body.kind),
      "Tipo de registro no válido.",
    );
    logStudy(s, n, req.body.kind,{},season);
    res.json({ ok: true });
  });
  app.get("/api/study/export", (req, res) => {
    const s = getSession(req),
      c = repo.campaign(s);
    const memberships = repo.db
      .prepare("SELECT group_id FROM study_members WHERE owner=?")
      .all(s.owner) as any[];
    res.attachment("ultima-gota-registro-local.json").json({
      format: "ug-study/1",
      alias: c.alias,
      events: events(s.owner),
      feedback: memberships.flatMap((m) => grades(m.group_id, s.owner, c)),
    });
  });
  post("/api/groups/join", (req, res) => {
    const s = getSession(req);
    requireValue(
      req.body.consent === true,
      "Confirma que quieres compartir tu progreso y razonamiento con el profesor.",
    );
    const code = text(req.body.code, 80).toUpperCase();
    const group = repo.db
      .prepare("SELECT id,teacher FROM study_groups WHERE invite_hash=?")
      .get(hash(code)) as any;
    requireValue(
      group && group.teacher !== s.owner,
      "Código de grupo no válido.",
    );
    repo.db
      .prepare("INSERT OR IGNORE INTO study_members VALUES(?,?)")
      .run(group.id, s.owner);
    repo.db
      .prepare(
        "INSERT INTO study_settings VALUES(?,1) ON CONFLICT(owner) DO UPDATE SET enabled=1",
      )
      .run(s.owner);
    cacheStudyEnabled(s.owner, true);
    res.json({
      message:
        "Te has unido al grupo. El profesor puede revisar tu progreso y tus explicaciones.",
    });
  });
  post("/api/groups/:id/leave", (req, res) => {
    repo.db
      .prepare("DELETE FROM study_members WHERE group_id=? AND owner=?")
      .run(String(req.params.id), getSession(req).owner);
    res.json({ message: "Has dejado de compartir tu progreso con ese grupo." });
  });
  app.get("/api/professor/groups", (req, res) => {
    const s = getSession(req);
    requireValue(s.professor, "Entra primero en modo profesor.", 403);
    res.json({ groups: groups(s), rubric });
  });
  post("/api/professor/groups", (req, res) => {
    const s = getSession(req);
    requireValue(s.professor, "Entra primero en modo profesor.", 403);
    requireValue((groups(s) as any[]).length < 30, "Ya hay 30 grupos.");
    const id = randomUUID(),
      name = text(req.body.name, 80),
      code = randomBytes(8).toString("hex").toUpperCase();
    repo.db
      .prepare("INSERT INTO study_groups VALUES(?,?,?,?)")
      .run(id, s.owner, name, hash(code));
    res.json({
      id,
      name,
      code,
      message:
        "Grupo creado. Comparte el código solo con quienes vayan a participar.",
    });
  });
  post("/api/professor/groups/:id/invite", (req, res) => {
    const s = getSession(req),
      id = String(req.params.id);
    owned(s, id);
    const code = randomBytes(8).toString("hex").toUpperCase();
    repo.db
      .prepare("UPDATE study_groups SET invite_hash=? WHERE id=?")
      .run(hash(code), id);
    res.json({
      code,
      message:
        "Código renovado. El anterior deja de permitir nuevas incorporaciones.",
    });
  });
  app.get("/api/professor/groups/:id", (req, res) => {
    const s = getSession(req),
      id = String(req.params.id),
      group = owned(s, id);
    const rows = repo.db
      .prepare("SELECT owner FROM study_members WHERE group_id=?")
      .all(id) as { owner: string }[];
    res.json({
      ...group,
      students: rows.map((r) => progress(id, r.owner, member(s, id, r.owner))),
    });
  });
  app.get("/api/professor/groups/:id/students/:owner/chapters/:n", (req, res) =>
    res.json(
      work(
        getSession(req),
        String(req.params.id),
        String(req.params.owner),
        Number(req.params.n),
      ),
    ),
  );
  post(
    "/api/professor/groups/:id/students/:owner/chapters/:n/rubric",
    (req, res) => {
      const s = getSession(req),
        id = String(req.params.id),
        owner = String(req.params.owner),
        n = Number(req.params.n),
        c = member(s, id, owner),
        e = c.entries[n];
      requireValue(
        e?.evidence &&
          !e.evidence.historical &&
          e.evidence.id === req.body.evidenceId &&
          e.evidence.runId === e.runId &&
          e.technical,
        "La evidencia ha cambiado o es histórica. Vuelve a abrir el trabajo actual.",
        409,
      );
      const scores = req.body.scores;
      requireValue(
        scores &&
          rubric.every(
            (r) =>
              scores[r.id] == null ||
              (Number.isInteger(scores[r.id]) &&
                scores[r.id] >= 0 &&
                scores[r.id] <= 2),
          ) &&
          rubric.some((r) => Number.isInteger(scores[r.id])),
        "Valora al menos un criterio del 0 al 2. Deja sin observar los que no hayas podido comprobar.",
      );
      const safeScores = Object.fromEntries(
        rubric.map((r) => [r.id, scores[r.id] ?? null]),
      );
      repo.db
        .prepare(
          "INSERT INTO study_rubrics VALUES(?,?,?,?,?,?,?,?,?) ON CONFLICT(group_id,owner,campaign,generation,chapter) DO UPDATE SET evidence_id=excluded.evidence_id,scores=excluded.scores,feedback=excluded.feedback,at=excluded.at",
        )
        .run(
          id,
          owner,
          c.id,
          c.generation,
          n,
          e.evidence.id,
          JSON.stringify(safeScores),
          redactLabText(text(req.body.feedback, 2000)),
          new Date().toISOString(),
        );
      res.json({
        message:
          "Rúbrica guardada. Es una valoración del profesor sobre esta evidencia.",
      });
    },
  );
  app.get("/api/professor/groups/:id/export", (req, res) => {
    const s = getSession(req),
      id = String(req.params.id),
      group = owned(s, id);
    const students = (
      repo.db
        .prepare("SELECT owner FROM study_members WHERE group_id=?")
        .all(id) as { owner: string }[]
    ).map((r) => progress(id, r.owner, member(s, id, r.owner)));
    if (req.query.format === "csv") {
      const rows = [
        [
          "alumno",
          "expediente",
          "completado",
          "pistas",
          "intentos_registrados",
          "rechazos",
          "errores_tecnicos",
          "atascos",
          "evidencia",
          "razonamiento",
          "limites",
          "aplicacion",
          "comentario",
          "temporada",
        ],
      ];
      for (const pupil of students)
        for (const e of pupil.chapters) {
          const grade = e.grades.find((r) => r.current);
          rows.push([
            pupil.alias,
            String(e.chapter),
            e.completed ? "sí" : "no",
            e.hints.join(" "),
            String(e.attempts),
            String(e.rejected),
            String(e.technicalErrors),
            String(e.stuck),
            ...rubric.map((r) => grade?.scores[r.id] ?? ""),
            grade?.feedback ?? "",
            "1",
          ]);
        }
      for(const pupil of students)for(const season of pupil.seasons)for(const e of season.levels)rows.push([pupil.alias,String(e.level),e.completed?'sí':'no',String(e.hints),String(e.actions),String(e.rejected),String(e.technicalErrors),String(e.stuck),'','','','','',String(season.number)]);
      res
        .type("text/csv; charset=utf-8")
        .attachment("ultima-gota-grupo.csv")
        .send(
          "\uFEFF" + rows.map((row) => row.map(csvCell).join(",")).join("\r\n"),
        );
    } else
      res
        .attachment("ultima-gota-grupo.json")
        .json({ format: "ug-group/1", group, students, rubric });
  });
}
