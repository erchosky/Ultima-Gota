export type EvidenceField = [
  string,
  string,
  (boolean | "secret" | "choice" | "request")?,
  string[]?,
];
export interface ChapterLayout {
  needsCorrection: boolean;
  accounts: boolean;
  comparison: boolean;
  autoDetect?: boolean;
  browserHelp: boolean;
  localEditNotice: boolean;
  pageApiGuide: boolean;
  priceDiff: boolean;
  evidenceIntro: string;
  evidenceFields: EvidenceField[];
  evidenceGroups?: { id: string; title: string; fields: string[] }[];
}
export interface ChapterObservation {
  chapter: number;
  hasRun: boolean;
  autoDetect: boolean;
  ready: boolean;
  speaker: string;
  tone: "waiting" | "info" | "warn" | "ready";
  reaction: string;
  seenCount: number;
  triedProducts?: number[];
}
export interface ReviewTask {
  title: string;
  brief: string;
  requestLabel: string;
  fields: EvidenceField[];
  question: string;
  choices: { id: string; text: string }[];
}
export interface PreparationTask {
  title: string;
  brief: string;
  code: string;
  questions: {
    id: string;
    prompt: string;
    choices: { id: string; text: string }[];
  }[];
}
export interface ActScene {
  title: string;
  speaker: string;
  scene: string;
  proven: string;
  unknown: string;
  next: string;
  timelineTitle: string;
  /** Escena breve de mostrador: lo que pasa en la tienda mientras se cierra el acto. */
  aside?: string;
}
export interface SeasonEnding {
  title: string;
  subtitle: string;
  scene: string;
  skills: string[];
  proven: string;
  limit: string;
  farewell: string;
  notebookLabel: string;
  exportLabel: string;
}
export interface HistoricalRecord {
  chapter: number;
  time: string;
  title: string;
  detail: string;
  limitation: string;
}
export interface Product {
  id: number;
  name: string;
  priceCents: number;
  stock: number;
  publicCampaignRef?: string;
}
export interface StoreEvent {
  seq: number;
  requestId: string;
  runId: string;
  productId?: number;
  name?: string;
  priceCents?: number;
  method: string;
  resource: string;
  identity: string;
  phase: "legacy" | "corrected";
  at: string;
  kind?: string;
  status?: number;
  authSessionRef?: string;
  userId?: string;
  orderId?: number;
  ownerId?: string;
  revoked?: boolean;
  preference?: string;
  supportAccess?: boolean;
  internalField?: boolean;
  internalDetail?: boolean;
  allowed?: boolean;
  quantity?: number;
  input?: string;
  reviewId?: string;
  sink?: string;
}
export interface Evidence {
  id: string;
  chapter: number;
  campaignId: string;
  runId: string;
  generation: number;
  virtualTime: string;
  identity: string;
  resource: string;
  requestRefs: string[];
  expected: string;
  observed: string;
  kind: "observed";
  fields: Record<string, string | number>;
  historical?: boolean;
  sourceCampaignId?: string;
  verification?: { engine: string; checks: string[] };
}
export interface PatchReport {
  runId: string;
  engine: string;
  before?: string | null;
  after?: string | null;
  legitimateProduct?: string | null;
  localEditReverted?: string | null;
  checks: string[];
  at: string;
  scope?: string;
}
export interface Entry {
  prediction?: string;
  guideRequested?: boolean;
  learningChecks?: Record<
    string,
    { runId: string; at: string; values: Record<string, string | number> }
  >;
  review?: {
    runId: string;
    at: string;
    requestRefs: string[];
    checks: string[];
    fields: Record<string, string | number>;
  };
  runId?: string;
  comparisonRunId?: string;
  technical?: boolean;
  understood?: boolean;
  completed?: boolean;
  patch?: boolean;
  patchReport?: PatchReport;
  hints: number[];
  evidence?: Evidence;
  learnedAt?: string;
}
export interface Note {
  historical?:boolean;
  sourceCampaignId?:string;
  sourceGeneration?:number;
  id: string;
  chapter: number;
  expected: string;
  observed: string;
  kind: "observed" | "hypothesis" | "limitation";
  at: string;
}
export interface Campaign {
  id: string;
  generation: number;
  alias: string;
  createdAt: string;
  archived: boolean;
  entries: Record<string, Entry>;
  notes: Note[];
  patches: string[];
  restoreMessage?: string;
}
export interface ChapterView {
  number: number;
  id: string;
  act: number;
  actTitle: string;
  title: string;
  sender: string;
  narrativeEntry: string;
  learningObjective: string;
  predictionQuestion: string;
  guidedSteps: string[];
  question: string;
  choices: { id: string; text: string }[];
  debrief?: string;
  closingMessage?: string;
  seasonEnding?: SeasonEnding;
  historicalFinding?: HistoricalRecord;
  learnedSkill?: string;
  actSkills?: string[];
  artifact?: string;
  state: string;
  entry: Entry;
  support: string[];
  layout: ChapterLayout;
  toolbox?:{newSkill:string;reused:{chapter:number;label:string}[];tools:{id:string;title:string;use:string}[];accounts:string[]};
  reviewTask?: ReviewTask;
  preparationTask?: PreparationTask;
  actScene?: ActScene;
  coach?: Coach;
}
export interface CoachStep { where: "escritorio" | "tienda"; text: string; how?: string }
export interface Coach {
  mission: string;
  concept: { title: string; text: string; analogy: string };
  anatomy?: { caption: string; parts: [string, string][] };
  steps: CoachStep[];
  fields: Record<string, string>;
  tag: string;
  observedExample?: string;
  /** Solo se entrega al cerrar el expediente. */
  red?: string;
  blue?: string;
}
export interface StateView {
  csrf: string;
  campaign: Campaign;
  active: number;
  implementedChapters: number;
  season?: {
    number: number;
    label: string;
    title: string;
    chapterCount: number;
  };
  seasonCompleted?: boolean;
  chapters: {
    number: number;
    title: string;
    skill?: string;
    unlocked: boolean;
    completed: boolean;
  }[];
  storeOrigin: string;
  browserAvailable?: boolean;
  historicalFindings?: HistoricalRecord[];
  reviewTimeline?: {
    chapter: number;
    act: number;
    title: string;
    detail: string;
  }[];
  professor: boolean;
  professorUntil?:number|null;
  recoveryAvailable?:boolean;
  studyEnabled?: boolean;
  snapshots?:{id:string;alias:string;createdAt:string;reason:string;completed:number;notes:number}[];
  archives: {
    id: string;
    alias: string;
    createdAt: string;
    generation: number;
  }[];
}

