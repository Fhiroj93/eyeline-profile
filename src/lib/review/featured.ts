import { findSkills, isHardSkill } from "../skills";
import { joinWords } from "../text/words";
import type { Facts } from "./facts";
import { coveredBy } from "./role";
import type { Check } from "./types";

type Result = Pick<Check, "got" | "title" | "why" | "quotes">;

const MADE = /\b(?:built|created|made|designed|developed|launched|published|wrote|drew|filmed|organi[sz]ed|started|founded)\b[^.\n]{3,90}/i;

function link({ profile: { links } }: Facts): Result {
  const own = links.filter((item) => !/linkedin\.|lnkd\.in/i.test(item));
  if (own.length) return { got: 1, title: `People can open your work: ${own[0].replace(/^https?:\/\/(?:www\.)?|\/$/g, "")}.`, why: "Put the same link into Featured, near the top of your profile." };
  return { got: 0, title: "There is no link to your work.", why: "One page that opens without a login is worth more than ten skills in a list." };
}

function named({ profile: { projects, about, jobs } }: Facts): Result {
  if (projects.trim().length > 30) return { got: 1, title: "You have a project with a name.", why: "Add a picture and a link to it in Featured." };
  const made = [about, ...jobs.map((job) => job.text)].join("\n").match(MADE)?.[0];
  if (made) return { got: 0.55, title: "You made something, but it has no place of its own.", why: `“${made.trim()}” could be a project with a title, a picture and a link.` };
  return { got: 0, title: "No piece of work has a name.", why: "Give one thing you made a title. The ideas below fit your role." };
}

function provesRole({ profile: { projects, about, jobs }, role }: Facts): Result {
  const work = [projects, about, ...jobs.map((job) => job.text)].join("\n");
  const known = coveredBy([...role.core, ...role.extra], new Set(findSkills(work).filter(isHardSkill).map((skill) => skill.name)));
  if (known.length > 1) return { got: 1, title: `Your work shows ${joinWords(known.slice(0, 3))}.`, why: "Choose the piece that shows most of them." };
  return { got: known.length * 0.5, title: `Your work does not show yet that you can be ${/^[aeiou]/i.test(role.name) ? "an" : "a"} ${role.name}.`, why: "Say in each piece which tools you used." };
}

export function reviewFeatured(facts: Facts): Check[] {
  const check = (id: string, points: number, result: Result): Check => ({ id: `featured-${id}`, area: "featured", points, ...result });
  return [check("link", 50, link(facts)), check("named", 30, named(facts)), check("role", 20, provesRole(facts))];
}

/** Ideas that show skills the profile does not show yet come first. */
export function ideasFor({ role, shown }: Facts) {
  const news = (proves: readonly string[]) => proves.filter((name) => !shown.has(name)).length;
  return [...role.projects].sort((a, b) => news(b.proves) - news(a.proves)).slice(0, 3);
}
