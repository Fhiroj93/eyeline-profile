import { describe, expect, it } from "vitest";
import { readPlainText } from "@/lib/documents/read-document";
import { jobsToText, readJobs } from "@/lib/profile/jobs";
import { isEmpty, readProfile, toDraft } from "@/lib/profile/read";
import { readSchools, schoolsToText } from "@/lib/profile/schools";
import { EMPTY_DRAFT } from "@/lib/profile/types";

const draftOf = (text: string) => toDraft(readPlainText(text));

/** A profile page copied with Ctrl+A: menus, buttons, counters, and every line twice. */
const COPIED_PAGE = `Skip to main content
Home
My Network
Jobs
Messaging
Notifications
Me
For Business
Background Image
Asha Verma
Asha Verma
(She/Her)
· 2nd degree connection
2nd
Digital Marketing Manager at Juniper Foods | Paid search for food brands
Juniper Foods
Osmania University
Hyderabad, Telangana, India
Contact info
1,204 followers
500+ connections
Connect
Message
More
About
About
I run paid search for food brands. Last year we cut the cost of a new customer from 410 to 265 rupees.
I run paid search for food brands. Last year we cut the cost of a new customer from 410 to 265 rupees.…see more
Top skills
Google Ads • SEO • Copywriting
Google Ads • SEO • Copywriting
Activity
1,204 followers
Asha posted this
Why we stopped bidding on our own brand name.
23 reactions
Experience
Experience
Juniper Foods logo
Digital Marketing Manager
Digital Marketing Manager
Juniper Foods · Full-time
Juniper Foods · Full-time
Oct 2024 - Present · 2 yrs 3 mos
Oct 2024 to Present · 2 yrs 3 mos
Hyderabad, Telangana, India · On-site
Hyderabad, Telangana, India · On-site
Lead a team of 4 and a yearly budget of 2 crore rupees.
Lead a team of 4 and a yearly budget of 2 crore rupees.
Skills: Google Ads · Team Leadership
Skills: Google Ads · Team Leadership
Marketing Intern
Marketing Intern
Northwind Traders · Internship
Northwind Traders · Internship
May 2022 - Jul 2022 · 3 mos
May 2022 to Jul 2022 · 3 mos
Education
Education
Osmania University
Osmania University
Bachelor of Commerce - BCom, Marketing
Bachelor of Commerce - BCom, Marketing
2019 - 2022
2019 - 2022
Skills
Skills
Google Ads
Google Ads
Digital Marketing Manager at Juniper Foods
Digital Marketing Manager at Juniper Foods
2 endorsements
Endorse
Search Engine Optimization (SEO)
Search Engine Optimization (SEO)
Show all 14 skills
Interests
Companies
Some Company
`;

describe("a copied LinkedIn page", () => {
  const draft = draftOf(COPIED_PAGE);
  const profile = readProfile(draft);
  it("keeps the person and drops the page around them", () => {
    expect(draft).toMatchObject({
      name: "Asha Verma",
      headline: "Digital Marketing Manager at Juniper Foods | Paid search for food brands",
      place: "Hyderabad, Telangana, India",
      about: "I run paid search for food brands. Last year we cut the cost of a new customer from 410 to 265 rupees.",
    });
    expect(JSON.stringify(draft)).not.toMatch(/followers|Messaging|bidding|Some Company|endorse/i);
  });
  it("reads jobs, school and skills", () => {
    expect(profile.jobs).toEqual([
      expect.objectContaining({ title: "Digital Marketing Manager", company: "Juniper Foods", current: true, place: "Hyderabad, Telangana, India", text: "Lead a team of 4 and a yearly budget of 2 crore rupees." }),
      expect.objectContaining({ title: "Marketing Intern", company: "Northwind Traders", dates: "May 2022 - Jul 2022" }),
    ]);
    expect(profile.schools).toEqual([{ name: "Osmania University", degree: "Bachelor of Commerce - BCom, Marketing", field: "Marketing", dates: "2019 - 2022", until: 2022 }]);
    expect(profile.skills).toEqual(["Google Ads", "SEO", "Copywriting", "Search Engine Optimization (SEO)", "Team Leadership"]);
  });
});

describe("pasted parts", () => {
  it("takes one short line as the headline and a paragraph as About", () => {
    expect(draftOf("Data Analyst | SQL, Power BI")).toMatchObject({ headline: "Data Analyst | SQL, Power BI", about: "" });
    expect(draftOf("I fix hospital beds and the machines around them. Since 2019 I have looked after forty rooms in two buildings, day and night.")).toMatchObject({ headline: "", about: expect.stringMatching(/^I fix hospital beds/) });
  });
  it("understands parts with their names in front", () => {
    expect(draftOf("Headline: Staff Nurse\nAbout: I work nights.\nSkills: Patient care, Triage")).toMatchObject({ headline: "Staff Nurse", about: "I work nights.", skills: "Patient care\nTriage" });
  });
  it("reads the parts of a profile in Spanish, French and German", () => {
    expect(draftOf("Contactar\nAcerca de\nHago pan.\nExperiencia\nPanadero\nHorno Sur\n2019 - 2023")).toMatchObject({ about: "Hago pan.", experience: expect.stringContaining("Horno Sur") });
    expect(draftOf("Infos\nJe fais du pain.\nFormation\nLycée Nord")).toMatchObject({ about: "Je fais du pain.", education: "Lycée Nord" });
    expect(draftOf("Berufserfahrung\nBäcker\nOfen Nord\n2019 - 2023\nKenntnisse\nBrot")).toMatchObject({ skills: "Brot" });
  });
  it("does not lose text it cannot place", () => {
    expect(draftOf("Asha Verma\nTeacher\nPune, Maharashtra, India\nI teach mathematics to grade 8.")).toMatchObject({ name: "Asha Verma", headline: "Teacher", place: "Pune, Maharashtra, India", about: "I teach mathematics to grade 8." });
  });
});

