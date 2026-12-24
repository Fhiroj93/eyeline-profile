import type { Facts } from "../review/facts";
import { findRole, isTitle } from "../review/role";
import { findSkills, isHardSkill } from "../skills";
import { openingOf } from "../suggest/headline";

/**
 * The model is told never to add facts, but telling is not enough. This looks for the inventions that do the most harm on a profile:
 * numbers, tools and names that the visitor never wrote.
 */

/** A number with what belongs to it: 1,200 or 30% or 10k or 5x. Numbers inside a [blank] are fine. */
const NUMBER = /(?<![\p{L}\d[])\d[\d.,]*(?:k|m|x|\+)?(?![\p{L}\d])/giu;
/** A word with a capital letter that does not start a sentence. */
const NAME = /(?<=[^\s.:!?|]\s)\p{Lu}[\p{L}\d+#]*/gu;
/** Words that any headline may use, even when the profile does not have them. */
const FREE = new Set(["i", "linkedin", "open", "message", "ask", "available"]);

const plain = (number: string) => number.toLowerCase().replace(/,/g, "").replace(/\.$/, "");

/** Returns the text with a [number] in place of every number that is not in the profile, or null when it names something that is not there. */
export function withoutInventions(text: string, profile: string, allowed = ""): string | null {
  const numbers = new Set([...profile.matchAll(NUMBER)].map(([number]) => plain(number)));
  const safe = text.replace(NUMBER, (number) => (numbers.has(plain(number)) ? number : "[number]"));
  const outside = safe.replace(/\[[^\]]*\]/g, "[]");

  const skills = new Set(findSkills(`${profile}\n${allowed}`).map((skill) => skill.name));
  if (findSkills(outside).some((skill) => isHardSkill(skill) && !skills.has(skill.name))) return null;

  const words = new Set(`${profile} ${allowed}`.toLowerCase().match(/[\p{L}\d+#]+/gu));
  return (outside.match(NAME) ?? []).every((name) => words.has(name.toLowerCase()) || FREE.has(name.toLowerCase())) ? safe : null;
}

const LEARNER = /\b(?:student|studying|intern|internship|trainee|apprentice|fresher|aspiring|future)\b/i;
const SEEKER = /\b(?:looking|open to|want|wanted)\b/i;
/** A part of a headline that is only a [blank]. Inside a sentence a blank asks for one fact, alone it asks for everything. */
const BLANK_PART = /\s*\|\s*\[[^\]|]*\]\s*(?=\||$)/g;

/** Do their headline or their jobs say that they do this work, and not only that they learn it? */
function isTheirTitle({ profile, role }: Facts): boolean {
  return [profile.headline, ...profile.jobs.map((job) => job.title)].some((text) => {
    const hit = findRole(text, role);
    return hit && (hit.isTitle || role.id === "own") && !LEARNER.test(text);
  });
}

/** Every title of the role, the longest first. "front end" also finds "front-end". */
const titlesOf = ({ role }: Facts) =>
  [role.name, ...role.titles.filter(isTitle)]
    .sort((a, b) => b.length - a.length)
    .map((title) => title.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/[ -]/g, "[ -]"))
    .join("|");

/**
 * "I am a data analyst" is not true for someone who still studies for it, and models forget that easily.
 * In About the title becomes a wish. A headline gets the opening that their own text proves.
 */
export function honestAbout(text: string, facts: Facts): string {
  if (isTheirTitle(facts)) return text;
  const claim = new RegExp(`\\bI(?:['’]m| am| work as)(?: currently| now)? (an?) ((?:(?!student|and\\b)\\p{L}+ ){0,2}?(?:${titlesOf(facts)}))(?![\\p{L}-]| (?:intern|trainee|student|apprentice))`, "giu");
  return text.replace(claim, "I want to work as $1 $2");
}

export function honestHeadline(text: string, facts: Facts): string {
  const full = text.replace(BLANK_PART, "");
  if (LEARNER.test(full) || SEEKER.test(full) || isTheirTitle(facts)) return full;
  return full.replace(new RegExp(`^(?:\\p{L}+ ){0,2}?(?:${titlesOf(facts)})(?![\\p{L}-])`, "iu"), () => openingOf(facts));
}
