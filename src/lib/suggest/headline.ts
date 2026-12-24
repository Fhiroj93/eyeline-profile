import { LIMITS } from "@/data/limits";
import { cityOf } from "../profile/places";
import type { Facts } from "../review/facts";
import { findRole } from "../review/role";
import { capitalise, withArticle } from "../text/words";

/**
 * Suggested headlines, made of pieces that the visitor can move and remove.
 * Every piece uses facts from their own text. Where a fact is missing there is a [blank], never a guess.
 */
export interface Piece {
  id: "job" | "tools" | "result" | "help" | "open" | "place" | "own";
  /** What it does for the reader. */
  label: string;
  text: string;
}

export interface HeadlineOption {
  id: string;
  name: string;
  why: string;
  pieces: Piece["id"][];
}

export const joinPieces = (pieces: readonly { text: string }[]): string => pieces.map((piece) => piece.text).join(" | ");

/** "Data Analyst Intern" to "data analyst internship", so that the words people search for stay together. */
function heldAs({ held, role }: Facts): string {
  const phrase = held && findRole(held.title, role)?.phrase;
  return phrase ? phrase.toLowerCase() : role.name;
}

const isInternship = (title: string) => /\b(?:intern|internship|trainee|apprentice)\b/i.test(title);

/** Who they are today, in one line that their own text proves. */
export function openingOf(facts: Facts): string {
  const { isStudent, school, job, held, goal, role, profile } = facts;
  const wants = goal === "internship" ? "internship" : "role";
  const isLooking = goal === "job" || goal === "internship";
  if (isStudent) {
    const student = school?.field ? `${school.field} student` : "Student";
    if (held && isInternship(held.title)) return `${student} with ${withArticle(heldAs(facts))} internship`;
    if (isLooking) return `${student}, looking for ${withArticle(role.name)} ${wants}`;
    return `${student} at ${school?.name || "[your school]"}`;
  }
  const now = profile.jobs.find((item) => item.current && item === held) ?? held ?? job;
  if (now?.current && now.title) return now.company ? `${now.title} at ${now.company}` : now.title;
  if (held && !isInternship(held.title)) return goal === "none" ? held.title : `${held.title}, ${goal === "clients" ? "taking on projects" : "looking for a new role"}`;
  if (held) return `${capitalise(role.name)} role wanted, after an internship at ${held.company || "[company]"}`;
  if (job?.title && isLooking) return `${job.title}, now looking for ${withArticle(role.name)} ${wants}`;
  if (isLooking) return `Looking for ${withArticle(role.name)} ${wants}`;
  return job?.title || capitalise(role.name);
}

/** Their own result, when it is short enough. Results that belong to this role come first. */
function resultPiece({ results, role, held }: Facts): string {
  const short = results
    .map(({ text, job }) => ({ text: text.replace(/[.\s]+$/, "").replace(/^I\s+(\p{L})/u, (_, letter: string) => letter.toUpperCase()), job }))
    .filter(({ text }) => text.length <= 72 && !/^(?:one of|it|this|they|these|those|there|during|because)\b/i.test(text));
  const fits = ({ text, job }: (typeof short)[number]) => (job && job === held ? 2 : 0) + (findRole(text, role) ? 1 : 0);
  return short.sort((a, b) => fits(b) - fits(a))[0]?.text ?? role.proof;
}

export function headlinePieces(facts: Facts): Piece[] {
  const { role, tools, say, goal, profile, isStudent, school, job } = facts;
  const city = cityOf(profile.place);
  const open: Record<typeof goal, string> = {
    job: `Open to ${role.name} roles${city ? ` in ${city}` : ""}`,
    internship: "Open to internships from [month]",
    clients: "Open to projects from [month]",
    none: "",
  };
  const place = isStudent ? (school?.name ?? "") : (job?.current && job.company) || school?.name || "";
  const pieces: Piece[] = [
    { id: "job", label: "Your job, in the words people search for", text: openingOf(facts) },
    { id: "tools", label: "What you can do", text: tools.length ? tools.slice(0, 3).map(say).join(", ") : "[two or three skills you know well]" },
    { id: "result", label: "What came out of it", text: resultPiece(facts) },
    { id: "help", label: "What you do for others", text: role.helps },
    { id: "open", label: "What you look for", text: open[goal] },
    { id: "place", label: "Where", text: place },
  ];
  return pieces.filter((piece) => piece.text);
}

export function headlineOptions(facts: Facts, pieces: readonly Piece[]): HeadlineOption[] {
  const fit = (ids: Piece["id"][]): Piece["id"][] => {
    const known = ids.filter((id) => pieces.some((piece) => piece.id === id));
    while (known.length > 1 && joinPieces(known.flatMap((id) => pieces.find((piece) => piece.id === id) ?? [])).length > LIMITS.headline) known.pop();
    return known;
  };
  return [
    { id: "job", name: "Your job first", why: "For recruiters who search by title.", pieces: fit(["job", "tools", "result"]) },
    { id: "help", name: "What you do for others", why: "For people who do not know your title.", pieces: fit(["job", "help", "tools"]) },
    facts.goal === "none" ? { id: "short", name: "Short and calm", why: "Two facts, nothing else.", pieces: fit(["job", "tools"]) } : { id: "open", name: "What you look for", why: "For the weeks in which you search.", pieces: fit(["job", "open", "tools"]) },
  ];
}
