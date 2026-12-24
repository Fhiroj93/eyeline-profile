import { describe, expect, it } from "vitest";
import { ROLES } from "@/data/roles";
import { SAMPLE } from "@/data/sample";
import { findEmptyWords } from "@/data/empty-words";
import { LIMITS } from "@/data/limits";
import { toMarkdown } from "@/lib/export/markdown";
import { readProfile } from "@/lib/profile/read";
import { EMPTY_DRAFT, type Draft } from "@/lib/profile/types";
import { reviewProfile, type AreaId, type Goal } from "@/lib/review";
import { noteFor } from "@/lib/review/experience";
import { firstChoice, guessRole } from "@/lib/review/role";
import { skillStates } from "@/lib/review/skills";
import { SKILLS } from "@/lib/skills";
import { paragraphsToText, suggestAbout } from "@/lib/suggest/about";
import { countBlanks, fillBlanks, splitBlanks } from "@/lib/suggest/blanks";
import { headlineOptions, headlinePieces, joinPieces } from "@/lib/suggest/headline";

const NOW = new Date(2026, 11, 24);
const draft = (parts: Partial<Draft>): Draft => ({ ...EMPTY_DRAFT, ...parts });
const review = (parts: Partial<Draft>, goal: Goal = "job", id?: string) => {
  const profile = readProfile(draft(parts));
  return reviewProfile(profile, id ? { id } : firstChoice(profile), goal, NOW);
};
const scoresOf = (result: ReturnType<typeof review>) => Object.fromEntries(result.areas.map((area) => [area.id, area.score])) as Record<AreaId, number>;

const NURSE = draft({
  name: "Meera Iyer",
  headline: "Staff Nurse at Lakeside Hospital | Patient care in a 24-bed ICU | BLS and ACLS",
  place: "Kochi, Kerala, India",
  about:
    "I am a staff nurse in an intensive care unit with 24 beds. On a normal shift I look after 2 patients on ventilators, give medicines and explain to families what the machines do.\n\nIn 2025 I changed how we hand over patients between shifts. We went from paper to a list of 9 points, and the number of missed medicines fell from 11 a month to 3. The list is now used on all four wards.\n\nI have a nursing registration in Kerala and I train new nurses in infection control.\n\nI am open to senior nursing roles in Kerala. Send me a message here.",
  experience: "Staff Nurse\nat Lakeside Hospital\nJune 2021 - Present\nKochi, Kerala, India\nCare for 2 ventilated patients in each shift and check vital signs every 15 minutes.\nTrained 14 new nurses in infection control.\n\nNursing Intern\nat City Clinic\nJanuary 2021 - May 2021\nMeasured vital signs of 30 patients a day and kept their records.",
  education: "Kerala University of Health Sciences\nBachelor of Science in Nursing\n2017 - 2021",
  skills: "Patient care\nVital signs\nInfection control\nMedication administration\nNursing registration\nBLS and ACLS\nIntensive care\nWound care",
  contact: "https://meera-iyer.example.org/talks",
});

describe("role packs", () => {
  it("only use skills that the skill finder knows", () => {
    const names = new Set(SKILLS.map((skill) => skill.name));
    const unknown = ROLES.flatMap((role) => [...role.core, ...role.extra, ...role.projects.flatMap((project) => project.proves)].flatMap((entry) => entry.split("|")).filter((name) => !names.has(name)).map((name) => `${role.id}: ${name}`));
    expect(unknown).toEqual([]);
  });
  it("have blanks instead of facts in their example lines", () => {
    for (const role of ROLES) for (const line of [...role.lines, role.helps, role.proof]) expect(countBlanks(line), `${role.id}: ${line}`).toBeGreaterThan(0);
  });
});

describe("the role", () => {
  it.each([
    ["Student | Aspiring Data Analyst | SQL", "data"],
    ["Frontend Developer @ Bright Labs", "frontend"],
    ["Staff Nurse at Lakeside Hospital", "nursing"],
    ["UI/UX Designer", "design"],
    ["Business Development Executive at Quick Post", "sales"],
    ["Mathematics Teacher at Hill School", "teaching"],
  ])("reads %s", (headline, id) => {
    expect(guessRole(readProfile(draft({ headline })))?.id).toBe(id);
  });
  it("takes the visitor's own title when it is not on the list", () => {
    const profile = readProfile(draft({ headline: "Head Chef at Blue Door | Pastry", skills: "Pastry\nMenu planning" }));
    expect(firstChoice(profile)).toEqual({ id: "own", title: "Head Chef", skills: "Pastry, Menu planning" });
    const result = reviewProfile(profile, firstChoice(profile), "job", NOW);
    expect(result.facts.role.name).toBe("Head Chef");
    expect(result.areas[0].checks[0].got).toBe(1);
    // Their own list says nothing about what the job asks for.
    const skills = result.areas.find((area) => area.id === "skills")?.checks.find((check) => check.id === "skills-core");
    expect(skills).toMatchObject({ got: 0.5, title: "Compare your skills with two adverts." });
  });
});

