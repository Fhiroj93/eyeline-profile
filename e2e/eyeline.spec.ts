import { readFile } from "node:fs/promises";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { makePdf, STUDENT_PDF } from "../tests/student-pdf";

const openSample = async (page: Page) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Try a sample" }).click();
  await expect(page.locator("#studio-now")).toContainText("Rohan");
};

test("a pasted profile gets its light, its notes and a better headline", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Paste my text" }).filter({ visible: true }).click();
  await page.getByLabel("Headline", { exact: true }).fill("Aspiring frontend developer | Passionate about code");
  await page.getByLabel("About", { exact: true }).fill("I build small websites with React. Last month I rebuilt the page of a bakery, and 200 people ordered bread there.");
  await page.getByLabel("Experience", { exact: true }).fill("Web Intern\nat Blue Door\nJan 2026 - Mar 2026\nWorked on the website.");
  await page.getByLabel("Skills", { exact: true }).fill("React, CSS, Teamwork");
  await page.getByRole("button", { name: "Look at it" }).click();

  // The light runs for some seconds. Then the result is there.
  await expect(page.locator(".result-number")).toContainText(/\d+ words got the light/);
  await expect(page.getByLabel("The job you want to be found for")).toHaveValue("frontend");
  const headline = page.locator("#part-headline");
  await expect(headline).toContainText("say nothing");
  await expect(headline.locator(".quote").first()).toContainText("Aspiring");

  // Fill one gap, and take the new headline.
  await headline.getByRole("button", { name: "What you do for others", exact: true }).click();
  await headline.getByRole("textbox").first().fill("shop pages");
  await headline.getByRole("button", { name: "Use it and look again" }).click();
  await expect(headline.locator(".now blockquote").first()).toContainText("shop pages");

  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Save as a text file" }).click()]);
  expect(await readFile(await download.path(), "utf8")).toMatch(/^# What a recruiter sees first/);

  // A reload does not lose the text.
  await page.reload();
  await expect(page.locator("#part-headline .now blockquote").first()).toContainText("shop pages");
});

test("LinkedIn's PDF opens, and other files get a helpful answer", async ({ page }) => {
  await page.goto("/");
  const choose = async (name: string, content: string | Uint8Array) => page.locator("input[type=file]").setInputFiles({ name, mimeType: "application/octet-stream", buffer: Buffer.from(content) });
  // Next.js has an alert of its own on every page.
  const answer = page.getByRole("main").getByRole("alert");
  await choose("cv.docx", "PK");
  await expect(answer).toContainText("Word file");
  await choose("profile.pdf", "%PDF-1.7 and then nothing that a reader knows");
  await expect(answer).toContainText("could not be opened");

  const profile = await makePdf([STUDENT_PDF]);
  await choose("Profile.pdf", profile);
  await expect(page.locator("#studio-now")).toBeVisible();
  await expect(page.locator("#part-headline .now blockquote").first()).toContainText("Student at Sabarmati University");
  await expect(page.getByRole("heading", { name: "Data Analyst Intern Riverbend Retail" })).toBeVisible();

  await page.getByRole("button", { name: "Another profile", exact: true }).click();
  await choose("Profile.pdf", profile);
  await expect(page.locator("#studio-now")).toBeVisible();
});

test("the eye changes the theme and the choice stays", async ({ page }) => {
  await page.goto("/");
  const html = page.locator("html");
  const before = await html.getAttribute("data-theme");
  await page.getByRole("button", { name: /Change to the/ }).click();
  await expect(html).not.toHaveAttribute("data-theme", before ?? "");
  const after = await html.getAttribute("data-theme");
  await page.reload();
  await expect(html).toHaveAttribute("data-theme", after ?? "");
});

test("no accessibility problems in both themes", async ({ page }) => {
  test.slow();
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const theme of ["light", "dark"]) {
    await page.goto("/");
    await page.evaluate(() => sessionStorage.clear());
    await page.reload();
    if ((await page.locator("html").getAttribute("data-theme")) !== theme) await page.getByRole("button", { name: /Change to the/ }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
    const problems = async () => (await new AxeBuilder({ page }).analyze()).violations.map(({ id, nodes }) => `${theme} ${page.url()} ${id}: ${nodes.slice(0, 2).map((node) => node.target.join(" ")).join(", ")}`);
    expect(await problems()).toEqual([]);
    await openSample(page);
    await expect(page.locator(".result-number")).toBeVisible();
    expect(await problems()).toEqual([]);
    await page.goto("/how-it-works");
    expect(await problems()).toEqual([]);
  }
});
