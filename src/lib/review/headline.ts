import { findEmptyWords } from "@/data/empty-words";
import { LIMITS } from "@/data/limits";
import { findSkills, isHardSkill } from "../skills";
import { capitalise, findNumbers, findPhrase, joinWords, numberWord, ROLE_WORDS } from "../text/words";
import type { Facts } from "./facts";
import { coveredBy, findRole, namesIn } from "./role";
import type { Check } from "./types";

type Result = Pick<Check, "got" | "title" | "why" | "quotes">;

const SYMBOLS = /[\p{Extended_Pictographic}★☆✦✧◆◇►▶➤✔✅|•·]/gu;
const PICTURES = /\p{Extended_Pictographic}|[★☆✦✧◆◇►▶➤✔]/gu;

/** The piece of the headline that a phrase stands in, without the rest of the line. */
const partWith = (headline: string, index: number) => headline.slice(0, index).split(/[|•·]/).pop()?.trimStart() + headline.slice(index).split(/[|•·]/)[0].trimEnd();

function role({ profile: { headline }, role: { name } }: Facts, hit: ReturnType<typeof findRole>): Result {
  const cut = LIMITS.headlineInLists;
  const why = `Search results and comments show only about the first ${cut} characters.`;
  if (hit?.isTitle && hit.index + hit.phrase.length <= cut) return { got: 1, title: `It names the job in time: “${hit.phrase}”.`, why: `${why} The job is among them.` };
  if (hit?.isTitle) return { got: 0.55, title: `“${hit.phrase}” comes too late.`, why: `${why} Yours stop before the job.` };
  if (hit) return { got: 0.5, title: `“${hit.phrase}” is a field, not a job.`, why: `Recruiters search for people, so they type “${name}”. Use those words.` };
  const other = headline.match(ROLE_WORDS)?.[0];
  if (other) return { got: 0.3, title: `It says “${other}”, not “${name}”.`, why: `Someone who searches for “${name}” will not find you by this line.` };
  return { got: 0, title: "It does not name a job.", why: `Recruiters search by job title. Write “${name}” near the start.` };
}

function skills({ profile: { headline }, role: { core, extra }, tools, say }: Facts): Result {
  const found = findSkills(headline).filter(isHardSkill).map((skill) => skill.name);
  const known = new Set([...found, ...core.filter((entry) => findPhrase(headline, entry) !== -1)]);
  const wanted = coveredBy([...core, ...extra], known);
  if (wanted.length >= 2) return { got: 1, title: `It shows what you can do: ${joinWords(wanted.slice(0, 3).map(say))}.`, why: "These are skills that adverts for this job ask for." };
  const more = (tools.length ? tools : core.map((entry) => namesIn(entry)[0])).filter((name) => !wanted.includes(name)).slice(0, 2).map(say);
  const tip = more.length ? `${tools.length ? "Your profile also mentions" : "Adverts for this job often ask for"} ${joinWords(more)}.` : "Two or three is a good number.";
  if (wanted.length) return { got: 0.6, title: `Only one skill for this job: ${say(wanted[0])}.`, why: tip };
  return { got: found.length ? 0.3 : 0, title: found.length ? `${joinWords(found.slice(0, 2).map(say))} ${found.length > 1 ? "are" : "is"} not what this job asks for.` : "It shows no skill for this job.", why: tip };
}

function proof({ profile: { headline, jobs, schools } }: Facts): Result {
  const [number] = findNumbers(headline);
  if (number) return { got: 1, title: `A number makes it real: “${number}”.`, why: "Digits stop the eye, and they can be checked." };
  const place = [...jobs.map((job) => job.company), ...schools.map((school) => school.name)].find((name) => name.length > 2 && findPhrase(headline, name) !== -1);
  if (place) return { got: 0.7, title: `It says where: ${place}.`, why: "One result with a number would say even more." };
  return { got: 0, title: "Nothing in it can be checked.", why: "Add where you work or study, or one result with a number." };
}

function empty({ profile: { headline } }: Facts): Result {
  const quotes = findEmptyWords(headline).map(({ index, why, text }) => ({ text: text.length < 14 ? partWith(headline, index) : text, why }));
  if (!quotes.length) return { got: 1, title: "Every word in it says something.", why: "No “passionate”, no “results-driven”." };
  return { got: Math.max(0, 1 - quotes.length * 0.5), title: quotes.length === 1 ? "One part of it says nothing." : `${capitalise(numberWord(quotes.length))} parts of it say nothing.`, why: `${quotes.length === 1 ? "It costs" : "They cost"} the reader time and could stand on any profile.`, quotes };
}

function length({ profile: { headline, jobs } }: Facts): Result {
  const size = headline.length;
  if (size > LIMITS.headline) return { got: 0.2, title: `It is ${size - LIMITS.headline} characters too long.`, why: `LinkedIn takes about ${LIMITS.headline}.` };
  const plain = headline.toLowerCase().replace(/[^\p{L}\d]+/gu, " ").trim();
  if (jobs.some((job) => plain === `${job.title} at ${job.company}`.toLowerCase().replace(/[^\p{L}\d]+/gu, " ").trim())) {
    return { got: 0.3, title: "This is the line LinkedIn wrote for you.", why: "“Title at Company” only repeats your first job. Add what you do there and with what." };
  }
  if (size < 40) return { got: 0.4, title: `It uses ${size} of about ${LIMITS.headline} characters.`, why: "There is room for two skills or a result." };
  return { got: 1, title: `The length is fine: ${size} of about ${LIMITS.headline} characters.`, why: "Long enough to say something, short enough to read." };
}

function scan({ profile: { headline } }: Facts): Result {
  const parts = headline.split(/\s*[|•·]\s*/).filter(Boolean).length;
  const pictures = headline.match(PICTURES)?.length ?? 0;
  const letters = headline.replace(SYMBOLS, "").match(/\p{L}/gu) ?? [];
  if (letters.length > 12 && letters.filter((letter) => letter !== letter.toLowerCase()).length > letters.length * 0.6) return { got: 0, title: "It is written in capitals.", why: "Capitals are slower to read, because all words get the same shape." };
  if (pictures > 1) return { got: 0.3, title: `${capitalise(numberWord(pictures))} small pictures stand between the words.`, why: "The eye stops at them instead of at your job." };
  if (parts > 4) return { got: 0.4, title: `It has ${numberWord(parts)} parts.`, why: "The eye jumps from one to the next and keeps none. Three are enough." };
  return { got: 1, title: "It is easy to scan.", why: "Few parts and no decoration." };
}

export function reviewHeadline(facts: Facts): Check[] {
  const { headline } = facts.profile;
  if (!headline) return [{ id: "headline-missing", area: "headline", points: 100, got: 0, title: "There is no headline in your text.", why: "It is the line below your name, and the first thing people read. If you have one, add it with “Edit the text”." }];
  const check = (id: string, points: number, result: Result): Check => ({ id: `headline-${id}`, area: "headline", points, ...result });
  return [
    check("role", 25, role(facts, findRole(headline, facts.role))),
    check("skills", 15, skills(facts)),
    check("proof", 20, proof(facts)),
    check("empty", 20, empty(facts)),
    check("length", 10, length(facts)),
    check("scan", 10, scan(facts)),
  ];
}
