import { findEmptyWords } from "@/data/empty-words";
import { LIMITS } from "@/data/limits";
import { preview } from "../gaze/page";
import { findSkills, isHardSkill } from "../skills";
import { capitalise, countWords, findNumbers, findPhrase, joinWords, numberWord, sentencesOf } from "../text/words";
import type { Facts } from "./facts";
import { coveredBy, findRole } from "./role";
import type { Check } from "./types";

type Result = Pick<Check, "got" | "title" | "why" | "quotes">;

function opening({ profile: { about, jobs, schools }, role }: Facts): Result {
  const { shown } = preview(about, LIMITS.aboutPreview);
  const [first = ""] = sentencesOf(about);
  const isEmpty = findEmptyWords(first).length > 0;
  const says = [
    findRole(shown, role) || findSkills(shown).some(isHardSkill) ? "what you do" : "",
    findNumbers(shown).length || [...jobs.map((job) => job.company), ...schools.map((school) => school.name)].some((name) => name.length > 2 && findPhrase(shown, name) !== -1) ? "a fact that can be checked" : "",
  ].filter(Boolean);
  const why = `People see about ${LIMITS.aboutPreview} characters before “see more”.`;
  if (says.length === 2 && !isEmpty) return { got: 1, title: "It opens with something real.", why: `${why} Yours say ${joinWords(says)}.` };
  if (isEmpty) return { got: says.length * 0.25, title: "The first sentence says nothing yet.", why: `${why} Start with what you do, then one fact.`, quotes: [{ text: first, why: findEmptyWords(first)[0].why }] };
  return { got: says.length * 0.5, title: says.length ? `The opening says ${says[0]}, but not ${says[0] === "what you do" ? "how well" : "what you do"}.` : "The opening does not say what you do.", why: `${why} That is your chance.` };
}

function proof({ profile: { about } }: Facts): Result {
  const numbers = findNumbers(about);
  if (numbers.length > 1) return { got: 1, title: `It has numbers: ${joinWords(numbers.slice(0, 3).map((number) => `“${number}”`))}.`, why: "They turn a claim into a fact." };
  if (numbers.length) return { got: 0.7, title: `It has one number: “${numbers[0]}”.`, why: "One more would make the picture complete: how many, how often, how much faster." };
  return { got: 0, title: "It has no number.", why: "How many, how often, how much faster? Even a small number is stronger than a big word." };
}

function roleWords({ profile: { about }, role }: Facts): Result {
  const found = new Set(findSkills(about).filter(isHardSkill).map((skill) => skill.name));
  const known = [...new Set([...coveredBy([...role.core, ...role.extra], found), ...role.core.filter((entry) => findPhrase(about, entry) !== -1)])];
  const hit = findRole(about, role);
  const words = [...(hit ? [hit.phrase] : []), ...known];
  if (words.length > 2) return { got: 1, title: `It uses the words of this job: ${joinWords(words.slice(0, 4))}.`, why: "Recruiters search for them, and LinkedIn's search reads About too." };
  return { got: words.length / 3, title: words.length ? `It uses only ${joinWords(words)} from this job.` : `It has no word from the job of ${role.name}.`, why: "Name the tools where you say what you made with them." };
}

function length({ profile: { about } }: Facts): Result {
  const words = countWords(about);
  if (about.length > LIMITS.about) return { got: 0.2, title: `It is ${(about.length - LIMITS.about).toLocaleString("en")} characters too long.`, why: `LinkedIn takes about ${LIMITS.about.toLocaleString("en")}.` };
  if (words < 40) return { got: 0.3, title: `It has only ${words} words.`, why: "Four short paragraphs are a good size: who you are, what you did, with what, and what comes next." };
  if (words < 75) return { got: 0.7, title: `${words} words are a start.`, why: "There is room for one story with a result." };
  if (words > 350) return { got: 0.6, title: `${words} words are a lot.`, why: "Keep what helps someone decide to write to you. The rest can go." };
  return { got: 1, title: `The length is good: ${words} words.`, why: "People who open it will also finish it." };
}

function voice({ profile: { about, name } }: Facts): Result {
  const first = name.split(" ")[0];
  const isThird = /\b(?:he|she) (?:is|has|was|works|holds)\b/i.test(about) || (first.length > 2 && new RegExp(`(?:^|[.!?]\\s+)${first.replace(/[^\p{L}]/gu, "")}\\b[^.]*\\b(?:is|has|was|works)\\b`, "iu").test(about));
  if (isThird) return { got: 0.2, title: "It speaks about you, not as you.", why: "“I” sounds like a person. Your name stands above it anyway." };
  if (/\b(?:I|my|I'm|I’ve|I've)\b/.test(about)) return { got: 1, title: "It sounds like you.", why: "Written as “I”, like a person who talks to you." };
  return { got: 0.6, title: "Nobody speaks in it.", why: "Write “I built”, not “Built”. This is the one place on the profile for your own voice." };
}

function empty({ profile: { about } }: Facts): Result {
  const quotes = findEmptyWords(about).map(({ text, why }) => ({ text, why }));
  const once = quotes.filter((quote, index) => quotes.findIndex((other) => other.why === quote.why) === index);
  if (!once.length) return { got: 1, title: "No empty words.", why: "Everything in it could be asked about in an interview." };
  return { got: Math.max(0, 1 - once.length * 0.34), title: once.length === 1 ? "One phrase says nothing." : `${capitalise(numberWord(once.length))} phrases say nothing.`, why: `Take ${once.length === 1 ? "it" : "them"} out, and what is left gets stronger.`, quotes: once };
}

function nextStep({ profile: { about }, role }: Facts): Result {
  const end = about.slice(-260);
  if (/@|https?:|www\.|\b(?:message|write to|write me|e-?mail|reach|contact|get in touch|connect with|talk to|call|say hello|visit)\b/i.test(end)) return { got: 1, title: "It ends with a next step.", why: "Readers know what to do now." };
  if (/\b(?:looking for|open to|available|seeking|searching)\b/i.test(end)) return { got: findRole(end, role) ? 0.8 : 0.5, title: "It says that you look for something.", why: "Add how to reach you, and from when." };
  return { got: 0, title: "It just stops.", why: "End with what you look for and how to reach you. One sentence is enough." };
}

export function reviewAbout(facts: Facts): Check[] {
  if (!facts.profile.about.trim()) return [{ id: "about-missing", area: "about", points: 100, got: 0, title: "There is no About in your text.", why: "It is the only place where you can speak in your own words. The draft on this page is a start." }];
  const check = (id: string, points: number, result: Result): Check => ({ id: `about-${id}`, area: "about", points, ...result });
  return [
    check("opening", 25, opening(facts)),
    check("proof", 20, proof(facts)),
    check("role", 15, roleWords(facts)),
    check("next", 15, nextStep(facts)),
    check("length", 10, length(facts)),
    check("voice", 10, voice(facts)),
    check("empty", 5, empty(facts)),
  ];
}
