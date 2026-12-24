import { describe, expect, it, vi } from "vitest";
import { SAMPLE } from "@/data/sample";
import { generateJson } from "@/lib/ai/client";
import type { AiConfig } from "@/lib/ai/types";
import { profileText, writeHeadlines } from "@/lib/assistant/ask";
import { honestAbout, honestHeadline, withoutInventions } from "@/lib/assistant/guard";
import { readProfile } from "@/lib/profile/read";
import { factsOf } from "@/lib/review/facts";
import { firstChoice, roleOf } from "@/lib/review/role";
import { EMPTY, readSaved } from "@/lib/session/store";

vi.mock("@/lib/ai/client", () => ({ generateJson: vi.fn() }));

const factsFrom = (draft: Partial<typeof SAMPLE>) => {
  const profile = readProfile({ ...SAMPLE, ...draft });
  return factsOf(profile, roleOf(firstChoice(profile)), "job", new Date(2026, 11, 24));
};
const student = factsFrom({ about: `${SAMPLE.about}\nWrite to rohan.mehta@example.com.` });
const text = profileText(student);

describe("what the model gets", () => {
  it("has the work, but no name and no address", () => {
    expect(text).toContain("sales data of 14 shops");
    expect(text).not.toMatch(/Rohan|Mehta|example\.com/i);
  });
});

describe("the check for invented facts", () => {
  it("keeps numbers from the profile and blanks the others", () => {
    expect(withoutInventions("I looked at the sales of 14 shops and saved 30%", text)).toBe("I looked at the sales of 14 shops and saved [number]%");
  });
  it("drops versions with a tool or a name that is not there", () => {
    expect(withoutInventions("Data analyst | SQL, Tableau", text, "data analyst")).toBeNull();
    expect(withoutInventions("I built dashboards at Northwind", text)).toBeNull();
    expect(withoutInventions("Data analyst | SQL, Power BI | I found 3 shops without milk at Riverbend Retail", text, "data analyst")).not.toBeNull();
  });
  it("allows blanks", () => {
    expect(withoutInventions("I cut [number] hours with [name of the tool]", text)).toBe("I cut [number] hours with [name of the tool]");
  });
});

describe("a title that is not theirs yet", () => {
  it("becomes a wish in About", () => {
    expect(honestAbout("I am a data analyst based in Ahmedabad. I work as a junior Data Analyst.", student)).toBe("I want to work as a data analyst based in Ahmedabad. I want to work as a junior Data Analyst.");
    for (const fine of ["I am a data analyst intern at Riverbend Retail.", "I am a student and want to work as a data analyst.", "I am a statistics student."]) expect(honestAbout(fine, student)).toBe(fine);
  });
  it("gives a headline the opening that the profile proves", () => {
    expect(honestHeadline("Data Analyst | Python, SQL | [what changed]", student)).toBe("Statistics student with a data analyst internship | Python, SQL");
    expect(honestHeadline("Data analyst intern | SQL | Made dashboards for [number] managers", student)).toBe("Data analyst intern | SQL | Made dashboards for [number] managers");
  });
  it("stays when the profile says it, also for a job that is not on our list", () => {
    const analyst = factsFrom({ headline: "Data Analyst at Kitefin", experience: "", education: "" });
    expect(honestAbout("I am a data analyst at Kitefin.", analyst)).toBe("I am a data analyst at Kitefin.");
    expect(honestHeadline("Data Analyst | SQL", analyst)).toBe("Data Analyst | SQL");
    const chef = factsFrom({ headline: "Hardworking and creative", about: "", experience: "Head Chef\nBlue Door\nJan 2024 - Present", education: "", skills: "Pastry" });
    expect(honestAbout("I am a head chef.", chef)).toBe("I am a head chef.");
  });
  it("is checked in every answer of the model", async () => {
    vi.mocked(generateJson).mockResolvedValue({ data: { versions: [{ idea: "Job first.", text: "Data Analyst | Excel | [number]" }, { idea: "Tool", text: "Data Analyst | Tableau" }, { idea: "Same", text: "Data Analyst | Excel" }] } } as never);
    const answer = await writeHeadlines({} as AiConfig, student, { signal: new AbortController().signal, onFound: () => {} });
    expect(answer).toEqual({ found: [{ idea: "Job first", text: "Statistics student with a data analyst internship | Excel" }], invented: 1 });
  });
});

describe("the saved session", () => {
  it("reads what it wrote", () => {
    const session = { ...EMPTY, draft: SAMPLE, goal: "none" as const, blanks: { "[month]": "March" }, isSample: true };
    expect(readSaved(JSON.stringify(session))).toEqual({ ...session, choice: null });
  });
  it("survives nonsense", () => {
    for (const json of [null, "", "{", "[]", "{}", '{"draft":5}', '{"draft":null}']) expect(readSaved(json)).toBeNull();
    expect(readSaved('{"draft":{"name":7,"about":"x"},"goal":"rule the world","blanks":{"a":1}}')).toMatchObject({ draft: { name: "", about: "x", from: "text" }, goal: "job", blanks: {} });
  });
});
