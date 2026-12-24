import { ROLE_WORDS } from "../text/words";
import { readDateLine, type DateSpan } from "./dates";
import { isPlace, withoutWayOfWorking } from "./places";
import type { Job } from "./types";

/**
 * Reads jobs from text. The dates are the anchor: LinkedIn always writes them on a line of their own,
 * with the title and the company above and the description below.
 */

const TYPE = "(?:full-?time|part-?time|internship|contract|freelance|self-?employed|seasonal|apprenticeship|trainee|temporary|permanent)";
/** "Riverbend Retail · Internship" */
const COMPANY_WITH_TYPE = new RegExp(`\\s*·\\s*${TYPE}\\b.*$`, "i");
/** "Full-time · 3 yrs 2 mos", the line below a company with several roles. */
const TOTAL = new RegExp(`^(?:${TYPE}\\s*(?:·\\s*)?)?(?:\\d+\\s*(?:years?|yrs?|months?|mos?)\\.?\\s*)*$`, "i");
const BULLET = /^\s*(?:[•*▸►‣◦○✓✔➤]|[-–—](?=\s))\s*/;

const isSentence = (line: string) => line.length > 100 || BULLET.test(line) || (/[.!?…]$/.test(line) && line.split(/\s+/).length > 4) || line.split(/\s+/).length > 14;

interface Header {
  title: string;
  company: string;
}

/** Splits "Data Analyst at Northwind", "Data Analyst, Northwind" and "Northwind | Data Analyst". */
function splitHeader(line: string): Header {
  const at = line.match(/^(.+?)\s+(?:at|@)\s+(\p{Lu}.*|\d.*)$/u);
  if (at) return { title: at[1], company: at[2] };
  const parts = line.split(/\s*[|·]\s*|\s+[–—-]\s+|,\s+/).filter(Boolean);
  if (parts.length < 2) return { title: line, company: "" };
  const separator = /[|·]/.test(line) ? /\s*[|·]\s*/ : /\s[–—-]\s/.test(line) ? /\s+[–—-]\s+/ : /,\s+/;
  const [first, ...rest] = line.split(separator);
  const second = rest.join(", ");
  return !ROLE_WORDS.test(first) && ROLE_WORDS.test(second) ? { title: second, company: first } : { title: first, company: second };
}

/** Works out which of the lines above the dates is the title and which the company. */
function readHeader(lines: string[], before: string): Header {
  const total = lines.findIndex((line) => TOTAL.test(line));
  // A company with several roles: its name, the total time, sometimes the place, then the first title.
  if (total > 0 && lines.length > total + 1) return { company: lines[total - 1].replace(COMPANY_WITH_TYPE, ""), title: lines.at(-1) ?? "" };
  const [first, second] = lines.filter((line) => !TOTAL.test(line) && !isPlace(line)).slice(-2);
  if (!first) return { title: "", company: "" };
  if (!second) {
    if (COMPANY_WITH_TYPE.test(first)) return { title: "", company: first.replace(COMPANY_WITH_TYPE, "") };
    const header = splitHeader(first);
    // A title on its own below another job is the next role at the same company.
    return header.company ? header : { ...header, company: before };
  }
  if (/^at\s/i.test(second)) return { title: first, company: second.replace(/^at\s+/i, "") };
  const isCompanyFirst = !COMPANY_WITH_TYPE.test(second) && ROLE_WORDS.test(second) && !ROLE_WORDS.test(first);
  const [title, company] = isCompanyFirst ? [second, first] : [first, second];
  return { title, company: company.replace(COMPANY_WITH_TYPE, "") };
}

const jobOf = (header: Header, span: DateSpan | undefined, place: string, text: string[]): Job => ({
  title: header.title.trim(),
  company: header.company.trim(),
  dates: span?.text ?? "",
  start: span?.start,
  end: span?.end,
  current: Boolean(span?.current),
  place,
  text: text.join("\n").replace(/\n{3,}/g, "\n\n").trim(),
});

/** Without any dates, an empty line is the only sign that a new job begins. */
function readWithoutDates(blocks: string[][]): Job[] {
  const jobs: Job[] = [];
  for (const block of blocks) {
    const text = block.findIndex(isSentence);
    const header = block.slice(0, text === -1 ? 2 : Math.min(text, 2));
    if (header.length) jobs.push(jobOf(readHeader(header, ""), undefined, "", block.slice(header.length)));
    else if (jobs.length) jobs[jobs.length - 1].text += `\n\n${block.join("\n")}`;
    else jobs.push(jobOf({ title: "", company: "" }, undefined, "", block));
  }
  return jobs;
}

export function readJobs(text: string): Job[] {
  const lines = text.split("\n").map((line) => line.trim());
  const dated = lines.flatMap((line, index) => {
    const found = isSentence(line) && !/\)$/.test(line) ? undefined : readDateLine(line);
    return found ? [{ index, ...found }] : [];
  });
  if (!dated.length) return readWithoutDates(text.trim() ? text.trim().split(/\n\s*\n/).map((block) => block.split("\n").map((line) => line.trim()).filter(Boolean)) : []);

  // First find where each job starts, so that the description of the job before ends there.
  const starts = dated.map(({ index, rest }, number) => {
    const limit = number ? dated[number - 1].index + 1 : 0;
    if (ROLE_WORDS.test(rest) || rest.includes("|") || (rest && !isPlace(rest) && index === limit)) return index;
    let start = index;
    while (start > limit && index - start < 4 && lines[start - 1] && !isSentence(lines[start - 1])) start--;
    // The place and the description of the job before are not part of this header.
    if (number && start === limit && index - start > 1) start = Math.max(limit + (isPlace(lines[limit]) ? 1 : 0), index - 2);
    return start;
  });

  const jobs: Job[] = [];
  dated.forEach(({ index, span, rest }, number) => {
    const above = lines.slice(starts[number], index).filter(Boolean);
    const isRestPlace = rest !== "" && isPlace(rest);
    const header = readHeader(rest && !isRestPlace ? [...above, rest] : above, jobs.at(-1)?.company ?? "");
    const below = lines.slice(index + 1, starts[number + 1] ?? lines.length);
    const first = below.findIndex(Boolean);
    const hasPlace = first !== -1 && first < 2 && isPlace(below[first]);
    const place = isRestPlace ? rest : hasPlace ? below[first] : "";
    jobs.push(jobOf(header, span, withoutWayOfWorking(place), hasPlace ? below.slice(first + 1) : below));
  });
  return jobs;
}

/** The same jobs as text that a person can edit, and that readJobs() reads back without a doubt. */
export function jobsToText(jobs: Pick<Job, "title" | "company" | "dates" | "place" | "text">[]): string {
  return jobs.map(({ title, company, dates, place, text }) => [title, company && `at ${company}`, dates, place, text].filter(Boolean).join("\n")).join("\n\n");
}
