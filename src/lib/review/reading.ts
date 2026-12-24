import type { Known } from "../gaze/known";
import { findSkills, skillNamed } from "../skills";
import { countWords, plural, sentencesOf } from "../text/words";
import type { Facts } from "./facts";
import type { Check } from "./types";

type Result = Pick<Check, "got" | "title" | "why" | "quotes">;

/** Short forms that most recruiters know. */
const KNOWN_SHORT = new Set(
  "AI AWS API APIS BA BBA BCA BCOM BE BED BPO BS BSC BTECH CA CEO CFO COO CRM CSS CSV CTO CV ERP EU FAQ GST GPA CGPA HR HTML HTTP ICU IIT INR ISO IT KPI KPIS LLB LLM MA MBA MBBS MCA MCOM ME ML MS MSC MTECH NGO NIT OK PDF PHD PR QA RN ROI SAP SEO SMS SQL TV UAE UI UK US USA USD USP UX VIP VP XML JSON REST SDK IOS ID TO AND THE OF IN FOR AT ON".split(" "),
);

const seconds = (time: number) => `${time.toFixed(1)} seconds`;

function roleInTime(known: readonly Known[]): Result {
  const at = known.find((item) => item.id === "job")?.at;
  if (at === undefined) return { got: 0, title: "The first look never finds your job.", why: "In our model the eyes leave before they reach it. Put it at the start of the headline." };
  if (at <= 3) return { got: 1, title: `Your job is clear after ${seconds(at)}.`, why: "In our model, that is how long the eyes need to reach it." };
  return { got: 0.5, title: `Your job is clear only after ${seconds(at)}.`, why: "In our model that is late. Put it at the start of the headline." };
}

function sentences({ profile: { about, jobs } }: Facts): Result {
  const all = sentencesOf([about, ...jobs.map((job) => job.text)].join("\n")).filter((sentence) => countWords(sentence) > 2);
  if (!all.length) return { got: 0.5, title: "There are no full sentences to judge.", why: "Lists are fine for skills. What you did needs a sentence." };
  const average = Math.round(countWords(all.join(" ")) / all.length);
  const longest = all.reduce((best, sentence) => (countWords(sentence) > countWords(best) ? sentence : best));
  if (average <= 18 && countWords(longest) <= 34) return { got: 1, title: `Your sentences are short: ${average} words on average.`, why: "They are easy to read on a phone." };
  return { got: average <= 18 ? 0.6 : average <= 25 ? 0.45 : 0.1, title: average <= 18 ? "One sentence is very long." : `Your sentences are long: ${average} words on average.`, why: "Cut it where you would take a breath.", quotes: [{ text: longest, why: `${countWords(longest)} words.` }] };
}

function blocks({ profile: { about, jobs } }: Facts): Result {
  const longest = Math.max(0, ...[about, ...jobs.map((job) => job.text)].flatMap((text) => text.split("\n")).map(countWords));
  if (longest <= 60) return { got: 1, title: "There are no walls of text.", why: "Short paragraphs invite people to start." };
  return { got: longest <= 100 ? 0.5 : 0.1, title: `One paragraph has ${longest} words.`, why: "On a phone it fills the screen. Break it into two or three." };
}

function shortForms({ profile: { headline, about, jobs, schools } }: Facts): Result {
  const text = [headline, about, ...jobs.map((job) => `${job.title}. ${job.text}`)].join("\n");
  // "BI" needs no words of its own when the text says "Power BI".
  const names = [...jobs.map((job) => job.company), ...schools.map((school) => `${school.name} ${school.degree}`), ...findSkills(text).map((skill) => skill.name)].join(" ");
  const letters = text.match(/\p{L}/gu) ?? [];
  const isLoud = letters.filter((letter) => letter !== letter.toLowerCase()).length > letters.length * 0.4;
  const unknown = isLoud
    ? []
    : [...new Set(text.match(/(?<![\p{L}\d])\p{Lu}{2,6}(?![\p{L}\d])/gu) ?? [])].filter((word) => !KNOWN_SHORT.has(word) && !skillNamed(word) && !names.includes(word) && !text.includes(`(${word})`) && !text.includes(`${word} (`));
  if (!unknown.length) return { got: 1, title: "No short form needs a guess.", why: "Recruiters often come from another field than you." };
  return { got: Math.max(0, 1 - unknown.length * 0.35), title: `Would everyone know ${unknown.slice(0, 3).join(", ")}?`, why: "Write it out once. Recruiters often come from another field than you." };
}

function calm({ profile: { headline, about, jobs } }: Facts): Result {
  const text = [headline, about, ...jobs.map((job) => job.text)].join("\n");
  const pictures = text.match(/\p{Extended_Pictographic}|[★☆✦✧◆◇►▶➤✔]/gu)?.length ?? 0;
  const marks = text.match(/!/g)?.length ?? 0;
  const loud = (text.match(/(?<!\p{L})\p{Lu}{4,}(?!\p{L})/gu) ?? []).filter((word) => !KNOWN_SHORT.has(word) && !skillNamed(word)).length;
  const problems = [pictures > 3 && plural(pictures, "small picture"), marks > 2 && plural(marks, "exclamation mark"), loud > 2 && `${loud} words in capitals`].filter((item): item is string => Boolean(item));
  if (!problems.length) return { got: 1, title: "The text is calm.", why: "Nothing blinks or shouts, so the facts can speak." };
  return { got: Math.max(0, 1 - problems.length * 0.5), title: `It has ${problems.join(", ")}.`, why: "They pull the eye away from the words that matter." };
}

export function reviewReading(facts: Facts, known: readonly Known[]): Check[] {
  const check = (id: string, points: number, result: Result): Check => ({ id: `reading-${id}`, area: "reading", points, ...result });
  return [check("role", 35, roleInTime(known)), check("sentences", 20, sentences(facts)), check("blocks", 15, blocks(facts)), check("short", 15, shortForms(facts)), check("calm", 15, calm(facts))];
}
