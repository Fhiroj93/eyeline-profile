import { describe, expect, it } from "vitest";
import { cleanText, DocumentError, readDocument, readPlainText } from "@/lib/documents/read-document";
import { readProfile, toDraft } from "@/lib/profile/read";
import { readTestPdf, STUDENT_PDF, type Draw } from "./pdf";

describe("LinkedIn's own PDF", () => {
  it("reads every part of a student's profile", async () => {
    const draft = toDraft(await readTestPdf([STUDENT_PDF]));
    expect(draft).toMatchObject({
      from: "pdf",
      name: "Rohan Mehta",
      headline: "Student at Sabarmati University | Aspiring Data Analyst | Passionate about Data | Python | SQL | Power BI",
      place: "Ahmedabad, Gujarat, India",
      about: "I am a passionate and hardworking individual looking for opportunities in the field of data analytics. I love solving problems.",
      skills: "Python\nMicrosoft Excel\nLeadership",
      certificates: "Google Data Analytics Certificate",
    });
    const profile = readProfile(draft);
    expect(profile.jobs).toEqual([
      expect.objectContaining({ title: "Data Analyst Intern", company: "Riverbend Retail", place: "Ahmedabad", current: false, start: { year: 2026, month: 1 }, end: { year: 2026, month: 6 }, text: "Worked on sales data. Made dashboards." }),
      expect.objectContaining({ title: "Event Coordinator", company: "Sabarmati University Coding Club", dates: "August 2024 - May 2025", text: "" }),
    ]);
    expect(profile.schools).toEqual([expect.objectContaining({ name: "Sabarmati University", field: "Statistics", until: 2026 })]);
    expect(profile.email).toBe("rohan.mehta@example.com");
    expect(profile.links).toEqual(["www.linkedin.com/in/rohan-mehta-example"]);
  });

  it("reads several roles at one company, wrapped lines, bullets and a second page", async () => {
    const side: Draw[] = [
      ["Contact", 22, 45, 13],
      ["www.linkedin.com/in/example", 22, 62, 10.5],
      ["(LinkedIn)", 22, 75, 10.5],
      ["Top Skills", 22, 100, 13],
      ["Search Engine Optimization", 22, 117, 10.5],
      ["(SEO)", 22, 130, 10.5],
      ["Google Ads", 22, 143, 10.5],
    ];
    const first: Draw[] = [
      ["Asha Verma", 224, 58, 26],
      ["Digital Marketing Manager at Juniper Foods", 224, 80, 12],
      ["Greater Hyderabad Area", 224, 98, 12],
      ["Summary", 224, 130, 15.75],
      ["I run paid search for food brands.", 224, 150, 10.5],
      ["Last year we cut the cost of a new customer from 410 to 265", 224, 178, 10.5],
      ["rupees.", 224, 192, 10.5],
      ["Experience", 224, 230, 15.75],
      ["Juniper Foods", 224, 252, 12],
      ["4 years 3 months", 224, 268, 10.5],
      ["Digital Marketing Manager", 224, 290, 11.5],
      ["October 2024 - Present (2 years 3 months)", 224, 305, 10.5],
      ["Hyderabad, Telangana, India", 224, 320, 10.5],
      ["• Lead a team of 4 and a yearly budget of 2 crore rupees across", 224, 342, 10.5],
      ["search and social.", 224, 356, 10.5],
      ["• Built the weekly report.", 224, 370, 10.5],
      ["Marketing Executive", 224, 400, 11.5],
      ["October 2022 - October 2024 (2 years 1 month)", 224, 415, 10.5],
      ["Page 1 of 2", 290, 770, 9],
    ];
    const second: Draw[] = [
      ["Northwind Traders Private Limited", 224, 58, 12],
      ["Marketing Intern", 224, 74, 11.5],
      ["May 2022 - July 2022 (3 months)", 224, 89, 10.5],
      ["Education", 224, 130, 15.75],
      ["Osmania University", 224, 152, 12],
      ["Bachelor of Commerce - BCom, Marketing · (2019 - 2022)", 224, 168, 10.5],
      ["Page 2 of 2", 290, 770, 9],
    ];
    const draft = toDraft(await readTestPdf([[...side, ...first], second], [612, 792]));
    const profile = readProfile(draft);
    expect(draft).toMatchObject({ name: "Asha Verma", headline: "Digital Marketing Manager at Juniper Foods", place: "Greater Hyderabad Area", skills: "Search Engine Optimization (SEO)\nGoogle Ads" });
    expect(draft.about).toBe("I run paid search for food brands.\n\nLast year we cut the cost of a new customer from 410 to 265 rupees.");
    expect(profile.jobs.map(({ title, company, current }) => [title, company, current])).toEqual([
      ["Digital Marketing Manager", "Juniper Foods", true],
      ["Marketing Executive", "Juniper Foods", false],
      ["Marketing Intern", "Northwind Traders Private Limited", false],
    ]);
    expect(profile.jobs[0].text).toBe("• Lead a team of 4 and a yearly budget of 2 crore rupees across search and social.\n• Built the weekly report.");
    expect(profile.jobs[0].place).toBe("Hyderabad, Telangana, India");
    expect(profile.schools).toEqual([expect.objectContaining({ name: "Osmania University", field: "Marketing", until: 2022 })]);
  });

  it("still reads another kind of PDF as text", async () => {
    const draft = toDraft(
      await readTestPdf([
        [
          ["Meera Iyer", 50, 50, 20],
          ["Staff Nurse", 50, 70, 11],
          ["About", 50, 100, 13],
          ["I look after patients in intensive care at a hospital with 300 beds.", 50, 118, 10],
          ["Experience", 50, 150, 13],
          ["Staff Nurse", 50, 168, 10],
          ["Lakeside Hospital", 50, 182, 10],
          ["June 2021 - Present", 50, 196, 10],
          ["Care for 6 patients in each shift.", 50, 210, 10],
        ],
      ]),
    );
    expect(draft).toMatchObject({ from: "text", name: "Meera Iyer", headline: "Staff Nurse", about: "I look after patients in intensive care at a hospital with 300 beds." });
    expect(readProfile(draft).jobs).toEqual([expect.objectContaining({ title: "Staff Nurse", company: "Lakeside Hospital", current: true, text: "Care for 6 patients in each shift." })]);
  });
});

describe("files that cannot be read", () => {
  const errorOf = (file: File) => readDocument(file).then(() => "none", (error: unknown) => (error instanceof DocumentError ? error.kind : String(error)));
  it("names the problem", async () => {
    expect(await errorOf(new File(["PK"], "cv.docx"))).toBe("word");
    expect(await errorOf(new File(["x"], "photo.png", { type: "image/png" }))).toBe("unsupported");
    expect(await errorOf(new File(["not a pdf"], "profile.pdf"))).toBe("broken");
    expect(await errorOf(new File(["  \n "], "empty.txt"))).toBe("empty");
  });
  it("cleans letters that PDFs and Word use for looks", () => {
    expect(cleanText("e\ufb03cient\u00a0work\u200b \uf0b7 one")).toBe("efficient work • one");
    expect(readPlainText("one\r\n\r\ntwo").lines.map((line) => line.y)).toEqual([0, 2]);
  });
});
