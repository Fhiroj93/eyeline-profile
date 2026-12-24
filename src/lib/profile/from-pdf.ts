import { endsEarly, type ReadDocument, type TextLine } from "../documents/read-document";
import { skillNamed } from "../skills";
import { readDateLine } from "./dates";
import { partOf, type Part } from "./headings";
import { jobsToText } from "./jobs";
import { isPlace } from "./places";
import { EMPTY_DRAFT, type Draft, type Job } from "./types";

/**
 * Reads the PDF that LinkedIn makes. It always looks the same: a dark column on the left with contact, top skills,
 * languages and certificates, and the main column with name, headline, place, summary, experience and education.
 * Sizes tell what a line is: company names are a little larger than job titles, and titles larger than the text.
 */

const FOOTER = /^page\s+\d+\s+of\s+\d+$/i;
const TOTAL = /^(?:\d+\s*(?:years?|months?)\s*)+$/i;
/** Sizes closer than this are the same size. */
const SAME = 0.3;

interface Columns {
  main: TextLine[];
  side: TextLine[];
}

/** The name is the largest text on the first page, and the main column starts where the name starts. */
function splitColumns(lines: TextLine[]): Columns & { name: TextLine } {
  const first = lines.filter((line) => line.page === 1);
  const name = first.reduce((best, line) => (line.size > best.size + SAME ? line : best), first[0]);
  const isSide = (line: TextLine) => line.x < name.x - 30;
  const inOrder = (some: TextLine[]) => [...some].sort((a, b) => a.page - b.page || a.y - b.y);
  return { name, main: inOrder(lines.filter((line) => !isSide(line))), side: inOrder(lines.filter(isSide)) };
}

/** Joins lines that only broke because the column was full. Real line breaks and empty lines stay. */
function joinText(lines: TextLine[], edge: number): string {
  let result = "";
  lines.forEach((line, index) => {
    const before = lines[index - 1] as TextLine | undefined;
    if (!before) result = line.text;
    else if (line.page === before.page && line.y - before.y > line.size * 2.05) result += `\n\n${line.text}`;
    else if (endsEarly(before, line, edge) || /^[•*-]\s/.test(line.text)) result += `\n${line.text}`;
    else result += ` ${line.text}`;
  });
  return result.trim();
}

/** Cuts a column at its headings. What stands above the first one has no part. */
function cutAtHeadings(lines: TextLine[], isHeading: (line: TextLine) => boolean): { part: Part | "top"; lines: TextLine[] }[] {
  const parts: { part: Part | "top"; lines: TextLine[] }[] = [{ part: "top", lines: [] }];
  for (const line of lines) {
    const part = isHeading(line) ? partOf(line.text) : undefined;
    if (part) parts.push({ part, lines: [] });
    else parts[parts.length - 1].lines.push(line);
  }
  return parts;
}

function readExperience(lines: TextLine[], edge: number): Job[] {
  const dated = lines.flatMap((line, index) => {
    const found = readDateLine(line.text);
    return found && !found.rest ? [{ index, span: found.span }] : [];
  });
  const headers = dated.map(({ index }, number) => {
    const limit = number ? dated[number - 1].index + 1 : 0;
    const titleSize = lines[index - 1]?.size ?? 0;
    let titleFrom = index;
    while (titleFrom > limit && index - titleFrom < 2 && Math.abs(lines[titleFrom - 1].size - titleSize) <= SAME && (titleFrom === index || lines[titleFrom].y - lines[titleFrom - 1].y < titleSize * 1.55)) titleFrom--;
    let at = titleFrom;
    while (at > limit && TOTAL.test(lines[at - 1].text)) at--;
    let companyFrom = at;
    while (companyFrom > limit && at - companyFrom < 2 && lines[companyFrom - 1].size > titleSize + SAME) companyFrom--;
    // Some exports use one size for both. Then the line above the title is the company, at least for the first job.
    if (companyFrom === at && at === titleFrom && index - titleFrom === 2) return { company: [titleFrom, titleFrom + 1], title: [titleFrom + 1, index], from: titleFrom };
    if (companyFrom === at && number === 0 && at > limit) companyFrom = limit;
    return { company: [companyFrom, at], title: [titleFrom, index], from: Math.min(companyFrom, titleFrom) };
  });

  const jobs: Job[] = [];
  const textOf = ([from, to]: number[]) => lines.slice(from, to).filter((line) => !TOTAL.test(line.text)).map((line) => line.text).join(" ");
  dated.forEach(({ index, span }, number) => {
    const { company, title } = headers[number];
    const below = lines.slice(index + 1, headers[number + 1]?.from ?? lines.length);
    const hasPlace = below.length > 0 && isPlace(below[0].text);
    jobs.push({
      title: textOf(title),
      company: textOf(company) || (jobs.at(-1)?.company ?? ""),
      dates: span.text,
      start: span.start,
      end: span.end,
      current: span.current,
      place: hasPlace ? below[0].text : "",
      text: joinText(hasPlace ? below.slice(1) : below, edge),
    });
  });
  return jobs;
}

