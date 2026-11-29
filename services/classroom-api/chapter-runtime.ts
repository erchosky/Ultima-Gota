import { jsonFile } from "../../shared/runtime.ts";
import type { EvidenceField } from "../../shared/types.ts";
export interface ChapterRuntime {
  validator: "act-one" | "act-two" | "act-three" | "act-four";
  evidenceSchema: string;
  correction: string | null;
  accounts: boolean;
  accountNames: string[];
  aidedAccounts: string[];
  comparison: boolean;
  requestTemplates: { method: string; path: string; body: string }[];
  review: string | null;
  preparation: string | null;
  layout: {
    browserHelp: boolean;
    localEditNotice: boolean;
    pageApiGuide: boolean;
    priceDiff: boolean;
    evidenceIntro: string;
  };
  evidenceGroups?: { id: string; title: string; fields: string[] }[];
}
const runtime = jsonFile<Record<string, ChapterRuntime>>(
  "content/es/classroom/chapter-runtime.json",
);
const fields = jsonFile<Record<string, EvidenceField[]>>(
  "content/es/classroom/evidence-fields.json",
);
export const runtimeFor = (n: number) => runtime[n];
export function studentLayout(n: number) {
  const c = runtimeFor(n);
  return {
    ...c.layout,
    needsCorrection: !!c.correction,
    accounts: c.accounts,
    comparison: c.comparison,
    autoDetect: [1, 7, 9, 11, 12, 15].includes(n),
    evidenceFields: fields[c.evidenceSchema],
    evidenceGroups: c.evidenceGroups,
  };
}
