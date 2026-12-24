import { ROLES, type RolePack } from "@/data/roles";
import type { Job } from "../profile/types";
import { findSkills } from "../skills";
import { capitalise, countWords, findNumbers, joinWords, numberWord, ROLE_WORDS, sentencesOf } from "../text/words";
import { openingVerb, weakStart } from "../text/verbs";
import type { Facts } from "./facts";
import { coveredBy, findRole } from "./role";
import type { Check, Quote } from "./types";

type Result = Pick<Check, "got" | "title" | "why" | "quotes">;

/** Recruiters read the first jobs, so only these count. */
const COUNTED = 3;

/** The lines of a job: bullets or sentences, without the bullet itself. */
export const linesOf = (job: Job): string[] => sentencesOf(job.text).map((line) => line.replace(/^[•*▪◦–-]\s*/, ""));

const nameOf = (job: Job) => [job.title, job.company].filter(Boolean).join(", ") || "a job without a title";

/** Notes for one job. The example lines have blanks, because only the visitor knows the facts. */
export interface JobNote {
  job: Job;
  /** One sentence that says what to do first. */
  first: string;
  weak: Quote[];
  /** Lines that are good already. */
  strong: string[];
  examples: string[];
  /** The kind of job the examples are written for, or undefined when they fit almost any. */
  kind?: string;
}

const ANY_JOB = ["Planned [what] for [number] people with a team of [number].", "Changed [what], so that [what got better, with a number]."];

/** A summer in a shop is not the job they look for now, so its examples come from its own title. */
function roleFor(job: Job, role: RolePack): RolePack | undefined {
  if (findRole(job.title, role)) return role;
  const used = new Set(findSkills(job.text).map((skill) => skill.name));
  const fit = ({ core }: RolePack) => coveredBy(core, used).length;
  return ROLES.filter((item) => findRole(job.title, item)).sort((a, b) => fit(b) - fit(a))[0];
}

export function noteFor(job: Job, { role }: Facts): JobNote {
  const lines = linesOf(job);
  const weak = lines.flatMap((text) => {
    const why = weakStart(text);
    return why ? [{ text, why }] : [];
  });
  const strong = lines.filter((line) => openingVerb(line) && !weakStart(line) && findNumbers(line).length);
  const hasNumber = lines.some((line) => findNumbers(line).length);
  const first = !lines.length
    ? "Nothing stands below this title. Two lines are enough."
    : weak.length
      ? "Say which part was yours."
      : !hasNumber
        ? "Add one number: how many, how often, how much faster."
        : strong.length
          ? "This one works. Keep it."
          : "Start each line with what you did.";
  const own = roleFor(job, role);
  return { job, first, weak, strong, examples: strong.length > 1 ? [] : (own?.lines ?? ANY_JOB), kind: own?.name };
}

function described(jobs: Job[]): Result {
  const words = jobs.map((job) => countWords(job.text));
  const got = words.reduce((sum, count) => sum + (count >= 14 ? 1 : count >= 6 ? 0.5 : 0), 0) / jobs.length;
  const bare = jobs.filter((_, index) => words[index] < 6);
  if (got === 1) return { got, title: jobs.length === 1 ? "Your job has a description." : "Every job has a description.", why: "Titles say where you were. Descriptions say what you did." };
  if (bare.length) return { got, title: `Nothing stands below ${joinWords(bare.map(nameOf))}.`, why: "Two lines are enough: what you did, and what changed." };
  return { got, title: "The descriptions are very short.", why: "Two full lines for each job are enough: what you did, and what changed." };
}

function numbers(jobs: Job[]): Result {
  const withNumber = jobs.filter((job) => findNumbers(job.text).length > 0);
  const wanted = Math.min(2, jobs.length);
  if (withNumber.length >= wanted) return { got: 1, title: "Your work has numbers.", why: `For example “${findNumbers(withNumber[0].text)[0]}” at ${withNumber[0].company || withNumber[0].title}. The eye stops there.` };
  if (withNumber.length) return { got: 0.55, title: "Only one job has a number.", why: `Add one to ${nameOf(jobs.find((job) => !withNumber.includes(job)) as Job)}: how many, how often, how much faster.` };
  return { got: 0, title: "No job has a number.", why: "Count something: people, orders, pages, hours, rows. Small numbers count too." };
}

function verbs(jobs: Job[]): Result {
  const lines = jobs.flatMap(linesOf);
  if (!lines.length) return { got: 0, title: "There are no lines about what you did.", why: "Start each one with a verb: built, taught, sold, repaired." };
  const quotes = lines.flatMap((text) => {
    const why = weakStart(text);
    return why ? [{ text, why }] : [];
  });
  const good = lines.filter((line) => openingVerb(line) && !weakStart(line)).length;
  const got = Math.min(1, (good / lines.length) * 1.25);
  if (quotes.length) return { got: Math.min(got, 0.75), title: quotes.length === 1 ? "One line hides what you did." : `${capitalise(numberWord(quotes.length))} lines hide what you did.`, why: "The first word of a line gets the most looks. Give it a real verb.", quotes: quotes.slice(0, 4) };
  if (got > 0.79) return { got: 1, title: "Your lines start with what you did.", why: "The first word of a line gets the most looks, and yours use it." };
  return { got, title: `${capitalise(numberWord(lines.length - good))} ${lines.length - good === 1 ? "line does" : "lines do"} not start with a verb.`, why: "The first word of a line gets the most looks: built, taught, sold, repaired." };
}

function titles(jobs: Job[]): Result {
  const unclear = jobs.filter((job) => !job.title || !job.company || !ROLE_WORDS.test(job.title));
  if (!unclear.length) return { got: 1, title: "Titles and companies are clear.", why: "A stranger knows what you were, and where." };
  const [job] = unclear;
  const why = !job.title ? "Write a title that people outside the company understand." : !job.company ? "Add the company, or “Self-employed”." : `People outside may not know what “${job.title}” does. Add the usual word for it.`;
  return { got: 1 - unclear.length / jobs.length, title: unclear.length === 1 ? `One title is not clear: ${nameOf(job)}.` : `${capitalise(numberWord(unclear.length))} titles are not clear.`, why };
}

function dates(jobs: Job[]): Result {
  const without = jobs.filter((job) => !job.start && !job.end);
  if (!without.length) return { got: 1, title: "Every job has its dates.", why: "Nobody has to ask when it was." };
  return { got: 1 - without.length / jobs.length, title: `${joinWords(without.map(nameOf))} ${without.length === 1 ? "has" : "have"} no dates.`, why: "Add the month and the year." };
}

export function reviewExperience(facts: Facts): Check[] {
  const jobs = facts.profile.jobs.slice(0, COUNTED);
  if (!jobs.length) {
    const hasProjects = facts.profile.projects.trim() !== "";
    return [
      {
        id: "experience-missing",
        area: "experience",
        points: 100,
        got: hasProjects ? 0.3 : 0,
        title: "There is no experience in your text.",
        why: "It does not have to be a paid job. An internship, a project, a club or help in a family business belongs here too.",
      },
    ];
  }
  const check = (id: string, points: number, result: Result): Check => ({ id: `experience-${id}`, area: "experience", points, ...result });
  return [check("described", 35, described(jobs)), check("numbers", 25, numbers(jobs)), check("verbs", 20, verbs(jobs)), check("titles", 10, titles(jobs)), check("dates", 10, dates(jobs))];
}