/** School names are larger than the degree. When they are not, a school ends with its dates. */
function readEducation(lines: TextLine[]): string {
  const small = Math.min(...lines.map((line) => line.size));
  const groups: string[][] = [];
  let isOpen = false;
  let wasBig = false;
  for (const line of lines) {
    const isBig = line.size > small + SAME;
    if (!isOpen || (isBig && !wasBig)) groups.push([line.text]);
    else if (isBig === wasBig && (isBig || !/[)\d]$/.test(line.text) || !/\(/.test(line.text))) groups[groups.length - 1][groups[groups.length - 1].length - 1] += ` ${line.text}`;
    else groups[groups.length - 1].push(line.text);
    wasBig = isBig;
    isOpen = isBig || !/(?:19|20)\d{2}\)?$/.test(line.text);
  }
  return groups.map((group) => group.join("\n")).join("\n\n");
}

/** An entry of the side column can take two lines. Those stand closer together than two entries, or fill the column. */
function readList(lines: TextLine[], side: TextLine[], edge: number): string[] {
  const gapAbove = (line: TextLine) => {
    const before = side[side.indexOf(line) - 1] as TextLine | undefined;
    return before && before.page === line.page && Math.abs(before.size - line.size) <= SAME ? (line.y - before.y) / line.size : Infinity;
  };
  const gaps = side.map(gapAbove).filter((gap) => gap < 1.6);
  const tight = Math.min(...gaps) * 1.08;
  const hasTwoGaps = gaps.some((gap) => gap > tight);
  const items: string[] = [];
  lines.forEach((line, index) => {
    const before = items.at(-1);
    const both = `${before} ${line.text}`;
    const isClose = hasTwoGaps ? gapAbove(line) <= tight : index > 0 && !endsEarly(lines[index - 1], line, edge, 1);
    const goesOn = /^(?:\(|&|\p{Ll})/u.test(line.text) || (isClose && !(skillNamed(line.text) && !skillNamed(both)));
    if (before !== undefined && goesOn) items[items.length - 1] = both;
    else items.push(line.text);
  });
  return items;
}

/** Reads LinkedIn's PDF, or returns null when this is some other PDF. */
export function fromLinkedInPdf(document: ReadDocument): Draft | null {
  const lines = document.lines.filter((line) => !FOOTER.test(line.text.trim()));
  if (!lines.length) return null;
  const { name, main, side } = splitColumns(lines);
  const sideParts = cutAtHeadings(side, () => true);
  if (!sideParts.some(({ part }) => part === "contact" || part === "skills")) return null;

  const body = Math.min(...main.map((line) => line.size));
  const mainParts = cutAtHeadings(main, (line) => line.size > body + SAME && line !== name);
  const edge = Math.max(...main.filter((line) => line.size < name.size - SAME).map((line) => line.right));
  const sideEdge = Math.max(name.x - 45, ...side.map((line) => line.right));
  const linesOf = (part: Part) => [...mainParts, ...sideParts].filter((item) => item.part === part).flatMap((item) => item.lines);

  const top = (mainParts[0]?.lines ?? []).filter((line) => line !== name && !(Math.abs(line.size - name.size) <= SAME));
  const hasPlace = top.length > 0 && isPlace(top[top.length - 1].text);
  const fullName = (mainParts[0]?.lines ?? []).filter((line) => Math.abs(line.size - name.size) <= SAME).map((line) => line.text).join(" ");
  const education = linesOf("education");
  return {
    ...EMPTY_DRAFT,
    from: "pdf",
    name: fullName,
    headline: top.slice(0, hasPlace ? -1 : undefined).map((line) => line.text).join(" "),
    place: hasPlace ? top[top.length - 1].text : "",
    about: joinText(linesOf("about"), edge),
    experience: jobsToText(readExperience(linesOf("experience"), edge)),
    education: education.length ? readEducation(education) : "",
    skills: readList(linesOf("skills"), side, sideEdge).join("\n"),
    certificates: readList(linesOf("certificates"), side, sideEdge).join("\n"),
    contact: linesOf("contact")
      .map((line) => line.text)
      .join("\n"),
  };
}