describe("software engineers", () => {
  const roleFrom = (skills: string, about = "") => firstChoice(readProfile(draft({ headline: "Software Engineer at Kitefin", skills, about }))).id;
  it("lets the skills say which end of the page they build", () => {
    expect(roleFrom("React, TypeScript, CSS, Node.js", "I build payment pages with React.")).toBe("frontend");
    expect(roleFrom("Java, Spring Boot, PostgreSQL, Docker")).toBe("backend");
    expect(roleFrom("")).toBe("backend");
  });
});

describe("scores", () => {
  const student = review(SAMPLE);
  const nurse = review(NURSE);
  it("tells a strong profile from a weak one in every part", () => {
    const weak = scoresOf(student);
    const strong = scoresOf(nurse);
    // A weak text can still be easy to read.
    for (const id of Object.keys(weak) as AreaId[]) expect(strong[id], id).toBeGreaterThan(id === "reading" ? weak[id] - 1 : weak[id]);
    expect(Math.min(...Object.values(strong))).toBeGreaterThan(60);
    expect(weak.headline).toBeLessThan(75);
  });
  it("stays between 0 and 100 and names three changes at most", () => {
    for (const result of [student, nurse, review({ headline: "Teacher" }), review({ about: "!!!" }), review({ skills: "Yoga" }), review(EMPTY_DRAFT)]) {
      for (const { score, checks } of result.areas) {
        expect(score).toBeGreaterThanOrEqual(0);
        expect(score).toBeLessThanOrEqual(100);
        for (const check of checks) expect(check.got >= 0 && check.got <= 1 && check.title.length > 0 && check.why.length > 0).toBe(true);
      }
      expect(result.first.length).toBeLessThanOrEqual(3);
    }
    expect(student.first).toHaveLength(3);
  });
  it("quotes the visitor's words exactly", () => {
    const text = JSON.stringify(Object.values(SAMPLE)).replace(/\\n/g, " ");
    for (const { checks } of student.areas) for (const check of checks) for (const quote of check.quotes ?? []) expect(text).toContain(quote.text);
  });
  it("sorts skills into shown, listed and missing", () => {
    const states = Object.fromEntries(skillStates(student.facts).map(({ name, state }) => [name, state]));
    expect(states).toMatchObject({ SQL: "listed", Excel: "listed", Python: "listed", pandas: "missing" });
  });
  it("sees the subject of a degree, but does not call it a tool", () => {
    const { facts } = student;
    expect(facts.profile.schools[0].field).toBe("Statistics");
    expect(skillStates(facts).find(({ name }) => name === "Statistics")?.state).toBe("shown");
    expect(facts.tools).not.toContain("Statistics");
  });
  it("never says that a skill is missing when its name stands in the text", () => {
    const text = Object.values(SAMPLE).join("\n").toLowerCase();
    for (const { name } of skillStates(student.facts).filter(({ state }) => state === "missing")) for (const word of name.split(" or ")) expect(text).not.toContain(word.toLowerCase());
  });
  it("does not blame a short skill list on LinkedIn's PDF", () => {
    const ids = (from: Draft["from"]) => review({ ...SAMPLE, from }).areas.find((area) => area.id === "skills")?.checks.map((check) => check.id);
    expect(ids("pdf")).not.toContain("skills-listed");
    expect(ids("text")).toContain("skills-listed");
  });
});

describe("notes for one job", () => {
  const { facts } = review(SAMPLE);
  const [intern, club] = facts.profile.jobs;
  it("takes example lines from the title of that job, not from the job they look for", () => {
    expect(noteFor(intern, facts)).toMatchObject({ kind: "data analyst", examples: facts.role.lines });
    const other = noteFor(club, facts);
    expect(other.kind).toBeUndefined();
    expect(other.examples.join(" ")).not.toContain("dashboards");
    expect(other.strong).toEqual(["Organised 6 workshops for 240 students."]);
  });
});

describe("skills in their own words", () => {
  it("keeps the visitor's name for a skill, and shortens only what stays the same", () => {
    const { facts } = review({ headline: "Staff Nurse", skills: "Intensive care\nMicrosoft Excel", about: "I wrote the plan in reactjs." });
    expect(facts.skills.has("Critical care")).toBe(true);
    expect([facts.say("Critical care"), facts.say("Excel"), facts.say("React"), facts.say("Docker")]).toEqual(["Intensive care", "Excel", "React", "Docker"]);
    expect(skillStates(facts).map(({ name }) => name)).toContain("Intensive care");
  });
});

