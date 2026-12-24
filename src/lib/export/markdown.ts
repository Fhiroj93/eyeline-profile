import { LIMITS } from "@/data/limits";
import { noteFor } from "../review/experience";
import { ideasFor } from "../review/featured";
import type { Review } from "../review";
import { skillStates } from "../review/skills";
import { paragraphsToText, suggestAbout } from "../suggest/about";
import { headlineOptions, headlinePieces, joinPieces } from "../suggest/headline";
import { joinWords } from "../text/words";

/** The whole review as a text file, for people who want to work through it later. */
export function toMarkdown(review: Review, headline?: string): string {
  const { facts, areas, first, known, page, path } = review;
  const pieces = headlinePieces(facts);
  const seen = known.filter((item) => item.at !== undefined && item.at <= 3).map((item) => item.label);
  const states = skillStates(facts);
  const names = (state: string) => states.filter((skill) => skill.state === state).map((skill) => skill.name);
  const lines: string[] = [
    `# What a recruiter sees first${facts.profile.name ? `: ${facts.profile.name}` : ""}`,
    "",
    `Checked for: ${facts.role.name}. Made with Eyeline, https://eyeline-profile.vercel.app. Not affiliated with LinkedIn.`,
    "",
    "## The first look",
    "",
    `In our model the eyes rest on ${path.length} of ${page.total} words. ${seen.length ? `After 3 seconds they know: ${joinWords(seen)}.` : "After 3 seconds they do not know much yet."} This is a model of attention, not a recording of a real recruiter.`,
    "",
    "## Change these first",
    "",
    ...first.map((check, index) => `${index + 1}. **${areas.find((area) => area.id === check.area)?.name}.** ${check.title} ${check.why}`),
    "",
  ];
  for (const area of areas) {
    lines.push(`## ${area.name}: ${area.score} of 100`, "");
    for (const check of area.checks) {
      lines.push(`- ${check.got >= 0.9 ? "Good." : "To do."} ${check.title} ${check.why}`);
      for (const quote of check.quotes ?? []) lines.push(`  - “${quote.text}”: ${quote.why}`);
    }
    if (area.id === "headline") {
      lines.push("", `Suggested headlines (up to about ${LIMITS.headline} characters):`, "");
      if (headline) lines.push(`- ${headline}`);
      for (const option of headlineOptions(facts, pieces)) {
        const text = joinPieces(option.pieces.flatMap((id) => pieces.find((piece) => piece.id === id) ?? []));
        if (text !== headline) lines.push(`- ${text}`);
      }
    }
    if (area.id === "about") lines.push("", "Suggested text:", "", ...paragraphsToText(suggestAbout(facts)).split("\n").map((line) => `> ${line}`.trimEnd()));
    if (area.id === "experience") {
      for (const job of facts.profile.jobs.slice(0, 4)) {
        const note = noteFor(job, facts);
        lines.push("", `**${[job.title, job.company].filter(Boolean).join(", ") || "A job without a title"}**: ${note.first}`, "", ...note.examples.map((example) => `- ${example}`));
      }
    }
    if (area.id === "skills") {
      for (const [state, label] of [["shown", "Shown in your text"], ["listed", "Only in a list"], ["missing", "Adverts ask for it"]]) if (names(state).length) lines.push("", `${label}: ${names(state).join(", ")}.`);
    }
    if (area.id === "featured") lines.push("", "Ideas for your portfolio:", "", ...ideasFor(facts).map((idea) => `- **${idea.title}** (${idea.time}). ${idea.build}`));
    lines.push("");
  }
  return `${lines.join("\n").trim()}\n`;
}
