import { PEOPLE_ROLES } from "./people";
import { TECH_ROLES } from "./tech";
import type { RolePack } from "./types";

export type { ProjectIdea, RolePack } from "./types";

/** Every role the site knows. To add one, copy a block in tech.ts or people.ts and change it. A test checks the skill names. */
export const ROLES: readonly RolePack[] = [...TECH_ROLES, ...PEOPLE_ROLES];

export const roleById = (id: string): RolePack | undefined => ROLES.find((role) => role.id === id);

/** A role that is not on the list, from the title and the skills a visitor types. */
export function ownRole(title: string, skills: string): RolePack {
  const name = title.trim() || "[your role]";
  return {
    id: "own",
    name,
    titles: title.trim() ? [title.trim().toLowerCase().replace(/[-/]/g, " ")] : [],
    core: skills
      .split(/[,;\n]/)
      .map((skill) => skill.trim())
      .filter(Boolean)
      .slice(0, 12),
    extra: [],
    helps: "I help [who] to [do what]",
    lines: ["[Did what] for [whom] with [what]. [What changed, with a number]."],
    proof: "[one result, with a number]",
    featured: ["One piece of work that people can open without a login", "A page about one result: the problem, what you did, what changed", "A recommendation from someone you worked with"],
    projects: [
      { title: "One problem near you", build: "Find a person or a small business with a problem from your field. Solve it, write down how, and ask for one sentence about it.", proves: [], time: "two weekends" },
      { title: "Before and after", build: "Take something old from your field, improve it and show both versions with your reasons.", proves: [], time: "one weekend" },
      { title: "Explain it to a friend", build: "Write one page about the hardest thing you know, for someone from another field.", proves: [], time: "two evenings" },
    ],
  };
}
