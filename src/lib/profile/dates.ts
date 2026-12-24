/** Finds dates the way LinkedIn and people write them: "January 2022 - Present (3 years)", "Jan 2022 to Mar 2023", "2019-23". */

export interface YearMonth {
  year: number;
  /** 1 to 12, or 0 when only the year is known. */
  month: number;
}

export interface DateSpan {
  from: number;
  to: number;
  text: string;
  start?: YearMonth;
  end?: YearMonth;
  current: boolean;
}

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const MONTH = "(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\\b\\.?";
const YEAR = "(?:19|20)\\d{2}(?!\\d)";
const POINT = `(?:\\b${MONTH}[\\s,\\-–/]*(?:${YEAR}|[’'‘]\\d{2}(?!\\d))|(?<!\\d)(?:0?[1-9]|1[0-2])\\s?[/.]\\s?${YEAR}|(?<!\\d)${YEAR})`;
const NOW = "(?:present|current(?:ly)?|now|today|till\\s*(?:date|now)|to\\s*date|ongoing|heute|aujourd[’']hui|actualidad|presente|o momento|oggi|heden)\\b";
const JOIN = "\\s*(?:-|–|—|~|\\bto\\b|\\buntil\\b|\\btill\\b)\\s*";

const RANGE = new RegExp(`(?:(${POINT})|(\\b${MONTH}))${JOIN}(?:(${POINT})|(${NOW}))`, "gi");
/** "2019-23", the usual way to write college years in India. */
const SCHOOL_YEARS = new RegExp(`(?<!\\d)(${YEAR})\\s*[-–—/]\\s*(\\d{2})(?!\\d)`, "g");
const SINCE = new RegExp(`(?:\\bsince\\s+(${POINT})|(${POINT})\\s*(?:-|–|—)\\s*$)`, "gi");
const SINGLE = new RegExp(`(${POINT})`, "gi");
/** "(6 months)" or "· 3 yrs 2 mos", which LinkedIn puts behind the dates. */
export const LENGTH = /[\s·|(]*\b(?:\d+\s*(?:years?|yrs?|months?|mos?)\b\.?\s*)+\)?/gi;

function readPoint(text: string): YearMonth | undefined {
  const word = text.toLowerCase().match(/[a-z]{3}/)?.[0] ?? "";
  const numbers = text.match(/\d+/g) ?? [];
  if (!numbers.length) return undefined;
  let year = Number(numbers.at(-1));
  if (year < 100) year += year > 60 ? 1900 : 2000;
  const month = MONTHS.indexOf(word) + 1 || (numbers.length > 1 ? Number(numbers[0]) : 0);
  return { year, month };
}

export function findDates(text: string): DateSpan[] {
  const spans: DateSpan[] = [];
  const add = (match: RegExpMatchArray, start: string | undefined, end: string | undefined, current: boolean) => {
    const from = match.index ?? 0;
    const to = from + match[0].trimEnd().length;
    if (spans.some((span) => from < span.to && to > span.from)) return;
    spans.push({ from, to, text: text.slice(from, to), start: start ? readPoint(start) : undefined, end: end ? readPoint(end) : undefined, current });
  };
  for (const match of text.matchAll(RANGE)) {
    // "May – July 2023": the first month borrows the year from the second.
    const start = match[1] ?? (match[3] ? `${match[2]} ${readPoint(match[3])?.year ?? ""}` : undefined);
    if (start) add(match, start, match[3], Boolean(match[4]));
  }
  for (const match of text.matchAll(SCHOOL_YEARS)) {
    const year = Number(match[1]);
    const end = Math.floor(year / 100) * 100 + Number(match[2]);
    if (end > year && end - year <= 12) add(match, match[1], String(end), false);
  }
  for (const match of text.matchAll(SINCE)) add(match, match[1] ?? match[2], undefined, true);
  for (const match of text.matchAll(SINGLE)) add(match, undefined, match[1], false);
  return spans.sort((a, b) => a.from - b.from);
}

/** The dates of a job or a school on a line of their own, or with a short title in front. Sentences do not count. */
export function readDateLine(text: string): { span: DateSpan; rest: string } | undefined {
  const span = findDates(text).find(({ start }) => start);
  if (!span) return undefined;
  const rest = `${text.slice(0, span.from)} | ${text.slice(span.to)}`
    .replace(LENGTH, " ")
    .replace(/\(\s*\)/g, " ")
    .replace(/^[\s|,;:(·–—-]+|[\s|,;)(·–—-]+$/g, "")
    .replace(/\s*[|·]\s*[|·]\s*/g, " | ")
    .trim();
  return rest.length <= 90 && !/[.!?]\s/.test(rest) ? { span, rest } : undefined;
}

export const monthIndex = (point: YearMonth, fallback: number) => point.year * 12 + ((point.month || fallback) - 1);
