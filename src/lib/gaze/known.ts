import type { GazePage } from "./page";
import { spread, type Rest } from "./path";

/** What a stranger knows after the first look, and from which second on. */
export interface Known {
  id: "name" | "job" | "place" | "skill" | "result";
  label: string;
  /** Seconds after the start, or undefined when the light never got there. */
  at?: number;
}

/** A word beside the light still counts when at least half of it was read. */
const READ = 0.5;

export function whatTheyKnow(page: GazePage, path: readonly Rest[]): Known[] {
  const firstTime = (test: (index: number) => boolean): number | undefined => path.find((rest) => spread(page, rest.word).some(({ word, level }) => level >= READ && test(word)))?.at;
  const kindOf = (index: number) => page.blocks[page.words[index].block].kind;
  const isPlaceWord = (index: number) => ["company", "school"].includes(kindOf(index)) || (kindOf(index) === "headline" && namesOf(page).has(page.words[index].text.toLowerCase().replace(/[^\p{L}\p{M}\d]/gu, "")));
  return [
    { id: "name", label: "your name", at: firstTime((index) => kindOf(index) === "name") },
    { id: "job", label: "your job", at: firstTime((index) => page.words[index].isRole && ["headline", "title"].includes(kindOf(index))) },
    { id: "place", label: "where you are", at: firstTime(isPlaceWord) },
    { id: "skill", label: "a skill", at: firstTime((index) => page.words[index].isSkill) },
    { id: "result", label: "a result", at: firstTime((index) => page.words[index].isNumber) },
  ];
}

/** Longer words from the names of companies and schools, to recognise them in the headline. */
function namesOf(page: GazePage): Set<string> {
  const names = page.blocks.filter(({ kind }) => kind === "company" || kind === "school");
  return new Set(names.flatMap(({ from, to }) => page.words.slice(from, to).map((word) => word.text.toLowerCase().replace(/[^\p{L}\p{M}\d]/gu, ""))).filter((word) => word.length > 3));
}
