import { VERBS, WEAK_STARTS } from "@/data/verbs";

/** Finds out how a line about work begins: with a verb, with a weak opening, or with neither. */

const PAST = new Set<string>();
const NOW = new Set<string>();

function addEd(word: string): string {
  if (word.endsWith("e")) return `${word}d`;
  return /[^aeiou]y$/.test(word) ? `${word.slice(0, -1)}ied` : `${word}ed`;
}

for (const entry of VERBS.split(",")) {
  const [raw, pastForm] = entry.trim().split("/");
  const base = raw.replace(/[*^]$/, "");
  const double = base + base.at(-1);
  NOW.add(base);
  PAST.add(pastForm ?? (raw === base ? addEd(base) : `${double}ed`));
  if (raw.endsWith("^")) PAST.add(addEd(base));
  NOW.add(raw === base ? (/[^eoy]e$/.test(base) ? `${base.slice(0, -1)}ing` : `${base}ing`) : `${double}ing`);
  NOW.add(/(?:s|x|z|ch|sh|o)$/.test(base) ? `${base}es` : `${base}s`);
}

const OPENING = /^(?:i(?:'ve| have| also| now)?\s+)?(?:also |successfully |independently |personally |currently )?([a-z-]+)(\s+(?:up|out|over)\b)?/i;

/** The verb at the start of a line, as "past", "now", or undefined when there is none. */
export function openingVerb(line: string): { word: string; tense: "past" | "now" } | undefined {
  const match = line.match(OPENING);
  if (!match) return undefined;
  for (const word of [`${match[1]}${match[2] ?? ""}`, match[1]].map((item) => item.toLowerCase().replace(/\s+/g, " "))) {
    if (PAST.has(word)) return { word, tense: "past" };
    if (NOW.has(word)) return { word, tense: "now" };
  }
  return undefined;
}

export const weakStart = (line: string): string | undefined => WEAK_STARTS.find(({ pattern }) => pattern.test(line))?.why;
