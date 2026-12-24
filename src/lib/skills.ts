import { SKILL_GROUPS, type SkillGroup } from "@/data/skills";

/** Finds skills in free text, whatever way they are spelled. The list itself is in src/data/skills.ts. */

export interface SkillHit {
  name: string;
  group: SkillGroup;
  /** How many times it appears. */
  count: number;
  /** Position of the first mention in the text. */
  index: number;
  /** The words that stand there, for example "Intensive care" for the skill "Critical care". */
  written: string;
}

/**
 * Names that are also ordinary words or single letters. They only count when they look like a skill:
 * in a list ("Python, Go, C"), after "in" or "with", or next to another skill.
 */
const AMBIGUOUS = new Set([
  "C", "R", "Go", "Rust", "Ruby", "Swift", "Dart", "Julia", "Perl", "Express", "Spring", "Excel", "Sketch", "Slack", "Notion",
  "Unity", "Remix", "Astro", "Assembly", "Apex", "Flask", "Vite", "Jest", "Helm", "Mocha", "Expo", "Training", "Monitoring",
  "Compliance", "Ownership", "Lean", "Apache Spark", "Chemistry", "Automotive", "Manufacturing", "Statistics", "Teaching", "SOC", "Casting", "Welding", "Dispatch", "Translation",
  "Storytelling", "Triage", "Mathematics", "Pharmacy", "Nutrition", "Databases",
]);
/** Also verbs or nouns. In lower case ("we react quickly") they only count inside a list. */
const OFTEN_WORDS = new Set(["React", "Angular", "Airflow", "Backbone", "Celery", "Sass", "Prisma", "Selenium", "Cypress", "Playwright", "Postman", "Tableau", "Looker", "Datadog", "Jenkins", "Hadoop"]);
/** Short spellings that must be written in capitals to count. */
const CAPITALS_ONLY = new Set(["ml", "ai", "ts", "js", "es6", "qa", "rest", "r", "c", "bls", "cro", "sre", "soc", "lean", "cad", "eda", "dsp", "ros", "b2b", "sem", "smm", "drf", "fea", "tds", "iac", "mis", "pf", "esi", "itr", "brs", "tet", "ib", "pos", "ptm", "cnc", "5s", "bom", "esl"]);

interface Token {
  text: string;
  start: number;
  end: number;
}

const TOKEN = /\.?[A-Za-z0-9]+(?:\.[A-Za-z0-9]+)*(?:\+\+|\+|#)?/g;
const tokenise = (text: string): Token[] => [...text.matchAll(TOKEN)].map((match) => ({ text: match[0], start: match.index, end: match.index + match[0].length }));
const keyOf = (text: string) =>
  tokenise(text)
    .map((token) => token.text.toLowerCase())
    .join(" ");

export interface Skill {
  name: string;
  group: SkillGroup;
}

export const SKILLS: Skill[] = [];
const LOOKUP = new Map<string, Skill>();
let longest = 1;

for (const [group, list] of Object.entries(SKILL_GROUPS) as [SkillGroup, string][]) {
  for (const entry of list.split(";")) {
    const [name, spellings = ""] = entry.trim().split("=");
    const skill: Skill = { name, group };
    SKILLS.push(skill);
    for (const spelling of [name, ...spellings.split("|")]) {
      const key = keyOf(spelling);
      if (!key) continue;
      if (!LOOKUP.has(key)) LOOKUP.set(key, skill);
      longest = Math.max(longest, key.split(" ").length);
    }
  }
}

const LEADING_WORDS = /(?:\b(?:in|using|with|and|or|of|to|plus|via|like|including|know|knows|learn|learning|learned)|[,;|/•·:(\n&]|^)\s*$/i;
const TRAILING_WORDS = /^\s*(?:$|[,;|/•·)\n.&+]|(?:and|or|for|programming|language|developer|development|basics|framework|sdk|engineer|skills?|teacher)\b)/i;

const looksLikeSkill = (text: string, start: number, end: number) => LEADING_WORDS.test(text.slice(Math.max(0, start - 14), start)) && TRAILING_WORDS.test(text.slice(end, end + 14));

function isMeant(skill: Skill, written: string, text: string, start: number, end: number, isOneWord: boolean): boolean {
  if (isOneWord && CAPITALS_ONLY.has(written.toLowerCase()) && written !== written.toUpperCase()) return false;
  if (isOneWord && AMBIGUOUS.has(skill.name)) return written[0] === written[0].toUpperCase() && looksLikeSkill(text, start, end);
  return !(OFTEN_WORDS.has(skill.name) && written === skill.name.toLowerCase()) || looksLikeSkill(text, start, end);
}

/** Finds every known skill in a piece of text, longest names first ("Spring Boot" before "Spring"). */
export function findSkills(text: string): SkillHit[] {
  const tokens = tokenise(text);
  const hits = new Map<string, SkillHit>();
  for (let index = 0; index < tokens.length; ) {
    let used = 0;
    for (let length = Math.min(longest, tokens.length - index); length > 0 && !used; length--) {
      const slice = tokens.slice(index, index + length);
      // Words on different lines or in different sentences do not form one name.
      if (slice.some((token, at) => at > 0 && !/^[^\S\n]{0,3}[-/&.]?[^\S\n]{0,2}$/.test(text.slice(slice[at - 1].end, token.start)))) continue;
      const skill = LOOKUP.get(slice.map((token) => token.text.toLowerCase()).join(" "));
      if (!skill) continue;
      const start = slice[0].start;
      const end = slice[length - 1].end;
      if (!isMeant(skill, text.slice(start, end), text, start, end, length === 1)) continue;
      const known = hits.get(skill.name);
      if (known) known.count++;
      else hits.set(skill.name, { ...skill, count: 1, index: start, written: text.slice(start, end) });
      used = length;
    }
    index += used || 1;
  }
  return [...hits.values()];
}

/** The skill with this name or spelling, or undefined. */
export const skillNamed = (name: string): Skill | undefined => LOOKUP.get(keyOf(name));

/** True when a skill can be learned and tested, false for personal qualities such as teamwork. */
export const isHardSkill = (skill: Skill): boolean => skill.group !== "Soft skills";
