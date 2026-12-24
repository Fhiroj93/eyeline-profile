import { findDates, LENGTH } from "./dates";
import type { School } from "./types";

/** Reads schools and degrees: "Sabarmati University / Bachelor of Science - BS, Statistics · (2023 - 2026)". */

const DEGREE = /\b(?:b\.?\s?tech|m\.?\s?tech|b\.?e|m\.?e|b\.?sc|m\.?sc|b\.?com|m\.?com|b\.?a|m\.?a|bca|mca|bba|mba|ph\.?\s?d|gnm|anm|ll\.?b|mbbs|b\.?\s?pharm|b\.?\s?ed|diploma|bachelor\S*|master\S*|associate\S*|doctor\S*|intermediate|ssc|hsc|cbse|icse|10th|12th|higher secondary|secondary|matriculation|degree|certificate)\b/i;
const EXTRA = /^(?:grade|activities and societies|activities|cgpa|gpa|percentage|skills)\b/i;
const NAME_OF_DEGREE = /^(?:bachelor|master|associate|doctor|diploma|b\.|m\.|ph)/i;

/** "Bachelor of Science - BS, Statistics" and "B.Tech in Computer Science" both name a field. */
export function fieldOf(degree: string): string {
  const plain = degree.replace(/\([^)]*\)/g, "").trim();
  const after = plain.match(/\bin\s+(.+)$/i)?.[1] ?? plain.match(/,\s*(.+)$/)?.[1] ?? plain.match(/^(?:b\.?\s?tech|m\.?\s?tech|b\.?sc|m\.?sc|b\.?com|m\.?com|b\.?a|m\.?a|b\.?e|bba|mba|bsc|msc)\.?\s+(?:-\s*)?(.+)$/i)?.[1] ?? "";
  const field = after.replace(/^[A-Z]{2,5}\b,?\s*(?=\S)/, "").replace(/[\s,;·-]+$/, "").trim();
  return field.length > 2 && field.length < 60 && !NAME_OF_DEGREE.test(field) ? field : "";
}

export function readSchools(text: string): School[] {
  const groups: { lines: string[]; dates: string; until?: number }[] = [];
  let isOpen = false;
  for (const raw of text.split("\n")) {
    const line = raw.trim();
    if (!line) {
      isOpen = false;
      continue;
    }
    const span = findDates(line).at(-1);
    const rest = (span ? `${line.slice(0, span.from)} ${line.slice(span.to)}`.replace(LENGTH, " ") : line).replace(/\(\s*\)/g, " ").replace(/^[\s·|,(–-]+|[\s·|,()–-]+$/g, "").trim();
    let group = isOpen ? groups.at(-1) : undefined;
    if (!group || (group.dates && !EXTRA.test(line))) groups.push((group = { lines: [], dates: "" }));
    isOpen = true;
    if (EXTRA.test(line)) continue;
    if (rest) group.lines.push(rest);
    if (span) {
      group.dates = span.text;
      group.until = span.end?.year ?? (span.current ? 9999 : span.start?.year);
    }
  }
  return groups
    .filter(({ lines }) => lines.length)
    .map(({ lines, dates, until }) => {
      const isDegreeFirst = lines.length > 1 && DEGREE.test(lines[0]) && !DEGREE.test(lines[1]);
      const [name, ...degree] = isDegreeFirst ? [lines[1], lines[0], ...lines.slice(2)] : lines;
      const only = degree.length ? "" : name;
      // "B.Tech in Computer Science, JNTU" on one line.
      const joined = only && DEGREE.test(only) ? only.match(/^(.*?)(?:,\s+|\s+at\s+|\s+[–|-]\s+)([^,]*(?:university|college|institute|school|academy)[^,]*.*)$/i) : null;
      const full = joined ? { name: joined[2], degree: joined[1] } : { name, degree: degree.join(", ") };
      return { ...full, field: fieldOf(full.degree || (only && DEGREE.test(only) ? only : "")), dates, until };
    });
}

export const schoolsToText = (schools: Pick<School, "name" | "degree" | "dates">[]): string => schools.map(({ name, degree, dates }) => [name, degree, dates].filter(Boolean).join("\n")).join("\n\n");