describe("jobs", () => {
  it.each([
    ["title, company, dates", "Data Analyst\nNorthwind\nJan 2022 - Present\nBuilt reports."],
    ["company first", "Northwind\nData Analyst\nJan 2022 - Present\nBuilt reports."],
    ["one line", "Data Analyst at Northwind\nJan 2022 - Present\nBuilt reports."],
    ["with the dates behind", "Data Analyst | Northwind | Jan 2022 - Present\nBuilt reports."],
    ["with the kind of work", "Data Analyst\nNorthwind · Full-time\nJan 2022 - Present · 3 yrs\nPune, Maharashtra, India · Hybrid\nBuilt reports."],
  ])("reads %s", (_, text) => {
    expect(readJobs(text)).toEqual([expect.objectContaining({ title: "Data Analyst", company: "Northwind", current: true, text: "Built reports." })]);
  });
  it("keeps jobs apart without empty lines between them", () => {
    const jobs = readJobs("Teacher\nHill School\nJun 2021 - Present\nTeach grade 8.\nTeaching Assistant\nLake School\nJun 2020 - May 2021\nHelped with labs.\nMarked 200 papers.");
    expect(jobs.map(({ title, company, text }) => [title, company, text])).toEqual([
      ["Teacher", "Hill School", "Teach grade 8."],
      ["Teaching Assistant", "Lake School", "Helped with labs.\nMarked 200 papers."],
    ]);
  });
  it("does not take a sentence with dates for a new job", () => {
    const jobs = readJobs("Teacher\nHill School\nJun 2021 - Present\nBetween 2021 and 2023 the pass rate went from 61% to 84%.\nFrom Jan 2022 to Mar 2022 I ran the science fair for 300 children in our district.");
    expect(jobs).toHaveLength(1);
    expect(jobs[0].text).toContain("science fair");
  });
  it("reads jobs without any dates", () => {
    expect(readJobs("Shop assistant at Blue Door\nI sold shoes to forty people a day and kept the stock list.\n\nDriver at Quick Post\nDrove 80 stops a day.")).toEqual([expect.objectContaining({ title: "Shop assistant", company: "Blue Door" }), expect.objectContaining({ title: "Driver", company: "Quick Post" })]);
  });
  it("gives the same jobs after writing and reading them again", () => {
    for (const text of [COPIED_PAGE, "Experience\nData Analyst Intern\nRiverbend Retail\nJan 2026 - Jun 2026\nAhmedabad\n\nEvent Coordinator\nCoding Club\nAug 2024 - May 2025"]) {
      const jobs = readProfile(draftOf(text)).jobs;
      expect(jobs.length).toBeGreaterThan(1);
      expect(readJobs(jobsToText(jobs))).toEqual(jobs);
    }
  });
});

describe("schools", () => {
  it("finds the field and the last year", () => {
    expect(readSchools("Sabarmati University\nBachelor of Science - BS, Statistics · (2023 - 2026)")).toEqual([{ name: "Sabarmati University", degree: "Bachelor of Science - BS, Statistics", field: "Statistics", dates: "2023 - 2026", until: 2026 }]);
    expect(readSchools("B.Tech in Computer Science, JNTU Hyderabad University\n2018 - 2022")).toEqual([expect.objectContaining({ name: "JNTU Hyderabad University", field: "Computer Science", until: 2022 })]);
    expect(readSchools("Hill School")).toEqual([expect.objectContaining({ name: "Hill School", field: "" })]);
  });
  it("gives the same schools after writing and reading them again", () => {
    const schools = readSchools("Osmania University\nBachelor of Commerce - BCom, Marketing\n2019 - 2022\nGrade: 8.1\n\nLake College\nHigher Secondary\n2017 - 2019");
    expect(schools).toHaveLength(2);
    expect(readSchools(schoolsToText(schools))).toEqual(schools);
  });
});

describe("strange input", () => {
  it("never fails", () => {
    const long = `${"word ".repeat(9000)}\n${"a".repeat(20000)}`;
    for (const text of ["🎉🎉🎉", "|||", "- - -", "2019", "1/2/2020 - 3/4/2021", "Experience", "Experience\n\n\nEducation", "\u0645\u0631\u062d\u0628\u0627 \u0628\u0643\u0645", "मैं पुणे में पढ़ाता हूँ", long, "<script>alert(1)</script>", "Jan 2020 - Present\n".repeat(200)]) {
      const profile = readProfile(draftOf(text));
      expect(Array.isArray(profile.jobs)).toBe(true);
    }
  });
  it("knows when there is nothing to read", () => {
    expect(isEmpty(EMPTY_DRAFT)).toBe(true);
    expect(isEmpty(draftOf("Teacher"))).toBe(false);
  });
});
