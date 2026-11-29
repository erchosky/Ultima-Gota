import { storeOrigin } from "./runtime.ts";

export function readableName(value: unknown) {
  return typeof value === "string"
    ? value
        .trim()
        .normalize("NFD")
        .replace(/\p{M}/gu, "")
        .toLocaleLowerCase("es")
        .replace(/\s+/g, " ")
    : "";
}

// Whole numbers are cents; an explicit decimal separator or € means euros.
// Reject ambiguous grouping, exponent notation, negatives and partial numbers.
export function cents(value: unknown): unknown {
  if (typeof value === "number")
    return Number.isInteger(value) ? value : Math.round(value * 100);
  if (typeof value !== "string") return value;
  const raw = value.trim();
  if (!/^\d+(?:[.,]\d{1,2})?\s*€?$/.test(raw)) return value;
  const euros = /[.,€]/.test(raw);
  const number = Number(raw.replace("€", "").trim().replace(",", "."));
  return euros ? Math.round(number * 100) : number;
}

export function localResource(value: unknown): unknown {
  if (typeof value !== "string") return value;
  try {
    const raw = value.trim();
    const url = new URL(
      raw.startsWith("/")
        ? raw
        : /^[a-z][a-z\d+.-]*:\/\//i.test(raw)
          ? raw
          : "http://" + raw,
      storeOrigin,
    );
    const expected = new URL(storeOrigin);
    if (
      !["localhost", "127.0.0.1"].includes(url.hostname) ||
      url.port !== expected.port ||
      url.protocol !== expected.protocol ||
      url.username ||
      url.password ||
      url.hash
    )
      return value;
    url.host = expected.host;
    if (url.pathname.length > 1) url.pathname = url.pathname.replace(/\/$/, "");
    url.searchParams.sort();
    return url.href;
  } catch {
    return value;
  }
}

export function normalizeEvidence(input: any, names: string[]) {
  if (
    !input?.fields ||
    typeof input.fields !== "object" ||
    Array.isArray(input.fields)
  )
    return input;
  const fields = { ...input.fields };
  const nameFields = [
    "name",
    "restoredName",
    "serverName",
    "actorName",
    "ownerName",
    "controlName",
    "username",
    "authorName",
    "readerName",
  ];
  for (const key of nameFields) {
    const match = names.find(
      (name) => readableName(name) === readableName(fields[key]),
    );
    if (match) fields[key] = match;
  }
  if (typeof fields.method === "string")
    fields.method = fields.method.trim().toUpperCase();
  if (fields.resource !== undefined)
    fields.resource = localResource(fields.resource);
  for (const key of ["priceCents", "visibleCents", "expectedCents"])
    if (fields[key] !== undefined) fields[key] = cents(fields[key]);
  return { ...input, fields };
}
