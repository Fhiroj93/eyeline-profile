import { ownRole, roleById, ROLES, type RolePack } from "@/data/roles";
import type { Profile } from "../profile/types";
import { findSkills } from "../skills";
import { findPhrase, ROLE_WORDS } from "../text/words";

/** The job the visitor wants to be found for. Either one of ours, or their own title and skills. */
export interface RoleChoice {
  id: string;
  /** Only for a role that is not on our list. */
  title?: string;
  skills?: string;
}

/** "data analyst" is a job title, "data analytics" is only a field. */
export const isTitle = (phrase: string) => ROLE_WORDS.test(phrase);

/** The first phrase of a role in a text, job titles before fields. */
export function findRole(text: string, role: RolePack): { phrase: string; index: number; isTitle: boolean } | undefined {
  const hits = role.titles.flatMap((phrase) => {
    const index = findPhrase(text, phrase);
    return index === -1 ? [] : [{ phrase: text.slice(index, index + phrase.length), index, isTitle: isTitle(phrase) }];
  });
  return hits.sort((a, b) => Number(b.isTitle) - Number(a.isTitle) || a.index - b.index || b.phrase.length - a.phrase.length)[0];
}

/** Which of these skills are in the text? "Power BI|Tableau" asks for one of them. */
export const namesIn = (entry: string) => entry.split("|");
export function coveredBy(entries: readonly string[], found: ReadonlySet<string>): string[] {
  return entries.flatMap((entry) => namesIn(entry).find((name) => found.has(name)) ?? []);
}

/** Guesses the role from headline, job titles and skills. Undefined when nothing on our list fits. */
export function guessRole(profile: Profile): RolePack | undefined {
  const { headline, jobs, about, skills } = profile;
  const everything = [headline, about, skills.join(", "), profile.projects, ...jobs.map((job) => `${job.title}\n${job.text}`)].join("\n");
  const found = new Set(findSkills(everything).map((skill) => skill.name));
  const rated = ROLES.map((role) => {
    const points = (text: string, title: number, field: number) => {
      const hit = findRole(text, role);
      return hit ? (hit.isTitle ? title : field) : 0;
    };
    const work = jobs.slice(0, 3).reduce((sum, job, index) => sum + points(job.title, job.current || !index ? 5 : 3, 2), 0);
    const known = coveredBy(role.core, found).length + coveredBy(role.extra, found).length * 0.5;
    return { role, score: points(headline, 7, 4) + work + points(about, 2, 1) + known };
  });
  const best = rated.reduce((a, b) => (b.score > a.score ? b : a));
  return best.score >= 4 ? best.role : undefined;
}

/** The part of a headline that names a job: "Head Chef at Blue Door | Pastry" gives "Head Chef". */
function titleIn(headline: string): string {
  const part = headline.split(/\s*[|·•,]\s*/).find((item) => ROLE_WORDS.test(item)) ?? "";
  return part.replace(/\s+(?:at|@|in|with|for)\s+.*$/i, "").trim();
}

/** What we start with: a role from our list, or the visitor's own title and skills. */
export function firstChoice(profile: Profile): RoleChoice {
  const role = guessRole(profile);
  if (role) return { id: role.id };
  return { id: "own", title: titleIn(profile.headline) || profile.jobs[0]?.title || "", skills: profile.skills.slice(0, 8).join(", ") };
}

export const roleOf = (choice: RoleChoice): RolePack => roleById(choice.id) ?? ownRole(choice.title ?? "", choice.skills ?? "");
