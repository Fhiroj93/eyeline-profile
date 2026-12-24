import { findEmptyWords } from "@/data/empty-words";
import { linesOf } from "../review/experience";
import type { Facts } from "../review/facts";
import { cityOf } from "../profile/places";
import type { Job } from "../profile/types";
import { findSkills } from "../skills";
import { countWords, findNumbers, joinWords, withArticle } from "../text/words";
import { openingVerb, weakStart } from "../text/verbs";

/** A draft for About in four short paragraphs. Facts come from the visitor's own text, the rest are [blanks]. */
export interface Paragraph {
  id: "who" | "proof" | "tools" | "next";
  text: string;
  /** Where the facts in it come from. */
  from: string;
}

/** Names of tools and short forms keep their capitals: "Senior Java Developer" becomes "senior Java developer". */
function asNoun(title: string): string {
  const tools = new Set(findSkills(title).flatMap((skill) => skill.name.split(/\s+/)));
  return title.replace(/[\p{L}\d+#.&/-]+/gu, (word) => (tools.has(word) || /\p{Lu}.*\p{Lu}|\d/u.test(word) ? word : word.toLowerCase()));
}

function who({ job, isStudent, school, role, goal, profile }: Facts): Paragraph {
  const city = cityOf(profile.place);
  const helps = `${role.helps}.`;
  if (isStudent) {
    const wants = goal === "none" ? "" : ` I want to work as ${withArticle(role.name)}.`;
    return { id: "who", text: `I study ${school?.field || "[your subject]"} at ${school?.name || "[your school]"}${school?.until && school.until < 9999 ? ` until ${school.until}` : ""}.${wants} ${helps}`, from: school ? "From your education" : "Only you know this" };
  }
  if (job?.title) {
    const title = withArticle(asNoun(job.title));
    const where = job.company ? ` at ${job.company}` : "";
    const text = job.current ? `I am ${title}${where}${city ? ` in ${city}` : ""}.` : `I was ${title}${where}${job.end ? ` until ${job.end.year}` : ""}.`;
    return { id: "who", text: `${text} ${helps}`, from: "From your experience" };
  }
  return { id: "who", text: `I am ${withArticle(role.name)}${city ? ` in ${city}` : ""}. ${helps}`, from: "Only you know this" };
}

/** "Cleaned 40 files" becomes "At Northwind I cleaned 40 files." Only for lines that start with a verb in the past. */
function asSentence(line: string, job: Job): string {
  const plain = line.replace(/[.\s]+$/, "");
  const at = job.company ? `At ${job.company} ` : "";
  if (/^I\s/.test(plain)) return at ? `${at}${plain}.` : `${plain}.`;
  return `${at}I ${plain[0].toLowerCase()}${plain.slice(1)}.`;
}

function proof({ profile: { about, jobs }, role }: Facts): Paragraph {
  // A paragraph of their own that has a number and no empty words is better than anything we could build.
  const kept = about.split(/\n\s*\n/).filter((part) => findNumbers(part).length > 0 && !findEmptyWords(part).length && countWords(part) >= 8 && countWords(part) <= 90);
  if (kept.length) return { id: "proof", text: kept.slice(0, 2).join("\n\n"), from: "Your own paragraph, kept as it is" };
  const lines = jobs.slice(0, 3).flatMap((job) => {
    const good = linesOf(job).filter((line) => !weakStart(line) && !findEmptyWords(line).length && countWords(line) > 2 && (openingVerb(line)?.tense === "past" || /^I\s/.test(line)));
    const best = good.find((line) => findNumbers(line).length) ?? good[0];
    return best ? [{ line: best, job }] : [];
  });
  const chosen = [...lines.filter(({ line }) => findNumbers(line).length), ...lines.filter(({ line }) => !findNumbers(line).length)].slice(0, 2);
  if (!chosen.length) {
    const place = jobs[0]?.company ? `At ${jobs[0].company} I [did what] with [what].` : "I [made what] for [whom].";
    return { id: "proof", text: `${place} It changed ${role.proof}.`, from: jobs[0]?.company ? "From your experience, with blanks" : "Only you know this" };
  }
  const text = chosen.map(({ line, job }) => asSentence(line, job)).join(" ");
  return { id: "proof", text: findNumbers(text).length ? text : `${text} It changed ${role.proof}.`, from: "From your experience" };
}

function tools({ tools: known, say }: Facts): Paragraph {
  return known.length ? { id: "tools", text: `I work with ${joinWords(known.slice(0, 5).map(say))}.`, from: "From your skills" } : { id: "tools", text: "I work with [two or three tools you know well].", from: "Only you know this" };
}

function next({ goal, role, profile }: Facts): Paragraph {
  const city = cityOf(profile.place);
  const near = city ? ` in or near ${city}` : "";
  const wish = {
    job: `I am looking for ${withArticle(role.name)} role${near}, from [month].`,
    internship: `I am looking for an internship as ${withArticle(role.name)}${near}, from [month].`,
    clients: "I have time for a new project from [month].",
    none: "I like to talk about [a topic from your work].",
  }[goal];
  return { id: "next", text: `${wish} ${profile.email ? `Write to me at ${profile.email}.` : "Send me a message here on LinkedIn."}`, from: profile.email ? "Your goal and your e-mail address" : "From your goal" };
}

export const suggestAbout = (facts: Facts): Paragraph[] => [who(facts), proof(facts), tools(facts), next(facts)];

export const paragraphsToText = (paragraphs: readonly Paragraph[]): string => paragraphs.map((paragraph) => paragraph.text).join("\n\n");
