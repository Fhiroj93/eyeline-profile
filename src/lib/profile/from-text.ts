import { endsEarly, type ReadDocument, type TextLine } from "../documents/read-document";
import { ROLE_WORDS } from "../text/words";
import { readDateLine } from "./dates";
import { isNoise, partOf, type Part } from "./headings";
import { jobsToText, readJobs } from "./jobs";
import { isPlace, withoutWayOfWorking } from "./places";
import { EMPTY_DRAFT, type Draft } from "./types";

/**
 * Reads text that someone pastes: one part, a few parts with their names, or the whole page copied with Ctrl+A.
 * A copied page has every line twice (once for screen readers) and is full of buttons, so both are cleaned first.
 */

const LIST_OF_SKILLS = /^skills\s*:\s*/i;
/** Lines below a skill on the website: who confirmed it and where it was used. */
const BELOW_SKILL = /\bendorse|^\d+\s+experiences?\b|\bexperiences? (?:at|across)\b|skill assessment|^\d+\+? years?\b|^all$|^industry knowledge$|^tools & technologies$|^interpersonal skills$|^other skills$/i;

const sameLine = (a: string, b: string) => a.replace(/\s+to\s+|\s+/g, "").replace(/[-–]/g, "").toLowerCase() === b.replace(/\s+to\s+|\s+/g, "").replace(/[-–]/g, "").toLowerCase();

interface Line {
  text: string;
  /** True when an empty line stands above. */
  gap: boolean;
}

/** In a PDF a paragraph is cut wherever the page was full. This puts such lines together again. */
function joinWrapped(lines: TextLine[]): TextLine[] {
  const result: TextLine[] = [];
  let edge = 0;
  for (const line of lines) {
    const last = result.at(-1);
    const isNear = last && last.page === line.page && last.column === line.column && Math.abs(last.size - line.size) < 0.3 && line.y > last.y && line.y - last.y < line.size * 1.7;
    edge = Math.max(...lines.filter((other) => other.page === line.page && other.column === line.column).map((other) => other.right));
    if (isNear && !endsEarly(last, line, edge) && !partOf(line.text) && !/^[•*▪◦–-]\s/.test(line.text)) result[result.length - 1] = { ...line, x: last.x, text: `${last.text} ${line.text}` };
    else result.push(line);
  }
  return result;
}

function cleanLines({ kind, lines }: Pick<ReadDocument, "kind" | "lines">): Line[] {
  const result: Line[] = [];
  let y = -1;
  let gap = false;
  for (const line of kind === "pdf" ? joinWrapped(lines) : lines) {
    // LinkedIn cuts long texts with a button that is copied at the end of the line.
    const text = line.text.replace(/\s*(?:…|\.{3})\s*(?:see )?more$/i, "").trim();
    gap ||= y >= 0 && (kind === "pdf" ? line.y < y || line.y - y > line.size * 1.7 : line.y - y > 1);
    y = line.y;
    if (!text || isNoise(text) || (result.length > 0 && sameLine(result[result.length - 1].text, text))) continue;
    result.push({ text, gap });
    gap = false;
  }
  return result;
}

const toText = (lines: Line[]) => lines.map(({ text, gap }, index) => (index && gap ? `\n${text}` : text)).join("\n");

