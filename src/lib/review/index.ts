import { whatTheyKnow, type Known } from "../gaze/known";
import { buildPage, type GazePage } from "../gaze/page";
import { makePath, type Rest } from "../gaze/path";
import type { Profile } from "../profile/types";
import { reviewAbout } from "./about";
import { reviewExperience } from "./experience";
import { factsOf, type Facts } from "./facts";
import { reviewFeatured } from "./featured";
import { reviewHeadline } from "./headline";
import { reviewReading } from "./reading";
import { roleOf, type RoleChoice } from "./role";
import { reviewSkills } from "./skills";
import type { AreaId, AreaReview, Check, Goal } from "./types";

export type { AreaId, AreaReview, Check, Goal, Quote } from "./types";

/** How much each part counts when we choose the first three changes. What people see first weighs more. */
const WEIGHTS: Record<AreaId, number> = { headline: 3, about: 2, experience: 2.5, skills: 2, featured: 1.2, reading: 1.5 };

const NAMES: Record<AreaId, string> = { headline: "Headline", about: "About", experience: "Experience", skills: "Skills", featured: "Featured", reading: "Reading" };

/** The first look at a profile. It only depends on the text, not on the role. */
export interface Look {
  page: GazePage;
  path: Rest[];
  known: Known[];
}

export function lookAt(profile: Profile): Look {
  const page = buildPage(profile);
  const path = makePath(page);
  return { page, path, known: whatTheyKnow(page, path) };
}

export interface Review extends Look {
  facts: Facts;
  areas: AreaReview[];
  /** The three changes that help most, the most important one first. */
  first: Check[];
}

const scoreOf = (checks: readonly Check[]) => {
  const points = checks.reduce((sum, check) => sum + check.points, 0);
  return Math.round((checks.reduce((sum, check) => sum + check.points * check.got, 0) / Math.max(1, points)) * 100);
};

export const effectOf = (check: Check): number => (1 - check.got) * check.points * WEIGHTS[check.area];

/** At most two from one part, so that the list does not only talk about the headline. */
function firstChanges(checks: readonly Check[]): Check[] {
  const result: Check[] = [];
  for (const check of [...checks].filter((item) => item.got < 0.9).sort((a, b) => effectOf(b) - effectOf(a))) {
    if (result.length < 3 && result.filter((item) => item.area === check.area).length < 2) result.push(check);
  }
  return result;
}

export function reviewProfile(profile: Profile, choice: RoleChoice, goal: Goal, now: Date, look = lookAt(profile)): Review {
  const facts = factsOf(profile, roleOf(choice), goal, now);
  const checks: Record<AreaId, Check[]> = {
    headline: reviewHeadline(facts),
    about: reviewAbout(facts),
    experience: reviewExperience(facts),
    skills: reviewSkills(facts),
    featured: reviewFeatured(facts),
    reading: reviewReading(facts, look.known),
  };
  const areas = (Object.keys(checks) as AreaId[]).map((id) => ({ id, name: NAMES[id], score: scoreOf(checks[id]), checks: checks[id] }));
  return { ...look, facts, areas, first: firstChanges(areas.flatMap((area) => area.checks)) };
}
