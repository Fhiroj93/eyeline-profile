/** Small language helpers that several parts share. English only, apart from the counting. */

const STOP_WORDS = new Set(
  "a an the and or of to in on for with from by at as is are be been being was were will would can could should may might must shall do does did done has have had having i me my mine you your yours we our ours us they their them it its this that these those who whom which what when where why how all any both each few more most other some such no nor not only own same so than too very just also into over under up down out off about above below between through during before after again then once here there if while per via etc".split(" "),
);
export const isStopWord = (word: string) => STOP_WORDS.has(word.toLowerCase());

/** Words that show that a line is a job title. */
export const ROLE_WORDS =
  /\b(?:engineer|developer|intern|internship|trainee|analyst|manager|lead|head|director|designer|consultant|architect|administrator|specialist|associate|assistant|officer|executive|scientist|researcher|teacher|tutor|instructor|professor|lecturer|faculty|freelancer?|founder|co-founder|coordinator|representative|accountant|auditor|bookkeeper|nurse|doctor|pharmacist|therapist|writer|editor|marketer|strategist|supervisor|technician|programmer|tester|recruiter|president|secretary|volunteer|ambassador|mentor|contributor|fellow|apprentice|owner|partner|advisor|chef|driver|clerk|cashier|receptionist|operator|mechanic|electrician|lawyer|advocate|journalist|photographer|translator|trainer|coach|educator|scrum master|ceo|cto|cfo)\b/i;

export const wordsOf = (text: string): string[] => text.match(/[\p{L}\p{M}\d]+(?:[’'.+#&/-][\p{L}\p{M}\d+#]+)*[+#]*/gu) ?? [];
export const countWords = (text: string): number => wordsOf(text).length;

export const capitalise = (text: string) => (text ? text[0].toUpperCase() + text.slice(1) : text);
export const plural = (count: number, one: string, many = `${one}s`) => `${count.toLocaleString("en")} ${count === 1 ? one : many}`;

const SMALL = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
/** Small numbers as words: "two", "12". */
export const numberWord = (count: number): string => SMALL[count] ?? count.toLocaleString("en");

/** "SQL, Python and Excel" */
export function joinWords(items: readonly string[], last = "and"): string {
  return items.length <= 1 ? (items[0] ?? "") : `${items.slice(0, -1).join(", ")} ${last} ${items.at(-1)}`;
}

/** "Front-End" and "front end" are the same words. */
export const plainWords = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\d+#.]+/gu, " ")
    .replace(/\.(?=\s|$)/g, "")
    .trim();

/** Where a phrase starts in a text, whatever hyphens and capitals it is written with, or -1. */
export function findPhrase(text: string, phrase: string): number {
  const pattern = plainWords(phrase)
    .split(" ")
    .map((word) => word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
    .join("[^\\p{L}\\d]{1,3}");
  if (!pattern) return -1;
  return text.search(new RegExp(`(?<![\\p{L}\\d])${pattern}(?:s|es)?(?![\\p{L}\\d])`, "iu"));
}

const NOT_AN_END = /(?:\b(?:e\.g|i\.e|etc|mr|mrs|ms|dr|prof|st|vs|no|inc|ltd|pvt|co|corp|approx|dept|jr|sr)|\b\p{L})\.$/iu;

/** Sentences and separate lines. "B.Tech" and "Pvt. Ltd." do not end one. */
export function sentencesOf(text: string): string[] {
  const result: string[] = [];
  for (const line of text.split("\n")) {
    let open = "";
    for (const part of line.split(/(?<=[.!?])\s+(?=[\p{Lu}\d"“'(])/u)) {
      open = open ? `${open} ${part}` : part;
      if (NOT_AN_END.test(open)) continue;
      result.push(open.trim());
      open = "";
    }
    if (open.trim()) result.push(open.trim());
  }
  return result.filter((sentence) => /[\p{L}\d]/u.test(sentence));
}

/**
 * Numbers that say something about the work: "40%", "12 pages", "3 lakh". Years, phone numbers, versions such as
 * "Python 3" and lengths of time in brackets do not count.
 */
export function findNumbers(text: string): string[] {
  return [...text.matchAll(/(?<![\p{L}\d.,/:-])(?:[₹$€£]\s?|rs\.?\s?)?\d[\d,.]*\d?(?:\s?(?:%|percent|k|m|bn|x|lakhs?|crores?|million|billion|\+))?(?![\d/:-]*\d)/giu)]
    .filter((match) => {
      const value = match[0].replace(/[.,]$/, "");
      const before = text.slice(Math.max(0, match.index - 16), match.index);
      if (/^(?:19|20)\d{2}$/.test(value) || value.replace(/\D/g, "").length > 9) return false;
      return !/(?:python|java|html|css|es|angular|windows|class|grade|section|version|level|iso|web|top|24x|room|no\.?)\s?$/i.test(before);
    })
    .map((match) => match[0].trim());
}

/** "an accountant", "a UX designer", "an HR executive" */
export function withArticle(noun: string): string {
  const [first] = noun.split(/[\s-]/);
  const isSpelled = /^\p{Lu}{2,}$/u.test(first);
  const soundsOpen = isSpelled ? /^[AEFHILMNORSX]/.test(first) : /^(?:[aeio]|u(?!ni|se|x))/i.test(first);
  return `${soundsOpen ? "an" : "a"} ${noun}`;
}