describe("short forms", () => {
  const shortOf = (about: string) => review({ headline: "Data analyst", about }).areas.find((area) => area.id === "reading")?.checks.find((check) => check.id === "reading-short");
  it("asks about letters that only insiders know, not about names of tools", () => {
    expect(shortOf("I built reports in Power BI for the sales team every week.")?.got).toBe(1);
    expect(shortOf("I ran the TQRM review for the sales team every week.")?.title).toBe("Would everyone know TQRM?");
  });
});

describe("empty words", () => {
  it("finds the longest phrase and leaves honest sentences alone", () => {
    expect(findEmptyWords("Passionate about Data and a quick learner").map((word) => word.text)).toEqual(["Passionate about", "quick learner"]);
    expect(findEmptyWords("I solved 14 problems with a dynamic array in Hyderabad")).toHaveLength(1);
    expect(findEmptyWords("I teach mathematics to 40 children.")).toEqual([]);
  });
});

describe("suggested texts", () => {
  const cases: [string, Partial<Draft>][] = [
    ["student", SAMPLE],
    ["nurse", NURSE],
    ["only a headline", { headline: "Teacher" }],
    ["nothing but skills", { skills: "SQL\nPython" }],
    ["chef", { headline: "Head Chef at Blue Door", experience: "Head Chef\nat Blue Door\n2019 - Present\nCook for 90 guests an evening." }],
  ];
  const goals: Goal[] = ["job", "internship", "clients", "none"];

  it.each(cases)("fit into LinkedIn's limits for a %s", (_, parts) => {
    for (const goal of goals) {
      const { facts } = review(parts, goal);
      const pieces = headlinePieces(facts);
      const options = headlineOptions(facts, pieces);
      expect(options).toHaveLength(3);
      for (const option of options) {
        const text = joinPieces(option.pieces.flatMap((id) => pieces.find((piece) => piece.id === id) ?? []));
        expect(text.length).toBeGreaterThan(8);
        expect(text.length).toBeLessThanOrEqual(LIMITS.headline);
        expect(findEmptyWords(text)).toEqual([]);
      }
      expect(paragraphsToText(suggestAbout(facts)).length).toBeLessThan(LIMITS.about);
    }
  });

  it.each(cases)("never invent a number, a name or a tool for a %s", (_, parts) => {
    for (const goal of goals) {
      const { facts } = review(parts, goal);
      const own = JSON.stringify(Object.values(parts)).toLowerCase();
      const known = `${own} ${facts.role.name} ${facts.role.helps} linkedin i open role taking looking`.toLowerCase();
      const texts = [...headlinePieces(facts).map((piece) => piece.text), ...suggestAbout(facts).map((paragraph) => paragraph.text)].map((text) => text.replace(/\[[^\]]*\]/g, ""));
      for (const text of texts) {
        for (const number of text.match(/\d+/g) ?? []) expect(own, text).toContain(number);
        for (const name of text.match(/(?<=[^\s.:|]\s)\p{Lu}[\p{L}\d]+/gu) ?? []) expect(known, `${name} in: ${text}`).toContain(name.toLowerCase());
      }
    }
  });

  it("puts the visitor's own facts in", () => {
    const { facts } = review(SAMPLE);
    const pieces = headlinePieces(facts);
    const about = paragraphsToText(suggestAbout(facts));
    expect(pieces[0].text).toBe("Statistics student with a data analyst internship");
    expect(about).toContain("Sabarmati University");
    expect(about).toContain("rohan.mehta@example.com");
    expect(about).toContain("3 shops ran out of milk");
  });

  it("gives a better score than the old headline", () => {
    const before = scoresOf(review(SAMPLE)).headline;
    const { facts } = review(SAMPLE);
    const pieces = headlinePieces(facts);
    for (const option of headlineOptions(facts, pieces)) {
      const headline = joinPieces(option.pieces.flatMap((id) => pieces.find((piece) => piece.id === id) ?? []));
      expect(scoresOf(review({ ...SAMPLE, headline }, "job", "data")).headline, headline).toBeGreaterThan(before);
    }
  });

  it("lets the visitor fill the blanks", () => {
    expect(splitBlanks("I turn [data] into [what]")).toEqual(["I turn ", { name: "data", key: "data" }, " into ", { name: "what", key: "what" }]);
    expect(fillBlanks("From [month] on, in [month]", { month: "May" })).toBe("From May on, in May");
    expect(fillBlanks("[number] of [number]", { "line-0": "3" }, "line")).toBe("3 of [number]");
  });

  it("exports everything as Markdown", () => {
    const text = toMarkdown(review(SAMPLE));
    expect(text).toMatch(/^# What a recruiter sees first: Rohan Mehta/);
    for (const name of ["Headline", "About", "Experience", "Skills", "Featured", "Reading"]) expect(text).toMatch(new RegExp(`^## ${name}: \\d+ of 100$`, "m"));
    expect(text).not.toMatch(/undefined|NaN|\n{3,}/);
  });
});
