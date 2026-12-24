import type { RolePack } from "@/data/roles";
import { monthIndex } from "../profile/dates";
import type { Job, Profile, School } from "../profile/types";
import { findSkills, isHardSkill, skillNamed, type Skill } from "../skills";
import { detectLanguage } from "../text/language";
import { capitalise, findNumbers, sentencesOf } from "../text/words";
import { coveredBy, findRole, isTitle } from "./role";
import type { Goal } from "./types";

/** Everything the checks and the suggested texts need to know, read from the visitor's own words. */
export interface Facts {
  profile: Profile;
  role: RolePack;
  goal: Goal;
  /** "English", or what the text seems to be written in. */
  language: string;
  /** The job they have now, or the last one. */
  job?: Job;
  isStudent: boolean;
  school?: School;
  /** A job title they really had that names the role, now or before. */
  held?: Job;
  /** Skills anywhere in the profile, as names from src/data/skills.ts. */
  skills: Set<string>;
  /** Skills that appear in About, a job or a project, so a reader sees them at work. */
  shown: Set<string>;
  /** Skills that are the subject of a degree. A statistics student has statistics, even if no line of work names it. */
  studied: Set<string>;
  /** Skills of this role that the visitor has. The ones a reader sees at work come first, then the most asked for. */
  tools: string[];
  /** The name of a skill the way this person would write it. */
  say: (skill: string) => string;
  /** Sentences of their own that have a number in them. */
  results: { text: string; job?: Job }[];
}

const LONG_AGO = 24;

/** "Microsoft Excel" is Excel, but "Intensive care" does not become "Critical care", because those are not their words. */
function ownWords(hits: readonly { name: string; written: string }[]): (skill: string) => string {
  const written = new Map(hits.toReversed().map((hit) => [hit.name, hit.written]));
  return (skill) => {
    const own = written.get(skill)?.toLowerCase() ?? "";
    const isSame = skill.toLowerCase().includes(own) || (skill.toLowerCase().match(/[\p{L}\d+#]+/gu) ?? []).every((word) => own.includes(word));
    return isSame ? skill : capitalise(written.get(skill) ?? skill);
  };
}

export function factsOf(profile: Profile, role: RolePack, goal: Goal, now: Date): Facts {
  const { jobs, schools, headline, about, projects } = profile;
  const today = now.getFullYear() * 12 + now.getMonth();
  const job = jobs.find((item) => item.current) ?? jobs[0];
  const lastYear = Math.max(0, ...schools.map((school) => school.until ?? 0));
  const isIntern = !job?.current || /\b(?:intern|internship|trainee|volunteer|coordinator|member|ambassador)\b/i.test(job.title);
  const isStudent = isIntern && (/\bstudent\b|\bstudying\b|\bundergraduate\b|\bpursuing\b|\bfresher\b|\bfinal[- ]year\b/i.test(headline) || lastYear >= now.getFullYear());

  const work = [about, projects, ...jobs.map((item) => item.text)].join("\n");
  const hardSkills = (text: string) => findSkills(text).filter(isHardSkill);
  const listed = profile.skills.flatMap((skill) => (skillNamed(skill) ? { ...(skillNamed(skill) as Skill), written: skill } : (findSkills(skill)[0] ?? []))).filter(isHardSkill);
  const atWork = hardSkills(work);
  const shown = new Set(atWork.map((skill) => skill.name));
  const everywhere = [...listed, ...hardSkills([headline, ...jobs.map((item) => item.title)].join("\n")), ...atWork, ...hardSkills(profile.certificates)];
  const named = new Set(everywhere.map((skill) => skill.name));
  // A list in someone's own words also counts: a role that is not on our list has skills that we do not know.
  for (const entry of role.id === "own" ? role.core : []) if ([headline, work, ...profile.skills].some((text) => text.toLowerCase().includes(entry.toLowerCase()))) named.add(entry);

  const studied = new Set(hardSkills(schools.map((item) => `${item.degree}\n${item.field}`).join("\n")).map((skill) => skill.name));

  const isRecent = (item: Job) => item.current || !item.end || today - monthIndex(item.end, 12) <= LONG_AGO;
  const held = jobs.find((item) => isRecent(item) && isTitle(item.title) && findRole(item.title, role)?.isTitle);
  const withNumber = (text: string, source?: Job) => sentencesOf(text).filter((sentence) => findNumbers(sentence).length > 0).map((sentence) => ({ text: sentence.replace(/^[•*▪◦–-]\s*/, ""), job: source }));

  return {
    profile,
    role,
    goal,
    language: detectLanguage([headline, about, ...jobs.map((item) => item.text)].join("\n")),
    job,
    isStudent,
    school: schools[0],
    held,
    skills: new Set([...named, ...studied]),
    shown,
    studied,
    tools: [...new Set(coveredBy([...role.core, ...role.extra], named))].sort((a, b) => Number(shown.has(b)) - Number(shown.has(a))),
    say: ownWords(everywhere),
    results: [...jobs.flatMap((item) => withNumber(item.text, item)), ...withNumber(about), ...withNumber(projects)],
  };
}
