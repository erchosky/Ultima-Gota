import { memo, useState } from "react";
export interface Term {
  id: string;
  term: string;
  definition: string;
  example: string;
}

interface CompiledGlossary {
  pattern: RegExp;
  byLower: Map<string, Term>;
}

const glossaryCache = new WeakMap<Term[], CompiledGlossary | null>();

function compileGlossary(terms: Term[]): CompiledGlossary | null {
  if (glossaryCache.has(terms)) return glossaryCache.get(terms) ?? null;
  const candidates = terms
    .flatMap((term) => term.term.split(/ o /).map((word) => ({ word, term })))
    .sort((a, b) => b.word.length - a.word.length);
  if (!candidates.length) {
    glossaryCache.set(terms, null);
    return null;
  }
  const byLower = new Map<string, Term>();
  for (const { word, term } of candidates) {
    const lower = word.toLocaleLowerCase("es");
    if (!byLower.has(lower)) byLower.set(lower, term);
  }
  const pattern = new RegExp(
    "(" +
      candidates
        .map(({ word }) => word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
        .join("|") +
      ")",
    "gi",
  );
  const compiled = { pattern, byLower };
  glossaryCache.set(terms, compiled);
  return compiled;
}

function InlineTerm({ word, term }: { word: string; term: Term }) {
  const [open, setOpen] = useState(false);
  return (
    <span className="inline-term">
      <button
        type="button"
        className="term-button"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        onKeyDown={(event) => {
          if (event.key === "Escape") setOpen(false);
        }}
      >
        {word}
      </button>
      {open && (
        <span className="term-definition" role="note">
          <strong>{term.term}:</strong> {term.definition}{" "}
          <span className="code-wrap">{term.example}</span>
        </span>
      )}
    </span>
  );
}
export const GlossaryText = memo(function GlossaryText({ text, terms }: { text: string; terms: Term[] }) {
  const compiled = compileGlossary(terms);
  if (!compiled) return <>{text}</>;
  const { pattern, byLower } = compiled;
  return (
    <>
      {text.split(pattern).map((part, index) => {
        if (index % 2 === 0) return part;
        const match = byLower.get(part.toLocaleLowerCase("es"));
        return match ? <InlineTerm key={index} word={part} term={match} /> : part;
      })}
    </>
  );
});