export interface WorkspaceView {
  state: StateView;
  chapter: ChapterView;
  glossary: {
    id: string;
    term: string;
    definition: string;
    introducedIn: string;
  }[];
}

export type WorldRoomId = "tienda" | "almacen" | "obrador" | "plaza" | "bar" | "despacho";
export type WorldFacing = "left" | "right" | "up" | "down";
export type ApprenticeVariant = "verde" | "naranja" | "ciruela";
export type WallItemId =
  | "mapa-red-t2"
  | "norma-mara-t3"
  | "hoja-cuatro-lineas-t4"
  | "segunda-calle-t5"
  | "frase-irene-t6"
  | "parte-copias-sam-t6"
  | "ultima-hoja-lara-t6";

export interface WallItemSummary {
  id: WallItemId;
  season: number;
  title: string;
  author: string;
  caption: string;
  detail: string;
  memoryScene?: { speaker: string; text: string }[];
}

export interface WorldPrefs {
  room: WorldRoomId;
  x: number;
  y: number;
  facing: WorldFacing;
  seenEvents: string[];
  muted: boolean;
  reduceMotion: boolean;
  styleVariant: ApprenticeVariant;
}

export interface WorldSeasonSummary {
  number: number;
  title: string;
  view: "case" | "season2" | "season3" | "season4" | "season5" | "season6";
  route: string;
  completed: number;
  total: number;
  active: number;
  finished: boolean;
  recommended: boolean;
  currentTitle?: string;
}

export interface WorldSummary {
  alias: string;
  recommendedSeason: number;
  totalCompleted: number;
  totalMissions: number;
  t1: {
    active: number;
    completed: number;
    total: number;
    act: number;
    finished: boolean;
    started: boolean;
    current?: {
      number: number;
      title: string;
      sender: string;
      narrativeEntry: string;
      whyItMatters: string;
      studentObjective: string;
      hasRun?: boolean;
    };
    lastCompleted?: {
      number: number;
      title: string;
      sender: string;
      closingMessage: string;
    };
  };
  milestones: {
    t1Started: boolean;
    pricePatched: boolean;
    act2Done: boolean;
    act3Done: boolean;
    patchesApplied: string[];
    t1Completed: boolean;
    t2Started: boolean;
    t2Progress: number;
    t2Completed: boolean;
    t3Started: boolean;
    t3Progress: number;
    t3Completed: boolean;
    t4Started: boolean;
    t4Progress: number;
    t4Completed: boolean;
    t5Started: boolean;
    t5Progress: number;
    t5Completed: boolean;
    t6Started: boolean;
    t6Progress: number;
    t6ScannerFixed: boolean;
    t6Completed: boolean;
    daniDecision: "mantener" | "retirar" | "pending";
    totalNotes: number;
    wallItems: WallItemSummary[];
    earnedArtifacts?: { chapter: number; title: string; artifact: string; id: string }[];
  };
  seasons: WorldSeasonSummary[];
}

export interface WorldStateResponse {
  world: WorldPrefs;
  summary: WorldSummary;
}