function isName(text: string): boolean {
  const words = text.split(/\s+/);
  return words.length <= 5 && text.length <= 48 && /^\p{Lu}[\p{L}\p{M}.'’ -]+$/u.test(text) && !ROLE_WORDS.test(text) && !isPlace(text) && !/\b(?:student|at|university|college|school)\b/i.test(text);
}

/** Name, headline and place from the lines above the first heading. */
function readTop(lines: Line[]): Pick<Draft, "name" | "headline" | "place"> & { rest: Line[] } {
  const rest = [...lines];
  // One line alone is the headline, even when it could be a name.
  const name = rest.length > 1 && isName(rest[0].text) ? (rest.shift()?.text ?? "") : "";
  const headline = rest[0] && rest[0].text.length <= 240 && !isPlace(rest[0].text) ? (rest.shift()?.text ?? "") : "";
  const at = rest.slice(0, 5).findIndex((line) => isPlace(line.text));
  const place = at === -1 ? "" : withoutWayOfWorking(rest[at].text);
  // Between headline and place the website shows the company and the school again.
  if (at !== -1) rest.splice(0, at + 1);
  return { name, headline, place, rest };
}

/** Text without any heading: short lines at the top, then a job when there are dates, otherwise About. */
function readLoose(lines: Line[]): Draft {
  const isParagraph = ({ text }: Line) => text.length > 240 || (/[.!?]$/.test(text) && text.split(/\s+/).length > 12);
  if (isParagraph(lines[0])) return { ...EMPTY_DRAFT, about: toText(lines) };
  const { rest, ...top } = readTop(lines);
  const hasJobs = rest.some((line) => readDateLine(line.text));
  return { ...EMPTY_DRAFT, ...top, [hasJobs ? "experience" : "about"]: hasJobs ? jobsToText(readJobs(toText(rest))) : toText(rest) };
}

function readSkills(lines: Line[], jobs: { title: string; company: string }[]): string[] {
  const used = new Set(jobs.flatMap(({ title, company }) => [title, company, `${title} at ${company}`]).map((text) => text.toLowerCase()));
  return lines
    .flatMap(({ text }) => (BELOW_SKILL.test(text) || used.has(text.toLowerCase()) ? [] : text.replace(LIST_OF_SKILLS, "").split(/\s*[•·|,;]\s*|\s+and\s+(?=\+\d)/)))
    .map((skill) => skill.trim())
    .filter((skill, index, all) => skill && !/^\+?\d+\s+skills?$/i.test(skill) && skill.split(/\s+/).length <= 7 && all.indexOf(skill) === index);
}

export function fromText(document: Pick<ReadDocument, "kind" | "lines">): Draft {
  const lines = cleanLines(document);
  if (!lines.length) return EMPTY_DRAFT;
  const parts: { part: Part | "top"; lines: Line[] }[] = [{ part: "top", lines: [] }];
  for (const line of lines) {
    const inline = line.text.match(/^(name|headline|location|about|summary|skills|top skills)\s*:\s+(.+)$/i);
    const part = partOf(inline ? inline[1] : line.text);
    const current = parts[parts.length - 1];
    // "Skills: SQL · Python" below a job belongs to that job, but it is still a list of skills.
    if (part && !(inline && part === "skills" && current.part === "experience")) parts.push({ part, lines: inline ? [{ text: inline[2], gap: false }] : [] });
    else current.lines.push(line);
  }
  if (parts.length === 1) return readLoose(lines);

  const linesOf = (part: Part | "top") => parts.filter((item) => item.part === part).flatMap((item) => item.lines);
  const { rest, ...top } = readTop(linesOf("top"));
  const inJobs = linesOf("experience").filter((line) => LIST_OF_SKILLS.test(line.text));
  const jobs = readJobs(toText(linesOf("experience").filter((line) => !LIST_OF_SKILLS.test(line.text))));
  const about = linesOf("about");
  return {
    ...EMPTY_DRAFT,
    name: linesOf("name")[0]?.text ?? top.name,
    headline: linesOf("headline")[0]?.text ?? top.headline,
    place: linesOf("place")[0]?.text ?? top.place,
    // Someone may paste About without its heading, followed by the parts with headings.
    about: toText(about.length ? about : rest.filter((line) => line.text.length > 60)),
    experience: jobsToText(jobs),
    education: toText(linesOf("education")),
    projects: toText(linesOf("projects")),
    skills: readSkills([...linesOf("skills"), ...inJobs], jobs).join("\n"),
    certificates: toText(linesOf("certificates")),
    contact: toText(linesOf("contact")),
  };
}
