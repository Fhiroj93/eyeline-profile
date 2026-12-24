import { LIMITS } from "@/data/limits";
import type { Profile } from "../profile/types";
import { findSkills, isHardSkill } from "../skills";
import { countWords, findNumbers, isStopWord, ROLE_WORDS } from "../text/words";

/**
 * Puts a profile in the order of the LinkedIn page and gives every word a pull: how likely it is that an eye stops there.
 * The numbers behind the pull come from published reading research, see src/data/research.ts.
 */

export type BlockKind = "name" | "headline" | "place" | "about" | "title" | "company" | "dates" | "text" | "school" | "degree" | "skills";
/** Parts that share the time of the first look. */
export type Zone = "name" | "headline" | "about" | "job1" | "job2" | "job3" | "school" | "skills";

export interface GazeWord {
  text: string;
  /** Index of the block it belongs to. */
  block: number;
  letters: number;
  /** 0 for signs such as "|". */
  pull: number;
  isRole: boolean;
  isSkill: boolean;
  isNumber: boolean;
}

export interface Block {
  kind: BlockKind;
  zone: Zone;
  /** First word, and the one after the last. */
  from: number;
  to: number;
}

export interface GazePage {
  words: GazeWord[];
  blocks: Block[];
  /** Words in the whole profile. */
  total: number;
  /** Words of About behind "see more", and words of long job descriptions that are not drawn. */
  hidden: { about: number; jobs: number };
}

/** How often an eye stops on a word with this many letters. Three letters: 33%, seven or eight: 80%. */
const STOPS = [0, 0.2, 0.25, 0.33, 0.45, 0.57, 0.69, 0.79, 0.8];

/** Words of one job description that are drawn. LinkedIn also folds long ones. */
const JOB_WORDS = 48;

/** Marks the characters of a text that belong to one of these phrases. */
function mark(text: string, phrases: readonly { index: number; length: number }[]): (from: number, to: number) => boolean {
  return (from, to) => phrases.some(({ index, length }) => from < index + length && to > index);
}

const phrasesIn = (text: string, pattern: RegExp) => [...text.matchAll(new RegExp(pattern.source, "giu"))].map((match) => ({ index: match.index, length: match[0].length }));

function skillsIn(text: string) {
  return findSkills(text)
    .filter(isHardSkill)
    .map(({ index, name }) => ({ index, length: Math.min(name.length, text.slice(index).search(/[|,;•·\n]|$/)) }));
}

function numbersIn(text: string) {
  let from = 0;
  return findNumbers(text).map((number) => {
    const index = text.indexOf(number, from);
    from = index + number.length;
    return { index, length: number.length };
  });
}

/** The first characters of a text, cut between two words. */
export function preview(text: string, limit: number): { shown: string; rest: string } {
  const plain = text.replace(/\s+/g, " ").trim();
  if (plain.length <= limit) return { shown: plain, rest: "" };
  const end = plain.lastIndexOf(" ", limit);
  return { shown: plain.slice(0, end > limit * 0.6 ? end : limit), rest: plain.slice(end > limit * 0.6 ? end : limit) };
}

export function buildPage(profile: Profile): GazePage {
  const words: GazeWord[] = [];
  const blocks: Block[] = [];
  const hidden = { about: 0, jobs: 0 };

  const add = (kind: BlockKind, zone: Zone, text: string) => {
    const plain = text.replace(/\s+/g, " ").trim();
    if (!plain) return;
    const isRole = mark(plain, kind === "headline" || kind === "title" || kind === "about" ? phrasesIn(plain, ROLE_WORDS) : []);
    const isSkill = mark(plain, skillsIn(plain));
    const isNumber = mark(plain, kind === "dates" || kind === "degree" ? [] : numbersIn(plain));
    const from = words.length;
    let index = 0;
    for (const match of plain.matchAll(/\S+/g)) {
      const letters = match[0].match(/[\p{L}\p{M}\d]/gu)?.length ?? 0;
      const end = match.index + match[0].length;
      const word: GazeWord = { text: match[0], block: blocks.length, letters, pull: 0, isRole: letters > 0 && isRole(match.index, end), isSkill: letters > 0 && isSkill(match.index, end), isNumber: letters > 0 && isNumber(match.index, end) };
      if (letters) {
        const core = match[0].replace(/[^\p{L}\p{M}\d'’]/gu, "");
        word.pull =
          STOPS[Math.min(letters, STOPS.length - 1)] * (isStopWord(core) ? 0.35 : 1) +
          (/\d/.test(core) && kind !== "dates" ? 0.35 : 0) +
          (word.isRole ? 0.3 : 0) +
          (word.isSkill ? 0.2 : 0) +
          // The first words of a line get more looks than the ones behind them.
          Math.max(0, 0.28 - index * 0.05);
        index++;
      }
      words.push(word);
    }
    blocks.push({ kind, zone, from, to: words.length });
  };

  add("name", "name", profile.name);
  add("headline", "headline", profile.headline);
  add("place", "headline", profile.place);
  const about = preview(profile.about, LIMITS.aboutPreview);
  add("about", "about", about.shown);
  hidden.about = countWords(about.rest);
  profile.jobs.slice(0, 3).forEach((job, index) => {
    const zone = `job${index + 1}` as Zone;
    add("title", zone, job.title);
    add("company", zone, job.company);
    add("dates", zone, job.dates);
    const text = job.text.replace(/\s+/g, " ").trim().split(" ");
    add("text", zone, text.slice(0, JOB_WORDS).join(" "));
    hidden.jobs += countWords(text.slice(JOB_WORDS).join(" "));
  });
  profile.schools.slice(0, 2).forEach((school) => {
    add("school", "school", school.name);
    add("degree", "school", school.degree);
  });
  add("skills", "skills", profile.skills.slice(0, 12).join(" · "));

  return { words, blocks, total: countWordsOf(profile), hidden };
}

export function countWordsOf({ name, headline, place, about, jobs, schools, projects, skills, certificates }: Profile): number {
  return countWords([name, headline, place, about, ...jobs.flatMap((job) => [job.title, job.company, job.dates, job.text]), ...schools.flatMap((school) => [school.name, school.degree]), projects, ...skills, certificates].join("\n"));
}
