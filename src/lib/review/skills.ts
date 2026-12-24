import { LIMITS } from "@/data/limits";
import { findSkills, skillNamed } from "../skills";
import { joinWords, numberWord } from "../text/words";
import type { Facts } from "./facts";
import { namesIn } from "./role";
import type { Check } from "./types";

type Result = Pick<Check, "got" | "title" | "why" | "quotes">;

/** shown: used in About, a job or a project, or the subject of a degree. listed: only a name. missing: adverts ask for it and the profile does not have it. */
export interface SkillState {
  name: string;
  state: "shown" | "listed" | "missing";
  isCore: boolean;
}

const orWords = (entry: string) => namesIn(entry).slice(0, 2).join(" or ");

/** Every skill of the role, and what the visitor lists beyond it. */
export function skillStates({ role, skills, shown, studied, profile, say }: Facts): SkillState[] {
  const stateOf = (name: string) => (shown.has(name) || studied.has(name) ? "shown" : "listed");
  const fromRole = [...role.core.map((entry) => ({ entry, isCore: true })), ...role.extra.map((entry) => ({ entry, isCore: false }))].map(({ entry, isCore }): SkillState => {
    const name = namesIn(entry).find((item) => shown.has(item)) ?? namesIn(entry).find((item) => skills.has(item));
    return name ? { name, state: stateOf(name), isCore } : { name: orWords(entry), state: "missing", isCore };
  });
  const names = new Set(fromRole.map(({ name }) => name));
  const own = profile.skills
    .map((skill) => skillNamed(skill)?.name ?? skill)
    .filter((name, index, all) => !names.has(name) && all.indexOf(name) === index)
    .slice(0, 12)
    .map((name): SkillState => ({ name, state: stateOf(name), isCore: false }));
  return [...fromRole, ...own].map((item) => (item.state === "missing" ? item : { ...item, name: say(item.name) }));
}

/** For a job that is not on our list we start with the visitor's own skills. That says nothing about what the job asks for. */
const isUnknown = ({ role, profile }: Facts) => role.id === "own" && role.core.every((entry) => profile.skills.some((skill) => skill.toLowerCase() === entry.toLowerCase()));

function coverage(facts: Facts): Result {
  const { role, skills } = facts;
  if (isUnknown(facts)) return { got: 0.5, title: "Compare your skills with two adverts.", why: "This job is not on our list, so we cannot know what it asks for. Add the skills that both adverts name at the top, below “Checked for”." };
  const missing = role.core.filter((entry) => !namesIn(entry).some((name) => skills.has(name)));
  const got = 1 - missing.length / role.core.length;
  if (!missing.length) return { got, title: "Your text has all skills that adverts often ask for.", why: "Now make sure that each one is also shown at work." };
  const found = role.core.length - missing.length;
  return { got, title: `Your text has ${found ? numberWord(found) : "none"} of the ${numberWord(role.core.length)} skills that adverts often ask for.`, why: `Not in your text: ${joinWords(missing.map(orWords))}. Add only what you can do.` };
}

function topThree({ role, profile }: Facts): Result {
  const top = profile.skills.slice(0, 3);
  if (!top.length) return { got: 0, title: "There are no skills in your text.", why: "LinkedIn shows your first skills on the profile, and recruiters filter by them." };
  const wanted = new Set([...role.core, ...role.extra].flatMap(namesIn));
  const names = top.map((skill) => skillNamed(skill)?.name ?? findSkills(skill)[0]?.name ?? skill);
  const fits = names.filter((name) => wanted.has(name) || role.core.some((entry) => entry.toLowerCase() === name.toLowerCase()));
  if (fits.length === top.length) return { got: 1, title: `Your first ${top.length === 1 ? "skill fits" : `${numberWord(top.length)} skills fit`} this job.`, why: `${joinWords(top)}.` };
  const others = top.filter((_, index) => !fits.includes(names[index]));
  return { got: fits.length / 3, title: `${joinWords(others)} ${others.length === 1 ? "stands" : "stand"} among your first three.`, why: "Only the first few show without a click. Put the skills of this job there." };
}

function shownAtWork({ tools, shown, say }: Facts): Result {
  const first = tools.slice(0, 5);
  if (!first.length) return { got: 0, title: "No skill of this job is shown at work.", why: "Name the tool in the line about what you made with it." };
  const used = first.filter((name) => shown.has(name));
  const unused = first.filter((name) => !shown.has(name));
  if (!unused.length) return { got: 1, title: "Your skills are shown at work.", why: "They appear in About or in a job, not only in the list." };
  return { got: used.length / first.length, title: `${joinWords(unused.map(say))} ${unused.length === 1 ? "is only a word" : "are only words"} in a list.`, why: `Say in one line what you made with ${unused.length === 1 ? "it" : "them"}. A reader believes that more than a list.` };
}

function listed({ profile }: Facts): Result {
  const count = profile.skills.length;
  if (count >= 8) return { got: 1, title: `You list ${numberWord(count)} skills.`, why: "That is enough for a search to find you." };
  return { got: count / 8, title: count ? `You list only ${numberWord(count)} ${count === 1 ? "skill" : "skills"}.` : "You list no skills.", why: `LinkedIn has room for ${LIMITS.skills}. Ten good ones are plenty.` };
}

export function reviewSkills(facts: Facts): Check[] {
  const check = (id: string, points: number, result: Result): Check => ({ id: `skills-${id}`, area: "skills", points, ...result });
  return [
    check("core", 45, coverage(facts)),
    ...(isUnknown(facts) && facts.profile.skills.length ? [] : [check("top", 25, topThree(facts))]),
    check("shown", 20, shownAtWork(facts)),
    // LinkedIn's PDF only has the three top skills, so a short list there says nothing.
    ...(facts.profile.from === "pdf" ? [] : [check("listed", 10, listed(facts))]),
  ];
}
