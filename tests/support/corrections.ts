import { readFileSync } from "node:fs";
import type { Page } from "playwright";
const catalogue = JSON.parse(
  readFileSync("content/es/instructor/corrections.json", "utf8"),
);
export async function proposalFor(
  client: { request: (path: string) => Promise<any> },
  n: number,
) {
  const choices = (await client.request(`/api/chapters/${n}/corrections`)).data;
  const authored = catalogue[n],
    text = authored.choices.find(
      (choice: any) => choice.id === authored.correctId,
    ).text;
  return { proposal: choices.find((choice: any) => choice.text === text).id };
}
export async function chooseCorrection(page: Page, n: number) {
  const authored = catalogue[n],
    text = authored.choices.find(
      (choice: any) => choice.id === authored.correctId,
    ).text;
  await page.getByLabel(text, { exact: true }).check();
}
