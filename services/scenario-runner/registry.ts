import {safeEvidenceFields} from "../classroom-api/evidence-fields.ts";
import type { Campaign, Evidence, PatchReport } from "../../shared/types.ts";
import { runtimeFor } from "../classroom-api/chapter-runtime.ts";
import { validate, verifyCorrection } from "./act-one.ts";
import { validateActTwo, verifyActTwoCorrection } from "./act-two.ts";
import { validateActThree, verifyActThreeCorrection } from "./act-three.ts";
import { validateActFour, verifyActFourCorrection } from "./act-four.ts";
const validators: Record<
  string,
  (c: Campaign, n: number, input: any) => Promise<Evidence>
> = {
  "act-one": validate,
  "act-two": validateActTwo,
  "act-three": validateActThree,
  "act-four": validateActFour,
};
const corrections: Record<string, (id: string, n: number) => Promise<any>> = {
  "act-one": (id) => verifyCorrection(id),
  "act-two": verifyActTwoCorrection,
  "act-three": verifyActThreeCorrection,
  "act-four": verifyActFourCorrection,
};
export async function validateChapter(c:Campaign,n:number,input:any){const evidence=await validators[runtimeFor(n).validator](c,n,input);return {...evidence,fields:safeEvidenceFields(n,evidence.fields)};}
export const verifyChapterCorrection = (id: string, n: number) =>
  corrections[runtimeFor(n).correction!](id, n);
